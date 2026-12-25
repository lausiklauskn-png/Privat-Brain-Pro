// Alltagswörter der Suche (Familienakte lib/alltagswoerter.ts, EINE Quelle für alle Pro-Apps) byte-gleich nach assets/alltag/ holen.
// Nie von Hand ändern und hier keine eigene Liste anlegen: neue Wörter gehören in die Familienakte. Daneben liegt die JS-Fassung
// (nur die Typen entfernt), auch sie ist gepinnt.
//   node tools/alltag-nachziehen.mjs --quelle <Klon der Familienakte> [--commit <ref>]   holen und Pin schreiben
//   node tools/alltag-nachziehen.mjs --pruefen                                           TS gegen Pin, JS neu erzeugen (Teil von npm test)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"; import { join } from "node:path"; import { createHash } from "node:crypto"; import * as modul from "node:module"; import { execFileSync } from "node:child_process";
process.removeAllListeners("warning");
const ZIEL = join(new URL("..", import.meta.url).pathname, "assets/alltag"), PIN = join(ZIEL, "HERKUNFT.json"), F = "alltagswoerter", strip = modul.stripTypeScriptTypes;
const sha = (b) => createHash("sha256").update(b).digest("hex");
const alsJs = (ts) => `// Erzeugt aus Familienakte lib/${F}.ts (tools/alltag-nachziehen.mjs). Nicht von Hand ändern.\n` + strip(ts, { mode: "strip" });
if (process.argv.includes("--pruefen")) {
  const pin = JSON.parse(readFileSync(PIN, "utf8")), ts = readFileSync(join(ZIEL, F + ".ts")), js = readFileSync(join(ZIEL, F + ".js"), "utf8"), fehler = [];
  if (sha(ts) !== pin.ts) fehler.push(F + ".ts weicht vom Pin ab");
  if (sha(js) !== pin.js || (strip && js !== alsJs(ts.toString("utf8")))) fehler.push(F + ".js passt nicht zu " + F + ".ts");
  if (fehler.length) { console.log("Alltagswörter ROT:\n  " + fehler.join("\n  ")); process.exit(1); }
  console.log(`Alltagswörter: byte-gleich mit der Familienakte ${pin.commit.slice(0, 7)}, JS passt`); process.exit(0);
}
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, FA = arg("--quelle");
if (!FA) { console.log("Aufruf: --quelle <Klon der Familienakte> [--commit <ref>]"); process.exit(1); }
const git = (...a) => execFileSync("git", ["-C", FA, ...a], { maxBuffer: 1 << 26 }), commit = git("rev-parse", (arg("--commit") || "HEAD") + "^{commit}").toString().trim();
const ts = git("show", `${commit}:lib/${F}.ts`), js = alsJs(ts.toString("utf8"));
mkdirSync(ZIEL, { recursive: true }); writeFileSync(join(ZIEL, F + ".ts"), ts); writeFileSync(join(ZIEL, F + ".js"), js);
writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/Meine-Familienakte lib/" + F + ".ts", commit, werkzeug: "tools/alltag-nachziehen.mjs", hinweis: "Nie von Hand ändern. In der Familienakte pflegen, dann hier nachziehen.", ts: sha(ts), js: sha(js) }, null, 1) + "\n");
console.log("Alltagswörter aus der Familienakte " + commit.slice(0, 7) + " geholt");
