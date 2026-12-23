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
export const UNSICHTBAR = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF9-\uFFFB\u{E0000}-\u{E007F}]/gu;
/** Dazu: geschützte und schmale Leerzeichen → Leerzeichen, besondere Bindestriche → „-“ (Gedankenstrich nur zwischen Buchstaben/Ziffern),
 *  zerlegte Umlaute zusammensetzen. Sonst blieben Telefon, IBAN („DE02&nbsp;1203 …“) und Doppelnamen ohne Leck lesbar (Fund Datei-Organizer). */
export const ohneUnsichtbare = (text) => String(text ?? '').replace(UNSICHTBAR, '').replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ').replace(/[\u2028\u2029\u0085]/g, '\n')
  .replace(/[\u2010-\u2012\u2212\uFE58\uFE63\uFF0D]|(?<=[\p{L}\p{N}])[\u2013-\u2015](?=[\p{L}\p{N}])/gu, '-').normalize('NFC');

/**
 * Geglättet wird nur zum Erkennen (Präzisierung HS-WPP über HS5, 22.12.2026): Text und Zuordnung behalten die besonderen Striche und
 * Leerzeichen des Originals, sonst veränderte der Rückweg Entwürfe und Dokumente. tu(glatterText, glatteZuordnung) verdeckt und gibt
 * { text, map, … } zurück; hier kommt das Original wieder an seine Stelle. roh: ohne unsichtbare Zeichen und ohne fremde ⟦⟧. Lässt sich
 * das Ergebnis nicht Zeichen für Zeichen zuordnen, gilt die geglättete Fassung. Gleiche Funktion in index.html (Wächter vergleicht).
 */
export function mitUrschrift(roh, karte, tu) {
  const glatt = ohneUnsichtbare, vorher = Object.fromEntries(Object.entries(karte).map(([k, w]) => [k, glatt(w)])), text = glatt(roh);
  const r = tu(text, vorher);
  if (r.gestoppt || (text === roh && Object.keys(karte).every((k) => karte[k] === vorher[k]))) return r;
  // Lage jedes geglätteten Zeichens im Original: alles 1:1, nur zerlegte Umlaute werden kürzer.
  const lage = []; let gebaut = '', ab = 0;
  for (const [st] of roh.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) { const n = st.normalize('NFC'); for (let i = 0; i < n.length; i++) lage.push(ab + (n.length === st.length ? i : 0)); gebaut += n; ab += st.length; }
  lage.push(roh.length);
  const map = { ...r.map, ...karte }, notfall = { ...r, map };
  if (gebaut.length !== text.length) return notfall;
  // Ein Stück ab p wiederfinden; die Maske zieht nur Leerzeichen um Umlaute zusammen und schreibt Firmen wie in ihrer Liste.
  const ende = (s, p) => { for (const c of s.split('')) { while (p < text.length && text[p].toLowerCase() !== c.toLowerCase() && /\s/.test(text[p]) && !/\s/.test(c)) p++; if (p >= text.length || (text[p].toLowerCase() !== c.toLowerCase() && !(/\s/.test(c) && /\s/.test(text[p])))) return -1; p++; } return p; };
  const neu = new Set(Object.keys(r.map).filter((k) => !(k in karte))), nummer = (typ) => Math.max(0, ...Object.keys(map).map((k) => (k.startsWith('⟦' + typ + '-') ? parseInt(k.slice(typ.length + 2), 10) || 0 : 0))) + 1;
  let aus = '', p = 0, davor = '';
  for (const teil of r.text.split(/(⟦[A-Z][A-Z0-9_]*-\d+⟧)/)) {
    if (/^⟦/.test(teil) && teil in r.map) {
      const e = ende(r.map[teil], p); if (e < 0) return notfall;
      const o = roh.slice(lage[p], lage[e]); let k = teil;
      if (glatt(o) === r.map[teil]) { // dieselbe Angabe, andere Schreibweise: eigener Platzhalter, sonst käme beim Zurückführen die falsche
        const typ = teil.slice(1, teil.lastIndexOf('-')), gleich = Object.keys(map).find((x) => map[x] === o && !neu.has(x) && x.startsWith('⟦' + typ + '-'));
        if (gleich) k = gleich; else if (neu.has(teil)) { map[teil] = o; neu.delete(teil); } else { k = `⟦${typ}-${nummer(typ)}⟧`; map[k] = o; }
      }
      aus += k; p = e; davor = k; continue;
    }
    let rest = teil; const gruppe = /^⟦ICD-/.test(davor) && !text.startsWith(' [', p) && (rest.match(/^ \[[^\]\n]*\]/) || [''])[0]; if (gruppe) { aus += gruppe; rest = rest.slice(gruppe.length); }
    const e = ende(rest, p); if (e < 0) return notfall;
    aus += roh.slice(lage[p], lage[e]); p = e;
  }
  return p === text.length ? { ...r, text: aus, map } : notfall;
}

const klammern = (text) => text.replace(/\[\[([A-Z][A-Z0-9_]*_\d+)\]\]/g, '($1)').replace(/⟦/g, '(').replace(/⟧/g, ')');
/** Unsichtbares heraus, dann fremde Platzhalter lesbar machen: ⟦NAME-1⟧ → (NAME-1), alte Form [[NAME_1]] → (NAME_1). Zum Erkennen; der Text selbst geht roh in sicherVerdecken. */
export const entschaerfen = (text) => klammern(ohneUnsichtbare(text));

/**
 * Straßen mit eigenem Straßenwort („Karl-Marx-Straße 5“, „Lange Straße 7“, „Straße des 17. Juni 5“, „Platz der Einheit 2“) ließ die gepinnte Maske
 * ohne Leck lesbar, denn sie verlangt das Straßenwort klein (Fund Private Akte und Datei-Organizer über HS5, 22.12.2026). Regel wie strassenSuchen in
 * der Familienakte #471; kommt die Maske mit dieser Regel hier an, kann der Teil weg. Kein verschachteltes Muster: vom Straßenwort aus höchstens
 * 120 Zeichen zurück, Teil für Teil. Rückgabe: Stellen { ab, bis }. Ohne Hausnummer bleibt es lesbar („Karl-Marx-Straße ist gesperrt“).
 */
const STRASSENWORT = /(?<![\p{L}\p{N}])(?:Straße|Strasse|STRASSE|STRAßE|straße|strasse|Str|STR|str|Weg|WEG|Allee|ALLEE|Platz|PLATZ|Gasse|GASSE|Ring|RING|Damm|DAMM|Ufer|UFER|Chaussee|CHAUSSEE)(?!\p{L})\.?/gu;
const HAUSNUMMER = '(?!(?:19|20)\\d{2}(?!\\d))\\d{1,4}(?:[ \\t]?[a-zA-Z](?![\\p{L}\\p{N}]))?(?:[ \\t]?[-/][ \\t]?\\d{1,4}[a-zA-Z]?(?![\\p{L}\\p{N}]))?(?![\\p{L}\\p{N}]|[.,:](?!\\d{5}[ \\t]+\\p{Lu})\\d|\\.[ \\t]*\\p{L}|[ \\t]*(?:%|€|Euro|EUR|Uhr|Prozent|Stück|Meter|km|m|cm|Tage?|Wochen?|Monate?|Jahre?|Stunden?|Minuten?|Personen|Plätze|von|bis)(?![\\p{L}]))';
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
const bremsenZurueck = (t) => t.replaceAll(STRICH, '-').replaceAll(LUECKE, ' ').replaceAll('\uE002', ',');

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
/** Vornamen aus maske.ts der Familienakte dba6a8c (2.28.137), unverändert. Die Maske dieser Fassung hält zwei beliebige große Wörter für einen Namen; in Dateinamen träfe
 *  das fast jeden („Urlaub_Ostsee.pdf“). Darum zählt ein solcher unsicherer Fund dort nicht; dafür gilt Vorname und ein oder zwei große Wörter danach („Mara_Testfeld“). Entfällt mit der neuen Maske (1.0.79). */
const VORNAMEN = new Set(`aaron achim ada adam adelheid adem adrian adriana agathe agnes ahmed ahmet aida aileen alan albert albrecht alena alessia alessandro alex alexa alexander alexandra
alexandru alexej alfons alfred ali alia alice alicia alina alisa allan alma alois alwin amalia amanda amelie amina amir amira ana anastasia andre andré andrea andreas
andrej andrzej andy anette angela angelika angelina anika anita anja anna annabell anne annegret anneke anneliese annelie annemarie annett annette annika ansgar antje
anton antonia antonio apollonia ariane arian arif arndt arne arno arnold arthur artur arved asad ashley astrid axel aylin ayse ayşe balthasar barbara bärbel bartosz
bastian beate beatrice beatrix ben benedikt benjamin bennet benno bent bernadette bernard bernd bernhard bert berta bertha bertold bertram bettina bianca bilal birgit
birte birthe björn bodo boris brigitta brigitte britt britta bruno burkhard camilla carina carl carla carlo carlos carmen carola carolin carolina caroline carsten caspar
catharina cathrin cecilia celina celine cem charlotte chiara chris christa christel christian christiane christina christine christof christoph christopher clara clarissa
claudia claus clemens conny constantin constanze cora cordula corina corinna cornelia cornelius cosima dagmar damian dana daniel daniela dariusz david davide deborah
denise dennis denis derya detlef detlev diana dieter dietmar dietrich dilara dimitri dirk dominic dominik dominique dora doreen doris dorit dorothea dorothee ebru eckart
eckhard edda edeltraud edgar edith eduard edwin egon ehsan eike ekkehard elena eleni eleonore elfriede elena elias elif elina elisa elisabeth elke ella ellen elli elmar
elsa else elvira emanuel emil emilia emilie emily emine emma emre enno enrico erhard eric erich erik erika erkan erna erwin esra esther eugen eva eveline evelyn ewa ewald
fabian fabienne fatima fatma felicitas felix ferdinand fernando finja finn fiona florian folkert frank franz franziska frauke fred frederik frederike frieda friedel
friedemann friederike friedhelm friedrich fritz gabi gabriel gabriela gabriele galina georg georgios gerald gerd gerda gerhard gerlinde germaine gernot gero gerrit
gertraud gertrud gesa gesine gina giovanni gisela giuseppe gitta gottfried götz grażyna greta grete gudrun guido günter günther gunnar gustav hakan halina hanna hannah
hannelore hannes hans hansjörg harald harry hartmut hasan hatice hauke hedda hedwig heidemarie heidi heidrun heike heiko heiner heino heinrich heinz helene helena helga
hella helge hellmut helmut helmuth henning henri henriette henrik henry herbert heribert hermann hermine herta hertha hilde hildegard hiltrud holger horst hubert hubertus
hugo hülya hussein ibrahim ida igor ilona ilse ilka ilva imke ina ines inga inge ingeborg ingo ingrid insa irene irina irma irmgard irmtraud isabel isabell isabella
isabelle ismail ivan ivana ivo iwan jaqueline jacqueline jakob jakub jan jana janina janine janna janne jannik jannis jannes jaroslaw jasmina jasper jean jeanette jella
jennifer jenny jens jeremias jerzy jessica jessika jette joachim joana jochen joel johan johann johanna johannes jolanta jonas jonathan jonna jörg jörn josef josefa
josefine josephine joseph joshua juan judith jule julia julian juliana juliane julius juri jürgen jurij jutta justin justus kai karen karim karin karina karl karla
karlheinz karola karolin karolina karoline karsten kaspar katarina katarzyna käte käthe katharina kathleen kathrin kati katja katrin kay kemal kerstin kevin kilian kim
kirsten kjell klaas klara klaus knut konrad konstantin konstanze korbinian kornelia krystyna kristian kristin kristina krzysztof kurt lara larissa lars lasse laura
laurenz laurin lea leah leander lena leni lennard lennart leo leon leona leonard leonhard leonie leonore leopold leyla liane lidia lilian liliana lilli lilly lina linda
linnea linus lisa lisbeth liselotte lorena lorenz lotta lotte louis louisa louise luca lucas lucia lucie ludger ludmila ludwig luis luisa luise luka lukas lutz lydia
madeleine magda magdalena maik maike maja makbule malgorzata malte malwina mandy manfred manja manuel manuela mara marc marcel marcin marco marcus marek mareike maren
margarete margaretha margit margitta margot margrit margret maria marian mariana marianne marie marieke mariele marija marika marina mario marion marisa marita marius
mariusz marko markus marlen marlene marlies marlis marta martha marthe martin martina marvin mathias mathilda mathilde matteo matthias mattis maurice max maxi maximilian
maximiliane maya mechthild mehmet meike melanie melina melissa meral merle merlin merve meta metin mia micha michael michaela michail michal michel michelle miguel mike
mikhail milan milena mila minna mira miriam mirko mirjam mohamed mohammad mohammed mona monika moritz muhammed murat mustafa myriam nadine nadja nancy natalia natalie
natascha nele nelli nermin nick niclas nico nicola nicolas nicole niels nikita niklas niko nikola nikolai nikolaus nils nina nino noah noel nora norbert nuray nuri oktay
olaf ole oleg olga oliver olivia omar onno orhan ortrud ortwin oskar osman oswald otmar ottilie otto özlem pablo pascal patricia patrick patrizia paul paula paulina
pauline pavel pawel peer peter petra philine philip philipp phillip pia pierre piotr rabea rafael raik raimund rainer ralf ralph ramona raphael raphaela rasmus rebecca
rebekka regina regine reiner reinhard reinhardt reinhold renate rené renee ricarda ricardo richard rita rieke robert roberto robin roderich roger roland rolf romina romy
ronald ronja ronny rosalie rosemarie rosina roswitha rüdiger rudi rudolf rupert ruth sabine sabrina salome salvatore samira samuel sandra sandro sara sarah sascha saskia
sebastian selin selina selma semra serdar sergej sergio serkan sibylle siegbert siegfried sieglinde siegmund siegrid sigmund sigrid silas silja silke silvana silvia
silvio simon simona simone sina sinan snežana sofia sofie solveig sönke sonja sophia sophie sören stefan stefanie steffen steffi stella stephan stephanie steve steven
stjepan stine susan susann susanna susanne suse sven svenja svetlana swantje swen sybille sylke sylvia sylwia tabea tamara tanja tarek tatjana tessa thea theodor theo
theresa therese theresia thies thilo thomas thore thorben thorge thorsten tilda till tillmann tilman tilo tim timm timo timon tina tino tjark tjorben tobias tom tomas
tomasz toni tore torben torge torsten traute traudel trude udo ulf uli ulla ulrich ulrike ursel ursula uschi uta ute utz uwe valentin valentina valerie vanessa vasile
vera verena verona veronika vicky victor viktor viktoria vincent vinzenz viola vitali vivian vivien volker volkmar walburga waldemar walter waltraud waltraut wanda werner
wiebke wieland wilfried wilhelm wilhelmine willi willy wilma winfried witold wladimir wojciech wolf wolfgang wolfram wulf xaver yannick yannik yannis yasemin yasmin yusuf
yvonne zbigniew zeynep zoe zofia`.split(/\s+/));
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
  const aus = zuordnen(glatt, lage, worte, erkennen(glatt), zurueck);
  for (const m of glatt.matchAll(/(?<![\p{L}\p{N}])\p{Lu}\p{L}+/gu)) {
    if (!VORNAMEN.has(m[0].toLocaleLowerCase('de'))) continue;
    const nach = /^(?: (?:von|van|de|zu|der|den))* \p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?/u.exec(glatt.slice(m.index + m[0].length, m.index + 120)); if (!nach) continue;
    const e = m.index + m[0].length + nach[0].length, ab = lage[m.index], bis = lage[e - 1] + 1;
    if (worte.some((w) => ab < w.bis && bis > w.ab) && !aus.some((x) => ab < x.bis && bis > x.ab)) aus.push({ ab, bis, typ: 'NAME', klar: glatt.slice(m.index, e) });
  }
  return aus;
}

/** Ergebnis der Maske auf dem geglätteten Text Zeichen für Zeichen den Stellen im Original zuordnen; lage[i] = Ort des Zeichens i. Klappt es nicht, gelten alle worte ganz. */
function zuordnen(glatt, lage, worte, r, zurueck, spalten = false) {
  const ganz = () => worte.map(({ ab, bis }) => ({ ab, bis, typ: 'NAME', klar: '' }));
  if (!r || !r.map || r.schonPseudonymisiert !== false || r.gestoppt) return ganz();
  const weiter = (s, p) => { for (const c of s.split('')) { if (/\s/.test(c)) { if (/\s/.test(glatt[p] || '')) p++; continue; } while (/\s/.test(glatt[p] || '')) p++; if ((glatt[p] || '').toLowerCase() !== c.toLowerCase()) return -1; p++; } return p; };
  const aus = []; let p = 0, icd = false;
  for (let teil of r.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, '').split(/(⟦[A-Z][A-Z0-9_]*-?\d+⟧)/)) {
    if (/^⟦/.test(teil) && teil in r.map) {
      const wert = r.map[teil]; while (/\s/.test(glatt[p] || '') && !/^\s/.test(wert)) p++;
      const e = weiter(wert, p); if (e < 0) return ganz();
      const ab = lage[p], bis = lage[e - 1] + 1; if (worte.some((w) => ab < w.bis && bis > w.ab)) {
        const unsicher = (r.unsicher || []).some((x) => x.replace(/\s+/g, ' ') === wert.replace(/\s+/g, ' '));
        if (!unsicher || spalten) aus.push({ ab, bis, typ: teil.slice(1, teil.lastIndexOf('-')), klar: glatt.slice(p, e) });
      }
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
  const aus = zuordnen(glatt, lage, zellen, erkennen(glatt), zurueck, true), namen = aus.filter((x) => /^(?:NAME|PERSON)$/.test(x.typ));
  const trifft = (z) => namen.some((x) => x.ab < z.bis && x.bis > z.ab), klarZeilen = new Set(zellen.filter(trifft).map((z) => z.zeile));
  for (const z of zellen) {
    if (trifft(z) || !klarZeilen.has(z.zeile)) continue;
    const roh = text.slice(z.ab, z.bis), vor = /^\s*(?:(?:Herrn?|Frau)[ \t]+)?(?:(?:Dr|Prof)\.[ \t]+)*/u.exec(roh)[0].length, klar = roh.slice(vor).replace(/[.,;:\s]+$/, '');
    if (!KEINE_PERSON.test(klar)) namen.push({ ab: z.ab + vor, bis: z.ab + vor + klar.length, typ: 'NAME', klar });
  }
  return namen;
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

/** Platzhalter für einen Wert: der vorhandene mit gleichem Wert und Art, sonst der nächste freie. */
function merker(map, typ, w) {
  const da = Object.keys(map).filter((x) => x.startsWith(`⟦${typ}-`)); let k = da.find((x) => map[x] === w);
  if (!k) { k = `⟦${typ}-${Math.max(0, ...da.map((x) => parseInt(x.slice(typ.length + 2), 10) || 0)) + 1}⟧`; map[k] = w; }
  return k;
}

/** Maske mit allem davor und danach. Straßen und Telefonnummern stehen währenddessen als ⟦S1⟧ da (wie Firmen als ⟦F1⟧), dann als ⟦ADRESSE-n⟧, ⟦TELEFON-n⟧. */
function maskiereMitSchutz(maskieren, P, text, profil, map, firmen) {
  const sub = (x) => maskiereMitSchutz(maskieren, P, firmen.schuetzen(x), profil, {});
  const datei = firmen ? dateiStellen(text, sub, firmen.zurueck) : [];
  if (firmen) datei.push(...spaltenStellen(text, sub, firmen.zurueck));
  if (datei.length) profil = { ...profil, personen: [...profil.personen, ...datei.filter((x) => x.klar && /^(?:NAME|PERSON)$/.test(x.typ)).map((x) => x.klar)] };
  const funde = []; let t = '', p = 0;
  for (const { ab, bis, typ } of [...datei, ...strassenStellen(hausKomma(text)), ...telefonStellen(text)].sort((a, b) => a.ab - b.ab)) {
    if (ab < p) continue;
    const w = text.slice(ab, bis); let i = funde.findIndex((x) => x.w === w && x.typ === typ); if (i < 0) i = funde.push({ w, typ }) - 1; t += text.slice(p, ab) + `⟦S${i + 1}⟧`; p = bis;
  }
  const r = maskieren(P, hausKomma(bremsenLoesen(t + text.slice(p))), { ...profil, zusatz: [...(profil.zusatz || []), ...grossNamen(text, profil.nieVerdecken)] }, map);
  if (!r.map || !(r.schonPseudonymisiert === false)) return r; // hält der Riegel in sicherVerdecken an
  const neu = Object.fromEntries(Object.entries(r.map).map(([k, w]) => [k, typeof w === 'string' ? bremsenZurueck(w) : w]));
  const marke = funde.map(({ w, typ }) => merker(neu, typ, w));
  const setzen = (x) => (typeof x === 'string' ? bremsenZurueck(x).replace(/⟦S(\d+)⟧/g, (z, i) => marke[i - 1] || z) : x);
  // Halb verdeckt („⟦TELEFON-1⟧ 9876543.“ aus „0049 171 9876543.“, oder zwei Nummern hintereinander): den Wert zurücksetzen und als Ganzes verdecken.
  let fertig = setzen(r.text); const halb = new Set();
  if (typeof fertig === 'string') fertig = fertig.replace(/(⟦TELEFON-\d+⟧)((?:[ /-]\d{2,})+)(?![\p{L}\p{N}]|[.,]\d)/gu, (z, k, rest, ab, alles) => {
    const w = neu[k] || '', ganz = w + rest, zahl = (x) => x.replace(/\D/g, '').length;
    // Neun Ziffern sind schon eine ganze Nummer – außer der Punkt am Satzende hat die letzte Gruppe abgetrennt („04321 98 76⟧ 54.“).
    if (zahl(w) >= 9 && !/[ /-]0\d\d+$/.test(w) && !(alles[ab + z.length] === '.' && zahl(ganz) <= 13)) return z;
    const st = restNummern(ganz); if (!st.length || st[0].ab !== 0 || st.at(-1).bis !== ganz.length) return z;
    halb.add(k); return ganz;
  });
  for (const k of halb) if (!(k in map) && !fertig.includes(k)) delete neu[k];
  for (const { ab, bis } of typeof fertig === 'string' ? restNummern(fertig).reverse() : []) fertig = fertig.slice(0, ab) + merker(neu, 'TELEFON', fertig.slice(ab, bis)) + fertig.slice(bis); // von hinten, dann bleiben die Lagen gültig
  return { ...r, text: fertig, leck: setzen(r.leck), map: neu };
}

/**
 * Klartext verdecken. firmen: { schuetzen, zurueck } aus firmenSchuetzen (setzt eigene Zeichen ⟦F1⟧, darum erst nach dem Entschärfen).
 * Rückgabe: { text, map, leck, gestoppt }. gestoppt → text ist leer, map unverändert, leck gesetzt: nichts darf hinaus.
 */
export function sicherVerdecken(o) {
  // Wirft die Maske, geht nichts hinaus. Ihr Fehlertext kann den Wert selbst enthalten (Fund HS-WPP, 22.12.2026): nie weitergeben, nie protokollieren.
  try { return verdeckenOhneNetz(o); } catch { return { text: '', map: o.map || {}, leck: FEHLER, gestoppt: true }; }
}
function verdeckenOhneNetz({ maskieren, P, firmen, text, profil, map = {} }) {
  const liste = (l) => (l || []).map(entschaerfen).filter((x) => x.length <= 300); // länger ist kein Name; ab etwa 10000 Zeichen wirft die Maske
  const p = { ...profil, personen: liste(profil.personen), stellen: liste(profil.stellen), nieVerdecken: liste(profil.nieVerdecken), zusatz: liste(profil.zusatz) };
  return mitUrschrift(klammern(String(text ?? '').replace(UNSICHTBAR, '')), map, (glatt, vorher) => {
    const r = maskiereMitSchutz(maskieren, P, firmen.schuetzen(klammern(glatt)), p, vorher, firmen);
    if (r.schonPseudonymisiert !== false) return { text: '', map, leck: GESTOPPT, gestoppt: true };
    return { text: firmen.zurueck(r.text).replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ''), map: r.map, leck: r.leck, gestoppt: false };
  });
}
