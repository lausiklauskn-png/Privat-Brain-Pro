package de.familyprojekt.modellablage;

// Erzeugt aus Mein-Mixarium paket/android/ModellAblagePlugin.java.vorlage @ 76326c5 (Nachtsitzung 01.12.2026). Abweichungen für
// Private Brain Pro (die App ersetzt den WebViewClient selbst und wird von Familienakte/Private Akte geerbt):
//  · load() setzt KEINEN eigenen WebViewClient; MainActivity ruft liefere()/isolation() über ModellAblageZugang (Reflexion).
//  · eigenes Paket, damit Apps, die das Paket privatebrain/pro übernehmen, diese Klasse (und androidx.webkit) nicht brauchen.
//  · COOP/COEP nur, wenn die Seite es einschaltet (isolation, nur bei Wahl „Auf dem Gerät“).
//  · bedeutungDa()/bedeutung(): das Bedeutungsmodell der App (e5-small) kann direkt aus dem Ordner gelesen werden.
//  · lage()/kannte(): ist der Ordner gerade nicht erreichbar, wird nichts zum Laden angeboten (24.12.2026).
//  · groesse()/sha256()/oeffne(): Lesezugang für Mittel/Groß der Bedeutungssuche (GeteilteStufe, Brief 02.12.2026); nur lesen.
// Gemeinsame Ablage der Sprachmodelle (Bauregel Sage docs/BAUREGEL_WHISPER_ABLAGE.md, gebaut 01.12.2026 in Mein Mixarium).
// Baustein für jede Pro-App: wortgleich übernehmen, nur {appId} wird ersetzt (paket/android/nachbessern.mjs).
//  · wahl         Ordnerwahl von Android (ACTION_OPEN_DOCUMENT_TREE), dauerhafte Erlaubnis, keine Sonderrechte.
//  · Lesen        https://localhost/_modellablage/<pfad> liefert die Datei aus dem gewählten Ordner an die WebView (Datenstrom, keine
//                 Kopie, nichts über die Capacitor-Brücke). Mit „Vary: *“, damit der Browser sie NICHT noch einmal zwischenspeichert.
//  · Schreiben    WebMessageListener „MxAblageSchreiben“: {"art":"auf","pfad"} · Binärstücke (oder "b64:…" bei alter WebView) · {"art":"zu"}.
//  · info, pruefsumme (SHA-256, gemerkt nach Größe und Datum), schreibeText, loeschen, umbenennen.
//  · Hauptseite mit COOP/COEP (credentialless), damit Whisper auf mehreren Kernen rechnen kann.
//  · Erlaubnis „mikrofon“ (RECORD_AUDIO) über checkPermissions/requestPermissions, damit die Seite VOR dem Öffnen des Mikrofons fragt.

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import android.util.Base64;
import android.webkit.WebResourceResponse;
import androidx.activity.result.ActivityResult;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.Bridge;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

@CapacitorPlugin(name = "ModellAblage", permissions = { @Permission(alias = "mikrofon", strings = { Manifest.permission.RECORD_AUDIO }) })
public class ModellAblagePlugin extends Plugin {
    static final String PFAD = "/_modellablage/";
    private final ExecutorService arbeit = Executors.newSingleThreadExecutor();
    private OutputStream aus = null;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("modellablage", Activity.MODE_PRIVATE); }
    private SharedPreferences prefs() { return prefs(getContext()); }
    private ContentResolver cr() { return getContext().getContentResolver(); }

    /** Der gewählte Ordner, nur solange die Erlaubnis noch gilt. */
    static Uri baum(Context c) {
        String s = prefs(c).getString("baum", null); if (s == null) return null;
        Uri u = Uri.parse(s);
        for (UriPermission p : c.getContentResolver().getPersistedUriPermissions()) if (p.getUri().equals(u) && p.isReadPermission()) return u;
        return null;
    }
    private Uri baum() { return baum(getContext()); }

    @Override
    public void load() {
        Bridge b = getBridge();
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(b.getWebView(), "MxAblageSchreiben", Collections.singleton("https://localhost"),
                (view, nachricht, herkunft, hauptRahmen, antwort) -> {
                    final byte[] bytes; final String text;
                    if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_ARRAY_BUFFER) && nachricht.getType() == WebMessageCompat.TYPE_ARRAY_BUFFER) { bytes = nachricht.getArrayBuffer(); text = null; }
                    else { bytes = null; text = nachricht.getData(); }
                    arbeit.execute(() -> {
                        String r;
                        try { schreibe(bytes, text); r = "ok"; } catch (Exception e) { r = "fehler:" + e.getMessage(); try { if (aus != null) aus.close(); } catch (Exception x) { } aus = null; }
                        final String rr = r;
                        getActivity().runOnUiThread(() -> antwort.postMessage(rr));
                    });
                });
        }
    }

    /* ---------- Ordner im Baum ---------- */
    static String wurzelId(Uri baum) { return DocumentsContract.getTreeDocumentId(baum); }
    /** {id, mime, groesse, datum} des Kindes mit diesem Namen, oder null. */
    private String[] kind(Uri baum, String elternId, String name) { return kind(getContext().getContentResolver(), baum, elternId, name); }
    static String[] kind(ContentResolver cr, Uri baum, String elternId, String name) {
        Uri kinder = DocumentsContract.buildChildDocumentsUriUsingTree(baum, elternId);
        try (Cursor c = cr.query(kinder, new String[] { Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE, Document.COLUMN_SIZE, Document.COLUMN_LAST_MODIFIED }, null, null, null)) {
            if (c == null) return null;
            while (c.moveToNext()) if (name.equals(c.getString(1))) return new String[] { c.getString(0), c.getString(2), String.valueOf(c.getLong(3)), String.valueOf(c.getLong(4)) };
        }
        return null;
    }
    private String[] finde(Uri baum, String pfad) { return finde(getContext().getContentResolver(), baum, pfad); }
    static String[] finde(ContentResolver cr, Uri baum, String pfad) {
        String id = wurzelId(baum); String[] k = new String[] { id, Document.MIME_TYPE_DIR, "0", "0" };
        for (String teil : pfad.split("/")) { if (teil.isEmpty()) continue; k = kind(cr, baum, k[0], teil); if (k == null) return null; }
        return k;
    }
    private String ordnerAnlegen(Uri baum, String pfad) throws Exception {
        String id = wurzelId(baum);
        for (String teil : pfad.split("/")) {
            if (teil.isEmpty()) continue;
            String[] k = kind(baum, id, teil);
            if (k == null) { Uri neu = DocumentsContract.createDocument(cr(), DocumentsContract.buildDocumentUriUsingTree(baum, id), Document.MIME_TYPE_DIR, teil); if (neu == null) throw new Exception("Ordner lässt sich nicht anlegen: " + teil); id = DocumentsContract.getDocumentId(neu); }
            else id = k[0];
        }
        return id;
    }
    private Uri dateiAnlegen(Uri baum, String pfad) throws Exception {
        int s = pfad.lastIndexOf('/'); String eltern = s < 0 ? "" : pfad.substring(0, s), name = pfad.substring(s + 1);
        String eid = ordnerAnlegen(baum, eltern);
        String[] alt = kind(baum, eid, name); if (alt != null) DocumentsContract.deleteDocument(cr(), DocumentsContract.buildDocumentUriUsingTree(baum, alt[0]));
        Uri neu = DocumentsContract.createDocument(cr(), DocumentsContract.buildDocumentUriUsingTree(baum, eid), "application/octet-stream", name);
        if (neu == null) throw new Exception("Datei lässt sich nicht anlegen: " + name);
        String[] k = kind(baum, eid, name);   /* manche Anbieter hängen eine Endung an: dann umbenennen */
        if (k == null) neu = DocumentsContract.renameDocument(cr(), neu, name);
        return neu;
    }
    static String mime(String pfad) { return pfad.endsWith(".json") ? "application/json" : pfad.endsWith(".txt") ? "text/plain" : "application/octet-stream"; }

    /** Antwort für https://localhost/_modellablage/<pfad> (pfad ohne Präfix, schon dekodiert wie Uri.getPath()). */
    public static WebResourceResponse liefere(Context c, String pfad) {
        Map<String, String> kopf = new HashMap<>();
        kopf.put("Access-Control-Allow-Origin", "*"); kopf.put("Cache-Control", "no-store"); kopf.put("Vary", "*");
        kopf.put("Cross-Origin-Resource-Policy", "cross-origin");
        ContentResolver cr = c.getContentResolver();
        try {
            Uri baum = baum(c); String[] k = baum == null ? null : finde(cr, baum, pfad);
            if (k == null || Document.MIME_TYPE_DIR.equals(k[1])) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", kopf, new ByteArrayInputStream(new byte[0]));
            kopf.put("Content-Length", k[2]);
            InputStream ein = cr.openInputStream(DocumentsContract.buildDocumentUriUsingTree(baum, k[0]));
            return new WebResourceResponse(mime(pfad), pfad.endsWith(".onnx") ? null : "utf-8", 200, "OK", kopf, ein);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 500, "Fehler", kopf, new ByteArrayInputStream(String.valueOf(e.getMessage()).getBytes()));
        }
    }

    private void schreibe(byte[] bytes, String text) throws Exception {
        if (bytes != null) { if (aus == null) throw new Exception("keine Datei offen"); aus.write(bytes); return; }
        if (text != null && text.startsWith("b64:")) { if (aus == null) throw new Exception("keine Datei offen"); aus.write(Base64.decode(text.substring(4), Base64.DEFAULT)); return; }
        JSONObject j = new JSONObject(text);
        if ("auf".equals(j.optString("art"))) {
            if (aus != null) { aus.close(); aus = null; }
            Uri baum = baum(); if (baum == null) throw new Exception("kein Ordner gewählt");
            aus = cr().openOutputStream(dateiAnlegen(baum, j.getString("pfad")), "w");
        } else if ("zu".equals(j.optString("art"))) { if (aus != null) { aus.flush(); aus.close(); } aus = null; }
    }


    /* ---------- Für MainActivity (über ModellAblageZugang) ---------- */
    /** COOP/COEP auf der Hauptseite? Nur, wenn die Seite es eingeschaltet hat (Wahl „Auf dem Gerät“); gilt ab dem nächsten Laden. */
    public static boolean isolation(Context c) { return prefs(c).getBoolean("isolation", false); }
    /** Das Bedeutungsmodell der App (Xenova/multilingual-e5-small, Stand 761b726) – wortgleich mit BEDEUTUNG in modellablage.mjs. */
    static final String BEDEUTUNG = "Bedeutungsmodelle/Xenova/multilingual-e5-small/";
    static final String[] BEDEUTUNG_KLEIN = { "config.json", "tokenizer.json", "tokenizer_config.json" };
    static final String BEDEUTUNG_GROSS = "onnx/model_quantized.onnx";
    static final String BEDEUTUNG_SHA = "f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193";
    static final long BEDEUTUNG_BYTES = 118308185L;
    /** Liegt das Bedeutungsmodell vollständig und mit passender Prüfsumme im gewählten Ordner? (Prüfsumme gemerkt nach Größe und Datum.) */
    public static boolean bedeutungDa(Context c) {
        try {
            Uri b = baum(c); if (b == null) return false; ContentResolver cr = c.getContentResolver();
            for (String d : BEDEUTUNG_KLEIN) if (finde(cr, b, BEDEUTUNG + d) == null) return false;
            String[] k = finde(cr, b, BEDEUTUNG + BEDEUTUNG_GROSS);
            if (k == null || Long.parseLong(k[2]) != BEDEUTUNG_BYTES) return false;
            return BEDEUTUNG_SHA.equals(sha(c, b, BEDEUTUNG + BEDEUTUNG_GROSS, k));
        } catch (Exception e) { return false; }
    }
    /** Datei des Bedeutungsmodells aus dem Ordner (rest = z. B. "onnx/model_quantized.onnx"); null, wenn nicht vollständig da. */
    public static WebResourceResponse bedeutung(Context c, String rest) {
        if (rest == null || rest.contains("..") || !bedeutungDa(c)) return null;
        return liefere(c, BEDEUTUNG + rest);
    }
    static String sha(Context c, Uri b, String pfad, String[] k) throws Exception {
        String schl = "sha:" + b + "|" + pfad + "|" + k[2] + "|" + k[3], gemerkt = prefs(c).getString(schl, null);
        if (gemerkt != null) return gemerkt;
        MessageDigest md = MessageDigest.getInstance("SHA-256"); byte[] puffer = new byte[1 << 20];
        try (InputStream ein = c.getContentResolver().openInputStream(DocumentsContract.buildDocumentUriUsingTree(b, k[0]))) { int n; while ((n = ein.read(puffer)) > 0) md.update(puffer, 0, n); }
        StringBuilder s = new StringBuilder(); for (byte x : md.digest()) s.append(String.format("%02x", x));
        prefs(c).edit().putString(schl, s.toString()).apply();
        return s.toString();
    }

    /** Ist der gewählte Ordner gerade da (Klaus 24.12.2026: „einmal geladen soll es bleiben“)? "keine" (nie gewählt), "erlaubnis" (Android hat
     *  die Freigabe zurückgenommen), "fern" (z. B. Karte nicht eingesteckt) oder "da". Nur lesen. */
    public static String lage(Context c) {
        if (prefs(c).getString("baum", null) == null) return "keine";
        Uri b = baum(c); if (b == null) return "erlaubnis";
        try (Cursor k = c.getContentResolver().query(DocumentsContract.buildDocumentUriUsingTree(b, wurzelId(b)), new String[] { Document.COLUMN_DOCUMENT_ID }, null, null, null)) {
            return k != null && k.moveToFirst() ? "da" : "fern";
        } catch (Exception e) { return "fern"; }
    }
    /** Lag diese Datei schon einmal geprüft im jetzt gewählten Ordner? (Aus der gemerkten Prüfsumme; gilt auch, wenn der Ordner gerade fehlt.) */
    public static boolean kannte(Context c, String pfad) {
        String b = prefs(c).getString("baum", null); if (b == null) return false;
        String anfang = "sha:" + Uri.parse(b) + "|" + pfad + "|";
        for (String k : prefs(c).getAll().keySet()) if (k.startsWith(anfang)) return true;
        return false;
    }

    /** Größe einer Datei im gewählten Ordner, -1 wenn sie fehlt (für GeteilteStufe über ModellAblageZugang). */
    public static long groesse(Context c, String pfad) {
        try { Uri b = baum(c); String[] k = b == null || pfad.contains("..") ? null : finde(c.getContentResolver(), b, pfad);
            return k == null || Document.MIME_TYPE_DIR.equals(k[1]) ? -1 : Long.parseLong(k[2]); } catch (Exception e) { return -1; }
    }
    /** SHA-256 einer Datei im gewählten Ordner (gemerkt nach Größe und Datum), "" wenn sie fehlt. */
    public static String sha256(Context c, String pfad) {
        try { Uri b = baum(c); String[] k = b == null || pfad.contains("..") ? null : finde(c.getContentResolver(), b, pfad);
            return k == null ? "" : sha(c, b, pfad, k); } catch (Exception e) { return ""; }
    }
    public static InputStream oeffne(Context c, String pfad) {
        try { Uri b = baum(c); String[] k = b == null || pfad.contains("..") ? null : finde(c.getContentResolver(), b, pfad);
            return k == null ? null : c.getContentResolver().openInputStream(DocumentsContract.buildDocumentUriUsingTree(b, k[0])); } catch (Exception e) { return null; }
    }

    @PluginMethod
    public void isolation(PluginCall call) {
        Boolean an = call.getBoolean("an", null);
        if (an != null) prefs().edit().putBoolean("isolation", an).apply();
        JSObject r = new JSObject(); r.put("an", isolation(getContext())); r.put("jetzt", false); call.resolve(r);
    }

    /* ---------- Aufrufe der Seite ---------- */
    @PluginMethod
    public void stand(PluginCall call) {
        JSObject r = new JSObject(); Uri b = baum();
        r.put("gewaehlt", b != null); r.put("lage", lage(getContext()));
        r.put("ort", b != null ? prefs().getString("ort", "") : "");
        r.put("schreiben", WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER));
        r.put("binaer", WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_ARRAY_BUFFER));
        call.resolve(r);
    }

    /** Orte, deren Freigabe die App dauerhaft braucht (gleich ProVaultPlugin.FREIGABEN; hier ohne Abhängigkeit vom App-Paket). */
    static final String[][] FREIGABEN = {{"vault-v1", "tree"}, {"pb-tresorordner-v1", "baum"}, {"pb_sicherung", "backup_uri"}, {"pb_sicherung", "zweit_uri"}, {"modellablage", "baum"}};
    static boolean freigabeInGebrauch(Context c, Uri u) {
        String s = u.toString();
        for (String[] o : FREIGABEN) if (s.equals(c.getSharedPreferences(o[0], Activity.MODE_PRIVATE).getString(o[1], ""))) return true;
        // Arbeitstisch (Klaus 04.12.2026): Orte der Akte in derselben Hülle (gleich privatebrain/pro/FremdeOrte, ohne Abhängigkeit).
        if (s.equals(c.getSharedPreferences("private-akte-pro-tresor", Activity.MODE_PRIVATE).getString("uri", ""))) return true;
        for (Object v : c.getSharedPreferences("pb_fremde_orte", Activity.MODE_PRIVATE).getAll().values())
            if (v instanceof String) for (String z : ((String) v).split("\n")) if (s.equals(z)) return true;
        return false;
    }
    static void freigabeZurueck(Context c, Uri u) {
        if (freigabeInGebrauch(c, u)) return;
        try { c.getContentResolver().releasePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); } catch (Exception e) { }
    }

    @PluginMethod
    public void wahl(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        startActivityForResult(call, i, "wahlFertig");
    }

    @ActivityCallback
    private void wahlFertig(PluginCall call, ActivityResult ergebnis) {
        if (call == null) return;
        Intent d = ergebnis.getData();
        if (ergebnis.getResultCode() != Activity.RESULT_OK || d == null || d.getData() == null) { call.reject("abgebrochen"); return; }
        Uri u = d.getData();
        try {
            cr().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            String alt = prefs().getString("baum", null);
            String ort = "";
            try (Cursor c = cr().query(DocumentsContract.buildDocumentUriUsingTree(u, wurzelId(u)), new String[] { Document.COLUMN_DISPLAY_NAME }, null, null, null)) { if (c != null && c.moveToFirst()) ort = c.getString(0); }
            // Abweichung von der Vorlage (Mein-Mixarium), Plan „Ein Arbeitsplatz“ 03.12.2026, Lehre Private Brain Pro 1.0.67: erst prüfen,
            // dann umstellen; eine Freigabe geht nur zurück, wenn kein anderer Teil der App (Ablage, Tresor, Backup, Auto-Backup) den
            // Ordner benutzt. Vorher gab die Vorlage die alte Freigabe ungeprüft zurück – auch dann, wenn die neue Wahl abgewiesen wurde.
            if ("Whisper-Sprachmodelle".equals(ort) || "Bedeutungsmodelle".equals(ort)) {
                if (!u.toString().equals(alt)) freigabeZurueck(getContext(), u);
                call.reject("Bitte den Ort darüber wählen, nicht den Ordner „" + ort + "“ selbst."); return;
            }
            prefs().edit().putString("baum", u.toString()).putString("ort", ort).apply();
            if (alt != null && !alt.equals(u.toString())) freigabeZurueck(getContext(), Uri.parse(alt));
            JSObject r = new JSObject(); r.put("ort", ort); call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void info(PluginCall call) {
        arbeit.execute(() -> {
            JSObject r = new JSObject();
            try { Uri b = baum(); String[] k = b == null ? null : finde(b, call.getString("pfad", ""));
                r.put("da", k != null); r.put("ordner", k != null && Document.MIME_TYPE_DIR.equals(k[1])); r.put("groesse", k == null ? 0 : Long.parseLong(k[2])); call.resolve(r); }
            catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        });
    }

    @PluginMethod
    public void pruefsumme(PluginCall call) {
        arbeit.execute(() -> {
            try {
                Uri b = baum(); String pfad = call.getString("pfad", ""); String[] k = b == null ? null : finde(b, pfad);
                JSObject r = new JSObject();
                if (k == null) { r.put("sha256", ""); call.resolve(r); return; }
                r.put("sha256", sha(getContext(), b, pfad, k)); call.resolve(r);
            } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        });
    }

    @PluginMethod
    public void schreibeText(PluginCall call) {
        arbeit.execute(() -> {
            try { Uri b = baum(); if (b == null) throw new Exception("kein Ordner gewählt");
                try (OutputStream o = cr().openOutputStream(dateiAnlegen(b, call.getString("pfad", "")), "w")) { o.write(call.getString("text", "").getBytes("UTF-8")); }
                call.resolve(); }
            catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        });
    }

    @PluginMethod
    public void loeschen(PluginCall call) {
        arbeit.execute(() -> {
            try { Uri b = baum(); String[] k = b == null ? null : finde(b, call.getString("pfad", ""));
                JSObject r = new JSObject(); r.put("geloescht", k != null && DocumentsContract.deleteDocument(cr(), DocumentsContract.buildDocumentUriUsingTree(b, k[0]))); call.resolve(r); }
            catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        });
    }

    /** Benennt im selben Ordner um. Liegt dort schon etwas unter dem neuen Namen, bleibt alles, wie es ist: {ok:false, vorhanden:true}. */
    @PluginMethod
    public void umbenennen(PluginCall call) {
        arbeit.execute(() -> {
            try {
                Uri b = baum(); String pfad = call.getString("pfad", ""), name = call.getString("name", "");
                int s = pfad.lastIndexOf('/'); String eltern = s < 0 ? "" : pfad.substring(0, s);
                String[] e = finde(b, eltern), k = finde(b, pfad); JSObject r = new JSObject();
                if (e == null || k == null) { r.put("ok", false); call.resolve(r); return; }
                if (kind(b, e[0], name) != null) { r.put("ok", false); r.put("vorhanden", true); call.resolve(r); return; }
                Uri neu = DocumentsContract.renameDocument(cr(), DocumentsContract.buildDocumentUriUsingTree(b, k[0]), name);
                r.put("ok", neu != null && kind(b, e[0], name) != null); call.resolve(r);
            } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
        });
    }
}
