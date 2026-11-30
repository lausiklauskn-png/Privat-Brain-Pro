// Sprach-Kern (Whisper auf dem Gerät und gemeinsame Ablage der Modelle) byte-gleich aus dem Küchen-Kern von Mein Rezeptbuch nach
// vendor/sprachkern/ holen (Nachtsitzung 01.12.2026, Bauregel Sage docs/BAUREGEL_WHISPER_ABLAGE.md). Nie von Hand ändern: Änderungen
// gehören in den Küchen-Kern (Mein-Rezeptbuch kern/oberflaeche/), dann hier nachziehen.
//   node tools/sprachkern-nachziehen.mjs [--quelle <Mein-Rezeptbuch>] [--commit <ref>]   holen und Pin schreiben
//   node tools/sprachkern-nachziehen.mjs --pruefen                                      Dateien gegen den Pin (Teil von npm test)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const PB = new URL('..', import.meta.url).pathname, ZIEL = join(PB, 'vendor/sprachkern'), PIN = join(ZIEL, 'HERKUNFT.json');
const DATEIEN = ['sprache.mjs', 'spracherkennung.mjs', 'modellablage.mjs'];
const STANDARD = '43f935b646f90f2128732a4777f7a3790e5507c9';   /* Kern 0.36.0 */
const sha = (b) => createHash('sha256').update(b).digest('hex');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };

if (process.argv.includes('--pruefen')) {
  if (!existsSync(PIN)) { console.log('Sprach-Kern ROT: kein Pin'); process.exit(1); }
  const pin = JSON.parse(readFileSync(PIN, 'utf8')), fehler = [];
  for (const f of DATEIEN) {
    const p = join(ZIEL, f);
    if (!pin.dateien || !pin.dateien[f]) fehler.push(`${f} fehlt im Pin`);
    else if (!existsSync(p)) fehler.push(`${f} fehlt`);
    else if (sha(readFileSync(p)) !== pin.dateien[f]) fehler.push(`${f} weicht vom Pin ab`);
  }
  if (fehler.length) { console.log('Sprach-Kern ROT:\n  ' + fehler.join('\n  ') + '\n  → node tools/sprachkern-nachziehen.mjs'); process.exit(1); }
  console.log(`Sprach-Kern: ${DATEIEN.length} Dateien byte-gleich mit Mein-Rezeptbuch ${String(pin.commit).slice(0, 7)}`); process.exit(0);
}

const quelle = resolve(arg('--quelle') || join(PB, '../Mein-Rezeptbuch'));
const ref = arg('--commit') || STANDARD;
const commit = execFileSync('git', ['rev-parse', ref + '^{commit}'], { cwd: quelle, encoding: 'utf8' }).trim();
mkdirSync(ZIEL, { recursive: true });
const dateien = {};
for (const f of DATEIEN) {
  const b = execFileSync('git', ['show', `${commit}:kern/oberflaeche/${f}`], { cwd: quelle, maxBuffer: 1 << 24 });
  writeFileSync(join(ZIEL, f), b); dateien[f] = sha(b);
}
writeFileSync(PIN, JSON.stringify({ quelle: 'lausiklauskn-png/Mein-Rezeptbuch kern/oberflaeche/', commit, werkzeug: 'tools/sprachkern-nachziehen.mjs',
  hinweis: 'Nie von Hand ändern. Im Küchen-Kern (Mein-Rezeptbuch) pflegen, dann hier nachziehen.', dateien }, null, 1) + '\n');
console.log(`Sprach-Kern: ${DATEIEN.length} Dateien von Mein-Rezeptbuch ${commit.slice(0, 7)} geholt`);
