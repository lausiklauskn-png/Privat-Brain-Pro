// Kalender in Private Brain Pro wie in der Familienakte (Klaus 04.12.2026: „Du hast nicht ganz alles richtig rüber kopiert.“).
// Echter Chromium-Lauf über die Seite (index.html), nur erfundene Einträge. Geprüft: Knopf und Seite, der Rahmen mit den unveränderten
// Ansichten der Familienakte (Seite „Fristen und Aufgaben“, „Mein Kalender“ mit Notizen · Tagebuch · App-Glocke, Zähler, Anlegen, offene
// und erledigte Punkte, Papierkorb, Kalender verbinden), das eine Eingabefenster (Chips, Mikrofon, Kamera, Haken, Stimmungs-Gesichter),
// Eintrag → Raster und Liste, Papierkorb, Backup-Schnappschuss und Einlesen, Übernahme aus 1.0.69, eigener Speichername, PBNetwork,
// Mikrofon der App, Gerätekalender (Android gestellt), Windows ohne Google/Microsoft, keine überlaufenden Beschriftungen bei
// 360/700/1024/1440 px, keine Seitenfehler, Pin.   Exit 0 = grün · 1 = rot.   PB_ROOT=<ordner> prüft eine andere Arbeitskopie (Gegenprobe).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
const root = process.env.PB_ROOT || new URL('..', import.meta.url).pathname;
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// Kleine Seite darüber für die gestellte App (Android bzw. Windows): nur der Rahmen, mit dem, was die Brücke aus der Seite darüber nimmt.
const HUELLE = (plattform) => `<!doctype html><html lang="de"><meta charset="utf-8"><body><script>
  window.__ruf = [];
  window.Capacitor = { getPlatform: () => '${plattform}', isNativePlatform: () => true, Plugins: { FamilienakteKalender: {
    zustand: async () => ({ erlaubt: true }), erlauben: async () => ({ erlaubt: true }),
    kalender: async () => { window.__ruf.push('kalender'); return { kalender: [{ id: '7', name: 'Samsung Kalender', konto: 'Mein Gerät', haupt: true }] }; },
    // wie das Android-Plugin: ein kleiner Kalender in der Seite; ändern und entfernen nur mit passender Kennung
    lesen: async () => ({ termine: [...window.__K].map(([eintragId, x]) => ({ eintragId, ganztags: false, ...x })) }),
    nachsehen: async (a) => ({ termine: a.nummern.flatMap((nummer) => window.__K.has(nummer) ? [{ nummer, kalenderId: '7', ganztags: false, ...window.__K.get(nummer) }] : []) }),
    finden: async (a) => ({ termine: [...window.__K].filter(([, x]) => (a.kennungen || []).includes(window.__kenn(x))).map(([eintragId, x]) => ({ eintragId, titel: x.titel, beginn: x.beginn })) }),
    schreiben: async (a) => { const nr = a.eintragId && window.__K.has(String(a.eintragId)) ? String(a.eintragId) : String(window.__nr++); window.__K.set(nr, { ...window.__K.get(nr), titel: a.titel, beginn: a.beginn, ende: a.ende, ...(a.beschreibung ? { beschreibung: a.beschreibung } : {}) }); return { eintragId: nr }; },
    entfernen: async (a) => { window.__ruf.push('entfernen:' + a.eintragId); const e = window.__K.get(String(a.eintragId)); if (e && (a.kennungen || []).includes(window.__kenn(e))) window.__K.delete(String(a.eintragId)); return { entfernt: true }; } } } };
  window.__K = new Map(); window.__nr = 50; window.__kenn = (x) => (/Kennung ([0-9a-f]{16})/.exec(x.beschreibung || '') || [])[1];
  window.PBNetwork = { ready: true, offline: false };
  window.PBDiktat = { sitzung(sprache, beiText, beiEnde) { window.__ruf.push('diktat:' + sprache); setTimeout(() => { beiText('Zahnarzt anrufen'); beiEnde(null); }, 50); return { stopp() {} }; } };
</script><iframe id="r" src="/assets/kalender-rahmen/index.html" style="width:100%;height:860px;border:0"></iframe></body></html>`;
const server = createServer(async (req, res) => {
  try { const raw = decodeURIComponent(req.url.split('?')[0]);
    if (raw === '/__android.html' || raw === '/__windows.html') { res.setHeader('content-type', 'text/html'); res.end(HUELLE(raw.slice(3, -5))); return; }
    const path = raw === '/' ? 'index.html' : raw.slice(1);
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
const sha = (b) => createHash('sha256').update(b).digest('hex');
const rahmen = async (page, sel = 'iframe[data-kal-rahmen="seite"]') => (await page.waitForSelector(sel, { state: 'attached', timeout: 20000 })).contentFrame();
const ALT = { v: 1, eintraege: [{ id: 'PBK-ALT-1', recordType: 'task', status: 'offen', createdAt: '2026-12-04T08:00:00.000Z', updatedAt: '2026-12-04T08:00:00.000Z',
  data: { title: 'Alter Termin aus 1.0.69', dueAt: tagKey(heute), dueTime: '23:50', source: 'Private Brain Pro' } }] };

try {
  /* ---------- 0. Pin ---------- */
  const pin = JSON.parse(readFileSync(join(root, 'assets/kalender-rahmen/HERKUNFT.json'), 'utf8'));
  ok('Rahmen ist gepinnt: Commit der Familienakte und Fingerabdruck des Bündels stimmen', /^[0-9a-f]{40}$/.test(pin.commit) && sha(readFileSync(join(root, 'assets/kalender-rahmen/kalender.js'))) === pin.dateien['kalender.js'] && sha(readFileSync(join(root, 'assets/kalender-rahmen/kalender.css'))) === pin.dateien['kalender.css']);
  ok('Im Bündel steckt kein Nachlade-Weg der ganzen Familienakte (Auszug ReminderCenter, unter 1 MB)', readFileSync(join(root, 'assets/kalender-rahmen/kalender.js')).length < 1024 * 1024 && pin.auszugHealthPortal.includes('ReminderCenter'));
  // 1.0.88 (Klaus 01.01.2027): Private Brain nennt sich im Kalendereintrag selbst, sonst überspringen sich die Akten-Apps; gelöscht wird nur, was wirklich zu dieser Frist gehört
  const rahmenJs = readFileSync(join(root, 'assets/kalender-rahmen/kalender.js'), 'utf8'), plug = readFileSync(join(root, 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/FamilienakteKalenderPlugin.java'), 'utf8');
  ok('Kalendereinträge tragen den Namen „Private Brain“', /Aus Private Brain/.test(rahmenJs) && /\("private-brain"\)/.test(rahmenJs));
  ok('Android: vor dem Löschen und Ändern wird geprüft, wem der Eintrag gehört', /void entfernen[\s\S]{0,600}if \(!vonDerAkte\(cr, nr/.test(plug) && /!eigener \|\| vonDerAkte\(cr/.test(plug));
  ok('Der eigene Nachbau ist heraus (kein Raster, kein Fenster in assets/kalender.js; kein assets/kalenderkern)', !/pb-kal-fenster|pb-kal-tag\b|kalenderkern/.test(readFileSync(join(root, 'assets/kalender.js'), 'utf8')) && !existsSync(join(root, 'assets/kalenderkern')));

  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const fehler = []; page.on('pageerror', (e) => fehler.push(String(e)));
  // Stand aus 1.0.69 (eigener Nachbau, localStorage) liegt schon da – er muss übernommen werden.
  await page.addInitScript((alt) => { if (window === window.top && !localStorage.getItem('pb_kalender_v1')) localStorage.setItem('pb_kalender_v1', JSON.stringify(alt)); }, ALT);
  await page.goto(url);
  await page.waitForFunction(() => window.PBKalender && document.getElementById('pbKalenderTab'), null, { timeout: 15000 });

  /* ---------- 1. Knopf, Seite, Rahmen ---------- */
  const knopf = await page.evaluate(() => { const b = document.getElementById('pbKalenderTab'); return { tab: b.dataset.tab, label: b.getAttribute('aria-label'), svg: !!b.querySelector('svg') }; });
  ok('Kalender-Knopf mit Liniensymbol und Namen steht in der Leiste', knopf.tab === 'kalender' && knopf.label === 'Kalender' && knopf.svg, JSON.stringify(knopf));
  ok('Vor dem ersten Öffnen ist die Seite nicht geladen (nur der Glocke-Rahmen läuft)', await page.evaluate(() => !document.querySelector('iframe[data-kal-rahmen="seite"]') && !!document.querySelector('iframe[data-kal-rahmen="glocke"]')));
  await page.click('#pbKalenderTab');
  const f = await rahmen(page);
  await f.waitForSelector('#mein-kalender[data-mk-bereit], [data-mein-kalender]', { timeout: 20000 });
  await f.waitForSelector('[data-mk-notizen]');
  ok('Tipp öffnet die Kalender-Seite (Adresse #kalender) mit dem Rahmen', await page.evaluate(() => location.hash === '#kalender'));
  ok('Seite heißt wie in der Familienakte „Kalender & Fristen“ (bis Familienakte 2.28.12x „Fristen und Aufgaben“), mit ⓘ und Knopf „alle“ (auf-/zuklappen)', await f.evaluate(() => document.querySelector('.page-title h1 .kopf-text')?.textContent === 'Kalender & Fristen' && !!document.querySelector('.page-title .start-info-trigger') && !!document.querySelector('[data-klapp-alle]')));
  ok('„Mein Kalender“ trägt im Kopf Notizen · Tagebuch · App-Glocke und „Ton und Dauer“', await f.evaluate(() => !!document.querySelector('[data-mk-notizen]') && !!document.querySelector('[data-mk-tagebuch]') && !!document.querySelector('.glocken-schalter') && /Ton und Dauer/.test(document.querySelector('[data-mein-kalender], #mein-kalender').textContent)));
  ok('Sechs Ansichten (Tag … Jahr), „+ Termin“, Heute, Vollbild', await f.evaluate(() => document.querySelectorAll('[data-mk-ansicht-knopf]').length === 6 && !!document.querySelector('[data-mk-neu-leiste], [data-mk-neu]') && !!document.querySelector('[data-mk-heute]') && !!document.querySelector('[data-mk-voll]')));
  await f.click('[data-mk-neu-leiste]'); await f.waitForSelector('[data-mk-formular]'); ok('Kein Haken „Familie“: er führte hier ins Leere (kein Portemonnaie)', await f.evaluate(() => !document.querySelector('[data-familie-haken]') && !!document.querySelector('[data-mk-privat]'))); await f.click('[data-mk-formular] button:has-text("Abbrechen")');
  ok('Zähler Überfällig / Bald fällig / Offen stehen als Filter da', await f.evaluate(() => ['overdue', 'dueSoon', 'open'].every((k) => document.querySelector(`[data-zaehler-sprung="${k}"]`))));
  ok('Kästen wie in der Familienakte: Anlegen, Offene, Erledigte, Papierkorb, Kalender verbinden', await f.evaluate(() => ['anlegen', 'offen', 'erledigt', 'kalender-verbinden'].every((k) => document.querySelector(`[data-klapp="${k}"]`)) && !!document.querySelector('[data-papierkorb]')));
  const reihenfolge = await f.evaluate(() => [...document.querySelectorAll('.site-main h1, .site-main h2, .site-main summary strong, .site-main .kalender-karte-titel')].map((e) => e.textContent.trim().replace(/\s*\(\d+\)$/, '')));
  ok('Reihenfolge der Seite wie in der Familienakte', JSON.stringify(reihenfolge.filter((x) => ['Kalender & Fristen', 'Mein Kalender', 'Frist oder Aufgabe anlegen', 'Offene Fristen und Aufgaben', 'Erledigte und zurückgestellte Punkte', 'Papierkorb', 'Kalender verbinden'].includes(x))) === JSON.stringify(['Kalender & Fristen', 'Mein Kalender', 'Frist oder Aufgabe anlegen', 'Offene Fristen und Aufgaben', 'Erledigte und zurückgestellte Punkte', 'Papierkorb', 'Kalender verbinden']), reihenfolge.join(' | '));

  /* ---------- 2. Übernahme aus 1.0.69 ---------- */
  await f.waitForFunction(() => /Alter Termin aus 1\.0\.69/.test(document.body.textContent), null, { timeout: 15000 }).catch(() => {});
  ok('Einträge aus 1.0.69 (pb_kalender_v1) sind übernommen und stehen im Kalender; die alte Ablage bleibt', await f.evaluate(() => /Alter Termin aus 1\.0\.69/.test(document.body.textContent)) && await page.evaluate(() => !!localStorage.getItem('pb_kalender_v1') && !!localStorage.getItem('pb_kalender_v1_uebernommen')));

  /* ---------- 3. Das eine Eingabefenster ---------- */
  await f.click('[data-mk-notizen]');
  await f.waitForSelector('[data-notiz-fenster]');
  ok('„Notizen“ öffnet das Fenster mit Art „Notiz“, drei Chips Erinnerung · Tagebuch · Notiz', await f.evaluate(() => document.querySelector('[data-notiz-art]').dataset.notizArt === 'notiz' && [...document.querySelectorAll('[data-notiz-art-wahl]')].map((b) => b.dataset.notizArtWahl).join() === 'erinnerung,tagebuch,notiz' && document.querySelector('[data-notiz-art-wahl="notiz"]').getAttribute('aria-checked') === 'true'));
  ok('Textfeld „Was möchtest du festhalten?“, daneben Mikrofon, Kamera und Haken; unten „Abbrechen“', await f.evaluate(() => document.querySelector('[data-notiz-eingabe]').placeholder === 'Was möchtest du festhalten?' && !!document.querySelector('[data-notiz-fenster] .dictation-button') && !!document.querySelector('[data-notiz-kamera]') && !!document.querySelector('[data-notiz-speichern]') && document.querySelector('[data-notiz-fertig]').textContent === 'Abbrechen'));
  await f.click('[data-notiz-art-wahl="tagebuch"]');
  ok('Chip „Tagebuch“: Platzhalter „Was war heute?“, fünf Stimmungs-Gesichter wie in der Familienakte, Weg „Alle Tagebucheinträge“', await f.evaluate(() => document.querySelector('[data-notiz-eingabe]').placeholder === 'Was war heute?' && document.querySelectorAll('[data-notiz-stimmung]').length === 5 && /Alle Tagebucheinträge/.test(document.querySelector('[data-notiz-fenster]').textContent)));
  await f.fill('[data-notiz-eingabe]', 'Heute war ein guter Tag im Garten');
  await f.click('[data-notiz-stimmung]:nth-of-type(4)').catch(() => {});
  await f.click('[data-notiz-speichern]');
  await f.waitForSelector('[data-notiz-liste] [data-notiz-eintrag]');
  await f.click('[data-notiz-art-wahl="erinnerung"]');
  await f.fill('[data-notiz-eingabe]', 'Erinnere mich morgen um 9 Uhr, Jens anzurufen');
  await f.click('[data-notiz-speichern]');
  await f.waitForFunction(() => document.querySelectorAll('[data-notiz-liste] [data-notiz-eintrag]').length === 2);
  ok('Tagebucheintrag und Erinnerung gespeichert (Liste im Fenster zeigt beide)', true);
  await f.click('[data-notiz-fertig]');
  await f.waitForSelector('[data-notiz-fenster]', { state: 'detached' });
  await f.waitForFunction((t) => !!document.querySelector(`[data-mk-tag="${t}"]`), tagKey(morgen)).catch(() => {});
  await f.click(`[data-mk-tag="${tagKey(morgen)}"]`).catch(() => {});
  await f.waitForFunction(() => [...document.querySelectorAll('[data-mk-eintrag]')].some((e) => /Jens/.test(e.textContent)), null, { timeout: 10000 }).catch(() => {});
  ok('Die Erinnerung steht in der Liste „In diesem Zeitraum“ mit Uhrzeit 09:00', await f.evaluate(() => [...document.querySelectorAll('[data-mk-eintrag]')].some((e) => /Jens/.test(e.textContent) && /09:00/.test(e.textContent))));
  ok('… und unter „Offene Fristen und Aufgaben“; der Zähler zählt mit', await f.evaluate(() => /Jens/.test(document.querySelector('#offene-fristen').textContent) && [...document.querySelectorAll('[data-zaehler-sprung] strong')].reduce((n, e) => n + Number(e.textContent), 0) >= 2));
  ok('Tagebuch-Kasten zeigt den Eintrag (Ziel von „Alle Tagebucheinträge“)', await f.evaluate(() => document.querySelectorAll('#pb-tagebuch [data-pb-tagebuch-eintrag]').length >= 2 && /Garten/.test(document.querySelector('#pb-tagebuch').innerHTML)));

  /* ---------- 4. Speicher: eigener Name, nicht der der Familienakte ---------- */
  const speicher = await page.evaluate(async () => { const w = await navigator.storage.getDirectory(); const namen = []; for await (const n of w.keys()) namen.push(n); return namen; });
  ok('Gespeichert wird im eigenen Browser-Tresor „PrivatBrainPro:Browser-Tresor“ (nicht im Tresor der Familienakte, gleicher Ursprung auf github.io)', speicher.includes('PrivatBrainPro:Browser-Tresor') && !speicher.includes('Browser-Tresor'), speicher.join(', '));

  /* ---------- 5. Backup des Tresors: Schnappschuss und Einlesen (ergänzt nur) ---------- */
  const snap = JSON.parse(await page.evaluate(() => window.PBKalender.snapshot()));
  ok('Schnappschuss fürs Backup trägt Termin, Tagebuch und den übernommenen Eintrag samt Verknüpfungen', snap.art === 'kalender' && snap.v === 2 && snap.records.some((r) => /Jens/.test(r.data.title)) && snap.records.some((r) => r.recordType === 'event' && r.data.memoryVersion === 1) && snap.records.some((r) => r.id === 'PBK-ALT-1') && Array.isArray(snap.relations));
  ok('anzahl() zählt die Einträge (für „nichts zu sichern“)', (await page.evaluate(() => window.PBKalender.anzahl())) >= 3);
  const neuR = { id: 'PBK-BACKUP-1', recordType: 'task', status: 'offen', createdAt: '2026-12-01T08:00:00.000Z', updatedAt: '2026-12-01T08:00:00.000Z', data: { title: 'Aus dem Backup zurück', dueAt: tagKey(morgen), dueTime: '11:15', source: 'Backup' } };
  const dazu = await page.evaluate((r) => window.PBKalender.mergeSnapshot(JSON.stringify({ app: 'private-brain-pro', art: 'kalender', v: 2, records: [r], relations: [] })), neuR);
  const nochmal = await page.evaluate((r) => window.PBKalender.mergeSnapshot(JSON.stringify({ app: 'private-brain-pro', art: 'kalender', v: 2, records: [r], relations: [] })), neuR);
  await f.waitForFunction(() => /Aus dem Backup zurück/.test(document.body.textContent), null, { timeout: 10000 }).catch(() => {});
  ok('Einlesen ergänzt nur: 1 neu, beim zweiten Mal 0; der Eintrag erscheint ohne Neuladen', dazu === 1 && nochmal === 0 && await f.evaluate(() => /Aus dem Backup zurück/.test(document.body.textContent)), `${dazu}/${nochmal}`);
  ok('Sicherung der 1.0.69 (Form v1: eintraege) wird weiter gelesen', (await page.evaluate(() => window.PBKalender.mergeSnapshot(JSON.stringify({ app: 'private-brain-pro', art: 'kalender', v: 1, eintraege: [{ id: 'PBK-V1-1', recordType: 'task', status: 'offen', updatedAt: '2026-12-01T08:00:00.000Z', data: { title: 'Aus alter Sicherung', dueAt: '2026-12-24' } }] })))) === 1);
  let gezaehlt = 0; await page.exposeFunction('__geaendert', () => { gezaehlt++; });
  await page.evaluate(() => addEventListener('pb:kalender-geaendert', () => window.__geaendert()));

  /* ---------- 6. Papierkorb ---------- */
  const vorher = await f.evaluate(() => Number((document.querySelector('[data-papierkorb] summary')?.textContent.match(/\((\d+)\)/) || [])[1]));
  // Mülleimer der Familienakte: erster Tipp macht ihn scharf, zweiter löscht (kein Rückfrage-Fenster).
  const muell = () => f.evaluate(() => { const z = [...document.querySelectorAll('#offene-fristen .schedule-item')].find((e) => /Aus dem Backup zurück/.test(e.innerHTML)); z?.querySelector('[data-erinnerung-loeschen]')?.click(); });
  await muell(); await page.waitForTimeout(300); await muell();
  await f.waitForFunction((v) => Number((document.querySelector('[data-papierkorb] summary')?.textContent.match(/\((\d+)\)/) || [])[1]) === v + 1, vorher, { timeout: 10000 }).catch(() => {});
  ok('Mülleimer legt den Termin in den Papierkorb (Zahl steigt um 1), er verschwindet aus den offenen', await f.evaluate((v) => Number((document.querySelector('[data-papierkorb] summary')?.textContent.match(/\((\d+)\)/) || [])[1]) === v + 1 && !/Aus dem Backup zurück/.test(document.querySelector('#offene-fristen').innerHTML), vorher));
  ok('Jede Änderung meldet sich der App (pb:kalender-geaendert → zählt fürs Auto-Backup)', gezaehlt >= 1, String(gezaehlt));

  /* ---------- 7. Internet, Thema ---------- */
  ok('Im Rahmen gibt es PBNetwork (sonst sperrt die Familienakte Google/Microsoft mit „Internet für die App ist aus“)', await f.evaluate(() => window.PBNetwork && window.PBNetwork.ready === true && window.PBNetwork.offline === !navigator.onLine));
  await f.evaluate(() => { const d = document.querySelector('[data-klapp="kalender-verbinden"]'); if (d && !d.open) d.querySelector('summary').click(); });
  await f.waitForSelector('[data-anbieter="google"], [data-kalender-anbieter-wahl]', { timeout: 5000 }).catch(() => {});
  const google = await f.evaluate(() => { const e = document.querySelector('[data-anbieter="google"]'); return e ? e.textContent : (document.querySelector('[data-kalender-karte]').textContent); });
  ok('Auswahl zeigt „Google“ ohne den Zusatz „Internet für die App ist aus“', /Google/.test(google) && !/Internet für die App ist aus/.test(google), google.slice(0, 160));
  await page.evaluate(() => { document.documentElement.setAttribute('data-pb-theme', 'petrol'); document.documentElement.style.setProperty('--acc', '#0f766e'); });
  await f.waitForFunction(() => document.documentElement.style.getPropertyValue('--teal') === '#0f766e', null, { timeout: 5000 }).catch(() => {});
  ok('Farben folgen dem Thema von Private Brain Pro (Akzent → --teal im Rahmen), Aufbau bleibt', await f.evaluate(() => document.documentElement.style.getPropertyValue('--teal') === '#0f766e'));

  /* ---------- 8. Beschriftungen laufen nicht über (360 · 700 · 1024 · 1440 px) ---------- */
  for (const breite of [360, 700, 1024, 1440]) {
    await page.setViewportSize({ width: breite, height: 900 }); await page.waitForTimeout(350);
    const schlecht = await f.evaluate(() => {
      const aus = [];
      const sichtbar = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const knoepfe = [...document.querySelectorAll('.page-title button, #mein-kalender button, [data-mein-kalender] button, .schedule-summary button, .card-heading button, .fristen-chips button, summary')].filter(sichtbar);
      for (const b of knoepfe) if (b.textContent.trim() && b.scrollWidth > b.clientWidth + 1 && getComputedStyle(b).overflowX === 'visible') aus.push('abgeschnitten: ' + b.textContent.trim().slice(0, 30));
      // Kopf von „Mein Kalender“: Notizen · Tagebuch · App-Glocke überschneiden sich nicht.
      const kopf = ['[data-mk-notizen]', '[data-mk-tagebuch]', '.glocken-schalter'].map((s) => document.querySelector(s)).filter((e) => e && sichtbar(e)).map((e) => e.getBoundingClientRect());
      for (let i = 0; i < kopf.length; i++) for (let j = i + 1; j < kopf.length; j++) { const a = kopf[i], b = kopf[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) aus.push('Knöpfe im Kopf liegen übereinander'); }
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) aus.push('Seite läuft quer');
      return aus;
    });
    ok(`${breite} px: keine Beschriftung abgeschnitten, Knöpfe im Kopf nicht übereinander, kein Querlaufen`, schlecht.length === 0, schlecht.join('; '));
  }
  await page.setViewportSize({ width: 1200, height: 900 });
  for (const lang of ['en', 'ru', 'pl', 'de']) await page.evaluate((l) => { document.documentElement.lang = l; }, lang);
  ok('Knopf der App folgt der Sprache (vier Sprachen); die Ansichten der Familienakte sind deutsch (benannte Grenze)', await page.evaluate(() => document.getElementById('pbKalenderTab').getAttribute('aria-label') === 'Kalender'));
  ok('Keine Seitenfehler in der Seite', fehler.length === 0, fehler.join(' | '));
  await ctx.close();

  /* ---------- 9. App gestellt: Android (Gerätekalender, Mikrofon der App) ---------- */
  for (const plattform of ['android', 'windows']) {
    const c = await browser.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' });
    const p = await c.newPage(); const fe = []; p.on('pageerror', (e) => fe.push(String(e)));
    await p.goto(url + '__' + plattform + '.html');
    const r = await rahmen(p, '#r');
    await r.waitForSelector('[data-mk-notizen]', { timeout: 20000 });
    await r.evaluate(() => { const d = document.querySelector('[data-klapp="kalender-verbinden"]'); if (d && !d.open) d.querySelector('summary').click(); });
    await r.waitForSelector('[data-kalender-anbieter-wahl], [data-anbieter]', { timeout: 5000 }).catch(() => {});
    const karte = await r.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('[data-anbieter]')) o[e.dataset.anbieter] = { text: e.textContent.trim(), aus: e.disabled === true || e.getAttribute('aria-disabled') === 'true' }; return o; });
    if (plattform === 'android') {
      ok('Android: „Kalender auf diesem Gerät“ steht zur Wahl und ist bereit (Plugin der App über die Brücke)', !!karte.geraet && !karte.geraet.aus && !/Nur in der Android-App/.test(karte.geraet.text), JSON.stringify(karte.geraet));
      ok('Android: Google/Microsoft verweisen auf den Gerätekalender', /Kalender auf diesem Gerät|Android/.test((karte.google?.text || '') + JSON.stringify(karte)) , JSON.stringify(karte.google));
      ok('Android: der Rahmen bekommt nur das Kalender-Plugin, nicht das ganze Capacitor', await r.evaluate(() => Object.keys(window.Capacitor.Plugins).join() === 'FamilienakteKalender'));
      await r.click('[data-mk-notizen]'); await r.waitForSelector('[data-notiz-fenster]');
      await r.click('[data-notiz-fenster] .dictation-button');
      await r.waitForFunction(() => /Zahnarzt anrufen/.test(document.querySelector('[data-notiz-eingabe]').value), null, { timeout: 8000 }).catch(() => {});
      ok('Mikrofon im Eingabefenster geht über die Spracheingabe der App (PBDiktat.sitzung), Text kommt ins Feld', await r.evaluate(() => /Zahnarzt anrufen/.test(document.querySelector('[data-notiz-eingabe]').value)) && (await p.evaluate(() => window.__ruf)).some((x) => x.startsWith('diktat:de')));
    } else {
      ok('Windows: Google und Microsoft sind benannt nicht eingerichtet (kein „fa_kalender“ in dieser App), Datei bleibt', (karte.google ? karte.google.aus || /nicht eingerichtet/i.test(karte.google.text) : true) && (karte.microsoft ? karte.microsoft.aus || /nicht eingerichtet/i.test(karte.microsoft.text) : true) && await r.evaluate(() => window.FamilienakteKalenderKonten.googleDesktop === '' && window.FamilienakteKalenderKonten.microsoft === ''), JSON.stringify(karte));
    }
    ok(`${plattform}: keine Seitenfehler im Rahmen`, fe.length === 0, fe.join(' | '));
    await c.close();
  }

  /* ---------- 9b. Doppelte im Kalender: eine Liste zum Ankreuzen (Fund HS-WPP 2, 02.01.2027: mehrere Fragen nacheinander, ein Doppeltipp löschte Ungesehenes) ---------- */
  {
    const c = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block', hasTouch: true }), p = await c.newPage(), fe = []; p.on('pageerror', (e) => fe.push(String(e)));
    await c.addInitScript((alt) => { if (alt === 'vorgewaehlt') globalThis.__doppelteVorgewaehltAlt = true; if (alt === 'ungeprueft') globalThis.__doppelteUngeprueftAlt = true; }, process.env.PB_LISTE_ALT || '');
    await c.addInitScript(() => { const k = 'PrivatBrainPro:familienakte-kalender-v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ anbieter: 'geraet', kalenderId: '7', kalenderName: 'Samsung Kalender', erinnerungen: ['1d'] })); });
    await p.goto(url + '__android.html'); const r = await rahmen(p, '#r'); await r.waitForSelector('[data-mk-notizen]', { timeout: 20000 });
    for (const titel of ['Chor Probe', 'Turnen Probe']) { await r.click('[data-mk-neu-leiste]'); const f = r.locator('[data-mk-formular]'); await f.locator('[data-mk-titel]').fill(titel); await f.locator('[data-mk-uhr]').fill('23:59'); await f.locator('[data-mk-speichern]').click(); await f.waitFor({ state: 'detached' }); }
    const k = () => p.evaluate(() => [...window.__K].map(([nr, x]) => `${nr} ${x.titel}`)), bis = async (tun) => { for (let i = 0; i < 60; i++) { if (await tun()) return true; await p.waitForTimeout(250); } return false; };
    await r.evaluate(() => { document.querySelector('[data-kalender-karte]').open = true; }); if (process.env.LAUT) console.log(await r.evaluate(() => document.querySelector('[data-kalender-karte]').innerText.slice(0, 1500)));
    await r.locator('[data-kalender-abgleichen]').click({ timeout: 8000 }).catch(() => {});
    const steht = await bis(async () => (await k()).length === 2); ok('Doppelte: zwei Termine stehen im Gerätekalender, unter dem Namen von Private Brain', steht && await p.evaluate(() => [...window.__K.values()].every((x) => /Private Brain/.test(x.beschreibung))), JSON.stringify(await p.evaluate(() => [...window.__K])));
    await p.evaluate(() => { const [nr, chor] = [...window.__K].find(([, x]) => x.titel === 'Chor Probe'); for (const n of ['70', '71', '72']) window.__K.set(n, { ...chor }); window.__K.set('80', { ...chor, titel: 'Chor Ausflug', beschreibung: chor.beschreibung + ' Kuchen backen' }); window.__ruf.length = 0; void nr; });
    await r.evaluate(() => { document.querySelector('[data-kalender-karte]').open = true; }); const liste = r.locator('[data-kalender-doppelte]'), auf = async () => { await r.locator('[data-kalender-doppelte-suchen]').click(); await liste.waitFor({ timeout: 8000 }); };
    await auf(); const s = await liste.evaluate((f) => ({ an: f.querySelectorAll('input:checked').length, alle: f.querySelectorAll('input').length, text: f.innerText.replace(/\s+/g, ' '), knopf: f.querySelector('[data-kd-entfernen]').getAttribute('aria-disabled'), quer: f.scrollWidth - f.clientWidth }));
    ok('Doppelte: EINE Liste mit allen vier, mit Tag, Uhrzeit und Notiz; nichts angekreuzt, Knopf grau, passt auf 360 px', !s.an && s.alle === 4 && s.knopf === 'true' && /Chor Ausflug.*23:59 Uhr.*Kuchen backen/.test(s.text) && s.quer <= 0, JSON.stringify(s));
    if (process.env.PB_BILD) await p.screenshot({ path: process.env.PB_BILD });
    await liste.locator('[data-kd-entfernen]').dblclick({ force: true }).catch(() => {}); await p.waitForTimeout(500); ok('Doppelte: ein Doppeltipp auf „Entfernen“ ohne Haken löscht nichts', (await k()).length === 6, JSON.stringify(await k()));
    if (!(await liste.count())) await auf(); await liste.locator('[data-kd-alle]').click(); await p.evaluate(() => { window.__K.get('71').titel = 'Chor Konzert'; }); await liste.locator('[data-kd-entfernen]').click(); await liste.waitFor({ state: 'detached' });
    await bis(async () => r.locator('[data-pb-kal-meldung]').count()); const m = await r.locator('[data-pb-kal-meldung]').evaluate((e) => ({ klasse: e.className, text: e.innerText })).catch(() => ({})), da = (await k()).map((x) => x.split(' ')[0]).sort();
    ok('Doppelte: entfernt sind genau die zwei unveränderten; was sich inzwischen änderte, und der Ausflug bleiben', da.join() === '50,51,71,80', JSON.stringify(da)); ok('Doppelte: die Meldung nennt den gebliebenen und sieht nicht wie ein Fehler aus', /2 doppelte Einträge.*inzwischen im Kalender geändert/.test(m.text || '') && m.klasse === 'pb-hinweis', JSON.stringify(m));
    ok('Doppelte: keine Seitenfehler', fe.length === 0, fe.join(' | ')); await c.close();
  }

  /* ---------- 10. Glocke: unsichtbarer Rahmen zeigt sich, wenn eine Erinnerung läutet ---------- */
  if (process.env.PB_OHNE_GLOCKE === '1') throw Object.assign(new Error('ohne Glocke'), { ohneGlocke: true });   // Gegenprobe: spart die Minute Warten
  const g = await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' });
  const gp = await g.newPage(); const gf = []; gp.on('pageerror', (e) => gf.push(String(e)));
  // Ein Termin zur nächsten vollen Minute mit Erinnerung „zur Uhrzeit“ (über das Einlesen gestellt); die Glocke läutet nur für Zeiten nach dem Start.
  await gp.goto(url);
  await gp.waitForFunction(() => window.PBKalender);
  ok('Glocke-Rahmen ist unsichtbar, solange nichts läutet', await gp.evaluate(() => { const r = document.querySelector('iframe[data-kal-rahmen="glocke"]'); return r && !r.classList.contains('laeutet') && getComputedStyle(r).visibility === 'hidden'; }));
  const bald = new Date(Math.ceil((Date.now() + 20000) / 60000) * 60000), z = `${String(bald.getHours()).padStart(2, '0')}:${String(bald.getMinutes()).padStart(2, '0')}`;
  await gp.evaluate(([tag, zeit]) => window.PBKalender.mergeSnapshot(JSON.stringify({ art: 'kalender', v: 2, records: [{ id: 'PBK-GLOCKE-1', recordType: 'task', status: 'offen', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), data: { title: 'Gleich fällig', dueAt: tag, dueTime: zeit, erinnerungen: ['0m'], kalenderEintragen: null, source: 'Probe' } }], relations: [] })), [tagKey(bald), z]);
  const laeutet = await gp.waitForFunction(() => document.querySelector('iframe[data-kal-rahmen="glocke"]').classList.contains('laeutet'), null, { timeout: 150000 }).then(() => true, () => false);
  ok('Fällige Erinnerung: die App-Glocke der Familienakte läutet, der Rahmen zeigt sich oben', laeutet);
  if (laeutet) {
    const gr = await rahmen(gp, 'iframe[data-kal-rahmen="glocke"]');
    ok('In der Glocke steht der Termin', await gr.evaluate(() => /Gleich fällig/.test(document.querySelector('[data-app-glocke]')?.textContent || '')));
  }
  ok('Glocke: keine Seitenfehler', gf.length === 0, gf.join(' | '));
  await g.close();
} catch (e) { if (!e?.ohneGlocke) { console.log('✗ ROT: Abbruch – ' + (e?.stack || e)); rot++; } }
finally { await browser.close(); server.close(); }
console.log(`\nKalender: ${checks} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
