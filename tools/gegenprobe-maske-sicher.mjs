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
const GLATT = [H, 'return mitUrschrift(klammern(String(text ?? \'\').replace(UNSICHTBAR, \'\')), map, (glatt, vorher) => {', 'return ((tu) => tu(ohneUnsichtbare(entschaerfen(text)), map))((glatt, vorher) => {'];
const FAELLE = [
  ['Unsichtbares bleibt vor der Maske stehen', [[H, "mitUrschrift(klammern(String(text ?? '').replace(UNSICHTBAR, '')), map", "mitUrschrift(klammern(String(text ?? '')), map"], [H, 'const glatt = ohneUnsichtbare,', 'const glatt = (t) => t,']], NODE, 'weiches Trennzeichen in Name und IBAN'],
  ['Schreibhilfe mit Unsichtbarem', [[H, "mitUrschrift(klammern(String(text ?? '').replace(UNSICHTBAR, '')), map", "mitUrschrift(klammern(String(text ?? '')), map"], [H, 'const glatt = ohneUnsichtbare,', 'const glatt = (t) => t,']], POST, 'Soft hyphens: name and account'],
  ['Direkt mit Unsichtbarem', [[H, "mitUrschrift(klammern(String(text ?? '').replace(UNSICHTBAR, '')), map", "mitUrschrift(klammern(String(text ?? '')), map"], [H, 'const glatt = ohneUnsichtbare,', 'const glatt = (t) => t,']], CLAUDE, 'Weiches Trennzeichen: Name und IBAN'],
  ['Besondere Leerzeichen bleiben', [[H, String.raw`.replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')`, '']], NODE, 'besonderes Leerzeichen'],
  ['Besondere Bindestriche bleiben', [[H, String.raw`[\u2010-\u2012\u2212\uFE58\uFE63\uFF0D]|`, '']], NODE, 'besonderer Bindestrich'],
  ['Gedankenstrich im Doppelnamen bleibt', [[H, String.raw`|(?<=[\p{L}\p{N}])[\u2013-\u2015](?=[\p{L}\p{N}])`, '']], NODE, 'besonderer Bindestrich U+2013'],
  ['Zerlegte Umlaute bleiben zerlegt', [[H, ".normalize('NFC')", '']], NODE, 'zerlegte Umlaute'],
  ['Schreibhilfe mit geschützten Leerzeichen', [[H, String.raw`.replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')`, '']], POST, 'No-break spaces'],
  ['Direkt mit besonderem Bindestrich', [[H, String.raw`[\u2010-\u2012\u2212\uFE58\uFE63\uFF0D]|`, '']], CLAUDE, 'Geschützte Leerzeichen'],
  ['Nur das weiche Trennzeichen entfernt', [[H, String.raw`\u200B-\u200F`, '']], NODE, 'Nullbreite'],
  ['index.html mit anderer Regel', [[H, String.raw`\u034F`, '']], NODE, 'Wächter: index.html'],
  ['Schreibhilfe prüft nur den rohen Text', [[MAIL, '[source().text, K.entschaerfen(source().text)]', '[source().text]']], POST, 'Soft hyphens: a hidden instruction'],
  ['Übersetzung mit Unsichtbarem', [[TR, 'window.mitUrschrift?window.mitUrschrift(window.ohneUnsichtbares(fullText()),{},verdecke):verdecke(body,{})', 'verdecke(fullText(),{})']], 'tools/native/test-mail-translation.mjs', 'Soft hyphens: the account number'],
  ['Übersetzung prüft nur den rohen Text', [[TR, 'if(!findings.length)findings=KiReinigung.textPruefen(klar(fullText()));', '']], 'tools/native/test-mail-translation.mjs', 'Soft hyphens: a hidden instruction'],
  ['Älteres Postfach mit Unsichtbarem', [[WS, 'mitUrschrift(window.ohneUnsichtbares(voll),{},verdecke)', 'verdecke(voll,{})']], 'tools/e2e-mail-workspace.mjs', 'Weiches Trennzeichen: die Kontonummer'],
  ['Direkt prüft nur den rohen Text', [[CL, 'window.ohneUnsichtbare ? window.ohneUnsichtbare(text) : text;', 'text;']], CLAUDE, 'Weiches Trennzeichen: die versteckte Anweisung'],
  ['Suchmeldung nennt den Namen', [[CL, 'Zu dieser Suche steht', 'Zu „${kurz(frage, 80)}“ steht']], CLAUDE, 'Suche ohne Treffer'],
  ['Klartext aus „ohne Maske“ geht noch einmal mit', [[CL, 'if (!offen && Z.g.vorOffen)', 'if (false)']], CLAUDE, 'der nächste Auftrag schickt den Klartext'],
  ['Nach „ohne Maske“ alles vergessen', [[CL, 'verlauf: Z.g.vorOffen, vorOffen', 'verlauf: [], vorOffen']], CLAUDE, 'das Gespräch davor'],
  ['Sammlung wird vor der Frage nicht befragt', [[CL, 'if (!offen) tor.lernen(stellenZu(text));', '']], CLAUDE, 'Name ohne Anrede in der Frage'],
  ['Stücke einer Runde lernen nicht voneinander', [[CL, 'if (!offen) tor.lernen(stellenZu(text));', ''], [CL, 'offen ? lesen : mitLernen(lesen, tor)', 'lesen']], CLAUDE, 'Dateiname und Lage'],
  ['Kopierweg: die Datei verrät den Namen nicht', [[CL, "stuecke.push(st); tor.lernen(st.titel + '\\n' + st.text);", 'stuecke.push(st);']], CLAUDE, 'Kopierweg: ein Name ohne Anrede'],
  ['Rückweg kennt den Wunsch nicht', [[MAIL, "m.wunsch ? m.text + '\\n' + m.wunsch : m.text", 'm.text']], POST, 'Draft: a link from the wish'],
  ['Wunsch geht wieder unverdeckt hinaus', [[MAIL, "(wunsch || '')", 'ask.value.trim().slice(0, 600)']], POST, 'Draft: the intercepted request'],
  ['Wunsch mit eigener Zuordnung', [[MAIL, 'verdecke(wunschRoh, r.map)', 'verdecke(wunschRoh, {})']], POST, 'Draft: '],
  ['Leckprüfung nur über den Wunsch', [[MAIL, "K.glatt(r.text + '\\n' + w.text)", 'K.glatt(w.text)']], POST, 'Draft: a name that only the wish'],
  ['Alter Stand „KI beim Schreiben“ (Maske direkt)', [ALT_MAIL, ALT_MAIL2], POST, 'three foreign placeholders: the intercepted request'],
  ['Alter Stand „Direkt mit Claude“ (Maske direkt)', [ALT_CL], CLAUDE, 'Fremde Platzhalter in der Frage'],
  ['Alter Stand, Datei-Auszug', [ALT_CL], CLAUDE, 'Fremde Platzhalter in einer Datei'],
  ['Alter Stand, Kopierweg', [ALT_CL], CLAUDE, 'Kopierweg: fremde Kopfzeile'],
  ['Nicht entschärft (nur der Riegel hält)', [ENT], NODE, 'drei fremde Platzhalter'],
  ['Text und Zuordnung geglättet (alter Stand)', [GLATT], NODE, 'Rückweg: besondere Striche'],
  ['Schreibhilfe gibt den Entwurf geglättet zurück', [GLATT], POST, 'Way back: an unchanged answer'],
  ['Übersetzung geglättet', [[TR, 'window.mitUrschrift?window.mitUrschrift(window.ohneUnsichtbares(fullText()),{},verdecke):verdecke(body,{})', 'verdecke(body,{})']], 'tools/native/test-mail-translation.mjs', 'Way back: both spellings'],
  ['Älteres Postfach geglättet', [[WS, 'window.mitUrschrift?mitUrschrift(window.ohneUnsichtbares(voll),{},verdecke):', '']], 'tools/e2e-mail-workspace.mjs', 'Rückweg: die Telefonnummer'],
  ['Zweite Schreibweise bekommt den ersten Platzhalter', [[H, "else { k = `⟦${typ}-${nummer(typ)}⟧`; map[k] = o; }", '']], NODE, 'dieselbe Angabe in zwei Schreibweisen'],
  ['Frühere Zuordnung bleibt schief', [[H, '[k, glatt(w)]', '[k, w]']], NODE, 'Zuordnung geht im nächsten Text weiter'],
  ['Lage bei zerlegten Umlauten falsch', [[H, 'ab += st.length;', 'ab += n.length;']], NODE, 'Rückweg: zerlegte Umlaute'],
  ['mitUrschrift in index.html weicht ab', [[['index.html', 'www/index.html'], 'nummer(typ)}⟧`; map[k] = o;', 'nummer(typ)}⟧`; map[k] =  o;']], NODE, 'Wächter: mitUrschrift'],
  ['Straßen bleiben lesbar', [[H, 'const nummer = NUMMER_DANACH', 'continue; const nummer = NUMMER_DANACH']], NODE, 'Straßen mit eigenem Straßenwort sind verdeckt'],
  ['Straße ohne Vorsicht', [[H, "|| (!zusatz && ab === i)) continue;", ") continue;"]], NODE, 'Gewöhnliche Sätze'],
  ['Beträge als Hausnummer', [[H, ', LUECKE);', ", ' ');"]], NODE, 'Gewöhnliche Sätze'],
  ['Bremse zu schwach', [[H, 'n < 10 || (n < 14 &&', 'n < 25 || (n < 25 &&']], NODE, 'Viele Bindestriche: die Maske'],
  ['Bremse nicht zurückgenommen', [[H, 'bremsenZurueck(x).replace', 'x.replace']], NODE, 'Viele Bindestriche: Name'],
  ['Nachname in GROSS bleibt', [[H, '...grossNamen(text, profil.nieVerdecken)', '']], NODE, 'Nachnamen in GROSS'],
  ['Jedes große Wort ist ein Name', [[H, '!KEIN_GROSSNAME.test(w) && ', '']], NODE, 'Großgeschriebenes, das kein Name'],
  ['Hausnummer mit Komma bleibt', [[H, '? z : KOMMA)', '? z : z)']], NODE, 'Hausnummer mit Komma'],
  ['Dateinamen im Kopierweg nicht geglättet', [[H, 'const datei = firmen ?', 'const datei = false ?']], CLAUDE, 'Dateiname in frischer Sammlung'],
  ['Name aus dem Dateinamen nicht gelernt', [[CL, "const w = wert.replace(/_/g, ' ');", 'const w = wert;']], CLAUDE, 'KI zu einer Datei: der Name'],
  ['Fehlertext der Maske sichtbar', [[H, "catch { return { text: '', map: o.map || {}, leck: FEHLER", "catch (e) { return { text: '', map: o.map || {}, leck: String(e)"]], NODE, 'Wirft die Maske'],
  ['Überlanges Profil', [[H, '.filter((x) => x.length <= 300)', '']], NODE, 'Überlanger Eintrag'],
  ['Zwei große Wörter im Dateinamen gelten als Name', [[H, 'if (!unsicher || spalten) aus.push', 'aus.push']], NODE, 'Dateinamen: Datum, Zähler'],
  ['Vorname im Dateinamen zählt nicht', [[H, "if (!VORNAMEN.has(m[0].toLocaleLowerCase('de')))", 'if (true)']], NODE, 'Dateinamen: Name, Telefon'],
  ['Dateinamen nicht geglättet', [[H, 'const datei = firmen ?', 'const datei = false ?']], NODE, 'Dateinamen: Name, Telefon'],
  // restNummern fängt die Nummer seit 23.12.2026 zusätzlich; damit die Endung allein geprüft wird, steht es hier aus.
  ['Dateiendung bleibt an der Nummer', [[H, "wort.replace(PUNKT_ENDUNG, '\\n')", 'wort'], [H, "typeof fertig === 'string' ? restNummern(fertig).reverse() : []", '[]']], NODE, 'Dateinamen: Name, Telefon'],
  ['Bindestrich im Dateinamen bleibt', [[H, "(z === '-' ? ' ' : z)", '(z)']], NODE, 'Dateinamen: Name, Telefon'],
  // Datum im Dateinamen: die Maske dieser Fassung hält „Konto_2026_12_23“ auch zerlegt nicht für eine Nummer, ein Eingriff bliebe ohne Wirkung (Fall steht in 1.0.79).
  ['Firma im Dateinamen verdeckt', [[H, 'P, firmen.schuetzen(x), profil, {})', "P, x, { ...profil, personen: ['Stadtwerke Beispielstadt'], nieVerdecken: [] }, {})"]], NODE, 'Dateinamen: Datum, Zähler'],
  ['Name aus dem Dateinamen gilt nicht im Text', [[H, 'if (datei.length) profil =', 'if (false) profil =']], NODE, 'Dateinamen: der Name daraus'],
  ['Mailadresse mit Unterstrich zerlegt', [[H, "if (/@|:\\/\\/|^www\\./i.test(w) || !(", 'if (!(']], NODE, 'Dateinamen: eine Mailadresse'],
  ['Unklare Stelle im Dateinamen bleibt lesbar', [[H, "ganz = () => worte.map(({ ab, bis }) => ({ ab, bis, typ: 'NAME', klar: '' }))", 'ganz = () => []']], NODE, 'Dateinamen: lässt sich'],
  ['Gruppe hinter der Diagnose verwirrt', [[H, 'if (icd) teil =', 'if (false) teil =']], NODE, 'Dateinamen: hinter einer Diagnose'],
  // „Zweite Anrede“ und „Nachbarzelle ohne Vornamen“ stehen nur in der Gegenprobe von 1.0.79: die Maske dieser Fassung erkennt beides schon, ein Eingriff bliebe ohne Wirkung.
  ['Zwei Namen in einer Zeile nicht getrennt', [[H, 'if (firmen) datei.push(...spaltenStellen', 'if (false) datei.push(...spaltenStellen']], NODE, 'Zwei Namen in einer Zeile: beide'],
  ['Jede Nachbarzelle ist ein Name', [[H, 'if (!KEINE_PERSON.test(klar)) ', '']], NODE, 'Neben einem Namen bleiben'],
  ['Rufnummer am Satzende bleibt', [[H, "typeof fertig === 'string' ? restNummern(fertig).reverse() : []", '[]']], NODE, 'Rufnummer am Satzende'],
  ['Hinter einem Datum mit Komma bleibt die Rufnummer', [[H, String.raw`&& !/(?<!\d)\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?[.,:/-]?$/.test(text.slice(Math.max(0, m.index - 12), m.index))`, '']], NODE, 'Rufnummer am Satzende'],
  ['Halbe Rufnummer bleibt halb', [[H, 'halb.add(k); return ganz;', 'return z;']], NODE, 'Halb verdeckte Rufnummer'],
  ['Letzte Zweiergruppe vor dem Punkt bleibt', [[H, "!(alles[ab + z.length] === '.' && zahl(ganz) <= 13)", 'true']], NODE, 'Rufnummer am Satzende'],
  ['Zwei Rufnummern werden nicht getrennt', [[H, "if (n >= 9 && /^(?:\\+|0\\d\\d)/.test(g[0]))", 'if (false)']], NODE, 'Zwei Rufnummern'],
  ['Zahl hinter Ziffer und Strich gilt als Rufnummer', [[H, String.raw`if (/\d[.,:/-]$/.test(`, 'if (false && /x/.test(']], NODE, 'Datum, Uhrzeit, Rechnungs-'],
  ['Telefon mit Klammer bleibt', [[H, ', ...telefonStellen(text)]', ']']], NODE, 'Telefonnummern mit Klammer'],
  ['Telefon ohne Ziffernzahl', [[H, 'n >= 7 && n <= 15', 'n >= 3']], NODE, 'Beträge, Jahre'],
  ['Riegel weg', [RIEGEL], NODE, 'Riegel: meldet die Maske'],
  ['Alte Form [[NAME_1]] nicht entschärft', [[H, "'($1)'", "'[[$1]]'"], [H, 'const datei = firmen ?', 'const datei = false ?']], NODE, 'alte Form'],
  ['Profil nicht entschärft', [[H, '(l || []).map(entschaerfen)', '(l || [])']], NODE, 'Name mit fremden Zeichen im Adressfeld'],
  ['Neuer Weg an der Hülle vorbei', [ALT_CL], NODE, 'Wächter'],
];
const lauf = (cwd, probe) => new Promise((res) => execFile(process.execPath, [probe], { cwd, env: { ...process.env, PB_ROOT: cwd }, timeout: 170000, maxBuffer: 1 << 26 }, (e, so, se) => res(String(so) + String(se))));
let gefangen = 0, durch = 0, tot = 0;
const einer = async ([name, eingriffe, probe, zeile]) => {
  const k = await mkdtemp(join(tmpdir(), 'gp-maske-'));
  try {
    for (const d of ['assets', 'native', 'modules', 'tools', 'vendor', 'www', 'models', 'sbkim', 'index.html', 'package.json', 'pb-caption.js', 'sw.js']) await cp(d, join(k, d), { recursive: true });
    await symlink(join(process.cwd(), 'node_modules'), join(k, 'node_modules'));
    for (const [dateien, alt, neu] of eingriffe) for (const d of dateien) { const t = await readFile(join(k, d), 'utf8'); if (!t.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name + ' – ' + d); return; } await writeFile(join(k, d), t.replace(alt, () => neu)); }
    const aus = await lauf(k, probe), rot = aus.split('\n').some((z) => /ROT|AssertionError/.test(z) && z.includes(zeile));
    if (rot) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 5).join('\n')); }
  } finally { await rm(k, { recursive: true, force: true }); }
};
const warte = FAELLE.filter(([n]) => !process.env.NUR_FALL || n.includes(process.env.NUR_FALL));
await Promise.all([1, 2, 3].map(async () => { while (warte.length) await einer(warte.shift()); })); // drei Kopien nebeneinander
console.log(`Gegenprobe Maske sicher: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
process.exit(durch || tot ? 1 : 0);
