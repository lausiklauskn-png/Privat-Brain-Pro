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
ok('Bedeutungsmodell: erst in der Ablage nachsehen, dann laden', /ModellAblageZugang\.bedeutungDa\(getContext\(\)\)\) \{ running\.set\(false\); call\.resolve/.test(sem));
ok('Prüfsumme des Bedeutungsmodells wie BEDEUTUNG in modellablage.mjs', plugin.includes(/f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193/.exec(lies('vendor/sprachkern/modellablage.mjs'))[0]));
ok('CSP erlaubt transformers.js 4.3.2 und onnxruntime-web', /@huggingface\/transformers@4\.3\.2\//.test(prep) && /onnxruntime-web@/.test(prep));
console.log(`${n} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0;
