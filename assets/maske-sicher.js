// Sichere Hülle um die Maske (Datenschutz-Befund über HS5, 22.12.2026). maskieren() aus assets/maske/ (gepinnt, Quelle Familienakte
// lib/maske.ts, nie von Hand ändern) hält einen Text für „schon pseudonymisiert“, sobald er mit ⟦PSEUDONYMISIERT… beginnt oder drei
// Platzhalter ⟦WORT-n⟧ enthält – und gibt ihn dann unverändert und ohne Leck zurück. Stehen solche Zeichen in einer fremden Mail oder
// Datei, gingen Namen und IBAN im Klartext an die KI. Private Brain reicht der Maske immer nur Klartext; darum gilt hier:
//   1. fremde Platzhalterzeichen werden vor der Maske entschärft (auch einzelne ⟧, hinter denen die Leckprüfung nichts mehr sieht),
//   0. unsichtbare Zeichen (weiches Trennzeichen, Nullbreite, Wortverbinder, BOM, Schreibrichtung …) kommen vorher heraus: „Brink[AD]hoff“
//      zerfiel sonst, und der Name samt halber IBAN blieb ohne Leck lesbar (22.12.2026),
//   2. meldet die Maske trotzdem „schon pseudonymisiert“, wird angehalten: kein Text, ein Leck (Riegel, falls 1 einmal nicht reicht).
// Alle KI-Wege dieser App rufen maskieren() nur hierüber auf (Wächter: tools/test-maske-sicher.mjs). Rein: kein DOM, kein Netz.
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

const ANREDE_VOR = '(?:Herrn?|Frau|Familie|Eheleute|Liebe[rs]?|Hallo|Dr\\.|Prof\\.)\\s+(?:(?:Dr\\.|Prof\\.)\\s+)*';
const wort = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
/**
 * Teile verdeckter Doppelnamen (Fund Datei-Organizer über HS5, 22.12.2026): „Frau Mara Müller-Lüdtke … Lüdtke zahlt morgen“ ließ „Lüdtke“ ohne
 * Leck lesbar, denn die Maske trennt Namen nur am Leerzeichen. namensTeile (aus der Maske) siebt Feld-, Haupt- und Allerweltswörter aus.
 * Nur, was sicher ein Mensch ist: Vor- und Nachname (nicht das bloß „mögliche“ Wortpaar dieses Textes) oder ein Name nach Anrede – ein
 * Absender wie „Rhein-Main-Verkehrsverbund“ macht nicht überall „Main“ zum Platzhalter.
 */
export function doppelnamenTeile({ namensTeile, map, text, personen = [], unsicher = [], nie = [] }) {
  const klein = (l) => new Set(l.map((x) => x.trim().toLowerCase())), offen = klein(unsicher), fest = klein(personen), hier = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${wort(n)}(?![\\p{L}\\p{N}])`, 'iu').test(text);
  const namen = [...new Set([...personen, ...Object.entries(map).filter(([k]) => /^⟦(?:NAME|PERSON)-\d+⟧$/.test(k)).map(([, w]) => w)])].filter((n) => /\p{L}-\p{L}/u.test(n) && !/[\d@]/.test(n));
  const sicher = namen.filter((n) => {
    const w = n.trim().split(/\s+/), k = n.trim().toLowerCase();
    if (new RegExp(ANREDE_VOR + wort(n.trim()) + '(?![\\p{L}\\p{N}])', 'u').test(text)) return true;
    if (w.length > 1 && fest.has(k) && hier(n)) return true; // bekannter Mensch, steht in diesem Text
    if (offen.has(k)) return false;
    return w.length > 1 ? hier(n) || !w.slice(0, -1).some((x) => x.includes('-')) : !fest.has(k);
  });
  const verboten = klein(nie), teile = sicher.flatMap((n) => n.split(/\s+/).filter((w) => w.includes('-')).map((w) => w.replace(/-/g, ' ')));
  return namensTeile(teile, verboten, new Set([...verboten].flatMap((x) => x.split(/[\s-]+/)).filter((x) => x.length >= 3)), text);
}

/**
 * Straßen mit eigenem Straßenwort („Karl-Marx-Straße 5“, „Lange Straße 7“, „Straße des 17. Juni 5“, „Platz der Einheit 2“) ließ die gepinnte Maske
 * ohne Leck lesbar, denn sie verlangt das Straßenwort klein (Fund Private Akte und Datei-Organizer über HS5, 22.12.2026). Regel wie strassenSuchen in
 * der Familienakte #471; kommt die Maske mit dieser Regel hier an, kann der Teil weg. Kein verschachteltes Muster: vom Straßenwort aus höchstens
 * 120 Zeichen zurück, Teil für Teil. Rückgabe: Stellen { ab, bis }. Ohne Hausnummer bleibt es lesbar („Karl-Marx-Straße ist gesperrt“).
 */
const STRASSENWORT = /(?<![\p{L}\p{N}])(?:Straße|Strasse|STRASSE|STRAßE|straße|strasse|Str|STR|str|Weg|WEG|Allee|ALLEE|Platz|PLATZ|Gasse|GASSE|Ring|RING|Damm|DAMM|Ufer|UFER|Chaussee|CHAUSSEE)(?!\p{L})\.?/gu;
const HAUSNUMMER = '(?!(?:19|20)\\d{2}(?!\\d))\\d{1,4}(?:[ \\t]?[a-zA-Z](?![\\p{L}\\p{N}]))?(?:[ \\t]?[-/][ \\t]?\\d{1,4}[a-zA-Z]?(?![\\p{L}\\p{N}]))?(?![\\p{L}\\p{N}]|[.,:]\\d|\\.[ \\t]*\\p{L}|[ \\t]*(?:%|€|Euro|EUR|Uhr|Prozent|Stück|Meter|km|m|cm|Tage?|Wochen?|Monate?|Jahre?|Stunden?|Minuten?|Personen|Plätze|von|bis)(?![\\p{L}]))';
const NUMMER_DANACH = new RegExp(`^[ \\t]?${HAUSNUMMER}`, 'u'), ZUSATZ_DANACH = new RegExp(`^[ \\t]+(?:der|des|dem|am|an der|an den|zum|zur|von)[ \\t]+(?:\\d{1,2}\\.[ \\t]+)?\\p{Lu}[\\p{L}-]{1,40}(?:[ \\t]+\\p{Lu}[\\p{L}-]{1,40})?[ \\t]+${HAUSNUMMER}`, 'u');
const KEIN_VORWORT = new Set('der die das den dem des ein eine einen einem einer eines dieser diese dieses diesen diesem jeder jede jedes im am in an auf auch ab aus bei beim zum zur vom von mit nach und oder unser unsere ihr ihre mein meine sein seine kein keine erster erste zweiter zweite dritter dritte letzter letzte nächster nächste freier freie herr herrn frau familie wohnhaft anschrift adresse straße strasse platz weg etage tel telefon'.split(' '));
const KEINE_STRASSE = /^(?:arbeits|zahlungs|anlage|tabelle|seite|stufe|woche|punkt|abschnitt|kapitel|rang|sitz|steh|stell|park|raum|zimmer|gleis|halle)$|(?:ungs|eits|ions|täts|dienst|schul|rechts|nummer|datum|zeichen|jahr|tag)$/iu;
export function strassenStellen(text) {
  const aus = [];
  for (const m of text.matchAll(STRASSENWORT)) {
    const i = m.index, ende = i + m[0].length, nach = text.slice(ende, ende + 140), vor = text.slice(Math.max(0, i - 120), i);
    let ab = i, teile = 0, woerter = 0;
    for (let q = vor.length; q > 0 && vor[q - 1] === '-' && teile < 8; teile++) { let k = q - 1; while (k > 0 && /[\p{L}.]/u.test(vor[k - 1])) k--; if (k === q - 1) break; ab = i - (vor.length - k); q = k; }
    const verbunden = ab < i, erstes = text.slice(ab, i).split('-')[0];
    for (let q = vor.length - (i - ab); q > 1 && /[ \t]/.test(vor[q - 1]) && woerter < 3; woerter++) {
      let k = q - 1; while (k > 0 && /[\p{L}.-]/u.test(vor[k - 1])) k--;
      const w = vor.slice(k, q - 1);
      if (!/^\p{Lu}[\p{L}.-]*$/u.test(w) || (/[.!?]$/.test(w) && w.length > 4) || KEIN_VORWORT.has(w.toLocaleLowerCase('de')) || (k > 0 && /[\p{N}@_/⟧]/u.test(vor[k - 1]))) break;
      ab = i - (vor.length - k); q = k;
    }
    const nummer = NUMMER_DANACH.exec(nach) || (/^\p{Lu}/u.test(m[0]) ? ZUSATZ_DANACH.exec(nach) : null); if (!nummer) continue;
    const zusatz = /\p{L}{2}/u.test(nummer[0]);
    if ((/^\p{Ll}/u.test(m[0]) && !verbunden) || (!zusatz && ab === i)) continue; // „die straße 5“, „auf Platz 1“
    if (!zusatz && verbunden && !woerter && teile === 1 && KEINE_STRASSE.test(erstes)) continue; // „Arbeits-Platz 3“
    if (aus.length && aus.at(-1).bis > ab) continue;
    aus.push({ ab, bis: ende + nummer[0].length, typ: 'ADRESSE' });
  }
  return aus;
}

/**
 * Bindestriche, an denen sich zwei Muster der gepinnten Maske festlaufen: jeder verdoppelt die Rechenzeit, „Rechnung “ und 40 Striche dauerten zwölf
 * Sekunden (gemessen 22.12.2026). Für die Dauer der Maske steht dort ein Zeichen aus dem privaten Bereich, danach wieder der Strich; Längen bleiben.
 * Reihen ab drei Strichen ganz, sonst in einer Wortfolge spätestens jeder vierzehnte, möglichst nicht zwischen zwei Großgeschriebenen (Doppelnamen).
 * Dazu die Lücke vor einem Betrag: „Parkplatz 20,00 EUR“ ist keine Hausnummer.
 */
const STRICH = '\uE000', LUECKE = '\uE001';
export function bremsenLoesen(text) {
  return text.replace(/-{3,}/g, (z) => STRICH.repeat(z.length))
    .replace(/[\p{L}.-]+(?: [\p{L}.-]+)*/gu, (lauf) => {
      if (lauf.split('-').length <= 13) return lauf;
      let n = 0; return lauf.replace(/-/g, (z, i) => { n++; if (n < 10 || (n < 14 && /\p{Lu}/u.test(lauf[i + 1] || ''))) return z; n = 0; return STRICH; });
    })
    .replace(/(?<=(?:straße|strasse|str\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee)) (?=\d{1,4}(?:[.,]\d{2})?[ \t]*(?:%|€|Euro|EUR|Uhr|Prozent)(?!\p{L}))/gu, LUECKE);
}
const bremsenZurueck = (t) => t.replaceAll(STRICH, '-').replaceAll(LUECKE, ' ');

/**
 * Telefonnummern mit Klammer oder Schrägstrich ohne „Tel.“ davor – „+49 (0) 4321 987654“, „(04321) 987654“, „04321 / 98 76 54“ – kennt weder Modul 25
 * noch die Maske (Fund HS-WPP über HS5, 22.12.2026). Nur mit Vorwahl (+49, 0049, (0…), 0… /) und 7 bis 15 Ziffern; ein Muster ohne Verschachtelung.
 * Nie mitten in einer Ziffernfolge anfangen: „DE89 3704 0044 0532 …“ bleibt eine IBAN.
 */
export function telefonStellen(text) {
  return [...text.matchAll(/(?<![\p{L}\p{N}.,+/-])(?:\+[1-9]|\(0|(?<!\d )(?:00[1-9]|0[1-9]\d{1,4} ?\/))[\d ()/-]{4,28}\d(?!\d|[.,]\d)/gu)]
    .filter((m) => { const n = m[0].replace(/\D/g, '').length; return n >= 7 && n <= 15 && /[(/]/.test(m[0]); }).map((m) => ({ ab: m.index, bis: m.index + m[0].length, typ: 'TELEFON' }));
}

/** Maske mit allem davor und danach. Straßen und Telefonnummern stehen währenddessen als ⟦S1⟧ da (wie Firmen als ⟦F1⟧), dann als ⟦ADRESSE-n⟧, ⟦TELEFON-n⟧. */
function maskiereMitSchutz(maskieren, P, text, profil, map) {
  const funde = []; let t = '', p = 0;
  for (const { ab, bis, typ } of [...strassenStellen(text), ...telefonStellen(text)].sort((a, b) => a.ab - b.ab)) {
    if (ab < p) continue;
    const w = text.slice(ab, bis); let i = funde.findIndex((x) => x.w === w && x.typ === typ); if (i < 0) i = funde.push({ w, typ }) - 1; t += text.slice(p, ab) + `⟦S${i + 1}⟧`; p = bis;
  }
  const r = maskieren(P, bremsenLoesen(t + text.slice(p)), profil, map);
  if (!r.map || !(r.schonPseudonymisiert === false)) return r; // hält der Riegel in sicherVerdecken an
  const neu = Object.fromEntries(Object.entries(r.map).map(([k, w]) => [k, typeof w === 'string' ? bremsenZurueck(w) : w]));
  const marke = funde.map(({ w, typ }) => {
    let k = Object.keys(neu).find((x) => neu[x] === w && x.startsWith(`⟦${typ}-`));
    if (!k) { k = `⟦${typ}-${Math.max(0, ...Object.keys(neu).map((x) => (x.startsWith(`⟦${typ}-`) ? parseInt(x.slice(typ.length + 2), 10) || 0 : 0))) + 1}⟧`; neu[k] = w; }
    return k;
  });
  const setzen = (x) => (typeof x === 'string' ? bremsenZurueck(x).replace(/⟦S(\d+)⟧/g, (z, i) => marke[i - 1] || z) : x);
  return { ...r, text: setzen(r.text), leck: setzen(r.leck), map: neu };
}

/**
 * Klartext verdecken. namensTeile kommt aus derselben Maske. Rückgabe trägt dazu teile: erkannte Teile von Doppelnamen, die auch in den
 * nächsten Texten eines Auftrags gelten sollen. firmen: { schuetzen, zurueck } aus firmenSchuetzen (setzt eigene Zeichen ⟦F1⟧, darum erst nach dem Entschärfen).
 * Rückgabe: { text, map, leck, gestoppt }. gestoppt → text ist leer, map unverändert, leck gesetzt: nichts darf hinaus.
 */
export function sicherVerdecken(o) {
  // Wirft die Maske, geht nichts hinaus. Ihr Fehlertext kann den Wert selbst enthalten (Fund HS-WPP, 22.12.2026): nie weitergeben, nie protokollieren.
  try { return verdeckenOhneNetz(o); } catch { return { text: '', map: o.map || {}, leck: FEHLER, gestoppt: true }; }
}
function verdeckenOhneNetz({ maskieren, namensTeile, P, firmen, text, profil, map = {} }) {
  const liste = (l) => (l || []).map(entschaerfen).filter((x) => x.length <= 300); // länger ist kein Name; ab etwa 10000 Zeichen wirft die Maske
  const p = { ...profil, personen: liste(profil.personen), stellen: liste(profil.stellen), nieVerdecken: liste(profil.nieVerdecken), zusatz: liste(profil.zusatz) };
  return mitUrschrift(klammern(String(text ?? '')), map, (glatt, vorher) => {
    const roh = klammern(glatt), geschuetzt = firmen.schuetzen(roh); let r = maskiereMitSchutz(maskieren, P, geschuetzt, p, vorher);
    if (r.schonPseudonymisiert !== false) return { text: '', map, leck: GESTOPPT, gestoppt: true };
    const teile = namensTeile ? doppelnamenTeile({ namensTeile, map: r.map, text: roh, personen: p.personen, unsicher: r.unsicher, nie: [...p.nieVerdecken, ...p.stellen] }) : [];
    if (teile.some((x) => new RegExp(`(?<![\\p{L}\\p{N}])${wort(x)}(?![\\p{L}\\p{N}])(?![^⟦⟧]*⟧)`, 'iu').test(r.text))) {
      r = maskiereMitSchutz(maskieren, P, geschuetzt, { ...p, zusatz: [...p.zusatz, ...teile] }, vorher);
      if (r.schonPseudonymisiert !== false) return { text: '', map, leck: GESTOPPT, gestoppt: true };
    }
    return { text: firmen.zurueck(r.text).replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ''), map: r.map, leck: r.leck, teile, gestoppt: false };
  });
}
