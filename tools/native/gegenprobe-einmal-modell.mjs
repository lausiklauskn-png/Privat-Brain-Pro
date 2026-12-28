// Gegenprobe zu test-einmal-modell.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff; die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-einmal-modell.mjs   (braucht ein gebautes www/; NUR_FALL='a|b' für einzelne Fälle)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const V = 'native-pro-verbund.js', M = 'native-meaning.js', S = 'native-semantic.js', W = 'native-spracherkennung.js';
const FAELLE = [
  { name: 'Knopf nur hinter „Mehr“', datei: V, alt: 'einmalOben=einmalDa&&(', neu: 'einmalOben=false&&(', zeile: 'A: hat noch niemand' },
  { name: '„Nichts da“ ohne Ort', datei: V, alt: ",einmalWort(anderer?'einmalOrt':'ort',{o:ort})]", neu: ']', zeile: 'A: „nichts da“' },
  { name: 'Falscher Ordner ohne neue Wahl', datei: V, alt: "einmalWort('nochmal')))continue;return;}", neu: "einmalWort('nochmal')))return;return;}", zeile: 'A: „3 Briefe gefunden“' },
  { name: 'Holt ohne Rückfrage', datei: V, alt: 'if(await einmalFenster(briefe===0', neu: 'await receive(x.kennung);if(await einmalFenster(briefe===0', zeile: 'A: „3 Briefe gefunden“' },
  { name: 'Anderer Tresor bleibt offen', datei: V, alt: "await api.tresorEinmal({aktion:'schliessen'}).catch(()=>{});", neu: '', zeile: 'A: Abbrechen liest nichts' },
  { name: 'Im anderen Tresor nicht abgehakt', datei: V, alt: 'await quittieren(z,item,m);e.imported++;', neu: 'e.imported++;', zeile: 'A: alle Briefe sind da' },
  { name: 'Meldung ohne den anderen Ort', datei: V, alt: "(anderer?einmalWort('fertig',{o:ort})+' ':'')", neu: "''", zeile: 'A: die Meldung nennt' },
  { name: 'Stufe wird nicht gemerkt', datei: M, alt: 'localStorage.setItem(WAHL, gemerkt);', neu: '', zeile: 'B: ausdrücklich „Aus“' },
  { name: 'Merkzettel weg: Stufe aus (alter Stand)', datei: M, alt: 'if (gemerkt === null) {', neu: 'if (false) {', zeile: 'B: ist der Merkzettel weg' },
  { name: 'Karte gezogen: größeres Modell bietet Laden an (alter Stand)', datei: M, alt: "else if (z.fern) { visible.add('nachsehen'); next = 'nachsehen'; }", neu: '', zeile: 'B: Karte gezogen' },
  { name: 'Karte gezogen: kleines Modell bietet Laden an (alter Stand)', datei: S, alt: 'const fern = !!state.fern &&', neu: 'const fern = false &&', zeile: 'B: Karte gezogen' },
  { name: 'Spracherkennung springt dauerhaft zurück (alter Stand)', datei: W, alt: "!da[E.stufe] && !ab.fern) {", neu: "!da[E.stufe]) {", zeile: 'B: die gewählte Stufe der Spracherkennung' },
  { name: 'Karte gezogen: Schritt fragt nach dem Laden (alter Stand)', datei: S, alt: 'if (state.fern) { render(); throw missingError(); }', neu: '', zeile: 'B: ein Schritt' },
];
const quelle = join(process.cwd(), 'www'), nur = process.env.NUR_FALL?.split('|');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (nur && !nur.some((n) => f.name.includes(n))) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-einmal-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8'), neu = text.replace(f.alt, () => f.neu);
    if (neu === text) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, neu);
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-einmal-modell.mjs'], { env: { ...process.env, GEGEN: '1', PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    if (aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile))) { gefangen++; console.log('GEFANGEN     ' + f.name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe einmal/Modell: ${gefangen} gefangen, ${durch} durchgerutscht, ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
