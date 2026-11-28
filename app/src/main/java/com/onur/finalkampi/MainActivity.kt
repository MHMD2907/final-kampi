// v1.0 – 2026-11-28: Final Kampı – assets/www içindeki uygulamayı çevrimdışı açan WebView
package com.onur.finalkampi

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient

class MainActivity : Activity() {
    private lateinit var web: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.parseColor("#1e3a8a")
        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#f4f6fb"))
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true   // ilerleme localStorage'da saklanır
        web.settings.allowFileAccess = true
        web.settings.textZoom = 100
        web.webChromeClient = WebChromeClient()   // confirm()/alert() pencereleri için
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                !request.url.toString().startsWith("file:///android_asset/")
        }
        setContentView(web)
        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl("file:///android_asset/www/index.html")
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // Uygulama içi geri: JS tarafı ekran yığınını yönetir; en baştaysak uygulamadan çık
        web.evaluateJavascript("(window.appBack && window.appBack()) ? '1' : '0'") { r ->
            if (r?.contains("1") != true) finish()
        }
    }
}
