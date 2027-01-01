package app.ascension;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import org.json.JSONObject;
import java.security.SecureRandom;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.*;
// The game is bundled in assets and served as https://localhost/, a domain Firebase accepts.
public class Main extends Activity {
  WebView web;
  boolean loaded;
  String pending;
  // Opens real Chrome (or the default browser). "state" ties the answer to this request.
  class Bridge {
    @JavascriptInterface public void google() {
      byte[] b = new byte[16];
      new SecureRandom().nextBytes(b);
      StringBuilder s = new StringBuilder();
      for (byte x : b) s.append(String.format("%02x", x & 255));
      getPreferences(0).edit().putString("state", s.toString()).apply();
      Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://ultimate-fighters-1.vercel.app/app-login.html?s=" + s));
      try { i.setPackage("com.android.chrome"); startActivity(i); }
      catch (Exception e) { i.setPackage(null); startActivity(i); }
    }
  }
  void receive(Intent i) {
    Uri u = i == null ? null : i.getData();
    if (u == null || !"ultimatefighters".equals(u.getScheme())) return;
    String want = getPreferences(0).getString("state", null);
    if (want == null || !want.equals(u.getQueryParameter("state"))) return;
    getPreferences(0).edit().remove("state").apply();
    pending = u.getQueryParameter("token");
    deliver();
  }
  void deliver() {
    if (!loaded || pending == null) return;
    web.evaluateJavascript("window.googleReturn&&googleReturn(" + JSONObject.quote(pending) + ")", null);
    pending = null;
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); receive(i); }
  @Override public void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(new Bridge(), "App");
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new WebViewClient() {
      @Override public void onPageFinished(WebView v, String url) { loaded = true; deliver(); }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (!"localhost".equals(r.getUrl().getHost())) return null;
        String p = r.getUrl().getPath().substring(1);
        if (p.length() == 0) p = "index.html";
        String type = p.endsWith(".js") ? "application/javascript" : p.endsWith(".json") ? "application/json" : "text/html";
        try { return new WebResourceResponse(type, "UTF-8", getAssets().open(p)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0])); }
      }
    });
    setContentView(web);
    web.loadUrl("https://localhost/index.html");
    receive(getIntent());
  }
  @Override public void onWindowFocusChanged(boolean f) {
    super.onWindowFocusChanged(f);
    if (f) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override public void onBackPressed() { moveTaskToBack(true); }
}
