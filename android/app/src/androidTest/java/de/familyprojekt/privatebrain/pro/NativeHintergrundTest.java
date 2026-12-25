package de.familyprojekt.privatebrain.pro;

import static org.junit.Assert.*;

import android.app.Activity;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.util.Log;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Rechnet die Seite weiter, wenn eine andere App vorn ist oder der Bildschirm aus ist (1.0.81, Wunsch Klaus 25.12.2026)? Echte WebView,
 *  echter Vordergrund-Dienst, echter Weg signBatch mit erfundenen gescannten Briefen (Texterkennung auf dem Gerät). Daneben die Uhren des
 *  Browsers ohne Hilfe („roh“), damit man sieht, was der Baustein ausgleicht. Dauer je Lage: Argument hintergrundSekunden (sonst 45).
 *  Ein Emulator schläft nicht wie ein Gerät: geprüft wird, dass die App den Prozessor wach hält, nicht der Schlaf selbst. */
@RunWith(AndroidJUnit4.class)
public class NativeHintergrundTest {
    private Activity activity;
    private String js(String script) throws Exception {
        CountDownLatch da = new CountDownLatch(1); AtomicReference<String> wert = new AtomicReference<>();
        activity.runOnUiThread(() -> ((MainActivity) activity).getBridge().getWebView().evaluateJavascript(script, v -> { wert.set(v); da.countDown(); }));
        assertTrue("WebView antwortet: " + script.substring(0, Math.min(60, script.length())), da.await(30, TimeUnit.SECONDS)); return wert.get();
    }
    private void warten(String bedingung, int sekunden) throws Exception {
        long bis = System.nanoTime() + TimeUnit.SECONDS.toNanos(sekunden);
        while (System.nanoTime() < bis) { if ("true".equals(js("!!(" + bedingung + ")"))) return; Thread.sleep(500); }
        fail("Nicht erreicht: " + bedingung + " · " + js("JSON.stringify(window.__hg||null)"));
    }
    private String shell(String befehl) throws Exception {
        ParcelFileDescriptor p = InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(befehl);
        try (FileInputStream in = new ParcelFileDescriptor.AutoCloseInputStream(p)) { return new String(in.readAllBytes(), StandardCharsets.UTF_8); }
    }
    private JSONObject stand() throws Exception { return new JSONObject(new JSONObject("{\"v\":" + js("JSON.stringify({...__hg.z,verdeckt:document.hidden})") + "}").getString("v")); }
    private JSONObject messen(String lage, int sekunden) throws Exception {
        JSONObject a = stand(); long t = System.nanoTime(); Thread.sleep(sekunden * 1000L); JSONObject b = stand(), r = new JSONObject(); double s = (System.nanoTime() - t) / 1e9;
        for (String k : new String[] {"briefe", "bild", "zeit", "bruecke", "rohBild", "rohZeit"}) r.put(k, b.getInt(k) - a.getInt(k));
        r.put("verdeckt", b.getBoolean("verdeckt")).put("sekunden", Math.round(s)).put("fehler", b.optString("fehler"));
        Log.i("PBHINTERGRUND", lage + " " + r); return r;
    }
    private void weiter(String lage, JSONObject r) throws Exception {
        assertEquals(lage + ": kein Fehler " + r, "", r.getString("fehler"));
        assertTrue(lage + ": Briefe werden weiter gelesen " + r, r.getInt("briefe") > 0);
        assertTrue(lage + ": Bilder, Zeiten und Brücke laufen weiter " + r, r.getInt("bild") > r.getInt("sekunden") && r.getInt("zeit") > r.getInt("sekunden") && r.getInt("bruecke") > r.getInt("sekunden"));
    }

    @Test public void briefeWerdenBeiDunklemBildschirmWeiterGelesen() throws Exception {
        Bundle argumente = InstrumentationRegistry.getArguments(); int sekunden = Integer.parseInt(argumente.getString("hintergrundSekunden", "45"));
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(a -> activity = a);
            warten("window.PBOCR?.analyze&&window.PBOriginals&&window.ProHintergrund&&window.signBatch?.__stapel&&typeof db!=='undefined'&&db", 90);
            js("""
                window.__hg={lauf:true,z:{briefe:0,bild:0,zeit:0,bruecke:0,rohBild:0,rohZeit:0,fehler:''}};(async()=>{const H=window.__hg,z=H.z;
                  const roh=document.createElement('iframe');roh.style.cssText='position:fixed;width:2px;height:2px;left:0;top:0';document.body.append(roh);const R=roh.contentWindow;
                  const brief=n=>{const c=document.createElement('canvas');c.width=900;c.height=260;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,900,260);g.fillStyle='#000';g.font='48px sans-serif';g.fillText('Rechnung '+n+' bezahlt.',40,140);
                    const j=atob(c.toDataURL('image/jpeg',0.95).split(',')[1]),nl=String.fromCharCode(10),o=[0];let p='%PDF-1.4'+nl;const obj=(i,b)=>{o[i]=p.length;p+=i+' 0 obj'+nl+b+nl+'endobj'+nl;};
                    obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 450 130] /Resources << /XObject << /S 5 0 R >> >> /Contents 4 0 R >>');
                    const d='q'+nl+'450 0 0 130 0 0 cm'+nl+'/S Do'+nl+'Q';obj(4,'<< /Length '+d.length+' >>'+nl+'stream'+nl+d+nl+'endstream');
                    obj(5,'<< /Type /XObject /Subtype /Image /Width 900 /Height 260 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+j.length+' >>'+nl+'stream'+nl+j+nl+'endstream');
                    const x=p.length;p+='xref'+nl+'0 6'+nl+'0000000000 65535 f '+nl;for(let i=1;i<=5;i++)p+=String(o[i]).padStart(10,'0')+' 00000 n '+nl;p+='trailer'+nl+'<< /Size 6 /Root 1 0 R >>'+nl+'startxref'+nl+x+nl+'%%EOF'+nl;
                    return new File([Uint8Array.from(p,c=>c.charCodeAt(0))],'hintergrund-'+n+'.pdf',{type:'application/pdf'});};
                  H.a=await ProHintergrund.beginnen({art:'probe',titel:'Briefe werden geholt'});z.geschuetzt=H.a.geschuetzt;
                  (async()=>{while(H.lauf){await new Promise(r=>requestAnimationFrame(r));z.bild++;}})();
                  (async()=>{while(H.lauf){await new Promise(r=>setTimeout(r,20));z.zeit++;}})();
                  (async()=>{while(H.lauf){await Capacitor.Plugins.ProDevice.getInfo();z.bruecke++;await new Promise(r=>setTimeout(r,20));}})();
                  (async()=>{while(H.lauf){await new Promise(r=>R.requestAnimationFrame(r));z.rohBild++;}})();
                  (async()=>{while(H.lauf){await new Promise(r=>R.setTimeout(r,20));z.rohZeit++;}})();
                  const vorher=PBOCR.analyze;H.hashes=[];let n=1000;
                  try{while(H.lauf){const f=brief(++n),r=await signBatch([{file:f,path:f.name,dirId:null}],{durable:true,sammlung:{abbruch:false,nr:0,gesamt:1,fertigSortiert:true}});
                    if(r?.length!==1)throw Error('nicht aufgenommen');const e=CATALOG.find(x=>x.hash===r[0].hashes[0]);H.hashes.push(e.hash);if(!/Rechnung/.test(e.snippet||''))throw Error('nicht gelesen: '+e.snippet);
                    z.briefe++;H.a.stand('noch '+(9999-z.briefe)+' von 9999',z.briefe,9999);}}catch(e){z.fehler=String(e?.message||e);}
                  H.fertig=true;})();true;
                """);
            try {
                warten("__hg.z.briefe>1||__hg.z.fehler", 180);
                JSONObject vorn = messen("sichtbar", Math.min(sekunden, 30)); weiter("sichtbar", vorn);
                assertEquals("der Vordergrund-Dienst läuft", "true", js("__hg.z.geschuetzt"));
                String dienst = shell("dumpsys activity services de.familyprojekt.hintergrund.ProHintergrundDienst"); assertTrue("Dienst im Vordergrund: " + dienst, dienst.contains("isForeground=true"));

                shell("input keyevent KEYCODE_HOME"); Thread.sleep(3000);
                JSONObject andere = messen("andere App vorn", sekunden); weiter("andere App vorn", andere);

                shell("dumpsys battery unplug"); shell("input keyevent KEYCODE_SLEEP"); Thread.sleep(2000); shell("dumpsys deviceidle enable deep"); Log.i("PBHINTERGRUND", shell("dumpsys deviceidle force-idle deep").trim());
                assertTrue("Bildschirm ist aus", shell("dumpsys power").contains("mWakefulness=") && !shell("dumpsys power").contains("mWakefulness=Awake"));
                String wach = shell("dumpsys power"); assertTrue("die App hält den Prozessor wach", wach.contains("pro-hintergrund:aufgabe"));
                Log.i("PBHINTERGRUND", "Schlafmodus " + shell("dumpsys deviceidle get deep").trim());
                JSONObject dunkel = messen("Bildschirm aus, Schlafmodus", sekunden); weiter("Bildschirm aus", dunkel);

                js("__hg.lauf=false;true"); warten("__hg.fertig", 120); js("__hg.a.ende();true"); Thread.sleep(1500);
                assertFalse("danach darf der Prozessor schlafen", shell("dumpsys power").replaceAll("(?s)Wake Lock Log.*", "").matches("(?s).*PARTIAL_WAKE_LOCK\\s+'pro-hintergrund:aufgabe'.*"));
            } finally {
                shell("dumpsys deviceidle unforce"); shell("dumpsys battery reset"); shell("input keyevent KEYCODE_WAKEUP"); shell("wm dismiss-keyguard");
                shell("am start -n " + InstrumentationRegistry.getInstrumentation().getTargetContext().getPackageName() + "/de.familyprojekt.privatebrain.pro.MainActivity"); Thread.sleep(2000);
                js("(async()=>{__hg.lauf=false;__hg.a?.ende();for(const h of __hg.hashes||[]){await idbDelete('catalog',h);await Capacitor.Plugins.ProFiles.deleteOriginal?.({hash:h});}})().catch(()=>{});true");
            }
        }
    }
}
