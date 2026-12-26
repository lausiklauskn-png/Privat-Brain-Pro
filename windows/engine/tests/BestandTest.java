package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import org.json.*;

/**
 * Bestand aus einer veröffentlichten Fassung: „schreiben“ läuft mit den Klassen jener Fassung, „lesen“ mit den heutigen.
 * tests/bestand-1.0.81.zip ist so entstanden (Quelle 2e4a5093, nur erfundene Texte, Passwort unten): git worktree dieser Quelle, dort
 * windows/engine/build.mjs, diese Datei gegen jene Klassen übersetzen, „schreiben <Ordner>“, die zwei Tresor-Ordner packen.
 * „lesen <Ordner> geraet“ nimmt dazu das alte Gerät mit seinem gemerkten Schlüssel (nur am Entstehungsort, die Pfade sind gemerkt).
 */
public final class BestandTest {
    static final String PASSWORT = "Erfunden-Bestand-2026";
    static int zahl;
    static void ok(boolean gut, String was) { if (!gut) throw new AssertionError(was); zahl++; System.out.println("PASS " + was); }
    static byte[] text(String s) { return ("Erfundener Text " + s).getBytes(StandardCharsets.UTF_8); }
    static String sha(byte[] b) throws Exception { return HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(b)); }
    static JSONObject o(Object... kv) { JSONObject r = new JSONObject(); for (int i = 0; i < kv.length; i += 2) r.put((String) kv[i], kv[i + 1]); return r; }

    /** Fester Schutz statt DPAPI, damit das alte Gerät danach noch aufgeht. */
    static final class Schutz implements DesktopState.Protection {
        final byte[] k = Arrays.copyOf(text("Schutz für die Probe, kein echter Schlüssel"), 32);
        public byte[] protect(String b, byte[] p) throws Exception { return VaultCrypto.seal(k, p, b.getBytes(StandardCharsets.UTF_8)); }
        public byte[] unprotect(String b, byte[] p) throws Exception { return VaultCrypto.open(k, p, b.getBytes(StandardCharsets.UTF_8)); }
    }
    final Path eigen, anderer, geraet, res; final OriginalFileStore originale; final DesktopService app; Path wahl; int fragen;
    BestandTest(Path dir, Path geraet, Path repo) throws Exception {
        eigen = dir.resolve("Family_Projekt_de"); anderer = dir.resolve("Meine Familienakte"); this.geraet = geraet; wahl = eigen;
        res = Files.createTempDirectory("pb-bestand-res-");
        for (String n : new String[]{"semantic-model.json", "caption-model.json", "meaning-models.json"}) Files.copy(repo.resolve("tools/native/" + n), res.resolve(n));
        Files.copy(repo.resolve("windows/gmail-desktop.json"), res.resolve("gmail-desktop.json"));
        originale = new OriginalFileStore(new DesktopState(geraet, new Schutz()));
        app = new DesktopService(new DesktopState(geraet, new Schutz()), res, (m, x) -> { fragen++; return switch (m) {
            case "folder" -> o("path", wahl.toString());
            case "password" -> o("password", PASSWORT, "repeat", PASSWORT, "notice", true, "remember", true);
            default -> throw new IOException("unexpected dialog " + m); }; });
    }
    JSONObject ruf(String m, JSONObject x) throws Exception { return app.call("ProVault", m, x); }
    JSONObject post(String id, Object... kv) throws Exception { return ruf("tresorUebergabe", o(kv).put("vaultId", id)); }
    JSONObject senden(String id, String n) throws Exception {
        byte[] b = text(n); String h = sha(b); JSONObject t = originale.begin(h, b.length, n + ".txt", "text/plain");
        if (!t.optBoolean("stored")) { originale.append(t.getString("ticket"), 0, b); originale.finish(t.getString("ticket")); }
        return post(id, "aktion", "senden", "vertrag", o("vertrag", Uebergaben.VERTRAG, "id", n, "quelle", "private-brain", "ziel", "familienakte", "dokumentId", h, "name", n + ".txt", "mime", "text/plain", "groesse", b.length, "sha256", h));
    }
    static void brief(TresorOrdner t, String n) throws Exception { new Uebergaben(t).senden("private-brain", n, n, "", n + ".txt", "text/plain", new ByteArrayInputStream(text(n))); }
    static JSONArray zeilen(int n) { JSONArray a = new JSONArray(); for (int i = 1; i <= n; i++) a.put(o("id", "zeile-" + i, "name", "Erfundene Datei " + i + ".pdf", "art", "application/pdf", "datum", 1700000000000L + i, "groesse", 100 + i, "sha256", "", "verweis", "", "auszug", "Auszug " + i)); return a; }
    /** Holt alles aus dem Eingang, prüft jeden Text und quittiert. */
    Set<String> holen(String id, boolean quittieren) throws Exception {
        Set<String> namen = new TreeSet<>(); JSONArray items = post(id, "aktion", "eingang").getJSONArray("items");
        for (int i = 0; i < items.length(); i++) {
            JSONObject x = items.getJSONObject(i), v = x.getJSONObject("vertrag"), r = post(id, "aktion", "lesen", "entryId", x.getString("entryId"));
            if (!r.getString("originalHash").equals(sha(text(v.getString("id"))))) throw new AssertionError("Text " + v);
            if (quittieren) post(id, "aktion", "quittieren", "entryId", x.getString("entryId"), "sha256", v.getString("sha256"));
            namen.add(v.getString("id"));
        }
        return namen;
    }

    /**
     * Die .pbv-Dateien der eigenen Ablage kennt das Paket nicht; für seine Leer-Prüfung sieht das eigene Fach leer aus. Fehlt dessen
     * Schlüsseldatei, darf nie ein neuer Schlüssel entstehen: nur ein Fehler, und das Einziehen legt den Schlüssel der Ablage wieder hin.
     */
    void eigenesFach(String von) throws Exception {
        ruf("choose", new JSONObject()); ruf("tresorEinziehen", new JSONObject()); ruf("tresorVerzeichnis", o("zeilen", zeilen(5)));
        Path fach = eigen.resolve("Tresorordner/fach-private-brain.json"), pbv = eigen.resolve("Private Brain/Katalog/00.pbv"), staende = eigen.resolve("Tresorordner/verzeichnis/private-brain"), beiseite = eigen.resolve("weg");
        Files.createDirectories(pbv.getParent()); Files.write(pbv, text("Ablage")); Files.move(staende, beiseite); Files.delete(fach);   // nur noch .pbv im Fach
        java.lang.reflect.Field feld = DesktopService.class.getDeclaredField("proTresor"); feld.setAccessible(true);
        String a = "", b = ""; try { ruf("tresorVerzeichnis", o("zeilen", zeilen(2))); } catch (Exception e) { a = String.valueOf(e.getMessage()); }
        try { ((DesktopProTresor) feld.get(app)).kopieAblegen(text("Mail"), "Erfunden.eml", 1700000000000L, ""); } catch (Exception e) { b = String.valueOf(e.getMessage()); }
        ok(a.equals("TRESOR_FACH_FEHLT") && b.equals("TRESOR_FACH_FEHLT") && !Files.exists(fach) && Files.exists(pbv), von + "eigenes Fach nur mit .pbv, Schlüsseldatei fehlt: Fehler beim Verzeichnis und bei der Mail-Kopie, nie ein neuer Schlüssel (" + a + ", " + b + ")");
        Files.move(beiseite, staende); ruf("tresorEinziehen", new JSONObject());
        ok(Files.exists(fach) && ruf("tresorZustand", new JSONObject()).getInt("eintraege") == 5, von + "Einziehen legt den Schlüssel der Ablage wieder hin, das alte Verzeichnis ist lesbar");
    }

    static void schreiben(Path dir, Path repo) throws Exception {
        BestandTest p = new BestandTest(dir, dir.resolve("geraet"), repo); Files.createDirectories(p.eigen); Files.createDirectories(p.anderer);
        try (TresorOrdner fa = TresorOrdner.anlegen(new DateiAblage(p.eigen.toFile()), "familienakte", PASSWORT); TresorOrdner fb = TresorOrdner.anlegen(new DateiAblage(p.anderer.toFile()), "familienakte", PASSWORT)) {
            for (int i = 1; i <= 3; i++) brief(fa, "brief-" + i); for (int i = 1; i <= 2; i++) brief(fb, "alt-" + i);
            p.ruf("choose", o("mode", "create")); JSONObject z = p.ruf("tresorEinziehen", new JSONObject()); ok(z.getBoolean("offen") && z.getBoolean("eingezogen"), "eingezogen");
            p.ruf("tresorVerzeichnis", o("zeilen", zeilen(4))); p.senden(fa.id(), "pb-1");
            JSONObject x = p.post(fa.id(), "aktion", "eingang").getJSONArray("items").getJSONObject(0); p.post(fa.id(), "aktion", "lesen", "entryId", x.getString("entryId"));
            p.post(fa.id(), "aktion", "quittieren", "entryId", x.getString("entryId"), "sha256", x.getJSONObject("vertrag").getString("sha256"));
        }
    }
    static void lesen(Path dir, Path repo, boolean altesGeraet) throws Exception {
        BestandTest p = new BestandTest(dir, altesGeraet ? dir.resolve("geraet") : Files.createTempDirectory("pb-bestand-neu-"), repo);
        String id = TresorOrdner.kennung(new DateiAblage(p.eigen.toFile())), von = altesGeraet ? "Gerät aus 1.0.81: " : "Bestand aus 1.0.81: ";
        JSONObject z;
        if (altesGeraet) { z = p.ruf("tresorZustand", new JSONObject()); ok(z.getBoolean("offen") && z.getBoolean("eingezogen") && z.getInt("eintraege") == 4 && p.fragen == 0, von + "öffnet mit dem gemerkten Schlüssel, ohne Frage, mit allen 4 Zeilen"); }
        else { z = p.ruf("tresorEinziehen", o("nurVerbinden", true)); ok(z.getBoolean("offen") && z.getInt("eintraege") == 4, von + "öffnet mit dem Passwort, alle 4 Zeilen da"); }
        ok(z.getJSONArray("tresorHinweise").isEmpty(), von + "kein Hinweis auf einen heilen Bestand");
        Set<String> da = p.holen(id, true); ok(da.equals(Set.of("brief-2", "brief-3")), von + "die zwei offenen Briefe kommen, der schon geholte nicht noch einmal " + da);
        ok(p.holen(id, true).isEmpty(), von + "danach ist der Eingang leer");
        p.senden(id, "pb-1"); p.senden(id, "pb-2"); p.senden(id, "pb-2");
        try (TresorOrdner fa = TresorOrdner.oeffnen(new DateiAblage(p.eigen.toFile()), "familienakte", PASSWORT)) {
            Set<String> dort = new TreeSet<>(); int n = 0; for (Eintrag e : fa.verzeichnis("eingang-familienakte")) { dort.add(e.name); n++; }
            ok(n == 2 && dort.equals(Set.of("pb-1.txt", "pb-2.txt")), von + "Senden: alt und neu genau einmal im Eingang der Familienakte " + dort);
            brief(fa, "brief-4");
        }
        ok(p.holen(id, true).equals(Set.of("brief-4")), von + "ein neuer Brief kommt an");
        if (altesGeraet) { p.ruf("tresorVerzeichnis", o("zeilen", zeilen(5))); ok(p.ruf("tresorZustand", new JSONObject()).getInt("eintraege") == 5, von + "das eigene Verzeichnis lässt sich weiter schreiben"); }
        // Fehlt der Schlüssel eines Fachs, in dem etwas liegt, wird nie ein zweiter angelegt.
        Path fach = p.eigen.resolve("Tresorordner/fach-eingang-familienakte.json"); byte[] weg = Files.readAllBytes(fach); Files.delete(fach); String code = "";
        try { p.senden(id, "pb-3"); } catch (Exception e) { code = String.valueOf(e.getMessage()); }
        ok(code.equals("TRESOR_FACH_SCHLUESSEL_FEHLT") && !Files.exists(fach), von + "fehlender Fach-Schlüssel: Fehler statt zweitem Schlüssel (" + code + ")"); Files.write(fach, weg);
        p.senden(id, "pb-3"); if (!altesGeraet) p.eigenesFach(von);
        p.wahl = p.anderer; JSONObject lage = p.ruf("tresorEinmal", new JSONObject());
        ok(lage.getInt("briefe") == 2 && lage.getJSONArray("tresorHinweise").isEmpty(), von + "der andere Tresor öffnet, 2 Briefe");
        ok(p.holen(TresorOrdner.kennung(new DateiAblage(p.anderer.toFile())), true).equals(Set.of("alt-1", "alt-2")), von + "beide Briefe daraus geholt");
        p.ruf("tresorEinmal", o("aktion", "schliessen"));
    }
    public static void main(String[] a) throws Exception {
        Path repo = Path.of(a[0]), dir = Path.of(a[2]);
        if (a[1].equals("schreiben")) schreiben(dir, repo);
        else {
            if (a[2].endsWith(".zip")) { Path ziel = Files.createTempDirectory("pb-bestand-"); try (var in = new java.util.zip.ZipInputStream(Files.newInputStream(dir))) { for (var e = in.getNextEntry(); e != null; e = in.getNextEntry()) { Path q = ziel.resolve(e.getName()).normalize(); if (!q.startsWith(ziel)) throw new IOException("zip"); if (e.isDirectory()) Files.createDirectories(q); else { Files.createDirectories(q.getParent()); Files.write(q, in.readAllBytes()); } } } dir = ziel; }
            lesen(dir, repo, a.length > 3 && a[3].equals("geraet")); System.out.println(zahl + " checks on data written by 1.0.81 passed.");
        }
        System.exit(0);
    }
}
