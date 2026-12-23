// Maske der Familienakte (lib/maske.ts, ki-auftrag.ts, namensmuster.ts) byte-gleich nach assets/maske/ holen (Klaus 01.12.2026,
// Gesamtplan 3.1: „KI beim Schreiben“ auf die verbesserte Maske – Vorname allein, OCR-Straßen, Kfz-Kennzeichen). Nie von Hand ändern:
// Änderungen gehören in die Familienakte. Quelle sind die Dateien, die der Datei-Organizer mit Pin aus der Familienakte hält
// (lib/maske/, HERKUNFT.json dort). Private Brain Pro hat keinen TS-Bau: daneben liegt die JS-Fassung, nur die Typen entfernt
// (node:module stripTypeScriptTypes) und die Importe auf .js gestellt; auch sie ist gepinnt. Modul 25 selbst kommt wie bisher aus modules/.
//   node tools/maskekern-nachziehen.mjs [<datei-organizer>]   holen und Pin schreiben (Standard ../Datei-Organizer)
//   node tools/maskekern-nachziehen.mjs --pruefen             TS gegen Pin, JS neu erzeugen und vergleichen (Teil von npm test)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path"; import { createHash } from "node:crypto"; import * as modul from "node:module"; import { execFileSync } from "node:child_process";
process.removeAllListeners("warning");
const strip = modul.stripTypeScriptTypes;
const PB = new URL("..", import.meta.url).pathname, ZIEL = join(PB, "assets/maske"), PIN = join(ZIEL, "HERKUNFT.json");
const DATEIEN = ["maske.ts", "ki-auftrag.ts", "namensmuster.ts"];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const alsJs = (name, ts) => `// Erzeugt aus Familienakte lib/${name} (tools/maskekern-nachziehen.mjs). Nicht von Hand ändern.\n`
  + strip(ts, { mode: "strip" }).replace(/(from\s+["']\.\/[^"']+)\.ts(["'])/g, "$1.js$2");

if (process.argv.includes("--pruefen")) {
  if (!existsSync(PIN)) { console.log("Maske: kein Pin"); process.exit(1); }
  const pin = JSON.parse(readFileSync(PIN, "utf8")), fehler = [];
  for (const f of DATEIEN) {
    const ts = join(ZIEL, f), js = join(ZIEL, f.replace(/\.ts$/, ".js")), jsName = f.replace(/\.ts$/, ".js");
    if (!existsSync(ts) || sha(readFileSync(ts)) !== pin.dateien[f]) { fehler.push(`${f} weicht vom Pin ab`); continue; }
    const da = existsSync(js) ? readFileSync(js, "utf8") : null;
    if (da === null || sha(da) !== pin.js[jsName] || (strip && da !== alsJs(f, readFileSync(ts, "utf8")))) fehler.push(`${jsName} passt nicht zu ${f}`);
  }
  if (fehler.length) { console.log("Maske ROT:\n  " + fehler.join("\n  ") + "\n  → node tools/maskekern-nachziehen.mjs"); process.exit(1); }
  console.log(`Maske: ${DATEIEN.length} Dateien byte-gleich mit der Familienakte ${String(pin.commit).slice(0, 7)}, JS passt`); process.exit(0);
}

// Seit 22.12.2026 auch direkt aus der Familienakte: --quelle <Klon> [--commit <ref>] (der Datei-Organizer hält dieselben Dateien, zieht aber später nach)
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, FA = arg("--quelle"); let lies, commit, herkunftText;
if (FA) {
  const git = (...a) => execFileSync("git", ["-C", FA, ...a], { maxBuffer: 1 << 26 });
  commit = git("rev-parse", (arg("--commit") || "HEAD") + "^{commit}").toString().trim(); lies = (f) => git("show", `${commit}:lib/${f}`); herkunftText = "lausiklauskn-png/Meine-Familienakte lib/";
} else {
  const DO = resolve(process.argv[2] || join(PB, "../Datei-Organizer")), QUELLE = join(DO, "lib/maske"), herkunft = JSON.parse(readFileSync(join(QUELLE, "HERKUNFT.json"), "utf8"));
  commit = herkunft.commit; herkunftText = "lausiklauskn-png/Meine-Familienakte lib/ (über Datei-Organizer lib/maske/)";
  lies = (f) => { const b = readFileSync(join(QUELLE, f)); if (sha(b) !== herkunft.dateien[`lib/maske/${f}`]) throw new Error(`${f} passt nicht zum Pin im Datei-Organizer – dort erst nachziehen`); return b; };
}
mkdirSync(ZIEL, { recursive: true });
const dateien = {}, js = {};
for (const f of DATEIEN) {
  const b = lies(f); writeFileSync(join(ZIEL, f), b); dateien[f] = sha(b);
  const j = alsJs(f, b.toString("utf8")); writeFileSync(join(ZIEL, f.replace(/\.ts$/, ".js")), j); js[f.replace(/\.ts$/, ".js")] = sha(j);
}
writeFileSync(PIN, JSON.stringify({ quelle: herkunftText, commit, werkzeug: "tools/maskekern-nachziehen.mjs",
  hinweis: "Nie von Hand ändern. In der Familienakte pflegen, dann hier nachziehen.", dateien, js }, null, 1) + "\n");
console.log(`Maske: ${DATEIEN.length} Dateien aus der Familienakte ${commit.slice(0, 7)} geholt`);
