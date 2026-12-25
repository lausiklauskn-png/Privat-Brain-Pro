// Gegenprobe zu test-alltag.mjs: jeder Eingriff in einer Wegwerf-Kopie von www/ muss die genannte Zeile ROT machen. NUR_FALL='a|b' für einzelne.
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { execFileSync } from 'node:child_process';
const I = 'index.html', F = 'assets/such-frage.js';
const FAELLE = [
  { name: 'Startseite ohne Alltagswörter (alter Stand)', datei: I, alt: 'if(al && al.treffer.length){', neu: 'if(false){', zeile: 'ohne Modell, fertig: Startseite' },
  { name: '„Dateien“ ohne Alltagswörter (alter Stand)', datei: F, alt: '    if (al) {', neu: '    if (false) {', zeile: 'ohne Modell, fertig: „Dateien“' },
  { name: 'Erwähnung gilt wie das Papier selbst', datei: F, alt: "da === 'art' && !imNamen.length &&", neu: "da === 'art' || !imNamen.length &&", zeile: 'ohne Modell, fertig: Startseite' },
  { name: 'Umschreibung gilt wie das Papier selbst', datei: F, alt: "da === 'art' ? 2 : 1", neu: "da === 'art' ? 2 : 3", zeile: 'ohne Modell, fertig: der Brief' },
  { name: 'Gemerkter Stand veraltet', datei: F, alt: 'm.felder.some((x, i) => x !== felder[i])', neu: 'false', zeile: 'ohne Modell: ein gerade' },
  { name: 'Modell geht vor', datei: I, alt: 'oben+1+h.score*0.01', neu: '1+h.score*0.01', zeile: 'mit Modell, fertig: Startseite' },
  { name: 'Übrige Wörter zählen nicht mehr', datei: F, alt: 'const p = passt(r, f, ks, ctx), stufe', neu: 'const p = { punkte: 1, wo: "feld" }, stufe', zeile: 'ohne Modell: weitere Wörter' },
  { name: 'Zeile nennt das Papier nicht', datei: I, alt: 'verstanden=al.wort;', neu: 'verstanden="";', zeile: 'ohne Modell, fertig: die Zeile' },
  { name: '„n von m“ fehlt', datei: I, alt: '+ (hasQ ? unvollstaendig(qe) : "")', neu: '', zeile: 'halb gelesen: „nach Bedeutung' },
  { name: 'Ungelesene Dateien verschwiegen', datei: I, alt: 'sw("wirdGelesen",{n:k})', neu: '""', zeile: 'ohne Modell, halb gelesen' },
  { name: 'Namenssuche findet den Inhalt', datei: I, alt: 'c.ctx, MODE==="name")', neu: 'c.ctx, false)', zeile: 'ohne Modell, Suche nach Namen' },
];
const nur = process.env.NUR_FALL?.split('|'); let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (nur && !nur.some((n) => f.name.includes(n))) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-alltag-'));
  try {
    await cp('www', kopie, { recursive: true }); const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8'), neu = text.replace(f.alt, () => f.neu);
    if (neu === text) { tot++; console.log('TOTER ANKER    ' + f.name); continue; } await writeFile(datei, neu); let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-alltag.mjs'], { env: { ...process.env, WWW: kopie }, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    if (aus.split('\n').some((z) => z.startsWith('✗ ' + f.zeile))) { gefangen++; console.log('GEFANGEN       ' + f.name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => /^✗|Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Alltagswörter: ${gefangen} gefangen, ${durch} durchgerutscht, ${tot} tote Anker`); if (durch || tot) process.exitCode = 1;
