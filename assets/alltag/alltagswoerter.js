// Erzeugt aus Familienakte lib/alltagswoerter.ts (tools/alltag-nachziehen.mjs). Nicht von Hand ändern.
/** Alltagswörter der Suche – EINE Quelle für alle Pro-Apps (2.28.144, Klaus am Gerät: „ich suche meine Krankschreibungen“ fand keine einzige
 *  Arbeitsunfähigkeitsbescheinigung, dafür eine Gehaltsabrechnung). Ohne Importe; die Private Akte zieht diese Datei byte-gleich nach.
 *
 *  Eine Gruppe = Wörter für dieselbe Sache, egal wie man sie nennt. Geschrieben wird der Wortanfang („krankschreibung“ trifft auch „Krankschreibungen“ und
 *  „Folgekrankschreibung“); mehrere Wörter stehen im Text hintereinander („gelb schein“ trifft „gelber Schein“). Wörter bis drei Zeichen gelten nur ganz
 *  („au“ nie in „Auto“, „teil i“ nie in „Teil II“). Umlaute normal schreiben – ae/oe/ue und ohne Punkte werden mitgefunden.
 *  `art`: so heißt das Papier selbst; `sonst`: Umschreibungen. `bereiche`: wo so etwas liegt, naheliegendster zuerst (Bereiche der Bibliothek).
 *  Nicht zusammenlegen, was verschiedene Papiere sind: Rentenbescheid und Renteninformation stehen darum in KEINER Gruppe. */
                                                                                                                          
const GESUND = "Gesundheit & Pflege", ARBEIT = "Rente, Arbeit & Sozialversicherung", AUTO = "Auto & Mobilität", RAD = "Motorrad", AMT = "Steuern & Behörden", PERSON = "Familie & persönliche Dokumente";
export const ALLTAGS_GRUPPEN                           = [
  { id: "krankschreibung", art: ["arbeitsunfähigkeitsbescheinigung", "au bescheinigung", "au schein", "krankschreibung", "krankenschein", "krankschein", "gelb schein"], sonst: ["arbeitsunfähig", "krankgeschrieben", "krankmeldung", "krank gemeldet", "au", "eau"], bereiche: [GESUND, ARBEIT] },
  { id: "gehaltsabrechnung", art: ["gehaltsabrechnung", "lohnabrechnung", "entgeltabrechnung", "verdienstabrechnung", "bezügeabrechnung", "gehaltsnachweis", "gehaltsmitteilung", "lohnzettel", "gehaltszettel", "lohnstreifen", "lohnschein"], sonst: ["abrechnung der brutto"], bereiche: [ARBEIT, "Finanzen & Konten"] },
  { id: "fahrzeugschein", art: ["fahrzeugschein", "zulassungsbescheinigung teil i", "zulassungsbescheinigung teil 1", "kfz schein"], sonst: [], bereiche: [AUTO, RAD] },
  { id: "fahrzeugbrief", art: ["fahrzeugbrief", "zulassungsbescheinigung teil ii", "zulassungsbescheinigung teil 2", "kfz brief"], sonst: [], bereiche: [AUTO, RAD] },
  { id: "hauptuntersuchung", art: ["hauptuntersuchung", "tüv", "hu bericht", "hu prüfbericht", "hu au", "au hu", "hu und au", "au und hu"], sonst: ["prüfplakette"], bereiche: [AUTO, RAD] },
  { id: "bussgeld", art: ["strafzettel", "knöllchen", "bußgeld", "verwarnungsgeld", "verwarnung"], sonst: ["ordnungswidrigkeit"], bereiche: [AUTO, AMT] },
  { id: "fuehrerschein", art: ["führerschein", "fahrerlaubnis"], sonst: [], bereiche: [AUTO, PERSON] },
  { id: "impfpass", art: ["impfpass", "impfausweis", "impfbuch"], sonst: [], bereiche: [GESUND] },
  { id: "nebenkosten", art: ["nebenkostenabrechnung", "betriebskostenabrechnung"], sonst: [], bereiche: ["Haus & Wohnung"] },
];

const flach = (t        ) => t.toLocaleLowerCase("de").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const mitE = (t        ) => t.toLocaleLowerCase("de").replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
/** Eine Form als Muster über normalisierten Text (klein, ohne Punkte über den Buchstaben). */
function muster(form        )           {
  return [...new Set([flach(form), mitE(form)])].map((f) => f.split(" ").map((w, i, alle) => w.length <= 3 ? `(?<![\\p{L}\\p{N}])${w}(?![\\p{L}\\p{N}])`
    : `${alle.length > 1 || w.length < 8 ? `(?<![\\p{L}\\p{N}])${w}\\p{L}{0,3}(?![\\p{L}\\p{N}])` : `${w}\\p{L}*`}`).join("[\\s./\\-]+"));
}
                                            
                                                                  
const bauen = (g               , gilt                            = () => true)         => ({ art: new RegExp(g.art.filter(gilt).flatMap(muster).join("|"), "u"), alle: new RegExp([...g.art, ...g.sonst].filter(gilt).flatMap(muster).join("|"), "u") });
/** „AU“ heißt am Auto Abgasuntersuchung (Fund der Privaten Akte: „HU / AU“ im Prüfbericht galt als Krankschreibung). Ist im selben Text oder in der Frage von HU, TÜV oder
 *  Abgasuntersuchung die Rede, zählt die Abkürzung nicht als Krankschreibung – ausgeschriebene Wörter („arbeitsunfähig“ …) zählen weiter. */
const AM_AUTO = /(?<![\p{L}\p{N}])(?:hu|asu|tuv|tuev)(?![\p{L}\p{N}])|hauptuntersuchung|abgasuntersuchung|pru?e?fplakette/u;
const gilt = (f        , text        )         => f.ohneAu && AM_AUTO.test(text) ? f.ohneAu : f;
const FERTIG           = ALLTAGS_GRUPPEN.map((gruppe) => ({ gruppe, ...bauen(gruppe), ...(gruppe.id === "krankschreibung" ? { ohneAu: bauen(gruppe, (form) => !/^au( |$)/.test(form)) } : {}) }));
const JE = new Map(FERTIG.map((f) => [f.gruppe.id, f]));

/** Alltagswörter in einer normalisierten Frage; `rest` = die Frage ohne sie. */
export function alltagsFrage(normalisiert        )                                             {
  const gruppen                  = []; let rest = normalisiert;
  for (const f of FERTIG) { const { alle } = gilt(f, normalisiert); let dabei = false; for (;;) { const m = rest.match(alle); if (!m || !m[0]) break; dabei = true; rest = `${rest.slice(0, m.index)} ${rest.slice(m.index  + m[0].length)}`; } if (dabei) gruppen.push(f.gruppe); }
  return { gruppen, rest: rest.replace(/\s+/g, " ").trim() };
}
/** Steht die Sache im normalisierten Text? „art“ = das Papier selbst ist genannt, „erwaehnt“ = nur umschrieben. */
export function alltagsImText(normalisiert        , id        )                            {
  const f = JE.get(id); if (!f) return null; const m = gilt(f, normalisiert); return m.art.test(normalisiert) ? "art" : m.alle.test(normalisiert) ? "erwaehnt" : null;
}
/** Welche Papiere nennt dieser kurze Text (Titel, Dateiname, Kopf)? */
export const papierArten = (normalisiert        ) => FERTIG.filter((f) => gilt(f, normalisiert).art.test(normalisiert)).map((f) => f.gruppe.id);
