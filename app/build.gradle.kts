plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
android {
  namespace = "com.jarvis.app"; compileSdk = 35
  defaultConfig { applicationId = "com.samarth.jarvis"; minSdk = 26; targetSdk = 35; versionCode = 10; versionName = "10.0" }
  signingConfigs { getByName("debug") { storeFile = file("jarvis.p12"); storePassword = "android"; keyAlias = "jarvis"; keyPassword = "android"; storeType = "PKCS12" } }
  compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
  kotlinOptions { jvmTarget = "17" }
}
dependencies { implementation("androidx.webkit:webkit:1.12.1"); implementation("net.java.dev.jna:jna:5.13.0@aar"); implementation("com.alphacephei:vosk-android:0.3.47@aar") }
