// Baustein „PDFs ohne Reste schreiben“ (native/pro-pdf-rein.js) byte-gleich aus Workflow PDF Pro. Nie von Hand ändern.
//   node tools/native/pdf-rein-nachziehen.mjs --pruefen
//   node tools/native/pdf-rein-nachziehen.mjs --quelle ../Workflow-PDF-Pro [--commit <ref>]
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const W = new URL('../../', import.meta.url).pathname, DATEI = 'native/pro-pdf-rein.js', PIN = W + 'tools/native/pdf-rein-herkunft.json';
const sha = (b) => createHash('sha256').update(b).digest('hex'), arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; };
const quelle = arg('quelle');
if (quelle) {
  const commit = execFileSync('git', ['-C', quelle, 'rev-parse', (arg('commit') || 'HEAD') + '^{commit}'], { encoding: 'utf8' }).trim(), b = execFileSync('git', ['-C', quelle, 'show', `${commit}:${DATEI}`], { maxBuffer: 1 << 26 });
  writeFileSync(W + DATEI, b); writeFileSync(PIN, JSON.stringify({ quelle: 'lausiklauskn-png/Workflow-PDF-Pro', commit, datei: DATEI, sha256: sha(b) }, null, 1) + '\n');
  console.log(`PDF-Reinigung nachgezogen aus Workflow PDF Pro @ ${commit.slice(0, 7)}`);
} else {
  const pin = JSON.parse(readFileSync(PIN, 'utf8'));
  if (sha(readFileSync(W + DATEI)) !== pin.sha256 || !/^[0-9a-f]{40}$/.test(pin.commit)) { console.error('PDF-Reinigung ROT: native/pro-pdf-rein.js weicht vom Pin ab'); process.exit(1); }
  console.log(`PDF-Reinigung: byte-gleich mit Workflow PDF Pro ${pin.commit.slice(0, 7)}`);
}
