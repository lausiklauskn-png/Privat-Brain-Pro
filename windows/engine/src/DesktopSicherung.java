package de.familyprojekt.privatebrain.pro;

import de.familyprojekt.tresor.Ablage;
import de.familyprojekt.tresor.DateiAblage;
import java.io.File;
import java.io.IOException;
import org.json.JSONObject;

/** ProSicherung unter Windows: derselbe Vertrag wie Android (ProSicherungPlugin), Ordner über den Windows-Dialog, gemerkt als Pfad.
 *  Ein Laufwerk, das nicht angeschlossen ist, meldet SICHERUNG_NICHT_ERREICHBAR; die Seite überspringt dann still. */
final class DesktopSicherung {
    private final DesktopState device;
    private final DesktopService.Host host;
    private final SicherungsZiel ziel = new SicherungsZiel();
    private File einlesen;
    DesktopSicherung(DesktopState device, DesktopService.Host host) { this.device = device; this.host = host; }
    private DesktopState.Preferences prefs() { return device.getSharedPreferences("pb-sicherung-v1", 0); }

    private File ordner(String rolle) throws IOException {
        if ("einlesen".equals(rolle)) { if (einlesen == null) throw new IOException("SICHERUNG_KEIN_ZIEL"); return einlesen; }
        if (!"backup".equals(rolle) && !"zweit".equals(rolle)) throw new IOException("SICHERUNG_PFAD");
        String p = prefs().getString(rolle + "_pfad", null); if (p == null || p.isEmpty()) throw new IOException("SICHERUNG_KEIN_ZIEL");
        File f = new File(p); if (!f.isDirectory()) throw new IOException("SICHERUNG_NICHT_ERREICHBAR");
        return f;
    }
    private Ablage ablage(String rolle) throws IOException { return new DateiAblage(ordner(rolle)); }
    private JSONObject eintrag(String rolle) {
        String p = prefs().getString(rolle + "_pfad", "");
        JSONObject e = new JSONObject().put("gewaehlt", !p.isEmpty()).put("name", p.isEmpty() ? "" : new File(p).getName());
        if (!p.isEmpty()) e.put("erreichbar", new File(p).isDirectory()).put("fest", SicherungsOrt.ORDNER.equals(new File(p).getName())).put("gleicherDatentraeger", gleicherDatentraeger(new File(p)));
        return e;
    }

    /** Gleiches Laufwerk wie der gemeinsame Pro-Tresor? Dann schützt das Backup nicht vor dem Verlust des Laufwerks. */
    private boolean gleicherDatentraeger(File ziel) {
        String t = device.getSharedPreferences("pb-tresorordner-v1", 0).getString("baum", "");
        if (t == null || t.isEmpty()) return false;
        java.nio.file.Path a = ziel.toPath().toAbsolutePath().getRoot(), b = new File(t).toPath().toAbsolutePath().getRoot();
        return a != null && b != null && a.toString().equalsIgnoreCase(b.toString());
    }

    JSONObject call(String method, JSONObject o) throws Exception {
        String rolle = o.optString("rolle", "");
        boolean ein = "einlesen".equals(rolle);
        try {
            return switch (method) {
                case "zustand" -> new JSONObject().put("backup", eintrag("backup")).put("zweit", eintrag("zweit"));
                case "waehlen" -> {
                    if (!ein && !"backup".equals(rolle) && !"zweit".equals(rolle)) throw new IOException("SICHERUNG_PFAD");
                    JSONObject chosen = host.call("folder", new JSONObject()); if (chosen.optBoolean("cancelled")) yield chosen;
                    File f = new File(chosen.getString("path")).getAbsoluteFile();
                    if (!f.isDirectory()) throw new IOException("SICHERUNG_NICHT_ERREICHBAR");
                    if (ein) { einlesen = f; yield new JSONObject().put("name", f.getName()); }
                    // Nur den Speicher wählen, die App legt den festen Ordner an (Klaus 03.12.2026, SicherungsOrt wie Android).
                    String unter = SicherungsOrt.festerOrdner(new DateiAblage(f), f.getName());
                    File ziel = unter.isEmpty() ? f : new File(f, unter);
                    prefs().edit().putString(rolle + "_pfad", ziel.getPath()).commit();
                    yield new JSONObject().put("name", ziel.getName()).put("fest", !unter.isEmpty()).put("gleicherDatentraeger", gleicherDatentraeger(ziel));
                }
                case "vergessen" -> { if (ein) throw new IOException("SICHERUNG_PFAD"); prefs().edit().remove(rolle + "_pfad").commit(); yield new JSONObject().put("ok", true); }
                case "liste" -> ein ? new JSONObject().put("dateien", ziel.dateien(ablage(rolle))) : new JSONObject().put("ordner", ziel.liste(ablage(rolle)));
                case "ordner" -> { if (ein) throw new IOException("SICHERUNG_PFAD"); ziel.ordner(ablage(rolle), o.optString("name")); yield new JSONObject().put("ok", true); }
                case "beginn" -> { if (ein) throw new IOException("SICHERUNG_PFAD"); yield new JSONObject().put("ticket", ziel.beginn(ablage(rolle), o.optString("pfad"))); }
                case "teil" -> { String d = o.optString("data", ""); if (d.length() > 4 * 1024 * 1024 * 4 / 3 + 128) throw new IOException("SICHERUNG_PFAD"); ziel.teil(o.optString("ticket"), Base64.decode(d, Base64.NO_WRAP)); yield new JSONObject().put("ok", true); }
                case "ende" -> new JSONObject().put("bytes", ziel.ende(o.optString("ticket")));
                case "abbruch" -> { ziel.abbruch(o.optString("ticket")); yield new JSONObject().put("ok", true); }
                case "lesen" -> new JSONObject().put("data", Base64.encodeToString(ziel.lesen(ablage(rolle), o.optString("pfad"), o.optLong("offset", -1), o.optInt("laenge", 0), !ein), Base64.NO_WRAP));
                case "groesse" -> new JSONObject().put("groesse", ziel.groesse(ablage(rolle), o.optString("pfad"), !ein));
                case "entfernen" -> { if (ein) throw new IOException("SICHERUNG_PFAD"); ziel.entfernen(ablage(rolle), o.optString("ordner"), o.optString("kennung")); yield new JSONObject().put("ok", true); }
                default -> throw new MailFailure("INVALID_INPUT");
            };
        } catch (MailFailure e) { throw e; }
        catch (Exception e) {
            String m = String.valueOf(e.getMessage());
            throw new MailFailure(m.startsWith("SICHERUNG_") ? m : m.startsWith("TRESOR_DATEI_DA") ? "SICHERUNG_DA" : "SICHERUNG_NICHT_ERREICHBAR");
        }
    }
}
