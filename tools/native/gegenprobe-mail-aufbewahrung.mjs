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
  // Punkt 2: Newsletter-Ablauf
  ['Abgelaufene Newsletter bleiben stehen', A, "      if (nlAn && istNewsletter(r) && newsletterEnde(r) <= jetzt) newsletter.push(r);\n", ''],
  ['Ohne Datum kein Ablauf nach 14 Tagen', A, 'return v.until ? v.until + DAY : eingang + NEWSLETTER_TAGE * DAY;', 'return v.until ? v.until + DAY : Infinity;'],
  ['Ohne Datum schon nach 7 Tagen weg', A, 'NEWSLETTER_TAGE = 14;', 'NEWSLETTER_TAGE = 7;'],
  ['Newsletter mit Anhang zählt als Newsletter', A, "    if (r.mailHasAttachments || (r.mailFiles || []).length) return false;\n", ''],
  ['Abmelde-Link im Text macht zum Newsletter', A, 'r.mailUnsub?.https || r.mailUnsub?.mailto ||', 'r.mailUnsub ||'],
  ['List-Unsubscribe im Kopf wird übersehen', A, 'r.mailList || r.mailUnsub?.https', 'r.mailList || false && r.mailUnsub?.https'],
  ['Newsletter gehen erst in den Papierkorb', A, '      for (const r of [...p.korb, ...p.newsletter]) await wegNehmen(r);', '      for (const r of p.korb) await wegNehmen(r); for (const r of p.newsletter) { inDenKorb(r); await idbPut(\'catalog\', r); }'],
  ['Markierte Mails werden doch gelöscht', A, "      if (!ausDemPostfach(r) || behalten(r)) continue;", "      if (!ausDemPostfach(r)) continue;"],
  // Punkt 3: immer behalten
  ['Übernommene Mail geht doch in den Papierkorb', A, "    if (behalten(r)) { r.mailNurHier = r.mailNurHier || jetzt; return 'behalten'; }\n", ''],
  ['Akte zählt nicht als übernommen', A, '      || r.akte || r.mailAbgelegt ||', '      || r.mailAbgelegt ||'],
  ['Übergabe an eine App zählt nicht', A, '      || r.akte || r.mailAbgelegt ||', '      || r.akte ||'],
  ['Marken im Tresor werden nicht beachtet', A, ' || (r.hash && marken?.has(r.hash))', ''],
  ['Gesperrter Tresor: es wird trotzdem gelöscht', A, "      if (!(await markenLesen())) return { korb: 0, newsletter: 0, uebersprungen: 'tresor' };", "      await markenLesen();"],
  ['Später markiert: bleibt im Papierkorb', A, "      for (const r of katalog()) if (ausDemPostfach(r) && r.papierkorb && r.papierkorbGrund === 'postfach' && behalten(r)) {", "      for (const r of []) {"],
  // Punkt 4: Gleichlauf
  ['Sperre wird nicht beachtet', A, "      if (!sperre) return { korb: 0, newsletter: 0, uebersprungen: 'sperre', wer: letzteSperre?.wer || '' };\n", ''],
  ['Fremde lokale Sperre wird überschrieben', A, "    if (alt && alt.bis > jetzt && alt.wer !== ich) { letzteSperre = { ort: 'lokal', gehalten: false, bis: alt.bis }; return null; }\n", ''],
  ['Sperre wird nicht freigegeben', A, '      } finally { await sperreFreigeben(sperre); }', '      } finally { }'],
  ['Tresor-Sperre wird übergangen', A, "      if (r?.ort === 'tresor') return r.gehalten ? { ort: 'tresor' } : null;", "      if (r?.ort === 'tresor') return { ort: 'tresor' };"],
  // Punkt 5: Mail gezielt öffnen
  ['Öffnen sucht nicht über die Message-ID', A, "    const r = (messageId && katalog().find(x => x.mail && x.mailMessageId === messageId))\n      || ", "    const r = "],
  ['Öffnen sucht nicht über den Dateinamen', A, "      || (datei && katalog().find(x => x.mail && dateiName(x) === datei)) || null;", "      || null;"],
  ['Kopie wird nicht gezeigt', A, "    try { await window.openFile?.(r.hash); } catch { /* der Satz steht da */ }", ""],
  ['Postfach wird übergangen, immer die Kopie', A, "    const orte = r.papierkorb ? [] : ", "    const orte = true ? [] : "],
  ['Grabstein wird beim Öffnen nicht genannt', A, "    if (!r) { const weg = begraben(messageId);", "    if (!r) { const weg = false;"],
  ['Auftrag beim Start wird nicht abgeholt', A, "    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();", ""],
  ['Jede Art wird angenommen', A, "    if (!a || a.art !== 'mail' || (!messageId && !datei))", "    if (!a || (!messageId && !datei))"],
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
