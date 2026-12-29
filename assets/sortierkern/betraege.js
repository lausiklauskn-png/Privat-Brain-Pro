// Erzeugt aus Datei-Organizer lib/betraege.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { vorzeichen, sollHabenSpalten, spalte } from "./vorzeichen.js";
import { betraegeImText, findeBrutto } from "./blp-betrag.js";
const BETRAG_ROLLEN = ["auszahlung", "zu-zahlen", "erstattung", "nachzahlung", "offen", "brutto", "netto", "verpflegung", "retoure", "mwst", "gebuehr", "beitrag", "sonstiges", "saldo-alt", "saldo-neu", "gutschriften", "belastungen", "lohnsteuer", "soli", "kirchensteuer", "sv-an"];
const ROLLE_ANZEIGE = {
  auszahlung: "Auszahlung",
  "zu-zahlen": "Zu zahlen",
  erstattung: "Erstattung",
  nachzahlung: "Nachzahlung",
  offen: "Offener Betrag",
  brutto: "Brutto",
  netto: "Netto",
  verpflegung: "Verpflegung",
  retoure: "Retoure",
  mwst: "MwSt",
  gebuehr: "Geb\xFChr",
  beitrag: "Beitrag",
  sonstiges: "Sonstiges",
  "saldo-alt": "Alter Saldo",
  "saldo-neu": "Neuer Saldo",
  gutschriften: "Summe Gutschriften",
  belastungen: "Summe Belastungen",
  lohnsteuer: "Lohnsteuer",
  soli: "Solidarit\xE4tszuschlag",
  kirchensteuer: "Kirchensteuer",
  "sv-an": "SV-Anteil Arbeitnehmer"
};
const rolleAnzeige = (r) => ROLLE_ANZEIGE[r] || r;
function rolleAus(v) {
  const t = (v || "").trim().toLowerCase();
  const k = BETRAG_ROLLEN.find((r) => r === t) || Object.entries(ROLLE_ANZEIGE).find(([, a]) => a.toLowerCase() === t)?.[0];
  return k || null;
}
const ENDSUMME = /(?:noch |insgesamt )?zu (?:be)?zahlen(?:der betrag)?|zahlbetrag|(?<!netto[- ]?)(?:(?:rechnungs)?end-?(?:betrag|summe)|(?:ab)?schluss-?(?:betrag|summe)|rechnungs-?(?:betrag|summe)|gesamt-?(?:betrag|summe)(?! der eink))|(?<!\p{L})m(?:ü|ue)ssen sie|sie m(?:ü|ue)ssen|(?:ü|ue)berweisen sie|zahlen sie|begleichen sie/iu;
const ZAHLEN_DANACH = /^\s*(?:€|eur(?:o)?)?[\s,]*(?:(?:ist|sind|bleiben|bleibt)\s)(?:(?!nicht)[^\d\n.!?]|\d{1,2}\.\s?|\d{4}(?!\d)){0,40}?zu (?:(?:be)?zahlen|(?:ü|ue)berweisen|begleichen|entrichten)(?!\p{L})/iu;
const BEITRAG = /(?<!\p{L})(?:(?:gesamt|jahres|halbjahres|vierteljahres|quartals|monats|versicherungs|mitglieds|folge|erst)-?)?(?:beitrag|pr(?:ä|ae)mie)(?!\p{L})/iu;
const NIE_HAUPT = /selbst-?(?:beteiligung|behalt)|(?:versicherungs|deckungs|invalidit(?:ä|ae)ts|todesfall|erlebensfall)-?summe|(?:h(?:ö|oe)chst|frei|grenz|pausch)-?betrag|lohn-?(?:anteil|kosten|nebenkosten)(?:\s+(?:im|am|des|vom)\s+\p{L}+)?|anzahlung(?!s)|streitwert|warenkorbwert|mindestbestellwert/iu;
const ROLLEN = [
  { rolle: null, muster: NIE_HAUPT },
  // Selbstbeteiligung, Versicherungssumme, Lohnanteil …: gehört zum Brief, ist aber nie einer seiner Beträge
  { rolle: "verpflegung", muster: /verpflegung/i },
  { rolle: "retoure", muster: /retoure|gutschrift|erstattet\b|r(?:ü|ue)ckerstattung/i },
  { rolle: "erstattung", muster: /(?<!\p{L})(?:(?:kosten|r(?:ü|ue)ck)?erstattung(?:sbetrag)?|zu erstatten|guthaben|(?:(?:teil|voll)?kasko|schaden|haftpflicht)?ersatzleistung|versicherungsleistung|entsch(?:ä|ae)digung(?:sbetrag|sleistung)?|(?:(?:ü|ue)berweisen|zahlen) wir (?:ihnen|dir)|wir (?:(?:ü|ue)berweisen|zahlen) (?:ihnen|dir)|(?:erstatten|verg(?:ü|ue)ten) wir|wir (?:erstatten|verg(?:ü|ue)ten))(?!\p{L})/iu },
  { rolle: "nachzahlung", muster: /(?<!\p{L})(?:nachzahlung|nachzuzahlen|nachforderung)(?!\p{L})/iu },
  { rolle: "offen", muster: /offener betrag|noch offen|offen(?:er)? (?:posten|summe)|r(?:ü|ue)ckstand|f(?:ä|ae)lliger betrag/i },
  { rolle: "auszahlung", muster: /(?<!\p{L})(?:auszahlung(?:sbetrag)?|ausgezahlt)(?!\p{L}|\s+an\b)/iu },
  { rolle: "mwst", muster: /mwst|(?<!\p{L})ust\b|umsatzsteuer|mehrwertsteuer/iu },
  { rolle: "brutto", muster: /gesamt-?brutto|brutto-?bez(?:ü|ue)ge|brutto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "netto", muster: /netto-?verdienst|netto-?bez(?:ü|ue)ge|netto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "zu-zahlen", muster: ENDSUMME },
  { rolle: "beitrag", muster: BEITRAG }
];
const GANZE_EURO = /* @__PURE__ */ new Set(["auszahlung", "zu-zahlen", "erstattung", "nachzahlung", "offen", "beitrag"]);
const NAH_VOR = /* @__PURE__ */ new Set(["auszahlung", "erstattung", "nachzahlung", "offen", "saldo-alt", "saldo-neu"]);
const KONTO_ROLLEN = [
  { rolle: "saldo-alt", muster: /alt(?:er)?\s+(?:konto)?(?:stand|saldo)|saldo\s+alt|saldovortrag|(?<!\p{L})vortrag|anfangs(?:saldo|bestand)|(?<!\p{L})(?:ü|ue)bertrag/iu, erste: true },
  { rolle: "saldo-neu", muster: /neu(?:er)?\s+(?:konto)?(?:stand|saldo)|saldo\s+neu|end-?saldo|schluss-?saldo|endbestand/i },
  { rolle: "gutschriften", muster: /summe\s+(?:der\s+)?(?:gutschriften|haben|eing(?:ä|ae)nge|einnahmen)|(?:gutschriften|haben)\s+(?:gesamt|insgesamt|summe)/i },
  { rolle: "belastungen", muster: /summe\s+(?:der\s+)?(?:belastungen|lastschriften|soll|ausg(?:ä|ae)nge|ausgaben)|(?:belastungen|soll)\s+(?:gesamt|insgesamt|summe)/i }
];
const TAUSEND = "[. \\u00a0\\u2007\\u2009\\u202f'\u2019\u2018\xB4]";
const GRUPPEN = `\\d{1,3}(?<t>${TAUSEND})\\d{3}(?:\\k<t>\\d{3})*`;
const MIT_CENT = new RegExp(`(?<!\\d)(?<!\\d[.,])(?:(?<g>${GRUPPEN}|\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\s?,(?<c>\\d{2})(?!\\d)|[.,](?<s>--?|[\u2013\u2014])(?![\\d-]))|(?<e>\\d{1,3}(?<u>[ ,.\\u00a0\\u2009\\u202f'\u2019])\\d{3}(?:\\k<u>\\d{3})*|\\d+)\\.(?<ec>\\d{2})(?!\\d|[.,]\\d|\\.(?=\\s*\\d))|(?<h>\\d{1,3}(?:\\.\\d{3})+),\\s(?<hc>\\d{2})(?![\\d]|[.,]\\d))`, "g");
const OHNE_CENT = new RegExp(`(?<![\\d.,])(?:${GRUPPEN}|\\d{1,7})(?![\\d]|[.,'\u2019]\\d|[.,]-)`, "g");
const KOMMA_FEHLT = /(?:summe|betrag|gesamt|zahlen|leistung|erstattung|zahlung|guthaben|beitrag|kosten)[ \t:]*(?:€|eur)?[ \t:]*(\d{4,9})(?![\d.,'’]|\s\d|\s?%)/giu, KOMMA_GRUND = "das Komma fehlt";
const WAEHRUNG_NACH = /^\s?(?:€|eur(?:o)?(?!\p{L}))/iu, WAEHRUNG_VOR = /(?:€|(?<!\p{L})eur(?:o)?)\s?[-−–]?\s?$/iu;
const EINHEIT_NACH = /^\s?(?:[%‰]|(?:prozent|[km]?wh|kwp?|kva|km(?:\/h)?|[cm]m|[km]?m[²³23®]|[cd]?m\^[23]|qm|cbm|ml|cl|hl|liter|ltr|kg|mg|gramm|tonnen?|zentner|ztr|st(?:ü|ue)cke?|stck|stk|std|stunden?|min(?:uten?)?|sek(?:unden?)?|tagen?|wochen|monaten?|jahren?|uhr|personen|punkten?|seiten?|kb|mb|gb|tb|mbit\/s|kcal|kj|volt|watt|amp(?:ere)?|ps|grad|°\s?c?|ct|cent)(?![\p{L}\d]))/iu, EINHEIT_BUCHSTABE = /^\s?[ghmt](?=\s|$|[.;)])/, LITER = /^\s?l(?=\s|$|[.,;)])/;
const EINHEIT_VOR = /(?<![\p{L}/])([km]?wh|m[²³23]|cbm|qm|kg|km|liter|ltr|st(?:ü|ue)ck|stk)\.?[\s:.)\]]*$/iu, STROM = /wh|m[³3]|cbm/i;
const ZAEHLER = /(?:z(?:ä|ae)hler-?(?:st(?:a|ä|ae)nd|wert|nummer|nr)\p{L}*|ablese(?:wert|stand)|(?:anfangs|end|alter|neuer)[- ]?(?:z(?:ä|ae)hler)?stand(?= z(?:ä|ae)hler)|zustandszahl|brennwert)/giu, KEIN_ZAEHLER = /kosten|preis|betrag|summe|entgelt|geb(?:ü|ue)hr|gutschrift|€|(?<!\p{L})eur/iu;
const VERBRAUCH = /(?:verbrauch|gewicht|menge|fl(?:ä|ae)che)[\s:.]*(?:(?:gesamt|insgesamt|(?:19|20)\d\d)[\s:.]*)*$/iu;
function menge(vor, nach) {
  if (EINHEIT_NACH.test(nach) || EINHEIT_BUCHSTABE.test(nach) && !(/^\s?h/.test(nach) && /saldo|kontostand|(?<!\d)\d{1,2}\.\d{1,2}\./i.test(vor))) return "";
  if (WAEHRUNG_NACH.test(nach) || WAEHRUNG_VOR.test(vor)) return null;
  if (LITER.test(nach)) return /^\s?l\s*[\d€]/.test(nach) || /summe|betrag|zahlen/i.test(vor) ? "dahinter steht \u201El\u201C \u2013 Liter oder ein Trennstrich?" : "";
  const z = [...vor.matchAll(ZAEHLER)].pop();
  if (z && !KEIN_ZAEHLER.test(vor.slice((z.index || 0) + z[0].length))) return "";
  const e = EINHEIT_VOR.exec(vor);
  if (e) {
    const davor = vor.slice(0, e.index);
    if (!/(?:(?<!\p{L})(?:je|pro|per|à)|\/)\s*$/iu.test(davor) && (!/\d[\s.]*$/.test(davor) || /(?<!\d)(?:19|20)\d\d\s*$/.test(davor))) return STROM.test(e[1]) || VERBRAUCH.test(davor) ? "" : `davor steht \u201E${e[1]}\u201C \u2013 vielleicht eine Menge`;
  }
  return VERBRAUCH.test(vor) ? "ohne Euro-Zeichen \u2013 vielleicht ein Verbrauch, kein Betrag" : null;
}
const STRICH = "[lIi|!/\\\\\xA6]";
const nurZiffern = (s) => s.replace(/\D/g, "");
const ganzText = (c) => `${String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, ".")},${String(c % 100).padStart(2, "0")}`;
const strichTabelle = (zeilen) => zeilen.filter((z) => z.includes("|")).length > 1;
function betragFunde(zeile, tabelle = false) {
  const z = zeile || "", aus = [];
  if (!/\d/.test(z)) return aus;
  const trenner = tabelle || (z.match(/\|/g) || []).length > 1;
  const dazu = (index, roh, ganz, cent2, ohneCent = false, zweifel = "") => {
    let start = index, sicher = !zweifel, grund = zweifel || void 0, vielleicht, ziffern = nurZiffern(ganz);
    const ende = index + roh.length, vor = z.slice(0, index), nach = z.slice(ende);
    if (ziffern.length > 9) return;
    const mg = menge(vor, nach);
    if (mg === "") return;
    const mehr = (davor) => Number(davor + ziffern) * 100 + Number(cent2);
    const drei = /^\d{3}(?!\d)/.test(ganz);
    const strich = "davor steht ein Strich, vielleicht eine gelesene 1";
    let m;
    if (drei && !ohneCent && (m = new RegExp(`(?<![\\p{L}\\d.,])(?:(\\d{1,3})\\s|${STRICH})\\.\\s?$`, "u").exec(vor))) {
      ziffern = (m[1] || "1") + ziffern;
      start = index - m[0].length;
    } else if (drei && !ohneCent && (m = /(?<![\d,]|(?<!\.)\.)(\d{1,3})(?:\.\.|[·•])$/.exec(vor))) {
      sicher = false;
      grund = "der Tausenderpunkt ist nicht sauber zu lesen";
      vielleicht = mehr("");
      ziffern = m[1] + ziffern;
      start = index - m[0].length;
    } else if (/[.,]$/.test(vor) && !/(?:\.\s?){2,}$/.test(vor)) {
      sicher = false;
      grund = "der Anfang des Betrags ist nicht lesbar";
      if (drei) vielleicht = mehr("1");
    } else if (drei && (m = /(?<![\d,]|(?<!\.)\.)(\d{1,3})\.\s$/.exec(vor))) {
      const davor = vor.slice(0, m.index).trim();
      if (!davor || /(?<!\p{L})(?:am|vom|zum|bis|nr\.?|pos\.?|position|den|der|dem|punkt)$/iu.test(davor)) {
        sicher = false;
        grund = "L\xFCcke nach dem Punkt \u2013 geh\xF6rt die Zahl davor zum Betrag?";
        vielleicht = mehr(m[1]);
      } else {
        ziffern = m[1] + ziffern;
        start = m.index;
      }
    } else if ((m = /(?<![\d.,])\d{1,3}\.(\d{1,2})\s$/.exec(vor)) && m[1].length + ganz.search(/\D|$/) === 3) {
      sicher = false;
      grund = "L\xFCcke mitten in der Zahl";
    } else if (drei && (m = new RegExp(`(?<![\\p{L}\\d])(${STRICH})\\s?$`, "u").exec(vor)) && !(m[1] === "|" && trenner) && !(m[1] === "l" && /\d\s?l\s$/.test(vor))) {
      sicher = false;
      grund = strich;
      vielleicht = mehr("1");
    } else if (/\p{L}$/u.test(vor) && !/(?:(?<!\p{L})(?:eur|euro|dm|chf|x|à)|\d\s?x)$/iu.test(vor)) {
      sicher = false;
      grund = "klebt an einem Buchstaben \u2013 vielleicht unvollst\xE4ndig gelesen";
    } else if (!ohneCent && (m = /^(\d{1,3}) (\d{3})/.exec(ganz)) && !/^0/.test(ganz)) {
      sicher = false;
      grund = `\u201E${m[1]}\u201C davor kann ein Tausender oder die Menge sein`;
      vielleicht = Number(ziffern.slice(m[1].length)) * 100 + Number(cent2);
    }
    if (ohneCent && /^[.,][OoQIl\d]/.test(nach)) {
      sicher = false;
      grund = "ein Buchstabe steht in der Zahl";
    }
    if (mg && sicher) {
      sicher = false;
      grund = mg;
    }
    if (ohneCent && /^\d{4,}$/.test(ganz) && (grund === KOMMA_GRUND || ganz.length > 4)) {
      sicher = false;
      grund = KOMMA_GRUND;
      vielleicht = Number(ganz);
    }
    const cent = Number(ziffern) * 100 + Number(cent2), glatt = start === index && /^\d[\d.\s'’‘´]*,\d{2}$/.test(roh);
    aus.push({ cent, index: start, ende, text: glatt ? roh.replace(/\s+(?=,)/g, "").replace(/[\s'’‘´]/g, ".") : ganzText(cent), vz: vorzeichen(z, start, ende), sicher, ...grund ? { grund } : {}, ...vielleicht !== void 0 ? { vielleicht } : {}, ...ohneCent ? { ohneCent: true } : {} });
  };
  for (const m of z.matchAll(MIT_CENT)) {
    const g = m.groups, i = m.index || 0;
    if (g.ec && nurZiffern(g.e).length < 4 && !WAEHRUNG_NACH.test(z.slice(i + m[0].length)) && !WAEHRUNG_VOR.test(z.slice(0, i))) continue;
    dazu(i, m[0], g.g || g.e || g.h, g.c || g.ec || g.hc || "00", false, g.h && !WAEHRUNG_NACH.test(z.slice(i + m[0].length)) ? "L\xFCcke hinter dem Komma" : "");
  }
  for (const m of z.matchAll(KOMMA_FEHLT)) {
    const i = (m.index || 0) + m[0].length - m[1].length;
    if (!/^(?:19|20)\d\d$/.test(m[1]) && !aus.some((f) => i < f.ende && i + m[1].length > f.index)) dazu(i, m[1], m[1], "00", true, KOMMA_GRUND);
  }
  if (/€|eur/i.test(z)) for (const m of z.matchAll(OHNE_CENT)) {
    const i = m.index || 0, ende = i + m[0].length, nach = z.slice(ende);
    if (aus.some((f) => i < f.ende && ende > f.index)) continue;
    if (/^(?:\s?(?:€|eur(?:o)?))?\s?\d/i.test(nach) && aus.some((f) => f.index >= ende && /^[\s€eurEURO]*$/.test(z.slice(ende, f.index)) && !WAEHRUNG_NACH.test(z.slice(f.ende)))) continue;
    if (WAEHRUNG_NACH.test(nach) && !/^\s?(?:€|euro?)\s?\//i.test(nach) || WAEHRUNG_VOR.test(z.slice(0, i))) dazu(i, m[0], m[0], "00", true);
  }
  aus.sort((a, b) => a.index - b.index);
  for (const f of aus) {
    const m = /^(\d{1,3})\s(\d{3})\s?[,.]/.exec(z.slice(f.index, f.ende));
    if (!m) continue;
    const einzel = f.cent % 1e5;
    if (einzel && aus.some((x) => x !== f && (x.cent === einzel || x.cent === einzel * Number(m[1])))) {
      f.cent = einzel;
      f.index += m[1].length + 1;
      f.text = ganzText(einzel);
      f.sicher = true;
      delete f.grund;
      delete f.vielleicht;
    }
  }
  return aus;
}
let letzte = null;
function textFunde(text) {
  const t = (text || "").replace(/\r/g, "");
  if (letzte?.text === t) return letzte.funde;
  const zeilen = t.split("\n"), tab = strichTabelle(zeilen), funde = zeilen.flatMap((z, zeile) => betragFunde(z, tab).map((f) => ({ ...f, zeile })));
  const sichere = funde.filter((f) => f.sicher && f.cent > 0), klar = new Set(sichere.map((f) => f.cent));
  const belegt = (c, f) => {
    if (klar.has(c)) return "steht noch einmal klar im Text";
    if (c < 1e3) return "";
    const mitte = sichere.findIndex((x) => x.zeile > f.zeile || x.zeile === f.zeile && x.index > f.index), bis = mitte < 0 ? sichere.length : mitte, um = sichere.slice(Math.max(0, bis - 8), bis + 8).map((x) => x.cent);
    if (um.some((a, i) => um.some((b, j) => j > i && (a + b === c || Math.abs(a - b) === c)))) return "geht mit den Betr\xE4gen daneben auf";
    if (um.some((a) => [0.19, 0.07].some((q) => Math.abs(a - c * q) <= 1 || Math.abs(a - c * q / (1 + q)) <= 1))) return "passt zur Steuer";
    let s = 0;
    for (let i = bis - 1, n = 1; i >= Math.max(0, bis - 20); i--, n++) if ((s += sichere[i].cent) === c && n > 2) return "ist die Summe der Positionen davor";
    return "";
  };
  for (const f of funde.filter((x) => !x.sicher && x.vielleicht !== void 0)) {
    const anders = belegt(f.vielleicht, f), so = f.ohneCent ? "" : belegt(f.cent, f);
    if (!anders === !so) continue;
    if (anders) {
      f.cent = f.vielleicht;
      f.text = ganzText(f.cent);
      delete f.ohneCent;
    }
    f.sicher = true;
    f.grund = `${ganzText(f.cent)} ${anders || so}`;
    delete f.vielleicht;
  }
  letzte = { text: t, funde };
  return funde;
}
const ABZUG = /(?<!\p{L})(?:abz(?:ü|ue)glich|abzgl\.?|minus|\.\/\.|selbst(?:beteiligung|behalt)|eigen(?:anteil|beteiligung)|(?:geleistete\s+)?(?:anzahlung|vorauszahlung|abschl(?:a|ä)g)\p{L}*|(?:schon|bereits)\s+(?:bezahlt|gezahlt|geleistet))/iu;
const ERGEBNIS = /(?<!\p{L})(?:\p{L}*leistung|erstattung(?:sbetrag)?|auszahlung(?:sbetrag)?|zahlbetrag|endbetrag|endsumme|restbetrag|verbleib\p{L}*|noch zu zahlen|zu zahlen(?:der betrag)?|nachzahlung|guthaben|offener betrag|ergibt|=)(?!\p{L})/iu;
const SUMMENWORT = /summe|gesamt|kosten|betrag|schaden|rechnung|preis|brutto|total/i;
function rechenprobe(text, art) {
  const aus = /* @__PURE__ */ new Map();
  if (/kontoauszug/i.test(art || "")) return aus;
  const funde = textFunde(text).filter((f) => f.cent > 0 && !f.ohneCent), zeilen = (text || "").replace(/\r/g, "").split("\n");
  if (funde.length < 3 || funde.length > 400) return aus;
  const alle = [...new Set(funde.map((f) => f.cent))], fast = (a, b) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * 5e-4);
  const vor = (f) => {
    const v = zeilen[f.zeile].slice(0, f.index), i = funde.filter((x) => x.zeile === f.zeile && x.ende <= f.index).pop();
    return i ? v.slice(i.ende) : v;
  };
  const erklaert = (rest, ohne) => {
    const n = alle.filter((c) => !ohne.includes(c));
    return n.some((a) => fast(a, rest)) || n.length <= 60 && n.some((a, i) => n.slice(i + 1).some((b) => fast(a + b, rest) || fast(Math.abs(a - b), rest)));
  };
  const melden = (cents, satz) => {
    for (const c of cents) if (!aus.has(c)) aus.set(c, satz);
  };
  const suche = (re, nie) => funde.filter((f) => {
    const v = vor(f);
    return re.test(v) && !(nie && nie.test(v));
  }).pop();
  const netto = suche(/(?<!\p{L})netto(?:-?betrag|summe)?(?!\p{L})/iu), mwst = suche(/mwst|(?<!\p{L})ust\b|umsatzsteuer|mehrwertsteuer/iu, /inkl|enthalten|einschl/i), brutto = suche(/(?<!\p{L})(?:brutto(?:-?betrag|summe)?|rechnungsbetrag|gesamtbetrag|endbetrag|zu zahlen)(?!\p{L})/iu, /netto/i);
  if (netto && mwst && brutto && brutto.zeile >= netto.zeile && !alle.some((c) => fast(netto.cent + mwst.cent, c)) && !fast(netto.cent + mwst.cent + funde.slice(funde.indexOf(mwst) + 1, funde.indexOf(brutto)).reduce((a, f) => a + f.cent, 0), brutto.cent) && !erklaert(Math.abs(brutto.cent - netto.cent - mwst.cent), [netto.cent, mwst.cent, brutto.cent])) {
    const saetze = [0.19, 0.07, 0.16, 0.05], zumNetto = saetze.some((q) => Math.abs(mwst.cent - netto.cent * q) <= 2), zumBrutto = saetze.some((q) => Math.abs(mwst.cent - brutto.cent * q / (1 + q)) <= 2);
    if (zumNetto || zumBrutto) melden(zumNetto ? [brutto.cent] : [netto.cent], `Netto ${ganzText(netto.cent)} + MwSt ${ganzText(mwst.cent)} ergibt nicht ${ganzText(brutto.cent)}`);
  }
  for (let i = 1; i < funde.length - 1; i++) {
    if (!ABZUG.test(vor(funde[i])) || ABZUG.test(vor(funde[i - 1]))) continue;
    const summe = funde[i - 1];
    let abzug = 0, j = i;
    while (j < funde.length && ABZUG.test(vor(funde[j]))) abzug += funde[j++].cent;
    const erg = funde[j];
    if (!erg || erg.zeile - funde[j - 1].zeile > 3 || funde[i].zeile - summe.zeile > 3 || !ERGEBNIS.test(vor(erg))) continue;
    const abzuege = funde.slice(i, j).map((f) => f.cent), rest = Math.abs(summe.cent - abzug);
    if (fast(rest, erg.cent) || alle.some((c) => c !== erg.cent && fast(Math.abs(c - abzug), erg.cent)) || erklaert(Math.abs(rest - erg.cent), [summe.cent, erg.cent, ...abzuege])) continue;
    let lauf = 0;
    if (funde.slice(Math.max(0, i - 15), i).reverse().some((f) => fast(Math.abs((lauf += f.cent) - abzug), erg.cent))) continue;
    const fehlt = Math.abs(summe.cent - abzug - erg.cent);
    if (!(fehlt >= 1e5 && fast(fehlt % 1e5, 0)) && !(abzug < summe.cent && SUMMENWORT.test(vor(summe)))) continue;
    melden([summe.cent, erg.cent], `${ganzText(summe.cent)} \u2212 ${ganzText(abzug)} ergibt nicht ${ganzText(erg.cent)}`);
  }
  return aus;
}
let zweitText = null, zweitFunde = [];
const zweiter = (t) => {
  if (zweitText !== t) {
    zweitFunde = betraegeImText(t);
    zweitText = t;
  }
  return zweitFunde;
};
const ZWEI_LESARTEN = "zwei Lesarten:";
const lesarten = (a, b) => `${ZWEI_LESARTEN} ${ganzText(a)} oder ${ganzText(b)}`;
function zweiteLesart(text, f) {
  if (!f.sicher || f.grund) return "";
  const x = zweiter(text).find((y) => y.zeile === f.zeile && y.start < f.ende && y.ende > f.index);
  if (!x || x.sicher) return "";
  const anders = [x.cent, x.andere, x.moeglich].find((c) => typeof c === "number" && c !== f.cent);
  return x.kurz && x.andere === void 0 || anders === void 0 ? "" : x.kurz || x.cent === null || x.cent !== f.cent ? lesarten(f.cent, anders) : "";
}
const ABGEZOGEN = /abz(?:ü|ue)gl|abzgl|minus|abschl(?:a|ä)g|(?:an|voraus|teil)-?zahlung|(?:be|ge)zahlt|geleistet|erhalten|nachlass|rabatt|skonto|gutschrift|eigenanteil|selbst(?:behalt|beteiligung)/i, REST = /noch|rest|verbleib/i;
function zweiteEndsumme(text, cent, wort = "") {
  const t = (text || "").replace(/\r/g, ""), b = findeBrutto(t);
  let c = b.cents;
  if (c === null) {
    const x = b.hinweis ? zweiter(t).find((y) => y.grund === b.hinweis && !y.schwach) : void 0;
    if (!x || x.cent === cent || x.andere === cent || textFunde(t).some((f) => f.cent === cent && !!f.grund && f.sicher && f.zeile === x.zeile && f.index < x.ende && f.ende > x.start)) return "";
    c = x.moeglich ?? x.cent;
  } else if (!b.viaKeyword) return "";
  if (c === cent || !c) return "";
  const zeilen = t.split("\n"), funde = textFunde(t).filter((f) => f.cent > 0), je = (f) => beschriftung(zeilen, funde.filter((x) => x.zeile === f.zeile), f, f.zeile).text;
  const dort = funde.filter((f) => f.cent === c);
  if (dort.length && dort.every((f) => /(?<!\p{L})netto|zwischen-?summe/iu.test(je(f)) && !/brutto/i.test(je(f)))) return "";
  const bei = zweiter(t).filter((y) => y.cent === c);
  if (bei.length && bei.every((y) => menge(y.zeilentext.slice(0, y.start), y.zeilentext.slice(y.ende)) === "")) return "";
  if ([0.19, 0.07].some((q) => Math.abs(c * (1 + q) - cent) <= 2)) return "";
  if (c > cent) {
    const rest = c - cent, ab = funde.filter((f) => f.cent !== c && f.cent !== cent && (ABGEZOGEN.test(je(f)) || REST.test(wort))).map((f) => f.cent), eins = [...new Set(ab)];
    if (eins.includes(rest) || ab.length > 1 && [ab, eins].some((l) => l.reduce((x, y) => x + y, 0) === rest)) return "";
  }
  const unten = funde.map((f) => f.cent).lastIndexOf(cent);
  let oben = unten;
  while (oben >= 0 && funde[oben].cent !== c) oben--;
  if (oben >= 0) {
    let s = 0;
    for (let i = unten - 1; i > oben; i--) if ((s += funde[i].cent) === Math.abs(c - cent)) return "";
  }
  return lesarten(cent, c);
}
const WORT = /\p{L}{2,}/u, ohneWaehrung = (t) => t.replace(/(?<!\p{L})(?:eur(?:o)?|dm|chf)(?!\p{L})/giu, " ");
function beschriftung(zeilen, inZeile, f, zeile) {
  const z = zeilen[zeile], vorher = inZeile[inZeile.indexOf(f) - 1], knapp = (t) => t.replace(/(?:[.·_…]\s?){3,}|\s{3,}/g, "  ");
  const eigen = knapp(z.slice(vorher ? vorher.ende : 0, f.index));
  if (WORT.test(ohneWaehrung(eigen))) return { text: eigen, darueber: false };
  const rest = inZeile.reduceRight((t, x) => t.slice(0, x.index) + " " + t.slice(x.ende), z);
  if (WORT.test(ohneWaehrung(rest))) return { text: eigen, darueber: false };
  let i = zeile - 1;
  while (i >= 0 && zeile - i <= 2 && !zeilen[i].trim()) i--;
  const kopf = i >= 0 ? zeilen[i] : "";
  if (zeile - i > 2 || !WORT.test(kopf) || /\d,\d{2}/.test(kopf) || kopf.trim().length > 120) return { text: eigen, darueber: false };
  const spalten = [...kopf.matchAll(/[^\s|](?:[^|\s]|\s(?!\s|\|))*/g)].map((m) => ({ t: m[0].trim(), a: m.index || 0, e: (m.index || 0) + m[0].length }));
  if (spalten.length === inZeile.length) return { text: spalten[inZeile.indexOf(f)].t, darueber: true };
  if (inZeile.length === 1 && spalten.length === 1) return { text: spalten[0].t.slice(-60), darueber: true };
  const abstand = (s) => Math.max(0, s.a - f.ende, f.index - s.e), nah = spalten.reduce((x, y) => abstand(y) < abstand(x) ? y : x);
  return abstand(nah) <= 2 ? { text: nah.t, darueber: true } : { text: eigen, darueber: false };
}
const centText = (c) => `${(c / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} \u20AC`;
const centAus = (wert) => {
  const t = (wert || "").replace(/€|(?<!\p{L})eur(?:o)?(?!\p{L})/giu, " ").replace(/^\s*([−–-])\s+/, "$1").trim();
  const m = new RegExp(`^([\u2212\u2013+-])?(${GRUPPEN}|\\d{1,3}(?:,\\d{3})+(?=,\\d{2}$)|\\d+)(?:[.,](\\d{1,2}))?$`).exec(t.replace(/(\d)\s*([.,])\s*(?=\d)/g, "$1$2"));
  if (m) {
    if (!m[4] && /^\d{5,}$/.test(m[2])) return null;
    const z = nurZiffern(m[2]);
    return z.length > 9 ? null : (/[−–-]/.test(m[1] || "") ? -1 : 1) * (Number(z) * 100 + Number((m[4] || "0").padEnd(2, "0")));
  }
  const roh = (wert || "").replace(/\s+/g, " ").trim(), a = betragFunde(roh), f = a.concat(betragFunde(t)), eins = f.length ? f[0] : null;
  if (/\d/.test(a.reduceRight((x, y) => x.slice(0, y.index) + x.slice(y.ende), roh))) return null;
  if (!eins || f.some((x) => !x.sicher || x.cent !== eins.cent)) return null;
  return (f.some((x) => x.vz < 0) || /^[−–-]/.test(t) ? -1 : 1) * eins.cent;
};
function hauptRolle(art, betraege, gehalt = false) {
  const hat = (r) => betraege.some((b) => b.rolle === r);
  const a = (art || "").toLowerCase();
  if (gehalt || /abrechnung/.test(a) && hat("auszahlung")) return hat("auszahlung") ? "auszahlung" : void 0;
  if (/mahnung|zahlungserinnerung/.test(a)) return hat("offen") ? "offen" : hat("zu-zahlen") ? "zu-zahlen" : void 0;
  if (/bescheid/.test(a)) return hat("erstattung") ? "erstattung" : hat("nachzahlung") ? "nachzahlung" : hat("zu-zahlen") ? "zu-zahlen" : void 0;
  if (/rechnung|beleg|quittung|kassenbon/.test(a) && !/abrechnung/.test(a)) return hat("zu-zahlen") ? "zu-zahlen" : /rechnung/.test(a) && hat("beitrag") ? "beitrag" : void 0;
  if (/kontoauszug/.test(a) && !globalThis.__kontoauszugAlt) return hat("saldo-neu") ? "saldo-neu" : void 0;
  if (/vertrag|versicherung|police/.test(a)) return hat("beitrag") ? "beitrag" : hat("zu-zahlen") ? "zu-zahlen" : void 0;
  const reihe = /brief/.test(a) ? ["zu-zahlen", "erstattung", "nachzahlung", "beitrag"] : /abrechnung/.test(a) ? ["nachzahlung", "erstattung", "zu-zahlen"] : /aufforderung/.test(a) ? ["zu-zahlen", "nachzahlung"] : [];
  if (reihe.length) return reihe.find(hat);
  return void 0;
}
function betraegeLesen(text, art) {
  const funde = /* @__PURE__ */ new Map(), jeZeile = /* @__PURE__ */ new Map();
  for (const f of textFunde(text)) jeZeile.set(f.zeile, [...jeZeile.get(f.zeile) || [], f]);
  const konto = /kontoauszug/i.test(art || "") && !globalThis.__kontoauszugAlt;
  const rollen = konto ? KONTO_ROLLEN : ROLLEN, zeichen = !globalThis.__vorzeichenAlt;
  let sp = null;
  const beitraege = [];
  let wechsel = false;
  const zeilen = (text || "").replace(/\r/g, "").split("\n");
  zeilen.forEach((z, idx) => {
    if (zeichen) {
      const k = sollHabenSpalten(z);
      if (k && !/\d,\d{2}/.test(z)) {
        sp = k;
        return;
      }
    }
    if (/^\s*[|\s]*\d{1,2}\.\d{1,2}\.(?:\d{2,4})?\s/.test(z)) return;
    for (const m of jeZeile.get(idx) || []) {
      const schild = beschriftung(zeilen, jeZeile.get(idx) || [], m, idx), vor = schild.text.slice(-60), nach = z.slice(m.ende, m.ende + 6);
      if (/\*\*/.test(vor.slice(-14)) || /^\s*DM\b/i.test(nach)) continue;
      let best = null, ende = -1;
      for (const r of rollen) {
        const l = [...vor.matchAll(new RegExp(r.muster.source, r.muster.flags.includes("u") ? "giu" : "gi"))].pop();
        if (l && (!best || (l.index || 0) + l[0].length > ende)) {
          best = { r, pos: l.index || 0 };
          ende = (l.index || 0) + l[0].length;
        }
      }
      if (!konto && best?.r.rolle !== null && ZAHLEN_DANACH.test(z.slice(m.ende))) best = { r: ROLLEN.find((x) => x.rolle === "zu-zahlen"), pos: 0 };
      if (schild.darueber && best && (best.r.rolle === "brutto" || best.r.rolle === "netto" || best.r.rolle === "mwst")) continue;
      if (/verf(?:ü|ue)gbar/i.test(vor)) continue;
      if (!best || !best.r.rolle || m.ohneCent && !GANZE_EURO.has(best.r.rolle)) continue;
      if (best.r.rolle === "beitrag") {
        if (/(?<!\p{L})(?:bisher\p{L}*|alte[rn]?|vorjahr\p{L}*|statt|um)(?!\p{L})[^\p{L}]*$/iu.test(vor)) continue;
        const neu = /^\s*(?:€|eur(?:o)?)?\s*(?:\([^)]*\)\s*)?(?:(?:pro|im|je) \p{L}+\s+)?auf\s+(?:jetzt |nun |künftig )?(?:€|eur)?\s*$/iu, n = (jeZeile.get(idx) || []).find((x) => x.index >= m.ende);
        if (n && neu.test(z.slice(m.ende, n.index))) {
          beitraege.push(n.cent);
          funde.set("beitrag", { cent: n.cent, zeile: z.trim().slice(0, 80), idx, sicher: n.sicher, grund: n.grund });
          continue;
        }
        if (/(?<!\p{L})von\s*(?:€|eur)?\s*$/iu.test(vor) && /erh(?:ö|oe)h|steig|(?:ä|ae)nder|sink|senk|anpass/i.test(`${zeilen[idx - 1] || ""} ${z}`)) wechsel = true;
        if ((jeZeile.get(idx) || []).some((x) => x !== m && x.index > m.index && !WORT.test(ohneWaehrung(z.slice(m.ende, x.index))))) wechsel = true;
        beitraege.push(m.cent);
      } else if (!konto && /^\s*(?:€|eur(?:o)?)?\s*(?:je|pro)(?!\p{L})/iu.test(`${z.slice(m.ende)} ${zeilen[idx + 1] || ""}`) && GANZE_EURO.has(best.r.rolle)) continue;
      const betragC = m.cent;
      if (!betragC) continue;
      const s = zeichen ? m.vz || (sp ? spalte(sp, m.index, m.ende) : 0) : 0;
      const c = s < 0 ? -betragC : betragC;
      const alt = funde.get(best.r.rolle);
      const rest = vor.slice(best.pos).replace(new RegExp(best.r.muster.source, best.r.muster.flags), "").replace(/(?<!\p{L})(?:von|in h(?:ö|oe)he|inkl|einschl\p{L}*|mwst|ust|brutto|betrag|insgesamt|zu (?:ihren|meinen) gunsten)(?!\p{L})/giu, " "), nah = NAH_VOR.has(best.r.rolle) && !WORT.test(ohneWaehrung(rest));
      if (!alt || (alt.sicher !== m.sicher ? m.sicher : alt.nah !== nah ? nah : !best.r.erste)) funde.set(best.r.rolle, { cent: c, zeile: z.trim().slice(0, 80), idx, sicher: m.sicher, grund: m.grund, nah, fund: m });
    }
  });
  const bei = funde.get("beitrag"), ganz = /gesamt|inkl|einschl|zu zahl/i;
  if (bei && /rechnung/i.test(art || "") && !ganz.test(bei.zeile) && !/(?:jahres|versicherungs)-?(?:beitrag|pr(?:ä|ae)mie)/i.test(bei.zeile)) {
    bei.sicher = false;
    bei.grund || (bei.grund = "einzelner Beitrag in einer Rechnung");
  }
  if (bei && (wechsel || new Set(beitraege).size > 1 && !ganz.test(bei.zeile))) {
    bei.sicher = false;
    bei.grund || (bei.grund = "mehrere Beitr\xE4ge im Text");
  }
  const probe = konto ? /* @__PURE__ */ new Map() : rechenprobe(text, art);
  const t = (text || "").replace(/\r/g, ""), zweit = (rolle, f) => konto ? "" : f.fund && zweiteLesart(t, f.fund) || (rolle === "zu-zahlen" ? zweiteEndsumme(t, Math.abs(f.cent), f.zeile) : "");
  return [...funde.entries()].map(([rolle, f]) => {
    const zweifel = (f.sicher ? "" : f.grund) || probe.get(Math.abs(f.cent)) || zweit(rolle, f) || "";
    return { rolle, cent: f.cent, quelle: "regel", sicher: f.sicher && !zweifel, grund: `\u201E${f.zeile}\u201C${zweifel ? ` \u2013 ${zweifel}, bitte pr\xFCfen` : ""}` };
  });
}
function betragImText(text, cent) {
  const f = textFunde(text);
  return f.length ? f.some((x) => x.sicher && x.cent === Math.abs(cent)) : null;
}
function betraegeMitKi(text, vorhanden, ki) {
  const alt = vorhanden || [], du = alt.filter((b) => b.quelle === "du"), neu = [];
  for (const x of ki) {
    const cent = centAus(x.betrag), rolle = rolleAus(x.rolle);
    if (!cent || !rolle || du.some((b) => b.rolle === rolle) || neu.some((b) => b.rolle === rolle)) continue;
    if (betragImText(text, cent)) {
      neu.push({ rolle, cent, quelle: "ki", sicher: true, grund: "aus dem Plan der KI, steht so im Text" });
      continue;
    }
    const undeutlich = textFunde(text).find((f) => !f.sicher && (f.cent === Math.abs(cent) || f.vielleicht === Math.abs(cent)));
    if (undeutlich) {
      neu.push({ rolle, cent, quelle: "ki", sicher: false, grund: `im Text undeutlich: ${undeutlich.grund}, bitte pr\xFCfen` });
      continue;
    }
    const g = alt.find((b) => b.rolle === rolle && b.quelle === "regel" && b.sicher), satz = `die KI nennt ${centText(cent)}, das steht nicht im Text`;
    neu.push(g && Math.abs(g.cent) !== Math.abs(cent) ? { ...g, sicher: false, grund: `${satz} \u2013 dort steht ${g.grund || centText(g.cent)}, bitte pr\xFCfen` } : { rolle, cent, quelle: "ki", sicher: false, grund: `${satz} \u2013 bitte pr\xFCfen` });
  }
  return [...du, ...neu, ...alt.filter((b) => b.quelle !== "du" && b.quelle !== "ki" && !neu.some((k) => k.rolle === b.rolle))];
}
const vonHand = (q) => /^(?:du|von dir|hand|von hand|nutzer|mensch|manuell)$/i.test((q || "").trim());
function betraegePruefen(text, art, gespeichert) {
  const funde = textFunde(text).filter((f) => f.cent > 0), liste = [...gespeichert.betraege || []], leer = { vorschlaege: [], haupt: null };
  if (!funde.length) return leer;
  const gelesen = betraegeLesen(text, art), klar = new Set(funde.filter((f) => f.sicher).map((f) => f.cent)), probe = rechenprobe(text, art), T = (c) => `${ganzText(Math.abs(c))} \u20AC`;
  const pruefen = (rolle, alt2, quelle) => {
    const a = Math.abs(alt2), minus = alt2 < 0 ? -1 : 1, g = gelesen.find((b) => b.rolle === rolle), fertig = (neu, grund, sicher) => {
      const p2 = probe.get(neu);
      return { rolle, alt: alt2, neu: minus * neu, grund: p2 ? `${grund} \u2013 ${p2}` : grund, sicher: sicher && !p2 };
    };
    if (!klar.has(a)) {
      const passt = (c) => c > a && c >= 1e5 && c % 1e5 === a, gross = [...new Set(funde.filter((f) => f.sicher && passt(f.cent)).map((f) => f.cent))];
      const eins = gross.length === 1 ? gross[0] : gross.find((c) => g && Math.abs(g.cent) === c);
      if (eins) return fertig(eins, `im Text steht ${T(eins)}, gespeichert war nur das Ende der Zahl`, gross.length === 1 || !!g?.sicher);
      if (gross.length) return fertig(gross[0], `im Text stehen ${gross.map(T).join(" und ")}, gespeichert war nur das Ende der Zahl \u2013 welche ist es?`, false);
      const strich = funde.find((f) => !f.sicher && f.cent === a && f.vielleicht);
      if (strich) return fertig(strich.vielleicht, `${T(a)}: ${strich.grund}`, false);
      const zweifel = funde.find((f) => !f.sicher && passt(f.cent));
      if (zweifel) return fertig(zweifel.cent, `im Text steht wohl ${T(zweifel.cent)} (${zweifel.grund})`, false);
      if (funde.some((f) => !f.sicher && (f.cent === a || f.vielleicht === a))) return null;
      if (g && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `${T(a)} steht nicht im Text \u2013 dort steht ${g.grund}`, g.sicher && quelle === "regel");
      return { rolle, alt: alt2, neu: null, grund: `${T(a)} steht nicht im Text \u2013 bitte pr\xFCfen`, sicher: false };
    }
    if (g && g.sicher && quelle === "regel" && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `gelesen: ${g.grund}`, false);
    if (g && Math.abs(g.cent) >= 1e5 && Math.abs(g.cent) > a && Math.abs(g.cent) % 1e5 === a) return fertig(Math.abs(g.cent), `im Text steht ${g.grund}, gespeichert war nur das Ende der Zahl`, g.sicher && gelesen.some((b) => b.rolle !== rolle && Math.abs(b.cent) === a));
    if (g && g.sicher && rolle === "zu-zahlen" && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `gelesen: ${g.grund}`, false);
    if (g && !g.sicher && g.grund?.includes(ZWEI_LESARTEN) && quelle !== "ki" && (Math.abs(g.cent) === a || quelle === "regel")) return Math.abs(g.cent) === a ? { rolle, alt: alt2, neu: null, grund: g.grund, sicher: false } : fertig(Math.abs(g.cent), g.grund, false);
    const p = probe.get(a);
    return p ? { rolle, alt: alt2, neu: null, grund: `${p} \u2013 bitte pr\xFCfen`, sicher: false } : null;
  };
  const vorschlaege = liste.flatMap((b) => {
    if (vonHand(b.quelle) || !b.cent) return [];
    const v = pruefen(b.rolle, b.cent, b.quelle);
    return v ? [v] : [];
  });
  const feld = typeof gespeichert.betrag === "string" ? { wert: gespeichert.betrag, quelle: void 0 } : gespeichert.betrag || {}, alt = centAus(feld.wert);
  const hr = liste.find((b) => b.haupt)?.rolle || hauptRolle(art, liste) || hauptRolle(art, gelesen) || "", hb = liste.find((b) => b.rolle === hr);
  let haupt = null;
  if (!vonHand(feld.quelle) && !vonHand(hb?.quelle)) {
    if (alt) haupt = vorschlaege.find((v) => v.rolle === hr && v.alt !== null && Math.abs(v.alt) === Math.abs(alt)) || vorschlaege.find((v) => v.alt !== null && Math.abs(v.alt) === Math.abs(alt)) || pruefen(hr, alt, feld.quelle);
    else if (!(feld.wert || "").trim()) {
      const v = vorschlaege.find((x) => x.rolle === hr && x.neu !== null), g = gelesen.find((b) => b.rolle === hr), neu = v?.neu ?? hb?.cent ?? g?.cent;
      if (neu) haupt = { rolle: hr, alt: null, neu, grund: v?.grund || (hb ? "schon als Betrag mit Rolle gespeichert" : g?.grund || ""), sicher: v ? v.sicher : hb ? hb.sicher !== false : !!g?.sicher };
    }
  }
  return { vorschlaege, haupt: haupt && { ...haupt, text: haupt.neu === null ? null : `${haupt.neu < 0 ? "-" : ""}${T(haupt.neu)}` } };
}
export {
  BEITRAG,
  BETRAG_ROLLEN,
  ENDSUMME,
  NIE_HAUPT,
  ROLLE_ANZEIGE,
  ZAHLEN_DANACH,
  ZWEI_LESARTEN,
  beschriftung,
  betraegeLesen,
  betraegeMitKi,
  betraegePruefen,
  betragFunde,
  betragImText,
  centAus,
  centText,
  hauptRolle,
  rechenprobe,
  rolleAnzeige,
  rolleAus,
  textFunde,
  zweiteEndsumme,
  zweiteLesart
};
