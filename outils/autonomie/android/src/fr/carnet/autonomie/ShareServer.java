package fr.carnet.autonomie;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/** Petit serveur HTTP en lecture seule. Ne sert que les fichiers déclarés, sur une seule interface réseau. */
final class ShareServer {
  static final class Item {
    final String type, name; final byte[] data; final File file;
    Item(String type, String name, byte[] data, File file) { this.type = type; this.name = name; this.data = data; this.file = file; }
    long size() { return file != null ? file.length() : data.length; }
  }

  private final Map<String, Item> items = new ConcurrentHashMap<>();
  private final ThreadPoolExecutor pool = new ThreadPoolExecutor(8, 8, 1, TimeUnit.SECONDS, new ArrayBlockingQueue<>(32), new ThreadPoolExecutor.DiscardPolicy());
  private final Set<Socket> open = ConcurrentHashMap.newKeySet();
  private ServerSocket socket;

  void put(String path, String type, String name, String text) { items.put(path, new Item(type, name, text.getBytes(StandardCharsets.UTF_8), null)); }
  void put(String path, String type, String name, File file) { items.put(path, new Item(type, name, null, file)); }

  String start(InetAddress address) throws IOException {
    IOException last = null;
    for (int port : new int[] {8080, 8081, 8088, 0}) {
      ServerSocket s = new ServerSocket();
      try { s.bind(new InetSocketAddress(address, port), 32); socket = s; break; }
      catch (IOException e) { last = e; s.close(); }
    }
    if (socket == null) throw last;
    final ServerSocket s = socket;
    Thread t = new Thread(() -> {
      while (!s.isClosed()) {
        try { Socket c = s.accept(); open.add(c); if (pool.isShutdown()) c.close(); else { int before = pool.getQueue().remainingCapacity(); if (before == 0) { open.remove(c); c.close(); } else pool.execute(() -> handle(c)); } }
        catch (IOException e) { if (s.isClosed()) return; }
      }
    }, "partage-wifi");
    t.setDaemon(true); t.start();
    return "http://" + address.getHostAddress() + ":" + s.getLocalPort() + "/";
  }

  void stop() {
    try { if (socket != null) socket.close(); } catch (IOException ignored) {}
    pool.shutdownNow();
    for (Socket c : open) try { c.close(); } catch (IOException ignored) {}
  }

  private void handle(Socket c) {
    try (Socket client = c) {
      client.setSoTimeout(10000);
      InputStream in = new BufferedInputStream(client.getInputStream());
      ByteArrayOutputStream head = new ByteArrayOutputStream();
      int b, tail = 0;
      while ((b = in.read()) >= 0) {
        head.write(b);
        if (head.size() > 16384) return;
        tail = b == '\n' ? tail + 1 : b == '\r' ? tail : 0;
        if (tail == 2) break;
      }
      String[] line = head.toString("ISO-8859-1").split("\r?\n", 2)[0].split(" ");
      OutputStream out = new BufferedOutputStream(client.getOutputStream(), 65536);
      if (line.length < 2 || !(line[0].equals("GET") || line[0].equals("HEAD"))) { header(out, "405 Method Not Allowed", "text/plain", 0, null); out.flush(); return; }
      String path = line[1].split("\\?", 2)[0];
      Item it = path.equals("/") ? new Item("text/html; charset=utf-8", null, home(), null) : items.get(path);
      if (it == null) { byte[] m = "Introuvable".getBytes(StandardCharsets.UTF_8); header(out, "404 Not Found", "text/plain; charset=utf-8", m.length, null); if (line[0].equals("GET")) out.write(m); out.flush(); return; }
      header(out, "200 OK", it.type, it.size(), it.name);
      if (line[0].equals("GET")) {
        if (it.data != null) out.write(it.data);
        else try (InputStream f = new FileInputStream(it.file)) { byte[] buf = new byte[65536]; int n; while ((n = f.read(buf)) > 0) out.write(buf, 0, n); }
      }
      out.flush();
    } catch (IOException ignored) { /* le client est parti */ }
    finally { open.remove(c); }
  }

  private static void header(OutputStream out, String status, String type, long size, String name) throws IOException {
    String h = "HTTP/1.1 " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + size + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n"
        + (name != null ? "Content-Disposition: attachment; filename=\"" + name + "\"\r\n" : "") + "\r\n";
    out.write(h.getBytes(StandardCharsets.ISO_8859_1));
  }

  private byte[] home() {
    StringBuilder s = new StringBuilder("<!DOCTYPE html><html lang=fr><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Partage du Carnet d'autonomie</title>"
        + "<style>body{margin:0;background:#ffcf0a;color:#14140f;font:18px/1.5 system-ui,sans-serif;padding:28px 20px}main{max-width:560px;margin:auto}h1{font-size:34px;line-height:1.1}a{display:block;background:#14140f;color:#fff;padding:16px;margin:12px 0 4px;border-radius:4px;font-weight:700;text-decoration:none}p{margin:0 0 16px}</style><main><h1>Carnet d'autonomie</h1><p>Vous êtes connecté au téléphone de la personne qui partage. Aucun accès Internet n'est nécessaire.</p>");
    link(s, "/carnet.html", "Lire l'archive maintenant", "S'ouvre dans ce navigateur, tant que vous restez connecté.");
    link(s, "/app.apk", "Installer sur Android", "Android demandera d'autoriser l'installation depuis le navigateur.");
    link(s, "/carnet-autonomie.html", "Télécharger l'outil complet", "Un seul fichier, à ouvrir dans un navigateur sur ordinateur ou Android.");
    link(s, "/archive-survie.txt", "Télécharger l'archive en texte", "Lisible partout, y compris sur iPhone.");
    link(s, "/partage-autonomie.txt", "Données personnelles partagées", "Lisible partout. Dans l'outil, ouvrez-le depuis « Recevoir ».");
    for (String p : new TreeSet<>(items.keySet())) if (p.endsWith(".zip")) link(s, p, "Fond de carte : " + p.substring(1, p.length() - 4).replaceFirst("^fond-de-carte-", "").replaceFirst("-[A-Za-z0-9]*$", "").replace('-', ' '), Math.max(1, Math.round(items.get(p).size() / 1e6)) + " Mo. À ouvrir depuis « Recevoir » dans l'outil.");
    return s.append("</main></html>").toString().getBytes(StandardCharsets.UTF_8);
  }

  private void link(StringBuilder s, String path, String title, String note) {
    if (items.containsKey(path)) s.append("<a href='").append(path).append("'>").append(title).append("</a><p>").append(note).append("</p>");
  }

  /** Adresse Wi-Fi ou point d'accès. Jamais l'interface mobile ni un VPN. */
  static InetAddress localAddress() throws SocketException {
    InetAddress best = null; int score = 0;
    for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
      if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
      String name = n.getName().toLowerCase(Locale.ROOT);
      if (name.matches(".*(rmnet|ccmni|pdp|wwan|radio|seth).*|(tun|ppp|v4-|dummy|clat|ipsec).*")) continue;
      int sc = name.matches("(ap|swlan|softap|wlan1|wlan2).*") ? 3 : name.startsWith("wlan") ? 2 : 1;
      for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && a.isSiteLocalAddress() && sc > score) { best = a; score = sc; }
    }
    return best;
  }
}
