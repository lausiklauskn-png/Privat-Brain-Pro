// Sichere Hülle um die Maske (Datenschutz-Befund über HS5, 22.12.2026). maskieren() aus assets/maske/ (gepinnt, Quelle Familienakte
// lib/maske.ts, nie von Hand ändern) hält einen Text für „schon pseudonymisiert“, sobald er mit ⟦PSEUDONYMISIERT… beginnt oder drei
// Platzhalter ⟦WORT-n⟧ enthält – und gibt ihn dann unverändert und ohne Leck zurück. Stehen solche Zeichen in einer fremden Mail oder
// Datei, gingen Namen und IBAN im Klartext an die KI. Private Brain reicht der Maske immer nur Klartext; darum gilt hier:
//   1. fremde Platzhalterzeichen werden vor der Maske entschärft (auch einzelne ⟧, hinter denen die Leckprüfung nichts mehr sieht),
//   2. meldet die Maske trotzdem „schon pseudonymisiert“, wird angehalten: kein Text, ein Leck (Riegel, falls 1 einmal nicht reicht).
// Alle KI-Wege dieser App rufen maskieren() nur hierüber auf (Wächter: tools/test-maske-sicher.mjs). Rein: kein DOM, kein Netz.
export const GESTOPPT = 'Platzhalterzeichen ⟦…⟧ im Text';

/** Fremde Platzhalter lesbar machen: ⟦NAME-1⟧ → (NAME-1), alte Form [[NAME_1]] → (NAME_1). Sonst bleibt jedes Zeichen stehen. */
export const entschaerfen = (text) => String(text ?? '').replace(/\[\[([A-Z][A-Z0-9_]*_\d+)\]\]/g, '($1)').replace(/⟦/g, '(').replace(/⟧/g, ')');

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
