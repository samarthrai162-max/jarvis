package com.jarvis.app
import android.app.*
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.*
import android.speech.*
import android.graphics.PixelFormat
import android.view.Gravity
import android.view.WindowManager
import android.webkit.*
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import org.vosk.Model
import org.vosk.Recognizer
import org.vosk.android.RecognitionListener
import org.vosk.android.SpeechService
import org.vosk.android.StorageService

// Offline wake word. Audio is checked on the phone and is not saved or sent.
class WakeService : Service(), RecognitionListener {
  companion object { var live: WakeService? = null }
  private var model: Model? = null
  private var mic: SpeechService? = null
  private val main = Handler(Looper.getMainLooper())
  private val again = Runnable { start() }
  private var web: WebView? = null
  private var bridge: Bridge? = null
  private var orb: Orb? = null
  private var ears: SpeechRecognizer? = null
  private var afterSpeech: (() -> Unit)? = null
  private val close = Runnable { dismiss() }

  // a hidden page runs the same command logic as the app
  private fun brain() {
    if (web != null) return
    val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
    val w = WebView(this)
    w.settings.javaScriptEnabled = true; w.settings.domStorageEnabled = true
    w.webViewClient = object : WebViewClient() {
      override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = loader.shouldInterceptRequest(r.url)
    }
    val b = Bridge(this) { code -> main.post {
      if (code.contains("nativeSpoken")) { val next = afterSpeech; afterSpeech = null; next?.invoke() } else w.evaluateJavascript(code, null)
    } }
    b.onDone = { reply -> orb?.label = reply; val again = b.follow; b.follow = false; if (reply.startsWith("📋")) { dismiss() } else say(reply) { if (again) { if (orb == null) show(); hear() } else dismiss() } }
    w.addJavascriptInterface(b, "JarvisNative")
    w.loadUrl("https://appassets.androidplatform.net/assets/web/brain.html")
    web = w; bridge = b
  }
  private fun say(text: String, next: () -> Unit) {
    afterSpeech = next
    bridge?.speak(text, "hi-IN", 0.9f, 1.0f)
    main.removeCallbacks(close); main.postDelayed(close, 15000)
  }
  private fun show() {
    val d = resources.displayMetrics.density
    val lp = WindowManager.LayoutParams((210 * d).toInt(), (210 * d).toInt(), WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.TRANSLUCENT)
    lp.gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
    val o = Orb(this); o.setOnClickListener { dismiss() }
    getSystemService(WindowManager::class.java).addView(o, lp); orb = o
  }
  // the orb must leave the screen so that taps and swipes reach the app below
  private fun hide() { orb?.let { getSystemService(WindowManager::class.java).removeView(it) }; orb = null }
  private fun dismiss() {
    main.removeCallbacks(close); afterSpeech = null
    ears?.destroy(); ears = null
    hide()
    resumeLater()
  }
  private fun hear() {
    main.removeCallbacks(close); main.postDelayed(close, 15000)
    orb?.label = "Sun raha hoon..."
    ears?.destroy()
    ears = SpeechRecognizer.createSpeechRecognizer(this).apply {
      setRecognitionListener(object : android.speech.RecognitionListener {
        override fun onResults(b: Bundle) {
          val t = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: return dismiss()
          orb?.label = t
          main.removeCallbacks(close); main.postDelayed(close, 45000)
          main.postDelayed({ hide(); main.postDelayed({ web?.evaluateJavascript("window.run&&run(${JSONObject.quote(t)})", null) }, 350) }, 500)
        }
        override fun onError(e: Int) = dismiss()
        override fun onRmsChanged(v: Float) { orb?.level = v }
        override fun onReadyForSpeech(p: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onBufferReceived(b: ByteArray?) {}
        override fun onEndOfSpeech() {}
        override fun onPartialResults(b: Bundle?) {}
        override fun onEvent(t: Int, b: Bundle?) {}
      })
      startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN"))
    }
  }
  override fun onBind(i: Intent?): IBinder? = null
  override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
    if (i?.action == "stop") { stopSelf(); return START_NOT_STICKY }
    getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("wake", "Wake word", NotificationManager.IMPORTANCE_LOW))
    val stop = PendingIntent.getService(this, 1, Intent(this, WakeService::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
    val note = Notification.Builder(this, "wake").setContentTitle("JARVIS sun raha hai").setContentText("Band karne ke liye Stop dabayein")
      .setSmallIcon(android.R.drawable.ic_btn_speak_now).addAction(Notification.Action.Builder(null, "Stop", stop).build()).build()
    if (Build.VERSION.SDK_INT >= 30) startForeground(7, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE) else startForeground(7, note)
    live = this
    brain()
    if (model == null) StorageService.unpack(this, "model", "model", { model = it; start() }, { stopSelf() }) else start()
    return START_NOT_STICKY
  }
  private fun start() {
    val m = model ?: return
    if (mic != null || live == null) return
    try { mic = SpeechService(Recognizer(m, 16000f, "[\"jarvis\", \"hey jarvis\", \"[unk]\"]").apply { setWords(true) }, 16000f).also { it.startListening(this) } }
    catch (e: Exception) { stopSelf() }
  }
  fun pause() { main.removeCallbacks(again); mic?.stop(); mic?.shutdown(); mic = null }
  fun resumeLater() { main.removeCallbacks(again); if (orb == null) main.postDelayed(again, 2500) }
  private fun heard(json: String?) {
    if (mic == null || json == null) return
    // only a finished phrase with a confident "jarvis" wakes it
    val words = JSONObject(json).optJSONArray("result") ?: return
    val sure = (0 until words.length()).map { words.getJSONObject(it) }.any { it.optString("word") == "jarvis" && it.optDouble("conf") >= 0.92 }
    if (!sure || words.length() > 3) return
    if (orb != null) return
    pause(); show()
    say("Haan boliye") { hear() }
  }
  override fun onResult(h: String?) = heard(h)
  override fun onPartialResult(h: String?) {}
  override fun onFinalResult(h: String?) {}
  override fun onError(e: Exception?) { pause(); resumeLater() }
  override fun onTimeout() {}
  override fun onDestroy() { live = null; dismiss(); pause(); web?.destroy(); bridge?.close(); model?.close(); super.onDestroy() }
}
