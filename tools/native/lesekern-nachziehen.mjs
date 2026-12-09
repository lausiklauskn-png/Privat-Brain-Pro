#!/usr/bin/env node
// Gemeinsamer Lesekern „Seiten putzen“ + PaddleOCR (Quelle: Workflow PDF Pro, native/lesekern/) – BYTE-GLEICH hier unter native/lesekern/.
// Dazu der Gradle-429-Schutz tools/ci/gradle-mit-wiederholung.sh (Quelle: Workflow PDF Pro, PR #100), ebenfalls byte-gleich.
//   node tools/native/lesekern-nachziehen.mjs --pruefen                       prüft jede Datei gegen den Pin (Rückgabe 1 bei Abweichung)
//   node tools/native/lesekern-nachziehen.mjs --quelle ../Workflow-PDF-Pro [--commit <sha>]   kopiert neu und schreibt den Pin
// Pin: tools/native/lesekern-herkunft.json (Quelle, Commit, sha256 und Größe je Datei). Nie von Hand in native/lesekern/ ändern.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pinDatei = join(repo, 'tools/native/lesekern-herkunft.json');
const ORDNER = 'native/lesekern', EINZELN = ['tools/ci/gradle-mit-wiederholung.sh'];
const sha = (b) => createHash('sha256').update(b).digest('hex');
function liste(wurzel) {
  const aus = [];
  (function gehe(rel) { for (const n of readdirSync(join(wurzel, ORDNER, rel)).sort()) { const r = rel ? rel + '/' + n : n; if (statSync(join(wurzel, ORDNER, r)).isDirectory()) gehe(r); else aus.push(ORDNER + '/' + r); } })('');
  return aus.concat(EINZELN);
}
const arg = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : null; };
const quelle = arg('--quelle');
if (quelle) {
  const commit = arg('--commit') || execFileSync('git', ['-C', quelle, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (arg('--commit')) execFileSync('git', ['-C', quelle, 'checkout', '-q', commit]);
  rmSync(join(repo, ORDNER), { recursive: true, force: true });
  const dateien = {};
  for (const r of liste(quelle)) {
    mkdirSync(dirname(join(repo, r)), { recursive: true }); copyFileSync(join(quelle, r), join(repo, r));
    const b = readFileSync(join(repo, r)); dateien[r] = { sha256: sha(b), bytes: b.length };
  }
  const pin = { _: 'Lesekern „Seiten putzen“ + PaddleOCR und Gradle-429-Schutz, byte-gleich aus Workflow PDF Pro. Nur über dieses Werkzeug nachziehen, nie von Hand ändern.',
    quelle: 'lausiklauskn-png/Workflow-PDF-Pro', commit, pfade: [ORDNER + '/', ...EINZELN], dateien };
  writeFileSync(pinDatei, JSON.stringify(pin, null, 2) + '\n');
  console.log(`nachgezogen von ${commit}: ${Object.keys(dateien).length} Dateien`);
  process.exit(0);
}
const pin = JSON.parse(readFileSync(pinDatei, 'utf8'));
const fehler = [];
const da = liste(repo);
for (const r of da) {
  const b = readFileSync(join(repo, r)), p = pin.dateien[r];
  if (!p) fehler.push(`${r}: nicht gepinnt`);
  else if (p.sha256 !== sha(b) || p.bytes !== b.length) fehler.push(`${r}: weicht vom Pin ab (Quelle ${pin.quelle} @ ${pin.commit})`);
}
for (const r of Object.keys(pin.dateien)) if (!existsSync(join(repo, r))) fehler.push(`${r}: fehlt`);
// Die mitgelieferte HERKUNFT.json der Quelle muss zu den Dateien passen (dieselbe Prüfung wie dort).
const h = JSON.parse(readFileSync(join(repo, ORDNER, 'HERKUNFT.json'), 'utf8'));
for (const [r, d] of Object.entries(h.dateien || {})) if (pin.dateien[ORDNER + '/' + r]?.sha256 !== d.sha256) fehler.push(`${r}: passt nicht zu HERKUNFT.json der Quelle`);
if (fehler.length) { console.error('Lesekern ROT:\n' + fehler.join('\n')); process.exit(1); }
console.log(`Lesekern byte-gleich: ${da.length} Dateien, Quelle ${pin.quelle} @ ${pin.commit}`);
