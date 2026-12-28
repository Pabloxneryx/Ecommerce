package fr.carnet.autonomie;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.provider.DocumentsContract;
import android.provider.Settings;
import android.view.WindowManager;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public final class MainActivity extends Activity {
  // Origine fictive en HTTPS : jamais contactée, toutes les réponses viennent de l'application.
  private static final String HOST = "carnet.invalid", HOME = "https://" + HOST + "/index.html", TUILES = "data.geopf.fr";
  private static final int PICK = 1, SAVE = 2, GPS = 3, MAX = 5_000_000;
  private WebView web;
  private ValueCallback<Uri[]> picker;
  private String toSave, received;
  private File toCopy;
  private OutputStream writing;
  private GeolocationPermissions.Callback gps;
  private boolean ready;
  private ShareServer server;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    // OpenFreeMap demande que l'application se nomme.
    s.setUserAgentString(s.getUserAgentString() + " CarnetAutonomie/1.3");
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("blob".equals(u.getScheme()) || "data".equals(u.getScheme())) return null;
        String p = u.getPath();
        if (HOST.equals(u.getHost()) && p != null && p.matches("/(index\\.html|qr\\.js|poi/[a-z0-9_]+\\.bin)")) try {
          return new WebResourceResponse(p.endsWith("html") ? "text/html" : p.endsWith("bin") ? "application/octet-stream" : "text/javascript", p.endsWith("bin") ? null : "utf-8", getAssets().open(p.substring(1)));
        } catch (IOException ignored) {}
        // Seule sortie vers Internet : le fond de carte et le relief, si la page les demande.
        if ("https".equals(u.getScheme()) && p != null && (TUILES.equals(u.getHost()) && "/wmts".equals(p) || "tiles.openfreemap.org".equals(u.getHost()) && p.startsWith("/planet") || "s3.amazonaws.com".equals(u.getHost()) && p.startsWith("/elevation-tiles-prod/terrarium/")) && "GET".equals(r.getMethod()) && !r.isForMainFrame()) return null;
        return new WebResourceResponse("text/plain", "utf-8", 404, "Hors ligne", null, new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (HOST.equals(u.getHost())) return false;
        if ("https".equals(u.getScheme()) || "http".equals(u.getScheme()) || "geo".equals(u.getScheme())) launch(new Intent(Intent.ACTION_VIEW, u));
        // Numéro prêt à appeler : c'est toujours la personne qui lance l'appel ou l'envoi.
        else if ("tel".equals(u.getScheme())) launch(new Intent(Intent.ACTION_DIAL, u));
        else if ("sms".equals(u.getScheme())) launch(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + u.getSchemeSpecificPart())));
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
        if (!("https://" + HOST).equals(origin.replaceAll("/$", ""))) { cb.invoke(origin, false, false); return; }
        if (located()) { cb.invoke(origin, true, false); return; }
        gps = cb;
        requestPermissions(new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, GPS);
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null);
        picker = cb;
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try { startActivityForResult(i, PICK); return true; } catch (ActivityNotFoundException e) { picker = null; return false; }
      }
    });
    web.loadUrl(HOME);
    if (state == null) receive(getIntent());
  }

  private boolean located() {
    return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
  }
  @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
    if (code == GPS && gps != null) { gps.invoke("https://" + HOST + "/", located(), false); gps = null; }
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); receive(i); }

  /** Fichier ou texte reçu d'une autre application. La page le valide et demande confirmation. */
  private void receive(Intent i) {
    if (i == null || !(Intent.ACTION_SEND.equals(i.getAction()) || Intent.ACTION_VIEW.equals(i.getAction()))) return;
    final Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM);
    final String t = i.getStringExtra(Intent.EXTRA_TEXT);
    new Thread(() -> {
      String text = t;
      if (u != null && "content".equals(u.getScheme())) try (InputStream in = getContentResolver().openInputStream(u)) {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n;
        while (in != null && (n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > MAX) throw new IOException("trop gros"); }
        text = o.toString("UTF-8");
      } catch (IOException | RuntimeException e) { text = null; }
      final String r = text;
      runOnUiThread(() -> { if (r == null) say("Fichier illisible."); else { received = r; deliver(); } });
    }).start();
  }
  private void deliver() {
    if (!ready || received == null || web == null) return;
    web.evaluateJavascript("recevoir(" + JSONObject.quote(received) + ")", null);
    received = null;
  }

  @Override protected void onActivityResult(int code, int result, Intent d) {
    Uri u = result == RESULT_OK && d != null ? d.getData() : null;
    if (code == PICK && picker != null) { picker.onReceiveValue(u == null ? null : new Uri[] {u}); picker = null; }
    if (code == SAVE) {
      final String t = toSave; toSave = null;
      final File f = toCopy; toCopy = null;
      if (f != null) new Thread(() -> {
        boolean ok = false;
        if (u != null) try (InputStream in = new FileInputStream(f); OutputStream o = getContentResolver().openOutputStream(u, "wt")) { copy(in, o); o.flush(); ok = true; } catch (IOException | RuntimeException e) { ok = false; }
        // Relit la copie : une clé retirée trop tôt ou pleine ne doit pas passer pour un succès.
        if (ok) try (InputStream a = new FileInputStream(f); InputStream b = getContentResolver().openInputStream(u)) { ok = same(a, b); } catch (IOException | RuntimeException e) { ok = false; }
        if (!ok && u != null) try { DocumentsContract.deleteDocument(getContentResolver(), u); } catch (Exception ignored) {}
        f.delete();
        final boolean r = ok; runOnUiThread(() -> { if (web != null) web.evaluateJavascript("fichierFini(" + r + ")", null); });
      }).start();
      if (u != null && t != null) try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(t.getBytes(StandardCharsets.UTF_8)); say("Fichier enregistré."); }
      catch (IOException | RuntimeException e) { say("Enregistrement impossible."); }
    }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(self.retour&&retour())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
  }
  @Override protected void onDestroy() { stopServer(); web.destroy(); web = null; super.onDestroy(); }

  private static int fill(InputStream in, byte[] b) throws IOException { int n = 0, r; while (n < b.length && (r = in.read(b, n, b.length - n)) > 0) n += r; return n; }
  private static boolean same(InputStream a, InputStream b) throws IOException {
    byte[] x = new byte[65536], y = new byte[65536];
    while (true) { int n = fill(a, x), m = fill(b, y); if (n != m) return false; for (int i = 0; i < n; i++) if (x[i] != y[i]) return false; if (n < x.length) return true; }
  }
  private static void copy(InputStream in, OutputStream o) throws IOException { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); }
  private void say(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }
  private void launch(Intent i) { try { startActivity(i); } catch (ActivityNotFoundException e) { say("Aucune application ne peut ouvrir ceci."); } }
  private synchronized void stopServer() { if (server != null) { server.stop(); server = null; } }
  private void send(File f, String mime) {
    Uri u = ShareProvider.uri(f);
    Intent i = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    i.setClipData(ClipData.newRawUri(f.getName(), u));
    runOnUiThread(() -> launch(Intent.createChooser(i, "Envoyer avec")));
  }

  /** Appelable seulement par la page embarquée : aucun autre contenu n'est chargé dans la WebView. */
  private final class Bridge {
    @JavascriptInterface public void ready() { runOnUiThread(() -> { ready = true; deliver(); }); }
    @JavascriptInterface public void share(String name, String mime, String text) {
      File f = new File(ShareProvider.dir(MainActivity.this), name.replaceAll("[^A-Za-z0-9._-]", "_"));
      try (OutputStream o = new FileOutputStream(f)) { o.write(text.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { runOnUiThread(() -> say("Espace insuffisant.")); return; }
      send(f, mime);
    }
    @JavascriptInterface public void shareApp() {
      File f = new File(ShareProvider.dir(MainActivity.this), "carnet-autonomie.apk");
      try (InputStream in = new FileInputStream(getApplicationInfo().sourceDir); OutputStream o = new FileOutputStream(f)) { copy(in, o); }
      catch (IOException e) { runOnUiThread(() -> say("Espace insuffisant.")); return; }
      send(f, "application/vnd.android.package-archive");
    }
    // Gros fichiers (fonds de carte) : reçus de la page par morceaux, écrits dans le cache privé.
    private File current;
    @JavascriptInterface public synchronized boolean fileBegin(String name) {
      fileEnd();
      File[] old = ShareProvider.dir(MainActivity.this).listFiles();
      if (old != null) for (File f : old) if (f.getName().endsWith(".zip") && f.lastModified() < System.currentTimeMillis() - 86400000L) f.delete();
      if (!name.matches("[a-z0-9][A-Za-z0-9-]{0,70}\\.zip")) return false;
      current = new File(ShareProvider.dir(MainActivity.this), name);
      try { writing = new BufferedOutputStream(new FileOutputStream(current)); return true; } catch (IOException e) { return false; }
    }
    @JavascriptInterface public synchronized boolean fileAppend(String b64) {
      if (writing == null) return false;
      try { writing.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (IOException | IllegalArgumentException e) { fileEnd(); current.delete(); return false; }
    }
    @JavascriptInterface public synchronized boolean fileEnd() {
      if (writing == null) return false;
      try { writing.close(); return true; } catch (IOException e) { current.delete(); return false; } finally { writing = null; }
    }
    private File made(String name) { File f = new File(ShareProvider.dir(MainActivity.this), new File(name).getName()); return f.getName().endsWith(".zip") && f.isFile() ? f : null; }
    @JavascriptInterface public void fileShare(String name) { File f = made(name); if (f != null) send(f, "application/zip"); }
    @JavascriptInterface public void fileSave(String name) {
      final File f = made(name);
      runOnUiThread(() -> {
        toCopy = f; toSave = null;
        try { if (f == null) throw new ActivityNotFoundException(); startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/zip").putExtra(Intent.EXTRA_TITLE, name), SAVE); }
        catch (ActivityNotFoundException e) { toCopy = null; web.evaluateJavascript("fichierFini(false)", null); }
      });
    }
    /** L'application elle-même, pour le kit de secours. */
    @JavascriptInterface public String apk() {
      try (InputStream in = new FileInputStream(getApplicationInfo().sourceDir)) { ByteArrayOutputStream o = new ByteArrayOutputStream(); copy(in, o); return Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP); } catch (IOException e) { return ""; }
    }
    @JavascriptInterface public void save(String name, String mime, String text) {
      runOnUiThread(() -> {
        toSave = text; toCopy = null;
        try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name), SAVE); }
        catch (ActivityNotFoundException e) { say("Aucun gestionnaire de fichiers."); }
      });
    }
    @JavascriptInterface public String startServer(String html, String txt, String pack, boolean app, String files) {
      synchronized (MainActivity.this) {
        stopServer();
        ShareServer s = new ShareServer();
        try {
          InetAddress a = ShareServer.localAddress();
          if (a == null) return "";
          if (!html.isEmpty()) s.put("/carnet.html", "text/html; charset=utf-8", null, html);
          if (!html.isEmpty()) s.put("/carnet-autonomie.html", "text/html; charset=utf-8", "carnet-autonomie.html", html);
          if (!txt.isEmpty()) s.put("/archive-survie.txt", "text/plain; charset=utf-8", "archive-survie.txt", txt);
          if (!pack.isEmpty()) s.put("/partage-autonomie.txt", "text/plain; charset=utf-8", "partage-autonomie.txt", pack);
          for (String n : files.split("\n")) { File f = made(n); if (f != null) s.put("/" + f.getName(), "application/zip", f.getName(), f); }
          if (app) s.put("/app.apk", "application/vnd.android.package-archive", "carnet-autonomie.apk", new File(getApplicationInfo().sourceDir));
          String url = s.start(a);
          server = s;
          runOnUiThread(() -> getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
          return url;
        } catch (IOException e) { s.stop(); return ""; }
      }
    }
    @JavascriptInterface public void stopServer() { MainActivity.this.stopServer(); runOnUiThread(() -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)); }
    @JavascriptInterface public void hotspot() {
      runOnUiThread(() -> {
        try { startActivity(new Intent().setClassName("com.android.settings", "com.android.settings.TetherSettings")); }
        catch (ActivityNotFoundException | SecurityException e) { launch(new Intent(Settings.ACTION_WIRELESS_SETTINGS)); }
      });
    }
    @JavascriptInterface public void print() {
      runOnUiThread(() -> {
        final PrintDocumentAdapter a = web.createPrintDocumentAdapter("carnet-autonomie");
        ((PrintManager) getSystemService(PRINT_SERVICE)).print("Carnet d'autonomie", new PrintDocumentAdapter() {
          @Override public void onStart() { a.onStart(); }
          @Override public void onLayout(PrintAttributes o, PrintAttributes n, CancellationSignal c, LayoutResultCallback r, Bundle b) { a.onLayout(o, n, c, r, b); }
          @Override public void onWrite(PageRange[] p, ParcelFileDescriptor d, CancellationSignal c, WriteResultCallback r) { a.onWrite(p, d, c, r); }
          @Override public void onFinish() { a.onFinish(); if (web != null) web.evaluateJavascript("finImpression()", null); }
        }, new PrintAttributes.Builder().build());
      });
    }
  }
}
