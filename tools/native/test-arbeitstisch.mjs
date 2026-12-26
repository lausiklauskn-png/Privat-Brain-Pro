// Arbeitstisch (Klaus 04.12.2026, BRIEF_SITZUNG_2026-12-04_ARBEITSTISCH-DATEIEN-IN-DIE-AKTE.md). Gebautes www/, gestellte Brücke, kein Netz.
// A · Dateien: eine Zeile wie in der Privaten Akte (Höhe, Auge · Stift · In die Akte · Mülleimer), Stift, Papierkorb,
//     „Auch beim Anbieter löschen“ als eigener Klick mit Rückfrage, nach „In die Akte“ nur markiert.
// B · Im Rahmen einer gestellten Privaten Akte: akte-hallo (Name, Bereiche, Orte), nirgends ein Knopf „Familienakte“, die Übergabe
//     landet bei der Akte (akte-ablegen) – Dateien mit Bereich, Mails mit Anhängen einzeln und Rückweg, nichts doppelt.
// C · Rückweg „Mail öffnen ›“: liegt die Mail nicht mehr im Postfach, wird die Kopie in Private Brain angeboten.
// Gegenprobe: tools/native/gegenprobe-arbeitstisch.mjs (Wegwerf-Kopie von www/, je Eingriff muss diese Probe rot werden).
// BILDER=<Ordner> legt die Bilder der Liste ab (neben das Bild der Privaten Akte, für Klaus).
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep, join } from 'node:path';
import { chromium } from 'playwright-core';
import { saeen } from './_arbeitstisch-saat.mjs';

const root = resolve(process.env.PB_WWW || 'www');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
// Die gestellte Akte: meldet sich wie die Private Akte (Muster pa-wfpdf-ablegen), merkt, was ankommt.
const AKTE = `<!doctype html><meta charset="utf-8"><title>Gestellte Akte</title><iframe id="rahmen" src="/index.html" style="width:1100px;height:820px;border:0"></iframe><script>
window.angekommen=[];window.bereit=0;window.antwort={ok:true};
addEventListener('message',ev=>{const f=document.getElementById('rahmen');if(ev.origin!==location.origin||ev.source!==f.contentWindow)return;const d=ev.data||{};
 if(d.typ==='akte-bereit'){window.bereit++;ev.source.postMessage({typ:'akte-hallo',akte:'private-akte',name:'Private Akte',bereiche:['Wohnen','Versicherungen','Gesundheit','Finanzen','Sonstiges'],orte:['content://com.android.externalstorage.documents/tree/primary%3AAkte']},location.origin);}
 if(d.typ==='akte-ablegen'){window.angekommen.push({id:d.id,quelle:d.quelle,dateien:d.dateien.map(x=>({name:x.datei&&x.datei.name,groesse:x.datei&&x.datei.size,istDatei:x.datei instanceof Blob,bereich:x.bereich,titel:x.titel,datum:x.datum,absender:x.absender,text:x.text,herkunft:x.herkunft}))});
  ev.source.postMessage({typ:'akte-abgelegt',id:d.id,ok:window.antwort.ok,text:window.antwort.ok?d.dateien.length+' in der Privaten Akte abgelegt.':'Tresor der Akte ist zu.'},location.origin);}
});</script>`;
const server = createServer(async (req, res) => {
  const pfad = new URL(req.url, 'http://local').pathname;
  if (pfad === '/akte-gestellt.html') { res.writeHead(200, { 'content-type': 'text/html' }).end(AKTE); return; }
  const path = resolve(root, '.' + pfad.replace(/\/$/, '/index.html'));
  if (!path.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  let body; try { body = await readFile(path); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
let count = 0, red = 0;
const ok = (name, value, details) => { if (!value) { console.error('✗ ' + name + (details !== undefined ? ' · ' + JSON.stringify(details) : '')); red++; if (!process.env.GP_WEITER) throw new Error(name); return; } console.log('✓ ' + name); count++; };
const b64 = (s) => Buffer.from(s).toString('base64');
const PDF = b64('%PDF-1.4 Stadtwerke Rechnung November ' + 'x'.repeat(30000));

function bruecke({ pdf, mail }) {
  window.mailCalls = []; window.vaultCalls = []; window.pbMailPrefetch = false;
  const log = (method, args) => window.mailCalls.push({ method, args: JSON.parse(JSON.stringify(args || {})) });
  const A = '11111111-1111-4111-8111-111111111111', now = Date.now();
  window.inbox = [
    { uid: 7, messageId: '<r1@stadtwerke.example>', from: 'Stadtwerke <service@stadtwerke.example>', subject: 'Ihre Rechnung im Anhang', date: now - 864e5, text: 'Guten Tag, anbei Ihre Rechnung.',
      files: [{ name: 'Rechnung-November.pdf', type: 'application/pdf', size: 30040, data: pdf }, { name: 'logo.png', type: 'image/png', size: 900, data: btoa('PNGlogo') }, { name: 'termin.ics', type: 'text/calendar', size: 300, data: btoa('BEGIN:VCALENDAR') }] },
    { uid: 8, messageId: '<k2@kasse.example>', from: 'Krankenkasse <info@kasse.example>', subject: 'Ihr Bescheid', date: now - 2 * 864e5, text: 'Ihr Antrag wurde bewilligt.', files: [] }
  ];
  const plugins = {
    ProDevice: { async getInfo() { return { versionName: '1.0.69', platform: 'android', nativeMail: mail }; } },
    ProNetwork: { async getState() { return { offline: false }; }, async setOffline({ offline }) { return { offline }; } },
    ProUpdates: { async check() { return { status: 'current', version: '1.0.69' }; } },
    ProVault: new Proxy({}, { get(_, name) { return async (args) => { window.vaultCalls.push({ name: String(name), args: JSON.parse(JSON.stringify(args || {})) }); if (name === 'state') return { configured: false }; if (name === 'diagnose') return { fall: 'ok' }; if (name === 'tresorZustand') return { gewaehlt: false }; if (name === 'orteMelden') return { gemerkt: (args.orte || []).length }; return {}; }; } })
  };
  if (mail) plugins.ProMail = {
    async accounts(a) { log('accounts', a); return { items: [{ id: A, email: 'klaus@example.invalid', provider: 'telekom', authType: 'password' }] }; },
    async folders(a) { log('folders', a); return { items: [{ path: 'INBOX', name: 'INBOX', specialUse: '', collection: false, total: window.inbox.length }, { path: 'Papierkorb', name: 'Papierkorb', specialUse: '\\Trash', collection: false, total: 0 }] }; },
    async messages(a) { log('messages', a); const l = a.folder === 'INBOX' ? window.inbox : []; return { validity: '7', total: l.length, items: l.map((x) => ({ uid: x.uid, subject: x.subject, from: x.from, date: new Date(x.date).toString(), flags: [], size: 2000 })), next: null }; },
    async message(a) { log('message', a); const x = window.inbox.find((y) => y.uid === a.uid); if (!x) throw { code: 'MESSAGE_MISSING', message: 'MESSAGE_MISSING' };
      return { subject: x.subject, from: x.from, to: 'klaus@example.invalid', date: new Date(x.date).toString(), messageId: x.messageId, text: x.text, html: '', raw: 'From: ' + x.from + '\r\nSubject: ' + x.subject + '\r\nMessage-ID: ' + x.messageId + '\r\n\r\n' + x.text, attachments: x.files.map((f) => ({ ...f })) }; },
    async index(a) { log('index', a); return { validity: '7', items: [], next: null }; },
    async indexText(a) { log('indexText', a); return { items: [] }; },
    async action(a) { log('action', a); return { ok: true }; },
    async actions(a) { log('actions', a); return { ok: true, done: a.uids.length, missing: 0 }; },
    async locate(a) { log('locate', a); return { validity: '7', uid: null }; },
    async saved(a) { return { items: [] }; }
  };
  window.Capacitor = { Plugins: plugins };
}

const browser = await chromium.launch({ executablePath: process.env.CB_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
const errors = [];
async function neu({ mail = false, width = 1100, height = 820 } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await context.route('**/*', (r) => r.request().url().startsWith(url) ? r.continue() : r.abort());
  await page.addInitScript(bruecke, { pdf: PDF, mail });
  await page.addInitScript(() => { try { localStorage.setItem('pb_lang', 'de'); } catch { /* ab Werk */ } });
  return { context, page };
}
const bilder = process.env.BILDER ? resolve(process.env.BILDER) : '';
const bild = async (ziel, name) => { if (!bilder) return; await mkdir(bilder, { recursive: true }); await ziel.screenshot({ path: join(bilder, name + '.png') }); };

try {
  /* ================= A · allein ================= */
  {
    const { context, page } = await neu();
    await page.goto(url);
    await page.waitForFunction(() => document.getElementById('pbVersion') && window.PBArbeitstisch && window.PBAkte);
    await saeen(page);
    await page.evaluate(() => { const r = CATALOG.find((x) => x.name === 'Mietvertrag Wohnung.pdf'); SESSION_FILES.set(r.hash, new File(['%PDF-1.4 Mietvertrag'], r.name, { type: 'application/pdf' })); });
    await page.locator('.main-pages [data-tab="explorer"]').click();
    await page.waitForSelector('#explorerFiles .at-row');
    const reihen = () => page.locator('#explorerFiles .at-row');
    const reihe = (name) => page.locator('#explorerFiles .at-row', { has: page.locator('.at-name', { hasText: name }) });
    const masse = await reihen().evaluateAll((n) => n.map((r) => Math.round(r.getBoundingClientRect().height)));
    ok('Jede Datei ist eine Zeile wie in der Privaten Akte: höchstens 44 px hoch (vorher 144–192 px), auch die Mail', masse.length === 5 && masse.every((h) => h <= 44), masse);
    const bau = await reihe('Stromrechnung').evaluate((r) => ({ art: r.querySelector('.at-art').textContent, artB: Math.round(r.querySelector('.at-art').getBoundingClientRect().width), name: getComputedStyle(r.querySelector('.at-name')).fontSize, unter: getComputedStyle(r.querySelector('.at-unter')).fontSize,
      unterText: r.querySelector('.at-unter').textContent, knoepfe: [...r.querySelectorAll('.at-knoepfe button')].map((b) => b.dataset.at + ':' + Math.round(b.getBoundingClientRect().width) + ':' + b.getAttribute('aria-label')), texte: [...r.querySelectorAll('button')].filter((b) => b.offsetParent && b.textContent.trim()).map((b) => b.textContent.trim()) }));
    ok('Maße der Privaten Akte: Art-Kästchen 26 px, Name 13,5 px, graue Zeile 11,5 px', bau.art === 'PDF' && bau.artB === 26 && bau.name === '13.5px' && bau.unter === '11.5px', bau);
    ok('Graue Zeile „Bereich · Datum · Name“', /^.+ · \d{1,2}\.\d{1,2}\.\d{4} · Stromrechnung November\.pdf$/.test(bau.unterText), bau.unterText);
    ok('Rechts Auge · Stift · In die Akte · Mülleimer (je 30 px, mit Namen für Vorleser), kein Wort-Knopf „Öffnen“/„+ Kategorie“ mehr in der Zeile',
      bau.knoepfe.join('|') === 'auge:30:Ansehen|stift:30:Bearbeiten|akte:30:An Familienakte|muell:30:Entfernen' && bau.texte.length === 0, bau);
    ok('Prüfstand, Herkunft und Kategorie stehen nicht mehr in der Zeile (erst unter dem Stift)', await reihe('Ihre Rechnung im Anhang').evaluate((r) => [...r.querySelectorAll('.at-mitte > *')].filter((n) => !n.matches('.at-name,.at-unter')).every((n) => n.offsetParent === null)));
    await bild(page.locator('.explorer-layout'), 'liste-breit');
    await page.setViewportSize({ width: 400, height: 800 }); await page.waitForTimeout(300);
    const handy = await reihen().evaluateAll((n) => n.map((r) => [Math.round(r.getBoundingClientRect().height), r.scrollWidth <= r.clientWidth + 1, r.querySelector('.at-knoepfe').getBoundingClientRect().right <= innerWidth + 1]));
    ok('Am Handy (400 px) genauso: eine Zeile, nichts läuft quer, die Knöpfe stehen im Bild', handy.every(([h, a, b]) => h <= 44 && a && b), handy);
    await bild(page.locator('#explorerFiles'), 'liste-handy');
    await page.setViewportSize({ width: 1100, height: 820 }); await page.waitForTimeout(200);

    // Stift
    await reihe('Stromrechnung').locator('[data-at="stift"]').click();
    const form = reihe('Stromrechnung').locator('.at-stift');
    ok('Stift klappt unter der Zeile auf: Titel, Bereich (mit den Bereichen zur Auswahl), Datum, Absender, Notiz, Erledigt', await form.evaluate((f) => ['titel', 'bereich', 'datum', 'absender', 'notiz', 'erledigt'].every((n) => f.querySelector('[name=' + n + ']')) && document.getElementById(f.querySelector('[name=bereich]').getAttribute('list')).options.length >= 5));
    ok('Unter dem Stift steht auch, was vorher in der Zeile stand (Kategorie-Knopf)', await reihe('Stromrechnung').locator('.pb-eigene-knopf').isVisible());
    await form.locator('[name=titel]').fill('Strom November 2026'); await form.locator('[name=bereich]').fill('Wohnen'); await form.locator('[name=notiz]').fill('bezahlt am 2.12.'); await form.locator('[name=erledigt]').check();
    // Zeichnet die Liste im Hintergrund neu (Nachordnen, Prüfung), bleibt das Getippte stehen – in der CI am 07.12.2026 so rot geworden.
    await page.evaluate(() => { dispatchEvent(new CustomEvent('pb-kern-geordnet', { detail: { n: 1 } })); refreshAll(); });
    ok('Neuzeichnen mitten im Tippen: der Stift bleibt offen und das Getippte steht noch da', await form.locator('[name=titel]').inputValue() === 'Strom November 2026' && await form.locator('[name=bereich]').inputValue() === 'Wohnen' && await form.locator('[name=erledigt]').isChecked());
    await form.locator('button[type=submit]').click();
    await page.waitForFunction(() => [...document.querySelectorAll('#explorerFiles .at-name')].some((n) => n.textContent === 'Strom November 2026'));
    const nach = await page.evaluate(async () => { const r = CATALOG.find((x) => x.titel === 'Strom November 2026'); const g = await idbGet('catalog', r.hash); return { titel: g.titel, bereich: g.bereich, notiz: g.notiz, erledigt: !!g.erledigt, name: g.name }; });
    ok('Übernehmen speichert am Eintrag (Titel, Bereich, Notiz, erledigt); der Dateiname bleibt', nach.titel === 'Strom November 2026' && nach.bereich === 'Wohnen' && nach.notiz === 'bezahlt am 2.12.' && nach.erledigt && nach.name === 'Stromrechnung November.pdf', nach);
    ok('Die Zeile zeigt den neuen Titel, den Bereich und klein „erledigt“', await reihe('Strom November 2026').evaluate((r) => r.querySelector('.at-unter').textContent.startsWith('Wohnen · ') && r.querySelector('[data-at-marke=erledigt]') && r.getBoundingClientRect().height <= 44));

    // Voller Speicher (Prüfung von 1.0.82): nie „Gespeichert.“, wenn nichts gespeichert ist
    const voll = (an) => page.evaluate((an) => { if (an) { window.echtPut = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { this.transaction.abort(); }; } else IDBObjectStore.prototype.put = echtPut; }, an);
    const gesagt = () => page.evaluate(() => { const r = window.toasts || []; window.toasts = []; return r.join(' | '); }), eintrag = () => page.evaluate(async () => { const r = CATALOG.find((x) => x.name === 'Stromrechnung November.pdf'), g = await idbGet('catalog', r.hash); return [r.notiz, r.titel, !!r.papierkorb, g.notiz, g.titel, !!g.papierkorb]; });
    await page.evaluate(() => { const t = window.toast; window.toasts = []; window.toast = (m, ...x) => { toasts.push(String(m)); return t(m, ...x); }; });
    await voll(true); await reihe('Strom November 2026').locator('[data-at="stift"]').click(); const f2 = reihe('Strom November 2026').locator('.at-stift'); await f2.locator('[name=notiz]').fill('Notiz bei vollem Speicher'); await f2.locator('button[type=submit]').click(); await page.waitForTimeout(300);
    const s1 = await gesagt(), e1 = await eintrag();
    ok('Voller Speicher: der Stift sagt „Nicht gespeichert“, das Getippte bleibt stehen, der Eintrag ist wie vorher', /Nicht gespeichert/.test(s1) && !/Gespeichert\./.test(s1) && await f2.locator('[name=notiz]').inputValue() === 'Notiz bei vollem Speicher' && e1[0] === 'bezahlt am 2.12.' && e1[3] === e1[0], [s1, e1]);
    await voll(false); await f2.locator('button[type=submit]').click(); await page.waitForTimeout(300); const s2 = await gesagt(), e2 = await eintrag(); ok('Ist wieder Platz, genügt noch einmal „Übernehmen“', /Gespeichert\./.test(s2) && e2[0] === 'Notiz bei vollem Speicher' && e2[3] === e2[0], [s2, e2]);
    await voll(true); await reihe('Strom November 2026').locator('[data-at="muell"]').click(); await page.locator('dialog.at-dialog [data-at-wahl=korb]').click(); await page.waitForTimeout(300); await voll(false); const s3 = await gesagt(), e3 = await eintrag();
    ok('Voller Speicher: auch der Papierkorb behauptet nichts, die Datei bleibt in der Liste', /Nicht gespeichert/.test(s3) && !/Papierkorb gelegt|In den Papierkorb/.test(s3) && !e3[2] && !e3[5] && await reihe('Strom November 2026').count() === 1, [s3, e3]);

    // Mülleimer → Papierkorb → Wiederherstellen
    await reihe('Kfz-Versicherung').locator('[data-at="muell"]').click();
    const dlg = page.locator('dialog.at-dialog');
    ok('Mülleimer fragt; bei einer Datei gibt es keinen Anbieter-Klick', await dlg.locator('[data-at-wahl=korb]').isVisible() && await dlg.locator('[data-at-wahl=anbieter]').count() === 0);
    await dlg.locator('[data-at-wahl=korb]').click();
    await page.waitForFunction(() => document.querySelectorAll('#explorerFiles .at-row').length === 4);
    ok('Die Datei ist aus der Liste; darüber steht jetzt „Papierkorb (1)“', await page.locator('[data-at-ansicht=korb]').textContent() === 'Papierkorb (1)');
    await page.locator('[data-at-ansicht=korb]').click();
    await page.waitForFunction(() => document.querySelector('#explorerFiles .at-row[data-at-korb]'));
    ok('Im Papierkorb: nur diese Datei, mit Wiederherstellen und Endgültig entfernen', await reihen().count() === 1 && await reihen().first().evaluate((r) => [...r.querySelectorAll('.at-knoepfe button')].map((b) => b.getAttribute('aria-label')).join('|') === 'Wiederherstellen|Endgültig entfernen'));
    await reihen().first().locator('[data-at="zurueck"]').click();
    await page.waitForFunction(() => !document.querySelector('[data-at-ansicht=korb]') || document.querySelector('[data-at-ansicht=korb]').textContent.includes('(0)') || !CATALOG.some((r) => r.papierkorb));
    await page.evaluate(() => PBArbeitstisch.ansichtWaehlen('tisch'));
    await page.waitForFunction(() => document.querySelectorAll('#explorerFiles .at-row').length === 5);
    ok('Wiederherstellen legt sie zurück auf den Arbeitstisch', await reihe('Kfz-Versicherung').count() === 1);

    // Mail: „Auch beim Anbieter löschen“ ist ein eigener Klick mit Rückfrage
    await page.evaluate(() => { window.anbieter = []; window.PBMailDevice = { request: async (path, body) => { window.anbieter.push({ path, body }); return { ok: true }; } }; });
    const fragen = []; page.on('dialog', (d) => { fragen.push(d.message()); void d.accept(); });
    await reihe('Ihre Rechnung im Anhang').locator('[data-at="muell"]').click();
    ok('Bei einer Mail vom Anbieter bietet der Mülleimer zusätzlich „Auch beim Anbieter löschen“', (await dlg.locator('[data-at-wahl=anbieter]').textContent()).startsWith('Auch beim Anbieter löschen'));
    await dlg.locator('[data-at-wahl=korb]').click();
    await page.waitForFunction(() => CATALOG.some((r) => r.papierkorb));
    ok('„In den Papierkorb von Private Brain“ allein fasst den Anbieter nicht an', await page.evaluate(() => window.anbieter.length) === 0 && fragen.length === 0);
    await page.evaluate(async () => { const r = CATALOG.find((x) => x.papierkorb); delete r.papierkorb; await idbPut('catalog', r); refreshAll(); });
    await page.waitForFunction(() => document.querySelectorAll('#explorerFiles .at-row').length === 5);
    await reihe('Ihre Rechnung im Anhang').locator('[data-at="muell"]').click();
    await dlg.locator('[data-at-wahl=anbieter]').click();
    await page.waitForFunction(() => window.anbieter.length === 1);
    const an = await page.evaluate(() => window.anbieter[0]);
    ok('„Auch beim Anbieter löschen“ fragt nach und löscht dann genau diese Mail beim Anbieter (dessen Papierkorb)', fragen.length === 1 && /beim Anbieter löschen\?/.test(fragen[0]) && /\/messages\/7\/action$/.test(an.path) && an.body.action === 'delete' && an.body.folder === 'INBOX', { fragen, an });
    await page.evaluate(async () => { const r = CATALOG.find((x) => x.papierkorb); delete r.papierkorb; await idbPut('catalog', r); refreshAll(); });

    // Allein, ohne Pro-Tresor: nichts geht still hinaus
    ok('Allein heißt das Ziel „Familienakte“ (ab Werk), und es lässt sich auf „Private Akte“ stellen – gemerkt', await page.evaluate(() => { const a = PBAkte.ziel(); PBAkte.waehlen('private-akte'); const b = PBAkte.ziel(); const c = localStorage.getItem('pb_akte_ziel_v1'); PBAkte.waehlen('familienakte'); return a.akte === 'familienakte' && a.weg === 'tresor' && b.akte === 'private-akte' && b.name === 'Private Akte' && c === 'private-akte'; }));
    const paAllein = await page.evaluate(async () => { PBAkte.waehlen('private-akte'); const e = await PBAkte.ablegen([{ datei: new File(['x'], 'a.pdf'), bereich: 'Wohnen' }]); PBAkte.waehlen('familienakte'); return e; });
    ok('Allein an die Private Akte: es wird gesagt, dass das Fach im Tresor fehlt – nichts geht woandershin', paAllein.ok === false && paAllein.code === 'PA_TRESOR_FEHLT' && /Eingang-Private-Akte/.test(paAllein.text) && await page.evaluate(() => !window.vaultCalls.some((c) => c.name === 'tresorUebergabe')), paAllein);
    await context.close();
  }

  /* ================= B · im Rahmen der gestellten Privaten Akte ================= */
  {
    const { context, page } = await neu({ mail: true, width: 1140, height: 860 });
    await page.goto(url + 'akte-gestellt.html');
    const f = page.frameLocator('#rahmen'), fr = () => page.frames().find((x) => x !== page.mainFrame());
    await page.waitForFunction(() => window.bereit > 0);
    await fr().waitForFunction(() => window.PBAkte && PBAkte.imRahmen() && window.PBMailDevice && typeof db !== 'undefined' && db);
    const ziel = await fr().evaluate(() => ({ z: PBAkte.ziel(), b: PBAkte.bereiche(), html: document.documentElement.dataset.pbAkte }));
    ok('Die Akte meldet sich (akte-hallo): Ziel ist die Private Akte über den Rahmen, mit IHREN Bereichen', ziel.z.akte === 'private-akte' && ziel.z.weg === 'rahmen' && ziel.z.name === 'Private Akte' && ziel.b.join() === 'Wohnen,Versicherungen,Gesundheit,Finanzen,Sonstiges' && ziel.html === 'private-akte', ziel);
    await fr().waitForFunction(() => window.vaultCalls.some((c) => c.name === 'orteMelden'));
    const orte = await fr().evaluate(() => window.vaultCalls.find((c) => c.name === 'orteMelden').args);
    ok('Die Orte der Akte gehen an ProVault.orteMelden (ihre Freigabe wird nie zurückgegeben)', orte.app === 'private-akte' && orte.orte.length === 1 && orte.orte[0].startsWith('content://'), orte);

    await saeen(fr());
    await fr().evaluate(() => { for (const r of CATALOG) if (!r.mail) SESSION_FILES.set(r.hash, new File(['%PDF-1.4 ' + r.name], r.name, { type: r.type })); });
    await f.locator('.main-pages [data-tab="explorer"]').click();
    await f.locator('#explorerFiles .at-row').first().waitFor();
    const reihe = (name) => f.locator('#explorerFiles .at-row', { has: f.locator('.at-name', { hasText: name }) });
    ok('Der Knopf in der Zeile heißt „An Private Akte“', await reihe('Mietvertrag').locator('[data-at="akte"]').getAttribute('aria-label') === 'An Private Akte');
    await reihe('Mietvertrag').locator('[data-at="stift"]').click();
    ok('Der Stift bietet die Bereiche der Akte an (eine Liste, nicht zwei)', await reihe('Mietvertrag').locator('.at-stift').evaluate((s) => [...document.getElementById(s.querySelector('[name=bereich]').getAttribute('list')).options].map((o) => o.value).join() === 'Wohnen,Versicherungen,Gesundheit,Finanzen,Sonstiges'));
    await reihe('Mietvertrag').locator('.at-stift [name=bereich]').fill('Wohnen');
    await reihe('Mietvertrag').locator('.at-stift button[type=submit]').click();
    await fr().waitForFunction(() => CATALOG.some((r) => r.name === 'Mietvertrag Wohnung.pdf' && r.bereich === 'Wohnen'));
    await reihe('Mietvertrag').locator('[data-at="akte"]').click();
    await page.waitForFunction(() => window.angekommen.length === 1);
    const eins = await page.evaluate(() => window.angekommen[0]);
    ok('„An Private Akte“ landet bei der Akte: die Datei selbst, mit Bereich, Titel und Datum – in einer Nachricht', eins.quelle === 'private-brain' && eins.dateien.length === 1 && eins.dateien[0].istDatei && eins.dateien[0].name === 'Mietvertrag Wohnung.pdf' && eins.dateien[0].bereich === 'Wohnen' && eins.dateien[0].titel === 'Mietvertrag Wohnung.pdf' && /^\d{4}-\d{2}-\d{2}$/.test(eins.dateien[0].datum), eins);
    await reihe('Mietvertrag').locator('[data-at-marke=akte]').waitFor();
    ok('Danach ist die Zeile nur markiert („in der Private Akte · Wohnen“) – sie bleibt auf dem Arbeitstisch', (await reihe('Mietvertrag').locator('[data-at-marke=akte]').textContent()) === 'in der Private Akte · Wohnen' && await f.locator('#explorerFiles .at-row').count() === 5);
    ok('Über der Liste gibt es die Ansicht „An die Akte gegeben (1)“', await f.locator('[data-at-ansicht=akte]').textContent() === 'An die Akte gegeben (1)');
    ok('Über den Pro-Tresor ging dabei nichts', await fr().evaluate(() => !window.vaultCalls.some((c) => c.name === 'tresorUebergabe')));
    // Die Akte lehnt ab → nichts wird markiert
    await page.evaluate(() => { window.antwort.ok = false; });
    await reihe('Kfz-Versicherung').locator('[data-at="akte"]').click();
    await page.waitForFunction(() => window.angekommen.length === 2);
    await page.waitForTimeout(400);
    ok('Lehnt die Akte ab, wird nichts als „in der Akte“ markiert', await reihe('Kfz-Versicherung').locator('[data-at-marke=akte]').count() === 0 && await fr().evaluate(() => !CATALOG.find((r) => r.name.startsWith('Kfz')).akte));
    await page.evaluate(() => { window.antwort.ok = true; window.angekommen.length = 0; });

    // Mail
    await f.locator('[data-tab="mail"]').click();
    const live = f.locator('#mailWorkspace .live-mail');
    await live.locator('[data-live-uid="7"]').waitFor();
    const idle = () => fr().waitForFunction(() => !document.querySelector('.live-mail').hasAttribute('aria-busy'));
    await idle();
    await live.locator('[data-live-uid="7"]').click();
    await live.locator('.mail-reader [data-mail-familienakte]').waitFor({ state: 'attached' });
    await fr().waitForFunction(() => !document.querySelector('.mail-reader').dataset.mailChecking);
    await idle();
    const namen = await fr().evaluate(() => [...document.querySelectorAll('button,summary,option,h2,h3,label')].map((b) => [b.textContent, b.title, b.getAttribute('aria-label')].join(' ')).filter((s) => /Familienakte/.test(s)));
    ok('Im Rahmen der Privaten Akte heißt nirgends ein Knopf „Familienakte“ (Mail offen, Auswahl-Leiste, Weitere Aktionen)', namen.length === 0, namen);
    ok('Der Knopf an der Mail heißt „An Private Akte teilen“, die Auswahl-Leiste „An Private Akte“, das Menü „An Private Akte senden“', await fr().evaluate(() => { const lies = (s) => { const b = document.querySelector(s); return b ? (b.textContent + '|' + (b.getAttribute('aria-label') || '') + '|' + (b.title || '')) : ''; };
      return lies('.mail-reader [data-mail-familienakte]').includes('An Private Akte teilen') && lies('[data-native-selection=familienakte]').includes('An Private Akte') && lies('[data-mail-familienakte-send]').includes('An Private Akte senden') && document.querySelector('[data-native-selection=familienakte]').hidden === false; }));
    await fr().evaluate(async () => { for (let i = 0; i < 40 && !document.querySelector('dialog[data-akte-fenster]'); i++) { if (!document.querySelector('.live-mail').hasAttribute('aria-busy')) document.querySelector('.mail-reader [data-mail-familienakte]').click(); await new Promise((r) => setTimeout(r, 150)); } });
    const fen = f.locator('dialog[data-akte-fenster]');
    await fen.locator('[data-akte-teil]').first().waitFor();
    const teile = await fen.locator('[data-akte-teil]').evaluateAll((n) => n.map((r) => r.dataset.akteTeil + ':' + r.querySelector('strong').textContent + ':' + r.querySelector('input[type=checkbox]').checked));
    ok('Fenster „An Private Akte“: jeder Anhang eine Zeile – PDF an, Logo und Kalender-Einladung aus, „Mail selbst als Unterlage“ aus', teile.join('|') === 'anhang:Rechnung-November.pdf:true|anhang:logo.png:false|anhang:termin.ics:false|mail:Mail selbst als Unterlage:false', teile);
    ok('Oben steht die Mail (Absender, Betreff, Datum); der Knopf zählt: „1 Unterlage an Private Akte“; keine Ziel-Wahl im Rahmen', /^Stadtwerke · Ihre Rechnung im Anhang · \d/.test(await fen.locator('.akte-kopf').textContent()) && await fen.locator('[data-akte-senden]').textContent() === '1 Unterlage an Private Akte' && await fen.locator('[data-akte-ziel]').count() === 0);
    await bild(fen, 'fenster-in-die-akte');
    await fen.locator('[data-akte-teil=anhang] [data-akte-bereich]').first().fill('Wohnen');
    await fen.locator('[data-akte-senden]').click();
    await page.waitForFunction(() => window.angekommen.length === 1);
    const m = await page.evaluate(() => window.angekommen[0].dateien);
    ok('Bei der Akte kommt der Anhang als eigene Unterlage an (nicht die .eml): Name, Bereich, Absender, Auszug des Mailtextes', m.length === 1 && m[0].istDatei && m[0].name === 'Rechnung-November.pdf' && m[0].groesse > 30000 && m[0].bereich === 'Wohnen' && m[0].absender === 'Stadtwerke' && m[0].text.includes('anbei Ihre Rechnung'), m);
    const h = m[0].herkunft, weg = h && decodeURIComponent((h.rueckweg || '').split('#pb-mail=')[1] || '{}');
    ok('Jede Unterlage trägt die Herkunft: Mail von X, Betreff, Konto + Ordner + Message-ID und den Rückweg zu genau dieser Mail', h && h.art === 'mail' && h.von === 'Stadtwerke' && h.betreff === 'Ihre Rechnung im Anhang' && h.ordner === 'INBOX' && h.messageId === '<r1@stadtwerke.example>' && h.uid === 7 && JSON.parse(weg).m === '<r1@stadtwerke.example>' && JSON.parse(weg).u === 7, h);
    await fen.locator('[role=status][data-akte-ergebnis=ok]').waitFor();
    await fen.locator('.akte-unten button:not([data-akte-senden])').click(); await fen.waitFor({ state: 'detached' }); await idle();
    // Nichts doppelt
    await fr().evaluate(async () => { for (let i = 0; i < 40 && !document.querySelector('dialog[data-akte-fenster]'); i++) { if (!document.querySelector('.live-mail').hasAttribute('aria-busy')) document.querySelector('.mail-reader [data-mail-familienakte]').click(); await new Promise((r) => setTimeout(r, 150)); } });
    await fen.locator('[data-akte-teil]').first().waitFor();
    const zwei = await fen.locator('[data-akte-teil]').first().evaluate((r) => ({ schon: r.dataset.akteSchon, an: r.querySelector('input').checked, text: r.querySelector('small').textContent }));
    ok('Nichts doppelt: derselbe Anhang ist beim zweiten Mal als „schon in der Private Akte“ markiert und ab Werk aus', zwei.schon === '1' && zwei.an === false && zwei.text === 'schon in der Private Akte', zwei);
    await fen.locator('.akte-unten button:not([data-akte-senden])').click(); await fen.waitFor({ state: 'detached' }); await idle();
    await page.evaluate(() => { window.angekommen.length = 0; });
    // Markierte Mails: die Mail ohne Anhang geht selbst als Unterlage
    await live.locator('.mail-list .mail-item:has([data-live-uid="8"]) input[type=checkbox]').check();
    await fr().evaluate(() => document.querySelector('[data-native-selection=familienakte]').click());
    await page.waitForFunction(() => window.angekommen.length === 1);
    const ohne = await page.evaluate(() => window.angekommen[0].dateien);
    ok('Markierte Mail ohne Anhang: die Mail selbst geht als Unterlage (.eml) an die Akte, mit Rückweg; kein Pro-Tresor', ohne.length === 1 && ohne[0].name === 'Ihr Bescheid.eml' && ohne[0].herkunft.messageId === '<k2@kasse.example>' && await fr().evaluate(() => !window.vaultCalls.some((c) => /tresor(Uebergabe|Einziehen)/.test(c.name))), ohne);
    await idle();
    ok('Die Meldezeile nennt die Private Akte, nicht die Familienakte', await fr().evaluate(() => { const t = document.querySelector('.live-mail > .mail-notice').textContent; return /Private Akte/.test(t) && !/Familienakte/.test(t); }), await fr().evaluate(() => document.querySelector('.live-mail > .mail-notice').textContent));
    await context.close();
  }

  /* ================= C · Rückweg ================= */
  {
    const { context, page } = await neu({ mail: true });
    await page.goto(url);
    await page.waitForFunction(() => window.PBAkte && window.PBLiveMail && typeof db !== 'undefined' && db);
    await saeen(page);
    const ziel = await page.evaluate(() => PBAkte.rueckweg({ konto: '11111111-1111-4111-8111-111111111111', ordner: 'INBOX', validity: '7', uid: 7, messageId: '<r1@stadtwerke.example>' }));
    ok('Der Rückweg ist eine Adresse dieser App mit #pb-mail=…', ziel.startsWith(url) && ziel.includes('#pb-mail='));
    await page.evaluate((z) => { location.hash = z.slice(z.indexOf('#')); }, ziel);
    await page.locator('.mail-reader [data-mail-familienakte]').waitFor({ state: 'attached', timeout: 15000 });
    await page.waitForFunction(() => document.querySelector('.live-mail .mail-reader').textContent.includes('Ihre Rechnung im Anhang'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(800);
    ok('„Mail öffnen ›“ öffnet genau diese Mail im Postfach', await page.evaluate(() => window.mailCalls.some((c) => c.method === 'message' && c.args.uid === 7 && c.args.folder === 'INBOX') && document.querySelector('.live-mail .mail-reader').textContent.includes('Ihre Rechnung im Anhang') && document.getElementById('panel-mail').classList.contains('on')));
    // Die Mail ist beim Anbieter weg → Kopie in Private Brain
    await page.evaluate(() => { window.inbox.splice(0, 1); });
    await page.evaluate((z) => { location.hash = '#search'; setTimeout(() => { location.hash = z.slice(z.indexOf('#')); }, 50); }, ziel);
    await page.locator('.pb-akte-rueckweg [data-akte-kopie]').waitFor({ timeout: 20000 });
    ok('Liegt sie nicht mehr im Postfach: „Kopie in Private Brain öffnen“', (await page.locator('.pb-akte-rueckweg').textContent()).includes('liegt nicht mehr im Postfach') && await page.locator('.pb-akte-rueckweg [data-akte-kopie]').textContent() === 'Kopie in Private Brain öffnen');
    await context.close();
  }
  ok('Keine Skriptfehler', errors.length === 0, errors.slice(0, 5));
} finally { await browser.close(); server.close(); }
if (red) { console.error(red + ' ROT'); process.exitCode = 1; }
console.log(`Arbeitstisch: ${count} grün`);
