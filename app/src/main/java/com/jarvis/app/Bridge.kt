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

class Bridge(private val app: MainActivity) {
  private var ears: SpeechRecognizer? = null
  private var ready = false
  private val voice: TextToSpeech = TextToSpeech(app) { ready = it == TextToSpeech.SUCCESS }.apply {
    setOnUtteranceProgressListener(object : UtteranceProgressListener() {
      override fun onStart(id: String?) {}
      override fun onDone(id: String?) = app.js("window.nativeSpoken&&nativeSpoken()")
      @Deprecated("Deprecated in Java") override fun onError(id: String?) = onDone(id)
    })
  }

  @JavascriptInterface fun speak(text: String, lang: String, pitch: Float, rate: Float) {
    if (!ready) { app.js("window.nativeSpoken&&nativeSpoken()"); return }
    voice.language = Locale.forLanguageTag(lang); voice.setPitch(pitch); voice.setSpeechRate(rate)
    voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "j")
  }
  @JavascriptInterface fun hush() { voice.stop() }

  @JavascriptInterface fun listen(lang: String) = app.runOnUiThread {
    WakeService.live?.pause()
    ears?.destroy()
    ears = SpeechRecognizer.createSpeechRecognizer(app).apply {
      setRecognitionListener(object : RecognitionListener {
        override fun onResults(b: Bundle) {
          WakeService.live?.resumeLater()
          val t = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
          app.js("nativeHeard(${JSONObject.quote(t)})")
        }
        override fun onError(e: Int) { WakeService.live?.resumeLater(); app.js("nativeHeard('')") }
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
  }
  @JavascriptInterface fun deaf() = app.runOnUiThread { ears?.cancel(); WakeService.live?.resumeLater() }

  private val store get() = app.getSharedPreferences("jarvis", Context.MODE_PRIVATE)
  @JavascriptInterface fun setKey(k: String) = store.edit().putString("key", k.trim()).apply()
  @JavascriptInterface fun hasKey(): Boolean = !store.getString("key", "").isNullOrEmpty()
  @JavascriptInterface fun ask(body: String) {
    val key = store.getString("key", "") ?: ""
    Thread {
      val out = try {
        val c = java.net.URL("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent").openConnection() as java.net.HttpURLConnection
        c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 15000; c.readTimeout = 40000
        c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("x-goog-api-key", key)
        c.outputStream.use { it.write(body.toByteArray()) }
        if (c.responseCode != 200) JSONObject().put("error", c.responseCode).toString()
        else c.inputStream.bufferedReader().readText()
      } catch (e: Exception) { JSONObject().put("error", "network").toString() }
      app.js("window.jarvisAI&&jarvisAI(${JSONObject.quote(out)})")
    }.start()
  }
  @JavascriptInterface fun wake(on: Boolean): String {
    val i = Intent(app, WakeService::class.java)
    if (!on) { app.stopService(i); return "Wake word off." }
    if (!allowed(P.RECORD_AUDIO)) return "Pehle mic permission dijiye."
    if (!Settings.canDrawOverlays(app)) return open(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${app.packageName}")), "Display over other apps on kijiye, phir dobara dabaiye.")
    app.startForegroundService(i); return "Wake word on. Boliye Jarvis."
  }

  private fun open(i: Intent, ok: String) = try { app.startActivity(i); ok } catch (e: Exception) { "Ye action is phone par nahi khul paya." }
  private fun allowed(p: String) = app.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED

  private fun number(who: String): String? {
    if (who.matches(Regex("[+\\d\\s-]{3,}"))) return who
    if (!allowed(P.READ_CONTACTS)) return null
    app.contentResolver.query(Phone.CONTENT_URI, arrayOf(Phone.NUMBER), "${Phone.DISPLAY_NAME} LIKE ?", arrayOf("%$who%"), null)
      ?.use { if (it.moveToFirst()) return it.getString(0) }
    return null
  }

  @JavascriptInterface fun act(action: String, arg: String, extra: String): String {
    val q = Uri.encode(arg)
    return when (action) {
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
            try { app.startActivity(Intent(Intent.ACTION_SEARCH).setPackage(pkg).putExtra(SearchManager.QUERY, extra)); "$arg mein search kar raha hoon." }
            catch (x: Exception) { pm.getLaunchIntentForPackage(pkg)?.let { open(it, "$arg khol diya. Search box par tap karke boliye: type $extra") } ?: "$arg nahi khul payi." }
          }
        }
      }
      "youtube" -> open(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=$q")), "YouTube par $arg search kar raha hoon.")
      "google" -> open(Intent(Intent.ACTION_WEB_SEARCH).putExtra(SearchManager.QUERY, arg), "$arg search kar raha hoon.")
      "maps" -> open(Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=$q")), "$arg ka rasta khol raha hoon.")
      "app" -> {
        val pm = app.packageManager
        val all = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        val hit = all.firstOrNull { it.loadLabel(pm).toString().equals(arg, true) }
          ?: all.firstOrNull { it.loadLabel(pm).toString().contains(arg, true) }
        val start = hit?.let { pm.getLaunchIntentForPackage(it.activityInfo.packageName) }
        if (start == null) "$arg naam ki app nahi mili." else open(start, "$arg khol raha hoon.")
      }
      "call" -> {
        val n = number(arg) ?: return "$arg ka number nahi mila."
        app.runOnUiThread {
          AlertDialog.Builder(app).setTitle("Call $arg?").setMessage(n).setNegativeButton("Cancel", null)
            .setPositiveButton("Call") { _, _ -> open(Intent(if (allowed(P.CALL_PHONE)) Intent.ACTION_CALL else Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(n)}")), "") }.show()
        }
        "Screen par confirm kijiye."
      }
      "sms" -> open(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:${Uri.encode(number(arg) ?: "")}")).putExtra("sms_body", extra), "Message draft ready hai, bhejna aapke haath mein.")
      "whatsapp" -> {
        var n = number(arg)?.filter { it.isDigit() } ?: return "$arg ka number nahi mila."
        if (n.length == 10) n = "91$n"
        open(Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/$n?text=${Uri.encode(extra)}")), "WhatsApp draft ready hai.")
      }
      "alarm" -> open(Intent(AlarmClock.ACTION_SET_ALARM).putExtra(AlarmClock.EXTRA_HOUR, arg.toInt()).putExtra(AlarmClock.EXTRA_MINUTES, extra.toInt()), "Alarm set karne ke liye clock khol raha hoon.")
      "timer" -> open(Intent(AlarmClock.ACTION_SET_TIMER).putExtra(AlarmClock.EXTRA_LENGTH, arg.toInt()).putExtra(AlarmClock.EXTRA_SKIP_UI, false), "Timer laga raha hoon.")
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
        val code = when (arg) { "home" -> A.GLOBAL_ACTION_HOME; "back" -> A.GLOBAL_ACTION_BACK; "recents" -> A.GLOBAL_ACTION_RECENTS; "notifications" -> A.GLOBAL_ACTION_NOTIFICATIONS; "lock" -> 8; else -> 9 }
        if (s.performGlobalAction(code)) "Ho gaya." else "Ye Android version isko support nahi karta."
      }
      else -> "Ye command abhi nahi aati."
    }
  }
  fun close() { ears?.destroy(); voice.shutdown() }
}
