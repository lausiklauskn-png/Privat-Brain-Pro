// Wächter: ein Eintrag heißt überall anzeigeName(r) (index.html), nie r.name (1.0.81, Gerätebefund Klaus 25.12.2026). Jede Stelle, die den
// Dateinamen eines Eintrags anfasst, steht mit Grund in tools/namen-ausnahmen.json. Kommt eine neue dazu, wird die Probe ROT: entweder
// anzeigeName(r) nehmen oder die Stelle mit Grund eintragen (node tools/test-namen-wache.mjs --neu druckt sie). GEGEN=1: prüft den Wächter selbst.
import { readFileSync, readdirSync } from 'node:fs';
const dateien = ['index.html', ...readdirSync('native').filter((f) => /\.js$/.test(f)).map((f) => 'native/' + f), ...readdirSync('assets').filter((f) => /\.js$/.test(f)).map((f) => 'assets/' + f)];
const MUSTER = /(?<![\w$.])(?:(?:r|rec|record|eintrag)|(?:e|x|h|hit|a|b|m\.e|state)\.(?:r|rec|record))\??\.name\b(?!\s*=[^=])/g;
// Seit der Gegenprüfung vom 25.12.2026 (`bvia.name`, `active.name` rutschten durch) zählt JEDES .name, egal wie die Variable heißt: was kein
// Katalogeintrag ist (gewählte Datei, Mail-Anhang, Ordner, Mikrofon …), steht ebenso mit Grund in der Liste.
const JEDES = /(?:[\w$]+|\)|\])\s*(?:\?\.|\.)\s*name\b(?!\s*=[^=])|\[\s*(['"])name\1\s*\](?!\s*=[^=])/g;
/** Fundstellen als kurzer Text rund um den Zugriff: übersteht verschobene Zeilen, nicht aber eine geänderte Verwendung. */
export function stellen(text) { const aus = [], treffer = [...text.matchAll(MUSTER)], da = new Set(treffer.map((m) => m.index + m[0].length)); for (const m of text.matchAll(JEDES)) if (!da.has(m.index + m[0].length)) treffer.push(m); for (const m of treffer.sort((a, b) => a.index - b.index)) aus.push(text.slice(Math.max(0, m.index - 24), m.index + m[0].length + 18).replace(/\s+/g, ' ').trim()); return aus; }
const lies = () => Object.fromEntries(dateien.map((d) => [d, stellen(readFileSync(d, 'utf8'))]).filter(([, s]) => s.length));
const ist = lies();
let soll = {}; try { soll = JSON.parse(readFileSync('tools/namen-ausnahmen.json', 'utf8')); } catch { /* erster Lauf */ }
export function vergleichen(ist, soll) {
  const neu = [], tot = [];
  for (const [d, s] of Object.entries(ist)) { const rest = (soll[d] || []).flatMap((g) => g.stellen); for (const x of s) { const i = rest.indexOf(x); if (i < 0) neu.push(d + ' | ' + x); else rest.splice(i, 1); } for (const x of rest) tot.push(d + ' | ' + x); }
  for (const d of Object.keys(soll)) if (!ist[d]) for (const g of soll[d]) for (const x of g.stellen) tot.push(d + ' | ' + x);
  for (const [d, l] of Object.entries(soll)) for (const g of l) if (!String(g.grund || '').trim()) neu.push(d + ' | ohne Grund');
  return { neu, tot };
}
if (process.argv.includes('--neu')) { console.log(vergleichen(ist, soll).neu.join('\n')); process.exit(0); }
const { neu, tot } = vergleichen(ist, soll); let rot = 0; const ok = (n, w, i) => { console.log((w ? '✓ ' : 'ROT ') + n + (w ? '' : '\n   ' + i.join('\n   '))); if (!w) rot++; };
ok('Keine neue Stelle zeigt den Dateinamen eines Eintrags statt anzeigeName(r)', !neu.length, neu);
ok('Keine Ausnahme ist veraltet', !tot.length, tot);
const probe = (code) => vergleichen({ ...ist, 'native/neu.js': stellen(code) }, soll).neu.length;
ok('Der Wächter sieht neue Anzeigen', ['li.textContent = r.name;', "el('b', '', rec.name)", '`<b>${escapeHtml(hit.r.name)}</b>`', 'viaName: bvia && bvia.name', 'img.alt = active.name;', 'li.textContent = irgendwas?.name;', "li.textContent = fund['name'];", 'x.textContent = liste[0].name;'].every((c) => probe(c) === 1) && probe('li.textContent = anzeigeName(r);') === 0 && probe('r.name = x;') === 0, ['blind']);
console.log(`Namen-Wächter: ${Object.values(ist).flat().length} begründete Stellen, ${rot} ROT`); if (rot) process.exit(1);
