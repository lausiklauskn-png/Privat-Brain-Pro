// Halber Stand des Inhaltsverzeichnisses im Pro-Tresor (1.0.82): A: jede Tresor-Berührung läuft über den EINEN Thread (Quelltext), B: Fenster,
// ruhige Zeile und Schlussmeldung in der gebauten App mit gestellter Brücke, C: Windows-Brücke, D: Passwort-Fenster von Windows.
// Der Tresor selbst (halbe Datei, erneutes Senden, 48 Aufrufe zugleich) steht in windows/engine/tests (tresor-befund) und im Emulator (NativeProVerbundTest).
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync, readdirSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { resolve, extname, join } from 'node:path'; import { chromium } from 'playwright-core';
const root = resolve(process.env.WWW || 'www'), quelle = resolve(process.env.QUELLE || '.'); let gut = 0, rot = 0;
const ok = (n, w, z) => { w ? gut++ : rot++; console.log(`${w ? '✓' : '✗'} ${n}${w ? '' : ' → ' + JSON.stringify(z ?? '').slice(0, 700)}`); };
const P = 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/', lies = (f) => readFileSync(join(quelle, f), 'utf8');

/* ---------- A ---------- */
{
  const T = lies(P + 'ProTresorordner.java'), NUR_EINSTELLUNG = ['get', 'gewaehlt', 'baum', 'istOffen', 'entsperrenGewuenscht', 'vonHandGesperrt', 'pfad', 'ordnerUri', 'baumUri'];
  const zugang = [...T.matchAll(/^ {4}(?!private)(?:static |synchronized )*[\w<>\[\]]+ (\w+)\([^)]*\)[^{;]*\{(.*)$/gm)].map((m) => [m[1], m[2]]);
  const daneben = zugang.filter(([n, z]) => !NUR_EINSTELLUNG.includes(n) && !/TresorFaden\.lauf(IO)?\(/.test(z)).map(([n]) => n);
  ok('A: jeder Zugang zum Tresor springt auf den einen Tresor-Thread', zugang.length > 25 && !daneben.length, { n: zugang.length, daneben });
  const rumpf = (n) => { const i = T.search(new RegExp(`^ {4}(?:private |synchronized )*[\\w<>]+ ${n}\\(`, 'm')), ende = T.indexOf('\n', i), z = T.slice(i, ende); return i < 0 ? 'fehlt ablage()' : /\}$/.test(z) ? z : T.slice(i, T.indexOf('\n    }', i)); };
  const nurEinst = NUR_EINSTELLUNG.slice(1).filter((n) => /ablage\(\)|offen\.|einmal\.|TresorOrdner\.\w+\(/.test(rumpf(n)));
  ok('A: was ohne ihn geht, liest nur Einstellungen', !nurEinst.length, nurEinst);
  const antwort = [...T.matchAll(/^ {4}JSONObject (\w+)\([^)]*\)[^{;]*\{(.*)$/gm)].filter((m) => !/mitHinweisen\(/.test(m[2])).map((m) => m[1]); ok('A: jede Antwort an die Oberfläche trägt die Hinweise (Android)', !antwort.length, antwort);
  const oeffnet = (t) => [...t.matchAll(/TresorOrdner\.(?:oeffnen|mitHauptschluessel|anlegen)\(/g)].map((m) => t.slice(t.lastIndexOf('\n', m.index), t.indexOf('\n', m.index)));
  const D = lies('windows/engine/src/DesktopProTresor.java'); ok('A: nach jedem Öffnen ist Heilen erlaubt, Android und Windows, eigener und anderer Tresor', [...oeffnet(T), ...oeffnet(D)].length >= 6 && [...oeffnet(T), ...oeffnet(D)].every((z) => z.includes('TresorFaden.geoeffnet(')), [...oeffnet(T), ...oeffnet(D)].filter((z) => !z.includes('geoeffnet')));
  const V = lies(P + 'ProVaultPlugin.java'); ok('A: Einrichten, Umzug und Übergaben laufen auf demselben Thread, auch nach einem Neustart der Activity', /worker = task -> \{ if \(zu\) throw new [\w.]+RejectedExecutionException\(\); TresorFaden\.DIENST\.execute\(task\); \};/.test(V) && !/reader[^;\n]*tresor\(\)/.test(V));
  // Andere Java-Dateien fassen den Tresor nur über ProTresorordner an oder sind reine Rechenwege, die von dort (oder vom selben Thread) gerufen werden.
  const RECHENWEG = ['ProTresorordner', 'ProVaultPlugin', 'ProVerbund', 'TresorFaden', 'TresorEinzug', 'TresorEinrichtung', 'AndererTresor', 'AblageUmzug', 'OrdnerWahl', 'MailAufbewahrung'];
  // Die Leer-Prüfung des Pakets kennt die .pbv-Dateien der eigenen Ablage nicht: nie selbst ein Fach anlegen, ins eigene Fach nur nach „eingezogen“ schreiben
  const anlegen = readdirSync(join(quelle, P)).filter((f) => /fachAnlegen\(/.test(lies(P + f))), W = lies('windows/engine/src/DesktopProTresor.java');
  ok('A: das eigene Fach wird nur eingezogen, nie neu angelegt', !anlegen.length && !/fachAnlegen\(/.test(W) && ['verzeichnisDort', 'kopieAblegenDort'].every((n) => /if \(!TresorEinzug\.eingezogen\(offen\)\) throw new IOException\("TRESOR_FACH_FEHLT"\)/.test(rumpf(n))) && (W.match(/if\(!TresorEinzug\.eingezogen\([a-z()]+\)\)throw new IOException\("TRESOR_FACH_FEHLT"\)/g) || []).length === 2, anlegen);
  const fremd = readdirSync(join(quelle, P)).filter((f) => f.endsWith('.java') && !RECHENWEG.includes(f.slice(0, -5)) && /TresorOrdner\b|new Uebergaben|MailAufbewahrung\.|ProVerbund\.|TresorEinzug\.(?!APP|FACH)/.test(lies(P + f).replace(/ProTresorordner/g, ''))); ok('A: keine andere Android-Klasse öffnet oder liest den Tresor selbst', !fremd.length, fremd);
  const H = 'android/app/src/main/java/de/familyprojekt/hintergrund/'; ok('A: der Hintergrund-Dienst fasst den Tresor nicht an', readdirSync(join(quelle, H)).every((f) => !/tresor\.|TresorOrdner|ProTresorordner/i.test(lies(H + f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))));
  ok('A: Windows: alles außer den zwei Wegen mit Fenster ist ein Schritt auf dem Tresor-Thread', /return TresorFaden\.lauf\(\(\)->withHints\(work\(method,args\)\)\);/.test(D) && !/TresorFaden\.lauf\([^;]*host\.call/.test(D));
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (q, r) => { const u = new URL(q.url, 'http://x').pathname, p = u.startsWith('/__q/') ? join(quelle, u.slice(5)) : resolve(root, '.' + u.replace(/\/$/, '/index.html')); let d; try { d = await readFile(p); } catch { return r.writeHead(404).end(); } r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d); });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM, args: ['--no-sandbox'] });
const sha = (b) => createHash('sha256').update(b).digest('hex');
const h = (schreiber, stand, mehr = {}) => ({ schluessel: `eingang-private-brain|${schreiber}|${stand}`, fach: 'eingang-private-brain', ordner: 'Eingang-Private-Brain', schreiber, art: 'abgeschnitten', revision: 3, genommen: 2, tresor: 'eigener', ...mehr });
try {
  /* ---------- B ---------- */
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } }), Z = { hinweise: [], einmal: false, rufe: [], fehler: [], gesendet: [] }; page.setDefaultTimeout(9000); page.on('pageerror', (e) => Z.fehler.push(e.message));
  await page.route('**/*', (r) => (/^(blob|data):/.test(r.request().url()) || r.request().url().startsWith(url) ? r.continue() : r.abort()));
  const brief = Buffer.from('Erfundener Brief davor'), offen = new Map([['b1', { entryId: 'b1', vertrag: { vertrag: 'familienakte-uebergabe/1', id: 'alt-1', quelle: 'familienakte', ziel: 'private-brain', dokumentId: 'a1', name: 'Alt-1.txt', mime: 'text/plain', groesse: brief.length, sha256: sha(brief) } }]]), da = new Map();
  await page.exposeFunction('stelle', async (m, a = {}) => {
    Z.rufe.push(m + (a.aktion ? ':' + a.aktion : '')); const mit = (r) => ({ ...r, tresorHinweise: Z.hinweise });
    if (m === 'state') return { configured: true, unlocked: true, location: 'device', reachable: true };
    if (m === 'tresorZustand') return mit({ uebergaben: true, gewaehlt: true, offen: true, erreichbar: true, vorhanden: true, fachDa: true, kennung: 'eigener', ordner: 'Family_Projekt_de', ort: 'Karte/Family_Projekt_de' });
    if (m === 'tresorMarken') return mit({ ort: 'tresor', marken: [] });
    if (m === 'tresorEinmal' && Z.leerlauf) return mit(a.aktion === 'schliessen' ? { geschlossen: true } : { ort: 'Karte/Meine Familienakte', kennung: 'anderer', anzahl: 0, briefe: 0 });
    if (m === 'tresorEinmal') { if (a.aktion === 'schliessen') { Z.einmal = false; Z.hinweise = Z.hinweise.filter((x) => !x.anderer); return mit({ geschlossen: true }); } Z.einmal = true; Z.hinweise = [...Z.hinweise, h('familienakte', 'v-9', { tresor: 'anderer', anderer: true, ort: 'Karte/Meine Familienakte' })]; return mit({ ort: 'Karte/Meine Familienakte', kennung: 'anderer', anzahl: 1, briefe: 1 }); }
    if (m === 'tresorUebergabe') {
      if (a.aktion === 'ohneEintrag' && (Z.leerlauf || a.vaultId === 'anderer')) return mit({ items: [{ verweis: 'Uebergaben/fa-9/datei.fpt', id: 'z', groesse: 5, lesbar: true, quittiert: false, ziel: 'private-brain', ordner: 'Eingang-Private-Brain' }] });
      if (a.aktion === 'ohneEintrag') return mit({ items: [{ verweis: 'Uebergaben/pb-2/datei.fpt', id: 'x', groesse: 2048, lesbar: true, quittiert: false, ziel: 'familienakte', ordner: 'Eingang-Familienakte' }, { verweis: 'Uebergaben/fremd-7/datei.fpt', id: 'y', groesse: 10, lesbar: true, quittiert: false, ziel: 'familienakte', ordner: 'Eingang-Familienakte' }] });
      if (a.aktion === 'senden' && Z.fehlt) throw Error(Z.fehlt); if (a.aktion === 'senden') { Z.gesendet.push(a.vertrag.id); return mit({ id: 'e-' + a.vertrag.id, sha256: a.vertrag.sha256, groesse: a.vertrag.groesse, name: a.vertrag.name, art: a.vertrag.mime, schreiber: 'private-brain' }); }
      if (a.vaultId !== 'anderer') return mit({ items: [] });
      if (a.aktion === 'eingang') return mit({ items: [...offen.values()] }); if (a.aktion === 'quittieren') { offen.delete(a.entryId); return mit({ stand: 'im-eingang' }); }
      if (a.aktion === 'lesen') { da.set(sha(brief), brief); return mit({ entryId: 'b1', originalHash: sha(brief), vertrag: offen.get('b1').vertrag }); }
    }
    if (m === 'attachments') return { items: [] }; if (m === 'catalogInfo') return { exists: false }; if (m === 'catalogBegin') return { ticket: 't' };
    if (m === 'listOriginals') return { items: [...da.keys()] }; if (m === 'originalInfo') return da.has(a.hash) ? { hash: a.hash, size: da.get(a.hash).length, name: 'x.txt', type: 'text/plain' } : { missing: true };
    if (m === 'readOriginal') return { data: da.get(a.hash).subarray(a.offset, a.offset + 262144).toString('base64') }; if (m === 'beginImport') return { stored: true }; return {};
  });
  await page.addInitScript(() => { try { localStorage.setItem('pb_lang', 'de'); } catch {} window.PB_PROBE = true; const M = (l) => Object.fromEntries(l.map((m) => [m, (a) => stelle(m, a)]));
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { ProVault: M(['state', 'volumes', 'attachments', 'catalogBegin', 'catalogAppend', 'catalogFinish', 'catalogAbort', 'catalogInfo', 'catalogRead', 'tresorZustand', 'tresorEinziehen', 'tresorSperren', 'tresorUebergabe', 'tresorEinmal', 'tresorMarken']), ProFiles: M(['listOriginals', 'beginImport', 'appendImport', 'finishImport', 'abortImport', 'originalInfo', 'readOriginal']) } }; });
  const auf = async () => { await page.goto(url); await page.waitForFunction(() => window.PBProVerbund && window.PBTresorBefund && typeof db !== 'undefined' && db && document.querySelector('#pro-verbund button')); };
  const fenster = () => page.evaluate(() => { const d = document.querySelector('#pbTresorBefund[open]'); return d && { texte: [...d.querySelectorAll('[data-hinweis]')].map((x) => x.textContent), alles: d.textContent, suchen: !d.querySelector('[data-tresor-befund=suchen]').hidden, breit: d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= innerWidth + 1 }; });
  const verwerfen = () => page.evaluate(() => Capacitor.Plugins.ProVault.tresorMarken({}).then(() => 0)), zu = () => page.locator('#pbTresorBefund [data-tresor-befund=zu]').click();
  await auf(); await page.waitForTimeout(400); ok('B: ein heiler Tresor zeigt nichts', !(await fenster()) && await page.evaluate(() => [...document.querySelectorAll('[data-tresor-zeile]')].every((x) => x.hidden)));
  for (let n = -1; n !== Z.rufe.length;) { n = Z.rufe.length; await page.waitForTimeout(900); }   // die Anfragen vom Start sind durch (unter Last kommen sie spät)
  Z.hinweise = [h('familienakte', 'v-3'), h('private-brain', 'v-5', { fach: 'eingang-familienakte', ordner: 'Eingang-Familienakte', beiseite: true })]; const vorher = Z.rufe.length; await verwerfen(); await page.waitForTimeout(150); const f1 = await fenster();
  ok('B: der Hinweis erscheint, auch wenn der Aufrufer die Antwort verwirft', f1 && f1.texte.length === 2 && /Eingang-Private-Brain.*Familienakte: Das neueste Inhaltsverzeichnis ist abgeschnitten/.test(f1.texte[0]) && /Es wurde nichts gelöscht/.test(f1.alles), f1);
  ok('B: das Fenster passt bei 360 px und stellt keine eigene Tresor-Anfrage', f1?.breit && Z.rufe.length === vorher + 1, Z.rufe.slice(vorher));
  if (process.env.BILDER) await page.screenshot({ path: process.env.BILDER + '/tresor-befund.png' });
  await zu(); await verwerfen(); ok('B: jeder Stand nur einmal', !(await fenster())); await auf(); await verwerfen(); await page.waitForTimeout(150); ok('B: auch nach einem Neustart nicht noch einmal', !(await fenster()));
  await page.evaluate(async () => { PBWorkspace.navigate('settings'); await PBProVerbund.render(); }); const zeile = () => page.evaluate(() => document.querySelector('#pro-verbund [data-tresor-zeile]:not([hidden])')?.textContent || '');
  ok('B: danach sagt eine ruhige Zeile, welche App neu schreiben muss, nur für andere Apps', /Bitte Familienakte aktualisieren/.test(await zeile()) && !/Private Brain Pro aktualisieren/.test(await zeile()), await zeile());
  Z.hinweise = [h('familienakte', 'v-4')]; await verwerfen(); await page.waitForTimeout(100); const f2 = await fenster(); ok('B: ein neuer unlesbarer Stand meldet sich wieder', f2?.texte.length === 1, f2); if (f2) await zu();
  // Chromium meldet „close“ erst mit dem nächsten Bild: was genau dazwischen ankommt, darf nicht im geschlossenen Fenster landen (rot in der CI, 26.12.2026)
  const h6 = h('familienakte', 'v-6'), h7 = h('familienakte', 'v-7'); await page.evaluate(([a, b]) => { PBTresorBefund.melden({ tresorHinweise: [a] }); document.querySelector('#pbTresorBefund').close(); PBTresorBefund.melden({ tresorHinweise: [b] }); }, [h6, h7]); await page.waitForTimeout(150);
  const f7 = await fenster(), merk = await page.evaluate(() => localStorage.getItem('pb_tresor_befund_v1')); ok('B: ein Hinweis genau beim Schließen bekommt ein neues Fenster und gilt nicht als gesehen', f7?.texte.length === 1 && merk.includes('|v-6"') && !merk.includes('|v-7"'), [f7, merk]); if (f7) await zu();
  Z.hinweise = []; await verwerfen(); ok('B: hat die andere App neu geschrieben, ist die Zeile weg', await zeile() === '');
  // Holen aus dem anderen Tresor
  await page.evaluate(() => { window.holt = PBProVerbund.einmalHolen(); }); await page.locator('dialog[data-pro-einmal] [data-einmal=ja]').click(); await page.evaluate(() => window.holt); await page.waitForTimeout(200); const f3 = await fenster();
  ok('B: ist der andere Tresor betroffen, nennt das Fenster seinen Ort', f3 && /Tresor „Karte\/Meine Familienakte“: „Eingang-Private-Brain“/.test(f3.texte[0]), f3); const karte = await page.evaluate(() => document.querySelector('#pbHolenFertig')?.textContent || '');
  ok('B: der Brief davor ist geholt, und die Schlussmeldung sagt, dass einer fehlen kann', offen.size === 0 && await page.evaluate(() => CATALOG.some((r) => r.name === 'Alt-1.txt')) && /Geholt: 1 von 1/.test(karte) && /zuletzt abgelegte Brief kann fehlen/.test(karte), karte);
  ok('B: die ruhige Zeile gehört nur zum eigenen Tresor', await zeile() === ''); if (f3) await zu();
  ok('B: geht es nur um den anderen Tresor, sagt die Schlussmeldung, was dort ohne Eintrag liegt, statt im eigenen zu suchen', /1 Datei liegt dort, steht aber nicht im Verzeichnis/.test(karte) && f3.suchen === false, [karte, f3]);
  // „Nichts Neues“ wäre bei einem halben Verzeichnis gelogen: im anderen und im eigenen Tresor
  const satzIm = () => page.evaluate(() => document.querySelector('#pro-verbund .pv-meldung')?.textContent || ''); Z.leerlauf = true; Z.hinweise = [h('familienakte', 'v-20', { tresor: 'anderer', anderer: true, ort: 'Karte/Meine Familienakte' })];
  await page.evaluate(async () => { await PBProVerbund.einmalHolen(); await PBProVerbund.render(); }); const leerA = await satzIm(); if (await fenster()) await zu(); Z.hinweise = [h('familienakte', 'v-21')]; await page.evaluate(async () => { await PBProVerbund.receive(); await PBProVerbund.render(); }); const leerB = await satzIm(); if (await fenster()) await zu(); Z.hinweise = []; await page.evaluate(async () => { await PBProVerbund.receive(); await PBProVerbund.render(); }); const leerC = await satzIm(); Z.leerlauf = false;
  ok('B: halbes Verzeichnis und sonst nichts da: kein „Nichts Neues“, sondern was fehlen kann', [leerA, leerB].every((x) => /unlesbar/.test(x) && /1 Datei liegt dort/.test(x) && !/Nichts Neues/.test(x)) && /Nichts Neues/.test(leerC), [leerA, leerB, leerC]);
  // Dateien ohne Eintrag: nur auf Tipp, noch einmal senden nur Eigenes
  await page.evaluate(async (g) => { const v = { vertrag: 'familienakte-uebergabe/1', id: 'pb-2', quelle: 'private-brain', ziel: 'familienakte', dokumentId: 'd', name: 'Antwort.txt', mime: 'text/plain', groesse: g.n, sha256: g.sha }; const t = db.transaction('proUebergaben', 'readwrite'); t.objectStore('proUebergaben').put({ id: 'ausgang-1', kind: 'ausgang', vaultId: 'eigener', vertrag: v, stand: 'weitergegeben', entryId: 'e-pb-2', date: 1 }); await new Promise((r) => { t.oncomplete = r; }); PBTresorBefund.oeffnen(); }, { n: brief.length, sha: sha(brief) });
  await page.waitForFunction(() => document.querySelectorAll('#pbTresorBefund li').length === 2).catch(() => {}); const li = await page.evaluate(() => [...document.querySelectorAll('#pbTresorBefund li')].map((x) => [x.textContent, !!x.querySelector('button')]));
  ok('B: „Dateien ohne Eintrag“ nennt sie; senden lässt sich nur, was von hier kam', li.length === 2 && /Antwort\.txt/.test(li[0][0]) && li[0][1] && /fremd-7.*Herkunft unklar/.test(li[1][0]) && !li[1][1] && !Z.gesendet.length, li);
  // Neue Fehler des Pakets (fehlender oder ausgetauschter Fach-Schlüssel): ein Satz statt des Codes, in allen vier Sprachen, auch im Kasten
  Z.fehlt = 'TRESOR_FACH_SCHLUESSEL_FEHLT'; await page.locator('#pbTresorBefund [data-tresor-befund=senden]').click(); await page.waitForTimeout(150); const satz = await page.evaluate(() => document.querySelector('#pbTresorBefund [data-note]').textContent); Z.fehlt = '';
  const vier = await page.evaluate(() => { const alt = document.documentElement.lang, r = []; for (const l of ['de', 'en', 'ru', 'pl']) { document.documentElement.lang = l; for (const c of ['FEHLT', 'ANDERS']) r.push(PBTresorBefund.fehler(Error('TRESOR_FACH_SCHLUESSEL_' + c))); } document.documentElement.lang = alt; return [r, PBTresorBefund.fehler(Error('TRESOR_GESPERRT'))]; });
  ok('B: fehlt der Schlüssel eines Fachs, steht dort ein Satz statt des Codes, in vier Sprachen', /fehlt die Schlüsseldatei eines Fachs/.test(satz) && !/TRESOR_/.test(satz) && new Set(vier[0]).size === 8 && !vier[0].some((x) => /TRESOR_/.test(x)) && vier[1] === 'TRESOR_GESPERRT', [satz, vier]);
  await page.locator('#pbTresorBefund [data-tresor-befund=senden]').click(); await page.waitForFunction(() => /Wieder eingetragen/.test(document.querySelector('#pbTresorBefund')?.textContent || '')).catch(() => {}); ok('B: noch einmal senden nimmt denselben Auftrag mit derselben Kennung', Z.gesendet.join() === 'pb-2', Z.gesendet);
  ok('B: keine Seitenfehler', !Z.fehler.length, Z.fehler); await page.close();

  /* ---------- C ---------- */
  const bruecke = lies('windows/bridge/capacitor-tauri.js').replace('__PB_SESSION_TOKEN__', '"t"').replace("location.protocol!=='https:'||location.hostname!=='tauri.localhost'", 'false').replace("!['/','/index.html'].includes(location.pathname)", 'false');
  const w = await browser.newPage(); await w.route(url + 'leer', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title>' })); await w.goto(url + 'leer');
  const c = await w.evaluate(async (b) => { window.__TAURI_INTERNALS__ = { invoke: async (_, a) => ({ von: a.method, tresorHinweise: [] }) }; window.gemeldet = []; (0, eval)(b); window.PBTresorBefund = { melden: (r) => gemeldet.push(r.von) }; const V = Capacitor.Plugins.ProVault; await V.tresorZustand({}); await V.aufraeumSperre({}); await V.state({}); await Capacitor.Plugins.ProMail.tresorKopie({}); await Capacitor.Plugins.ProFiles.listOriginals({}); return gemeldet; }, bruecke);
  ok('C: unter Windows geht jede Tresor-Antwort durch dieselbe Stelle, andere nicht', c.join() === 'tresorZustand,aufraeumSperre,tresorKopie', c); await w.close();

  /* ---------- D ---------- */
  const d = await browser.newPage(); await d.addInitScript(() => { window.__TAURI_INTERNALS__ = { invoke: async (_, a) => (a.action === 'config' ? JSON.parse(new URLSearchParams(location.search).get('c')) : {}) }; });
  const zeigt = async (cfg) => { await d.goto(url + '__q/windows/dialog/index.html?c=' + encodeURIComponent(JSON.stringify({ kind: 'password', mode: 'open', context: 'anderer-tresor', language: 'de', ...cfg }))); await d.waitForTimeout(150); return d.evaluate(() => [document.getElementById('status').textContent, document.getElementById('submit').disabled]); };
  const d0 = await zeigt({}), d1 = await zeigt({ falsch: true }), d2 = await zeigt({ falsch: true, halberPlatz: true });
  ok('D: falsches Passwort: neuer Versuch mit Grund; ein halber Passwort-Platz wird dazu genannt', d0[0] === '' && /passt nicht/.test(d1[0]) && !/unlesbar/.test(d1[0]) && /passt nicht.*Passwort-Platz unlesbar/.test(d2[0]) && !d2[1], { d0, d1, d2 }); await d.close();
} finally { await browser.close(); server.close(); }
console.log(`Tresor-Befund: ${gut} gut, ${rot} ROT`); process.exit(rot ? 1 : 0);
