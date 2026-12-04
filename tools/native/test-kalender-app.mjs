// Kalender in der App-Hülle (gebautes www/, gestellte Brücke): Knopf neben dem Zahnrad, Seite auf, Knöpfe mit Wort laufen nicht
// ineinander und zeigen ihr Symbol (Tablet 1.0.69, Klaus 04.12.2026: „Erinner|Tagebu|Notiz“ übereinander, ohne Symbol).
import { start, ok, total } from './_gp-harness.mjs';
const h = await start();
try {
  for (const [width, touch] of [[1100, true], [1280, false], [412, true]]) {
    const page = await h.open({ width, touch });
    await page.waitForFunction(() => window.PBKalender && (document.getElementById('pbKalenderTab')?.isConnected));
    ok(`${width}px: Kalender-Knopf links neben dem Zahnrad`, await page.evaluate(() => document.getElementById('pbKalenderTab').nextElementSibling?.dataset.tab === 'settings'));
    await page.click('#pbKalenderTab');
    await page.waitForSelector('[data-kal-eingabe="erinnerung"]', { state: 'visible' });
    const m = await page.evaluate(() => {
      const knoepfe = [...document.querySelectorAll('[data-kal-eingabe],[data-kal-doppelte],[data-kal-ics]')].filter((b) => b.offsetParent);
      const r = knoepfe.map((b) => b.getBoundingClientRect());
      const ueber = r.some((a, i) => r.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      const wortGanz = knoepfe.every((b) => { const s = b.querySelector('span'); return !s || getComputedStyle(s).display === 'none' || b.scrollWidth <= b.clientWidth + 1; });
      const symbole = knoepfe.every((b) => { const g = b.querySelector('svg')?.getBoundingClientRect(); return g && g.width >= 14 && g.height >= 14; });
      return { n: knoepfe.length, ueber, wortGanz, symbole };
    });
    ok(`${width}px: ${m.n} Knöpfe oben überlappen nicht, Wort passt hinein, jedes Symbol ist zu sehen`, m.n === 5 && !m.ueber && m.wortGanz && m.symbole);
    await page.context().close();
  }
} finally { await h.stop(); }
console.log(`Kalender in der App: ${total()} grün`);
