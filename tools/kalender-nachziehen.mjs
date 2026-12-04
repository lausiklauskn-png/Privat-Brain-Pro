// Kalender-Kern (Termine, Erinnerungen, Ansichten, Farben, Doppelte, das eine Eingabefenster, Erkennen von „erinnere mich …“) byte-gleich
// aus der Familienakte nach assets/kalenderkern/ holen (Klaus 04.12.2026: Kalender in allen Apps „immer gleich, gepinnt“). Nie von Hand
// ändern: Änderungen gehören in die Familienakte, dann hier nachziehen. Daneben die JS-Fassung (nur Typen entfernt, node:module).
//   node tools/kalender-nachziehen.mjs [--quelle <familienakte>] [--commit <ref>]   holen und Pin schreiben (Standard ../Meine-Familienakte, HEAD)
//   node tools/kalender-nachziehen.mjs --pruefen                                  TS gegen Pin, JS neu erzeugen und vergleichen (Teil von npm test)
//
// Ganze Dateien: lib/kalender.ts, kalender-ansicht.ts, kalender-eingabe.ts, kalender-doppelte.ts und family-privacy.ts (braucht kalender.ts).
// Ein Auszug (benannte Abweichung): lib/family-memory.ts zieht über seine Importe den ganzen Sortier-Kern der Familienakte nach (rund
// 1,5 MB Modelldaten). Gebraucht werden nur „erinnere mich morgen um 9 …“, „Tagebucheintrag …“ und der Kurztitel. Das Werkzeug schneidet
// genau den Block von „export type ErinnerungsVorschlag“ bis vor „function exactDeadline“ heraus – Zeichen für Zeichen, ohne Änderung –
// und legt ihn als kalender-text.ts ab. Der Pin trägt den Fingerabdruck der ganzen Quelldatei UND des Auszugs.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path"; import { createHash } from "node:crypto"; import { spawnSync } from "node:child_process"; import * as modul from "node:module";
process.removeAllListeners("warning"); // stripTypeScriptTypes meldet sich als „experimental“
const strip = modul.stripTypeScriptTypes;
const PB = new URL("..", import.meta.url).pathname, ZIEL = join(PB, "assets/kalenderkern"), PIN = join(ZIEL, "HERKUNFT.json");
const DATEIEN = ["kalender.ts", "kalender-ansicht.ts", "kalender-eingabe.ts", "kalender-doppelte.ts", "family-privacy.ts"];
const AUSZUG = { quelle: "family-memory.ts", datei: "kalender-text.ts", von: "export type ErinnerungsVorschlag", bis: "function exactDeadline" };
const ALLE = [...DATEIEN, AUSZUG.datei];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const kopf = (name) => name === AUSZUG.datei ? `lib/${AUSZUG.quelle} (Auszug)` : `lib/${name}`;
// Importe zeigen in der Familienakte teils ohne Endung („./family-data-model“); im Browser braucht jedes Modul seine .js-Adresse.
const alsJs = (name, ts) => `// Erzeugt aus Meine-Familienakte ${kopf(name)} (tools/kalender-nachziehen.mjs). Nicht von Hand ändern.\n`
  + strip(ts, { mode: "strip" }).replace(/(from\s+["']\.\/[^"']+?)(?:\.ts)?(["'])/g, "$1.js$2");
/** Der Auszug: von der Zeile mit `von` bis vor die Zeile mit `bis`, unverändert. */
function auszug(quelle) {
  const a = quelle.indexOf("\n" + AUSZUG.von), b = quelle.indexOf("\n" + AUSZUG.bis, a + 1);
  if (a < 0 || b < 0) throw new Error(`Auszug aus ${AUSZUG.quelle} nicht gefunden (${AUSZUG.von} … ${AUSZUG.bis}) – Familienakte geändert? Werkzeug anpassen.`);
  return `// Auszug aus Meine-Familienakte lib/${AUSZUG.quelle}: „${AUSZUG.von}“ bis vor „${AUSZUG.bis}“, unverändert (tools/kalender-nachziehen.mjs).\n` + quelle.slice(a + 1, b + 1);
}

if (process.argv.includes("--pruefen")) {
  if (!existsSync(PIN)) { console.log("Kalender-Kern ROT: kein Pin"); process.exit(1); }
  const pin = JSON.parse(readFileSync(PIN, "utf8")), fehler = [];
  for (const f of ALLE) {
    const ts = join(ZIEL, f), jsName = f.replace(/\.ts$/, ".js"), js = join(ZIEL, jsName);
    if (!pin.dateien?.[f]) { fehler.push(`${f} fehlt im Pin`); continue; }
    if (!existsSync(ts) || sha(readFileSync(ts)) !== pin.dateien[f]) { fehler.push(`${f} weicht vom Pin ab`); continue; }
    const da = existsSync(js) ? readFileSync(js, "utf8") : null;
    if (da === null || sha(da) !== pin.js?.[jsName] || (strip && da !== alsJs(f, readFileSync(ts, "utf8")))) fehler.push(`${jsName} passt nicht zu ${f}`);
  }
  if (!pin.auszug?.quelleSha) fehler.push("Pin ohne Fingerabdruck der Quelle des Auszugs");
  if (fehler.length) { console.log("Kalender-Kern ROT:\n  " + fehler.join("\n  ") + "\n  → node tools/kalender-nachziehen.mjs"); process.exit(1); }
  console.log(`Kalender-Kern: ${ALLE.length} Dateien byte-gleich mit der Familienakte ${String(pin.commit).slice(0, 7)} (davon 1 Auszug), JS passt`); process.exit(0);
}

const arg = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : null; };
const FA = resolve(arg("--quelle") || join(PB, "../Meine-Familienakte"));
const git = (...a) => { const r = spawnSync("git", ["-C", FA, ...a], { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr.trim()}`); return r.stdout; };
const commit = git("rev-parse", (arg("--commit") || "HEAD") + "^{commit}").trim();
mkdirSync(ZIEL, { recursive: true });
const dateien = {}, js = {};
const ablegen = (f, b) => {
  writeFileSync(join(ZIEL, f), b); dateien[f] = sha(b);
  const j = alsJs(f, b.toString("utf8")); writeFileSync(join(ZIEL, f.replace(/\.ts$/, ".js")), j); js[f.replace(/\.ts$/, ".js")] = sha(j);
};
for (const f of DATEIEN) ablegen(f, Buffer.from(git("show", `${commit}:lib/${f}`), "utf8"));
const memory = git("show", `${commit}:lib/${AUSZUG.quelle}`);
ablegen(AUSZUG.datei, Buffer.from(auszug(memory), "utf8"));
writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/Meine-Familienakte lib/", commit, werkzeug: "tools/kalender-nachziehen.mjs",
  hinweis: "Nie von Hand ändern. In der Familienakte pflegen, dann hier nachziehen.",
  auszug: { ...AUSZUG, quelleSha: sha(Buffer.from(memory, "utf8")) }, dateien, js }, null, 1) + "\n");
console.log(`Kalender-Kern: ${ALLE.length} Dateien von der Familienakte ${commit.slice(0, 7)} geholt (davon 1 Auszug)`);
