// Gegenprobe zum Arbeitstisch: je Eingriff in eine Wegwerf-Kopie von www/ muss tools/native/test-arbeitstisch.mjs rot werden –
// und zwar mit dem Namen der Zusicherung, die der Eingriff bricht. Nie Teil von npm test (läuft je Fall die ganze Probe).
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const FAELLE = [
  ['Voller Speicher: „Gespeichert.“ trotzdem (alter Stand)', 'assets/arbeitstisch.js', "if (!await speichern(r, vorher)) return;", 'await speichern(r, vorher);', /der Stift sagt „Nicht gespeichert“/],
  ['Voller Speicher: Eintrag sieht geändert aus', 'assets/arbeitstisch.js', "if (vorher) { for", 'if (false) { for', /der Stift sagt „Nicht gespeichert“/],
  ['Voller Speicher: Papierkorb behauptet Erfolg', 'assets/arbeitstisch.js', "if (await speichern(r, vorher)) hinweis(t('gelegt'));", "await speichern(r, vorher); hinweis(t('gelegt'));", /auch der Papierkorb/],
  ['Zeile wieder hoch (Stil weg)', 'assets/arbeitstisch.css', 'padding:4px 6px 4px 10px!important', 'padding:40px 6px 40px 10px!important', /höchstens 44 px/],
  ['Alte Zeile (Prüfstand usw. wieder sichtbar)', 'assets/arbeitstisch.css', '#explorerFiles .at-row:not(.at-offen) .at-mitte>:not(.at-name):not(.at-unter){display:none!important}', '', /höchstens 44 px|stehen nicht mehr in der Zeile/],
  ['Stift speichert nicht', 'assets/arbeitstisch.js', "if (bereich) r.bereich = bereich; else delete r.bereich;", '', /Übernehmen speichert/],
  ['Getipptes geht beim Neuzeichnen verloren', 'assets/arbeitstisch.js', "if (wieder && entwurf && entwurf.hash === r.hash)", "if (false)", /Neuzeichnen mitten im Tippen/],
  ['Mülleimer löscht sofort beim Anbieter', 'assets/arbeitstisch.js', "    if (wahl === 'anbieter') {", "    if (mail) {", /fasst den Anbieter nicht an/],
  ['Anbieter-Löschen ohne Rückfrage', 'assets/arbeitstisch.js', "if (!confirm(t('anbieterFrage', { name: titelVon(r) }))) return;", '', /fragt nach und löscht/],
  ['Papierkorb zeigt alles', 'assets/arbeitstisch.js', "return ansicht === 'korb' ? !!r.papierkorb : ansicht === 'akte' ? !!r.akte && !r.papierkorb : !r.papierkorb;", 'return true;', /Timeout|Die Datei ist aus der Liste|Im Papierkorb/],
  ['Name bleibt „Familienakte“', 'assets/akte.js', "return s.replace(/Familienakte/g, z.name);", 'return s;', /nirgends ein Knopf „Familienakte“/],
  ['akte-hallo von fremder Adresse/Quelle wird nicht geprüft → hier: Hallo wird ignoriert', 'assets/akte.js', "if (d.typ === 'akte-hallo' && NAMEN[d.akte]) {", "if (d.typ === 'akte-hallo-x' && NAMEN[d.akte]) {", /Timeout|akte-hallo/],
  ['Orte der Akte werden nicht gemeldet', 'assets/akte.js', "if (vault?.orteMelden) vault.orteMelden({ app: d.akte, orte: st.orte }).catch(() => {});", '', /Timeout|orteMelden/],
  ['Markiert auch bei Ablehnung', 'assets/akte.js', "if (antwort.ok) await markieren(liste, antwort, z);", "await markieren(liste, antwort, z);", /Lehnt die Akte ab/],
  ['Im Rahmen geht es über den Tresor statt an die Akte', 'assets/akte.js', "if (z.weg === 'rahmen') antwort = await perNachricht(liste, opt);", "if (z.weg === 'nie') antwort = await perNachricht(liste, opt);", /Timeout|landet bei der Akte/],
  ['Allein an die Private Akte geht still an die Familienakte', 'assets/akte.js', "else if (z.akte === 'familienakte') antwort = await perTresor(liste, opt);", "else if (z.akte) antwort = await perTresor(liste, opt);", /Fach im Tresor fehlt/],
  ['Logo und Einladung ab Werk an', 'assets/akte-mail.js', "if (a.inline) return false;", "return true;", /PDF an, Logo und Kalender-Einladung aus/],
  ['Herkunft ohne Rückweg', 'assets/akte.js', "m.rueckweg = rueckweg(m);", "m.rueckweg = '';", /trägt die Herkunft/],
  ['Doppelt wird nicht erkannt', 'assets/akte-mail.js', "if (g[x.hash] && g[x.hash].akte === akte) { x.schon = true; x.an = false; }", '', /Nichts doppelt/],
  ['Mail ohne Anhang geht nicht selbst', 'assets/akte-mail.js', "an: !hatUnterlage,", "an: false,", /Timeout|ohne Anhang/],
  ['Keine Kopie angeboten', 'assets/akte.js', "if (kopie) { const b = document.createElement('button');", "if (false) { const b = document.createElement('button');", /Timeout|Kopie in Private Brain/],
];
const nur = process.env.NUR_FALL;
let gefangen = 0, durch = 0, falsch = 0;
for (const [name, datei, alt, neu, soll] of FAELLE) {
  if (nur && !name.includes(nur)) continue;
  const tmp = mkdtempSync(join(tmpdir(), 'at-gegen-'));
  try {
    cpSync('www', tmp, { recursive: true });
    const p = join(tmp, datei), s = readFileSync(p, 'utf8');
    if (!s.includes(alt)) { console.error('TOTER ANKER: ' + name); falsch++; continue; }
    writeFileSync(p, s.replace(alt, neu));
    const r = spawnSync(process.execPath, ['tools/native/test-arbeitstisch.mjs'], { env: { ...process.env, PB_WWW: tmp, GP_WEITER: '' }, encoding: 'utf8', timeout: 240000 });
    const aus = (r.stdout || '') + (r.stderr || '');
    if (r.status === 0) { console.error('DURCHGERUTSCHT: ' + name); durch++; }
    else if (!soll.test(aus)) { console.error('ROT AUS ANDEREM GRUND: ' + name + ' · ' + (aus.split('\n').find((z) => /✗|Error|Timeout/.test(z)) || '').slice(0, 200)); falsch++; }
    else { console.log('gefangen: ' + name); gefangen++; }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Arbeitstisch: ${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund/toter Anker`);
if (durch || falsch) process.exitCode = 1;
