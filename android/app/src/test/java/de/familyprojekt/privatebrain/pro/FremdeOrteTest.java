package de.familyprojekt.privatebrain.pro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import org.junit.Test;

/** Orte, die die Akte meldet (Arbeitstisch 04.12.2026): nur content://, ohne Zeilenumbruch, höchstens 20, und gefunden wird genau der Ort. */
public class FremdeOrteTest {
    @Test public void nurInhaltsAdressenOhneDoppelte() {
        assertEquals("content://a/tree/1\ncontent://a/tree/2",
            FremdeOrte.zusammen(Arrays.asList("content://a/tree/1", "file:///sdcard", "content://a/tree/1", "content://x\ncontent://y", null, "content://a/tree/2")));
    }
    @Test public void hoechstensZwanzig() {
        String[] v = new String[30]; for (int i = 0; i < 30; i++) v[i] = "content://a/tree/" + i;
        assertEquals(20, FremdeOrte.zusammen(Arrays.asList(v)).split("\n").length);
    }
    @Test public void gefundenWirdNurDerGemeldeteOrt() {
        Map<String, Object> m = new HashMap<>();
        m.put("private-akte", "content://a/tree/1\ncontent://a/tree/2"); m.put("andere", 5);
        assertTrue(FremdeOrte.enthalten(m, "content://a/tree/2"));
        assertFalse(FremdeOrte.enthalten(m, "content://a/tree/"));
        assertFalse(FremdeOrte.enthalten(m, ""));
        assertFalse(FremdeOrte.enthalten(null, "content://a/tree/1"));
    }
    @Test public void schluesselNurEinfach() {
        assertEquals("private-akte", FremdeOrte.schluessel("Private-Akte"));
        assertNull(FremdeOrte.schluessel("../"));
        assertNull(FremdeOrte.schluessel(""));
    }
}
