package fr.carnet.autonomie;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Donne à l'application choisie (Bluetooth, Quick Share…) un accès en lecture au seul fichier partagé. */
public final class ShareProvider extends ContentProvider {
  static File dir(Context c) { File d = new File(c.getCacheDir(), "partage"); d.mkdirs(); return d; }
  static Uri uri(File f) { return new Uri.Builder().scheme("content").authority("fr.carnet.autonomie.partage").appendPath(f.getName()).build(); }

  private File file(Uri u) throws FileNotFoundException {
    String n = u.getLastPathSegment();
    if (n == null || !n.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,80}")) throw new FileNotFoundException();
    File f = new File(dir(getContext()), n);
    if (!f.isFile()) throw new FileNotFoundException();
    return f;
  }
  @Override public boolean onCreate() { return true; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    if (!"r".equals(mode)) throw new FileNotFoundException();
    return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
    try { File f = file(u); c.addRow(new Object[] {f.getName(), f.length()}); } catch (FileNotFoundException ignored) {}
    return c;
  }
  @Override public String getType(Uri u) {
    String n = String.valueOf(u.getLastPathSegment());
    return n.endsWith(".apk") ? "application/vnd.android.package-archive" : n.endsWith(".zip") ? "application/zip" : n.endsWith(".html") ? "text/html" : n.endsWith(".json") ? "application/json" : "text/plain";
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
