// Gegenprobe zu test-tempo.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff; die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-tempo.mjs   (braucht ein gebautes www/; NUR_FALL='a|b' für einzelne Fälle). Kleinere Menge, ohne
// Zeitgrenzen: hier zählen die Ursachen, nicht der Rechner.
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const FAELLE = [
  { name: 'Explorer baut auch verdeckt (alter Stand)', datei: 'assets/workspace.js', alt: 'if(!explorerSichtbar()){explorerVeraltet=true;lastModel=null;orderLabel();return;}', neu: '', zeile: 'Der Explorer rechnet nicht' },
  { name: 'Alle Zeilen auf einmal (alter Stand)', datei: 'assets/workspace.js', alt: 'const SEITE=14,', neu: 'const SEITE=5000,', zeile: 'Es entstehen nur die Zeilen' },
  { name: 'Alle Treffer auf einmal (alter Stand)', datei: 'index.html', alt: 'const LISTE_TEIL=8;', neu: 'const LISTE_TEIL=5000;', zeile: 'Es entstehen nur die Zeilen' },
  { name: 'Der nächste Teil wiederholt Treffer', datei: 'index.html', alt: 'items.slice(i,i+LISTE_TEIL)', neu: 'items.slice(Math.max(0,i-1),i+LISTE_TEIL)', zeile: 'Beim Blättern kommt jede' },
  { name: 'Neuzeichnen springt an den Anfang', datei: 'assets/workspace.js', alt: 'gezeigt.get(key)||0', neu: '0', zeile: 'Neuzeichnen behält' },
  { name: 'Stift findet nur gebaute Zeilen', datei: 'assets/arbeitstisch.js', alt: 'window.PBWorkspace?.zeigeZeile?.(hash);', neu: '', zeile: 'Der Stift öffnet auch' },
  { name: 'Nachzügler ohne Bedeutungswert (alter Stand)', datei: 'index.html', alt: 'if(EMBED.nochmal){', neu: 'if(false){', zeile: 'Nach dem Holen ist jede' },
  { name: 'Bedeutungswert nicht gespeichert', datei: 'index.html', alt: 'await idbFelder(batch[k].hash,{evec:batch[k].evec,evecModell:batch[k].evecModell});', neu: '', zeile: 'Nach dem Schließen' },
  { name: 'Gleiche Frage rechnet noch einmal', datei: 'index.html', alt: 'if(_qeCache.has(key)) return _qeCache.get(key);', neu: '', zeile: 'Dieselbe Frage' },
  { name: 'Kein Mauszeiger-Rad', datei: 'native-activity.js', alt: "document.documentElement.classList.toggle('pb-arbeitet', jobs.size > 0);", neu: '', zeile: 'Bei Arbeit' },
  { name: 'Kein Zeichen beim Start (alter Stand)', datei: 'index.html', alt: 'zeichen=window.PBActivity.start(', neu: 'zeichen=null&&(', zeile: 'Beim Start steht' },
  { name: 'Kontoauszug mit Frist (alter Stand)', datei: 'assets/sortierkern-anschluss.js', alt: 'frist: ohneFrist(art) ? "" : wert(f.frist)', neu: 'frist: wert(f.frist)', dazu: ['const d = siebe({', 'globalThis.__nieFristAlt = true; const d = siebe({'], zeile: 'Ein Kontoauszug' }, // dazu: der Sortier-Kern vergibt seit f0d505e selbst keine mehr, beide Sperren müssen weg
  { name: 'Alte Frist am Kontoauszug bleibt', datei: 'assets/sortierkern-anschluss.js', alt: 'if (r.kern?.frist && ohneFrist(r.kern.art))', neu: 'if (false)', zeile: 'Ein Kontoauszug' },
  { name: 'Stapel: Termine aus dem Kontoauszug (alter Stand)', datei: 'native-stapel.js', alt: 'window.PBSortierkern?.ohneFrist?.(f.art) ? [] :', neu: '', zeile: 'Ein Kontoauszug' },
];
const quelle = join(process.cwd(), 'www'), nur = process.env.NUR_FALL?.split('|');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (nur && !nur.some((n) => f.name.includes(n))) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-tempo-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8'), eins = text.replace(f.alt, () => f.neu), neu = f.dazu ? eins.replace(f.dazu[0], () => f.dazu[1]) : eins;
    if (eins === text || f.dazu && neu === eins) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, neu);
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-tempo.mjs'], { env: { ...process.env, GEGEN: '1', MENGE: '240', DROSSEL: '1', BLOCK_MS: '60000', PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    if (aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile))) { gefangen++; console.log('GEFANGEN     ' + f.name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Tempo: ${gefangen} gefangen, ${durch} durchgerutscht, ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
