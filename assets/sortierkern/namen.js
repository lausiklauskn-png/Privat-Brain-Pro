// Erzeugt aus Datei-Organizer lib/namen.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { istRolle, istTabellenkopf, istWerbespruch } from "./erkennen.js";
import { gehaltLesen, istGehaltsabrechnung } from "./gehalt.js";
import { empfaengerImText, ichJetzt } from "./ich.js";
import { anzeigeName } from "./personen.js";
import { kontoKennung, zeitraumImKontoauszug } from "./konto.js";
const MONATE = ["Januar", "Februar", "M\xE4rz", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const LEER = /^(?:unbekannt|unklar|allgemein|keine?|ohne|n\/a|-+|—|–|\?+)$/i;
const leer = (w) => !w?.trim() || LEER.test(w.trim());
const RECHTSFORM = /\b(gmbh|mbh|ag|kg|ohg|gbr|ug|e\.?\s?v\.?|se|co\.?|& co\.?|kgaa|haftungsbeschränkt)\b\.?/gi;
const ISTKENNUNG = (t) => !/\s/.test(t.trim()) && (t.match(/\d/g) || []).length >= 4 || /^[\d\s/.-]+$/.test(t.trim()) && (t.match(/\d/g) || []).length >= 6;
function absenderKurz(a) {
  if (!a || a === "unbekannt") return "";
  if (ISTKENNUNG(a) || /^(meldung|bescheinigung|abrechnung|mitteilung|bescheid|nachweis)\s+(zur|zum|der|über|für|des)\b/i.test(a.trim())) return "";
  const bn = /^arbeitgeber\b[^\d]{0,20}betriebs[ -]{0,2}(?:nr\.?|nummer)[^\d]{0,4}(\d{8})/i.exec(a.trim());
  if (bn) return `Arbeitgeber ${bn[1]}`;
  a = a.replace(/\s*\([^)]*(?:\)|$)/g, " ").trim() || a;
  const toks = a.replace(RECHTSFORM, " ").replace(/,+/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const aus = [];
  let woerter = 0;
  for (const t of toks) {
    if (t === "&") {
      if (woerter && woerter < 2) aus.push(t);
      continue;
    }
    if (woerter >= 2) break;
    aus.push(t);
    woerter++;
  }
  while (aus[aus.length - 1] === "&") aus.pop();
  const w = aus.join(" ");
  return w.length > 24 ? `${w.slice(0, 23)}\u2026` : w;
}
const GATTUNG = /^(?:sv-?versicherung|sozialversicherung|krankenversicherung|rentenversicherung|pflegeversicherung|arbeitslosenversicherung|versicherung|versicherer|versicherungsnehmer(?: und)?|(?:gehalts|lohn|entgelt)?abrechnung|bescheinigung|meldebescheinigung|mitteilung|bescheid|rechnung|vertrag|kontoauszug|arbeitgeber(?:in)?|arbeitnehmer(?:in)?|darlehensnehmer(?:in)?|kreditnehmer(?:in)?|firma|absender|empfänger|kunde|kundin|bank|behörde|amt|finanzamt|krankenkasse|beschäftigung|unterlage|dokument|schreiben|brief)$/i;
function absenderUngenau(wert) {
  const t = (wert || "").replace(/\s+/g, " ").trim();
  if (leer(t) || istTabellenkopf(t) || GATTUNG.test(t.replace(/[.,:;]+$/, ""))) return true;
  if (/^arbeitgeber\b.{0,20}betriebs[ -]{0,2}(?:nr|nummer)/i.test(t) || /^arbeitgeber \d{8}$/i.test(t)) return true;
  return /^(?:vor|nach)?name\s*:/i.test(t) || /^[[({<|]/.test(t) || (t.match(/\p{L}/gu) || []).length < 2;
}
const nurBuchstaben = (x) => x.toLowerCase().replace(/[^a-zäöüß]/g, "");
const istIch = (a, ich) => {
  const k = nurBuchstaben(a || "");
  return k.length >= 4 && ich.map(nurBuchstaben).filter((x) => x.length >= 4).some((p) => p === k || k.includes(p) && p.length >= 5);
};
function absenderTeil(d, ich) {
  const w = d.felder.absender?.wert, kurz = absenderKurz(w);
  if (d.richtung === "aus") {
    const an = empfaengerImText(d.volltext || d.kopfText || "")[0];
    return [kurz, an ? `an ${an.replace(/\s+/g, " ").trim().slice(0, 40)}` : ""].filter(Boolean).join(" ");
  }
  if (istIch(w, ich)) return "";
  return (absenderUngenau(w) || d.felder.absender?.quelle !== "du" && !!w && istWerbespruch(w)) && !/^Arbeitgeber \d{8}$/.test(kurz) ? "" : kurz;
}
const briefDatum = (d) => {
  const w = d.felder.datum;
  return w && !(w.quelle === "regel" && !w.sicher && /kein Datum im Text|Änderungsdatum/.test(w.grund)) ? w.wert : void 0;
};
const fest = (w) => !!w && !leer(w.wert) && (w.sicher || (w.quelle === "du" || w.quelle === "ki") && !/^bitte prüfen|bitte prüfen$/.test(w.grund || ""));
const sicheresDatum = (d) => {
  const iso = briefDatum(d);
  return iso && /^\d{4}-\d{2}-\d{2}/.test(iso) && fest(d.felder.datum) ? iso.slice(0, 10) : void 0;
};
const tag = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const monat = (iso) => `${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
function zeitraumText(z) {
  if (!z || !/^\d{4}-\d{2}-\d{2}$/.test(z.von) || !/^\d{4}-\d{2}-\d{2}$/.test(z.bis)) return "";
  if (z.von === z.bis) return tag(z.von);
  if (z.von.slice(0, 7) === z.bis.slice(0, 7)) return `${z.von.slice(8)}.\u2013${tag(z.bis)}`;
  return z.von.slice(0, 4) === z.bis.slice(0, 4) ? `${tag(z.von).slice(0, 6)}\u2013${tag(z.bis)}` : `${tag(z.von)}\u2013${tag(z.bis)}`;
}
function zeitraumLesen(t) {
  const s = t.trim().replace(/\s+/g, " "), p = (n) => String(n).padStart(2, "0");
  const gueltig = (von, bis) => {
    const ok = (x) => {
      const d = /* @__PURE__ */ new Date(`${x}T00:00:00Z`);
      return !isNaN(+d) && d.toISOString().slice(0, 10) === x;
    };
    return ok(von) && ok(bis) && von <= bis ? { von, bis } : null;
  };
  let m = /^(\d{1,2})\.(?:(\d{1,2})\.(\d{4})?)? ?(?:bis|–|-|—) ?(\d{1,2})\.(\d{1,2})\.(\d{4})$/i.exec(s);
  if (m) return gueltig(`${m[3] || m[6]}-${p(m[2] || m[5])}-${p(m[1])}`, `${m[6]}-${p(m[5])}-${p(m[4])}`);
  const ganz = (j, mo) => gueltig(`${j}-${p(mo)}-01`, `${j}-${p(mo)}-${p(new Date(Date.UTC(j, mo, 0)).getUTCDate())}`);
  if (m = /^(\d{1,2})[/. -](\d{4})$/.exec(s)) return Number(m[1]) >= 1 && Number(m[1]) <= 12 ? ganz(Number(m[2]), Number(m[1])) : null;
  if (m = /^(\p{L}+) (\d{4})$/u.exec(s)) {
    const i = MONATE.findIndex((x) => x.toLowerCase() === m[1].toLowerCase());
    return i >= 0 ? ganz(Number(m[2]), i + 1) : null;
  }
  return /^\d{4}$/.test(s) ? gueltig(`${s}-01-01`, `${s}-12-31`) : null;
}
function kontoErgaenzen(d) {
  const n = { ...d }, voll = d.volltext || d.kopfText || "", auszug = istKontoauszug(d);
  if (n.konto?.quelle !== "du") {
    const k = auszug ? kontoKennung(voll) : null;
    if (k) n.konto = { wert: kontoSchreibweise(k.wert), sicher: true, grund: "Konto im Kopf des Auszugs", quelle: "regel" };
    else delete n.konto;
  }
  if (n.zeitraum?.quelle !== "du") {
    const zr = auszug ? zeitraumImKontoauszug(voll) : null;
    if (zr) n.zeitraum = zr;
    else delete n.zeitraum;
  }
  return n;
}
const kontoSchreibweise = (k) => {
  const t = k.split("|");
  return t[0] === "DE" && t.length === 3 ? `${t[2]} (BLZ ${t[1]})` : t[0] === "NR" ? t[1] : k;
};
function kontoEnde(wert) {
  const z = (wert || "").replace(/\(?\s*(?:BLZ|BIC|SWIFT|IBAN\s*$).*$/i, "").replace(/[^0-9A-Za-z]/g, "");
  return (z.match(/\d/g) || []).length >= 4 ? `\u2026${z.slice(-4)}` : "";
}
const istKontoauszug = (d) => /kontoauszug/i.test(d.felder.schriftstueck?.wert || "");
const monatsGrund = (d) => /^Abrechnungsmonat /.test(d.felder.datum?.grund || "");
const LOHN_TEXT = /* @__PURE__ */ new WeakMap();
function lohnText(d) {
  let v = LOHN_TEXT.get(d);
  if (v !== void 0) return v;
  const t = d.volltext || d.kopfText || "";
  v = d.gehalt ? d.gehalt.zeitraum || "" : istGehaltsabrechnung(t) ? gehaltLesen(t)?.zeitraum || "" : null;
  LOHN_TEXT.set(d, v);
  return v;
}
const ABRECHNUNG = /(?:gehalts|lohn|entgelt|verdienst|bezüge)[- ]?abrechnung/i;
const istGehaltDatei = (d) => {
  const a = d.felder.schriftstueck?.wert || "";
  return ABRECHNUNG.test(a) || (leer(a) || /abrechnung/i.test(a)) && (monatsGrund(d) || lohnText(d) !== null);
};
function lohnsteuerArt(d) {
  const a = d.felder.schriftstueck?.wert || "";
  if (!leer(a) && !/bescheinigung|lohnsteuer|karte/i.test(a)) return "";
  const m = /lohnsteuer\s*-?\s*(bescheinigung|karte)\b[^\n]{0,40}?\b((?:19|20)\d{2})\b/i.exec((d.volltext || d.kopfText || "").split("\n", 8).join("\n"));
  return m ? `Lohnsteuer${m[1].toLowerCase()} ${m[2]}` : "";
}
function abrechnungsMonat(d) {
  const w = d.felder.datum, iso = sicheresDatum(d);
  if (iso && (w.quelle === "du" || monatsGrund(d))) return monat(iso);
  const z = lohnText(d);
  return z && /^\d{4}-\d{2}/.test(z) ? monat(`${z.slice(0, 7)}-01`) : "";
}
const personTeil = (d) => fest(d.felder.betrifft) && (d.felder.betrifft.quelle === "du" || !istRolle(d.felder.betrifft.wert)) ? anzeigeName(d.felder.betrifft.wert).replace(/\s+/g, " ").trim().replace(/^(?:Herrn?|Frau)\s+(?=\S+\s+\S)/, "").slice(0, 40) : "";
const ichNamen = () => {
  const n = ichJetzt()?.name;
  return n ? [n, ...n.split(/\s+/)] : [];
};
function nameAusFeldern(d, ich = ichNamen()) {
  const absender = absenderTeil(d, ich), iso = sicheresDatum(d);
  let teile;
  if (istKontoauszug(d)) teile = ["Kontoauszug", absender, kontoEnde(d.konto?.wert), personTeil(d), zeitraumText(d.zeitraum) || (iso ? tag(iso) : "")];
  else if (istGehaltDatei(d)) teile = ["Gehaltsabrechnung", absender, personTeil(d), abrechnungsMonat(d) || (iso ? tag(iso) : "")];
  else {
    const a = d.felder.schriftstueck?.wert, art = lohnsteuerArt(d) || (leer(a) ? "" : a.replace(/\s+/g, " ").trim().slice(0, 60));
    teile = [art || (absender ? "" : "Unterlage"), absender, iso ? tag(iso) : ""];
  }
  return teile.filter(Boolean).join(" \xB7 ").replace(/[/\\:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
}
function namensFehlt(d) {
  if (istKontoauszug(d)) return [kontoEnde(d.konto?.wert) ? "" : "ohne Konto", zeitraumText(d.zeitraum) ? "" : "ohne Zeitraum"].filter(Boolean);
  if (istGehaltDatei(d)) return abrechnungsMonat(d) ? [] : ["ohne Abrechnungsmonat"];
  if (d.felder.schriftstueck?.wert === "Foto" || sicheresDatum(d)) return [];
  return [briefDatum(d) ? "Datum unsicher" : "ohne Datum"];
}
function eindeutigerName(name, endung, belegt) {
  let n = name + endung;
  for (let i = 2; belegt.has(n.toLocaleLowerCase("de")); i++) n = `${name} (${i})${endung}`;
  belegt.add(n.toLocaleLowerCase("de"));
  return n;
}
const namensEndung = (name) => /\.[a-z][a-z0-9]{1,4}$/i.exec(name)?.[0] || "";
const heisstSchon = (alt, name) => {
  const o = alt.slice(0, alt.length - namensEndung(alt).length);
  return o === name || o.startsWith(name) && /^ \(\d+\)$/.test(o.slice(name.length));
};
export {
  absenderKurz,
  absenderUngenau,
  briefDatum,
  eindeutigerName,
  heisstSchon,
  istGehaltDatei,
  istKontoauszug,
  kontoEnde,
  kontoErgaenzen,
  nameAusFeldern,
  namensEndung,
  namensFehlt,
  sicheresDatum,
  zeitraumLesen,
  zeitraumText
};
