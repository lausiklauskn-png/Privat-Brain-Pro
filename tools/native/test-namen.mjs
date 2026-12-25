// Probe Namen (1.0.81, Gerätebefund Klaus 25.12.2026: „Ich sehe nicht, dass die Dateinamen angepasst wurden“): jede Stelle, die einen Eintrag
// nennt, zeigt seinen Titel („Rechnung · Absender · Datum“) und den Dateinamen klein darunter; Teilen und Weitergeben schlagen den lesbaren
// Namen vor; an die KI geht weiter der Dateiname. Gebaute App, erfundene Daten, gestellte Brücken. GEGEN=1: nur GRÜN/ROT je Zeile.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www'); let n = 0, rot = 0;
const ok = (name, wert, info) => {
  n++; if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? '').slice(0, 300))); if (!wert) rot++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 900) : '')); console.log('✓ ' + name);
};
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html')); if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); } res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const DATEI = '20261211-2348 – Brief 3 von 13.pdf', TITEL = 'Rechnung · Stadtwerke Beispielstadt · 03.11.2026', LESBAR = 'Rechnung - Stadtwerke Beispielstadt - 03.11.2026.pdf';
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), fehler = []; page.setDefaultTimeout(15000); page.on('pageerror', (e) => fehler.push(e.message)); page.on('dialog', (d) => d.dismiss());
  await page.route('**/*', (r) => (/^(blob|data):/.test(r.request().url()) || r.request().url().startsWith(url) ? r.continue() : r.abort()));
  await page.addInitScript(() => { try { localStorage.setItem('pb_lang', 'de'); } catch {} window.PB_PROBE = true; localStorage.setItem('pb_arrange_v1', JSON.stringify({ order: { tree: true, folders: true, on: true } })); window.pbMailPrefetch = false; window.gesendet = []; const b = btoa('Erfundener Brief');
    const F = { openPdf: async () => ({ id: 'p', pages: 1 }), closePdf: async () => ({}), pdfPage: async () => ({ data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }), listOriginals: async () => ({ items: window.__da || JSON.parse(localStorage.getItem('__da') || '[]') }), originalInfo: async ({ hash }) => ({ hash, size: 16, name: 'x.pdf', type: 'application/pdf' }), readOriginal: async () => ({ data: b }), beginImport: async () => ({ stored: true }), share: async (a) => { gesendet.push(['share', a]); }, open: async (a) => { gesendet.push(['open', a]); } };
    const V = { state: async () => ({ configured: true, unlocked: true, location: 'device', reachable: true }), attachments: async () => ({ items: [] }), catalogInfo: async () => ({ exists: false }), tresorZustand: async () => ({ uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, kennung: 'v', ordner: 'T' }), tresorUebergabe: async (a) => { gesendet.push(['uebergabe', a]); return a.aktion === 'eingang' ? { items: [] } : { entryId: 'e1', stand: 'weitergegeben' }; } };
    window.Capacitor = { Plugins: { ProVault: V, ProFiles: F } }; });
  await page.goto(url); await page.waitForFunction(() => window.PBWorkspace && window.PBArbeitstisch && window.PBCheck && window.PBClaude && typeof db !== 'undefined' && db);
  const hash = await page.evaluate(async ({ DATEI, TITEL }) => {
    const doc = async (name, extra = {}) => { const text = 'Rechnungsnummer 4711, Rechnungsbetrag 54,20 Euro, zahlbar bis 30.10.', toks = tokens(name + ' ' + text); const r = { hash: await sha256(new TextEncoder().encode(name + (extra.salz || '')).buffer), name, path: name, type: 'application/pdf', ext: 'pdf', date: Date.now(), size: 16, snippet: text, summary: 'Kurz', vector: buildVector(toks), tf: termFreq(toks), nameTokens: tokens(name), category: 'Rechnungen', dupes: [], tags: [], dirId: null, ...extra }; delete r.salz; await idbPut('catalog', r); CATALOG.push(r); HASHSET.add(r.hash); return r; };
    const a = await doc(DATEI, { hash: await sha256(new TextEncoder().encode('Erfundener Brief').buffer), titel: TITEL, dupes: [{ path: 'Kopie/' + DATEI, size: 16, date: 1, dirId: null }], pruefung: { zeit: 1, funde: [{ k: 'BILD-KI-ANWEISUNG' }], angaben: [], hinweise: [] } });
    await doc('Zweite-Rechnung.pdf'); await doc('20261211-2349 – Brief 4.pdf', { titel: 'Mahnung · Beispielkasse · 01.12.2026', papierkorb: Date.now(), category: 'Wohnen' });
    await doc('IMG_0001.png', { titel: 'Foto · Beispielhafen', type: 'image/png', ext: 'png', category: 'Fotos', thumb: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });
    localStorage.setItem('__da', JSON.stringify(CATALOG.map((r) => r.hash))); rebuildIndex(); refreshAll(); return a.hash; }, { DATEI, TITEL });
  await page.reload(); await page.waitForFunction(() => window.PBWorkspace && window.PBExplorerTopics && window.PBArbeitstisch && window.PBCheck && window.PBClaude && CATALOG.length >= 4);
  /** Zeigt der Bereich den Titel, und steht der Dateiname (falls verlangt) klein dabei? */
  const nennt = (sel) => page.evaluate(({ sel, DATEI, TITEL }) => { const e = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes('Stadtwerke Beispielstadt') || x.textContent.includes(DATEI)); if (!e) return { da: false }; const k = [...e.querySelectorAll('.dateiname,.at-unter')].find((x) => x.textContent.includes(DATEI)), sicht = !!k && k.getClientRects().length > 0; const gross = [...e.querySelectorAll('*')].find((x) => !x.children.length && x.textContent.includes(TITEL)) || e;
    return { da: true, titel: e.textContent.includes(TITEL), klein: sicht, kleiner: sicht && parseFloat(getComputedStyle(k).fontSize) < parseFloat(getComputedStyle(gross).fontSize), text: e.textContent.replace(/\s+/g, ' ').slice(0, 200) }; }, { sel, DATEI, TITEL });
  const beides = (x) => x.da && x.titel && x.klein && x.kleiner;
  let x;

  await page.evaluate(() => { PBWorkspace.navigate('search'); document.querySelector('#q').value = 'Rechnungsnummer'; return renderResults('Rechnungsnummer'); }); await page.waitForTimeout(400); x = await nennt('#results .card'); ok('Suche: Titel groß, Dateiname klein', beides(x), x);
  const t1 = await page.evaluate(() => { MODE = 'name'; const a = search('Beispielstadt', null).map((h) => h.r.name), b = search('Brief 3', null).map((h) => h.r.name); MODE = 'mean'; return [a, b]; });
  ok('Suche nach dem Namen findet Titel und Dateiname', t1.every((l) => l.includes(DATEI)), t1);
  x = await page.evaluate(() => PBSuchFrage.suchen(CATALOG, 'Beispielstadt', [], PBSuchFrage.kontext(CATALOG)).treffer.map((h) => h.r.name)); ok('Die Frage-Suche in „Dateien“ findet den Titel', x.includes(DATEI), x);
  await page.evaluate(() => showGroup('Rechnungen')); await page.waitForTimeout(300); x = await nennt('#results .card'); ok('Gruppe: Titel groß, Dateiname klein', beides(x), x);
  await page.evaluate(() => PBWorkspace.navigate('explorer')); await page.waitForTimeout(400); x = await nennt('#explorerFiles .at-row'); ok('Dateiliste: Titel groß, Dateiname klein', beides(x), x);
  x = await nennt('[data-topic-suggest] .topic-file'); ok('Themen-Karte „… sehen aus wie Rechnungen“: Titel groß, Dateiname klein', beides(x), x);
  if (process.env.BILDER) await page.screenshot({ path: process.env.BILDER + '/namen-dateien.png' });
  await page.evaluate(() => PBArbeitstisch.ansichtWaehlen('korb')); await page.waitForTimeout(300); x = await page.evaluate(() => document.querySelector('#explorerFiles').textContent); ok('Papierkorb: Titel und Dateiname', x.includes('Mahnung · Beispielkasse · 01.12.2026') && x.includes('20261211-2349 – Brief 4.pdf'), x.slice(0, 300));
  await page.evaluate(() => { PBArbeitstisch.ansichtWaehlen('alle'); PBWorkspace.navigate('dupes'); renderDupes(); }); await page.waitForTimeout(300); x = await nennt('#panel-dupes .card'); ok('Doppelte: Titel groß, Dateiname klein', beides(x), x);
  await page.evaluate(() => PBWorkspace.navigate('order')); await page.waitForTimeout(500); await page.evaluate(() => { const b = [...document.querySelectorAll('.pb-order-folder')].find((y) => y.dataset.category === 'Rechnungen'); if (b && !document.querySelector('.pb-order-file')) b.click(); }); await page.waitForTimeout(300);
  x = await page.evaluate((h) => { const e = document.querySelector('.pb-order-file[data-hash="' + h + '"]'); return e ? [e.textContent, e.querySelector('.dateiname')?.textContent] : null; }, hash); ok('Kategorien-Baum: Titel, Dateiname klein', x && x[0].includes(TITEL) && x[1] === DATEI, x);
  await page.evaluate((h) => openKiModal(h), hash); x = await nennt('#modalBg, .modalbg, .modal'); ok('KI zu einer Datei: Titel groß, Dateiname klein', x.da && x.titel && x.klein, x); await page.evaluate(() => closeModal());
  await page.evaluate(() => { const r = CATALOG.find((y) => y.name === 'IMG_0001.png'); return openLightbox(r.hash); }); await page.waitForTimeout(300); x = await page.evaluate(() => document.querySelector('#lightboxCap').textContent); ok('Bildansicht: Titel und Dateiname', x.startsWith('Foto · Beispielhafen') && x.includes('IMG_0001.png'), x); await page.evaluate(() => closeLightbox()); await page.waitForTimeout(300);
  await page.evaluate(() => PBCheck.showStand()); await page.waitForTimeout(200); x = await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.textContent).join(' ')); ok('Prüfstand nennt den Titel', x.includes(TITEL), x.slice(0, 300)); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.evaluate((h) => { PBCheck.report(CATALOG.find((r) => r.hash === h)); }, hash); await page.waitForTimeout(200); x = await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.textContent).join(' ')); ok('Prüfbericht nennt den Titel', x.includes(TITEL), x.slice(0, 300)); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.evaluate((h) => { RECENT.unshift({ name: 'x', path: 'x', state: 'done', step: '', hash: h, reason: '', mails: 0 }); PBWorkspace.navigate('add'); renderRecent(); }, hash); x = await page.evaluate(() => document.querySelector('#recentList .ra-name').textContent); ok('„Gerade hinzugefügt“ nennt den Titel', x === TITEL, x);

  // Ansicht einer Datei, Teilen, Weitergeben
  x = await page.evaluate(() => { const alt = MODE; MODE = 'mean'; const doc = (n, t, mehr) => { const toks = tokens(n + ' ' + t); return { hash: n, name: n, path: n, type: 'text/plain', ext: 'txt', date: 1, size: 1, snippet: t, summary: '', vector: buildVector(toks), tf: termFreq(toks), nameTokens: tokens(n), category: 'Dokumente', dupes: [], tags: [], ...mehr }; };
    const neu = [doc('Brief 7 von 13.pdf', 'Leuchtturm Ferienhaus Sandstrand Muschel', { titel: 'Angebot · Beispielreisen' }), doc('Andere.pdf', 'Ferienhaus Sandstrand Muschel Preisliste')]; CATALOG.push(...neu); rebuildIndex(); const v = multiHopSearch('Leuchtturm', null).related.map((h) => h.why.viaName); for (const r of neu) CATALOG.splice(CATALOG.indexOf(r), 1); rebuildIndex(); MODE = alt; return v; });
  ok('„gefunden über“ nennt den Titel', x.includes('Angebot · Beispielreisen') && !x.some((v) => /Brief 7/.test(v)), x);
  await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 4; return new Promise((r) => c.toBlob((b) => { showBlob(new File([b], 'IMG_0001.png', { type: 'image/png' }), { ...CATALOG.find((y) => y.name === 'IMG_0001.png') }); r(); })); }); await page.locator('.native-file-image').waitFor({ state: 'attached' }); x = await page.evaluate(() => document.querySelector('.native-file-image').alt);
  ok('Der Vorlesetext des Bildes nennt den Titel', x === 'Foto · Beispielhafen', x); await page.evaluate(() => PBNavigation.back()); await page.waitForTimeout(200);
  await page.evaluate((h) => openFile(h), hash); await page.waitForFunction(() => document.querySelector('.native-file-viewer:not([hidden]) .native-file-title')?.textContent); x = await nennt('.native-file-viewer:not([hidden]) .native-file-head'); ok('Dateiansicht: Titel groß, Dateiname klein', beides(x), x);
  await page.evaluate(() => { gesendet.length = 0; document.querySelector('.native-file-share').click(); }); await page.waitForFunction(() => gesendet.length); x = await page.evaluate(() => gesendet[0]); ok('Teilen schlägt den lesbaren Namen vor, mit der Endung des Originals', x[0] === 'share' && (x[1].als === LESBAR || x[1].name === LESBAR), x);
  await page.waitForTimeout(300); await page.locator('[data-pro-transfer]').click(); await page.locator('dialog.live-dialog[open]').waitFor(); x = await page.locator('dialog.live-dialog[open]').textContent(); ok('„An Pro-App“ nennt den Titel', x.includes(TITEL), x);
  await page.evaluate(() => { gesendet.length = 0; }); await page.locator('dialog.live-dialog[open] select').selectOption('familienakte'); await page.locator('dialog.live-dialog[open] button').first().click(); await page.waitForTimeout(700);
  x = await page.evaluate(async () => (await PBProVerbund.receipts()).map((r) => r.vertrag.name)); ok('Weitergegeben wird unter dem lesbaren Namen', x.join() === LESBAR, x); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  x = await page.evaluate(() => PBTresorordner.zeilen(CATALOG).map((z) => z.name)); ok('Das Inhaltsverzeichnis für die anderen Pro-Apps trägt den lesbaren Namen', x.includes(LESBAR) && x.includes('Zweite-Rechnung.pdf'), x);
  // Regeln der gemeinsamen Funktion
  x = await page.evaluate(() => [teilName({ name: 'a.pdf', titel: 'x/..\\y:*?"<>|z.PDF' }), teilName({ name: 'a.pdf', titel: 'Bild\u202Egpj.exe' }), teilName({ name: 'a.pdf', titel: '...' }), teilName({ name: 'ohne' , titel: 'Neu' }), teilName({ name: 'a.pdf' }), anzeigeName({ path: 'x/y.txt' }), dateiName({ name: 'a', titel: 'a' })]);
  ok('Der vorgeschlagene Name ist ein gültiger Dateiname und wechselt nie die Endung', x[0] === 'x .. y z.pdf' && x[1] === 'Bild gpj.exe.pdf' && x[2] === 'a.pdf' && x[3] === 'Neu' && x[4] === 'a.pdf' && x[5] === 'y.txt' && x[6] === '', x);
  // Copilot: auf dem Gerät der Titel, an die KI der Dateiname
  await page.evaluate(() => { history.back(); }); await page.waitForTimeout(400); await page.evaluate(() => PBClaude.oeffnen()); await page.waitForTimeout(300);
  const feld = page.locator('[data-pb-ki-suche]'); if (await feld.count()) { await feld.fill('Beispielstadt'); await page.waitForTimeout(300); }
  x = await page.evaluate(() => [...document.querySelectorAll('[data-pb-ki-dazu]')].map((b) => b.textContent)); ok('Copilot: die Auswahl nennt den Titel', x.some((y) => y.includes('Rechnung · Stadtwerke')), x);
  ok('Keine Seitenfehler', !fehler.length, fehler);
} finally { await browser.close(); server.close(); }
console.log(`test-namen: ${n - rot} bestanden, ${rot} ROT`); if (rot) process.exitCode = 1;
