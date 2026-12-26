package de.familyprojekt.privatebrain.pro;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import de.familyprojekt.tresor.Eintrag;
import de.familyprojekt.tresor.Fach;
import de.familyprojekt.tresor.SafAblage;
import de.familyprojekt.tresor.TresorOrdner;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Geräteseite des gemeinsamen Tresorordners für Private Brain Pro (Schritt D2, wie D1 in Workflow PDF Pro). Merkt die Ordnerfreigabe und auf Wunsch
 * den Hauptschlüssel (Android-Schlüsselspeicher). Die Ordnerschicht ist das byte-gleiche Paket de.familyprojekt.tresor,
 * die Regeln des Einzugs stehen in {@link TresorEinzug}. Eine Instanz für Speicherort- und Mail-Plugin; alles auf dem einen Tresor-Thread ({@link TresorFaden}).
 */
final class ProTresorordner {
    private static final String PREFS = "pb-tresorordner-v1", ALIAS = "private-brain-pro-tresorordner-merken-v1";
    private static ProTresorordner instance;
    static synchronized ProTresorordner get(Context context) { if (instance == null) instance = new ProTresorordner(context); return instance; }
    private final Context context;
    private SafAblage ablage;
    private volatile TresorOrdner offen;
    // Von Hand gesperrt (Tablet-Probe 2026-10-28: „Sperren“ öffnete sofort wieder, weil zustand() den gemerkten Schlüssel nahm).
    // Bis zum nächsten Entsperren von Hand oder App-Neustart öffnet der gemerkte Schlüssel nicht von selbst.
    private volatile boolean vonHandGesperrt;

    private ProTresorordner(Context context) { this.context = context.getApplicationContext(); }

    private SharedPreferences prefs() { return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
    boolean gewaehlt() { return prefs().contains("baum"); }
    /** Gemerkter Baum des Tresorordners (für die Ersatzschlüssel-Warnung) oder null. */
    String baum() { return prefs().getString("baum", null); }
    boolean istOffen() { return offen != null; }
    /** Der Nutzer will ausdrücklich entsperren oder einziehen: der gemerkte Schlüssel darf wieder öffnen. */
    void entsperrenGewuenscht() { vonHandGesperrt = false; }
    boolean vonHandGesperrt() { return vonHandGesperrt; }
    /** Ganzer Pfad des Tresorordners im Speicher (Leitfaden § 5), z. B. „Privat Brain Pro Hauptablageordner“. */
    String pfad() {
        String b = prefs().getString("baum", null); if (b == null) return "";
        try { String id = wurzel(Uri.parse(b)); return id.contains(":") ? id.substring(id.indexOf(':') + 1) : id; }
        catch (Exception e) { return ""; }
    }
    /** Dokument-Adresse des Tresorordners für „In Dateien öffnen“; null ohne gewählten Ordner. */
    Uri ordnerUri() {
        String b = prefs().getString("baum", null); if (b == null) return null;
        Uri t = Uri.parse(b); return DocumentsContract.buildDocumentUriUsingTree(t, wurzel(t));
    }
    /**
     * Dokumentkennung des Tresor-Hauptordners. Seit „Tresor einrichten – nur Speicher wählen“ (Klaus 2026-11-04) kann er
     * ein Ordner innerhalb der gewählten Freigabe sein ({@code wurzel}); ältere Verbindungen ohne Eintrag: die Freigabe selbst.
     */
    private String wurzel(Uri baum) {
        String w = prefs().getString("wurzel", "");
        return w == null || w.isEmpty() ? DocumentsContract.getTreeDocumentId(baum) : w;
    }

    private SafAblage ablage() throws IOException {
        if (ablage != null) return ablage;
        String baum = prefs().getString("baum", null);
        if (baum == null) throw new IOException("TRESOR_KEIN_ORDNER");
        Uri b = Uri.parse(baum);
        ablage = new SafAblage(context.getContentResolver(), b, wurzel(b));
        return ablage;
    }

    /** Prüft einen frisch gewählten Ordner, ohne ihn zu übernehmen. */
    String pruefen(Uri baum, String tresorId) throws IOException { return TresorFaden.laufIO(() -> pruefenDort(baum, tresorId)); }
    private String pruefenDort(Uri baum, String tresorId) throws IOException {
        return TresorEinzug.pruefen(new SafAblage(context.getContentResolver(), baum), tresorId);
    }

    void baumSetzen(Uri baum) throws IOException { TresorFaden.laufIO(() -> { baumSetzenDort(baum); return null; }); }
    private void baumSetzenDort(Uri baum) throws IOException { baumSetzen(baum, null); }

    /**
     * Tresor merken: die Freigabe {@code baum} und darin der Hauptordner {@code wurzel} (Dokumentkennung; null = die
     * Freigabe selbst, wie bisher). Wie Workflow PDF Pro {@code ProTresorordner.baumSetzen(baum, wurzel)}.
     */
    void baumSetzen(Uri baum, String wurzel) throws IOException { TresorFaden.laufIO(() -> { baumSetzenDort(baum, wurzel); return null; }); }
    private void baumSetzenDort(Uri baum, String wurzel) throws IOException {
        schliessen();
        String name = wurzel != null && !wurzel.isEmpty() ? wurzel : baum.getLastPathSegment() == null ? "" : baum.getLastPathSegment();
        if (name.contains(":")) name = name.substring(name.indexOf(':') + 1);
        if (wurzel != null && !wurzel.isEmpty() && name.contains("/")) name = name.substring(name.lastIndexOf('/') + 1);
        // Ein anderer Ordner: ein gemerkter Schlüssel gehört zum alten und wird vergessen.
        SharedPreferences.Editor e = prefs().edit().putString("baum", baum.toString()).putString("name", name).remove("merken").remove("kennung");
        if (wurzel != null && !wurzel.isEmpty()) e.putString("wurzel", wurzel); else e.remove("wurzel");
        if (!e.commit()) throw new IOException("TRESOR_NICHT_VERFUEGBAR");
        ablage = null;
    }

    /** Für „Ablage in den Tresor umziehen“: die Freigabe und der Hauptordner des gemeinsamen Tresors (nur lesen der Adresse). */
    Uri baumUri() { String b = prefs().getString("baum", null); return b == null ? null : Uri.parse(b); }
    SafAblage hauptAblage() throws IOException { return TresorFaden.laufIO(() -> hauptAblageDort()); }
    private SafAblage hauptAblageDort() throws IOException { return ablage(); }
    boolean vorhanden() throws IOException { return TresorFaden.laufIO(() -> vorhandenDort()); }
    private boolean vorhandenDort() throws IOException { return TresorOrdner.vorhanden(ablage()); }

    /** Passt der gespeicherte Ordner (noch) zum entsperrten App-Tresor? */
    String pruefung(String tresorId) throws IOException { return TresorFaden.laufIO(() -> pruefungDort(tresorId)); }
    private String pruefungDort(String tresorId) throws IOException { return TresorEinzug.pruefen(ablage(), tresorId); }

    /** Gemerkten Hauptschlüssel benutzen, falls vorhanden und passend. */
    boolean gemerktEntsperren() { try { return TresorFaden.lauf(() -> gemerktEntsperrenDort()); } catch (Exception e) { return false; } }
    private boolean gemerktEntsperrenDort() {
        if (offen != null) return true;
        if (!prefs().contains("merken")) return false;
        byte[] haupt = null;
        try {
            SafAblage a = ablage();
            String id = TresorOrdner.kennung(a);
            if (!id.equals(prefs().getString("kennung", ""))) return false;
            byte[] wert = Base64.decode(prefs().getString("merken", ""), Base64.NO_WRAP);
            SecretKey k = geraeteSchluessel(false);
            if (k == null || wert.length != 12 + 32 + 16) return false;
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(128, wert, 0, 12));
            c.updateAAD(geraetAad(id));
            haupt = c.doFinal(wert, 12, wert.length - 12);
            offen = TresorFaden.geoeffnet(TresorOrdner.mitHauptschluessel(a, TresorEinzug.APP, haupt));
            return true;
        } catch (Exception e) {
            offen = null; // passt nicht mehr (Passwort/Ersatz neu, anderer Ordner): von Hand entsperren
            return false;
        } finally { if (haupt != null) Arrays.fill(haupt, (byte) 0); }
    }

    /** Mit Passwort anlegen oder öffnen, dann den App-Tresor einziehen. */
    void mitPasswort(CharSequence passwort, boolean anlegen, boolean merken, Vault vault, boolean nurVerbinden) throws Exception { TresorFaden.lauf(() -> { mitPasswortDort(passwort, anlegen, merken, vault, nurVerbinden); return null; }); }
    private void mitPasswortDort(CharSequence passwort, boolean anlegen, boolean merken, Vault vault, boolean nurVerbinden) throws Exception {
        if (!nurVerbinden && !"PASST".equals(pruefung(vault.tresorId()))) throw new IOException("TRESOR_ORDNER_PASST_NICHT");
        TresorOrdner t = TresorFaden.geoeffnet(anlegen ? TresorOrdner.anlegen(ablage(), TresorEinzug.APP, passwort) : TresorOrdner.oeffnen(ablage(), TresorEinzug.APP, passwort));
        schliessen();
        vonHandGesperrt = false;
        offen = t;
        if (merken) merken(t);
        if (!nurVerbinden) einziehen(vault);
    }

    /** Einzug bei offenem Tresorordner (wiederholt ist kein Fehler; fremder Schlüssel im Fach: TRESOR_FACH_BELEGT). */
    void einziehen(Vault vault) throws Exception { TresorFaden.lauf(() -> { einziehenDort(vault); return null; }); }
    private void einziehenDort(Vault vault) throws Exception {
        if (offen == null) throw new IOException("TRESOR_GESPERRT");
        if (!"PASST".equals(pruefung(vault.tresorId()))) throw new IOException("TRESOR_ORDNER_PASST_NICHT");
        byte[] k = vault.tresorSchluessel();
        try { TresorEinzug.einziehen(offen, k); } finally { Arrays.fill(k, (byte) 0); }
    }

    JSONObject zustand(Vault vault) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(zustandDort(vault))); }
    private JSONObject zustandDort(Vault vault) throws Exception {
        SharedPreferences p = prefs();
        JSONObject z = new JSONObject().put("uebergaben", true).put("gewaehlt", p.contains("baum")).put("ordner", p.getString("name", "")).put("pfad", pfad()).put("gemerkt", p.contains("merken"));
        z.put("offen", offen != null).put("eingezogen", false);
        if (!p.contains("baum")) return z;
        try {
            SafAblage a = ablage();
            boolean da = TresorOrdner.vorhanden(a);
            z.put("erreichbar", true).put("vorhanden", da).put("fachDa", da && a.gibtEs(AndererTresor.FACH));
            if (vault != null && vault.configured()) z.put("pruefung", TresorEinzug.pruefen(a, vault.tresorId()));
            if (da) {
                String id = TresorOrdner.kennung(a);
                z.put("kennung", id);
                if (offen != null && !offen.id().equals(id)) { schliessen(); throw new IOException("TRESOR_UEBERGABE_FREMD"); }
                if (!vonHandGesperrt) gemerktEntsperren();
            } else { schliessen(); }
            z.put("offen", offen != null);
            if (offen != null) {
                z.put("eingezogen", TresorEinzug.eingezogen(offen));
                z.put("eintraege", TresorEinzug.eingezogen(offen) ? offen.eigenesVerzeichnis(TresorEinzug.FACH).size() : 0);
            }
        } catch (IOException e) { schliessen(); z.put("offen", false).put("erreichbar", false).put("problem", e.getMessage()); }
        return z;
    }

    /** Inhaltsverzeichnis des eigenen Fachs aus den Zeilen der Bibliothek (nur bei Änderung neu). */
    JSONObject verzeichnis(JSONArray zeilen, Vault vault) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(verzeichnisDort(zeilen, vault))); }
    private JSONObject verzeichnisDort(JSONArray zeilen, Vault vault) throws Exception {
        if (offen == null && (vonHandGesperrt || !gemerktEntsperren())) throw new IOException("TRESOR_GESPERRT");
        if (!TresorEinzug.eingezogen(offen)) throw new IOException("TRESOR_FACH_FEHLT");
        if (vault != null && !"PASST".equals(pruefung(vault.tresorId()))) throw new IOException("TRESOR_ORDNER_PASST_NICHT");
        List<Map<String, Object>> roh = new ArrayList<>();
        for (int i = 0; i < zeilen.length(); i++) roh.add(map(zeilen.getJSONObject(i)));
        List<Eintrag> neu = TresorEinzug.eintraege(roh);
        boolean geschrieben = TresorEinzug.schreibenWennGeaendert(offen, neu);
        return new JSONObject().put("geschrieben", geschrieben).put("eintraege", neu.size());
    }

    /** Inhaltsverzeichnis eines Fachs lesen (Pro-Umbau 12, „Überall suchen“): nur die Zeilen (Name, Art, Datum, Kurzfassung), nie Dateien. */
    JSONObject fachLesen(String slug) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(fachLesenDort(slug))); }
    private JSONObject fachLesenDort(String slug) throws Exception {
        if (offen == null && (vonHandGesperrt || !gemerktEntsperren())) throw new IOException("TRESOR_GESPERRT");
        Fach.nachSlug(slug); // unbekanntes Fach: IOException
        JSONArray liste = new JSONArray();
        for (Eintrag e : offen.verzeichnis(slug)) liste.put(new JSONObject(e.alsMap()));
        return new JSONObject().put("fach", slug).put("eintraege", liste);
    }

    /**
     * Mail-Aufbewahrung (Klaus 09.12.2026): welche Einträge des Fachs „Private Brain“ andere Pro-Apps übernommen haben. Ohne gewählten
     * Tresor „keiner“ (nichts zu beachten); gesperrt „gesperrt“ – dann räumt Private Brain nicht auf, weil es die Marken nicht kennt.
     */
    JSONObject aufbewahrungMarken() throws Exception { return TresorFaden.lauf(() -> mitHinweisen(aufbewahrungMarkenDort())); }
    private JSONObject aufbewahrungMarkenDort() throws Exception {
        if (!gewaehlt()) return new JSONObject().put("ort", "keiner").put("marken", new JSONArray());
        if (offen == null && (vonHandGesperrt || !gemerktEntsperren())) return new JSONObject().put("ort", "gesperrt");
        try { if (!TresorOrdner.vorhanden(ablage())) return new JSONObject().put("ort", "keiner").put("marken", new JSONArray()); }
        catch (IOException fern) { return new JSONObject().put("ort", "fern"); }
        return MailAufbewahrung.marken(offen);
    }

    /** Mail-Aufbewahrung: Kopie einer Mail ins eigene Fach „Private Brain/Mail/“ (gemeinsames Format, für die anderen Apps lesbar). */
    JSONObject kopieAblegen(byte[] eml, String name, long datum, String auszug, Vault vault) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(kopieAblegenDort(eml, name, datum, auszug, vault))); }
    private JSONObject kopieAblegenDort(byte[] eml, String name, long datum, String auszug, Vault vault) throws Exception {
        if (offen == null && (vonHandGesperrt || !gemerktEntsperren())) throw new IOException("TRESOR_GESPERRT");
        if (!TresorEinzug.eingezogen(offen)) throw new IOException("TRESOR_FACH_FEHLT");
        if (vault != null && !"PASST".equals(pruefung(vault.tresorId()))) throw new IOException("TRESOR_ORDNER_PASST_NICHT");
        return MailAufbewahrung.kopieAblegen(offen, eml, name, datum, auszug);
    }
    /** Kopie nach „Mail/“ oder „Papierkorb/“ verschieben bzw. endgültig löschen – nur bei offenem, passendem Tresor. */
    JSONObject kopieAendern(String verweis, String nach, Vault vault) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(kopieAendernDort(verweis, nach, vault))); }
    private JSONObject kopieAendernDort(String verweis, String nach, Vault vault) throws Exception {
        if (offen == null && (vonHandGesperrt || !gemerktEntsperren())) throw new IOException("TRESOR_GESPERRT");
        if (!offen.id().equals(TresorOrdner.kennung(ablage()))) throw new IOException("TRESOR_UEBERGABE_FREMD");
        if (vault != null && !"PASST".equals(pruefung(vault.tresorId()))) throw new IOException("TRESOR_ORDNER_PASST_NICHT");
        return "weg".equals(nach) ? MailAufbewahrung.kopieLoeschen(ablage(), verweis) : MailAufbewahrung.kopieVerschieben(ablage(), verweis, nach);
    }

    /** Nur eine App zur Zeit räumt auf (Private Brain Pro, Familienakte, Private Akte): Sperre im Fach „Private Brain“ des Tresors. */
    JSONObject aufraeumSperre(boolean nehmen, long ms) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(aufraeumSperreDort(nehmen, ms))); }
    private JSONObject aufraeumSperreDort(boolean nehmen, long ms) throws Exception {
        if (!gewaehlt()) return new JSONObject().put("ort", "keiner");
        SafAblage a;
        try { a = ablage(); if (!TresorOrdner.vorhanden(a)) return new JSONObject().put("ort", "keiner"); }
        catch (IOException fern) { return new JSONObject().put("ort", "fern"); }
        return MailAufbewahrung.sperre(a, context.getPackageName(), nehmen, ms, System.currentTimeMillis());
    }

    /** Rechnungsmail (.eml) ins Übergabefach „Eingang-BookLedgerPro/Mails/“ legen. */
    JSONObject mailAblegen(byte[] eml, String name, long datum, String auszug, Vault vault) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(mailAblegenDort(eml, name, datum, auszug, vault))); }
    private JSONObject mailAblegenDort(byte[] eml, String name, long datum, String auszug, Vault vault) throws Exception {
        if (offen == null && (vonHandGesperrt || !gemerktEntsperren())) throw new IOException("TRESOR_GESPERRT");
        if (vault != null && !"PASST".equals(pruefung(vault.tresorId()))) throw new IOException("TRESOR_ORDNER_PASST_NICHT");
        Eintrag e = TresorEinzug.mailAblegen(offen, name, datum, new java.io.ByteArrayInputStream(eml), auszug);
        return new JSONObject(e.alsMap());
    }

    // ---------- „Briefe aus der Familienakte holen“ (1.0.80): einmal aus einem anderen Tresor. Ort, Passwort und Freigabe werden nie gemerkt;
    // die feste Verbindung bleibt, wie sie ist. Abgehakt wird dort. Geschlossen, sobald die Seite fertig ist oder die App endet. ----------
    private TresorOrdner einmal;
    private String einmalOrt = "";
    /** An JEDE Antwort an die Oberfläche: ein unlesbares Inhaltsverzeichnis wird gezeigt, nie still übergangen (native-tresor-befund.js). */
    private JSONObject mitHinweisen(JSONObject r) throws Exception { return TresorFaden.mitHinweisen(r, offen, einmal, einmalOrt); }
    JSONObject hinweiseAn(JSONObject r) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(r)); }
    AndererTresor einmalFinden(Uri baum, String name) throws IOException { return TresorFaden.laufIO(() -> einmalFindenDort(baum, name)); }
    private AndererTresor einmalFindenDort(Uri baum, String name) throws IOException {
        String verbunden = "";
        try { if (gewaehlt() && TresorOrdner.vorhanden(ablage())) verbunden = TresorOrdner.kennung(ablage()); } catch (IOException fern) { /* der eigene fehlt gerade: zählt nicht */ }
        return AndererTresor.finden(new SafAblage(context.getContentResolver(), baum), name, verbunden);
    }
    JSONObject einmalOeffnen(AndererTresor f, String ort, CharSequence passwort) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(einmalOeffnenDort(f, ort, passwort))); }
    private JSONObject einmalOeffnenDort(AndererTresor f, String ort, CharSequence passwort) throws Exception {
        TresorOrdner t = TresorFaden.geoeffnet(TresorOrdner.oeffnen(f.ablage, TresorEinzug.APP, passwort));
        einmalSchliessen(); einmal = t; einmalOrt = ort;
        return ProVerbund.einmalLage(t, ort);
    }
    JSONObject einmalSchliessen() throws Exception { return TresorFaden.lauf(() -> mitHinweisen(einmalSchliessenDort())); }
    private JSONObject einmalSchliessenDort() throws Exception { if (einmal != null) einmal.close(); einmal = null; return new JSONObject().put("geschlossen", true); }

    JSONObject uebergabe(JSONObject args) throws Exception { return TresorFaden.lauf(() -> mitHinweisen(uebergabeDort(args))); }
    private JSONObject uebergabeDort(JSONObject args) throws Exception {
        if (einmal != null && einmal.id().equals(args.optString("vaultId"))) return ProVerbund.einmal(einmal, new OriginalFileStore(context), args);
        if (offen == null && (vonHandGesperrt || !gemerktEntsperren())) throw new IOException("TRESOR_GESPERRT");
        if (!offen.id().equals(TresorOrdner.kennung(ablage()))) throw new IOException("TRESOR_UEBERGABE_FREMD");
        return ProVerbund.call(offen, new OriginalFileStore(context), args);
    }

    private static Map<String, Object> map(JSONObject o) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (Iterator<String> k = o.keys(); k.hasNext(); ) {
            String s = k.next(); Object v = o.opt(s);
            if (v instanceof Number) v = ((Number) v).longValue();
            if (v instanceof String || v instanceof Long) m.put(s, v);
        }
        return m;
    }

    void sperren(boolean vergessen) { try { TresorFaden.lauf(() -> { sperrenDort(vergessen); return null; }); } catch (Exception e) { throw new IllegalStateException(e); } }
    private void sperrenDort(boolean vergessen) {
        schliessen();
        vonHandGesperrt = true;
        if (einmal != null) einmal.close(); einmal = null;
        if (vergessen) prefs().edit().remove("merken").remove("kennung").commit();
    }

    void schliessen() { try { TresorFaden.lauf(() -> { schliessenDort(); return null; }); } catch (Exception e) { throw new IllegalStateException(e); } }
    private void schliessenDort() { if (offen != null) offen.close(); offen = null; }

    // ---------- Hauptschlüssel im Android-Schlüsselspeicher (wie BookLedgerPro, eigener Alias) ----------
    private SecretKey geraeteSchluessel(boolean anlegen) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
        if (ks.containsAlias(ALIAS)) return (SecretKey) ks.getKey(ALIAS, null);
        if (!anlegen) return null;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
        return g.generateKey();
    }
    private static byte[] geraetAad(String id) { return ("familyprojekt-tresorordner|" + id + "|geraet|" + TresorEinzug.APP).getBytes(StandardCharsets.UTF_8); }
    private void merken(TresorOrdner t) throws Exception {
        byte[] haupt = t.hauptschluesselKopie();
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, geraeteSchluessel(true));
            c.updateAAD(geraetAad(t.id()));
            byte[] zu = c.doFinal(haupt), wert = new byte[12 + zu.length];
            System.arraycopy(c.getIV(), 0, wert, 0, 12); System.arraycopy(zu, 0, wert, 12, zu.length);
            if (!prefs().edit().putString("merken", Base64.encodeToString(wert, Base64.NO_WRAP)).putString("kennung", t.id()).commit()) throw new IOException("TRESOR_NICHT_VERFUEGBAR");
        } finally { Arrays.fill(haupt, (byte) 0); }
    }
}
