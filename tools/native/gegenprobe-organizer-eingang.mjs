// Gegenprobe zu test-organizer-eingang.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff; die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-organizer-eingang.mjs   (braucht ein gebautes www/; NUR_FALL=<Teil des Namens> für einen Fall)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const FAELLE = [
  { name: 'Text aus dem Index wird nicht übernommen (doppelte Texterkennung)', datei: 'index.html', alt: 'const vorText = vor && typeof vor.text==="string"', neu: 'const vorText = false && typeof vor.text==="string"', zeile: 'B: Text kommt aus dem Index' },
  { name: 'Kein Warten auf den Index', datei: 'native-pro-verbund.js', alt: 'if(w<K.WARTEN_HOECHSTENS){', neu: 'if(false){', zeile: 'B: Dateien des Organizers warten auf ihren Index' },
  { name: 'Index wird quittiert, obwohl eine Datei fehlt', datei: 'native-pro-verbund.js', alt: 'if(offen.has(x.m.bezug)||(!x.m.bezug&&offen.size))continue;', neu: '', zeile: 'B: eine Datei scheitert → der Index bleibt' },
  { name: 'Vorhandenes wird überschrieben', datei: 'assets/organizer-eingang.js', alt: "if (nurFehlendes && rec[k] !== undefined && rec[k] !== '') return;", neu: '', zeile: 'A: schon vorhandener Eintrag' },
  { name: 'Absender nicht abgeglichen', datei: 'native-pro-verbund.js', alt: 'if(K)absender=K.absenderAbgleichen(', neu: 'if(false)absender=K.absenderAbgleichen(', zeile: 'B: Absender gegen den schon bekannten' },
  { name: 'Datei-Organizer als Absender nicht erlaubt (alter Stand)', datei: 'native-pro-verbund.js', alt: ",'datei-organizer','private-akte'],MAX", neu: '],MAX', zeile: 'B: beide Dateien übernommen' },
  { name: 'Bereich wird nicht zur Kategorie', datei: 'assets/organizer-eingang.js', alt: 'if (rec.category !== v.bereich) { rec.category = v.bereich; neu = true; }', neu: '', zeile: 'B: Bereich des Organizers = Kategorie' },
  { name: 'Abholen nicht gegen Gleichlauf gesperrt', datei: 'native-pro-verbund.js', alt: 'function receive(){return abholung||(abholung=receiveEinmal().finally(()=>{abholung=null;}));}', neu: 'function receive(){return receiveEinmal();}', zeile: 'B: zweimal gleichzeitig abholen' },
  { name: 'Kein automatisches Abholen', datei: 'native-pro-verbund.js', alt: "if(!items.length)return null;\n  busy=true;", neu: "return null;\n  busy=true;", zeile: 'B: automatisch abgeholt' },
];
const quelle = join(process.cwd(), 'www');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (process.env.NUR_FALL && !f.name.includes(process.env.NUR_FALL)) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-org-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8');
    const neu = text.replace(f.alt, f.neu);
    if (!text.includes(f.alt) || neu === text) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, neu);
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-organizer-eingang.mjs'], { env: { ...process.env, GEGEN: '1', PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 900000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    const rot = aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile));
    if (rot) { gefangen++; console.log('GEFANGEN     ' + f.name); } else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Organizer-Eingang: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
