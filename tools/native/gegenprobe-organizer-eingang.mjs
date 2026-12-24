// Gegenprobe zu test-organizer-eingang.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff; die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-organizer-eingang.mjs   (braucht ein gebautes www/; NUR_FALL=<Teil des Namens> für einen Fall)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const FAELLE = [
  { name: 'Text aus dem Index wird nicht übernommen (doppelte Texterkennung)', datei: 'index.html', alt: 'const vorText = vor && typeof vor.text==="string"', neu: 'const vorText = false && typeof vor.text==="string"', zeile: 'B: Text kommt aus dem Index' },
  { name: 'Kein Warten auf den Index', datei: 'native-pro-verbund.js', alt: 'if(s||!K?.vomOrganizer(m)||W.fertig(m.bezug))return true;', neu: 'return true;', zeile: 'B: Dateien des Organizers warten auf ihren Index' },
  { name: 'Index wird quittiert, obwohl eine Datei fehlt', datei: 'native-pro-verbund.js', alt: 'if(fehlt.length||offen.some(m=>(!m.bezug||m.bezug===x.m.bezug)&&K.steckbriefFuer(x.index,m))){', neu: 'if(false){', zeile: 'B: eine Datei scheitert → der Index bleibt' },
  { name: 'Vorhandenes wird überschrieben', datei: 'assets/organizer-eingang.js', alt: "if (nurFehlendes && rec[k] !== undefined && rec[k] !== '') return;", neu: '', zeile: 'A: schon vorhandener Eintrag' },
  { name: 'Absender nicht abgeglichen', datei: 'native-pro-verbund.js', alt: 'if(K)absender=K.absenderAbgleichen(', neu: 'if(false)absender=K.absenderAbgleichen(', zeile: 'B: Absender gegen den schon bekannten' },
  { name: 'Datei-Organizer als Absender nicht erlaubt (alter Stand)', datei: 'native-pro-verbund.js', alt: ",'datei-organizer','private-akte'],MAX", neu: '],MAX', zeile: 'B: beide Dateien übernommen' },
  { name: 'Bereich wird nicht zur Kategorie', datei: 'assets/organizer-eingang.js', alt: 'if (rec.category !== v.bereich) { rec.category = v.bereich; neu = true; }', neu: '', zeile: 'B: Bereich des Organizers = Kategorie' },
  { name: 'Abholen nicht gegen Gleichlauf gesperrt', datei: 'native-pro-verbund.js', alt: 'function receive(vaultId){return abholung||(abholung=receiveEinmal(vaultId).finally(()=>{abholung=null;}));}', neu: 'function receive(vaultId){return receiveEinmal(vaultId);}', zeile: 'B: zweimal gleichzeitig abholen' },
  { name: 'Kein automatisches Abholen', datei: 'native-pro-verbund.js', alt: "if(!items.length)return null;\n  busy=true;", neu: "return null;\n  busy=true;", zeile: 'B: automatisch abgeholt' },
  // 1.0.79: Empfang vieler Dateien
  { name: 'Gleicher Name bekommt fremden Steckbrief (alter Stand)', datei: 'assets/organizer-eingang.js', alt: 'bySha.set(s.sha256, s); continue; }', neu: 'bySha.set(s.sha256, s); }', zeile: 'A: gleicher Name, aber andere Prüfsumme' },
  { name: 'Doppelter Name im Index gilt als Beweis', datei: 'assets/organizer-eingang.js', alt: 'byName.has(n) ? null : s', neu: 's', zeile: 'A: über den Namen nur' },
  { name: 'Gleicher Name: in der App zeigt es sich', datei: 'assets/organizer-eingang.js', alt: 'bySha.set(s.sha256, s); continue; }', neu: 'bySha.set(s.sha256, s); }', zeile: 'B: gleicher Name, andere Datei' },
  { name: 'Warten nur drei Abholungen (alter Stand)', datei: 'native-pro-verbund.js', alt: 'filter(({m,s})=>{if(s||!K?.vomOrganizer(m)||W.fertig(m.bezug))return true;', neu: 'filter(({m,s,item})=>{const w=(window.__w||=new Map());w.set(item.entryId,(w.get(item.entryId)||0)+1);if(s||!K?.vomOrganizer(m)||w.get(item.entryId)>=3)return true;', zeile: 'B: ohne Index wird gewartet' },
  { name: 'Neue Dateien verlängern das Warten nicht', datei: 'assets/organizer-eingang.js', alt: 'gueltig && ids.every((i) => bekannt.has(i)) ? seit : jetzt', neu: 'gueltig ? seit : jetzt', zeile: 'A: gewartet wird' },
  { name: 'Ohne Index wird nie übernommen', datei: 'assets/organizer-eingang.js', alt: 'jetzt - neu[bezug].neu >= WARTEN_RUHE_MS', neu: 'false', zeile: 'B: kommt nichts mehr nach' },
  { name: 'Wartezeit wird nicht gemerkt', datei: 'native-pro-verbund.js', alt: 'wartenMerken(W.stand);', neu: '', zeile: 'B: kommt nichts mehr nach' },
  { name: 'Datei ohne Text wird nicht genannt', datei: 'native-pro-verbund.js', alt: 'e.ohneText++;', neu: ';', zeile: 'B: Datei ohne lesbaren Text wird aufgenommen' },
  { name: 'Später Index trägt nichts nach', datei: 'native-pro-verbund.js', alt: 'filter(({r})=>r&&!r.mail&&!r.organizer)', neu: 'filter(()=>false)', zeile: 'B: Index kommt später' },
  { name: 'Nachtrag überschreibt eigene Wahl', datei: 'native-pro-verbund.js', alt: 'if(K.anwenden(r,v,true)||text)', neu: 'if(K.anwenden(r,v,false)||text)', zeile: 'B: Nachtrag überschreibt nichts' },
  { name: 'Nachtrag ändert Kategorie trotz eigenem Bereich', datei: 'assets/organizer-eingang.js', alt: 'v.bereich && !vonHand && (', neu: 'v.bereich && (', zeile: 'A: Nachtrag' },
  { name: 'Text wird nicht nachgetragen', datei: 'native-pro-verbund.js', alt: "typeof textNachtragen==='function'&&textNachtragen(r,v.text)", neu: 'false', zeile: 'B: Datei ohne lesbaren Text bekommt den Text' },
  { name: 'Nachtrag nicht gespeichert', datei: 'native-pro-verbund.js', alt: 'await idbPutDa(r);e.nachgetragen++;', neu: 'e.nachgetragen++;', zeile: 'B: Nachtrag ist dauerhaft' },
  { name: 'Index abgehakt, obwohl angekündigte Dateien fehlen', datei: 'native-pro-verbund.js', alt: 'if(fehlt.length||offen.some(', neu: 'if(offen.some(', zeile: 'B: Index bleibt liegen, bis alle' },
  { name: 'Übernommene Datei bleibt im Speicher', datei: 'index.html', alt: 'if(sammlung) for(const hash of hashes) SESSION_FILES.delete(hash);', neu: '', zeile: 'B: übernommene Dateien werden nicht' },
  // viele Dateien auf einmal (kleine Menge genügt)
  ...[
    { name: 'Menge: Abbrechen hält die Abholung nicht an', datei: 'native-pro-verbund.js', alt: 'if(sammlung.abbruch){e.rest=', neu: 'if(false){e.rest=', zeile: 'Abbrechen hält' },
    { name: 'Menge: kein Fortschritt', datei: 'native-pro-verbund.js', alt: 'sammlung.nr=n;if(performance.now()-gezeigt>300)', neu: 'sammlung.nr=0;if(performance.now()-gezeigt>300)', zeile: 'Fortschritt' },
    { name: 'Menge: Dateien werden festgehalten', datei: 'index.html', alt: 'if(sammlung) for(const hash of hashes) SESSION_FILES.delete(hash);', neu: '', zeile: 'Keine übernommene Datei' },
    { name: 'Menge: Stapel prüfen läuft trotzdem', datei: 'native-stapel.js', alt: ' && !options?.sammlung?.fertigSortiert', neu: '', zeile: 'Fertig sortierte PDFs' },
    { name: 'Menge: nicht quittiert', datei: 'native-pro-verbund.js', alt: 'await quittieren(z,item,m);e.imported++;', neu: 'e.imported++;', zeile: 'Abbrechen hält' },
  ].map((f) => ({ ...f, probe: 'test-eingang-menge.mjs', env: { MENGE: '30', KB: '20' } })),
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
    try { aus = execFileSync(process.execPath, ['tools/native/' + (f.probe || 'test-organizer-eingang.mjs')], { env: { ...process.env, ...f.env, GEGEN: '1', PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 240000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    const rot = aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile));
    if (rot) { gefangen++; console.log('GEFANGEN     ' + f.name); } else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Organizer-Eingang: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
