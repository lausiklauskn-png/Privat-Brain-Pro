// Gegenprobe zu test-lesekern.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff, die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-lesekern.mjs   (braucht ein gebautes www/; NUR_FALL=<Teil des Namens> für einen Fall)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const FAELLE = [
  { name: 'Anbindung am echten Tesseract fehlt', datei: 'native-ocr.js', alt: 'if (window.WFPSeitePutzen && L) window.WFPSeitePutzen.tesseractAnbinden(actual, {', neu: 'if (false) window.WFPSeitePutzen.tesseractAnbinden(actual, {', zeile: 'Putzen wirkt' },
  { name: 'fensterAnbinden(window) statt am echten Tesseract (trifft die Fassade)', datei: 'native-ocr.js', alt: 'if (window.WFPSeitePutzen && L) window.WFPSeitePutzen.tesseractAnbinden(actual, {', neu: 'if (window.WFPSeitePutzen && L) window.WFPSeitePutzen.fensterAnbinden(window, {', zeile: 'Putzen wirkt' },
  { name: 'Prüfkern wird mitgeputzt', datei: 'native-ocr.js', alt: 'auslassen: () => !putzenFuerNeue,', neu: 'auslassen: () => false,', zeile: 'Prüfkern (pruefer-anhang.js) liest ungeputzt' },
  { name: 'Fassade nicht mehr gesetzt (echtes Tesseract offen)', datei: 'native-ocr.js', alt: 'clearTimeout(timer); const actual = window.Tesseract; window.Tesseract = facade;', neu: 'clearTimeout(timer); const actual = window.Tesseract;', zeile: 'Fassade eingefroren' },
  { name: 'PaddleOCR nicht geladen', datei: 'index.html', alt: '<script src="lesekern/paddle-leser.js"></script>', neu: '', zeile: '„Genau“ liest über PaddleOCR' },
  { name: 'Genau ab Werk unter Windows auch ohne Isolation', datei: 'native-lesekern.js', alt: "plattform === 'windows' && mehr && self.crossOriginIsolated", neu: "plattform === 'windows'", zeile: 'Windows ohne isolierte Seite: ab Werk Schnell' },
  { name: 'Fassung-2-Grenze weg (fast leere Seite wird schwarz)', datei: 'lesekern/seite-putzen.js', alt: 'while (lo < P.schwarzBis && (n2 += hist[lo]) < grenze) lo++;', neu: 'while (lo < 255 && (n2 += hist[lo]) < grenze) lo++;', zeile: 'fast leere Seite liest sich' },
  { name: 'Wahl im Kasten fehlt', datei: 'native-lesekern.js', alt: "const karte = document.getElementById('pb-ocr-settings'); if (!karte) return;", neu: 'return;', zeile: 'Kasten „Texterkennung“' },
];
const quelle = join(process.cwd(), 'www');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-lesekern-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8');
    if (!text.includes(f.alt)) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    const neu = text.replace(f.alt, f.neu);
    if (neu === text) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, neu);
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-lesekern.mjs'], { env: { ...process.env, GEGEN: '1', PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 900000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    const rot = aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile));
    if (rot) { gefangen++; console.log('GEFANGEN     ' + f.name); } else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Lesekern: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
