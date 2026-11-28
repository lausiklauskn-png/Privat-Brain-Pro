// Pseudo-Kern aus PseudoDoc (Rückweg-Prüfung, unsichtbare Zeichen) byte-gleich nach assets/pseudokern/ holen (Klaus 28.11.2026:
// „ein Weg zur KI“ – derselbe Ablauf wie im Datei-Organizer). Nie von Hand ändern: Änderungen gehören in PseudoDoc.
// Quelle sind die Dateien, die der Datei-Organizer mit Pin aus PseudoDoc hält (lib/pseudo/, HERKUNFT.json dort) – dieselben
// Prüfsummen wie in der Familienakte (lib/pseudokern/). Private Brain Pro hat keinen TS-Bau: daneben liegt die JS-Fassung, nur
// die Typen entfernt (node:module stripTypeScriptTypes) und die Importe auf .js gestellt; auch sie ist gepinnt.
//   node tools/pseudokern-nachziehen.mjs [<datei-organizer>]   holen und Pin schreiben (Standard ../Datei-Organizer)
//   node tools/pseudokern-nachziehen.mjs --pruefen             TS gegen Pin, JS neu erzeugen und vergleichen (Teil von npm test)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path"; import { createHash } from "node:crypto"; import * as modul from "node:module";
process.removeAllListeners("warning"); // stripTypeScriptTypes meldet sich als „experimental“
const strip = modul.stripTypeScriptTypes;
const PB = new URL("..", import.meta.url).pathname, ZIEL = join(PB, "assets/pseudokern"), PIN = join(ZIEL, "HERKUNFT.json");
const DATEIEN = ["rueckweg.ts", "zeichen.ts"];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const alsJs = (name, ts) => `// Erzeugt aus PseudoDoc lib/pseudo/${name} (tools/pseudokern-nachziehen.mjs). Nicht von Hand ändern.\n`
  + strip(ts, { mode: "strip" }).replace(/(from\s+["']\.\/[^"']+)\.ts(["'])/g, "$1.js$2");

if (process.argv.includes("--pruefen")) {
  if (!existsSync(PIN)) { console.log("Pseudo-Kern: kein Pin"); process.exit(1); }
  const pin = JSON.parse(readFileSync(PIN, "utf8")), fehler = [];
  for (const f of DATEIEN) {
    const ts = join(ZIEL, f), js = join(ZIEL, f.replace(/\.ts$/, ".js"));
    if (!existsSync(ts) || sha(readFileSync(ts)) !== pin.dateien[f]) { fehler.push(`${f} weicht vom Pin ab`); continue; }
    const jsName = f.replace(/\.ts$/, ".js"), da = existsSync(js) ? readFileSync(js, "utf8") : null;
    // Ohne stripTypeScriptTypes (ältere Node-Fassung) zählt nur der Pin der JS-Datei.
    if (da === null || sha(da) !== pin.js[jsName] || (strip && da !== alsJs(f, readFileSync(ts, "utf8")))) fehler.push(`${jsName} passt nicht zu ${f}`);
  }
  if (fehler.length) { console.log("Pseudo-Kern ROT:\n  " + fehler.join("\n  ") + "\n  → node tools/pseudokern-nachziehen.mjs"); process.exit(1); }
  console.log(`Pseudo-Kern: ${DATEIEN.length} Dateien byte-gleich mit PseudoDoc ${String(pin.commit).slice(0, 7)}, JS passt`); process.exit(0);
}

const DO = resolve(process.argv[2] || join(PB, "../Datei-Organizer")), QUELLE = join(DO, "lib/pseudo");
const herkunft = JSON.parse(readFileSync(join(QUELLE, "HERKUNFT.json"), "utf8"));
mkdirSync(ZIEL, { recursive: true });
const dateien = {}, js = {};
for (const f of DATEIEN) {
  const b = readFileSync(join(QUELLE, f));
  if (sha(b) !== herkunft.dateien[`lib/pseudo/${f}`]) throw new Error(`${f} passt nicht zum Pin im Datei-Organizer – dort erst node scripts/pseudo-nachziehen.mjs`);
  writeFileSync(join(ZIEL, f), b); dateien[f] = sha(b);
  const j = alsJs(f, b.toString("utf8")); writeFileSync(join(ZIEL, f.replace(/\.ts$/, ".js")), j); js[f.replace(/\.ts$/, ".js")] = sha(j);
}
writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/PseudoDoc lib/pseudo/ (über Datei-Organizer lib/pseudo/)", commit: herkunft.commit, werkzeug: "tools/pseudokern-nachziehen.mjs",
  hinweis: "Nie von Hand ändern. In PseudoDoc pflegen, im Datei-Organizer nachziehen, dann hier.", dateien, js }, null, 1) + "\n");
console.log(`Pseudo-Kern: ${DATEIEN.length} Dateien von PseudoDoc ${herkunft.commit} geholt`);
