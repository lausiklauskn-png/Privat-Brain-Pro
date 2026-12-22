// Stapel prüfen in der gebauten App (www/): erfundene Briefe (keine echten Daten), echtes pdf.js, pdf-lib und Tesseract aus dem Paket.
// Geprüft: Herkunft/Kern geladen · 3-Brief-Stapel → Vorschlag (gestrichelt) · Trennblatt erkannt (sicher, Blatt weg) · fremder QR nicht ·
// abgewählter Schnitt → weniger Teile · NICHTS ohne Bestätigung · Ablegen nur „Stimmt“ (Katalog, Ort, Termine im Kalender) ·
// Scan-Seiten geputzt gelesen, unsicheres Wort korrigiert → Korrektur im gespeicherten Text · lesbare Kopie (Name, Metadaten,
// Textschicht, Hinweis „nicht verschlüsselt“) · Masse: 31 PDFs mit 120 Seiten, Abbrechen + Fortsetzen, Seite für Seite.
// GEGEN=1: rot/grün je Zeile statt Abbruch (für gegenprobe-stapel.mjs). MASSE=0 lässt den Massenlauf weg (nur zum Entwickeln).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(process.env.PB_WEB_ROOT || 'www');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm' };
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
  if (process.env.GEGEN) { console.log((wert ? 'GRÜN ' : 'ROT ') + name + (wert ? '' : ' ' + JSON.stringify(info ?? '').slice(0, 300))); if (!wert) rot++; n++; return; }
  assert.ok(wert, name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 600) : '')); console.log('✓ ' + name); n++;
};
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const fehler = []; page.on('pageerror', (e) => fehler.push(e.message));
  await page.route('**/*', (r) => (r.request().url().startsWith(origin + '/') || /^(blob|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  await page.addInitScript(() => { window.__kopien = []; window.showDirectoryPicker = async () => ({ getFileHandle: async (name) => ({ createWritable: async () => { const teile = []; return { write: async (b) => teile.push(b), close: async () => window.__kopien.push({ name, bytes: Array.from(teile[0]) }) }; } }) }); });
  await page.goto(origin + '/');
  await page.waitForFunction(() => window.PBStapel && window.PBOCR && window.PDFLib && window.PBKalender && document.getElementById('pbStapelKarte') && typeof db !== 'undefined' && db, null, { timeout: 60000 });
  await page.evaluate(() => { window.pbMailPrefetch = false; });

  // Bausteine in der Seite: Briefe als Text-PDF, Trennblatt (QR aus dem Kern), fremder QR, Scan-Seiten (Bild ohne Textebene).
  await page.evaluate(async () => {
    const K = await import('./assets/stapelkern/erkennung.js');
    const P = window.PDFLib;
    const brief = (nr, seiten = 1) => {
      const absender = ['Stadtwerke Kiel', 'Allianz Versicherung', 'Finanzamt Kiel-Nord', 'Zahnarztpraxis Sonne', 'Vermieter Hansen'][nr % 5];
      const out = [];
      for (let s = 1; s <= seiten; s++) {
        const z = [];
        if (s === 1) z.push([absender + ' · Hafenstraße ' + (nr + 1), 6], ['Frau Erika Muster', 14], ['Musterweg 3', 16.5], ['24103 Kiel', 19], ['Kiel, 0' + ((nr % 8) + 1) + '.11.2026', 28],
          ['Betreff: Rechnung ' + (4700 + nr), 33], ['Sehr geehrte Frau Muster,', 40], ['bitte überweisen Sie den Betrag bis zum 15.01.2027 auf unser Konto.', 45], ['Der Betrag beträgt ' + (100 + nr) + ' Euro.', 49]);
        else z.push(['Weitere Angaben zu Ihrem Vertrag Nummer ' + nr, 20], ['Die Abrechnung gilt für das Jahr 2026.', 25]);
        if (s === seiten) z.push(['Mit freundlichen Grüßen', 70], [absender, 75]);
        if (seiten > 1) z.push(['Seite ' + s + ' von ' + seiten, 95]);
        out.push(z);
      }
      return out;
    };
    const textPdf = async (seitenListe) => {
      const d = await P.PDFDocument.create(), f = await d.embedFont(P.StandardFonts.Helvetica);
      for (const s of seitenListe) {
        const p = d.addPage([595.28, 841.89]);
        if (s === 'trennblatt' || s === 'fremd') {
          const M = s === 'trennblatt' ? K.TRENNBLATT_QR : K.TRENNBLATT_QR.map((r, i) => [...r].map((c, j) => (i > 8 && j > 8 && (i * 7 + j * 3) % 2 ? (c === '#' ? '.' : '#') : c)).join(''));
          const m = 10, x0 = 170, y0 = 400; M.forEach((r, i) => [...r].forEach((c, j) => { if (c === '#') p.drawRectangle({ x: x0 + j * m, y: y0 + (M.length - 1 - i) * m, width: m, height: m, color: P.rgb(0, 0, 0) }); }));
          if (s === 'fremd') { p.drawText('Überweisung mit QR-Code: Rechnung 9911, Betrag 55 Euro, bitte bis 20.02.2027 zahlen.', { x: 50, y: 300, size: 11, font: f }); p.drawText('Kundennummer 774411 Stromlieferung Kiel', { x: 50, y: 280, size: 11, font: f }); }
          continue;
        }
        for (const [t, y] of s) p.drawText(t, { x: 60, y: 841.89 * (1 - y / 100), size: 11, font: f });
      }
      return new Uint8Array(await d.save());
    };
    const scanPdf = async (texte) => {
      const d = await P.PDFDocument.create();
      for (const zeilen of texte) {
        const c = document.createElement('canvas'); c.width = 1240; c.height = 1754; const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 1240, 1754); g.addColorStop(0, '#f4ecbc'); g.addColorStop(1, '#bdb07a'); x.fillStyle = g; x.fillRect(0, 0, 1240, 1754);
        x.save(); x.translate(620, 877); x.rotate(1.8 * Math.PI / 180); x.translate(-620, -877);
        x.strokeStyle = 'rgba(40,170,60,0.3)'; x.lineWidth = 2; for (let k = -1754; k < 3000; k += 26) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k - 1754, 1754); x.stroke(); }
        x.fillStyle = '#222'; x.font = '30px serif'; zeilen.forEach(([t, y]) => x.fillText(t, 110, 1754 * y / 100)); x.restore();
        const jpg = await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9))).arrayBuffer(); const bild = await d.embedJpg(jpg);
        d.addPage([595.28, 841.89]).drawImage(bild, { x: 0, y: 0, width: 595.28, height: 841.89 });
      }
      return new Uint8Array(await d.save());
    };
    window.__fx = { brief, textPdf, scanPdf, K };
  });
  const datei = (name, bytes) => page.evaluate(({ name, bytes }) => window.PBStapel.hinzufuegen([new File([new Uint8Array(bytes)], name, { type: 'application/pdf' })], 'tipp'), { name, bytes });
  const warten = async () => { const bis = Date.now() + 900000; for (;;) { const fertig = await page.evaluate(async () => { const s = window.PBStapel.stand(); if (s.laeuft) return false; const a = await window.PBStapel._alle(); return !a.some((x) => x.status === 'wartet' || x.status === 'liest') || s.angehalten; }); if (fertig) return; if (Date.now() > bis) throw new Error('Stapel: Zeit abgelaufen'); await new Promise((r) => setTimeout(r, 400)); } };
  const alle = () => page.evaluate(async () => (await window.PBStapel._alle()).map((s) => ({ key: s.key, name: s.name, status: s.status, n: s.n, teile: s.plan?.teile, schnitte: s.plan?.schnitte, weg: s.plan?.weg, mitTrennblatt: s.plan?.mitTrennblatt, v: s.vorschlaege })));
  const zaehlen = () => page.evaluate(async () => ({ katalog: CATALOG.length, kalender: await window.PBKalender.anzahl().catch(() => -1) }));

  // ---- 1) 3-Brief-Stapel ohne Trennblatt → Vorschlag ----
  const vorher = await zaehlen();
  const drei = await page.evaluate(async () => { const { brief, textPdf } = window.__fx; // Seite 1 verweist auf Seite 5 (Link): copyPages zöge Seite 5 sonst unsichtbar in den ersten Brief mit.
    const d = await PDFLib.PDFDocument.load(await textPdf([...brief(0, 2), ...brief(1), ...brief(2, 2)])), s = d.getPages();
    s[0].node.set(PDFLib.PDFName.of('Annots'), d.context.obj([d.context.register(d.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [60, 60, 200, 80], Border: [0, 0, 0], Dest: [s[4].ref, 'Fit'] }))]));
    const bytes = await d.save(); window.__abgelegt = []; const echt = window.signBatch; window.signBatch = async function (l, ...x) { for (const i of l) window.__abgelegt.push({ path: i.path, bytes: new Uint8Array(await i.file.arrayBuffer()) }); return echt.call(this, l, ...x); };
    return Array.from(bytes); });
  await datei('Stapel drei Briefe.pdf', drei); await warten();
  let a = (await alle()).find((s) => s.name === 'Stapel drei Briefe.pdf'); if (process.env.DBG) console.log(await page.evaluate(() => window.PBStapel.stand()), fehler);
  ok('3-Brief-Stapel → Vorschlag mit 3 Briefen (Seiten 1–2 · 3 · 4–5)', a && a.status === 'bereit' && JSON.stringify(a.teile) === '[[0,1],[2],[3,4]]' && a.schnitte['2'] === 'vorschlag' && a.schnitte['3'] === 'vorschlag' && !a.mitTrennblatt, a);
  ok('Vorschlag je Brief: Absender, Datum, Titel, Termin mit Textstelle', a.v[0].datum === '2026-11-01' && /stadtwerke/i.test(a.v[0].absender + ' ' + a.v[0].titel) && /Rechnung 4700/.test(a.v[0].titel) && a.v[0].termine.some((t) => t.datum === '2027-01-15' && /überweisen/.test(t.zitat)), a.v[0]);

  // ---- 2) Trennblatt sicher, fremder QR nicht ----
  const tb = await page.evaluate(async () => { const { brief, textPdf } = window.__fx; return Array.from(await textPdf([...brief(3), 'trennblatt', ...brief(3), 'fremd', ...brief(4)])); });
  await datei('Stapel mit Trennblatt.pdf', tb); await warten();
  a = (await alle()).find((s) => s.name === 'Stapel mit Trennblatt.pdf');
  ok('Trennblatt erkannt: sicherer Schnitt, Blatt weggelassen', a && a.mitTrennblatt && a.schnitte['2'] === 'sicher' && a.weg.includes(1), a);
  ok('fremder QR-Code ist kein Trennblatt (gehört zum Brief, kein Schnitt davor)', a && !a.weg.includes(3) && a.teile.some((t) => t.includes(3)) && !a.schnitte['3'], a);

  // ---- 3) Scan-Stapel (Bild, ohne Textebene): geputzt gelesen, unsichere Wörter ----
  const scan = await page.evaluate(async () => Array.from(await window.__fx.scanPdf([
    [['Kreiswerke Plön · Bahnhofstraße 4', 6], ['24306 Plön', 19], ['Plön, 03.12.2026', 28], ['Betreff: Abfallgebühren 2027', 33], ['Sehr geehrte Damen und Herren,', 40], ['bitte zahlen Sie bis zum 28.02.2027 den Beitrag.', 46], ['Mit freundlichen Grüßen', 70]],
    [['Gemeinde Laboe · Strandstraße 1', 6], ['24235 Laboe', 19], ['Laboe, 04.12.2026', 28], ['Betreff: Kurabgabe', 33], ['Sehr geehrte Frau Muster,', 40], ['der Termin am 12.03.2027 ist bestätigt.', 46], ['Mit freundlichen Grüßen', 70]],
  ])));
  await page.evaluate(() => localStorage.setItem('pb_texterkennung_v1', 'schnell'));
  const geputztVorher = await page.evaluate(() => window.PBLesekern.stand.geputzt);
  await datei('Scan zwei Briefe.pdf', scan); await warten();
  a = (await alle()).find((s) => s.name === 'Scan zwei Briefe.pdf');
  const geputzt = await page.evaluate(() => window.PBLesekern.stand.geputzt);
  ok('Scan-Seiten über den Lesekern gelesen (geputzt) und getrennt', a && a.status === 'bereit' && geputzt - geputztVorher === 2 && a.teile.length === 2, { a, geputzt: geputzt - geputztVorher });
  ok('Scan: Absender/Datum aus der Texterkennung', a && a.v[0].datum === '2026-12-03' && a.v[1].datum === '2026-12-04', a && a.v);

  // ---- 4) NICHTS ohne Bestätigung ----
  const mitte = await zaehlen();
  ok('nichts abgelegt, nichts eingetragen, solange niemand bestätigt', mitte.katalog === vorher.katalog && mitte.kalender === vorher.kalender, { vorher, mitte });
  ok('Meldung „n Briefe bereit zum Prüfen“', await page.evaluate(() => /^7 Briefe bereit zum Prüfen$/.test(document.getElementById('pbStapelMeldung')?.textContent || '')), await page.evaluate(() => document.getElementById('pbStapelMeldung')?.textContent));

  // ---- 5) Prüffenster: Scrollband, Schnitt abwählen, Wort korrigieren ----
  await page.click('#pbStapelMeldung');
  await page.waitForSelector('.pb-stapel-fenster .pb-st-band');
  const linien = await page.evaluate(() => [...document.querySelectorAll('.pb-st-spalt')].map((s) => s.className.replace('pb-st-spalt ', '')));
  ok('Scrollband: Vorschlag gestrichelt, kein Schnitt ohne Linie', linien.join() === 'keiner,vorschlag,vorschlag,keiner', linien);
  await page.click('[data-st-spalt="3"]'); // Schnitt vor Seite 4 abwählen
  const info = await page.textContent('.pb-st-info');
  ok('abgewählter Schnitt → weniger Teile (2 Briefe)', /^2 Briefe/.test(info), info);
  const weiter = async (teil) => { await page.click('[data-st-weiter]'); await page.waitForFunction((t) => (document.querySelector('.pb-st-kopf h2')?.textContent || '').includes(t), teil, { timeout: 30000 }); };
  await weiter('Trennblatt'); // Stapel 1 übernommen → Stapel 2 (Trennblatt)
  const linien2 = await page.evaluate(() => [...document.querySelectorAll('.pb-st-spalt')].map((s) => s.className.replace('pb-st-spalt ', '')));
  ok('Trennblatt im Scrollband: sicherer Schnitt durchgezogen, Blatt grau', linien2.includes('sicher') && await page.evaluate(() => document.querySelector('[data-st-seite="1"]').classList.contains('weg')), linien2);
  await weiter('Scan zwei'); // → Stapel 3 (Scan)
  // ein Wort korrigieren (unsicheres, sonst irgendein Wort über den Text-Knopf erzwingen)
  const korr = await page.evaluate(async () => {
    const a = (await window.PBStapel._alle()).find((s) => s.name === 'Scan zwei Briefe.pdf');
    return { key: a.key };
  });
  await page.click('[data-st-text="0"]');
  let wort = await page.$('[data-st-wort^="0:"]');
  if (!wort) { // kein unsicheres Wort gelesen: eines zur Probe als unsicher markieren (wie die Texterkennung es täte)
    await page.evaluate(async ({ key }) => { const d = await new Promise((ok) => { const r = indexedDB.open('pb_stapel_v1'); r.onsuccess = () => ok(r.result); });
      const s = await new Promise((ok) => { const r = d.transaction('seiten').objectStore('seiten').get(key + '|0'); r.onsuccess = () => ok(r.result); });
      const zi = s.zeilen.findIndex((z) => /Abfall/.test(z.text)); const at = s.zeilen[zi].text.indexOf('Abfall'); s.zeilen[zi].unsicher = [{ s: at, l: s.zeilen[zi].text.slice(at).split(/\s/)[0].length }];
      await new Promise((ok) => { const t = d.transaction('seiten', 'readwrite'); t.objectStore('seiten').put(s, key + '|0'); t.oncomplete = ok; }); }, korr);
    await page.evaluate(() => document.querySelector('.pb-st-zu')?.click());
    await page.evaluate(() => window.PBStapel.pruefen()); await page.waitForSelector('[data-st-weiter]');
    await weiter('Trennblatt'); await weiter('Scan zwei'); await page.click('[data-st-text="0"]');
    wort = await page.$('[data-st-wort^="0:"]');
  }
  ok('unsichere Wörter gelb im Text, Zähler „Nächstes unsicheres Wort“', !!wort && /\(\d+\)/.test(await page.textContent('[data-st-naechstes-wort]')));
  await wort.click();
  await page.fill('.pb-st-wortfeld input', 'Müllgebühren');
  await page.click('.pb-st-wortfeld .primary');
  const nachKorr = await page.evaluate(async ({ key }) => { const d = await new Promise((ok) => { const r = indexedDB.open('pb_stapel_v1'); r.onsuccess = () => ok(r.result); });
    const s = await new Promise((ok) => { const r = d.transaction('seiten').objectStore('seiten').get(key + '|0'); r.onsuccess = () => ok(r.result); }); return s.zeilen.map((z) => z.text).join('\n'); }, korr);
  ok('Korrektur im gemerkten Text der Seite', /Müllgebühren/.test(nachKorr), nachKorr.slice(0, 300));
  await weiter('Einordnen'); // → Einordnen
  await page.waitForSelector('[data-st-ablegen]');
  ok('Ablegen gesperrt, solange nichts „Stimmt“', await page.$eval('[data-st-ablegen]', (b) => b.disabled));
  const karten = await page.$$eval('[data-st-karte]', (k) => k.length);
  ok('Einordnen: eine Karte je Brief (2 + 2 + 2; mit Trennblatt gilt nur das Trennblatt)', karten === 6, karten);
  // lesbare Kopie an: Hinweis „nicht verschlüsselt“
  await page.click('[data-st-kopie]');
  ok('lesbare Kopie: ab Werk aus, an mit Hinweis „nicht verschlüsselt“', /nicht verschlüsselt/.test(await page.textContent('.pb-st-warn')) && await page.$$eval('[data-st-feld="Name der lesbaren Kopie"]', (x) => x.length) === 6);
  // nur den ersten Brief jedes Stapels bestätigen
  const stimmen = await page.$$('[data-st-karte] [data-st-stimmt]');
  await stimmen[0].click(); await (await page.$$('[data-st-karte] [data-st-stimmt]'))[4].click();
  ok('Ablegen (2) nach zwei „Stimmt“', /Ablegen \(2\)/.test(await page.textContent('[data-st-ablegen]')));
  await page.click('[data-st-ablegen]');
  await page.waitForSelector('[data-st-ergebnis]', { timeout: 300000 });
  const erg = await page.textContent('[data-st-ergebnis]');
  const nach = await zaehlen();
  ok('nur Bestätigtes abgelegt: 2 Briefe im Katalog, Termine im Kalender', /^2 Briefe abgelegt/.test(erg) && nach.katalog === vorher.katalog + 2 && nach.kalender >= vorher.kalender + 2, { erg, vorher, nach });
  const recs = await page.evaluate(() => CATALOG.filter((r) => r.stapel).map((r) => ({ path: r.path, snippet: r.snippet })));
  ok('abgelegt in den Ablagen: „Ort/JJJJ-MM-TT_Absender_Titel.pdf“', recs.length === 2 && recs.every((r) => /^[^/]+\/\d{4}-\d{2}-\d{2}_.+\.pdf$/.test(r.path)), recs.map((r) => r.path));
  ok('Korrektur landet im gespeicherten Text des Eintrags', recs.some((r) => /Müllgebühren/.test(r.snippet)), recs.map((r) => r.snippet.slice(0, 120)));
  const kopien = await page.evaluate(async () => {
    const out = [];
    for (const k of window.__kopien) { const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(k.bytes) }).promise; const m = await pdf.getMetadata(); const t = await (await pdf.getPage(1)).getTextContent(); out.push({ name: k.name, titel: m.info.Title, autor: m.info.Author, text: t.items.map((x) => x.str).join(' ') }); }
    return out;
  });
  ok('lesbare Kopie: Name, Titel/Absender in den Metadaten, Textschicht (auch beim Scan)', kopien.length === 2 && kopien.every((k) => /^\d{4}-\d{2}-\d{2}_.+\.pdf$/.test(k.name) && k.titel && k.autor) && kopien.some((k) => /Müllgebühren/.test(k.text)), kopien);
  const rein = await page.evaluate(async (soll) => {
    const zahl = async (b) => { const d = await PDFLib.PDFDocument.load(b); return { seiten: d.getPageCount(), objekte: d.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFLib.PDFDict && String(o.get(PDFLib.PDFName.of('Type'))) === '/Page').length }; };
    const st = (await window.PBStapel._alle()).find((x) => x.name === 'Stapel drei Briefe.pdf'), q = st && new Uint8Array(st.bytes);
    const ohne = await (async () => { const q2 = await PDFLib.PDFDocument.load(new Uint8Array(soll)), z = await PDFLib.PDFDocument.create(); (await z.copyPages(q2, [0, 1])).forEach((p) => z.addPage(p)); return z.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFLib.PDFDict && String(o.get(PDFLib.PDFName.of('Type'))) === '/Page').length; })();
    return { riegel: ohne, briefe: await Promise.all(window.__abgelegt.map((x) => zahl(x.bytes))), original: !!q && q.length === soll.length && q.every((x, i) => x === soll[i]) };
  }, drei);
  ok('Selbst-Riegel: ohne Reinigung steckte Seite 5 unsichtbar im ersten Brief', rein.riegel === 3, rein);
  ok('Abgelegte Briefe tragen nur ihre eigenen Seiten', rein.briefe.length === 2 && rein.briefe.every((x) => x.seiten === x.objekte), rein);
  ok('Original im Stapel bleibt Byte für Byte', rein.original, rein);
  await page.click('.pb-st-fuss .primary');
  const rest = await page.evaluate(() => window.PBStapel.bereiteBriefe());
  ok('nicht Bestätigtes bleibt zum späteren Prüfen (4 Briefe)', rest === 4, rest);

  // ---- 6) Masse: 31 PDFs, 120 Seiten, Abbrechen + Fortsetzen ----
  if (process.env.MASSE !== '0') {
    const t0 = Date.now();
    const anzahl = await page.evaluate(async () => {
      const { brief, textPdf } = window.__fx, files = []; let seiten = 0;
      for (let i = 0; i < 31; i++) { const s = [...brief(i * 2, 2), ...brief(i * 2 + 1, 2)]; seiten += s.length; files.push(new File([await textPdf(s)], `Masse ${String(i + 1).padStart(2, '0')}.pdf`, { type: 'application/pdf' })); }
      window.__ereignisse = []; window.__vorHalt = 0;
      // Abbrechen an einer festen Stelle: mitten in „Masse 03.pdf“, während Seite 2 gelesen wird (Seiten 1–2 sind dann gemerkt,
      // Seite 3 noch nicht). Das Ereignis kommt im selben Schritt wie das Lesen – kein Zeitrennen.
      addEventListener('pb:stapel', (e) => { const t = e.detail.text || ''; window.__ereignisse.push(t);
        if (!window.__vorHalt && /^Masse 03\.pdf: Seite 2 von/.test(t)) { window.__vorHalt = window.__ereignisse.length; window.PBStapel.abbrechen(); } });
      await window.PBStapel.hinzufuegen(files, 'tipp'); return { files: files.length, seiten };
    });
    ok('Masse: 31 PDFs mit mindestens 120 Seiten vorgemerkt', anzahl.files === 31 && anzahl.seiten >= 120, anzahl);
    await page.waitForFunction(() => window.__vorHalt > 0, null, { timeout: 300000, polling: 100 });
    await page.waitForFunction(() => !window.PBStapel.stand().laeuft, null, { timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector('[data-st-fortsetzen]').hidden, null, { timeout: 10000 }).catch(() => {});
    const halt = await page.evaluate(async () => ({ stand: window.PBStapel.stand(), offen: (await window.PBStapel._alle()).filter((s) => s.status === 'liest' || s.status === 'wartet').length, fort: !document.querySelector('[data-st-fortsetzen]').hidden }));
    ok('Abbrechen hält an, Gelesenes bleibt gemerkt, „Fortsetzen“ sichtbar', halt.stand.angehalten && halt.offen > 20 && halt.fort && /Angehalten/.test(halt.stand.text), halt);
    await page.click('button.tab[data-tab="intake"]');
    await page.click('[data-st-fortsetzen]');
    await warten();
    const ende = await page.evaluate(async () => { const a = (await window.PBStapel._alle()).filter((s) => /^Masse/.test(s.name)); return { fertig: a.filter((s) => s.status === 'bereit').length, seiten: a.reduce((n, s) => n + s.n, 0), wiederholt: (() => { const seite = (t) => (/^(Masse \d+\.pdf): Seite (\d+) von/.exec(t) || []).slice(1, 3).join('#'); const vor = new Set(window.__ereignisse.slice(0, window.__vorHalt).map(seite).filter(Boolean)), nach = window.__ereignisse.slice(window.__vorHalt).map(seite).filter(Boolean); return { vor: vor.size, doppelt: new Set(nach.filter((x) => vor.has(x))).size }; })(), seitenText: window.__ereignisse.filter((t) => /Seite \d+ von \d+/.test(t)).length }; });
    ok('Fortsetzen macht an derselben Seite weiter und liest alle 31 Stapel fertig', ende.fertig === 31 && ende.seiten === anzahl.seiten && ende.wiederholt.vor >= 3 && ende.wiederholt.doppelt <= 1, ende); // höchstens die Seite, die beim Abbrechen gerade gelesen wurde
    ok('Fortschritt Seite für Seite sichtbar', ende.seitenText >= anzahl.seiten, ende.seitenText);
    console.log(`  Masse: ${anzahl.files} PDFs, ${anzahl.seiten} Seiten in ${((Date.now() - t0) / 1000).toFixed(0)} s (Textebene; Scan-Seiten zusätzlich ~1–3 s je Seite)`);
    const nichts = await zaehlen();
    ok('Masse: ohne Bestätigung nichts abgelegt', nichts.katalog === nach.katalog, { nach, nichts });
  }
  ok('keine Seitenfehler', !fehler.length, fehler);
} finally { await browser.close(); server.close(); }
console.log(process.env.GEGEN ? `${n} Zeilen, ${rot} rot` : `test-stapel: ${n} bestanden`);
if (process.env.GEGEN && rot) process.exitCode = 3;
