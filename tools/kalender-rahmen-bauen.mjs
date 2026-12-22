#!/usr/bin/env node
// Baut den Kalender-Rahmen von Private Brain Pro: die unveränderten Ansichten der Familienakte (Seite „Fristen und Aufgaben“ samt
// „Mein Kalender“, Eingabefenster, App-Glocke, Papierkorb, „Kalender verbinden“) mit dem Gestell kalender-rahmen/seite.tsx, gebündelt
// mit esbuild nach assets/kalender-rahmen/ (kalender.js, kalender.css, index.html, seite.css). Muster: Private Akte tools/bau.mjs.
//
//   node tools/kalender-rahmen-bauen.mjs [--quelle ../Meine-Familienakte] [--commit <sha>]   bauen und Pin schreiben (Quelle muss auf dem Commit stehen)
//   node tools/kalender-rahmen-bauen.mjs --pruefen                                         Pin und Fingerabdrücke prüfen (Teil von npm test)
//
// Die Prüfung baut nicht neu (die Quelle der Familienakte liegt hier nicht): sie vergleicht SHA-256 jeder gebauten Datei und des Gestells
// mit dem Pin. Wer das Bündel von Hand ändert oder das Gestell ändert, ohne neu zu bauen, bekommt ROT. Nie von Hand ändern.
//
// Benannte Abweichungen im Bau (die Dateien der Familienakte bleiben Zeichen für Zeichen):
//  - app/health-portal.tsx bekommt beim Laden die Zeile `export { ReminderCenter };` angehängt (dort nicht exportiert).
//  - lib/demo-workspace.ts wird durch kalender-rahmen/arbeitsbereich.ts ersetzt (eigener Speichername, gleicher Ursprung auf github.io).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path"; import { createHash } from "node:crypto"; import { spawnSync } from "node:child_process";

let ts; // typescript, erst beim Bauen geladen
const PB = new URL("..", import.meta.url).pathname, QUELLE = join(PB, "kalender-rahmen"), ZIEL = join(PB, "assets/kalender-rahmen"), PIN = join(ZIEL, "HERKUNFT.json");
const GEBAUT = ["kalender.js", "kalender.css"], KOPIERT = ["index.html", "seite.css"], GESTELL = ["seite.tsx", "arbeitsbereich.ts", "index.html", "seite.css"];
const sha = (b) => createHash("sha256").update(b).digest("hex");

if (process.argv.includes("--pruefen")) {
  if (!existsSync(PIN)) { console.log("Kalender-Rahmen ROT: kein Pin (assets/kalender-rahmen/HERKUNFT.json)"); process.exit(1); }
  const pin = JSON.parse(readFileSync(PIN, "utf8")), fehler = [];
  for (const f of [...GEBAUT, ...KOPIERT]) { const p = join(ZIEL, f); if (!existsSync(p)) fehler.push(`${f} fehlt`); else if (sha(readFileSync(p)) !== pin.dateien?.[f]) fehler.push(`${f} weicht vom Pin ab`); }
  for (const f of GESTELL) { const p = join(QUELLE, f); if (!existsSync(p)) fehler.push(`Gestell ${f} fehlt`); else if (sha(readFileSync(p)) !== pin.gestell?.[f]) fehler.push(`Gestell ${f} geändert, Rahmen nicht neu gebaut`); }
  if (!/^[0-9a-f]{40}$/.test(String(pin.commit))) fehler.push("Pin ohne Commit der Familienakte");
  if (fehler.length) { console.log("Kalender-Rahmen ROT:\n  " + fehler.join("\n  ") + "\n  → node tools/kalender-rahmen-bauen.mjs --quelle ../Meine-Familienakte"); process.exit(1); }
  console.log(`Kalender-Rahmen: ${GEBAUT.length + KOPIERT.length} Dateien gleich dem Pin (Familienakte ${pin.commit.slice(0, 7)}, Gestell unverändert)`); process.exit(0);
}

const arg = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : null; };
const FA = resolve(arg("--quelle") || join(PB, "../Meine-Familienakte"));
const git = (...a) => { const r = spawnSync("git", ["-C", FA, ...a], { encoding: "utf8" }); if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr.trim()}`); return r.stdout.trim(); };
const commit = git("rev-parse", "HEAD");
if (arg("--commit") && git("rev-parse", arg("--commit") + "^{commit}") !== commit) throw new Error(`Familienakte steht nicht auf ${arg("--commit")} (HEAD ${commit}) – erst auschecken.`);
if (git("status", "--porcelain", "--", "app", "lib", "stapel-werkzeug")) throw new Error("Familienakte hat ungespeicherte Änderungen in app/, lib/ oder stapel-werkzeug/ – der Rahmen wird nur aus einem sauberen Commit gebaut.");

const { build, transform } = await import("esbuild");
ts = (await import("typescript")).default;
const { compile: twCompile } = await import("@tailwindcss/node");
const { Scanner } = await import("@tailwindcss/oxide");
const banner = `/* Private Brain Pro – Kalender-Rahmen: gebaut aus kalender-rahmen/seite.tsx und Meine-Familienakte @ ${commit.slice(0, 7)}. Nicht von Hand ändern: node tools/kalender-rahmen-bauen.mjs */`;

/* ReminderCenter aus app/health-portal.tsx (5400 Zeilen, die ganze App): ganz genommen zöge das Bündel die ganze Familienakte nach
   (gemessen 2,4 MB, 277 Quelldateien). Darum ein Auszug, Zeichen für Zeichen aus der Datei: alle import-Zeilen, die Erklärung von
   ReminderCenter und jede weitere Erklärung der obersten Ebene, die sie (mittelbar) braucht – über den Syntaxbaum von TypeScript,
   nicht von Hand. Nicht gebrauchte Importe wirft esbuild weg. Dazu die Zeile `export { ReminderCenter };`. */
function auszugReminderCenter(text) {
  const q = ts.createSourceFile("health-portal.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const importe = [], erkl = new Map(), stuecke = [];
  const namenVon = (st) => {
    if (ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) return st.name ? [st.name.text] : [];
    if (ts.isVariableStatement(st)) { const n = []; const gehe = (b) => { if (ts.isIdentifier(b)) n.push(b.text); else if (b.elements) b.elements.forEach((e) => e.name && gehe(e.name)); }; st.declarationList.declarations.forEach((d) => gehe(d.name)); return n; }
    return [];
  };
  for (const st of q.statements) {
    if (ts.isImportDeclaration(st)) { importe.push(st); continue; }
    const s = { st, namen: namenVon(st), nutzt: new Set() };
    const sammle = (k) => { if (ts.isIdentifier(k)) s.nutzt.add(k.text); ts.forEachChild(k, sammle); }; ts.forEachChild(st, sammle);
    stuecke.push(s); for (const n of s.namen) erkl.set(n, s);
  }
  const genommen = new Set(), offen = ["ReminderCenter"];
  while (offen.length) { const n = offen.pop(), s = erkl.get(n); if (!s || genommen.has(s)) continue; genommen.add(s); for (const m of s.nutzt) if (erkl.has(m)) offen.push(m); }
  if (!erkl.has("ReminderCenter")) throw new Error("ReminderCenter nicht in app/health-portal.tsx gefunden – Familienakte geändert? Werkzeug anpassen.");
  const teile = [...importe.map((st) => text.slice(st.getFullStart(), st.getEnd())), ...stuecke.filter((s) => genommen.has(s)).map((s) => text.slice(s.st.getFullStart(), s.st.getEnd()))];
  auszugNamen = stuecke.filter((s) => genommen.has(s)).flatMap((s) => s.namen);
  return teile.join("") + "\nexport { ReminderCenter };\n";
}
let auszugNamen = [];
const ARBEITSBEREICH = join(QUELLE, "arbeitsbereich.ts");
const plugin = { name: "pb-kalender", setup(b) {
  b.onResolve({ filter: /^@fa-original\// }, (a) => ({ path: join(FA, a.path.slice("@fa-original/".length)) }));
  b.onResolve({ filter: /^@fa\// }, (a) => b.resolve("./" + a.path.slice(4), { resolveDir: FA, kind: a.kind }));
  b.onResolve({ filter: /demo-workspace(\.ts)?$/ }, (a) => a.importer === ARBEITSBEREICH ? undefined : ({ path: ARBEITSBEREICH }));
  b.onLoad({ filter: /[\\/]app[\\/]health-portal\.tsx$/ }, (a) => ({ contents: auszugReminderCenter(readFileSync(a.path, "utf8")), loader: "tsx" }));
} };
const r = await build({ entryPoints: [join(QUELLE, "seite.tsx")], bundle: true, format: "iife", target: "es2020", minify: true, legalComments: "none", write: false, outfile: "kalender.js",
  jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, banner: { js: banner }, plugins: [plugin], nodePaths: [join(PB, "node_modules")], metafile: true, logLevel: "warning" });
const js = r.outputFiles.find((o) => o.path.endsWith(".js")).text;
// Stile, die Bausteine der Familienakte selbst mitbringen (seit 2.28.120: stapel-werkzeug/aktiv.css), kommen hinter die Stildatei.
const bausteinCss = r.outputFiles.filter((o) => o.path.endsWith(".css")).map((o) => o.text.replace(/^\/\*[\s\S]*?\*\/\s*/, "")).join("");
// Stildatei wie in der Familienakte: Tailwind (gleiche Fassung) mit Grundstil und den Klassen aus den Ansichten und dem Gestell.
// Tailwind wird aus node_modules dieser App aufgelöst (die Familienakte liegt daneben, nicht in diesem Ordner).
const tw = await twCompile(readFileSync(join(FA, "app/globals.css"), "utf8"), { base: join(FA, "app"), onDependency() {},
  customCssResolver: async (id) => id === "tailwindcss" ? join(PB, "node_modules/tailwindcss/index.css") : undefined });
const klassen = new Scanner({ sources: [{ base: FA, pattern: "app/**/*.tsx", negated: false }, { base: QUELLE, pattern: "*.tsx", negated: false }] }).scan().sort();
const css = `${banner}\n${(await transform(tw.build(klassen), { loader: "css", minify: true, legalComments: "none" })).code}${bausteinCss}`;
mkdirSync(ZIEL, { recursive: true });
const dateien = {}, gestell = {};
for (const [f, inhalt] of [["kalender.js", js], ["kalender.css", css]]) { writeFileSync(join(ZIEL, f), inhalt); dateien[f] = sha(Buffer.from(inhalt)); }
for (const f of KOPIERT) { const b = readFileSync(join(QUELLE, f)); writeFileSync(join(ZIEL, f), b); dateien[f] = sha(b); }
for (const f of GESTELL) gestell[f] = sha(readFileSync(join(QUELLE, f)));
const faDateien = Object.keys(r.metafile.inputs).filter((p) => !p.includes("node_modules") && !p.startsWith("kalender-rahmen")).length;
writeFileSync(PIN, JSON.stringify({ quelle: "lausiklauskn-png/Meine-Familienakte", commit, werkzeug: "tools/kalender-rahmen-bauen.mjs", gebaut: new Date().toISOString(),
  abweichungen: ["app/health-portal.tsx: nur der Auszug ReminderCenter samt gebrauchten Erklärungen (Syntaxbaum), dazu `export { ReminderCenter };`", "lib/demo-workspace.ts → kalender-rahmen/arbeitsbereich.ts (Speichername „PrivatBrainPro:…“)"],
  auszugHealthPortal: auszugNamen, dateien, gestell, faDateienImBuendel: faDateien }, null, 1) + "\n");
console.log(`Kalender-Rahmen gebaut: kalender.js ${Math.round(js.length / 1024)} KB, kalender.css ${Math.round(css.length / 1024)} KB, Familienakte ${commit.slice(0, 7)} (${faDateien} Quelldateien)`);
