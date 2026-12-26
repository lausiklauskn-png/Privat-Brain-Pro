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
  ['Gelöschte Mail wird sofort vergessen statt Papierkorb', I, "    if (A) { rec.mailRemote = null; A.inDenKorb(rec); await idbPut('catalog', rec); return true; }\n", ''],
  ['Kopie im Papierkorb zählt in den Listen mit', I, 'indexed().filter(r => !r.mailTrashed && !r.papierkorb && inUse(r))', 'indexed().filter(r => !r.mailTrashed && inUse(r))'],
  ['Wiedergefundene Mail bleibt im Papierkorb', I, '    if (rec.papierkorb && !ASIDE.includes(loc.role)) window.PBMailAufbewahrung?.wiedergefunden(rec);\n', ''],
  ['Grabstein wird beim Abruf nicht beachtet', I, "        if (!known && item.messageId && window.PBMailAufbewahrung?.begraben(item.messageId)) continue;\n", ''],
  ['Einordnen speichert Gelöschtes erneut', 'www/assets/sortierkern-anschluss.js', 'if (typeof idbFelder === "function") await idbFelder(r.hash, { kern: r.kern }); else if', 'if'],
  ['Löschen wird nicht gemerkt', 'www/index.html', 'if(store==="catalog") ENTFERNT.add(key);', ''],
  ['Neu Aufgenommenes bleibt gesperrt', 'www/index.html', 'if(store==="catalog" && val) ENTFERNT.delete(val.hash);', 'if(store==="catalog" && val && ENTFERNT.has(val.hash)) return Promise.resolve();'],
  ['Bedeutung speichert Gelöschtes erneut', 'www/index.html', 'await idbFelder(batch[k].hash,{evec:batch[k].evec,evecModell:batch[k].evecModell});', 'await idbPut("catalog", batch[k]);'],
  ['Verweis ohne „Papierkorb/“', T, "(r.papierkorb ? 'Papierkorb/' : '')", "''"],
  ['Frist-Wahl wird nicht beachtet', A, "return TAGE_ERLAUBT.includes(n) ? n : TAGE_AB_WERK; }", "return TAGE_AB_WERK; }"],
  ['Kein Grabstein beim Endgültig-Löschen', A, '    if (istMail(r)) grabsteinSetzen(r);\n', ''],
  ['Explorer zeigt Mails im Papierkorb nicht', W, " && !(r.papierkorb && window.PBArbeitstisch)) continue;", ") continue;"],
  // Zwei Stellen setzen den Stern (gleich beim Herausnehmen und mit dem Anbieter): beide heraus.
  ['Wiederherstellen gibt keinen Stern', A, [["    if (istMail(r)) r.mailStar = true;\n    let anbieter = null;", "    let anbieter = null;"], ["    if (istMail(r)) await sternSetzen(r);\n    await kopieAbgleichen(r);", "    await kopieAbgleichen(r);"]], null],
  ['Alle wiederherstellen fehlt', AT, "      bar.append(alle, leer);", "      bar.append(leer);"],
  ['Papierkorb leeren ohne Rückfrage', AT, "    if (!korb.length || !confirm(t('leerenFrage', { n: korb.length }))) return;", "    if (!korb.length) return;"],
  ['Papierkorb leeren löscht nicht endgültig', AT, "      if (r.mail && window.PBMailAufbewahrung) { await PBMailAufbewahrung.wegNehmen(r); continue; }", "      if (r.mail && window.PBMailAufbewahrung) { delete r.papierkorb; continue; }"],
  // Punkt 2: Newsletter-Ablauf
  ['Abgelaufene Newsletter bleiben stehen', A, "      else if (nlAn && istNewsletter(r) && newsletterEnde(r) <= jetzt) newsletter.push(r);", ""],
  ['Ohne Datum kein Ablauf nach 14 Tagen', A, 'return v.until ? v.until + DAY : eingang + NEWSLETTER_TAGE * DAY;', 'return v.until ? v.until + DAY : Infinity;'],
  ['Ohne Datum schon nach 7 Tagen weg', A, 'NEWSLETTER_TAGE = 14;', 'NEWSLETTER_TAGE = 7;'],
  ['Newsletter mit Anhang zählt als Newsletter', A, "    if (r.mailHasAttachments || (r.mailFiles || []).length) return false;\n", ''],
  ['Abmelde-Link im Text macht zum Newsletter', A, 'r.mailUnsub?.https || r.mailUnsub?.mailto ||', 'r.mailUnsub ||'],
  ['List-Unsubscribe im Kopf wird übersehen', A, 'r.mailList || r.mailUnsub?.https', 'r.mailList || false && r.mailUnsub?.https'],
  ['Newsletter sofort endgültig statt Papierkorb', A, "        for (const r of p.newsletter) { inDenKorb(r, jetzt, 'newsletter');", "        for (const r of p.newsletter) { await wegNehmen(r); continue;"],
  ['Newsletter beim Anbieter nicht in den Papierkorb', A, "        if (p.newsletter.length && window.PBMailIndex?.trash) {", "        if (false) {"],
  ['Wiederherstellen holt beim Anbieter nicht zurück', A, "    if (istMail(r) && r.mailTrashed?.places?.length && window.PBMailIndex?.zurueck) {", "    if (false) {"],
  ['Markierte Mails werden doch gelöscht', A, "      if (!ausDemPostfach(r) || behalten(r)) continue;", "      if (!ausDemPostfach(r)) continue;"],
  // Punkt 3: immer behalten = Stern
  ['Übernommene Mail geht doch in den Papierkorb', A, "    if (behalten(r)) { r.mailNurHier = r.mailNurHier || jetzt; return 'behalten'; }\n", ''],
  ['Akte zählt nicht als übernommen', A, 'Boolean(r.akte || r.mailAbgelegt || markiert(r, marken))', 'Boolean(r.mailAbgelegt || markiert(r, marken))'],
  ['Übergabe an eine App zählt nicht', A, 'Boolean(r.akte || r.mailAbgelegt || markiert(r, marken))', 'Boolean(r.akte || markiert(r, marken))'],
  ['Marken im Tresor werden nicht beachtet', A, 'Boolean(r.akte || r.mailAbgelegt || markiert(r, marken))', 'Boolean(r.akte || r.mailAbgelegt)'],
  ['Übergabe setzt keinen Stern beim Anbieter', A, "      try { await device.request('/' + encodeURIComponent(l.account) + '/messages/' + l.uid + '/action', { folder: l.folder, validity: l.validity, action: 'star' });", "      try { if (0) await device.request('', {});"],
  ['Gesperrter Tresor: es wird trotzdem gelöscht', A, "      if (!(await markenLesen())) return { korb: 0, newsletter: 0, uebersprungen: 'tresor' };", "      await markenLesen();"],
  ['Später markiert: bleibt im Papierkorb', A, "          if (r.papierkorb && r.papierkorbGrund && behalten(r)) {", "          if (false) {"],
  // Punkt 4: Gleichlauf
  ['Sperre wird nicht beachtet', A, "      if (!sperre) return { korb: 0, newsletter: 0, uebersprungen: 'sperre', wer: letzteSperre?.wer || '' };\n", ''],
  ['Fremde lokale Sperre wird überschrieben', A, "    if (alt && alt.bis > jetzt && alt.wer !== ich) { letzteSperre = { ort: 'lokal', gehalten: false, bis: alt.bis }; return null; }\n", ''],
  ['Sperre wird nicht freigegeben', A, '      } finally { await sperreFreigeben(sperre); }', '      } finally { }'],
  ['Tresor-Sperre wird übergangen', A, "      if (r?.ort === 'tresor') return r.gehalten ? { ort: 'tresor' } : null;", "      if (r?.ort === 'tresor') return { ort: 'tresor' };"],
  // Punkt 5: Mail gezielt öffnen
  ['Öffnen sucht nicht über die Message-ID', A, "    const r = (messageId && katalog().find(x => x.mail && x.mailMessageId === messageId))\n      || ", "    const r = "],
  ['Öffnen sucht nicht über die Kennung', A, "      || (id && katalog().find(x => x.mail && (x.hash === id || x.tresorKopie?.id === id)))\n", ''],
  ['Öffnen sucht nicht über den Dateinamen', A, "      || (datei && katalog().find(x => x.mail && dateiName(x) === datei)) || null;", "      || null;"],
  ['Kopie wird nicht gezeigt', A, "    try { await window.openFile?.(r.hash); } catch { /* der Satz steht da */ }", ""],
  ['Postfach wird übergangen, immer die Kopie', A, "    const orte = r.papierkorb ? [] : ", "    const orte = true ? [] : "],
  ['Grabstein wird beim Öffnen nicht genannt', A, "    if (!r) { const weg = begraben(messageId);", "    if (!r) { const weg = false;"],
  ['Auftrag beim Start wird nicht abgeholt', A, "    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();", ""],
  ['Jede Art wird angenommen', A, "    if (!a || a.art !== 'mail' || (!messageId && !datei && !a.id && !a.verweis))", "    if (!a || (!messageId && !datei && !a.id && !a.verweis))"],
  // Kopien im Fach (Vertrag mit BookLedgerPro)
  ['Keine Kopien ins Fach', A, "        const neu = await kopienNachziehen(jetzt);", "        const neu = 0;"],
  ['Zeile bleibt „app“ trotz Kopie', T, "      if (k && /^[a-f0-9-]{36}$/.test(", "      if (false && /^[a-f0-9-]{36}$/.test("],
  ['Kopie wandert nicht in den Papierkorb-Ordner', A, "    const soll = r.papierkorb ? 'Papierkorb' : 'Mail';", "    const soll = 'Mail';"],
  ['Kopie wird beim Endgültig-Löschen nicht gelöscht', A, "    if (r.tresorKopie?.verweis && !(await kopieLoeschen(r.tresorKopie.verweis))) merken(", "    if (false) merken("],
  ['Nicht gelöschte Kopien werden nicht nachgeholt', A, "        for (const v of Array.isArray(reste) ? reste : []) if (!(await kopieLoeschen(v))) bleiben.push(v);", "        bleiben.push(...(Array.isArray(reste) ? reste : []));"],
  ['Eingebautes Private Brain legt auch Kopien an', A, "    if (window.PBAkte?.imRahmen?.()) return 0;\n", ''],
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
    // Ein Fall kann mehrere Stellen zugleich ändern: alt = [[alt, neu], …].
    const paare = Array.isArray(alt) ? alt : [[alt, neu]];
    let neuText = text, tot = false;
    for (const [a, n] of paare) { if (neuText.split(a).length !== 2) tot = true; else neuText = neuText.replace(a, n); }
    if (tot) { console.log('✗ TOTER ANKER: ' + titel); falsch++; continue; }
    if (!titel.startsWith('Kontrolle') && neuText === text) { console.log('✗ NICHTS GEÄNDERT: ' + titel); falsch++; continue; }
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
