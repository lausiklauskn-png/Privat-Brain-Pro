// Wächter: keine Probe wartet mit waitForFunction(async …) – das wartet gar nicht. Dazu: bis() wartet wirklich und bricht ab.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { bis } from './bis.mjs';
const FALSCH = /waitForFunction\(\s*async\b/, dateien = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? dateien(join(d, e.name)) : /\.m?js$/.test(e.name) ? [join(d, e.name)] : []));
const W = new URL('..', import.meta.url).pathname; let rot = 0; const ok = (n, w, i = '') => { console.log((w ? '✓ ' : '✗ ROT: ') + n + (w ? '' : ' – ' + i)); if (!w) rot++; };
const treffer = [...dateien(join(W, 'tools')), ...dateien(join(W, 'windows'))].filter((p) => !p.endsWith('test-bis.mjs') && FALSCH.test(readFileSync(p, 'utf8').replace(/^\s*\/\/.*$/gm, '')));
ok('Selbst-Riegel: das Muster erkennt den Fehler, auch über einen Zeilenwechsel', FALSCH.test('page.waitForFunction(\n  async () => false)'));
ok('Keine Probe wartet mit waitForFunction(async …)', !treffer.length, treffer.join(', '));
let n = 0; await bis({ evaluate: async () => ++n >= 3 }, () => 0); ok('bis() fragt nach, bis es stimmt', n === 3, n);
ok('bis() bricht ab, wenn es nie stimmt', await bis({ evaluate: async () => false }, () => 0, null, { timeout: 120 }).then(() => false, () => true));
process.exit(rot ? 1 : 0);
