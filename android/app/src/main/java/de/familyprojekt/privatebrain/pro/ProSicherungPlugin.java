package de.familyprojekt.privatebrain.pro;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import de.familyprojekt.tresor.Ablage;
import de.familyprojekt.tresor.SafAblage;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

/**
 * Backup an einen gewählten Ordner und Auto-Backup (Klaus 03.12.2026). Zwei dauerhaft gemerkte Ziele: „backup“ (Knopf) und
 * „zweit“ (Zweiter Ort, selbsttätig); dazu „einlesen“ (ein Sicherungsordner, nur lesen, nur für diesen Gang).
 * Die Freigabe wird mit takePersistableUriPermission gehalten und von dieser App nie zurückgegeben – auch nicht beim
 * Wechsel des Ziels (Lehre Datei-Organizer 03.12.: eine Merkliste gab Freigaben zurück, danach war das Ziel weg).
 * Ein USB-Laufwerk, das nicht steckt, meldet „nicht erreichbar“; die Seite überspringt dann still.
 */
@CapacitorPlugin(name = "ProSicherung")
public class ProSicherungPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final AtomicBoolean waehlt = new AtomicBoolean();
    private final SicherungsZiel ziel = new SicherungsZiel();
    private Uri einlesen;

    private SharedPreferences prefs() { return getContext().getSharedPreferences("pb_sicherung", Context.MODE_PRIVATE); }
    private interface Arbeit { JSONObject run() throws Exception; }
    private void work(PluginCall call, Arbeit a) {
        worker.execute(() -> {
            try { call.resolve(JSObject.fromJSONObject(a.run())); }
            catch (Exception e) {
                String m = String.valueOf(e.getMessage());
                String code = m.startsWith("SICHERUNG_") ? m : m.startsWith("TRESOR_DATEI_DA") ? "SICHERUNG_DA" : "SICHERUNG_NICHT_ERREICHBAR";
                call.reject(code, code);
            }
        });
    }
    private Uri uri(String rolle) throws Exception {
        if ("einlesen".equals(rolle)) { if (einlesen == null) throw new Exception("SICHERUNG_KEIN_ZIEL"); return einlesen; }
        if (!"backup".equals(rolle) && !"zweit".equals(rolle)) throw new Exception("SICHERUNG_PFAD");
        String s = prefs().getString(rolle + "_uri", ""); if (s.isEmpty()) throw new Exception("SICHERUNG_KEIN_ZIEL");
        return Uri.parse(s);
    }
    private Ablage ablage(String rolle) throws Exception { return new SafAblage(getContext().getContentResolver(), uri(rolle)); }
    private boolean einlesenRolle(PluginCall c) { return "einlesen".equals(c.getString("rolle")); }

    private JSONObject eintrag(String rolle) {
        String s = prefs().getString(rolle + "_uri", "");
        JSONObject e = new JSONObject();
        try {
            e.put("gewaehlt", !s.isEmpty()).put("name", prefs().getString(rolle + "_name", ""));
            if (!s.isEmpty()) { boolean da; try { new SafAblage(getContext().getContentResolver(), Uri.parse(s)).liste(""); da = true; } catch (Exception x) { da = false; } e.put("erreichbar", da); }
        } catch (Exception ignored) { }
        return e;
    }
    @PluginMethod public void zustand(PluginCall call) { work(call, () -> new JSONObject().put("backup", eintrag("backup")).put("zweit", eintrag("zweit"))); }

    @PluginMethod public void waehlen(PluginCall call) {
        String rolle = call.getString("rolle", "");
        if (!rolle.equals("backup") && !rolle.equals("zweit") && !rolle.equals("einlesen")) { call.reject("SICHERUNG_PFAD", "SICHERUNG_PFAD"); return; }
        if (!waehlt.compareAndSet(false, true)) { call.reject("SICHERUNG_BUSY", "SICHERUNG_BUSY"); return; }
        int flags = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
            | (rolle.equals("einlesen") ? 0 : Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try { startActivityForResult(call, new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(flags), "gewaehlt"); }
        catch (Exception e) { waehlt.set(false); call.reject("SICHERUNG_NICHT_ERREICHBAR", "SICHERUNG_NICHT_ERREICHBAR"); }
    }
    @ActivityCallback private void gewaehlt(PluginCall call, ActivityResult result) {
        waehlt.set(false); if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) { call.resolve(new JSObject().put("cancelled", true)); return; }
        Uri baum = data.getData(); String rolle = call.getString("rolle", "");
        work(call, () -> {
            boolean schreiben = !rolle.equals("einlesen");
            int noetig = Intent.FLAG_GRANT_READ_URI_PERMISSION | (schreiben ? Intent.FLAG_GRANT_WRITE_URI_PERMISSION : 0);
            if (!"content".equals(baum.getScheme()) || (data.getFlags() & noetig) != noetig) throw new Exception("SICHERUNG_NICHT_ERREICHBAR");
            String name = DocumentsContract.getTreeDocumentId(baum);
            int doppel = name.indexOf(':'); String kurz = doppel >= 0 ? name.substring(doppel + 1) : name;
            if (kurz.isEmpty()) kurz = name;
            if (!schreiben) { einlesen = baum; return new JSONObject().put("name", kurz); }
            getContext().getContentResolver().takePersistableUriPermission(baum, noetig);
            new SafAblage(getContext().getContentResolver(), baum).liste("");
            prefs().edit().putString(rolle + "_uri", baum.toString()).putString(rolle + "_name", kurz).apply();
            return new JSONObject().put("name", kurz);
        });
    }
    @PluginMethod public void vergessen(PluginCall call) {
        String rolle = call.getString("rolle", "");
        work(call, () -> { if (!rolle.equals("zweit") && !rolle.equals("backup")) throw new Exception("SICHERUNG_PFAD"); prefs().edit().remove(rolle + "_uri").remove(rolle + "_name").apply(); return new JSONObject().put("ok", true); });
    }
    @PluginMethod public void liste(PluginCall call) { work(call, () -> einlesenRolle(call) ? new JSONObject().put("dateien", ziel.dateien(ablage("einlesen"))) : new JSONObject().put("ordner", ziel.liste(ablage(call.getString("rolle"))))); }
    @PluginMethod public void ordner(PluginCall call) { work(call, () -> { if (einlesenRolle(call)) throw new Exception("SICHERUNG_PFAD"); ziel.ordner(ablage(call.getString("rolle")), call.getString("name")); return new JSONObject().put("ok", true); }); }
    @PluginMethod public void beginn(PluginCall call) { work(call, () -> { if (einlesenRolle(call)) throw new Exception("SICHERUNG_PFAD"); return new JSONObject().put("ticket", ziel.beginn(ablage(call.getString("rolle")), call.getString("pfad"))); }); }
    @PluginMethod public void teil(PluginCall call) {
        work(call, () -> {
            String d = call.getString("data", ""); if (d.length() > 4 * 1024 * 1024 * 4 / 3 + 128) throw new Exception("SICHERUNG_PFAD");
            ziel.teil(call.getString("ticket", ""), Base64.decode(d, Base64.NO_WRAP)); return new JSONObject().put("ok", true);
        });
    }
    @PluginMethod public void ende(PluginCall call) { work(call, () -> new JSONObject().put("bytes", ziel.ende(call.getString("ticket", "")))); }
    @PluginMethod public void abbruch(PluginCall call) { work(call, () -> { ziel.abbruch(call.getString("ticket", "")); return new JSONObject().put("ok", true); }); }
    @PluginMethod public void lesen(PluginCall call) {
        work(call, () -> new JSONObject().put("data", Base64.encodeToString(ziel.lesen(ablage(call.getString("rolle")), call.getString("pfad"),
            call.getData().optLong("offset", -1), call.getData().optInt("laenge", 0), !einlesenRolle(call)), Base64.NO_WRAP)));
    }
    @PluginMethod public void groesse(PluginCall call) { work(call, () -> new JSONObject().put("groesse", ziel.groesse(ablage(call.getString("rolle")), call.getString("pfad"), !einlesenRolle(call)))); }
    @PluginMethod public void entfernen(PluginCall call) { work(call, () -> { if (einlesenRolle(call)) throw new Exception("SICHERUNG_PFAD"); ziel.entfernen(ablage(call.getString("rolle")), call.getString("ordner"), call.getString("kennung")); return new JSONObject().put("ok", true); }); }
    @Override protected void handleOnDestroy() { worker.shutdown(); }
}
