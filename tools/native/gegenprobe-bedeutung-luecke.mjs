// Gegenprobe zu test-bedeutung-luecke.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff; die Probe muss an der genannten Zeile ROT werden.
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
const lauf = promisify(execFile), I = 'index.html', N = 'native-semantic.js';
const FAELLE = [
  { name: 'Falsche Länge gilt als gelesen (alter Stand)', datei: I, alt: 'r.evec.length!==m.laenge ||', neu: '', zeile: 'Neustart: falsche Länge' },
  { name: 'Anderes Modell gilt als gelesen (alter Stand)', datei: I, alt: '(r.evecModell||"Xenova/multilingual-e5-small")!==m.modell', neu: 'false', zeile: 'Neustart: falsche Länge' },
  { name: 'Alte Werte ohne Angabe werden verworfen', datei: I, alt: '(r.evecModell||"Xenova/multilingual-e5-small")!==m.modell', neu: 'r.evecModell!==m.modell', zeile: 'Neustart: falsche Länge' },
  { name: 'Werte im Export (alter Stand)', datei: I, alt: 'vector:r.vector,tf:r.tf,', neu: 'vector:r.vector,evec:r.evec||null,tf:r.tf,', zeile: '„Vollständig sichern“' },
  { name: 'Schild sagt aktiv, obwohl Einträge fehlen (alter Stand)', datei: I, alt: 'if(EMBED.ready && !EMBED.backfilling && x.n<x.m)', neu: 'if(false)', zeile: 'Alle Einträge gescheitert' },
  { name: 'Kasten sagt Aktiv (alter Stand)', datei: N, alt: 'x && !x.laeuft && x.n < x.m', neu: 'false', zeile: 'Der Kasten' },
  { name: 'Kasten erfährt das Ende nicht', datei: I, alt: 'window.dispatchEvent(new Event("pb-bedeutung"));', neu: '', zeile: 'Der Kasten' },
  { name: 'Trefferzeile verschweigt es ohne Antwort (alter Stand)', datei: I, alt: 'MODE==="mean" && embedder() && !(window.PBMeaning', neu: 'false && !(window.PBMeaning', zeile: 'Die Trefferzeile' },
  { name: 'Aus und an liest nicht neu (alter Stand)', datei: I, alt: 'if(MODE==="mean") embedBackfill(); renderResults', neu: 'renderResults', zeile: '„Bedeutung“ aus' },
  { name: 'Stumme Frage ohne Meldung (alter Stand)', datei: I, alt: 'info.append(" · "+sw("bedStumm"));', neu: '', zeile: 'Eine stumme Frage' },
  { name: 'Lesen ohne Frist (alter Stand)', datei: I, alt: 'mitFrist(emb.embedPassageBatch(batch.map(passageText)), BED_FRIST.stapel)', neu: 'emb.embedPassageBatch(batch.map(passageText))', zeile: 'Antwortet das Modell beim Lesen nie' },
  { name: 'Gescheiterte Frage ohne Meldung', datei: I, alt: 'stumm = qe===null;', neu: '', zeile: 'Wirft die Frage' },
  { name: 'Voller Speicher wird verschwiegen (alter Stand)', datei: I, alt: 'NUR_JETZT.add(batch[k].hash);', neu: '', zeile: 'Voller Speicher' },
  { name: 'Späte Antwort zählt nicht mehr', datei: I, alt: 'if(!v) return nichts();', neu: 'return nichts();', zeile: 'Kommt die Antwort' },
];
const nur = process.env.NUR_FALL?.split('|'), liste = FAELLE.filter((f) => !nur || nur.some((n) => f.name.includes(n))); let i = 0, gefangen = 0, durch = 0, tot = 0;
await Promise.all([1, 2, 3].map(async () => { while (i < liste.length) { const f = liste[i++], tmp = await mkdtemp(join(tmpdir(), 'gp-bed-')); try {
  await cp('www', tmp, { recursive: true }); const p = join(tmp, f.datei), t = await readFile(p, 'latin1'), l = (s) => Buffer.from(s).toString('latin1'), neu = t.replace(l(f.alt), () => l(f.neu)); if (neu === t) { tot++; console.log('TOTER ANKER    ' + f.name); continue; } await writeFile(p, neu, 'latin1');
  let aus = ''; try { aus = (await lauf('node', ['tools/native/test-bedeutung-luecke.mjs'], { env: { ...process.env, WWW: tmp }, timeout: 90000 })).stdout; } catch (e) { aus = String(e.stdout || ''); }
  if (aus.split('\n').some((z) => z.startsWith('✗ ' + f.zeile))) { gefangen++; console.log('GEFANGEN       ' + f.name); } else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => /^✗/.test(z)).join('\n')); }
} finally { await rm(tmp, { recursive: true, force: true }); } } }));
console.log(`Gegenprobe Bedeutung, Lücken: ${gefangen} gefangen, ${durch} durchgerutscht, ${tot} tote Anker`); if (durch || tot) process.exitCode = 1;
