// Lesekern „Seiten putzen“ in der gebauten App (www/), echtes Tesseract aus dem Paket, erfundene Seiten (keine echten Daten).
// Prüft: (1) Putzen wirkt – Zeichenfehler geputzt mit PSM 3 kleiner als ungeputzt mit PSM 6 (Schalter „aus“); (2) die Fassade von
// native-ocr.js bleibt eingefroren und der Prüfkern (PBOCR.analyze → pruefer-anhang.js) liest UNGEPUTZT; (3) Wortebene (data.woerter,
// data.unsicher); (3b) fast leere Seite bleibt hell und lesbar (Fassung 2); (4) „Genau“ liest über PaddleOCR (eine Seite); (5) Kasten „Texterkennung“ mit Wahl und Lizenzzeile.
// Mit GEGEN=1 meldet die Probe nur rot/grün je Zeile (für tools/native/gegenprobe-lesekern.mjs).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + sep)) return res.writeHead(403).end();
  let d; try { d = await readFile(p); } catch { return res.writeHead(404).end(); }
  res.writeHead(200, { 'content-type': mime[extname(p)] || 'application/octet-stream' }).end(d);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
let n = 0, rot = 0;
const ok = (name, wert, info) => {
  if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? ''))); if (!wert) rot++; n++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); console.log('✓ ' + name); n++;
};
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const fehler = []; page.on('pageerror', (e) => fehler.push(e.message));
  await page.route('**/*', (r) => (r.request().url().startsWith(origin + '/') || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.goto(origin + '/');
  await page.waitForFunction(() => window.PBOCR && window.PBLesekern && window.WFPSeitePutzen, null, { timeout: 60000 });

  // Erfundene, verschmutzte Seite: Farbverlauf, grünes Rautenmuster, Schräglage; 16 Zeilen fester Text.
  const lesen = (art, i) => page.evaluate(async ({ art, i }) => {
    localStorage.setItem('pb_seite_putzen_v1', art === 'aus' ? 'aus' : 'an');
    localStorage.setItem('pb_texterkennung_v1', art === 'genau' ? 'genau' : 'schnell');
    const W = 1654, H = 1500, grad = [1.6, -2.1, 2.6][i % 3], c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f4ecbc'); g.addColorStop(1, '#bdb07a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W / 2, H / 2); x.rotate(grad * Math.PI / 180); x.translate(-W / 2, -H / 2);
    x.strokeStyle = 'rgba(40,170,60,' + [0.28, 0.32, 0.36][i % 3] + ')'; x.lineWidth = 2; for (let k = -H; k < W + H; k += 26) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k - H, H); x.stroke(); }
    x.fillStyle = '#2a2a2a'; x.font = '30px serif'; const z = [];
    for (let j = 0; j < 16; j++) { const t = 'Brief ' + (i + 1) + ' Zeile ' + (j + 1) + ' Rechnung Gartenhaus Betrag ' + ((i * 97 + j * 13) % 9000) + ' Euro'; z.push(t); x.fillText(t, 140, 160 + j * 72); }
    x.restore();
    const vorher = window.PBLesekern.stand.geputzt;
    const r = await window.PBOCR.lesen(c);
    const ls = []; for (const b of r.data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) ls.push(String(l.text).replace(/\s+/g, ' ').trim());
    const soll = z.join(' '), ist = ls.join(' ').trim();
    const lev = (s, t) => { let p = Array.from({ length: t.length + 1 }, (_, j) => j); for (let a = 1; a <= s.length; a++) { const q = [a]; for (let b = 1; b <= t.length; b++) q[b] = Math.min(p[b] + 1, q[b - 1] + 1, p[b - 1] + (s[a - 1] === t[b - 1] ? 0 : 1)); p = q; } return p[t.length]; };
    return { ist: ist.slice(0, 80), cer: lev(soll, ist) / soll.length, geputzt: window.PBLesekern.stand.geputzt - vorher, leser: r.data.leser || null, woerter: (r.data.woerter || []).length, unsicher: Array.isArray(r.data.unsicher), schwelle: r.data.unsicherSchwelle, letzte: window.PBLesekern.stand.letzte };
  }, { art, i });

  const aus = [], an = [];
  for (let i = 0; i < 3; i++) { aus.push(await lesen('aus', i)); an.push(await lesen('schnell', i)); }
  const mittel = (a) => a.reduce((s, x) => s + x.cer, 0) / a.length;
  console.log('  je Seite (leicht, mittel, schwer) ungeputzt / geputzt: ' + aus.map((x, j) => (x.cer * 100).toFixed(1) + ' / ' + (an[j].cer * 100).toFixed(1) + ' %').join(' · '));
  console.log(`  Zeichenfehler ungeputzt (PSM 6): ${(mittel(aus) * 100).toFixed(1)} % · geputzt (PSM 3): ${(mittel(an) * 100).toFixed(1)} %`);
  ok('Putzen wirkt: geputzt (PSM 3) weniger Zeichenfehler als ungeputzt (PSM 6)', mittel(an) < mittel(aus) * 0.8, { aus: mittel(aus), an: mittel(an) });
  ok('geputzt gelesen: jede Seite meldet sich beim Lesekern', an.every((x) => x.geputzt === 1), an.map((x) => x.geputzt));
  ok('Schalter „aus“: nichts geputzt', aus.every((x) => x.geputzt === 0), aus.map((x) => x.geputzt));
  ok('Wortebene: data.woerter und data.unsicher mit Schwelle', an.every((x) => x.woerter > 20 && x.unsicher && x.schwelle > 0), an[0]);
  ok('geputzte Seite gerade gezogen (Winkel geschätzt)', an.some((x) => x.letzte && x.letzte.gedreht), an.map((x) => x.letzte && x.letzte.winkel));

  // Fassung 2 (Befund L, Familienakte): fast leere Seite – eine Zeile auf Papier, Schrift weit unter 0,3 % der Fläche.
  // Fassung 1 machte daraus eine schwarze Seite, die sich leer las.
  const leer = await page.evaluate(async () => {
    localStorage.setItem('pb_seite_putzen_v1', 'an'); localStorage.setItem('pb_texterkennung_v1', 'schnell');
    const W = 1654, H = 2339, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#e9e3cf'; x.fillRect(0, 0, W, H); x.fillStyle = '#2a2a2a'; x.font = '34px serif'; x.fillText('Kündigung Vertrag 4711', 160, 300);
    const p = window.WFPSeitePutzen.putzen(c), d = p.leinwand.getContext('2d').getImageData(0, 0, p.leinwand.width, p.leinwand.height).data;
    let hell = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200) hell++;
    window.WFPSeitePutzen.freigeben && window.WFPSeitePutzen.freigeben(p.leinwand);
    const r = await window.PBOCR.lesen(c);
    return { fassung: window.WFPSeitePutzen.FASSUNG, hell: hell / (d.length / 4), text: String(r.data.text || '').replace(/\s+/g, ' ').trim().slice(0, 80) };
  });
  console.log(`  fast leere Seite: Fassung ${leer.fassung}, hell nach dem Putzen ${(leer.hell * 100).toFixed(1)} %, gelesen „${leer.text}“`);
  ok('fast leere Seite bleibt hell (Fassung 2)', leer.fassung === 2 && leer.hell > 0.9, leer);
  ok('fast leere Seite liest sich (nicht leer)', /Vertrag/.test(leer.text) && /4711/.test(leer.text), leer);

  // Fassade: eingefroren, gibt die geteilte Arbeitskraft; der Prüfkern liest ungeputzt.
  const f = await page.evaluate(async () => {
    const T = window.Tesseract, eingefroren = Object.isFrozen(T); let w = null;
    try { w = await Promise.race([T.createWorker('deu'), new Promise((_, no) => setTimeout(() => no(new Error('Zeit')), 20000))]); } catch (e) { return { fehler: String(e && e.message || e), eingefroren }; }
    const c = document.createElement('canvas'); c.width = 900; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 200); x.fillStyle = '#000'; x.font = '40px sans-serif'; x.fillText('Rechnung Gartenhaus', 30, 110);
    const png = await new Promise((ok) => c.toBlob(ok, 'image/png')), bytes = new Uint8Array(await png.arrayBuffer());
    localStorage.setItem('pb_seite_putzen_v1', 'an');
    const vorher = window.PBLesekern.stand.geputzt;
    const r = await window.PBOCR.analyze('pruefkern.png', bytes, { force: true });
    return { eingefroren, geteilt: Object.isFrozen(w) && typeof w.recognize === 'function', text: r.text || '', geputzt: window.PBLesekern.stand.geputzt - vorher, modus: window.PBOCR.getState().workerMode, ersetzt: !!T.__seitePutzen };
  });
  ok('Fassade eingefroren und nicht umgangen (window.Tesseract unverändert)', !f.fehler && f.eingefroren && f.geteilt && !f.ersetzt, f);
  ok('Prüfkern (pruefer-anhang.js) liest ungeputzt', !f.fehler && f.geputzt === 0 && f.modus === 'pruefen' && /gartenhaus/i.test(f.text), f);

  // „Genau“: eine Seite über PaddleOCR (ein Rechenfaden, nicht isoliert).
  const g = await lesen('genau', 0);
  console.log(`  Genau (PaddleOCR): ${(g.cer * 100).toFixed(1)} %, Leser ${g.letzte && g.letzte.leser}${g.letzte && g.letzte.ersatz ? ' Ersatz: ' + g.letzte.ersatz : ''}`);
  ok('„Genau“ liest über PaddleOCR (kein Ersatz)', g.letzte && g.letzte.leser === 'paddle' && !g.letzte.ersatz && g.leser === 'paddle', g.letzte);
  ok('„Genau“ liest die geputzte Seite brauchbar', g.cer < 0.15, g.cer);

  // Einstellungen: Wahl im Kasten „Texterkennung“, ab Werk hier (Browser, nicht Windows) „Schnell“.
  const k = await page.evaluate(() => { localStorage.removeItem('pb_texterkennung_v1'); const karte = document.getElementById('pb-ocr-settings'); const t = karte && karte.querySelector('.pb-lesekern'); return { da: !!t, text: t ? t.textContent : '', radios: t ? t.querySelectorAll('[data-ocr-wahl]').length : 0, vorgabe: window.PBLesekern.vorgabe }; });
  ok('Kasten „Texterkennung“: Seiten putzen, Genau/Schnell, Lizenzen', k.da && k.radios === 2 && /Seiten putzen/.test(k.text) && /Apache-2\.0/.test(k.text) && /MIT/.test(k.text), k);
  ok('ab Werk außerhalb von Windows: Schnell', k.vorgabe === 'schnell', k.vorgabe);
  // Windows ohne Isolation (heute so): ab Werk trotzdem „Schnell“ – „Genau“ mit einem Rechenfaden wäre für Massen zu langsam.
  const win = await browser.newPage();
  await win.route('**/*', (r) => (r.request().url().startsWith(origin + '/') || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await win.addInitScript(() => { window.Capacitor = { getPlatform: () => 'windows', isNativePlatform: () => false, Plugins: {} }; });
  await win.goto(origin + '/'); await win.waitForFunction(() => window.PBLesekern, null, { timeout: 60000 });
  const w = await win.evaluate(() => ({ vorgabe: window.PBLesekern.vorgabe, isoliert: self.crossOriginIsolated }));
  ok('Windows ohne isolierte Seite: ab Werk Schnell', w.vorgabe === 'schnell' && w.isoliert === false, w);
  await win.close();
  ok('keine Seitenfehler', !fehler.length, fehler);
} finally { await browser.close(); server.close(); }
console.log(process.env.GEGEN ? `${n} Zeilen, ${rot} rot` : `test-lesekern: ${n} bestanden`);
if (process.env.GEGEN && rot) process.exitCode = 3;
