// Datenschutz-Seite (impressum.html) gegen den Code: Relais, Netz, KI-Wege. Ein Rechtstext darf in keiner Fassung falsch sein.
// Liest nur Dateien. PB_ROOT = Kopie für die Gegenprobe (tools/gegenprobe-datenschutz-seite.mjs).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
const ROOT = process.env.PB_ROOT || '.', lies = (p) => readFile(join(ROOT, p), 'utf8'), da = (p) => lies(p).catch(() => '');
let gut = 0, rot = 0;
const ok = (name, wahr, mehr = '') => { if (wahr) { gut++; console.log('✓ ' + name); } else { rot++; console.log('✗ ROT: ' + name + ' – ' + mehr); } };
const imp = (await lies('impressum.html')).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' '), pin = await lies('modules/pinnwand-widget.js'), rdv = await lies('modules/23_rendezvous.js'), brett = await lies('apps/kimboard/index.html');
const teil = (von, nach) => imp.slice(imp.indexOf(von), imp.indexOf(nach, imp.indexOf(von) + 5)), netz = teil('SBKIM-Netz (Mycel)', ' Pinnwand Die Pinnwand'), wand = teil(' Pinnwand Die Pinnwand', 'Speicher & Löschen'), ki = teil('Optionale KI', 'SBKIM-Netz');
// Ausgeliefert (Android, Windows UND Webseite) wird immer der App-Bau: ohne modules/pinnwand-widget.js, mit Kimboard und mit der Texterkennung auf dem Gerät.
const bau = await lies('tools/native/prepare-web.mjs'), seiten = await lies('.github/workflows/pages.yml'), fenster = await lies('windows/tools/build-web.mjs');
ok('Alle drei Fassungen entstehen aus demselben Bau: Pinnwand „Kimboard“, Texterkennung auf dem Gerät', /html = html\.replace\(legacyPin, ''\)/.test(bau) && /<script src="native-ocr\.js">/.test(bau) && /npm run build:web\n\s*node tools\/native\/prepare-pages\.mjs/.test(seiten) && /tools\/native\/prepare-web\.mjs/.test(fenster) && !/native-ocr|kimboard/.test(await lies('tools/native/prepare-pages.mjs')));
const zahl = Number(/const VORGEWAEHLT = (\d+);/.exec(brett)[1]), ab = brett.indexOf('RELAY_POOL = ['), relais = [...brett.slice(ab, brett.indexOf('];', ab)).matchAll(/'wss:\/\/([a-z0-9.-]+)'/g)].map((m) => m[1]).slice(0, zahl);
const genannt = [...wand.slice(wand.indexOf('Lesen:'), wand.indexOf('Schreiben:')).matchAll(/\b(?:relay\.[a-z-]+\.[a-z]+|nos\.lol)\b/g)].map((m) => m[0]);
ok('Impressum, Pinnwand: genau die Relais, die sich beim Öffnen verbinden', zahl === 6 && /sechs Relais/.test(wand) && /RELAY_POOL\.slice\(0, VORGEWAEHLT\)/.test(brett) && /activeRelays\.forEach\(connect\)/.test(brett) && relais.join() === genannt.join(), genannt.join() + ' statt ' + relais.join());
const eigene = [.../EIGENE_RELAIS = \[([^\]]*)\]/.exec(brett)[1].matchAll(/wss:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]), vorHerausgeber = wand.slice(0, wand.indexOf('betreibt der Herausgeber'));
ok('Impressum, Pinnwand: fremde Relais sind als fremd genannt und sehen die IP-Adresse', relais.every((r) => vorHerausgeber.includes(r) === eigene.includes(r)) && /gehören fremden Betreibern\. Alle sechs sehen die IP-Adresse/.test(wand));
ok('Impressum, Pinnwand: geschrieben wird voreingestellt nur an das eigene Relais', /let heim = \{ url: HOME_RELAY, nurHeim: true \}/.test(brett) && /HOME_RELAY = 'wss:\/\/relay\.family-projekt\.de'/.test(brett) && /Zettel gehen voreingestellt nur an relay\.family-projekt\.de/.test(wand));
ok('Impressum, Netz: das voreingestellte Relais', /DEFAULT_RELAYS = \["wss:\/\/relay\.family-projekt\.de"\]/.test(await lies('modules/05b_nostr_relay.js')) && netz.includes('relay.family-projekt.de'));
ok('Impressum, Netz: Dateinamen und Betreffzeilen, fünf Treffer, 300 Zeichen – wie im Code', /RDV_QUERY_K_MAX = 5;/.test(rdv) && /RDV_QUERY_TEXT_MAX = 300;/.test(rdv) && /return \{label:r\.name, text:/.test(await lies('index.html')) && /Dateinamen und Betreffzeilen von Mails/.test(netz) && /bis zu fünf Treffer/.test(netz) && /höchstens 300 Zeichen/.test(netz));
ok('Die Antwort enthält nur Name, Trefferzahl und Prüfsumme, wie im Impressum', /var r = \{ label: String\(h\.label \|\| ""\), score: [^\n]*\n\s*if \([^\n]*\) r\.anchorId = h\.anchorId;\n\s*return r;/.test(rdv));
ok('Impressum: im öffentlichen Raum unverschlüsselt, das offene Brett auch', /Im öffentlichen Raum ist das alles unverschlüsselt/.test(netz) && /offene Brett ist unverschlüsselt und öffentlich lesbar/.test(wand));
ok('Texte an Mistral: „KI zu einer Datei“ läuft durch die Maske', /PBClaude\.verdecken\(\[q,t\.text\]\)/.test(await lies('index.html')) && /Texte gehen verdeckt hinaus/.test(ki) && /„KI zu einer Datei“/.test(ki));
ok('Fotos: Texterkennung beim Einlesen auf dem Gerät, Beschreibung nur mit Schalter an Mistral', /Texterkennung beim Einlesen: Sie läuft auf dem Gerät, in Android, Windows und im Browser/.test(ki) && /Nur wenn „Bessere Beschreibung per Mistral“ eingeschaltet ist, gehen Fotos an Mistral/.test(ki) && /window\.ocrImage = async function/.test(await lies('native/native-ocr.js')));
const fotoWeg = async (p) => /SbkimOcr/.test(await lies(p)) && /provider: ["']mistral["']/.test(await lies(p));
ok('Foto-Knopf in Pinnwand und Such-Tool: unverdeckt an Mistral', (await fotoWeg('apps/kimboard/index.html')) && (await fotoWeg('apps/kimseek/modules/22_such_widget.js')) && /Foto-Knopf in Pinnwand und Such-Tool: Das gewählte Foto oder PDF geht zum Lesen unverdeckt an Mistral/.test(ki));
// Der KI-Richter: gesperrt (assets/richter-sperre.js, ab 1.0.79) oder offen – die Seite muss sagen, was in DIESER Fassung gilt.
const sperre = (await da('assets/richter-sperre.js')) && /richter-sperre/.test(bau) && /assets\/richter-sperre\.js/.test(await lies('index.html'));
ok('KI-Richter: die Seite sagt, was in dieser Fassung gilt (' + (sperre ? 'gesperrt' : 'offen, unverdeckt') + ')', sperre ? /KI-Richter: [^.]*ist in dieser App gesperrt/.test(ki) && !/Der KI-Richter verdeckt nichts/.test(ki) : /Der KI-Richter verdeckt nichts/.test(ki) && /außer beim KI-Richter/.test(ki) && !/in dieser App gesperrt/.test(ki));
const namen = { claude: 'Claude', mistral: 'Mistral', openai: 'OpenAI', gemini: 'Gemini', openrouter: 'OpenRouter' }, keys = [.../KI_KEY_URLS = \{([^}]*)\}/.exec(await lies('modules/23_rendezvous_ui.js'))[1].matchAll(/^\s*(\w+):/gm)].map((m) => m[1]);
ok('KI-Richter: offen sind alle Anbieter genannt', sperre || (keys.length > 0 && keys.every((k) => namen[k] && ki.slice(ki.indexOf('KI-Richter verdeckt nichts')).includes(namen[k]))), keys.join());
const nummern = /function rufNummern/.test(await lies('index.html'));
ok('Ältere Antworthilfe: Telefonnummern ' + (nummern ? 'verdeckt' : 'oft lesbar, steht auf der Seite'), nummern !== /Telefonnummern ohne Ländervorwahl bleiben dort oft lesbar/.test(ki));
ok('Spracheingabe: Dienst des Geräts oder nur hier', /Spracheingabe: „Auf dem Gerät“ verarbeitet deine Stimme nur hier/.test(ki) && /können die Aufnahme über das Internet an ihren Anbieter schicken/.test(ki));
// Betreiber (Klaus' Entscheidung 23.12.2026): wortgleich zur Pinnwand; Speicherdauer beim eigenen Relais höchstens 7 Tage.
const glatt = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), kb = glatt(await lies('apps/kimboard/impressum.html')), seite = glatt(await lies('impressum.html'));
const angabe = (von, bis) => kb.slice(kb.indexOf(von), kb.indexOf(bis, kb.indexOf(von)) + bis.length), bloecke = [angabe('Angaben gemäß § 5', '(Anschrift wie oben).'), angabe('Verantwortlicher im Sinne', 'Deutschland —'), angabe('Deine Rechte:', 'Informationsfreiheit.')];
ok('Impressum: Name, Anschrift, Kontakt, Verantwortlicher und Rechte wortgleich zur Pinnwand', bloecke.every((b) => b.length > 60 && seite.includes(b)) && !/noch nicht hinterlegt/.test(seite), bloecke.filter((b) => !seite.includes(b)).join(' | '));
ok('Speicherdauer beim eigenen Relais: höchstens 7 Tage, bei Netz und Pinnwand', /hindurchgeht, höchstens 7 Tage/.test(netz) && /speichert Zettel höchstens 7 Tage\. Fremde Relais können sie dauerhaft behalten/.test(wand));
console.log(`Datenschutz-Seite: ${gut} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
