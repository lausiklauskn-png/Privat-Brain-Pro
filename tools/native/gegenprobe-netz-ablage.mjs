// Gegenprobe zu test-netz-ablage.mjs: je Fall eine Wegwerf-Kopie von www/; die genannte Zeile muss rot werden.
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const D = 'www/modules/rendezvous-init.js';
const FAELLE = [
  ['Stand der Ablage wird nicht gefragt', 'setLocalCorpus(katalogFuersNetz)', 'setLocalCorpus(liveCorpus)', 'es geht gar keine Antwort hinaus'],
  ['Gesperrt: leere Antwort statt keiner', 'new Promise(function () { /* nie: keine Antwort */ })', '[]', 'es geht gar keine Antwort hinaus'],
  ['Fehler gilt als offen', 'function () { return false; }', 'function () { return true; }', 'Stand nicht lesbar'],
  ['Ohne Ablage bleibt die App stumm', 'z.configured === false || ', '', 'Kein verschlüsselter Speicherort'],
  ['Browser bleibt stumm', 'Promise.resolve(!window.PBVault)', 'Promise.resolve(false)', 'Browser ohne Ablage'],
];
let gefangen = 0, durch = 0, tot = 0;
for (const [name, alt, neu, zeile] of FAELLE) {
  if (process.env.NUR_FALL && !name.includes(process.env.NUR_FALL)) continue;
  const k = await mkdtemp(join(tmpdir(), 'gp-netz-'));
  try {
    await cp('www', join(k, 'www'), { recursive: true }); const t = await readFile(join(k, D), 'utf8'); if (!t.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name); continue; }
    await writeFile(join(k, D), t.replace(alt, () => neu));
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/native/test-netz-ablage.mjs'], { env: { ...process.env, PB_ROOT: k }, timeout: 170000 }, (e, so, se) => r(so + se)));
    if (aus.split('\n').some((z) => z.startsWith('✗ ROT') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 4).join('\n')); }
  } finally { await rm(k, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Netz bei gesperrter Ablage: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`); process.exit(durch || tot ? 1 : 0);
