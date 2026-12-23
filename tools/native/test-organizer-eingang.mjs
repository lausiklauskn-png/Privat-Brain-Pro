// Probe Organizer-Eingang (Klaus 21.12.2026 über HS5): Dateien des Datei-Organizers kommen über den Pro-Tresor (Fach eingang-private-brain,
// Vertrag familienakte-uebergabe/1, ziel "private-brain", Index „organizer-index.json“ zuletzt) in Private Brain an.
// Teil A (Node, rein): assets/organizer-eingang.js. Teil B (gebaute App www/, echter Katalog und IndexedDB, Pro-Tresor und Originalablage
// gestellt wie in test-pro-verbund): Text aus dem Index übernommen und KEINE zweite Texterkennung, Anzeigename „Art · Absender · Datum“,
// Bereich = Kategorie, Absender vereinheitlicht, Warten auf den Index, Index wird kein Eintrag und erst quittiert, wenn seine Dateien drin
// sind, nichts doppelt, nichts überschrieben, automatisch abholen. Nur erfundene Testdaten.
// Mit GEGEN=1 meldet die Probe nur GRÜN/ROT je Zeile (für tools/native/gegenprobe-organizer-eingang.mjs).
// BILDER=<Ordner> legt am Ende Fotos (360×740, 1280×800) der Dateien-Ansicht und der Meldung ab.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, extname, sep, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www');
let n = 0, rot = 0;
const ok = (name, wert, info) => {
  if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? '').slice(0, 300))); if (!wert) rot++; n++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 400) : '')); console.log('✓ ' + name); n++;
};
const digest = (x) => createHash('sha256').update(x).digest('hex');

// ---------- Teil A: das reine Modul (aus www/, also genau das, was die App lädt) ----------
const OE = await import(pathToFileURL(join(root, 'assets/organizer-eingang.js')).href);
const RECHNUNG = Buffer.from('Erfundene Rechnung Nr. 4711 der Stadtwerke Beispielstadt über 12,34 Euro.\n');
const FOTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const steck = (pfad, bytes, extra) => ({ pfad, name: pfad, sha256: digest(bytes), schriftstueck: 'Rechnung', absender: 'Stadtwerke Beispielstadt',
  datum: '2026-11-03', kategorie: 'Wohnen', kurzfassung: 'Rechnung von Stadtwerke Beispielstadt vom 03.11.2026.', ...extra });
const indexText = (dateien) => JSON.stringify({ format: 'datei-organizer-index', fassung: 1, erstellt: '2026-12-21T10:00:00.000Z', app: 'Datei-Organizer', dateien, lernregeln: [], verlauf: [] });
const idx = OE.indexAuswerten(indexText([steck('Rechnung.txt', RECHNUNG, { text: 'Erfundener Indextext: Rechnung Stadtwerke Beispielstadt Kundennummer 0815.' })]));
ok('A: Index des Organizers wird gelesen (Kern indexLesen)', idx.ok && idx.bySha.size === 1, idx);
ok('A: fremdes JSON ist kein Index', !OE.indexAuswerten('{"format":"etwas"}').ok);
ok('A: Steckbrief über die Prüfsumme, sonst über den Namen', !!OE.steckbriefFuer(idx, { sha256: digest(RECHNUNG), name: 'x' }) && !!OE.steckbriefFuer(idx, { sha256: '0'.repeat(64), name: 'RECHNUNG.TXT' }));
ok('A: Anzeigename „Art · Absender · Datum“', OE.anzeigename(steck('a', RECHNUNG)) === 'Rechnung · Stadtwerke Beispielstadt · 03.11.2026', OE.anzeigename(steck('a', RECHNUNG)));
ok('A: Absender gegen bekannte vereinheitlicht (Kern abgleich.js)', OE.absenderAbgleichen([steck('a', RECHNUNG)], ['Stadtwerke Beispielstadt GmbH'])[0] === 'Stadtwerke Beispielstadt GmbH');
const vorhanden = { name: 'a.txt', titel: 'Mein Titel', bereich: 'Steuer', category: 'Steuer', organizer: { uebernommen: true } };
OE.anwenden(vorhanden, OE.vorlageAus(steck('a', RECHNUNG)), true);
ok('A: schon vorhandener Eintrag – nichts überschrieben, was gesetzt ist', vorhanden.titel === 'Mein Titel' && vorhanden.bereich === 'Steuer' && vorhanden.category === 'Steuer', vorhanden);

// ---------- Teil B: gebaute App ----------
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const incoming = new Map(), saved = new Map(), pending = new Map(), ack = [], vorzeitig = [];
let failRead = '';
const add = (entryId, name, bytes, extra = {}) => incoming.set(entryId, { entryId, bytes, vertrag: { vertrag: 'familienakte-uebergabe/1', id: entryId, quelle: 'datei-organizer', ziel: 'private-brain', dokumentId: 'organizer:' + digest(bytes).slice(0, 32), name, mime: extra.mime || 'text/plain', groesse: bytes.length, sha256: digest(bytes), ...(extra.bezug ? { bezug: extra.bezug } : {}) } });
const addIndex = (entryId, bezug, dateien) => add(entryId, 'organizer-index.json', Buffer.from(indexText(dateien)), { mime: 'application/json', bezug });

const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 412, height: 850 }, deviceScaleFactor: process.env.BILDER ? 2 : 1 }), fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message)); page.on('dialog', (d) => d.accept());
  await page.route('**/*', (r) => (r.request().url().startsWith(url) || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.exposeFunction('proFixture', async (method, args = {}) => {
    if (method === 'state') return { configured: true, unlocked: true, location: 'device', reachable: true };
    if (method === 'tresorZustand') return { uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, kennung: 'vault-org', ordner: 'Erfundener Pro-Tresor', eingezogen: false };
    if (method === 'attachments') return { items: [] };
    if (['catalogBegin', 'catalogAppend', 'catalogFinish', 'catalogAbort'].includes(method)) return method === 'catalogBegin' ? { ticket: 't' } : {};
    if (method === 'catalogInfo') return { exists: false };
    if (method === 'tresorUebergabe') {
      if (args.aktion === 'eingang') return { items: [...incoming.values()].map(({ bytes, ...rest }) => structuredClone(rest)) };
      if (args.aktion === 'lesen') {
        if (args.entryId === failRead) throw Error('TRESOR_NICHT_VERFUEGBAR');
        const item = incoming.get(args.entryId), m = item.vertrag;
        saved.set(m.sha256, { meta: { hash: m.sha256, size: m.groesse, name: m.name, mime: m.mime }, bytes: item.bytes });
        return { entryId: item.entryId, originalHash: m.sha256, vertrag: m };
      }
      if (args.aktion === 'quittieren') {
        const item = incoming.get(args.entryId), m = item.vertrag;
        if (m.name !== 'organizer-index.json') {
          const da = await page.evaluate(async (h) => (await idbGetAll('catalog')).some((r) => r.hash === h), m.sha256);
          if (!da) vorzeitig.push(args.entryId);
        }
        ack.push(args.entryId); incoming.delete(args.entryId); return { stand: 'im-eingang' };
      }
    }
    throw Error('Unknown ProVault ' + method + ' ' + args.aktion);
  });
  await page.exposeFunction('filesFixture', async (method, args = {}) => {
    if (method === 'listOriginals') return { items: [...saved.keys()] };
    if (method === 'beginImport') { if (saved.has(args.hash)) return { stored: true }; const ticket = 't' + Math.random(); pending.set(ticket, { meta: args, parts: [] }); return { ticket }; }
    if (method === 'appendImport') { pending.get(args.ticket).parts.push(Buffer.from(args.data, 'base64')); return {}; }
    if (method === 'finishImport') { const it = pending.get(args.ticket), b = Buffer.concat(it.parts); saved.set(it.meta.hash, { meta: it.meta, bytes: b }); pending.delete(args.ticket); return {}; }
    if (method === 'abortImport') { pending.delete(args.ticket); return {}; }
    if (method === 'originalInfo') return saved.get(args.hash)?.meta || { missing: true };
    if (method === 'readOriginal') { const it = saved.get(args.hash); if (!it) throw Error('ORIGINAL_MISSING'); return { data: Buffer.from(it.bytes.subarray(args.offset, args.offset + 262144)).toString('base64') }; }
    throw Error('Unknown ProFiles ' + method);
  });
  await page.addInitScript(() => {
    delete window.showDirectoryPicker;
    try { localStorage.setItem('pb_lang', 'de'); } catch {}
    const vault = ['state', 'attachments', 'catalogBegin', 'catalogAppend', 'catalogFinish', 'catalogAbort', 'catalogInfo', 'catalogRead', 'tresorZustand', 'tresorEinziehen', 'tresorSperren', 'tresorUebergabe'];
    const files = ['listOriginals', 'beginImport', 'appendImport', 'finishImport', 'abortImport', 'originalInfo', 'readOriginal'];
    window.Capacitor = { Plugins: { ProVault: Object.fromEntries(vault.map((m) => [m, (a) => proFixture(m, a)])), ProFiles: Object.fromEntries(files.map((m) => [m, (a) => filesFixture(m, a)])) } };
  });
  await page.goto(url);
  await page.waitForFunction(() => window.PBProVerbund && typeof db !== 'undefined' && db && typeof readContent === 'function', null, { timeout: 60000 });
  // Zähler an der Texterkennung/dem Lesen: jeder Aufruf von readContent = Private Brain liest selbst.
  await page.evaluate(async () => {
    window.gelesen = []; const alt = window.readContent; window.readContent = async (file, buf) => { window.gelesen.push(file.name); return alt(file, buf); };
    const bekannt = { hash: 'e'.repeat(64), name: 'Alt.txt', size: 3, type: 'text/plain', tags: [], dupes: [], snippet: 'Alt', vector: Array(256).fill(0), tf: {}, absender: 'Stadtwerke Beispielstadt GmbH' };
    await idbPut('catalog', bekannt); CATALOG.push(bekannt); HASHSET.add(bekannt.hash);
  });
  const katalog = (name) => page.evaluate((n) => CATALOG.filter((r) => r.name === n).map((r) => ({ titel: r.titel, bereich: r.bereich, category: r.category, absender: r.absender, dokDatum: r.dokDatum, snippet: r.snippet, via: r.via, organizer: r.organizer })), name);
  const empfang = () => page.evaluate(() => PBProVerbund.receive());

  // 1. Dateien des Organizers ohne ihren Index (er kommt zuletzt): warten
  const B1 = 'organizer-lauf1';
  add('r1', 'Rechnung.txt', RECHNUNG, { bezug: B1 }); add('f1', 'Foto.png', FOTO, { bezug: B1, mime: 'image/png' });
  let r = await empfang();
  ok('B: Dateien des Organizers warten auf ihren Index (nichts übernommen, nichts quittiert)', r.imported === 0 && r.waiting === 2 && !ack.length && (await katalog('Rechnung.txt')).length === 0, r);
  // 2. Index ist da → beide übernommen, mit Text aus dem Index, ohne selbst zu lesen
  addIndex('i1', B1, [steck('Rechnung.txt', RECHNUNG, { text: 'Erfundener Indextext: Rechnung Kundennummer 0815.' }), steck('Foto.png', FOTO, { schriftstueck: 'Foto', kategorie: 'Familie', text: 'Erfundener Bildtext Geburtstag 2026.' })]);
  r = await empfang();
  const re = (await katalog('Rechnung.txt'))[0], fo = (await katalog('Foto.png'))[0], gelesen = await page.evaluate(() => window.gelesen.slice());
  ok('B: beide Dateien übernommen und quittiert, erst nach dem Katalog', r.imported === 2 && ack.includes('r1') && ack.includes('f1') && !vorzeitig.length, { r, ack, vorzeitig });
  ok('B: Text kommt aus dem Index – KEINE zweite Texterkennung (auch beim Foto nicht)', !gelesen.includes('Rechnung.txt') && !gelesen.includes('Foto.png') && /Kundennummer 0815/.test(re?.snippet || '') && /Geburtstag 2026/.test(fo?.snippet || ''), { gelesen, re, fo });
  ok('B: Anzeigename „Art · Absender · Datum“, Originalname bleibt', re?.titel === 'Rechnung · Stadtwerke Beispielstadt GmbH · 03.11.2026', re);
  ok('B: Bereich des Organizers = Kategorie', re?.bereich === 'Wohnen' && re?.category === 'Wohnen' && fo?.category === 'Familie', { re, fo });
  ok('B: Absender gegen den schon bekannten vereinheitlicht', re?.absender === 'Stadtwerke Beispielstadt GmbH', re);
  ok('B: Datum des Schriftstücks übernommen', re?.dokDatum === Date.parse('2026-11-03T12:00:00'), re);
  ok('B: Index wird quittiert, ist aber kein Eintrag', ack.includes('i1') && (await katalog('organizer-index.json')).length === 0, ack);

  // 3. dieselbe Datei noch einmal (neue Übergabe) → kein zweiter Eintrag, deine Änderung bleibt
  await page.evaluate(async () => { const x = CATALOG.find((r) => r.name === 'Rechnung.txt'); x.titel = 'Von mir umbenannt'; await idbPut('catalog', x); });
  add('r2', 'Rechnung.txt', RECHNUNG, { bezug: 'organizer-lauf2' }); addIndex('i2', 'organizer-lauf2', [steck('Rechnung.txt', RECHNUNG, { text: 'Anderer Indextext' })]);
  r = await empfang();
  const zwei = await katalog('Rechnung.txt');
  ok('B: gleiche Datei noch einmal – kein zweiter Eintrag, dein Name bleibt', zwei.length === 1 && zwei[0].titel === 'Von mir umbenannt' && ack.includes('r2') && ack.includes('i2'), { zwei, r });

  // 4. Index bleibt liegen, solange eine seiner Dateien nicht übernommen ist
  const B3 = 'organizer-lauf3', BRIEF = Buffer.from('Erfundener Brief der Beispielkasse.\n'), BON = Buffer.from('Erfundener Kassenbon 3,20 Euro.\n');
  add('b3', 'Brief.txt', BRIEF, { bezug: B3 }); add('k3', 'Bon.txt', BON, { bezug: B3 });
  addIndex('i3', B3, [steck('Brief.txt', BRIEF, { schriftstueck: 'Brief', absender: 'Beispielkasse', kategorie: 'Gesundheit', text: 'Erfundener Brieftext.' }), steck('Bon.txt', BON, { schriftstueck: 'Kassenbon', absender: 'Beispielmarkt', kategorie: 'Haushalt', text: 'Erfundener Bontext.' })]);
  failRead = 'k3'; r = await empfang();
  ok('B: eine Datei scheitert → der Index bleibt im Eingang (für die nächste Abholung)', incoming.has('i3') && incoming.has('k3') && ack.includes('b3'), { r, ack });
  failRead = ''; r = await empfang();
  ok('B: beim nächsten Mal Rest und Index übernommen', !incoming.has('i3') && !incoming.has('k3') && (await katalog('Bon.txt'))[0]?.category === 'Haushalt', r);

  // 5. Datei des Organizers, deren Index nie kommt: nach höchstens 3 Abholungen ohne ihn übernommen (dann liest Private Brain selbst)
  const ALLEIN = Buffer.from('Erfundene Notiz ohne Index.\n');
  add('n5', 'Notiz.txt', ALLEIN, { bezug: 'organizer-ohne-index' });
  const runden = []; for (let i = 0; i < 3; i++) { runden.push((await empfang()).imported); }
  ok('B: ohne Index nach 3 Abholungen trotzdem übernommen (dann selbst gelesen)', runden.join(',') === '0,0,1' && (await page.evaluate(() => window.gelesen.includes('Notiz.txt'))), runden);

  // 6. Datei ohne Organizer-Bezug (andere Pro-App) wie bisher sofort
  add('fa6', 'Familienbrief.txt', Buffer.from('Erfundener Brief aus der Familienakte.\n'));
  incoming.get('fa6').vertrag.quelle = 'familienakte';
  r = await empfang();
  ok('B: Übergabe ohne Organizer-Bezug wie bisher sofort übernommen', ack.includes('fa6') && r.imported === 1, r);

  // 6b. Knopf und automatisches Abholen gleichzeitig: nur EIN Lauf greift auf die Einträge zu (gefunden in dieser Probe am 21.12.2026)
  add('g6', 'Gleichzeitig.txt', Buffer.from('Erfundene Datei für den Gleichlauf.\n'));
  incoming.get('g6').vertrag.quelle = 'familienakte';
  const [r1, r2] = await page.evaluate(() => Promise.all([PBProVerbund.receive(), PBProVerbund.receive()]));
  ok('B: zweimal gleichzeitig abholen – ein Lauf, kein Fehler, kein Doppel', r1.imported === 1 && r1.failed === 0 && r2 === r1 || (r1.imported + r2.imported === 1 && r1.failed + r2.failed === 0), { r1, r2 });
  // 7. Automatisch abholen (Öffnen/Zurückholen/Entsperren): liegt etwas im Eingang, wird es ohne Knopf übernommen
  await page.evaluate(() => { window.__laeufe = []; addEventListener('pb-organizer-eingang', (e) => window.__laeufe.push(e.detail)); }); // vor dem Hinlegen zuhören
  const B7 = 'organizer-auto', AUTO = Buffer.from('Erfundener Vertrag Beispielversicherung.\n');
  add('a7', 'Vertrag.txt', AUTO, { bezug: B7 }); addIndex('i7', B7, [steck('Vertrag.txt', AUTO, { schriftstueck: 'Vertrag', absender: 'Beispielversicherung', kategorie: 'Versicherung', text: 'Erfundener Vertragstext.' })]);
  // Holt die App in dieser Zeit schon selbst ab (1,5 s nach dem Start, zurückgeholt, entsperrt), gibt der eigene Aufruf danach null zurück – das ist richtig, nicht rot
  // (CI 23.12.2026: dort ist die Probe bis hierher schneller als der Startlauf). Gezählt wird deshalb, was die App meldet; genau ein Lauf darf den Vertrag bringen.
  const laeufe = await page.evaluate(async () => { await new Promise((res) => setTimeout(res, 21000)); await PBProVerbund.autoAbholen('probe'); return window.__laeufe; });
  r = laeufe.length === 1 ? laeufe[0] : { imported: 0, laeufe };
  ok('B: automatisch abgeholt – Vertrag drin, Kategorie Versicherung', r?.imported === 1 && (await katalog('Vertrag.txt'))[0]?.category === 'Versicherung' && ack.includes('i7'), r);
  ok('B: keine Seitenfehler', !fehler.length, fehler);
  if (process.env.BILDER) {
    const ziel = resolve(process.env.BILDER);
    for (const [w, h] of [[360, 740], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: h });
      const B8 = 'organizer-foto-' + w, FB = Buffer.from('Erfundener Bescheid Beispielamt ' + w + '.\n');
      add('p' + w, 'Bescheid-' + w + '.txt', FB, { bezug: B8 }); addIndex('ip' + w, B8, [steck('Bescheid-' + w + '.txt', FB, { schriftstueck: 'Bescheid', absender: 'Beispielamt', kategorie: 'Behörden', text: 'Erfundener Bescheidtext.' })]);
      await page.locator('.main-pages [data-tab="explorer"]').click(); await page.waitForTimeout(400);
      await page.evaluate(() => new Promise((res) => setTimeout(res, 21000)));
      await page.evaluate(() => PBProVerbund.autoAbholen('foto')); await page.waitForTimeout(500);
      await page.screenshot({ path: join(ziel, `organizer-eingang-dateien-${w}x${h}.png`) });
    }
  }
} finally { await browser.close(); server.close(); }
console.log(process.env.GEGEN ? `${n} Zeilen, ${rot} rot` : `test-organizer-eingang: ${n} bestanden`);
if (process.env.GEGEN && rot) process.exitCode = 3;
