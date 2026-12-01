// Claude-Kern aus der Familienakte („Direkt mit Claude“, Plan dort docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md, Stufe K7) byte-gleich nach
// assets/claudekern/ holen. Nie von Hand ändern: Änderungen gehören in die Familienakte (lib/claudekern/), dann hier nachziehen.
// Private Brain Pro hat keinen TS-Bau: daneben liegt die JS-Fassung, nur die Typen entfernt (node:module stripTypeScriptTypes)
// und die Importe auf .js gestellt; auch sie ist gepinnt.
// Dazu das Anthropic-SDK als EINE Browser-Datei (vendor/anthropic-sdk/anthropic-sdk.mjs): gebündelt mit dem esbuild und aus dem
// node_modules der Familienakte, keine fremde Adresse zur Laufzeit. Geprüft wird hier nur die Prüfsumme (kein esbuild in diesem Repo).
//   node tools/claudekern-nachziehen.mjs [--quelle <familienakte>]   holen, bündeln, Pin schreiben (Standard ../Meine-Familienakte)
//   node tools/claudekern-nachziehen.mjs --pruefen                    TS gegen Pin, JS neu erzeugen und vergleichen, SDK-Datei gegen Pin
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { join, resolve } from "node:path"; import { createHash } from "node:crypto"; import { spawnSync } from "node:child_process"; import * as modul from "node:module";
process.removeAllListeners("warning"); // stripTypeScriptTypes meldet sich als „experimental“
const strip = modul.stripTypeScriptTypes;
const PB = new URL("..", import.meta.url).pathname, ZIEL = join(PB, "assets/claudekern"), PIN = join(ZIEL, "HERKUNFT.json");
const SDK_ORDNER = join(PB, "vendor/anthropic-sdk"), SDK_DATEI = "anthropic-sdk.mjs", SDK_PAKET = "@anthropic-ai/sdk";
const DATEIEN = ["kosten.ts", "werkzeuge.ts", "lauf.ts", "schluessel.ts"];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const alsJs = (name, ts) => `// Erzeugt aus Meine-Familienakte lib/claudekern/${name} (tools/claudekern-nachziehen.mjs). Nicht von Hand ändern.\n`
  + strip(ts, { mode: "strip" }).replace(/(from\s+["']\.\/[^"']+)\.ts(["'])/g, "$1.js$2");

if (process.argv.includes("--pruefen")) {
  if (!existsSync(PIN)) { console.log("Claude-Kern: kein Pin"); process.exit(1); }
  const pin = JSON.parse(readFileSync(PIN, "utf8")), fehler = [];
  for (const f of DATEIEN) {
    const ts = join(ZIEL, f), jsName = f.replace(/\.ts$/, ".js"), js = join(ZIEL, jsName);
    if (!existsSync(ts) || sha(readFileSync(ts)) !== pin.dateien[f]) { fehler.push(`${f} weicht vom Pin ab`); continue; }
    const da = existsSync(js) ? readFileSync(js, "utf8") : null;
    // Ohne stripTypeScriptTypes (ältere Node-Fassung) zählt nur der Pin der JS-Datei.
    if (da === null || sha(da) !== pin.js[jsName] || (strip && da !== alsJs(f, readFileSync(ts, "utf8")))) fehler.push(`${jsName} passt nicht zu ${f}`);
  }
  const sdk = join(SDK_ORDNER, SDK_DATEI);
  if (!existsSync(sdk) || sha(readFileSync(sdk)) !== pin.sdk?.sha256) fehler.push(`vendor/anthropic-sdk/${SDK_DATEI} weicht vom Pin ab`);
  if (!existsSync(join(SDK_ORDNER, "LICENSE"))) fehler.push("vendor/anthropic-sdk/LICENSE fehlt");
  if (fehler.length) { console.log("Claude-Kern ROT:\n  " + fehler.join("\n  ") + "\n  → node tools/claudekern-nachziehen.mjs"); process.exit(1); }
  console.log(`Claude-Kern: ${DATEIEN.length} Dateien byte-gleich mit der Familienakte ${String(pin.commit).slice(0, 7)}, JS passt, SDK ${pin.sdk.version} wie gepinnt`); process.exit(0);
}

const i = process.argv.indexOf("--quelle");
if (i >= 0 && !process.argv[i + 1]) { console.log("--quelle braucht einen Ordner"); process.exit(2); }
const FA = resolve(i >= 0 ? process.argv[i + 1] : join(PB, "../Meine-Familienakte")), QUELLE = join(FA, "lib/claudekern");
const git = (...a) => { const r = spawnSync("git", ["-C", FA, ...a], { encoding: "utf8" }); if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr.trim()}`); return r.stdout.trim(); };
if (git("status", "--porcelain", "--", "lib/claudekern")) throw new Error("lib/claudekern der Familienakte hat nicht festgeschriebene Änderungen – erst dort festschreiben");
const commit = git("rev-parse", "--short=7", "HEAD");
mkdirSync(ZIEL, { recursive: true }); mkdirSync(SDK_ORDNER, { recursive: true });
const dateien = {}, js = {};
for (const f of DATEIEN) {
  const b = readFileSync(join(QUELLE, f));
  writeFileSync(join(ZIEL, f), b); dateien[f] = sha(b);
  const j = alsJs(f, b.toString("utf8")); writeFileSync(join(ZIEL, f.replace(/\.ts$/, ".js")), j); js[f.replace(/\.ts$/, ".js")] = sha(j);
}
// Das SDK: eine Datei für den Browser. Der Einstieg kommt über die Standardeingabe, aufgelöst wird im Ordner der Familienakte.
const paket = JSON.parse(readFileSync(join(FA, "node_modules", SDK_PAKET, "package.json"), "utf8"));
const esbuild = join(FA, "node_modules/.bin/esbuild");
const esVersion = spawnSync(esbuild, ["--version"], { encoding: "utf8" }).stdout.trim();
const bau = spawnSync(esbuild, ["--bundle", "--format=esm", "--platform=browser", "--target=es2022", "--minify", "--legal-comments=none"],
  { cwd: FA, input: `export { default } from "${SDK_PAKET}";\n`, maxBuffer: 64 * 1024 * 1024 });
if (bau.status !== 0 || !bau.stdout.length) throw new Error(`esbuild: ${String(bau.stderr).trim() || "keine Ausgabe"}`);
const kopf = `// ${SDK_PAKET} ${paket.version} (${paket.license}), gebündelt für den Browser mit esbuild ${esVersion} (tools/claudekern-nachziehen.mjs). Nicht von Hand ändern.\n`;
const bundle = Buffer.concat([Buffer.from(kopf), bau.stdout]);
writeFileSync(join(SDK_ORDNER, SDK_DATEI), bundle);
copyFileSync(join(FA, "node_modules", SDK_PAKET, "LICENSE"), join(SDK_ORDNER, "LICENSE"));
writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/Meine-Familienakte lib/claudekern/", commit, werkzeug: "tools/claudekern-nachziehen.mjs",
  hinweis: "Nie von Hand ändern. In der Familienakte pflegen, dann hier nachziehen.", dateien, js,
  sdk: { paket: SDK_PAKET, version: paket.version, lizenz: paket.license, esbuild: esVersion, datei: `vendor/anthropic-sdk/${SDK_DATEI}`, sha256: sha(bundle) } }, null, 1) + "\n");
console.log(`Claude-Kern: ${DATEIEN.length} Dateien von der Familienakte ${commit} geholt, SDK ${paket.version} gebündelt (${Math.round(bundle.length / 1024)} KB)`);
