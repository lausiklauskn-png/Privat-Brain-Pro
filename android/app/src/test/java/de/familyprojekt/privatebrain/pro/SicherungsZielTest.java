package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.DateiAblage;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.json.JSONArray;
import org.junit.Test;
import static org.junit.Assert.*;

/** Backup an einen gewählten Ordner (Klaus 03.12.2026): schreiben, lesen, und Aufräumen nur eigener Sicherungen. */
public final class SicherungsZielTest {
    static final String EIGEN = "PrivateBrainPro_Vollsicherung_2026-12-03T10-00-00Z_verschluesselt";
    static final String KENNUNG = "abcd1234-0000-4000-8000-000000000001";
    static String marke(String kennung) { return "{\"format\":\"familienakte-zweiter-ort\",\"kennung\":\"" + kennung + "\",\"ziel\":\"zweit\",\"erstellt\":\"2026-12-03T10:00:00Z\"}"; }

    static void schreib(SicherungsZiel z, DateiAblage a, String pfad, byte[] b) throws Exception {
        String t = z.beginn(a, pfad); z.teil(t, b); assertEquals(b.length, z.ende(t));
    }

    @Test public void schreibtLiestUndRaeumtNurEigeneAuf() throws Exception {
        File d = Files.createTempDirectory("ssd-backup").toFile();
        DateiAblage a = new DateiAblage(d); SicherungsZiel z = new SicherungsZiel();
        // Fremdes auf der SSD: ein Ordner der Familienakte und Klaus' eigene Dateien
        new File(d, "Familienakte_Vollsicherung_2026-12-01T10-00-00Z_verschluesselt").mkdirs();
        Files.write(new File(d, "Urlaub.jpg").toPath(), new byte[] {1, 2, 3});
        z.ordner(a, EIGEN);
        byte[] gross = new byte[5 * 1024 * 1024]; for (int i = 0; i < gross.length; i++) gross[i] = (byte) i;
        schreib(z, a, EIGEN + "/00001.fav", gross);
        schreib(z, a, EIGEN + "/Zweiter_Ort.json", marke(KENNUNG).getBytes(StandardCharsets.UTF_8));
        assertArrayEquals(java.util.Arrays.copyOfRange(gross, 4096, 4096 + 1000), z.lesen(a, EIGEN + "/00001.fav", 4096, 1000, true));
        assertEquals(gross.length, z.groesse(a, EIGEN + "/00001.fav", true));
        JSONArray l = z.liste(a);
        assertEquals("nur eigene Sicherungsordner", 1, l.length());
        assertTrue(l.getJSONObject(0).getString("marke").contains(KENNUNG));
        // falsche Pfade: kein Ausbruch, keine fremden Namen
        for (String p : new String[] {"../x/00001.fav", EIGEN + "/../Urlaub.jpg", "Urlaub.jpg", EIGEN + "/a/00001.fav", "Familienakte_Vollsicherung_2026-12-01T10-00-00Z_verschluesselt/00001.fav"}) {
            try { z.beginn(a, p); fail("angenommen: " + p); } catch (java.io.IOException e) { assertEquals("SICHERUNG_PFAD", e.getMessage()); }
        }
        // überschreibt nie
        try { z.beginn(a, EIGEN + "/00001.fav"); fail(); } catch (java.io.IOException e) { assertEquals("TRESOR_DATEI_DA", e.getMessage()); }
        // fremde Kennung → bleibt
        try { z.entfernen(a, EIGEN, "ffff0000-0000-4000-8000-000000000009"); fail(); } catch (java.io.IOException e) { assertEquals("SICHERUNG_FREMD", e.getMessage()); }
        // fremder Ordnername → bleibt
        try { z.entfernen(a, "Familienakte_Vollsicherung_2026-12-01T10-00-00Z_verschluesselt", KENNUNG); fail(); } catch (java.io.IOException e) { assertEquals("SICHERUNG_PFAD", e.getMessage()); }
        // eigener Ordner mit fremder Datei darin → bleibt ganz
        Files.write(new File(d, EIGEN + "/notiz.txt").toPath(), new byte[] {1});
        try { z.entfernen(a, EIGEN, KENNUNG); fail(); } catch (java.io.IOException e) { assertEquals("SICHERUNG_FREMD", e.getMessage()); }
        assertTrue(new File(d, EIGEN + "/00001.fav").isFile());
        new File(d, EIGEN + "/notiz.txt").delete();
        z.entfernen(a, EIGEN, KENNUNG);
        assertFalse(new File(d, EIGEN).exists());
        assertTrue(new File(d, "Urlaub.jpg").isFile());
        assertTrue(new File(d, "Familienakte_Vollsicherung_2026-12-01T10-00-00Z_verschluesselt").isDirectory());
    }

    @Test public void einlesenNurDateinamenDerSicherung() throws Exception {
        File d = Files.createTempDirectory("einlesen").toFile();
        Files.write(new File(d, "Vollsicherung_Verschluesselt.json").toPath(), "{}".getBytes(StandardCharsets.UTF_8));
        Files.write(new File(d, "geheim.txt").toPath(), new byte[] {9});
        DateiAblage a = new DateiAblage(d); SicherungsZiel z = new SicherungsZiel();
        assertEquals(1, z.dateien(a).length());
        assertEquals("{}", new String(z.lesen(a, "Vollsicherung_Verschluesselt.json", 0, 100, false), StandardCharsets.UTF_8));
        try { z.lesen(a, "geheim.txt", 0, 10, false); fail(); } catch (java.io.IOException e) { assertEquals("SICHERUNG_PFAD", e.getMessage()); }
    }
}
