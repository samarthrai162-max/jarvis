package com.jarvis.app
import android.Manifest.permission as P
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.webkit.*
import androidx.webkit.WebViewAssetLoader

class MainActivity : Activity() {
  lateinit var web: WebView
  private lateinit var bridge: Bridge
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    web = WebView(this); setContentView(web)
    val loader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
    web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; setGeolocationEnabled(true) }
    web.webViewClient = object : WebViewClient() {
      override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = loader.shouldInterceptRequest(r.url)
      // the bridge stays with our own pages: every other link opens outside the app
      override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
        if (r.url.host == "appassets.androidplatform.net") return false
        runCatching { startActivity(Intent(Intent.ACTION_VIEW, r.url)) }
        return true
      }
    }
    web.webChromeClient = object : WebChromeClient() {
      override fun onPermissionRequest(r: PermissionRequest) = runOnUiThread { r.grant(r.resources) }
      override fun onGeolocationPermissionsShowPrompt(o: String, c: GeolocationPermissions.Callback) = c.invoke(o, true, false)
    }
    bridge = Bridge(this) { js(it) }
    web.addJavascriptInterface(bridge, "JarvisNative")
    web.loadUrl("https://appassets.androidplatform.net/assets/web/index.html")
    val need = (arrayOf(P.RECORD_AUDIO, P.CAMERA, P.ACCESS_FINE_LOCATION, P.CALL_PHONE, P.READ_CONTACTS, P.ANSWER_PHONE_CALLS, P.READ_CALL_LOG) + (if (android.os.Build.VERSION.SDK_INT >= 33) arrayOf(P.POST_NOTIFICATIONS) else arrayOf()))
      .filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
    if (need.isNotEmpty()) requestPermissions(need.toTypedArray(), 1)
  }
  override fun onNewIntent(i: Intent) { super.onNewIntent(i); if (i.getBooleanExtra("wake", false)) js("window.jarvisWake&&jarvisWake()") }
  fun js(code: String) = runOnUiThread { web.evaluateJavascript(code, null) }
  override fun onDestroy() { bridge.close(); web.destroy(); super.onDestroy() }
}
