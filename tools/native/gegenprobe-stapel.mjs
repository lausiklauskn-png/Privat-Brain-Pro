// Gegenprobe zu test-stapel.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff, die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-stapel.mjs   (braucht ein gebautes www/; NUR_FALL=<Teil des Namens> für einen Fall)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const FAELLE = [
  { name: 'PDF-Reinigung nicht angehängt', datei: 'index.html', alt: '<script src="pro-pdf-rein.js"></script>', neu: '', zeile: 'Abgelegte Briefe tragen nur ihre eigenen Seiten' },
  { name: 'legt ohne Bestätigung ab (gleich nach dem Lesen)', datei: 'native-stapel.js', alt: "st.status = 'bereit'; st.abgelegt = []; await stapelSchreiben(st);", neu: "st.status = 'bereit'; st.abgelegt = []; await stapelSchreiben(st); await window.signBatch([{ file: new File([st.bytes], st.name, { type: 'application/pdf' }), path: 'Auto/' + st.name, dirId: null }]);", zeile: 'nichts abgelegt, nichts eingetragen' },
  { name: 'legt auch nicht bestätigte Briefe ab', datei: 'native-stapel.js', alt: '.filter((x) => x.v.stimmt && !(st.abgelegt', neu: '.filter((x) => true && !(st.abgelegt', zeile: 'nur Bestätigtes abgelegt' },
  { name: 'fremder QR zählt als Trennblatt (Schwelle zu niedrig)', datei: 'assets/stapelkern/erkennung.js', alt: 'export const TRENNBLATT_SCHWELLE = 0.85;', neu: 'export const TRENNBLATT_SCHWELLE = 0.3;', zeile: 'fremder QR-Code ist kein Trennblatt' },
  { name: 'Scan-Seiten am Lesekern vorbei (Prüfkern, ungeputzt)', datei: 'native-stapel.js', alt: 'const r = await window.PBOCR.lesen(c, { signal }), d = r.data || {}', neu: "const t = await window.PBOCR.analyze('s.png', new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer()), { signal }), r = { data: { text: t.text, blocks: [] } }, d = r.data || {}", zeile: 'Scan-Seiten über den Lesekern gelesen' },
  { name: 'Korrektur geht nicht in den gespeicherten Text', datei: 'native-stapel.js', alt: 'if (it.text.trim() && window.PBOCR?.reindex)', neu: 'if (false)', zeile: 'Korrektur landet im gespeicherten Text' },
  { name: 'Schnitt lässt sich nicht abwählen', datei: 'native-stapel.js', alt: "sp.onclick = () => { if (ansicht.schnitte.has(i))", neu: "sp.onclick = () => { if (false)", zeile: 'abgewählter Schnitt → weniger Teile' },
  { name: 'lesbare Kopie ohne Textschicht', datei: 'native-stapel.js', alt: 'scan: new Date(st.zeit) }, it.zeilen, window.PDFLib)', neu: 'scan: new Date(st.zeit) }, [], window.PDFLib)', zeile: 'lesbare Kopie: Name, Titel' },
  { name: 'Fortsetzen liest von vorn (gemerkte Seiten vergessen)', datei: 'native-stapel.js', alt: 'const alt = await seiteHolen(st.key, i - 1);', neu: 'const alt = null;', zeile: 'Fortsetzen macht an derselben Seite weiter', masse: true },
];
const quelle = join(process.cwd(), 'www');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-stapel-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8');
    if (!text.includes(f.alt) || text.replace(f.alt, f.neu) === text) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, text.replace(f.alt, f.neu));
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-stapel.mjs'], { env: { ...process.env, GEGEN: '1', PB_WEB_ROOT: kopie, MASSE: f.masse ? '1' : '0' }, encoding: 'utf8', timeout: 1500000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    if (aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile))) { gefangen++; console.log('GEFANGEN     ' + f.name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).slice(0, 6).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Stapel: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
