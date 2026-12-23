// Gegenprobe zu e2e-datenschutz-hinweise.mjs: je Fall ein Eingriff in einer Wegwerf-Kopie; die genannte Zeile muss ROT werden.
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
const FAELLE = [
  ['Hinweis auch ohne Schlüssel', 'index.html', '(mitSchluessel && !AI.key)', 'false', 'der Hinweis steht schon bei der Wahl'],
  ['Kein Hinweis beim Hinzufügen', 'index.html', 'import:satz(an,"import")', 'import:""', 'Browser, Mistral mit Schlüssel'],
  ['Google heißt Mistral', 'index.html', 'google:"Google"}[AI.provider]', 'google:"Mistral"}[AI.provider]', 'Browser, Google mit Schlüssel'],
  ['App behauptet, Scans gingen hinaus', 'index.html', 'if(!window.PBOCR) return {ziel, was:"scans"};', 'return {ziel, was:"scans"};', 'App ohne „Bessere Beschreibung“'],
  ['App schweigt zur Bildbeschreibung', 'index.html', '? {ziel, was:"fotos"} : null;', '? null : null;', 'App mit „Bessere Beschreibung“'],
  ['Neu beschreiben ohne Hinweis', 'index.html', 'satz(an,"knopf")', '""', 'Unter „Neu beschreiben“'],
  ['Schalter meldet sich nicht', 'index.html', 'localStorage.removeItem("cb_ai_key"); }\n  kiOffenZeigen();', 'localStorage.removeItem("cb_ai_key"); }', 'Browser, Mistral mit Schlüssel'],
  ['Neues Relais fehlt im Impressum', 'apps/kimboard/index.html', 'const VORGEWAEHLT = 6;', 'const VORGEWAEHLT = 7;', 'genau die Relais, die sich'],
  ['Ein Relais aus dem Impressum gefallen', 'impressum.html', '<code>nos.lol</code>, ', '', 'genau die Relais, die sich'],
  ['IP-Adresse verschwiegen', 'impressum.html', 'Alle sechs sehen die IP-Adresse deines Geräts und dass', 'Alle sechs sehen, dass', 'fremde Relais sind als fremd'],
  ['Eigenes Relais wird fremd', 'apps/kimboard/index.html', "EIGENE_RELAIS = ['wss://relay.family-projekt.de', 'wss://relay.pwa-toolpoint.de']", "EIGENE_RELAIS = ['wss://relay.family-projekt.de']", 'fremde Relais sind als fremd'],
  ['Zettel gehen an alle', 'apps/kimboard/index.html', 'nurHeim: true };', 'nurHeim: false };', 'geschrieben wird voreingestellt nur'],
  ['Webseite bekommt eine andere Fassung', '.github/workflows/pages.yml', 'npm run build:web', 'true', 'demselben Bau'],
  ['Altes Pinnwand-Fenster wird mitgeliefert', 'tools/native/prepare-web.mjs', "html = html.replace(legacyPin, '');", '', 'demselben Bau'],
  ['Antwort schickt den Text mit', 'modules/23_rendezvous.js', 'var r = { label: String(h.label || ""), score:', 'var r = { label: String(h.label || ""), text: h.text, score:', 'Die Antwort enthält nur'],
  ['Betreffzeilen verschwiegen', 'impressum.html', 'Dateinamen und Betreffzeilen von Mails', 'Treffer', 'Dateinamen und Betreffzeilen'],
  ['Unverschlüsselt verschwiegen', 'impressum.html', 'Im öffentlichen Raum ist das alles unverschlüsselt', 'Der Raum ist offen', 'im öffentlichen Raum unverschlüsselt'],
  ['Bilder verschwiegen', 'impressum.html', 'Fotos gehen unverdeckt hinaus, wenn Mistral sie beschreiben soll.', '', 'Fotos unverdeckt an Mistral'],
];
let gefangen = 0, durch = 0, tot = 0;
for (const [name, datei, alt, neu, zeile] of FAELLE) {
  if (process.env.NUR_FALL && !name.includes(process.env.NUR_FALL)) continue;
  const k = await mkdtemp(join(tmpdir(), 'gp-daten-'));
  try {
    for (const d of ['assets', 'modules', 'apps', 'sbkim', 'vendor', 'index.html', 'impressum.html', 'pb-caption.js', 'tools/native', 'windows/tools', '.github/workflows']) await cp(d, join(k, d), { recursive: true });
    const t = await readFile(join(k, datei), 'utf8'); if (!t.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name); continue; }
    await writeFile(join(k, datei), t.replace(alt, () => neu));
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/e2e-datenschutz-hinweise.mjs'], { env: { ...process.env, PB_ROOT: k }, timeout: 120000 }, (e, so, se) => r(so + se)));
    if (aus.split('\n').some((z) => z.startsWith('✗ ROT') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 4).join('\n')); }
  } finally { await rm(k, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Datenschutz-Hinweise: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`); process.exit(durch || tot ? 1 : 0);
