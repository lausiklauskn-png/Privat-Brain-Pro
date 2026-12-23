// Probe Datenschutz-Hinweise (Befund Private Akte über HS5, 23.12.2026): Wo ein Bild unverdeckt an Mistral oder Google geht, steht es dabei, und nur dort.
// Dazu Wächter: impressum.html nennt dieselben Relais und Grenzen wie der Code. Anbieter gestellt, nichts geht ins Netz. PB_ROOT = Kopie für die Gegenprobe.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, resolve } from 'node:path';
import { bis } from './bis.mjs';
const R = resolve(process.env.PB_ROOT || new URL('..', import.meta.url).pathname), lies = (p) => readFile(join(R, p), 'utf8');
const MIME = { '.html': 'text/html', '.json': 'application/json', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = createServer(async (req, res) => { try { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'; const b = await readFile(join(R, p)); res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
let gruen = 0, rot = 0; const ok = (n, w, i = '') => { console.log((w ? '✓ ' : '✗ ROT: ') + n + (w ? '' : ' – ' + String(i).slice(0, 300))); w ? gruen++ : rot++; };
const seite = async (app, lang = 'de') => {
  const c = await browser.newContext(), p = await c.newPage(), an = [];
  await c.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(url)) return r.continue(); if (/api\.mistral\.ai|googleapis/.test(u)) { an.push(u); return r.fulfill({ json: { pages: [{ markdown: 'Rechnung Beispiel' }], responses: [{ fullTextAnnotation: { text: 'Rechnung Beispiel' } }], choices: [{ message: { content: 'Eine Wiese.' } }] } }); } return r.abort(); });
  await p.addInitScript(([a]) => { if (a) window.PBOCR = {}; else delete window.TextDetector; }, [app]);
  await p.goto(url, { waitUntil: 'load' }); await bis(p, () => typeof kiOffenZeigen === 'function' && !!db); if (lang !== 'de') await p.locator(`#langsw [data-lang="${lang}"]`).evaluate((b) => b.click());
  const waehle = (provider, key, foto) => p.evaluate(([a, k, f]) => { const s = (id, w) => { const e = document.getElementById(id); const alt = e.type === 'checkbox' ? e.checked : e.value; if (alt === w) return; if (e.type === 'checkbox') e.checked = w; else e.value = w; e.dispatchEvent(new Event('change')); }; s('aiProvider', a); s('aiKey', k); s('capEU', f); }, [provider, key, foto]);
  const text = (art) => p.locator(`[data-ki-offen="${art}"]`).evaluate((e) => (e.hidden ? '' : e.textContent));
  const einlesen = () => p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = cv.height = 300; cv.getContext('2d').fillRect(9, 9, 90, 90); const b = await new Promise((r) => cv.toBlob(r, 'image/png')); await describeImage(new File([b], 'a.png', { type: 'image/png' }), await b.arrayBuffer()); });
  return { c, p, an, waehle, text, einlesen };
};
try {
  const w = await seite(false);
  ok('Browser, kein Schlüssel: beim Hinzufügen steht kein Hinweis', await w.text('import') === '' && await w.text('anbieter') === '');
  await w.einlesen(); ok('Selbst-Riegel: ohne Schlüssel geht kein Bild hinaus', w.an.length === 0, w.an);
  await w.waehle('mistral', '', false);
  ok('Browser: der Hinweis steht schon bei der Wahl des Anbieters, beim Hinzufügen erst mit Schlüssel', /^Unverdeckt an Mistral: .*Namen und Anschriften/.test(await w.text('anbieter')) && await w.text('import') === '', await w.text('anbieter'));
  await w.waehle('mistral', 'probe', false);
  ok('Browser, Mistral mit Schlüssel: „Unverdeckt an Mistral“ bei „Dateien wählen“', /^Unverdeckt an Mistral: Bilder und Scans/.test(await w.text('import')), await w.text('import'));
  await w.einlesen(); ok('Selbst-Riegel: genau dann geht das Bild an Mistral', w.an.some((u) => u.includes('mistral')), w.an);
  await w.waehle('google', 'probe', false); w.an.length = 0;
  ok('Browser, Google mit Schlüssel: „Unverdeckt an Google“', /^Unverdeckt an Google: /.test(await w.text('import')), await w.text('import'));
  await w.einlesen(); ok('Selbst-Riegel: genau dann geht das Bild an Google', w.an.length > 0 && w.an.every((u) => u.includes('googleapis')), w.an);
  await w.p.evaluate(() => { document.getElementById('lightboxRedesc').style.display = ''; kiOffenZeigen(); });
  ok('Unter „Neu beschreiben“ steht, dass das Foto unverdeckt hinausgeht', /unverdeckt an Google\.$/.test(await w.text('knopf')), await w.text('knopf'));
  ok('Bei „Bessere Beschreibung per Mistral“ steht der Hinweis immer', /^Unverdeckt an Mistral: Fotos, auch schon eingelesene/.test(await w.text('foto')), await w.text('foto'));
  await w.waehle('', '', false); ok('Anbieter wieder aus: die Hinweise sind weg', await w.text('import') === '' && await w.text('knopf') === '' && await w.text('anbieter') === '');
  await w.c.close();
  // In der App (PBOCR da) liest die Texterkennung auf dem Gerät; dort geht nur die Bildbeschreibung hinaus.
  const a = await seite(true);
  await a.waehle('mistral', 'probe', false); ok('App ohne „Bessere Beschreibung“: kein Hinweis, die Texterkennung bleibt auf dem Gerät', await a.text('import') === '', await a.text('import'));
  await a.waehle('mistral', 'probe', true); ok('App mit „Bessere Beschreibung“: „Unverdeckt an Mistral: Fotos“', /^Unverdeckt an Mistral: Fotos/.test(await a.text('import')), await a.text('import'));
  await a.waehle('google', 'probe', true); ok('App mit Google: kein Hinweis, dort geht nichts an Google', await a.text('import') === '', await a.text('import'));
  await a.c.close();
  for (const [l, m] of [['en', /^Sent unmasked to Mistral: images/], ['ru', /^Без маскировки в Mistral/], ['pl', /^Bez zasłaniania do Mistral/]]) { const s = await seite(false, l); await s.waehle('mistral', 'probe', false); const t = await s.text('import'); ok(`Hinweis auf ${l.toUpperCase()}`, m.test(t), t); await s.c.close(); }
  for (const breit of [360, 1280]) { const s = await seite(false); await s.p.setViewportSize({ width: breit, height: 760 }); await s.waehle('mistral', 'probe', false); await s.p.evaluate(() => document.querySelectorAll('.panel').forEach((x) => { x.classList.toggle('on', x.id === 'panel-intake'); x.style.display = x.id === 'panel-intake' ? 'block' : 'none'; })); const m = await s.p.locator('[data-ki-offen="import"]').evaluate((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, h: b.height, w: innerWidth }; }); ok(`Der Hinweis passt bei ${breit} px ins Bild`, m.h > 8 && m.l >= 0 && m.r <= m.w, JSON.stringify(m)); if (process.env.BILDER) await s.p.screenshot({ path: join(process.env.BILDER, `hinweis-${breit}.png`) }); await s.c.close(); }

} finally { await browser.close(); server.close(); }
console.log(`Datenschutz-Hinweise: ${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
