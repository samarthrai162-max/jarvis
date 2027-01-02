package com.jarvis.app
import android.content.Context
import org.json.JSONObject
import java.io.File

// Fixed voice lines. Each is downloaded once and then played from the phone.
object Lines {
  const val VOICE = "g9fRvKN4vNRZ321eFyKM"
  private const val OPEN = "Theek hai, khol raha hoon."
  private const val SEARCH = "Theek hai, search kar raha hoon."
  private const val PLAY = "Theek hai, chala raha hoon."
  private const val DONE = "Theek hai, ho raha hai."
  private const val FAIL = "Maaf kijiye, ye nahi ho paya."
  private const val ACCESS = "Pehle Accessibility on kijiye."
  private const val PERMIT = "Iske liye permission dijiye."
  private const val CONFIRM = "Screen par confirm kijiye."
  val all = listOf("Haan boliye", "Haan boliye, main sun raha hoon.", OPEN, SEARCH, PLAY, DONE, FAIL, ACCESS, PERMIT, CONFIRM,
    "Torch on.", "Torch off.", "Volume up.", "Volume down.", "Volume mute.", "Phone mute kar diya.", "Phone unmute kar diya.",
    "Timer laga diya.", "Ho gaya.", "App band kar raha hoon.", "Call utha li.", "Call kaat di.", "Main yahan hoon.")

  // replies with names or song titles become a saved line; real information stays as it is
  fun short(text: String): String {
    fun has(p: String) = Regex(p, RegexOption.IGNORE_CASE).containsMatchIn(text)
    return when {
      text in all -> text
      text.length > 110 -> text
      has("accessibility") && has("kijiye") -> ACCESS
      has("permission|access dijiye|allow kijiye") -> PERMIT
      has("nahi mil|nahi khul|nahi ho p|nahi ho sak") -> FAIL
      has("confirm") -> CONFIRM
      has("search kar") -> SEARCH
      has("chala|dhoondh") -> PLAY
      has("khol (raha|di)") -> OPEN
      has("kar raha hoon|set karne|draft ready|kar diya") -> DONE
      else -> text
    }
  }

  fun file(app: Context, text: String): File {
    val hash = java.security.MessageDigest.getInstance("SHA-256").digest("$VOICE|$text".toByteArray()).joinToString("") { "%02x".format(it) }
    return File(app.filesDir, "voice-$hash.mp3")
  }

  // returns an empty string on success, otherwise the reason
  fun fetch(app: Context, text: String, key: String): String = try {
    val file = file(app, text)
    if (file.exists()) "" else {
      val c = java.net.URL("https://api.elevenlabs.io/v1/text-to-speech/$VOICE?output_format=mp3_44100_64").openConnection() as java.net.HttpURLConnection
      c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 5000; c.readTimeout = 10000
      c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("xi-api-key", key)
      c.outputStream.use { it.write(JSONObject().put("text", text).put("model_id", "eleven_flash_v2_5").toString().toByteArray()) }
      if (c.responseCode != 200) "ElevenLabs error ${c.responseCode}" else {
        val part = File.createTempFile("voice", ".part", app.cacheDir)
        c.inputStream.use { input -> part.outputStream().use { input.copyTo(it) } }
        if (part.renameTo(file)) "" else "Voice save nahi hui"
      }
    }
  } catch (e: Exception) { "ElevenLabs tak internet nahi pahuncha" }
}
