// Probe „Erste Schritte“, Backup an einen gewählten Ordner und Auto-Backup (Klaus 03.12.2026) im Browser, mit gestellter Brücke:
// ProSicherung als Ordner im Speicher (dieselben Regeln wie SicherungsZiel.java: nur eigene Namen, nie überschreiben, Löschen nur mit
// Kennung), ProFiles mit erfundenen Originalen, PBVault mit Katalog und einem Mail-Anhang. Keine echten Daten, keine Schlüssel im Repo.
// Dazu die Pin-Gegenprobe des Sicherungs-Kerns (ein Byte → ROT). Die Java-Seite prüft SicherungsZielTest (Gradle, CI).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, cp, rm, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, extname, sep, join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const root = resolve('.');
let count = 0;
const ok = (name, value) => { assert.ok(value, name); console.log('✓ ' + name); count++; };

// ---------- Pin-Gegenprobe ----------
{
  const tmp = await mkdtemp(join(tmpdir(), 'pbp-sicherungskern-'));
  try {
    await mkdir(join(tmp, 'tools'), { recursive: true }); await mkdir(join(tmp, 'assets'), { recursive: true });
    await cp('tools/sicherungskern-nachziehen.mjs', join(tmp, 'tools/sicherungskern-nachziehen.mjs'));
    await cp('assets/sicherungskern', join(tmp, 'assets/sicherungskern'), { recursive: true });
    const lauf = () => spawnSync(process.execPath, [join(tmp, 'tools/sicherungskern-nachziehen.mjs'), '--pruefen'], { encoding: 'utf8' });
    ok('Pin: unveränderte Kopie ist grün', lauf().status === 0);
    const f = join(tmp, 'assets/sicherungskern/zweiter-ort.ts'), b = await readFile(f); b[200] ^= 1; await writeFile(f, b);
    const rot = lauf(); ok('Pin: ein Byte im TS geändert → ROT', rot.status === 1 && /zweiter-ort\.ts weicht vom Pin ab/.test(rot.stdout));
    b[200] ^= 1; await writeFile(f, b);
    const j = join(tmp, 'assets/sicherungskern/einrichten.js'); await writeFile(j, (await readFile(j, 'utf8')).replace('BACKUP_TAGE = 30', 'BACKUP_TAGE = 31'));
    ok('Pin: erzeugtes JS von Hand geändert → ROT', lauf().status === 1);
  } finally { await rm(tmp, { recursive: true, force: true }); }
}

// ---------- Seite mit gestellter Brücke ----------
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const HARNESS = `<!doctype html><html lang="de"><head><meta charset="utf-8"><link rel="stylesheet" href="/native/native.css"></head><body>
<section id="panel-search"><div class="searchbox"><input id="q"></div></section><section id="panel-settings"><div class="note" id="vaultPlace"><h3>Tresor</h3></div></section>
<script>
const enc = new TextEncoder();
window.CATALOG = [{ hash: 'a'.repeat(64), name: 'Rechnung-Zahnarzt.pdf', snippet: 'Zahnarztrechnung Geheimwort Kiwi' }, { hash: 'b'.repeat(64), name: 'Foto.jpg', snippet: 'Urlaub' }];
window.idbPut = async () => {}; window.idbDelete = async () => {}; window.idbClear = async () => {};
const b64 = (u) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// Originale: eines größer als ein Stück der Verschlüsselung (4 MiB), damit mehrere Stücke entstehen
const gross = new Uint8Array(4 * 1024 * 1024 + 12345); for (let i = 0; i < gross.length; i++) gross[i] = (i * 7) & 255;
window.ORIG = new Map([['a'.repeat(64), { name: 'Rechnung-Zahnarzt.pdf', type: 'application/pdf', bytes: enc.encode('%PDF Zahnarztrechnung Geheimwort Kiwi') }], ['b'.repeat(64), { name: 'Foto.jpg', type: 'image/jpeg', bytes: gross }]]);
window.IMPORT = new Map();
window.MERGED = [];
window.PBVault = { zustand: () => ({ configured: true, unlocked: window.VAULT_OFFEN !== false }), unlock: async () => true,
  snapshot: async () => JSON.stringify({ app: 'private-brain-pro', v: 1, created: 1, catalog: CATALOG, saved: null, proUebergaben: [] }),
  mergeSnapshot: async (d) => { if (d.app !== 'private-brain-pro') throw new Error('VAULT_DAMAGED'); let n = 0; for (const r of d.catalog) if (!CATALOG.some((c) => c.hash === r.hash)) { CATALOG.push(r); n++; } MERGED.push(d); return n; },
  anhaenge: async () => [{ id: 'att1', name: 'Anhang.txt', type: 'text/plain', size: 11, sha256: 'c'.repeat(64), mail: 'konto|INBOX|42', part: 1, from: 'Zahnarzt', subject: 'Rechnung' }],
  anhangTeil: async (id, offset) => enc.encode('Anhang Kiwi').subarray(offset) };
// ProSicherung: Ordner im Speicher, Regeln wie SicherungsZiel.java
const ORDNER = /^PrivateBrainPro_Vollsicherung_[0-9TZ_-]{10,40}(_verschluesselt)?(_[0-9]{1,3})?$/, DATEI = /^([0-9]{5}\\.fav|Vollsicherung_Verschluesselt\\.json|Zweiter_Ort\\.json)$/;
window.FS = { backup: null, zweit: null, einlesen: null, wahl: {} };
const err = (c) => Object.assign(new Error(c), { code: c });
const ort = (rolle) => { const o = FS[rolle]; if (!o) throw err('SICHERUNG_KEIN_ZIEL'); if (o.weg) throw err('SICHERUNG_NICHT_ERREICHBAR'); return o; };
const pfad = (p, ordnerNoetig) => { const t = String(p).split('/'); if (t.length === 2 && ORDNER.test(t[0]) && DATEI.test(t[1])) return t; if (!ordnerNoetig && t.length === 1 && DATEI.test(t[0])) return [null, t[0]]; throw err('SICHERUNG_PFAD'); };
const datei = (o, [d, n], neu) => { const dir = d === null ? o.files : o.dirs.get(d); if (!dir) throw err('SICHERUNG_PFAD'); if (neu) { if (dir.has(n)) throw err('SICHERUNG_DA'); dir.set(n, new Uint8Array(0)); } return { dir, n }; };
const tickets = new Map(); let tn = 0;
window.Capacitor = { Plugins: {
  ProDevice: { getInfo: async () => ({ versionName: '1.0.67' }) }, ProSpeech: {},
  // Anhänge zurücklegen (Plan „Ein Arbeitsplatz“, Schritt 4): Regeln wie Vault.attachmentRestore* – feste Kennung = SHA-256, nie doppelt.
  ProVault: {
    anhangZurueckBeginn: async (m) => { window.ANH = window.ANH || new Map(); if (ANH.has(m.sha256) || [...ANH.values()].some((a) => a.mail && a.mail === m.mail && a.part === m.part)) return { da: true }; const t = 'a' + (++tn); tickets.set(t, { m, teile: [] }); return { ticket: t }; },
    anhangZurueckTeil: async ({ ticket, offset, data }) => { const t = tickets.get(ticket); const b = unb64(data); if (offset !== t.teile.reduce((n, x) => n + x.length, 0)) throw err('INVALID_INPUT'); t.teile.push(b); return { ok: true }; },
    anhangZurueckEnde: async ({ ticket }) => { const t = tickets.get(ticket); tickets.delete(ticket); ANH.set(t.m.sha256, { ...t.m, bytes: new Uint8Array(await new Blob(t.teile).arrayBuffer()) }); return { ok: true }; },
    anhangZurueckAbbruch: async ({ ticket }) => { tickets.delete(ticket); return { ok: true }; },
  },
  ProSicherung: {
    zustand: async () => { const e = (r) => FS[r] ? { gewaehlt: true, name: FS[r].name, erreichbar: !FS[r].weg, gleicherDatentraeger: !!FS[r].gleich } : { gewaehlt: false, name: '' }; return { backup: e('backup'), zweit: e('zweit') }; },
    waehlen: async ({ rolle }) => { const o = FS.wahl[rolle]; if (!o) return { cancelled: true }; if (o.imTresor) throw err('SICHERUNG_IM_TRESOR'); FS[rolle] = o; return { name: o.name }; },
    vergessen: async ({ rolle }) => { FS[rolle] = null; return { ok: true }; },
    liste: async ({ rolle }) => { const o = ort(rolle); if (rolle === 'einlesen') return { dateien: [...o.files].filter(([n]) => DATEI.test(n)).map(([name, b]) => ({ name, groesse: b.length })) };
      return { ordner: [...o.dirs].filter(([n]) => ORDNER.test(n)).map(([name, d]) => ({ name, marke: d.has('Zweiter_Ort.json') ? new TextDecoder().decode(d.get('Zweiter_Ort.json')) : undefined, vollstaendig: d.has('Vollsicherung_Verschluesselt.json') })) }; },
    ordner: async ({ rolle, name }) => { const o = ort(rolle); if (!ORDNER.test(name)) throw err('SICHERUNG_PFAD'); if (o.dirs.has(name)) throw err('SICHERUNG_DA'); o.dirs.set(name, new Map()); return { ok: true }; },
    beginn: async ({ rolle, pfad: p }) => { const o = ort(rolle); const { dir, n } = datei(o, pfad(p, true), true); const t = 't' + (++tn); tickets.set(t, { dir, n, teile: [] }); return { ticket: t }; },
    teil: async ({ ticket, data }) => { tickets.get(ticket).teile.push(unb64(data)); return { ok: true }; },
    ende: async ({ ticket }) => { const t = tickets.get(ticket); tickets.delete(ticket); const b = new Uint8Array(await new Blob(t.teile).arrayBuffer()); if (FS.kaputt && t.n === '00001.fav') b[20] ^= 1; t.dir.set(t.n, b); return { bytes: b.length }; },
    abbruch: async ({ ticket }) => { tickets.delete(ticket); return { ok: true }; },
    lesen: async ({ rolle, pfad: p, offset, laenge }) => { const o = ort(rolle); const { dir, n } = datei(o, pfad(p, rolle !== 'einlesen')); return { data: b64(dir.get(n).subarray(offset, offset + laenge)) }; },
    groesse: async ({ rolle, pfad: p }) => { const o = ort(rolle); const { dir, n } = datei(o, pfad(p, rolle !== 'einlesen')); return { groesse: dir.get(n).length }; },
    entfernen: async ({ rolle, ordner, kennung }) => { const o = ort(rolle); if (!ORDNER.test(ordner)) throw err('SICHERUNG_PFAD'); const d = o.dirs.get(ordner);
      const m = d && d.get('Zweiter_Ort.json') && JSON.parse(new TextDecoder().decode(d.get('Zweiter_Ort.json')));
      if (!m || m.format !== 'familienakte-zweiter-ort' || m.kennung !== kennung) throw err('SICHERUNG_FREMD'); o.dirs.delete(ordner); FS.entfernt = (FS.entfernt || 0) + 1; return { ok: true }; },
  },
  ProFiles: {
    listOriginals: async () => ({ items: [...ORIG.keys()] }),
    originalInfo: async ({ hash }) => { const o = ORIG.get(hash); return o ? { hash, name: o.name, type: o.type, size: o.bytes.length } : { missing: true }; },
    readOriginal: async ({ hash, offset }) => ({ data: b64(ORIG.get(hash).bytes.subarray(offset, offset + 262144)) }),
    beginImport: async ({ hash, size, name, type }) => { if (ORIG.has(hash)) return { stored: true }; IMPORT.set('t' + hash, { hash, size, name, type, teile: [] }); return { stored: false, ticket: 't' + hash }; },
    appendImport: async ({ ticket, offset, data }) => { IMPORT.get(ticket).teile.push(unb64(data)); return { ok: true }; },
    finishImport: async ({ ticket }) => { const i = IMPORT.get(ticket); ORIG.set(i.hash, { name: i.name, type: i.type, bytes: new Uint8Array(await new Blob(i.teile).arrayBuffer()) }); return { ok: true }; },
  } } };
window.neuerOrt = (name) => ({ name, dirs: new Map(), files: new Map() });
</script><script src="/native/native-sicherung.js"></script></body></html>`;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local').pathname;
  if (url === '/harness.html') { res.writeHead(200, { 'content-type': 'text/html' }).end(HARNESS); return; }
  const path = resolve(root, '.' + url);
  if (!path.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  let body; try { body = await readFile(path); } catch { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const exe = process.env.CB_CHROMIUM || ['/usr/bin/chromium', '/opt/pw-browsers/chromium'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  const fehler = []; page.on('pageerror', (e) => fehler.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/harness.html`);
  const pillen = async () => page.$$eval('.pb-einr .pb-einr-k', (l) => Object.fromEntries(l.map((b) => [b.dataset.einrichtenPille, b.dataset.stand])));
  await page.waitForSelector('.pb-einr .pb-einr-k');
  let p = await pillen();
  ok('Leiste unter der Suche: Tresor offen → grün', p.tresor === 'gruen' && await page.$eval('.pb-einr', (e) => e.previousElementSibling.classList.contains('searchbox')));
  ok('Leiste: noch kein Backup → Backup rot, Auto-Backup rot, KI rot, Spracherkennung grün', p.backup === 'rot' && p.auto === 'rot' && p.ki === 'rot' && p.sprache === 'gruen' && !('geraete' in p));
  ok('Kasten „Backup des Tresors“ steht unter Tresor & Ablage', await page.$eval('#pbSicherung', (e) => e.previousElementSibling.id === 'vaultPlace'));
  // Klaus 03.12.2026: „die Erklärungen alle in den Info-Button. I, Kreis drum, fertig.“
  ok('Erklärungen (Backup und Auto-Backup) erst hinter ⓘ, Zustand bleibt sichtbar', await page.$eval('#pbSicherung', (e) => { const i = e.querySelector('.pb-sicherung-info'), t = e.innerText; return i.hidden && !/Höchstens einmal am Tag|Eine verschlüsselte Vollsicherung/.test(t) && /Noch kein Backup/.test(t) && !!e.querySelector('.pb-sicherung-kopf .pb-sicherung-i circle'); }));
  if (process.env.BILDER) await page.locator('#pbSicherung').screenshot({ path: process.env.BILDER + '/4-backup.png' });
  await page.click('#pbSicherung .pb-sicherung-i');
  ok('ⓘ öffnet beide Erklärungen, zweiter Tipp schließt', await page.$eval('#pbSicherung', (e) => /Höchstens einmal am Tag/.test(e.innerText) && /Eine verschlüsselte Vollsicherung/.test(e.innerText)));
  if (process.env.BILDER) await page.locator('#pbSicherung').screenshot({ path: process.env.BILDER + '/5-backup-info.png' });
  await page.click('#pbSicherung .pb-sicherung-i');
  ok('… und wieder zu', await page.$eval('#pbSicherung .pb-sicherung-info', (i) => i.hidden));

  // Backup an einen gewählten Ordner: Ordner wählen, Passwort, Notfallblatt, schreiben, prüfen
  await page.evaluate(() => { FS.wahl.backup = neuerOrt('Backup'); FS.wahl.backup.files.set('Urlaub.jpg', new Uint8Array([1])); });
  // Plan „Ein Arbeitsplatz, zwei Fragen“: nur Speicher wählen; der Arbeitsplatz selbst wird abgewiesen
  await page.evaluate(() => { FS.wahl.backupEcht = FS.wahl.backup; FS.wahl.backup = { ...neuerOrt('Family_Projekt_de'), imTresor: true }; });
  await page.click('#pbSicherung button:has-text("Speicher fürs Backup wählen")');
  await page.waitForFunction(() => /Arbeitsplatz \(Pro-Tresor\)/.test(document.querySelector('#pbSicherung .pb-sicherung-meldung').textContent));
  ok('Wahl im Arbeitsplatz (Pro-Tresor) abgewiesen, mit verständlichem Satz statt Code', await page.evaluate(() => !FS.backup && !/SICHERUNG_/.test(document.querySelector('#pbSicherung').innerText)));
  await page.evaluate(() => { FS.wahl.backup = FS.wahl.backupEcht; });
  await page.click('#pbSicherung button:has-text("Speicher fürs Backup wählen")');
  await page.click('#pbSicherung button:has-text("Backup jetzt")');
  await page.fill('dialog input >> nth=0', 'kurz'); await page.fill('dialog input >> nth=1', 'kurz'); await page.click('dialog button:has-text("Weiter")');
  ok('Passwort unter 10 Zeichen wird abgelehnt', /mindestens 10/.test(await page.textContent('dialog .pb-sicherung-fehler')));
  await page.fill('dialog input >> nth=0', 'Sommer-Garten-42'); await page.fill('dialog input >> nth=1', 'Sommer-Garten-42'); await page.click('dialog button:has-text("Weiter")');
  await page.waitForSelector('dialog .pb-sicherung-notfall');
  const notfall = await page.textContent('dialog .pb-sicherung-notfall');
  ok('Notfallblatt zeigt den Notfallschlüssel (52 Zeichen in Vierergruppen)', /^[0-9A-Z]{4}(-[0-9A-Z]{1,4}){12}$/.test(notfall.trim()));
  await page.click('dialog button:has-text("Fertig")');
  ok('Ohne Haken „notiert“ bleibt das Notfallblatt offen', await page.$('dialog .pb-sicherung-notfall') !== null);
  await page.check('dialog input[type=checkbox]'); await page.click('dialog button:has-text("Fertig")');
  await page.waitForFunction(() => /geschrieben und geprüft/.test(document.querySelector('.pb-sicherung-meldung')?.textContent || ''), null, { timeout: 60000 });
  const ordner = await page.evaluate(() => { const [[name, d]] = [...FS.backup.dirs]; return { name, dateien: [...d.keys()].sort(), roh: [...d.values()].map((b) => new TextDecoder('latin1').decode(b)).join('\n') }; });
  ok('Sicherungsordner mit Namen dieser App, Kopf, Verzeichnis, Katalog, 2 Originale, 1 Anhang', /^PrivateBrainPro_Vollsicherung_\d{4}-\d\d-\d\dT\d\d-\d\d-\d\dZ_verschluesselt$/.test(ordner.name)
    && JSON.stringify(ordner.dateien) === JSON.stringify(['00000.fav', '00001.fav', '00002.fav', '00003.fav', '00004.fav', 'Vollsicherung_Verschluesselt.json']));
  ok('Nichts im Klartext: weder Katalog, Original noch Anhang lesbar', !/Kiwi|Zahnarzt|Geheimwort/.test(ordner.roh));
  ok('Klaus\' eigene Datei im Backup-Ordner bleibt unberührt', await page.evaluate(() => FS.backup.files.has('Urlaub.jpg')));
  const kopf = await page.evaluate((n) => JSON.parse(new TextDecoder().decode(FS.backup.dirs.get(n).get('Vollsicherung_Verschluesselt.json'))), ordner.name);
  ok('Kopf im Format der Familienakte: Passwort- und Notfall-Einpackung, PBKDF2 600 000, 5 Dateien', kopf.format === 'familienakte-vollsicherung-verschluesselt' && kopf.kdf.iterations === 600000 && kopf.schluessel.notfall.ct && kopf.dateien === 5 && /Private Brain Pro/.test(kopf.hinweis));
  await page.evaluate(() => window.dispatchEvent(new Event('pb-einrichten-neu'))); await page.waitForTimeout(200);
  p = await pillen();
  ok('Nach dem Backup: Pille Backup grün', p.backup === 'gruen');
  ok('Gleicher Datenträger: kein Hinweis, solange das Backup woanders liegt', await page.$eval('#pbSicherung .pb-sicherung-traeger', (e) => e.hidden));
  await page.evaluate(() => { FS.backup.gleich = true; window.dispatchEvent(new Event('focus')); });
  await page.waitForFunction(() => !document.querySelector('#pbSicherung .pb-sicherung-traeger').hidden);
  ok('Backup auf demselben Datenträger wie der Arbeitsplatz: ruhiger Hinweis „anderen nehmen“', /demselben Datenträger wie dein Arbeitsplatz/.test(await page.textContent('#pbSicherung .pb-sicherung-traeger')));
  await page.evaluate(() => { FS.backup.gleich = false; window.dispatchEvent(new Event('focus')); });
  await page.waitForFunction(() => document.querySelector('#pbSicherung .pb-sicherung-traeger').hidden);

  // Ein Bit kippt beim Schreiben (Laufwerk kaputt): die Prüfung fängt es, der Kopf wird nicht geschrieben
  const kaputt = await page.evaluate(async () => { FS.kaputt = true; const r = await PBSicherung.sichern('backup'); FS.kaputt = false; return { r, kopf: FS.backup.dirs.get(r.ordner)?.has('Vollsicherung_Verschluesselt.json') }; });
  ok('Prüfung nach dem Schreiben: gekipptes Bit → nicht gelungen, ohne Kopf (gilt als unvollständig)', !kaputt.r.ok && kaputt.kopf === false);
  // Hintergrundaufgabe (1.0.81): Mitteilung mit Stand, „Anhalten“ hinterlässt keine Sicherung, die fertig aussieht
  const halt = await page.evaluate(async () => { const alt = window.ProHintergrund, ab = new AbortController(), log = []; window.ProHintergrund = { beginnen: async (a) => { log.push(a.art + ':' + a.titel); return { signal: ab.signal, stand: (s, i, n) => { log.push(i + '/' + n); ab.abort(); }, ende: () => log.push('ende') }; } };
    const r = await PBSicherung.sichern('backup'); window.ProHintergrund = alt; const kopf = FS.backup.dirs.get(r.ordner)?.has('Vollsicherung_Verschluesselt.json'); return { r, kopf, log }; });
  ok('Sichern meldet sich als Hintergrundaufgabe an; „Anhalten“ hält an, sagt es und hinterlässt keine fertige Sicherung', halt.log[0].startsWith('sichern:') && /^1\/\d+$/.test(halt.log[1]) && halt.log.at(-1) === 'ende' && halt.log.length === 3 && !halt.r.ok && /Angehalten/.test(halt.r.grund) && !halt.kopf, halt);
  await page.evaluate((n) => { for (const k of [...FS.backup.dirs.keys()]) if (k !== n) FS.backup.dirs.delete(k); }, ordner.name);
  // Einlesen in eine leere App: mit dem Notfallschlüssel; danach Katalog und Originale gleich
  const vorher = await page.evaluate(() => ({ katalog: JSON.stringify(CATALOG), b: Array.from(ORIG.get('b'.repeat(64)).bytes.subarray(4194300, 4194320)), n: ORIG.get('b'.repeat(64)).bytes.length }));
  await page.evaluate((n) => { CATALOG.length = 0; ORIG.clear(); const e = neuerOrt('Sicherung'); for (const [k, v] of FS.backup.dirs.get(n)) e.files.set(k, v); FS.wahl.einlesen = e; }, ordner.name);
  let r = page.evaluate(() => PBSicherung.einlesen().catch((e) => 'FEHLER ' + e.message));
  await page.waitForSelector('dialog input');
  await page.fill('dialog input >> nth=0', 'falsches-passwort-123'); await page.click('dialog button:has-text("Weiter")');
  ok('Falsches Passwort → PASSWORT_FALSCH, nichts eingelesen', /PASSWORT_FALSCH/.test(await r) && await page.evaluate(() => CATALOG.length === 0 && ORIG.size === 0));
  r = page.evaluate(() => PBSicherung.einlesen());
  await page.waitForSelector('dialog input');
  await page.click('dialog button:has-text("Passwort vergessen")'); await page.fill('dialog input >> nth=1', notfall.toLowerCase().replace(/0/g, 'o'));
  await page.click('dialog button:has-text("Weiter")');
  const satz = await r;
  const nachher = await page.evaluate(() => ({ katalog: JSON.stringify(CATALOG), b: Array.from(ORIG.get('b'.repeat(64)).bytes.subarray(4194300, 4194320)), n: ORIG.get('b'.repeat(64)).bytes.length, a: new TextDecoder().decode(ORIG.get('a'.repeat(64)).bytes) }));
  ok('Einlesen mit Notfallschlüssel (klein, O statt 0): Katalog gleich', nachher.katalog === vorher.katalog && /2 Einträge ergänzt, 2 Originale/.test(satz));
  ok('Einlesen: Originale bytegleich (auch über 4 MiB)', nachher.n === vorher.n && JSON.stringify(nachher.b) === JSON.stringify(vorher.b) && /Kiwi/.test(nachher.a));
  const anh = await page.evaluate(() => { const a = window.ANH?.get('c'.repeat(64)); return a && { t: new TextDecoder().decode(a.bytes), mail: a.mail, part: a.part, von: a.from }; });
  ok('Einlesen legt den Mail-Anhang zurück: bytegleich, mit Mail, Teil und Absender', anh?.t === 'Anhang Kiwi' && anh.mail === 'konto|INBOX|42' && anh.part === 1 && anh.von === 'Zahnarzt' && /1 Mail-Anhänge zurückgelegt\./.test(satz));
  r = page.evaluate(() => PBSicherung.einlesen());
  await page.waitForSelector('dialog input'); await page.fill('dialog input >> nth=0', 'Sommer-Garten-42'); await page.click('dialog button:has-text("Weiter")');
  const satz2 = await r;
  ok('Zweites Einlesen ergänzt nichts doppelt: 0 Einträge, 0 Originale, Anhang schon da', /0 Einträge ergänzt, 0 Originale/.test(satz2) && await page.evaluate(() => ANH.size === 1 && CATALOG.length === 2 && ORIG.size === 2));

  // Auto-Backup: zweiter Ort mit fremden Ordnern und alten Sicherungen
  const kennung = await page.evaluate(() => JSON.parse(localStorage.getItem('pb_sicherung_v1')).kennung);
  await page.evaluate((k) => {
    const o = neuerOrt('Backup (SSD)'), marke = (kennung, erstellt) => new TextEncoder().encode(JSON.stringify({ format: 'familienakte-zweiter-ort', kennung, ziel: 'zweit', erstellt }));
    o.dirs.set('Familienakte_Vollsicherung_2026-11-01T10-00-00Z_verschluesselt', new Map());
    o.dirs.set('PrivateBrainPro_Vollsicherung_2026-11-02T10-00-00Z_verschluesselt', new Map([['Zweiter_Ort.json', marke(k, '2026-11-02T10:00:00Z')]]));
    o.dirs.set('PrivateBrainPro_Vollsicherung_2026-11-03T10-00-00Z_verschluesselt', new Map([['Zweiter_Ort.json', marke('ffff0000-0000-4000-8000-000000000009', '2026-11-03T10:00:00Z')]]));
    o.dirs.set('PrivateBrainPro_Vollsicherung_2026-11-04T10-00-00Z_verschluesselt', new Map());
    o.files.set('Urlaub.jpg', new Uint8Array([1])); FS.wahl.zweit = o;
  }, kennung);
  await page.click('#pbSicherung button:has-text("Speicher fürs Auto-Backup wählen")');
  const auto = await page.evaluate(() => PBSicherung.sichern('zweit'));
  const namen = await page.evaluate(() => [...FS.zweit.dirs.keys()].sort());
  ok('Auto-Backup geschrieben und geprüft, mit Kennungsdatei', auto.ok && namen.includes(auto.ordner) && await page.evaluate((n) => FS.zweit.dirs.get(n).has('Zweiter_Ort.json'), auto.ordner));
  ok('Aufräumen: eigene alte Sicherung (gleiche Kennung) entfernt', !namen.includes('PrivateBrainPro_Vollsicherung_2026-11-02T10-00-00Z_verschluesselt'));
  ok('Aufräumen: fremde Kennung, Ordner ohne Kennung, Familienakte-Ordner und Klaus\' Datei bleiben',
    namen.includes('PrivateBrainPro_Vollsicherung_2026-11-03T10-00-00Z_verschluesselt') && namen.includes('PrivateBrainPro_Vollsicherung_2026-11-04T10-00-00Z_verschluesselt')
    && namen.includes('Familienakte_Vollsicherung_2026-11-01T10-00-00Z_verschluesselt') && await page.evaluate(() => FS.zweit.files.has('Urlaub.jpg')));
  await page.evaluate(() => window.dispatchEvent(new Event('pb-einrichten-neu'))); await page.waitForTimeout(200);
  ok('Auto-Backup eingerichtet und gelungen → Pille grün', (await pillen()).auto === 'gruen');

  // Laufwerk abgezogen: still überspringen, Pille gelb mit Hinweis, kein Fehler
  await page.evaluate(async () => { FS.zweit.weg = true; localStorage.setItem('pb_sicherung_v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('pb_sicherung_v1')), geaendert: new Date(Date.now() + 1000).toISOString() })); await PBSicherung.autoPruefen(); });
  await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(400);
  const gelb = await page.$eval('[data-einrichten-pille="auto"]', (b) => ({ s: b.dataset.stand, t: b.title }));
  ok('Laufwerk steckt nicht: Auto-Backup still übersprungen, Pille gelb mit Hinweis', gelb.s === 'gelb' && /nicht angeschlossen/.test(gelb.t));
  ok('Nach Abziehen keine neue Sicherung und kein Seitenfehler', fehler.length === 0 && await page.evaluate(() => FS.zweit.dirs.size) === 4);

  // Langes Drücken: KI-Schlüssel grau; Pflicht (Backup) bleibt
  const ki = await page.$('[data-einrichten-pille="ki"]'); const box = await ki.boundingBox();
  await page.mouse.move(box.x + 5, box.y + 5); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  await page.waitForTimeout(200);
  ok('Lange drücken: KI-Schlüssel wird grau (nicht nötig)', (await pillen()).ki === 'grau');
  ok('Solange das Laufwerk fehlt, bleibt die Leiste (Auto-Backup gelb)', (await pillen()).auto === 'gelb');
  // Laufwerk wieder da: Auto-Backup läuft (es gab eine Änderung), danach ist alles bereit
  const vorAnstecken = await page.evaluate(() => [...FS.zweit.dirs.keys()].sort().join());
  await page.evaluate(async () => { FS.zweit.weg = false; await PBSicherung.autoPruefen(); window.dispatchEvent(new Event('focus')); });
  await page.waitForSelector('.pb-einr-bereit', { timeout: 10000 });
  ok('Laufwerk wieder angesteckt: Auto-Backup nachgeholt, „✓ Alles bereit“', await page.evaluate(() => FS.zweit.dirs.size) === 4 && await page.evaluate(() => [...FS.zweit.dirs.keys()].sort().join()) !== vorAnstecken && /Alles bereit/.test(await page.textContent('.pb-einr')));
  await page.waitForTimeout(2300);
  ok('Danach verschwindet die Leiste', await page.$eval('.pb-einr', (e) => e.hidden || !e.children.length));
  ok('Keine Seitenfehler', fehler.length === 0);
} finally { await browser.close(); server.close(); }
console.log(`\nSicherung und Erste Schritte: ${count} grün`);
