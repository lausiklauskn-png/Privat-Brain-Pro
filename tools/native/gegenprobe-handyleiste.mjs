// Gegenprobe zu test-handyleiste.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff, die genannte Zeile muss ROT werden (nur die passende Lage).
// Aufruf: node tools/native/gegenprobe-handyleiste.mjs   (gebautes www/, CB_CHROMIUM; NUR_FALL=<Teil des Namens>)
import { mkdir, cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
const H = 'handyleiste.css', HOCH = 'hoch, drei', RECHTS = 'quer, Tasten rechts', LINKS = 'quer, Tasten links';
const FAELLE = [
  ['Seite hält rechts nichts frei (alter Stand)', H, 'padding-right:calc(16px + var(--sicher-rechts))', 'padding-right:16px', RECHTS, 'alle Seiten'],
  ['Seite hält links nichts frei', H, 'padding-left:calc(16px + var(--sicher-links))', 'padding-left:16px', LINKS, 'alle Seiten'],
  ['Seite reicht bis unter die Tasten', H, 'padding-bottom:var(--sicher-unten); }', 'padding-bottom:0; } html[data-pb-theme] body .wrap{margin-bottom:0;height:100dvh!important}', HOCH, 'alle Seiten'],
  ['Meldung wieder fest 20 px (alter Stand)', H, '.toast { bottom:calc(20px + var(--sicher-unten));', '.toast {', HOCH, 'Meldungen'],
  ['Dialog darf unter die Leisten', H, 'dialog:modal { inset:var(--sicher-oben) var(--sicher-rechts) var(--sicher-unten) var(--sicher-links);', 'dialog:modal { inset:auto 0 0 auto;margin:0;', RECHTS, 'Meldungen'],
  ['Fenster ohne Rand', H, '.modal-bg { padding:calc(16px + var(--sicher-oben)) calc(16px + var(--sicher-rechts)) calc(16px + var(--sicher-unten))', '.modal-bg { place-items:end; padding:16px 16px 16px', RECHTS, 'Meldungen'],
  ['Großes Bild ohne Rand', H, '#lightboxBg { padding:calc(18px + var(--sicher-oben)) calc(18px + var(--sicher-rechts)) calc(18px + var(--sicher-unten))', '#lightboxBg { justify-content:flex-end; padding:0 0 0', HOCH, 'Meldungen'],
  ['Werkzeug und Datei-Ansicht ohne Rand', H, '.native-file-viewer,.pb-tool-frame { padding:', '.nichts { padding:', HOCH, 'Meldungen'],
  ['Stapel prüfen ohne Rand (alter Stand)', H, 'border-width:var(--sicher-oben) var(--sicher-rechts) var(--sicher-unten) var(--sicher-links);', 'border-width:0;', HOCH, '„Stapel prüfen“'],
  ['Wert von Capacitor zählt nicht', H, '--sicher-unten:max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px));', '--sicher-unten:env(safe-area-inset-bottom,0px);', HOCH, 'auch mit dem Wert von Capacitor'],
  ['KI-Fenster ohne unteren Rand', 'assets/claude-direkt.css', 'bottom:calc(12px + var(--sicher-unten,env(safe-area-inset-bottom,0px)))', 'bottom:12px', HOCH, '✦-Knopf'],
  ['✦-Knopf lässt sich unter die Tasten ziehen', 'assets/claude-direkt.js', 'innerHeight - 48 - rand.unten', 'innerHeight - 48', HOCH, '✦-Knopf'],
  ['KI-Fenster zu breit fürs zugeklappte Handy (alter Stand)', 'assets/claude-direkt.css', 'min-width:min(280px,', 'min-width:max(280px,', 'Klapphandy zu', '✦-Knopf'],
  ['Runder Mail-Knopf unter den Tasten', 'mail-ebenen.css', 'right:calc(16px + var(--sicher-rechts,env(safe-area-inset-right,0px)))', 'right:16px', RECHTS, 'Postfach'],
  ['⋯ der Mail unter den Tasten', 'mail-ebenen.css', 'right:calc(8px + var(--sicher-rechts,env(safe-area-inset-right,0px)))', 'right:8px', RECHTS, 'Postfach'],
  ['Listen im Explorer kennen die Leisten nicht', 'pb-arrange.js', 'document.documentElement.clientWidth - m - rand.rechts - width', 'document.documentElement.clientWidth - m - width', RECHTS, 'aufgeklappte Listen'],
  ['PBRand() liefert nichts', 'native-rand.js', "unten: n('paddingBottom')", 'unten: 0', HOCH, 'PBRand()'],
];
// Teil 0: Quellen und Paket (eigene Kopie der drei Dateien)
const PAKET = [
  ['Paket wieder mit cover', 'www/index.html', 'initial-scale=1">', 'initial-scale=1, viewport-fit=cover">', 'Paket: die App-Seite'],
  ['Capacitor polstert zusätzlich', 'capacitor.config.json', '"disable"', '"css"', 'Paket: Capacitor'],
  ['FensterRaender wird nicht aufgerufen', 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java', '.getMethod("anInhalt"', '.getMethod("nichts"', 'Paket: FensterRaender'],
  ['Schriftgröße startet die App neu', 'android/app/src/main/AndroidManifest.xml', '|fontScale', '', 'Paket: keine Umstellung'],
  ['Tastatur darf das Fenster verschieben', 'android/app/src/main/AndroidManifest.xml', 'android:windowSoftInputMode="adjustResize"', '', 'Paket: die Tastatur'],
  ['TastenStreifen fehlt beim Start', 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java', 'e); }\n            tastenStreifen();', 'e); }', 'Paket: TastenStreifen'],
  ['TastenStreifen fehlt beim Umschalten', 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java', 'if (getClass() == MainActivity.class) tastenStreifen();', '', 'Paket: TastenStreifen'],
  ['TastaturHilfe wird nicht angelegt', 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java', 'tastaturBeruehrt = hilfe.getMethod("beruehrt"', 'Object leer = hilfe.getMethod("beruehrt"', 'Paket: TastaturHilfe wird'],
  ['Berührungen erreichen die TastaturHilfe nicht', 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java', 'tastaturBeruehrt.invoke(tastaturHilfe, e);', '', 'Paket: jede Berührung'],
  ['Berührungen kommen nicht mehr bei der Seite an', 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/MainActivity.java', 'return super.dispatchTouchEvent(e);', 'return true;', 'Paket: jede Berührung'],
];
const quelle = join(process.cwd(), 'www'); let gefangen = 0, durch = 0, tot = 0;
const einer = async ([name, datei, alt, neu, lage, zeile]) => {
  const kopie = await mkdtemp(join(tmpdir(), 'gp-leiste-'));
  try {
    await cp(quelle, kopie, { recursive: true }); const d = join(kopie, datei), text = await readFile(d, 'utf8');
    if (!text.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name); return; } await writeFile(d, text.replace(alt, () => neu));
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/native/test-handyleiste.mjs'], { env: { ...process.env, PB_WEB_ROOT: kopie, NUR: lage }, timeout: 170000, maxBuffer: 1 << 25 }, (e, so, se) => r(so + se)));
    if (aus.split('\n').some((z) => z.startsWith('✗ ROT') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 4).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
};
for (const [name, datei, alt, neu, zeile] of PAKET) {
  if (process.env.NUR_FALL && !process.env.NUR_FALL.split('|').some((x) => name.includes(x))) continue;
  const k = await mkdtemp(join(tmpdir(), 'gp-paket-'));
  try {
    for (const d of ['www/index.html', 'index.html', ...PAKET.map((x) => x[1])]) { await mkdir(join(k, d, '..'), { recursive: true }); await cp(d, join(k, d)); }
    const t = await readFile(join(k, datei), 'utf8'); if (!t.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name); continue; } await writeFile(join(k, datei), t.replace(alt, () => neu));
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/native/test-handyleiste.mjs'], { env: { ...process.env, PB_ROOT: k, PB_WEB_ROOT: join(k, 'www'), NUR: 'Paket' }, timeout: 60000 }, (e, so, se) => r(so + se)));
    if (aus.split('\n').some((z) => z.startsWith('✗ ROT') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.slice(0, 400)); }
  } finally { await rm(k, { recursive: true, force: true }); }
}
const offen = FAELLE.filter(([n]) => !process.env.NUR_FALL || process.env.NUR_FALL.split('|').some((x) => n.includes(x)));
await Promise.all([0, 1, 2].map(async () => { for (let f; (f = offen.shift());) await einer(f); }));
console.log(`Gegenprobe Leisten des Geräts: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
process.exit(durch || tot ? 1 : 0);
