// Erzeugt aus Datei-Organizer lib/neu-auswerten.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { siebe } from "./siebe.js";
const NEU_FELDER = ["schriftstueck", "kategorie", "absender", "betrifft", "datum", "frist", "betrag", "nummern"];
const NEU_FELD_NAME = { schriftstueck: "Art", kategorie: "Bereich", absender: "Absender", betrifft: "Person", datum: "Datum", frist: "Frist", betrag: "Betrag", nummern: "Nummern" };
const nummernText = (n) => (n || []).map((x) => `${x.art}: ${x.wert}`).join(" \xB7 ");
const wertText = (d, k) => k === "nummern" ? nummernText(d.felder.nummern) : d.felder[k]?.wert || "";
function neuAuswertenFrisch(d, regeln = []) {
  return siebe({ ...d, felder: {}, bestaetigt: {}, gehalt: void 0, fahrzeug: void 0, betraege: void 0, stufe: 1 }, Math.max(2, d.stufe), regeln);
}
function neuAuswertenVorschau(d, regeln = [], frisch) {
  if (!(d.volltext || d.kopfText) || d.stufe < 2) return [];
  const f = frisch || neuAuswertenFrisch(d, regeln);
  const aus = [];
  for (const k of NEU_FELDER) {
    const alt = wertText(d, k), neu = wertText(f, k);
    if (alt === neu || !neu && k !== "nummern") continue;
    const a = k === "nummern" ? void 0 : d.felder[k];
    const vonDir = !!a && (a.quelle === "du" || !!d.bestaetigt?.[k] && a.quelle !== "ki");
    const neuSicher = k === "nummern" ? true : f.felder[k]?.sicher !== false;
    aus.push({ feld: k, alt, neu, neuSicher, vonDir, vorgabe: !vonDir });
  }
  return aus;
}
function neuAuswertenAnwenden(d, felder, regeln = [], frisch) {
  if (!felder.length) return d;
  const f = frisch || neuAuswertenFrisch(d, regeln);
  const neuFelder = { ...d.felder };
  let bestaetigt = d.bestaetigt ? { ...d.bestaetigt } : void 0;
  const geaendert = [];
  for (const k of felder) {
    const von = wertText(d, k), zu = wertText(f, k);
    if (von === zu) continue;
    if (k === "nummern") {
      if (f.felder.nummern?.length) neuFelder.nummern = f.felder.nummern;
      else delete neuFelder.nummern;
    } else {
      const w = f.felder[k];
      if (!w) continue;
      neuFelder[k] = { ...w, grund: `${w.grund || ""} (neu ausgewertet, vorher \u201E${von || "leer"}\u201C)`.trim() };
    }
    if (bestaetigt && k in bestaetigt) {
      delete bestaetigt[k];
    }
    geaendert.push({ feld: k, von, zu });
  }
  if (!geaendert.length) return d;
  if (bestaetigt && !Object.keys(bestaetigt).length) bestaetigt = void 0;
  const betragNeu = felder.includes("betrag");
  const eigen = (d.betraege || []).filter((b) => b.quelle !== "regel");
  const betraege = betragNeu ? [...eigen, ...(f.betraege || []).filter((b) => !eigen.some((e) => e.rolle === b.rolle))] : d.betraege;
  return { ...d, felder: neuFelder, bestaetigt, ...betragNeu ? { gehalt: f.gehalt ?? d.gehalt, betraege } : {}, neuEingeordnet: geaendert };
}
export {
  NEU_FELDER,
  NEU_FELD_NAME,
  neuAuswertenAnwenden,
  neuAuswertenFrisch,
  neuAuswertenVorschau
};
