package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.DateiAblage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import org.junit.Test;
import static org.junit.Assert.*;

/** „Wohin sicherst du?“ (Klaus 03.12.2026): nur Speicher wählen, fester Ordner, nie im Arbeitsplatz, alte Wahl bleibt. */
public final class SicherungsOrtTest {
    static File neu() throws IOException { return Files.createTempDirectory("ssd").toFile(); }
    static void abgewiesen(File d, String name) throws IOException {
        try { SicherungsOrt.festerOrdner(new DateiAblage(d), name); fail("angenommen: " + name); }
        catch (IOException e) { assertEquals("SICHERUNG_IM_TRESOR", e.getMessage()); }
    }

    @Test public void speicherBekommtFestenOrdner() throws Exception {
        File d = neu(); Files.write(new File(d, "Urlaub.jpg").toPath(), new byte[] {1});
        assertEquals(SicherungsOrt.ORDNER, SicherungsOrt.festerOrdner(new DateiAblage(d), "USB-SSD"));
        assertTrue(new File(d, SicherungsOrt.ORDNER).isDirectory());
        // zweite Wahl desselben Speichers: derselbe Ordner, kein Fehler
        assertEquals(SicherungsOrt.ORDNER, SicherungsOrt.festerOrdner(new DateiAblage(d), "USB-SSD"));
        assertEquals("fremde Dateien bleiben", 2, d.list().length);
    }

    @Test public void festerOrdnerSelbstGewaehltOderAlteWahl() throws Exception {
        File d = neu(), f = new File(d, SicherungsOrt.ORDNER); f.mkdirs();
        assertEquals("", SicherungsOrt.festerOrdner(new DateiAblage(f), SicherungsOrt.ORDNER));
        File alt = neu(); new File(alt, "PrivateBrainPro_Vollsicherung_2026-12-03T10-00-00Z_verschluesselt").mkdirs();
        assertEquals("Wahl aus 1.0.67 bleibt, wo sie ist", "", SicherungsOrt.festerOrdner(new DateiAblage(alt), "Sicherungen"));
        assertFalse(new File(alt, SicherungsOrt.ORDNER).exists());
    }

    @Test public void nieImArbeitsplatz() throws Exception {
        File t = neu(); Files.write(new File(t, "tresorordner.json").toPath(), "{}".getBytes());
        abgewiesen(t, "Irgendwas");
        File a = neu(); Files.write(new File(a, "tresor.json").toPath(), "{}".getBytes());
        abgewiesen(a, "Irgendwas");
        abgewiesen(neu(), "Family_Projekt_de");
        abgewiesen(neu(), "private brain");
        File leer = neu(); abgewiesen(leer, "Family-Projekt"); assertEquals("nichts angelegt", 0, leer.list().length);
    }

    @Test public void datentraeger() {
        assertEquals("primary", SicherungsOrt.datentraeger("primary:Family_Projekt_de"));
        assertEquals("1234-abcd", SicherungsOrt.datentraeger("1234-ABCD:"));
        assertEquals("", SicherungsOrt.datentraeger("ohne"));
        assertEquals("", SicherungsOrt.datentraeger(null));
    }
}
