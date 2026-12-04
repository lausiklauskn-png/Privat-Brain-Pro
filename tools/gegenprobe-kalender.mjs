// Gegenprobe zum Kalender (tools/test-kalender.mjs): in einer Wegwerf-Kopie je eine Stelle kaputt machen – die Probe muss ROT werden.
// Dazu der Pin des Kalender-Kerns: ein Byte anders → `kalender-nachziehen.mjs --pruefen` ROT.
//   node tools/gegenprobe-kalender.mjs        Exit 0 = alle gefangen
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const PB = new URL('..', import.meta.url).pathname;
const FAELLE = [
  ['Seite nicht geladen', 'index.html', '<script src="assets/kalender.js"></script>', ''],
  ['Seite ohne Platz in der Navigation', 'assets/workspace.js', ".concat([...document.querySelectorAll('.panel[data-pb-seite]')].map(p=>p.dataset.pbSeite))", ''],
  ['Kern-Plan übergangen (immer Erinnerung)', 'assets/kalender.js', 'function plan() { const text = fText.value; return K.e.speicherPlan(', 'function plan() { const text = fText.value; return ((a, x) => ({ tagebuch: a === "tagebuch", inhalt: x.trim(), erinnerungAnbieten: a !== "tagebuch", stimmungAnbieten: a === "tagebuch" }))('],
  ['Text nicht gelesen (kein Tag aus „morgen um 9“)', 'assets/kalender.js', 'const v = K.x.erinnerungAusText(fText.value), p = plan();', 'const v = null, p = plan();'],
  ['Löschen ohne Papierkorb', 'assets/kalender.js', "aendern(id, (r) => { r.data.geloeschtAm = jetztIso(); });", "daten.eintraege = alle().filter((x) => x.id !== id); speichern();"],
  ['Doppelte nicht zusammengeführt', 'assets/kalender.js', 'const erg = K.d.ergaenzung(behalten, a);', 'const erg = { data: {} }; continue;'],
  ['Glocke merkt sich nichts', 'assets/kalender.js', 'const g = lies(GEMELDET, []); g.push(n.key); schreib(GEMELDET, g.slice(-500));', ''],
  ['.ics trägt den Namen der Familienakte', 'assets/kalender.js', ".replace('X-WR-CALNAME:Familienakte', 'X-WR-CALNAME:Private Brain Pro')", ''],
  ['Backup ohne Kalender', 'native/native-sicherung.js', "if (window.PBKalender?.anzahl?.()) { const kal = window.PBKalender.snapshot(); liste.push({ art: 'kalender', q: textQuelle(kal), size: new TextEncoder().encode(kal).length }); }", ''],
  ['Einlesen legt doppelt an', 'assets/kalender.js', "if (!h) { alle().push(r); neu++; }", "alle().push({ ...r }); neu++; if (!h) {}"],
  ['Englisch fehlt', 'assets/kalender.js', "titel: ['Kalender', 'Calendar',", "titel: ['Kalender', 'Kalender',"],
];
let gefangen = 0, durch = 0;
const basis = mkdtempSync(join(tmpdir(), 'pb-kal-gegen-'));
for (const [name, datei, alt, neu] of FAELLE) {
  const kopie = join(basis, String(gefangen + durch));
  cpSync(PB, kopie, { recursive: true, filter: (p) => !/\/(node_modules|www|\.git|\.cache|android|windows)(\/|$)/.test(p.slice(PB.length - 1)) });
  symlinkSync(join(PB, 'node_modules'), join(kopie, 'node_modules'));
  const pfad = join(kopie, datei), text = readFileSync(pfad, 'utf8');
  if (!text.includes(alt)) { console.log(`✗ toter Anker: ${name}`); durch++; continue; }
  writeFileSync(pfad, text.replace(alt, neu));
  if (readFileSync(pfad, 'utf8') === text) { console.log(`✗ Eingriff ohne Wirkung: ${name}`); durch++; continue; }
  const r = spawnSync(process.execPath, [join(PB, 'tools/test-kalender.mjs')], { env: { ...process.env, PB_ROOT: kopie + '/' }, encoding: 'utf8', timeout: 240000 });
  const rot = (r.stdout.match(/✗ ROT: [^\n]*/g) || []);
  if (r.status !== 0 && rot.length) { console.log(`✓ gefangen: ${name} → ${rot[0].slice(7, 110)}`); gefangen++; } else { console.log(`✗ DURCHGERUTSCHT: ${name}`); durch++; }
  rmSync(kopie, { recursive: true, force: true });
}
// Pin des Kerns: ein Byte anders
{
  const kopie = join(basis, 'pin');
  cpSync(join(PB, 'assets/kalenderkern'), join(kopie, 'assets/kalenderkern'), { recursive: true });
  cpSync(join(PB, 'tools/kalender-nachziehen.mjs'), join(kopie, 'tools/kalender-nachziehen.mjs'));
  const f = join(kopie, 'assets/kalenderkern/kalender-eingabe.ts'); writeFileSync(f, readFileSync(f, 'utf8').replace('"Tagebuch"', '"Tagebuc h"'));
  const r = spawnSync(process.execPath, [join(kopie, 'tools/kalender-nachziehen.mjs'), '--pruefen'], { encoding: 'utf8' });
  if (r.status !== 0 && /ROT/.test(r.stdout)) { console.log('✓ gefangen: Kern von Hand geändert → Pin ROT'); gefangen++; } else { console.log('✗ DURCHGERUTSCHT: Kern von Hand geändert'); durch++; }
}
rmSync(basis, { recursive: true, force: true });
console.log(`\nGegenprobe Kalender: ${gefangen} gefangen · ${durch} durchgerutscht`);
process.exit(durch ? 1 : 0);
