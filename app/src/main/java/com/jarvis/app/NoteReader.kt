package com.jarvis.app
import android.service.notification.NotificationListenerService

class NoteReader : NotificationListenerService() {
  companion object { var live: NoteReader? = null }
  override fun onListenerConnected() { live = this }
  override fun onListenerDisconnected() { live = null }
  // money apps and anything that looks like an OTP are never read out
  fun latest(): String {
    val skip = Regex("otp|code|password|bank|paytm|phonepe|upi|paisa", RegexOption.IGNORE_CASE)
    val list = activeNotifications.orEmpty().filter { it.packageName != packageName && !it.isOngoing }.mapNotNull {
      val x = it.notification.extras
      val line = "${x.getCharSequence("android.title") ?: ""}: ${x.getCharSequence("android.text") ?: ""}"
      if (skip.containsMatchIn(line + it.packageName) || Regex("\\b\\d{4,8}\\b").containsMatchIn(line)) null else line
    }.takeLast(5)
    return if (list.isEmpty()) "Koi naya notification nahi." else list.joinToString(". ")
  }
}
