// Organizer-Eingang (Klaus 21.12.2026 über HS5): der Datei-Organizer (eigene App oder in Familienakte/Private Akte) legt bestätigte Dateien
// über den gemeinsamen Pro-Tresor ins Fach „eingang-private-brain“ (Vertrag familienakte-uebergabe/1, ziel "private-brain") und zuletzt
// seinen Index „organizer-index.json“ mit genau diesen Dateien. Dieses Modul ordnet jeder Datei ihren Steckbrief aus dem Index zu und macht
// daraus, was Private Brain an den Katalogeintrag schreibt: den schon gelesenen Text (keine zweite Texterkennung), den Anzeigenamen
// „Art · Absender · Datum“ (die Originaldatei behält ihren Namen), den Bereich als Kategorie (änderbar am Stift) und Absender/Datum.
// Index lesen und Absender abgleichen kommen byte-gleich aus dem Sortier-Kern des Datei-Organizers (assets/sortierkern/, Pin).
// Rein: kein DOM, kein Speicher, kein Netz – darum direkt in Node prüfbar (tools/native/test-organizer-eingang.mjs).
import { INDEX_DATEI, indexLesen, deutsch } from './sortierkern/index-format.js';
import { absenderVereinheitlichen } from './sortierkern/abgleich.js';

export const INDEX_NAME = INDEX_DATEI;
/** Ein Index-Eintrag des Eingangs (am Namen; der Inhalt wird mit indexLesen geprüft). */
export const istIndex = (vertrag) => !!vertrag && vertrag.name === INDEX_DATEI;
/** Übergaben des Organizers tragen „organizer-…“ als Bezug (lib/organizer-ziel.ts der Familienakte: bezugFuer). */
export const vomOrganizer = (vertrag) => !!vertrag && typeof vertrag.bezug === 'string' && vertrag.bezug.startsWith('organizer-');
/** Der Index kommt zuletzt. Solange der Absender noch sendet, wartet eine Datei auf ihn; erst wenn so lange nichts Neues derselben Übergabe
 *  dazukam, wird sie ohne ihn übernommen (1.0.79; vorher nach drei Abholungen, auch mitten im Senden). Kommt der Index später, trägt
 *  native-pro-verbund.js seine Angaben nach. */
export const WARTEN_RUHE_MS = 30 * 60 * 1000;
/** Rein: Stand des Wartens je Übergabe fortschreiben. alt = { bezug: { ids: [], neu } }, eintraege = [{ id, bezug }] ohne Index.
 *  Ergebnis: neuer Stand (nur Übergaben, die noch warten) und fertig(bezug) = Ruhezeit ist um. */
export function wartenFortschreiben(alt, eintraege, jetzt = Date.now()) {
  const je = new Map(), neu = {};
  for (const e of eintraege) { if (!je.has(e.bezug)) je.set(e.bezug, []); je.get(e.bezug).push(e.id); }
  for (const [bezug, ids] of je) {
    const v = alt && typeof alt === 'object' && Object.prototype.hasOwnProperty.call(alt, bezug) ? alt[bezug] : null, bekannt = new Set(Array.isArray(v?.ids) ? v.ids : []);
    const seit = Number(v?.neu), gueltig = Number.isFinite(seit) && seit > 0 && seit <= jetzt; // Uhr zurückgestellt: neu zählen
    Object.defineProperty(neu, bezug, { value: { ids, neu: gueltig && ids.every((i) => bekannt.has(i)) ? seit : jetzt }, enumerable: true });
  }
  return { stand: neu, fertig: (bezug) => jetzt - neu[bezug].neu >= WARTEN_RUHE_MS };
}

const leer = (v) => v === undefined || v === null || String(v).trim() === '' || /^unbekannt$/i.test(String(v).trim());
const kurz = (v, n) => String(v).replace(/\s+/g, ' ').trim().slice(0, n);

const kurzName = (p) => String(p || '').split(/[\\/]/).pop().toLocaleLowerCase('de');

/** Index-Text → { ok, grund?, bySha: Map, byName: Map, dateien: [] }. */
export function indexAuswerten(text) {
  const r = indexLesen(String(text || ''));
  if (!r.ok) return { ok: false, grund: r.grund, bySha: new Map(), byName: new Map(), dateien: [] };
  const bySha = new Map(), byName = new Map(), dateien = [];
  for (const s of r.index.dateien) {
    if (!s || typeof s !== 'object') continue;
    dateien.push(s);
    if (typeof s.sha256 === 'string' && /^[a-f0-9]{64}$/.test(s.sha256)) { bySha.set(s.sha256, s); continue; }
    // Über den Namen nur, was selbst keine Prüfsumme trägt; steht der Name zweimal da, ist er kein Beweis (null).
    const n = kurzName(s.pfad || s.name);
    if (n) byName.set(n, byName.has(n) ? null : s);
  }
  return { ok: true, bySha, byName, dateien, app: r.index.app };
}

/** Steckbrief zu einer übergebenen Datei: über die Prüfsumme; über den Dateinamen nur, wenn der Index zu diesem Namen keine Prüfsumme
 *  nennt und ihn genau einmal führt. Sonst bekäme eine Datei Text, Titel und Absender einer anderen gleichen Namens (Fund 24.12.2026). */
export function steckbriefFuer(index, vertrag) {
  if (!index?.ok || !vertrag) return null;
  return index.bySha.get(vertrag.sha256) || index.byName.get(kurzName(vertrag.name)) || null;
}

/** Dateien des Index, die noch nicht übernommen sind. da(sha256, name) sagt, ob eine Datei schon da ist. */
export const fehlende = (index, da) => (index?.dateien || []).filter((s) => !da(/^[a-f0-9]{64}$/.test(s.sha256 || '') ? s.sha256 : '', kurzName(s.pfad || s.name)));

/** Absender gegen die in Private Brain schon bekannten vereinheitlichen („Stadtwerke Kiel AG“ ≈ „Stadtwerke Kiel“), Kern abgleich.js. */
export function absenderAbgleichen(steckbriefe, bekannt = []) {
  const liste = steckbriefe.map((s) => ({ felder: { absender: leer(s?.absender) ? undefined : { wert: String(s.absender), sicher: true, grund: 'Organizer' } }, textQuelle: 'text' }));
  const aus = absenderVereinheitlichen(liste, [...new Set(bekannt.filter((b) => !leer(b)).map(String))]);
  return aus.map((d) => d.felder.absender?.wert);
}

/** Anzeigename „Art · Absender · Datum“ – nur, was der Organizer weiß; leer, wenn er nichts weiß. */
export function anzeigename(s, absender) {
  const art = leer(s?.schriftstueck) ? '' : kurz(s.schriftstueck, 60);
  const wer = leer(absender ?? s?.absender) ? '' : kurz(absender ?? s.absender, 60);
  const wann = typeof s?.datum === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s.datum) ? deutsch(s.datum.slice(0, 10)) : '';
  return [art, wer, wann].filter(Boolean).join(' · ').slice(0, 160);
}

/** Ersatz, wenn der Absender keine Angaben mitgegeben hat (1.0.81): „Art · Absender · Datum“ aus der Einordnung des selbst gelesenen Textes.
 *  Nur mit sicherer Art UND sicherem Absender, sonst bleibt der Dateiname; ein Datum nur, wenn es im Text steht (sonst käme der Tag des Holens hinein). Von Hand Benanntes, Geleertes und Übernommenes bleibt. */
export function ersatzTitel(rec) {
  if (!rec || rec.mail || rec.titel || rec.titelVonHand || rec.organizer || rec.nachlesen || leer(rec.kern?.art) || leer(rec.kern?.absender)) return '';
  if (rec.kern.artSicher !== true || rec.kern.absenderSicher !== true) return '';
  const t = anzeigename({ schriftstueck: rec.kern.art, datum: rec.kern.datumSicher === true ? rec.kern.datum : undefined }, rec.kern.absender); return t && t !== rec.name ? t : '';
}

/** Steckbrief → was signFile an den Eintrag schreibt. text nur, wenn der Organizer ihn mitgeschickt hat (sonst liest Private Brain selbst). */
export function vorlageAus(s, absender) {
  if (!s) return null;
  const wer = absender ?? (leer(s.absender) ? undefined : String(s.absender));
  const datum = typeof s.datum === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s.datum) ? s.datum.slice(0, 10) : undefined;
  const v = {
    titel: anzeigename(s, wer) || undefined,
    bereich: leer(s.kategorie) ? undefined : kurz(s.kategorie, 60),
    absender: leer(wer) ? undefined : kurz(wer, 160),
    datum,
    organizer: {
      schriftstueck: leer(s.schriftstueck) ? undefined : kurz(s.schriftstueck, 60),
      kurzfassung: typeof s.kurzfassung === 'string' ? kurz(s.kurzfassung, 400) : undefined,
      frist: typeof s.frist === 'string' && !/kontoauszug/i.test(String(s.schriftstueck || '')) ? /* ein Kontoauszug hat nie eine Frist */ s.frist.slice(0, 10) : undefined,
      betrag: typeof s.betrag === 'string' ? kurz(s.betrag, 40) : undefined,
      sicherheit: s.sicherheit && typeof s.sicherheit === 'object' ? { ...s.sicherheit } : undefined,
    },
  };
  if (typeof s.text === 'string' && s.text.trim()) v.text = s.text;
  for (const k of Object.keys(v.organizer)) if (v.organizer[k] === undefined) delete v.organizer[k];
  return v;
}

/** Vorlage an einen Katalogeintrag schreiben. nurFehlendes: bei schon vorhandener Datei (gleiche Prüfsumme) nichts überschreiben, was
 *  der Nutzer schon gesetzt hat. Gibt true zurück, wenn sich etwas geändert hat. */
export function anwenden(rec, v, nurFehlendes = false) {
  if (!rec || !v) return false;
  let neu = false; const vonHand = nurFehlendes && !leer(rec.bereich); // Bereich schon gewählt: Kategorie bleibt
  const setze = (k, w) => { if (w === undefined || w === null || w === '') return; if (nurFehlendes && rec[k] !== undefined && rec[k] !== '') return; if (rec[k] !== w) { rec[k] = w; neu = true; } };
  // Was du am Stift benannt (oder geleert) hast, bleibt immer; ein Ersatz aus dem gelesenen Text weicht den Angaben des Absenders.
  if (!rec.titelVonHand && v.titel && v.titel !== rec.name) { if (rec.titelAus) { if (rec.titel === rec.titelAus) delete rec.titel; delete rec.titelAus; } setze('titel', v.titel); }
  setze('bereich', v.bereich);
  if (v.bereich && !vonHand && (!nurFehlendes || !rec.organizer)) { if (rec.category !== v.bereich) { rec.category = v.bereich; neu = true; } }
  setze('absender', v.absender);
  if (v.datum) setze('dokDatum', Date.parse(v.datum + 'T12:00:00'));
  if (!nurFehlendes || !rec.organizer) { rec.organizer = { ...v.organizer, uebernommen: true }; neu = true; }
  return neu;
}
