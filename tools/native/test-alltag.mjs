// „ich suche meine Krankschreibungen“ (Klaus, 25.12.2026 über HS-NEU): die Arbeitsunfähigkeitsbescheinigungen stehen oben, auch wenn eine
// Gehaltsabrechnung das Wort enthält; was die Suche noch nicht kennt, steht als „n von m“ da. Beide Suchen (Startseite, Dateien), mit und
// ohne Modell, fertiger und halb fertiger Stand. Nur erfundene Unterlagen; das Modell ist gestellt. Aufruf: node tools/native/test-alltag.mjs
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { resolve, extname } from 'node:path'; import { chromium } from 'playwright-core';
const root = resolve(process.env.WWW || 'www'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (q, r) => { const p = resolve(root, '.' + new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')); let d; try { d = await readFile(p); } catch { return r.writeHead(404).end(); } r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(d); });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
let gut = 0, rot = 0; const ok = (n, w, z) => { w ? gut++ : rot++; console.log(`${w ? '✓' : '✗'} ${n}${w ? '' : ' → ' + JSON.stringify(z)}`); };
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM, args: ['--no-sandbox'] });
async function auf(modell) {
  const page = await browser.newPage(); await page.route('**/*', (r) => r.request().url().startsWith(url) ? r.continue() : r.abort());
  // Das gestellte Modell hält ausgerechnet die Gehaltsabrechnung für das Passendste.
  if (modell) await page.addInitScript(() => { const v = (t) => { const a = new Float32Array(384); a[/gehalt|krank|lohn/i.test(t) ? 0 : 1] = 1; return a; }; window.__CB_EMBED_STUB__ = { embedPassageBatch: async (l) => l.map(v), embedPassage: async (t) => v(t), embedQuery: async (t) => v(t) }; });
  await page.goto(url); await page.waitForFunction(() => window.PBSuchFrage && window.PBSortierkern && window.PBAlltag && window.PBWorkspace && typeof db !== 'undefined' && db);
  await page.evaluate(async () => {
    window.lege = async (halb, nurWerte) => {
      const D = [['Scan-1.pdf', 'Arbeitsunfähigkeitsbescheinigung\nErstbescheinigung\nVersicherte: Mara Testfeld\narbeitsunfähig seit 02.11.2026 bis 09.11.2026\nDr. Beispiel'],
        ['Scan-2.pdf', 'Dr. Beispiel, Hausarzt\nARBEITSUNFAEHIGKEITSBESCHEINIGUNG\nFolgebescheinigung bis 16.11.2026'],
        ['Scan-3.pdf', 'Gehaltsabrechnung November 2026\nBruttolohn 3.200 Euro, Steuerklasse 1\nFehltage: Krankschreibung 5 Tage, Krankschreibungen bitte einreichen\nAuszahlungsbetrag 2.100 Euro'],
        ['Scan-4.pdf', 'Rechnung Stadtwerke Beispielstadt 54,20 Euro Autostrom'], ['Scan-5.pdf', 'Zulassungsbescheinigung Teil I\nAmtliches Kennzeichen XX-AB 123'],
        ['Scan-6.pdf', 'Zulassungsbescheinigung Teil II\nAmtliches Kennzeichen XX-AB 123'], ['Scan-7.pdf', 'Heizkostenabrechnung 2025 Musterweg'],
        ['Scan-8.pdf', 'Brief der Krankenkasse\nSie waren vom 02.11. bis 16.11.2026 arbeitsunfähig.']];
      CATALOG.length = 0;
      for (const [i, [name, voll]] of D.entries()) { const offen = halb && i % 2 === 1, text = offen && !nurWerte ? '' : voll, toks = tokens((name + ' ').repeat(2) + text);
        const r = { hash: await sha256(new TextEncoder().encode(name).buffer), name, path: name, type: 'application/pdf', ext: 'pdf', date: Date.UTC(2026, 10, i === 7 ? 30 : 20 - i), size: 1, snippet: text, summary: '', vector: buildVector(toks), tf: termFreq(toks), nameTokens: tokens(name), category: 'x', dupes: [], tags: [] };
        if (offen && !nurWerte) r.nachlesen = 1;
        if (window.__CB_EMBED_STUB__ && !offen) r.evec = Array.from(await __CB_EMBED_STUB__.embedPassage(text));
        CATALOG.push(r); await idbPut('catalog', r); }
      renderResults._ctx = null; EMBED.backfilling = true; rebuildIndex(); await PBSortierkern.nachordnen();
    };
    window.frag = async (q) => { document.querySelector('#q').value = q; await renderResults(q); await renderResults._pending; await new Promise((r) => setTimeout(r, 50));
      return { start: [...document.querySelectorAll('#results .card')].map((c) => CATALOG.find((r) => r.hash === c.dataset.hash)?.name.slice(5, 6)).join(''), info: document.querySelector('#searchInfo').textContent,
        dateien: PBSuchFrage.suchen(CATALOG, q, [], PBSuchFrage.kontext(CATALOG)).treffer.map((h) => h.r.name.slice(5, 6)).join('') }; };
  });
  return page;
}
const F = 'ich suche meine Krankschreibungen', vorn = (s, a) => [...s.slice(0, a.length)].sort().join('') === a;
for (const modell of [false, true]) {
  const page = await auf(modell), w = modell ? 'mit Modell' : 'ohne Modell', frag = (q) => page.evaluate((q) => window.frag(q), q);
  await page.evaluate(() => window.lege(false)); let e = await frag(F);
  ok(`${w}, fertig: Startseite zeigt beide Arbeitsunfähigkeitsbescheinigungen oben, die Gehaltsabrechnung darunter`, vorn(e.start, '12') && e.start.indexOf('3') > 1, e);
  ok(`${w}, fertig: „Dateien“ ebenso`, vorn(e.dateien, '12') && e.dateien.indexOf('3') > 1, e);
  ok(`${w}, fertig: der Brief, der es nur umschreibt, steht darunter`, e.dateien.indexOf('8') > 1 && e.start.indexOf('8') > 1, e);
  ok(`${w}, fertig: die Zeile nennt das gesuchte Papier und keinen Rest`, /auch gesucht als „Arbeitsunfähigkeitsbescheinigung“/.test(e.info) && !/ von \d+ Dateien|noch gelesen/.test(e.info), e.info);
  e = await frag('Lohnzettel'); ok(`${w}: „Lohnzettel“ findet die Gehaltsabrechnung zuerst`, e.start[0] === '3' && e.dateien === '3', e);
  e = await frag('Gehaltsabrechnungen'); ok(`${w}: „Gehaltsabrechnungen“ stellt sie vor andere Abrechnungen`, e.start[0] === '3' && e.dateien[0] === '3' && e.dateien.includes('7'), e);
  e = await frag('Fahrzeugschein'); ok(`${w}: „Fahrzeugschein“ ist Teil I, nicht Teil II`, e.start[0] === '5' && e.dateien === '5', e);
  e = await frag('Krankschreibung Stadtwerke'); ok(`${w}: weitere Wörter der Frage gelten weiter`, !/[12]/.test(e.dateien), e);
  e = await frag('Rechnung'); ok(`${w}: eine Frage ohne Alltagswort bleibt wie bisher`, e.dateien === '4' && !/auch gesucht/.test(e.info), e);
  // „AU“ neben HU oder TÜV ist die Abgasuntersuchung (Fund der Privaten Akte, Familienakte 2.28.144)
  await page.evaluate(async () => { const n = 'Scan-9.pdf', text = 'Prüfbericht\nHU / AU bestanden, Kennzeichen XX-AB 123', toks = tokens(text), r = { hash: await sha256(new TextEncoder().encode(n).buffer), name: n, path: n, type: 'application/pdf', ext: 'pdf', date: Date.UTC(2026, 11, 1), size: 1, snippet: text, summary: '', vector: buildVector(toks), tf: termFreq(toks), nameTokens: tokens(n), category: 'x', dupes: [], tags: [] }; CATALOG.push(r); rebuildIndex(); renderResults._ctx = null; });
  e = await frag(F); const tuev = await frag('TÜV'); ok(`${w}: ein TÜV-Bericht mit „HU / AU“ ist keine Krankschreibung, „TÜV“ findet ihn`, !e.dateien.includes('9') && vorn(e.start, '12') && tuev.dateien === '9', { e, tuev });
  await page.evaluate(() => window.lege(true)); e = await frag(F);
  ok(`${w}, halb gelesen: das Gelesene steht oben, der Rest ist genannt`, e.start[0] === '1' && e.dateien[0] === '1' && /4 Dateien werden noch gelesen/.test(e.info), e);
  if (modell) { ok('halb gelesen: „nach Bedeutung bisher 4 von 8 Dateien“', /nach Bedeutung bisher 4 von 8 Dateien/.test(e.info), e.info);
    await page.evaluate(() => window.lege(true, true)); e = await frag(F);
    ok('nur die Bedeutung ist halb fertig: beide Papiere oben, „4 von 8“ steht da, sonst nichts', vorn(e.start, '12') && /bisher 4 von 8 Dateien/.test(e.info) && !/noch gelesen/.test(e.info), e); }
  // Der Stand je Eintrag ist gemerkt; ein nachgelesener Text muss trotzdem sofort gelten.
  await page.evaluate(() => window.lege(true)); await frag(F); await page.evaluate(() => { CATALOG[1].snippet = 'Arbeitsunfähigkeitsbescheinigung\nFolgebescheinigung'; delete CATALOG[1].nachlesen; }); e = await frag(F);
  ok(`${w}: ein gerade fertig gelesener Brief steht sofort mit oben`, vorn(e.start, '12') && vorn(e.dateien, '12') && /3 Dateien werden/.test(e.info), e);
  // Suche nach Namen: nur, was Titel oder Dateiname sagen.
  await page.evaluate(async () => { await window.lege(false); CATALOG[1].titel = 'Arbeitsunfähigkeitsbescheinigung · Dr. Beispiel'; MODE = 'name'; }); e = await frag('Krankschreibung');
  ok(`${w}, Suche nach Namen: findet den Titel, nicht den Inhalt`, e.start === '2', e);
  await page.close();
}
await browser.close(); server.close(); console.log(`Alltagswörter: ${gut} gut, ${rot} ROT`); process.exit(rot ? 1 : 0);
