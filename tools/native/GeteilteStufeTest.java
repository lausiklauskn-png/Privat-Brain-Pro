package de.familyprojekt.privatebrain.pro;

import java.io.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;

/** Probe GeteilteStufe (Brief 02.12.2026): erfundene Bytes, gestellter Ordner auf der Platte. Kein echtes Modell, kein Android. */
public final class GeteilteStufeTest {
    static int n;
    static void check(boolean ok, String was) { if (!ok) throw new AssertionError(was); n++; System.out.println("PASS " + was); }
    static String sha(byte[] b) throws Exception { return SemanticModel.hex(MessageDigest.getInstance("SHA-256").digest(b)); }
    static final class Ordner implements GeteilteStufe.Quelle {
        final Path w; int shaRechnungen; Ordner(Path w) { this.w = w; }
        public long groesse(String p) throws Exception { Path f = w.resolve(p); return Files.isRegularFile(f) ? Files.size(f) : -1; }
        public String sha256(String p) throws Exception { shaRechnungen++; return sha(Files.readAllBytes(w.resolve(p))); }
        public InputStream oeffne(String p) throws Exception { return Files.newInputStream(w.resolve(p)); }
    }
    public static void main(String[] a) throws Exception {
        Path tmp = Files.createTempDirectory("pbp-geteilte-stufe-");
        try {
            Map<String, byte[]> b = new LinkedHashMap<>();
            for (String name : List.of("lib/transformers.min.js", "lib/ort-wasm.wasm", "model/config.json", "model/tokenizer.json", "model/onnx/model_quantized.onnx")) {
                byte[] d = new byte[4096 + name.length()]; new Random(name.hashCode()).nextBytes(d); b.put(name, d);
            }
            List<SemanticModel.Entry> alle = new ArrayList<>(), nurLib = new ArrayList<>();
            for (var e : b.entrySet()) { var en = new SemanticModel.Entry(e.getKey(), sha(e.getValue()), e.getValue().length, List.of()); alle.add(en); if (e.getKey().startsWith("lib/")) nurLib.add(en); }
            String id = "Xenova/multilingual-e5-large";
            Path ablage = tmp.resolve("KI-Modelle"); Ordner q = new Ordner(ablage);
            check(GeteilteStufe.pruefe(q, id, alle).equals("nein"), "leere Ablage: nein");
            check(GeteilteStufe.pruefe(null, id, alle).equals("nein"), "ohne Plugin: nein");
            for (var e : b.entrySet()) if (e.getKey().startsWith("model/")) { Path f = ablage.resolve(GeteilteStufe.pfad(id, e.getKey())); Files.createDirectories(f.getParent()); Files.write(f, e.getValue()); }
            check(Files.isRegularFile(ablage.resolve("Bedeutungsmodelle/Xenova/multilingual-e5-large/onnx/model_quantized.onnx")), "Ordner wie im Sprachkern");
            check(GeteilteStufe.pruefe(q, id, alle).equals("ja"), "Groß liegt geprüft in der Ablage");
            try (InputStream in = GeteilteStufe.datei(q, id, alle, "model/onnx/model_quantized.onnx")) { check(Arrays.equals(in.readAllBytes(), b.get("model/onnx/model_quantized.onnx")), "Modelldatei kommt aus der Ablage"); }
            try { GeteilteStufe.datei(q, id, alle, "model/../../x"); check(false, "fremder Pfad"); } catch (IOException ok) { check(true, "nur gepinnte Namen"); }
            try { GeteilteStufe.datei(q, id, alle, "lib/transformers.min.js"); check(false, "lib aus Ablage"); } catch (IOException ok) { check(true, "Bibliothek nie aus der Ablage"); }
            // Gegenprobe: ein Byte anders
            Path onnx = ablage.resolve("Bedeutungsmodelle/Xenova/multilingual-e5-large/onnx/model_quantized.onnx");
            byte[] x = Files.readAllBytes(onnx); x[5] ^= 1; Files.write(onnx, x);
            check(GeteilteStufe.pruefe(q, id, alle).equals("falsch"), "ein Byte anders: falsch");
            try { GeteilteStufe.datei(q, id, alle, "model/onnx/model_quantized.onnx"); check(false, "falsche Datei ausgeliefert"); } catch (IOException ok) { check(true, "falscher Fingerabdruck wird nicht ausgeliefert"); }
            check(Files.isRegularFile(onnx), "fremde Datei bleibt liegen");
            x[5] ^= 1; Files.write(onnx, x);
            Files.write(ablage.resolve("Bedeutungsmodelle/Xenova/multilingual-e5-large/config.json"), new byte[3]);
            check(GeteilteStufe.pruefe(q, id, alle).equals("nein"), "andere Größe: nein (unvollständig)");
            Files.write(ablage.resolve("Bedeutungsmodelle/Xenova/multilingual-e5-large/config.json"), b.get("model/config.json"));
            // Bibliothek übernehmen aus einer vollständigen Stufe im App-Speicher
            SemanticModel stufe = new SemanticModel(tmp.resolve("meaning-gross").toFile(), alle, u -> { throw new IOException("kein Netz in der Probe"); });
            for (var e : b.entrySet()) { Path f = tmp.resolve("meaning-gross").resolve(e.getKey()); Files.createDirectories(f.getParent()); Files.write(f, e.getValue()); }
            Files.writeString(tmp.resolve("meaning-gross").resolve(SemanticModel.MARKER), stufe.expectedMarker());
            check(stufe.installed(), "Stufe im App-Speicher vollständig");
            // Gegenprobe: eine Bibliotheksdatei gleich groß, aber verändert → wird nicht übernommen
            Path js = tmp.resolve("meaning-gross").resolve("lib/transformers.min.js"); byte[] jb = Files.readAllBytes(js); jb[9] ^= 1; Files.write(js, jb);
            SemanticModel lib0 = new SemanticModel(tmp.resolve("meaning-lib0").toFile(), nurLib, u -> { throw new IOException("kein Netz in der Probe"); });
            try { GeteilteStufe.libUebernehmen(stufe, lib0); check(false, "veränderte Bibliothek übernommen"); } catch (IOException ok) { check(!lib0.installed(), "veränderte Bibliothek wird nicht übernommen"); }
            jb[9] ^= 1; Files.write(js, jb);
            SemanticModel lib = new SemanticModel(tmp.resolve("meaning-lib").toFile(), nurLib, u -> { throw new IOException("kein Netz in der Probe"); });
            GeteilteStufe.libUebernehmen(stufe, lib);
            check(lib.installed(), "Bibliothek übernommen, ohne Download");
            stufe.remove(); check(lib.installed() && !stufe.installed(), "nach dem Räumen der Stufe bleibt die Bibliothek");
            SemanticModel lib2 = new SemanticModel(tmp.resolve("meaning-lib2").toFile(), nurLib, u -> { throw new IOException("kein Netz in der Probe"); });
            try { GeteilteStufe.libUebernehmen(stufe, lib2); check(false, "aus leerer Stufe übernommen"); } catch (IOException ok) { check(!lib2.installed(), "ohne vollständige Stufe keine Bibliothek"); }
        } finally { try (var w = Files.walk(tmp)) { for (Path p : w.sorted(Comparator.reverseOrder()).toList()) Files.delete(p); } }
        System.out.println(n + " Prüfungen GeteilteStufe grün (erfundene Bytes)");
    }
}
