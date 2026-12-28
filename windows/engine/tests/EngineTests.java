package de.familyprojekt.privatebrain.pro;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import org.json.*;

/** Real disk/crypto/protocol-state tests. OS DPAPI and the installed host are tested on Windows. */
public final class EngineTests {
    static int count;
    static final String PASSWORD = "Tresor-Test-ä-123456";
    static void ok(boolean value, String name) { if (!value) throw new AssertionError(name); count++; System.out.println("PASS " + name); }
    interface Work { void run() throws Exception; }
    static void fails(String code, Work work) throws Exception {
        try { work.run(); throw new AssertionError("Expected " + code); }
        catch (Exception error) { if (!code.equals(error.getMessage())) throw error; }
        count++; System.out.println("PASS failure " + code);
    }
    static final class TestProtection implements DesktopState.Protection {
        final byte[] key = VaultCrypto.random(32); boolean broken;
        public byte[] protect(String binding, byte[] plain) throws Exception {
            if (broken) throw new IOException("test failure");
            return VaultCrypto.seal(key, plain, binding.getBytes(StandardCharsets.UTF_8));
        }
        public byte[] unprotect(String binding, byte[] sealed) throws Exception {
            if (broken) throw new IOException("test failure");
            return VaultCrypto.open(key, sealed, binding.getBytes(StandardCharsets.UTF_8));
        }
    }
    static Map<String,String> snapshot(Path root) throws Exception {
        Map<String,String> result = new TreeMap<>();
        try (var files = Files.walk(root)) {
            for (Path p : files.filter(Files::isRegularFile).toList())
                result.put(root.relativize(p).toString(), VaultCrypto.hex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(p))));
        }
        return result;
    }
    static void catalog(Vault v, String text) throws Exception {
        String ticket = v.catalogBegin(); v.catalogAppend(ticket, 0, text.getBytes(StandardCharsets.UTF_8)); v.catalogFinish(ticket);
    }
    static Map<String,String> query(java.net.URI uri) {
        Map<String,String> fields=new HashMap<>();
        for(String entry:uri.getRawQuery().split("&")){String[] kv=entry.split("=",2);fields.put(java.net.URLDecoder.decode(kv[0],StandardCharsets.UTF_8),java.net.URLDecoder.decode(kv[1],StandardCharsets.UTF_8));}
        return fields;
    }
    static int callback(String redirect,String query)throws Exception {
        java.net.HttpURLConnection c=(java.net.HttpURLConnection)new java.net.URL(redirect+"?"+query).openConnection();
        c.setConnectTimeout(3000);c.setReadTimeout(3000);try{return c.getResponseCode();}finally{c.disconnect();}
    }
    static void oauth(DesktopState state)throws Exception {
        String client="123456-test.apps.googleusercontent.com";int[] exchanges={0},rejected={0};
        java.util.concurrent.atomic.AtomicReference<Map<String,String>> authorization=new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<Throwable> browserFailure=new java.util.concurrent.atomic.AtomicReference<>();
        DesktopOAuth.Browser browser=url->{
            java.net.URI uri=java.net.URI.create(url);Map<String,String> f=query(uri);authorization.set(f);
            ok(uri.getHost().equals("accounts.google.com")&&f.get("client_id").equals(client)&&f.get("code_challenge_method").equals("S256"),"authorization uses the desktop client and S256 in the system browser");
            Thread thread=new Thread(()->{try{
                if(callback(f.get("redirect_uri"),"code=spoof&state=wrong")==400)rejected[0]++;
                callback(f.get("redirect_uri"),"code=accepted&state="+f.get("state"));
            }catch(Throwable e){browserFailure.set(e);}});thread.start();
        };
        EncryptedMailStore store=new EncryptedMailStore(state);
        DesktopOAuth oauth=new DesktopOAuth(client,store,browser,fields->{
            exchanges[0]++;
            if(fields.get("grant_type").equals("authorization_code")){
                ok(fields.get("code").equals("accepted")&&DesktopOAuth.challenge(fields.get("code_verifier")).equals(authorization.get().get("code_challenge")),"only the verified callback is exchanged with its matching PKCE verifier");
                return new JSONObject().put("access_token","test-access").put("refresh_token","test-refresh").put("expires_in",3600).put("scope",DesktopOAuth.MAIL_SCOPE+" "+DesktopOAuth.EMAIL_SCOPE);
            }
            return new JSONObject().put("access_token","test-refreshed").put("expires_in",3600);
        },token->"person@gmail.com");
        ok(oauth.authorize("person@googlemail.com").equals("person@googlemail.com")&&browserFailure.get()==null&&rejected[0]==1,"wrong state rejected; verified Googlemail alias preserved");
        ok(oauth.token("person@gmail.com").equals("test-access")&&exchanges[0]==1,"valid native access token reused without another browser login");
        oauth.invalidate("test-access");
        ok(oauth.token("person@gmail.com").equals("test-refreshed")&&exchanges[0]==2,"rejected access token refreshed with the same desktop client");
        DesktopOAuth restart=new DesktopOAuth(client,store,url->{throw new AssertionError("unexpected browser");},fields->{throw new AssertionError("unexpected exchange");},token->"person@gmail.com");
        ok(restart.token("person@gmail.com").equals("test-refreshed"),"restart restores tokens through the encrypted native store");
        fails("GMAIL_AUTH_REQUIRED",()->restart.token("other@gmail.com"));
        DesktopOAuth denied=new DesktopOAuth(client,store,url->{Map<String,String> f=query(java.net.URI.create(url));new Thread(()->{try{callback(f.get("redirect_uri"),"error=access_denied&state="+f.get("state"));}catch(Exception e){throw new RuntimeException(e);}}).start();},fields->{throw new AssertionError("denied code exchanged");},token->"person@gmail.com");
        fails("CANCELLED",()->denied.authorize(null));
        fails("GMAIL_DESKTOP_CLIENT_REQUIRED",()->new DesktopOAuth("",store,browser).authorize(null));
    }
    static void pdf(Path root)throws Exception {
        Path file=root.resolve("native-preview.pdf");
        try(var document=new org.apache.pdfbox.pdmodel.PDDocument()){
            var page=new org.apache.pdfbox.pdmodel.PDPage();document.addPage(page);
            try(var content=new org.apache.pdfbox.pdmodel.PDPageContentStream(document,page)){
                content.setNonStrokingColor(java.awt.Color.BLUE);content.addRect(40,40,200,200);content.fill();
            }
            document.save(file.toFile());
        }
        try(DesktopPdf preview=new DesktopPdf()){
            JSONObject opened=preview.open(file.toFile());String id=opened.getString("id");
            ok(opened.getInt("pages")==1,"isolated renderer opens a real PDF");
            JSONObject page=preview.page(id,0,900);
            byte[] png=Base64.decode(page.getString("data"),Base64.NO_WRAP);
            var image=javax.imageio.ImageIO.read(new ByteArrayInputStream(png));
            ok(image!=null&&image.getWidth()>=320&&image.getWidth()<=2048&&image.getHeight()<=2048,"PDF worker returns a bounded real PNG page");
            ok((image.getRGB(100,image.getHeight()-100)&0xffffff)==0x0000ff,"PDF page content is actually rendered");
            preview.close(id);fails("PDF_UNAVAILABLE",()->preview.page(id,0,900));
            Path bad=root.resolve("broken.pdf");Files.writeString(bad,"not a PDF");fails("PDF_UNAVAILABLE",()->preview.open(bad.toFile()));
            ok(preview.open(file.toFile()).getInt("pages")==1,"a malformed PDF does not break later rendering or the vault engine");
        }
    }
    static void folders(Path root,DesktopState state)throws Exception {
        Path source=Files.createDirectories(root.resolve("source-folder/nested"));
        Files.writeString(source.resolve("note.txt"),"source text");
        DesktopFolders folders=new DesktopFolders(state);
        JSONObject picked=folders.source(source.getParent().toString());JSONObject item=picked.getJSONArray("items").getJSONObject(0);
        ok(item.getString("path").equals("source-folder/nested/note.txt")&&new String(folders.read(item.getString("id"),0),StandardCharsets.UTF_8).equals("source text"),"chosen folder reads bounded bytes with the original relative path");
        Files.writeString(source.resolve("note.txt"),"a changed source must be selected again");
        fails("FILE_CHANGED",()->folders.read(item.getString("id"),0));folders.finish();
        fails("INVALID_INPUT",()->folders.read(item.getString("id"),0));
        Path library=Files.createDirectory(root.resolve("library"));folders.library(library.toString());
        byte[] data="verified library copy".getBytes(StandardCharsets.UTF_8);String hash=VaultCrypto.hex(MessageDigest.getInstance("SHA-256").digest(data));
        // Lesbarer Name beim Teilen (1.0.81): nur mit derselben Endung wie das Original
        ok("Rechnung - Stadtwerke.pdf".equals(OriginalFileStore.vorschlag("Brief 3.pdf","Rechnung - Stadtwerke.pdf"))&&"Brief 3.pdf".equals(OriginalFileStore.vorschlag("Brief 3.pdf","Rechnung.exe"))&&"Brief 3.pdf".equals(OriginalFileStore.vorschlag("Brief 3.pdf","")),"readable share name keeps the extension");
        OriginalFileStore originals=new OriginalFileStore(state);JSONObject started=originals.begin(hash,data.length,"source.txt","text/plain");
        originals.append(started.getString("ticket"),0,data);originals.finish(started.getString("ticket"));
        for(String name:new String[]{"CON.pdf","😀".repeat(150)+".PDF","Ж".repeat(220)+".txt","e\u0301".repeat(250)+".pdf"}){
            JSONObject copied=folders.copy(hash,name);String safe=copied.getString("name");
            ok(safe.length()<=160&&safe.getBytes(StandardCharsets.UTF_8).length<=200&&java.text.Normalizer.isNormalized(safe,java.text.Normalizer.Form.NFC)&&Arrays.equals(Files.readAllBytes(library.resolve(safe)),data),"real library copy handles reserved and long Unicode names");
            String next=folders.copy(hash,name).getString("name");ok(!next.equals(safe)&&Files.exists(library.resolve(safe)),"existing library file remains intact on a duplicate name");
        }
        folders.pause();ok(!folders.copy(hash,"paused.txt").getBoolean("copied"),"pausing keeps originals and previously made copies");
        DesktopFolders reopened=new DesktopFolders(state);ok(!reopened.state().getBoolean("enabled")&&reopened.state().getBoolean("configured")&&reopened.state().getString("name").equals("library"),"pause preserves the destination across reopen");
        ok(reopened.resume().getBoolean("enabled")&&new DesktopFolders(state).state().getBoolean("enabled"),"resume verifies the remembered destination and persists enabled state");
        ok(reopened.copy(hash,"resumed.txt").getBoolean("copied")&&Arrays.equals(Files.readAllBytes(library.resolve("resumed.txt")),data),"resumed library writes exact additional bytes without reselection");
        try(var names=Files.list(library)){ok(names.noneMatch(path->path.getFileName().toString().startsWith(".private-brain-copy-check-")),"resume removes its temporary access probe");}
        reopened.pause();Path absent=Files.createDirectory(root.resolve("gone-library"));reopened.library(absent.toString());reopened.pause();Files.delete(absent);
        try{reopened.resume();throw new AssertionError("missing destination was re-enabled");}catch(IOException expected){}
        ok(!new DesktopFolders(state).state().getBoolean("enabled")&&new DesktopFolders(state).state().getString("name").equals("gone-library")&&Arrays.equals(originals.read(hash,0),data),"failed resume keeps copying off and preserves originals and selected destination");
    }
    static void service(Path root,Path repository)throws Exception {
        Path resources=Files.createDirectory(root.resolve("resources")),chosen=Files.createDirectory(root.resolve("api-vault"));
        Files.copy(repository.resolve("windows/gmail-desktop.json"),resources.resolve("gmail-desktop.json"));
        Files.copy(repository.resolve("tools/native/semantic-model.json"),resources.resolve("semantic-model.json"));
        Files.copy(repository.resolve("tools/native/caption-model.json"),resources.resolve("caption-model.json"));
        Files.copy(repository.resolve("tools/native/meaning-models.json"),resources.resolve("meaning-models.json"));
        DesktopService service=new DesktopService(new DesktopState(root.resolve("api-device"),new TestProtection()),resources,(method,options)->switch(method){
            case "folder" -> new JSONObject().put("path",chosen.toString());
            case "password" -> new JSONObject().put("password",PASSWORD).put("repeat",PASSWORD).put("notice",true).put("remember",true);
            case "metered" -> new JSONObject().put("metered",true);
            case "key" -> new JSONObject().put("password","fixture-only-protection-key-not-real");
            default -> throw new IOException("unexpected native operation");
        });
        JSONObject created=service.call("ProVault","choose",new JSONObject());
        ok(created.getBoolean("created")&&created.getJSONObject("state").getBoolean("unlocked"),"vault choice uses the same created/state response contract as Android");
        service.call("ProVault","lock",new JSONObject());JSONObject unlocked=service.call("ProVault","unlock",new JSONObject());
        ok(unlocked.getBoolean("unlocked")&&unlocked.getJSONObject("state").getBoolean("unlocked"),"vault unlock uses the same unlocked/state response contract as Android");
        JSONObject opened=service.call("ProVault","choose",new JSONObject());
        ok(opened.getBoolean("opened")&&opened.getJSONObject("restored").getInt("accounts")==0,"opening another device folder reports restored account/draft state");
        byte[] large=new byte[180000];new Random(12).nextBytes(large);String hash=VaultCrypto.hex(MessageDigest.getInstance("SHA-256").digest(large));
        JSONObject begun=service.call("ProFiles","beginImport",new JSONObject().put("hash",hash).put("size",large.length).put("name","api-import.bin"));
        service.call("ProFiles","appendImport",new JSONObject().put("ticket",begun.getString("ticket")).put("offset",0).put("data",Base64.encodeToString(large,Base64.NO_WRAP)));
        service.call("ProFiles","finishImport",new JSONObject().put("ticket",begun.getString("ticket")));
        JSONObject read=service.call("ProFiles","readOriginal",new JSONObject().put("hash",hash).put("offset",0));
        ok(Arrays.equals(large,Base64.decode(read.getString("data"),Base64.NO_WRAP)),"real plugin transfer accepts a full native block instead of truncating to a text-field limit");
        Path sharedSource=root.resolve("Erfundener-Eingang.txt");Files.writeString(sharedSource,"Dauerhafter Eingang vor Quittung");
        service.call("DesktopInternal","receive",new JSONObject().put("paths",new JSONArray().put(sharedSource.toString())));
        JSONObject incoming=service.call("ProShare","pending",new JSONObject()).getJSONArray("items").getJSONObject(0);
        String incomingId=incoming.getString("id");
        DesktopService restarted=new DesktopService(new DesktopState(root.resolve("api-device"),new TestProtection()),resources,(method,options)->{throw new IOException("unexpected dialog");});
        JSONArray remaining=restarted.call("ProShare","pending",new JSONObject()).getJSONArray("items");
        ok(remaining.length()==1&&remaining.getJSONObject(0).getString("id").equals(incomingId),"Windows service restart preserves the incoming identifier without opening a dialog");
        byte[] incomingBytes=Base64.decode(restarted.call("ProShare","read",new JSONObject().put("id",incomingId).put("offset",0)).getString("data"),Base64.NO_WRAP);
        ok(Arrays.equals(incomingBytes,Files.readAllBytes(sharedSource)),"Windows restarted inbox returns the exact original bytes");
        restarted.call("ProShare","done",new JSONObject().put("id",incomingId));
        restarted.call("ProShare","done",new JSONObject().put("id",incomingId));
        DesktopService afterAck=new DesktopService(new DesktopState(root.resolve("api-device"),new TestProtection()),resources,(method,options)->new JSONObject());
        ok(afterAck.call("ProShare","pending",new JSONObject()).getJSONArray("items").length()==0&&Files.exists(sharedSource),"Windows repeated acknowledgment stays empty after restart and preserves the external source");
        JSONObject protection=service.call("ProProtect","checkHashes",new JSONObject().put("items",new JSONArray().put(hash)));
        ok(protection.has("items"),"protection adapter accepts the actual frontend items contract");
        JSONObject key=service.call("ProProtect","setKey",new JSONObject().put("service","virustotal"));
        ok(key.getBoolean("saved")&&!key.getBoolean("removed")&&key.has("state")&&!key.toString().contains("fixture-only-protection-key-not-real"),"native protection key commit returns the same saved/state contract without exposing the key");
        service.call("ProSemantic","markLoading",new JSONObject());service.call("DesktopInternal","rendererGone",new JSONObject());
        ok(service.call("ProSemantic","getState",new JSONObject()).getInt("crashes")==1,"renderer loss during model startup persists a guard against automatic retry");
        service.call("DesktopInternal","rendererGone",new JSONObject());
        ok(service.call("ProSemantic","getState",new JSONObject()).getInt("crashes")==1,"repeated renderer notices do not count the same interrupted model startup twice");
        service.call("ProSemantic","clearCrash",new JSONObject());ok(service.call("ProSemantic","getState",new JSONObject()).getInt("crashes")==0,"only an explicit retry clears the model crash guard");
        ok(!service.call("ProCaption","getState",new JSONObject()).getBoolean("installed"),"the image model (Sitzung 4) has its own switch and starts not installed");
        service.call("ProCaption","markLoading",new JSONObject());service.call("DesktopInternal","rendererGone",new JSONObject());
        ok(service.call("ProCaption","getState",new JSONObject()).getInt("crashes")==1&&service.call("ProSemantic","getState",new JSONObject()).getInt("crashes")==0,"a renderer loss while the image model starts is counted for the image model only");
        service.call("ProCaption","clearCrash",new JSONObject());
        ok(service.call("DesktopInternal","modelAsset",new JSONObject().put("url","https://pbmodel.localhost/models/Xenova/vit-gpt2-image-captioning/config.json")).optBoolean("missing",false),"an image-model file is not served before the model is loaded and checked");
        // Pro-Umbau 5: second meaning model, two stages with their own folders, pins and crash guards.
        JSONObject meaning=service.call("ProMeaning","getState",new JSONObject());
        JSONObject mi=meaning.getJSONObject("stages").getJSONObject("mittel"),gr=meaning.getJSONObject("stages").getJSONObject("gross");
        ok(!mi.getBoolean("installed")&&!gr.getBoolean("installed")&&meaning.getString("running").isEmpty(),"the second meaning model (both stages) starts not installed and not loading");
        ok(mi.getInt("files")==7&&gr.getInt("files")==7&&mi.getLong("total")==315867266L&&gr.getLong("total")==598988472L,"each stage carries the library and its own model files with the pinned sizes");
        String bad="";try{service.call("ProMeaning","install",new JSONObject().put("stage","klein"));}catch(Exception error){bad=String.valueOf(error.getMessage());}
        ok(bad.contains("INVALID_INPUT"),"stage klein (Modul 03's own model) or an unknown stage is refused");
        service.call("ProMeaning","markLoading",new JSONObject().put("stage","gross"));service.call("DesktopInternal","rendererGone",new JSONObject());
        JSONObject after=service.call("ProMeaning","getState",new JSONObject()).getJSONObject("stages");
        ok(after.getJSONObject("gross").getInt("crashes")==1&&after.getJSONObject("mittel").getInt("crashes")==0&&service.call("ProSemantic","getState",new JSONObject()).getInt("crashes")==0,"a renderer loss while stage gross starts is counted for that stage only");
        service.call("ProMeaning","clearCrash",new JSONObject().put("stage","gross"));
        ok(service.call("ProMeaning","getState",new JSONObject()).getJSONObject("stages").getJSONObject("gross").getInt("crashes")==0,"only an explicit retry clears the stage's crash guard");
        ok(service.call("DesktopInternal","modelAsset",new JSONObject().put("url","https://pbmodel.localhost/models/Xenova/multilingual-e5-base/config.json")).optBoolean("missing",false)
            &&service.call("DesktopInternal","modelAsset",new JSONObject().put("url","https://pbmodel.localhost/models/Xenova/multilingual-e5-large/onnx/model_quantized.onnx")).optBoolean("missing",false),"a second-model file is not served before its stage is loaded and checked");
        // Ein Laufzeitordner ohne caption-model.json (älterer Stand, Protokollprobe): der Dienst startet, das Bildmodell ist nur nicht installierbar.
        Path bare=Files.createDirectory(root.resolve("resources-ohne-bildmodell"));
        Files.copy(repository.resolve("windows/gmail-desktop.json"),bare.resolve("gmail-desktop.json"));
        Files.copy(repository.resolve("tools/native/semantic-model.json"),bare.resolve("semantic-model.json"));
        DesktopService ohne=new DesktopService(new DesktopState(root.resolve("api-device-ohne"),new TestProtection()),bare,(method,options)->new JSONObject());
        ok(!ohne.call("ProCaption","getState",new JSONObject()).getBoolean("installed"),"without caption-model.json the engine still starts and the image model is simply not installed");
        String ohnePins="";try{ohne.call("ProCaption","install",new JSONObject());}catch(Exception error){ohnePins=String.valueOf(error.getMessage());}
        ok(ohnePins.contains("NO_PINS"),"without caption-model.json installing the image model fails with NO_PINS instead of killing the engine");
        String ohneMeaning="";try{ohne.call("ProMeaning","install",new JSONObject().put("stage","mittel"));}catch(Exception error){ohneMeaning=String.valueOf(error.getMessage());}
        ok(ohneMeaning.contains("NO_PINS"),"without meaning-models.json the second meaning model is simply not installable (NO_PINS)");
    }
    /** „Briefe aus der Familienakte holen“ (1.0.80): der andere Tresor ist nur einmal offen, die feste Verbindung bleibt Byte für Byte. */
    static void einmalAnderer(Path root,Path resources)throws Exception {
        String fremdPasswort="Erfundenes anderes Passwort 7";
        Path karte=Files.createDirectory(root.resolve("karte")),eigen=Files.createDirectory(karte.resolve("Family_Projekt_de")),anderer=Files.createDirectory(karte.resolve("Meine Familienakte")),leer=Files.createDirectory(root.resolve("Urlaub"));
        DesktopState state=new DesktopState(root.resolve("einmal-device"),new TestProtection());
        Path[] wahl={eigen};String[] passwort={PASSWORD};java.util.List<JSONObject> fragen=new java.util.ArrayList<>();
        DesktopService app=new DesktopService(state,resources,(m,o)->switch(m){
            case "folder" -> wahl[0]==null?new JSONObject().put("cancelled",true):new JSONObject().put("path",wahl[0].toString());
            // Nach einem falschen Passwort fragt die App noch einmal; hier bricht der Nutzer dann ab.
            case "password" -> {fragen.add(o);yield o.optBoolean("falsch")?new JSONObject().put("cancelled",true):new JSONObject().put("password",passwort[0]).put("remember",true);}
            default -> throw new IOException("unexpected dialog");});
        try(var a=de.familyprojekt.tresor.TresorOrdner.anlegen(new de.familyprojekt.tresor.DateiAblage(eigen.toFile()),"familienakte",PASSWORD);
            var b=de.familyprojekt.tresor.TresorOrdner.anlegen(new de.familyprojekt.tresor.DateiAblage(anderer.toFile()),"familienakte",fremdPasswort)){
            var post=new de.familyprojekt.tresor.Uebergaben(b);byte[] brief="Erfundener Brief".getBytes(StandardCharsets.UTF_8);
            app.call("ProVault","tresorEinziehen",new JSONObject().put("nurVerbinden",true));
            JSONObject vorher=app.call("ProVault","tresorZustand",new JSONObject());
            ok(!vorher.getBoolean("fachDa")&&vorher.getString("ort").equals(eigen.toString()),"The connected vault names its place and says that nobody has put anything in for Private Brain yet");
            JSONObject o=new JSONObject();
            wahl[0]=leer;JSONObject keiner=app.call("ProVault","tresorEinmal",o);
            wahl[0]=eigen;JSONObject derselbe=app.call("ProVault","tresorEinmal",o);
            wahl[0]=anderer.resolve("Tresorordner");JSONObject darin=app.call("ProVault","tresorEinmal",o);
            ok(keiner.getString("grund").equals("KEINER")&&keiner.getString("ordner").equals("Urlaub")&&derselbe.getString("grund").equals("DERSELBE")&&darin.getString("grund").equals("DARIN"),"A wrong folder is explained by its reason, no vault is opened");
            var sent=post.senden("private-brain","familie-80","akte-80","","Brief.txt","text/plain",new ByteArrayInputStream(brief));
            wahl[0]=anderer;passwort[0]=PASSWORD;fragen.clear();JSONObject vertippt=app.call("ProVault","tresorEinmal",o);
            ok(vertippt.optBoolean("abgebrochen")&&fragen.size()==2&&!fragen.get(0).has("falsch")&&fragen.get(1).getBoolean("falsch")&&!fragen.get(1).getBoolean("halberPlatz"),"A wrong password asks again instead of giving up; cancelling then opens nothing");
            passwort[0]=fremdPasswort;wahl[0]=karte;JSONObject offen=app.call("ProVault","tresorEinmal",o); // die Karte darüber: der verbundene zählt nicht
            ok(offen.getString("kennung").equals(b.id())&&offen.getInt("anzahl")==1&&offen.getInt("briefe")==1&&offen.getString("ort").equals(anderer.toString()),"The folder above finds the other vault and counts its letters before anything is fetched");
            JSONObject in=new JSONObject().put("vaultId",b.id()).put("entryId",sent.id);
            ok(app.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","eingang").put("vaultId",b.id())).getJSONArray("items").length()==1&&app.call("ProVault","tresorUebergabe",new JSONObject(in.toString()).put("aktion","lesen")).getString("originalHash").equals(sent.sha256),"Its letters are read through the same checked way");
            app.call("ProVault","tresorUebergabe",new JSONObject(in.toString()).put("aktion","quittieren").put("sha256",sent.sha256));
            ok(post.bestaetigt("private-brain",sent.id)&&new de.familyprojekt.tresor.Uebergaben(b).offen().stream().noneMatch(m->"eingang-private-brain".equals(m.get("ziel"))),"Fetched letters are ticked off in the other vault");
            fails("TRESOR_UEBERGABE_VERTRAG",()->app.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","senden").put("vaultId",b.id()).put("vertrag",new JSONObject())));
            JSONObject nachher=app.call("ProVault","tresorZustand",new JSONObject());
            ok(nachher.toString().equals(vorher.toString())&&nachher.getBoolean("offen"),"The fixed connection is exactly as before");
            app.call("ProVault","tresorEinmal",new JSONObject().put("aktion","schliessen"));
            fails("TRESOR_UEBERGABE_FREMD",()->app.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","eingang").put("vaultId",b.id())));
            // „Sperren“ von Hand: der gemerkte Schlüssel des eigenen Tresors bleibt zu, auch über den Weg zum anderen, und der andere geht mit zu.
            app.call("ProVault","tresorEinmal",o);app.call("ProVault","tresorSperren",new JSONObject());
            JSONObject beimAnderen=new JSONObject().put("aktion","eingang").put("vaultId",b.id()),beimEigenen=new JSONObject().put("aktion","eingang").put("vaultId",a.id());
            fails("TRESOR_GESPERRT",()->app.call("ProVault","tresorUebergabe",beimAnderen));
            app.call("ProVault","tresorEinmal",o);
            ok(app.call("ProVault","tresorUebergabe",beimAnderen).has("items")&&!app.call("ProVault","tresorZustand",new JSONObject()).getBoolean("offen"),"Opening another vault by its password leaves the locked own vault locked");
            fails("TRESOR_GESPERRT",()->app.call("ProVault","tresorUebergabe",beimEigenen));
            app.call("ProVault","tresorEinmal",new JSONObject().put("aktion","schliessen"));
            wahl[0]=null;ok(app.call("ProVault","tresorEinmal",o).getBoolean("abgebrochen"),"Cancelling the folder choice changes nothing");
            boolean gemerkt;try(var files=Files.walk(root.resolve("einmal-device"))){gemerkt=files.filter(Files::isRegularFile).anyMatch(f->{try{return new String(Files.readAllBytes(f),StandardCharsets.ISO_8859_1).contains("Meine Familienakte");}catch(IOException e){return true;}});}
            ok(!gemerkt&&app.call("ProVault","tresorEinmal",o).getBoolean("abgebrochen"),"Neither place nor password of the other vault is remembered");
        }
    }

    /** Schneidet den neuesten Stand eines Schreibers in der Mitte ab, wie nach einem harten Ende beim Schreiben (Apps bis 26.12.2026). */
    static Path halbieren(Path tresor,String fach,String schreiber)throws Exception {
        Path ordner=tresor.resolve("Tresorordner/verzeichnis").resolve(fach).resolve(schreiber),neuester;
        try(var l=Files.list(ordner)){neuester=l.filter(p->p.getFileName().toString().startsWith("v-")).max(java.util.Comparator.naturalOrder()).orElseThrow();}
        byte[] b=Files.readAllBytes(neuester);Files.write(neuester,Arrays.copyOf(b,b.length/2));return neuester;
    }
    static java.util.List<JSONObject> hinweise(JSONObject r){var l=new java.util.ArrayList<JSONObject>();JSONArray a=r.optJSONArray("tresorHinweise");for(int i=0;a!=null&&i<a.length();i++)l.add(a.getJSONObject(i));return l;}
    /** Halber neuester Stand des Inhaltsverzeichnisses: im eigenen und im anderen Tresor, von einer anderen App und von Private Brain selbst. */
    static void tresorBefund(Path root,Path repository)throws Exception {
        Path resources=Files.createDirectory(root.resolve("res")),eigen=Files.createDirectory(root.resolve("Family_Projekt_de")),anderer=Files.createDirectory(root.resolve("Meine Familienakte"));
        for(String name:new String[]{"semantic-model.json","caption-model.json","meaning-models.json"})Files.copy(repository.resolve("tools/native/"+name),resources.resolve(name));
        Files.copy(repository.resolve("windows/gmail-desktop.json"),resources.resolve("gmail-desktop.json"));
        TestProtection protection=new TestProtection();Path home=root.resolve("befund-device");Path[] wahl={eigen};
        java.util.List<JSONObject> fragen=new java.util.ArrayList<>();java.util.ArrayDeque<String> antworten=new java.util.ArrayDeque<>();DesktopService[] dienst=new DesktopService[1];boolean[] frei={false};
        DesktopService.Host host=(m,o)->switch(m){
            case "folder" -> new JSONObject().put("path",wahl[0].toString());
            case "password" -> {
                fragen.add(o);
                // Solange das Passwort-Fenster offen ist, antwortet der Tresor weiter (das Fenster hält den einen Tresor-Thread nicht fest).
                var f=java.util.concurrent.CompletableFuture.supplyAsync(()->{try{return dienst[0].call("ProVault","tresorZustand",new JSONObject());}catch(Exception e){throw new RuntimeException(e);}});
                f.get(5,java.util.concurrent.TimeUnit.SECONDS);frei[0]=true;
                String p=antworten.poll();yield p==null?new JSONObject().put("cancelled",true):new JSONObject().put("password",p).put("remember",true);
            }
            default -> throw new IOException("unexpected dialog");};
        try(var fa=de.familyprojekt.tresor.TresorOrdner.anlegen(new de.familyprojekt.tresor.DateiAblage(eigen.toFile()),"familienakte",PASSWORD);
            var fb=de.familyprojekt.tresor.TresorOrdner.anlegen(new de.familyprojekt.tresor.DateiAblage(anderer.toFile()),"familienakte",PASSWORD)){
            var post=new de.familyprojekt.tresor.Uebergaben(fa);byte[] b1="Erfundener Brief eins".getBytes(StandardCharsets.UTF_8),b2="Erfundener Brief zwei".getBytes(StandardCharsets.UTF_8);
            var s1=post.senden("private-brain","brief-1","akte-1","","Brief-1.txt","text/plain",new ByteArrayInputStream(b1));post.senden("private-brain","brief-2","akte-2","","Brief-2.txt","text/plain",new ByteArrayInputStream(b2));
            // Ein halber Passwort-Platz: vertippt heißt „falsch“, neuer Versuch mit Zusatz; das richtige Passwort öffnet trotzdem.
            Path verwaltung=eigen.resolve("Tresorordner"),platz;try(var l=Files.list(verwaltung)){platz=l.filter(p->p.getFileName().toString().startsWith("kennwort-")).findFirst().orElseThrow();}
            byte[] ganz=Files.readAllBytes(platz);Path halb=verwaltung.resolve("kennwort-00000000-0000-4000-8000-000000000000.json");Files.write(halb,Arrays.copyOf(ganz,ganz.length/2));
            DesktopService app=dienst[0]=new DesktopService(new DesktopState(home,protection),resources,host);
            antworten.add("Vertippt-2026");antworten.add(PASSWORD);JSONObject verbunden=app.call("ProVault","tresorEinziehen",new JSONObject().put("nurVerbinden",true));
            ok(verbunden.getBoolean("offen")&&fragen.size()==2&&fragen.get(1).getBoolean("falsch")&&fragen.get(1).getBoolean("halberPlatz"),"A mistyped password asks again and names the half-written password slot; the right one still opens");
            ok(frei[0],"The vault keeps answering while the password window is open");
            Files.delete(halb);
            // Die Familienakte endete beim Schreiben: Brief davor lesbar, Hinweis in jeder Antwort, nichts still.
            ok(hinweise(verbunden).isEmpty(),"An intact vault carries no notice");
            halbieren(eigen,"eingang-private-brain","familienakte");
            String id=fa.id();JSONObject eingang=new JSONObject().put("aktion","eingang").put("vaultId",id);
            JSONObject r=app.call("ProVault","tresorUebergabe",eingang);var h=hinweise(r);
            ok(r.getJSONArray("items").length()==1&&h.size()==1&&h.get(0).getString("art").equals("abgeschnitten")&&h.get(0).getString("schreiber").equals("familienakte")&&h.get(0).getString("fach").equals("eingang-private-brain")&&h.get(0).getString("tresor").equals(id)&&!h.get(0).has("anderer"),"A cut-off table of contents falls back to the one before and says so");
            JSONObject brief=app.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","lesen").put("vaultId",id).put("entryId",s1.id));
            ok(brief.getString("originalHash").equals(s1.sha256)&&hinweise(brief).size()==1&&hinweise(app.call("ProVault","tresorZustand",new JSONObject())).size()==1&&hinweise(app.call("ProVault","tresorFach",new JSONObject().put("fach","eingang-private-brain"))).size()==1,"The letter before is readable, and every answer carries the notice");
            var liegt=app.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","ohneEintrag").put("vaultId",id)).getJSONArray("items");
            ok(liegt.length()==1&&liegt.getJSONObject(0).getString("ziel").equals("private-brain")&&liegt.getJSONObject(0).getString("verweis").contains("brief-2"),"The letter missing from the cut-off table is found in the own inbox");
            DesktopService neu=dienst[0]=new DesktopService(new DesktopState(home,protection),resources,(m,o)->{throw new IOException("unexpected dialog");});
            r=neu.call("ProVault","tresorUebergabe",eingang);ok(r.getJSONArray("items").length()==1&&hinweise(r).size()==1,"Also after a restart with the remembered key");
            fa.heilenErlauben();post.senden("private-brain","brief-2","akte-2","","Brief-2.txt","text/plain",new ByteArrayInputStream(b2));post.senden("private-brain","brief-2","akte-2","","Brief-2.txt","text/plain",new ByteArrayInputStream(b2));
            r=neu.call("ProVault","tresorUebergabe",eingang);ok(r.getJSONArray("items").length()==2&&hinweise(r).isEmpty(),"Sent again: both letters, none twice, and the notice is gone");
            // Private Brain selbst endete beim Schreiben.
            OriginalFileStore originals=new OriginalFileStore(new DesktopState(home,protection));java.util.function.Function<String,JSONObject> auftrag=n->{try{
                byte[] x=("Erfundene Antwort "+n).getBytes(StandardCharsets.UTF_8);String sha=HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(x));
                JSONObject t=originals.begin(sha,x.length,n+".txt","text/plain");if(!t.optBoolean("stored")){originals.append(t.getString("ticket"),0,x);originals.finish(t.getString("ticket"));}
                return new JSONObject().put("aktion","senden").put("vaultId",id).put("vertrag",new JSONObject().put("vertrag",de.familyprojekt.tresor.Uebergaben.VERTRAG).put("id",n).put("quelle","private-brain").put("ziel","familienakte").put("dokumentId",sha).put("name",n+".txt").put("mime","text/plain").put("groesse",x.length).put("sha256",sha));
            }catch(Exception e){throw new RuntimeException(e);}};
            neu.call("ProVault","tresorUebergabe",auftrag.apply("pb-1"));String zwei=neu.call("ProVault","tresorUebergabe",auftrag.apply("pb-2")).getString("id");
            Path stand=halbieren(eigen,"eingang-familienakte","private-brain");
            JSONObject ohne=neu.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","ohneEintrag").put("vaultId",id));
            ok(ohne.getJSONArray("items").length()==1&&ohne.getJSONArray("items").getJSONObject(0).getString("verweis").contains("pb-2")&&ohne.getJSONArray("items").getJSONObject(0).getString("ziel").equals("familienakte"),"The file whose entry got lost is named");
            JSONObject noch=neu.call("ProVault","tresorUebergabe",auftrag.apply("pb-2"));
            ok(noch.getString("id").equals(zwei)&&new de.familyprojekt.tresor.Uebergaben(fa).offen().stream().filter(m->"eingang-familienakte".equals(m.get("fach"))||"familienakte".equals(((Map<?,?>)m.get("vertrag")).get("ziel"))).count()==2&&hinweise(noch).size()==1&&hinweise(noch).get(0).getString("schreiber").equals("private-brain"),"Sending again keeps its identifier, the receiver gets nothing twice, and the own notice is shown");
            ok(!Files.exists(stand)&&Files.exists(stand.resolveSibling("beiseite-abgeschnitten-"+stand.getFileName())),"The unreadable file is set aside, not deleted");
            // Der ANDERE Tresor („Briefe aus der Familienakte holen“).
            var fremd=new de.familyprojekt.tresor.Uebergaben(fb);var f1=fremd.senden("private-brain","alt-1","a1","","Alt-1.txt","text/plain",new ByteArrayInputStream(b1));fremd.senden("private-brain","alt-2","a2","","Alt-2.txt","text/plain",new ByteArrayInputStream(b2));
            halbieren(anderer,"eingang-private-brain","familienakte");fb.heilenErlauben();DesktopService drei=dienst[0]=new DesktopService(new DesktopState(home,protection),resources,host);wahl[0]=anderer;antworten.add(PASSWORD);
            JSONObject lage=drei.call("ProVault","tresorEinmal",new JSONObject());var ha=hinweise(lage).stream().filter(x->x.optBoolean("anderer")).toList();
            ok(lage.getInt("briefe")==1&&ha.size()==1&&ha.get(0).getString("ort").equals(anderer.toString())&&ha.get(0).getString("tresor").equals(fb.id()),"A damaged other vault opens too, and its notice names the place");
            var dort=drei.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","ohneEintrag").put("vaultId",fb.id())).getJSONArray("items");
            ok(dort.length()==1&&dort.getJSONObject(0).getString("ziel").equals("private-brain")&&dort.getJSONObject(0).getString("verweis").contains("alt-2"),"The search looks into the other vault while it is open, not into the own one");
            JSONObject altBrief=drei.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","lesen").put("vaultId",fb.id()).put("entryId",f1.id));
            drei.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","quittieren").put("vaultId",fb.id()).put("entryId",f1.id).put("sha256",f1.sha256));
            ok(altBrief.getString("originalHash").equals(f1.sha256)&&fremd.bestaetigt("private-brain",f1.id),"Its letter before is fetched and ticked off");
            // Viele Aufrufe zugleich: alles auf einem Thread, keiner stört den anderen.
            var pool=java.util.concurrent.Executors.newFixedThreadPool(8);var viele=new java.util.ArrayList<java.util.concurrent.Future<Integer>>();
            for(int i=0;i<48;i++){int n=i;viele.add(pool.submit(()->n%3==0?drei.call("ProVault","tresorFach",new JSONObject().put("fach","eingang-private-brain")).getJSONArray("eintraege").length():n%3==1?drei.call("ProVault","tresorUebergabe",eingang).getJSONArray("items").length():drei.call("ProVault","tresorUebergabe",auftrag.apply("pb-1")).getString("id").isEmpty()?0:2));}
            boolean gleich=true;for(var f:viele)gleich&=f.get()==2;pool.shutdown();ok(gleich&&!TresorFaden.hier(),"48 calls at once run one after another on the one vault thread, each with the right answer");
            drei.call("ProVault","tresorEinmal",new JSONObject().put("aktion","schliessen"));
        }
    }

    static void proVerbund(Path root,Path repository)throws Exception {
        Path resources=Files.createDirectory(root.resolve("pro-resources")),common=Files.createDirectory(root.resolve("pro-common"));
        for(String name:new String[]{"semantic-model.json","caption-model.json","meaning-models.json"})Files.copy(repository.resolve("tools/native/"+name),resources.resolve(name));
        Files.copy(repository.resolve("windows/gmail-desktop.json"),resources.resolve("gmail-desktop.json"));
        TestProtection protection=new TestProtection();Path home=root.resolve("pro-device");
        DesktopState state=new DesktopState(home,protection);
        DesktopService.Host host=(method,options)->switch(method){
            case "folder" -> new JSONObject().put("path",common.toString());
            case "password" -> new JSONObject().put("password",PASSWORD).put("repeat",PASSWORD).put("notice",true).put("remember",true);
            default -> throw new IOException("unexpected dialog");
        };
        einmalAnderer(root,resources);
        try(var family=de.familyprojekt.tresor.TresorOrdner.anlegen(new de.familyprojekt.tresor.DateiAblage(common.toFile()),"familienakte",PASSWORD)){
            var sender=new de.familyprojekt.tresor.Uebergaben(family);
            byte[] original="Erfundener Pro-Brief für Private Brain".getBytes(StandardCharsets.UTF_8);
            var sent=sender.senden("private-brain","familie-17","akte-17","","Brief.txt","text/plain",new ByteArrayInputStream(original));
            DesktopService first=new DesktopService(state,resources,host);
            JSONObject connected=first.call("ProVault","tresorEinziehen",new JSONObject().put("nurVerbinden",true));
            ok(connected.getBoolean("offen")&&connected.getString("kennung").equals(family.id())&&!first.call("ProVault","state",new JSONObject()).getBoolean("configured"),"Windows common vault connects without configuring or migrating the private app vault");
            String id=family.id();JSONObject incoming=new JSONObject().put("vaultId",id).put("entryId",sent.id);
            ok(first.call("ProVault","tresorUebergabe",new JSONObject().put("aktion","eingang").put("vaultId",id)).getJSONArray("items").length()==1,"Windows sees the actual Family sender entry through the canonical contract");
            JSONObject read=first.call("ProVault","tresorUebergabe",new JSONObject(incoming.toString()).put("aktion","lesen"));
            OriginalFileStore originals=new OriginalFileStore(state);
            ok(read.getString("originalHash").equals(sent.sha256)&&Arrays.equals(Files.readAllBytes(originals.file(sent.sha256).toPath()),original)&&!sender.bestaetigt("private-brain",sent.id),"Native receive stores exact bytes but does not claim catalog acceptance");
            DesktopService reopened=new DesktopService(new DesktopState(home,protection),resources,(m,o)->{throw new IOException("unexpected password");});
            ok(reopened.call("ProVault","tresorZustand",new JSONObject()).getBoolean("offen"),"Windows restores the selected common vault with its OS-protected remembered key");
            JSONObject wrong=new JSONObject(incoming.toString()).put("aktion","quittieren").put("sha256","0".repeat(64));
            fails("TRESOR_UEBERGABE_PRUEFSUMME",()->reopened.call("ProVault","tresorUebergabe",wrong));
            ok(!sender.bestaetigt("private-brain",sent.id),"A rejected receiver hash leaves the actual sender unconfirmed");
            JSONObject accepted=new JSONObject(incoming.toString()).put("aktion","quittieren").put("sha256",sent.sha256);
            reopened.call("ProVault","tresorUebergabe",accepted);reopened.call("ProVault","tresorUebergabe",accepted);
            ok(sender.bestaetigt("private-brain",sent.id)&&family.verzeichnis("eingang-private-brain").stream().anyMatch(e->e.id.equals(sent.id)),"Repeated receiver acknowledgment leaves the sender original present");
            JSONObject contract=new JSONObject().put("vertrag",de.familyprojekt.tresor.Uebergaben.VERTRAG).put("id","pb-zurueck-17")
                .put("quelle","private-brain").put("ziel","familienakte").put("dokumentId",sent.sha256).put("bezug","familie-17")
                .put("name","Brief.txt").put("mime","text/plain").put("groesse",original.length).put("sha256",sent.sha256);
            JSONObject sendArgs=new JSONObject().put("aktion","senden").put("vaultId",id).put("vertrag",contract);
            JSONObject back=reopened.call("ProVault","tresorUebergabe",sendArgs),again=reopened.call("ProVault","tresorUebergabe",sendArgs);
            ok(back.getString("id").equals(again.getString("id"))&&Arrays.equals(sender.lesen(back.getString("id")),original)&&sender.beschreibung(back.getString("id")).get("bezug").equals("familie-17"),"Windows return preserves source relation and deduplicates the same transfer identifier");
            JSONObject status=new JSONObject().put("aktion","stand").put("vaultId",id).put("entryId",back.getString("id")).put("ziel","familienakte");
            ok(!reopened.call("ProVault","tresorUebergabe",status).getBoolean("bestaetigt"),"Return delivery alone is not claimed as Family acceptance");
            sender.quittieren(back.getString("id"),sent.sha256);
            ok(reopened.call("ProVault","tresorUebergabe",status).getBoolean("bestaetigt"),"The actual target mark confirms the return");
            // Mail-Aufbewahrung (Klaus 09.12.2026): Marken „übernommen“ anderer Apps und die Sperre fürs Aufräumen.
            family.markeSetzen("private-brain","a1b2c3");
            JSONObject marks=reopened.call("ProVault","tresorMarken",new JSONObject());
            ok(marks.getString("ort").equals("tresor")&&marks.getJSONArray("marken").toList().contains("a1b2c3")&&marks.getJSONObject("apps").getInt("familienakte")==1,"Windows reads which Private Brain entries another Pro app has taken over");
            JSONObject held=reopened.call("ProVault","aufraeumSperre",new JSONObject().put("nehmen",true).put("ms",600000));
            Path lockFile=common.resolve("Private Brain").resolve("aufraeumen-sperre.json");
            ok(held.getBoolean("gehalten")&&Files.readString(lockFile).contains("\"wer\":\"de.familyprojekt.privatebrain.pro.windows\""),"Clean-up lock is taken and names only the app, no mail content");
            reopened.call("ProVault","aufraeumSperre",new JSONObject().put("nehmen",false));
            ok(!Files.exists(lockFile),"Releasing the clean-up lock removes it");
            String foreign=new JSONObject().put("format","pb-aufraeumen-sperre").put("version",1).put("wer","de.familyprojekt.familienakte").put("am",1).put("bis",System.currentTimeMillis()+600000).toString();
            Files.writeString(lockFile,foreign);
            JSONObject refused=reopened.call("ProVault","aufraeumSperre",new JSONObject().put("nehmen",true));
            ok(!refused.getBoolean("gehalten")&&refused.getString("wer").equals("de.familyprojekt.familienakte")&&Files.readString(lockFile).equals(foreign),"A running clean-up of another app is never taken over or touched");
            reopened.call("ProVault","aufraeumSperre",new JSONObject().put("nehmen",false));
            ok(Files.readString(lockFile).equals(foreign),"Releasing never removes another app's valid lock");
            Files.writeString(lockFile,foreign.replace("\"bis\":","\"bis\":1,\"alt\":"));
            ok(reopened.call("ProVault","aufraeumSperre",new JSONObject().put("nehmen",true)).getBoolean("gehalten"),"An expired lock of another app is replaced");
            reopened.call("ProVault","aufraeumSperre",new JSONObject().put("nehmen",false));
            // Kopien im gemeinsamen Format: ablegen, in den Papierkorb-Ordner verschieben, lesbar wie vorher, endgültig löschen.
            Path kopien=common.resolveSibling("pb-kopien");Files.createDirectories(kopien);
            try(var pb=de.familyprojekt.tresor.TresorOrdner.anlegen(new de.familyprojekt.tresor.DateiAblage(kopien.toFile()),"private-brain",PASSWORD)){
                pb.fachAnlegen("private-brain");var ablage=new de.familyprojekt.tresor.DateiAblage(kopien.toFile());
                byte[] eml="Message-ID: <k1@example.invalid>\r\nSubject: Probe\r\n\r\nErfundener Text".getBytes(StandardCharsets.UTF_8);
                JSONObject row=MailAufbewahrung.kopieAblegen(pb,eml,"Probe/Brief",5,"Erfundener Text");
                String kid=row.getString("id");
                ok(row.getString("verschluesselung").equals("fpt1")&&row.getString("verweis").equals("Mail/"+kid+".fpt")&&row.getString("name").equals("Probe_Brief.eml")&&row.getString("art").equals("message/rfc822"),"A mail copy lies in the shared format under Private Brain/Mail with the file id as row id");
                JSONObject moved=MailAufbewahrung.kopieVerschieben(ablage,"Mail/"+kid+".fpt","Papierkorb");
                var e=de.familyprojekt.tresor.Eintrag.ausMap(new JSONObject(row.toString()).put("verweis",moved.getString("verweis")).put("datum",row.getLong("datum")).put("groesse",row.getLong("groesse")).toMap());
                byte[] gelesen;try(var in=pb.oeffnen("private-brain",e)){gelesen=in.readAllBytes();}
                ok(moved.getString("verweis").equals("Papierkorb/"+kid+".fpt")&&!Files.exists(kopien.resolve("Private Brain/Mail/"+kid+".fpt"))&&Arrays.equals(gelesen,eml),"Moving a copy into Papierkorb/ keeps it readable for every app and leaves no second file");
                fails("TRESOR_EINTRAG_UNGUELTIG",()->MailAufbewahrung.kopieLoeschen(ablage,"../tresorordner.json"));
                fails("INVALID_INPUT",()->MailAufbewahrung.kopieVerschieben(ablage,"Papierkorb/"+kid+".fpt","Fremd"));
                ok(MailAufbewahrung.kopieLoeschen(ablage,"Papierkorb/"+kid+".fpt").getBoolean("geloescht")&&!Files.exists(kopien.resolve("Private Brain/Papierkorb/"+kid+".fpt")),"Deleting for good removes only the own copy file");
                var rows=TresorEinzug.eintraege(java.util.List.of(new JSONObject(row.toString()).put("datum",5L).toMap(),new JSONObject(row.toString()).put("datum",5L).put("verweis","Mail/andere.fpt").toMap()));
                ok(rows.get(0).verschluesselung.equals("fpt1")&&rows.get(1).verschluesselung.equals("app"),"Only a row naming exactly its own copy file stays a shared-format row");
            }
            fails("TRESOR_UEBERGABE_FREMD",()->reopened.call("ProVault","tresorUebergabe",new JSONObject(status.toString()).put("vaultId","foreign")));
            reopened.call("ProVault","tresorSperren",new JSONObject());
            ok(!reopened.call("ProVault","tresorZustand",new JSONObject()).getBoolean("offen"),"Explicit common-vault lock does not reopen a remembered key");
            fails("TRESOR_GESPERRT",()->reopened.call("ProVault","tresorUebergabe",status));
            reopened.call("ProVault","tresorEinziehen",new JSONObject().put("nurVerbinden",true));
            Path moved=common.resolveSibling("pro-common-kept");Files.move(common,moved);Files.createDirectory(common);
            try(var other=de.familyprojekt.tresor.TresorOrdner.anlegen(new de.familyprojekt.tresor.DateiAblage(common.toFile()),"familienakte",PASSWORD)){
                fails("TRESOR_UEBERGABE_FREMD",()->reopened.call("ProVault","tresorUebergabe",status));
                ok(!reopened.call("ProVault","tresorZustand",new JSONObject()).getBoolean("offen"),"Replacing the selected disk folder never exposes a different vault through the old connection");
            }
        }
    }

    static void tls(DesktopState state)throws Exception {
        AppNetwork.setOffline(state,false);
        try(TestMailTlsServer server=new TestMailTlsServer("test",false,false)){
            var client=javax.mail.Session.getInstance(MailAccount.properties()).getStore("imaps");boolean rejected=false;
            try{client.connect("localhost",server.port,"test","not-a-real-password");}catch(Exception expected){rejected=true;}finally{client.close();}
            server.await();ok(rejected&&server.authentications.get()==0,"untrusted TLS is rejected before any IMAP authentication");
        }
        try(TestMailTlsServer server=new TestMailTlsServer("test",false,false)){
            var properties=MailAccount.properties();properties.put("mail.imaps.ssl.socketFactory",server.trustedClient);
            var client=javax.mail.Session.getInstance(properties).getStore("imaps");boolean rejected=false;
            try{client.connect(server.numericHost(),server.port,"test","not-a-real-password");}catch(Exception expected){rejected=true;}finally{client.close();}
            server.await();ok(rejected&&server.authentications.get()==0,"a trusted test issuer still cannot bypass hostname validation");
        }
        for(boolean smtp:new boolean[]{false,true})try(TestMailTlsServer server=new TestMailTlsServer("test",smtp,false,true)){
            String protocol=smtp?"smtps":"imaps";var properties=MailAccount.properties("oauth2");properties.put("mail."+protocol+".ssl.socketFactory",server.trustedClient);
            var session=javax.mail.Session.getInstance(properties);
            try(var client=smtp?session.getTransport(protocol):session.getStore(protocol)){
                client.connect("localhost",server.port,TestMailTlsServer.OAUTH_USER,TestMailTlsServer.OAUTH_TOKEN);
                ok(client.isConnected(),"real "+protocol+" verified TLS connection accepts XOAUTH2 without password fallback");
            }
            server.await();ok(server.authentications.get()==1,"shared Android TLS fixture verifies exactly one "+protocol+" OAuth authentication");
        }
        for(boolean loss:new boolean[]{false,true})try(TestMailTlsServer server=new TestMailTlsServer("test",true,loss)){
            var properties=MailAccount.properties();properties.put("mail.smtps.ssl.socketFactory",server.trustedClient);var session=javax.mail.Session.getInstance(properties);
            MailAccount account=new MailAccount(new JSONObject().put("provider","hetzner").put("email","sender@example.invalid").put("password","fixture-only").put("imap","mail.example.invalid").put("smtp","mail.example.invalid"));
            JSONObject draft=new JSONObject().put("submission",UUID.randomUUID().toString()).put("to","receiver@example.invalid").put("bcc","hidden@example.invalid").put("subject","TLS proof").put("text","local fixture only").put("attachments",new JSONArray());
            byte[] raw=MailMime.bytes(MailMime.compose(account,draft,session));int[] connects={0};
            MailOutbox.Delivery delivery=new MailOutbox.Delivery(){
                com.sun.mail.smtp.SMTPTransport client;
                public void connect()throws Exception{connects[0]++;client=(com.sun.mail.smtp.SMTPTransport)session.getTransport("smtps");client.connect("localhost",server.port,"test","fixture-only");}
                public void send(byte[] data)throws Exception{var message=new javax.mail.internet.MimeMessage(session,new ByteArrayInputStream(data));client.sendMessage(message,message.getAllRecipients());}
                public void close(){try{if(client!=null)client.close();}catch(Exception ignored){}}
            };
            var store=new EncryptedMailStore(state);JSONObject result=new MailOutbox(store).send(account.id,draft,raw,delivery);
            ok(result.getString("status").equals(loss?"uncertain":"sent"),"real TLS SMTP delivery keeps its "+(loss?"uncertain":"confirmed")+" result");
            JSONObject repeated=new MailOutbox(new EncryptedMailStore(state)).send(account.id,draft,raw,delivery);server.await();
            ok(repeated.getString("status").equals(result.getString("status"))&&connects[0]==1&&server.deliveries.get()==1&&!server.leakedBcc.get(),"reopening the store cannot resend SMTP DATA or expose Bcc headers");
        }
    }
    static void updatesAndExports(Path root,DesktopState state)throws Exception {
        ok("ort-wasm-simd.wasm".equals(BundledRoutes.file(BundledRoutes.PREFIX+"/dist/ort-wasm-simd.wasm"))&&"transformers.min.js".equals(BundledRoutes.file(BundledRoutes.PREFIX+"/dist/transformers.min.js?cache=1")),"actual model library and WASM URLs use Android's shared local routing rules");
        ok(BundledRoutes.file(BundledRoutes.PREFIX+"-foreign/dist/transformers.min.js")==null&&BundledRoutes.modelPath(BundledRoutes.MODEL_PREFIX+"../secrets")==null,"similar CDN packages and traversing model paths are never mapped to local files");
        String version="1.0.0-preview.30",tag="windows-v"+version,name="Private-Brain-Pro-Windows-"+version+"-x64-setup.exe";
        String url="https://github.com/"+UpdatePolicy.REPOSITORY+"/releases/download/"+tag+"/"+name;
        JSONObject asset=new JSONObject().put("name",name).put("browser_download_url",url).put("state","uploaded").put("size",100);
        JSONObject release=new JSONObject().put("tag_name",tag).put("draft",false).put("prerelease",true).put("assets",new JSONArray().put(asset));
        JSONObject available=DesktopUpdates.select(new JSONArray().put(release),"1.0.0-preview.29");
        ok(available.getString("status").equals("available")&&available.getString("url").equals(url),"Windows update selects only a canonical newer installer in its own channel");
        JSONObject android=new JSONObject(release.toString()).put("tag_name","v"+version);
        JSONObject foreign=new JSONObject(release.toString());foreign.getJSONArray("assets").getJSONObject(0).put("browser_download_url","https://example.org/setup.exe");
        JSONObject draft=new JSONObject(release.toString()).put("draft",true);
        ok(DesktopUpdates.select(new JSONArray().put(android).put(foreign).put(draft),"1.0.0-preview.29").getString("status").equals("current"),"Android releases, drafts and foreign download URLs never enter the Windows channel");
        String stableVersion="1.0.36",stableTag="windows-v"+stableVersion,stableName="Private-Brain-Pro-Windows-"+stableVersion+"-x64-setup.exe";
        String stableUrl="https://github.com/"+UpdatePolicy.REPOSITORY+"/releases/download/"+stableTag+"/"+stableName;
        JSONObject stable=new JSONObject().put("tag_name",stableTag).put("draft",false).put("prerelease",false).put("assets",new JSONArray().put(new JSONObject().put("name",stableName).put("browser_download_url",stableUrl).put("state","uploaded").put("size",100)));
        JSONObject graduated=DesktopUpdates.select(new JSONArray().put(release).put(stable),"1.0.0-preview.29");
        ok(graduated.getString("version").equals(stableVersion)&&graduated.getString("url").equals(stableUrl),"the existing Windows installation graduates from a legacy preview to its public stable installer");
        JSONObject future=new JSONObject(stable.toString().replace("1.0.36","1.1.0"));
        ok(DesktopUpdates.select(new JSONArray().put(stable).put(future),stableVersion).getString("version").equals("1.1.0"),"stable Windows versions offer a canonical later stable installer");
        JSONObject previewFuture=new JSONObject(release.toString().replace("1.0.0-preview.30","9.0.0-preview.99"));
        JSONObject wrongFlag=new JSONObject(stable.toString()).put("prerelease",true);
        JSONObject stableDraft=new JSONObject(stable.toString()).put("draft",true);
        JSONObject stableForeign=new JSONObject(stable.toString());stableForeign.getJSONArray("assets").getJSONObject(0).put("browser_download_url","https://example.org/"+stableName);
        JSONObject stableAndroid=new JSONObject(stable.toString()).put("tag_name","v"+stableVersion);
        ok(DesktopUpdates.select(new JSONArray().put(previewFuture).put(wrongFlag).put(stableDraft).put(stableForeign).put(stableAndroid),"1.0.35").getString("status").equals("current"),"stable Windows never offers previews, incorrectly flagged releases, drafts, foreign assets or Android APK releases");
        fails("UPDATE_NOT_CHECKED",()->new DesktopUpdates().download());
        Path source=root.resolve("export-original.txt");Files.writeString(source,"read-only source bytes");
        Path staged=new DesktopExports(state).stage(source.toFile(),"Ж".repeat(140)+".pdf");
        ok(staged.getFileName().toString().endsWith(".pdf")&&Files.readString(staged).equals(Files.readString(source)),"verified export keeps its filename type and original bytes");
        Path existing=root.resolve("existing.txt");Files.writeString(existing,"previous data");
        try{DesktopExports.copy(source,existing);throw new AssertionError("existing export overwritten");}catch(FileAlreadyExistsException expected){}
        ok(Files.readString(existing).equals("previous data")&&Files.readString(source).equals("read-only source bytes"),"an existing export and the source survive a failed CREATE_NEW copy");
    }
    static void mailNames(Path root)throws Exception {
        for(String value:new String[]{"a"+"😀".repeat(120)+".pdf","Ж".repeat(200)+".PDF","e\u0301".repeat(200)+".pdf"}){
            String name=MailMime.filename(value);
            ok(name.toLowerCase(Locale.ROOT).endsWith(".pdf")&&name.length()<=160&&name.getBytes(StandardCharsets.UTF_8).length<=200&&java.text.Normalizer.isNormalized(name,java.text.Normalizer.Form.NFC)&&name.codePoints().noneMatch(cp->cp>=0xd800&&cp<=0xdfff),"shared MIME filename preserves type and complete Unicode characters");
            Path file=root.resolve(UUID.randomUUID()+"-"+name);Files.writeString(file,"filename proof");
            ok(Files.readString(file).equals("filename proof"),"shared MIME filename works with the vault export prefix on the real filesystem");
        }
        String shared=ShareInbox.safeName("a"+"😀".repeat(100)+".pdf","file");
        ok(shared.endsWith(".pdf")&&shared.length()<=120&&shared.codePoints().noneMatch(cp->cp>=0xd800&&cp<=0xdfff),"shared incoming name also preserves complete Unicode characters");
    }
    public static void main(String[] args) throws Exception {
        if(args.length>1 && args[1].equals("tresor-befund")){tresorBefund(Files.createTempDirectory("pb-tresor-befund-"),Path.of(args[0]));System.out.println(count+" damaged-directory checks passed.");return;}
        if(args.length>1 && args[1].equals("pro-verbund")){proVerbund(Files.createTempDirectory("pb-pro-verbund-"),Path.of(args[0]));System.out.println(count+" common-vault engine checks passed.");return;}
        Path root = Files.createTempDirectory("pb-engine-");
        TestProtection protection = new TestProtection();
        DesktopState state = new DesktopState(root.resolve("device-a"), protection);
        EncryptedMailStore store = new EncryptedMailStore(state);
        store.write("accounts", new JSONObject().put("items", new JSONArray()).put("private", "not plaintext"));
        ok(!Files.readString(root.resolve("device-a/native-mail-v1/accounts.dat"), java.nio.charset.StandardCharsets.ISO_8859_1).contains("not plaintext"), "device store is encrypted");
        protection.broken = true;
        fails("VAULT_UNAVAILABLE", () -> store.read("accounts"));
        try { store.write("accounts", new JSONObject().put("private", "replacement")); throw new AssertionError(); } catch (IOException expected) { }
        protection.broken = false;
        ok(store.read("accounts").getString("private").equals("not plaintext"), "failed protection preserves prior account data");
        Path chosen = Files.createDirectory(root.resolve("Speicher-ä-😀"));
        Vault vault = new Vault(state, "vault-a", "unused");
        vault.create(chosen.toString(), PASSWORD, false);
        catalog(vault, "first catalog"); catalog(vault, "second catalog");
        Path folder = chosen.resolve("Private Brain");
        ok(Files.isDirectory(folder.resolve("Anhänge")) && Files.exists(folder.resolve("tresor.json")), "real portable vault folder and readable directory names");
        vault.writeDocument(Vault.LISTS, "test-list", "protected list".getBytes(StandardCharsets.UTF_8));
        byte[] original = "Original-ä-😀".getBytes(StandardCharsets.UTF_8);
        String hash = VaultCrypto.hex(MessageDigest.getInstance("SHA-256").digest(original));
        Path source = root.resolve("original.txt"); Files.write(source, original);
        vault.copyOriginal(hash, source.toFile(), new JSONObject().put("name", "original.txt").put("type", "text/plain"));
        Map<String,String> before = snapshot(folder);
        DesktopState other = new DesktopState(root.resolve("device-b"), new TestProtection());
        Vault reopened = new Vault(other, "vault-b", "unused");
        fails("VAULT_PASSWORD_WRONG", () -> reopened.open(chosen.toString(), "wrong password", false));
        ok(before.equals(snapshot(folder)), "wrong password changes no file in the portable folder");
        reopened.open(chosen.toString(), PASSWORD, false);
        ok(new String(reopened.catalogRead(2,0),StandardCharsets.UTF_8).equals("second catalog"), "new device restores the same catalog with its password");
        ok(new String(reopened.readDocument(Vault.LISTS,"test-list",1024),StandardCharsets.UTF_8).equals("protected list"), "protection lists use shared portable format");
        OriginalFileStore originals = new OriginalFileStore(other);
        ok(reopened.restoreOriginal(hash, originals) && Arrays.equals(Files.readAllBytes(originals.file(hash).toPath()),original), "original restored and verified on another device");
        Path unplugged=root.resolve("temporarily-unavailable-drive");Files.move(chosen,unplugged);
        fails("VAULT_FOLDER_UNAVAILABLE",()->reopened.catalogInfo());
        ok(!reopened.state().optBoolean("reachable",true),"a missing drive reports unavailable without replacing the selected folder");
        Files.move(unplugged,chosen);
        ok(new String(reopened.catalogRead(2,0),StandardCharsets.UTF_8).equals("second catalog")&&before.equals(snapshot(folder)),"returning drive restores access to the unchanged portable folder");
        Path newest = folder.resolve("Katalog/katalog-2.pbv"); byte[] damaged = Files.readAllBytes(newest); damaged[damaged.length-1] ^= 1; Files.write(newest,damaged);
        ok(reopened.catalogInfo().getLong("version")==1, "damaged newest catalog falls back to prior backup");
        Path first = folder.resolve("Katalog/katalog-1.pbv"); Files.write(first,new byte[]{1,2,3});
        fails("VAULT_DAMAGED", () -> reopened.catalogInfo());
        Path list = folder.resolve("Schutzlisten/test-list-1.pbv"); Files.write(list,new byte[]{1,2,3});
        fails("VAULT_DAMAGED", () -> reopened.readDocument(Vault.LISTS,"test-list",1024));
        // Partial/truncated/chunk-boundary streams are authenticated by the unchanged Android codec.
        byte[] key = VaultCrypto.random(32);
        for(int size : new int[]{0,1,VaultCrypto.CHUNK,VaultCrypto.CHUNK+1}) {
            byte[] data = new byte[size]; new Random(size).nextBytes(data);
            Path p = root.resolve("stream-"+size);
            try(VaultCrypto.Writer writer = new VaultCrypto.Writer(new FileOutputStream(p.toFile()),key,"test/id",size)) { writer.write(data); }
            try(VaultCrypto.Reader reader = new VaultCrypto.Reader(java.nio.channels.FileChannel.open(p),null,key,"test/id")) {
                ok(Arrays.equals(data,VaultCrypto.readAll(reader,size)), "PBV1 authenticated stream size "+size);
            }
            try(VaultCrypto.Reader reader = new VaultCrypto.Reader(java.nio.channels.FileChannel.open(p),null,key,"wrong/id")) { throw new AssertionError("wrong AAD accepted"); }
            catch(VaultCrypto.Failure expected) { ok(expected.getMessage().equals("VAULT_DAMAGED"),"wrong logical binding rejected "+size); }
        }
        JSONObject draft = new JSONObject().put("submission", UUID.randomUUID().toString()).put("to","person@example.org")
            .put("subject","test").put("text","Hello").put("attachments",new JSONArray());
        int[] sends={0}; String account=UUID.randomUUID().toString();
        MailOutbox.Delivery ambiguous = new MailOutbox.Delivery() {
            public void connect(){} public void send(byte[] bytes)throws Exception{sends[0]++;throw new IOException("lost SMTP reply");}public void close(){}
        };
        ok(new MailOutbox(store).send(account,draft,new byte[]{1},ambiguous).getString("status").equals("uncertain"),"ambiguous SMTP reports uncertainty");
        DesktopState restart = new DesktopState(root.resolve("device-a"), protection);
        ok(new MailOutbox(new EncryptedMailStore(restart)).send(account,draft,new byte[]{1},ambiguous).getString("status").equals("uncertain")&&sends[0]==1,"restart never resends an ambiguous SMTP attempt");
        // Passwort erneuern (Klaus 19.11.2026): gleiche Kennung, nur das Passwort neu, kein zweiter Eintrag; Adresse/Server unveränderlich.
        MailEngine engine=new MailEngine(store);
        JSONObject saved=engine.saveAccount(new MailAccount(new JSONObject().put("provider","telekom").put("email","probe@t-online.de").put("password","alt")
            .put("imap",MailProvider.TELEKOM.imap).put("smtp",MailProvider.TELEKOM.smtp)));
        String id=saved.getString("id");
        engine.replaceAccount(engine.renewed(id,"neu"));
        ok(engine.account(id).password.equals("neu")&&engine.accounts().length()==1&&engine.account(id).email.equals("probe@t-online.de"),"renewing keeps the account id and entry and replaces only the password");
        fails("INVALID_INPUT",()->engine.replaceAccount(new MailAccount(engine.account(id).privateJson().put("email","other@t-online.de"))));
        fails("ACCOUNT_MISSING",()->engine.replaceAccount(new MailAccount(engine.account(id).privateJson().put("id",UUID.randomUUID().toString()))));
        fails("INVALID_INPUT",()->engine.renewed(id,""));
        ok(engine.account(id).password.equals("neu"),"a rejected renewal leaves the stored password unchanged");
        AppNetwork.initialize(state);
        try(java.net.ServerSocket listener=new java.net.ServerSocket(0,1,java.net.InetAddress.getLoopbackAddress());java.net.Socket client=new java.net.Socket("127.0.0.1",listener.getLocalPort());java.net.Socket accepted=listener.accept()){
            AppNetwork.track(client);AppNetwork.setOffline(state,true);
            ok(client.isClosed(),"offline switch closes a real active socket");
            fails("APP_OFFLINE",AppNetwork::check);
        }
        AppNetwork.setOffline(state,false);
        oauth(new DesktopState(root.resolve("oauth-device"), new TestProtection()));
        pdf(root);
        folders(root,new DesktopState(root.resolve("folders-device"),new TestProtection()));
        service(root,Path.of(args[0]));
        mailNames(root);
        updatesAndExports(root,state);
        tls(state);
        DesktopState linkedState=new DesktopState(root.resolve("linked-device"),new TestProtection());
        Path link=linkedState.directory.resolve("originals-v1");
        if(!System.getProperty("os.name").startsWith("Windows"))Files.createSymbolicLink(link,folder);
        else{
            Process junction=new ProcessBuilder("cmd.exe","/d","/c","mklink","/J",link.toString(),folder.toString()).redirectErrorStream(true).start();
            junction.getInputStream().transferTo(OutputStream.nullOutputStream());
            ok(junction.waitFor()==0,"real NTFS junction fixture created without altering the target");
        }
        fails("VAULT_FOLDER_UNAVAILABLE",()->DesktopFiles.noLinks(link));
        OriginalFileStore linkedOriginals=new OriginalFileStore(linkedState);
        fails("VAULT_FOLDER_UNAVAILABLE",()->linkedOriginals.read("0".repeat(64),0));
        fails("VAULT_FOLDER_UNAVAILABLE",()->linkedOriginals.begin("0".repeat(64),10,"test.txt","text/plain"));
        Files.delete(link);
        System.out.println(count+" desktop engine checks passed; OS protection was an explicit test provider.");
    }
}
