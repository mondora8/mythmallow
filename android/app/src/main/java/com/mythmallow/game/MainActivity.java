package com.mythmallow.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;

/**
 * Shows the web game from the files inside the app. They are served under the site's own address, so the
 * same code reaches the live match server at /api/ws, while everything else works without a connection.
 */
public class MainActivity extends Activity {
    static final String HOST = "mythmallow.vercel.app", HOME = "https://" + HOST + "/";
    static final int OLDEST_WEBVIEW = 88;
    static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css",
            "svg", "image/svg+xml", "png", "image/png", "woff2", "font/woff2", "txt", "text/plain");
    private FrameLayout root;
    private WebView web;
    private int restarts;
    private TextToSpeech tts;
    private volatile boolean voiceReady;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) { // colour the area beside a camera cutout instead of leaving a black strip
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        root = new FrameLayout(this);
        root.setBackgroundColor(0xff16bccb);
        root.setOnApplyWindowInsetsListener((v, in) -> { // keep the game clear of camera cutouts, and of the keyboard while typing a name
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = in.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            if (Build.VERSION.SDK_INT >= 28 && in.getDisplayCutout() != null) v.setPadding(in.getDisplayCutout().getSafeInsetLeft(), in.getDisplayCutout().getSafeInsetTop(), in.getDisplayCutout().getSafeInsetRight(), in.getDisplayCutout().getSafeInsetBottom());
            else v.setPadding(0, 0, 0, 0);
            return in;
        });
        setContentView(root);
        fullScreen();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS || tts == null) return;
            int r = tts.setLanguage(Locale.UK);
            if (r < 0) r = tts.setLanguage(Locale.ENGLISH);
            voiceReady = r >= 0;
        });
        open();
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "MythApp");
        web.setWebViewClient(new Client());
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(HOME);
        PackageInfo p = WebView.getCurrentWebViewPackage();
        int v = 999;
        try { if (p != null) v = Integer.parseInt(p.versionName.split("\\.")[0]); } catch (NumberFormatException e) { /* unusual version name: just try */ }
        if (v < OLDEST_WEBVIEW) new AlertDialog.Builder(this).setTitle("Update needed")
                .setMessage("Mythmallow needs a newer Android System WebView. Please update it in the Play Store, then open the game again.")
                .setPositiveButton("Okay", null).show();
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest q) {
            Uri u = q.getUrl();
            String path = u.getPath();
            if (!HOST.equals(u.getHost()) || path == null || path.startsWith("/api/")) return null;
            if (path.equals("/")) path = "/index.html";
            String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
            try {
                return new WebResourceResponse(type == null ? "application/octet-stream" : type, "utf-8", getAssets().open("www" + path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest q) { // the game is one page: anything else opens in the browser
            if (HOST.equals(q.getUrl().getHost())) return false;
            if ("https".equals(q.getUrl().getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, q.getUrl())); } catch (RuntimeException e) { /* no browser */ }
            return true;
        }

        @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) { // the system reclaimed the page: start it again, progress is saved
            if (w != web) return true;
            root.removeView(web);
            web.destroy();
            open();
            if (++restarts == 3) new AlertDialog.Builder(MainActivity.this).setTitle("Mythmallow keeps stopping")
                    .setMessage("Your phone's Android System WebView is not working properly. Updating it in the Play Store and restarting the phone usually helps.")
                    .setPositiveButton("Okay", null).show();
            return true;
        }
    }

    private final class Bridge {
        @JavascriptInterface public boolean speak(String text, float pitch, float rate, float volume) {
            if (!voiceReady) return false;
            tts.setPitch(pitch);
            tts.setSpeechRate(rate);
            Bundle b = new Bundle();
            b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume);
            return tts.speak(text, TextToSpeech.QUEUE_FLUSH, b, "zazz") == TextToSpeech.SUCCESS;
        }
        @JavascriptInterface public void hush() { if (voiceReady) tts.stop(); }
    }

    private void back() {
        web.evaluateJavascript("typeof appBack === 'function' && appBack()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    // Before Android 13; newer versions use the callback registered in onCreate.
    @android.annotation.SuppressLint("GestureBackNavigation") @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }

    @SuppressWarnings("deprecation") private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = root.getWindowInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else {
            root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) fullScreen(); }
    @Override protected void onPause() { if (voiceReady) tts.stop(); web.onPause(); web.pauseTimers(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.resumeTimers(); web.onResume(); }
    @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); if (tts != null) tts.shutdown(); tts = null; voiceReady = false; super.onDestroy(); }
}
