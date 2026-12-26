package com.virnara.virlog;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0D1110"));

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setBackgroundColor(Color.parseColor("#0D1110"));
        webView.addJavascriptInterface(new AndroidBridge(this, root, webView), "AndroidBridge");

        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets windowInsets) {
                    Insets insets = windowInsets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.ime()
                    );
                    v.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                    return WindowInsets.CONSUMED;
                }
            });
        }

        setContentView(root);
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    public static class AndroidBridge {
        private final Activity activity;
        private final FrameLayout root;
        private final WebView webView;

        AndroidBridge(Activity activity, FrameLayout root, WebView webView) {
            this.activity = activity;
            this.root = root;
            this.webView = webView;
        }

        @JavascriptInterface
        public void shareText(final String title, final String content) {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent intent = new Intent(Intent.ACTION_SEND);
                    intent.setType("text/plain");
                    intent.putExtra(Intent.EXTRA_SUBJECT, title);
                    intent.putExtra(Intent.EXTRA_TEXT, content);
                    activity.startActivity(Intent.createChooser(intent, title));
                }
            });
        }

        @JavascriptInterface
        public void setLightMode(final boolean isLight) {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    int bg = Color.parseColor(isLight ? "#F4F6F5" : "#0D1110");
                    root.setBackgroundColor(bg);
                    webView.setBackgroundColor(bg);

                    if (Build.VERSION.SDK_INT >= 30) {
                        WindowInsetsController ctrl = activity.getWindow().getInsetsController();
                        if (ctrl != null) {
                            int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                     | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                            ctrl.setSystemBarsAppearance(isLight ? mask : 0, mask);
                        }
                    }
                }
            });
        }
    }
}
