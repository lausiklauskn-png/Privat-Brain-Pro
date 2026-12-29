// 1.0.85 (Datenschutz): Namen in Listen mit Überschrift und Trennzeichen – „Name – Klasse / Zoraya Quendelin – 3a“, auch nur der Nachname unter „Name – Beitrag“,
// auch in einer zitierten Mail („> …“) – blieben ohne bekannten Vornamen lesbar. Geprüft wird auf jedem Weg zu einer KI der Text, der wirklich hinausginge:
// Hülle um die Maske (Node), dann in der gebauten App (www/): „Mail übersetzen“ (Mistral, Kopieren), „Was die KI sieht“ (Kopieren), Schreibhilfe, „KI zu einer Datei“ (Mistral),
// „Mit KI arbeiten“ (Kopieren). Nur erfundene Daten, kein Netz.
//   npm run build:web && node tools/test-maske-listen.mjs       → grün
//   node tools/test-maske-listen.mjs --alt86                    → Gegenprobe Stand 1.0.86 (Diagnosen in Mails lesbar, „Treffpunkt“ gilt als Name): ROT
//   node tools/test-maske-listen.mjs --alt                      → Gegenprobe (Schalter `__strichListeAlt`, `mailNamen` leer = Stand 1.0.84): ROT (exit 1)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';
import vm from 'node:vm';
const R = new URL('..', import.meta.url).pathname, WWW = resolve(process.env.PB_LISTEN_ROOT || join(R, 'www')), ALT = process.argv.includes('--alt'), ALT86 = process.argv.includes('--alt86');
if (ALT) Object.assign(globalThis, { __strichListeAlt: true, __tabelleZeilenAlt: true }); // 1.0.86: der neue Tabellenleser fängt die Fälle sonst allein
let n = 0, rot = 0; const ok = (name, wert, info = '') => { console.log((wert ? '✓ ' : '✗ ROT: ') + name + (wert || !info ? '' : ' – ' + String(info).slice(0, 260))); wert ? n++ : rot++; };
globalThis.window = globalThis; vm.runInThisContext(readFileSync(join(R, 'modules/25_pseudonym.js'), 'utf8'));
const P = globalThis.SbkimPseudonym, M = await import('../assets/maske/maske.js'), S = await import('../assets/sortierkern/ki-sortieren.js'), H = await import('../assets/maske-sicher.js');
const verdecke = (text) => H.sicherVerdecken({ maskieren: M.maskieren, P, firmen: S.firmenSchuetzen([]), text, profil: { personen: [], stellen: [], nieVerdecken: [], zusatz: [] } });
const LISTE = 'Name – Klasse\nZoraya Quendelin – 3a\nTjorven Ahlquist – 3a\nOsterloh – 3b', BEITRAG = 'Name – Beitrag\nDemirkök – 8,00\nQuendelin – 12,00', CODES = 'Diagnosen: I10.90 G, E11.9 G R, F32.1', GEHEIM = /Zoraya|Quendelin|Tjorven|Ahlquist|Osterloh|Demirkök|I10\.90|E11\.9|F32\.1/;
const FORMEN = [['zwei Listen mit verschiedenen Trennzeichen', 'Name – Klasse\nOsterloh – 3b\n\nName | Beitrag\nQuendelin | 12,00\nAhlquist | 8,00'], ['Komma-Liste „Nachname, Vorname, Klasse“', 'Nachname, Vorname, Klasse\nQuendelin, Zoraya, 3a\nAhlquist, Tjorven, 3a'], ['nummerierte Zeilen', 'Name | Klasse\n1. Zoraya Quendelin | 3a\n2. Tjorven Ahlquist | 3a\n3. Osterloh | 3b'],
  ['fremde Spalte „Name | bezahlt“', 'Name | bezahlt\nZoraya Quendelin | ja\nOsterloh | ja'], ['nur ein Titel „Klassenliste 3a“', 'Klassenliste 3a\nZoraya Quendelin\nTjorven Ahlquist']];
const zitat = (t) => t.replace(/^/gm, '> '), fund = (t) => (String(t).match(new RegExp(GEHEIM.source, 'g')) || []).join(', ');

// ---------- Hülle um die Maske: Schreibhilfe, „Mit KI arbeiten“, „KI zu einer Datei“ ----------
{ const TRENNER = [' – ', ' - ', ' / ', ' | ', '\t', '; ', ' : ', '   ', ' · '], SPALTEN = [['Klasse', '3a'], ['Alter', '9'], ['Gruppe', 'Igel'], ['Beitrag', '12,00'], ['Betrag', '8,50 €'], ['Datum', '12.03.2026'], ['Status', 'bezahlt'], ['Telefon', '0170 1234567']];
  const NAMEN = ['Zoraya Quendelin', 'Tjorven Ahlquist', 'Ylvi-Marie Brömmelkamp', 'Eike van der Quast', 'Quendelin, Zoraya', 'Quendelin', 'Osterloh', 'Demirkök', 'Becker', 'Koch'], teile = (x) => x.split(/[ ,]+/).filter((y) => /^\p{Lu}\p{L}{3}/u.test(y));
  for (const /* Rückweg ohne die Spalten aus Leerzeichen: dort fasst die Hülle Lücken schon lange zusammen */ [art, um] of [['wie geschrieben', (t) => t], ['zitiert („> “)', zitat]]) { const da = []; let z = 0, schief = '';
    for (const t of TRENNER) for (const [k, w] of SPALTEN) for (const x of NAMEN) { z++; const roh = um(`Liste vom Montag\nName${t}${k}\n${x}${t}${w}\nMara Testfeld${t}${w}`), r = verdecke(roh); if (r.leck || teile(x).some((y) => r.text.includes(y))) da.push(`„Name${t}${k}“: ${x}`); if (t.trim() && P.rehydrate(r.text, r.map) !== roh) schief = schief || roh; }
    ok(`Hülle, ${art}: kein Name aus der Liste lesbar (${z} Fälle)`, !da.length, `${da.length} lesbar, z. B. ${da.slice(0, 3).join(' · ')}`); ok(`Hülle, ${art}: der Rückweg gibt genau das Original`, !schief, schief); }
  const nr = LISTE.replace(/\n/g, '\n1. '), r = verdecke(nr); ok('Hülle, mit Nummern davor: kein Name lesbar', !GEHEIM.test(r.text), r.text);
  // Nachtrag der Quelle (Familienakte @ 20253f6): Komma auch zwischen den Spalten, Nummern, fremde Spalten, nur ein Titel statt einer Überschrift
  for (const [art, t] of FORMEN) for (const [wie, um] of [['', (x) => x], [', zitiert', zitat]]) { const q = verdecke(um(`Anbei die Liste.\n\n${t}\n\nBitte bis Freitag zurück.`)); ok(`Hülle, ${art}${wie}: kein Name lesbar`, !q.leck && !GEHEIM.test(q.text) && /Bitte bis Freitag/.test(q.text), q.text); }
  { const karte = { '⟦NAME-1⟧': 'Klein', '⟦NAME-2⟧': 'Muster' }, l = (t) => H.mailLeck(t, karte, ['Klein'], P); ok('Leckprüfung: „Klein“ und „Kleins“ halten an, „Kleinigkeit“ nicht; Namen aus dem Adressfeld bleiben streng', l('Herr Klein kommt') === 'Klein' && l('Kleins Brief') === 'Klein' && l('Eine Kleinigkeit') === null && l('Mustermann') === 'Muster'); }
  // 1.0.86: Nummern in einer Spalte, Firma aus einem Wort mitten im Namen und hinter einer Anrede
  { const nummern = ['Kundennummer', 'Kunden-Nr.', 'Vertragsnummer', 'Aktenzeichen'].flatMap((k) => [' | ', '; ', '\t', ' – '].map((t) => `Name${t}${k}\nOle Sandmoor${t}85728997`)).filter((t) => { const q = verdecke(t); return q.leck || /Sandmoor|85728997/.test(q.text); }); ok('Hülle: Nummern in einer Spalte verdeckt', !nummern.length, nummern[0]);
    const dg = ['Diagnose: I10.90 G, E11.9', 'Diagnosen:\nI10.90 G\nE11.9 G R\nF32.1', 'Dauerdiagnosen: J45.0 G R, K21.0 G L'].filter((t) => { const q = verdecke(t); return q.leck || /[A-Z]\d{2}\.\d/.test(q.text); }); ok('Hülle: alle Diagnose-Codes einer Liste verdeckt', !dg.length, dg[0]);
    const mitFirma = (firma, text) => { const l = M.stellenOhnePersonen(text, [firma]); return H.sicherVerdecken({ maskieren: M.maskieren, P, firmen: S.firmenSchuetzen(l), text, profil: { personen: [], stellen: l, nieVerdecken: l, zusatz: [] } }).text; };
    const a = mitFirma('Otto', 'Sehr geehrter Herr Ottokar Quendelin,'), b = mitFirma('Otto', 'Herr Otto Quendelin ruft an.'), c = mitFirma('Otto', 'Rechnung von Otto vom 03.04.2026'); ok('Hülle: Firma „Otto“ macht keinen Personennamen lesbar und bleibt selbst lesbar', !/Ottokar|Quendelin/.test(a + b) && /von Otto/.test(c), [a, b, c].join(' / ')); }
  const harmlos = ['Artikel | Menge\nBlaue Farbe | 2\nWeiße Farbe | 3', 'Kurs – Raum\nSchwimmen – Halle\nTöpfern – Werkstatt', '> Datum – Betrag\n> 12.03.2026 – 14,00 €', '1. Milch\n2. Brot\n3. Tomaten'].filter((t) => H.listenNamen(t).length); ok('Listen ohne Personen: nichts wird dazu verdeckt', !harmlos.length, harmlos.join(' | ')); }

// ---------- gebaute App: abgefangene Anfragen und Zwischenablage ----------
const EXEC = process.env.CB_CHROMIUM || ['/usr/bin/chromium', '/opt/pw-browsers/chromium'].find((x) => existsSync(x)); let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { /* unten gemeldet */ }
if (!chromium || !existsSync(join(WWW, 'index.html'))) { console.log('⊘ nicht lauffähig: playwright-core oder www/ fehlt (npm run build:web)'); process.exit(2); }
const typen = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (q, a) => { const f = resolve(WWW, '.' + new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')); if (!f.startsWith(WWW + sep)) return a.writeHead(403).end(); try { const b = await readFile(f); a.writeHead(200, { 'content-type': typen[extname(f)] || 'application/octet-stream' }).end(b); } catch { a.writeHead(404).end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
const NACH = 'Bitte bis Freitag melden.', ganz = (t) => /Bitte bis Freitag melden/.test(t); // Selbst-Riegel: der Text ging wirklich mit
try {
  const k = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }), page = await k.newPage(), raus = [], fehler = []; let echo = false; page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => fehler.push(e.message)); page.on('dialog', (d) => void d.accept());
  await page.route('**/*', async (r) => { const u = r.request().url(); if (u.startsWith(url)) return r.continue(); if (u.startsWith('https://api.mistral.ai/')) { raus.push(r.request().postData()); const u2 = JSON.parse(raus.at(-1)).messages[1].content; return r.fulfill({ json: { choices: [{ message: { content: echo ? u2.split('\n').slice(1, -1).join('\n') : 'Gut.' } }] } }); } return r.abort(); });
  await page.addInitScript((alt) => { if (alt === '86') { globalThis.__mailCodesAlt = globalThis.__pbStellenAlt = true; } else if (alt) { globalThis.__strichListeAlt = globalThis.__tabelleZeilenAlt = true; let kern; Object.defineProperty(window, 'mailNamen', { configurable: true, get: () => kern && (() => []), set: (f) => { kern = f; } }); } localStorage.setItem('pb_input_language_v1', 'de'); localStorage.setItem('pb_lang', 'de'); window.Capacitor = { Plugins: {} }; window.open = () => null; }, ALT86 ? '86' : ALT);
  await page.goto(url); await page.waitForFunction(() => window.PBMailTranslation && window.PBMailUI && window.PBMailAI && window.PBClaude && window.KiReinigung && window.PBSortierkern && typeof db !== 'undefined' && db);
  await page.evaluate(() => { AI.provider = 'mistral'; AI.key = 'erfunden'; });
  const text = `Hallo,\nhier die Liste:\n\n${LISTE}\n\n${FORMEN.map((x) => x[1]).join('\n\n')}\n\nund aus der Mail davor:\n${zitat(BEITRAG)}\n\n${FORMEN[1][1]}\nTreffpunkt ist der Schulhof.\n\nAttest vom Montag\n${CODES}\n\n${NACH}`, ablage = () => page.evaluate(() => navigator.clipboard.readText()), leeren = () => page.evaluate(() => navigator.clipboard.writeText(''));
  await page.evaluate(async (t) => { await signBatch([{ file: new File([t], 'Liste.txt', { type: 'text/plain' }), path: 'Eingang/Liste.txt', dirId: null }]); }, text);
  await page.setInputFiles('#mailInput', { name: 'liste.eml', mimeType: 'message/rfc822', buffer: Buffer.from(`From: Mara Testfeld <mara@beispiel.example>\r\nTo: ole@beispiel.example\r\nSubject: Ausflug\r\nDate: Mon, 28 Dec 2026 10:00:00 +0100\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(text.replace(/\n/g, '\r\n')).toString('base64').replace(/.{76}/g, '$&\r\n')}\r\n`) });
  await page.waitForFunction(() => CATALOG.length === 2 && CATALOG.every((r) => r.kern && r.kern.v === PBSortierkern.fassung));

  // „KI zu einer Datei“ (Mistral)
  await page.evaluate(() => openKiModal(CATALOG.find((r) => r.name === 'Liste.txt').hash)); await page.locator('#kiSum').click(); await page.waitForFunction(() => /Gut\./.test(document.querySelector('#kiOut')?.textContent || ''));
  ok('„KI zu einer Datei“: die abgefangene Anfrage nennt keinen Namen aus den Listen', raus.length === 1 && ganz(raus[0]) && !GEHEIM.test(raus[0]), fund(raus[0])); await page.evaluate(() => document.querySelector('[data-close]')?.click());

  // „Mit KI arbeiten“, Kopieren: Auftrag und dazugelegte Datei
  await page.evaluate(() => PBClaude.oeffnen()); const f = page.locator('[data-pb-claude]'); await f.locator('[data-pb-ki-auftrag]').fill(`Schreib an Osterloh eine kurze Erinnerung.\n${FORMEN[1][1]}\nTreffpunkt ist der Schulhof.`);
  await f.locator('[data-pb-ki-suche]').fill('Liste'); await f.locator('[data-pb-ki-dazu]').filter({ hasText: 'Liste' }).first().click(); await leeren(); await f.locator('[data-pb-ki-kopieren]').click(); await f.getByRole('button', { name: 'Ja', exact: true }).click(); /* die Liste nennt Diagnosen: die App fragt vorher */ await page.waitForFunction(() => navigator.clipboard.readText().then((t) => { window.__k = t; }) && window.__k, null);
  const kop = await ablage(); ok('„Mit KI arbeiten“, Kopieren: kein Name, auch nicht im Auftrag', ganz(kop) && !GEHEIM.test(kop), fund(kop)); ok('… gewöhnliche Sätze neben den Listen bleiben lesbar (1.0.87)', kop.split('Treffpunkt ist der Schulhof.').length === 3, (kop.match(/.*ist der.*/g) || []).join(' / ')); await page.evaluate(() => PBClaude.schliessen());

  // Postfach: „Was die KI sieht“ und „Mail übersetzen“
  const { navigateTo } = await import('./native/test-navigation-helper.mjs'); await navigateTo(page, 'mail'); await page.locator('[data-mail-id]').first().click(); const leser = page.locator('#pb-mail-reader');
  await leser.getByRole('button', { name: 'Was die KI sieht', exact: true }).click(); await page.waitForFunction(() => /Bitte bis Freitag/.test(document.querySelector('#pb-mail-ai-preview')?.textContent || '')); await leeren();
  await leser.getByRole('button', { name: 'Verdeckten Text kopieren', exact: true }).click(); await page.waitForTimeout(600); const post = await ablage(); ok('Postfach, „Verdeckten Text kopieren“: kein Name aus den Listen', ganz(post) && !GEHEIM.test(post), fund(post));
  const ueb = leser.locator('.pb-mail-translation'); if (!await ueb.isVisible()) await leser.locator('[data-mail-translate=open]').click(); await ueb.waitFor();
  await ueb.locator('[data-mail-translate=route]').selectOption('own'); await ueb.locator('[data-mail-translate=preview]').filter({ hasText: 'Freitag' }).waitFor(); await leeren(); await ueb.locator('[data-mail-translate=copy]').click(); await page.waitForTimeout(600);
  const uk = await ablage(); ok('„Mail übersetzen“, Kopieren: kein Name aus den Listen', ganz(uk) && !GEHEIM.test(uk), fund(uk));
  await ueb.locator('[data-mail-translate=route]').selectOption('mistral'); await ueb.locator('[data-mail-translate=send]').click(); await ueb.locator('[data-mail-translate=result]').filter({ hasText: 'Gut.' }).waitFor();
  ok('„Mail übersetzen“, Mistral: die abgefangene Anfrage nennt keinen Namen', raus.length === 2 && ganz(raus[1]) && !GEHEIM.test(raus[1]), fund(raus[1]));

  // Anrede, Grußzeile, Doppelname: beide Wege mit Modul 25 bekommen die Namen der vollen Maske. Gewöhnlicher Text, Firma und Behörde bleiben, der Rückweg stimmt genau.
  const BRIEF = 'Sehr geehrte Frau Klein,\neine Kleinigkeit fehlt noch.\nSehr geehrte Frau Quendelin,\nIhr Antrag beim Finanzamt Musterstadt ist da, Quendelin zahlt nichts.\nHerr Tjark Ahlquist-Brömmelkamp ruft an, Brömmelkamp hat die Unterlagen.\nDie Stadtwerke Nordheim GmbH liefert am Montag Strom und Wasser.\n\nMit freundlichen Grüßen\nZoraya Osterloh', MENSCH = /Klein(?!igkeit)|Quendelin|Tjark|Ahlquist|Brömmelkamp|Zoraya|Osterloh/, LESBAR = ['eine Kleinigkeit fehlt noch.', 'Ihr Antrag beim Finanzamt Musterstadt ist da', 'hat die Unterlagen', 'Die Stadtwerke Nordheim GmbH liefert am Montag Strom und Wasser.', 'Mit freundlichen Grüßen'];
  await page.setInputFiles('#mailInput', { name: 'brief.eml', mimeType: 'message/rfc822', buffer: Buffer.from(`From: Mara Testfeld <mara@beispiel.example>\r\nTo: ole@beispiel.example\r\nSubject: Antrag\r\nDate: Mon, 28 Dec 2026 11:00:00 +0100\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(BRIEF.replace(/\n/g, '\r\n')).toString('base64').replace(/.{76}/g, '$&\r\n')}\r\n`) });
  await page.waitForFunction(() => CATALOG.some((r) => r.name === 'Antrag')); await page.evaluate(() => PBMailUI.go?.('inbox')); await page.locator('[data-mail-folder="inbox"]').first().click(); await page.locator('[data-mail-id]').filter({ hasText: 'Antrag' }).first().click(); await leser.locator('pre.mail-text').filter({ hasText: 'Quendelin' }).first().waitFor();
  const gut = (t) => !MENSCH.test(t) && LESBAR.every((x) => t.includes(x)), woran = (t) => (t.match(new RegExp(MENSCH.source, 'g')) || []).join(', ') + ' | fehlt: ' + LESBAR.filter((x) => !t.includes(x)).join(' / ');
  await leser.getByRole('button', { name: 'Was die KI sieht', exact: true }).click(); await page.waitForFunction(() => /Finanzamt/.test(document.querySelector('#pb-mail-ai-preview')?.textContent || '')); await leeren(); await leser.getByRole('button', { name: 'Verdeckten Text kopieren', exact: true }).click(); await page.waitForTimeout(600);
  const bp = await ablage(); ok('Postfach, Anrede, Grußzeile und Doppelname: verdeckt, der übrige Text bleibt', gut(bp), woran(bp));
  if (!await ueb.isVisible()) await leser.locator('[data-mail-translate=open]').click(); await ueb.waitFor(); await ueb.locator('[data-mail-translate=route]').selectOption('own'); await ueb.locator('[data-mail-translate=preview]').filter({ hasText: 'Finanzamt' }).waitFor(); await leeren(); await ueb.locator('[data-mail-translate=copy]').click(); await page.waitForTimeout(600);
  const bu = await ablage(); ok('„Mail übersetzen“, Kopieren, Anrede, Grußzeile und Doppelname: verdeckt, der übrige Text bleibt', gut(bu), woran(bu));
  echo = true; await ueb.locator('[data-mail-translate=route]').selectOption('mistral'); await ueb.locator('[data-mail-translate=send]').click(); await ueb.locator('[data-mail-translate=result]').filter({ hasText: 'Finanzamt' }).waitFor();
  const bm = JSON.parse(raus.at(-1)).messages.map((m) => m.content).join('\n'); ok('„Mail übersetzen“, Mistral, Anrede, Grußzeile und Doppelname: verdeckt, der übrige Text bleibt', raus.length === 3 && gut(bm), woran(bm));
  const zur = await ueb.locator('[data-mail-translate=result]').textContent(); ok('„Mail übersetzen“: der Rückweg gibt genau das Original', zur.endsWith(BRIEF.replace(/\n/g, '\r\n')), JSON.stringify(zur));
  { const w = await page.evaluate((t) => { const echt = SbkimPseudonym.pseudonymize; let n = null; try { SbkimPseudonym.pseudonymize = () => { throw new Error('Probe'); }; n = window.mailNamen(t + ' neu'); } finally { SbkimPseudonym.pseudonymize = echt; } return n; }, BRIEF); ok('Wirft die Maske, gibt es keine Namen, und nichts geht hinaus', w === null, JSON.stringify(w)); }

  // Schreibhilfe in einer Antwort mit zitierter Liste
  await page.evaluate((t) => { const l = document.createElement('section'); l.className = 'mail-reader'; const dazu = (id, wert, art = 'input') => { const x = document.createElement(art); x.id = 'pb-live-' + id; x.value = wert; l.append(x); }; dazu('to', 'Mara Testfeld <mara@beispiel.example>'); dazu('cc', ''); dazu('bcc', ''); dazu('subject', 'Ausflug'); dazu('text', t, 'textarea');
    const a = document.createElement('div'); a.className = 'mail-reader-actions'; l.append(a); l.id = 'probe-schreiben'; const app = document.createElement('div'); app.className = 'mail-app live-mail'; app.dataset.view = 'reader'; app.append(l); document.getElementById('mailWorkspace').replaceChildren(app); }, `Danke für die Liste.\n${NACH}\n\n${zitat(LISTE)}\n${zitat(BEITRAG)}`);
  await page.locator('#probe-schreiben [data-mail-ai="open"]').click(); await page.waitForFunction(() => /Bitte bis Freitag/.test(document.querySelector('#pb-mail-ai-preview')?.textContent || '')); await leeren(); await page.locator('[data-mail-ai="copy"]').click(); await page.waitForTimeout(600);
  const hilfe = await ablage(); ok('Schreibhilfe, Antwort mit zitierter Liste: kein Name', ganz(hilfe) && !GEHEIM.test(hilfe), fund(hilfe));
  ok('Keine Fehler in der Seite', !fehler.length, fehler.join(' | '));
} catch (e) { ok(`abgebrochen: ${String(e.message || e).split('\n')[0]}`, false); }
await browser.close(); server.close(); console.log(`Namen in Listen: ${n} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
