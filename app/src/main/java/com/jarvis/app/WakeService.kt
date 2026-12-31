package com.jarvis.app
import android.app.*
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.*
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
  override fun onBind(i: Intent?): IBinder? = null
  override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
    if (i?.action == "stop") { stopSelf(); return START_NOT_STICKY }
    getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("wake", "Wake word", NotificationManager.IMPORTANCE_LOW))
    val stop = PendingIntent.getService(this, 1, Intent(this, WakeService::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
    val note = Notification.Builder(this, "wake").setContentTitle("JARVIS sun raha hai").setContentText("Band karne ke liye Stop dabayein")
      .setSmallIcon(android.R.drawable.ic_btn_speak_now).addAction(Notification.Action.Builder(null, "Stop", stop).build()).build()
    if (Build.VERSION.SDK_INT >= 30) startForeground(7, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE) else startForeground(7, note)
    live = this
    if (model == null) StorageService.unpack(this, "model", "model", { model = it; start() }, { stopSelf() }) else start()
    return START_NOT_STICKY
  }
  private fun start() {
    val m = model ?: return
    if (mic != null || live == null) return
    try { mic = SpeechService(Recognizer(m, 16000f, "[\"jarvis\", \"hey jarvis\", \"[unk]\"]"), 16000f).also { it.startListening(this) } }
    catch (e: Exception) { stopSelf() }
  }
  fun pause() { main.removeCallbacks(again); mic?.stop(); mic?.shutdown(); mic = null }
  fun resumeLater() { main.removeCallbacks(again); main.postDelayed(again, 7000) }
  private fun heard(json: String?) {
    if (mic == null || json?.contains("jarvis") != true) return
    pause(); resumeLater()
    startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("wake", true))
  }
  override fun onResult(h: String?) = heard(h)
  override fun onPartialResult(h: String?) {}
  override fun onFinalResult(h: String?) {}
  override fun onError(e: Exception?) { pause(); resumeLater() }
  override fun onTimeout() {}
  override fun onDestroy() { live = null; pause(); model?.close(); super.onDestroy() }
}
