// Gegenprobe zum Schutz vor fremden Platzhaltern (maske-sicher.js): je Fall ein Eingriff in einer Wegwerf-Kopie (Quellen und www/), dann
// die Proben; die genannte Zeile muss ROT werden. Aufruf: node tools/gegenprobe-maske-sicher.mjs (gebautes www/, CB_CHROMIUM)
import { cp, readFile, writeFile, rm, mkdtemp, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
const H = ['assets/maske-sicher.js', 'www/assets/maske-sicher.js'], MAIL = ['native/native-mail-ai.js', 'www/native-mail-ai.js'], CL = ['assets/claude-direkt.js', 'www/assets/claude-direkt.js'];
const TR = ['native/native-mail-translation.js', 'www/native-mail-translation.js'], WS = ['assets/mail-workspace.js', 'www/assets/mail-workspace.js'], NODE = 'tools/test-maske-sicher.mjs', POST = 'tools/native/test-mail-ai.mjs', CLAUDE = 'tools/e2e-claude.mjs';
const ENT = [H, ".replace(/⟦/g, '(').replace(/⟧/g, ')')", ''], RIEGEL = [H, 'if (r.schonPseudonymisiert !== false)', 'if (false)'];
const ALT_CL = [CL, "=> B.sicher.sicherVerdecken({ maskieren: B.maske.maskieren, P, firmen: fs, text, profil: p2, map });", "=> { const r = B.maske.maskieren(P, fs.schuetzen(text), p2, map); return { text: fs.zurueck(ohneMarke(r.text)), map: r.map, leck: r.leck }; };"];
const ALT_MAIL = [MAIL, 'const roh = source(), src = { body: K.entschaerfen(roh.body), text: K.entschaerfen(roh.text) };', 'const roh = source(), src = roh;'];
const ALT_MAIL2 = [MAIL, 'K.sicherVerdecken({ maskieren: K.maskieren, P, firmen: fs, text, map, profil:', "((o) => { const x = K.maskieren(P, fs.schuetzen(text), o.profil, map); return { ...x, text: fs.zurueck(x.text).replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\\n?/, '') }; })({ profil:"];
const GLATT = [H, "return mitUrschrift(klammern(String(text ?? '')), map, (glatt, vorher) => {", 'return ((tu) => tu(ohneUnsichtbare(entschaerfen(text)), map))((glatt, vorher) => {'];
// Seit Familienakte 2.28.137 schützt die Maske selbst (glätten, fremde Platzhalter, Namensteile). Damit die Hülle allein geprüft wird, steht die Maske
// in diesen Fällen auf ihrem alten Stand (eigene Schalter der Quelle).
const MK = ['assets/maske/maske.js', 'www/assets/maske/maske.js'], MASKE_ALT = ['EBNEN_AUS', 'FREMD_AUS', 'LECK_TEILE_AUS'].map((n) => [MK, `const ${n} = () => `, `const ${n} = () => true || `]);
const ALTE_MASKE = new Set(['Besondere Leerzeichen bleiben', 'Besondere Bindestriche bleiben', 'Schreibhilfe mit Unsichtbarem', 'Gedankenstrich im Doppelnamen bleibt', 'Direkt mit Unsichtbarem', 'Nur das weiche Trennzeichen entfernt', 'Direkt mit besonderem Bindestrich', 'Alter Stand „KI beim Schreiben“ (Maske direkt)', 'Alter Stand „Direkt mit Claude“ (Maske direkt)', 'Alter Stand, Datei-Auszug', 'Nicht entschärft (nur der Riegel hält)', 'Alter Stand, Kopierweg']);
// 1.0.85: Seit 2.28.138 erkennt die Quelle auch Rufnummern, Namen in Dateinamen, zwei Namen je Zeile … selbst. Diese Fälle laufen darum mit der Maske im Stand
// 2.28.137 (ihre eigenen Schalter), sonst verdeckte sie, dass die Hülle undicht ist. KONTROLLE unten: ohne Eingriff ist die genannte Zeile dabei grün.
const STAND_137 = ['adelAlt', 'dateiNamenAlt', 'grossBlockAlt', 'langesWortAlt', 'maske13Aus', 'maske15Aus', 'maske16Aus', 'maske17Aus', 'maskeFehlerAlt', 'nachnameAlt', 'nameVorAnschriftAlt', 'ortAlt', 'ortVerdecktAlt', 'rollenAlt', 'rufAlt', 'rufDavorAlt', 'rufKlarAlt', 'strichListeAlt', 'tabPunktAlt', 'zweiNamenAlt'].map((n) => `globalThis.__${n} = true;`).join(' ') + '\n';
const MIT_137 = new Set(['Dateinamen im Kopierweg nicht geglättet', 'Name aus dem Dateinamen nicht gelernt', 'Dateinamen nicht geglättet', 'Dateiendung bleibt an der Nummer', 'Bindestrich im Dateinamen bleibt', 'Unklare Stelle im Dateinamen bleibt lesbar', 'Gruppe hinter der Diagnose verwirrt', 'Zwei Namen in einer Zeile nicht getrennt', 'Zweite Anrede trennt nicht', 'Hinter einem Datum mit Komma bleibt die Rufnummer', 'Halbe Rufnummer bleibt halb', 'Telefon mit Klammer bleibt', 'Überlanges Profil', 'Vorwort nach der Anrede']);
// Die Hausnummer mit Komma liest die Quelle inzwischen ohne Schalter selbst: hier die drei Stellen im alten Stand.
const KA = ['assets/maske/ki-auftrag.js', 'www/assets/maske/ki-auftrag.js'];
const OHNE_KOMMA = [[MK, String.raw`|,(?!\\d+[ \\t]*(?:€|Euro`, String.raw`|\uE009(?!\\d+[ \\t]*(?:€|Euro`], [MK, String.raw`|,(?!\d+[ \t]*(?:€|Euro`, String.raw`|\uE009(?!\d+[ \t]*(?:€|Euro`], [KA, String.raw`|,(?:\d+[ \t]*(?:€|Euro`, String.raw`|,\d|,(?:\d+[ \t]*(?:€|Euro`]];
const FAELLE = [
  ['Unsichtbares bleibt vor der Maske stehen', [[H, 'const glatt = ohneUnsichtbare,', 'const glatt = (t) => t,']], NODE, 'weiches Trennzeichen in Name und IBAN'],
  ['Schreibhilfe mit Unsichtbarem', [[H, 'const glatt = ohneUnsichtbare,', 'const glatt = (t) => t,']], POST, 'Soft hyphens: name and account'],
  ['Direkt mit Unsichtbarem', [[H, 'const glatt = ohneUnsichtbare,', 'const glatt = (t) => t,']], CLAUDE, 'Weiches Trennzeichen: Name und IBAN'],
  ['Besondere Leerzeichen bleiben', [[H, String.raw`.replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')`, '']], NODE, 'besonderes Leerzeichen'],
  ['Besondere Bindestriche bleiben', [[H, String.raw`[\u2010-\u2012\u2212\uFE58\uFE63\uFF0D]|`, '']], NODE, 'besonderer Bindestrich'],
  ['Gedankenstrich im Doppelnamen bleibt', [[H, String.raw`|(?<=[\p{L}\p{N}])[\u2013-\u2015](?=[\p{L}\p{N}])`, '']], NODE, 'besonderer Bindestrich U+2013'],
  ['Zerlegte Umlaute bleiben zerlegt', [[H, ".normalize('NFC')", '']], NODE, 'zerlegte Umlaute'],
  ['Direkt mit besonderem Bindestrich', [[H, String.raw`[\u2010-\u2012\u2212\uFE58\uFE63\uFF0D]|`, '']], CLAUDE, 'Geschützte Leerzeichen'],
  ['Nur das weiche Trennzeichen entfernt', [[H, String.raw`\u200B-\u200F`, '']], NODE, 'Nullbreite'],
  ['index.html mit anderer Regel', [[H, String.raw`\u034F`, '']], NODE, 'Wächter: index.html'],
  ['Schreibhilfe prüft nur den rohen Text', [[MAIL, '[source().text, K.entschaerfen(source().text)]', '[source().text]']], POST, 'Soft hyphens: a hidden instruction'],
  ['Übersetzung mit Unsichtbarem', [[TR, 'window.mitUrschrift?window.mitUrschrift(fullText(),{},verdecke):verdecke(body,{})', 'verdecke(fullText(),{})']], 'tools/native/test-mail-translation.mjs', 'Soft hyphens: the account number'],
  ['Übersetzung prüft nur den rohen Text', [[TR, 'if(!findings.length)findings=KiReinigung.textPruefen(klar(fullText()));', '']], 'tools/native/test-mail-translation.mjs', 'Soft hyphens: a hidden instruction'],
  ['Älteres Postfach mit Unsichtbarem', [[WS, 'mitUrschrift(voll,{},verdecke)', 'verdecke(voll,{})']], 'tools/e2e-mail-workspace.mjs', 'Weiches Trennzeichen: die Kontonummer'],
  ['Direkt prüft nur den rohen Text', [[CL, 'window.ohneUnsichtbare ? window.ohneUnsichtbare(text) : text;', 'text;']], CLAUDE, 'Weiches Trennzeichen: die versteckte Anweisung'],
  ['Suchmeldung nennt den Namen', [[CL, 'Zu dieser Suche steht', 'Zu „${kurz(frage, 80)}“ steht']], CLAUDE, 'Suche ohne Treffer'],
  ['Klartext aus „ohne Maske“ geht noch einmal mit', [[CL, 'if (!offen && Z.g.vorOffen)', 'if (false)']], CLAUDE, 'der nächste Auftrag schickt den Klartext'],
  ['Nach „ohne Maske“ alles vergessen', [[CL, 'verlauf: Z.g.vorOffen, vorOffen', 'verlauf: [], vorOffen']], CLAUDE, 'das Gespräch davor'],
  ['Sammlung wird vor der Frage nicht befragt', [[CL, 'if (!offen) tor.lernen(stellenZu(text), true);', '']], CLAUDE, 'Name ohne Anrede in der Frage'],
  ['Stücke einer Runde lernen nicht voneinander', [[CL, 'if (!offen) tor.lernen(stellenZu(text), true);', ''], [CL, 'offen ? lesen : mitLernen(lesen, tor)', 'lesen']], CLAUDE, 'Dateiname und Lage'],
  ['Kopierweg: die Datei verrät den Namen nicht', [[CL, "stuecke.push(st); tor.lernen(st.titel + '\\n' + st.text);", 'stuecke.push(st);']], CLAUDE, 'Kopierweg: ein Name ohne Anrede'],
  ['Rückweg kennt den Wunsch nicht', [[MAIL, "m.wunsch ? m.text + '\\n' + m.wunsch : m.text", 'm.text']], POST, 'Draft: a link from the wish'],
  ['Wunsch geht wieder unverdeckt hinaus', [[MAIL, "(wunsch || '')", 'ask.value.trim().slice(0, 600)']], POST, 'Draft: the intercepted request'],
  ['Wunsch mit eigener Zuordnung', [[MAIL, 'verdecke(wunschRoh, r.map)', 'verdecke(wunschRoh, {})']], POST, 'Draft: '],
  ['Leckprüfung nur über den Wunsch', [[MAIL, "K.glatt(r.text + '\\n' + w.text)", 'K.glatt(w.text)']], POST, 'Draft: a name that only the wish'],
  ['Alter Stand „KI beim Schreiben“ (Maske direkt)', [ALT_MAIL, ALT_MAIL2], POST, 'three foreign placeholders: the intercepted request'],
  ['Alter Stand „Direkt mit Claude“ (Maske direkt)', [ALT_CL], CLAUDE, 'Fremde Platzhalter in der Frage'],
  ['Alter Stand, Datei-Auszug', [ALT_CL], CLAUDE, 'Fremde Platzhalter in einer Datei'],
  ['Schreibhilfe: Firma bleibt auch hinter „Herr“ lesbar', [[MAIL, "K.stellenOhnePersonen(src.text + '\\n' + wunsch, ", '((x) => x)(']], POST, 'Company "Otto GmbH"'],
  ['Alter Stand, Kopierweg', [ALT_CL], CLAUDE, 'Kopierweg: fremde Kopfzeile'],
  ['Nicht entschärft (nur der Riegel hält)', [ENT], NODE, 'drei fremde Platzhalter'],
  ['Text und Zuordnung geglättet (alter Stand)', [GLATT], NODE, 'Rückweg: besondere Striche'],
  ['Schreibhilfe gibt den Entwurf geglättet zurück', [GLATT], POST, 'Way back: an unchanged answer'],
  ['Übersetzung geglättet', [[TR, 'window.mitUrschrift?window.mitUrschrift(fullText(),{},verdecke):verdecke(body,{})', 'verdecke(body,{})']], 'tools/native/test-mail-translation.mjs', 'Way back: both spellings'],
  ['Älteres Postfach geglättet', [[WS, 'window.mitUrschrift?mitUrschrift(voll,{},verdecke):', '']], 'tools/e2e-mail-workspace.mjs', 'Rückweg: die Telefonnummer'],
  ['Zweite Schreibweise bekommt den ersten Platzhalter', [[H, "else { k = `⟦${typ}-${nummer(typ)}⟧`; map[k] = o; }", '']], NODE, 'dieselbe Angabe in zwei Schreibweisen'],
  ['Frühere Zuordnung bleibt schief', [[H, '[k, glatt(w)]', '[k, w]']], NODE, 'Zuordnung geht im nächsten Text weiter'],
  ['Lage bei zerlegten Umlauten falsch', [[H, 'ab += st.length;', 'ab += n.length;']], NODE, 'Rückweg: zerlegte Umlaute'],
  ['mitUrschrift in index.html weicht ab', [[['index.html', 'www/index.html'], 'nummer(typ)}⟧`; map[k] = o;', 'nummer(typ)}⟧`; map[k] =  o;']], NODE, 'Wächter: mitUrschrift'],
  ['Teile gelten nicht für den Wunsch', [[MAIL, 'zusatz: [...phones, ...teile]', 'zusatz: phones']], POST, 'Double name only in the wish'],
  ['Gelerntes gilt nicht für den nächsten Text', [[CL, 'if (!p2.zusatz.includes(x)) { p2.zusatz.push(x); wissen.zusatz.push(x); }', '']], CLAUDE, 'Name ohne Anrede in der Frage'],
  ['Unsichtbares klebt zwei Namen zusammen', [[H, "? ' ' : ''", "? '' : ''"]], NODE, 'Nur Unsichtbares zwischen zwei Namen'],
  ['Zuordnung verliert Unsichtbares', [[H, "roh.slice(ort[a], ort[b - 1] + 1)", 'rein.slice(a, b)']], NODE, 'Rückweg byte-gleich'],
  ['Unsichtbares geht an die KI', [[H, 'aus += rein.slice(lage[p], lage[e]); p = e;', 'aus += original(lage[p], lage[e]); p = e;']], NODE, 'Unsichtbares im übrigen Text'],
  ['Straßen bleiben lesbar (Maske der Quelle)', [[MK, 'for (const v of strassenSuchen(text))', 'for (const v of [])']], NODE, 'Straßen mit eigenem Straßenwort sind verdeckt'],
  ['Nachname in GROSS bleibt', [[H, '...grossNamen(text, profil.nieVerdecken)', '']], NODE, 'Nachnamen in GROSS'],
  ['Jedes große Wort ist ein Name', [[H, '!KEIN_GROSSNAME.test(w) && ', '']], NODE, 'Großgeschriebenes, das kein Name'],
  ['Hausnummer mit Komma bleibt', [[H, '? z : KOMMA)', '? z : z)'], ...OHNE_KOMMA], NODE, 'Hausnummer mit Komma'],
  ['Dateinamen im Kopierweg nicht geglättet', [[H, 'const datei = firmen ?', 'const datei = false ?']], CLAUDE, 'Dateiname in frischer Sammlung'],
  ['Name aus dem Dateinamen nicht gelernt', [[CL, "const w = wert.replace(/_/g, ' ');", 'const w = wert;']], CLAUDE, 'KI zu einer Datei: ein Name, den erst'],
  ['Dateinamen nicht geglättet', [[H, 'const datei = firmen ?', 'const datei = false ?']], NODE, 'Dateinamen: Name, Telefon'],
  ['Dateiendung bleibt an der Nummer', [[H, "wort.replace(PUNKT_ENDUNG, '\\n')", 'wort']], NODE, 'Dateinamen: Name, Telefon'],
  ['Bindestrich im Dateinamen bleibt', [[H, "(z === '-' ? ' ' : z)", '(z)']], NODE, 'Dateinamen: Name, Telefon'],
  ['Datum im Dateinamen zerlegt', [[H, "(z) => z.replace(/_/g, '-')).replace(/_/g, ' ')", "(z) => z).replace(/_/g, ' ')"]], NODE, 'Dateinamen: Datum, Zähler'],
  ['Firma im Dateinamen verdeckt', [[H, 'P, firmen.schuetzen(x), profil, {})', "P, x, { ...profil, personen: ['Stadtwerke Beispielstadt'], nieVerdecken: [] }, {})"]], NODE, 'Dateinamen: Datum, Zähler'],
  ['Name aus dem Dateinamen gilt nicht im Text', [[H, 'if (datei.length) profil =', 'if (false) profil =']], NODE, 'Dateinamen: der Name daraus'],
  ['Mailadresse mit Unterstrich zerlegt', [[H, "if (/@|:\\/\\/|^www\\./i.test(w) || !(", 'if (!(']], NODE, 'Dateinamen: eine Mailadresse'],
  ['Unklare Stelle im Dateinamen bleibt lesbar', [[H, "ganz = () => worte.map(({ ab, bis }) => ({ ab, bis, typ: 'NAME', klar: '' }))", 'ganz = () => []']], NODE, 'Dateinamen: lässt sich'],
  ['Gruppe hinter der Diagnose verwirrt', [[H, 'if (icd) teil =', 'if (false) teil =']], NODE, 'Dateinamen: hinter einer Diagnose'],
  ['Zwei Namen in einer Zeile nicht getrennt', [[H, 'if (firmen) datei.push(...spaltenStellen', 'if (false) datei.push(...spaltenStellen']], NODE, 'Zwei Namen in einer Zeile: beide'],
  ['Zweite Anrede trennt nicht', [[H, '|(?<=\\p{Lu}[\\p{L}-]{0,40}\\p{Ll})[ \\t]+(?=(?:Herrn?|Frau|Familie)[ \\t]+(?:Dr\\.[ \\t]+|Prof\\.[ \\t]+)*\\p{Lu})', '']], NODE, 'Zwei Namen in einer Zeile: beide'],
  ['Nachbarzelle ohne bekannten Vornamen bleibt', [[H, 'if (trifft(z) || !klarZeilen', 'if (true || !klarZeilen']], NODE, 'Zwei Namen in einer Zeile: beide'],
  ['Jede Nachbarzelle ist ein Name', [[H, 'if (!KEINE_PERSON.test(klar)) ', '']], NODE, 'Neben einem Namen bleiben'],
  ['Rufnummer am Satzende bleibt', [[H, "typeof fertig === 'string' ? restNummern(fertig).reverse() : []", '[]']], NODE, 'Rufnummer am Satzende'],
  ['Hinter einem Datum mit Komma bleibt die Rufnummer', [[H, String.raw`&& !/(?<!\d)\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?[.,:/-]?$/.test(text.slice(Math.max(0, m.index - 12), m.index))`, '']], NODE, 'Rufnummer am Satzende'],
  ['Halbe Rufnummer bleibt halb', [[H, 'halb.add(k); return ganz;', 'return z;']], NODE, 'Halb verdeckte Rufnummer'],
  ['Letzte Zweiergruppe vor dem Punkt bleibt', [[H, "!(alles[ab + z.length] === '.' && zahl(ganz) <= 13)", 'true']], NODE, 'Rufnummer am Satzende'],
  ['Zwei Rufnummern werden nicht getrennt', [[H, "if (n >= 9 && /^(?:\\+|0\\d\\d)/.test(g[0]))", 'if (false)']], NODE, 'Zwei Rufnummern'],
  ['Zahl hinter Ziffer und Strich gilt als Rufnummer', [[H, String.raw`if (/\d[.,:/-]$/.test(`, 'if (false && /x/.test(']], NODE, 'Datum, Uhrzeit und Rechnungszahl'],
  ['Älteres Postfach ohne Rufnummern', [[WS, '...(window.rufNummern?.(klar(voll))||[]),', '']], 'tools/e2e-mail-workspace.mjs', 'Rufnummer ohne Ländervorwahl'],
  ['Übersetzung ohne Rufnummern', [[TR, '...(window.rufNummern?.(body)||[]),', '']], 'tools/native/test-mail-translation.mjs', 'A phone number written in one piece'],
  ['restNummern in index.html weicht ab', [[['index.html', 'www/index.html'], 'if (n >= 9 && n <= 15) aus.push', 'if (n >= 9 && n <= 14) aus.push']], NODE, 'Wächter: restNummern'],
  ['Telefon mit Klammer bleibt', [[H, '[...datei, ...telefonStellen(text)]', '[...datei]']], NODE, 'Telefonnummern mit Klammer'],
  ['Telefon ohne Ziffernzahl', [[H, 'n >= 7 && n <= 15', 'n >= 3']], NODE, 'Beträge, Jahre'],
  ['Fehlertext der Maske sichtbar', [[H, "catch { return { text: '', map: o.map || {}, leck: FEHLER", "catch (e) { return { text: '', map: o.map || {}, leck: String(e)"]], NODE, 'Wirft die Maske'],
  ['Überlanges Profil', [[H, '.filter((x) => x.length <= 300)', '']], NODE, 'Überlanger Eintrag'],
  ['Lange Ketten laufen fest', [[H, 'ganz.slice(Math.max(0, ab - 12), ab)', 'ganz.slice(0, ab)'], [H, ']+/gu;', ']/gu;']], NODE, 'Lange Ketten'],
  // Fund Private Akte über HS5, 23.12.2026: Personentabellen, Nachname mit Vorwort, Suche mit Zusammenhang
  ['Tabellen nicht erkannt', [[H, ', ...tabellenStellen(text, sub, firmen.zurueck)', '']], NODE, 'Personentabelle mit „ · “'],
  ['Geburtstag nur aus der Maske', [[H, "if (voll <= jahr - 3 ||", 'if (false && voll ||']], NODE, 'Personentabelle mit „ · “'],
  ['Jedes Datum neben einem Namen', [[H, 'voll <= jahr - 3', 'voll <= jahr']], NODE, 'Ein frisches Datum'],
  ['Vorwort nach der Anrede', [[H, ', ...adelStellen(text)', '']], NODE, 'Nachname mit Vorwort nach der Anrede'],
  ['Vorwort nach dem Vornamen', [[H, 'KEIN_ADEL.test(wort) || !neu[k] ? z', 'true ? z']], NODE, 'Vorname verdeckt, Nachname mit Vorwort'],
  ['Sparkasse gilt als Nachname', [[H, 'KEIN_ADEL.test(wort) || !neu[k] ? z', '!neu[k] ? z']], NODE, 'von der Sparkasse'],
  ['Geburtstag nur in einer Schreibweise', [[H, '[...new Set([x.wert, ', '[x.wert] || [...new Set([x.wert, ']], NODE, 'Gelernter Geburtstag'],
  ['Gelerntes vor der Maske', [[H, ', ...adelStellen(text));', ', ...adelStellen(text), ...werteStellen(text, profil.werte));']], NODE, 'Ein gelernter Teilwert'],
  ['Suche ohne Zusammenhang', [[CL, 'st.zusammenhang = await zusammenhangVon(ganz[i]);', '']], CLAUDE, 'Suche: Name und Geburtstag'],
  ['Zusammenhang geht mit hinaus', [[CL, "[zeileVon(r), aus ? `auszug: ${aus}` : '']", "[zeileVon(r), aus ? `auszug: ${aus}` : '', String(r.ende || '')]"]], CLAUDE, 'nur an die Maske'],
  ['Gespräch vergisst', [[CL, 'profilBauen(B), wissenVon(g))', 'profilBauen(B))']], CLAUDE, 'Gedächtnis: ein Geburtstag'],
  ['Riegel weg', [RIEGEL], NODE, 'Riegel: meldet die Maske'],
  ['Profil nicht entschärft', [[H, '(l || []).map(entschaerfen)', '(l || [])']], NODE, 'Name mit fremden Zeichen im Adressfeld'],
  ['Neuer Weg an der Hülle vorbei', [ALT_CL], NODE, 'Wächter'],
];
const lauf = (cwd, probe) => new Promise((res) => execFile(process.execPath, [probe], { cwd, env: { ...process.env, PB_ROOT: cwd }, timeout: 170000, maxBuffer: 1 << 26 }, (e, so, se) => res(String(so) + String(se))));
let gefangen = 0, durch = 0, tot = 0;
const einer = async ([name, eingriffe, probe, zeile, kontrolle]) => {
  const k = await mkdtemp(join(tmpdir(), 'gp-maske-'));
  try {
    for (const d of ['assets', 'native', 'modules', 'tools', 'vendor', 'www', 'models', 'sbkim', 'index.html', 'package.json', 'pb-caption.js', 'sw.js']) await cp(d, join(k, d), { recursive: true });
    await symlink(join(process.cwd(), 'node_modules'), join(k, 'node_modules'));
    for (const [dateien, alt, neu] of [...eingriffe, ...(ALTE_MASKE.has(name) ? MASKE_ALT : [])]) for (const d of dateien) { const t = await readFile(join(k, d), 'utf8'); if (!t.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name + ' – ' + d); return; } await writeFile(join(k, d), t.replace(alt, () => neu)); }
    if (MIT_137.has(name)) for (const d of MK) await writeFile(join(k, d), STAND_137 + await readFile(join(k, d), 'utf8'));
    const aus = await lauf(k, probe), rot = aus.split('\n').some((z) => /ROT|AssertionError/.test(z) && z.includes(zeile));
    if (kontrolle) { const da = kontrolle.filter((x) => aus.split('\n').some((z) => /ROT|AssertionError/.test(z) && z.includes(x))), lief = /\d+ grün · \d+ ROT/.test(aus); if (lief && !da.length) { gefangen++; console.log('KONTROLLE GRÜN ' + name); } else { durch++; console.log('KONTROLLE ROT  ' + name + ' ' + (lief ? da.join(' | ') : 'lief nicht zu Ende')); } return; }
    if (rot) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 5).join('\n')); }
  } finally { await rm(k, { recursive: true, force: true }); }
};
for (const probe of [NODE, CLAUDE]) { const name = 'Maske im Stand 2.28.137, ohne Eingriff: ' + probe; MIT_137.add(name); FAELLE.push([name, [], probe, '', FAELLE.filter((f) => MIT_137.has(f[0]) && f[2] === probe).map((f) => f[3])]); }
const warte = FAELLE.filter(([n]) => !process.env.NUR_FALL || n.includes(process.env.NUR_FALL));
await Promise.all([1, 2, 3].map(async () => { while (warte.length) await einer(warte.shift()); })); // drei Kopien nebeneinander
console.log(`Gegenprobe Maske sicher: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
process.exit(durch || tot ? 1 : 0);
