#!/usr/bin/env node
// Gegenprobe „Postfach im Handyformat“ (Klaus 07.12.2026): baut je einen Fehler in eine Wegwerf-Kopie von www/ ein und verlangt,
// dass test-mail-ebenen.mjs rot wird. Braucht ein gebautes www/ und CB_CHROMIUM wie die Probe. NUR_FALL=<Teil des Titels> für einen Fall.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, symlinkSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const L = 'www/assets/live-mail.js', C = 'www/mail-ebenen.css', N = 'www/native-navigation.js';
const faelle = [
  ['Kontrolle (ohne Fehler)', L, '"use strict";', '"use strict";'],
  ['Kein Vollbild im Mail-Reiter', L, 'document.documentElement.classList.toggle("pb-mail-vollbild", an && offen);', 'document.documentElement.classList.toggle("pb-mail-vollbild", false);'],
  ['Zurück aus der Liste führt nicht zu den Ordnern', L, '} else if (s === "liste") { ordnerOffen = true; }', '} else if (s === "liste") { return false; }'],
  ['Tipp auf einen Ordner bleibt bei den Ordnern', L, 'b.closest("[data-mail-all]"))) { ordnerOffen = false; plane(); }', 'b.closest("[data-mail-all]"))) { plane(); }'],
  // Der alte Zurück-Knopf liegt in der Knopfzeile der Mail (native-toolbar.js) und darf auch im „⋯“ nicht stehen.
  ['Zweiter Zurück-Knopf in der Mail', C, ',\n#mailWorkspace.pb-mail-schmal .live-mail[data-ebene] .mail-reader-actions>[data-live-text=back] { display:none!important; }', ' { display:none!important; }'],
  ['„3 von 42“ zählt falsch', L, 'return i < 0 ? "" : (i + 1) + " "', 'return i < 0 ? "" : i + " "'],
  ['Runder Knopf antwortet nicht', L, 'fab.dataset.mailFab = antwort ? "reply" : "compose";', 'fab.dataset.mailFab = "compose";'],
  ['Knopfzeile der Mail bleibt offen stehen', C, '.mail-reader>.mail-reader-actions:not([data-ebene-menu]) { display:none!important; }', '.mail-reader>.mail-reader-actions:not([data-ebene-menu]) { }'],
  ['Androids Zurück verlässt gleich das Postfach', N, 'if(!route.viewer&&window.PBMailEbenen?.zurueck())return true;', ''],
  ['Tipp auf eine Meldung schließt sie nicht', L, 'if (n.textContent.trim()) n.dataset.mailZu = "";', 'void n;'],
  ['Ordnerspalte klappt nicht ein', L, 'layout.toggleAttribute("data-ordner-klein", k && !app.dataset.ebene);', 'layout.toggleAttribute("data-ordner-klein", false);'],
  ['Liste übereinander so hoch wie vorher', C, 'height:var(--pb-stack-size,clamp(230px,32vh,290px));', 'height:var(--pb-stack-size,60vh);'],
  ['Schreibfeld klein wie vorher', C, '.mail-reader>[data-live-field=body] { flex:1 1 auto!important;', '.mail-reader>[data-live-field=body] { flex:none!important;'],
  ['Senden oben fehlt', L, 'if (s === "schreiben" && im("send")) {', 'if (false) {'],
  ['Im Rahmen der Akte führt Zurück nicht zur Akte', L, 'else return akteZurueck();', 'else return false;'],
  ['Zurück meldet sich auch ohne Akte beim Rahmen', L, 'if (window.parent === window || !window.PBAkte?.imRahmen?.()) return false;', 'if (window.parent === window) return false;'],
  ['Neuzeichnen verschluckt den Klick auf Zurück (alter Stand)', L, 'if (node.dataset.symbol === key && node.title === label) return node;', ''],
  ['Nachricht an die Akte im falschen Format', L, 'postMessage({ typ: "akte-zurueck" }, location.origin)', 'postMessage({ typ: "akte-zurueck", app: "private-brain" }, location.origin)'],
];

const nur = process.env.NUR_FALL;
let gefangen = 0, durch = 0, falsch = 0;
for (const [titel, datei, alt, neu] of faelle) {
  if (nur && !titel.includes(nur)) continue;
  const tmp = mkdtempSync(join(tmpdir(), 'mail-ebenen-gp-'));
  try {
    cpSync(join(repo, 'www'), join(tmp, 'www'), { recursive: true });
    mkdirSync(join(tmp, 'tools/native'), { recursive: true });
    cpSync(join(repo, 'tools/native/test-mail-ebenen.mjs'), join(tmp, 'tools/native/test-mail-ebenen.mjs'));
    symlinkSync(join(repo, 'node_modules'), join(tmp, 'node_modules'));
    const pfad = join(tmp, datei), text = readFileSync(pfad, 'utf8');
    if (text.split(alt).length !== 2) { console.log('✗ TOTER ANKER: ' + titel); falsch++; continue; }
    const neuText = text.replace(alt, neu);
    if (alt !== neu && neuText === text) { console.log('✗ NICHTS GEÄNDERT: ' + titel); falsch++; continue; }
    writeFileSync(pfad, neuText);
    let gruen = true, rot = '';
    try { execFileSync('node', ['tools/native/test-mail-ebenen.mjs'], { cwd: tmp, stdio: 'pipe', timeout: 300000 }); }
    catch (e) { gruen = false; rot = (String(e.stderr || '').match(/AssertionError[^\n]*|TimeoutError[^\n]*|locator\.[a-zA-Z]+: [^\n]*/) || [''])[0].slice(0, 160); }
    const kontrolle = titel.startsWith('Kontrolle');
    if (kontrolle) { if (gruen) console.log('✓ ' + titel + ' bleibt grün'); else { console.log('✗ ' + titel + ' ist rot: ' + rot); falsch++; } }
    else if (gruen) { console.log('✗ DURCHGERUTSCHT: ' + titel); durch++; }
    else { console.log('✓ gefangen: ' + titel + ' – ' + rot); gefangen++; }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
console.log(`${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund/tote Anker`);
process.exit(durch || falsch ? 1 : 0);
