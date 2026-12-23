// Rechtliches nur in den Einstellungen, keine Fußzeile, höchstens zwei Tipps (Klaus 23.12.2026). Läuft gegen das gebaute www/ (App) und
// die Quelle (Web). BILDER=<Ordner> legt Fotos ab. PB_ROOT = Kopie für die Gegenprobe.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';
import { bis } from '../bis.mjs';
const ROOT = resolve(process.env.PB_ROOT || '.'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const vorrat = await readFile(join(ROOT, 'sw.js'), 'utf8');
let sperre = false, gruen = 0, rot = 0;
const ok = (name, wert, info = '') => { if (wert) { gruen++; console.log('✓ ' + name); } else { rot++; console.log('✗ ROT: ' + name + ' – ' + String(info).slice(0, 300)); } };
const server = createServer(async (q, r) => { const [, ort, ...rest] = decodeURIComponent(new URL(q.url, 'http://x').pathname).split('/'), wurzel = ort === 'app' ? join(ROOT, 'www') : ROOT, p = resolve(wurzel, rest.join('/') || 'index.html');
  if (!p.startsWith(wurzel + sep) || (sperre && p.endsWith('impressum.html'))) { r.writeHead(404).end(); return; } try { const b = await readFile(p); r.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
const eins = (t) => t.replace(/\s+/g, ' ').trim(), lizenz = eins(await readFile(join(ROOT, 'LICENSE'), 'utf8'));
async function auf(ort, breit, hoch, sprache = 'de') {
  const c = await browser.newContext({ viewport: { width: breit, height: hoch }, serviceWorkers: 'block', hasTouch: breit < 900 }), p = await c.newPage(), fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.route('**/*', (r) => r.request().url().startsWith(url) ? r.continue() : r.abort());
  await p.addInitScript((s) => { localStorage.setItem('pb_einstellungen_themen', 'an'); localStorage.setItem('cb_lang', s); }, sprache);
  await p.goto(url + ort + '/index.html'); await bis(p, () => window.PBEinstellungen && window.PBWorkspace && typeof db !== 'undefined' && db); if (sprache !== 'de') await p.evaluate((s) => { document.documentElement.lang = s; }, sprache);
  await p.waitForTimeout(600); return { p, c, fehler };
}
const RECHT = /Impressum|Datenschutz|Haftung|Lizenz|Alle Rechte/;
try {
  for (const [ort, name] of [['app', 'App'], ['web', 'Web-Quelle']]) for (const [breit, hoch] of ort === 'app' ? [[280, 653], [360, 740], [1280, 800]] : [[360, 740]]) {
    const { p, c, fehler } = await auf(ort, breit, hoch), wo = `${name} ${breit} px`;
    const unten = []; for (const seite of ['search', 'intake', 'dir', 'mail', 'kalender', 'settings']) { await p.evaluate((s) => { try { window.PBWorkspace.navigate(s); } catch { /* gibt es dort nicht */ } }, seite); await p.waitForTimeout(150);
      unten.push(...await p.evaluate((s) => [...document.querySelectorAll('footer,.fp-badge-wrap,a[href*="impressum"]')].filter((e) => e.checkVisibility() && !e.closest('[role=dialog]')).map((e) => s + ':' + (e.className || e.tagName)), seite)); }
    ok(`${wo}: auf keiner Seite steht eine Fußzeile oder ein Rechtsverweis`, !unten.length, unten.join());
    await p.evaluate(() => window.PBWorkspace.navigate('search')); await p.waitForTimeout(200);
    // Tipp 1: das Zahnrad (unter 360 px im ☰-Menü – dann zählt das Öffnen des Menüs nicht als Weg zum Recht, sondern wird benannt)
    const zahn = p.locator('[data-pb-go="settings"]:visible, .tabs [data-tab="settings"]:visible, [data-tab="settings"]:visible, #pb-settings-button:visible').first();
    const direkt = await zahn.count() > 0; if (direkt) await zahn.click(); else await p.evaluate(() => window.PBWorkspace.navigate('settings'));
    ok(`${wo}: das Zahnrad ist direkt sichtbar`, direkt || breit < 360, 'nicht gefunden');
    const knopf = p.locator('#pbThemen [data-thema="recht"]'); await knopf.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    ok(`${wo}: „Impressum & Rechtliches“ ist das letzte Thema und trägt keinen roten Punkt`, await p.evaluate(() => { const b = [...document.querySelectorAll('#pbThemen button')].at(-1); return b?.dataset.thema === 'recht' && b.textContent === 'Impressum & Rechtliches' && !b.dataset.rot; }));
    await knopf.click(); // Tipp 2
    const da = await bis(p, () => document.querySelectorAll('#pbRechtText section[data-recht]').length === 4).then(() => true, () => false);
    const t = await p.evaluate(() => { const box = document.getElementById('pbRechtliches'), alt = [...document.querySelectorAll('#panel-settings>.note')].filter((e) => e.checkVisibility()); return { teile: Object.fromEntries([...box.querySelectorAll('section[data-recht]')].map((s) => [s.dataset.recht, s.checkVisibility() ? s.innerText : ''])), nur: alt.length === 1 && alt[0] === box, quer: document.documentElement.scrollWidth > innerWidth || [...box.querySelectorAll('*')].some((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }), knoepfe: [...box.querySelectorAll('[data-recht-ziel]')].map((b) => ({ t: b.textContent, r: b.getBoundingClientRect().right, h: b.getBoundingClientRect().height, y: Math.round(b.getBoundingClientRect().top) })), zeile: [...document.querySelectorAll('.native-status')].every((z) => box.compareDocumentPosition(z) & 4), copy: box.querySelector('.fp-copy')?.innerText || '' }; });
    ok(`${wo}: nach zwei Tipps stehen alle vier Teile da, mit Text`, da && ['impressum', 'haftung', 'datenschutz', 'lizenz'].every((k) => eins(t.teile[k] || '').length > 80) && t.nur, JSON.stringify(t.teile).slice(0, 200));
    ok(`${wo}: Datenschutz mit Netz, Pinnwand und KI, Lizenz im vollen Wortlaut`, /sechs Relais/.test(t.teile.datenschutz) && /Texterkennung beim Einlesen/.test(t.teile.datenschutz) && eins(t.teile.lizenz).includes(lizenz));
    ok(`${wo}: vier Sprungknöpfe, nichts ragt aus dem Bild`, t.knoepfe.map((k) => k.t).join() === 'Impressum,Haftungsausschluss,Datenschutz,Lizenz' && !t.quer, JSON.stringify([t.knoepfe, t.quer]));
    // Höhe wie überall in der App: 44 px bei Bedienung mit dem Finger, sonst höchstens 32 (Stand .34); keine eigene Regel hier.
    ok(`${wo}: platzsparend – Sprungknöpfe in höchstens zwei Reihen, die Versionszeile steht unter dem Kasten`, t.knoepfe.every((k) => k.h <= (breit < 900 ? 44.5 : 32.5)) && new Set(t.knoepfe.map((k) => k.y)).size <= 2 && t.zeile, JSON.stringify([t.knoepfe, t.zeile]));
    if (process.env.BILDER && ort === 'app') { await mkdir(process.env.BILDER, { recursive: true }); await p.screenshot({ path: join(process.env.BILDER, `rechtliches-${breit}.png`) }); }
    await p.locator('[data-recht-ziel="lizenz"]').click(); await p.waitForTimeout(400); ok(`${wo}: „Lizenz“ springt zur Lizenz und bleibt im Thema`, await p.evaluate(() => { const r = document.querySelector('section[data-recht="lizenz"]').getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > 0 && PBEinstellungen.thema === 'recht'; }));
    if (ort === 'app') ok(`${wo}: das © mit dem langen Druck ist noch da, im Kasten`, await p.evaluate(() => !!document.querySelector('#pbRechtliches #pbCopyright')?.checkVisibility()) && /2026 Klaus Nitzsche/.test(t.copy));
    await p.evaluate(() => PBEinstellungen.oeffne(null)); await p.waitForTimeout(150); ok(`${wo}: auch mit geladenem Text kein roter Punkt am Thema`, await p.evaluate(() => { const b = document.querySelector('#pbThemen [data-thema="recht"]'); return !!b && !b.dataset.rot; }));
    ok(`${wo}: keine Seitenfehler`, !fehler.length, fehler.join()); await c.close();
  }
  { const { p, c } = await auf('app', 360, 740, 'en'); await p.evaluate(() => { window.PBWorkspace.navigate('settings'); PBEinstellungen.oeffne('recht'); }); await bis(p, () => document.querySelectorAll('#pbRechtText section').length === 4);
    ok('Englisch: Knöpfe übersetzt, dazu der Satz, dass der Text deutsch ist', await p.evaluate(() => [...document.querySelectorAll('[data-recht-ziel]')].map((b) => b.textContent).join() === 'Imprint,Disclaimer,Privacy,Licence' && /German/.test(document.querySelector('#pbRechtText .hint').textContent))); await c.close(); }
  { sperre = true; const { p, c } = await auf('app', 360, 740); await p.evaluate(() => { window.PBWorkspace.navigate('settings'); PBEinstellungen.oeffne('recht'); });
    ok('Lässt sich der Text nicht laden, bleibt der Verweis auf die Seite', await p.locator('#pbRechtText a[href="impressum.html"]').waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false)); sperre = false; await c.close(); }
  const imp = await readFile(join(ROOT, 'impressum.html'), 'utf8'), roh = (s) => eins(s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
  const z7 = eins(/7\. Gewährleistung und Haftung\n([\s\S]*?)\n\n/.exec(await readFile(join(ROOT, 'LICENSE'), 'utf8'))[1]);
  ok('impressum.html trägt Lizenz und Haftung wortgleich zur Datei LICENSE', roh(imp).includes(lizenz) && roh(/<section data-recht="haftung">([\s\S]*?)<\/section>/.exec(imp)[1]).includes(z7));
  ok('Web-App offline: Kasten-Skript und Text liegen im Vorrat', ['./assets/rechtliches.js', './impressum.html'].every((d) => ['"' + d + '"'].every((x) => vorrat.includes(x))));
} finally { await browser.close(); server.close(); }
console.log(`Rechtliches in den Einstellungen: ${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
