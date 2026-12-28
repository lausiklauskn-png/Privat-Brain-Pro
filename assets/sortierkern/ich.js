// Erzeugt aus Datei-Organizer lib/ich.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { anzeigeName } from "./personen.js";
let ICH = null;
function ichSetzen(i) {
  ICH = i && i.name && typeof i.imText === "function" ? i : null;
}
const ichJetzt = () => ICH;
const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const teile = (s) => norm(s).split(" ").filter((w) => w.length >= 2 && !/^(herrn?|frau|dr|prof|dipl|ing|von|van|der|den|und)$/.test(w));
function empfaengerImText(text) {
  const z = (text || "").slice(0, 2500).split("\n").map((l) => l.trim());
  const aus = [];
  z.forEach((l, i) => {
    const m = /^(?:herrn?|frau)\b\.?\s*(.*)$/i.exec(l);
    if (!m) return;
    const n = (m[1] || "").trim() || (z[i + 1] || "");
    if (n && teile(n).length >= 1 && !/\d{3,}/.test(n)) aus.push(n);
  });
  return aus;
}
const FIRMA = /\b(gmbh|ag|kg|ohg|e\.?\s?v|eg|se|mbh|ug|gbr|bank|kasse|amt|stadt|gemeinde|versicherung)\b/i;
function passtZu(wert, name) {
  const w = teile(wert);
  if (!w.length) return false;
  const n = new Set(teile(name));
  return n.size > 0 && w.every((x) => n.has(x)) && (w.length >= 2 || n.size <= 2);
}
function ausgehend(text) {
  if (!ICH) return false;
  const z = (text || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const empf = empfaengerImText(text);
  if (!empf.length || empf.some((e) => passtZu(e, ICH.name) || passtZu(ICH.name, e))) return false;
  const namens = new Set(teile(ICH.name));
  const zeileHat = (l) => {
    const t = new Set(teile(l));
    return [...namens].every((x) => t.has(x));
  };
  return z.slice(0, 6).some(zeileHat) || z.slice(-8).some(zeileHat);
}
function istEigenerName(wert, text = "") {
  if (!wert || FIRMA.test(wert) || !teile(wert).length) return false;
  wert = anzeigeName(wert);
  if (empfaengerImText(text).some((e) => passtZu(wert, e))) return true;
  return !!ICH && passtZu(wert, ICH.name) && !ausgehend(text);
}
const ausstellerIch = (text) => ausgehend(text) ? ICH.name : void 0;
const falte = (s) => s.toLowerCase().replace(/ß/g, "ss").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
function fast(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, f = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++f > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return f + (a.length - i) + (b.length - j) <= 1;
}
const woerter = (z) => {
  const w = falte(z.replace(/([A-Za-zäöüß])\s([äöüÄÖÜ])\s?(?=[a-zäöüß])/g, "$1$2")).split(/[^a-z0-9]+/).filter(Boolean);
  return [...w, ...w.slice(1).map((x, k) => w[k] + x)];
};
function nameNah(name, zeile) {
  const n = teile(name).map(falte);
  if (n.length < 2) return false;
  const z = woerter(zeile);
  return n.every((t) => z.some((x) => fast(t, x)));
}
function anschriftfeldZeilen(text) {
  const z = (text || "").slice(0, 2500).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 40), aus = [];
  z.forEach((l, i) => {
    const m = /^(?:herrn?|frau)\b\.?\s*(.*)$/i.exec(l);
    if (m) {
      aus.push((m[1] || "").trim() || z[i + 1] || "");
      return;
    }
    const n1 = z[i + 1] || "", n2 = z[i + 2] || "";
    if (/^[A-ZÄÖÜ][^\d,:]{2,48}$/.test(l) && !FIRMA.test(l) && (/\d{1,4}\s*[a-z]?\s*$/i.test(n1) && /^\d{5}\s/.test(n2) || /^\d{5}\s/.test(n1))) aus.push(l);
    else if (/^[A-ZÄÖÜ][^\d]{2,48},\s*[^,]*\d[^,]*,\s*\d{5}\s/.test(l) && (globalThis.__werkstattAlt || !z.slice(i + 1, i + 4).some((x) => /^(?:herrn?|frau|firma)\b/i.test(x)))) aus.push(l.split(",")[0]);
  });
  return aus.filter(Boolean);
}
function andererGemeint(text, name) {
  const re = /(?:patient(?:in)?|pat\.|kind|schüler(?:in)?|versicherte[rs]?(?:\s+person)?|mitglied|teilnehmer(?:in)?|auszubildende[r]?|für|betrifft|betr\.|name des kindes)\s*:\s*([A-ZÄÖÜ][\wäöüß-]+(?:\s+[A-ZÄÖÜ][\wäöüß-]+)?)|(?:ihr(?:e[mnrs]?)?|euer|eure[mnrs]?)\s+(?:sohn(?:es)?|tochter|kind(?:es)?|enkel(?:in)?|vater|mutter|mann|frau|ehemann|ehefrau|partner(?:in)?)\s+([A-ZÄÖÜ][\wäöüß-]+)/gi;
  const eigen = teile(name).map(falte);
  for (const m of (text || "").matchAll(re)) {
    const roh = m[1] || m[2] || "";
    if (!/^[A-ZÄÖÜ]/.test(roh)) continue;
    const n = falte(roh);
    if (n && !n.split(/\s+/).every((x) => eigen.includes(x))) return true;
  }
  return false;
}
function ichImAnschriftfeld(text) {
  if (!ICH || ausgehend(text)) return false;
  const zeilen = [...new Set(anschriftfeldZeilen(text).map((z) => falte(z).replace(/[^a-z0-9]+/g, " ").trim()))];
  if (zeilen.length > 1) return false;
  const ich = ICH;
  return zeilen.some((z) => nameNah(ich.name, z)) && !andererGemeint(text, ich.name);
}
let PERSON_ABGLEICH = null;
function personAbgleichSetzen(fn) {
  PERSON_ABGLEICH = typeof fn === "function" ? fn : null;
}
function personAbgleich(text) {
  if (!PERSON_ABGLEICH) return null;
  try {
    const r = PERSON_ABGLEICH(text);
    return r && typeof r.name === "string" && r.name.trim() ? { id: String(r.id || ""), name: r.name.trim(), treffer: Array.isArray(r.treffer) ? r.treffer.map(String) : [], sicher: !!r.sicher } : null;
  } catch {
    return null;
  }
}
export {
  andererGemeint,
  anschriftfeldZeilen,
  ausgehend,
  ausstellerIch,
  empfaengerImText,
  ichImAnschriftfeld,
  ichJetzt,
  ichSetzen,
  istEigenerName,
  nameNah,
  personAbgleich,
  personAbgleichSetzen
};
