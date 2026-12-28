// 0.4.64: EIN Betragsleser (lib/betraege.ts) – nie eine abgeschnittene Zahl. Befund: „1318,75“ (Antwort der KI ohne Tausenderpunkt) wurde 318,75.
// Dazu Rechenprobe, Vorschläge für vorhandene Unterlagen (`betraegePruefen`) und die Leser in erkennen/gehalt/ki-sortieren. Erfundene Beträge.
//   node scripts/run-betragskern-tests.mjs                        → grün
//   node scripts/run-betragskern-tests.mjs --kern-js              → dieselben Fälle an kern-js/
//   node scripts/run-betragskern-tests.mjs --wurzel <alter Stand> → Gegenprobe: muss ROT werden (exit 1)
import { resolve } from "node:path"; import { pathToFileURL } from "node:url";
const args = process.argv.slice(2), wurzel = args.includes("--wurzel") ? resolve(args[args.indexOf("--wurzel") + 1]) : resolve(new URL("..", import.meta.url).pathname);
const JS = args.includes("--kern-js"), lade = (n) => import(pathToFileURL(`${wurzel}/${JS ? "kern-js" : "lib"}/${n}.${JS ? "js" : "ts"}`).href);
const B = await lade("betraege"), E = await lade("erkennen"), G = await lade("gehalt"), K = await lade("ki-sortieren"), S = await lade("siebe");
let gruen = 0, rot = 0;
const soll = (name, bed, mehr = "") => { let ok = false; try { ok = typeof bed === "function" ? bed() : bed; } catch (e) { mehr = String(e?.message || e); } if (ok) gruen++; else { rot++; console.log(`🔴 ${name}${mehr ? ` – ${typeof mehr === "function" ? mehr() : mehr}` : ""}`); } };
const J = (x) => JSON.stringify(x);

// --- Feld, Antwort der KI, Eingabe von Hand
for (const [t, c] of Object.entries({ "1318,75": 131875, "1318,00": 131800, "12345,67": 1234567, "1.318,75": 131875, "1 318,75": 131875, "1\u00a0318,75": 131875, "1\u202f318,75": 131875, "1'318,75": 131875, "1’318.75": 131875,
  "1318.75": 131875, "1,318.75": 131875, "1.318,-": 131800, "1.318,-- €": 131800, "1318,– EUR": 131800, "EUR 1.318,75": 131875, "€1318,75": 131875, "1318,75 Euro": 131875, "-12,50 €": -1250, "− 12,50": -1250, "12,50-": -1250, "-€ 12,50": -1250,
  "-1318,75": -131875, "1.318": 131800, "1318": 131800, "318,75": 31875, "318,75 €": 31875, "12,5": 1250, "12.50": 1250, "1234567,00": 123456700, "1.234.567,89": 123456789, "0,99": 99, "109,00 € · Zu zahlen": 10900, "l.318,75": 131875,
  "1,318,75": 131875, "1.318.75": 131875, "1. 318,75": 131875, "1 .318,75": 131875, "1.318 ,75": 131875, "1.318, 75 €": 131875, "1 . 318,75": 131875, "12345": null, "131875": null, "131875 €": null }))
  soll(`„${t}“ → ${c}`, () => B.centAus(t) === c, () => J(B.centAus(t)));
for (const t of ["I 318,75", "l 318,75", "/ 318,75", "| 318,75", "l318,75", "1.3l8,75", "x.318,75", "12,00 / 13,00", "318,755", "12.03.2026", "", "abc", "1.31 8,75"]) soll(`„${t}“ → keine Zahl`, () => B.centAus(t) === null, () => J(B.centAus(t)));
soll("Cent → Text → Cent bleibt gleich", () => [1, 99, 31875, 131875, 1234567, 123456789, -131875].every((c) => B.centAus(B.centText(c)) === c));

// --- Texterkennung: der Strich, der eine Eins war
const f1 = (z, t) => B.betragFunde(z, t)[0];
for (const z of ["l.318,75", "|.318,75", "I.318,75", "/.318,75", "1 .318,75", "i.318,75"]) soll(`„Summe ${z} EUR“ → 1.318,75 sicher`, () => { const f = f1(`Summe ${z} EUR`); return f.cent === 131875 && f.sicher; }, () => J(B.betragFunde(`Summe ${z} EUR`)));
soll("Lücke mitten in der Zahl: „1.31 8,75“ nicht sicher", () => !f1("Summe 1.31 8,75 EUR").sicher);
for (const z of ["I 318,75", "l 318,75", "/ 318,75", "| 318,75", "l318,75", "am 1. 318,75", "1 318,75"]) soll(`„Summe ${z} EUR“ nie still 318,75`, () => { const l = B.betragFunde(`Summe ${z} EUR`); return l.length === 1 && !l[0].sicher && !!l[0].grund && [l[0].cent, l[0].vielleicht].includes(131875); }, () => J(B.betragFunde(`Summe ${z} EUR`)));
soll("„1. 318,75 €“ am Zeilenanfang (Aufzählung?) nicht sicher", () => !f1("1. 318,75 €").sicher);
soll("Tabelle „| 318,75 |“ bleibt 318,75 sicher", () => { const f = f1("| 318,75 |"); return f.cent === 31875 && f.sicher; });
soll("Tabelle über mehrere Zeilen: „Posten | 318,75“ bleibt 318,75 sicher", () => { const l = B.textFunde("Posten | Betrag\nGlas | 318,75\nArbeit | 12,00"); return l.length === 2 && l[0].cent === 31875 && l[0].sicher; });
soll("Tabelle „|318,75|“ bleibt 318,75 sicher", () => { const f = f1("|Glas|318,75|"); return f.cent === 31875 && f.sicher; });
soll("Führungspunkte „Summe .......318,75“", () => { const f = f1("Summe .......318,75"); return f.cent === 31875 && f.sicher; });
soll("Liter „45,20 l 318,75“ ist keine Eins", () => { const l = B.betragFunde("Diesel 45,20 l 318,75"); return l[1].cent === 31875 && l[1].sicher; });
soll("Menge davor „2 318,75 637,50“ → 318,75 und 637,50", () => J(B.betragFunde("Glas 2 318,75 637,50").map((f) => f.cent)) === "[31875,63750]");
soll("Datum, Uhrzeit, Prozent sind kein Betrag", () => !B.betragFunde("12.03.2026 14.30 Uhr 19,00 %").length);
soll("„Gesamtbetrag 2026 550,00“ → 550,00", () => f1("Gesamtbetrag 2026 550,00 EUR").cent === 55000);
soll("„1 318.75 EUR“ (Texterkennung) → 1.318,75", () => f1("Gesamtbetrag 1 318.75 EUR").cent === 131875);
soll("unsicherer Strich wird klar, wenn 1.318,75 noch einmal dasteht", () => { const l = B.textFunde("Kosten I 318,75\nSumme 1.318,75"); return l[0].cent === 131875 && l[0].sicher; });

// --- der Tausenderpunkt fehlt oder ist falsch gelesen (dieselben Fälle wie in BookLedgerPro 0.1.37)
for (const z of ["1318,75", "1,318,75", "1.318.75", "1. 318,75", "1 .318,75", "1 . 318,75", "1.318 ,75", "1.318, 75", "1\u00a0318,75", "1'318,75"])
  soll(`Zeile „Endsumme ${z} EUR“ → 1.318,75 sicher`, () => { const l = B.betragFunde(`Endsumme ${z} EUR`); return l.length === 1 && l[0].cent === 131875 && l[0].sicher; }, () => J(B.betragFunde(`Endsumme ${z} EUR`)));
for (const z of ["131875", "131875 EUR", "EUR 131875"]) { const r = () => B.betraegeLesen(`Rechnung\nEndsumme ${z}`, "Rechnung").find((b) => b.rolle === "zu-zahlen"); soll(`„Endsumme ${z}“: das Komma fehlt → nicht sicher, mit Grund`, () => !r().sicher && /Komma/.test(r().grund) && !E.erkenneBetrag(`Rechnung\nEndsumme ${z}`).sicher, () => J([r(), E.erkenneBetrag(`Rechnung\nEndsumme ${z}`)])); }
soll("„131875“ wird klar, wenn 1.318,75 noch einmal dasteht", () => { const f = B.textFunde("Endsumme 131875\nBitte überweisen Sie 1.318,75 EUR")[0]; return f.cent === 131875 && f.sicher; });
soll("Jahr und Nummer sind kein Betrag ohne Komma („Gesamtbetrag 2026“, „Kunde 131875“)", () => !B.betragFunde("Gesamtbetrag 2026").length && !B.betragFunde("Kunde 131875").length);
const RES = (t) => B.textFunde(t).find((f) => f.cent === 231875 || f.cent === 31875 || f.vielleicht === 31875);
soll("„2 318,75“ allein: nicht sicher (Tausender oder Menge 2)", () => { const f = RES("Endsumme 2 318,75 EUR"); return f.cent === 231875 && f.vielleicht === 31875 && !f.sicher && /Menge/.test(f.grund); }, () => J(RES("Endsumme 2 318,75 EUR")));
soll("… Netto und MwSt gehen auf → 2.318,75 sicher", () => { const f = RES("Netto 1.948,53 EUR\nMwSt 370,22 EUR\nEndsumme 2 318,75 EUR"); return f.cent === 231875 && f.sicher; }, () => J(B.textFunde("Netto 1.948,53 EUR\nMwSt 370,22 EUR\nEndsumme 2 318,75 EUR")));
soll("… Steuer allein passt → 2.318,75 sicher", () => { const f = RES("darin 19 % MwSt 370,22 EUR\nEndsumme 2 318,75 EUR"); return f.cent === 231875 && f.sicher; });
soll("… Summe der Positionen davor → 2.318,75 sicher", () => { const f = RES("Glas 1.480,00\nRahmen 520,50\nArbeit 249,50\nAnfahrt 68,75\nSumme 2 318,75"); return f.cent === 231875 && f.sicher; });
soll("… Menge 2 mal 318,75 steht als 637,50 in der Zeile → 318,75 sicher", () => { const f = RES("Glasscheibe 2 318,75 637,50"); return f.cent === 31875 && f.sicher; });
soll("… Menge 2, die Summe darunter geht nur so auf → 318,75 sicher", () => { const f = RES("Glasscheibe 2 318,75\nArbeit 100,00\nSumme 418,75"); return f.cent === 31875 && f.sicher; }, () => J(B.textFunde("Glasscheibe 2 318,75\nArbeit 100,00\nSumme 418,75")));
soll("„Pos. 6        100,00“ (breite Lücke) bleibt 100,00", () => B.centAus(E.erkenneBetrag("Minderpreis Pos. 6        100,00 EUR").wert) === 10000);
soll("KI liest „2 318,75“ als 2318,75, im Text undeutlich: nicht sicher, mit Grund", () => { const b = B.betraegeMitKi("Endsumme 2 318,75 EUR", [], [{ rolle: "zu-zahlen", betrag: "2318,75" }])[0]; return b.cent === 231875 && !b.sicher && /undeutlich/.test(b.grund); });

// --- die Leser im Kern
const mk = (text) => S.siebe({ pfad: "x.pdf", name: "x.pdf", art: "pdf", groesse: text.length, geaendert: 0, kopfText: text.slice(0, 1500), volltext: text, felder: {}, stufe: 1 }, 5);
const RG = (z) => `Muster Glas GmbH\nRechnung Nr. 4711\nDatum: 03.11.2026\nRechnungsbetrag ${z} EUR`;
soll("Rechnungsbetrag „l.318,75“ → 1.318,75", () => B.centAus(E.erkenneBetrag(RG("l.318,75")).wert) === 131875, () => J(E.erkenneBetrag(RG("l.318,75"))));
soll("Rechnungsbetrag „I 318,75“ → nicht sicher, mit Grund", () => { const w = E.erkenneBetrag(RG("I 318,75")); return !w.sicher && /Strich/.test(w.grund); }, () => J(E.erkenneBetrag(RG("I 318,75"))));
soll("durch die Siebe: „I 318,75“ bleibt offen (Feld und Beträge)", () => { const d = mk(RG("I 318,75")); return !d.felder.betrag.sicher && !d.betraege.find((b) => b.rolle === "zu-zahlen").sicher; });
soll("durch die Siebe: „1318,75“ steht als 1318,75 in Feld und Beträgen, sicher", () => { const d = mk(RG("1318,75")); return B.centAus(d.felder.betrag.wert) === 131875 && d.felder.betrag.sicher && d.betraege.some((b) => b.rolle === "zu-zahlen" && b.cent === 131875 && b.sicher); });
soll("MwSt: der Steuersatz „19,00 %“ ist nicht der Betrag", () => B.betraegeLesen("MwSt 19,00 % 23,75").find((b) => b.rolle === "mwst")?.cent === 2375);
const ABR = (z) => `Beispiel GmbH\nGehaltsabrechnung Oktober 2026\nLohnsteuer 200,00\nRentenversicherung 180,00\nGesamt-Brutto 1.900,00\nNettolohn ${z}\nAuszahlung ${z}`;
soll("Gehaltsabrechnung „1318,75“ → 1.318,75", () => { const g = G.gehaltLesen(ABR("1318,75")); return B.centAus(g.auszahlung) === 131875 && B.centAus(g.netto) === 131875; }, () => J(G.gehaltLesen(ABR("1318,75"))));
soll("Gehaltsabrechnung „l.318,75“ nie 318,75", () => { const g = G.gehaltLesen(ABR("l.318,75")); return B.centAus(g.auszahlung) === 131875; }, () => J(G.gehaltLesen(ABR("l.318,75"))));
const plan = (b) => K.planPruefen(J({ plan: [{ kennung: "D01", bereich: "Versicherungen", betrag: b, betraege: [{ rolle: "erstattung", betrag: b }] }] }), ["D01"], ["Versicherungen"]).eintraege[0];
for (const [b, c] of [["1318,75", 131875], ["1.318,75", 131875], [1318.75, 131875], [1318.7, 131870], ["1.318,-", 131800], ["1 318,75 €", 131875], ["-1318,75", -131875]])
  soll(`Plan der KI: ${J(b)} → ${c}`, () => B.centAus(plan(b).betrag) === c && B.centAus(plan(b).betraege[0].betrag) === c, () => J(plan(b)));
soll("Plan der KI: „I 318,75“ wird weggelassen, nicht geraten", () => plan("I 318,75").betrag === undefined);

// --- Rechenprobe
const LEIST = (k, e) => `Muster Versicherung AG\nIhr Glasschaden\nReparaturkosten ${k} EUR\nabzüglich Selbstbeteiligung 150,00 EUR\nVersicherungsleistung ${e} EUR`;
soll("Kosten − Selbstbeteiligung = Leistung geht auf: kein Hinweis", () => B.rechenprobe(LEIST("1.318,75", "1.168,75")).size === 0);
soll("geht nicht auf (Tausender fehlt): beide Beträge mit Grund", () => { const m = B.rechenprobe(LEIST("318,75", "1.168,75")); return m.has(31875) && m.has(116875) && /ergibt nicht/.test(m.get(31875)); });
soll("geht nicht auf (Ziffer falsch): Hinweis", () => B.rechenprobe(LEIST("1.318,75", "1.188,75")).size === 2);
const NMB = (n, m, b) => `Netto ${n} EUR\nMwSt 19 % ${m} EUR\nRechnungsbetrag ${b} EUR`;
soll("Netto + MwSt = Brutto geht auf", () => B.rechenprobe(NMB("1.000,00", "190,00", "1.190,00")).size === 0);
soll("Netto + MwSt ≠ Brutto: Betrag nicht sicher, mit Grund", () => { const w = E.erkenneBetrag(NMB("1.000,00", "190,00", "190,50")); const l = B.betraegeLesen(NMB("1.000,00", "190,00", "190,50")); return !w.sicher && /ergibt nicht/.test(w.grund) && !l.find((b) => b.rolle === "zu-zahlen").sicher; });
soll("Unterschied erklärt sich durch Versand: kein Hinweis", () => B.rechenprobe("Netto 100,00\nMwSt 19 % 19,00\nVersand 5,90\nRechnungsbetrag 124,90").size === 0);
soll("mehrere Posten, dann der Abzug: kein Hinweis", () => B.rechenprobe("Kosten Glas 100,00\nKosten Arbeit 50,00\nabzüglich Anzahlung 30,00\nzu zahlen 120,00").size === 0);

// --- vorhandene Unterlagen nachrechnen
const T = "Muster Versicherung AG\nReparaturkosten 1.468,75 EUR\nabzüglich Selbstbeteiligung 150,00 EUR\nErstattung 1.318,75 EUR\nMusterstadt, 03.11.2026";
const p = (t, art, g) => B.betraegePruefen(t, art, g);
soll("typischer Fall: 318,75 von der KI → 1.318,75 sicher, Feld und Betrag", () => { const r = p(T, "Bescheid", { betrag: "318,75 €", betraege: [{ rolle: "erstattung", cent: 31875, quelle: "ki", sicher: true }] }); const v = r.vorschlaege[0]; return r.vorschlaege.length === 1 && v.rolle === "erstattung" && v.alt === 31875 && v.neu === 131875 && v.sicher && !!v.grund && r.haupt.neu === 131875 && r.haupt.text === "1.318,75 €" && r.haupt.sicher; }, () => J(p(T, "Bescheid", { betrag: "318,75 €", betraege: [{ rolle: "erstattung", cent: 31875, quelle: "ki" }] })));
soll("nur das alte Textfeld", () => { const r = p(T, "Bescheid", { betrag: "318,75 €" }); return !r.vorschlaege.length && r.haupt.alt === 31875 && r.haupt.neu === 131875 && r.haupt.sicher; });
soll("von dir gesetzt: nie anfassen", () => { const r = p(T, "Bescheid", { betrag: { wert: "318,75 €", quelle: "du" }, betraege: [{ rolle: "erstattung", cent: 31875, quelle: "du" }] }); return !r.vorschlaege.length && r.haupt === null; });
soll("Hauptbetrag von dir: auch das alte Feld bleibt", () => p(T, "Bescheid", { betrag: "318,75 €", betraege: [{ rolle: "erstattung", cent: 31875, quelle: "du" }] }).haupt === null);
soll("richtig gespeichert: kein Vorschlag", () => { const r = p(T, "Bescheid", { betrag: "1.318,75 €", betraege: [{ rolle: "erstattung", cent: 131875, quelle: "ki" }] }); return !r.vorschlaege.length && r.haupt === null; });
soll("318,75 steht auch allein im Text: Betrag der KI bleibt", () => !p(`${T}\nPorto und Material 318,75 EUR`, "Bescheid", { betraege: [{ rolle: "sonstiges", cent: 31875, quelle: "ki" }] }).vorschlaege.length);
soll("zwei mögliche Tausender: Vorschlag nicht sicher", () => { const v = p("Kosten 1.318,75 EUR\nAnderes 2.318,75 EUR", "Brief", { betraege: [{ rolle: "sonstiges", cent: 31875, quelle: "ki" }] }).vorschlaege[0]; return v.neu !== null && !v.sicher; });
soll("Strich im Text: Vorschlag 1.318,75, nicht sicher", () => { const v = p("Erstattung I 318,75 EUR", "Bescheid", { betraege: [{ rolle: "erstattung", cent: 31875, quelle: "ki" }] }).vorschlaege[0]; return v.neu === 131875 && !v.sicher; });
soll("Betrag steht nirgends: nur prüfen, nichts löschen", () => { const v = p("Brief ohne Rolle 20,00 EUR", "Brief", { betraege: [{ rolle: "sonstiges", cent: 9900, quelle: "ki" }] }).vorschlaege[0]; return v.neu === null && !v.sicher; });
soll("Null nach dem Tausender: „1009,46“ war als 9,46 gespeichert", () => p("Erstattung 1.009,46 EUR", "Bescheid", { betraege: [{ rolle: "erstattung", cent: 946, quelle: "ki" }] }).vorschlaege[0]?.neu === 100946);
soll("Minus bleibt", () => p("Erstattung 1.318,75 EUR", "Bescheid", { betraege: [{ rolle: "erstattung", cent: -31875, quelle: "ki" }] }).vorschlaege[0]?.neu === -131875);
soll("nichts gespeichert: Hauptbetrag aus dem Text", () => { const r = p(T, "Bescheid", {}); return r.haupt.alt === null && r.haupt.neu === 131875; });
soll("Text ohne Beträge: kein Urteil", () => { const r = p("Einladung zum Sommerfest", "Brief", { betrag: "318,75 €" }); return !r.vorschlaege.length && r.haupt === null; });
soll("betragImText", () => B.betragImText(T, 131875) === true && B.betragImText(T, 31875) === false && B.betragImText("ohne Zahl", 100) === null);
// --- Endsumme ist Endsumme
const feld = (t) => { const d = mk(t); return { c: B.centAus(d.felder.betrag?.wert), s: d.felder.betrag?.sicher, art: d.felder.schriftstueck?.wert, r: Object.fromEntries((d.betraege || []).map((b) => [b.rolle, b.cent])) }; };
const KOPF = "Muster Glas GmbH\nRechnung Nr. 4711\nDatum: 03.11.2026\nGlas 2 Stück 612,00 EUR\nArbeit 94,75 EUR\n";
for (const z of ["Endsumme 1.318,75 EUR", "Schlussbetrag: 1.318,75 €", "Abschlussbetrag 1.318,75", "Gesamtsumme 1.318,75", "Rechnungssumme 1.318,75 EUR", "Zahlbetrag 1.318,75", "Bitte überweisen Sie 1.318,75 EUR bis zum 03.12.2026.", "Sie müssen noch 1.318,75 EUR zahlen.", "1.318,75 EUR sind bis zum 03.12.2026 zu zahlen.", "Der Betrag von 1.318,75 € ist zu überweisen.", "Endsumme\n1.318,75 EUR", "Zwischensumme     MwSt     Endsumme\n1.108,19     210,56     1.318,75", "Endsumme ........................................................................ 1.318,75", "Zu zahlen: 1.318,75 €\nLohnkosten im Rechnungsbetrag: 94,75 €"])
  soll(`Rechnung mit „${z.replace(/\n/g, " ⏎ ").slice(0, 60)}“ → 1.318,75 sicher`, () => { const f = feld(KOPF + z); return f.c === 131875 && f.s && f.r["zu-zahlen"] === 131875; }, () => J(feld(KOPF + z)));
soll("„Zu zahlen: 1.318 €“ ohne Nachkommastellen", () => feld(KOPF + "Zu zahlen: 1.318 €").c === 131800, () => J(feld(KOPF + "Zu zahlen: 1.318 €")));
{ const f = () => feld("Muster Versicherung AG\nAbrechnung Ihres Glasschadens\nDatum: 03.11.2026\nReparaturkosten 1.468,75 EUR\nabzüglich Selbstbeteiligung 150,00 EUR\nVersicherungsleistung 1.318,75 EUR"); soll("Versicherungsleistung = Erstattung und Hauptbetrag, die Selbstbeteiligung nie", () => f().c === 131875 && f().r.erstattung === 131875 && !Object.values(f().r).includes(15000), () => J(f())); }
soll("Selbstbeteiligung allein ist nie der Betrag", () => feld("Muster Versicherung AG\nRechnung\nIhre Selbstbeteiligung beträgt 150,00 EUR").c === null, () => J(feld("Muster Versicherung AG\nRechnung\nIhre Selbstbeteiligung beträgt 150,00 EUR")));
{ const f = () => feld("Muster Versicherung AG\nVersicherungsschein Hausrat\nVertrag Nr. 4711\nVersicherungssumme 60.000,00 EUR\nSelbstbeteiligung 150,00 EUR\nJahresbeitrag 148,72 EUR"); soll("Vertrag/Versicherung: der Jahresbeitrag, nicht die Versicherungssumme", () => f().c === 14872 && f().s && f().r.beitrag === 14872, () => J(f())); }
soll("„Beitrag steigt von 74,20 auf 79,80“ → der neue", () => B.betraegeLesen("Ihr Jahresbeitrag steigt von 74,20 EUR auf 79,80 EUR", "Vertrag").find((b) => b.rolle === "beitrag")?.cent === 7980);
soll("Abrechnung: Nachzahlung vor Gesamtkosten", () => { const f = feld("Stadtwerke Beispielstadt\nJahresabrechnung Strom 2025\nGesamtkosten brutto 1.318,75 EUR\nAbschläge 1.200,00 EUR\nNachzahlung 118,75 EUR"); return f.c === 11875 && f.s; });
soll("„falls eine Nachzahlung entsteht … 195,00“ verdrängt sie nicht", () => B.betraegeLesen("Nachzahlung 212,40 EUR\nWenn eine Nachzahlung entsteht: ab August monatlich 195,00 EUR", "Abrechnung").find((b) => b.rolle === "nachzahlung")?.cent === 21240);
soll("Steuertabelle „7 % Netto … Brutto …“ verdrängt „Gesamt“ nicht", () => B.centAus(E.erkenneBetrag("Gesamt EUR 87,20\n19 % Netto 26,05 MwSt 4,95 Brutto 31,00\n7 % Netto 52,52 MwSt 3,68 Brutto 56,20").wert) === 8720);
{ const RT = "Netto 2.000,00\nMwSt 19 % 380,00\nEndsumme 2.380,00", kiB = (cent) => ({ betraege: [{ rolle: "zu-zahlen", cent, quelle: "ki", haupt: true }] }), V = (cent, q) => p(RT, "Rechnung", q || kiB(cent)).vorschlaege[0];
  soll("Endsumme 2.380,00, gespeichert 380,00 (steht auch als MwSt da): 2.380,00, sicher", () => V(38000)?.neu === 238000 && V(38000).sicher, () => J(V(38000)));
  soll("KI nahm Netto statt Endsumme: wird gefragt, nicht vorab angehakt", () => V(200000)?.neu === 238000 && !V(200000).sicher, () => J(V(200000)));
  soll("Endsumme stimmt: kein Vorschlag; von dir Gesetztes bleibt", () => !V(238000) && !V(0, { betraege: [{ rolle: "zu-zahlen", cent: 38000, quelle: "du" }] }));
  soll("Kaskoersatzleistung ist die Leistung", () => B.betraegeLesen("Kaskoersatzleistung 1.318,75 EUR", "Brief").find((b) => b.rolle === "erstattung")?.cent === 131875); }
// --- Beträge der KI
{ const RT = KOPF + "Endsumme 1.318,75 EUR", regel = () => B.betraegeLesen(RT, "Rechnung"), ki = (b, alt = regel()) => B.betraegeMitKi(RT, alt, [{ rolle: "zu-zahlen", betrag: b }]).find((x) => x.rolle === "zu-zahlen");
  soll("KI nennt den Betrag aus dem Text: sicher", () => { const b = ki("1318,75"); return b.cent === 131875 && b.sicher && b.quelle === "ki"; });
  soll("KI nennt einen anderen, im Text steht 1.318,75: der bleibt, nicht sicher, mit Grund", () => { const b = ki("318,75"); return b.cent === 131875 && !b.sicher && /KI nennt 318,75/.test(b.grund); }, () => J(ki("318,75")));
  soll("KI nennt einen Betrag, den es im Text nicht gibt: nicht sicher, mit Grund", () => { const b = ki("99,00", []); return b.cent === 9900 && !b.sicher && /nicht im Text/.test(b.grund); });
  soll("von dir Gesetztes bleibt", () => { const b = ki("318,75", [{ rolle: "zu-zahlen", cent: 500, quelle: "du", sicher: true }]); return b.cent === 500 && b.quelle === "du"; }); }
{ const lang = Array.from({ length: 4000 }, (_, i) => `Posten ${i} | ${(i * 7) % 900},${String(i % 100).padStart(2, "0")} EUR | l.${100 + i % 800},10`).join("\n"), t0 = Date.now(); let ok = false; try { B.betraegePruefen(lang, "Rechnung", { betrag: "1,00 €" }); ok = true; } catch { /* alter Stand */ } soll(`4000 Zeilen unter 2 s (${Date.now() - t0} ms)`, ok && Date.now() - t0 < 2000); }
console.log(`\nBetragskern${JS ? " (kern-js)" : ""}: ${gruen} grün · ${rot} rot`); process.exit(rot ? 1 : 0);
