#!/usr/bin/env node
// Gemeinsame Klasse für die Ränder der Android-Fenster (Handy-Tasten, Statusleiste, Fensterleiste, Tastatur): BYTE-GLEICH aus Workflow PDF
// Pro, dieselbe in allen Pro-Apps (Empfehlung HS-WPP über HS5, 22.12.2026). NIE von Hand ändern – dort pflegen, hier nachziehen.
//   node tools/native/fenster-nachziehen.mjs --pruefen
//   node tools/native/fenster-nachziehen.mjs --quelle ../Workflow-PDF-Pro [--commit <ref>]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const W = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), PIN = join(W, 'tools/native/fenster-herkunft.json');
const DATEIEN = ['android/app/src/main/java/de/familyprojekt/fenster/FensterRaender.java', 'android/app/src/test/java/de/familyprojekt/fenster/FensterRaenderTest.java',
  // Bildschirmtastatur, die nach dem Antippen selten nicht aufgeht (WPP 1.0.33, 23.12.2026)
  'android/app/src/main/java/de/familyprojekt/fenster/TastaturHilfe.java', 'android/app/src/test/java/de/familyprojekt/fenster/TastaturHilfeTest.java',
  // Android 15 mit dunklem System: dunkler Streifen hinter den drei Tasten (WPP 1.0.33)
  'android/app/src/main/java/de/familyprojekt/fenster/TastenStreifen.java', 'android/app/src/test/java/de/familyprojekt/fenster/TastenStreifenTest.java'];
const sha = (b) => createHash('sha256').update(b).digest('hex'), arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; };
if (process.argv.includes('--pruefen')) {
  const pin = JSON.parse(readFileSync(PIN, 'utf8')), falsch = DATEIEN.filter((d) => !existsSync(join(W, d)) || sha(readFileSync(join(W, d))) !== pin.dateien[d]);
  if (falsch.length) { console.log('Fenster-Ränder ROT: weicht vom Pin ab: ' + falsch.join(', ')); process.exit(1); }
  console.log(`Fenster-Ränder: ${DATEIEN.length} Dateien byte-gleich mit Workflow PDF Pro ${pin.commit.slice(0, 7)}`); process.exit(0);
}
const quelle = arg('quelle'); if (!quelle) { console.log('Aufruf: --pruefen oder --quelle <Workflow-PDF-Pro> [--commit <ref>]'); process.exit(2); }
const git = (...a) => execFileSync('git', ['-C', quelle, '-c', 'gc.auto=0', ...a], { stdio: ['ignore', 'pipe', 'ignore'] }), commit = String(git('rev-parse', (arg('commit') || 'HEAD') + '^{commit}')).trim(), dateien = {};
for (const d of DATEIEN) { const b = git('show', `${commit}:${d}`); mkdirSync(dirname(join(W, d)), { recursive: true }); writeFileSync(join(W, d), b); dateien[d] = sha(b); }
writeFileSync(PIN, JSON.stringify({ quelle: 'lausiklauskn-png/Workflow-PDF-Pro', commit, werkzeug: 'tools/native/fenster-nachziehen.mjs', dateien }, null, 1) + '\n');
console.log(`Fenster-Ränder aus Workflow PDF Pro ${commit.slice(0, 7)} geholt`);
