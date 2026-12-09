#!/usr/bin/env node
// Stapel-Kern der Familienakte (Bausitzung L): lib/stapel-kern/erkennung.ts und lesbar.ts BYTE-GLEICH unter assets/stapelkern/,
// daraus per TypeScript-Werkzeug (transpileModule, nur Typen weg, sonst nichts) erkennung.js / lesbar.js für die App.
// index.ts der Familienakte ist nur Vorlage (zieht Akte-Bibliotheken nach) – der Ablauf steht in native/native-stapel.js.
//   node tools/stapelkern-nachziehen.mjs --pruefen                         Quelle unverändert? JS = frisch übersetzt? (Rückgabe 1 sonst)
//   node tools/stapelkern-nachziehen.mjs --quelle ../Meine-Familienakte [--zweig <name>]   kopiert, übersetzt, schreibt den Pin
// Pin: assets/stapelkern/HERKUNFT.json (Quelle, Commit, sha256 je TS-Quelle und je JS-Ergebnis, Werkzeug). Nie von Hand ändern.
// Dazu pdf-lib (vendor/pdf-lib/pdf-lib.min.js, byte-gleich aus Workflow PDF Pro upstream/workflow-pdf/vendor/) – zum Zerlegen.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const ziel = join(repo, 'assets/stapelkern'), pinDatei = join(ziel, 'HERKUNFT.json');
const DATEIEN = ['erkennung.ts', 'lesbar.ts'];
const OPTIONEN = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, removeComments: false, verbatimModuleSyntax: false, isolatedModules: true };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const KOPF = (name, quelleSha) => `// ERZEUGT aus ${name} (Familienakte lib/stapel-kern/, sha256 ${quelleSha}) mit tools/stapelkern-nachziehen.mjs – nur Typen entfernt. Nie von Hand ändern.\n`;
function uebersetzen(name, text) {
  const r = ts.transpileModule(text, { compilerOptions: OPTIONEN, fileName: name, reportDiagnostics: true });
  if (r.diagnostics?.length) throw new Error(name + ': ' + r.diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join('; '));
  return KOPF(name, sha(Buffer.from(text))) + r.outputText;
}
const PDFLIB = { datei: 'vendor/pdf-lib/pdf-lib.min.js', sha256: '0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f', quelle: 'lausiklauskn-png/Workflow-PDF-Pro upstream/workflow-pdf/vendor/pdf-lib.min.js @ b21607e8f43a8fc27781f921a0fc1b61cf815aaf (pdf-lib, MIT)' };

const i = process.argv.indexOf('--quelle');
if (i >= 0) {
  const quelle = process.argv[i + 1];
  const commit = execFileSync('git', ['-C', quelle, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const z = process.argv.indexOf('--zweig'), zweig = z >= 0 ? process.argv[z + 1] : 'main';
  mkdirSync(ziel, { recursive: true });
  const dateien = {};
  for (const name of DATEIEN) {
    copyFileSync(join(quelle, 'lib/stapel-kern', name), join(ziel, name));
    const text = readFileSync(join(ziel, name), 'utf8'), js = uebersetzen(name, text);
    writeFileSync(join(ziel, name.replace(/\.ts$/, '.js')), js);
    dateien[name] = { sha256: sha(Buffer.from(text)), js: name.replace(/\.ts$/, '.js'), jsSha256: sha(Buffer.from(js)) };
  }
  writeFileSync(pinDatei, JSON.stringify({ _: 'Stapel-Kern der Familienakte, byte-gleich; JS nur per tools/stapelkern-nachziehen.mjs (TypeScript transpileModule, nur Typen weg). Nie von Hand ändern.',
    quelle: 'lausiklauskn-png/Meine-Familienakte', pfad: 'lib/stapel-kern/', zweig, commit, werkzeug: { typescript: ts.version, optionen: { module: 'ESNext', target: 'ES2022' } },
    trennblatt: 'FA-TRENNBLATT-1 (nie ändern)', dateien,
    vorlage: { 'index.ts': { sha256: sha(readFileSync(join(quelle, 'lib/stapel-kern/index.ts'))), hinweis: 'nicht übernommen (zieht Akte-Bibliotheken nach); Ablauf nachgebaut in native/native-stapel.js' } }, pdfLib: PDFLIB }, null, 2) + '\n');
  console.log(`Stapel-Kern nachgezogen von ${commit} (${zweig}), TypeScript ${ts.version}`);
  process.exit(0);
}
const pin = JSON.parse(readFileSync(pinDatei, 'utf8')), fehler = [];
for (const name of DATEIEN) {
  const p = pin.dateien[name], text = readFileSync(join(ziel, name), 'utf8'), js = readFileSync(join(ziel, p.js), 'utf8');
  if (sha(Buffer.from(text)) !== p.sha256) fehler.push(`${name}: weicht von der Quelle ab (Pin ${pin.commit})`);
  if (sha(Buffer.from(js)) !== p.jsSha256) fehler.push(`${p.js}: weicht vom Pin ab`);
  if (uebersetzen(name, text) !== js) fehler.push(`${p.js}: ist nicht die Übersetzung von ${name} (TypeScript ${ts.version})`);
}
if (!/"FA-TRENNBLATT-1"/.test(readFileSync(join(ziel, 'erkennung.js'), 'utf8'))) fehler.push('Trennblatt-Inhalt FA-TRENNBLATT-1 fehlt');
if (sha(readFileSync(join(repo, PDFLIB.datei))) !== PDFLIB.sha256) fehler.push(PDFLIB.datei + ': weicht vom Pin ab');
if (fehler.length) { console.error('Stapel-Kern ROT:\n' + fehler.join('\n')); process.exit(1); }
console.log(`Stapel-Kern byte-gleich (${pin.quelle} @ ${pin.commit.slice(0, 12)}, ${pin.zweig}), JS frisch übersetzt gleich`);
