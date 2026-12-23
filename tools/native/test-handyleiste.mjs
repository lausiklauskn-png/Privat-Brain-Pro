// Probe „Leisten des Geräts“ (Klaus' Wunsch über HS5, 22.12.2026): Drei-Tasten-Leiste hoch und quer (rechts, links), Wischleiste, offene
// Tastatur, Klapphandy zu und auf, Tablet. Kein Bedienelement, keine Meldung, kein Fenster und keine letzte Zeile liegt unter den Leisten.
// Die Ränder stellt CDP (Emulation.setSafeAreaInsetsOverride); die Tastatur ist ein niedrigeres Fenster ohne unteren Rand (so macht es
// Capacitor SystemBars). Postfach gestellt wie in test-mail-ebenen.mjs, nur erfundene Angaben. Kein echtes Gerät.
// Gemessen wird der Schutz im Browser und im Rahmen (Seite mit viewport-fit=cover). Im Android-Paket hält FensterRaender.java die Seite frei; dass
// Paket, Einstellung und Aufruf dazu passen, prüft Teil 0 am Quelltext – die Wirkung am Fenster nur Emulator oder Gerät. NUR=hoch wählt Lagen.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright-core';
const root = resolve(process.env.PB_WEB_ROOT || 'www'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const quelle = await readFile('tools/native/test-mail-ebenen.mjs', 'utf8'), ab = quelle.indexOf('const stellen=()=>{'), bis = quelle.indexOf('  await page.addInitScript(stellen);');
if (ab < 0 || bis < 0) throw new Error('Gestelltes Postfach in test-mail-ebenen.mjs nicht gefunden');
const stellen = quelle.slice(ab + 14, bis).trim().replace(/;$/, '');
const server = createServer(async (req, res) => {
  const p = resolve(root, '.' + new URL(req.url, 'http://local').pathname.replace(/\/$/, '/index.html'));
  if (!p.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try { let d = await readFile(p); if (p === resolve(root, 'index.html')) d = String(d).replace('initial-scale=1">', 'initial-scale=1, viewport-fit=cover">'); res.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }).end(d); } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
let gruen = 0, rot = 0;
const ok = (name, wert, info = '') => { if (wert) { console.log('✓ ' + name); gruen++; } else { console.log('✗ ROT: ' + name + ' – ' + String(info).slice(0, 420)); rot++; } };
if (!process.env.NUR || process.env.NUR === 'Paket') {
  const w = process.env.PB_ROOT || '.', lies = (p) => readFile(resolve(w, p), 'utf8'), www = await readFile(resolve(root, 'index.html'), 'utf8'), kap = JSON.parse(await lies('capacitor.config.json')), akt = await lies('android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java');
  ok('Paket: die App-Seite verlangt kein viewport-fit=cover, die Web-App schon', /name="viewport" content="width=device-width, initial-scale=1"/.test(www) && /viewport-fit=cover/.test(await lies('index.html')));
  ok('Paket: Capacitor setzt keinen eigenen Abstand (sonst doppelt)', kap.plugins.SystemBars?.insetsHandling === 'disable', JSON.stringify(kap.plugins));
  ok('Paket: FensterRaender läuft nach super.onCreate, nur in dieser App selbst', /super\.onCreate\(state\);[^{]*if \(getClass\(\) == MainActivity\.class\) \{\s*try \{ Class\.forName\("de\.familyprojekt\.fenster\.FensterRaender"\)\.getMethod\("anInhalt"/.test(akt));
  // Bildschirmtastatur, die nach dem Antippen selten nicht aufgeht (WPP 1.0.33, 23.12.2026)
  const eigen = akt.match(/super\.onCreate\(state\);[^{]*if \(getClass\(\) == MainActivity\.class\) \{\n([\s\S]*?)\n        \}\n/)?.[1] || '';
  ok('Paket: TastaturHilfe wird nach super.onCreate mit der WebView angelegt, nur in dieser App selbst', /tastaturHilfe = hilfe\.getConstructor\([^;]*\.newInstance\(this, bridge\.getWebView\(\)\);\s*tastaturBeruehrt = hilfe\.getMethod\("beruehrt"/.test(eigen) && eigen.includes('Class.forName("de.familyprojekt.fenster.TastaturHilfe")'));
  ok('Paket: TastenStreifen läuft nach FensterRaender und nach jedem Umschalten, nur in dieser App selbst', /FensterRaender fehlt im Paket", e\); \}\s*tastenStreifen\(\);/.test(eigen) && /super\.onConfigurationChanged\(neu\);[^\n]*\n\s*if \(getClass\(\) == MainActivity\.class\) tastenStreifen\(\);/.test(akt) && /Class\.forName\("de\.familyprojekt\.fenster\.TastenStreifen"\)\.getMethod\("anwenden"/.test(akt));
  // Fehlt ein Wert, startet Android die App bei dieser Umstellung neu (Schriftgröße, Sprache …) und Getipptes ist weg (WPP docs/ANDROID-GERAETE.md)
  const haupt = ((await lies('android/app/src/main/AndroidManifest.xml')).match(/<activity\b[^>]*android:name="\.MainActivity"[^>]*>/) || [''])[0], werte = (haupt.match(/android:configChanges="([^"]*)"/)?.[1] || '').split('|'), fehlt = 'orientation|keyboardHidden|keyboard|screenSize|locale|layoutDirection|smallestScreenSize|screenLayout|uiMode|navigation|density|fontScale|fontWeightAdjustment|touchscreen|colorMode|grammaticalGender|mcc|mnc'.split('|').filter((x) => !werte.includes(x));
  ok('Paket: keine Umstellung am Gerät startet die App neu (18 Werte)', !fehlt.length && werte.length === 18, fehlt.join(' '));
  ok('Paket: die Tastatur verkleinert das Fenster, sie verschiebt es nicht', haupt.includes('android:windowSoftInputMode="adjustResize"'), haupt);
  ok('Paket: jede Berührung geht an die TastaturHilfe und unverändert weiter an die Seite', /dispatchTouchEvent\(android\.view\.MotionEvent e\) \{\s*if \(tastaturBeruehrt != null\) \{\s*try \{ tastaturBeruehrt\.invoke\(tastaturHilfe, e\); \}[\s\S]{0,240}?return super\.dispatchTouchEvent\(e\);/.test(akt));
}
const LAGEN = [
  ['hoch, drei Tasten', 360, 740, { top: 24, right: 0, bottom: 48, left: 0 }],
  ['quer, Tasten rechts', 740, 360, { top: 24, right: 48, bottom: 0, left: 0 }],
  ['quer, Tasten links', 740, 360, { top: 24, right: 0, bottom: 0, left: 48 }],
  ['hoch, Wischleiste', 360, 740, { top: 24, right: 0, bottom: 24, left: 0 }],
  ['hoch, Tastatur offen', 360, 400, { top: 24, right: 0, bottom: 0, left: 0 }],
  ['Klapphandy zu', 280, 653, { top: 24, right: 0, bottom: 48, left: 0 }],
  ['Klapphandy auf', 673, 841, { top: 24, right: 0, bottom: 48, left: 0 }],
  ['Tablet quer', 1280, 800, { top: 24, right: 0, bottom: 48, left: 0 }],
].filter(([n]) => !process.env.NUR || n.includes(process.env.NUR));
/** Bedienelemente in `in_`, die auch nach dem Blättern unter einer Leiste liegen (Tipp-Prüfung in der Mitte: nur, was wirklich oben liegt). */
const unter = (page, rand, in_ = 'body') => page.evaluate(([rand, in_]) => {
  const aus = [], F = { l: rand.left, r: innerWidth - rand.right, o: rand.top, u: innerHeight - rand.bottom };
  for (const w of document.querySelectorAll(in_)) for (const e of w.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],iframe')) {
    if (!e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }) || e.closest('#pbUpdateFahne')) continue;
    e.scrollIntoView({ block: 'end', inline: 'nearest' }); const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const m = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); if (!m || !(e.contains(m) || m.contains(e))) continue;
    if (r.bottom > F.u + 2 || r.right > F.r + 2 || r.left < F.l - 2) aus.push(`${e.tagName.toLowerCase()} „${(e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 26)}“ ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
  }
  return aus;
}, [rand, in_]);
/** Kasten eines Elements ganz im freien Bereich? Leerer Text = ja. */
const frei = (page, rand, sel) => page.evaluate(([rand, sel]) => {
  const e = [...document.querySelectorAll(sel)].filter((x) => x.checkVisibility()).pop(); if (!e) return 'fehlt: ' + sel; const r = e.getBoundingClientRect();
  return r.left >= rand.left - 1 && r.top >= rand.top - 1 && r.right <= innerWidth - rand.right + 1 && r.bottom <= innerHeight - rand.bottom + 1 ? '' : sel + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round) + ' in ' + [innerWidth, innerHeight];
}, [rand, sel]);
try {
  for (const [lage, width, height, rand] of LAGEN) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await context.newPage(), fehler = [];
    page.on('pageerror', (e) => fehler.push(e.message)); page.on('dialog', (d) => d.accept());
    await context.route('**/*', (r) => r.request().url().startsWith(url) ? r.continue() : r.abort());
    await page.addInitScript(`(${stellen})()`);
    const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: rand });
    const auf = async () => { await page.goto(url); await page.waitForFunction(() => window.PBMailDevice && window.PBWorkspace && window.PBNavigation && window.PBClaude && window.PBStapel); await page.waitForTimeout(500); };
    const warte = (ms = 350) => page.waitForTimeout(ms), alles = [];
    const nimm = async (wo, l) => { for (const x of l) if (x) alles.push(wo + ': ' + x); };
    await auf();
    const gemessen = await page.evaluate(() => window.PBRand());
    ok(`${lage}: PBRand() kennt die Leisten`, gemessen.oben === rand.top && gemessen.rechts === rand.right && gemessen.unten === rand.bottom && gemessen.links === rand.left, JSON.stringify(gemessen));

    for (const t of await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-tab]')].map((x) => x.dataset.tab))].filter((t) => t !== 'mail'))) {
      await page.evaluate((t) => document.querySelector(`[data-tab="${t}"]`).click(), t); await warte(); await nimm('Seite ' + t, await unter(page, rand));
      await nimm('Seite ' + t, [await page.evaluate((u) => { const p = document.querySelector('.wrap>.panel.on'); return p && p.getBoundingClientRect().bottom > u + 1 ? 'Seite reicht bis ' + Math.round(p.getBoundingClientRect().bottom) : ''; }, height - rand.bottom)]);
    }
    ok(`${lage}: alle Seiten samt letzter Zeile frei`, !alles.length, alles.slice(0, 5).join(' | ')); alles.length = 0;

    // Listen, die Skripte selbst hinstellen
    await page.evaluate(() => document.querySelector('[data-tab="search"]').click()); await warte();
    const listen = await page.evaluate(() => [...document.querySelectorAll('#pb-palette-button,details.native-app-menu>summary,details:has(>#pb-search-language-menu)>summary')].filter((e) => e.checkVisibility()).length);
    if (await page.locator('#pb-palette-button').isVisible()) { await page.click('#pb-palette-button'); await warte(); await nimm('Farben', [await frei(page, rand, '#pb-palette')]); await page.keyboard.press('Escape'); }
    if (await page.locator('details:has(#pb-search-language-menu)>summary').isVisible()) { await page.click('details:has(#pb-search-language-menu)>summary'); await warte(); await nimm('Sprache', [await frei(page, rand, '#pb-search-language-menu')]); await page.keyboard.press('Escape'); }
    await page.evaluate(() => document.querySelector('[data-tab="explorer"]').click()); await warte();
    let pops = 0; for (const s of await page.locator('summary:has(+.pb-pop)').all()) if (await s.isVisible()) { await s.click(); await warte(150); pops++; await nimm('Liste im Explorer', [await frei(page, rand, 'details[open]>.pb-pop')]); await s.click(); }
    ok(`${lage}: aufgeklappte Listen (Farben, Sprache, Explorer) frei`, !alles.length && listen > 0 && pops > 0, alles.join(' | ') || JSON.stringify({ listen, pops })); alles.length = 0;

    // Postfach: Liste, letzte Mail, Mail, „⋯“, schwebender Knopf, Schreiben
    await page.evaluate(() => document.querySelector('[data-tab="mail"]').click()); await page.locator('#mailWorkspace [data-live-uid="100"]').waitFor({ state: 'visible' }); await warte();
    await nimm('Mail-Liste', await unter(page, rand, '#mailWorkspace'));
    await nimm('letzte Mail', [await page.evaluate((u) => { const l = [...document.querySelectorAll('#mailWorkspace [data-live-uid]')].pop(); l.scrollIntoView({ block: 'end' }); const r = l.getBoundingClientRect(); return r.bottom > u + 1 ? 'bis ' + Math.round(r.bottom) : ''; }, height - rand.bottom)]);
    const fab = page.locator('[data-mail-fab]'), schwebt = await fab.isVisible(); if (schwebt) await nimm('runder Knopf', [await frei(page, rand, '[data-mail-fab]')]);
    await page.locator('#mailWorkspace [data-live-uid="100"]').click(); await warte(600); await nimm('Mail', await unter(page, rand, '#mailWorkspace'));
    const mehr = page.locator('[data-mail-ebene-knopf="mehr"]'); if (await mehr.isVisible().catch(() => false)) { await mehr.click(); await warte(); await nimm('⋯ der Mail', [await frei(page, rand, '.mail-reader-actions[data-ebene-menu]')]); await page.evaluate(() => document.querySelector('[data-mail-ebene-decke]').click()); await warte(); }
    if (await fab.isVisible()) await fab.click(); else await page.evaluate(() => [...document.querySelectorAll('#mailWorkspace [data-live-text=reply],#mailWorkspace [data-live-text=compose]')].find((x) => x.checkVisibility())?.click());
    await page.locator('#pb-live-text').waitFor({ state: 'visible' }); await warte(); await nimm('Schreiben', await unter(page, rand, '#mailWorkspace'));
    ok(`${lage}: Postfach (Liste, letzte Mail, Mail, ⋯, runder Knopf, Schreiben) frei`, !alles.length, alles.slice(0, 5).join(' | ')); alles.length = 0;

    // ✦: Knopf, Fenster in drei Größen samt Eingabe, an den Rand gezogen
    await auf(); await nimm('✦-Knopf', [await frei(page, rand, '.pb-claude-knopf')]);
    await page.evaluate(() => window.PBClaude.oeffnen()); await page.locator('.pb-claude').waitFor(); await warte(500);
    for (const s of ['normal', 'klein', 'voll']) { await page.locator(`[data-pb-claude-stufe="${s}"]`).click(); await warte(); await nimm('✦ ' + s, [await frei(page, rand, '.pb-claude'), ...await unter(page, rand, '.pb-claude')]); }
    await page.evaluate(() => window.PBClaude.schliessen()); await warte();
    const k = await page.locator('.pb-claude-knopf').boundingBox(); await page.mouse.move(k.x + 20, k.y + 20); await page.mouse.down(); await page.mouse.move(width / 2, height / 2, { steps: 4 }); await page.mouse.move(width - 2, height - 2, { steps: 4 }); await page.mouse.up(); await warte();
    await nimm('✦ in die Ecke gezogen', [await frei(page, rand, '.pb-claude-knopf')]);
    ok(`${lage}: ✦-Knopf und KI-Fenster samt Eingabe frei`, !alles.length, alles.slice(0, 5).join(' | ')); alles.length = 0;

    // Meldungen, Fenster, Bild, Stapel prüfen, Datei-Ansicht, Werkzeug
    await page.evaluate(() => { document.querySelector('.toast').classList.add('on'); document.querySelector('.toast').textContent = 'Eine etwas längere Meldung zur Probe, damit sie umbricht.'; const s = document.createElement('button'); s.className = 'pb-stapel-meldung'; s.textContent = '2 Briefe bereit zum Prüfen'; document.body.append(s); });
    await warte(); await nimm('Meldung', [await frei(page, rand, '.toast'), await frei(page, rand, '.pb-stapel-meldung')]);
    await page.evaluate(() => document.querySelector('.pb-stapel-meldung').remove());
    const lang = Array.from({ length: 40 }, (_, i) => `<p>Zeile ${i + 1}</p>`).join('') + '<button>Letzter Knopf</button>';
    await page.evaluate((l) => { const d = document.createElement('dialog'); d.className = 'live-dialog'; d.id = 'probeDialog'; d.innerHTML = l; document.body.append(d); d.showModal(); }, lang); await warte();
    await nimm('Dialog', [await frei(page, rand, '#probeDialog'), ...await unter(page, rand, '#probeDialog')]); await page.evaluate(() => document.getElementById('probeDialog').remove());
    await page.evaluate((l) => { document.getElementById('modalBox').innerHTML = l; document.getElementById('modalBg').classList.add('on'); }, lang); await warte();
    await nimm('Fenster', [await frei(page, rand, '#modalBox'), ...await unter(page, rand, '#modalBox')]); await page.evaluate(() => document.getElementById('modalBg').classList.remove('on'));
    await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1600; c.getContext('2d').fillRect(0, 0, 1200, 1600); document.getElementById('lightboxImg').src = c.toDataURL(); document.getElementById('lightboxBg').classList.add('on'); }); await warte();
    await nimm('Bild groß', [await frei(page, rand, '#lightboxImg'), ...await unter(page, rand, '#lightboxBg')]); await page.evaluate(() => document.getElementById('lightboxBg').classList.remove('on'));
    for (const [wo, klasse] of [['Datei-Ansicht', 'native-file-viewer'], ['Werkzeug', 'pb-tool-frame']]) { await page.evaluate((k) => { const f = document.createElement('div'); f.className = k; f.id = 'probeRahmen'; f.innerHTML = '<button>Oben</button><iframe title="Inhalt" style="flex:1;border:0;width:100%"></iframe>'; document.body.append(f); }, klasse); await warte(150); await nimm(wo, [...await unter(page, rand, '#probeRahmen'), await frei(page, rand, '#probeRahmen iframe'), await frei(page, rand, '#probeRahmen button')]); await page.evaluate(() => document.getElementById('probeRahmen').remove()); }
    ok(`${lage}: Meldungen, Dialog, Fenster, großes Bild, Datei-Ansicht und Werkzeug frei`, !alles.length, alles.slice(0, 5).join(' | ')); alles.length = 0;

    await page.evaluate(async () => {
      const db = await new Promise((r, n) => { const q = indexedDB.open('pb_stapel_v1', 1); q.onupgradeneeded = () => { q.result.createObjectStore('stapel', { keyPath: 'key' }); q.result.createObjectStore('seiten'); }; q.onsuccess = () => r(q.result); q.onerror = () => n(q.error); });
      const t = db.transaction('stapel', 'readwrite'); t.objectStore('stapel').put({ key: 'probe', name: 'Probestapel.pdf', n: 6, zeit: Date.now(), status: 'bereit', abgelegt: [], vorschlaege: [{}, {}], plan: { schnitte: { 3: 'vorschlag' }, gruende: {}, mitTrennblatt: false, weg: [], wegGrund: {}, beilage: {}, teile: [[0, 1, 2], [3, 4, 5]], gelesen: 6 } });
      await new Promise((r) => { t.oncomplete = r; }); db.close(); await window.PBStapel.pruefen();
    });
    await page.locator('.pb-stapel-fenster .pb-st-kopf').waitFor(); await warte(); const stapel = await unter(page, rand, '.pb-stapel-fenster');
    const kopf = await page.evaluate((o) => { const f = document.querySelector('.pb-stapel-fenster'); f.scrollTop = 1e6; return { geblaettert: f.scrollTop, oben: Math.round(f.querySelector('.pb-st-kopf').getBoundingClientRect().top) >= o }; }, rand.top);
    ok(`${lage}: „Stapel prüfen“ frei, der Kopf bleibt beim Blättern unter der Statusleiste`, !stapel.length && kopf.oben, stapel.slice(0, 4).join(' | ') + JSON.stringify(kopf));
    if (lage === LAGEN[0][0]) {
      // Ältere WebView: env() ist 0, nur Capacitor liefert den Rand als --safe-area-inset-*.
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, right: 0, bottom: 0, left: 0 } });
      await page.evaluate(() => { for (const [k, v] of [['top', 24], ['bottom', 48]]) document.documentElement.style.setProperty('--safe-area-inset-' + k, v + 'px'); }); await warte();
      ok(`${lage}: auch mit dem Wert von Capacitor allein (env() = 0)`, (await frei(page, rand, '.toast')) === '' && (await page.evaluate(() => window.PBRand().unten)) === 48, await frei(page, rand, '.toast'));
    }
    ok(`${lage}: keine Seitenfehler, kein Querlaufen`, !fehler.length && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), fehler.join(' | '));
    if (process.env.BILDER) await page.screenshot({ path: `${process.env.BILDER}/${lage.replace(/[^a-zA-Z]+/g, '-')}.png` });
    await context.close();
  }
} finally { await browser.close(); server.close(); }
console.log(`Leisten des Geräts: ${gruen} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
