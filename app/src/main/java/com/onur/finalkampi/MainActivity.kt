// v1.1 – 2026-12-14: Final Kampı – + PDF seçme (kitap/vize ekleme için dosya seçici)
// v1.0 – 2026-11-28: Final Kampı – assets/www içindeki uygulamayı çevrimdışı açan WebView
package com.onur.finalkampi

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.graphics.Color
import android.os.Bundle
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private val PICK_PDF = 4242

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
        web.webChromeClient = object : WebChromeClient() {   // confirm()/alert() pencereleri + PDF seçme
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCb?.onReceiveValue(null)
                fileCb = cb
                val i = Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/pdf"
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                }
                return try { startActivityForResult(Intent.createChooser(i, "PDF seç"), PICK_PDF); true }
                catch (e: Exception) { fileCb = null; false }
            }
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                !request.url.toString().startsWith("file:///android_asset/")
        }
        setContentView(web)
        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl("file:///android_asset/www/index.html")
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != PICK_PDF) { super.onActivityResult(requestCode, resultCode, data); return }
        var res: Array<Uri>? = null
        if (resultCode == RESULT_OK && data != null) {
            val clip = data.clipData
            res = if (clip != null && clip.itemCount > 0) Array(clip.itemCount) { clip.getItemAt(it).uri }
                  else data.data?.let { arrayOf(it) }
        }
        fileCb?.onReceiveValue(res)
        fileCb = null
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
