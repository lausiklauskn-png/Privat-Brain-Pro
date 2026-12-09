package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.Ablage;
import de.familyprojekt.tresor.Fach;
import de.familyprojekt.tresor.TresorOrdner;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.TreeSet;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Mail-Aufbewahrung (Klaus 09.12.2026, docs/MAIL-AUFBEWAHRUNG.md), der Teil im gemeinsamen Pro-Tresor:
 * <ul>
 * <li>{@link #marken}: welche Einträge des Fachs „Private Brain“ andere Pro-Apps als übernommen markiert haben (die vorhandenen
 *     „übernommen“-Marken des Tresor-Pakets, {@code Tresorordner/marken/<app>/private-brain--<eintrag>.json}). Solche Mails löscht
 *     Private Brain nie von selbst.</li>
 * <li>{@link #sperre}: nur eine App zur Zeit räumt auf – Private Brain Pro, das Postfach der Familienakte und die Private Akte
 *     (Klon) laufen mit derselben Regel. Eine kleine Datei {@code Private Brain/aufraeumen-sperre.json} (wer, bis wann; kein Inhalt
 *     einer Mail). Angelegt wird sie nur, wenn es sie nicht gibt (Anlegen ohne Überschreiben), danach zurückgelesen.</li>
 * </ul>
 * Reines Java ohne Android – Windows nimmt dieselbe Klasse (windows/engine/build.mjs).
 */
final class MailAufbewahrung {
    static final String SPERRE = Fach.PRIVATE_BRAIN.ordner + "/aufraeumen-sperre.json";
    static final String FORMAT = "pb-aufraeumen-sperre";
    static final long MIN_MS = 60_000L, MAX_MS = 3_600_000L;
    private static final String WER = "[A-Za-z0-9._-]{1,120}";

    private MailAufbewahrung() { }

    /** Kennungen der Einträge im Fach „Private Brain“, die eine andere App übernommen hat, mit der Zahl je App. */
    static JSONObject marken(TresorOrdner offen) throws IOException, JSONException {
        Set<String> alle = new TreeSet<>();
        JSONObject jeApp = new JSONObject();
        for (String app : Fach.APPS) {
            if (Fach.PRIVATE_BRAIN_APP.equals(app)) continue;
            Set<String> m = offen.marken(Fach.PRIVATE_BRAIN.slug, app);
            jeApp.put(app, m.size());
            alle.addAll(m);
        }
        JSONArray liste = new JSONArray();
        for (String id : alle) liste.put(id);
        return new JSONObject().put("ort", "tresor").put("marken", liste).put("apps", jeApp);
    }

    /**
     * Sperre nehmen ({@code nehmen}) oder freigeben. Eine fremde, noch gültige Sperre bleibt unangetastet ({@code gehalten:false}).
     * Eine abgelaufene oder eigene wird ersetzt. Gleichzeitig angelegt gewinnt, wer die Datei zuerst anlegt.
     */
    static JSONObject sperre(Ablage a, String wer, boolean nehmen, long ms, long jetzt) throws IOException, JSONException {
        if (wer == null || !wer.matches(WER)) throw new IOException("INVALID_INPUT");
        long dauer = Math.max(MIN_MS, Math.min(MAX_MS, ms));
        JSONObject alt = lesen(a);
        if (alt != null && alt.optLong("bis") > jetzt && !wer.equals(alt.optString("wer")))
            return new JSONObject().put("ort", "tresor").put("gehalten", false).put("wer", alt.optString("wer")).put("bis", alt.optLong("bis"));
        if (a.gibtEs(SPERRE)) a.loeschen(SPERRE);
        if (!nehmen) return new JSONObject().put("ort", "tresor").put("gehalten", false).put("frei", true);
        JSONObject neu = new JSONObject().put("format", FORMAT).put("version", 1).put("wer", wer).put("am", jetzt).put("bis", jetzt + dauer);
        try (OutputStream out = a.neu(SPERRE)) { out.write(neu.toString().getBytes(StandardCharsets.UTF_8)); }
        catch (IOException e) { if (!"TRESOR_DATEI_DA".equals(e.getMessage())) throw e; }
        JSONObject jetztDa = lesen(a);
        boolean mein = jetztDa != null && wer.equals(jetztDa.optString("wer")) && jetztDa.optLong("am") == jetzt;
        JSONObject r = new JSONObject().put("ort", "tresor").put("gehalten", mein);
        if (jetztDa != null) r.put("wer", jetztDa.optString("wer")).put("bis", jetztDa.optLong("bis"));
        return r;
    }

    /** Die Sperre, wenn es eine lesbare gibt; eine kaputte zählt als keine (sie wird beim nächsten Nehmen ersetzt). */
    static JSONObject lesen(Ablage a) throws IOException {
        if (!a.gibtEs(SPERRE)) return null;
        try {
            JSONObject o = new JSONObject(new String(a.lesen(SPERRE, 4096), StandardCharsets.UTF_8));
            return FORMAT.equals(o.optString("format")) && o.optString("wer").matches(WER) ? o : null;
        } catch (JSONException e) { return null; }
    }
}
