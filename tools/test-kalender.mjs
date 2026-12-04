// Kalender in Private Brain Pro (Klaus 04.12.2026). Echter Chromium-Lauf über die Seite (index.html), nur erfundene Einträge.
// Geprüft: Knopf und Seite, Ansichten, das eine Eingabefenster (Erinnerung, Tagebuch, Notiz; „erinnere mich morgen um 9 …“ aus dem Kern),
// Bearbeiten, Papierkorb, Doppelte zusammenführen, Glocke, Übergabe als .ics, Backup-Anschluss, vier Sprachen, keine Emojis, Kern gepinnt.
// Exit 0 = grün · 1 = rot.   PB_ROOT=<ordner> prüft eine andere Arbeitskopie (Gegenprobe).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from 'playwright-core';
const root = process.env.PB_ROOT || new URL('..', import.meta.url).pathname;
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const angefragt = new Set();
const server = createServer(async (req, res) => {
  try { const raw = decodeURIComponent(req.url.split('?')[0]); const path = raw === '/' ? 'index.html' : raw.slice(1); angefragt.add(path);
    const data = await readFile(join(root, path)); res.setHeader('content-type', TYP[extname(path)] || 'application/octet-stream'); res.end(data); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const exe = [process.env.CB_CHROMIUM, '/usr/bin/chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
let checks = 0, rot = 0;
function ok(name, condition, info = '') { if (condition) { console.log('✓ ' + name); checks++; } else { console.log('✗ ROT: ' + name + (info ? ' – ' + info : '')); rot++; } }
const tagKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const heute = new Date(), morgen = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + 1);

try {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const fehler = []; page.on('pageerror', (e) => fehler.push(String(e)));
  await page.goto(url);
  await page.waitForFunction(() => window.PBKalender && document.getElementById('pbKalenderTab'), null, { timeout: 15000 });
  const speicher = () => page.evaluate(() => JSON.parse(localStorage.getItem('pb_kalender_v1') || '{"eintraege":[]}').eintraege);

  // 1. Knopf und Seite
  const knopf = await page.evaluate(() => { const b = document.getElementById('pbKalenderTab'); return { tab: b.dataset.tab, label: b.getAttribute('aria-label'), svg: !!b.querySelector('svg'), wo: b.closest('.workspace-tools,.native-toolbar-quick') ? 'leiste' : '' }; });
  ok('Kalender-Knopf mit Liniensymbol und Namen steht in der Leiste', knopf.tab === 'kalender' && knopf.label === 'Kalender' && knopf.svg && knopf.wo === 'leiste', JSON.stringify(knopf));
  ok('Die Hauptwege bleiben unverändert (vier Hauptseiten im Quelltext)', await page.evaluate(() => document.querySelectorAll('.main-pages .tab').length === 4));
  await page.click('#pbKalenderTab');
  await page.waitForFunction(() => document.getElementById('panel-kalender').classList.contains('on'));
  ok('Tipp öffnet die Kalender-Seite (eigene Seite, Adresse #kalender, als aktuell markiert)', await page.evaluate(() => location.hash === '#kalender' && !document.getElementById('panel-search').classList.contains('on') && document.getElementById('pbKalenderTab').getAttribute('aria-current') === 'page'));
  ok('Sechs Ansichten aus dem Kern (Tag … Jahr), Monat ab Werk', await page.evaluate(() => { const c = [...document.querySelectorAll('[data-kal-ansicht]')]; return c.map((x) => x.dataset.kalAnsicht).join() === 'tag,woche,w2,w3,monat,jahr' && document.querySelector('[data-kal-ansicht="monat"]').getAttribute('aria-pressed') === 'true'; }));
  ok('Monatsansicht zeigt den heutigen Tag markiert', await page.evaluate((h) => document.querySelector(`.pb-kal-tag[data-kal-tag="${h}"]`)?.classList.contains('heute'), tagKey(heute)));
  ok('Drei Einstiege (Glocke, Buch, Blatt) öffnen dasselbe Fenster', await page.evaluate(() => ['erinnerung', 'tagebuch', 'notiz'].every((a) => document.querySelector(`[data-kal-eingabe="${a}"] svg`))));

  // 2. Erinnerung über das eine Fenster, Tag und Uhrzeit aus dem Text (Kern erinnerungAusText)
  await page.click('[data-kal-eingabe="erinnerung"]');
  await page.waitForSelector('dialog.pb-kal-fenster[open]');
  ok('Fenster öffnet mit „Erinnerung“ vorgewählt, drei Wahl-Chips', await page.evaluate(() => { const c = [...document.querySelectorAll('[data-kal-art]')]; return c.length === 3 && document.querySelector('[data-kal-art="erinnerung"]').getAttribute('aria-pressed') === 'true'; }));
  await page.fill('[data-kal-text]', 'Erinnere mich morgen um 9 Uhr, Jens anzurufen');
  ok('Gesprochener Satz füllt Tag und Uhrzeit (morgen, 09:00)', await page.evaluate(() => [document.querySelector('[data-kal-feld="datum"]').value, document.querySelector('[data-kal-feld="zeit"]').value]).then(([d, z]) => d === tagKey(morgen) && z === '09:00'));
  await page.click('[data-kal-farbe="petrol"]');
  await page.click('[data-kal-speichern]');
  let e = await speicher();
  const jens = e.find((r) => r.recordType === 'task');
  ok('Erinnerung gespeichert: Kurztitel, Tag, Uhrzeit, Farbe, Erinnerung zur Uhrzeit', jens && jens.data.title === 'Jens anzurufen' && jens.data.dueAt === tagKey(morgen) && jens.data.dueTime === '09:00' && jens.data.farbe === 'petrol' && jens.data.erinnerungen.includes('0m') && jens.data.kalenderEintragen === true, JSON.stringify(jens));
  ok('Fenster bleibt offen für den nächsten Eintrag (Platzhalter „Nächster Eintrag …“)', await page.evaluate(() => document.querySelector('dialog.pb-kal-fenster').open && document.querySelector('[data-kal-text]').placeholder.startsWith('Nächster')));

  // 3. Chip schaltet nur die Art: Tagebuch mit Stimmung
  await page.click('[data-kal-art="tagebuch"]');
  ok('Chip „Tagebuch“: Stimmung sichtbar, Erinnern nicht', await page.evaluate(() => !document.querySelector('.pb-kal-stimmung').hidden && document.querySelector('.pb-kal-erinnern').hidden));
  await page.fill('[data-kal-text]', 'Heute war ein guter Tag am See');
  await page.click('[data-kal-stimmung="4"]');
  await page.click('[data-kal-speichern]');
  e = await speicher();
  ok('Tagebucheintrag mit Stimmung gespeichert, ohne Schlüsselwort', e.some((r) => r.recordType === 'memory' && r.data.art === 'tagebuch' && r.data.text === 'Heute war ein guter Tag am See' && r.data.stimmung === 4));

  // 4. Notiz ohne und mit Erinnerungswunsch
  await page.click('[data-kal-art="notiz"]');
  await page.fill('[data-kal-text]', 'Milch kaufen');
  ok('Notiz ohne Erinnerungswunsch: kein Erinnern-Teil', await page.evaluate(() => document.querySelector('.pb-kal-zeiten').hidden));
  await page.click('[data-kal-speichern]');
  await page.fill('[data-kal-text]', 'Erinnere mich morgen um 10 Uhr an den Zahnarzt');
  ok('Notiz mit „erinnere mich“: „Erinnern lassen“ von selbst an, Tag und Zeit gefüllt', await page.evaluate(() => document.querySelector('.pb-kal-haken input').checked && !document.querySelector('.pb-kal-zeiten').hidden && document.querySelector('[data-kal-feld="zeit"]').value === '10:00'));
  await page.click('[data-kal-speichern]');
  e = await speicher();
  const notiz = e.find((r) => r.recordType === 'memory' && r.data.art === 'notiz' && r.data.erinnerungId);
  ok('Notizen gespeichert; die mit Wunsch trägt einen Termin', e.some((r) => r.data.art === 'notiz' && r.data.text === 'Milch kaufen' && !r.data.erinnerungId) && notiz && e.find((r) => r.id === notiz.data.erinnerungId)?.data.dueTime === '10:00');

  // 5. „Tagebucheintrag …“ im Erinnerungsfenster wird Tagebuch (speicherPlan des Kerns)
  await page.click('[data-kal-art="erinnerung"]');
  await page.fill('[data-kal-text]', 'Tagebucheintrag heute war schön');
  await page.click('[data-kal-speichern]');
  e = await speicher();
  ok('„Tagebucheintrag …“ gesprochen → Tagebuch ohne das Schlüsselwort', e.some((r) => r.data.art === 'tagebuch' && r.data.text === 'Heute war schön'));
  await page.evaluate(() => document.querySelector('dialog.pb-kal-fenster').close());

  // 6. Ansicht zeigt den Termin; Bearbeiten
  const balken = page.locator(`[data-kal-termin="${jens.id}"]`).first();
  ok('Termin steht als farbiger Balken im Monat', await balken.count() > 0 && await balken.evaluate((b) => getComputedStyle(b).backgroundColor === 'rgb(11, 127, 122)'));
  await balken.click();
  await page.waitForSelector('dialog.pb-kal-fenster[open]');
  ok('Tipp auf den Termin öffnet ihn zum Bearbeiten', await page.evaluate(() => document.getElementById('pbKalFensterTitel').textContent.startsWith('Bearbeiten') && document.querySelector('[data-kal-feld="zeit"]').value === '09:00'));
  await page.fill('[data-kal-feld="zeit"]', '11:30');
  await page.click('[data-kal-speichern]');
  e = await speicher();
  ok('Geänderte Uhrzeit gespeichert, kein zweiter Termin', e.filter((r) => r.data.title === 'Jens anzurufen').length === 1 && e.find((r) => r.id === jens.id).data.dueTime === '11:30');
  await page.click('[data-kal-ansicht="woche"]'); await page.click('[data-kal-ansicht="jahr"]');
  ok('Jahresansicht markiert belegte Tage', await page.evaluate((m) => document.querySelector(`.pb-kal-mini-tag[data-kal-tag="${m}"]`)?.classList.contains('belegt'), tagKey(morgen)));
  await page.click(`.pb-kal-mini-tag[data-kal-tag="${tagKey(morgen)}"]`);
  ok('Tag aus dem Jahr öffnet die Tagesansicht mit dem Termin', await page.evaluate((id) => document.querySelector('[data-kal-ansicht="tag"]').getAttribute('aria-pressed') === 'true' && !!document.querySelector(`.pb-kal-raster [data-kal-zeile="${id}"]`), jens.id));

  // 7. Papierkorb
  await page.click(`.pb-kal-raster [data-kal-zeile="${jens.id}"] [aria-label="Löschen"]`);
  e = await speicher();
  ok('Löschen legt in den Papierkorb (nicht weg)', !!e.find((r) => r.id === jens.id)?.data.geloeschtAm && await page.locator(`[data-kal-weg="${jens.id}"]`).count() === 1);
  ok('Papierkorb ist ab Werk zugeklappt', await page.evaluate(() => !document.querySelector('[data-kal-kasten="papierkorb"]').open));
  await page.click('[data-kal-kasten="papierkorb"]>summary');
  await page.click(`[data-kal-weg="${jens.id}"] [aria-label="Wiederherstellen"]`);
  ok('Wiederherstellen holt ihn zurück', !(await speicher()).find((r) => r.id === jens.id).data.geloeschtAm);

  // 8. Doppelte (Kern doppelteTermine/ergaenzung)
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('pb_kalender_v1')); const t = (id, c, extra) => ({ id, recordType: 'task', status: 'offen', createdAt: c, updatedAt: c, notes: null, source: 'probe', data: { title: 'Elternabend', dueAt: '2099-12-20', dueTime: '18:00', kalenderEintragen: true, ...extra } });
    d.eintraege.push(t('D-A', '2026-12-01T10:00:00Z', {}), t('D-B', '2026-12-02T10:00:00Z', { farbe: 'rot' })); localStorage.setItem('pb_kalender_v1', JSON.stringify(d)); dispatchEvent(new StorageEvent('storage', { key: 'pb_kalender_v1' })); });
  await page.waitForFunction(() => document.querySelector('[data-kal-doppelte]')?.dataset.kalDoppelte === '1');
  ok('Zwei gleiche Termine werden als Doppelte gezählt', true);
  await page.click('[data-kal-doppelte]');
  await page.click('[data-kal-zusammen]');
  e = await speicher();
  ok('Zusammenführen: der ältere bleibt und bekommt die Farbe, der andere geht in den Papierkorb', !e.find((r) => r.id === 'D-A').data.geloeschtAm && e.find((r) => r.id === 'D-A').data.farbe === 'rot' && !!e.find((r) => r.id === 'D-B').data.geloeschtAm);
  await page.evaluate(() => document.querySelector('dialog.pb-kal-doppelt').close());

  // 9. Glocke (erinnerungsZeiten des Kerns)
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('pb_kalender_v1')); const n = new Date(Date.now() - 60000), p = (x) => String(x).padStart(2, '0');
    d.eintraege.push({ id: 'G-1', recordType: 'task', status: 'offen', createdAt: n.toISOString(), updatedAt: n.toISOString(), notes: null, source: 'probe', data: { title: 'Tabletten nehmen', dueAt: `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`, dueTime: `${p(n.getHours())}:${p(n.getMinutes())}`, erinnerungen: ['0m'], kalenderEintragen: true } });
    localStorage.setItem('pb_kalender_v1', JSON.stringify(d)); dispatchEvent(new StorageEvent('storage', { key: 'pb_kalender_v1' })); window.PBKalender.pruefen(); });
  ok('Fällige Erinnerung: die Glocke meldet sich mit dem Titel', await page.evaluate(() => { const g = document.querySelector('[data-kal-glocke]'); return !g.hidden && g.textContent.includes('Tabletten nehmen'); }));
  await page.click('[data-kal-glocke-ok]');
  await page.evaluate(() => window.PBKalender.pruefen());
  ok('Nach „OK“ läutet dieselbe Erinnerung nicht noch einmal', await page.evaluate(() => document.querySelector('[data-kal-glocke]').hidden && JSON.parse(localStorage.getItem('pb_kalender_v1_gemeldet') || localStorage.getItem('pb_kalender_gemeldet_v1') || '[]').length === 1));

  // 10. In den Gerätekalender (.ics aus icsDatei des Kerns)
  await page.evaluate(() => { window.__icsDownload = null; HTMLAnchorElement.prototype.click = function () { window.__icsDownload = this.download; }; });
  await page.click('[data-kal-ics]');
  const ics = await page.evaluate(() => window.__pbKalenderIcs || '');
  if (process.env.ZEIG) console.log(ics);
  ok('.ics mit allen offenen Terminen und ihren Erinnerungen (VALARM)', /BEGIN:VCALENDAR[\s\S]*SUMMARY:Jens anzurufen[\s\S]*BEGIN:VALARM[\s\S]*TRIGGER:-PT0M/.test(ics) && ics.includes('SUMMARY:Elternabend'));
  ok('.ics nennt Private Brain Pro, nicht die Familienakte', ics.includes('PRODID:-//Private Brain Pro//') && !/Familienakte/i.test(ics) && ics.includes('@private-brain-pro'));
  ok('.ics ohne Tagebuch und Notizen (gehen nicht hinaus)', !ics.includes('guter Tag') && !ics.includes('Milch'));

  // 11. Backup: Schnappschuss und Zurücklesen (ergänzt nur)
  const snap = await page.evaluate(() => window.PBKalender.snapshot());
  const n = await page.evaluate((s) => { localStorage.setItem('pb_kalender_v1', JSON.stringify({ v: 1, eintraege: [] })); dispatchEvent(new StorageEvent('storage', { key: 'pb_kalender_v1' })); return window.PBKalender.mergeSnapshot(s); }, snap);
  ok('Backup-Schnappschuss liest alle Einträge zurück', n === JSON.parse(snap).eintraege.length && n >= 8, String(n));
  ok('Zweites Einlesen ergänzt nichts doppelt', await page.evaluate((s) => window.PBKalender.mergeSnapshot(s), snap) === 0);
  const sicherung = await readFile(join(root, 'native/native-sicherung.js'), 'utf8');
  ok('„Backup des Tresors“ nimmt den Kalender mit und liest ihn zurück', /art: 'kalender'/.test(sicherung) && /PBKalender\.snapshot\(\)/.test(sicherung) && /PBKalender\.mergeSnapshot\(/.test(sicherung) && /pb:kalender-geaendert/.test(sicherung));

  // 12. Vier Sprachen, keine Emojis
  for (const [lang, titel, tag] of [['en', 'Calendar', 'Day'], ['ru', 'Календарь', 'День'], ['pl', 'Kalendarz', 'Dzień'], ['de', 'Kalender', 'Tag']]) {
    await page.evaluate((l) => { document.documentElement.lang = l; }, lang);
    await page.waitForFunction((x) => document.querySelector('.pb-kal-titel').textContent === x, titel);
    ok(`${lang}: Seite, Knopf und Ansichten übersetzt`, await page.evaluate(([x, d]) => document.getElementById('pbKalenderTab').getAttribute('aria-label') === x && document.querySelector('[data-kal-ansicht="tag"]').textContent === d, [titel, tag]));
  }
  ok('Keine Emojis auf der Kalender-Seite und im Fenster', await page.evaluate(() => !/\p{Extended_Pictographic}/u.test(document.getElementById('panel-kalender').textContent + document.querySelector('dialog.pb-kal-fenster').textContent + document.getElementById('pbKalenderTab').textContent)));

  // 13. Kern gepinnt, nicht nachgebaut
  ok('Die Seite lädt den gepinnten Kern (assets/kalenderkern/*.js)', ['kalender', 'kalender-ansicht', 'kalender-eingabe', 'kalender-doppelte', 'kalender-text', 'family-privacy'].every((x) => angefragt.has(`assets/kalenderkern/${x}.js`)), [...angefragt].filter((x) => x.includes('kalender')).join(','));
  ok('Keine Fehler auf der Seite', fehler.length === 0, fehler.join(' | '));

  // 14. Handy: Seite ohne Querlaufen
  await page.setViewportSize({ width: 360, height: 760 });
  await page.click('[data-kal-ansicht="monat"]');
  ok('360 px: Kalender ohne waagrechtes Querlaufen', await page.evaluate(() => { const p = document.getElementById('panel-kalender'); return p.scrollWidth <= p.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }));
  await ctx.close();
} catch (err) { ok('Probe lief durch', false, String(err?.stack || err)); }
finally { await browser.close(); server.close(); }
console.log(`\nKalender: ${checks} grün · ${rot} rot`);
process.exit(rot ? 1 : 0);
