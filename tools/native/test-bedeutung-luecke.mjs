// Bedeutungssuche, wenn das Modell nicht liefert (Fund im Rezeptbuch, 26.12.2026; Modul 03 und die App-Brücke sind gestellt, Unterlagen
// erfunden): Gescheiterte Einträge werden genannt, „Bedeutung“ aus und wieder an versucht es neu, eine stumme Frage endet mit einer Meldung,
// und die Worttreffer bleiben stehen. WWW=<Ordner> für die Gegenprobe.
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { resolve, extname, sep } from 'node:path'; import { chromium } from 'playwright-core';
const root = resolve(process.env.WWW || 'www'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
let gut = 0, rot = 0; const ok = (n, w, x) => { if (w) { gut++; console.log('✓ ' + n); } else { rot++; console.log('✗ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const server = createServer(async (q, r) => { const p = resolve(root, '.' + new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')); if (!p.startsWith(root + sep)) return r.writeHead(403).end(); try { const d = await readFile(p); r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d); } catch { r.writeHead(404).end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM, args: ['--no-sandbox'] });
const modul = `(()=>{const v=()=>{const a=new Float32Array(384);a[0]=1;return a;},nie=()=>new Promise(()=>{});
  const p=async()=>{G.passagen++;if(G.passage==='nie')return nie();if(G.passage==='wirft')throw Error('gestellt');return v();};
  window.SbkimEmbedding={r:false,async init(){this.r=true;},isReady(){return this.r;},getModelSource(){return 'local';},
  async embedPassageBatch(t){if(G.passage!=='gut')return p();G.passagen+=t.length;return t.map(v);},embedPassage:p,
  async embedQuery(){if(G.frage==='nie')return nie();if(G.frage==='wirft')throw Error('gestellt');return v();}};})();`;
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 860 } }), fehler = []; page.setDefaultTimeout(9000); page.on('pageerror', (e) => fehler.push(e.message));
  await page.route('**/*', (r) => { const u = r.request().url(); if (u.includes('/modules/03_embedding.js')) return r.fulfill({ contentType: 'text/javascript', body: modul }); return u.startsWith(url) || /^(blob|data):/.test(u) ? r.continue() : r.abort(); });
  await page.addInitScript(() => { try { localStorage.setItem('pb_lang', 'de'); } catch {} window.G = { passage: 'wirft', frage: 'nie', passagen: 0 }; window.PB_BED_FRIST = { frage: 1100, stapel: 700 };
    const s = () => ({ installed: true, running: false, present: 1, total: 1, crashes: 0 }); window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { ProSemantic: { getState: async () => s(), markLoading: async () => s(), markLoaded: async () => s(), clearCrash: async () => s(), addListener: () => ({ remove() {} }) } } }; });
  await page.goto(url); await page.waitForFunction(() => typeof db !== 'undefined' && db && window.PBWorkspace && window.PBSemantic);
  await page.evaluate(async () => { for (let i = 0; i < 5; i++) { const n = `Erfundenes Blatt ${i}.txt`, text = i ? 'Erfundener Text Nummer ' + i : 'Erfundene Rechnung vom Klempner', toks = tokens(n + ' ' + text), r = { hash: 'h' + i, name: n, path: n, type: 'text/plain', ext: 'txt', date: Date.UTC(2026, 11, 1), size: 10, snippet: text, summary: '', vector: buildVector(toks), tf: termFreq(toks), nameTokens: tokens(n), category: 'x', dupes: [], tags: [] }; CATALOG.push(r); await idbPut('catalog', r); } rebuildIndex?.(); PBWorkspace.navigate('search'); });
  const schild = () => page.evaluate(() => document.getElementById('embFlag').textContent + document.getElementById('embInfo').textContent), kasten = () => page.evaluate(() => document.querySelector('#pb-semantic [data-s="text"]')?.textContent || ''), info = () => page.evaluate(() => document.getElementById('searchInfo').textContent), treffer = () => page.evaluate(() => document.querySelector('#results').textContent), taste = page.locator('#mode [data-m="mean"]');
  const ruhig = () => page.waitForFunction(() => EMBED.ready && !EMBED.backfilling && !EMBED.loading);
  await page.locator('#q').fill('Klempner'); await ruhig(); await page.waitForTimeout(450);

  ok('Alle Einträge gescheitert: das Schild sagt „0 von 5“ statt „aktiv“', /0 von 5/.test(await schild()) && !/^aktiv/.test(await schild()), await schild());
  ok('Der Kasten in den Einstellungen sagt dasselbe', /0 von 5/.test(await kasten()), await kasten());
  ok('Die Trefferzeile nennt es auch', /bisher 0 von 5/.test(await info()), await info());
  ok('Solange die Bedeutung nicht antwortet, stehen die Worttreffer da', /Blatt 0/.test(await treffer()), await treffer());
  await page.waitForTimeout(1300); const nach = await info(), punkte = await page.evaluate(() => /Suche nach Bedeutung/.test(document.querySelector('#nativeActivity,.pb-activity,[data-activity]')?.textContent || document.body.innerText));
  ok('Eine stumme Frage endet mit einer Meldung, die Punkte gehen weg', /Bedeutung antwortet nicht/.test(nach) && !punkte, [nach, punkte]);
  ok('Die Worttreffer bleiben danach stehen', /Blatt 0/.test(await treffer()));

  const vorher = await page.evaluate(() => { G.passage = 'gut'; G.frage = 'gut'; return G.passagen; }); await taste.click(); await taste.click(); await page.waitForTimeout(300); await ruhig();
  ok('„Bedeutung“ aus und wieder an liest neu', await page.evaluate((v) => G.passagen > v && CATALOG.every((r) => r.evec), vorher), await page.evaluate(() => G.passagen));
  await page.waitForTimeout(400); ok('Danach ist sie aktiv, ohne „von“, und die Frage zählt nach Bedeutung', /^aktiv/.test(await schild()) && !/ von /.test(await schild()) && !/bisher/.test(await info()) && !/antwortet nicht/.test(await info()) && await page.evaluate(() => document.getElementById('searchInfo').dataset.pbMode) === 'mean', [await schild(), await info()]);

  // Ein Teil scheitert, und ein Lesen, das nie antwortet, endet auch
  await page.evaluate(() => { G.passage = 'nie'; for (const h of ['h1', 'h2']) CATALOG.find((r) => r.hash === h).evec = null; }); await taste.click(); await taste.click(); await page.waitForTimeout(1300);
  ok('Antwortet das Modell beim Lesen nie, endet auch das: „3 von 5“', /3 von 5/.test(await schild()) && await page.evaluate(() => !EMBED.backfilling), [await schild(), await page.evaluate(() => EMBED.backfilling)]);
  await page.evaluate(() => { G.passage = 'gut'; }); await taste.click(); await taste.click(); await page.waitForTimeout(400); ok('Und der nächste Versuch holt den Rest', await page.evaluate(() => CATALOG.every((r) => r.evec)) && /^aktiv/.test(await schild()), await schild());
  // Voller Speicher: gelesen ist gelesen, aber ehrlich gesagt, dass es den Neustart nicht übersteht; danach wieder gut
  await page.evaluate(async () => { G.frage = 'gut'; const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { this.transaction.abort(); }; CATALOG[1].evec = null; await embedBackfill(); IDBObjectStore.prototype.put = put; });
  ok('Voller Speicher: Schild und Kasten sagen, dass es nicht gespeichert ist, statt „aktiv“', /nicht gespeichert: 1/.test(await schild()) && !/^aktiv/.test(await schild()) && /nicht gespeichert: 1/.test(await kasten()), [await schild(), await kasten()]);
  await page.evaluate(async () => { CATALOG[1].evec = null; await embedBackfill(); }); ok('Ist wieder Platz, ist sie aktiv', /^aktiv/.test(await schild()), await schild());
  // Modell-Stand und Länge am Wert (1.0.83): nur, was wirklich passt, gilt nach dem Neustart als gelesen; alte Werte ohne Angabe bleiben
  const vor = await page.evaluate(async () => { const [a, b, c, d, e] = CATALOG, gut = Array(384).fill(0.05), set = (r, evec, evecModell) => idbPut('catalog', Object.assign({ ...r, evec }, evecModell === undefined ? { evecModell: undefined } : { evecModell })); const m = a.evecModell; await set(a, gut); await set(b, [1, 2, 3], m); await set(c, gut, 'Anderes/modell'); await set(d, gut.map((x, i) => i ? x : NaN), m); return m; });
  await page.goto(url); await page.waitForFunction(() => typeof db !== 'undefined' && db && CATALOG.length === 5); const da = await page.evaluate(() => ['h0', 'h1', 'h2', 'h3', 'h4'].map((h) => !!CATALOG.find((r) => r.hash === h).evec));
  ok('Neustart: falsche Länge, anderes Modell und kaputte Zahlen gelten nicht als gelesen, alte Werte ohne Angabe schon', vor === 'Xenova/multilingual-e5-small' && da.join() === 'true,false,false,false,true', [vor, da]);
  const [datei] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => fullExport())]), exp = JSON.parse(await readFile(await datei.path(), 'utf8'));
  ok('„Vollständig sichern“ enthält keine Bedeutungswerte, und daneben steht, dass die Datei nicht verschlüsselt ist', exp.catalog.length === 5 && exp.catalog.every((r) => !('evec' in r) && !('evecModell' in r)) && /nicht verschlüsselt/.test(await page.evaluate(() => { PBWorkspace.navigate('settings'); const p = document.getElementById('vollOffen'); return p.closest('[data-pb-help-body]') ? '' : p.textContent; })), Object.keys(exp.catalog[0]));
  await page.evaluate(() => { PBWorkspace.navigate('search'); G.passage = 'gut'; G.frage = 'gut'; }); await page.locator('#q').fill('Klempner'); await page.waitForFunction(() => EMBED.ready && !EMBED.backfilling && CATALOG.every((r) => r.evec), null, { timeout: 5000 }).catch(() => {}); ok('Danach sind genau die drei neu gerechnet, mit Angabe des Modells', await page.evaluate(async () => (await idbGetAll('catalog')).filter((r) => r.evecModell && r.evec?.length === 384).length) === 4, await page.evaluate(() => G.passagen));
  await page.evaluate(() => { G.frage = 'wirft'; }); await page.locator('#q').fill('Klempner Rechnung'); await page.waitForTimeout(500); ok('Wirft die Frage, steht es gleich da, mit Worttreffern', /Bedeutung antwortet nicht/.test(await info()) && /Blatt 0/.test(await treffer()), await info());
  // Später Antwortendes gilt noch; Englisch
  await page.evaluate(() => { G.frage = 'nie'; const e = SbkimEmbedding; e.embedQuery = () => new Promise((r) => setTimeout(() => { const a = new Float32Array(384); a[0] = 1; r(a); }, 2000)); }); await page.locator('#q').fill('Klempner spät'); await page.waitForTimeout(1450); const zwischen = await info(); await page.waitForTimeout(900);
  ok('Kommt die Antwort doch noch, ersetzt sie die Meldung', /antwortet nicht/.test(zwischen) && !/antwortet nicht/.test(await info()) && await page.evaluate(() => document.getElementById('searchInfo').dataset.pbMode) === 'mean', [zwischen, await info()]);
  ok('Vier Sprachen haben eigene Sätze', await page.evaluate(() => { const alt = document.documentElement.lang, s = new Set(); for (const l of ['de', 'en', 'ru', 'pl']) { document.documentElement.lang = l; s.add(sw('bedStumm')); s.add(sw('infoTeil', { n: 1, m: 2 })); s.add(sw('infoVoll', { k: 1 })); } document.documentElement.lang = alt; return s.size === 12; }).catch((e) => e.message) === true);
  ok('Keine Seitenfehler', !fehler.length, fehler);
} catch (e) { rot++; console.log('✗ Probe brach ab → ' + String(e?.message || e).split('\n')[0]); } finally { await browser.close(); server.close(); }
console.log(`Bedeutung, Lücken: ${gut} gut, ${rot} ROT`); if (rot) process.exitCode = 1;
