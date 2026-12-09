#!/usr/bin/env node
// Gegenprobe Mail-Aufbewahrung (Klaus 09.12.2026): baut je einen Fehler in eine Wegwerf-Kopie von www/ ein und verlangt, dass
// test-mail-aufbewahrung.mjs rot wird. Braucht ein gebautes www/ und CB_CHROMIUM wie die Probe. NUR_FALL=<Teil des Titels>.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, symlinkSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const A = 'www/native-mail-aufbewahrung.js', I = 'www/native-mail-index.js', T = 'www/native-tresorordner.js', W = 'www/assets/workspace.js', AT = 'www/assets/arbeitstisch.js';
const faelle = [
  ['Kontrolle (ohne Fehler)', A, "'use strict';", "'use strict';"],
  // Punkt 1: Papierkorb
  ['Gelöschte Mail wird sofort vergessen statt Papierkorb', I, '    if (A) { rec.mailRemote = null; A.inDenKorb(rec); await idbPut(\'catalog\', rec); return true; }\n', ''],
  ['Kopie im Papierkorb zählt in den Listen mit', I, 'indexed().filter(r => !r.mailTrashed && !r.papierkorb && inUse(r))', 'indexed().filter(r => !r.mailTrashed && inUse(r))'],
  ['Wiedergefundene Mail bleibt im Papierkorb', I, '    if (rec.papierkorb && !ASIDE.includes(loc.role)) window.PBMailAufbewahrung?.wiedergefunden(rec);\n', ''],
  ['Grabstein wird beim Abruf nicht beachtet', I, "        if (!known && item.messageId && window.PBMailAufbewahrung?.begraben(item.messageId)) continue;\n", ''],
  ['Verweis ohne „Papierkorb/“', T, "(r.papierkorb ? 'Papierkorb/' : '')", "''"],
  ['Frist-Wahl wird nicht beachtet', A, "return TAGE_ERLAUBT.includes(n) ? n : TAGE_AB_WERK; }", "return TAGE_AB_WERK; }"],
  ['Kein Grabstein beim Endgültig-Löschen', A, '    if (istMail(r)) grabsteinSetzen(r);\n', ''],
  ['Explorer zeigt Mails im Papierkorb nicht', W, " && !(r.papierkorb && window.PBArbeitstisch)) continue;", ") continue;"],
  ['Zurückholen merkt nicht „behalten“', A, '    if (istMail(r)) r.mailBehalten = jetzt;\n', ''],
  ['Zeile zur Frist bricht nicht um', A, ".pb-aufbewahrung-zeile{display:flex;flex-wrap:wrap;", ".pb-aufbewahrung-zeile{display:flex;flex-wrap:nowrap;white-space:nowrap;"],
];

const nur = process.env.NUR_FALL;
let gefangen = 0, durch = 0, falsch = 0;
for (const [titel, datei, alt, neu] of faelle) {
  if (nur && !titel.includes(nur)) continue;
  const tmp = mkdtempSync(join(tmpdir(), 'aufbewahrung-gp-'));
  try {
    cpSync(join(repo, 'www'), join(tmp, 'www'), { recursive: true });
    mkdirSync(join(tmp, 'tools/native'), { recursive: true });
    cpSync(join(repo, 'tools/native/test-mail-aufbewahrung.mjs'), join(tmp, 'tools/native/test-mail-aufbewahrung.mjs'));
    symlinkSync(join(repo, 'node_modules'), join(tmp, 'node_modules'));
    const pfad = join(tmp, datei), text = readFileSync(pfad, 'utf8');
    if (text.split(alt).length !== 2) { console.log('✗ TOTER ANKER: ' + titel); falsch++; continue; }
    const neuText = text.replace(alt, neu);
    if (alt !== neu && neuText === text) { console.log('✗ NICHTS GEÄNDERT: ' + titel); falsch++; continue; }
    writeFileSync(pfad, neuText);
    let gruen = true;
    try { execFileSync(process.execPath, ['tools/native/test-mail-aufbewahrung.mjs'], { cwd: tmp, stdio: 'pipe', timeout: 240000 }); }
    catch { gruen = false; }
    if (titel.startsWith('Kontrolle')) { if (gruen) console.log('✓ ' + titel + ' bleibt grün'); else { console.log('✗ ' + titel + ' ist rot'); falsch++; } }
    else if (gruen) { console.log('✗ DURCHGERUTSCHT: ' + titel); durch++; }
    else { console.log('✓ gefangen: ' + titel); gefangen++; }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
console.log(`${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund/tote Anker`);
process.exit(durch || falsch ? 1 : 0);
