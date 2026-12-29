// Erzeugt aus Datei-Organizer lib/siebe.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { arbeitgeberZeile, istGehaltsabrechnung, gehaltLesen, istLohnsteuerBeleg, istMeldebescheinigung, lohnWoerter, meldeAbsender, rechnungIstLohn } from "./gehalt.js";
import { anzeigeName, personZuordnen, schreibweisenAkte } from "./personen.js";
import { istArbeitsagentur, absenderAusGruss, anschriftText, ruecksendeZeile, absenderAusRuecksende, absenderBestaetigt, absenderSauber, istRolle, nieAbsender, kennzeichenImText, erkenneAbsender, betragLohn, erkenneBetrag, erkenneBetrifft, erkenneDatum, erkenneFrist, erkenneKategorie, erkenneNummern, erkenneSchriftstueck } from "./erkennen.js";
import { FOTOS, UNKLAR } from "./kategorien.js";
import { absenderName } from "./eml.js";
import { absenderWaehlen } from "./absenderwahl.js";
import { fristWaehlen } from "./fristwahl.js";
import { ausstellerIch, ichImAnschriftfeld, ichJetzt, istEigenerName, nameNah as nameGleich, personAbgleich } from "./ich.js";
import { betraegeLesen, hauptRolle, centText, centAus, rolleAnzeige, ZWEI_LESARTEN } from "./betraege.js";
import { absenderAusGelerntem, lernregelAnwenden } from "./lernen.js";
import { artMitModell, bereichMitModell } from "./wortmodell.js";
import { nieFrist, BANKWORT, BUCHUNG, bankImKontoauszug, istKontoinhaber, kontoinhaber } from "./konto.js";
import { kontoErgaenzen } from "./namen.js";
const kontoauszugAlt = () => !!globalThis.__kontoauszugAlt;
import { istKontoinhaber as istKontoinhaber2 } from "./konto.js";
const STUFEN = [
  { nr: 0, name: "Eingang", kurz: "alles in einem Ordner" },
  { nr: 1, name: "Art", kurz: "Dateikopf, Doppelte" },
  { nr: 2, name: "Kopf", kurz: "Briefkopf, Foto-Daten" },
  { nr: 3, name: "Kategorie", kurz: "Lebensbereich, Nummern" },
  { nr: 4, name: "Absender", kurz: "wer schreibt" },
  { nr: 5, name: "Inhalt", kurz: "wer ist gemeint, Frist" }
];
const KOPF_ZEICHEN = 1500;
const gesperrt = (d) => Boolean(d.auffaellig || d.doppeltVon);
const textOhne = (d) => !d.kopfText && !d.volltext;
const MONATE_NAME = ["Januar", "Februar", "M\xE4rz", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
function setze(d, feld, wert) {
  if (!wert || d.bestaetigt?.[feld]) return;
  d.felder[feld] = wert;
}
function siebe(datei, stufe, regeln = []) {
  const d = { ...datei, felder: { ...datei.felder } };
  if (gesperrt(d) || stufe <= d.stufe && stufe !== 0) return d;
  if (d.groesse === 0) {
    d.stufe = Math.max(d.stufe, stufe);
    return d;
  }
  const kopf = (d.kopfText || d.volltext || "").slice(0, KOPF_ZEICHEN);
  const voll = d.volltext || d.kopfText || "";
  if (stufe >= 2 && d.stufe < 2) {
    if (d.art === "bild" && textOhne(d)) {
      setze(d, "schriftstueck", { wert: "Foto", sicher: true, grund: d.bild?.aufnahme ? "Bild ohne lesbaren Text, Aufnahmedaten vorhanden" : "Bild ohne lesbaren Text", quelle: "regel" });
      if (d.bild?.aufnahme) setze(d, "datum", { wert: d.bild.aufnahme.slice(0, 10), sicher: true, grund: `Aufnahme laut Foto-Daten${d.bild.modell ? ` (${d.bild.modell})` : ""}`, quelle: "regel" });
    } else {
      const art = istLohnsteuerBeleg(voll) ? { wert: "Bescheinigung", sicher: true, grund: "Lohnsteuerbescheinigung/Lohnsteuerkarte erkannt", quelle: "regel" } : istMeldebescheinigung(voll) ? { wert: "Bescheinigung", sicher: true, grund: "Meldebescheinigung zur Sozialversicherung", quelle: "regel" } : istGehaltsabrechnung(voll) ? { wert: "Abrechnung", sicher: true, grund: "Gehaltsabrechnung erkannt (Brutto, Netto, Abz\xFCge)", quelle: "regel" } : artMitModell(erkenneSchriftstueck(kopf, d.email?.betreff), `${d.email?.betreff || ""}
${voll}`);
      setze(d, "schriftstueck", art?.wert === "Rechnung" && rechnungIstLohn(voll) ? { wert: "Abrechnung", sicher: true, grund: `Gehaltsabrechnung erkannt (${lohnWoerter(voll)} Lohnw\xF6rter wie Lohnsteuer, Steuerklasse, Entgelt \u2013 keine Rechnung)`, quelle: "regel" } : art);
      const zr = !d.email && istGehaltsabrechnung(voll) ? gehaltLesen(voll)?.zeitraum : void 0;
      const monat = zr ? {
        wert: `${zr}-${String(new Date(Date.UTC(Number(zr.slice(0, 4)), Number(zr.slice(5, 7)), 0)).getUTCDate()).padStart(2, "0")}`,
        sicher: true,
        grund: `Abrechnungsmonat ${MONATE_NAME[Number(zr.slice(5, 7)) - 1]} ${zr.slice(0, 4)}`,
        quelle: "regel"
      } : void 0;
      const datum = d.email?.datum ? { wert: d.email.datum, sicher: true, grund: "Datum der E-Mail", quelle: "regel" } : monat || erkenneDatum(kopf);
      setze(d, "datum", datum || (d.geaendert ? { wert: new Date(d.geaendert).toISOString().slice(0, 10), sicher: false, grund: "kein Datum im Text \u2013 \xC4nderungsdatum der Datei", quelle: "regel" } : void 0));
    }
  }
  if (stufe >= 3 && d.stufe < 3) {
    if (d.art === "bild" && textOhne(d)) setze(d, "kategorie", { wert: FOTOS, sicher: true, grund: "Foto ohne lesbaren Text \u2013 selbst zuordnen oder aus dem Organizer nehmen (Sortieren \u203A Fotos ohne Text)", quelle: "regel" });
    else if (istLohnsteuerBeleg(voll)) setze(d, "kategorie", { wert: "Steuern & Beh\xF6rden", sicher: true, grund: "Lohnsteuerbescheinigung/Lohnsteuerkarte", quelle: "regel" });
    else if (istMeldebescheinigung(voll)) setze(d, "kategorie", { wert: "Rente, Arbeit & Sozialversicherung", sicher: true, grund: "Meldebescheinigung zur Sozialversicherung", quelle: "regel" });
    else if (istGehaltsabrechnung(voll) || /^Gehaltsabrechnung erkannt \(\d+ Lohnwörter/.test(d.felder.schriftstueck?.grund || "")) setze(d, "kategorie", { wert: "Rente, Arbeit & Sozialversicherung", sicher: true, grund: "Gehaltsabrechnung", quelle: "regel" });
    else setze(d, "kategorie", bereichMitModell(erkenneKategorie(`${d.email?.betreff || ""}
${kopf}`, d.email?.von || erkenneAbsender(kopf)?.wert || absenderAusGruss(voll)?.wert || "", d.felder.schriftstueck?.wert), `${d.email?.betreff || ""}
${voll}`));
    if (d.felder.kategorie?.wert === "Gesundheit & Pflege" && istArbeitsagentur(kopf)) setze(d, "kategorie", { wert: "Rente, Arbeit & Sozialversicherung", sicher: true, grund: "Briefkopf der Agentur f\xFCr Arbeit bzw. des Jobcenters", quelle: "regel" });
    {
      const kz = textOhne(d) ? void 0 : kennzeichenImText(voll, { streng: true })[0];
      const k = d.felder.kategorie, fahrzeugBereich = k?.wert === "Auto & Mobilit\xE4t";
      if (kz && k && !k.sicher && fahrzeugBereich) setze(d, "kategorie", { ...k, sicher: true, grund: `${k.grund} \u2013 Kfz-Kennzeichen ${kz} im Text` });
      else if (kz && !k?.sicher && (!k?.wert || k.wert === UNKLAR))
        setze(d, "kategorie", { wert: "Auto & Mobilit\xE4t", sicher: true, grund: `Kfz-Kennzeichen ${kz} im Text`, quelle: "regel" });
      else if (kz && k && !k.sicher && k.wert !== "Motorrad")
        setze(d, "kategorie", { wert: "Auto & Mobilit\xE4t", sicher: false, grund: `Kfz-Kennzeichen ${kz} im Text (vorher \u201E${k.wert}\u201C) \u2013 bitte pr\xFCfen`, quelle: "regel" });
      const wb = !textOhne(d) && !__werkstattBereichAlt && d.felder.schriftstueck?.wert !== "Kontoauszug" ? werkstattBereich(voll, kz) : void 0, kv = d.felder.kategorie;
      if (wb && !(kv?.wert === wb.wert && kv.sicher) && !(kv?.wert === "Motorrad" && wb.wert === "Auto & Mobilit\xE4t")) setze(d, "kategorie", { wert: wb.wert, sicher: true, grund: wb.grund, quelle: "regel" });
    }
    d.felder.nummern = erkenneNummern(kopf + "\n" + (d.email?.betreff || ""));
  }
  if (stufe >= 4 && d.stufe < 4) {
    if (d.email?.von) setze(d, "absender", { wert: absenderName(d.email.von), sicher: true, grund: "Absender der E-Mail", quelle: "regel" });
    else if (!textOhne(d)) {
      const kopfW = erkenneAbsender(kopf), gruss = absenderAusGruss(voll), regel = kopfW || gruss;
      const ohneKopf = (x) => x && !nieAbsender(x) ? x : null;
      const betrieb = !regel?.sicher && istGehaltsabrechnung(voll) ? ohneKopf((tabellenkopfAltS() ? /betriebsst(?:ä|ae)tte\s*:?\s*(.{3,70}?)(?=\s{2,}|\s*[,;·|]|$)/im : /betriebsst(?:ä|ae)tte[ \t]*:?[ \t]*(\S.{2,69}?)(?=\s{2,}|\s*[,;·|]|$)/im).exec(voll)?.[1]?.trim()) || ohneKopf(arbeitgeberZeile(voll)) : null;
      const ag = istLohnsteuerBeleg(voll) ? arbeitgeberZeile(voll) : istMeldebescheinigung(voll) ? meldeAbsender(voll) : betrieb;
      setze(d, "absender", ag ? { wert: ag, sicher: true, grund: istLohnsteuerBeleg(voll) ? "Arbeitgeber auf der Lohnsteuerbescheinigung" : istMeldebescheinigung(voll) ? "Arbeitgeber/Krankenkasse auf der Meldebescheinigung" : "Arbeitgeber auf der Gehaltsabrechnung (Betriebsst\xE4tte)", quelle: "regel" } : (regel?.sicher ? regel : ((x) => x && x.wert !== "unbekannt" && nieAbsender(x.wert) ? void 0 : x)(absenderWaehlen(voll, { kopf: kopfW, gruss }))) || regel || { wert: "unbekannt", sicher: false, grund: "kein Absender im Kopf gefunden", quelle: "regel" });
    } else if (d.art === "bild") setze(d, "absender", { wert: d.bild?.modell ? `eigenes Foto (${d.bild.modell})` : "eigenes Foto", sicher: true, grund: "Foto ohne Text", quelle: "regel" });
    else setze(d, "absender", { wert: "unbekannt", sicher: false, grund: "kein lesbarer Text (Scan ohne Textebene?)", quelle: "regel" });
    {
      const a = d.felder.absender;
      if (a && a.wert !== "unbekannt" && !d.email?.von) {
        const sauber = absenderSauber(a.wert);
        if (sauber !== a.wert) setze(d, "absender", sauber === "unbekannt" ? { wert: "unbekannt", sicher: false, grund: `\u201E${a.wert}\u201C ist eine \xDCberschrift oder ein Spruch, kein Absender`, quelle: "regel" } : { ...a, wert: sauber });
      }
    }
    {
      const a = d.felder.absender;
      if (a && !a.sicher && !d.email?.von && !textOhne(d) && !globalThis.__absenderAlt) {
        const va = anschriftText(voll);
        const b = a.wert !== "unbekannt" && !istEigenerName(a.wert, voll) ? absenderBestaetigt(a.wert, va) : void 0;
        const r = b ? void 0 : absenderAusRuecksende(va);
        if (b) setze(d, "absender", { ...a, sicher: true, grund: b });
        else if (r?.sicher && !istEigenerName(r.wert, voll)) setze(d, "absender", r);
      }
    }
    {
      const a = d.felder.absender;
      if (a && a.quelle !== "du" && a.quelle !== "ki" && !d.email?.von && !textOhne(d) && !globalThis.__werkstattAlt) {
        const r = ruecksendeZeile(anschriftText(voll));
        const marke = a.wert.trim().toLowerCase();
        if (r && marke && marke !== r.name.toLowerCase() && r.name.toLowerCase().startsWith(marke + " ") && marke.split(/\s+/).length <= 2 && !istEigenerName(r.name, voll))
          setze(d, "absender", { wert: r.name, sicher: true, grund: `Briefkopf und R\xFCcksendezeile, nicht nur die Marke \u201E${a.wert}\u201C`, quelle: "regel" });
      }
    }
    {
      const a = d.felder.absender;
      if (a && !d.email?.von && istEigenerName(a.wert, voll)) {
        const ag = istGehaltsabrechnung(voll) || istLohnsteuerBeleg(voll) ? /betriebsst(?:ä|ae)tte\s*:?\s*(.{3,70}?)(?=\s{2,}|\s*[,;·|]|$)/im.exec(voll)?.[1]?.trim() || arbeitgeberZeile(voll) : null;
        setze(d, "absender", ag && !istEigenerName(ag, voll) ? { wert: ag, sicher: true, grund: `Arbeitgeber auf der Gehaltsabrechnung (\u201E${a.wert}\u201C ist der Empf\xE4nger)`, quelle: "regel" } : { wert: "unbekannt", sicher: false, grund: `\u201E${a.wert}\u201C ist der Empf\xE4nger, nicht der Absender`, quelle: "regel" });
      }
    }
    {
      const ich = !d.email?.von ? ausstellerIch(voll) : void 0;
      if (ich) {
        setze(d, "absender", { wert: ich, sicher: true, grund: "du bist der Aussteller (dein Name im Briefkopf, Empf\xE4nger jemand anderes)", quelle: "regel" });
        d.richtung = "aus";
      }
    }
    {
      const a = d.felder.absender;
      if (/kontoauszug/i.test(d.felder.schriftstueck?.wert || "") && !d.email?.von && !textOhne(d) && a?.quelle !== "du" && a?.quelle !== "ki" && !kontoauszugAlt()) {
        const bank = bankImKontoauszug(voll), inhaber = a && a.wert !== "unbekannt" && istKontoinhaber(a.wert, voll);
        const istBank = !!a && a.wert !== "unbekannt" && !inhaber && BANKWORT.test(a.wert) && a.sicher;
        if (bank && (!istBank || a.wert !== bank.name && a.wert.toLowerCase().startsWith(bank.name.toLowerCase()))) setze(d, "absender", { wert: bank.name, sicher: true, grund: bank.grund, quelle: "regel" });
        else if (!bank && inhaber) setze(d, "absender", { wert: "unbekannt", sicher: false, grund: `\u201E${a.wert}\u201C ist der Kontoinhaber, nicht der Absender`, quelle: "regel" });
        else if (!bank && a && BUCHUNG.test(a.wert)) setze(d, "absender", { wert: "unbekannt", sicher: false, grund: `\u201E${a.wert.slice(0, 40)}\u201C ist eine Buchungszeile, nicht der Absender`, quelle: "regel" });
        if (d.richtung === "aus") d.richtung = void 0;
      }
    }
    absenderAusGelerntem(d, regeln);
    for (const r of regeln) lernregelAnwenden(d, r);
  }
  if (stufe >= 5 && d.stufe < 5) {
    if (!textOhne(d)) {
      const weitere = erkenneNummern(voll).filter((n) => !d.felder.nummern?.some((x) => x.art === n.art && x.wert === n.wert));
      d.felder.nummern = [...d.felder.nummern || [], ...weitere];
      const va = anschriftText(voll), b = erkenneBetrifft(va), hz = personZuordnen(va, b?.wert, HAUSHALT);
      let bz = (hz?.sicher ? hz : b || hz) || { wert: "unbekannt", sicher: false, grund: "keine Anrede, kein Anschriftfeld", quelle: "regel" };
      {
        const ICH = ichJetzt();
        if ((!bz.sicher || /^(?:herrn?|frau)\s/i.test(bz.wert) && !hz?.sicher) && ICH && !globalThis.__personAlt && ichImAnschriftfeld(va) && !(hz && hz.wert !== "unbekannt" && !hz.sicher && !nameGleich(hz.wert, ICH.name))) bz = { wert: ICH.name, sicher: true, grund: "dein Name im Anschriftfeld", quelle: "regel" };
      }
      {
        const ICH = ichJetzt();
        if (!bz.sicher && ICH) {
          try {
            const t = ICH.imText(voll);
            if (t?.name || t?.anschrift) bz = { wert: ICH.name, sicher: true, grund: t.name ? "dein Name steht im Text" : "deine Anschrift steht im Text", quelle: "regel" };
          } catch {
          }
        }
      }
      if ((!bz.sicher || /^(?:herrn?|frau|familie)\s/i.test(bz.wert) && !hz?.sicher) && !globalThis.__personAktenAlt) {
        const pt = personAbgleich(voll);
        if (pt && (pt.sicher || !bz.sicher)) bz = { wert: pt.name, sicher: pt.sicher, grund: `aus der Akte: ${pt.treffer.join(", ") || "Treffer"}`, quelle: "regel" };
      }
      if (/kontoauszug/i.test(d.felder.schriftstueck?.wert || "") && !kontoauszugAlt() && (!bz.sicher || bz.wert === "unbekannt" || /^(?:herrn?|frau|familie)\s/i.test(bz.wert))) {
        const ki = kontoinhaber(voll);
        if (ki) bz = { wert: ki, sicher: true, grund: "Kontoinhaber im Kopf des Kontoauszugs", quelle: "regel" };
      }
      {
        const an = anzeigeName(bz.wert);
        if (an !== bz.wert) bz = { ...bz, wert: an, grund: `${bz.grund} (\u201E${bz.wert}\u201C)` };
      }
      setze(d, "betrifft", bz);
      if (!kontoauszugAlt()) {
        const k = kontoErgaenzen(d);
        for (const f of ["konto", "zeitraum"]) {
          if (k[f]) d[f] = k[f];
          else delete d[f];
        }
      }
      const kz = kennzeichenImText(voll, { streng: true })[0];
      if (kz) d.fahrzeug = kz;
      const fr = erkenneFrist(voll, d.felder.datum?.wert, d.felder.datum?.sicher !== false);
      if (!nieFrist(d.felder.schriftstueck?.wert, voll)) setze(d, "frist", fr?.sicher ? fr : fristWaehlen(voll, fr, d.felder.datum));
      setze(d, "betrag", erkenneBetrag(voll));
      const g = gehaltLesen(voll);
      const lohn0 = betragLohn(voll), lohn = lohn0?.wert ? lohn0 : void 0, ohneAuszahlung = lohn0 && !lohn0.wert ? lohn0.grund : "";
      if (g) {
        d.gehalt = g;
        if (lohn) g.auszahlung = lohn.wert.replace(/\s*€$/, "");
        else if (ohneAuszahlung) delete g.auszahlung;
        else if (g.auszahlung) setze(d, "betrag", { wert: `${g.auszahlung} \u20AC`, sicher: true, grund: "Auszahlungsbetrag der Gehaltsabrechnung", quelle: "regel" });
      }
      {
        const liste = betraegeLesen(voll, d.felder.schriftstueck?.wert), gehalt = !!g || istGehaltsabrechnung(voll);
        const ausz = lohn ? centAus(lohn.wert) : g?.auszahlung ? centAus(g.auszahlung) : null;
        if (ausz) {
          const ohne = liste.filter((b2) => b2.rolle !== "auszahlung");
          ohne.push({ rolle: "auszahlung", cent: ausz, quelle: "regel", sicher: lohn?.sicher !== false, grund: lohn?.grund || "Auszahlungsbetrag der Gehaltsabrechnung" });
          liste.splice(0, liste.length, ...ohne);
        }
        if (g && gehalt && !lohnRollenAlt()) {
          const dazu = (rolle, cent, grund) => {
            if (cent && cent > 0 && !liste.some((b2) => b2.rolle === rolle)) liste.push({ rolle, cent, quelle: "regel", sicher: true, grund });
          };
          dazu("brutto", centAus(g.brutto), "Gesamt-Brutto der Abrechnung");
          dazu("netto", centAus(g.netto), "Netto-Verdienst der Abrechnung");
          dazu("lohnsteuer", centAus(g.lohnsteuer), "Lohnsteuer");
          dazu("soli", centAus(g.soli), "Solidarit\xE4tszuschlag");
          dazu("kirchensteuer", centAus(g.kirchensteuer), "Kirchensteuer");
          const sv = [g.kv, g.rv, g.av, g.pv].map((x) => centAus(x)).filter((c2) => !!c2 && c2 > 0);
          if (sv.length) dazu("sv-an", sv.reduce((a, b2) => a + b2, 0), `Sozialversicherung Arbeitnehmer (${sv.length} Zweige)`);
          const c = (r) => liste.find((b2) => b2.rolle === r)?.cent || 0;
          if (c("brutto") && c("netto") && c("lohnsteuer") && c("sv-an") && Math.abs(c("netto") - (c("brutto") - c("lohnsteuer") - c("soli") - c("kirchensteuer") - c("sv-an"))) > 100) {
            for (const b2 of liste) if (b2.rolle === "brutto" || b2.rolle === "netto") {
              b2.sicher = false;
              b2.grund = "Netto passt nicht zu Brutto \u2212 Steuern \u2212 SV-Anteil \u2013 bitte pr\xFCfen";
            }
          }
        }
        const haupt = hauptRolle(d.felder.schriftstueck?.wert, liste, gehalt), hb = liste.find((b2) => b2.rolle === haupt);
        {
          const f = d.felder.betrag;
          if (hb && !gehalt && hb.sicher && f && !f.sicher && f.quelle === "regel" && f.grund?.includes(ZWEI_LESARTEN) && centAus(f.wert) === hb.cent) {
            hb.sicher = false;
            hb.grund = f.grund;
          }
        }
        d.betraege = liste;
        const kontoHaupt = (haupt === "saldo-neu" || !gehalt && (haupt === "nachzahlung" || haupt === "erstattung") && /abrechnung/i.test(d.felder.schriftstueck?.wert || "")) && d.felder.betrag?.quelle !== "du" && d.felder.betrag?.quelle !== "ki";
        const offen = haupt === "zu-zahlen" && d.felder.betrag?.quelle === "regel" && !!d.felder.betrag.grund?.includes(ZWEI_LESARTEN);
        if (hb && hb.sicher && !offen && (!d.felder.betrag?.sicher || kontoHaupt && centAus(d.felder.betrag?.wert) !== hb.cent)) setze(d, "betrag", { wert: centText(hb.cent), sicher: true, grund: `${rolleAnzeige(hb.rolle)}: ${hb.grund || ""}`.trim(), quelle: "regel" });
        const bc = centAus(d.felder.betrag?.wert);
        if (ohneAuszahlung && d.felder.betrag?.quelle === "regel" && d.felder.betrag.sicher) setze(d, "betrag", { ...d.felder.betrag, sicher: false, grund: ohneAuszahlung });
        if (gehalt && !lohnRollenAlt() && bc !== null && bc < 0 && d.felder.betrag?.quelle === "regel") setze(d, "betrag", { ...d.felder.betrag, sicher: false, grund: "negativer Betrag aus den Netto-Abz\xFCgen \u2013 keine Auszahlung gefunden, bitte pr\xFCfen" });
      }
    }
    for (const r of regeln) lernregelAnwenden(d, r);
  }
  d.stufe = Math.max(d.stufe, stufe);
  return d;
}
let HAUSHALT = null;
let __werkstattBereichAlt = false;
function __werkstattBereichAltSetzen(an) {
  __werkstattBereichAlt = an;
}
const WERKSTATT_WORT = /(?<![a-zäöüß])(?:HU\s*\/\s*AU|hauptuntersuchung|abgasuntersuchung|inspektion|ölwechsel|oelwechsel|motoröl|bremsbel(?:ä|ae)ge?|bremsscheiben?|bremsflüssigkeit|reifenwechsel|radwechsel|zahnriemen|kupplung|auspuff|stoßdämpfer|achsvermessung|einspritz[a-zäöüß]*|kfz-werkstatt|autowerkstatt|werkstatt[a-zäöüß]*|kilometerstand|km-stand|tachostand)(?![a-zäöüß])/i;
const FAHRGESTELL = /\b(?:fahrgestell(?:-?nr\.?|nummer)|FIN|VIN)\s*:?\s*([A-HJ-NPR-Z0-9]{17})\b/i;
const MOTORRAD_WORT = /(^|[^a-zäöü])(motorrad[a-zäöü]*|kraftrad|leichtkraftrad|krad|motorroller)($|[^a-zäöü])/i;
const AUTO_WORT = /(^|[^a-zäöü])(auto|autos|pkw|pkws|personenkraftwagen|wohnmobil)($|[^a-zäöü])/i;
const kzNorm = (s) => s.toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g, "");
function werkstattBereich(text, kz) {
  const fin = FAHRGESTELL.exec(text)?.[1];
  if (!kz && !fin) return void 0;
  const eigene = (HAUSHALT?.fahrzeuge || []).map((f) => kzNorm(typeof f === "string" ? f : f.kennzeichen));
  const eigenes = kz && eigene.includes(kzNorm(kz));
  const w = WERKSTATT_WORT.exec(text)?.[0];
  if (!eigenes && !w) return void 0;
  const was = kz ? `Kfz-Kennzeichen ${kz}` : "Fahrgestellnummer";
  return { wert: MOTORRAD_WORT.test(text) && !AUTO_WORT.test(text) ? "Motorrad" : "Auto & Mobilit\xE4t", grund: `${was} im Text und ${eigenes ? "eigenes Fahrzeug" : `\u201E${w}\u201C`} \u2013 Fahrzeugunterlage` };
}
function haushaltSetzen(h) {
  HAUSHALT = h && Array.isArray(h.personen) ? h : null;
  schreibweisenAkte(HAUSHALT);
}
import { ichSetzen } from "./ich.js";
function unsichereFelder(d, stufe) {
  if (gesperrt(d)) return [];
  const je = { 2: ["schriftstueck"], 3: ["kategorie"], 4: ["absender"], 5: ["betrifft"] };
  return (je[stufe] || []).filter((f) => {
    const v = d.felder[f];
    return v && !v.sicher && !d.bestaetigt?.[f];
  });
}
const istUnsicher = (d, stufe) => unsichereFelder(d, stufe).length > 0;
const offeneFelder = (d) => [2, 3, 4, 5].filter((s) => s <= d.stufe).flatMap((s) => unsichereFelder(d, s));
const KERN_FELDER = ["schriftstueck", "kategorie"];
const unsicherKern = (d) => offeneFelder(d).some((f) => f === "schriftstueck" || f === "kategorie");
const offeneNebenfelder = (d) => offeneFelder(d).filter((f) => f !== "schriftstueck" && f !== "kategorie");
const vonHandGeaendert = (w) => !!w && w.quelle === "du" && /^von dir (?:korrigiert|geändert|beim Trennen|gesetzt)/.test(w.grund || "");
const lohnRollenAlt = () => !!globalThis.__lohnRollenAlt;
const tabellenkopfAltS = () => !!globalThis.__tabellenkopfAlt;
const KERN_STAND = "2.28.143";
function neuEinordnen(d, regeln = []) {
  if (gesperrt(d) || d.stufe < 2) return d;
  const frisch = siebe({ ...d, felder: {}, bestaetigt: {}, gehalt: void 0, fahrzeug: void 0, stufe: 1 }, d.stufe, regeln);
  const text = d.volltext || d.kopfText || "";
  const alt = d.felder, neu = frisch.felder;
  const vonHand = vonHandGeaendert;
  const bestaetigt = (k, w) => !!(d.bestaetigt?.[k] || w && (w.quelle === "du" || w.quelle === "ki"));
  const gehalt = istGehaltsabrechnung(text);
  const falsch = (k, a, n) => {
    if (k === "absender" && !n && nieAbsender(a.wert)) return true;
    if (k === "frist" && nieFrist((alt.schriftstueck && (vonHand(alt.schriftstueck) || bestaetigt("schriftstueck", alt.schriftstueck)) ? alt : neu).schriftstueck?.wert, text)) return true;
    if (k === "betrifft" && istRolle(a.wert)) return n?.wert !== a.wert;
    if (k === "datum" && /^\d{4}-/.test(a.wert) && text.trim() && !new RegExp(`(?<!\\d)${a.wert.slice(0, 4)}(?!\\d)|[./-]\\s?${a.wert.slice(2, 4)}(?!\\d)`).test(text)) return n?.wert !== a.wert;
    if (!n || n.wert === a.wert) return false;
    if (k === "absender") return nieAbsender(a.wert) || istEigenerName(a.wert, text) || /kontoauszug/i.test(frisch.felder.schriftstueck?.wert || "") && !kontoauszugAlt() && istKontoinhaber(a.wert, text);
    if (k === "datum") {
      const [j, m, t] = a.wert.split("-"), roh = `${t}\\.${m}\\.(?:${j}|${j.slice(2)})`;
      if (new RegExp(`(?:eintritt|austritt|geburt\\w*|geb\\.|geboren)[^\\n]{0,20}?${roh}`, "i").test(text)) return true;
      if (d.geaendert && a.wert === new Date(d.geaendert).toISOString().slice(0, 10) && !new RegExp(roh).test(text)) return true;
      return gehalt && /^Abrechnungsmonat/.test(n.grund || "");
    }
    if (k === "betrag") return gehalt && n.sicher && !!frisch.gehalt?.auszahlung && n.wert.replace(/\s*€$/, "") === frisch.gehalt.auszahlung;
    return false;
  };
  const felder = { nummern: frisch.felder.nummern };
  const geaendert = [];
  for (const k of /* @__PURE__ */ new Set([...Object.keys(alt), ...Object.keys(neu)])) {
    if (k === "nummern") continue;
    const a = alt[k], n = neu[k];
    let w = n;
    if (a && vonHand(a)) w = a;
    else if (a && bestaetigt(k, a)) {
      if ((k === "datum" || k === "frist") && (!n || k === "frist") && falsch(k, a, n)) {
        w = void 0;
        geaendert.push({ feld: k, von: a.wert, zu: "\u2013" });
      } else if (falsch(k, a, n) && (!n || n.wert === "unbekannt")) {
        w = { wert: "unbekannt", sicher: false, quelle: "regel", grund: `bisher \u201E${a.wert}\u201C \u2013 das ist ${k === "betrifft" ? "keine Person" : "nicht der Absender"}, bitte pr\xFCfen` };
        geaendert.push({ feld: k, von: a.wert, zu: "unbekannt" });
      } else if (falsch(k, a, n)) {
        w = { ...n, sicher: true, grund: `${n.grund} (neu eingeordnet, vorher \u201E${a.wert}\u201C)` };
        geaendert.push({ feld: k, von: a.wert, zu: n.wert });
      } else w = a;
    }
    if (w) felder[k] = w;
  }
  let bestaetigtNeu = d.bestaetigt;
  {
    const p = felder.betrifft;
    if (p?.wert && p.wert !== "unbekannt" && (vonHand(p) || bestaetigt("betrifft", p)) && !globalThis.__personKonfliktAlt) {
      const pt = personAbgleich(text), gl = (a, b) => {
        const x = a.toLowerCase().replace(/[^a-zäöüß]/g, ""), y = b.toLowerCase().replace(/[^a-zäöüß]/g, "");
        return !!x && !!y && (x.includes(y) || y.includes(x));
      };
      if (pt?.sicher && pt.treffer.some((t) => /nummer/i.test(t)) && !gl(pt.name, p.wert) && !/^bitte prüfen/.test(p.grund || "")) {
        felder.betrifft = { ...p, sicher: false, grund: `bitte pr\xFCfen: die Akte ordnet \u201E${pt.name}\u201C zu (${pt.treffer.join(", ")}) \u2013 gespeichert \u201E${p.wert}\u201C` };
        if (bestaetigtNeu?.betrifft) {
          bestaetigtNeu = { ...bestaetigtNeu };
          delete bestaetigtNeu.betrifft;
        }
      }
    }
  }
  const eigen = (d.betraege || []).filter((b) => b.quelle !== "regel");
  const betraege = [...eigen, ...(frisch.betraege || []).filter((b) => !eigen.some((e) => e.rolle === b.rolle))];
  return kontoErgaenzen({ ...d, felder, ...bestaetigtNeu !== d.bestaetigt ? { bestaetigt: bestaetigtNeu } : {}, gehalt: frisch.gehalt ?? d.gehalt, fahrzeug: frisch.fahrzeug ?? d.fahrzeug, richtung: frisch.richtung ?? d.richtung, ...betraege.length ? { betraege } : {}, ...geaendert.length ? { neuEingeordnet: geaendert } : {} });
}
export {
  KERN_FELDER,
  KERN_STAND,
  KOPF_ZEICHEN,
  STUFEN,
  __werkstattBereichAlt,
  __werkstattBereichAltSetzen,
  gesperrt,
  haushaltSetzen,
  ichSetzen,
  istKontoinhaber2 as istKontoinhaber,
  istUnsicher,
  neuEinordnen,
  offeneFelder,
  offeneNebenfelder,
  siebe,
  unsicherKern,
  unsichereFelder,
  vonHandGeaendert,
  werkstattBereich
};
