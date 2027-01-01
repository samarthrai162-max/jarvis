package com.jarvis.app
import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo as Node
import android.os.Bundle
// Acts only when the user gives a command. Skips money apps, passwords and risky buttons.
class ControlService : AccessibilityService() {
  companion object { var live: ControlService? = null }
  override fun onServiceConnected() { live = this }
  override fun onDestroy() { live = null; super.onDestroy() }
  override fun onAccessibilityEvent(e: AccessibilityEvent?) {}
  override fun onInterrupt() {}
  private val money = Regex("bank|paytm|phonepe|paisa|upi|wallet|mobikwik|bhim", RegexOption.IGNORE_CASE)
  private val risky = Regex("\\b(pay|send|buy|order|delete|remove|transfer|confirm|bhejo)\\b", RegexOption.IGNORE_CASE)
  private fun find(n: Node?, ok: (Node) -> Boolean): Node? {
    if (n == null) return null
    if (ok(n)) return n
    for (i in 0 until n.childCount) find(n.getChild(i), ok)?.let { return it }
    return null
  }
  // called only after the user pressed Send in JARVIS's own confirm box
  fun sendWhatsApp() {
    val root = rootInActiveWindow ?: return
    if (root.packageName?.toString()?.startsWith("com.whatsapp") != true) return
    find(root) { it.isClickable && (it.viewIdResourceName?.endsWith(":id/send") == true || it.contentDescription?.toString() == "Send") }
      ?.performAction(Node.ACTION_CLICK)
  }
  fun playFirst() {
    val root = rootInActiveWindow ?: return
    if (root.packageName?.toString() != "com.google.android.youtube") return
    var n = find(root) { val d = it.contentDescription?.toString() ?: ""; (d.contains("views", true) || d.contains("play video", true)) && !d.contains("Sponsored", true) } ?: return
    while (!n.isClickable) n = n.parent ?: return
    n.performAction(Node.ACTION_CLICK)
  }
  fun swipe(dir: String) {
    val m = resources.displayMetrics
    val x = m.widthPixels / 2f; val y = m.heightPixels * .45f; val dx = m.widthPixels * .35f; val dy = m.heightPixels * .25f
    val path = android.graphics.Path()
    when (dir) {
      "up" -> { path.moveTo(x, y + dy); path.lineTo(x, y - dy) }
      "down" -> { path.moveTo(x, y - dy); path.lineTo(x, y + dy) }
      "left" -> { path.moveTo(x + dx, y); path.lineTo(x - dx, y) }
      else -> { path.moveTo(x - dx, y); path.lineTo(x + dx, y) }
    }
    dispatchGesture(android.accessibilityservice.GestureDescription.Builder()
      .addStroke(android.accessibilityservice.GestureDescription.StrokeDescription(path, 0, 250)).build(), null, null)
  }
  private fun label(n: Node) = "${n.text ?: ""} ${n.contentDescription ?: ""}"
  private fun press(node: Node?): Boolean {
    var n = node ?: return false
    while (!n.isClickable) n = n.parent ?: return false
    return n.performAction(Node.ACTION_CLICK)
  }
  fun tapText(word: String) = press(rootInActiveWindow?.let { r -> find(r) { it.isVisibleToUser && label(it).contains(word, true) } })
  // quick settings tile: press only if its state differs from what was asked
  fun toggle(names: List<String>, on: Boolean) {
    performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS)
    val h = android.os.Handler(mainLooper)
    h.postDelayed({
      val tile = rootInActiveWindow?.let { r -> find(r) { n -> n.isVisibleToUser && names.any { label(n).contains(it, true) } } }
      var state = tile
      while (state != null && !state.isCheckable) state = state.parent
      val words = tile?.let { label(it).lowercase() } ?: ""
      val isOn = state?.isChecked ?: Regex("\\bon\\b").containsMatchIn(words)
      val done = tile != null && (isOn == on || press(tile))
      android.widget.Toast.makeText(this, if (done) "Toggle check kar lijiye" else "Tile nahi mili, aap dabaiye", android.widget.Toast.LENGTH_LONG).show()
      if (done) h.postDelayed({ performGlobalAction(GLOBAL_ACTION_BACK); performGlobalAction(GLOBAL_ACTION_BACK) }, 900)
    }, 1200)
  }
  private fun later(ms: Long, run: () -> Unit) = android.os.Handler(mainLooper).postDelayed({ run() }, ms)
  // bottom tab such as Reels or Shorts: the lowest exact match on screen
  fun tapTab(word: String, tries: Int) {
    var best: Node? = null; var low = -1
    fun walk(n: Node?) {
      if (n == null) return
      val id = n.viewIdResourceName ?: ""
      val named = n.text?.toString().equals(word, true) || n.contentDescription?.toString()?.startsWith(word, true) == true || (word == "Reels" && id.endsWith("/clips_tab")) || (word == "Search and explore" && id.endsWith("/search_tab"))
      if (n.isVisibleToUser && named) {
        val r = android.graphics.Rect(); n.getBoundsInScreen(r); if (r.top > low) { low = r.top; best = n }
      }
      for (i in 0 until n.childCount) walk(n.getChild(i))
    }
    walk(rootInActiveWindow)
    if (!press(best) && tries > 0) later(1500) { tapTab(word, tries - 1) }
  }
  // scrolls down a list until the name is found, then taps it
  fun seek(word: String, tries: Int) {
    if (tapText(word)) return
    if (tries <= 0) { android.widget.Toast.makeText(this, "$word nahi mila", android.widget.Toast.LENGTH_LONG).show(); return }
    rootInActiveWindow?.let { r -> find(r) { it.isScrollable } }?.performAction(Node.ACTION_SCROLL_FORWARD)
    later(900) { seek(word, tries - 1) }
  }
  fun closeApp() {
    performGlobalAction(GLOBAL_ACTION_RECENTS)
    later(1200) { swipe("up") }
    later(2000) { performGlobalAction(GLOBAL_ACTION_HOME) }
  }
  fun instaSearch(q: String) {
    later(3000) { tapTab("Search and explore", 3) }
    later(5500) { press(rootInActiveWindow?.let { r -> find(r) { it.isVisibleToUser && (it.isEditable || (it.viewIdResourceName ?: "").endsWith("search_edit_text")) } }) }
    later(7000) {
      val box = rootInActiveWindow?.let { r -> find(r) { it.isEditable && it.isVisibleToUser } }
      val b = Bundle().apply { putCharSequence(Node.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, q) }
      if (box?.performAction(Node.ACTION_SET_TEXT, b) != true) android.widget.Toast.makeText(this, "Search box nahi mila", android.widget.Toast.LENGTH_LONG).show()
    }
  }
  fun whatsappCall(pick: Boolean): Boolean {
    val words = if (pick) listOf("Answer", "Accept") else listOf("End call", "Leave call", "Decline", "Hang up")
    for (w in windows) {
      val root = w.root ?: continue
      val pkg = root.packageName?.toString() ?: ""
      if (!pkg.startsWith("com.whatsapp") && pkg != "com.android.systemui") continue
      if (pkg == "com.android.systemui" && find(root) { label(it).contains("WhatsApp", true) } == null) continue
      if (words.any { word -> press(find(root) { it.isVisibleToUser && label(it).contains(word, true) }) }) return true
    }
    return false
  }
  fun currentApp(): String = rootInActiveWindow?.packageName?.let { p ->
    try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(p.toString(), 0)).toString() } catch (e: Exception) { p.toString() } } ?: "pata nahi"
  fun screenText(): String {
    val root = rootInActiveWindow ?: return ""
    if (money.containsMatchIn(root.packageName?.toString() ?: "")) return ""
    val out = StringBuilder()
    fun walk(n: Node?) {
      if (n == null || out.length > 3000) return
      if (n.isVisibleToUser && !n.isPassword) n.text?.let { out.append(it).append('\n') }
      for (i in 0 until n.childCount) walk(n.getChild(i))
    }
    walk(root); return out.toString()
  }
  fun playSpotify() {
    val r = rootInActiveWindow ?: return
    if (r.packageName?.toString() != "com.spotify.music") return
    if (!tapText("shuffle play")) press(find(r) { it.isVisibleToUser && (label(it).contains("Song •", true) || label(it).contains("Playlist •", true)) })
  }
  fun ui(action: String, arg: String): String {
    val root = rootInActiveWindow ?: return "Screen padh nahi paaya."
    if (money.containsMatchIn(root.packageName?.toString() ?: "")) return "Banking aur payment apps ko main nahi chhoota."
    return when (action) {
      "tap" -> {
        var n = find(root) { it.isVisibleToUser && "${it.text ?: ""} ${it.contentDescription ?: ""}".contains(arg, true) }
          ?: return "$arg screen par nahi mila."
        if (risky.containsMatchIn("$arg ${n.text ?: ""} ${n.contentDescription ?: ""}")) return "Ye button aap khud dabaiye."
        while (!n.isClickable) n = n.parent ?: return "$arg par tap nahi ho saka."
        if (n.performAction(Node.ACTION_CLICK)) "Tap kar diya." else "Tap nahi ho saka."
      }
      "type" -> {
        val n = find(root) { it.isEditable && it.isVisibleToUser } ?: return "Pehle text box par tap kijiye."
        if (n.isPassword) return "Password main type nahi karta."
        val b = Bundle().apply { putCharSequence(Node.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, arg) }
        if (n.performAction(Node.ACTION_SET_TEXT, b)) "Likh diya." else "Type nahi ho saka."
      }
      else -> {
        val n = find(root) { it.isScrollable } ?: return "Yahan scroll nahi hota."
        n.performAction(if (arg == "up") Node.ACTION_SCROLL_BACKWARD else Node.ACTION_SCROLL_FORWARD); "Scroll $arg."
      }
    }
  }
}
