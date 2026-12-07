package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.DateiAblage;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.junit.Test;
import static org.junit.Assert.*;

/** „Ablage in den Tresor umziehen“ (Klaus 03.12.2026): kopieren, prüfen, nie überschreiben, Kopf zuletzt, alter Ort bleibt. */
public final class AblageUmzugTest {
    static final String ID = "11111111-2222-4333-8444-555555555555";
    static String kopf(String id) { return "{\"format\":\"private-brain-vault\",\"version\":1,\"id\":\"" + id + "\"}"; }
    static void schreib(File d, String pfad, byte[] b) throws IOException { File f = new File(d, pfad); f.getParentFile().mkdirs(); Files.write(f.toPath(), b); }
    static File ablage() throws IOException {
        File d = Files.createTempDirectory("ablage-alt").toFile();
        schreib(d, "tresor.json", kopf(ID).getBytes(StandardCharsets.UTF_8));
        byte[] gross = new byte[300 * 1024]; for (int i = 0; i < gross.length; i++) gross[i] = (byte) (i * 13);
        schreib(d, "Anhänge/abc.pbv", gross);
        schreib(d, "Mails/m1.pbv", "mail".getBytes(StandardCharsets.UTF_8));
        schreib(d, "Katalog/k.pbv", "katalog".getBytes(StandardCharsets.UTF_8));
        new File(d, "Originale").mkdirs();
        return d;
    }
    static byte[] lies(File d, String p) throws IOException { return Files.readAllBytes(new File(d, p).toPath()); }

    @Test public void kopiertPrueftUndLaesstDenAltenOrt() throws Exception {
        File alt = ablage(), neu = Files.createTempDirectory("tresor-pb").toFile();
        long vorher = new File(alt, "Anhänge/abc.pbv").lastModified();
        AblageUmzug.Bericht b = AblageUmzug.kopieren(new DateiAblage(alt), new DateiAblage(neu), ID, null);
        assertEquals(4, b.dateien); assertEquals(4, b.kopiert);
        for (String p : new String[] {"tresor.json", "Anhänge/abc.pbv", "Mails/m1.pbv", "Katalog/k.pbv"}) assertArrayEquals(p, lies(alt, p), lies(neu, p));
        assertTrue("leerer Ordner Originale mitgenommen", new File(neu, "Originale").isDirectory());
        assertTrue("alter Ort bleibt", new File(alt, "tresor.json").isFile() && new File(alt, "Anhänge/abc.pbv").lastModified() == vorher);
        // Zweiter Lauf (Fortsetzen): nichts Neues, kein Fehler
        assertEquals(0, AblageUmzug.kopieren(new DateiAblage(alt), new DateiAblage(neu), ID, null).kopiert);
    }

    @Test public void kopfKommtZuletzt() throws Exception {
        File alt = ablage(), neu = Files.createTempDirectory("tresor-pb").toFile();
        try { AblageUmzug.kopieren(new DateiAblage(alt), new DateiAblage(neu), ID, (fertig, gesamt) -> fertig == gesamt - 1); fail("nicht abgebrochen"); }
        catch (IOException e) { assertEquals("ABLAGE_UMZUG_ABGEBROCHEN", e.getMessage()); }
        assertFalse("halber Umzug ist keine Ablage", new File(neu, "tresor.json").exists());
        assertTrue(new File(neu, "Anhänge/abc.pbv").isFile());
        // danach fortsetzen
        assertEquals(1, AblageUmzug.kopieren(new DateiAblage(alt), new DateiAblage(neu), ID, null).kopiert);
    }

    @Test public void ueberschreibtNie() throws Exception {
        File alt = ablage(), neu = Files.createTempDirectory("tresor-pb").toFile();
        schreib(neu, "Mails/m1.pbv", "andere".getBytes(StandardCharsets.UTF_8));
        try { AblageUmzug.kopieren(new DateiAblage(alt), new DateiAblage(neu), ID, null); fail("überschrieben"); }
        catch (IOException e) { assertEquals("ABLAGE_UMZUG_KONFLIKT", e.getMessage()); }
        assertArrayEquals("andere".getBytes(StandardCharsets.UTF_8), lies(neu, "Mails/m1.pbv"));
        assertFalse(new File(neu, "tresor.json").exists());
    }

    @Test public void fremdeAblageAmZielUndFalscheKennung() throws Exception {
        File alt = ablage(), neu = Files.createTempDirectory("tresor-pb").toFile();
        schreib(neu, "tresor.json", kopf("99999999-2222-4333-8444-555555555555").getBytes(StandardCharsets.UTF_8));
        try { AblageUmzug.kopieren(new DateiAblage(alt), new DateiAblage(neu), ID, null); fail(); }
        catch (IOException e) { assertEquals("ABLAGE_UMZUG_FREMD", e.getMessage()); }
        File leer = Files.createTempDirectory("tresor-pb").toFile();
        try { AblageUmzug.kopieren(new DateiAblage(alt), new DateiAblage(leer), "anders", null); fail(); }
        catch (IOException e) { assertEquals("ABLAGE_UMZUG_KEINE_ABLAGE", e.getMessage()); }
        assertEquals(0, leer.list().length);
    }
    /** Klaus 04.12.2026: fremde Ablage erkannt, freier Name „Private Brain alt“ (… alt 2, wenn schon belegt); eigene Ablage ist nicht fremd. */
    @Test public void fremdUndFreierName() throws Exception {
        File haupt = Files.createTempDirectory("tresor-haupt").toFile();
        schreib(haupt, "Private Brain/tresor.json", kopf("99999999-2222-4333-8444-555555555555").getBytes(StandardCharsets.UTF_8));
        DateiAblage ziel = new DateiAblage(new File(haupt, "Private Brain"));
        assertTrue(AblageUmzug.fremd(ziel, ID));
        assertFalse(AblageUmzug.fremd(ziel, "99999999-2222-4333-8444-555555555555"));
        assertFalse(AblageUmzug.fremd(new DateiAblage(Files.createTempDirectory("leer").toFile()), ID));
        assertEquals("Private Brain alt", AblageUmzug.freierName(new DateiAblage(haupt)));
        new File(haupt, "Private Brain alt").mkdirs();
        assertEquals("Private Brain alt 2", AblageUmzug.freierName(new DateiAblage(haupt)));
    }
}
