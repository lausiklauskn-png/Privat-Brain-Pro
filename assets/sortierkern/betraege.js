// Erzeugt aus Datei-Organizer lib/betraege.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { vorzeichen, sollHabenSpalten, spalte } from "./vorzeichen.js";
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
const ROLLEN = [
  { rolle: "verpflegung", muster: /verpflegung/i },
  { rolle: "retoure", muster: /retoure|gutschrift|erstattet\b|r(?:ü|ue)ckerstattung/i },
  { rolle: "erstattung", muster: /(?<!\p{L})(?:erstattung(?:sbetrag)?|zu erstatten|guthaben)(?!\p{L})/iu },
  { rolle: "nachzahlung", muster: /(?<!\p{L})(?:nachzahlung|nachzuzahlen|nachforderung)(?!\p{L})/iu },
  { rolle: "offen", muster: /offener betrag|noch offen|offen(?:er)? (?:posten|summe)|r(?:ü|ue)ckstand|f(?:ä|ae)lliger betrag/i },
  { rolle: "auszahlung", muster: /(?<!\p{L})(?:auszahlung(?:sbetrag)?|ausgezahlt)(?!\p{L}|\s+an\b)/iu },
  { rolle: "mwst", muster: /mwst|(?<!\p{L})ust\b|umsatzsteuer|mehrwertsteuer/iu },
  { rolle: "brutto", muster: /gesamt-?brutto|brutto-?bez(?:ü|ue)ge|brutto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "netto", muster: /netto-?verdienst|netto-?bez(?:ü|ue)ge|netto(?:betrag|lohn|gehalt)?\b/i, erste: true },
  { rolle: "zu-zahlen", muster: /zu zahlen(?:der betrag)?|zahlbetrag|endbetrag|rechnungsbetrag|gesamtbetrag|gesamtsumme|noch zu zahlen/i }
];
const GANZE_EURO = /* @__PURE__ */ new Set(["auszahlung", "zu-zahlen", "erstattung", "nachzahlung", "offen"]);
const KONTO_ROLLEN = [
  { rolle: "saldo-alt", muster: /alt(?:er)?\s+(?:konto)?(?:stand|saldo)|saldo\s+alt|saldovortrag|(?<!\p{L})vortrag|anfangs(?:saldo|bestand)|(?<!\p{L})(?:ü|ue)bertrag/iu, erste: true },
  { rolle: "saldo-neu", muster: /neu(?:er)?\s+(?:konto)?(?:stand|saldo)|saldo\s+neu|end-?saldo|schluss-?saldo|endbestand/i },
  { rolle: "gutschriften", muster: /summe\s+(?:der\s+)?(?:gutschriften|haben|eing(?:ä|ae)nge|einnahmen)|(?:gutschriften|haben)\s+(?:gesamt|insgesamt|summe)/i },
  { rolle: "belastungen", muster: /summe\s+(?:der\s+)?(?:belastungen|lastschriften|soll|ausg(?:ä|ae)nge|ausgaben)|(?:belastungen|soll)\s+(?:gesamt|insgesamt|summe)/i }
];
const TAUSEND = "[. \\u00a0\\u2007\\u2009\\u202f'\u2019\u2018\xB4]";
const GRUPPEN = `\\d{1,3}(?<t>${TAUSEND})\\d{3}(?:\\k<t>\\d{3})*`;
const MIT_CENT = new RegExp(`(?<!\\d)(?<!\\d[.,])(?:(?<g>${GRUPPEN}|\\d+)(?:,(?<c>\\d{2})(?!\\d)|[.,](?<s>--?|[\u2013\u2014])(?![\\d-]))|(?<e>\\d{1,3}(?<u>[ ,.\\u00a0\\u2009\\u202f'\u2019])\\d{3}(?:\\k<u>\\d{3})*|\\d+)\\.(?<ec>\\d{2})(?!\\d|[.,]\\d|\\.(?=\\s*\\d)))`, "g");
const OHNE_CENT = new RegExp(`(?<![\\d.,])(?:${GRUPPEN}|\\d{1,7})(?![\\d]|[.,'\u2019]\\d|[.,]-)`, "g");
const WAEHRUNG_NACH = /^\s?(?:€|eur(?:o)?(?!\p{L}))/iu, WAEHRUNG_VOR = /(?:€|(?<!\p{L})eur(?:o)?)\s?[-−–]?\s?$/iu;
const STRICH = "[lIi|!/\\\\\xA6]";
const nurZiffern = (s) => s.replace(/\D/g, "");
const ganzText = (c) => `${String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, ".")},${String(c % 100).padStart(2, "0")}`;
const strichTabelle = (zeilen) => zeilen.filter((z) => z.includes("|")).length > 1;
function betragFunde(zeile, tabelle = false) {
  const z = zeile || "", aus = [];
  if (!/\d/.test(z)) return aus;
  const trenner = tabelle || (z.match(/\|/g) || []).length > 1;
  const dazu = (index, roh, ganz, cent2, ohneCent = false) => {
    let start = index, sicher = true, grund, vielleicht, ziffern = nurZiffern(ganz);
    const ende = index + roh.length, vor = z.slice(0, index), nach = z.slice(ende);
    if (/^\s?%/.test(nach) || ziffern.length > 9) return;
    const mehr = (davor) => Number(davor + ziffern) * 100 + Number(cent2);
    const drei = /^\d{3}(?!\d)/.test(ganz);
    const strich = "davor steht ein Strich, vielleicht eine gelesene 1";
    let m;
    if (drei && !ohneCent && (m = new RegExp(`(?<![\\p{L}\\d.,])(?:(\\d{1,3})\\s|${STRICH})\\.$`, "u").exec(vor))) {
      ziffern = (m[1] || "1") + ziffern;
      start = index - m[0].length;
    } else if (/[.,]$/.test(vor) && !/(?:\.\s?){2,}$/.test(vor)) {
      sicher = false;
      grund = "der Anfang des Betrags ist nicht lesbar";
      if (drei) vielleicht = mehr("1");
    } else if (drei && (m = /(?<![\d.,])(\d{1,3})\.\s$/.exec(vor))) {
      sicher = false;
      grund = "L\xFCcke nach dem Punkt \u2013 geh\xF6rt die Zahl davor zum Betrag?";
      if (m.index === 0 || !/\S/.test(vor.slice(0, m.index))) vielleicht = mehr(m[1]);
      else {
        vielleicht = mehr("");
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
    }
    if (ohneCent && sicher && /^\d{5,}$/.test(ganz)) {
      sicher = false;
      grund = "ohne Punkt und Komma \u2013 vielleicht fehlt das Komma";
    }
    const cent = Number(ziffern) * 100 + Number(cent2), glatt = start === index && /^\d[\d.\s'’‘´]*,\d{2}$/.test(roh);
    aus.push({ cent, index: start, ende, text: glatt ? roh.replace(/[\s'’‘´]/g, ".") : ganzText(cent), vz: vorzeichen(z, start, ende), sicher, ...grund ? { grund } : {}, ...vielleicht !== void 0 ? { vielleicht } : {}, ...ohneCent ? { ohneCent: true } : {} });
  };
  for (const m of z.matchAll(MIT_CENT)) {
    const g = m.groups, i = m.index || 0;
    if (g.ec && (nurZiffern(g.e).length < 4 || g.u === ".") && !WAEHRUNG_NACH.test(z.slice(i + m[0].length)) && !WAEHRUNG_VOR.test(z.slice(0, i))) continue;
    dazu(i, m[0], g.g || g.e, g.c || g.ec || "00");
  }
  if (/€|eur/i.test(z)) for (const m of z.matchAll(OHNE_CENT)) {
    const i = m.index || 0, ende = i + m[0].length, nach = z.slice(ende);
    if (aus.some((f) => i < f.ende && ende > f.index)) continue;
    if (WAEHRUNG_NACH.test(nach) && !/^\s?(?:€|euro?)\s?\//i.test(nach) || WAEHRUNG_VOR.test(z.slice(0, i))) dazu(i, m[0], m[0], "00", true);
  }
  aus.sort((a, b) => a.index - b.index);
  for (const f of aus) {
    const m = /^(\d{1,3})\s(\d{3})[,.]/.exec(z.slice(f.index, f.ende));
    if (!m) continue;
    const einzel = f.cent % 1e5;
    if (einzel && aus.some((x) => x !== f && (x.cent === einzel || x.cent === einzel * Number(m[1])))) {
      f.cent = einzel;
      f.index += m[1].length + 1;
      f.text = ganzText(einzel);
    }
  }
  return aus;
}
let letzte = null;
function textFunde(text) {
  const t = (text || "").replace(/\r/g, "");
  if (letzte?.text === t) return letzte.funde;
  const zeilen = t.split("\n"), tab = strichTabelle(zeilen), funde = zeilen.flatMap((z, zeile) => betragFunde(z, tab).map((f) => ({ ...f, zeile })));
  const klar = new Set(funde.filter((f) => f.sicher).map((f) => f.cent));
  for (const f of funde) if (!f.sicher && f.vielleicht !== void 0) {
    const gross = klar.has(f.vielleicht), klein = klar.has(f.cent);
    if (gross === klein) continue;
    if (gross) {
      f.cent = f.vielleicht;
      f.text = ganzText(f.cent);
    }
    f.sicher = true;
    f.grund = `${ganzText(f.cent)} steht noch einmal klar im Text`;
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
const centText = (c) => `${(c / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} \u20AC`;
const centAus = (wert) => {
  const t = (wert || "").replace(/€|(?<!\p{L})eur(?:o)?(?!\p{L})/giu, " ").replace(/^\s*([−–-])\s+/, "$1").trim();
  const m = new RegExp(`^([\u2212\u2013+-])?(${GRUPPEN}|\\d+)(?:[.,](\\d{1,2}))?$`).exec(t);
  if (m) {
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
  if (/rechnung|beleg|quittung|kassenbon/.test(a)) return hat("zu-zahlen") ? "zu-zahlen" : void 0;
  if (/kontoauszug/.test(a) && !globalThis.__kontoauszugAlt) return hat("saldo-neu") ? "saldo-neu" : void 0;
  return void 0;
}
function betraegeLesen(text, art) {
  const funde = /* @__PURE__ */ new Map(), jeZeile = /* @__PURE__ */ new Map();
  for (const f of textFunde(text)) jeZeile.set(f.zeile, [...jeZeile.get(f.zeile) || [], f]);
  const konto = /kontoauszug/i.test(art || "") && !globalThis.__kontoauszugAlt;
  const rollen = konto ? KONTO_ROLLEN : ROLLEN, zeichen = !globalThis.__vorzeichenAlt;
  let sp = null;
  (text || "").replace(/\r/g, "").split("\n").forEach((z, idx) => {
    if (zeichen) {
      const k = sollHabenSpalten(z);
      if (k && !/\d,\d{2}/.test(z)) {
        sp = k;
        return;
      }
    }
    if (/^\s*[|\s]*\d{1,2}\.\d{1,2}\.(?:\d{2,4})?\s/.test(z)) return;
    for (const m of jeZeile.get(idx) || []) {
      const vor = konto ? z.slice(0, m.index).replace(/\s{3,}/g, "  ").slice(-45) : z.slice(Math.max(0, m.index - 45), m.index);
      const nach = z.slice(m.ende, m.ende + 6);
      if (/\*\*/.test(vor.slice(-14)) || /^\s*DM\b/i.test(nach)) continue;
      let best = null;
      for (const r of rollen) {
        const all = [...vor.matchAll(new RegExp(r.muster.source, r.muster.flags.includes("u") ? "giu" : "gi"))];
        const l = all[all.length - 1];
        if (l && (!best || (l.index || 0) > best.pos)) best = { r, pos: l.index || 0 };
      }
      if (!best || m.ohneCent && !GANZE_EURO.has(best.r.rolle)) continue;
      const wort = best.pos, ab = m.index - vor.length + wort;
      if (/\d,\d{2}/.test(vor.slice(wort).replace(/\d+,\d{2}\s?%/g, "")) || !konto && (jeZeile.get(idx) || []).some((x) => x !== m && x.index >= ab && x.ende <= m.index)) continue;
      const betragC = m.cent;
      if (!betragC) continue;
      const s = zeichen ? m.vz || (sp ? spalte(sp, m.index, m.ende) : 0) : 0;
      const c = s < 0 ? -betragC : betragC;
      const alt = funde.get(best.r.rolle);
      if (!alt || (alt.sicher === m.sicher ? !best.r.erste : m.sicher)) funde.set(best.r.rolle, { cent: c, zeile: z.trim().slice(0, 80), idx, sicher: m.sicher, grund: m.grund });
    }
  });
  const probe = konto ? /* @__PURE__ */ new Map() : rechenprobe(text, art);
  return [...funde.entries()].map(([rolle, f]) => {
    const zweifel = (f.sicher ? "" : f.grund) || probe.get(Math.abs(f.cent)) || "";
    return { rolle, cent: f.cent, quelle: "regel", sicher: f.sicher && !zweifel, grund: `\u201E${f.zeile}\u201C${zweifel ? ` \u2013 ${zweifel}, bitte pr\xFCfen` : ""}` };
  });
}
function betragImText(text, cent) {
  const f = textFunde(text);
  return f.length ? f.some((x) => x.sicher && x.cent === Math.abs(cent)) : null;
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
      if (funde.some((f) => !f.sicher && f.cent === a)) return null;
      if (g && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `${T(a)} steht nicht im Text \u2013 dort steht ${g.grund}`, g.sicher && quelle === "regel");
      return { rolle, alt: alt2, neu: null, grund: `${T(a)} steht nicht im Text \u2013 bitte pr\xFCfen`, sicher: false };
    }
    if (g && g.sicher && quelle === "regel" && Math.abs(g.cent) !== a) return fertig(Math.abs(g.cent), `gelesen: ${g.grund}`, false);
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
  BETRAG_ROLLEN,
  ROLLE_ANZEIGE,
  betraegeLesen,
  betraegePruefen,
  betragFunde,
  betragImText,
  centAus,
  centText,
  hauptRolle,
  rechenprobe,
  rolleAnzeige,
  rolleAus,
  textFunde
};
