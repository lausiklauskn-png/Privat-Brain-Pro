// Probe Holen (1.0.81, Klaus 25.12.2026 über HS-WPP): Solange Briefe geholt werden, bleiben Bildschirm und App wach (Android: Brücke und
// Vordergrund-Dienst, sonst Wake Lock der Seite); „noch k von n · etwa m min“; die Schlussmeldung bleibt stehen, auch über einen Neustart;
// verschiedene .eml-Dateien mit gleichem Kopf und Textanfang werden zwei Einträge; Datenträger heißen, wie Android sie nennt.
// Gebaute App, gestellte Brücken, erfundene Daten, kein Gerät. GEGEN=1: nur GRÜN/ROT je Zeile.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www'); let n = 0, rot = 0;
const ok = (name, wert, info) => {
  n++; if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? '').slice(0, 400))); if (!wert) rot++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 900) : '')); console.log('✓ ' + name);
};
const digest = (x) => createHash('sha256').update(x).digest('hex');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html')); if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); } res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const TRAEGER = 'Extreme SSD', EIGEN = TRAEGER + '/Family_Projekt_de', ANDERER = TRAEGER + '/Meine Familienakte';
const ANFANG = 'Sehr geehrte Damen und Herren, hiermit bestaetigen wir den Eingang Ihres Schreibens. '.repeat(60);   // über 4000 Zeichen gleich
const eml = (ende, id) => Buffer.from(`From: Amt Beispielstadt <amt@example.invalid>\r\nTo: Mara Testfeld <mara@example.invalid>\r\nSubject: Eingangsbestaetigung\r\nDate: Mon, 02 Nov 2026 10:00:00 +0100\r\n${id ? 'Message-ID: ' + id + '\r\n' : ''}Content-Type: text/plain; charset=utf-8\r\n\r\n${ANFANG}${ende}\r\n`);
const mails = [['Bescheid-1.eml', eml('Aktenzeichen Alpha')], ['Bescheid-2.eml', eml('Aktenzeichen Beta')], ['Bescheid-3.eml', eml('Aktenzeichen Gamma')]];

async function seite({ native = true, dateien, langsam = 0 }) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 900 } }), page = await ctx.newPage(), Z = { fehler: [], wach: [], dienst: [], quittiert: [], offen: false, antworten: [], halt: null }; page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => Z.fehler.push(e.message));
  await page.route('**/*', (r) => (/^(blob|data):/.test(r.request().url()) || r.request().url().startsWith(url) ? r.continue() : r.abort()));
  const saved = new Map(); Z.liste = new Map();
  Z.legen = (paare) => paare.forEach(([name, bytes]) => { const i = 'e' + (Z.zaehler = (Z.zaehler || 0) + 1), sha = digest(bytes); Z.liste.set(i, { entryId: i, bytes, vertrag: { vertrag: 'familienakte-uebergabe/1', id: 'fa-' + i, quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'akte-' + i, name, mime: name.endsWith('.eml') ? 'message/rfc822' : 'text/plain', groesse: bytes.length, sha256: sha } }); });
  Z.legen(dateien);
  await page.exposeFunction('proFixture', async (method, a = {}) => {
    if (method === 'state') return { configured: true, unlocked: true, location: 'sdcard', datentraeger: TRAEGER, folder: 'Private Brain', pfad: 'Family_Projekt_de/Private Brain', reachable: true };
    if (method === 'tresorZustand') return { uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, vorhanden: true, fachDa: true, kennung: 'eigener-tresor', ordner: 'Family_Projekt_de', ort: EIGEN, eingezogen: false };
    if (method === 'volumes') return { items: [{ id: 'primary', label: 'Interner Speicher', removable: false, primary: true }, { id: 'AAAA-1111', label: TRAEGER, removable: true, primary: false }] };
    if (method === 'bildschirmWach') { Z.wach.push(a.an); return { an: a.an }; }
    if (method === 'attachments') return { items: [] }; if (method === 'catalogInfo') return { exists: false }; if (method.startsWith('catalog')) return method === 'catalogBegin' ? { ticket: 't' } : {};
    if (method === 'tresorEinmal') { if (a.aktion === 'schliessen') { Z.offen = false; return {}; } Z.offen = true; return { ort: ANDERER, kennung: 'anderer-tresor', anzahl: Z.liste.size }; }
    if (method === 'tresorUebergabe') {
      if (a.vaultId === 'eigener-tresor') return { items: [] };
      if (a.aktion === 'eingang') return { items: [...Z.liste.values()].map(({ bytes, ...x }) => x) };
      const b = Z.liste.get(a.entryId), m = b.vertrag;
      if (a.aktion === 'lesen') { if (langsam) await new Promise((r) => setTimeout(r, langsam)); saved.set(m.sha256, { meta: { hash: m.sha256, size: m.groesse, name: m.name, type: m.mime }, bytes: b.bytes }); return { entryId: b.entryId, originalHash: m.sha256, vertrag: m }; }
      if (a.aktion === 'quittieren') { Z.liste.delete(a.entryId); Z.quittiert.push(a.entryId); return { stand: 'im-eingang' }; }
    }
    return {};
  });
  await page.exposeFunction('filesFixture', async (method, a = {}) => { if (method === 'listOriginals') return { items: [...saved.keys()] }; if (method === 'beginImport') { if (saved.has(a.hash)) return { stored: true }; throw Error('fehlt'); } if (method === 'originalInfo') return saved.get(a.hash)?.meta || { missing: true }; if (method === 'readOriginal') return { data: Buffer.from(saved.get(a.hash).bytes.subarray(a.offset, a.offset + 262144)).toString('base64') }; return {}; });
  await page.exposeFunction('dienst', (was, a) => { Z.dienst.push([was, a]); return was === 'beginnen' ? { geschuetzt: true } : {}; });
  await page.addInitScript((native) => {
    try { localStorage.setItem('pb_lang', 'de'); } catch {}
    window.PB_PROBE = true;
    const v = ['state', 'volumes', 'attachments', 'catalogBegin', 'catalogAppend', 'catalogFinish', 'catalogAbort', 'catalogInfo', 'catalogRead', 'tresorZustand', 'tresorEinziehen', 'tresorSperren', 'tresorUebergabe', 'tresorEinmal', ...(native ? ['bildschirmWach'] : [])];
    const P = { ProVault: Object.fromEntries(v.map((m) => [m, (a) => proFixture(m, a)])), ProFiles: Object.fromEntries(['listOriginals', 'beginImport', 'appendImport', 'finishImport', 'abortImport', 'originalInfo', 'readOriginal'].map((m) => [m, (a) => filesFixture(m, a)])) };
    if (native) P.ProHintergrund = { ...Object.fromEntries(['beginnen', 'stand', 'ende', 'aufraeumen'].map((m) => [m, async (a) => dienst(m, a)])), addListener(_, fn) { window.dienstAbbruch = fn; return { remove() {} }; } };
    window.Capacitor = { ...(native ? { isNativePlatform: () => true, getPlatform: () => 'android' } : {}), Plugins: P };
    window.staende = []; window.sperren = [];
    if (!native) Object.defineProperty(navigator, 'wakeLock', { value: { request: async (art) => { sperren.push('an:' + art); return { addEventListener() {}, release: async () => { sperren.push('aus'); } }; } } });
  }, native);
  Z.auf = async () => { await page.goto(url); await page.waitForFunction(() => window.PBProVerbund && window.PBHolen && typeof db !== 'undefined' && db && window.PBOriginals && document.querySelector('#pro-verbund button'));
    await page.evaluate(() => { new MutationObserver(() => { const t = document.querySelector('#pb-activity:not([hidden]) .pb-activity-text')?.textContent || ''; if (/noch \d+ von/.test(t) && staende.at(-1) !== t) staende.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true }); PBWorkspace.navigate('settings'); }); };
  Z.holen = async () => { await page.evaluate(() => { window.holt = PBProVerbund.einmalHolen(); }); await page.locator('dialog[data-pro-einmal] [data-einmal=ja]').click(); };
  Z.fertig = () => page.evaluate(() => window.holt);
  Z.karte = () => page.evaluate(() => { const k = document.querySelector('#pbHolenFertig'); return k && k.offsetParent ? k.querySelector('p').textContent : ''; });
  await Z.auf(); return { page, Z, ctx };
}
try {
  /* ---------- A: Android ---------- */
  {
    const gleich = Buffer.from('Erfundener Brief, zweimal abgelegt'), dateien = [...Array.from({ length: 8 }, (_, i) => [`Brief.txt`, Buffer.from(ANFANG + 'Nummer ' + i)]), ['Kopie-A.txt', gleich], ['Kopie-B.txt', gleich]];
    const { page, Z, ctx } = await seite({ dateien, langsam: 700 });
    ok('A: vor dem Holen ist nichts wach und kein Dienst gestartet', !Z.wach.includes(true) && !Z.dienst.some(([w]) => w === 'beginnen'), { w: Z.wach, d: Z.dienst });
    await Z.holen(); await page.waitForFunction(() => staende.length > 1);
    ok('A: beim Holen bleibt der Bildschirm an, und der Vordergrund-Dienst läuft', Z.wach.at(-1) === true && Z.dienst.filter(([w]) => w === 'beginnen').length === 1 && Z.dienst.find(([w]) => w === 'beginnen')[1].titel === 'Briefe werden geholt', { w: Z.wach, d: Z.dienst });
    await page.waitForFunction(() => staende.some((t) => / · /.test(t))); if (process.env.BILDER) await page.screenshot({ path: process.env.BILDER + '/holen-laeuft.png' });
    await Z.fertig(); await page.waitForTimeout(1300); const st = await page.evaluate(() => staende), zahl = st.map((t) => +/noch (\d+) von 10/.exec(t)?.[1]);
    ok('A: die Zahl läuft rückwärts von 10 bis 1', zahl[0] >= 9 && zahl.at(-1) === 1 && zahl.every((x, i) => !i || x < zahl[i - 1] || x === zahl[i - 1]), st);
    ok('A: die Restzeit steht erst nach einigen Dateien da', st.every((t) => +/noch (\d+)/.exec(t)[1] <= 5 || !t.includes(' · ')) && st.at(-1).endsWith(' · unter 1 min'), st);
    ok('A: die Mitteilung zeigt denselben Stand', Z.dienst.some(([w, a]) => w === 'stand' && a.n === 10 && a.i > 0 && /noch \d+ von 10/.test(a.text)), Z.dienst);
    ok('A: danach ist der Bildschirm wieder frei und der Dienst beendet', Z.wach.at(-1) === false && Z.dienst.at(-1)[0] === 'ende', { w: Z.wach, d: Z.dienst.at(-1) });
    const k1 = await Z.karte(); ok('A: die Schlussmeldung nennt Zahl, Ort und dass nichts offen ist', k1.includes('Geholt: 10 von 10, aus ' + ANDERER) && k1.includes('Nichts ist offen geblieben.'), k1);
    ok('A: byte-gleiche Dateien werden genannt (ein Eintrag weniger)', k1.includes('1 Datei kam mit genau gleichem Inhalt zweimal') && await page.evaluate(() => CATALOG.length) === 9, k1);
    if (process.env.BILDER) await page.screenshot({ path: process.env.BILDER + '/holen-fertig.png' });
    ok('A: am Handy läuft nichts aus dem Bild', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#pbHolenFertig *')].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)));
    await page.waitForTimeout(4500); const spaeter = await Z.karte(); await Z.auf(); const neu = await Z.karte();
    ok('A: sie bleibt stehen, auch nach einem Neustart', spaeter === k1 && neu === k1, { spaeter, neu });
    // zweites Holen, aus der Mitteilung abgebrochen
    Z.legen(Array.from({ length: 6 }, (_, i) => [`Nachzug-${i}.txt`, Buffer.from('Nachzug ' + i)])); await Z.holen(); await page.waitForFunction(() => staende.some((t) => /noch [45] von 6/.test(t)));
    const id = Z.dienst.filter(([w]) => w === 'beginnen').at(-1)[1].id; await page.evaluate((id) => dienstAbbruch({ id, grund: 'mitteilung' }), id); await Z.fertig(); await page.waitForTimeout(200);
    const rest = Z.liste.size, k2 = await Z.karte();
    ok('A: „Abbrechen“ in der Mitteilung hält an, der Rest bleibt im Tresor und wird genannt', rest > 0 && rest < 6 && k2.includes(`Geholt: ${6 - rest} von 6`) && k2.includes(`Noch offen: ${rest}.`), { rest, k2 });
    ok('A: insgesamt zählt über beide Male', k2.includes(`Insgesamt aus diesem Tresor da: ${16 - rest}.`), k2);
    await page.locator('[data-holen=zu]').click(); const weg = await Z.karte(); await Z.auf(); ok('A: „Schließen“ nimmt sie weg, auch nach dem Neustart', weg === '' && await Z.karte() === '');
    /* Datenträger */
    const ortText = await page.evaluate(() => ({ stand: document.querySelector('#vaultStatus').textContent, verbund: document.querySelector('#pro-verbund .pv-zustand').textContent }));
    ok('A: der Datenträger heißt, wie Android ihn nennt, nicht „SD-Karte“', ortText.stand.startsWith(TRAEGER) && !ortText.stand.includes('SD-Karte') && ortText.verbund.includes(EIGEN), ortText);
    await page.evaluate(() => document.querySelector('#vault-choose').click()); const wahl = await page.locator('.native-vault-where').textContent();
    ok('A: auch in der Auswahl des Speicherorts', wahl.includes(TRAEGER) && !/SD-Karte – /.test(wahl), wahl);
    ok('A: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
  }
  /* ---------- B: ohne Android-Brücke (Windows, Browser): Wake Lock der Seite ---------- */
  {
    const { page, Z, ctx } = await seite({ native: false, dateien: [['a.txt', Buffer.from('a eins')], ['b.txt', Buffer.from('b zwei')]], langsam: 200 });
    await Z.holen(); await Z.fertig(); await page.waitForTimeout(200); const s = await page.evaluate(() => sperren);
    ok('B: ohne Brücke hält die Seite den Bildschirm wach und gibt ihn danach frei', s.join() === 'an:screen,aus', s); ok('B: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
  }
  /* ---------- C: .eml ---------- */
  {
    const { page, Z, ctx } = await seite({ dateien: mails });
    const eintraege = () => page.evaluate(() => CATALOG.filter((r) => r.mail).map((r) => ({ hash: r.hash, name: r.localSource?.name })));
    await Z.holen(); await Z.fertig(); const c1 = await eintraege();
    ok('C: drei verschiedene .eml mit gleichem Kopf und Textanfang ergeben drei Einträge', c1.length === 3 && new Set(c1.map((x) => x.name)).size === 3, c1);
    const roh = await page.evaluate(async () => { const r = []; for (const x of CATALOG.filter((y) => y.mail)) r.push(((await PBMail.getRaw(x.hash)) || '').match(/Aktenzeichen (\w+)/)?.[1] || ''); return r; });
    await Z.auf(); const roh2 = await page.evaluate(async () => { const r = []; for (const x of CATALOG.filter((y) => y.mail)) r.push(((await PBMail.getRaw(x.hash)) || '').match(/Aktenzeichen (\w+)/)?.[1] || ''); return r; });
    ok('C: jeder Eintrag öffnet sein eigenes Original, auch nach dem Neustart', roh.sort().join() === 'Alpha,Beta,Gamma' && roh2.sort().join() === 'Alpha,Beta,Gamma', { roh, roh2 });
    Z.legen(mails); await Z.holen(); await Z.fertig(); ok('C: dieselben Dateien noch einmal geholt ergeben keine Doppelten', (await eintraege()).length === 3, await eintraege());
    // dieselbe Mail in zwei Abschriften (gleiche Message-ID, eine Kopfzeile mehr)
    const eine = eml('Einzeln', '<eine@example.invalid>').toString().replace('Eingangsbestaetigung', 'Einladung');
    Z.legen([['Einladung.eml', Buffer.from(eine)], ['Einladung-Abschrift.eml', Buffer.from('Received: von irgendwo\r\n' + eine)]]); await Z.holen(); await Z.fertig();
    ok('C: dieselbe Mail in zwei Abschriften (gleiche Message-ID) kommt nicht doppelt', (await eintraege()).length === 4, await eintraege());
    // Alter Stand: Einträge bis 1.0.80 kennen die Prüfsumme der Datei nur über ihr Original
    await page.evaluate(async () => { for (const r of CATALOG.filter((x) => x.mail)) { delete r.mailDatei; delete r.mailDateiId; await idbPut('catalog', r); } });
    Z.legen([mails[0], ['Bescheid-4.eml', eml('Aktenzeichen Delta')]]); await Z.holen(); await Z.fertig();
    ok('C: neben Einträgen aus 1.0.80 kommt eine andere Datei dazu, dieselbe nicht', (await eintraege()).length === 5, await eintraege());
    // Aus dem Postfach bekannt (Eintrag ohne Datei): die .eml derselben Mail gehört dazu
    await page.evaluate(async (t) => { const m = PBMail.parseEml(t); await PBMail.addEntry(m, null); }, eine.replace('Einladung', 'Postfach')); Z.legen([['Postfach.eml', Buffer.from(eine.replace('Einladung', 'Postfach'))]]); await Z.holen(); await Z.fertig();
    ok('C: die .eml einer Mail, die schon aus dem Postfach da ist, kommt nicht doppelt', (await eintraege()).length === 6, await eintraege());
    ok('C: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
  }
} finally { await browser.close(); server.close(); }
console.log(`test-holen: ${n - rot} bestanden, ${rot} ROT`); if (rot) process.exitCode = 1;
