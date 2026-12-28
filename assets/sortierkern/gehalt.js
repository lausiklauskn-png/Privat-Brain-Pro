// Erzeugt aus Datei-Organizer lib/gehalt.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { betragFunde, textFunde } from "./betraege.js";
const MON = ["januar", "februar", "m\xE4rz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
const zeile = (t, wort) => {
  const re = new RegExp(`^\\s*(?:\\d{3,4}\\s+)?${wort}`, "i");
  const zeilen = t.split("\n"), alle = textFunde(t);
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i], m = re.exec(z);
    if (!m) continue;
    const f = alle.filter((x) => x.zeile === i).find((x) => x.index >= m[0].length && !x.ohneCent);
    if (!f || !/^[^\d]{0,40}$/.test(z.slice(m[0].length, f.index))) continue;
    return f.sicher ? f.text : void 0;
  }
  return void 0;
};
function istGehaltsabrechnung(text) {
  const t = text.toLowerCase();
  const kopf = t.split("\n").slice(0, 8).join("\n");
  if (/(kranken|eltern|mutterschafts|übergangs|arbeitslosen)geld/.test(kopf) && /bescheid|bewilligung/.test(kopf)) return false;
  if (/\barbeitsvertrag\b|\banstellungsvertrag\b/.test(kopf)) return false;
  return /(brutto|bezüge|entgelt|bruttolohn)/.test(t) && /(netto|auszahlung)/.test(t) && /(lohnsteuer|rentenversicherung|krankenversicherung|sv-nummer|sozialversicherung)/.test(t);
}
function istLohnsteuerBeleg(text) {
  const kopf = text.split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 15);
  return kopf.some((z) => /^(ausdruck der\s+)?(elektronischen?\s+)?lohn\s*steuer\s*-?\s*(b\s*e\s*s\s*c\s*h\s*e\s*i\s*n\s*i\s*g\s*u\s*n\s*g|k\s*a\s*r\s*t\s*e)(?![\p{L}])/iu.test(z) && !/\b(bitte|senden|reichen|fehlt|benötig)/i.test(z));
}
function istMeldebescheinigung(text) {
  const kopf = text.split("\n").map((z) => z.trim()).filter(Boolean).slice(0, 6);
  return kopf.some((z) => /^meldebescheinigung\s+zur\s+sozialversicherung\b/i.test(z) && !/\b(bitte|senden|reichen|fehlt|benötig)/i.test(z));
}
function meldeAbsender(text) {
  const ag = arbeitgeberZeile(text);
  if (ag) return ag;
  const z = text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const kk = z.find((x) => /\b(krankenkasse|AOK|BKK|IKK|DAK|Barmer|Techniker Krankenkasse|Ersatzkasse|Knappschaft)\b/i.test(x) && x.length <= 80 && !/^meldebescheinigung/i.test(x));
  return kk ? kk.replace(/\s+/g, " ").trim() : null;
}
function arbeitgeberZeile(text) {
  const z = text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  const feld = z.map((x) => /\barbeitgeber\s*:\s*(.{3,80}?)(?=\s{2,}|\s*[,;·|]|\s+arbeitnehmer|$)/i.exec(x)?.[1]).find(Boolean);
  const mitForm = feld || z.find((x) => (/\b(gmbh|mbh|gbr)\b/i.test(x) || /\b(AG|KG|OHG|UG|SE|e\.\s?K\.|e\.\s?V\.)(?![\p{L}])/u.test(x)) && !/finanzamt|krankenkasse/i.test(x));
  if (!mitForm) return null;
  return mitForm.replace(/^.*?\barbeitgeber\s*:\s*/i, "").split(/\s*[,·|;]\s*|\s{2,}|\s+arbeitnehmer\b/i)[0].replace(/\s+/g, " ").trim().slice(0, 80) || null;
}
const LOHN_WORT = /\b(lohnsteuer|steuerklasse|sozialversicherung|rentenversicherung|arbeitslosenversicherung|pflegeversicherung|solidarit(ä|ae)tszuschlag|kirchensteuer|arbeitslohn|bruttolohn|nettolohn|bruttoarbeitslohn|monatslohn|stundenlohn|entgelt\w*|gehalt\w*|lohnabrechnung|arbeitgeber\w*|arbeitnehmer\w*|personalnummer|sv-?nummer|kinderfreibetr(a|ä)g\w*)\b/gi;
function lohnWoerter(text) {
  return new Set((text.match(LOHN_WORT) || []).map((w) => w.toLowerCase().replace(/ae/g, "\xE4"))).size;
}
const hatRechnungsMerkmal = (text) => /(umsatzsteuer|\bust\b|\bust[.-]|mwst|mehrwertsteuer|rechnungsbetrag|rechnung\s*(nr|nummer|-nr)|zzgl\.?)/i.test(text);
function rechnungIstLohn(text) {
  if (hatRechnungsMerkmal(text)) return false;
  return lohnWoerter(text) >= 2 && /\b(lohnsteuer|steuerklasse|monatslohn|stundenlohn|bruttolohn|nettolohn|gehalt\b|gehaltsabrechnung|lohnabrechnung|entgeltabrechnung)\b/i.test(text);
}
function gehaltLesen(text) {
  if (!istGehaltsabrechnung(text)) return null;
  const t = text.replace(/\r/g, "");
  const g = { bezuege: [] };
  const m1 = t.match(new RegExp(`(${MON.join("|")})\\s+(20\\d{2})`, "i"));
  const m2 = t.match(/abrechnungszeitraum\s*:?\s*(\d{2})\.(20\d{2})/i);
  if (m1) g.zeitraum = `${m1[2]}-${String(MON.indexOf(m1[1].toLowerCase()) + 1).padStart(2, "0")}`;
  else if (m2) g.zeitraum = `${m2[2]}-${m2[1]}`;
  g.brutto = zeile(t, "(?:gesamt-brutto|bruttolohn gesamt|gesamtbrutto|brutto gesamt|bruttobez\xFCge)");
  g.netto = zeile(t, "(?:nettobez\xFCge|nettolohn|nettoverdienst|netto)");
  g.auszahlung = zeile(t, "(?:auszahlungsbetrag|auszahlung|\xFCberweisungsbetrag)");
  g.lohnsteuer = zeile(t, "lohnsteuer");
  g.kirchensteuer = zeile(t, "kirchensteuer");
  g.soli = zeile(t, "solidarit\xE4tszuschlag");
  g.kv = zeile(t, "krankenversicherung");
  g.rv = zeile(t, "rentenversicherung");
  g.av = zeile(t, "arbeitslosenversicherung");
  g.pv = zeile(t, "pflegeversicherung");
  g.steuerklasse = t.match(/(?:st\.?\s?kl\.?|steuerklasse)\s*:?\s*([1-6])\b/i)?.[1];
  const id = t.match(/(?:steuer-id|identifikationsnummer)[^\d\n]{0,20}((?:\d\s?){11})/i)?.[1];
  if (id) g.steuerId = id.replace(/\s/g, "");
  const sv = t.match(/(?:sv-nummer|sozialversicherungsnummer|versicherungsnummer)\s*:?\s*(\d{2}\s?\d{6}\s?[A-Z]\s?\d{3})/i)?.[1];
  if (sv) g.svNummer = sv.replace(/\s/g, "");
  g.krankenkasse = t.match(/krankenkasse\s*:?\s+([^\n]+?)(?:\s{2,}|$)/im)?.[1]?.trim();
  g.personalNr = t.match(/personal-?\s?(?:nr\.?|nummer)\s*:?\s*(\d{3,})/i)?.[1];
  const bis = t.search(/gesamt-brutto|bruttolohn gesamt|gesamtbrutto/i);
  for (const z of t.slice(0, bis > 0 ? bis : t.length).split("\n")) {
    const f = betragFunde(z).pop();
    if (!f || !f.sicher || f.ohneCent || !/^(?:\s*EUR)?\s*$/.test(z.slice(f.ende))) continue;
    const m = /^\s*(?:\d{4}\s+)?([A-Za-zÄÖÜäöüß][^:\d]{2,40}?)\s*:?\s+$/.exec(z.slice(0, f.index));
    if (m && !/steuer-id|personal|eintritt|sv-nummer|kinderfreibetrag/i.test(m[1])) g.bezuege.push({ bezeichnung: m[1].trim(), betrag: f.text });
  }
  return g;
}
export {
  arbeitgeberZeile,
  gehaltLesen,
  hatRechnungsMerkmal,
  istGehaltsabrechnung,
  istLohnsteuerBeleg,
  istMeldebescheinigung,
  lohnWoerter,
  meldeAbsender,
  rechnungIstLohn
};
