// Netz erst auf Tipp, öffentlich nie aus Inhalten (Entscheidung Klaus 28.12.2026: öffentlich nur, was die App ist und kann).
// Gebautes www/ gegen ein gestelltes Relais: zwei Browser mit den ECHTEN Modulen 05/23, einer fragt, einer antwortet. Jeder Rahmen wird mitgeschrieben.
//   A Öffnen: App, Such-Tool und Pinnwand bauen keine Verbindung auf; erst der eigene Tipp tut es
//   B öffentlich: „Antworten“ geht nicht an; auch am Modul vorbei eingeschaltet kommt kein Titel, kein Datum, kein Text (Modul 23 und Modul 05)
//   C eigenes Netz: der Dateiname kommt, auf dem Relais nur verschlüsselt
//   D gesperrt, aus, Netz gewechselt – auch mitten in einer Antwort – : nichts geht mehr hinaus
// Alle Unterlagen sind erfunden. NUR=AB nimmt einzelne Teile. Gegenprobe: tools/native/gegenprobe-netz-antwort.mjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium } from 'playwright-core';
const root = resolve(process.env.PB_WWW || 'www'), origin = 'https://localhost/', NUR = process.env.NUR || 'ABCD';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
let count = 0; const ok = (name, wahr, mehr = '') => { assert.ok(wahr, name + (mehr ? ' – ' + mehr : '')); console.log('✓ ' + name); count++; };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Relais (NIP-01, so viel wie nötig) ----------
const verbunden = [], rahmen = [], lager = [], abos = new Set();
const passt = (f, e) => (!f.kinds || f.kinds.includes(e.kind)) && (!f.since || e.created_at >= f.since) && Object.entries(f).every(([k, v]) => k[0] !== '#' || e.tags.some((t) => t[0] === k.slice(1) && v.includes(t[1])));
function relais(ws) {
  verbunden.push(ws.url());
  const eigene = new Map();
  const abo = (e, url) => { if (url !== ws.url()) return; for (const [id, fs] of eigene) if (fs.some((f) => passt(f, e))) ws.send(JSON.stringify(['EVENT', id, e])); };
  abos.add(abo); ws.onClose(() => abos.delete(abo));
  ws.onMessage((roh) => {
    const m = JSON.parse(roh);
    if (m[0] === 'REQ') { eigene.set(m[1], m.slice(2)); for (const x of lager) if (x.url === ws.url() && m.slice(2).some((f) => passt(f, x.e))) ws.send(JSON.stringify(['EVENT', m[1], x.e])); ws.send(JSON.stringify(['EOSE', m[1]])); }
    if (m[0] === 'CLOSE') eigene.delete(m[1]);
    if (m[0] === 'EVENT') { rahmen.push(String(roh)); lager.push({ url: ws.url(), e: m[1] }); ws.send(JSON.stringify(['OK', m[1].id, true, ''])); for (const a of abos) a(m[1], ws.url()); }
  });
}
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
async function seite(pfad = '', vorher) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 } }), page = await context.newPage();
  page.setDefaultTimeout(30000);
  await page.routeWebSocket(/^wss:/, relais);
  await page.route('**/*', async (route) => {
    const url = route.request().url(); if (!url.startsWith(origin)) return route.abort();
    const weg = new URL(url).pathname;
    // Die Werkzeuge laufen nur im Fenster der App und nur freigeschaltet (native/tool-gate.js): ein gestellter Rahmen mit Freischaltung.
    if (weg === '/rahmen.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="de"><script>window.PBLicense={unlocked:()=>true}</script><iframe name="werkzeug" style="width:100%;height:760px" src="' + new URL(url).searchParams.get('t') + '"></iframe></html>' });
    const datei = resolve(root, '.' + weg.replace(/\/$/, '/index.html')); if (!datei.startsWith(root + '/')) return route.abort();
    try { return await route.fulfill({ contentType: types[extname(datei)] || 'application/octet-stream', body: await readFile(datei) }); } catch { return route.fulfill({ status: 404, body: '' }); }
  });
  if (vorher) await page.addInitScript(vorher);
  await page.goto(origin + pfad);
  return page;
}
// Gestelltes Sprachmodell: ein Wort, eine Stelle. `langsam` hält die Suche an, damit mitten in ihr etwas geschehen kann.
const modell = () => {
  const vec = (s) => { const v = new Float32Array(384); for (const w of String(s).toLowerCase().match(/[a-zäöüß0-9]{3,}/g) || []) { let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0; v[h % 384] += 1; } const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  window.__vec = vec; window.__halt = null; window.__inSuche = 0;
  window.SbkimEmbedding = { _meta: { model: 'Xenova/multilingual-e5-small', dim: 384 }, init: async () => {}, isReady: () => true, embedPassage: async (s) => vec(s), embedQuery: async (s) => { window.__inSuche++; if (window.__halt) await window.__halt; return vec(s); } };
};
async function app(name) {
  const page = await seite('', () => {
    window.__ablage = { configured: false, unlocked: false }; window.__tresor = { gewaehlt: false, offen: false };
    window.Capacitor = { Plugins: { ProDevice: { async getInfo() { return { platform: 'android', versionName: '1.0.0', nativeMail: true }; } }, ProVault: { state: async () => ({ ...window.__ablage }), tresorZustand: async () => ({ ...window.__tresor }) } } };
  });
  await page.waitForFunction(() => window.SbkimRendezvous && window.SbkimNostrRelay && window.SbkimMatch && document.getElementById('sbkim-rdv-panel'));
  await page.evaluate(modell);
  await page.evaluate((n) => { localStorage.setItem('sbkim_geraetename', n); window.dispatchEvent(new CustomEvent('sbkim:geraetename-changed')); }, name);
  return page;
}
const NAME = 'Kuendigung-Gartenverein-2031-07-19.pdf', TEXT = 'Hiermit kündige ich die Mitgliedschaft im Kleingarten Sonnental zum Jahresende', FRAGE = 'Kleingarten Sonnental Mitgliedschaft';
// „2031“ nur als eigene Zahl: mitten in einer Kennung oder Unterschrift (Hex, Base64) stehen dieselben vier Zeichen etwa in jeder fünfzigsten Prüfrunde zufällig (CI 29.12.2026)
const GEHEIM = /Gartenverein|(?<![A-Za-z0-9+/=])2031(?![A-Za-z0-9+/=])|19\.07|Kleingarten|Sonnental|h-garten/;
assert.ok(GEHEIM.test('{"content":"Brief 2031"}') && GEHEIM.test(NAME) && GEHEIM.test('"2031-07-19"') && !GEHEIM.test('"sig":"a0f2031cc"'), 'Suchmuster');
const ohneFragen = (ab) => rahmen.slice(ab).filter((r) => !r.includes(FRAGE)).join('\n');   // der Wortlaut der Frage kommt vom Fragenden

try {
  if (NUR.includes('A')) {
    verbunden.length = 0;
    let p = await seite(''); await p.waitForFunction(() => window.SbkimRendezvous && window.SbkimNostrRelay); await pause(2500);
    ok('Private Brain öffnen: keine Verbindung ins Netz', verbunden.length === 0, verbunden.join());
    await p.context().close();
    for (const [dir, fertig] of [['kimseek', () => window.SbkimAnastomose && window.SbkimNostrRelay && window.SbkimSearchWidget && document.getElementById('sbkim-rdv-panel')], ['kimboard', () => window.__kb && window.SbkimAnastomose && window.SbkimNostrRelay && document.getElementById('sbkim-rdv-panel')]]) {
      p = await seite('rahmen.html?t=' + dir + '/index.html');
      const f = () => p.frame({ name: 'werkzeug' }); await f().waitForFunction(fertig); await pause(3500);
      ok((dir === 'kimseek' ? 'Such-Tool' : 'Pinnwand') + ' öffnen: keine Verbindung ins Netz', verbunden.length === 0, verbunden.join());
      if (dir === 'kimboard') {
        ok('Die Pinnwand sagt es und hat einen Knopf', await f().evaluate(() => { const b = document.querySelector('#pb-tool-netz button'), r = b.getBoundingClientRect(); return b.textContent === 'Pinnwand verbinden' && /nicht verbunden/.test(document.getElementById('pb-tool-netz').textContent) && r.height >= 24 && r.top < innerHeight && document.getElementById('sendhint').textContent === 'Noch nicht verbunden'; }));
        await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await f().evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await pause(500);
        ok('Zurück in die App holen verbindet die Pinnwand nicht', verbunden.length === 0);
        await f().click('#pb-tool-netz button'); await f().waitForFunction(() => window.__kb.verbundeneRelais().length === 6);
        ok('Nach dem Tipp verbindet sie sich mit den sechs gewählten Relais, der Kasten ist weg', new Set(verbunden).size === 6 && await f().evaluate(() => !document.getElementById('pb-tool-netz')));
      } else {
        await f().evaluate(() => [...document.querySelectorAll('#sbkim-rdv-panel button')].find((x) => /Wer ist im Raum/.test(x.textContent)).click());
        for (let i = 0; i < 40 && !verbunden.length; i++) await pause(250);
        ok('Im Such-Tool verbindet erst der eigene Tipp', verbunden.length > 0);
      }
      verbunden.length = 0; await p.context().close();
    }
  }

  if (/[BCD]/.test(NUR)) {
    const ich = await app('Tablet'), du = await app('Nachbar');
    // CATALOG ist eine lexikalische Größe der Seite: als Text ausführen.
    await ich.evaluate(`CATALOG.push({ hash: 'h-garten', name: ${JSON.stringify(NAME)}, titel: 'Kündigung Gartenverein', snippet: ${JSON.stringify(TEXT)}, evec: Array.from(__vec(${JSON.stringify(NAME + '. ' + TEXT)})) }); void 0`);
    ok('Selbst-Riegel: der Katalog hätte eine Antwort', await ich.evaluate(() => window.__CB_getCorpus().length === 1));
    const beide = async (fn, arg) => { for (const p of [ich, du]) await p.evaluate(fn, arg); };
    // Beim Start legt die App ihre Schublade noch an; trifft die Anmeldung genau dahinein, weist Modul 01 sie ab: noch einmal.
    const anmelden = async () => { for (const p of [ich, du]) { let r; for (let i = 0; i < 4 && !r?.ok; i++) { if (i) await pause(700); r = await p.evaluate(() => { const r = SbkimRendezvous; return r.connectAndAnnounce({ createIdentity: () => SbkimSpore.generateOwnSpore({ domain: 'Probe', endpoint: 'https://example.org/', nodeType: 'hybrid', nodeName: 'Probe', domainDescription: 'Probe', domainKeywords: ['Probe'], domainVector: Array.from(__vec('Probe')) }) }); }); } assert.ok(r.ok, JSON.stringify(r)); } };
    await anmelden();
    const id = await ich.evaluate(async () => (await SbkimSpore.getOwnSpore()).id);
    const fragen = (ms = 4000) => du.evaluate(([z, t, ms]) => SbkimRendezvous.askNode(z, t, { timeoutMs: ms }), [id, FRAGE, ms]);
    const frage05 = () => du.evaluate(([z, t]) => SbkimAnastomose.queryNostr(z, t, { timeoutMs: 3000 }).catch((e) => ({ stille: e.name === 'QueryTimeoutError', fehler: String(e) })), [id, FRAGE]);
    // Modul 23 beantwortet höchstens sechs Fragen je Minute: beide Uhren gehen vor.
    const vor = () => beide(() => { const echt = Date.now.bind(Date), um = 61000; Date.now = () => echt() + um; });
    const bestandLeer = () => ich.evaluate(() => SbkimMatch._meta.localCorpusRegistered === false);
    const schalter = () => ich.evaluate(() => SbkimRendezvous.enableAnswering());
    const vorbei = () => ich.evaluate(() => (Object.getPrototypeOf(SbkimRendezvous).enableAnswering || SbkimRendezvous.enableAnswering).call(SbkimRendezvous));

    if (NUR.includes('B')) {
      const ab = rahmen.length, r = await schalter();
      ok('Öffentlich lässt sich „Antworten“ nicht einschalten, mit Grund', r.ok === false && /Öffentlich antwortet Private Brain nie aus deinen Unterlagen/.test(r.reason), JSON.stringify(r));
      ok('Der Schalter im SBKIM-Fenster zeigt denselben Grund und bleibt aus', await ich.evaluate(async () => {
        SbkimRendezvousUI.show(); const b = [...document.querySelectorAll('#sbkim-rdv-panel button')].find((x) => /^💬 Antworten/.test(x.textContent)); b.click(); await new Promise((r) => setTimeout(r, 300));
        return /nie aus deinen Unterlagen/.test(document.getElementById('sbkim-rdv-out').textContent) && /aus$/.test(b.textContent); }));
      ok('Der Satz darunter steht in allen vier Sprachen da', JSON.stringify(await ich.evaluate(async () => {
        const aus = []; for (const l of ['en', 'ru', 'pl', 'de']) { document.documentElement.lang = l; await new Promise((r) => setTimeout(r, 60)); aus.push(document.querySelector('[data-pb-antwort-hinweis]')?.textContent.split(':')[0]); } return aus; })) === '["Answering","Ответы","Odpowiadanie","Antworten"]');
      ok('Auch am Schalter vorbei weist Modul 23 es ab (canAnswer)', (await vorbei()).ok === false);
      const v = await ich.evaluate(() => { SbkimRendezvous.configure({ canAnswer: null }); return Object.getPrototypeOf(SbkimRendezvous).enableAnswering(); }); assert.ok(v.ok, JSON.stringify(v));   // selbst ohne diese Erlaubnis: nichts aus dem Bestand
      const a = await fragen();
      ok('Öffentliche Frage: kein Treffer aus den Unterlagen', !a.results?.length, JSON.stringify(a));
      const b = await frage05();
      ok('Dieselbe Frage über Modul 05: es schweigt', b.stille === true, JSON.stringify(b));
      ok('Auf dem Relais steht kein Titel, kein Datum, kein Text, keine Prüfsumme', !GEHEIM.test(ohneFragen(ab)));
      ok('Modul 04 hat keinen Bestand', await bestandLeer());
      await ich.evaluate(() => SbkimRendezvous.disableAnswering());
    }

    const eigen = async (code = 'probe-garten-2031-netz') => { await beide((c) => SbkimRendezvous.applyNetwork({ v: 1, name: 'Probe', relay: 'wss://eigen.example.org', code: c, auto: false }), code); await anmelden(); };
    if (/[CD]/.test(NUR)) {
      await eigen(); const r = await schalter(); assert.ok(r.ok, JSON.stringify(r));
      const ab = rahmen.length, a = await fragen(8000);
      ok('Eigenes Netz: der Dateiname kommt als Antwort', a.ok && a.results.length === 1 && a.results[0].label === NAME, JSON.stringify(a));
      ok('Auf dem Relais steht er nur verschlüsselt', rahmen.length > ab && !GEHEIM.test(rahmen.slice(ab).join('\n')));
      const b = await frage05();
      ok('Modul 05 (sendet immer unverschlüsselt) schweigt auch im eigenen Netz', b.stille === true, JSON.stringify(b));
      ok('Modul 04 hält auch jetzt keinen Bestand', await bestandLeer());
      ok('Der Andock-Assistent bekommt keine Inhalte (sampleContent): der Vektor der Karte kommt aus der App-Beschreibung', await ich.evaluate(() => !!window.SBKIM_SIEGEL_WIZ && !('sampleContent' in window.SBKIM_SIEGEL_WIZ)) && await (async () => { for (const d of ['', 'kimseek/', 'kimboard/']) if (/sampleContent/.test(await readFile(resolve(root, d + 'assets/siegel-inhalt.js'), 'utf8'))) return false; return true; })());
    }
    if (NUR.includes('D')) {
      const still = async (name, davor, danach) => { await vor(); await ich.evaluate(davor); const a = await fragen(2500); ok(name, !a.ok && !a.results?.length, JSON.stringify(a)); if (danach) await ich.evaluate(danach); };
      const mitten = async (name, tun) => {   // die Suche steht, dann geschieht es, dann läuft sie weiter
        await vor();
        await ich.evaluate(() => { window.__inSuche = 0; window.__halt = new Promise((r) => { window.__weiter = r; }); });
        const ab = rahmen.length, laeuft = fragen(4000);
        await ich.waitForFunction(() => window.__inSuche > 0); await ich.evaluate(tun); await ich.evaluate(() => { window.__halt = null; window.__weiter(); });
        const a = await laeuft; await pause(300);
        ok(name, !a.results?.length && !GEHEIM.test(ohneFragen(ab)), JSON.stringify(a));
      };
      await still('Speicherort gesperrt: keine Antwort', () => { __ablage = { configured: true, unlocked: false }; }, () => { __ablage = { configured: true, unlocked: true }; });
      ok('Wieder entsperrt: sie antwortet weiter', (await fragen(8000)).results?.length === 1);
      await still('Pro-Tresor gesperrt: keine Antwort', () => { __tresor = { gewaehlt: true, offen: false }; }, () => { __tresor = { gewaehlt: true, offen: true }; });
      await mitten('Mitten in einer Antwort gesperrt: nichts geht hinaus', () => { __ablage = { configured: true, unlocked: false }; });
      ok('Gesperrt lässt sich „Antworten“ nicht einschalten', await ich.evaluate(async () => { SbkimRendezvous.disableAnswering(); const r = await SbkimRendezvous.enableAnswering(); __ablage = { configured: true, unlocked: true }; return !r.ok && /gesperrt/.test(r.reason); }));
      assert.ok((await schalter()).ok);
      await mitten('Mitten in einer Antwort ausgeschaltet: nichts geht hinaus', () => SbkimRendezvous.disableAnswering());
      await still('Ausgeschaltet: keine Antwort', () => {});
      assert.ok((await schalter()).ok);
      await mitten('Mitten in einer Antwort ins öffentliche Netz gewechselt: nichts geht hinaus', () => SbkimRendezvous.applyNetwork(null));
      ok('Nach dem Wechsel antwortet niemand mehr von selbst', await ich.evaluate(() => SbkimRendezvous._meta.answering === false) && await bestandLeer());
      // Modul 23 packt erst beim Absenden ein und prüft das Netz davor (Sage 7f84ad6). Der Wechsel fällt genau in das Unterschreiben der fertigen Antwort.
      await ich.evaluate(() => SbkimRendezvous.applyNetwork({ v: 1, name: 'Probe', relay: 'wss://eigen.example.org', code: 'probe-garten-2031-netz', auto: false })); await ich.evaluate(() => SbkimRendezvous.connectAndAnnounce({}));
      await ich.evaluate(() => { const echt = SbkimSpore.signDetached; window.SbkimSpore = Object.create(SbkimSpore, { signDetached: { value: async (...a) => { if (window.__beimUnterschreiben) { window.__beimUnterschreiben = false; window.__getroffen = true; await SbkimRendezvous.applyNetwork(null); } return echt.apply(null, a); } } }); });
      assert.ok((await schalter()).ok);
      await vor(); const ab = rahmen.length; await ich.evaluate(() => { window.__beimUnterschreiben = true; });
      await fragen(3000);
      ok('Netz genau beim Unterschreiben gewechselt: die Antwort geht nicht offen hinaus', await ich.evaluate(() => window.__getroffen === true) && !GEHEIM.test(ohneFragen(ab)));
    }
  }
  console.log(`\n${count} Prüfungen bestanden`);
} finally { await browser.close(); }
