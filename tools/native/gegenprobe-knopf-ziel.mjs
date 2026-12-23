// Gegenprobe zu test-knopf-ziel.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff (der alte Stand), die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-knopf-ziel.mjs   (braucht ein gebautes www/; NUR_FALL=<Teil des Namens> für einen Fall)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const FAELLE = [
  { name: 'Sprachknopf zeigt wieder den Code (alter Stand „DE“)', datei: 'native-input-language.js', alt: 'caption=text.knopf,', neu: 'caption=current.toUpperCase(),', zeile: 'DE-Oberfläche: der Sprachknopf heißt „Sprache“' },
  { name: 'Haken an der aktiven Sprache fehlt', datei: 'design-layout.css', alt: '>button[aria-pressed=true]::before { content:"\\2713\\00a0"; }', neu: '>button[aria-pressed=true]::before { }', zeile: 'die Liste zeigt den Haken' },
  { name: 'Hell/Dunkel nennt wieder nur „umschalten“ (alter Stand)', datei: 'index.html', alt: 'var ziel=(name==="dunkel")?"themeToLight":"themeToDark"', neu: 'var ziel="themeTitle"', zeile: 'Hell aktiv: der Knopf nennt das Ziel' },
  { name: 'Symbol zeigt immer den Mond (alter Stand)', datei: 'native-toolbar.js', alt: "document.documentElement.getAttribute('data-theme')==='dunkel'?'moon':'sun'", neu: "'moon'", zeile: 'Hell aktiv: der Knopf nennt das Ziel „Dunkles Design“, das Symbol zeigt den Ist-Zustand' },
  { name: 'Symbol zeigt das Ziel statt den Ist-Zustand (Fassung vom 10.12.)', datei: 'native-toolbar.js', alt: "document.documentElement.getAttribute('data-theme')==='dunkel'?'moon':'sun'", neu: "document.documentElement.getAttribute('data-theme')==='dunkel'?'sun':'moon'", zeile: 'Dunkel aktiv: der Knopf nennt das Ziel „Helles Design“, das Symbol zeigt den Ist-Zustand' },
  { name: 'Sprachknopf im ersten Bild wieder mit Weltkugel statt „translate“', datei: 'index.html', alt: 'fill="currentColor" data-symbol="translate"><path d="M12.87 15.07', neu: 'fill="none" stroke="currentColor"><path d="M12 3a9 9 0 1 0 0 18', zeile: 'DE-Oberfläche: der Sprachknopf heißt „Sprache“' },
  { name: 'Schloss zeigt wieder das Ziel (🔓 Entsperren)', datei: 'index.html', alt: 'tresorUnlock:"🔒 Unlock"', neu: 'tresorUnlock:"🔓 Unlock"', zeile: 'Schloss:' },
  { name: 'Sortierrichtung zeigt wieder die jetzige (alter Stand)', datei: 'assets/workspace.js', alt: "text(k+(explorerReverse?'':'R'))", neu: "text(k+(explorerReverse?'R':''))", zeile: 'Sortierrichtung nennt das Ziel' },
  { name: 'Sprachgruppe ohne markierte Wahl', datei: 'index.html', alt: 'b.setAttribute("aria-pressed", String(an));', neu: '', zeile: 'Oberflächensprache: Auswahlgruppe markiert' },
];
const quelle = join(process.cwd(), 'www');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-knopf-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8');
    const neu = text.replace(f.alt, f.neu);
    if (!text.includes(f.alt) || neu === text) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, neu);
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-knopf-ziel.mjs'], { env: { ...process.env, GEGEN: '1', PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 600000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    const rot = aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile));
    if (rot) { gefangen++; console.log('GEFANGEN     ' + f.name); } else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Knopf zeigt Ziel: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
