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
  Z.legen = (paare) => paare.forEach(([name, bytes, mehr = {}]) => { const i = 'e' + (Z.zaehler = (Z.zaehler || 0) + 1), sha = digest(bytes); Z.liste.set(i, { entryId: i, bytes, vertrag: { vertrag: 'familienakte-uebergabe/1', id: 'fa-' + i, quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'akte-' + i, name, mime: name.endsWith('.eml') ? 'message/rfc822' : name.endsWith('.pdf') ? 'application/pdf' : name.endsWith('.json') ? 'application/json' : 'text/plain', ...mehr, groesse: bytes.length, sha256: sha } }); });
  Z.legen(dateien);
  await page.exposeFunction('proFixture', async (method, a = {}) => {
    if (method === 'state') return { configured: true, unlocked: true, location: 'sdcard', datentraeger: TRAEGER, folder: 'Private Brain', pfad: 'Family_Projekt_de/Private Brain', reachable: true };
    if (method === 'tresorZustand') return { uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, vorhanden: true, fachDa: true, offen: !Z.gesperrt, kennung: 'eigener-tresor', ordner: 'Family_Projekt_de', ort: EIGEN, eingezogen: false };
    if (method === 'volumes') return { items: [{ id: 'primary', label: 'Interner Speicher', removable: false, primary: true }, { id: 'AAAA-1111', label: TRAEGER, removable: true, primary: false }] };
    if (method === 'bildschirmWach') { Z.wach.push(a.an); return { an: a.an }; }
    if (method === 'attachments') return { items: [] }; if (method === 'catalogInfo') return { exists: false }; if (method.startsWith('catalog')) return method === 'catalogBegin' ? { ticket: 't' } : {};
    if (method === 'tresorEinmal') { if (a.aktion === 'schliessen') { Z.offen = false; return {}; } Z.offen = true; return { ort: ANDERER, kennung: 'anderer-tresor', anzahl: Z.liste.size, briefe: [...Z.liste.values()].filter((x) => x.vertrag.name !== 'organizer-index.json').length }; }
    if (method === 'tresorUebergabe') {
      if (a.vaultId === 'eigener-tresor' && !Z.eigen) return { items: [] };
      if (a.aktion === 'eingang') return { items: [...Z.liste.values()].map(({ bytes, ...x }) => x) };
      const b = Z.liste.get(a.entryId), m = b.vertrag;
      if (a.aktion === 'lesen') { (Z.holtLesen = Z.holtLesen || []).push(m.name); if (langsam) await new Promise((r) => setTimeout(r, langsam)); saved.set(m.sha256, { meta: { hash: m.sha256, size: m.groesse, name: m.name, type: m.mime }, bytes: b.bytes }); return { entryId: b.entryId, originalHash: m.sha256, vertrag: m }; }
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
    await page.evaluate(() => { new MutationObserver(() => { const t = document.querySelector('#pb-activity:not([hidden]) .pb-activity-text')?.textContent || ''; if (/Noch \d+ von/.test(t) && staende.at(-1) !== t) staende.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true }); PBWorkspace.navigate('settings'); }); };
  Z.holen = async () => { await page.evaluate(() => { window.holt = PBProVerbund.einmalHolen(); }); await page.locator('dialog[data-pro-einmal] [data-einmal=ja]').click(); };
  Z.fertig = () => page.evaluate(() => window.holt);
  Z.karte = () => page.evaluate(() => { const k = document.querySelector('#pbHolenFertig'); return k && k.offsetParent ? k.querySelector('p').textContent : ''; });
  await Z.auf(); return { page, Z, ctx };
}
const teil = (x) => !process.env.TEIL || process.env.TEIL.includes(x);   // nur für die Gegenprobe
try {
  /* ---------- A: Android ---------- */
  if (teil('A')) {
    const gleich = Buffer.from('Erfundener Brief, zweimal abgelegt'), dateien = [...Array.from({ length: 8 }, (_, i) => [`Brief.txt`, Buffer.from(ANFANG + 'Nummer ' + i)]), ['Kopie-A.txt', gleich], ['Kopie-B.txt', gleich]];
    const { page, Z, ctx } = await seite({ dateien, langsam: 700 });
    ok('A: vor dem Holen ist nichts wach und kein Dienst gestartet', !Z.wach.includes(true) && !Z.dienst.some(([w]) => w === 'beginnen'), { w: Z.wach, d: Z.dienst });
    await Z.holen(); await page.waitForFunction(() => staende.length > 1);
    ok('A: beim Holen bleibt der Bildschirm an, und der Vordergrund-Dienst läuft', Z.wach.at(-1) === true && Z.dienst.filter(([w]) => w === 'beginnen').length === 1 && Z.dienst.find(([w]) => w === 'beginnen')[1].titel === 'Briefe werden geholt', { w: Z.wach, d: Z.dienst });
    await page.waitForFunction(() => staende.some((t) => / · /.test(t))); if (process.env.BILDER) await page.screenshot({ path: process.env.BILDER + '/holen-laeuft.png' });
    await Z.fertig(); await page.waitForTimeout(1300); const st = await page.evaluate(() => staende), zahl = st.map((t) => +/Noch (\d+) von 10/.exec(t)?.[1]);
    ok('A: die Zahl läuft rückwärts von 10 bis 1', zahl[0] >= 9 && zahl.at(-1) === 1 && zahl.every((x, i) => !i || x < zahl[i - 1] || x === zahl[i - 1]), st);
    ok('A: die Restzeit steht erst nach einigen Dateien da', st.every((t) => +/Noch (\d+)/.exec(t)[1] <= 5 || !t.includes(' · ')) && st.at(-1).endsWith(' · unter 1 min'), st);
    ok('A: die Mitteilung zeigt denselben Stand', Z.dienst.some(([w, a]) => w === 'stand' && a.n === 10 && a.i > 0 && /Noch \d+ von 10/.test(a.text)), Z.dienst);
    ok('A: danach ist der Bildschirm wieder frei und der Dienst beendet', Z.wach.at(-1) === false && Z.dienst.at(-1)[0] === 'ende', { w: Z.wach, d: Z.dienst.at(-1) });
    const k1 = await Z.karte(); ok('A: die Schlussmeldung nennt Zahl, Ort und dass nichts offen ist', k1.includes('Geholt: 10 von 10, aus ' + ANDERER) && k1.includes('Nichts ist offen geblieben.'), k1);
    ok('A: byte-gleiche Dateien werden genannt (ein Eintrag weniger)', k1.includes('1 Datei kam mit genau gleichem Inhalt zweimal') && await page.evaluate(() => CATALOG.length) === 9, k1);
    if (process.env.BILDER) await page.screenshot({ path: process.env.BILDER + '/holen-fertig.png' });
    ok('A: am Handy läuft nichts aus dem Bild', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#pbHolenFertig *')].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)));
    await page.waitForTimeout(4500); const spaeter = await Z.karte(); await Z.auf(); const neu = await Z.karte();
    ok('A: sie bleibt stehen, auch nach einem Neustart', spaeter === k1 && neu === k1, { spaeter, neu });
    // zweites Holen, aus der Mitteilung abgebrochen
    Z.legen(Array.from({ length: 6 }, (_, i) => [`Nachzug-${i}.txt`, Buffer.from('Nachzug ' + i)])); await Z.holen(); await page.waitForFunction(() => staende.some((t) => /Noch [45] von 6/.test(t)));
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
  /* ---------- D: erst ablegen, dann lesen ---------- */
  if (teil('D')) {
    const pdf = (i) => Buffer.from(`%PDF-1.4\n% erfunden ${i}\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n2 0 obj\n<</Type/Pages/Kids[3 0 R 3 0 R]/Count 2>>\nendobj\n3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>\nendobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`);
    const { page, Z, ctx } = await seite({ dateien: Array.from({ length: 6 }, (_, i) => [`Scan-${i}.pdf`, pdf(i)]), langsam: 150 });
    const vorlesen = () => page.evaluate(() => { window.gelesen = []; window.hoehen = new Set(); window.stapel = 0; window.nebenSah = new Set();
      window.readContent = async (f) => { const a = PBActivity.start({ label: 'Texterkennung · Lesedurchgang 1' }); gelesen.push([f.name, CATALOG.length, window.PBSammelt === true]); await new Promise((r) => setTimeout(r, 400)); a.finish(); return f.name === 'Scan-5.pdf' ? { text: '', via: 'nur Name/Metadaten' } : { text: 'Erfundener Brieftext ' + f.name + ' Kennwort' + f.name.replace(/\D/g, ''), via: 'Texterkennung' }; };
      const pr = PBCheck.checkFile; window.geprueft = [];
      new MutationObserver(() => { const z = document.querySelector('#pb-activity.pb-activity-fest:not([hidden])'); if (z) { hoehen.add(Math.round(z.getBoundingClientRect().height)); const n = z.querySelector('.pb-activity-neben').textContent; if (n) nebenSah.add(n); } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
    await vorlesen(); await Z.holen(); await page.waitForFunction(() => document.querySelector('#pb-activity.pb-activity-fest .pb-activity-stop:not([hidden])'));
    const knopf = await page.locator('.pb-activity-stop').textContent(); await Z.fertig(); const d1 = await page.evaluate(() => ({ da: CATALOG.length, offen: PBNachlesen.offen(), geprueft: CATALOG.filter((r) => r.pruefung).length }));
    ok('D: beim Holen wird nur abgelegt, gelesen wird erst danach', d1.da === 6 && d1.offen >= 5 && d1.geprueft <= 1 && await page.evaluate(() => gelesen.every(([, da, holt]) => da === 6 && !holt)), d1);
    ok('D: der Knopf sagt, was er anhält', knopf === 'Holen anhalten', knopf);
    await page.waitForFunction(() => gelesen.length >= 2); const k = await Z.karte(); ok('D: die Schlussmeldung steht schon da und nennt das Lesen', k.includes('Geholt: 6 von 6') && /Alle Dateien liegen sicher da\. Die Texte werden noch gelesen: \d offen\./.test(k), k);
    const beim = await page.evaluate(() => ({ stop: document.querySelector('.pb-activity-stop').textContent, zeile: document.querySelector('.pb-activity-text').textContent, h: [...hoehen], neben: [...nebenSah], ocr: !!document.querySelector('.pb-ocr-status:not([hidden])') }));
    ok('D: die feste Zeile zählt Briefe, die Texterkennung steht klein dabei, die Höhe bleibt gleich', /^Texte lesen: noch \d von 6/.test(beim.zeile) && beim.neben.includes('Texterkennung · Lesedurchgang 1') && beim.h.length === 1 && !beim.ocr, beim);
    if (process.env.BILDER) await page.screenshot({ path: process.env.BILDER + '/nachlesen.png' });
    await page.locator('.pb-activity-stop').click(); await page.waitForFunction(() => !PBNachlesen.laeuft() && !document.querySelector('#pb-activity.pb-activity-fest:not([hidden])')); await page.waitForTimeout(600);
    const h = await page.evaluate(() => ({ n: gelesen.length, offen: PBNachlesen.offen() })), kh = await Z.karte();
    ok('D: „Lesen anhalten“ hält nach dem laufenden Brief an und bietet „Weiter lesen“', beim.stop === 'Lesen anhalten' && h.offen > 0 && h.offen < 6 && kh.includes(`Noch nicht gelesen: ${h.offen}.`) && await page.locator('[data-holen=weiter]').isVisible(), { h, kh });
    await Z.auf(); await page.evaluate(() => PBNachlesen.anhalten()); await page.waitForTimeout(3500);   // das Weiterlesen beim Öffnen käme nach 2,5 s
    ok('D: wer gleich nach dem Öffnen anhält, bei dem bleibt es angehalten', await page.evaluate((n) => !PBNachlesen.laeuft() && PBNachlesen.offen() === n && !document.querySelector('#pb-activity.pb-activity-fest:not([hidden])'), h.offen));
    await Z.auf(); await vorlesen(); await page.waitForFunction(() => !PBNachlesen.offen() && !PBNachlesen.laeuft(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(300);
    const d2 = await page.evaluate(() => ({ n: gelesen.length, texte: CATALOG.filter((r) => /Kennwort\d/.test(r.snippet)).length, richtig: CATALOG.filter((r) => r.snippet).every((r) => r.snippet.includes(r.name)), geprueft: CATALOG.filter((r) => r.pruefung).length, treffer: search('Kennwort3', null)[0]?.r.name, gespeichert: 0 }));
    d2.gespeichert = await page.evaluate(async () => (await idbGetAll('catalog')).filter((r) => /Kennwort/.test(r.snippet) && !r.nachlesen).length);
    ok('D: nach einem Neustart geht es von selbst weiter, nur mit dem Rest', d2.n === h.offen, { d2, h });
    ok('D: danach trägt jeder Brief seinen eigenen Text, ist geprüft, gespeichert und wird gefunden', d2.texte === 5 && d2.richtig && d2.geprueft === 6 && d2.treffer === 'Scan-3.pdf' && d2.gespeichert === 5, d2);
    const kf = await Z.karte(); ok('D: was ohne lesbaren Text blieb, steht am Ende da', kf.includes('1 Datei ohne lesbaren Text.') && !kf.includes('noch gelesen'), kf);
    ok('D: Briefe aus der Familienakte gehen nicht noch einmal durch „Stapel prüfen“', await page.evaluate(async () => (await PBStapel._alle()).length) === 0);
    // Nach dem Update: Scans ohne Text aus 1.0.80 und schon abgelegte Stapel
    await page.evaluate(async () => { for (const [i, r] of CATALOG.filter((x) => /Scan-[0-2]/.test(x.name)).entries()) { r.snippet = i ? '' : 'Aufgenommen am 01.11.2026'; r.via = 'nur Name/Metadaten'; r.pruefung = { zeit: 1, funde: [], angaben: [], hinweise: i === 1 ? [] : ['Bild nicht gelesen: Die letzte Texterkennung wurde unterbrochen. Starte sie bei Bedarf erneut'], ungeprueft: true }; await idbPut('catalog', r); }
      const eigen = { hash: 'e'.repeat(64), name: 'Eigenes-Foto.pdf', path: 'Eigenes-Foto.pdf', ext: 'pdf', type: 'application/pdf', snippet: '', summary: '', tf: {}, vector: [], nameTokens: [], dupes: [], tags: [], date: 1, size: 1 }; await idbPut('catalog', eigen); localStorage.removeItem('pb_nachlesen_alt_v1');
      const o = indexedDB.open('pb_stapel_v1'); const sdb = await new Promise((r) => { o.onsuccess = () => r(o.result); }); const t = sdb.transaction('stapel', 'readwrite'), s = t.objectStore('stapel'); const plan = { schnitte: {}, gruende: {}, weg: [], teile: [[0], [1]] };
      const h = CATALOG.filter((x) => /Scan-/.test(x.name)).map((x) => x.hash); s.put({ key: h[0].slice(0, 32), name: 'a.pdf', quelle: 'eingang', status: 'bereit', n: 2, plan, vorschlaege: [], abgelegt: [], bytes: new Uint8Array(1), zeit: 1 }); s.put({ key: h[1].slice(0, 32), name: 'b.pdf', quelle: 'eingang', status: 'wartet', n: 0, bytes: new Uint8Array(1), zeit: 2 });
      s.put({ key: h[2].slice(0, 32), name: 'c.pdf', quelle: 'tipp', status: 'bereit', n: 2, plan, vorschlaege: [], abgelegt: [], bytes: new Uint8Array(1), zeit: 3 }); await new Promise((r) => { t.oncomplete = r; }); sdb.close(); });
    await Z.auf(); await vorlesen(); await page.waitForFunction(() => gelesen.length >= 2 && !PBNachlesen.offen() && !PBNachlesen.laeuft(), null, { timeout: 12000 }).catch(() => {}); await page.waitForTimeout(300);
    const alt = await page.evaluate(() => ({ gelesen: gelesen.map(([x]) => x).sort(), gesperrt: CATALOG.filter((r) => (r.pruefung?.hinweise || []).some((x) => /unterbrochen/.test(x))).map((r) => r.name) }));
    ok('D: Scans aus dem Tresor, die 1.0.80 ohne Text aufgenommen hat, werden einmal von selbst nachgelesen, Eigenes nicht', alt.gelesen.filter((x) => /Scan-[0-2]/.test(x)).length === 2 && !alt.gelesen.includes('Eigenes-Foto.pdf') && !alt.gesperrt.length, alt);
    await Z.auf(); await vorlesen(); await page.waitForTimeout(3500); ok('D: das geschieht nur einmal, nicht bei jedem Start', await page.evaluate(() => gelesen.length) === 0);
    const chip = page.locator('#pbStapelMeldung'), c1 = await chip.textContent(), da = await page.evaluate(() => CATALOG.length), karteWeg = await page.evaluate(() => document.querySelector('[data-st-weg]')?.textContent);
    ok('D: Stapel, deren Brief schon abgelegt ist, gelten nicht als „bereit zum Prüfen“; ein selbst gewählter Stapel schon', c1 === '2 Briefe bereit zum Prüfen' && karteWeg === '2 Stapel sind schon abgelegt · Entfernen', { c1, karteWeg });
    await page.evaluate(() => document.querySelector('[data-st-weg]').click()); await page.waitForFunction(() => document.querySelector('[data-st-weg]').hidden);
    ok('D: „Entfernen“ nimmt nur die wartenden Stapel weg, Einträge und Originale bleiben', await page.evaluate(async () => (await PBStapel._alle()).map((s) => s.name).join()) === 'c.pdf' && await page.evaluate(() => CATALOG.length) === da && await page.evaluate(async () => !!(await resolveFile(CATALOG.find((x) => /Scan-/.test(x.name))))));
    // Eine Datei, an der die App immer wieder stirbt, hält die übrigen nicht auf
    await page.evaluate(async () => { const r = CATALOG.find((x) => x.name === 'Scan-1.pdf'); r.snippet = ''; r.nachlesen = 3; delete r.pruefung; await idbPut('catalog', r); gelesen = []; await PBNachlesen.lesen(); });
    ok('D: nach zwei gescheiterten Versuchen wird eine Datei übersprungen', await page.evaluate(() => gelesen.length === 0 && PBNachlesen.offen() === 0));
    ok('D: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
  }
  /* ---------- B: ohne Android-Brücke (Windows, Browser): Wake Lock der Seite ---------- */
  if (teil('B')) {
    const { page, Z, ctx } = await seite({ native: false, dateien: [['a.txt', Buffer.from('a eins')], ['b.txt', Buffer.from('b zwei')]], langsam: 200 });
    await Z.holen(); await Z.fertig(); await page.waitForTimeout(200); const s = await page.evaluate(() => sperren);
    ok('B: ohne Brücke hält die Seite den Bildschirm wach und gibt ihn danach frei', s.join() === 'an:screen,aus', s); ok('B: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
  }
  /* ---------- E: Titel für schon übernommene Briefe (Klaus' Lage am 25.12.2026: 175 von 557 mit 1.0.80 geholt, dann das Update) ---------- */
  if (teil('E')) {
    const ARTEN = ['Rechnung', 'Mahnung', 'Vertrag'], WER = ['Stadtwerke Beispielstadt', 'Beispielkasse', 'Musterversicherung'], N13 = 13, BEZUG = 'organizer-brief13';
    const brief = (i) => { const bytes = Buffer.from(`%PDF-1.4\n% erfundener Brief ${i}\n%%EOF\n`); return { i, name: `Brief ${i} von ${N13}.pdf`, bytes, sha: digest(bytes), art: ARTEN[i % 3], wer: WER[i % 3], datum: `2026-11-${String(i).padStart(2, '0')}`, text: `${WER[i % 3]}\nErfundener Text Nummer ${i}, Kennwort${i}x.` }; };
    const alle = Array.from({ length: N13 }, (_, k) => brief(k + 1)), titel = (b) => `${b.art} · ${b.wer} · ${b.datum.slice(8)}.11.2026`;
    const index = Buffer.from(JSON.stringify({ format: 'datei-organizer-index', fassung: 1, app: 'Familienakte', dateien: alle.map((b) => ({ name: b.name, sha256: b.sha, schriftstueck: b.art, absender: b.wer, datum: b.datum, kategorie: 'Wohnen', text: b.text })) }));
    /** Stand, wie ihn 1.0.80 hinterlässt: Einträge ohne Titel, Quittungen; halb = Eintrag da, Quittung noch offen, Brief noch im Fach. */
    const stand80 = (page, geholt, tresor, halb = []) => page.evaluate(async ({ geholt, tresor, halb, BEZUG }) => {
      for (const b of geholt) { const toks = tokens(b.name + ' ' + b.text); const r = { hash: b.sha, name: b.name, path: b.name, type: 'application/pdf', ext: 'pdf', date: 1, size: 9, snippet: b.text, ende: '', via: 'Bild', summary: 'x', vector: buildVector(toks), tf: termFreq(toks), nameTokens: tokens(b.name), category: 'Dokumente', dupes: [], tags: [], dirId: null, pruefung: { zeit: 1, funde: [], angaben: [], hinweise: [] } }; await idbPut('catalog', r); }
      const zeilen = []; for (const b of geholt) { const v = { vertrag: 'familienakte-uebergabe/1', id: b.id, quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'akte-' + b.id.slice(3), name: b.name, mime: 'application/pdf', groesse: b.groesse, sha256: b.sha, bezug: BEZUG }; zeilen.push({ id: 'eingang-' + await sha256(new TextEncoder().encode(JSON.stringify([tresor, 'familienakte', b.id]))), kind: 'eingang', vaultId: tresor, vertrag: v, stand: halb.includes(b.i) ? 'offen' : 'gespeichert', date: 1, ...(halb.includes(b.i) ? {} : { hashes: [b.sha] }) }); }
      await PBProVerbund.restore(zeilen); }, { geholt: geholt.map(({ bytes, ...b }) => ({ ...b, id: 'fa-' + (b.id || 'e' + b.i), groesse: bytes.length })), tresor, halb, BEZUG });
    const lies = (page) => page.evaluate(() => CATALOG.map((r) => ({ name: r.name, hash: r.hash, titel: r.titel || '', text: r.snippet, aus: r.titelAus || '' })));
    const heisst = (l, b) => l.find((r) => r.hash === b.sha)?.titel;
    const ordnung = (page) => page.waitForFunction(() => !PBNachlesen.offen() && !PBNachlesen.laeuft() && !window.PBSammelt, null, { timeout: 15000 }).catch(() => {});

    // 1. Mitten im Holen kam das Update: 5 von 13 da, einer davon halb, einer von Hand benannt, einer von Hand geleert
    {
      const { page, Z, ctx } = await seite({ dateien: alle.map((b) => [b.name, b.bytes, { bezug: BEZUG }]).concat([['organizer-index.json', index, { bezug: BEZUG }]]) });
      await stand80(page, alle.slice(0, 5), 'anderer-tresor', [3]); for (const i of [1, 2, 4, 5]) Z.liste.delete('e' + i);   // abgehakt; Brief 3 liegt noch im Fach
      await Z.auf(); await page.evaluate(async (h) => { const r = CATALOG.find((x) => x.hash === h[0]); r.titel = 'Von mir benannt'; await idbPut('catalog', r); const g = CATALOG.find((x) => x.hash === h[1]); g.titelVonHand = true; await idbPut('catalog', g); }, [alle[1].sha, alle[3].sha]);
      const satz = await page.evaluate(async () => { PBWorkspace.navigate('settings'); await PBProVerbund.render(); return document.querySelector('[data-pro-ohne-name]')?.textContent || ''; });
      ok('E: solange geholte Briefe ohne Namen da sind, sagt ein ruhiger Satz, wie sie ihn bekommen', /^2 geholte Briefe heißen noch wie ihre Datei\. .*nächsten Holen/.test(satz), satz);
      Z.holtLesen = []; await page.evaluate(() => { window.gelesen = []; window.beimErsten = null; const vor = window.signFile; window.signFile = async (...a) => { beimErsten ??= CATALOG.filter((r) => r.titel).length; return vor(...a); }; const alt = window.readContent; window.readContent = async (f, b, k) => { gelesen.push(f.name); return alt(f, b, k); }; });
      await page.evaluate(() => { window.holt = PBProVerbund.einmalHolen(); }); const frage = await page.locator('dialog[data-pro-einmal] h2').textContent(); await page.locator('dialog[data-pro-einmal] [data-einmal=ja]').click();
      await Z.fertig(); await ordnung(page); const l = await lies(page), frueh = await page.evaluate(() => beimErsten), k = await Z.karte();
      ok('E: „9 Briefe gefunden“ zählt das Verzeichnis nicht mit', frage === '9 Briefe gefunden', frage);
      ok('E: die schon geholten bekommen ihre Namen, bevor der erste neue Brief abgelegt wird, und die Schlussmeldung sagt es', frueh === 3 && k.includes('2 Briefe haben nachträglich ihren Namen bekommen.'), { frueh, k });
      ok('E: nach dem Update wird nur der Rest geholt, jeder Brief genau einmal', l.length === N13 && new Set(l.map((r) => r.hash)).size === N13 && Z.liste.size === 0 && Z.holtLesen.filter((x) => /^Brief/.test(x)).length === 9 && !/Brief [1245] von/.test(Z.holtLesen.join()), { n: l.length, rest: Z.liste.size, geholt: Z.holtLesen });
      ok('E: alle tragen den Titel aus dem Index, frisch geholte, schon übernommene und der halb übernommene', alle.filter((b) => ![2, 4].includes(b.i)).every((b) => heisst(l, b) === titel(b)), l.map((r) => [r.name, r.titel]));
      ok('E: von Hand Benanntes und von Hand Geleertes bleibt', heisst(l, alle[1]) === 'Von mir benannt' && heisst(l, alle[3]) === '', [heisst(l, alle[1]), heisst(l, alle[3])]);
      ok('E: mitgelieferter Text wird genommen, nichts noch einmal gelesen', alle.every((b) => l.find((r) => r.hash === b.sha).text === b.text) && !(await page.evaluate(() => gelesen.length)), await page.evaluate(() => gelesen));
      const fest = await page.evaluate(async () => (await idbGetAll('catalog')).filter((r) => r.titel).length); ok('E: die Titel sind gespeichert', fest === 12, fest);
      // Der alte Name steht nirgends mehr groß da: Handy und Tablet, Liste, Suche, Vorschlag, Kategorien
      const gross = () => page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), aus = []; for (let k; (k = w.nextNode());) { const p = k.parentElement; if (/Brief \d+ von 13/.test(k.data) && p.getClientRects().length && !p.closest('.dateiname,.at-unter,.path,.pb-result-path,script,style')) aus.push(p.className + ': ' + k.data.slice(0, 60)); } return aus; });
      const funde = []; await page.evaluate(async (h) => { const r = CATALOG.find((x) => x.hash === h); delete r.titelVonHand; r.titel = 'Vertrag · Nachgetragen'; await idbPut('catalog', r); }, alle[3].sha);
      for (const [breite, hoehe, wo] of [[360, 800, 'handy'], [1000, 1280, 'tablet']]) { await page.setViewportSize({ width: breite, height: hoehe });
        for (const [was, tun] of [['dateien', () => { PBWorkspace.navigate('explorer'); }], ['suche', () => { PBWorkspace.navigate('search'); document.querySelector('#q').value = 'Kennwort7x'; return renderResults('Kennwort7x'); }], ['suche-alle', () => { document.querySelector('#q').value = 'Erfundener'; return renderResults('Erfundener'); }], ['kategorien', () => { document.querySelector('#q').value = ''; showGroup('Wohnen'); }]]) {
          await page.evaluate(tun); await page.waitForTimeout(500); const g = await gross(), quer = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('.topic-file button,.at-row button,#results .card button')].some((b) => b.getClientRects().length && (b.getBoundingClientRect().right > innerWidth + 1 || b.scrollWidth > b.clientWidth + 1))); if (g.length || quer) funde.push([wo, was, quer, g.slice(0, 3)]);
          if (process.env.BILDER && ['dateien', 'suche-alle'].includes(was)) await page.screenshot({ path: `${process.env.BILDER}/namen-${wo}-${was}.png` }); } }
      ok('E: „Brief n von 13.pdf“ steht in keiner Liste, Suche, Gruppe und keinem Vorschlag mehr als Name, bei 360 px und am Tablet', !funde.length, funde);
      const sah = await page.evaluate(() => document.body.textContent.includes('Brief 7 von 13.pdf')); ok('E: der Dateiname ist klein weiter zu sehen und wird gefunden', sah && await page.evaluate(() => search('Brief 7', null).some((h) => h.r.name === 'Brief 7 von 13.pdf')));
      ok('E: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
    }
    // 2. Alles schon übernommen, der Index liegt im eigenen Tresor: beim Öffnen von selbst; gesperrt = später noch einmal
    {
      const { page, Z, ctx } = await seite({ dateien: [] }); Z.gesperrt = true; Z.eigen = true; await stand80(page, alle.map((b) => ({ ...b, id: 'alt' + b.i })), 'eigener-tresor'); Z.legen([['organizer-index.json', index, { bezug: BEZUG }]]);
      await Z.auf(); await page.waitForTimeout(3500); const zu = await lies(page), noch = Z.liste.size; Z.gesperrt = false;
      ok('E: ist der Tresor gesperrt, bleibt der Index liegen und nichts gilt als erledigt', noch === 1 && zu.every((r) => !r.titel || r.aus === r.titel), { noch, zu: zu.slice(0, 2) });
      await Z.auf(); await page.waitForFunction(() => CATALOG.every((r) => r.titel && !r.titelAus), null, { timeout: 12000 }).catch(() => {}); await page.waitForTimeout(800); const l = await lies(page);
      ok('E: sobald er offen ist, werden schon übernommene Briefe beim Öffnen benannt, ohne neues Holen', alle.every((b) => heisst(l, b) === titel(b)) && l.length === N13 && !(Z.holtLesen || []).some((x) => /^Brief/.test(x)) && Z.liste.size === 0, { h: Z.holtLesen, rest: Z.liste.size, l: l.map((r) => r.titel) });
      ok('E: keine Seitenfehler (eigener Tresor)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
    // 2b. Kein Brief mehr offen, nur das Verzeichnis liegt noch im anderen Tresor
    {
      const { page, Z, ctx } = await seite({ dateien: [] }); await stand80(page, alle.map((b) => ({ ...b, id: 'alt' + b.i })), 'anderer-tresor'); Z.legen([['organizer-index.json', index, { bezug: BEZUG }]]); await Z.auf();
      await page.evaluate(() => { window.holt = PBProVerbund.einmalHolen(); }); const frage = await page.locator('dialog[data-pro-einmal] h2').textContent(); await page.locator('dialog[data-pro-einmal] [data-einmal=ja]').click(); await Z.fertig(); await page.waitForTimeout(300);
      const l = await lies(page), m = await page.evaluate(async () => { await PBProVerbund.render(); return document.querySelector('#pro-verbund .pv-meldung').textContent; });
      ok('E: „Briefe aus der Familienakte holen“ trägt Namen auch nach, wenn kein Brief mehr offen ist', frage === 'Namen für deine Briefe gefunden' && alle.every((b) => heisst(l, b) === titel(b)) && l.length === N13 && /13 Briefe haben nachträglich ihren Namen bekommen\./.test(m) && !/aufgenommen: 0|Nichts Neues/.test(m) && Z.liste.size === 0, { frage, m, rest: Z.liste.size });
      ok('E: keine Seitenfehler (nur Verzeichnis)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
    // 3. Kein Index: ehrlicher Ersatz aus dem gelesenen Text, sonst der Dateiname
    {
      const { page, Z, ctx } = await seite({ dateien: [] }), klar = { ...alle[0], text: 'Stadtwerke Beispielstadt GmbH\nMusterweg 1, 24103 Kiel\nRechnung\nRechnungsnummer 4711\nRechnungsdatum 03.11.2026\nSehr geehrte Damen und Herren, wir berechnen 54,20 Euro. Bitte zahlen Sie bis 30.11.2026.\nMit freundlichen Grüßen\nStadtwerke Beispielstadt GmbH' }, unklar = { ...alle[1], text: 'x y z' };
      await stand80(page, [klar, unklar], 'anderer-tresor'); await page.evaluate(async (t) => { const r = { hash: 'e'.repeat(64), name: 'Eigene-Datei.pdf', path: 'Eigene-Datei.pdf', ext: 'pdf', type: 'application/pdf', snippet: t, summary: '', tf: {}, vector: [], nameTokens: [], dupes: [], tags: [], date: 1, size: 1, category: 'x' }; await idbPut('catalog', r); }, klar.text);
      await Z.auf(); await page.waitForFunction(() => CATALOG.some((r) => r.titelAus), null, { timeout: 10000 }).catch(() => {}); await page.waitForTimeout(500); const l = await lies(page);
      const a = l.find((r) => r.hash === klar.sha), b = l.find((r) => r.hash === unklar.sha), c = l.find((r) => r.name === 'Eigene-Datei.pdf');
      ok('E: ohne Angaben kommt der Titel aus dem gelesenen Text, wenn Art und Absender dort stehen', /^Rechnung · Stadtwerke Beispielstadt/.test(a.titel) && a.aus === a.titel, a);
      ok('E: steht dort nichts Klares, bleibt der Dateiname; eigene Dateien werden nie umbenannt', b.titel === '' && c.titel === '' && await page.evaluate(async () => { const K = await import('./assets/organizer-eingang.js'); return K.ersatzTitel({ name: 'a.pdf', kern: { art: 'Rechnung', datum: '2026-11-03' } }) === '' && K.ersatzTitel({ name: 'a.pdf', kern: { absender: 'X' } }) === ''; }), { b, c });
      ok('E: spätere Angaben des Absenders gelten vor dem Ersatz', await page.evaluate(async () => { const K = await import('./assets/organizer-eingang.js'), r = { name: 'a.pdf', titel: 'Rechnung · X', titelAus: 'Rechnung · X' }; K.anwenden(r, { titel: 'Mahnung · Y · 01.11.2026', organizer: {} }, true); return r.titel === 'Mahnung · Y · 01.11.2026' && !r.titelAus; }));
      ok('E: keine Seitenfehler (ohne Index)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
  }
  /* ---------- F: Befunde der Gegenprüfung (25.12.2026) ---------- */
  if (teil('F')) {
    const unter = (k) => !process.env.UNTER || process.env.UNTER === k, BEZUG = 'organizer-pruefung', hin = (page) => page.evaluate(async () => (await idbGetAll('catalog')).map((r) => ({ name: r.name, titel: r.titel || '', hand: !!r.titelVonHand, notiz: r.notiz || '', nachlesen: r.nachlesen || 0, stopp: !!r.leseStopp, text: r.snippet || '', bereich: r.bereich || '' })));
    /** Einträge und Quittungen, als wären sie aus dem anderen Tresor geholt. */
    const da = (page, briefe) => page.evaluate(async ({ briefe, BEZUG }) => { const zeilen = [];
      for (const b of briefe) { const toks = tokens(b.name + ' ' + (b.text || '')); const r = { hash: b.sha, name: b.name, path: b.name, type: b.art || 'application/pdf', ext: b.name.split('.').pop(), date: Date.now(), size: b.groesse || 9, snippet: b.text || '', summary: '', vector: buildVector(toks), tf: termFreq(toks), nameTokens: tokens(b.name), category: 'Dokumente', dupes: [], tags: [], ...(b.mehr || {}) }; await idbPut('catalog', r);
        const v = { vertrag: 'familienakte-uebergabe/1', id: 'fa-' + b.sha.slice(0, 12), quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'akte-' + b.sha.slice(0, 12), name: b.name, mime: r.type, groesse: r.size, sha256: b.sha, bezug: BEZUG }; zeilen.push({ id: 'eingang-' + b.sha, kind: 'eingang', vaultId: 'anderer-tresor', vertrag: v, stand: 'gespeichert', date: 1, hashes: [b.sha] }); }
      const t = db.transaction('proUebergaben', 'readwrite'); for (const z of zeilen) t.objectStore('proUebergaben').put(z); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = no; }); }, { briefe, BEZUG });
    const b = (name, text, mehr) => ({ name, text, sha: digest('F' + name), mehr });

    // A1: der Ersatz-Titel erfindet nichts
    if (unter('A1')) {
      const { page, Z, ctx } = await seite({ dateien: [] }), kopf = 'Stadtwerke Beispielstadt GmbH\nMusterweg 1, 24103 Kiel\nRechnung\nRechnungsnummer 4711\n', ende = 'Sehr geehrte Damen und Herren, wir berechnen 54,20 Euro.\nMit freundlichen Grüßen\nStadtwerke Beispielstadt GmbH';
      await da(page, [b('F-mit.pdf', kopf + 'Rechnungsdatum 03.11.2026\n' + ende), b('F-ohne.pdf', kopf + ende), b('F-unklar.pdf', 'Text 2\nErfundener Inhalt ohne Kopf und ohne Gruß.'), b('F-alt.pdf', kopf + ende, { kern: { v: await page.evaluate(() => PBSortierkern.fassung), art: 'Rechnung', artSicher: true, absender: 'Stadtwerke Beispielstadt', absenderSicher: true, datum: '2026-12-25' } })]);
      await Z.auf(); await page.waitForFunction(() => CATALOG.filter((r) => r.titelAus).length >= 3, null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(400);
      const l = await hin(page), t = (n) => l.find((r) => r.name === n).titel;
      ok('F: ohne Datum im Text steht keins im Ersatz-Titel, mit Datum das aus dem Text', /^Rechnung · Stadtwerke Beispielstadt[^·]*$/.test(t('F-ohne.pdf')) && /^Rechnung · Stadtwerke Beispielstadt[^·]* · 03\.11\.2026$/.test(t('F-mit.pdf')), l.map((r) => [r.name, r.titel]));
      ok('F: auch eine Einordnung aus 1.0.80 bringt den Tag des Holens nicht hinein', /^Rechnung · /.test(t('F-alt.pdf')) && !/2026/.test(t('F-alt.pdf')), t('F-alt.pdf'));
      const unsicher = await page.evaluate(async () => { const K = await import('./assets/organizer-eingang.js'), r = (k) => K.ersatzTitel({ name: 'a.pdf', kern: { art: 'Bescheid', artSicher: true, absender: 'Beispielkasse', absenderSicher: true, datum: '2026-12-25', datumSicher: true, ...k } }); return [r({}), r({ artSicher: false }), r({ absenderSicher: false }), r({ datumSicher: false })]; });
      ok('F: ist Art oder Absender unsicher, bleibt der Dateiname', t('F-unklar.pdf') === '' && unsicher.join('|') === 'Bescheid · Beispielkasse · 25.12.2026|||Bescheid · Beispielkasse', unsicher);
      ok('F: keine Seitenfehler (Ersatz)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
    // B1: ein Schreibfehler beim Nachtragen
    if (unter('B1')) {
      const { page, Z, ctx } = await seite({ dateien: [] }), drei = [1, 2, 3].map((i) => b(`F-Brief-${i}.pdf`, 'Erfundener Text ' + i)); await da(page, drei);
      Z.legen([['organizer-index.json', Buffer.from(JSON.stringify({ format: 'datei-organizer-index', fassung: 1, app: 'Familienakte', dateien: drei.map((x, i) => ({ name: x.name, sha256: x.sha, schriftstueck: 'Rechnung', absender: 'Beispielkasse', datum: '2026-11-0' + (i + 1), kategorie: 'Wohnen' })) })), { bezug: BEZUG }]]); await Z.auf();
      await page.evaluate((h) => { const alt = window.idbPutDa; window.stoerung = true; window.idbPutDa = async (r) => { if (stoerung && r.hash === h) throw Error('Speicher voll'); return alt(r); }; }, drei[1].sha);
      await Z.holen(); await Z.fertig(); const l1 = await hin(page), lebt = await page.evaluate((h) => { const r = CATALOG.find((x) => x.hash === h); return [r.titel || '', !!r.organizer, r.bereich || '']; }, drei[1].sha), rest1 = Z.liste.size;
      ok('F: scheitert das Speichern bei einem Brief, bekommen die übrigen trotzdem ihren Namen', l1.filter((r) => /^Rechnung · Beispielkasse/.test(r.titel)).length === 2 && lebt.join() === ',false,', { l1, lebt });
      ok('F: der Index bleibt dann liegen', rest1 === 1, rest1);
      await page.evaluate(() => { window.stoerung = false; }); await Z.holen(); await Z.fertig(); const l2 = await hin(page);
      ok('F: beim nächsten Mal kommt der fehlende Name, erst dann ist der Index erledigt', l2.every((r) => /^Rechnung · Beispielkasse/.test(r.titel)) && Z.liste.size === 0, { l2, rest: Z.liste.size });
      ok('F: keine Seitenfehler (Nachtragen)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
    // B2: Stift offen, der Name kommt im Hintergrund, nur die Notiz wird geändert
    if (unter('B2')) {
      const { page, Z, ctx } = await seite({ dateien: [] }), x = b('F-Stift.pdf', 'Erfundener Text'), y = b('F-Stift2.pdf', 'Erfundener Text zwei'); await da(page, [x, y]); await Z.auf(); await page.evaluate(() => PBWorkspace.navigate('explorer'));
      const zeile = (n) => page.locator('#explorerFiles .at-row', { has: page.locator('.at-name', { hasText: n }) });
      const kommt = (h, neuZeichnen) => page.evaluate(async ({ h, neuZeichnen }) => { const K = await import('./assets/organizer-eingang.js'), r = CATALOG.find((q) => q.hash === h); K.anwenden(r, { titel: 'Rechnung · Beispielkasse · 01.11.2026', bereich: 'Wohnen', absender: 'Beispielkasse', datum: '2026-11-01', organizer: {} }, true); await idbPut('catalog', r); if (neuZeichnen) PBWorkspace.refresh(); }, { h, neuZeichnen });
      const erg = [];
      for (const [q, neu] of [[x, false], [y, true]]) {
        await zeile(q.name).locator('[data-at="stift"]').click(); const f = page.locator(`[data-at-stift="${q.sha}"]`); await f.locator('[name=notiz]').fill('nur eine Notiz'); await kommt(q.sha, neu); await page.waitForTimeout(300);
        if (neu) ok('F: wird die Liste dabei neu gezeichnet, zeigt der Stift den neuen Namen und die getippte Notiz', await f.locator('[name=titel]').inputValue() === 'Rechnung · Beispielkasse · 01.11.2026' && await f.locator('[name=notiz]').inputValue() === 'nur eine Notiz', await f.locator('[name=titel]').inputValue());
        await f.locator('button[type=submit]').click(); await page.waitForTimeout(300); erg.push((await hin(page)).find((r) => r.name === q.name)); }
      ok('F: nur die Notiz geändert: der Name, der inzwischen kam, bleibt und gilt nicht als von Hand', erg.every((r) => r.titel === 'Rechnung · Beispielkasse · 01.11.2026' && !r.hand && r.notiz === 'nur eine Notiz' && r.bereich === 'Wohnen'), erg);
      // Ein sichtbarer Vorschlag gilt mit „Übernehmen“
      const v = b('F-Vorschlag.pdf', 'Erfundener Text drei', { kern: { v: await page.evaluate(() => PBSortierkern.fassung), art: 'Rechnung', bereich: 'Haus & Wohnung' } }); await da(page, [v]); await Z.auf(); await page.evaluate(() => PBWorkspace.navigate('explorer')); await zeile(v.name).locator('[data-at="stift"]').click(); const fv = page.locator(`[data-at-stift="${v.sha}"]`), zeigt = await fv.locator('[name=bereich]').inputValue();
      await fv.locator('[name=notiz]').fill('gesehen'); await fv.locator('button[type=submit]').click(); await page.waitForTimeout(300); const nv = (await hin(page)).find((r) => r.name === v.name);
      ok('F: ein im Stift sichtbarer Vorschlag für den Bereich wird mit „Übernehmen“ auch gespeichert', zeigt !== '' && nv.bereich === zeigt, { zeigt, nv });
      const z2 = page.locator(`#explorerFiles .at-row[data-hash="${x.sha}"]`); await z2.locator('[data-at="stift"]').click(); const f2 = page.locator(`[data-at-stift="${x.sha}"]`); await f2.locator('[name=titel]').fill(''); await f2.locator('button[type=submit]').click(); await page.waitForTimeout(300); const leer = (await hin(page)).find((r) => r.name === x.name);
      ok('F: ein selbst geleerter Name bleibt geleert', leer.titel === '' && leer.hand, leer);
      ok('F: keine Seitenfehler (Stift)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
    // B3: Android beendet die App mitten in der (echten) Texterkennung eines Fotos
    if (unter('B3')) {
      const { page, Z, ctx } = await seite({ dateien: [] });
      const png = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 240); g.fillStyle = '#000'; g.font = '64px sans-serif'; g.fillText('Leuchtturm Quittung', 40, 140); return c.toDataURL('image/png').split(',')[1]; }), 'base64'), foto = { name: 'F-Foto.png', art: 'image/png', sha: digest(png), groesse: png.length };
      await Z.legen([[foto.name, png, { mime: 'image/png' }]]);
      const mitten = () => page.waitForFunction((h) => (localStorage.getItem('pb_ocr_in_progress_v1') || '').split('|')[2] === h, foto.sha, { timeout: 20000, polling: 5 });
      await Z.holen(); await mitten(); const v1 = (await hin(page))[0]; await Z.auf();
      const sperre1 = await page.evaluate(() => PBOCR.getState().interrupted); await mitten().catch(() => {}); const v2 = (await hin(page))[0];
      ok('F: nach dem ersten Abbruch gibt es wirklich einen zweiten Versuch', v1.nachlesen === 2 && sperre1 && v2.nachlesen === 3 && !v2.text, { v1, v2, sperre1 });
      await Z.auf(); await page.waitForFunction(() => !PBNachlesen.offen() && !PBNachlesen.laeuft(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(500); const v3 = (await hin(page))[0], k = await Z.karte();
      ok('F: nach dem zweiten ist Schluss, und auch ein Foto zählt als „ohne lesbaren Text“', v3.nachlesen === 0 && v3.stopp && k.includes('1 Datei ohne lesbaren Text.'), { v3, k });
      await page.evaluate(() => PBWorkspace.navigate('settings')); const da3 = await page.evaluate(() => !document.querySelector('[data-ocr="resume"]').hidden); await page.evaluate(() => document.querySelector('[data-ocr="resume"]').click());
      await page.waitForFunction(() => /Leuchtturm/i.test(CATALOG[0].snippet || '') && !PBNachlesen.laeuft(), null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(500); const v4 = (await hin(page))[0], k4 = await Z.karte();
      ok('F: „Texterkennung erneut freigeben“ liest es wirklich nach, die Meldung stimmt danach', da3 && /Leuchtturm/i.test(v4.text) && !v4.stopp && !k4.includes('ohne lesbaren Text') && await page.evaluate(() => document.querySelector('[data-ocr="resume"]').hidden), { da3, v4, k4 });
      ok('F: keine Seitenfehler (Texterkennung)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
    // B4, B6: gleich nach „Anhalten“ weiterlesen; Holen und Lesen teilen sich EINEN Dienst
    if (unter('B4')) {
      const { page, Z, ctx } = await seite({ dateien: Array.from({ length: 6 }, (_, i) => [`F-Scan-${i}.pdf`, Buffer.from('%PDF-1.4 erfunden ' + i)]) });
      await page.evaluate(() => { window.gelesen = []; window.readContent = async (f) => { gelesen.push(f.name); await new Promise((r) => setTimeout(r, 700)); return { text: 'Text ' + f.name, via: 'Probe' }; }; PBCheck.checkFile = async () => {}; });
      await Z.holen(); await Z.fertig(); await page.waitForFunction(() => gelesen.length === 1); await page.waitForTimeout(100); const starts = Z.dienst.filter(([w]) => w === 'beginnen'), enden = Z.dienst.filter(([w]) => w === 'ende');
      ok('F: nach dem Holen läuft für das Lesen derselbe Dienst weiter, kein neuer Start', starts.length === 1 && !enden.length, Z.dienst.map(([w, a]) => [w, a?.titel]));
      await page.waitForFunction(() => gelesen.length === 2); await page.waitForTimeout(400); ok('F: die Mitteilung nennt jetzt das Lesen', Z.dienst.some(([w, a]) => w === 'stand' && a.titel === 'Texte werden gelesen' && /^Texte lesen: noch/.test(a.text)), Z.dienst.at(-1));
      const knoepfe = await page.evaluate(async () => { document.querySelector('.pb-activity-stop').click(); await new Promise((r) => setTimeout(r, 30)); const w = document.querySelector('[data-holen=weiter]'); w?.click(); await new Promise((r) => setTimeout(r, 30)); return [!!w, PBNachlesen.laeuft(), !!document.querySelector('[data-holen=weiter]')]; });
      await page.waitForFunction(() => !PBNachlesen.offen() && !PBNachlesen.laeuft(), null, { timeout: 9000 }).catch(() => {}); const g = await page.evaluate(() => ({ offen: PBNachlesen.offen(), gelesen }));
      ok('F: „Weiter lesen“ gleich nach „Lesen anhalten“ liest weiter, jeden Brief genau einmal', knoepfe.join() === 'true,true,false' && g.offen === 0 && g.gelesen.length === 6 && new Set(g.gelesen).size === 6, { knoepfe, g });
      await page.waitForTimeout(200); const n = (w) => Z.dienst.filter(([x]) => x === w).length; ok('F: am Ende ist jeder Dienst beendet', n('beginnen') === n('ende'), Z.dienst.map(([w]) => w).filter((w) => w !== 'stand'));
      // Weiter, dann doch wieder anhalten: es bleibt angehalten
      await page.evaluate(async () => { for (const r of CATALOG.slice(0, 3)) { r.nachlesen = 1; r.snippet = ''; await idbPut('catalog', r); } gelesen = []; void PBNachlesen.lesen(); }); await page.waitForFunction(() => gelesen.length === 1);
      await page.evaluate(() => { PBNachlesen.anhalten(); void PBNachlesen.lesen(); PBNachlesen.anhalten(); }); await page.waitForTimeout(1800); ok('F: wer danach doch wieder anhält, bei dem bleibt es angehalten', await page.evaluate(() => gelesen.length === 1 && PBNachlesen.offen() === 2 && !PBNachlesen.laeuft()));
      ok('F: keine Seitenfehler (Lesen)', !Z.fehler.length, Z.fehler); await ctx.close();
    }
  }
  if (teil('G')) {   // vorgemerkt nach 1.0.81
    const pdf = (von, bis) => Array.from({ length: bis - von }, (_, i) => [`G-Scan-${von + i}.pdf`, Buffer.from('%PDF-1.4 erfunden G ' + (von + i))]);
    const { page, Z, ctx } = await seite({ dateien: pdf(0, 4) });
    const stellen = (leer) => page.evaluate((leer) => { window.gelesen = []; window.readContent = async (f) => { gelesen.push(f.name); await new Promise((r) => setTimeout(r, 600)); return { text: leer.includes(f.name) ? '' : 'Text ' + f.name, via: 'Probe' }; }; PBCheck.checkFile = async () => {}; }, leer);
    const LEER = ['G-Scan-0.pdf', 'G-Scan-1.pdf', 'G-Scan-2.pdf', 'G-Scan-3.pdf'].slice(0, 2); await stellen(LEER); await Z.holen(); await Z.fertig(); await page.waitForFunction(() => PBNachlesen.offen() <= 2); await Z.auf(); await stellen(LEER);
    await page.waitForFunction(() => !PBNachlesen.offen() && !PBNachlesen.laeuft(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(300); const k = await Z.karte();
    ok('G: wird die App im Leselauf beendet, stimmt die Zahl ohne lesbaren Text trotzdem', k.includes('2 Dateien ohne lesbaren Text.'), k);
    // Während noch gelesen wird, noch einmal holen: jede Aufgabe endet, sobald ihre Arbeit fertig ist
    await stellen([]); Z.legen(pdf(4, 9)); await Z.holen(); await Z.fertig(); await page.waitForFunction(() => gelesen.length >= 1); await page.waitForTimeout(100); const vor = Z.dienst.length; Z.legen([['G-Notiz.txt', Buffer.from('G Notiz')]]);
    await Z.holen(); await Z.fertig(); await page.waitForTimeout(200); const neu = Z.dienst.slice(vor), start = neu.filter(([w, a]) => w === 'beginnen' && a.titel === 'Briefe werden geholt').map(([, a]) => a.id);
    ok('G: Holen, während schon gelesen wird: die Mitteilung vom Holen endet gleich, nicht erst nach einer Minute', start.length === 1 && neu.some(([w, a]) => w === 'ende' && a.id === start[0]) && await page.evaluate(() => PBNachlesen.offen()) > 0, neu.map(([w, a]) => [w, a?.id]));
    await page.waitForFunction(() => !PBNachlesen.offen() && !PBNachlesen.laeuft(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(200); const n = (w) => Z.dienst.filter(([x]) => x === w).length; ok('G: am Ende ist jede Aufgabe beendet', n('beginnen') === n('ende') + 1, [n('beginnen'), n('ende')]);   // +1: die Seite davor wurde mitten im Lesen beendet
    ok('G: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
  }
  if (teil('H')) {   // Funde der Prüfung von 1.0.82
    const pdf = (n) => Array.from({ length: n }, (_, i) => [`H-Scan-${i}.pdf`, Buffer.from('%PDF-1.4 erfunden H ' + i)]), { page, Z, ctx } = await seite({ dateien: pdf(4) });
    await page.evaluate(() => localStorage.setItem('pb_nachlesen_alt_v1', '1'));   // die einmalige Vormerkung nach dem Update (Briefe ohne Text) käme sonst je nach Rechner mitten hinein
    await page.evaluate(() => { window.gelesen = []; window.readContent = async (f) => { gelesen.push(f.name); await new Promise((r) => setTimeout(r, 150)); return { text: f.name === 'H-Scan-3.pdf' ? '' : 'Text ' + f.name, via: 'Probe' }; }; PBCheck.checkFile = async () => {};
      const echt = IDBObjectStore.prototype.put; window.voll = false; IDBObjectStore.prototype.put = function (v, ...x) { if (window.voll) return this.transaction.abort(); return echt.call(this, v, ...x); }; });
    await page.evaluate(() => PBNachlesen.anhalten()); await Z.holen(); await Z.fertig(); await page.evaluate(() => PBNachlesen.anhalten()); await page.waitForFunction(() => !PBNachlesen.laeuft()); const offen = await page.evaluate(() => PBNachlesen.offen());
    await page.evaluate(() => { window.voll = true; gelesen.length = 0; }); await page.locator('[data-holen=weiter]').click(); await page.waitForTimeout(900); const h1 = await page.evaluate(() => ({ offen: PBNachlesen.offen(), laeuft: PBNachlesen.laeuft(), gelesen: gelesen.length, versuche: Math.max(...CATALOG.map((r) => r.nachlesen || 0)) })), k1 = await Z.karte();
    ok('H: voller Speicher beim Nachlesen: es hält an, nennt den Grund und bietet „Weiter lesen“', offen > 1 && h1.offen === offen && !h1.laeuft && h1.gelesen <= 1 && h1.versuche === 1 && /Der Speicher ist voll oder gestört/.test(k1) && await page.locator('[data-holen=weiter]').isVisible(), { offen, h1, k1 });
    await page.evaluate(() => { window.voll = false; }); await page.locator('[data-holen=weiter]').click(); await page.waitForFunction(() => !PBNachlesen.offen() && !PBNachlesen.laeuft(), null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(200);
    const h2 = await page.evaluate(async () => (await idbGetAll('catalog')).map((r) => [r.name, r.snippet || '', r.nachlesen || 0, !!r.leseStopp]).sort()), k2 = await Z.karte();
    ok('H: ist wieder Platz, liest „Weiter lesen“ ohne Neustart alles, und kein Versuch ging verloren', h2.length === 4 && h2.every(([n, t, o, s]) => !o && !s && (n === 'H-Scan-3.pdf' || t.includes(n))) && k2.includes('1 Datei ohne lesbaren Text.') && !/Speicher ist voll/.test(k2), { h2, k2 });
    // Der gescheiterte letzte Schreibvorgang (Text gelesen, aber nicht gespeichert): der Brief bleibt offen
    await page.evaluate(async () => { const r = CATALOG.find((x) => x.name === 'H-Scan-1.pdf'); r.nachlesen = 1; r.snippet = ''; await idbPut('catalog', r); gelesen.length = 0; const lies = window.readContent; window.readContent = async (f) => { const x = await lies(f); window.voll = true; window.readContent = lies; return x; }; void PBNachlesen.lesen(); }); await page.waitForTimeout(700);
    const h3 = await page.evaluate(() => [PBNachlesen.offen(), PBNachlesen.grund(), CATALOG.find((x) => x.name === 'H-Scan-1.pdf').nachlesen]); await page.evaluate(() => { window.voll = false; }); await page.locator('[data-holen=weiter]').click(); await page.waitForTimeout(500); const h4 = await page.evaluate(async () => [PBNachlesen.offen(), gelesen.length, (await idbGetAll('catalog')).find((x) => x.name === 'H-Scan-1.pdf').snippet]);
    ok('H: ließ sich der gelesene Text nicht speichern, bleibt der Brief offen und wird danach gespeichert', h3[0] === 1 && h3[1] === 'voll' && h3[2] === 1 && h4[0] === 0 && h4[1] === 1 && h4[2].includes('H-Scan-1.pdf'), [h3, h4]);
    // Briefe aus 1.0.81 tragen nur leseStopp: noch einmal lesen zählt sie nicht doppelt
    await page.evaluate(async () => { const r = CATALOG.find((x) => x.name === 'H-Scan-3.pdf'); delete r.leseOhne; r.leseStopp = 1; r.nachlesen = 1; await idbPut('catalog', r); void PBNachlesen.lesen(); }); await page.waitForTimeout(700); const k3 = await Z.karte();
    ok('H: ein Brief aus 1.0.81 wird beim zweiten Lesen nicht noch einmal gezählt', k3.includes('1 Datei ohne lesbaren Text.'), k3);
    ok('H: keine Seitenfehler', !Z.fehler.length, Z.fehler); await ctx.close();
  }
  /* ---------- C: .eml ---------- */
  if (teil('C')) {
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
