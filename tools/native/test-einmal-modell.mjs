// Probe 1.0.80 (Klaus 24.12.2026 über HS-WPP): A „Briefe aus der Familienakte holen“ – einmal aus einem anderen Tresor, die feste Verbindung
// bleibt; „nichts da“ nennt den Ort. B Einmal geladen bleibt geladen: Modellstufe über Neustart und neue Fassung gemerkt, fehlt die
// gemeinsame Ablage nur gerade (Karte gezogen), wird nichts zum Laden angeboten. Gebaute App, gestellte Brücken, erfundene Daten, kein Gerät.
// Die Java-Seite: windows/engine/tests/EngineTests.java (derselbe Code AndererTresor/ProVerbund). GEGEN=1: GRÜN/ROT je Zeile.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www'); let n = 0, rot = 0;
const ok = (name, wert, info) => {
  n++; if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? '').slice(0, 400))); if (!wert) rot++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 700) : '')); console.log('✓ ' + name);
};
const digest = (x) => createHash('sha256').update(x).digest('hex');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html')); if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); } res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const EIGEN = 'SanDisk SD-Karte/Family_Projekt_de', ANDERER = 'SanDisk SD-Karte/Meine Familienakte';
try {
  /* ---------- A: einmal aus einem anderen Tresor ---------- */
  {
    const page = await browser.newPage({ viewport: { width: 412, height: 900 } }), fehler = [], aufrufe = [], saved = new Map(); page.setDefaultTimeout(20000);
    page.on('pageerror', (e) => fehler.push(e.message)); await page.route('**/*', (r) => (/^(blob|data):/.test(r.request().url()) || r.request().url().startsWith(url) ? r.continue() : r.abort()));
    const briefe = [1, 2, 3].map((i) => { const bytes = Buffer.from(`Erfundener Brief ${i} der Stadtwerke Beispielstadt`), sha = digest(bytes); return { entryId: 'b' + i, bytes, vertrag: { vertrag: 'familienakte-uebergabe/1', id: 'fa-' + i, quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'akte-' + i, name: `Brief-${i}.txt`, mime: 'text/plain', groesse: bytes.length, sha256: sha } }; });
    const da = new Set(briefe.map((b) => b.entryId)), antworten = []; let offen = false, behalten = false;
    const lage = () => ({ ort: ANDERER, kennung: 'anderer-tresor', anzahl: da.size });
    await page.exposeFunction('proFixture', async (method, a = {}) => {
      if (method === 'state') return { configured: true, unlocked: true, location: 'device', reachable: true };
      if (method === 'tresorZustand') return { uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, vorhanden: true, fachDa: false, kennung: 'eigener-tresor', ordner: 'Family_Projekt_de', ort: EIGEN, eingezogen: false };
      if (method === 'attachments') return { items: [] }; if (method === 'catalogInfo') return { exists: false }; if (method.startsWith('catalog')) return method === 'catalogBegin' ? { ticket: 't' } : {};
      aufrufe.push([method, a.aktion || '', a.vaultId || '', a.entryId || '']);
      if (method === 'tresorEinmal') { if (a.aktion === 'schliessen') { offen = false; return {}; } const x = antworten.shift() || { abgebrochen: true }; if (x === 'offen') { offen = true; return lage(); } return x; }
      if (method === 'tresorUebergabe') {
        if (a.vaultId === 'eigener-tresor') return { items: [] }; if (!offen) throw Error('TRESOR_UEBERGABE_FREMD');
        if (a.aktion === 'eingang') return { items: briefe.filter((b) => da.has(b.entryId)).map(({ bytes, ...x }) => x) };
        const b = briefe.find((x) => x.entryId === a.entryId), m = b.vertrag;
        if (a.aktion === 'lesen') { saved.set(m.sha256, { meta: { hash: m.sha256, size: m.groesse, name: m.name, type: m.mime }, bytes: b.bytes }); return { entryId: b.entryId, originalHash: m.sha256, vertrag: m }; }
        if (a.aktion === 'quittieren') { if (!behalten) da.delete(a.entryId); return { stand: 'im-eingang' }; }
      }
      return {};
    });
    await page.exposeFunction('filesFixture', async (method, a = {}) => { if (method === 'listOriginals') return { items: [...saved.keys()] }; if (method === 'originalInfo') return saved.get(a.hash)?.meta || { missing: true }; if (method === 'readOriginal') return { data: Buffer.from(saved.get(a.hash).bytes.subarray(a.offset, a.offset + 262144)).toString('base64') }; if (method === 'beginImport') return { stored: true }; return {}; });
    await page.addInitScript(() => { try { localStorage.setItem('pb_lang', 'de'); } catch {} const v = ['state', 'attachments', 'catalogBegin', 'catalogAppend', 'catalogFinish', 'catalogAbort', 'catalogInfo', 'catalogRead', 'tresorZustand', 'tresorEinziehen', 'tresorSperren', 'tresorUebergabe', 'tresorEinmal'];
      window.Capacitor = { Plugins: { ProVault: Object.fromEntries(v.map((m) => [m, (a) => proFixture(m, a)])), ProFiles: Object.fromEntries(['listOriginals', 'beginImport', 'appendImport', 'finishImport', 'abortImport', 'originalInfo', 'readOriginal'].map((m) => [m, (a) => filesFixture(m, a)])) } }; });
    await page.goto(url); await page.waitForFunction(() => window.PBProVerbund && typeof db !== 'undefined' && db && window.PBOriginals && document.querySelector('#pro-verbund button'));
    await page.evaluate(() => PBWorkspace.navigate('settings')); const kasten = page.locator('#pro-verbund'), knopf = kasten.locator('[data-pro-einmal-knopf]'), fenster = page.locator('dialog[data-pro-einmal]'), meldung = async () => (await kasten.locator('.pv-meldung').textContent()) || '';
    ok('A: hat noch niemand etwas hineingelegt, steht „Briefe aus der Familienakte holen“ sichtbar da, mit einem Satz', await knopf.isVisible() && (await knopf.textContent()) === 'Briefe aus der Familienakte holen' && (await kasten.textContent()).includes('Wähle den Ordner, in dem deine Familienakte liegt.'));
    await kasten.locator('button', { hasText: 'Eingang prüfen und übernehmen' }).click(); await page.waitForFunction(() => document.querySelector('#pro-verbund .pv-meldung').textContent.length > 5);
    ok('A: „nichts da“ nennt Datenträger und Ordner und fragt nach dem anderen Tresor', (await meldung()).includes('noch keine App etwas für Private Brain Pro abgelegt') && (await meldung()).includes(EIGEN), await meldung());
    antworten.push({ grund: 'KEINER', ordner: 'Urlaub', namen: [] }, 'offen'); await knopf.click(); await fenster.waitFor();
    const falsch = await fenster.textContent(); await fenster.locator('[data-einmal=ja]').click(); await page.waitForFunction(() => /Briefe gefunden/.test(document.querySelector('dialog[data-pro-einmal] h2')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    const gefunden = await fenster.count() ? await fenster.textContent() : '', vorHolen = aufrufe.filter((x) => x[1] === 'lesen').length;
    ok('A: ein falscher Ordner wird ruhig erklärt und lässt sich neu wählen', falsch.includes('In „Urlaub“ liegt keine Familienakte.') && falsch.includes('Noch einmal wählen'), falsch);
    ok('A: „3 Briefe gefunden“ mit Ort steht vor dem Holen, bis dahin ist nichts gelesen', gefunden.includes('3 Briefe gefunden') && gefunden.includes(ANDERER) && gefunden.includes('Deine feste Verbindung bleibt') && vorHolen === 0, gefunden);
    await fenster.locator('[data-einmal=nein]').click(); await page.waitForFunction(() => !document.querySelector('dialog[data-pro-einmal]')); await page.waitForTimeout(300);
    ok('A: Abbrechen liest nichts und schließt den anderen Tresor', aufrufe.filter((x) => x[1] === 'lesen').length === 0 && !offen && aufrufe.filter((x) => x[2] !== 'eigener-tresor').at(-1)[1] === 'schliessen', aufrufe.slice(-3)); // der eigene Tresor wird beim Öffnen der App von selbst nachgesehen, das zählt hier nicht
    const holen = async () => { antworten.push('offen'); await knopf.click(); await fenster.waitFor(); await fenster.locator('[data-einmal=ja]').click(); await page.waitForFunction(() => !document.querySelector('dialog[data-pro-einmal]')); for (let i = 0; i < 100 && offen; i++) await page.waitForTimeout(50); await page.waitForTimeout(200); };
    behalten = true; await holen(); const nach1 = await page.evaluate(() => CATALOG.map((r) => r.name).sort()), q = aufrufe.filter((x) => x[1] === 'quittieren');
    ok('A: alle Briefe sind da und im anderen Tresor abgehakt, danach ist er geschlossen', nach1.join() === 'Brief-1.txt,Brief-2.txt,Brief-3.txt' && q.length === 3 && q.every((x) => x[2] === 'anderer-tresor') && !offen, { nach1, q });
    ok('A: die Meldung nennt den anderen Ort', (await meldung()).startsWith('Aus ' + ANDERER) && /3/.test(await meldung()), await meldung());
    ok('A: die feste Verbindung bleibt', !aufrufe.some((x) => x[0] === 'tresorEinziehen' || x[0] === 'tresorSperren') && (await kasten.locator('.pv-zustand').textContent()).includes('Family_Projekt_de'));
    await holen(); ok('A: ein zweites Mal holen ergibt keine Doppelten', await page.evaluate(() => CATALOG.length) === 3);
    da.clear(); behalten = false; antworten.push('offen'); await knopf.click(); await page.waitForFunction(() => /Nichts Neues/.test(document.querySelector('#pro-verbund .pv-meldung').textContent)); await page.waitForTimeout(200);
    ok('A: liegt dort nichts Neues, steht das mit dem Ort da, ohne Fenster', (await meldung()).includes(ANDERER) && !(await fenster.count()) && !offen, await meldung());
    ok('A: am Handy läuft nichts aus dem Bild', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#pro-verbund button,#pro-verbund p')].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)));
    if (process.env.BILDER) { await knopf.scrollIntoViewIfNeeded(); await page.screenshot({ path: process.env.BILDER + '/einmal-412.png' }); }
    ok('A: keine Seitenfehler', !fehler.length, fehler); await page.close();
  }

  /* ---------- B: einmal geladen bleibt geladen ---------- */
  {
    const context = await browser.newContext({ viewport: { width: 1000, height: 900 } }), page = await context.newPage(), fehler = []; page.setDefaultTimeout(20000); page.on('pageerror', (e) => fehler.push(e.message));
    const fragen = []; page.on('dialog', (d) => { fragen.push(d.message()); return d.dismiss(); });
    await page.route('**/*', (r) => (/^(blob|data):/.test(r.request().url()) || r.request().url().startsWith(url) ? r.continue() : r.abort()));
    // Der native Stand liegt außerhalb der Seite (wie der App-Speicher und die Karte) und übersteht Neustart und neue Fassung.
    const N = { fassung: '1.0.80', klein: { installed: true, fern: '' }, mittel: { installed: true, fern: '', ort: 'ablage' }, lage: 'da', geladen: [] };
    const st = (x, extra = {}) => ({ installed: x.installed, fern: x.fern, running: false, present: 0, total: 1e8, files: 7, crashes: 0, lastGone: '', ...extra });
    const mean = () => ({ stages: { mittel: st(N.mittel, { ort: N.mittel.installed ? N.mittel.ort : '', ablage: N.mittel.installed ? 'ja' : 'nein' }), gross: st({ installed: false, fern: '' }) }, running: '' });
    await context.exposeFunction('nativ', async (was) => { if (was === 'semantic') return st(N.klein); if (was === 'meaning') return mean(); if (was === 'info') return { platform: 'android', versionName: N.fassung, versionCode: Number(N.fassung.split('.')[2]) }; if (was === 'ablage') return { gewaehlt: N.lage !== 'erlaubnis' && N.lage !== 'keine', ort: 'KI-Modelle', lage: N.lage, schreiben: true, binaer: true }; if (was.startsWith('laden')) { N.geladen.push(was); throw Error('APP_OFFLINE'); } return {}; });
    await page.addInitScript(() => {
      const hoer = { addListener() { return { remove() {} }; } };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
        ProDevice: { getInfo: () => nativ('info') },
        ProSemantic: { getState: () => nativ('semantic'), install: () => nativ('laden:klein'), markLoading: () => nativ('semantic'), markLoaded: () => nativ('semantic'), ...hoer },
        ProMeaning: { getState: () => nativ('meaning'), install: (a) => nativ('laden:' + a.stage), markLoading: () => nativ('meaning'), markLoaded: () => nativ('meaning'), ...hoer },
        ProSpeech: { listen: async () => ({ cancelled: true }), ...hoer },
        ModellAblage: { stand: () => nativ('ablage'), info: async () => ({ da: false }), pruefsumme: async () => ({ sha256: '' }), isolation: async () => ({}), wahl: async () => { throw Error('abgebrochen'); } } } };
    });
    const auf = async () => { await page.goto(url); await page.waitForFunction(() => window.PBMeaning && window.PBSemantic && document.querySelector('#pb-meaning')?.dataset.state && typeof db !== 'undefined' && db); await page.evaluate(() => PBWorkspace.navigate('settings')); await page.waitForTimeout(700); };
    const bild = () => page.evaluate(() => { const b = document.querySelector('#pb-meaning'), s = document.querySelector('#pb-semantic'), sicht = (k, n) => { const e = k.querySelector(n); return !!e && !e.hidden; };
      return { stufe: b.querySelector('[role=radio][aria-checked=true]')?.dataset.stufe, zustand: b.dataset.state, text: b.querySelector('[data-m=text]').textContent, laden: sicht(b, '[data-meaning=load]'), nachsehen: sicht(b, '[data-meaning=nachsehen]'),
        klein: s.dataset.state, kleinText: s.querySelector('[data-s=text]').textContent, kleinLaden: sicht(s, '[data-semantic=load]'), kleinNachsehen: sicht(s, '[data-semantic=check]') }; });
    await auf(); await page.evaluate(() => PBMeaning.waehlen('mittel')); const v80 = await bild();
    N.fassung = '1.0.81'; await auf(); const v81 = await bild();
    ok('B: Fassung hochgesetzt, Modell noch da: Stufe Mittel gewählt und geladen, nichts neu zu laden', v80.stufe === 'mittel' && v81.stufe === 'mittel' && !v81.laden && !v81.kleinLaden && v81.klein === 'ready' && !N.geladen.length, { v80, v81 });
    await page.evaluate(() => localStorage.removeItem('pb_meaning_stufe_v1')); await auf(); const ohneZettel = await bild();
    ok('B: ist der Merkzettel weg, gilt die einzige geladene Stufe wieder', ohneZettel.stufe === 'mittel' && await page.evaluate(() => localStorage.getItem('pb_meaning_stufe_v1')) === 'mittel', ohneZettel);
    await page.evaluate(() => PBMeaning.waehlen('')); await auf(); const aus = await bild(); ok('B: ausdrücklich „Aus“ bleibt aus', aus.stufe === '', aus);
    await page.evaluate(() => PBMeaning.waehlen('mittel'));
    // Karte gezogen
    await page.evaluate(() => localStorage.setItem('pb_sprache_v1', JSON.stringify({ weg: 'geraet', stufe: 'gross', jeSprache: {} })));
    N.klein = { installed: false, fern: 'fern' }; N.mittel = { installed: false, fern: 'fern', ort: '' }; N.lage = 'fern'; await auf(); const fern = await bild();
    ok('B: Karte gezogen: beide Kästen sagen es ruhig, kein „Modell laden“, die Stufe bleibt gewählt', fern.stufe === 'mittel' && /nicht erreichbar.*ohne neues Laden/.test(fern.text) && !fern.laden && fern.nachsehen && /nicht erreichbar/.test(fern.kleinText) && !fern.kleinLaden && fern.kleinNachsehen && fern.klein === 'fern', fern);
    const spr = await page.evaluate(() => ({ merk: JSON.parse(localStorage.getItem('pb_sprache_v1')), text: document.querySelector('#pb-spracherkennung [data-sr-fern]')?.textContent || '', laden: document.querySelectorAll('#pb-spracherkennung [data-sr=laden]').length }));
    ok('B: die gewählte Stufe der Spracherkennung springt dabei nicht zurück, nichts wird zum Laden angeboten', spr.merk.weg === 'geraet' && spr.merk.stufe === 'gross' && /nicht erreichbar/.test(spr.text) && spr.laden === 0, spr);
    fragen.length = 0; const grund = await page.evaluate(() => PBSemantic.ensureModel().then(() => 'da', (e) => e.message)); ok('B: ein Schritt, der das Modell braucht, nennt die Karte und fragt nicht nach dem Laden', /nicht erreichbar/.test(grund) && !fragen.length, { grund, fragen });
    N.klein.installed = N.mittel.installed = true; N.klein.fern = N.mittel.fern = ''; N.mittel.ort = 'ablage'; await page.locator('#pb-meaning [data-meaning=nachsehen]').click(); await page.locator('#pb-semantic [data-semantic=check]').click(); await page.waitForTimeout(400); const wieder = await bild();
    ok('B: Karte wieder da: „Noch einmal nachsehen“ genügt, nichts wurde geladen', wieder.zustand !== 'fern' && !wieder.laden && wieder.klein === 'ready' && !N.geladen.length, { wieder, geladen: N.geladen });
    N.klein = { installed: false, fern: 'erlaubnis' }; N.lage = 'erlaubnis'; await auf(); const erl = await bild(); ok('B: hat Android die Erlaubnis zurückgenommen, steht genau das da', /Erlaubnis für den Ordner zurückgenommen/.test(erl.kleinText) && !erl.kleinLaden, erl);
    N.klein = { installed: false, fern: '' }; N.mittel = { installed: false, fern: '', ort: '' }; N.lage = 'keine'; await auf(); const neu = await bild(); ok('B: nie geladen: dann wie bisher „Modell laden“', neu.kleinLaden && neu.laden && neu.klein === 'none', neu);
    ok('B: keine Seitenfehler', !fehler.length, fehler); await context.close();
  }

  /* ---------- C: die Fingerabdrücke der Modelle ---------- */
  // Ändert sich hier etwas, gilt jedes schon geladene Modell nach dem Update als fehlend und müsste neu geladen werden (SemanticModel.installed).
  // Nur bewusst ändern – dann mit Übernahme der alten Dateien und neuem Wert hier.
  const abdruck = async (d) => { const p = JSON.parse(await readFile(new URL('./' + d, import.meta.url), 'utf8')); return digest(JSON.stringify([p.library.files, p.library.version, p.model?.files, p.model?.revision, Object.entries(p.models || {}).map(([k, m]) => [k, m.files, m.revision])])); };
  const jetzt = [await abdruck('semantic-model.json'), await abdruck('meaning-models.json')];
  ok('C: die Fingerabdrücke der Modelle sind dieselben wie in 1.0.79, ein Update macht nichts Geladenes ungültig', jetzt.join() === '36e6e94a905c9508628ce22999d998a7663b614b963e8d1db1287e69595bc1bc,654a4ae6274d73da8d8fd461a293e234239f8bb72752f541db95ece342a82010', jetzt);
} finally { await browser.close(); server.close(); }
console.log(`test-einmal-modell: ${n - rot} bestanden, ${rot} ROT`); if (rot) process.exitCode = 1;
