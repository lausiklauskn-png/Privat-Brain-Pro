// Bei gesperrter Ablage antwortet die App im Netz gar nicht (Regel über HS5, Fund HS-WPP, 23.12.2026). ECHTES Modul 23, 04, 02 und rendezvous-init im gebauten
// www/; Relais und Modell gestellt, es geht nichts hinaus. PB_ROOT = Kopie für die Gegenprobe. Rückgabe 0 grün · 1 ROT.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';
const root = resolve(process.env.PB_ROOT || '.', 'www'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
let gruen = 0, rot = 0; const ok = (name, wert, info = '') => { if (wert) { gruen++; console.log('✓ ' + name); } else { rot++; console.log('✗ ROT: ' + name + ' – ' + String(info).slice(0, 300)); } };
const server = createServer(async (q, r) => { const p = resolve(root, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!p.startsWith(root + sep)) return r.writeHead(403).end(); try { const b = await readFile(p); r.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
async function auf(zustand) { // zustand: null = Browser ohne Ablage, sonst Antwort von ProVault.state
  const c = await browser.newContext({ serviceWorkers: 'block' }), p = await c.newPage(), fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
  await p.addInitScript((z) => { window.__z = z; if (z) window.Capacitor = { getPlatform: () => 'android', isNativePlatform: () => true, Plugins: { ProVault: { state: async () => { if (window.__z === 'fehler') throw new Error('x'); return { ...window.__z }; }, attachments: async () => ({ items: [] }) } } }; }, zustand);
  await p.goto(url); await p.waitForFunction(() => typeof db !== 'undefined' && db && window.SbkimRendezvous && window.SbkimMatch && window.SbkimSpore);
  const an = await p.evaluate(async () => {
    const vec = new Float32Array(384); vec[3] = 1; window.__post = []; window.__hoerer = null;
    const E = { isReady: () => true, init: async () => {}, embedQuery: async () => vec, embedPassage: async () => vec, embedPassageBatch: async (l) => l.map(() => vec), embedQueryBatch: async (l) => l.map(() => vec) };
    Object.defineProperty(window, 'SbkimEmbedding', { configurable: true, value: { ...window.SbkimEmbedding, ...E } });
    const relais = { publish: async (e) => { window.__post.push(e); return { ok: true }; }, subscribe: (f, h) => { window.__hoerer = h; return () => { window.__hoerer = null; }; } }; window.SbkimNostrRelay = { ...window.SbkimNostrRelay, ...relais };
    CATALOG.push({ hash: 'a'.repeat(64), name: 'Geheime Ruderliste.txt', snippet: 'Ruderliste der Riege', evec: Array.from(vec), tags: [], dupes: [], size: 1, type: 'text/plain' });
    // Die App legt ihre Identität beim Start selbst an; kommt sie uns in der Datenbank dazwischen, noch einmal.
    for (let i = 0; i < 40; i++) { try { await SbkimSpore.generateOwnSpore({ domain: 'Probe', endpoint: 'https://example.invalid/', nodeType: 'hybrid', nodeName: 'Probe', domainDescription: 'Probe Knoten für die Ablage', domainKeywords: ['Probe'], domainVector: Array.from(vec) }); window.__spore = ''; break; } catch (e) { window.__spore = String(e); await new Promise((f) => setTimeout(f, 150)); } }
    const r = await SbkimRendezvous.enableAnswering({}); await new Promise((f) => setTimeout(f, 100)); window.__ich = (await SbkimSpore.getOwnSpore().catch(() => null))?.id; return { ...r, spore: window.__spore };
  });
  const fragen = (id) => p.evaluate(async (qid) => { const ab = window.__post.length; window.__hoerer({ content: JSON.stringify({ kind: 'sbkim-query', qid, toNodeId: window.__ich, fromNodeId: 'node-fremd', text: 'Ruderliste der Riege', k: 3, ts: Math.floor(Date.now() / 1000) }) });
    for (let i = 0; i < 60; i++) { await new Promise((f) => setTimeout(f, 50)); const a = window.__post.slice(ab).map((e) => e.content).filter((x) => x.includes('sbkim-query-res')); if (a.length) return a; } return []; }, id);
  return { p, an, fragen, fehler, setzen: (z) => p.evaluate((x) => { window.__z = x; }, z), zu: () => c.close() };
}
try {
  const zu = { configured: true, unlocked: false }, offen = { configured: true, unlocked: true };
  { const s = await auf(offen); ok('Selbst-Riegel: das Antworten ist an', s.an.ok, JSON.stringify(s.an));
    const a = await s.fragen('q-offen-1'); ok('Entsperrt: die App antwortet mit dem Treffer', a.length === 1 && /Geheime Ruderliste/.test(a[0]), a.join());
    ok('Die Antwort trägt keinen Text aus der Datei', !/der Riege/.test(a.join()), a.join());
    await s.setzen(zu); const b = await s.fragen('q-zu-1'); ok('Danach gesperrt: es geht gar keine Antwort hinaus, auch keine leere', b.length === 0, b.join());
    await s.setzen('fehler'); ok('Stand nicht lesbar: gilt als gesperrt', (await s.fragen('q-fehler')).length === 0);
    await s.setzen(offen); const d = await s.fragen('q-offen-2'); ok('Wieder entsperrt: die nächste Frage wird beantwortet, ohne Aus und An', d.length === 1 && /Geheime Ruderliste/.test(d[0]), d.join()); ok('Keine Seitenfehler', !s.fehler.length, s.fehler.join()); await s.zu(); }
  { const s = await auf(zu); ok('Antworten bei gesperrter Ablage eingeschaltet: es geht nichts hinaus', s.an.ok && (await s.fragen('q-zu-2')).length === 0); await s.zu(); }
  { const s = await auf({ configured: false }); ok('Kein verschlüsselter Speicherort eingerichtet: Antworten wie bisher', /Geheime Ruderliste/.test((await s.fragen('q-ohne')).join())); await s.zu(); }
  { const s = await auf(null); ok('Browser ohne Ablage: Antworten wie bisher', /Geheime Ruderliste/.test((await s.fragen('q-web')).join())); await s.zu(); }
} finally { await browser.close(); server.close(); }
console.log(`Netz bei gesperrter Ablage: ${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
