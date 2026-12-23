package de.familyprojekt.privatebrain.pro;

import static org.junit.Assert.*;
import java.io.File;
import java.nio.file.Files;
import org.junit.Test;

/** Zwischenkopien im Klartext verschwinden nach einem Tag, frische und fremde bleiben (Fund HS-WPP, 23.12.2026). */
public class KlartextKopienTest {
    private static File datei(File ordner, String name, long alterStunden) throws Exception {
        ordner.mkdirs(); File f = new File(ordner, name); Files.write(f.toPath(), "erfunden".getBytes("UTF-8"));
        assertTrue(f.setLastModified(System.currentTimeMillis() - alterStunden * 3600_000L)); return f;
    }
    @Test public void altesGehtFrischesBleibt() throws Exception {
        File cache = Files.createTempDirectory("klartext").toFile(), exports = new File(cache, "exports");
        File alt1 = datei(new File(exports, "files"), "Brief.pdf", 25), alt2 = datei(new File(exports, "vault"), "Anhang.pdf", 30), mail = datei(new File(exports, "mail-1"), "Mail.eml", 48);
        assertTrue(mail.getParentFile().setLastModified(System.currentTimeMillis() - 48 * 3600_000L));
        File neu = datei(new File(exports, "files"), "Eben.pdf", 1), fremd = datei(new File(cache, "update"), "app.apk", 500);
        assertEquals(3, KlartextKopien.leeren(exports, System.currentTimeMillis() - KlartextKopien.EIN_TAG));
        assertFalse(alt1.exists()); assertFalse(alt2.exists()); assertFalse(mail.exists()); assertFalse(mail.getParentFile().exists());
        assertTrue(neu.exists()); assertTrue(fremd.exists()); assertTrue(exports.isDirectory());
    }
    @Test public void nieUeberVerknuepfungenHinweg() throws Exception {
        File cache = Files.createTempDirectory("klartext").toFile(), exports = new File(cache, "exports"), draussen = Files.createTempDirectory("draussen").toFile();
        File fremd = datei(draussen, "Original.pdf", 500); exports.mkdirs(); Files.createSymbolicLink(new File(exports, "weg").toPath(), draussen.toPath());
        KlartextKopien.leeren(exports, Long.MAX_VALUE); assertTrue(fremd.exists());
        assertEquals(0, KlartextKopien.leeren(new File(exports, "weg"), Long.MAX_VALUE)); assertTrue(fremd.exists());
    }
    @Test public void beimStartEinmalAbrufResteGanz() throws Exception {
        File cache = Files.createTempDirectory("klartext").toFile(), rest = datei(new File(cache, "vault-download"), "halb.eml", 0), alt = datei(new File(cache, "exports/files"), "alt.pdf", 30);
        KlartextKopien.beimStart(cache); assertFalse("Rest eines abgebrochenen Abrufs", rest.exists());
        for (int i = 0; i < 100 && alt.exists(); i++) Thread.sleep(20); assertFalse(alt.exists());
        File laufend = datei(new File(cache, "vault-download"), "laeuft.eml", 0); KlartextKopien.beimStart(cache); assertTrue("ein laufender Abruf bleibt", laufend.exists());
    }
    @Test public void fehltDerOrdnerPassiertNichts() { assertEquals(0, KlartextKopien.leeren(new File("/gibt/es/nicht"), Long.MAX_VALUE)); }
}
