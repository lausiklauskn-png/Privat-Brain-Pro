// Proben des Betragslesers aus dem Datei-Organizer (tools/run-betragskern-tests.mjs, byte-gleich, Stand wie assets/sortierkern/HERKUNFT.json, nie von
// Hand ändern) gegen den Kern in dieser App. Fund: „1409,46“ ohne Tausenderpunkt wurde 409,46.
import { readFileSync, mkdtempSync, symlinkSync, rmSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path'; import { spawnSync } from 'node:child_process';
const P = 'tools/run-betragskern-tests.mjs', PIN = '92a8d8cbd17d8a9b338c8f23c4fde476f25d2667657a61f729a186f1c15de757';
if (createHash('sha256').update(readFileSync(P)).digest('hex') !== PIN) { console.log('✗ ' + P + ' weicht vom Pin ab'); process.exit(1); }
const w = mkdtempSync(join(tmpdir(), 'betrag-')); symlinkSync(resolve('assets/sortierkern'), join(w, 'kern-js'), 'junction');
const { centAus } = await import('../assets/sortierkern/betraege.js'); const eins = centAus('1409,46');
const r = spawnSync(process.execPath, [P, '--kern-js', '--wurzel', w], { encoding: 'utf8' }); rmSync(w, { recursive: true, force: true });
console.log((r.stdout + r.stderr).trim().split('\n').slice(-12).join('\n')); console.log((eins === 140946 ? '✓' : '✗') + ' „1409,46“ bleibt 1.409,46');
process.exitCode = r.status || (eins === 140946 ? 0 : 1);
