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
/** Wie oft eine Datei des Organizers auf ihren Index wartet, bevor sie ohne ihn übernommen wird (der Index kommt zuletzt). */
export const WARTEN_HOECHSTENS = 3;

const leer = (v) => v === undefined || v === null || String(v).trim() === '' || /^unbekannt$/i.test(String(v).trim());
const kurz = (v, n) => String(v).replace(/\s+/g, ' ').trim().slice(0, n);

/** Index-Text → { ok, grund?, bySha: Map, byName: Map }. */
export function indexAuswerten(text) {
  const r = indexLesen(String(text || ''));
  if (!r.ok) return { ok: false, grund: r.grund, bySha: new Map(), byName: new Map() };
  const bySha = new Map(), byName = new Map();
  for (const s of r.index.dateien) {
    if (!s || typeof s !== 'object') continue;
    if (typeof s.sha256 === 'string' && /^[a-f0-9]{64}$/.test(s.sha256)) bySha.set(s.sha256, s);
    const n = String(s.pfad || s.name || '').split(/[\\/]/).pop().toLocaleLowerCase('de');
    if (n) byName.set(n, s);
  }
  return { ok: true, bySha, byName, app: r.index.app };
}

/** Steckbrief zu einer übergebenen Datei: zuerst über die Prüfsumme, sonst über den Dateinamen. */
export function steckbriefFuer(index, vertrag) {
  if (!index?.ok || !vertrag) return null;
  return index.bySha.get(vertrag.sha256) || index.byName.get(String(vertrag.name || '').toLocaleLowerCase('de')) || null;
}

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
      frist: typeof s.frist === 'string' ? s.frist.slice(0, 10) : undefined,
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
  let neu = false;
  const setze = (k, w) => { if (w === undefined || w === null || w === '') return; if (nurFehlendes && rec[k] !== undefined && rec[k] !== '') return; if (rec[k] !== w) { rec[k] = w; neu = true; } };
  if (v.titel && v.titel !== rec.name) setze('titel', v.titel);
  setze('bereich', v.bereich);
  if (v.bereich && (!nurFehlendes || !rec.organizer)) { if (rec.category !== v.bereich) { rec.category = v.bereich; neu = true; } }
  setze('absender', v.absender);
  if (v.datum) setze('dokDatum', Date.parse(v.datum + 'T12:00:00'));
  if (!nurFehlendes || !rec.organizer) { rec.organizer = { ...v.organizer, uebernommen: true }; neu = true; }
  return neu;
}
