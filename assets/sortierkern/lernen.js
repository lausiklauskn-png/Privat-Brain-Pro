// Erzeugt aus Datei-Organizer lib/lernen.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { hatRechnungsMerkmal, lohnWoerter } from "./gehalt.js";
import { ausgehend, istEigenerName } from "./ich.js";
import { nieAbsender } from "./erkennen.js";
const LERNBAR = ["kategorie"];
const lernbar = (f) => LERNBAR.includes(f);
const schluessel = (absender) => absender.toLowerCase().replace(/\s+/g, " ").trim();
const RECHTSFORM_WORT = /\b(gmbh|mbh|ag|kg|ohg|ug|se|e\.?\s?v|co|und|&)\b/g;
function absenderForm(a) {
  return a.toLowerCase().replace(RECHTSFORM_WORT, " ").replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/[1l|]/g, "i").replace(/5/g, "s").replace(/8/g, "b").replace(/[^a-zäöüß]/g, "");
}
function abstand(a, b) {
  const v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let vorher = v[0];
    v[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = v[j];
      v[j] = Math.min(v[j] + 1, v[j - 1] + 1, vorher + (a[i - 1] === b[j - 1] ? 0 : 1));
      vorher = t;
    }
  }
  return v[b.length];
}
function absenderAehnlich(a, b) {
  const x = absenderForm(a), y = absenderForm(b);
  if (x.length < 8 || y.length < 8 || x === y && schluessel(a) === schluessel(b)) return false;
  return abstand(x, y) <= Math.floor(Math.max(x.length, y.length) / 4);
}
const ARBEIT = "Rente, Arbeit & Sozialversicherung";
function lernen(regeln, datei, k) {
  if (!lernbar(k.feld)) return regeln;
  const abs = datei.felder.absender?.wert;
  if (!abs || abs === "unbekannt" || nieAbsender(abs) || /^eigenes foto/i.test(abs)) return regeln;
  if (istEigenerName(abs, datei.volltext || datei.kopfText || "")) return regeln;
  const sache = k.von && k.von !== "Archiv" ? k.von : void 0;
  let r = stimme(regeln, abs, void 0, k);
  if (sache) r = stimme(r, abs, sache, k);
  return r;
}
function stimme(regeln, abs, sache, k) {
  const s = schluessel(abs);
  const alt = regeln.find((r) => schluessel(r.wenn.absender) === s && r.feld === k.feld && (r.wenn.sache || void 0) === sache);
  const stimmen = { ...alt?.stimmen || (alt ? { [alt.dann]: alt.anzahl } : {}) };
  stimmen[k.zu] = (stimmen[k.zu] || 0) + 1;
  const [dann, anzahl] = Object.entries(stimmen).sort((a, b) => b[1] - a[1])[0];
  const neu = { wenn: { absender: alt?.wenn.absender || abs, ...sache ? { sache } : {} }, feld: k.feld, dann, anzahl, stimmen };
  return alt ? regeln.map((r) => r === alt ? neu : r) : [...regeln, neu];
}
function lernregelAnwenden(d, r) {
  if (!d.felder.absender || istEigenerName(r.wenn.absender, d.volltext || d.kopfText || "")) return;
  const gleich = schluessel(d.felder.absender.wert) === schluessel(r.wenn.absender);
  const aehnlich = !gleich && absenderAehnlich(d.felder.absender.wert, r.wenn.absender);
  if (!gleich && !aehnlich) return;
  if (r.feld === "kategorie" && r.dann === ARBEIT && !d.bestaetigt?.schriftstueck && d.felder.schriftstueck?.wert === "Rechnung" && lohnWoerter(d.volltext || d.kopfText || "") >= 1 && !hatRechnungsMerkmal(d.volltext || d.kopfText || ""))
    d.felder.schriftstueck = { wert: "Abrechnung", sicher: gleich && r.anzahl >= 2, grund: `Gehaltsabrechnung: \u201E${r.wenn.absender}\u201C ist laut deinen Einordnungen Arbeitgeber${aehnlich ? ` (hier gelesen als \u201E${d.felder.absender.wert}\u201C)` : ""}`, quelle: "gelernt", vorher: d.felder.schriftstueck.wert };
  if (!gleich) return;
  if (d.bestaetigt?.[r.feld]) return;
  const jetzt = d.felder[r.feld];
  const kernWert = jetzt ? jetzt.quelle === "regel" ? jetzt.wert : jetzt.vorher : void 0;
  const gegen = Object.entries(r.stimmen || {}).filter(([w]) => w !== r.dann).reduce((a, [, n]) => a + n, 0);
  if (r.wenn.sache) {
    if (kernWert !== r.wenn.sache) return;
  } else if (gegen > 0) return;
  if (jetzt?.wert === r.dann && jetzt.sicher) return;
  const sicher = r.anzahl >= 2 && r.anzahl >= 2 * gegen;
  if (!sicher && jetzt?.sicher) return;
  if (jetzt?.sicher && jetzt.quelle === "regel" && jetzt.wert !== r.dann && (r.anzahl < 3 || gegen > 0)) return;
  const bei = r.wenn.sache ? `bei \u201E${r.wenn.absender}\u201C, wenn \u201E${r.wenn.sache}\u201C vorgeschlagen war,` : `bei \u201E${r.wenn.absender}\u201C`;
  d.felder[r.feld] = { wert: r.dann, sicher, grund: `von dir gelernt: ${bei} ${r.anzahl === 1 ? "einmal" : `${r.anzahl}-mal`} so eingeordnet${gegen ? `, ${gegen}-mal anders` : ""}`, quelle: "gelernt", vorher: kernWert };
}
function absenderAusGelerntem(d, regeln) {
  const a = d.felder.absender;
  if (!a || d.bestaetigt?.absender || a.quelle === "du") return;
  const text = d.volltext || d.kopfText || "";
  regeln = regeln.filter((r) => !nieAbsender(r.wenn.absender) && !istEigenerName(r.wenn.absender, text));
  let best, gleich = false;
  for (const r of regeln) {
    if (schluessel(r.wenn.absender) === schluessel(a.wert)) {
      if (!gleich || r.anzahl > (best?.anzahl || 0)) {
        best = r;
        gleich = true;
      }
    } else if (!gleich && absenderAehnlich(a.wert, r.wenn.absender) && r.anzahl > (best?.anzahl || 0)) best = r;
  }
  if (!best) return;
  if (gleich) {
    if (!a.sicher && best.anzahl >= 2) d.felder.absender = { ...a, sicher: true, grund: `bekannter Absender: von dir ${best.anzahl}-mal eingeordnet` };
    return;
  }
  const lohn = lohnWoerter(d.volltext || d.kopfText || "") >= 1 && !hatRechnungsMerkmal(d.volltext || d.kopfText || "");
  if (!lohn || best.anzahl < 2) {
    d.felder.absender = { ...a, sicher: false, grund: `${a.grund} \xB7 \xE4hnlich wie der bekannte Absender \u201E${best.wenn.absender}\u201C` };
    return;
  }
  d.felder.absender = { wert: best.wenn.absender, sicher: true, grund: `bekannter Absender \u201E${best.wenn.absender}\u201C (gelesen als \u201E${a.wert}\u201C)`, quelle: "gelernt", vorher: a.wert };
}
function korrigieren(d, feld, zu) {
  const n = { ...d, felder: { ...d.felder }, bestaetigt: { ...d.bestaetigt, [feld]: true } };
  const alt = d.felder[feld];
  n.felder[feld] = { wert: zu, sicher: true, grund: alt && alt.wert === zu ? "von dir best\xE4tigt" : `von dir korrigiert (vorher \u201E${alt?.wert ?? "\u2013"}\u201C)`, quelle: "du" };
  return n;
}
function regelnAufAlle(dateien, regeln) {
  return dateien.map((d) => {
    if (d.stufe < 4) return d;
    const n = { ...d, felder: { ...d.felder } };
    absenderAusGelerntem(n, regeln);
    for (const r of regeln) if (r.feld !== "betrifft" || d.stufe >= 5) lernregelAnwenden(n, r);
    return n;
  });
}
const regelnOhneEigene = (regeln, texte = []) => {
  const aus = texte.some((t) => ausgehend(t));
  return regeln.filter((r) => {
    if (nieAbsender(r.wenn.absender)) return false;
    if (istEigenerName(r.wenn.absender)) return aus;
    return !texte.some((t) => istEigenerName(r.wenn.absender, t) && !ausgehend(t));
  });
};
export {
  absenderAehnlich,
  absenderAusGelerntem,
  korrigieren,
  lernen,
  lernregelAnwenden,
  regelnAufAlle,
  regelnOhneEigene,
  schluessel
};
