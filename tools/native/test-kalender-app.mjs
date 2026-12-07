// Kalender in der App-Hülle (gebautes www/, gestellte Brücke; Klaus 04.12.2026: Kalender „genau wie in der Familienakte“, und der Bauauftrag
// „Knopftexte liegen übereinander“ vom Tablet 1.0.69). Geprüft bei 360 · 700 · 1024 · 1440 px: Knopf links neben dem Zahnrad, die Seite zeigt
// den Rahmen mit den Ansichten der Familienakte, im Kopf überschneidet sich nichts und keine Beschriftung ist abgeschnitten, die Seite
// läuft nicht quer; der Rahmen füllt den Platz unter der Leiste.
import { start, ok, total } from './_gp-harness.mjs';
const h = await start();
try {
  for (const [width, touch] of [[360, true], [700, true], [1024, true], [1440, false]]) {
    const page = await h.open({ width, touch });
    const fehler = []; page.on('pageerror', (e) => fehler.push(String(e)));
    await page.waitForFunction(() => window.PBKalender && (document.getElementById('pbKalenderTab')?.isConnected || document.getElementById('pbKalenderMenu')?.isConnected));
    ok(`${width}px: Kalender-Knopf links neben dem Zahnrad`, await page.evaluate(() => document.getElementById('pbKalenderTab').nextElementSibling?.dataset.tab === 'settings'));
    await page.click('#pbKalenderTab');
    const f = await (await page.waitForSelector('iframe[data-kal-rahmen="seite"]', { state: 'attached' })).contentFrame();
    await f.waitForSelector('[data-mk-notizen]', { timeout: 20000 });
    ok(`${width}px: die Seite ist die der Familienakte („Fristen und Aufgaben“, Mein Kalender mit Notizen · Tagebuch · App-Glocke)`, await f.evaluate(() => document.querySelector('.page-title .kopf-text')?.textContent === 'Fristen und Aufgaben' && !!document.querySelector('[data-mk-tagebuch]') && !!document.querySelector('.glocken-schalter')));
    const m = await f.evaluate(() => {
      const sichtbar = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const kopf = ['[data-mk-notizen]', '[data-mk-tagebuch]', '.glocken-schalter'].map((s) => document.querySelector(s)).filter((e) => e && sichtbar(e));
      const r = kopf.map((b) => b.getBoundingClientRect());
      const ueber = r.some((a, i) => r.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      const alle = [...document.querySelectorAll('.page-title button, #mein-kalender button, [data-mein-kalender] button, .schedule-summary button, .fristen-chips button')].filter(sichtbar);
      const abgeschnitten = alle.filter((b) => b.textContent.trim() && b.scrollWidth > b.clientWidth + 1 && getComputedStyle(b).overflowX === 'visible').map((b) => b.textContent.trim().slice(0, 24));
      return { n: kopf.length, ueber, abgeschnitten, quer: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
    });
    ok(`${width}px: Notizen · Tagebuch · App-Glocke überschneiden sich nicht, keine Beschriftung abgeschnitten, kein Querlaufen`, m.n === 3 && !m.ueber && !m.abgeschnitten.length && !m.quer, JSON.stringify(m));
    const platz = await page.evaluate(() => { const r = document.querySelector('iframe[data-kal-rahmen="seite"]').getBoundingClientRect(); return { breit: r.width >= innerWidth - 40, hoch: r.bottom <= innerHeight + 2 && r.height >= 400, quer: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(`${width}px: der Rahmen füllt den Platz unter der Leiste, die App läuft nicht quer`, platz.breit && platz.hoch && !platz.quer, JSON.stringify(platz));
    ok(`${width}px: keine Seitenfehler`, fehler.length === 0, fehler.join(' | '));
    await page.context().close();
  }
} finally { await h.stop(); }
console.log(`Kalender in der App: ${total()} grün`);
