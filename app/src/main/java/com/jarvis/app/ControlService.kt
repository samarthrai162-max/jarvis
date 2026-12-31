package com.jarvis.app
import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
// Global buttons only. It does not read the screen.
class ControlService : AccessibilityService() {
  companion object { var live: ControlService? = null }
  override fun onServiceConnected() { live = this }
  override fun onDestroy() { live = null; super.onDestroy() }
  override fun onAccessibilityEvent(e: AccessibilityEvent?) {}
  override fun onInterrupt() {}
}
