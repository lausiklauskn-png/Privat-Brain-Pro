// Klaus 10.12.2026: „Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf stehen – nicht, was gerade ist.“
// Prüft in der gebauten App (www/): (1) der Sprachknopf im Suchfeld heißt „Sprache“ (in beiden Oberflächensprachen das Ziel, nie der
// Code der aktiven Sprache), Symbol „translate“, die Liste hat den Haken an der aktiven; (2) Hell/Dunkel: der Text nennt das Ziel, das
// Symbol zeigt den Ist-Zustand (M 10.12.2026) in DE und EN; (3) kein Symbol täuscht einen Zustand vor (Schloss: gesperrt = geschlossen);
// (4) die Oberflächen-Sprachgruppe markiert die aktive Wahl (aria-pressed).
// Mit GEGEN=1 meldet die Probe nur rot/grün je Zeile (für tools/native/gegenprobe-knopf-ziel.mjs).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); }
  res.writeHead(200, { 'content-type': mime[extname(p)] || 'application/octet-stream' }).end(d);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
let n = 0, rot = 0;
const ok = (name, wert, info) => {
  if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? ''))); if (!wert) rot++; n++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); console.log('✓ ' + name); n++;
};
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const fehler = []; page.on('pageerror', (e) => fehler.push(e.message));
  await page.route('**/*', (r) => (r.request().url().startsWith(origin + '/') || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('kz')) { localStorage.setItem('pb_lang', 'de'); localStorage.setItem('pb_input_language_v1', 'de'); localStorage.setItem('pb_theme', 'tag'); localStorage.removeItem('pb_pro_theme_v1'); sessionStorage.setItem('kz', '1'); } } catch {} });
  await page.goto(origin + '/');
  await page.waitForFunction(() => window.PBInputLanguage && document.getElementById('pb-search-language') && document.querySelector('#themeToggle .compact-icon'), null, { timeout: 60000 });
  await page.waitForTimeout(300);

  const sprache = () => page.evaluate(() => {
    const b = document.getElementById('pb-search-language'), aktiv = document.querySelector('#pb-search-language-menu [aria-pressed="true"]');
    return { text: b.textContent.trim(), label: b.getAttribute('aria-label') || '', globus: b.querySelector('svg.pb-sprache-icon')?.dataset.symbol === 'translate' && (b.querySelector('svg.pb-sprache-icon path')?.getAttribute('d') || '').startsWith('M12.87 15.07'),
      aktiv: aktiv?.dataset.inputLanguage || '', haken: aktiv ? getComputedStyle(aktiv, '::before').content : '',
      andere: [...document.querySelectorAll('#pb-search-language-menu [aria-pressed="false"]')].every((x) => !getComputedStyle(x, '::before').content.includes('✓')) };
  });
  let s = await sprache();
  ok('DE-Oberfläche: der Sprachknopf heißt „Sprache“ (Ziel), nicht „DE“ (Stand)', s.text === 'Sprache' && s.globus, s);
  ok('der Knopf nennt die aktive Sprache nur in seiner Beschreibung', s.label.endsWith('Deutsch'), s);
  ok('die Liste zeigt den Haken an der aktiven Sprache, nur dort', s.aktiv === 'de' && s.haken.includes('✓') && s.andere, s);
  await page.evaluate(() => PBInputLanguage.choose('fr')); await page.waitForTimeout(100);
  s = await sprache();
  ok('nach dem Wechsel auf Französisch bleibt „Sprache“ stehen, der Haken wandert', s.text === 'Sprache' && s.label.endsWith('Français') && s.aktiv === 'fr', s);

  const hellDunkel = () => page.evaluate(() => {
    const b = document.getElementById('themeToggle');
    return { dunkel: document.documentElement.getAttribute('data-theme') === 'dunkel', label: b.getAttribute('aria-label') || '', titel: b.title, symbol: b.querySelector(':scope>.compact-icon')?.dataset.iconKey || '' };
  });
  let h = await hellDunkel();
  ok('Hell aktiv: der Knopf nennt das Ziel „Dunkles Design“, das Symbol zeigt den Ist-Zustand (Sonne)', !h.dunkel && h.label === 'Dunkles Design' && h.titel === 'Dunkles Design' && h.symbol === 'sun', h);
  await page.evaluate(() => document.getElementById('themeToggle').click()); await page.waitForTimeout(150);
  h = await hellDunkel();
  ok('Dunkel aktiv: der Knopf nennt das Ziel „Helles Design“, das Symbol zeigt den Ist-Zustand (Mond)', h.dunkel && h.label === 'Helles Design' && h.titel === 'Helles Design' && h.symbol === 'moon', h);

  const sortier = await page.evaluate(() => { const b = document.getElementById('explorerOrder'), vorher = b.textContent; b.click(); const nachher = b.textContent; b.click(); return { vorher, nachher, gedrueckt: b.hasAttribute('aria-pressed') }; });
  ok('Sortierrichtung nennt das Ziel: „Älteste oben“, nach dem Tipp „Neueste oben“', /Älteste oben/.test(sortier.vorher) && /Neueste oben/.test(sortier.nachher) && !sortier.gedrueckt, sortier);

  const lang = () => page.evaluate(() => [...document.querySelectorAll('#langsw button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.lang));
  ok('Oberflächensprache: Auswahlgruppe markiert die aktive Wahl (nur DE)', JSON.stringify(await lang()) === '["de"]', await lang());

  // Englische Oberfläche: dieselbe Regel.
  await page.evaluate(() => document.querySelector('#langsw button[data-lang="en"]').click()); await page.waitForTimeout(200);
  s = await sprache(); h = await hellDunkel();
  ok('EN-Oberfläche: der Sprachknopf heißt „Language“, nicht „FR“', s.text === 'Language' && s.label.endsWith('Français'), s);
  ok('EN-Oberfläche, Dunkel aktiv: „Light design“, Symbol Mond (Ist)', h.dunkel && h.label === 'Light design' && h.symbol === 'moon', h);
  await page.evaluate(() => document.getElementById('themeToggle').click()); await page.waitForTimeout(150);
  h = await hellDunkel();
  ok('EN-Oberfläche, Hell aktiv: „Dark design“, Symbol Sonne (Ist)', !h.dunkel && h.label === 'Dark design' && h.symbol === 'sun', h);
  // (3) Kein Symbol täuscht einen Zustand vor: „Entsperren“ steht nur bei gesperrtem Tresor → geschlossenes Schloss; „Sperren“ nur bei offenem → offenes.
  const schloss = await page.evaluate(() => { const z = (id) => (document.getElementById(id)?.textContent || '').trim(); return { auf: z('tresorUnlock'), zu: z('tresorLock') }; });
  ok('Schloss: „Unlock“ trägt das geschlossene Schloss (Ist: gesperrt), „Lock“ das offene (Ist: offen)', schloss.auf.startsWith('🔒') && schloss.zu.startsWith('🔓'), schloss);
  ok('Oberflächensprache EN: nur EN markiert', JSON.stringify(await lang()) === '["en"]', await lang());

  // Nach dem Neuladen (erstes Bild aus dem vorgerenderten Gerüst) dasselbe Bild.
  await page.reload(); await page.waitForFunction(() => window.PBInputLanguage && document.querySelector('#themeToggle .compact-icon'), null, { timeout: 60000 });
  s = await sprache();
  ok('nach dem Neuladen: „Language“ (EN-Oberfläche) mit Symbol „translate“, Französisch in der Beschreibung', s.text === 'Language' && s.globus && s.label.endsWith('Français'), s);
  ok('keine Seitenfehler', !fehler.length, fehler);
} finally { await browser.close(); server.close(); }
console.log(process.env.GEGEN ? `${n} Zeilen, ${rot} rot` : `test-knopf-ziel: ${n} bestanden`);
if (process.env.GEGEN && rot) process.exitCode = 3;
