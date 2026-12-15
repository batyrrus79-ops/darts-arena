package pro.tyrnir.darts;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private WebView web;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xff0c1015);
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                         insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(ORIGIN)) {
                    String asset = url.substring(ORIGIN.length());
                    if (asset.matches("(board|page)[0-9]{1,2}[.]png")) {
                        try { return new WebResourceResponse("image/png", null, getAssets().open(asset)); }
                        catch (IOException ignored) {}
                    }
                }
                for (String file : new String[]{"index.html","app.js","app.css"}) {
                    if (url.equals(ORIGIN + file)) {
                        String mime = file.endsWith(".js") ? "application/javascript" :
                            file.endsWith(".css") ? "text/css" : "text/html";
                        try { return new WebResourceResponse(mime,"UTF-8",getAssets().open(file)); }
                        catch (IOException ignored) { break; }
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri uri = req.getUrl();
                if (req.isForMainFrame() && req.hasGesture() && "https".equals(uri.getScheme())
                        && "base.garant.ru".equals(uri.getHost())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (android.content.ActivityNotFoundException ignored) {}
                }
                return !uri.toString().startsWith(ORIGIN);
            }
        });
        setContentView(web);
        web.loadUrl(ORIGIN + "index.html");
    }
    @Override protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
