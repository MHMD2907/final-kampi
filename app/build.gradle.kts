// v1.3 – 2026-12-14: Final Kampı – sürüm 1.3 (sınav takvimi) | v1.2: ana sayfa düzeni | v1.1: sürüm 1.1 (kitap/vize PDF ekleme, ilerleme, tur) | v1.0 – 2026-11-28: çevrimdışı ders çalışma uygulaması (WebView)
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.onur.finalkampi"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.onur.finalkampi"
        minSdk = 24
        targetSdk = 34
        versionCode = 4
        versionName = "1.3"
    }
    signingConfigs {
        getByName("debug") {
            storeFile = file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }
    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    lint { checkReleaseBuilds = false; abortOnError = false }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
