package de.familyprojekt.privatebrain.pro;

import java.io.File;
import java.nio.file.Files;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Lesbare Zwischenkopien im App-Cache (Fund HS-WPP über HS5, 23.12.2026): geteilte und geöffnete Dateien, Mails und Anhänge aus dem verschlüsselten Speicherort
 * liegen unter exports/, eine gerade geladene Mail unter vault-download/. Aufgeräumt wurde bisher nur beim nächsten Teilen, nach einem Absturz gar nicht. Jetzt
 * einmal bei jedem Start der App: exports/ älter als ein Tag (die empfangende App darf noch lesen), vault-download/ ganz (beim Start läuft kein Abruf, was dort
 * liegt, stammt aus einem Absturz). Nie etwas anderes im Cache (update/ prüft sich selbst), nie über Verknüpfungen hinweg. Rein, ohne Android; Probe KlartextKopienTest.
 */
final class KlartextKopien {
    static final long EIN_TAG = 24L * 60 * 60 * 1000;
    private static final AtomicBoolean GELAUFEN = new AtomicBoolean();
    private KlartextKopien() { }

    /** Einmal je Prozess, neben dem Start her. Fehler halten die App nie auf; der nächste Start versucht es wieder. */
    static void beimStart(File cache) {
        if (!GELAUFEN.compareAndSet(false, true)) return;
        // Der Ordner der laufenden Abrufe wird sofort geleert, bevor das Postfach einen neuen anlegen kann.
        try { leeren(new File(cache, "vault-download"), Long.MAX_VALUE); } catch (RuntimeException ignored) { }
        Thread faden = new Thread(() -> { try { leeren(new File(cache, "exports"), System.currentTimeMillis() - EIN_TAG); } catch (RuntimeException ignored) { } }, "pb-klartextkopien");
        faden.setDaemon(true); faden.start();
    }

    /** Löscht Dateien unter ordner, die vor grenze zuletzt geändert wurden, und danach leere Unterordner. Der Ordner selbst bleibt. Rückgabe: gelöschte Dateien. */
    static int leeren(File ordner, long grenze) {
        if (Files.isSymbolicLink(ordner.toPath())) return 0;
        File[] inhalt = ordner.listFiles(); int weg = 0;
        if (inhalt == null) return 0;
        for (File f : inhalt) {
            boolean verknuepft = Files.isSymbolicLink(f.toPath());
            if (!verknuepft && f.isDirectory()) { boolean alt = f.lastModified() < grenze; weg += leeren(f, grenze); File[] rest = f.listFiles(); if (alt && rest != null && rest.length == 0) f.delete(); }
            else if (f.lastModified() < grenze && f.delete()) weg++;
        }
        return weg;
    }
}
