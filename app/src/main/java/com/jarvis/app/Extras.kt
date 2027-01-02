package com.jarvis.app
import android.content.*
import android.media.AudioManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.*
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.MediaStore
import android.provider.Settings
import java.io.File

object Extras {
  fun run(app: Context, action: String, arg: String, open: (Intent) -> Boolean): String {
    fun show(i: Intent, ok: String) = if (open(i)) ok else "Ye is phone par nahi khul paya."
    fun has(p: String) = app.checkSelfPermission(p) == android.content.pm.PackageManager.PERMISSION_GRANTED
    val me = Uri.parse("package:${app.packageName}")
    return when (action) {
      "device" -> "${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE}, ${Runtime.getRuntime().availableProcessors()} CPU cores, ${Build.SUPPORTED_ABIS.first()}."
      "network" -> {
        val cm = app.getSystemService(Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
        val c = cm.getNetworkCapabilities(cm.activeNetwork)
        if (c == null) "Internet connected nahi hai."
        else "${if (c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) "Wi-Fi" else "Mobile data"} se connected. Internet ${if (c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)) "chal raha hai" else "nahi chal raha"}."
      }
      "connected" -> "Audio devices: " + (app.getSystemService(Context.AUDIO_SERVICE) as AudioManager).getDevices(AudioManager.GET_DEVICES_OUTPUTS).map { it.productName.toString() }.distinct().joinToString()
      "currentapp" -> "Abhi ${ControlService.live?.currentApp() ?: "pata nahi, Accessibility on kijiye"} khula hai."
      "appinfo", "apps" -> {
        val pm = app.packageManager
        val all = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        val hits = all.filter { it.loadLabel(pm).toString().contains(arg, true) }
        if (action == "apps") "${hits.size} apps: " + hits.take(10).joinToString { it.loadLabel(pm).toString() }
        else hits.firstOrNull()?.let { show(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${it.activityInfo.packageName}")), "App information khol di.") } ?: "App nahi mili."
      }
      "usage" -> {
        val um = app.getSystemService(Context.USAGE_STATS_SERVICE) as android.app.usage.UsageStatsManager
        val day = java.util.Calendar.getInstance().apply { set(java.util.Calendar.HOUR_OF_DAY, 0); set(java.util.Calendar.MINUTE, 0) }.timeInMillis
        val top = um.queryAndAggregateUsageStats(day, System.currentTimeMillis()).values.filter { it.totalTimeInForeground > 60000 }.sortedByDescending { it.totalTimeInForeground }.take(5)
        if (top.isEmpty()) show(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS), "JARVIS ko usage access dijiye.")
        else "Aaj: " + top.joinToString { "${it.packageName.substringAfterLast('.')} ${it.totalTimeInForeground / 60000} minute" }
      }
      "notifications" -> NoteReader.live?.latest() ?: show(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS), "JARVIS ko notification access dijiye.")
      "missed" -> {
        if (!has(android.Manifest.permission.READ_CALL_LOG)) return "Call log permission dijiye."
        val names = mutableListOf<String>()
        app.contentResolver.query(CallLog.Calls.CONTENT_URI, arrayOf(CallLog.Calls.CACHED_NAME, CallLog.Calls.NUMBER), "${CallLog.Calls.TYPE}=${CallLog.Calls.MISSED_TYPE}", null, "${CallLog.Calls.DATE} DESC")
          ?.use { while (names.size < 5 && it.moveToNext()) names.add(it.getString(0) ?: it.getString(1) ?: "unknown") }
        if (names.isEmpty()) "Koi missed call nahi." else "Missed calls: " + names.joinToString()
      }
      "contact" -> show(Intent(Intent.ACTION_VIEW, Uri.withAppendedPath(ContactsContract.Contacts.CONTENT_FILTER_URI, Uri.encode(arg))), "$arg ka contact khol raha hoon.")
      "dial" -> show(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(arg)}")), "Number dial screen par hai.")
      "downloads" -> show(Intent(android.app.DownloadManager.ACTION_VIEW_DOWNLOADS), "Downloads khol raha hoon.")
      "photos" -> show(Intent(Intent.ACTION_VIEW, MediaStore.Images.Media.EXTERNAL_CONTENT_URI).setType("image/*"), "Photos khol raha hoon.")
      "files", "openfile", "filelist" -> {
        if (Build.VERSION.SDK_INT >= 30 && !Environment.isExternalStorageManager())
          return show(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, me), "All files access dijiye, phir dobara boliye.")
        val today = System.currentTimeMillis() - 86400000
        val found = listOf(Environment.DIRECTORY_DOWNLOADS, Environment.DIRECTORY_DOCUMENTS)
          .flatMap { Environment.getExternalStoragePublicDirectory(it).walk().maxDepth(3).filter(File::isFile).toList() }
          .filter { when (arg) { "pdf" -> it.extension.equals("pdf", true); "today" -> it.lastModified() > today; else -> it.name.contains(arg, true) } }
          .sortedByDescending { it.lastModified() }
        if (found.isEmpty()) return "Koi file nahi mili."
        if (action == "filelist") return "F:" + found.take(30).joinToString("\n") { it.name }
        if (action == "files") return "${found.size} files. " + found.take(5).joinToString { it.name }
        val file = found.first()
        val id = app.contentResolver.query(MediaStore.Files.getContentUri("external"), arrayOf("_id"), "_data=?", arrayOf(file.path), null)?.use { if (it.moveToFirst()) it.getLong(0) else null } ?: return "File open nahi ho payi."
        val type = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(file.extension.lowercase()) ?: "*/*"
        show(Intent(Intent.ACTION_VIEW).setDataAndType(MediaStore.Files.getContentUri("external", id), type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "${file.name} khol raha hoon.")
      }
      "selfcheck" -> listOf("Mic" to has(android.Manifest.permission.RECORD_AUDIO), "Contacts" to has(android.Manifest.permission.READ_CONTACTS),
        "Accessibility" to (ControlService.live != null), "Overlay" to Settings.canDrawOverlays(app), "Notifications" to (NoteReader.live != null),
        "Wake word" to (WakeService.live != null), "AI key" to !app.getSharedPreferences("jarvis", 0).getString("key", "").isNullOrEmpty())
        .joinToString(". ") { "${it.first} ${if (it.second) "theek" else "BAND"}" }
      "stopall" -> { app.stopService(Intent(app, WakeService::class.java)); "Emergency stop. Wake word band." }
      else -> "Ye command abhi nahi aati."
    }
  }
}
