// Probe „viele Dateien auf einmal“ (1.0.79, Klaus 24.12.2026 über HS-WPP): 557 erfundene Dateien des Organizers (Namen mehrfach vergeben,
// darunter mehrseitige PDFs) mit einem Index über den Pro-Tresor in die gebaute App. Tresor und Originalablage sind gestellt.
// Gemessen: „k von n“, Abbrechen und Neustart mittendrin holen genau den Rest, jede Datei genau einmal gelesen und quittiert, Text aus dem
// eigenen Steckbrief, nichts festgehalten (gehaltene Datei-Bytes, JS-Speicher nach Aufräumen, Arbeitsspeicher aller Browser-Prozesse).
// MENGE=<n> und KB=<Größe je Datei> ändern den Umfang. GEGEN=1: nur GRÜN/ROT je Zeile. Nur erfundene Testdaten, kein Netz, kein Gerät.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www'), MENGE = Number(process.env.MENGE || 557), KB = Number(process.env.KB || 300);
let n = 0, rot = 0;
const ok = (name, wert, info) => {
  n++;
  if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? '').slice(0, 300))); if (!wert) rot++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 500) : '')); console.log('✓ ' + name);
};
const digest = (x) => createHash('sha256').update(x).digest('hex');
/** Kleines echtes PDF mit zwei leeren Seiten; hinter %%EOF Füllung. */
const pdf = (nr, fuell) => {
  const o = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>'];
  let t = '%PDF-1.4\n% erfunden ' + nr + '\n'; const stellen = o.map((x, i) => { const p = t.length; t += `${i + 1} 0 obj\n${x}\nendobj\n`; return p; }), xref = t.length;
  t += `xref\n0 5\n0000000000 65535 f \n${stellen.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 5/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.concat([Buffer.from(t), Buffer.from('%' + fuell.toString('hex').slice(0, 600) + '\n')]);
};
const dateien = Array.from({ length: MENGE }, (_, i) => {
  const alsPdf = i % 10 === 0, zufall = randomBytes(KB * 504).toString('hex').replace(/.{64}/g, '$&\n');
  const bytes = alsPdf ? pdf(i, randomBytes(300)) : Buffer.from(`Erfundene Datei ${i}\n${zufall}\n`);
  return { i, name: alsPdf ? `Scan-${i % 7}.pdf` : `Brief-${i % 40}.txt`, mime: alsPdf ? 'application/pdf' : 'text/plain', bytes, sha: digest(bytes), text: `Erfundener Text Kennwort${i}x Beispielstadt.` };
});
const BEZUG = 'organizer-menge', ABSENDER = ['Stadtwerke Beispielstadt', 'Beispielkasse', 'Musterversicherung', 'Schule am Testweg', 'Autohaus Probe'];
const index = Buffer.from(JSON.stringify({ format: 'datei-organizer-index', fassung: 1, erstellt: '2026-12-24T10:00:00.000Z', app: 'Datei-Organizer', lernregeln: [], verlauf: [],
  dateien: dateien.map((d) => ({ pfad: `Ordner ${d.i}/${d.name}`, name: d.name, sha256: d.sha, schriftstueck: 'Brief', absender: ABSENDER[d.i % 5], datum: '2026-11-03', kategorie: 'Wohnen', text: d.text })) }));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const incoming = new Map(), saved = new Map(), gelesen = new Map(), ack = [], doppelt = [];
const add = (entryId, name, bytes, mime, sha) => incoming.set(entryId, { entryId, bytes, vertrag: { vertrag: 'familienakte-uebergabe/1', id: entryId, quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'organizer:' + sha.slice(0, 32), name, mime, groesse: bytes.length, sha256: sha, bezug: BEZUG } });
for (const d of dateien) add('d' + d.i, d.name, d.bytes, d.mime, d.sha);
add('index', 'organizer-index.json', index, 'application/json', digest(index));

/** Arbeitsspeicher (PSS, sonst RSS) aller Browser-Prozesse dieser Probe in MB. */
async function speicher(pid) {
  const alle = new Map(); for (const p of await readdir('/proc')) if (/^\d+$/.test(p)) try { alle.set(+p, +(await readFile(`/proc/${p}/stat`, 'utf8')).split(') ')[1].split(' ')[1]); } catch {}
  const meine = new Set([pid]); for (let neu = true; neu;) { neu = false; for (const [p, v] of alle) if (meine.has(v) && !meine.has(p)) { meine.add(p); neu = true; } }
  let kb = 0; for (const p of meine) { let t = ''; try { t = await readFile(`/proc/${p}/smaps_rollup`, 'utf8'); } catch {} let m = /^Pss:\s+(\d+)/m.exec(t); if (!m) try { m = /^VmRSS:\s+(\d+)/m.exec(await readFile(`/proc/${p}/status`, 'utf8')); } catch {} kb += Number(m?.[1] || 0); }
  return Math.round(kb / 1024);
}
const serverBrowser = await chromium.launchServer({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const pid = serverBrowser.process().pid, browser = await chromium.connect(serverBrowser.wsEndpoint());
try {
  const page = await browser.newPage({ viewport: { width: 412, height: 850 } }), fehler = []; page.setDefaultTimeout(600000);
  page.on('pageerror', (e) => fehler.push(e.message)); page.on('dialog', (d) => d.accept());
  await page.route('**/*', (r) => (r.request().url().startsWith(url) || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.exposeFunction('proFixture', async (method, args = {}) => {
    if (method === 'state') return { configured: true, unlocked: true, location: 'device', reachable: true };
    if (method === 'tresorZustand') return { uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, kennung: 'vault-menge', ordner: 'Erfundener Pro-Tresor', eingezogen: false };
    if (method === 'attachments') return { items: [] };
    if (method === 'catalogInfo') return { exists: false };
    if (method.startsWith('catalog')) return method === 'catalogBegin' ? { ticket: 't' } : {};
    if (method === 'tresorUebergabe') {
      if (args.aktion === 'eingang') return { items: [...incoming.values()].map(({ bytes, ...rest }) => rest) };
      const item = incoming.get(args.entryId), m = item.vertrag;
      if (args.aktion === 'lesen') { gelesen.set(args.entryId, (gelesen.get(args.entryId) || 0) + 1); saved.set(m.sha256, { meta: { hash: m.sha256, size: m.groesse, name: m.name, type: m.mime }, bytes: item.bytes }); return { entryId: item.entryId, originalHash: m.sha256, vertrag: m }; }
      if (args.aktion === 'quittieren') { if (ack.includes(args.entryId)) doppelt.push(args.entryId); ack.push(args.entryId); incoming.delete(args.entryId); return { stand: 'im-eingang' }; }
    }
    throw Error('Unknown ProVault ' + method);
  });
  await page.exposeFunction('filesFixture', async (method, args = {}) => {
    if (method === 'listOriginals') return { items: [...saved.keys()] };
    if (method === 'beginImport') { if (saved.has(args.hash)) return { stored: true }; throw Error('Original fehlt'); }
    if (method === 'originalInfo') return saved.get(args.hash)?.meta || { missing: true };
    if (method === 'readOriginal') return { data: Buffer.from(saved.get(args.hash).bytes.subarray(args.offset, args.offset + 262144)).toString('base64') };
    throw Error('Unknown ProFiles ' + method);
  });
  await page.addInitScript(() => {
    delete window.showDirectoryPicker; try { localStorage.setItem('pb_lang', 'de'); } catch {}
    const vault = ['state', 'attachments', 'catalogBegin', 'catalogAppend', 'catalogFinish', 'catalogAbort', 'catalogInfo', 'catalogRead', 'tresorZustand', 'tresorEinziehen', 'tresorSperren', 'tresorUebergabe'];
    window.Capacitor = { Plugins: { ProVault: Object.fromEntries(vault.map((m) => [m, (a) => proFixture(m, a)])), ProFiles: Object.fromEntries(['listOriginals', 'beginImport', 'originalInfo', 'readOriginal'].map((m) => [m, (a) => filesFixture(m, a)])) } };
    window.staende = []; window.maxGehalten = 0; window.PB_PROBE = true;
  });
  const bereit = async () => {
    await page.waitForFunction(() => window.PBProVerbund && window.PBStapel && typeof db !== 'undefined' && db && window.PBOriginals);
    await page.evaluate(() => {
      new MutationObserver(() => { const t = document.querySelector('#pb-activity .pb-activity-text')?.textContent || ''; if (/^Aus dem Pro-Tresor/.test(t) && staende.at(-1) !== t) staende.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true });
      window.gelesenSelbst = []; const alt = window.readContent; window.readContent = async (f, b) => { gelesenSelbst.push(f.name); return alt(f, b); };
    });
  };
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => { for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); return Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576); };
  const gehalten = () => page.evaluate(() => [...SESSION_FILES.values()].reduce((s, f) => s + f.size, 0));
  await page.goto(url); await bereit();
  const heapVor = await heap(), pssVor = await speicher(pid), t0 = Date.now();
  // Die App holt 1,5 s nach dem Öffnen selbst ab; receive() hängt sich an denselben Lauf.
  // 1. Abbrechen mittendrin
  const drittel = Math.floor(MENGE / 3);
  let lauf = page.evaluate(() => PBProVerbund.receive());
  let fertig = false; lauf.then(() => { fertig = true; }, () => { fertig = true; });
  while (ack.length < drittel && !fertig) await new Promise((r) => setTimeout(r, 20));
  await page.evaluate(() => document.getElementById('cancelSign').click());
  let r = await lauf; const nachAbbruch = ack.length;
  ok('Abbrechen hält nach der laufenden Datei an, der Rest bleibt im Eingang', r.imported === nachAbbruch && nachAbbruch < MENGE && r.rest === MENGE - nachAbbruch && r.failed === 0 && incoming.has('index'), { r, nachAbbruch });
  ok('Nach dem Abbrechen steht da, wie viele noch liegen', await page.evaluate(async (x) => { await PBProVerbund.render(); return document.getElementById('pro-verbund').textContent.includes(`Abgebrochen, ${x} liegen noch im Eingang.`); }, r.rest));
  const staende1 = await page.evaluate(() => staende.slice());
  ok('Fortschritt „noch k von n“ zählt sichtbar rückwärts, mit Restzeit', staende1.length > 5 && staende1.every((t) => t.includes(` von ${MENGE}`)) && staende1.map((t) => +/: noch (\d+)/.exec(t)[1]).every((x, i, a) => !i || x <= a[i - 1]) && staende1.some((t) => / · (etwa \d+ min|unter 1 min)$/.test(t)), staende1.slice(-3));
  // 2. App mittendrin geschlossen (Seite neu geladen)
  fertig = false; void page.evaluate(() => PBProVerbund.receive()).then(() => { fertig = true; }, () => {});
  while (ack.length < 2 * drittel && !fertig) await new Promise((r) => setTimeout(r, 20));
  await page.reload(); await bereit(); const vorRest = ack.length;
  r = await page.evaluate(() => PBProVerbund.receive());
  ok('Nach dem Neustart wird genau der Rest geholt', r.imported === MENGE - vorRest && r.rest === 0 && r.failed === 0 && incoming.size === 0, { r, vorRest, rest: incoming.size });
  const dauer = Math.round((Date.now() - t0) / 1000), k = await page.evaluate(async () => (await idbGetAll('catalog')).map((x) => ({ hash: x.hash, snippet: x.snippet, category: x.category, absender: x.absender })));
  const nachHash = new Map(k.map((x) => [x.hash, x]));
  ok(`Alle ${MENGE} Dateien sind da, jede genau einmal, Index kein Eintrag`, k.length === MENGE && dateien.every((d) => nachHash.has(d.sha)) && !doppelt.length, { k: k.length, doppelt });
  ok('Jede Datei trägt Text, Bereich und Absender aus ihrem eigenen Steckbrief (Namen sind mehrfach vergeben)', dateien.every((d) => { const x = nachHash.get(d.sha); return x.snippet === d.text && x.category === 'Wohnen' && x.absender === ABSENDER[d.i % 5]; }));
  const mehrfach = [...gelesen].filter(([id, z]) => id !== 'index' && z > 1);
  ok('Nichts Übernommenes wurde noch einmal gelesen (höchstens die beim Schließen offene Datei)', mehrfach.length <= 1, mehrfach);
  ok('Keine zweite Texterkennung', !(await page.evaluate(() => gelesenSelbst.length)));
  await page.waitForTimeout(1500);
  ok('Fertig sortierte PDFs gehen nicht noch einmal durch „Stapel prüfen“', (await page.evaluate(async () => (await PBStapel._alle()).length)) === 0);
  // 3. Speicher: ein voller Lauf ohne Unterbrechung in frischer Seite
  await page.evaluate(async () => { await idbClear('catalog'); await idbClear('proUebergaben'); }); await page.reload(); await bereit();
  const h0 = await heap(), p0 = await speicher(pid); let spitze = p0;
  for (const d of dateien) add('d' + d.i, d.name, d.bytes, d.mime, d.sha); add('index', 'organizer-index.json', index, 'application/json', digest(index)); ack.length = 0;
  let laeuft = true; const messen = (async () => { while (laeuft) { spitze = Math.max(spitze, await speicher(pid)); await new Promise((r) => setTimeout(r, 500)); } })();
  r = await page.evaluate(() => PBProVerbund.receive()); laeuft = false; await messen;
  const mb = Math.round(dateien.reduce((s, d) => s + d.bytes.length, 0) / 1048576), h1 = await heap(), p1 = await speicher(pid), haelt = await gehalten();
  console.log(`· ${MENGE} Dateien, ${mb} MB. JS-Speicher ${h0} → ${h1} MB. Browser-Prozesse ${p0} → Spitze ${spitze} → ${p1} MB. Festgehaltene Dateien ${Math.round(haelt / 1048576)} MB. Erste Runde mit Unterbrechungen ${dauer} s (Start: ${heapVor}/${pssVor} MB).`);
  ok('Voller Lauf am Stück übernimmt alles', r.imported === MENGE && r.failed === 0 && incoming.size === 0, r);
  ok('Keine übernommene Datei wird im Speicher festgehalten', haelt === 0, { haelt });
  ok('Der JS-Speicher wächst nur um den Katalog, nicht um die Dateien', h1 - h0 < 40 + MENGE * 0.03, { h0, h1 });
  ok('Nach dem Aufräumen des Browsers bleibt kein Speicher in Größe der Dateien belegt', p1 - p0 < 200, { p0, p1, spitze });
  ok('Keine Seitenfehler', !fehler.length, fehler);
} finally { await browser.close(); await serverBrowser.close(); server.close(); }
console.log(process.env.GEGEN ? `${n} Zeilen, ${rot} rot` : `test-eingang-menge: ${n} bestanden`);
if (process.env.GEGEN && rot) process.exitCode = 3;
