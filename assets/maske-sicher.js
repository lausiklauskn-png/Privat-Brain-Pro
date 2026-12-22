// Sichere Hülle um die Maske (Datenschutz-Befund über HS5, 22.12.2026). maskieren() aus assets/maske/ (gepinnt, Quelle Familienakte
// lib/maske.ts, nie von Hand ändern) hält einen Text für „schon pseudonymisiert“, sobald er mit ⟦PSEUDONYMISIERT… beginnt oder drei
// Platzhalter ⟦WORT-n⟧ enthält – und gibt ihn dann unverändert und ohne Leck zurück. Stehen solche Zeichen in einer fremden Mail oder
// Datei, gingen Namen und IBAN im Klartext an die KI. Private Brain reicht der Maske immer nur Klartext; darum gilt hier:
//   1. fremde Platzhalterzeichen werden vor der Maske entschärft (auch einzelne ⟧, hinter denen die Leckprüfung nichts mehr sieht),
//   0. unsichtbare Zeichen (weiches Trennzeichen, Nullbreite, Wortverbinder, BOM, Schreibrichtung …) kommen vorher heraus: „Brink[AD]hoff“
//      zerfiel sonst, und der Name samt halber IBAN blieb ohne Leck lesbar (22.12.2026),
//   2. meldet die Maske trotzdem „schon pseudonymisiert“, wird angehalten: kein Text, ein Leck (Riegel, falls 1 einmal nicht reicht).
// Alle KI-Wege dieser App rufen maskieren() nur hierüber auf (Wächter: tools/test-maske-sicher.mjs). Rein: kein DOM, kein Netz.
export const GESTOPPT = 'Platzhalterzeichen ⟦…⟧ im Text';

/** Unsichtbare Zeichen entfernen. Dieselbe Regel steht als ohneUnsichtbare() in index.html (für die Fenster ohne diese Hülle; Wächter vergleicht). */
export const UNSICHTBAR = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF9-\uFFFB\u{E0000}-\u{E007F}]/gu;
/** Dazu: geschützte und schmale Leerzeichen → Leerzeichen, besondere Bindestriche → „-“ (Gedankenstrich nur zwischen Buchstaben/Ziffern),
 *  zerlegte Umlaute zusammensetzen. Sonst blieben Telefon, IBAN („DE02&nbsp;1203 …“) und Doppelnamen ohne Leck lesbar (Fund Datei-Organizer). */
export const ohneUnsichtbare = (text) => String(text ?? '').replace(UNSICHTBAR, '').replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ').replace(/[\u2028\u2029\u0085]/g, '\n')
  .replace(/[\u2010-\u2012\u2212\uFE58\uFE63\uFF0D]|(?<=[\p{L}\p{N}])[\u2013-\u2015](?=[\p{L}\p{N}])/gu, '-').normalize('NFC');

/** Unsichtbares heraus, dann fremde Platzhalter lesbar machen: ⟦NAME-1⟧ → (NAME-1), alte Form [[NAME_1]] → (NAME_1). Sonst bleibt jedes Zeichen stehen. */
export const entschaerfen = (text) => ohneUnsichtbare(text).replace(/\[\[([A-Z][A-Z0-9_]*_\d+)\]\]/g, '($1)').replace(/⟦/g, '(').replace(/⟧/g, ')');

/**
 * Klartext verdecken. firmen: { schuetzen, zurueck } aus firmenSchuetzen (setzt eigene Zeichen ⟦F1⟧, darum erst nach dem Entschärfen).
 * Rückgabe: { text, map, leck, gestoppt }. gestoppt → text ist leer, map unverändert, leck gesetzt: nichts darf hinaus.
 */
export function sicherVerdecken({ maskieren, P, firmen, text, profil, map = {} }) {
  const liste = (l) => (l || []).map(entschaerfen);
  const p = { ...profil, personen: liste(profil.personen), stellen: liste(profil.stellen), nieVerdecken: liste(profil.nieVerdecken), zusatz: liste(profil.zusatz) };
  const r = maskieren(P, firmen.schuetzen(entschaerfen(text)), p, map);
  if (r.schonPseudonymisiert !== false) return { text: '', map, leck: GESTOPPT, gestoppt: true };
  return { text: firmen.zurueck(r.text).replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ''), map: r.map, leck: r.leck, gestoppt: false };
}
