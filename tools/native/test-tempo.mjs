// Probe Tempo mit vielen Unterlagen (1.0.80, Klaus 24.12.2026 über HS-WPP): 600 erfundene Unterlagen, 557 davon über den Pro-Tresor geholt,
// in der gebauten App bei gedrosselter Rechenleistung (DROSSEL, ab Werk 5-fach). Gemessen wird in der Seite selbst: Zeit bis zum sichtbaren
// Ergebnis und der längste Block (Long Task), in dem nichts reagiert. Tresor, Originale und Bedeutungs-Modell sind gestellt; das Modell
// antwortet nach MODELL_MS. MESSEN=1 zeigt nur Zahlen (für vorher/nachher), GEGEN=1 GRÜN/ROT je Zeile. Kein Gerät, kein Netz.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www'), DROSSEL = Number(process.env.DROSSEL || 5), MENGE = Number(process.env.MENGE || 600), TRESOR = Math.round(MENGE * 557 / 600), MODELL_MS = 150;
let n = 0, rot = 0;
const ok = (name, wert, info) => {
  if (process.env.MESSEN) return; n++;
  if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? '').slice(0, 300))); if (!wert) rot++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 500) : '')); console.log('✓ ' + name);
};
const digest = (x) => createHash('sha256').update(x).digest('hex');
// Erfundene Briefe mit eigenem Wortschatz, immer gleich (kleiner Zufallsgeber mit festem Anfang)
let z = 42; const zufall = (m) => (z = (z * 1103515245 + 12345) % 2147483648) % m;
const SILBEN = 'bra kel tur mo sin da fel ro gan li sta pe wun dor hak ne'.split(' '), WORT = Array.from({ length: 1800 }, () => Array.from({ length: 2 + zufall(3) }, () => SILBEN[zufall(16)]).join(''));
const ART = ['Rechnung', 'Bescheid', 'Vertrag', 'Mahnung', 'Kontoauszug', 'Brief'], ABS = ['Stadtwerke Beispielstadt', 'Beispielkasse', 'Musterversicherung', 'Schule am Testweg', 'Autohaus Probe', 'Finanzamt Beispielort'], BER = ['Wohnen', 'Gesundheit', 'Versicherung', 'Schule', 'Auto', 'Steuer'];
const unterlagen = Array.from({ length: MENGE }, (_, i) => {
  const text = `${ABS[i % 6]}\n${ART[i % 5]} Nummer ${10000 + i}\nSehr geehrte Damen und Herren,\n` + Array.from({ length: 330 }, () => WORT[zufall(1800)]).join(' ') + `\nKennwort${i}x\nMit freundlichen Grüßen`;
  const bytes = Buffer.from(`Erfundene Datei ${i}\n${text}`);
  return { i, name: `${ART[i % 5]}-${i}.txt`, bytes, sha: digest(bytes), text, art: ART[i % 5], abs: ABS[i % 6], ber: BER[i % 6], datum: `20${20 + i % 6}-${String(1 + i % 12).padStart(2, '0')}-${String(1 + i % 28).padStart(2, '0')}` };
});
const BEZUG = 'organizer-tempo', tresor = unterlagen.slice(0, TRESOR), selbst = unterlagen.slice(TRESOR);
const index = Buffer.from(JSON.stringify({ format: 'datei-organizer-index', fassung: 1, erstellt: '2026-12-24T10:00:00.000Z', app: 'Datei-Organizer', lernregeln: [], verlauf: [],
  dateien: tresor.map((d) => ({ pfad: `Ordner/${d.name}`, name: d.name, sha256: d.sha, schriftstueck: d.art, absender: d.abs, datum: d.datum, kategorie: d.ber, text: d.text })) }));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d);
});
// PROFIL=<Ordner>: gefüllten Bestand dort ablegen und beim nächsten Mal wiederverwenden (nur zum Entwickeln; fester Port, sonst anderer Speicher).
const PROFIL = process.env.PROFIL, GEFUELLT = PROFIL && existsSync(PROFIL + '/voll');
await new Promise((r) => server.listen(PROFIL ? 48123 : 0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`, incoming = new Map(), saved = new Map();
const add = (id, name, bytes, sha, mime) => incoming.set(id, { bytes, entryId: id, vertrag: { vertrag: 'familienakte-uebergabe/1', id, quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'organizer:' + sha.slice(0, 32), name, mime, groesse: bytes.length, sha256: sha, bezug: BEZUG } });
for (const d of tresor) add('d' + d.i, d.name, d.bytes, d.sha, 'text/plain'); add('index', 'organizer-index.json', index, digest(index), 'application/json');

const wahl = { executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'], viewport: { width: 1280, height: 800 } };
const browser = PROFIL ? await chromium.launchPersistentContext(PROFIL + '/browser', wahl) : await chromium.launch(wahl);
if (GEFUELLT) { incoming.clear(); for (const d of unterlagen) saved.set(d.sha, { meta: { hash: d.sha, size: d.bytes.length, name: d.name, type: 'text/plain' }, bytes: d.bytes }); }
const zeiten = {};
try {
  const page = await browser.newPage(PROFIL ? undefined : { viewport: { width: 1280, height: 800 } }), fehler = []; page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => fehler.push(e.message)); page.on('dialog', (d) => d.accept());
  await page.route('**/*', (r) => (r.request().url().startsWith(url) || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.exposeFunction('proFixture', async (method, args = {}) => {
    if (method === 'state') return { configured: true, unlocked: true, location: 'device', reachable: true };
    if (method === 'tresorZustand') return { uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, kennung: 'vault-tempo', ordner: 'Erfundener Pro-Tresor', eingezogen: false };
    if (method === 'attachments') return { items: [] };
    if (method === 'catalogInfo') return { exists: false };
    if (method.startsWith('catalog')) return method === 'catalogBegin' ? { ticket: 't' } : {};
    if (args.aktion === 'eingang') return { items: [...incoming.values()].map(({ bytes, ...rest }) => rest) };
    const item = incoming.get(args.entryId), m = item.vertrag;
    if (args.aktion === 'lesen') { saved.set(m.sha256, { meta: { hash: m.sha256, size: m.groesse, name: m.name, type: m.mime }, bytes: item.bytes }); return { entryId: item.entryId, originalHash: m.sha256, vertrag: m }; }
    if (args.aktion === 'quittieren') { incoming.delete(args.entryId); return { stand: 'im-eingang' }; }
    throw Error('Unknown ProVault ' + method);
  });
  const pending = new Map();
  await page.exposeFunction('filesFixture', async (method, args = {}) => {
    if (method === 'listOriginals') return { items: [...saved.keys()] };
    if (method === 'beginImport') { if (saved.has(args.hash)) return { stored: true }; const ticket = 't' + pending.size; pending.set(ticket, { meta: args, parts: [] }); return { ticket }; }
    if (method === 'appendImport') { pending.get(args.ticket).parts.push(Buffer.from(args.data, 'base64')); return {}; }
    if (method === 'finishImport') { const it = pending.get(args.ticket); saved.set(it.meta.hash, { meta: it.meta, bytes: Buffer.concat(it.parts) }); return {}; }
    if (method === 'originalInfo') return saved.get(args.hash)?.meta || { missing: true };
    if (method === 'readOriginal') return { data: Buffer.from(saved.get(args.hash).bytes.subarray(args.offset, args.offset + 262144)).toString('base64') };
    return {};
  });
  await page.addInitScript((MODELL_MS) => {
    delete window.showDirectoryPicker; try { localStorage.setItem('pb_lang', 'de'); } catch {}
    const vault = ['state', 'attachments', 'catalogBegin', 'catalogAppend', 'catalogFinish', 'catalogAbort', 'catalogInfo', 'catalogRead', 'tresorZustand', 'tresorEinziehen', 'tresorSperren', 'tresorUebergabe'];
    window.Capacitor = { Plugins: { ProVault: Object.fromEntries(vault.map((m) => [m, (a) => proFixture(m, a)])), ProFiles: Object.fromEntries(['listOriginals', 'beginImport', 'appendImport', 'finishImport', 'abortImport', 'originalInfo', 'readOriginal'].map((m) => [m, (a) => filesFixture(m, a)])) } };
    // Gestelltes Bedeutungs-Modell: immer gleicher Vektor zum gleichen Text, Antwort nach MODELL_MS; zählt mit.
    const vek = (t) => { let h = 7; for (const c of String(t).slice(0, 400)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const v = new Float32Array(384); let s = 0; for (let i = 0; i < 384; i++) { h = (h * 1103515245 + 12345) >>> 0; v[i] = (h % 2000) / 1000 - 1; s += v[i] * v[i]; } s = Math.sqrt(s); return v.map((x) => x / s); };
    window.modell = { fragen: 0, texte: 0 };
    window.__CB_EMBED_STUB__ = { embedQuery: async (q) => { modell.fragen++; await new Promise((r) => setTimeout(r, MODELL_MS)); return vek(q); }, embedPassage: async (t) => { modell.texte++; return vek(t); }, embedPassageBatch: async (l) => { modell.texte += l.length; await new Promise((r) => setTimeout(r, 20)); return l.map(vek); }, isReady: () => true };
    window.GRENZE = 60000; window.bloecke = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) bloecke.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
    const ruhe = async (ms) => { let zuletzt = performance.now(), k = bloecke.length; const ende = performance.now() + 15000; while (performance.now() - zuletzt < ms && performance.now() < ende) { await new Promise((r) => setTimeout(r, 50)); if (bloecke.length !== k) { k = bloecke.length; zuletzt = performance.now(); } } };
    /** Tut etwas und misst: sichtbar = bis fertig() gilt und gezeichnet ist; block = längster Block bis zur Ruhe; arbeit = Summe der Blöcke. */
    window.messen = async (tun, fertig = () => true) => {
      await ruhe(400); const t0 = performance.now(), k = bloecke.length; await tun();
      while (!fertig()) { if (performance.now() - t0 > (window.GRENZE || 60000)) return { sichtbar: Infinity }; await new Promise((r) => setTimeout(r, 10)); }
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); const sichtbar = Math.round(performance.now() - t0);
      await ruhe(500); const neu = bloecke.slice(k).map((x) => x[1]); return { sichtbar, block: Math.max(0, ...neu), arbeit: neu.reduce((a, b) => a + b, 0) };
    };
  }, MODELL_MS);
  const cdp = await page.context().newCDPSession(page), drossel = (r) => cdp.send('Emulation.setCPUThrottlingRate', { rate: r });
  const bereit = () => page.waitForFunction(() => window.PBProVerbund && window.PBSortierkern && typeof db !== 'undefined' && db && window.PBOriginals);
  const mess = async (name, tun, fertig, arg) => { const r = await page.evaluate(`messen(${tun}, ${fertig || '()=>true'})`); zeiten[name] = r; console.log(`· ${name}: sichtbar ${r.sichtbar} ms, längster Block ${r.block} ms, Arbeit ${r.arbeit} ms`); return r; };
  await page.goto(url); await bereit(); await drossel(process.env.MESSEN && process.env.ALT ? 1 : DROSSEL);

  let t0 = 0;
  if (GEFUELLT) await page.evaluate(async () => { for (const r of CATALOG.filter((x) => x.name === 'Nachzuegler.txt')) await idbDelete('catalog', r.hash); });
  if (!GEFUELLT) {
  // 1. Holen aus dem Pro-Tresor (557) und 43 selbst hinzugefügte
  t0 = Date.now(); const hol = await page.evaluate(async () => { const k = bloecke.length; const r = await PBProVerbund.receive(); return { r, bloecke: bloecke.slice(k).map((x) => x[1]) }; });
  zeiten.holen = { ms: Date.now() - t0, block: Math.max(0, ...hol.bloecke), ueber200: hol.bloecke.filter((x) => x > 200).length };
  console.log(`· Holen von ${hol.r.imported} aus dem Pro-Tresor: ${Math.round(zeiten.holen.ms / 1000)} s, längster Block ${zeiten.holen.block} ms, ${zeiten.holen.ueber200} Blöcke über 200 ms`);
  await page.evaluate((l) => signBatch(l.map(([name, t]) => ({ file: new File([t], name, { type: 'text/plain' }), path: name, dirId: null }))), selbst.map((d) => [d.name, d.bytes.toString()]));
  await page.evaluate(async () => { await PBSortierkern.nachordnen(); await initEmbedding(); });
  // MESSEN am alten Stand: dort bleiben Einträge ohne Bedeutungswert, die während des Rechnens dazukamen; für den Vergleich nachhelfen.
  if (process.env.MESSEN) await page.evaluate(async () => { while (CATALOG.some((r) => !r.evec)) { await embedBackfill(); await new Promise((r) => setTimeout(r, 200)); } });
  const voll = await page.waitForFunction((m) => CATALOG.length === m && CATALOG.every((r) => r.kern && r.evec), MENGE, { timeout: 90000 }).then(() => true, () => false);
  ok('Nach dem Holen ist jede Unterlage eingeordnet und hat ihren Bedeutungswert, auch was während des Rechnens dazukam', voll, await page.evaluate(() => [CATALOG.length, CATALOG.filter((r) => !r.kern).length, CATALOG.filter((r) => !r.evec).length]));
  await page.evaluate(async () => { for (let i = 0; i < 20 && CATALOG.some((r) => !r.evec); i++) { await embedBackfill(); await new Promise((r) => setTimeout(r, 200)); } });

  if (PROFIL) writeFileSync(PROFIL + '/voll', '');
  }
  await drossel(DROSSEL);
  // 2. Start mit vollem Bestand
  await page.reload(); t0 = Date.now(); await page.waitForFunction((m) => typeof CATALOG !== 'undefined' && CATALOG.length >= m, MENGE);
  const start = await page.evaluate(async () => { let k = -1, seit = performance.now(); while (performance.now() - seit < 1500 && performance.now() < 45000) { await new Promise((r) => setTimeout(r, 100)); if (bloecke.length !== k) { k = bloecke.length; seit = performance.now(); } } const l = bloecke.map((x) => x[1]); return { ruhigNach: Math.round(performance.now() - 1500), block: Math.max(...l), arbeit: l.reduce((a, b) => a + b, 0) }; });
  zeiten.start = start; console.log(`· Start mit ${MENGE}: ruhig nach ${start.ruhigNach} ms, längster Block ${start.block} ms, Arbeit ${start.arbeit} ms`);

  // 3. Bedienung
  await mess('Explorer öffnen', `()=>document.querySelector('.main-pages [data-tab="explorer"]').click()`, `()=>document.querySelector('#panel-explorer').classList.contains('on')&&document.querySelectorAll('#explorerFiles .explorer-row').length>5`);
  await mess('Tipp auf Stift eines Eintrags', `()=>document.querySelectorAll('#explorerFiles [data-at="stift"]')[3].click()`, `()=>!!document.querySelector('.at-stift')`);
  await mess('Speichern am Stift', `()=>{const f=document.querySelector('.at-stift');f.elements.titel.value='Mein neuer Titel';f.elements.notiz.value='Erfundene Notiz';f.requestSubmit();}`, `()=>!document.querySelector('.at-stift')&&[...document.querySelectorAll('#explorerFiles .at-name')].some(x=>x.textContent==='Mein neuer Titel')`);
  for (const [i, w] of ['Kenn', 'Kennw', 'Kennwort17x'].entries()) await mess(`Explorer-Suche ${i + 1}. Eingabe`, `()=>{const q=document.getElementById('explorerFilter');q.value=${JSON.stringify(w)};q.dispatchEvent(new Event('input',{bubbles:true}));}`, w.endsWith('x') ? `()=>document.querySelectorAll('#explorerFiles .explorer-row').length>0&&document.querySelectorAll('#explorerFiles .explorer-row').length<40` : null);
  await page.evaluate(() => { const q = document.getElementById('explorerFilter'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); });
  await mess('Übersicht öffnen', `()=>document.querySelector('.main-pages [data-tab]').click()`);
  await mess('Suche öffnen', `()=>PBWorkspace.navigate('search')`, `()=>document.querySelector('#panel-search').classList.contains('on')`);
  const tipp = (w) => `()=>{const q=document.getElementById('q');q.value=${JSON.stringify(w)};q.dispatchEvent(new Event('input',{bubbles:true}));}`;
  await page.evaluate(() => { if (MODE === 'mean') document.querySelector('#mode button[data-m="mean"]').click(); });
  for (const w of ['R', 'Re', 'Rec', 'Rechnung-5']) await mess(`Wortsuche „${w}“`, tipp(w), `()=>document.querySelectorAll('#results .card').length>0`);
  await page.evaluate(async () => { if (MODE !== 'mean') document.querySelector('#mode button[data-m="mean"]').click(); await initEmbedding(); });
  await mess('Bedeutungssuche, erste Frage', tipp('Rechnung der Stadtwerke'), `()=>document.querySelector('#searchInfo').dataset.pbMode==='mean'&&document.querySelectorAll('#results .card').length>0`);
  await page.evaluate(() => { const q = document.getElementById('q'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); });
  const vorher = await page.evaluate(() => ({ ...modell }));
  await mess('Bedeutungssuche, gleiche Frage', tipp('Rechnung der Stadtwerke'), `()=>document.querySelector('#searchInfo').dataset.pbMode==='mean'&&document.querySelectorAll('#results .card').length>0`);
  zeiten.modell = { vorher, nachher: await page.evaluate(() => ({ ...modell })) };
  await mess('Schlagwort anfügen', `async()=>{const r=CATALOG.find(x=>x.hash===document.querySelector('#results .card').dataset.hash);window.PBTextPrompt={ask:async()=>'Merkzeichen'+Date.now()};document.querySelector('#results .card [data-tagadd]').click();}`, `()=>document.querySelector('#results').textContent.includes('Merkzeichen')`);
  await mess('Neuer Eintrag', `()=>signBatch([{file:new File(['Erfundener Nachzügler Kennwort'],'Nachzuegler.txt',{type:'text/plain'}),path:'Nachzuegler.txt',dirId:null}])`, `()=>CATALOG.some(r=>r.name==='Nachzuegler.txt')`);

  // 4. Zusicherungen. Zeiten sind Obergrenzen des Auftrags (Tipp unter 1 s, gleiche Frage unter 1 s); Blöcke hängen am Rechner, darum
  //    BLOCK_MS (ab Werk 600: gewollt sind 200, das erste Öffnen einer Seite braucht hier einmal mehr) – die Ursachen selbst werden unten gezählt, das gilt auf jedem Rechner gleich.
  const BLOCK = Number(process.env.BLOCK_MS || 600), bedient = Object.entries(zeiten).filter(([k, v]) => v && v.sichtbar !== undefined && k !== 'Neuer Eintrag');
  ok('Jeder Tipp zeigt sein Ergebnis unter 1 s', bedient.every(([, v]) => v.sichtbar < 1000), bedient.filter(([, v]) => v.sichtbar >= 1000));
  ok(`Kein Block über ${BLOCK} ms beim Bedienen`, bedient.every(([, v]) => v.block <= BLOCK), bedient.filter(([, v]) => v.block > BLOCK));
  ok('Dieselbe Frage ein zweites Mal: unter 1 s, das Modell rechnet nicht noch einmal', zeiten['Bedeutungssuche, gleiche Frage'].sichtbar < 1000 && zeiten.modell.vorher.fragen === zeiten.modell.nachher.fragen && zeiten.modell.vorher.texte === zeiten.modell.nachher.texte, zeiten.modell);
  // Nichts geht beim Schließen verloren: Titel, Schlagwort und Nachzügler stehen nach dem Neuladen da, auch der Bedeutungswert.
  await page.waitForFunction(() => CATALOG.every((r) => r.evec));
  // Gespeichert, nicht nur im Speicher: nach dem Öffnen rechnete die App Fehlendes sonst still nach.
  const ungespeichert = await page.evaluate(async () => (await idbGetAll('catalog')).filter((r) => !r.evec).length);
  await page.reload(); await page.waitForFunction((m) => typeof CATALOG !== 'undefined' && CATALOG.length > m, MENGE);
  const da = await page.evaluate(() => ({ titel: CATALOG.some((r) => r.titel === 'Mein neuer Titel' && r.notiz === 'Erfundene Notiz'), wort: CATALOG.some((r) => (r.tags || []).some((x) => String(x).startsWith('Merkzeichen'))), neu: CATALOG.find((r) => r.name === 'Nachzuegler.txt')?.evec?.length, ohne: CATALOG.filter((r) => !r.evec).length }));
  ok('Nach dem Schließen ist alles da: Titel, Notiz, Schlagwort, neuer Eintrag mit Bedeutungswert', da.titel && da.wort && da.neu === 384 && da.ohne === 0 && ungespeichert === 0, { ...da, ungespeichert });

  // 5. Ursachen, unabhängig vom Rechner gezählt
  await drossel(1); await page.evaluate(() => PBWorkspace.navigate('search')); await page.waitForTimeout(1200);
  const zaehl = await page.evaluate(async () => {
    const warte = (ms) => new Promise((r) => setTimeout(r, ms)), zeilen = () => document.querySelectorAll('#explorerFiles .explorer-row').length;
    // Verdeckter Explorer baut nichts
    let gebaut = 0; const o = new MutationObserver((l) => { for (const m of l) gebaut += m.addedNodes.length; }); o.observe(document.getElementById('explorerFiles'), { childList: true });
    refreshAll(); PBWorkspace.refresh(); window.dispatchEvent(new Event('pb-originals-change')); await warte(400); const verdeckt = gebaut;
    PBWorkspace.navigate('explorer'); await warte(600); const erst = zeilen(), alle = CATALOG.length, knopf = document.querySelector('.explorer-mehr button')?.textContent || '';
    const f = document.getElementById('explorerFilter'); f.value = 'Rechnung'; f.dispatchEvent(new Event('input', { bubbles: true })); await warte(500); const gefiltert = zeilen();
    let schritte = 0; while (document.querySelector('.explorer-mehr button') && schritte++ < 60) { document.querySelector('.explorer-mehr button').click(); await warte(20); }
    const ende = zeilen(), doppelt = ende - new Set([...document.querySelectorAll('#explorerFiles .explorer-row')].map((x) => x.dataset.hash)).size;
    PBWorkspace.refresh(); await warte(200); const behalten = zeilen(); f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); await warte(300);
    // Ein Eintrag weit unten: der Stift öffnet ihn trotzdem
    const letzte = CATALOG.find((r) => r.name === 'Vertrag-2.txt') || CATALOG[2]; PBArbeitstisch.oeffnen(letzte.hash); await warte(200); const stift = document.querySelector('.at-stift')?.closest('.explorer-row')?.dataset.hash === letzte.hash;
    PBWorkspace.refresh(); await warte(200); const bleibt = !!document.querySelector('.at-stift'); PBArbeitstisch.oeffnen(letzte.hash);
    PBWorkspace.navigate('search'); if (MODE === 'mean') document.querySelector('#mode button[data-m="mean"]').click();
    const q = document.getElementById('q'); q.value = 'Rechnung'; q.dispatchEvent(new Event('input', { bubbles: true })); await warte(900); const karten = document.querySelectorAll('#results .card').length;
    schritte = 0; while (document.querySelector('.liste-mehr button') && schritte++ < 90) { document.querySelector('.liste-mehr button').click(); await warte(10); }
    const alleKarten = document.querySelectorAll('#results .card').length, treffer = Number(document.querySelector('#searchInfo b').textContent); o.disconnect();
    return { verdeckt, erst, alle, knopf, gefiltert, ende, doppelt, behalten, stift, bleibt, karten, alleKarten, treffer };
  });
  const rechnungen = await page.evaluate(() => CATALOG.length) && unterlagen.filter((d) => d.art === 'Rechnung').length;
  ok('Der Explorer rechnet nicht, solange man ihn nicht sieht', zaehl.verdeckt === 0, zaehl);
  ok('Es entstehen nur die Zeilen, die man braucht, der Rest beim Blättern', zaehl.erst >= 14 && zaehl.erst <= 120 && /Weitere anzeigen \(\d+\)/.test(zaehl.knopf) && zaehl.karten >= 8 && zaehl.karten <= 40, zaehl);
  ok('Beim Blättern kommt jede Unterlage genau einmal', zaehl.ende >= rechnungen && zaehl.doppelt === 0 && zaehl.alleKarten === zaehl.treffer && zaehl.treffer >= rechnungen, { ...zaehl, rechnungen });
  ok('Neuzeichnen behält, wie weit geblättert war', zaehl.behalten === zaehl.ende, zaehl);
  ok('Der Stift öffnet auch eine Unterlage weit unten und bleibt beim Neuzeichnen offen', zaehl.stift && zaehl.bleibt, zaehl);
  // Kommt etwas dazu, während das Modell noch rechnet, bekommt es trotzdem seinen Bedeutungswert.
  const nachzug = await page.evaluate(async () => { const zwei = CATALOG.slice(0, 2); zwei[0].evec = null; const p = embedBackfill(); zwei[1].evec = null; await embedBackfill(); await p; for (let i = 0; i < 40 && zwei.some((r) => !r.evec); i++) await new Promise((r) => setTimeout(r, 50)); return { alle: zwei.every((r) => r.evec), gleich: zwei.map((r) => !!r.evec) }; });
  ok('Was während des Rechnens dazukommt, bekommt auch einen Bedeutungswert', nachzug.alle, nachzug);

  // 6. Zeichen bei Arbeit über 0,3 s: Mauszeiger als Rad und drehendes Zeichen mit kurzem Text, auch beim Start
  const zeichenAn = () => page.evaluate(() => { const z = document.getElementById('pb-activity'), d = z?.querySelector('.pb-activity-dots'); return { zeiger: getComputedStyle(document.body).cursor, knopf: getComputedStyle(document.querySelector('.main-pages button')).cursor, da: !!z && !z.hidden && z.getClientRects().length > 0, text: z?.textContent || '', dreht: d ? getComputedStyle(d).animationName : '' }; });
  await page.evaluate(() => { window.__fertig = PBActivity.start({ label: 'Erfundene Arbeit …' }); }); const an = await zeichenAn(); await page.evaluate(() => __fertig.finish()); const aus = await zeichenAn();
  ok('Bei Arbeit: Mauszeiger als Rad (auch über Knöpfen) und drehendes Zeichen mit Text, danach beides weg', an.zeiger === 'progress' && an.knopf === 'progress' && an.da && /Erfundene Arbeit/.test(an.text) && an.dreht === 'pb-activity-turn' && aus.zeiger !== 'progress' && !aus.da, { an, aus });
  // Start: das Lesen des Katalogs künstlich verlängert
  await page.addInitScript(() => { const echt = IDBObjectStore.prototype.getAll; let einmal = true; IDBObjectStore.prototype.getAll = function (...a) { const r = echt.apply(this, a); if (this.name !== 'catalog' || !einmal) return r; einmal = false; const h = {}; const s = { set onsuccess(f) { r.onsuccess = () => { h.result = r.result; setTimeout(f, 3000); }; }, set onerror(f) { r.onerror = f; }, get result() { return r.result; }, get error() { return r.error; } }; return s; }; });
  await page.reload(); await page.waitForFunction(() => /Unterlagen werden geladen/.test(document.getElementById('pb-activity')?.textContent || ''), null, { timeout: 20000 }).catch(() => {}); const start2 = await zeichenAn();
  await page.waitForFunction((m) => CATALOG.length > m && document.getElementById('pb-activity')?.hidden !== false, MENGE); const danach = await zeichenAn();
  ok('Beim Start steht „Unterlagen werden geladen …“ mit Rad, danach nichts mehr', start2.da && start2.zeiger === 'progress' && !danach.da && danach.zeiger !== 'progress', { start2, danach });

  // 7. Fristen und Themen
  const F = await page.evaluate(async () => {
    const feld = (name, text) => PBSortierkern.felder({ name, path: name, snippet: text, type: 'application/pdf', size: text.length });
    const kopf = 'Stadtwerke Beispielstadt\n', o = {};
    o.ohneJahr = feld('a.pdf', kopf + 'Rechnung Nummer 5\nBitte zahlen Sie den Betrag von 20,00 Euro bis zum 15.03.\nVielen Dank').frist;
    o.briefjahr = feld('b.pdf', kopf + 'Beispielstadt, 01.03.2023\nRechnung Nummer 5\nBitte zahlen Sie den Betrag von 20,00 Euro bis zum 15.03.\nVielen Dank').frist;
    o.normal = feld('c.pdf', kopf + 'Rechnung\nzahlbar bis 15.03.2027').frist;
    const auszug = 'Kontoauszug 12/2026\nBeispielkasse\nBuchung Wert Betrag\nMiete fällig am 01.05.2027 bitte überweisen bis 05.05.2027\nAlter Kontostand 100,00 EUR\nNeuer Kontostand 90,00 EUR';
    const k = feld('Kontoauszug.pdf', auszug); o.auszugArt = k.art; o.auszug = k.frist;
    o.stapelAuszug = PBStapel._vorschlag(auszug, 'Kontoauszug.pdf').termine.length; o.stapelRechnung = PBStapel._vorschlag(kopf + 'Rechnung\nzahlbar bis 15.03.2099', 'r.pdf').termine.length;
    // schon gemerkte Frist an einem Kontoauszug geht beim nächsten Nachordnen weg, auch im Speicher
    const alt = CATALOG.find((r) => r.kern?.art === 'Kontoauszug'); alt.kern.frist = '2027-05-05'; await idbFelder(alt.hash, { kern: alt.kern }); await PBSortierkern.nachordnen(); o.alt = [alt.kern.frist, (await idbGet('catalog', alt.hash)).kern.frist];
    // Überschriften im Brief legen weder Kategorie noch Ordner an
    const vor = [PBExplorerTopics.views().length, new Set(CATALOG.map((r) => r.category)).size, CATALOG.filter((r) => r.eigeneKategorie).length];
    await signBatch([{ file: new File(['Stadtwerke Beispielstadt\n\nWichtige Hinweise\nBla\n\nIhre Vorteile\nBla\n\nSo erreichen Sie uns\nBla'], 'Ueberschriften.txt', { type: 'text/plain' }), path: 'Ueberschriften.txt', dirId: null }]); await PBSortierkern.nachordnen();
    PBWorkspace.navigate('explorer'); await new Promise((r) => setTimeout(r, 500)); const neu = CATALOG.find((r) => r.name === 'Ueberschriften.txt');
    o.themen = { gleich: PBExplorerTopics.views().length === vor[0] && CATALOG.filter((r) => r.eigeneKategorie).length === vor[2], kategorie: neu.category, bereich: neu.kern.bereich, baum: /Wichtige Hinweise|Ihre Vorteile|So erreichen/.test(document.getElementById('explorerTree').textContent), tags: neu.tags.length };
    return o;
  });
  ok('Frist: nie das Jahr von heute (ohne Jahr im Brief keine Frist, sonst das Jahr des Briefes)', !F.ohneJahr && (!F.briefjahr || F.briefjahr.startsWith('2023')) && F.normal === '2027-03-15', F);
  ok('Ein Kontoauszug bekommt nie eine Frist, auch nicht beim Stapel; eine alte wird entfernt', F.auszugArt === 'Kontoauszug' && !F.auszug && F.stapelAuszug === 0 && F.stapelRechnung === 1 && F.alt.every((x) => !x), F);
  ok('Überschriften im Brief legen keine Themen, Kategorien oder Ordner an', F.themen.gleich && !F.themen.baum && F.themen.tags === 0, F.themen);
  ok('Keine Seitenfehler', !fehler.length, fehler);
  if (fehler.length) console.log('Seitenfehler', fehler.slice(0, 3));
} finally { await browser.close(); server.close(); }
if (process.env.ZEITEN) await (await import('node:fs/promises')).writeFile(process.env.ZEITEN, JSON.stringify(zeiten, null, 1));
if (!process.env.MESSEN) { console.log(`Tempo: ${n} geprüft, ${rot} ROT`); if (rot) process.exitCode = 1; }
