// Sichere Hülle um die Maske (Datenschutz-Befund über HS5, 22.12.2026). maskieren() aus assets/maske/ (gepinnt, Quelle Familienakte
// lib/maske.ts, nie von Hand ändern) hält einen Text für „schon pseudonymisiert“, sobald er mit ⟦PSEUDONYMISIERT… beginnt oder drei
// Platzhalter ⟦WORT-n⟧ enthält – und gibt ihn dann unverändert und ohne Leck zurück. Stehen solche Zeichen in einer fremden Mail oder
// Datei, gingen Namen und IBAN im Klartext an die KI. Private Brain reicht der Maske immer nur Klartext; darum gilt hier:
//   1. fremde Platzhalterzeichen werden vor der Maske entschärft (auch einzelne ⟧, hinter denen die Leckprüfung nichts mehr sieht),
//   0. unsichtbare Zeichen (weiches Trennzeichen, Nullbreite, Wortverbinder, BOM, Schreibrichtung …) kommen vorher heraus: „Brink[AD]hoff“
//      zerfiel sonst, und der Name samt halber IBAN blieb ohne Leck lesbar (22.12.2026),
//   2. meldet die Maske trotzdem „schon pseudonymisiert“, wird angehalten: kein Text, ein Leck (Riegel, falls 1 einmal nicht reicht).
// Alle KI-Wege dieser App rufen maskieren() nur hierüber auf (Wächter: tools/test-maske-sicher.mjs). Rein: kein DOM, kein Netz.
import { listeMitTrenner } from './maske/maske.js';
export const GESTOPPT = 'Platzhalterzeichen ⟦…⟧ im Text', FEHLER = 'Verdecken nicht möglich';

/** Unsichtbare Zeichen entfernen. Dieselbe Regel steht als ohneUnsichtbare() in index.html (für die Fenster ohne diese Hülle; Wächter vergleicht). */
export const UNSICHTBAR = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF9-\uFFFB\u{E0000}-\u{E007F}]+/gu;
/** Steht nur Unsichtbares zwischen zwei großgeschriebenen Wörtern („Mara[ZWSP]Testfeld“), trennt es sie: Leerzeichen statt Zusammenkleben – sonst
 *  erkannte die Maske beide Namen nicht mehr (22.12.2026). Im Wort („Brink[AD]hoff“) verschwindet es.
 *  Ein Durchgang mit EINER Zeichenklasse und kurzem Blick daneben: ein Rückblick im Ausdruck lief bei 20000 Zeichen acht Sekunden (Hinweis FA). */
export const ohneUnsichtbares = (text) => String(text ?? '').replace(UNSICHTBAR, (z, ab, ganz) => /\p{L}\p{M}*\p{Ll}\p{M}*$/u.test(ganz.slice(Math.max(0, ab - 12), ab)) && /^\p{Lu}\p{M}*\p{Ll}/u.test(ganz.slice(ab + z.length, ab + z.length + 12)) ? ' ' : '');
/** Dazu: geschützte und schmale Leerzeichen → Leerzeichen, besondere Bindestriche → „-“ (Gedankenstrich nur zwischen Buchstaben/Ziffern),
 *  zerlegte Umlaute zusammensetzen. Sonst blieben Telefon, IBAN („DE02&nbsp;1203 …“) und Doppelnamen ohne Leck lesbar (Fund Datei-Organizer). */
export const ohneUnsichtbare = (text) => ohneUnsichtbares(text).replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ').replace(/[\u2028\u2029\u0085]/g, '\n')
  .replace(/[\u2010-\u2012\u2212\uFE58\uFE63\uFF0D]|(?<=[\p{L}\p{N}])[\u2013-\u2015](?=[\p{L}\p{N}])/gu, '-').normalize('NFC');

/**
 * Geglättet wird nur zum Erkennen (Präzisierung HS-WPP über HS5, 22.12.2026): Text und Zuordnung behalten die besonderen Striche und
 * Leerzeichen des Originals, sonst veränderte der Rückweg Entwürfe und Dokumente. tu(glatterText, glatteZuordnung) verdeckt und gibt
 * { text, map, … } zurück; hier kommt das Original wieder an seine Stelle. roh: der Text ohne fremde ⟦⟧. Unsichtbares
 * bleibt in der Zuordnung (nur auf dem Gerät), aus dem Text an die KI kommt es heraus: darin ließen sich Anweisungen verstecken. Lässt sich das Ergebnis nicht Zeichen für Zeichen zuordnen, gilt die geglättete Fassung. Gleiche Funktion in index.html (Wächter vergleicht).
 */
export function mitUrschrift(roh, karte, tu) {
  const glatt = ohneUnsichtbare, vorher = Object.fromEntries(Object.entries(karte).map(([k, w]) => [k, glatt(w)])), text = glatt(roh);
  const r = tu(text, vorher);
  if (r.gestoppt || (text === roh && Object.keys(karte).every((k) => karte[k] === vorher[k]))) return r;
  // rein: ohne Unsichtbares, so geht der übrige Text hinaus. ort: Lage jedes Zeichens von rein im Original, damit die Zuordnung auch Unsichtbares behält.
  const rein = ohneUnsichtbares(roh), ort = []; let o = 0, luecke = -1;
  for (const c of roh) {
    if (!ohneUnsichtbares(c)) { if (luecke < 0) luecke = o; } else {
      if (luecke >= 0 && c !== ' ' && rein[ort.length] === ' ') ort.push(luecke);
      luecke = -1; for (let i = 0; i < c.length; i++) ort.push(o + i);
    }
    o += c.length;
  }
  const original = (a, b) => (b > a ? roh.slice(ort[a], ort[b - 1] + 1) : '');
  // Lage jedes geglätteten Zeichens in rein: alles 1:1, nur zerlegte Umlaute werden kürzer.
  const lage = []; let gebaut = '', ab = 0;
  for (const [st] of rein.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) { const n = st.normalize('NFC'); for (let i = 0; i < n.length; i++) lage.push(ab + (n.length === st.length ? i : 0)); gebaut += n; ab += st.length; }
  lage.push(rein.length);
  const map = { ...r.map, ...karte }, notfall = { ...r, map };
  if (gebaut.length !== text.length || ort.length !== rein.length) return notfall;
  // Ein Stück ab p wiederfinden; die Maske zieht nur Leerzeichen um Umlaute zusammen und schreibt Firmen wie in ihrer Liste.
  const ende = (s, p) => { for (const c of s.split('')) { while (p < text.length && text[p].toLowerCase() !== c.toLowerCase() && /\s/.test(text[p]) && !/\s/.test(c)) p++; if (p >= text.length || (text[p].toLowerCase() !== c.toLowerCase() && !(/\s/.test(c) && /\s/.test(text[p])))) return -1; p++; } return p; };
  const neu = new Set(Object.keys(r.map).filter((k) => !(k in karte))), nummer = (typ) => Math.max(0, ...Object.keys(map).map((k) => (k.startsWith('⟦' + typ + '-') ? parseInt(k.slice(typ.length + 2), 10) || 0 : 0))) + 1;
  let aus = '', p = 0, davor = '';
  for (const teil of r.text.split(/(⟦[A-Z][A-Z0-9_]*-\d+⟧)/)) {
    if (/^⟦/.test(teil) && teil in r.map) {
      const e = ende(r.map[teil], p); if (e < 0) return notfall;
      const o = original(lage[p], lage[e]); let k = teil;
      if (glatt(o) === r.map[teil]) { // dieselbe Angabe, andere Schreibweise: eigener Platzhalter, sonst käme beim Zurückführen die falsche
        const typ = teil.slice(1, teil.lastIndexOf('-')), gleich = Object.keys(map).find((x) => map[x] === o && !neu.has(x) && x.startsWith('⟦' + typ + '-'));
        if (gleich) k = gleich; else if (neu.has(teil)) { map[teil] = o; neu.delete(teil); } else { k = `⟦${typ}-${nummer(typ)}⟧`; map[k] = o; }
      }
      aus += k; p = e; davor = k; continue;
    }
    let rest = teil; const gruppe = /^⟦ICD-/.test(davor) && !text.startsWith(' [', p) && (rest.match(/^ \[[^\]\n]*\]/) || [''])[0]; if (gruppe) { aus += gruppe; rest = rest.slice(gruppe.length); }
    const e = ende(rest, p); if (e < 0) return notfall;
    aus += rein.slice(lage[p], lage[e]); p = e;
  }
  return p === text.length ? { ...r, text: aus, map } : notfall;
}

const klammern = (text) => text.replace(/\[\[([A-Z][A-Z0-9_]*_\d+)\]\]/g, '($1)').replace(/⟦/g, '(').replace(/⟧/g, ')');
/** Unsichtbares heraus, dann fremde Platzhalter lesbar machen: ⟦NAME-1⟧ → (NAME-1), alte Form [[NAME_1]] → (NAME_1). Zum Erkennen; der Text selbst geht roh in sicherVerdecken. */
export const entschaerfen = (text) => klammern(ohneUnsichtbare(text));

/**
 * Telefonnummern mit Klammer oder Schrägstrich ohne „Tel.“ davor – „+49 (0) 4321 987654“, „(04321) 987654“, „04321 / 98 76 54“ – kennt weder Modul 25
 * noch die Maske (Fund HS-WPP über HS5, 22.12.2026). Nur mit Vorwahl (+49, 0049, (0…), 0… /) und 7 bis 15 Ziffern; ein Muster ohne Verschachtelung.
 * Nie mitten in einer Ziffernfolge anfangen: „DE89 3704 0044 0532 …“ bleibt eine IBAN.
 */
export function telefonStellen(text) {
  return [...text.matchAll(/(?<![\p{L}\p{N}+]|\d[./-]|(?<=\d)(?<!\d{4}),)(?:\+[1-9]|\(0|(?<!\d )00[1-9]|0[1-9]\d{1,4} ?\/)[\d ()/-]{4,28}\d(?!\d|[.,]\d)/gu)]
    .filter((m) => { const n = m[0].replace(/\D/g, '').length; return n >= 7 && n <= 15 && /[(/]/.test(m[0]); }).map((m) => ({ ab: m.index, bis: m.index + m[0].length, typ: 'TELEFON' }));
}

/**
 * Rufnummern, die die Maske stehen ließ: am Satzende („0171 9876543.“, auch vor „.“ mit Anführungszeichen oder „..“), wenn direkt davor Komma, Strich, Datum oder
 * eine Zahl steht (Fund über HS5, 23.12.2026). Läuft NACH der Maske über ihr Ergebnis, damit IBAN, Konto und Aktenzeichen schon verdeckt sind. Ab Vorwahl
 * (0…, 00…, +…), 9 bis 15 Ziffern. Nie hinter Ziffer und Zeichen („2026-0012345678“, „1,0123…“), außer das ist ein Datum. Zwei Nummern hintereinander sind zwei.
 */
export function restNummern(text) {
  const aus = [];
  for (const m of text.matchAll(/(?<![\p{L}\p{N}+])(?:\+[1-9]|00[1-9]|0[1-9]\d)\d*(?:[ /-]\d{2,})*(?![\p{L}\p{N}]|[.,]\d)/gu)) {
    if (/\d[.,:/-]$/.test(text.slice(Math.max(0, m.index - 2), m.index)) && !/(?<!\d)\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?[.,:/-]?$/.test(text.slice(Math.max(0, m.index - 12), m.index))) continue;
    let ab = m.index, bis = ab, n = 0; const fertig = () => { if (n >= 9 && n <= 15) aus.push({ ab, bis }); };
    for (const g of m[0].matchAll(/\+?\d+/g)) {
      if (n >= 9 && /^(?:\+|0\d\d)/.test(g[0])) { fertig(); ab = m.index + g.index; n = 0; }
      n += g[0].replace('+', '').length; bis = m.index + g.index + g[0].length;
    }
    fertig();
  }
  return aus;
}

/**
 * Nachnamen in GROSS nach einer Anrede („Frau Mara TESTFELD“, „Herr VON TESTFELD“, „FRAU TESTFELD“) ließ die Maske lesbar (Fund Private Akte über HS5,
 * 22.12.2026). Sie gelten als zusatz: überall verdeckt, auch „Testfeld“. Kommt die Maske mit Familienakte #466 hier an und kann es, kann der Teil weg.
 */
const KEIN_GROSSNAME = /^(?:UND|ODER|IST|SIND|WAR|HAT|WIRD|DER|DIE|DAS|DEN|DEM|IM|IN|AN|AM|ZU|FÜR|MIT|BITTE|NICHT|ALS|PDF|GMBH|AG|KG|SE)$/;
export function grossNamen(text, nie = []) {
  const weg = new Set(nie.map((x) => x.toLowerCase())), aus = new Set();
  for (const m of text.matchAll(/(?<!\p{L})(?:Herrn?|HERRN?|Frau|FRAU|Familie|FAMILIE|Fam\.|Eheleute|EHELEUTE)[ \t]+((?:\p{Lu}[\p{L}.-]{0,30}[ \t]+|(?:von|van|zu|zur|der|den|de)[ \t]+){0,4}\p{Lu}[\p{Lu}-]{1,40})(?!\p{L})/gu))
    for (const w of m[1].split(/[ \t]+/)) if (/^\p{Lu}[\p{Lu}-]{2,}$/u.test(w) && !/^(?:VON|VAN|ZUR|DER|DEN|DR|PROF)$/.test(w) && !KEIN_GROSSNAME.test(w) && !weg.has(w.toLowerCase())) aus.add(w);
  return [...aus];
}

/** „Lindenweg 17,2. OG“, „Karl-Marx-Straße 5,3. Stock“: die Maske hielt die Hausnummer für eine Kommazahl (ebd.). Für die Dauer der Maske steht dort ein Zeichen aus dem privaten Bereich. */
const KOMMA = '\uE002';
const hausKomma = (text) => text.replace(/(?<=(?:straße|strasse|str\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee)[ \t]?\d{1,4}[a-z]?),(?=\d{1,3}(?!\d))(?!00(?!\d))(?!\d+[ \t]*(?:€|Euro|EUR|%|Prozent|Uhr|km|Kilometer|m|cm|Meter|qm|kg|Std|Stunden|Tage|Wochen|Monate|Jahre)(?!\p{L}))/giu, (z, ab) => (/(?:park|stell|sitz|liege|steh)platz[ \t]?\d{1,4}$/i.test(text.slice(Math.max(0, ab - 20), ab)) ? z : KOMMA));
const kommaZurueck = (x) => (typeof x === 'string' ? x.replaceAll(KOMMA, ',') : x);

/**
 * Dateinamen (Funde Private Akte und hier, 23.12.2026): „Brief_Mara_Testfeld_2026.pdf“, „Tel_04321_987654.pdf“, „DE02_1203_….pdf“, „Lindenweg_17.pdf“ blieben
 * ohne Leck lesbar, wenn die Person sonst nirgends steht; auch „Tel 04321 987654.pdf“, weil die Endung an der Nummer klebt. Nur zum Erkennen gilt dort: Endung
 * ab, _ und - (und Punkte zwischen Wörtern) als Leerzeichen, Zeichen für Zeichen, damit die Stelle im Original dieselbe ist. Nie in Adressen mit @ oder im Netz.
 * erkennen(geglättet) ist die Maske selbst, zurueck setzt Firmen ein. Rückgabe: Stellen { ab, bis, typ, klar }. Lässt sich das Ergebnis nicht zuordnen, gilt der ganze Name.
 * Grenze: Nachname zuerst („Testfeld_Mara_Rechnung.pdf“), klein oder zusammengeschrieben erkennt die Maske auch mit Leerzeichen nicht.
 */
const ENDUNG = '(?:pdf|docx?|odt|rtf|txt|md|pages|eml|msg|html?|xml|json|csv|xlsx?|ods|pptx?|odp|jpe?g|png|gif|webp|hei[cf]|tiff?|bmp|svg|mp[34]|m4a|wav|ogg|mov|avi|zip|7z|rar|ics|vcf|p7[ms]|asc)';
const MIT_ENDUNG = new RegExp(`[\\p{L}\\p{N})]\\.${ENDUNG}(?![\\p{L}\\p{N}])`, 'iu'), PUNKT_ENDUNG = new RegExp(`\\.(?=${ENDUNG}(?![\\p{L}\\p{N}]))`, 'giu');
function dateiGlatt(wort) {
  const namen = MIT_ENDUNG.test(wort);
  let w = wort.replace(PUNKT_ENDUNG, '\n').replace(/(?<!\d)(\d{4})_(\d{2})_(\d{2})(?!\d)|(?<!\d)(\d{2})_(\d{2})_(\d{4})(?!\d)/g, (z) => z.replace(/_/g, '-')).replace(/_/g, ' ').replace(/(?<!\d)[\\/]|[\\/](?!\d)/g, '\n');
  if (namen) w = w.replace(/(?<=\p{L}{3})\.(?=\p{L}{3})/gu, ' ').replace(/\d{4}-\d{2}-\d{2}|\d{2}-\d{2}-\d{4}|-/g, (z) => (z === '-' ? ' ' : z));
  return w;
}
export function dateiStellen(text, erkennen, zurueck = (x) => x) {
  const worte = [], stuecke = [];
  if (!text.includes('_') && !MIT_ENDUNG.test(text)) return [];
  for (const m of text.matchAll(/[^\s"„“”«»<>|⟦⟧]+/gu)) {
    const w = m[0]; if (/@|:\/\/|^www\./i.test(w) || !(/[\p{L}\p{N}]_+[\p{L}\p{N}]/u.test(w) || MIT_ENDUNG.test(w))) continue;
    const ab = m.index, bis = ab + w.length, zeile = text.lastIndexOf('\n', ab - 1) + 1, zu = text.indexOf('\n', bis);
    let a = Math.max(zeile, ab - 200), b = Math.min(zu < 0 ? text.length : zu, bis + 60);
    while (a > zeile && a < ab && !/\s/.test(text[a - 1])) a++;
    while (b > bis && b < text.length && !/\s/.test(text[b])) b--;
    worte.push({ ab, bis });
    if (stuecke.length && a <= stuecke.at(-1).b) stuecke.at(-1).b = Math.max(b, stuecke.at(-1).b); else stuecke.push({ a, b });
  }
  if (!worte.length) return [];
  let glatt = '', i = 0; const lage = [];
  for (const { a, b } of stuecke) {
    let p = a; const dazu = (s) => { for (let k = 0; k < s.length; k++) lage.push(p + k); glatt += s; p += s.length; };
    for (; i < worte.length && worte[i].ab < b; i++) { dazu(text.slice(p, worte[i].ab)); dazu(dateiGlatt(text.slice(worte[i].ab, worte[i].bis))); }
    dazu(text.slice(p, b)); lage.push(b, b); glatt += '\n\n';
  }
  return zuordnen(glatt, lage, worte, erkennen(glatt), zurueck);
}

/** Ergebnis der Maske auf dem geglätteten Text Zeichen für Zeichen den Stellen im Original zuordnen; lage[i] = Ort des Zeichens i. Klappt es nicht, gelten alle worte ganz. */
function zuordnen(glatt, lage, worte, r, zurueck) {
  const ganz = () => worte.map(({ ab, bis }) => ({ ab, bis, typ: 'NAME', klar: '' }));
  if (!r || !r.map || r.schonPseudonymisiert !== false || r.gestoppt) return ganz();
  const weiter = (s, p) => { for (const c of s.split('')) { if (/\s/.test(c)) { if (/\s/.test(glatt[p] || '')) p++; continue; } while (/\s/.test(glatt[p] || '')) p++; if ((glatt[p] || '').toLowerCase() !== c.toLowerCase()) return -1; p++; } return p; };
  const aus = []; let p = 0, icd = false;
  for (let teil of r.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, '').split(/(⟦[A-Z][A-Z0-9_]*-?\d+⟧)/)) {
    if (/^⟦/.test(teil) && teil in r.map) {
      const wert = r.map[teil]; while (/\s/.test(glatt[p] || '') && !/^\s/.test(wert)) p++;
      const e = weiter(wert, p); if (e < 0) return ganz();
      const ab = lage[p], bis = lage[e - 1] + 1; if (worte.some((w) => ab < w.bis && bis > w.ab)) aus.push({ ab, bis, typ: teil.slice(1, teil.lastIndexOf('-')), klar: glatt.slice(p, e) });
      p = e; icd = teil.startsWith('⟦ICD-'); continue;
    }
    if (/^⟦/.test(teil) && !glatt.startsWith(teil, p)) teil = zurueck(teil);
    if (icd) teil = teil.replace(/^ \[[^\]\n]*\]/, (z) => (glatt.startsWith(z, p) ? z : '')); // die Maske schreibt hinter ICD-Nummern ihre Gruppe
    icd = false; if ((p = weiter(teil, p)) < 0) return ganz();
  }
  return aus;
}

/**
 * Zwei Namen nebeneinander (Funde Datei-Organizer und hier, 23.12.2026): „Bernd Ahlrichs        Okka Tiedemann“ (Unterschriften, Spalten, Tab) und „Herr … Frau …“ in
 * einer Zeile hielt die Maske für eine Namenskette, ein Teil blieb ohne Leck lesbar. Nur zum Erkennen steht am Spaltenabstand und vor der zweiten Anrede ein
 * Zeilenende. Ist eine Zelle ein Name, gilt auch die Nachbarzelle aus zwei oder drei großen Wörtern als Name (Vornamen außerhalb der Liste). Grenze: ein einzelnes Leerzeichen dazwischen.
 */
const TRENNUNG = /(?<=\S)(?:[ \t]*\t[ \t]*| {2,})(?=\S)|(?<=\p{Lu}[\p{L}-]{0,40}\p{Ll})[ \t]+(?=(?:Herrn?|Frau|Familie)[ \t]+(?:Dr\.[ \t]+|Prof\.[ \t]+)*\p{Lu})/gu;
const ZELLE = /^(?:(?:Herrn?|Frau)[ \t]+)?(?:(?:Dr|Prof)\.[ \t]+)*\p{Lu}\p{L}*\p{Ll}(?:-\p{Lu}\p{L}+)*,?(?:[ \t]+(?:von|van|de|zu|der|den))*(?:[ \t]+\p{Lu}\p{L}*\p{Ll}(?:-\p{Lu}\p{L}+)*){1,2}[.,;:]?$/u;
const KEINE_PERSON = /(?<!\p{L})(?:Datum|Ort|Tag|Unterschrift|Stempel|Name|Vorname|Telefon|Tel|Fax|Mobil|Mail|Rechnung|Kunden?|Kundin|Nummer|Betrag|Summe|Preis|Menge|Seite|Konto|Steuer|Netto|Brutto|Vermieter|Vermieterin|Mieter|Mieterin|Käufer|Käuferin|Verkäufer|Verkäuferin|Straße|Stadt|Gemeinde|Amt|Kreis|Land|Bad|Bank|Kasse|Verein|Verlag|Praxis|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Der|Die|Das|Ein|Eine|Bitte|Im|In|Am|Mit|Für|Von)(?!\p{L})|(?:ung|heit|keit|schaft|tion|amt|bank|kasse|werke?|straße|vertrag|kosten|nummer|datum)(?!\p{L})/u;
export function spaltenStellen(text, erkennen, zurueck = (x) => x) {
  const zellen = [], lage = []; let glatt = '';
  for (const m of text.matchAll(/[^\n]+/g)) {
    const z = m[0], teile = []; let p = 0;
    for (const t of z.matchAll(TRENNUNG)) { teile.push([p, t.index]); p = t.index + t[0].length; }
    if (!teile.length) continue;
    teile.push([p, z.length]);
    if (!teile.some(([a, b]) => ZELLE.test(z.slice(a, b).trim()))) continue;
    const nr = m.index;
    for (const [a, b] of teile) {
      if (ZELLE.test(z.slice(a, b).trim())) zellen.push({ ab: nr + a, bis: nr + b, zeile: nr });
      glatt += z.slice(a, b) + '\n'; for (let k = a; k <= b; k++) lage.push(nr + k);
    }
    glatt += '\n'; lage.push(nr + z.length);
  }
  if (!zellen.length) return [];
  const aus = zuordnen(glatt, lage, zellen, erkennen(glatt), zurueck), namen = aus.filter((x) => /^(?:NAME|PERSON)$/.test(x.typ));
  const trifft = (z) => namen.some((x) => x.ab < z.bis && x.bis > z.ab), klarZeilen = new Set(zellen.filter(trifft).map((z) => z.zeile));
  for (const z of zellen) {
    if (trifft(z) || !klarZeilen.has(z.zeile)) continue;
    const roh = text.slice(z.ab, z.bis), vor = /^\s*(?:(?:Herrn?|Frau)[ \t]+)?(?:(?:Dr|Prof)\.[ \t]+)*/u.exec(roh)[0].length, klar = roh.slice(vor).replace(/[.,;:\s]+$/, '');
    if (!KEINE_PERSON.test(klar)) namen.push({ ab: z.ab + vor, bis: z.ab + vor + klar.length, typ: 'NAME', klar });
  }
  return namen;
}

/**
 * Personentabellen (Fund Private Akte über HS5, 23.12.2026): mit „ · “, „ – “ oder „ / “ zwischen den Spalten kannte die Maske die Tabelle nicht, Namen außerhalb
 * der Vornamenliste und Geburtstage blieben ohne Leck lesbar; ohne Kopfzeile auch bei Tab, | und Semikolon. Nur zum Erkennen steht dort „ | “ (gleich lang).
 * Dazu: Ist in einer Spalte ein Feld ein Name, sind gleich gebaute Felder derselben Spalte auch einer; ein Datum in einer Zeile mit Namen gilt als Geburtstag,
 * wenn es mindestens drei Jahre her ist (jüngere Daten sind meist Rechnung oder Termin – Grenze: kleine Kinder ohne Kopfzeile).
 */
const SPALTE = / [·•–—/|] |[ ]?;[ ]|[ ]?\t[ ]?/g, DATUM = /^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})$|^(\d{4})-(\d{2})-(\d{2})$/;
export function tabellenStellen(text, erkennen, zurueck = (x) => x, jahr = new Date().getFullYear()) {
  const zeilen = [], lage = []; let glatt = '', nummer = 0, vorher = -2;
  for (const m of text.matchAll(/[^\n]*(?:\n|$)/g)) {
    if (!m[0]) break; nummer++;
    const z = m[0].replace(/\n$/, ''), felder = []; let p = 0;
    if (z.length > 600) continue;
    for (const s of z.matchAll(SPALTE)) { felder.push({ ab: m.index + p, bis: m.index + s.index }); p = s.index + s[0].length; }
    if (!felder.length) continue;
    felder.push({ ab: m.index + p, bis: m.index + z.length });
    for (const f of felder) { while (f.ab < f.bis && /\s/.test(text[f.ab])) f.ab++; while (f.bis > f.ab && /\s/.test(text[f.bis - 1])) f.bis--; f.t = text.slice(f.ab, f.bis); }
    const block = zeilen.length && vorher === nummer - 1 && zeilen.at(-1).felder.length === felder.length ? zeilen.at(-1).block : zeilen.length;
    if (zeilen.length && block !== zeilen.at(-1).block) { glatt += '\n'; lage.push(m.index); }
    zeilen.push({ felder, block }); vorher = nummer;
    glatt += z.replace(/ [·•–—/] /g, ' | ') + '\n'; for (let k = 0; k <= z.length; k++) lage.push(m.index + k);
    if (zeilen.length > 2000) break;
  }
  if (!zeilen.length) return [];
  const alle = zeilen.flatMap((z) => z.felder.filter((f) => f.t)), aus = zuordnen(glatt, lage, alle, erkennen(glatt), zurueck);
  const name = (f) => aus.some((x) => /^(?:NAME|PERSON)$/.test(x.typ) && x.ab < f.bis && x.bis > f.ab), da = (f) => aus.some((x) => x.ab < f.bis && x.bis > f.ab);
  for (const b of new Set(zeilen.map((z) => z.block))) {
    const teil = zeilen.filter((z) => z.block === b), spalten = teil[0].felder.length;
    for (let i = 0; i < spalten; i++) if (teil.some((z) => name(z.felder[i])))
      for (const { felder } of teil) { const f = felder[i], klar = f.t.replace(/[.,;:]+$/, ''); if (ZELLE.test(f.t) && !KEINE_PERSON.test(klar) && !da(f)) aus.push({ ab: f.ab, bis: f.ab + klar.length, typ: 'NAME', klar }); }
    const geb = teil[0].felder.map((f) => /^geb/i.test(f.t)); // 1.0.85: die Überschrift „Geburtsdatum“ reicht, auch bei jungen Daten (Kinder) und wenn die Maske die Zeile nicht als Tabelle liest
    for (const { felder } of teil) if (felder.some(name)) for (const [i, f] of felder.entries()) {
      const d = DATUM.exec(f.t.replace(/^(?:geb\.?|geboren(?: am)?|\*) ?/i, '')); if (!d || da(f)) continue;
      const j = Number(d[3] || d[4]), voll = j < 100 ? (j > jahr % 100 ? 1900 + j : 2000 + j) : j;
      if (voll <= jahr - 3 || geb[i] || /^(?:geb|\*)/i.test(f.t)) aus.push({ ab: f.ab, bis: f.bis, typ: 'GEBURTSDATUM', klar: f.t });
    }
  }
  return aus;
}

/** „Sehr geehrte Frau von der Heide“ und „⟦NAME-1⟧ von der Heide“ (Vorname verdeckt, Nachname nicht): Nachname mit Vorwort (ebd.). Nie „⟦NAME-1⟧ von der Sparkasse“. */
const VORWORT = '(?:(?:von|vom|van|zu|zur|zum|ten|ter|de|del|della|di|du|le|la)(?:[ \\t]+(?:und[ \\t]+zu|der|den|dem|het|de|la|zu))?)', KEIN_ADEL = /^(?:Hause?|Hand|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Anfang|Ende|Mitte|Seiten?|Firma|Stadt|Gemeinde|Polizei|Bank|Post|Bahn|Kita|Arzt|Ärztin|Arbeit|Familie|Mutter|Vater|Nachbarn?|Nachbarin|Kollegen?|Kollegin|Chefin?|Verein|Vorstand|Mieter|Vermieter|Prüfung|Besprechung|Termin|Uhr|Tag|Woche|Monat|Jahr)$|(?:kasse|bank|amt|schule|haus|ung|heit|keit|schaft|verein|gericht|zentrum|praxis|büro|gmbh|werk|werke|firma|klinik)$/i;
const ADEL_ANREDE = new RegExp(`(?<!\\p{L})(?:Herrn?|Frau|Familie|Fam\\.)[ \\t]+(?:(?:Dr|Prof)\\.[ \\t]+)*(${VORWORT}[ \\t]+(\\p{Lu}[\\p{L}-]+))(?![\\p{L}])`, 'gu');
const ADEL_REST = new RegExp(`(⟦(?:NAME|PERSON)-\\d+⟧)([ \\t]+${VORWORT}[ \\t]+(\\p{Lu}[\\p{L}-]+))(?![\\p{L}])`, 'gu');
export const adelStellen = (text) => [...text.matchAll(ADEL_ANREDE)].filter((m) => !KEIN_ADEL.test(m[2])).map((m) => { const ab = m.index + m[0].length - m[1].length; return { ab, bis: ab + m[1].length, typ: 'NAME', klar: m[1] }; });

/** Werte, die eine ganze Unterlage verraten hat (Geburtstag aus einer Tabelle, Aktenzeichen …): im Ausschnitt ohne Zusammenhang gelten sie wortgleich weiter.
 *  Läuft NACH der Maske über ihr Ergebnis: was sie als Ganzes erkennt (IBAN), zerlegt kein gelernter Teilwert (Fund der eigenen Probe, 23.12.2026). */
export function werteStellen(text, werte = []) {
  const aus = [], alle = werte.flatMap((x) => { // derselbe Geburtstag auch als 1975-11-04, 4.11.1975, 04.11.75 (die Lagezeile nennt das Datum anders als der Brief)
    const d = x.typ === 'GEBURTSDATUM' && DATUM.exec(x.wert); if (!d || (d[3] || d[4]).length < 4) return [x];
    const [j, m, tag] = d[4] ? [d[4], +d[5], +d[6]] : [d[3], +d[2], +d[1]], z = (n) => String(n).padStart(2, '0');
    return [...new Set([x.wert, `${z(tag)}.${z(m)}.${j}`, `${tag}.${m}.${j}`, `${z(tag)}.${z(m)}.${j.slice(2)}`, `${j}-${z(m)}-${z(tag)}`])].map((wert) => ({ typ: x.typ, wert }));
  });
  for (const { typ, wert } of alle) { if (!wert || wert.length < 3) continue; for (let ab = text.indexOf(wert); ab >= 0; ab = text.indexOf(wert, ab + wert.length)) { const bis = ab + wert.length; if (!/[\p{L}\p{N}]/u.test(text[ab - 1] || '') && !/[\p{L}\p{N}]/u.test(text[bis] || '')) aus.push({ ab, bis, typ, klar: wert }); } }
  return aus;
}

/** 1.0.85: Namen aus Listen mit Überschrift („Name – Klasse“), auch in zitierten Mails („> …“): die Maske liest das Zitatzeichen mit und erkennt sie dort nicht. Dazu jede Liste für sich:
 *  folgt eine mit anderem Trennzeichen, las die Maske sie als Fortsetzung der ersten und fand darin keinen Namen.
 *  Gilt auf jedem Weg, auch für die zwei, die nur Modul 25 benutzen (mailNamen unten). */
const ZITATANFANG = /^[ \t]*(?:>[ \t]*)+/gm, LISTENKOPF = /^(?=.{0,200}$)(?=.*(?:name|kind|schüler|teilnehm|mitglied|spieler|leiter|trainer|betreuer|lehrer|erzieher|fahrer|bewohner|bewerber|mitarbeiter|patient|gast|gäste|anwesend|helfer|person|eltern|mutter|vater))(?=\D*$|.*liste)/imu;
export const listenNamen = (text) => {
  const ohne = text.replace(ZITATANFANG, ''), teile = ohne === text ? [text] : [text, ohne], bloecke = []; let block = [], koepfe = 0;
  for (const z of ohne.split('\n')) { if (LISTENKOPF.test(z)) { koepfe++; bloecke.push(block.join('\n')); block = []; } block.push(z); }
  if (koepfe > 1) teile.push(...bloecke, block.join('\n'));
  return [...new Set(teile.flatMap((t) => listeMitTrenner(t)))];
};

/** Platzhalter für einen Wert: der vorhandene mit gleichem Wert und Art, sonst der nächste freie. */
function merker(map, typ, w) {
  const da = Object.keys(map).filter((x) => x.startsWith(`⟦${typ}-`)); let k = da.find((x) => map[x] === w);
  if (!k) { k = `⟦${typ}-${Math.max(0, ...da.map((x) => parseInt(x.slice(typ.length + 2), 10) || 0)) + 1}⟧`; map[k] = w; }
  return k;
}

/** Maske mit den Telefonnummern und Stellen in Dateinamen davor und danach: sie stehen währenddessen als ⟦F9001⟧ da (Firmen-Merker, die Maske lässt sie stehen), dann als ⟦TELEFON-n⟧. */
function maskiereMitTelefon(maskieren, P, text, profil, map, firmen) {
  const sub = (x) => maskiereMitTelefon(maskieren, P, firmen.schuetzen(x), profil, {});
  const datei = firmen ? dateiStellen(text, sub, firmen.zurueck) : [];
  if (firmen) datei.push(...spaltenStellen(text, sub, firmen.zurueck), ...tabellenStellen(text, sub, firmen.zurueck), ...adelStellen(text));
  if (datei.length) profil = { ...profil, personen: [...profil.personen, ...datei.filter((x) => x.klar && /^(?:NAME|PERSON)$/.test(x.typ)).map((x) => x.klar)] };
  { const nie = new Set(profil.nieVerdecken.map((x) => x.toLowerCase())), namen = listenNamen(text).filter((x) => !nie.has(x.toLowerCase())); if (namen.length) profil = { ...profil, personen: [...profil.personen, ...namen] }; }
  const funde = []; let t = '', p = 0;
  for (const { ab, bis, typ } of [...datei, ...telefonStellen(text)].sort((a, b) => a.ab - b.ab || b.bis - a.bis)) { if (ab < p) continue; const w = text.slice(ab, bis); let i = funde.findIndex((x) => x.w === w && x.typ === typ); if (i < 0) i = funde.push({ w, typ }) - 1; t += text.slice(p, ab) + `⟦F${9001 + i}⟧`; p = bis; if (funde.length > 900) break; }
  const r = maskieren(P, hausKomma(t + text.slice(p)), { ...profil, zusatz: [...profil.zusatz, ...grossNamen(text, profil.nieVerdecken)] }, map, { firmen: true });
  if (!r.map || !(r.schonPseudonymisiert === false)) return r; // hält der Riegel in sicherVerdecken an
  const neu = Object.fromEntries(Object.entries(r.map).map(([k, w]) => [k, kommaZurueck(w)])), marke = funde.map(({ w, typ }) => merker(neu, typ, w));
  const setzen = (x) => (typeof x === 'string' ? kommaZurueck(x).replace(/⟦F(9\d{3})⟧/g, (z, n) => marke[n - 9001] || z) : x);
  // Halb verdeckt („⟦TELEFON-1⟧ 9876543.“ aus „0049 171 9876543.“, oder zwei Nummern hintereinander): den Wert zurücksetzen und als Ganzes verdecken.
  let fertig = setzen(r.text); const halb = new Set();
  if (typeof fertig === 'string') fertig = fertig.replace(/(⟦TELEFON-\d+⟧)((?:[ /-]\d{2,})+)(?![\p{L}\p{N}]|[.,]\d)/gu, (z, k, rest, ab, alles) => {
    const w = neu[k] || '', ganz = w + rest, zahl = (x) => x.replace(/\D/g, '').length;
    // Neun Ziffern sind schon eine ganze Nummer – außer der Punkt am Satzende hat die letzte Gruppe abgetrennt („04321 98 76⟧ 54.“).
    if (zahl(w) >= 9 && !/[ /-]0\d\d+$/.test(w) && !(alles[ab + z.length] === '.' && zahl(ganz) <= 13)) return z;
    const st = restNummern(ganz); if (!st.length || st[0].ab !== 0 || st.at(-1).bis !== ganz.length) return z;
    halb.add(k); return ganz;
  });
  if (typeof fertig === 'string') fertig = fertig.replace(ADEL_REST, (z, k, rest, wort) => (KEIN_ADEL.test(wort) || !neu[k] ? z : merker(neu, 'NAME', neu[k] + rest)));
  for (const k of halb) if (!(k in map) && !fertig.includes(k)) delete neu[k];
  for (const { ab, bis } of typeof fertig === 'string' ? restNummern(fertig).reverse() : []) fertig = fertig.slice(0, ab) + merker(neu, 'TELEFON', fertig.slice(ab, bis)) + fertig.slice(bis); // von hinten, dann bleiben die Lagen gültig
  if (typeof fertig === 'string' && profil.werte && profil.werte.length) {
    let ende = Infinity; // von hinten; bei zwei Werten an derselben Stelle gilt der längere, in Platzhaltern nie
    for (const { ab, bis, typ } of werteStellen(fertig, profil.werte).sort((x, y) => y.bis - x.bis || x.ab - y.ab)) {
      if (bis > ende || fertig.lastIndexOf('⟦', ab) > fertig.lastIndexOf('⟧', ab)) continue;
      fertig = fertig.slice(0, ab) + merker(neu, typ, fertig.slice(ab, bis)) + fertig.slice(bis); ende = ab;
    }
  }
  return { ...r, text: fertig, leck: setzen(r.leck), map: neu };
}

/**
 * Klartext verdecken. Straßen, Strich-Zeilen und Teile von Doppelnamen kann die Maske seit Familienakte 2.28.137 selbst. Rückgabe trägt dazu teile:
 * erkannte Doppelnamen; als zusatz mitgegeben gelten sie auch in Texten, die vorher drankommen (Mail und Wunsch). firmen: { schuetzen, zurueck } aus firmenSchuetzen (setzt eigene Zeichen ⟦F1⟧, darum erst nach dem Entschärfen).
 * Rückgabe: { text, map, leck, gestoppt }. gestoppt → text ist leer, map unverändert, leck gesetzt: nichts darf hinaus.
 */
export function sicherVerdecken(o) {
  // Wirft die Maske, geht nichts hinaus. Ihr Fehlertext kann den Wert selbst enthalten (Fund HS-WPP, 22.12.2026): nie weitergeben, nie protokollieren.
  try { return verdeckenOhneNetz(o); } catch { return { text: '', map: o.map || {}, leck: FEHLER, gestoppt: true }; }
}
function verdeckenOhneNetz({ maskieren, P, firmen, text, profil, map = {} }) {
  const liste = (l) => (l || []).map(entschaerfen).filter((x) => x.length <= 300); // länger ist kein Name; ab etwa 10000 Zeichen wirft die Maske
  const p = { ...profil, personen: liste(profil.personen), stellen: liste(profil.stellen), nieVerdecken: liste(profil.nieVerdecken), zusatz: liste(profil.zusatz), werte: (profil.werte || []).map((x) => ({ typ: x.typ, wert: entschaerfen(x.wert) })).filter((x) => /^[A-Z][A-Z0-9_]*$/.test(x.typ) && x.wert.length <= 300) };
  return mitUrschrift(klammern(String(text ?? '')), map, (glatt, vorher) => {
    const r = maskiereMitTelefon(maskieren, P, firmen.schuetzen(klammern(glatt)), p, vorher, firmen);
    if (r.schonPseudonymisiert !== false) return { text: '', map, leck: GESTOPPT, gestoppt: true };
    const teile = Object.entries(r.map).filter(([k, w]) => /^⟦(?:NAME|PERSON)-\d+⟧$/.test(k) && /\p{L}-\p{L}/u.test(w) && !/[\d@]/.test(w)).map(([, w]) => w);
    return { text: firmen.zurueck(r.text).replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ''), map: r.map, leck: r.leck, teile, gestoppt: false };
  });
}

/** 1.0.85: Für „Mail übersetzen“ und „Was die KI sieht“, die nur Modul 25 benutzen: alle Namen, die die volle Maske (leeres Profil) im selben Text findet
 *  („Sehr geehrte Frau Quendelin“, Grußzeile, Doppelname), dazu die aus Listen. Wie `maskeNamen` in app/postfach.tsx der Familienakte. Steht schon ein ⟦…⟧ im
 *  Text, nur die Listen. Firmen und Behörden lässt die Maske selbst lesbar (kein eigener Filter: „Herr Bank“ ist ein Mensch). null = Maske angehalten, dann geht nichts hinaus. */
export function mailNamen(text, { maskieren, P, firmenSchuetzen }) {
  const namen = new Set(listenNamen(text));
  if (!text.includes('⟦')) {
    const r = sicherVerdecken({ maskieren, P, firmen: firmenSchuetzen([]), text, profil: { personen: [], stellen: [], nieVerdecken: [], zusatz: [] } });
    if (r.gestoppt) return null;
    // 1.0.87: dazu Diagnosen („I10.90 G, E11.9“) und Nummern aus Spalten – Modul 25 kennt beides nicht (`__mailCodesAlt` nur für die Gegenprobe)
    for (const [k, w] of Object.entries(r.map)) if ((globalThis.__mailCodesAlt ? /^⟦(?:NAME|PERSON)-/ : /^⟦(?:NAME|PERSON|ICD|NUMMER)-/).test(k)) namen.add(w);
  }
  return [...namen].filter((x) => x.length > 1);
}
/** Leckprüfung dazu: was mailNamen fand, darf nirgends als eigenes Wort stehen („Klein“, „Kleins“); „Kleinigkeit“ neben Frau Klein hält nichts an. Alles, was sie
 *  nicht fand (Adressfelder, eigene Wörter, Nummern), prüft Modul 25 streng wie bisher, auch mitten im Wort. */
export function mailLeck(text, karte, gefunden, P) {
  const eigen = new Set(gefunden), streng = Object.fromEntries(Object.entries(karte).filter(([, w]) => !eigen.has(w)));
  const wort = (w) => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:e?s)?(?![\\p{L}\\p{N}])`, 'u').test(text);
  return P.findLeak(text, streng) || gefunden.find(wort) || null;
}
