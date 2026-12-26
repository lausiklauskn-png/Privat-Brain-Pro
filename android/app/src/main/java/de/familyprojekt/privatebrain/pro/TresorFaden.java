package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.TresorOrdner;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * EIN Arbeits-Thread für alles, was den gemeinsamen Pro-Tresor anfasst (26.12.2026): Das Paket de.familyprojekt.tresor merkt sich
 * Ordnerlisten und ist nicht für mehrere Threads gebaut. Bisher kamen Aufrufe unter Android aus zwei (Speicherort, Mail), unter Windows
 * aus beliebig vielen. Der Thread gehört der App, nicht einer Activity: Nach einem Neustart der Activity gibt es keinen zweiten.
 * Er wartet nie auf ein Fenster; Passwort und Ordnerwahl laufen außerhalb. Gleiche Datei auf Android und Windows.
 */
final class TresorFaden {
    private TresorFaden() { }
    interface Arbeit<T> { T run() throws Exception; }
    private static volatile Thread faden;
    static final ExecutorService DIENST = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "pb-tresor"); t.setDaemon(true); faden = t; return t; });
    static boolean hier() { return Thread.currentThread() == faden; }

    /** Auf dem Tresor-Thread ausführen und auf das Ergebnis warten; schon dort: gleich. Fehler kommen unverändert zurück. */
    static <T> T lauf(Arbeit<T> arbeit) throws Exception {
        if (hier()) return arbeit.run();
        try { return DIENST.submit(arbeit::run).get(); }
        catch (ExecutionException e) {
            if (e.getCause() instanceof Exception) throw (Exception) e.getCause();
            if (e.getCause() instanceof Error) throw (Error) e.getCause();
            throw e;
        } catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new IOException("TRESOR_NICHT_VERFUEGBAR"); }
    }
    /** Wie {@link #lauf} für Aufrufer, die nur IOException kennen. */
    static <T> T laufIO(Arbeit<T> arbeit) throws IOException {
        try { return lauf(arbeit); } catch (IOException | RuntimeException e) { throw e; } catch (Exception e) { throw new IOException("TRESOR_NICHT_VERFUEGBAR", e); }
    }

    /**
     * Hängt an eine Antwort, was beim Lesen auf den Stand davor zurückfiel ({@link TresorOrdner#alleHinweise}); nie still. Nur deshalb darf
     * {@link #geoeffnet} das Heilen erlauben. Hinweise des anderen Tresors („Briefe aus der Familienakte holen“) tragen {@code anderer} und den Ort.
     */
    static JSONObject mitHinweisen(JSONObject antwort, TresorOrdner eigener, TresorOrdner anderer, String andererOrt) throws Exception {
        if (antwort == null || eigener == null && anderer == null) return antwort;
        JSONArray alle = new JSONArray();
        if (eigener != null) for (Map<String, Object> h : eigener.alleHinweise()) alle.put(new JSONObject(h).put("tresor", eigener.id()));
        if (anderer != null) for (Map<String, Object> h : anderer.alleHinweise()) alle.put(new JSONObject(h).put("tresor", anderer.id()).put("anderer", true).put("ort", andererOrt == null ? "" : andererOrt));
        return antwort.put("tresorHinweise", alle);
    }
    /** Nach JEDEM Öffnen (Passwort und gemerkt, eigener und anderer Tresor). */
    static TresorOrdner geoeffnet(TresorOrdner t) { t.heilenErlauben(); return t; }
}
