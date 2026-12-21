// Erzeugt aus Datei-Organizer lib/blz.ts (scripts/kern-js.mjs). Nicht von Hand ändern.
import { BLZ_DATEN } from "./blz-daten.js";
let tabelle = null;
function bankAusBlz(blz) {
  const b = (blz || "").replace(/\s/g, "");
  if (!/^\d{8}$/.test(b)) return null;
  if (!tabelle) {
    tabelle = /* @__PURE__ */ new Map();
    for (const z of BLZ_DATEN.split("\n")) {
      const [k, name, bic] = z.split("|");
      tabelle.set(k, { blz: k, name, bic, eindeutig: !!name });
    }
  }
  return tabelle.get(b) || null;
}
const blzSchreibweise = (b) => `${b.slice(0, 3)} ${b.slice(3, 6)} ${b.slice(6)}`;
export {
  bankAusBlz,
  blzSchreibweise
};
