// Erzeugt aus Meine-Familienakte lib/family-memory.ts (Auszug) (tools/kalender-nachziehen.mjs). Nicht von Hand ändern.
// Auszug aus Meine-Familienakte lib/family-memory.ts: „export type ErinnerungsVorschlag“ bis vor „function exactDeadline“, unverändert (tools/kalender-nachziehen.mjs).
                                                                                              
const WOCHENTAGE = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];
const MONATE                         = { januar: 1, jänner: 1, jan: 1, februar: 2, feb: 2, märz: 3, maerz: 3, mär: 3, april: 4, apr: 4, mai: 5, juni: 6, jun: 6, juli: 7, jul: 7, august: 8, aug: 8, september: 9, sept: 9, sep: 9, oktober: 10, okt: 10, november: 11, nov: 11, dezember: 12, dez: 12 };
const MONAT_MUSTER = Object.keys(MONATE).sort((a, b) => b.length - a.length).map((m) => `${m}\\.?`).join("|");
// Ausgeschriebene Tage („ersten“ … „einunddreißigsten“), wie die Spracherkennung sie manchmal liefert.
const EINER = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"];
const ORDINAL                         = { erst: 1, zweit: 2, dritt: 3, viert: 4, fünft: 5, sechst: 6, siebt: 7, siebent: 7, acht: 8, neunt: 9, zehnt: 10, elft: 11, zwölft: 12, dreizehnt: 13, vierzehnt: 14, fünfzehnt: 15, sechzehnt: 16, siebzehnt: 17, achtzehnt: 18, neunzehnt: 19, zwanzigst: 20, dreißigst: 30, dreissigst: 30 };
for (let e = 1; e <= 9; e++) ORDINAL[`${EINER[e]}undzwanzigst`] = 20 + e;
ORDINAL.einunddreißigst = 31; ORDINAL.einunddreissigst = 31;
const ORDINAL_MUSTER = `(?:${Object.keys(ORDINAL).sort((a, b) => b.length - a.length).join("|")})(?:e[nrsm]?|e)?`;
function tagZahl(w        ) {
  if (/^\d+$/.test(w)) return Number(w);
  const stamm = w.toLowerCase().replace(/(?:en|er|es|em|e)$/, "");
  return ORDINAL[stamm] ?? NaN;
}
const ortsDatum = (d      ) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/**
 * Erkennt einen Erinnerungswunsch („erinnere mich“, „nicht vergessen“, „denk dran“) und einen Zeitpunkt in der Zukunft
 * (heute/morgen/übermorgen, Wochentag, Datum, „um 20 Uhr“). Ortszeit des Geräts. Nichts wird ohne Bestätigung angelegt.
 */
/** Plan 02.12.2026 P5 (Klaus: „Tagebucheintrag“ gesagt → ein Tagebucheintrag statt einer Erinnerung, ohne den großen Eingabeblock).
 *  Erkannt werden „Tagebuch“, „Tagebucheintrag“, „Eintrag ins Tagebuch“, „mach (mir) einen Tagebucheintrag“, „ins Tagebuch: …“ und
 *  „was habe ich heute gemacht“. Steht zugleich ein Erinnerungswunsch im Satz („erinnere mich …“), bleibt es eine Erinnerung.
 *  `rest` ist der Text ohne das Schlagwort am Anfang – das wird gespeichert. */
const TAGEBUCH_ANFANG = /^\s*(?:(?:bitte\s+)?(?:mach|mache|schreib|schreibe)\s+(?:mir\s+)?(?:bitte\s+)?(?:einen\s+|ein\s+|eine\s+|neuen\s+)?|(?:neuer|neuen)\s+)?(?:tagebuch(?:eintrag|-eintrag|\s+eintrag)?|eintrag\s+ins\s+tagebuch|ins\s+tagebuch)\b(?:\s+(?:machen|schreiben|anlegen))?\s*[:,.\-–]?\s*/i;
export function tagebuchAusText(text        )                                      {
  const t = text || "";
  if (/(erinner|nicht vergessen|wecke? mich)/i.test(t)) return { tagebuch: false, rest: t };
  const m = t.match(TAGEBUCH_ANFANG);
  if (m) return { tagebuch: true, rest: t.slice(m[0].length).replace(/^./, (c) => c.toUpperCase()) };
  if (/\b(?:eintrag\s+ins\s+tagebuch|ins\s+tagebuch\s+(?:schreiben|eintragen)|was\s+(?:habe|hab)\s+ich\s+heute\s+gemacht)\b/i.test(t)) return { tagebuch: true, rest: t.trim() };
  return { tagebuch: false, rest: t };
}
export function erinnerungAusText(text        , now       = new Date())                              {
  const wunsch = /(erinner|nicht vergessen|denk\w*\s+(?:mich\s+)?(?:da|d)?ran|wecke? mich)/i.test(text);
  const zeit = text.match(/\bum\s*(\d{1,2})(?:[:.](\d{2}))?\s*(?:uhr)?\b/i) || text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*uhr\b/i);
  let h = zeit ? Number(zeit[1]) : NaN, m = zeit && zeit[2] ? Number(zeit[2]) : 0;
  // „um halb drei“ (Klaus 18.11.2026): halb N = eine halbe Stunde vor N. Gesprochen ist fast immer der Tag gemeint, darum gilt eine
  // Stunde vor 7 als Nachmittag (halb drei → 14:30, halb acht → 07:30). Der Vorschlag steht zum Prüfen im Feld.
  const halbUhr = text.match(/\bum\s+halb\s+(\d{1,2}|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)\b/i);
  if (halbUhr) {
    const n = /^\d+$/.test(halbUhr[1]) ? Number(halbUhr[1]) : ["eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"].indexOf(halbUhr[1].toLowerCase()) + 1;
    if (n >= 1 && n <= 24) { h = n === 1 ? 12 : n - 1; if (h < 7) h += 12; m = 30; }
  }
  const dueTime = (zeit || halbUhr) && h >= 0 && h <= 23 && m <= 59 ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` : null;
  const tag = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // „in 5 Stunden“, „in 30 Minuten“, „in 3 Tagen“, „in einer Woche“ (Klaus 2026-11-05)
  const zahl = (w        ) => /^\d+$/.test(w) ? Number(w) : ({ einer: 1, einem: 1, eine: 1, ein: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, halben: 0.5, halbe: 0.5 }                          )[w.toLowerCase()] ?? NaN;
  const halb = /\bin\s+(?:einer\s+)?halben\s+stunde\b/i.test(text);
  const rel = halb ? ["", "30", "minuten"] : text.match(/\bin\s+(\d+|einer|einem|eine|ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|halben|halbe)\s+(minuten?|min|stunden?|std|tag(?:en)?|wochen?)\b/i);
  if (rel && Number.isFinite(zahl(rel[1]))) {
    const n = zahl(rel[1]), e = rel[2].toLowerCase();
    const ab = new Date(now.getTime() + (e.startsWith("min") ? n * 60000 : e.startsWith("st") ? n * 3600000 : e.startsWith("tag") ? n * 86400000 : n * 7 * 86400000));
    const genau = e.startsWith("min") || e.startsWith("st");
    return { wunsch, dueAt: ortsDatum(ab), dueTime: genau ? `${String(ab.getHours()).padStart(2, "0")}:${String(ab.getMinutes()).padStart(2, "0")}` : dueTime };
  }
  let datum                = null;
  // Gesprochene Daten (Klaus 09.11.: „das Datum erscheint von heute, nicht das gewählte“): die Spracherkennung schreibt
  // „am 15. November“, „am fünfzehnten November“, „15.11“ (ohne zweiten Punkt) oder „am zwanzigsten“. „um 10.30 Uhr“ ist eine Zeit.
  const setze = (t        , mon        , jahr         ) => {
    let d = new Date(jahr ?? tag.getFullYear(), mon - 1, t);
    if (jahr === undefined && d < tag) d = new Date(tag.getFullYear() + 1, mon - 1, t);
    if (d.getMonth() === mon - 1 && d.getDate() === t) datum = ortsDatum(d);
  };
  const monat = text.match(new RegExp(`(?<![\\p{L}\\d])(\\d{1,2}|${ORDINAL_MUSTER})\\.?\\s+(${MONAT_MUSTER})(?![\\p{L}])(?:\\s+(20\\d{2}))?`, "iu"));
  const dt = text.match(/(?<!\bum\s{0,2})(?<![\d.:])(\d{1,2})\.\s?(\d{1,2})(?:\.\s?(20\d{2})(?!\d)|\.(\d{2})(?![\d.:])|\.)?(?![\d:])(?!\s*uhr)/i);
  if (monat) setze(tagZahl(monat[1]), MONATE[monat[2].toLowerCase().replace(/\.$/, "")], monat[3] ? Number(monat[3]) : undefined);
  else if (dt) setze(Number(dt[1]), Number(dt[2]), dt[3] ? Number(dt[3]) : dt[4] ? 2000 + Number(dt[4]) : undefined);
  if (!datum) {
    // „am zwanzigsten“ / „am 20.“ ohne Monat: dieser Monat, sonst der nächste
    const nur = text.match(new RegExp(`\\bam\\s+(\\d{1,2}\\.|${ORDINAL_MUSTER})(?![\\p{L}\\d])`, "iu"));
    if (nur) {
      const t = tagZahl(nur[1].replace(/\.$/, ""));
      let d = new Date(tag.getFullYear(), tag.getMonth(), t);
      if (d < tag) d = new Date(tag.getFullYear(), tag.getMonth() + 1, t);
      if (t >= 1 && t <= 31 && d.getDate() === t) datum = ortsDatum(d);
    }
  }
  if (!datum && /(?<![a-zäöüß])übermorgen\b/i.test(text)) datum = ortsDatum(new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + 2));
  else if (!datum && /(?<![a-zäöüß])morgen\b/i.test(text)) datum = ortsDatum(new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + 1));
  else if (!datum && /\bheute\b/i.test(text)) datum = ortsDatum(tag);
  // „am nächsten Tag“, „am folgenden Tag“, „tags darauf“ (Klaus 18.11.2026): der Tag nach heute – stand vorher auf heute.
  if (!datum && /\b(?:nächsten|folgenden|darauffolgenden)\s+tag\b|\btags?\s+darauf\b/i.test(text)) datum = ortsDatum(new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + 1));
  if (!datum) {
    // Mit „am/nächsten/kommenden“ immer; der Wochentag allein („Dienstag um 10“) nur bei einem Erinnerungswunsch.
    const w = WOCHENTAGE.findIndex((n) => new RegExp(`\\b(?:am|nächsten|kommenden)\\s+${n}\\b`, "i").test(text) || (wunsch && new RegExp(`(?<![\\p{L}])${n}(?![\\p{L}])`, "iu").test(text)));
    if (w >= 0) { const plus = ((w - tag.getDay() + 7) % 7) || 7; datum = ortsDatum(new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + plus)); }
  }
  if (!wunsch && (!datum || datum <= ortsDatum(tag))) return null; // ohne Wunsch nur ein Datum in der Zukunft
  if (!datum) { // nur Uhrzeit oder gar nichts: heute, wenn die Uhrzeit noch kommt, sonst morgen
    const spaeter = dueTime && (h * 60 + m) > now.getHours() * 60 + now.getMinutes();
    datum = ortsDatum(dueTime && !spaeter ? new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + 1) : tag);
  }
  return { wunsch, dueAt: datum, dueTime };
}

/** Kurzer Titel für die Erinnerung: „Erinnere mich heute um 20 Uhr, Jens anzurufen“ → „Jens anzurufen“. */
export function erinnerungsTitel(text        ) {
  const roh = text.trim();
  const ohne = roh.replace(/^(?:bitte\s+)?(?:erinnere?|erinner)\s+mich\s*/i, "");
  if (ohne === roh) return roh.slice(0, 120); // kein „erinnere mich“: Text bleibt
  const t = ohne
    .replace(new RegExp(`^(?:(?:heute|morgen|übermorgen|am\\s+\\S+(?:\\s+(?:${MONAT_MUSTER})(?:\\s+20\\d{2})?)?|(?:${WOCHENTAGE.join("|")})|(?:${MONAT_MUSTER})(?:\\s+20\\d{2})?|in\\s+(?:einer\\s+)?\\S+\\s+\\S+|um\\s*\\d{1,2}(?:[:.]\\d{2})?\\s*(?:uhr)?|noch\\s+(?:ein)?mal|nochmal)[\\s,]*)+`, "iu"), "")
    .replace(/^(?:daran,?\s*|an\s+)?(?:dass\s+)?(?:ich\s+)?(?:noch\s+)?/i, "").replace(/[.!]+$/, "").trim();
  return (t || "Erinnerung").slice(0, 120);
}

