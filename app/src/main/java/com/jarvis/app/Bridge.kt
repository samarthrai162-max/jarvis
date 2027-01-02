package com.jarvis.app
import android.Manifest.permission as P
import android.accessibilityservice.AccessibilityService as A
import android.app.AlertDialog
import android.app.SearchManager
import android.content.*
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.Uri
import android.os.*
import android.provider.AlarmClock
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.MediaStore
import android.provider.Settings
import android.speech.*
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import org.json.JSONObject
import java.util.Locale

class Bridge(private val app: Context, private val js: (String) -> Unit) {
  private val main = Handler(Looper.getMainLooper())
  var onDone: ((String) -> Unit)? = null
  var follow = false
  @JavascriptInterface fun screen(): String = ControlService.live?.screenText() ?: ""
  @JavascriptInterface fun more() { follow = true }
  @JavascriptInterface fun done(text: String) { main.post { onDone?.invoke(text) } }
  private fun panel(title: String, fill: (AlertDialog.Builder) -> Unit) = main.post {
    val b = AlertDialog.Builder(android.view.ContextThemeWrapper(app, android.R.style.Theme_DeviceDefault_Dialog_Alert)).setTitle(title).setNegativeButton("Close", null)
    fill(b)
    val d = b.create()
    if (app !is android.app.Activity) d.window?.setType(android.view.WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY)
    d.show()
  }
  private fun confirm(title: String, body: String, yes: String, run: () -> Unit) = main.post {
    val d = AlertDialog.Builder(android.view.ContextThemeWrapper(app, android.R.style.Theme_DeviceDefault_Dialog_Alert))
      .setTitle(title).setMessage(body).setNegativeButton("Cancel", null).setPositiveButton(yes) { _, _ -> run() }.create()
    if (app !is android.app.Activity) d.window?.setType(android.view.WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY)
    d.show()
  }
  private var ears: SpeechRecognizer? = null
  private var ready = false
  private val voice: TextToSpeech = TextToSpeech(app) { ready = it == TextToSpeech.SUCCESS }.apply {
    setOnUtteranceProgressListener(object : UtteranceProgressListener() {
      override fun onStart(id: String?) {}
      override fun onDone(id: String?) = js("window.nativeSpoken&&nativeSpoken()")
      @Deprecated("Deprecated in Java") override fun onError(id: String?) = onDone(id)
    })
  }

  private var player: android.media.MediaPlayer? = null
  private var turn = 0
  private val spoken = "window.nativeSpoken&&nativeSpoken()"
  private val prefs get() = app.getSharedPreferences("jarvis", Context.MODE_PRIVATE)
  @JavascriptInterface fun setVoiceKey(k: String) = prefs.edit().putString("voicekey", k.trim()).apply()

  // ElevenLabs voice; every sentence is saved so that it costs credits only once
  @JavascriptInterface fun speak(text: String, lang: String, pitch: Float, rate: Float) {
    main.post {
      hushNow()
      val mine = turn
      val key = prefs.getString("voicekey", "") ?: ""
      val id = "g9fRvKN4vNRZ321eFyKM"
      if (key.isEmpty() || text.length > 300) { phoneSpeak(text, lang, pitch, rate); return@post }
      Thread {
        val hash = java.security.MessageDigest.getInstance("SHA-256").digest("$id|$text".toByteArray()).joinToString("") { "%02x".format(it) }
        val file = java.io.File(app.cacheDir, "$hash.mp3")
        var problem = ""
        try {
          if (!file.exists()) {
            val c = java.net.URL("https://api.elevenlabs.io/v1/text-to-speech/$id?output_format=mp3_44100_64").openConnection() as java.net.HttpURLConnection
            c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 5000; c.readTimeout = 10000
            c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("xi-api-key", key)
            c.outputStream.use { it.write(JSONObject().put("text", text).put("model_id", "eleven_flash_v2_5").toString().toByteArray()) }
            if (c.responseCode != 200) problem = "ElevenLabs error ${c.responseCode}"
            else {
              val part = java.io.File(app.cacheDir, "$hash.$mine.part")
              c.inputStream.use { input -> part.outputStream().use { input.copyTo(it) } }
              part.renameTo(file)
            }
          }
        } catch (e: Exception) { problem = "ElevenLabs tak internet nahi pahuncha" }
        main.post {
          if (mine != turn) return@post
          try {
            if (problem.isNotEmpty() || !file.exists()) throw IllegalStateException(problem)
            player = android.media.MediaPlayer().apply {
              setDataSource(file.path)
              setOnCompletionListener { js(spoken) }
              prepare(); start()
            }
          } catch (e: Exception) {
            file.delete()
            if (problem.isNotEmpty()) android.widget.Toast.makeText(app, problem, android.widget.Toast.LENGTH_LONG).show()
            phoneSpeak(text, lang, pitch, rate)
          }
        }
      }.start()
    }
  }
  private fun hushNow() { turn++; player?.release(); player = null; voice.stop() }

  private fun phoneSpeak(text: String, lang: String, pitch: Float, rate: Float) {
    if (!ready) { js("window.nativeSpoken&&nativeSpoken()"); return }
    voice.language = Locale.forLanguageTag(lang); voice.setPitch(pitch); voice.setSpeechRate(rate)
    voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "j")
  }
  @JavascriptInterface fun hush() { main.post { hushNow() } }

  @JavascriptInterface fun listen(lang: String): Unit { main.post {
    WakeService.live?.pause()
    ears?.destroy()
    ears = SpeechRecognizer.createSpeechRecognizer(app).apply {
      setRecognitionListener(object : RecognitionListener {
        override fun onResults(b: Bundle) {
          WakeService.live?.resumeLater()
          val t = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
          js("nativeHeard(${JSONObject.quote(t)})")
        }
        override fun onError(e: Int) { WakeService.live?.resumeLater(); js("nativeHeard('')") }
        override fun onReadyForSpeech(p: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(v: Float) {}
        override fun onBufferReceived(b: ByteArray?) {}
        override fun onEndOfSpeech() {}
        override fun onPartialResults(b: Bundle?) {}
        override fun onEvent(t: Int, b: Bundle?) {}
      })
      startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang))
    }
  } }
  @JavascriptInterface fun deaf() { main.post { ears?.cancel(); WakeService.live?.resumeLater() } }

  private val store get() = app.getSharedPreferences("jarvis", Context.MODE_PRIVATE)
  @JavascriptInterface fun setKey(k: String) = store.edit().putString("key", k.trim()).apply()
  @JavascriptInterface fun hasKey(): Boolean = !store.getString("key", "").isNullOrEmpty()
  @JavascriptInterface fun ask(body: String) {
    val key = store.getString("key", "") ?: ""
    Thread {
      val out = try {
        var result = ""
        for (model in listOf("gemini-flash-latest", "gemini-flash-lite-latest")) {
          val c = java.net.URL("https://generativelanguage.googleapis.com/v1beta/models/$model:generateContent").openConnection() as java.net.HttpURLConnection
          c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 6000; c.readTimeout = 12000
          c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("x-goog-api-key", key)
          c.outputStream.use { it.write(body.toByteArray()) }
          val status = c.responseCode
          result = if (status != 200) JSONObject().put("error", status).toString() else c.inputStream.bufferedReader().readText()
          if (status != 429) break
        }
        result
      } catch (e: Exception) { JSONObject().put("error", "network").toString() }
      js("window.jarvisAI&&jarvisAI(${JSONObject.quote(out)})")
    }.start()
  }
  @JavascriptInterface fun wake(on: Boolean): String {
    val i = Intent(app, WakeService::class.java)
    if (!on) { app.stopService(i); return "Wake word off." }
    if (!allowed(P.RECORD_AUDIO)) return "Pehle mic permission dijiye."
    if (!Settings.canDrawOverlays(app)) return open(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${app.packageName}")), "Display over other apps on kijiye, phir dobara dabaiye.")
    app.startForegroundService(i); return "Wake word on. Boliye Jarvis."
  }

  private fun open(i: Intent, ok: String) = try { app.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); ok } catch (e: Exception) { "Ye action is phone par nahi khul paya." }
  private fun allowed(p: String) = app.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED

  private fun number(who: String): String? {
    if (who.matches(Regex("[+\\d\\s-]{3,}"))) return who
    if (!allowed(P.READ_CONTACTS)) return null
    // "rishika didi" may be saved as just "rishika"
    for (name in listOf(who, who.substringBefore(" "))) app.contentResolver.query(Phone.CONTENT_URI, arrayOf(Phone.NUMBER), "${Phone.DISPLAY_NAME} LIKE ?", arrayOf("%$name%"), null)
      ?.use { if (it.moveToFirst()) return it.getString(0) }
    app.contentResolver.query(Phone.CONTENT_URI, arrayOf(Phone.NUMBER), "${Phone.DISPLAY_NAME} LIKE ?", arrayOf("%$who%"), null)
      ?.use { if (it.moveToFirst()) return it.getString(0) }
    return null
  }

  @JavascriptInterface fun act(action: String, arg: String, extra: String): String {
    val q = Uri.encode(arg)
    return when (action) {
      "show" -> { panel(arg) { it.setMessage(extra) }; "📋 Screen par dikha diya." }
      "showfiles" -> {
        val found = Extras.run(app, "filelist", arg) { i -> open(i, "ok") == "ok" }
        if (!found.startsWith("F:")) return found
        val names = found.removePrefix("F:").split("\n").toTypedArray()
        panel("Files (tap karke kholiye)") { d -> d.setItems(names) { _, i -> Extras.run(app, "openfile", names[i]) { x -> open(x, "ok") == "ok" } } }
        "📋 Files screen par hain."
      }
      "pick", "cut" -> {
        if (ControlService.live?.whatsappCall(action == "pick") == true) return if (action == "pick") "WhatsApp call utha li." else "WhatsApp call kaat di."
        if (!allowed(P.ANSWER_PHONE_CALLS)) return "Phone permission mein call answer allow kijiye."
        val tm = app.getSystemService(Context.TELECOM_SERVICE) as android.telecom.TelecomManager
        try { @Suppress("DEPRECATION") if (action == "pick") tm.acceptRingingCall() else tm.endCall(); if (action == "pick") "Call utha li." else "Call kaat di." }
        catch (e: SecurityException) { "Call control ki permission nahi hai." }
      }
      "analyse" -> {
        val b = app.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = (app.getSystemService(Context.BATTERY_SERVICE) as BatteryManager).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        val temp = (b?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) ?: 0) / 10
        val disk = StatFs(Environment.getDataDirectory().path)
        val mem = android.app.ActivityManager.MemoryInfo().also { (app.getSystemService(Context.ACTIVITY_SERVICE) as android.app.ActivityManager).getMemoryInfo(it) }
        val net = (app.getSystemService(Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager).activeNetwork != null
        "Battery $level percent, $temp degree. Storage ${disk.availableBytes / 1000000000} GB khaali. RAM ${mem.availMem / 1000000} MB free. " +
          "Internet ${if (net) "on" else "off"}. Accessibility ${if (ControlService.live != null) "on" else "OFF, ise on kijiye"}."
      }
      "findphone" -> {
        val am = app.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        am.setStreamVolume(AudioManager.STREAM_ALARM, am.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0)
        val tone = android.media.RingtoneManager.getRingtone(app, android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_ALARM))
        tone.audioAttributes = android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ALARM).build()
        tone.play(); main.postDelayed({ tone.stop() }, 10000); "Main yahan hoon."
      }
      "instasearch" -> ControlService.live?.let { s ->
        val start = app.packageManager.getLaunchIntentForPackage("com.instagram.android") ?: return "Instagram nahi mila."
        open(start, ""); s.instaSearch(arg); "Instagram par $arg search kar raha hoon."
      } ?: "Accessibility mein JARVIS on kijiye."
      "wasend" -> {
        var n = number(arg)?.filter { it.isDigit() } ?: return "$arg ka number contacts mein nahi mila."
        if (n.length == 11 && n.startsWith("0")) n = n.drop(1)
        if (n.length == 10) n = "91$n"
        confirm("$arg ko bhejun?", extra, "Send") {
          open(Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/$n?text=${Uri.encode(extra)}")), "")
          main.postDelayed({ ControlService.live?.sendWhatsApp() }, 3500)
        }
        if (ControlService.live == null) "Confirm kijiye. Accessibility off hai, isliye Send aapko dabana hoga." else "Screen par confirm kijiye, phir bhej dunga."
      }
      "playon" -> {
        if (arg.contains("youtube", true)) { youtube("play", extra); "YouTube par $extra dhoondh kar chala raha hoon." }
        else {
          open(Intent(Intent.ACTION_VIEW, Uri.parse("spotify:search:${Uri.encode(extra)}")), "")
          main.postDelayed({ ControlService.live?.playSpotify() }, 4000)
          main.postDelayed({
            if (!(app.getSystemService(Context.AUDIO_SERVICE) as AudioManager).isMusicActive) speak("Spotify ne gaana start nahi kiya. Play aap dabaiye.", "hi-IN", 0.9f, 1f)
          }, 8000)
          "Spotify par $extra chalane ki koshish kar raha hoon."
        }
      }
      "yt" -> { youtube(arg, extra); "$extra ki video dhoondh raha hoon." }
      "reels" -> {
        val yt = arg == "youtube"
        val start = app.packageManager.getLaunchIntentForPackage(if (yt) "com.google.android.youtube" else "com.instagram.android") ?: return "App installed nahi hai."
        if (yt || open(Intent(Intent.ACTION_VIEW, Uri.parse("instagram://reels_home")).setPackage("com.instagram.android"), "ok") != "ok") open(start, "")
        main.postDelayed({ ControlService.live?.tapTab(if (yt) "Shorts" else "Reels", 3) }, 3000)
        if (ControlService.live == null) "App khol di. Reels tab ke liye Accessibility on kijiye." else if (yt) "Shorts khol raha hoon." else "Reels khol raha hoon."
      }
      "wificonnect" -> {
        open(Intent(Settings.ACTION_WIFI_SETTINGS), "")
        main.postDelayed({ ControlService.live?.seek(arg, 4) }, 2500)
        "$arg wifi dhoondh raha hoon. Password maange to aap daaliye."
      }
      "close" -> ControlService.live?.let { it.closeApp(); "App band kar raha hoon." } ?: "Accessibility mein JARVIS on kijiye."
      "ringer" -> {
        val nm = app.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
        if (!nm.isNotificationPolicyAccessGranted) return open(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS), "JARVIS ko Do Not Disturb access dijiye, phir dobara boliye.")
        val am = app.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val mute = arg == "mute"
        am.ringerMode = if (mute) AudioManager.RINGER_MODE_SILENT else AudioManager.RINGER_MODE_NORMAL
        am.adjustStreamVolume(AudioManager.STREAM_MUSIC, if (mute) AudioManager.ADJUST_MUTE else AudioManager.ADJUST_UNMUTE, 0)
        if (mute) "Phone mute kar diya." else "Phone unmute kar diya."
      }
      "swipe" -> ControlService.live?.let { it.swipe(arg); "" } ?: "Accessibility mein JARVIS on kijiye."
      "toggle" -> {
        val names = when (arg) { "wifi" -> listOf("Wi-Fi", "Wifi"); "data" -> listOf("Mobile data"); "bluetooth" -> listOf("Bluetooth")
          "hotspot" -> listOf("hotspot"); "flight" -> listOf("Flight mode", "Airplane"); "location" -> listOf("Location"); else -> listOf(arg) }
        ControlService.live?.let { it.toggle(names, extra == "on"); "$arg $extra karne ki koshish kar raha hoon." } ?: "Accessibility mein JARVIS on kijiye."
      }
      "page" -> {
        val known = mapOf("main" to Settings.ACTION_SETTINGS, "wifi" to Settings.ACTION_WIFI_SETTINGS, "bluetooth" to Settings.ACTION_BLUETOOTH_SETTINGS,
          "display" to Settings.ACTION_DISPLAY_SETTINGS, "sound" to Settings.ACTION_SOUND_SETTINGS, "battery" to Intent.ACTION_POWER_USAGE_SUMMARY,
          "location" to Settings.ACTION_LOCATION_SOURCE_SETTINGS, "apps" to Settings.ACTION_APPLICATION_SETTINGS, "accessibility" to Settings.ACTION_ACCESSIBILITY_SETTINGS,
          "connections" to Settings.ACTION_WIRELESS_SETTINGS, "storage" to Settings.ACTION_INTERNAL_STORAGE_SETTINGS, "security" to Settings.ACTION_SECURITY_SETTINGS,
          "language" to Settings.ACTION_LOCALE_SETTINGS)
        val hit = known[arg]
        if (hit == null) main.postDelayed({ ControlService.live?.seek(arg, 6) }, 2000)
        open(Intent(hit ?: Settings.ACTION_SETTINGS), "$arg settings khol raha hoon.")
      }
      "volumeset" -> {
        val am = app.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        am.setStreamVolume(AudioManager.STREAM_MUSIC, arg.toInt().coerceIn(0, 100) * am.getStreamMaxVolume(AudioManager.STREAM_MUSIC) / 100, AudioManager.FLAG_SHOW_UI); "Volume $arg percent."
      }
      "brightstep" -> {
        val now = Settings.System.getInt(app.contentResolver, Settings.System.SCREEN_BRIGHTNESS, 128) * 100 / 255
        act("brightness", (now + if (arg == "up") 25 else -25).coerceIn(1, 100).toString(), "")
      }
      "tap", "type", "scroll" -> ControlService.live?.ui(action, arg)
        ?: open(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS), "Accessibility mein JARVIS on kijiye, phir dobara boliye.")
      "appsearch" -> {
        val e = Uri.encode(extra)
        val name = arg.lowercase()
        val url = mapOf("youtube" to "https://www.youtube.com/results?search_query=$e", "instagram" to "https://www.instagram.com/explore/search/keyword/?q=$e",
          "spotify" to "spotify:search:$e", "google" to "https://www.google.com/search?q=$e", "chrome" to "https://www.google.com/search?q=$e",
          "amazon" to "https://www.amazon.in/s?k=$e", "flipkart" to "https://www.flipkart.com/search?q=$e", "maps" to "geo:0,0?q=$e",
          "play store" to "market://search?q=$e", "twitter" to "https://x.com/search?q=$e", "x" to "https://x.com/search?q=$e",
          "facebook" to "https://www.facebook.com/search/top?q=$e")[name]
        if (url != null) open(Intent(Intent.ACTION_VIEW, Uri.parse(url)), "$arg par $extra search kar raha hoon.")
        else {
          val pm = app.packageManager
          val hit = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0).firstOrNull { it.loadLabel(pm).toString().contains(arg, true) }
          if (hit == null) "$arg app nahi mili." else {
            val pkg = hit.activityInfo.packageName
            try { app.startActivity(Intent(Intent.ACTION_SEARCH).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).setPackage(pkg).putExtra(SearchManager.QUERY, extra)); "$arg mein search kar raha hoon." }
            catch (x: Exception) { pm.getLaunchIntentForPackage(pkg)?.let { open(it, "$arg khol diya. Search box par tap karke boliye: type $extra") } ?: "$arg nahi khul payi." }
          }
        }
      }
      "youtube" -> open(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=$q")), "YouTube par $arg search kar raha hoon.")
      "google" -> open(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=$q")), "$arg search kar raha hoon.")
      "maps" -> open(Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=$q")), "$arg ka rasta khol raha hoon.")
      "app" -> {
        val pm = app.packageManager
        val all = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        val hit = all.firstOrNull { it.loadLabel(pm).toString().replace(" ", "").equals(arg.replace(" ", ""), true) }
          ?: all.firstOrNull { it.loadLabel(pm).toString().replace(" ", "").contains(arg.replace(" ", ""), true) }
        val start = hit?.let { pm.getLaunchIntentForPackage(it.activityInfo.packageName) }
        if (start == null) "$arg naam ki app nahi mili." else open(start, "$arg khol raha hoon.")
      }
      "call" -> {
        val n = number(arg) ?: return "$arg ka number nahi mila."
        confirm("Call $arg?", n, "Call") { open(Intent(if (allowed(P.CALL_PHONE)) Intent.ACTION_CALL else Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(n)}")), "") }
        "Screen par confirm kijiye."
      }
      "sms" -> open(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:${Uri.encode(number(arg) ?: "")}")).putExtra("sms_body", extra), "Message draft ready hai, bhejna aapke haath mein.")
      "whatsapp" -> {
        var n = number(arg)?.filter { it.isDigit() } ?: return "$arg ka number nahi mila."
        if (n.length == 10) n = "91$n"
        open(Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/$n?text=${Uri.encode(extra)}")), "WhatsApp draft ready hai.")
      }
      "alarm" -> open(Intent(AlarmClock.ACTION_SET_ALARM).putExtra(AlarmClock.EXTRA_HOUR, arg.toInt()).putExtra(AlarmClock.EXTRA_MINUTES, extra.toInt()).putExtra(AlarmClock.EXTRA_SKIP_UI, true), "Alarm set karne ke liye clock khol raha hoon.")
      "timer" -> open(Intent(AlarmClock.ACTION_SET_TIMER).putExtra(AlarmClock.EXTRA_LENGTH, arg.toInt()).putExtra(AlarmClock.EXTRA_SKIP_UI, true), "Timer laga diya.")
      "torch" -> try {
        val cm = app.getSystemService(Context.CAMERA_SERVICE) as CameraManager
        val id = cm.cameraIdList.first { cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
        cm.setTorchMode(id, arg == "on"); "Torch $arg."
      } catch (e: Exception) { "Torch abhi available nahi." }
      "volume" -> {
        val dir = when (arg) { "up" -> AudioManager.ADJUST_RAISE; "down" -> AudioManager.ADJUST_LOWER; else -> AudioManager.ADJUST_MUTE }
        (app.getSystemService(Context.AUDIO_SERVICE) as AudioManager).adjustStreamVolume(AudioManager.STREAM_MUSIC, dir, AudioManager.FLAG_SHOW_UI); "Volume $arg."
      }
      "media" -> {
        val key = when (arg) { "next" -> KeyEvent.KEYCODE_MEDIA_NEXT; "previous" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS; "pause" -> KeyEvent.KEYCODE_MEDIA_PAUSE; else -> KeyEvent.KEYCODE_MEDIA_PLAY }
        val am = app.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, key)); am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, key)); "Media $arg."
      }
      "brightness" -> if (!Settings.System.canWrite(app))
          open(Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:${app.packageName}")), "Pehle permission dijiye, phir dobara boliye.")
        else { Settings.System.putInt(app.contentResolver, Settings.System.SCREEN_BRIGHTNESS, arg.toInt().coerceIn(1, 100) * 255 / 100); "Brightness $arg percent." }
      "battery" -> "Battery ${(app.getSystemService(Context.BATTERY_SERVICE) as BatteryManager).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)} percent hai."
      "camera" -> open(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA), "Camera khol raha hoon.")
      "settings" -> open(Intent(when (arg) { "wifi" -> Settings.ACTION_WIFI_SETTINGS; "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS; else -> Settings.ACTION_SETTINGS }), "Settings khol raha hoon.")
      "global" -> {
        val s = ControlService.live ?: return open(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS), "Accessibility mein JARVIS on kijiye, phir dobara boliye.")
        val code = when (arg) { "power" -> 6; "home" -> A.GLOBAL_ACTION_HOME; "back" -> A.GLOBAL_ACTION_BACK; "recents" -> A.GLOBAL_ACTION_RECENTS; "notifications" -> A.GLOBAL_ACTION_NOTIFICATIONS; "lock" -> 8; else -> 9 }
        if (s.performGlobalAction(code)) "Ho gaya." else "Ye Android version isko support nahi karta."
      }
      else -> Extras.run(app, action, arg) { i -> open(i, "ok") == "ok" }
    }
  }
  private fun page(url: String): String {
    val c = java.net.URL(url).openConnection()
    c.connectTimeout = 10000; c.readTimeout = 15000
    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0 Safari/537.36")
    c.setRequestProperty("Accept-Language", "en-IN")
    return c.getInputStream().bufferedReader().use { it.readText() }
  }
  private fun view(url: String) = open(Intent(Intent.ACTION_VIEW, Uri.parse(url)), "")
  // opens a real video page so it starts playing, instead of only a search list
  private fun youtube(mode: String, q: String) = Thread {
    val search = "https://www.youtube.com/results?search_query=${Uri.encode(q)}"
    try {
      val html = page(search)
      val video = Regex("\"videoRenderer\":\\{\"videoId\":\"([\\w-]{11})")
      val channel = Regex("\"(?:channelId|browseId)\":\"(UC[\\w-]{22})").find(html)?.groupValues?.get(1)
      if (mode == "latest" && channel != null) {
        val id = Regex("<yt:videoId>([\\w-]{11})").find(page("https://www.youtube.com/feeds/videos.xml?channel_id=$channel"))!!.groupValues[1]
        main.post { view("https://www.youtube.com/watch?v=$id") }
      } else if (mode == "oldest" && channel != null) main.post {
        view("https://www.youtube.com/channel/$channel/videos")
        main.postDelayed({ ControlService.live?.tapText("Oldest") }, 4000)
        main.postDelayed({ ControlService.live?.playFirst() }, 7000)
      } else {
        val id = video.find(html)!!.groupValues[1]
        main.post { view("https://www.youtube.com/watch?v=$id") }
      }
    } catch (e: Exception) { main.post { view(search); speak("Seedha video nahi mili, search khol diya hai.", "hi-IN", 0.9f, 1f) } }
  }.start()
  fun close() { ears?.destroy(); hushNow(); voice.shutdown() }
}
