// Android-Paket der gemeinsamen Modell-Ablage (Nachtsitzung 01.12.2026): Plugin da, Erlaubnisse, androidx.webkit, Anschluss über
// Reflexion (Familienakte und Private Akte erben MainActivity und übernehmen das Paket privatebrain/pro – ohne diese Klasse).
import { readFileSync } from 'node:fs';
const lies = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const P = 'android/app/src/main/java/de/familyprojekt/';
const manifest = lies('android/app/src/main/AndroidManifest.xml'), gradle = lies('android/app/build.gradle');
const plugin = lies(P + 'modellablage/ModellAblagePlugin.java'), main = lies(P + 'privatebrain/pro/MainActivity.java');
const zugang = lies(P + 'privatebrain/pro/ModellAblageZugang.java'), sem = lies(P + 'privatebrain/pro/ProSemanticPlugin.java');
const prep = lies('tools/native/prepare-web.mjs');
let n = 0, rot = 0; const ok = (t, w) => { if (w) { n++; console.log('✓ ' + t); } else { rot++; console.log('ROT ' + t); } };
ok('RECORD_AUDIO und MODIFY_AUDIO_SETTINGS im Manifest', /android\.permission\.RECORD_AUDIO/.test(manifest) && /MODIFY_AUDIO_SETTINGS/.test(manifest));
ok('androidx.webkit im App-Gradle', /implementation "androidx\.webkit:webkit:\$androidxWebkitVersion"/.test(gradle));
ok('Plugin „ModellAblage“ mit Erlaubnis „mikrofon“', /@CapacitorPlugin\(name = "ModellAblage", permissions = \{ @Permission\(alias = "mikrofon"/.test(plugin));
ok('Plugin im eigenen Paket (nicht in privatebrain/pro)', /^package de\.familyprojekt\.modellablage;/m.test(plugin));
ok('Plugin setzt keinen eigenen WebViewClient (MainActivity ersetzt ihn)', !/setWebViewClient/.test(plugin));
ok('Schreibkanal MxAblageSchreiben, Lesen unter /_modellablage/', /"MxAblageSchreiben"/.test(plugin) && /"\/_modellablage\/"/.test(plugin) && /public static WebResourceResponse liefere\(Context/.test(plugin));
ok('Kein getLong für Zahlen der Seite', !/call\.getLong/.test(plugin));
ok('MainActivity kennt die Klasse nur über Reflexion', !/de\.familyprojekt\.modellablage/.test(main) && /Class\.forName\(KLASSE\)/.test(zugang) && /"de\.familyprojekt\.modellablage\.ModellAblagePlugin"/.test(zugang));
ok('MainActivity meldet das Plugin an und liest /_modellablage/ im vorhandenen Abfänger', /ModellAblageZugang\.plugin\(\)/.test(main) && /ModellAblageZugang\.antwort\(this, request\.getUrl\(\)\)/.test(main));
ok('COOP/COEP nur, wenn die Seite es eingeschaltet hat', /ModellAblageZugang\.isolation\(MainActivity\.this\)/.test(main) && /credentialless/.test(main));
// Nachgezogen 02.12.2026 (benannt): der Ablage-Zweig lädt jetzt die Bibliothek nach, wenn sie fehlt – sonst konnte Modul 03 nicht starten.
ok('Bedeutungsmodell: erst in der Ablage nachsehen, dann laden (höchstens die Bibliothek)', /ModellAblageZugang\.bedeutungDa\(getContext\(\)\)\) \{\s*if \(bibliothekDa\(getContext\(\)\)\) \{ running\.set\(false\); call\.resolve/.test(sem) && /job = ProMeaningPlugin\.lib\(getContext\(\)\)/.test(sem));
const mean = lies('android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProMeaningPlugin.java');
ok('Mittel/Groß: erst in der Ablage nachsehen (nur die Bibliothek laden), Seite liest die Stufe aus der Ablage', /"ja"\.equals\(inAblage\(getContext\(\), stage\)\) \? lib\(getContext\(\)\) : m/.test(mean) && /ProMeaningPlugin\.ueberAblage\(this, meaning\)/.test(main));
ok('Prüfsumme des Bedeutungsmodells wie BEDEUTUNG in modellablage.mjs', plugin.includes(/f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193/.exec(lies('vendor/sprachkern/modellablage.mjs'))[0]));
ok('CSP erlaubt transformers.js 4.3.2 und onnxruntime-web', /@huggingface\/transformers@4\.3\.2\//.test(prep) && /onnxruntime-web@/.test(prep));
// 1.0.80 (Klaus 24.12.2026): fehlt die Ablage nur gerade, sagt der Stand es – die Seite bietet dann nichts zum Laden an.
ok('Ablage gerade nicht da: Plugin nennt die Lage, kennt frühere geprüfte Dateien, beide Schalter melden es', /public static String lage\(Context c\)/.test(plugin) && /public static boolean kannte\(Context c, String pfad\)/.test(plugin) && /put\("lage", lage\(getContext\(\)\)\)/.test(plugin) && /fehltGerade/.test(zugang) && /put\("fern", app \|\| ablage/.test(sem) && /put\("fern", fern\)/.test(mean));
console.log(`${n} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0;
