// Erzeugt aus Datei-Organizer lib/titelmuster.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
const MONATE = ["Januar", "Februar", "M\xE4rz", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MON_KURZ = ["Jan", "Feb", "M\xE4r", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const DATUM_FORMATE = ["TT.MM.JJJJ", "T.M.JJJJ", "Monat JJJJ", "Mon JJJJ", "MM/JJJJ", "M/JJJJ", "MM.JJJJ", "MM-JJJJ", "MM JJJJ", "JJJJ-MM", "MM/JJ", "JJJJ"];
function datumText(iso, format) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return null;
  const [, j, mo, t] = m, mi = Number(mo);
  switch (format) {
    case "TT.MM.JJJJ":
      return `${t}.${mo}.${j}`;
    case "T.M.JJJJ":
      return `${Number(t)}.${mi}.${j}`;
    case "Monat JJJJ":
      return `${MONATE[mi - 1]} ${j}`;
    case "Mon JJJJ":
      return `${MON_KURZ[mi - 1]} ${j}`;
    case "MM/JJJJ":
      return `${mo}/${j}`;
    case "M/JJJJ":
      return `${mi}/${j}`;
    case "MM.JJJJ":
      return `${mo}.${j}`;
    case "MM-JJJJ":
      return `${mo}-${j}`;
    case "MM JJJJ":
      return `${mo} ${j}`;
    case "JJJJ-MM":
      return `${j}-${mo}`;
    case "MM/JJ":
      return `${mo}/${j.slice(2)}`;
    case "JJJJ":
      return j;
    default:
      return null;
  }
}
const zeitraumText = (z) => z ? `${datumText(z.von, "TT.MM.JJJJ")}\u2013${datumText(z.bis, "TT.MM.JJJJ")}` : null;
const klein = (s) => s.toLocaleLowerCase("de");
function titelMusterLernen(neuerTitel, d) {
  const titel = String(neuerTitel || "").replace(/\.[a-z][a-z0-9]{1,4}$/i, "").trim();
  if (!titel) return null;
  const kand = [];
  const zr = zeitraumText(d.zeitraum);
  if (zr) kand.push({ text: zr, teil: { feld: "zeitraum" } });
  for (const f of ["absender", "person", "art"]) {
    const v = (d[f] || "").trim();
    if (v.length >= 2 && !/^unbekannt$/i.test(v)) kand.push({ text: v, teil: { feld: f } });
  }
  const gesehen = /* @__PURE__ */ new Set();
  for (const [quelle, iso] of [["datum", d.datum], ["bis", d.zeitraum?.bis], ["von", d.zeitraum?.von]])
    for (const fm of DATUM_FORMATE) {
      const t = datumText(iso, fm);
      if (t && !gesehen.has(t)) {
        gesehen.add(t);
        kand.push({ text: t, teil: quelle === "datum" ? { feld: "datum", format: fm } : { feld: "datum", format: fm, quelle } });
      }
    }
  kand.sort((a, b) => b.text.length - a.text.length);
  const teile = [];
  let rest = titel, wechselt = false;
  while (rest) {
    let best = null;
    for (const k of kand) {
      const i = klein(rest).indexOf(klein(k.text));
      if (i < 0) continue;
      const vor = rest[i - 1] || " ", nach = rest[i + k.text.length] || " ";
      if (/[\p{L}\d]/u.test(vor) || /[\p{L}\d]/u.test(nach)) continue;
      if (!best || i < best.pos) best = { pos: i, k };
    }
    if (!best) {
      teile.push({ fest: rest });
      break;
    }
    if (best.pos) teile.push({ fest: rest.slice(0, best.pos) });
    teile.push(best.k.teil);
    wechselt = true;
    rest = rest.slice(best.pos + best.k.text.length);
  }
  return wechselt ? { fassung: 1, teile } : null;
}
function titelAusMuster(m, d) {
  let aus = "";
  for (const t of m.teile) {
    if ("fest" in t) {
      aus += t.fest;
      continue;
    }
    const iso = t.feld !== "datum" ? void 0 : t.quelle === "von" ? d.zeitraum?.von : t.quelle === "bis" ? d.zeitraum?.bis : d.datum || d.zeitraum?.bis;
    const v = t.feld === "datum" ? datumText(iso, t.format || "TT.MM.JJJJ") : t.feld === "zeitraum" ? zeitraumText(d.zeitraum) : (d[t.feld] || "").trim();
    if (!v || /^unbekannt$/i.test(v)) return null;
    aus += v;
  }
  return aus.replace(/\s+/g, " ").trim() || null;
}
const norm = (s) => klein(String(s || "")).replace(/[^a-zäöüß0-9]/g, "");
function gleicheGruppe(a, b) {
  if (!a.art || norm(a.art) !== norm(b.art)) return false;
  if (a.absender && norm(a.absender) && norm(a.absender) === norm(b.absender) && !/^unbekannt$/i.test(a.absender)) return true;
  return !!a.kennungen?.length && !!b.kennungen?.some((k) => a.kennungen.includes(k));
}
export {
  DATUM_FORMATE,
  datumText,
  gleicheGruppe,
  titelAusMuster,
  titelMusterLernen
};
