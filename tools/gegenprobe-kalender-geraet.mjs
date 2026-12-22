// Gegenprobe zu test-kalender-geraet.mjs: das Bündel ist gepinnt, darum die eigenen Schalter der Quelle (alter Stand) und Eingriffe in
// eine Wegwerf-Kopie des Bündels. Je Fall muss die genannte Zeile ROT werden. Aufruf: node tools/gegenprobe-kalender-geraet.mjs (CB_CHROMIUM)
import { cp, mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
const FAELLE = [
  ['Serie an einer Kennung (alter Stand)', 'Serie', 'Serie: jede Folge ist ein eigener Termin', { ALT: '__kalenderSerieAlt' }],
  ['Alte Serienkennung nicht umgehängt', 'Serie nach dem Update', 'Serie, die noch an der alten Kennung hängt', { ALT: '__kalenderSerieAlt' }],
  ['Zweite Änderung bleibt liegen', 'Zweimal geändert', 'Zweimal hintereinander geändert', { ALT: '__kalenderSerieAlt' }],
  ['Eigene Änderung nicht gemerkt', 'Einmal geändert', 'keine falsche Rückfrage', { ALT: '__kalenderSerieAlt' }],
  ['Neue Kennung archiviert Abgehaktes', 'Neue Kennung', 'eine neue Kennung vergibt', { ALT: '__kalenderSerieAlt,__erledigtMerkerAus' }],
  ['Aktualisieren meldet sich nicht an', 'Knopf Aktualisieren', 'Knopf „Aktualisieren“', {}, [/\{kind:(\w+)\.fehler\?"error":"success",text:\1\.text\}/, '{kind:"info",text:""}']],
  ['Meldung ohne Knopf', 'Echte Änderung auf beiden Seiten', '„Jetzt entscheiden“', {}, [/text:"Jetzt entscheiden"/g, 'text:""']],
];
let gefangen = 0, durch = 0;
for (const [name, fall, zeile, env, eingriff] of FAELLE) {
  if (process.env.NUR_FALL && !name.includes(process.env.NUR_FALL)) continue;
  const k = await mkdtemp(join(tmpdir(), 'gp-kalg-'));
  try {
    await mkdir(join(k, 'assets')); await cp('assets/kalender-rahmen', join(k, 'assets/kalender-rahmen'), { recursive: true }); await cp('assets/kalender-bruecke.js', join(k, 'assets/kalender-bruecke.js'));
    if (eingriff) { const p = join(k, 'assets/kalender-rahmen/kalender.js'), t = await readFile(p, 'utf8'), n = t.replace(...eingriff); if (n === t) { durch++; console.log('TOTER ANKER    ' + name); continue; } await writeFile(p, n); }
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/test-kalender-geraet.mjs'], { env: { ...process.env, ...env, NUR_FALL: fall, PB_ROOT: k }, timeout: 120000 }, (e, o, x) => r(String(o) + String(x))));
    if (aus.split('\n').some((z) => z.includes('ROT: ') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.slice(0, 600)); }
  } finally { await rm(k, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Kalender ↔ Gerätekalender: ${gefangen} gefangen · ${durch} durchgerutscht`); process.exit(durch ? 1 : 0);
