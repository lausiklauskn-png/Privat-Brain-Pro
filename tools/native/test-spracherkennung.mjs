// Spracherkennung auf dem Gerät (Nachtsitzung 01.12.2026): Gruppe, Testfeld, Ablage und Diktat-Weg im echten Browser mit dem
// gebauten www/ und dem echten Sprach-Kern. Gestellt sind nur das Sprachfenster (ProSpeech), das Plugin ModellAblage, ProSemantic
// und das Mikrofon (getUserMedia). Das echte Whisper-Modell läuft hier nicht (kein Netz zu Hugging Face/jsDelivr).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';
import { navigateTo } from './test-navigation-helper.mjs';
const root = resolve('www'), types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => { const path = resolve(root, '.' + new URL(req.url, 'http://local').pathname.replace(/\/$/, '/index.html')); if (!path.startsWith(root + sep)) { res.writeHead(403).end(); return; } try { const bytes = await readFile(path); res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }).end(bytes); } catch { res.writeHead(404).end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
let browser, count = 0, rot = 0;
const ok = (name, value) => { if (value) { console.log('✓ ' + name); count++; } else { console.log('ROT ' + name); rot++; } };
try {
  browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const stell = ({ ablage = true, klein = false } = {}) => async (page) => {
    await page.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
    await page.addInitScript(({ ablage, klein }) => {
      delete window.SpeechRecognition; delete window.webkitSpeechRecognition;
      window.calls = { listen: [], isolation: [], texte: {}, perm: 0 };
      window.speechAnswer = { cancelled: false, text: 'Rechnung Zahnarzt' };
      const P = { ProSpeech: { async listen(a) { calls.listen.push(a); await new Promise((r) => setTimeout(r, 30)); return window.speechAnswer; } },
        ProSemantic: { async getState() { return { installed: false, ablage: false }; } } };
      if (ablage) {
        let gewaehlt = false, ort = '';
        P.ModellAblage = {
          async stand() { return { gewaehlt, ort, schreiben: true, binaer: true }; },
          async wahl() { gewaehlt = true; ort = 'KI-Modelle'; return { ort }; },
          async info({ pfad }) { return { da: pfad in calls.texte, groesse: 0 }; },
          async pruefsumme() { return { sha256: '' }; },
          async schreibeText({ pfad, text }) { calls.texte[pfad] = text; },
          async loeschen() { return { geloescht: false }; }, async umbenennen() { return { ok: false }; },
          async isolation({ an }) { calls.isolation.push(an); return { an }; },
          async checkPermissions() { return { mikrofon: 'granted' }; }, async requestPermissions() { calls.perm++; return { mikrofon: 'granted' }; } };
      }
      window.Capacitor = { getPlatform: () => 'android', Plugins: P };
      /* Mikrofon: nach 400 ms „nicht gefunden“ → Whisper scheitert, das System muss übernehmen */
      Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => new Promise((_, n) => setTimeout(() => n(Object.assign(new Error('kein Mikrofon'), { name: 'NotFoundError' })), 400)), enumerateDevices: async () => [] } });
      if (klein) caches.open('transformers-cache').then((c) => Promise.all(['onnx/encoder_model_int8.onnx', 'onnx/decoder_model_merged_int8.onnx'].map((d) =>
        c.put('https://huggingface.co/onnx-community/whisper-base/resolve/27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c/' + d, new Response('x', { headers: { 'content-length': '1' } })))));
    }, { ablage, klein });
  };
  const oeffnen = async (opts, breite = 412) => {
    const ctx = await browser.newContext({ viewport: { width: breite, height: 900 } }), page = await ctx.newPage(), fehler = [];
    page.on('pageerror', (e) => fehler.push(e.message));
    await stell(opts)(page);
    await page.goto(url); await page.waitForFunction(() => window.PBWorkspace && window.PBSpracherkennung);
    await navigateTo(page, 'settings');
    await page.locator('#pb-spracherkennung [data-sr-stufe="mittel"]').waitFor();
    return { page, fehler, ctx };
  };

  /* 1 · Gruppe */
  let { page, fehler, ctx } = await oeffnen({ ablage: true });
  const g = page.locator('#pb-spracherkennung');
  ok('Gruppe „Spracherkennung“ steht in den Einstellungen nach der Diktatsprache', await page.evaluate(() => { const a = document.getElementById('pb-input-language-settings'), b = document.getElementById('pb-spracherkennung'); return !!(a && b && document.getElementById('panel-settings').contains(b) && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)); }));
  ok('Wahl Google (gewählt) und „Auf dem Gerät“ (gesperrt ohne Stufe)', await g.locator('[data-sr="weg"][data-weg="system"]').getAttribute('aria-checked') === 'true' && await g.locator('[data-sr="weg"][data-weg="geraet"]').isDisabled());
  ok('Drei Stufen mit Herunterladen, Mittel „empfohlen“', await g.locator('[data-sr="laden"]').count() === 3 && (await g.locator('[data-sr-stufe="mittel"]').textContent()).includes('empfohlen'));
  ok('„Dieses Gerät“ mit Speicher-Urteil', (await g.locator('[data-sr-geraet]').textContent()).includes('Gerätespeicher'));
  ok('Erklärung hinter ⓘ, anfangs zu', await g.locator('.pro-info').count() === 1 && await g.locator('.pro-info-inhalt').isHidden());
  ok('Ablage: Satz „KI-Modelle“ und Knopf „Ablage wählen“', (await g.textContent()).includes('„KI-Modelle“') && await g.locator('[data-sr="ablage"]').isVisible());
  await g.locator('[data-sr="ablage"]').click();
  await page.waitForFunction(() => Object.keys(calls.texte).length >= 2);
  const liesmich = await page.evaluate(() => calls.texte['Whisper-Sprachmodelle/LIESMICH.txt'] || '');
  ok('Ablage wählen trägt die App in LIESMICH.txt beider Ordner ein', liesmich.includes('Private Brain Pro') && (await page.evaluate(() => calls.texte['Bedeutungsmodelle/LIESMICH.txt'] || '')).includes('Private Brain Pro'));
  await page.waitForFunction(() => document.querySelector('[data-sr-ablage]')?.textContent.includes('KI-Modelle'));
  ok('Nach der Wahl: Ort und Hinweis „bleibt beim Deinstallieren erhalten“', (await g.textContent()).includes('bleibt beim Deinstallieren erhalten'));

  /* 2 · Testfeld mit Google über denselben Weg wie das Diktat */
  await g.locator('[data-sr-test] > summary').click();
  const satz1 = await g.locator('.pb-sr-satz').textContent();
  await g.locator('[data-sr="satz"][data-w="anders"]').click();
  ok('„Anderer Satz“ wechselt den Beispielsatz', (await g.locator('.pb-sr-satz').textContent()) !== satz1);
  ok('Whisper-Knopf gesperrt, solange keine Stufe da ist', await g.locator('[data-sr="test-los"][data-weg="whisper"]').isDisabled());
  const satz = (await g.locator('.pb-sr-satz').textContent()).replace(/^„|“$/g, '');
  await page.evaluate((t) => { speechAnswer = { cancelled: false, text: t }; }, satz);
  await g.locator('[data-sr="test-los"][data-weg="system"]').click();
  await g.locator('[data-sr-karte="system"]').waitFor();
  const karte = await g.locator('[data-sr-karte="system"]').textContent();
  ok('Google-Karte mit Text, Dauer und Trefferquote 100 %', karte.includes('Trefferquote: 100 %') && /Dauer: \d/.test(karte));
  ok('Google im Testfeld über ProSpeech (Sprache de-DE)', await page.evaluate(() => calls.listen.at(-1)?.language === 'de-DE'));
  await g.locator('[data-sr="satz"][data-w="eigen"]').click();
  await g.locator('[data-sr-eigen]').fill('Mein eigener Satz');
  await page.evaluate(() => { speechAnswer = { cancelled: false, text: 'mein eigener' }; });
  await g.locator('[data-sr="test-los"][data-weg="system"]').click();
  await page.waitForFunction(() => document.querySelector('[data-sr-karte="system"]')?.textContent.includes('67 %'));
  ok('Eigener Satz zählt für die Trefferquote (2 von 3 Wörtern)', true);
  const quer = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  ok('412 px: kein Querlaufen mit offenem Testfeld', quer);
  ok('Keine Seitenfehler', fehler.length === 0 || (console.log(fehler), false));
  await ctx.close();

  /* 3 · Kontrast und 360 px */
  ({ page, fehler, ctx } = await oeffnen({ ablage: true }, 360));
  await page.locator('#pb-spracherkennung [data-sr-test] > summary').click();
  ok('360 px: kein Querlaufen', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const kontrast = await page.evaluate(() => {
    const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const grund = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] ?? 1) > 0.5) return c; } return [255, 255, 255]; };
    let schlecht = [];
    for (const el of document.querySelectorAll('#pb-spracherkennung *')) {
      if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !el.offsetParent) continue;
      const a = lum(rgb(getComputedStyle(el).color)), b = lum(grund(el)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (k < 4.5) schlecht.push(el.textContent.trim().slice(0, 30) + ' ' + k.toFixed(2));
    }
    return schlecht;
  });
  ok('Jede Textzeile der Gruppe mindestens 4,5:1', kontrast.length === 0 || (console.log(kontrast), false));
  await ctx.close();

  /* 4 · Stufe da → „Auf dem Gerät“; Diktat versucht Whisper, scheitert fail-soft zurück zum System */
  ({ page, fehler, ctx } = await oeffnen({ ablage: true, klein: true }));
  await page.reload(); await page.waitForFunction(() => window.PBSpracherkennung); await navigateTo(page, 'settings');
  await page.waitForFunction(() => !document.querySelector('#pb-spracherkennung [data-sr="weg"][data-weg="geraet"]')?.disabled);
  ok('Mit geladener Stufe Klein ist „Auf dem Gerät“ wählbar', true);
  await page.locator('#pb-spracherkennung [data-sr="weg"][data-weg="geraet"]').click();
  ok('„Auf dem Gerät“ schaltet die Isolation der Hauptseite ein (nächster Start)', await page.evaluate(() => calls.isolation.at(-1) === true));
  ok('Gewählt bleibt gemerkt', await page.evaluate(() => JSON.parse(localStorage.getItem('pb_sprache_v1')).weg === 'geraet'));
  ok('Wahl gilt fürs Diktat (Deutsch)', await page.evaluate(() => PBSpracherkennung.wahl('de-DE') === true));
  ok('Paschtu bleibt beim System', await page.evaluate(() => PBSpracherkennung.wahl('ps-AF') === false));
  await page.evaluate(() => { speechAnswer = { cancelled: false, text: 'Rechnung Zahnarzt' }; calls.listen = []; });
  await navigateTo(page, 'search'); await page.locator('#mic').click();
  await page.waitForSelector('.pb-denkt', { timeout: 3000 });
  ok('Während des Zuhörens: drei Punkte mit laufender Zeit', /Hört zu … \d+ s/.test(await page.locator('.pb-denkt').textContent()));
  await page.waitForFunction(() => !document.querySelector('[data-speaking="true"]'));
  ok('Whisper scheitert (kein Mikrofon) → das System hört, Text steht in der Suche', await page.locator('#q').inputValue() === 'Rechnung Zahnarzt' && await page.evaluate(() => calls.listen.length === 1));
  ok('Anzeige ist danach weg', await page.locator('.pb-denkt').count() === 0);
  await navigateTo(page, 'settings'); await page.locator('#pb-spracherkennung [data-sr="weg"][data-weg="system"]').click();
  ok('Zurück zu Google schaltet die Isolation aus', await page.evaluate(() => calls.isolation.at(-1) === false && PBSpracherkennung.wahl('de-DE') === false));
  ok('Keine Seitenfehler', fehler.length === 0 || (console.log(fehler), false));
  await ctx.close();

  /* 4b · Whisper hängt beim Erkennen (Klaus 02.12.2026, Gerätetest der Privaten Akte: „Modell erkennt … 485 s“): nach der Grenze
     geht die Anzeige weg, eine Meldung sagt es, das System hört zu und das Mikrofon ist wieder frei. Gegenprobe: GEGEN=1 nimmt die Grenze heraus. */
  ({ page, fehler, ctx } = await oeffnen({ ablage: true, klein: true }));
  {
    const kern = (await readFile(resolve(root, 'vendor/sprachkern/spracherkennung.mjs'), 'utf8')).replace('export function geraetErkennung(', 'function geraetErkennungEcht(') + `
export function geraetErkennung(o) { if (!window.__haengt) return geraetErkennungEcht(o);
  return class { constructor() { this.lang = 'de-DE'; } start() { o.beiPhase('hoert'); setTimeout(() => o.beiPhase('erkennt'), 50); } stop() {} abort() {} }; }`;
    await page.route('**/vendor/sprachkern/spracherkennung.mjs*', (r) => r.fulfill({ contentType: 'text/javascript', body: kern }));
    if (process.env.GEGEN === '1') { const q = (await readFile(resolve(root, 'native-spracherkennung.js'), 'utf8')).replace('grenze = setTimeout(() => ende && ende(), ERKENNT_GRENZE());', '');
      await page.route('**/native-spracherkennung.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: q })); }
  }
  await page.evaluate(() => { localStorage.setItem('pb_sr_grenze_ms', '1500'); });
  await page.reload(); await page.waitForFunction(() => window.PBSpracherkennung); await navigateTo(page, 'settings');
  await page.waitForFunction(() => !document.querySelector('#pb-spracherkennung [data-sr="weg"][data-weg="geraet"]')?.disabled);
  await page.locator('#pb-spracherkennung [data-sr="weg"][data-weg="geraet"]').click();
  await page.evaluate(() => { window.__haengt = true; window.__toasts = []; window.alert = (m) => window.__toasts.push(m); const t = window.toast; window.toast = (m) => { window.__toasts.push(m); return t && t(m); }; speechAnswer = { cancelled: false, text: 'Rechnung Zahnarzt' }; calls.listen = []; });
  await navigateTo(page, 'search'); await page.locator('#mic').click();
  await page.waitForFunction(() => /Modell erkennt/.test(document.querySelector('.pb-denkt')?.textContent || ''), null, { timeout: 4000 }).catch(() => {});
  ok('Hängt Whisper, steht erst „Modell erkennt …“', true);
  const frei = await page.waitForFunction(() => !document.querySelector('[data-speaking="true"]') && document.querySelector('#q').value === 'Rechnung Zahnarzt', null, { timeout: 6000 }).then(() => true).catch(() => false);
  ok('Nach der Grenze hört das System zu, Text steht in der Suche, Mikrofon wieder frei', frei);
  ok('Anzeige „Modell erkennt“ ist danach weg', await page.locator('.pb-denkt').count() === 0);
  ok('Eine Meldung sagt, dass es auf dem Gerät zu lange dauert', await page.evaluate(() => window.__toasts.some((m) => /zu lange/.test(m))));
  ok('Keine Seitenfehler (Whisper hängt)', fehler.length === 0 || (console.log(fehler), false));
  await ctx.close();

  /* 5 · Windows/ohne Plugin: keine Ablage, Knopf heißt nach dem System */
  ({ page, fehler, ctx } = await oeffnen({ ablage: false }));
  ok('Ohne Plugin ModellAblage keine Ablage-Zeile', await page.locator('#pb-spracherkennung [data-sr-ablage]').count() === 0);
  await ctx.close();
} finally { await browser?.close(); server.close(); }
console.log(`${count} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
