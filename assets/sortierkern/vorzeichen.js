// Erzeugt aus Datei-Organizer lib/vorzeichen.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
function vorzeichen(zeile, start, ende) {
  const vor = zeile.slice(Math.max(0, start - 3), start), nach = zeile.slice(ende, ende + 10);
  if (/^-(?!\d)/.test(nach) || /^\s*-\s*(?:€|eur)?\s*$/i.test(nach)) return -1;
  if (/(?:^|[\s(])[−–-]\s?$/.test(vor)) return -1;
  if (/^\s?(?:€|eur)?\s*(?:s|soll|dr\.?)(?![\p{L}])/iu.test(nach)) return -1;
  if (/(?:^|\s)\+\s?$/.test(vor) || /^\s?\+(?!\d)/.test(nach)) return 1;
  if (/^\s?(?:€|eur)?\s*(?:h|haben|cr\.?)(?![\p{L}])/iu.test(nach)) return 1;
  return 0;
}
function sollHabenSpalten(zeile) {
  const s = /(?<![\p{L}])soll(?![\p{L}])/iu.exec(zeile), h = /(?<![\p{L}])haben(?![\p{L}])/iu.exec(zeile);
  if (!s || !h || Math.abs((s.index || 0) - (h.index || 0)) < 6) return null;
  return { soll: (s.index || 0) + 2, haben: (h.index || 0) + 3 };
}
function spalte(sp, start, ende) {
  const mitte = (start + ende) / 2;
  return Math.abs(mitte - sp.soll) < Math.abs(mitte - sp.haben) ? -1 : 1;
}
export {
  sollHabenSpalten,
  spalte,
  vorzeichen
};
