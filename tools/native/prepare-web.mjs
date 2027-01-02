import { adaptRecovery } from './adapt-recovery.mjs';
import { adaptSearch } from './adapt-search.mjs';
import { adaptMeaning } from './adapt-meaning.mjs';
import { prerenderShell } from './prerender-shell.mjs';
import { bundleSemanticModel } from './fetch-semantic-model.mjs';
import { bundleCaptionModel } from './fetch-caption-model.mjs';
import { bundleOcrAssets } from './fetch-ocr-assets.mjs';
import { cp, mkdir, readFile, rm, writeFile, lstat, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url));
const out = join(root, 'www');
// Explicit public inputs: never package the checkout, services, credentials or caches.
const inputs = ['assets', 'modules', 'models', 'vendor', 'sbkim/spore.json', 'icon-192.png', 'icon-512.png', 'icon-pro-192.png', 'icon-pro-512.png',
  'catalog-emblem.png', 'pb-caption.js', 'sicherheit.html', 'impressum.html', 'LICENSE', 'RECHTE.md'];
async function rejectLinks(path) {
  const stat = await lstat(path);
  if (stat.isSymbolicLink()) throw new Error('No symlinks in native web assets');
  if (stat.isDirectory()) for (const entry of await readdir(path)) await rejectLinks(join(path, entry));
}
const files = execFileSync('git', ['ls-files', '-z', '--', ...inputs], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
for (const input of files) await rejectLinks(join(root, input));
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const input of files) {
  await mkdir(join(out, input, '..'), { recursive: true });
  await cp(join(root, input), join(out, input), { recursive: true });
}
let html = await readFile(join(root, 'index.html'), 'utf8');
// Native branding is independent of the unchanged PWA source.
for (const [before, after] of [
  ['<title>Private Brain — nach Bedeutung suchen</title>', '<title>Private Brain Pro — nach Bedeutung suchen</title>'],
  ['<meta name="apple-mobile-web-app-title" content="Private Brain">', '<meta name="apple-mobile-web-app-title" content="Private Brain Pro">'],
  ['<h1>Private Brain</h1>', '<h1>Private Brain Pro</h1>'],
  // Klaus 2026-11-26: Pro trägt in der App das dunkle Symbol, die Web-App (Basic) das helle.
  ['<img src="icon-512.png" alt="" width="46" height="46">', '<img src="icon-pro-512.png" alt="" width="46" height="46">']
]) {
  if (!html.includes(before)) throw new Error('Review native branding after source changes');
  html = html.replace(before, after);
}
const worker = 'if("serviceWorker" in navigator){ try{ await navigator.serviceWorker.register("sw.js"); }catch{} }';
if (!html.includes(worker)) throw new Error('Review native service-worker adaptation after source changes');
html = html.replace(worker, '// Native assets are updated by Android; no service worker.');
html = html.replace(/<script src="assets\/installieren\.js[^>]*><\/script>/, '');
html = html.replace(/<link[^>]*rel="manifest"[^>]*>/g, '');
// Pro has one licensed pin board (Kimboard). Do not start the PWA's second,
// floating board: it has its own pointer handlers and bypasses the tool gate.
// Its module and previously stored data stay unchanged in the source.
const legacyPin = '<script type="module" src="modules/pinnwand-widget.js"></script>';
if (!html.includes(legacyPin)) throw new Error('Review legacy pin board adaptation after source changes');
html = html.replace(legacyPin, '');
// Das Erklärvideo spielt in einem Rahmen der eigenen Videoseite (native/native-video-handbuch.js). Nur die Hauptseite darf ihn öffnen, die Werkzeuge nicht.
const HANDBUCH = ' https://lausiklauskn-png.github.io/Family-Projekt.de-Video/';
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2 https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/ https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self' https: wss:; worker-src 'self' blob:; media-src 'self' blob:; frame-src 'self'" + HANDBUCH + "; object-src 'none'; base-uri 'self'; form-action 'none'";
const earlyTheme = await readFile(join(root, 'native/native-theme-early.js'), 'utf8');
const charset = '<meta charset="utf-8">';
if (html.split(charset).length !== 2) throw new Error('Review early UTF-8 declaration');
html = html.replace(charset, '');
html = html.replace('<head>', `<head>\n${charset}\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<script data-pb-early-theme>${earlyTheme}</script>\n<script src="native-network.js"></script>\n<script src="native-semantic.js"></script>\n<script src="native-seal-place.js"></script>`);
const start = 'initEmbedding();  // echtes Bedeutungs-Modell laden';
if (!html.includes(start)) throw new Error('Review native model start after source changes');
// The model starts only through the switch (native-semantic.js): when loaded, checked and not after a crash.
html = html.replace(start, '(window.PBSemantic ? PBSemantic.start(initEmbedding) : initEmbedding());  // Bedeutungs-Modell über den Schalter');
html = html.replace('</head>', '<link rel="stylesheet" href="pro-bedienung.css">\n<link rel="stylesheet" href="native.css">\n<link rel="stylesheet" href="design-tokens.css">\n<link rel="stylesheet" href="design-layout.css">\n</head>');
html = html.replace('</head>', '<link rel="stylesheet" href="native-content-icons.css">\n<link rel="stylesheet" href="help-layout.css">\n<link rel="stylesheet" href="activity-layout.css">\n<link rel="stylesheet" href="panes-layout.css">\n<link rel="stylesheet" href="native-ocr.css">\n<link rel="stylesheet" href="mail-ai-layout.css">\n<link rel="stylesheet" href="pb-arrange.css">\n<link rel="stylesheet" href="dupes-layout.css">\n<link rel="stylesheet" href="palette-layout.css">\n<link rel="stylesheet" href="mail-ebenen.css">\n</head>');
html = adaptRecovery(html);
html = adaptSearch(html);
html = adaptMeaning(html);   // Pro-Umbau 5: zweites Bedeutungs-Modell nur für die Suche der App
html = html.replace('</body>', '<script src="native-tresor-befund.js"></script>\n<script src="native-recovery.js"></script>\n<script src="native-originals.js"></script>\n<script src="native-record-status.js"></script>\n<script src="native-folders.js"></script>\n<script src="pro-bedienung.js"></script>\n<script src="pro-hintergrund.js"></script>\n<script src="pro-geraet.js"></script>\n<script src="native-vault.js"></script>\n<script src="native-sicherung.js"></script>\n<script src="native-wo-liegt-was.js"></script>\n<script src="native-ohne-web.js"></script>\n<script src="native-tresorordner.js"></script>\n<script src="native-protect.js"></script>\n<script src="native-categories.js"></script>\n<script src="native-mycel.js"></script>\n<script src="native-mail-expiry.js"></script>\n<script src="native-unsubscribe.js"></script>\n<script src="native-mail-aufbewahrung.js"></script>\n<script src="native-mail-index.js"></script>\n<script src="native-mail-ai.js"></script>\n<script src="native-keys.js"></script>\n<script src="native-ocr.js"></script>\n<script src="native-check.js"></script>\n<script src="native-license.js"></script>\n<script src="native-tools.js"></script>\n<script src="native-pdf.js"></script>\n<script src="native-microphone.js"></script>\n<script src="pb-android-diktat.js"></script>\n<script src="native-speech.js"></script>\n<script src="native-spracherkennung.js"></script>\n<script src="native-share.js"></script>\n<script src="native-navigation.js"></script>\n<script src="native.js"></script>\n<script src="native-theme.js"></script>\n<script src="native-toolbar.js"></script>\n<script src="native-palette.js"></script>\n<link rel="stylesheet" href="pro-video-handbuch.css">\n<script src="pro-video-handbuch.js"></script>\n<script src="native-video-handbuch.js"></script>\n</body>');
// Lesekern „Seiten putzen“ + PaddleOCR (byte-gleich aus Workflow PDF Pro, Pin tools/native/lesekern-herkunft.json) VOR native-ocr.js:
// native-ocr.js bindet ihn am echten Tesseract an (nicht an der Fassade). Stapel prüfen danach (Modul, braucht PBOCR.lesen).
if (!html.includes('<script src="native-ocr.js"></script>')) throw new Error('Review lesekern injection');
html = html.replace('<script src="native-ocr.js"></script>', '<script src="lesekern/seite-putzen.js"></script>\n<script src="lesekern/paddle-leser.js"></script>\n<script src="native-lesekern.js"></script>\n<script src="native-ocr.js"></script>');
html = html.replace('</body>', '<script src="vendor/pdf-lib/pdf-lib.min.js"></script>\n<script type="module" src="native-stapel.js"></script>\n</body>');
html = html.replace('</head>', '<link rel="stylesheet" href="native-stapel.css">\n</head>');
html = html.replace('<script src="native-keys.js"></script>', '<script src="native-keys.js"></script>\n<script src="native-input-language.js"></script>\n<script src="native-text-input.js"></script>\n<script src="native-translation-device.js"></script>\n<script src="native-mail-translation.js"></script>');
html = html.replace('<script src="native-originals.js"></script>', '<script src="native-activity.js"></script>\n<script src="native-originals.js"></script>');
html = html.replace('</body>', '<script src="native-help.js"></script>\n<script src="native-panes.js"></script>\n</body>');
html = html.replace('</body>', '<script src="native-overview.js"></script>\n</body>');
html = html.replace('</body>', '<script src="native-state.js"></script>\n</body>');
html = html.replace('</body>', '<script src="native-holen.js"></script>\n<script src="native-nachlesen.js"></script>\n<script src="native-pro-verbund.js"></script>\n</body>');
await cp(join(root, 'native/native-holen.js'), join(out, 'native-holen.js'));
await cp(join(root, 'native/native-nachlesen.js'), join(out, 'native-nachlesen.js'));
await cp(join(root, 'native/native-pro-verbund.js'), join(out, 'native-pro-verbund.js'));
// Klaus 15.11.2026: Tresor-Hilfe (Gegenprobe des Ordnerbaums, „Beheben ›“, geführte Schritte, Knopf „Tresor-Hilfe“).
html = html.replace('</body>', '<script src="native-tresor-hilfe.js"></script>\n</body>');
await cp(join(root, 'native/native-tresor-hilfe.js'), join(out, 'native-tresor-hilfe.js'));
// Klaus 2026-11-09: Pro-App-Verbund (Vorschau) – Kasten in den Einstellungen, Karte assets/pro-verbund.html (byte-1:1 aus BookLedgerPro) im Vollbild-Rahmen.
html = html.replace('</body>', '<script src="native-verbund-karte.js"></script>\n</body>');
await cp(join(root, 'native/native-verbund-karte.js'), join(out, 'native-verbund-karte.js'));
// Klaus 2026-10-26 (Sitzung 2): Explorer-Werkzeugzeile und Anordnungs-Knopf, dieselbe Datei wie in V3.
html = html.replace('</body>', '<script src="native-dupes.js"></script>\n<script src="pb-arrange.js"></script>\n</body>');
html = html.replace('</body>', '<script src="native-result-cards.js"></script>\n<script src="native-result-previews.js"></script>\n</body>');
// Sitzung 4 (Klaus 2026-10-26): Bildbeschreibung – eigene Worte, Modell-Schalter, Suchfilter; dieselbe Datei wie in V3.
html = html.replace('</body>', '<script src="pb-bildbeschreibung.js"></script>\n</body>');
// Pro-Umbau 5 (Klaus 2026-10-28): zweites, größeres Bedeutungs-Modell nur für die Suche der App (ProMeaning); Mycel bleibt bei Modul 03.
html = html.replace('</body>', '<script src="native-meaning.js"></script>\n</body>');
// Pro-Umbau 12 (Klaus m7 2026-10-30): „Überall suchen“ – gemeinsamer Baustein pro-ueberall.js (Quelle hier), App-Teil native-ueberall.js.
html = html.replace('</body>', '<script src="pro-ueberall.js"></script>\n<script src="native-ueberall.js"></script>\n</body>');
// Pro-Umbau 13 (Klaus 2026-10-30): „Chefcode“ – gemeinsamer Baustein pro-chefcode.js (Quelle hier), App-Teil native-chefcode.js.
html = html.replace('</body>', '<script src="pro-chefcode.js"></script>\n<script src="native-chefcode.js"></script>\n</body>');
html = html.replace('</head>', '<link rel="stylesheet" href="pro-ueberall.css">\n</head>');
html = html.replace('</head>', '<link rel="stylesheet" href="pb-bildbeschreibung.css">\n</head>');
// Sitzung 5 (Klaus 2026-10-26): 3D-Knöpfe in Übersicht und Kategorien, Vorschau/Zielordner als Baum; dieselben Dateien wie in V3.
html = html.replace('</body>', '<script src="pb-3d.js"></script>\n<script src="pb-zielordner.js"></script>\n</body>');
html = html.replace('</head>', '<link rel="stylesheet" href="pb-3d.css">\n<link rel="stylesheet" href="pb-zielordner.css">\n</head>');
html = html.replace('</head>', '<link rel="stylesheet" href="result-cards.css">\n<link rel="stylesheet" href="result-previews.css">\n</head>');
if (!html.includes('<script src="assets/live-mail.js')) throw new Error('Review native mail adapter injection after source changes');
html = html.replace(/<script src="assets\/live-mail\.js/, '<script src="native-mail.js"></script>\n<script src="native-mail-view.js"></script>\n<script src="native-mail-folders.js"></script>\n<script src="assets/live-mail.js');
// The app-owned status initializer must accept the native local asset origin.
const statusPath = join(out, 'assets/schutz-init.js');
let statusInit = await readFile(statusPath, 'utf8');
const origins = 'var ALLOWED_ORIGINS = ["https://lausiklauskn-png.github.io"];';
if (!statusInit.includes(origins)) throw new Error('Review native status origin after source changes');
statusInit = statusInit.replace(origins, 'var ALLOWED_ORIGINS = ["https://lausiklauskn-png.github.io", "https://localhost"];');
await writeFile(statusPath, statusInit);
const versionSource = await readFile(join(root, 'android/app/build.gradle'), 'utf8');
const versionName = /^\s*versionName "([^"]+)"/m.exec(versionSource)?.[1];
if (!versionName) throw new Error('Review first-paint shell version source');
html = await prerenderShell(html, root, { version: versionName });
if (!html.includes('<html lang="de" data-pb-prerender="shell">')) throw new Error('Review first-paint shell theme anchor');
html = html.replace('<html lang="de" data-pb-prerender="shell">', '<html lang="de" data-pb-prerender="shell" data-pb-theme="klarblau">');
await writeFile(join(out, 'index.html'), html);
// Klaus' tools (tools/native/apps.json): copied unchanged into apps/<dir>/, adjusted here only for the app window.
const apps = JSON.parse(await readFile(join(root, 'tools/native/apps.json'), 'utf8')).apps;
// Tools hand files out as blob: addresses; reading one back must be allowed in their pages.
const toolCsp = csp.replace(HANDBUCH, '').replace("connect-src 'self'", "connect-src 'self' blob: data:");
if (!toolCsp.includes("connect-src 'self' blob:") || !toolCsp.includes("frame-src 'self';")) throw new Error('Review tool CSP after source changes');
// KI-Richter und „Automatisch“ der Werkzeuge: kein Text unverdeckt an eine KI. Eingebettet, damit auch das Werkzeug-Fenster unter Windows sie hat.
const richterSperre = await readFile(join(root, 'assets/richter-sperre.js'), 'utf8');
if (richterSperre.includes('</script')) throw new Error('Review judge lock embedding');
// Kein Netz beim Öffnen eines Werkzeugs (Klaus 28.12.2026): niemand lauscht von selbst, die Pinnwand verbindet sich erst auf Tipp (native/tool-netz.js).
// Eingebettet wie die Sperre des KI-Richters, damit auch das Werkzeug-Fenster unter Windows es hat.
const toolNetz = await readFile(join(root, 'native/tool-netz.js'), 'utf8');
if (toolNetz.includes('</script')) throw new Error('Review tool network embedding');
const LAUSCHEN = { kimseek: '  <script src="./assets/nostr-listen-init.js"></script>\n', kimboard: '    "./assets/nostr-listen-init.js",\n' };
const PINNWAND = [
  ["function connect(url) {\n", "function connect(url) {\n  if (!window.PBToolNetz.an) { setDot(url, ''); return; }\n"],
  ["dot.className = 'dot ' + (on ? 'try' : '');", "dot.className = 'dot ' + (on && window.PBToolNetz.an ? 'try' : '');"],
  ["  if (nachholLaeuft) return 0;\n", "  if (nachholLaeuft) return 0;\n  if (!window.PBToolNetz.an) { if (still) return 0; window.PBToolNetz.verbinden(); }\n"],
  ["    : 'kein Relay verbunden…');", "    : window.PBToolNetz.an ? 'kein Relay verbunden…' : window.PBToolNetz.wort('aus'));"],
  ["activeRelays.forEach(connect);\n", "window.PBToolNetz.bereit(() => {\n  relayPills(); activeRelays.forEach((url) => { if (!conns[url]) connect(url); }); updateSendState();\n  if (rot.on && rot.secret) setTimeout(() => holeAelteres(true), 6000);\n  ladeSperrQuelle().then((r) => { sperrQuelleStand = r; }).catch(() => { /* fail-soft */ });\n});\n"],
  ["ladeSperrQuelle().then((r) => { sperrQuelleStand = r; }).catch(() => { /* fail-soft */ });\n\n", "\n"]
];
const genauEinmal = (text, alt, neu, wo) => { if (text.split(alt).length !== 2) throw new Error('Review tool network start: ' + wo + ': ' + alt.trim().slice(0, 60)); return text.replace(alt, () => neu); };
for (const app of apps) {
  const from = join(root, 'apps', app.dir), to = join(out, app.dir);
  await cp(from, to, { recursive: true });
  if (!LAUSCHEN[app.dir]) throw new Error('Review tool network start: ' + app.dir);
  await rm(join(to, 'assets/nostr-listen-init.js'));
  // Bauregel „Netz und Inhalte“ (Sage 7f84ad6): Modul 05 antwortet nur mit ausdrücklicher Erlaubnis. Die Quell-Repos tragen noch die alten Fassungen; im Paket
  // gelten die gepinnten Module dieser App (tools/drift-guard.mjs). Die Erlaubnis setzt native/tool-netz.js. Entfällt, sobald die Werkzeuge nachgezogen sind.
  for (const name of ['05_anastomose.js', '23_rendezvous.js']) await cp(join(root, 'modules', name), join(to, 'modules', name));
  for (const name of await readdir(to)) {
    if (!name.endsWith('.html')) continue;
    let page = await readFile(join(to, name), 'utf8');
    if (!page.includes('<head>')) throw new Error('Review tool page head: ' + app.dir + '/' + name);
    if (name === 'index.html') {
      page = genauEinmal(page, LAUSCHEN[app.dir], '', app.dir);
      if (app.dir === 'kimboard') for (const [alt, neu] of PINNWAND) page = genauEinmal(page, alt, neu, app.dir);
    }
    page = page.replace('<head>', () => `<head>\n<meta http-equiv="Content-Security-Policy" content="${toolCsp}">\n<script>window.PB_TOOL_ID=${JSON.stringify(app.id)};</script>\n<script src="../tool-gate.js"></script>\n<script>${toolNetz}</script>\n<script>${richterSperre}</script>`);
    page = page.replace(/<link[^>]*rel=["']manifest["'][^>]*>/g, '');
    await writeFile(join(to, name), page);
  }
  // The tools' status initialiser must accept the app's local origin (as for Private Brain Pro above).
  const init = join(to, 'assets/schutz-init.js');
  let text = await readFile(init, 'utf8').catch(() => null);
  if (text !== null) {
    if (!text.includes(origins)) throw new Error('Review tool status origin: ' + app.dir);
    await writeFile(init, text.replace(origins, 'var ALLOWED_ORIGINS = ["https://lausiklauskn-png.github.io", "https://localhost"];'));
  }
  // Module 24 reads PDFs with pdf.js from Workflow PDF's address; in the app the same pdf.js is bundled.
  const ocr = join(to, 'modules/24_ocr_eingabe.js');
  text = await readFile(ocr, 'utf8').catch(() => null);
  if (text !== null && text.includes('/Workflow-PDF/vendor/pdfjs/')) await writeFile(ocr, text.split('/Workflow-PDF/vendor/pdfjs/').join('/vendor/pdfjs/'));
}
for (const name of ['native-tresor-befund.js', 'native-recovery.js', 'native.js', 'native-network.js', 'native-toolbar.js', 'native-theme.js', 'design-tokens.css', 'design-layout.css', 'native-originals.js', 'native-record-status.js', 'native-folders.js', 'native-vault.js', 'native-sicherung.js', 'native-wo-liegt-was.js', 'native-tresorordner.js', 'native-protect.js', 'native-navigation.js', 'native-pdf.js', 'native.css', 'native-mail.js', 'native-mail-view.js', 'native-mail-folders.js', 'native-categories.js', 'native-mycel.js', 'native-seal-place.js', 'native-mail-expiry.js', 'native-unsubscribe.js', 'native-mail-aufbewahrung.js', 'native-mail-index.js', 'native-microphone.js', 'pb-android-diktat.js', 'native-speech.js', 'native-share.js', 'native-mail-ai.js', 'native-semantic.js', 'native-keys.js', 'native-check.js', 'native-license.js', 'native-tools.js', 'tool-gate.js', 'license-keys.json']) await cp(join(root, 'native', name), join(out, name));
for (const name of ['native-input-language.js', 'native-text-input.js', 'native-translation-device.js', 'native-mail-translation.js', 'translation-worker.js', 'translation-notices.html']) await cp(join(root, 'native', name), join(out, name));
for (const name of ['pro-bedienung.js','pro-bedienung.css','pro-bedienung-herkunft.json','pro-hintergrund.js','pro-geraet.js','pro-ueberall.js','pro-ueberall.css','native-ueberall.js','pro-chefcode.js','native-chefcode.js','native-ohne-web.js','native-spracherkennung.js']) await cp(join(root,'native',name),join(out,name));   // gemeinsame Bedien-Bausteine aller Pro-Apps
for (const name of ['native-content-icons.css','native-help.js','help-layout.css','native-activity.js','activity-layout.css','native-panes.js','panes-layout.css','native-overview.js','native-state.js','pb-arrange.js','pb-arrange.css','native-dupes.js','dupes-layout.css','mail-ai-layout.css','native-palette.js','palette-layout.css','mail-ebenen.css']) await cp(join(root,'native',name),join(out,name));
for (const name of ['native-result-cards.js','result-cards.css','native-result-previews.js','result-previews.css','pro-video-handbuch.js','pro-video-handbuch.css','native-video-handbuch.js','pb-bildbeschreibung.js','pb-bildbeschreibung.css','native-meaning.js','pb-3d.js','pb-3d.css','pb-zielordner.js','pb-zielordner.css']) await cp(join(root,'native',name),join(out,name));
await cp(join(root, 'tools/native/translation-models.json'), join(out, 'translation-models.json'));
await cp(join(root, 'node_modules/@capacitor/core/LICENSE'), join(out, 'CAPACITOR-LICENSE'));
// Meaning model and transformers.js inside the app (Klaus 2026-10-21), checked against fixed hashes.
await bundleSemanticModel(out);
// Required local OCR: engine, language data and licenses ship with every native app.
await bundleOcrAssets(out);
for (const name of ['native-ocr.js', 'native-ocr.css', 'ocr-notices.html']) await cp(join(root, 'native', name), join(out, name));
await cp(join(root, 'native/lesekern'), join(out, 'lesekern'), { recursive: true });
for (const name of ['native-lesekern.js', 'native-stapel.js', 'native-stapel.css']) await cp(join(root, 'native', name), join(out, name));
await cp(join(root, 'native/ocr-licenses'), join(out, 'ocr-licenses'), { recursive: true });
// The same fixed hashes and sources for loading the model with the switch in the app.
await cp(join(root, 'native/tool-icons'), join(out, 'tool-icons'), { recursive: true });   // own icons of the tools (☰)
await cp(join(root, 'tools/native/semantic-model.json'), join(out, 'semantic-model.json'));
// Bildbeschreibung (Sitzung 4): the image model is never in the bundle; its fingerprints travel with the app for the switch (ProCaption).
await bundleCaptionModel(out);
await cp(join(root, 'tools/native/caption-model.json'), join(out, 'caption-model.json'));
// Pro-Umbau 5: Fingerabdrücke des zweiten Bedeutungs-Modells für den Schalter (ProMeaning); das Modell selbst ist nie im Bau.
await cp(join(root, 'tools/native/meaning-models.json'), join(out, 'meaning-models.json'));
console.log('Native web bundle prepared from explicit public inputs.');
