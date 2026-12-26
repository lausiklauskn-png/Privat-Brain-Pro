package de.familyprojekt.privatebrain.pro;

import android.content.Context;
import android.net.Uri;
import android.provider.DocumentsContract;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import de.familyprojekt.tresor.SafAblage;
import de.familyprojekt.tresor.TresorOrdner;
import de.familyprojekt.tresor.Uebergaben;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Arrays;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Real SAF, canonical FPT1, Android Keystore and app-original storage. No second installed app is simulated. */
@RunWith(AndroidJUnit4.class)
public class NativeProVerbundTest {
    @Test public void optionalCommonVaultReceivesAndReturnsWithoutOwnVaultSetup() throws Exception {
        Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
        String authority=context.getPackageName()+".fixture.documents";
        context.getContentResolver().call(Uri.parse("content://"+authority),"fixture-reset",null,null);
        Uri tree=DocumentsContract.buildTreeDocumentUri(authority,"vaultA");
        ProTresorordner adapter=ProTresorordner.get(context);
        adapter.sperren(true);context.getSharedPreferences("pb-tresorordner-v1",0).edit().clear().commit();
        context.getSharedPreferences("vault-test-pro-optional",0).edit().clear().commit();
        Vault own=new Vault(context,"vault-test-pro-optional","pb-vault-test-pro-optional");
        String password="CI-Pro-Verbund-ä-2026";
        try(TresorOrdner family=TresorOrdner.anlegen(new SafAblage(context.getContentResolver(),tree),"familienakte",password)){
            Uebergaben sender=new Uebergaben(family);byte[] bytes="Erfundener Android-Brief für Private Brain".getBytes(StandardCharsets.UTF_8);
            var sent=sender.senden("private-brain","android-family-17","akte-17","","Android-Brief.txt","text/plain",new ByteArrayInputStream(bytes));
            adapter.baumSetzen(tree);adapter.mitPasswort(password,false,true,own,true);
            JSONObject state=adapter.zustand(own);assertTrue(state.getBoolean("offen"));assertFalse(own.configured());assertFalse(state.getBoolean("eingezogen"));
            JSONObject base=new JSONObject().put("vaultId",family.id()).put("entryId",sent.id);
            assertEquals(1,adapter.uebergabe(new JSONObject(base.toString()).put("aktion","eingang")).getJSONArray("items").length());
            JSONObject read=adapter.uebergabe(new JSONObject(base.toString()).put("aktion","lesen"));
            assertEquals(sent.sha256,read.getString("originalHash"));assertArrayEquals(bytes,Files.readAllBytes(new OriginalFileStore(context).file(sent.sha256).toPath()));
            assertFalse("native file reading is not catalog acceptance",sender.bestaetigt("private-brain",sent.id));
            adapter.schliessen();assertTrue("Keystore remembered key reopens after losing in-memory state",adapter.zustand(own).getBoolean("offen"));
            try{adapter.uebergabe(new JSONObject(base.toString()).put("aktion","quittieren").put("sha256","0".repeat(64)));fail("wrong hash acknowledged");}
            catch(java.io.IOException expected){assertEquals("TRESOR_UEBERGABE_PRUEFSUMME",expected.getMessage());}
            assertFalse(sender.bestaetigt("private-brain",sent.id));
            JSONObject receipt=new JSONObject(base.toString()).put("aktion","quittieren").put("sha256",sent.sha256);
            adapter.uebergabe(receipt);adapter.uebergabe(receipt);assertTrue(sender.bestaetigt("private-brain",sent.id));
            assertTrue(family.verzeichnis("eingang-private-brain").stream().anyMatch(e->e.id.equals(sent.id)));
            JSONObject contract=new JSONObject().put("vertrag",Uebergaben.VERTRAG).put("quelle","private-brain").put("ziel","familienakte").put("id","android-pb-return-17")
                .put("dokumentId",sent.sha256).put("bezug","android-family-17").put("name","Android-Brief.txt").put("mime","text/plain").put("groesse",bytes.length).put("sha256",sent.sha256);
            JSONObject request=new JSONObject().put("aktion","senden").put("vaultId",family.id()).put("vertrag",contract);
            String back=adapter.uebergabe(request).getString("id");assertEquals(back,adapter.uebergabe(request).getString("id"));assertArrayEquals(bytes,sender.lesen(back));
            assertEquals("android-family-17",sender.beschreibung(back).get("bezug"));
            JSONObject confirm=new JSONObject().put("aktion","stand").put("vaultId",family.id()).put("ziel","familienakte").put("entryId",back);
            assertFalse(adapter.uebergabe(confirm).getBoolean("bestaetigt"));sender.quittieren(back,sent.sha256);assertTrue(adapter.uebergabe(confirm).getBoolean("bestaetigt"));
            adapter.sperren(false);assertFalse(adapter.zustand(own).getBoolean("offen"));
            try{adapter.uebergabe(confirm);fail("manual lock reopened");}catch(java.io.IOException expected){assertEquals("TRESOR_GESPERRT",expected.getMessage());}
        }finally{adapter.sperren(true);context.getSharedPreferences("pb-tresorordner-v1",0).edit().clear().commit();}
    }

    /** Halber neuester Stand des Inhaltsverzeichnisses (hartes Ende beim Schreiben) über den echten Anschluss: eigener und anderer Tresor. */
    @Test public void halberVerzeichnisStandWirdGemeldetUndNichtsGehtVerloren() throws Exception {
        Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();String authority=context.getPackageName()+".fixture.documents",password="CI-Halber-Stand-ä-2026";
        context.getContentResolver().call(Uri.parse("content://"+authority),"fixture-reset",null,null);
        Uri eigen=DocumentsContract.buildTreeDocumentUri(authority,"vaultA"),anderer=DocumentsContract.buildTreeDocumentUri(authority,"vaultB");
        ProTresorordner adapter=ProTresorordner.get(context);adapter.sperren(true);context.getSharedPreferences("pb-tresorordner-v1",0).edit().clear().commit();
        context.getSharedPreferences("vault-test-pro-halb",0).edit().clear().commit();Vault own=new Vault(context,"vault-test-pro-halb","pb-vault-test-pro-halb");
        try(TresorOrdner fa=TresorOrdner.anlegen(new SafAblage(context.getContentResolver(),eigen),"familienakte",password);TresorOrdner fb=TresorOrdner.anlegen(new SafAblage(context.getContentResolver(),anderer),"familienakte",password)){
            byte[] eins="Erfundener Brief eins".getBytes(StandardCharsets.UTF_8),zwei="Erfundener Brief zwei".getBytes(StandardCharsets.UTF_8);
            var s1=brief(fa,"halb-1",eins);brief(fa,"halb-2",zwei);adapter.baumSetzen(eigen);adapter.mitPasswort(password,false,true,own,true);
            halbieren(context,"vaultA");
            JSONObject eingang=new JSONObject().put("aktion","eingang").put("vaultId",fa.id()),r=adapter.uebergabe(eingang);
            assertEquals("der Brief davor ist da",1,r.getJSONArray("items").length());assertEquals(1,r.getJSONArray("tresorHinweise").length());
            assertEquals("abgeschnitten",r.getJSONArray("tresorHinweise").getJSONObject(0).getString("art"));assertEquals(fa.id(),r.getJSONArray("tresorHinweise").getJSONObject(0).getString("tresor"));
            assertEquals(s1.sha256,adapter.uebergabe(new JSONObject().put("aktion","lesen").put("vaultId",fa.id()).put("entryId",s1.id)).getString("originalHash"));
            // Auch mit dem gemerkten Schlüssel, und in jeder Antwort.
            adapter.schliessen();assertTrue(adapter.zustand(own).getBoolean("offen"));adapter.uebergabe(eingang);assertEquals(1,adapter.zustand(own).getJSONArray("tresorHinweise").length());
            fa.heilenErlauben();brief(fa,"halb-2",zwei);brief(fa,"halb-2",zwei);r=adapter.uebergabe(eingang);
            assertEquals("noch einmal gesendet: beide, keiner doppelt",2,r.getJSONArray("items").length());assertEquals(0,r.getJSONArray("tresorHinweise").length());
            // Der andere Tresor („Briefe aus der Familienakte holen“).
            var f1=brief(fb,"alt-1",eins);brief(fb,"alt-2",zwei);halbieren(context,"vaultB");fb.heilenErlauben();
            AndererTresor f=adapter.einmalFinden(anderer,"vaultB");assertEquals("",f.grund);JSONObject lage=adapter.einmalOeffnen(f,"Karte/Meine Familienakte",password);
            JSONObject hinweis=lage.getJSONArray("tresorHinweise").getJSONObject(0);assertEquals(1,lage.getInt("briefe"));assertTrue(hinweis.getBoolean("anderer"));assertEquals("Karte/Meine Familienakte",hinweis.getString("ort"));
            JSONObject b=new JSONObject().put("vaultId",fb.id()).put("entryId",f1.id);assertEquals(f1.sha256,adapter.uebergabe(new JSONObject(b.toString()).put("aktion","lesen")).getString("originalHash"));
            adapter.uebergabe(new JSONObject(b.toString()).put("aktion","quittieren").put("sha256",f1.sha256));assertTrue(new Uebergaben(fb).bestaetigt("private-brain",f1.id));adapter.einmalSchliessen();
            assertFalse("die Probe selbst läuft nicht auf dem Tresor-Thread",TresorFaden.hier());assertTrue(TresorFaden.lauf(TresorFaden::hier));
        }finally{adapter.sperren(true);context.getSharedPreferences("pb-tresorordner-v1",0).edit().clear().commit();}
    }
    private static de.familyprojekt.tresor.Eintrag brief(TresorOrdner t,String id,byte[] b)throws Exception {return new Uebergaben(t).senden("private-brain",id,"akte-"+id,"",id+".txt","text/plain",new ByteArrayInputStream(b));}
    private static void halbieren(Context context,String wurzel)throws Exception {
        java.io.File ordner=new java.io.File(context.getCacheDir(),"fixture-documents/"+wurzel+"/Tresorordner/verzeichnis/eingang-private-brain/familienakte");
        String[] namen=ordner.list((d,n)->n.startsWith("v-"));assertNotNull(ordner.toString(),namen);Arrays.sort(namen);
        try(java.io.RandomAccessFile r=new java.io.RandomAccessFile(new java.io.File(ordner,namen[namen.length-1]),"rw")){r.setLength(r.length()/2);}
    }
}
