// Sicherungs-Kern (verschlüsselte Vollsicherung mit Notfallschlüssel, Auto-Backup „Zweiter Ort“, Leiste „Erste Schritte“) byte-gleich
// aus der Familienakte lib/ nach assets/sicherungskern/ holen (Klaus 03.12.2026: „Baue diesen genauso nach“). Nie von Hand ändern:
// Änderungen gehören in die Familienakte, dann hier nachziehen. Daneben die JS-Fassung (nur Typen entfernt, node:module).
//   node tools/sicherungskern-nachziehen.mjs [--quelle <familienakte>] [--commit <ref>]   holen und Pin schreiben (Standard ../Meine-Familienakte, HEAD)
//   node tools/sicherungskern-nachziehen.mjs --pruefen                                  TS gegen Pin, JS neu erzeugen und vergleichen (Teil von npm test)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path"; import { createHash } from "node:crypto"; import { spawnSync } from "node:child_process"; import * as modul from "node:module";
process.removeAllListeners("warning"); // stripTypeScriptTypes meldet sich als „experimental“
const strip = modul.stripTypeScriptTypes;
const PB = new URL("..", import.meta.url).pathname, ZIEL = join(PB, "assets/sicherungskern"), PIN = join(ZIEL, "HERKUNFT.json");
const DATEIEN = ["sicherung-krypto.ts", "zweiter-ort.ts", "einrichten.ts"];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const alsJs = (name, ts) => `// Erzeugt aus Meine-Familienakte lib/${name} (tools/sicherungskern-nachziehen.mjs). Nicht von Hand ändern.\n`
  + strip(ts, { mode: "strip" }).replace(/(from\s+["']\.\/[^"']+)\.ts(["'])/g, "$1.js$2");

if (process.argv.includes("--pruefen")) {
  if (!existsSync(PIN)) { console.log("Sicherungs-Kern ROT: kein Pin"); process.exit(1); }
  const pin = JSON.parse(readFileSync(PIN, "utf8")), fehler = [];
  for (const f of DATEIEN) {
    const ts = join(ZIEL, f), jsName = f.replace(/\.ts$/, ".js"), js = join(ZIEL, jsName);
    if (!pin.dateien?.[f]) { fehler.push(`${f} fehlt im Pin`); continue; }
    if (!existsSync(ts) || sha(readFileSync(ts)) !== pin.dateien[f]) { fehler.push(`${f} weicht vom Pin ab`); continue; }
    const da = existsSync(js) ? readFileSync(js, "utf8") : null;
    if (da === null || sha(da) !== pin.js?.[jsName] || (strip && da !== alsJs(f, readFileSync(ts, "utf8")))) fehler.push(`${jsName} passt nicht zu ${f}`);
  }
  if (fehler.length) { console.log("Sicherungs-Kern ROT:\n  " + fehler.join("\n  ") + "\n  → node tools/sicherungskern-nachziehen.mjs"); process.exit(1); }
  console.log(`Sicherungs-Kern: ${DATEIEN.length} Dateien byte-gleich mit der Familienakte ${String(pin.commit).slice(0, 7)}, JS passt`); process.exit(0);
}

const arg = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : null; };
const FA = resolve(arg("--quelle") || join(PB, "../Meine-Familienakte"));
const git = (...a) => { const r = spawnSync("git", ["-C", FA, ...a], { encoding: "utf8", maxBuffer: 1 << 24 }); if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr.trim()}`); return r.stdout; };
const commit = git("rev-parse", (arg("--commit") || "HEAD") + "^{commit}").trim();
mkdirSync(ZIEL, { recursive: true });
const dateien = {}, js = {};
for (const f of DATEIEN) {
  const b = Buffer.from(git("show", `${commit}:lib/${f}`), "utf8");
  writeFileSync(join(ZIEL, f), b); dateien[f] = sha(b);
  const j = alsJs(f, b.toString("utf8")); writeFileSync(join(ZIEL, f.replace(/\.ts$/, ".js")), j); js[f.replace(/\.ts$/, ".js")] = sha(j);
}
writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/Meine-Familienakte lib/", commit, werkzeug: "tools/sicherungskern-nachziehen.mjs",
  hinweis: "Nie von Hand ändern. In der Familienakte pflegen, dann hier nachziehen.", dateien, js }, null, 1) + "\n");
console.log(`Sicherungs-Kern: ${DATEIEN.length} Dateien von der Familienakte ${commit.slice(0, 7)} geholt`);
