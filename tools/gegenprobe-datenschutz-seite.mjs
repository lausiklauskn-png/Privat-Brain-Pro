// Gegenprobe zu tools/test-datenschutz-seite.mjs: je Fall eine Wegwerf-Kopie der gelesenen Dateien mit einem Fehler; die genannte Zeile muss rot werden.
// NUR_FALL=… nimmt einzelne Fälle.
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const gesperrt = (await readFile('impressum.html', 'utf8')).includes('in dieser App gesperrt');
const [RICHTER_ALT, RICHTER_NEU] = gesperrt ? ['ist in dieser App gesperrt', 'ist ab Werk aus'] : ['Der KI-Richter verdeckt nichts.', 'Der KI-Richter ist aus.'];
const FAELLE = [
  ['Neues Relais fehlt im Impressum', 'apps/kimboard/index.html', 'const VORGEWAEHLT = 6;', 'const VORGEWAEHLT = 7;', 'genau die Relais, die sich'],
  ['Ein Relais aus dem Impressum gefallen', 'impressum.html', '<code>nos.lol</code>, ', '', 'genau die Relais, die sich'],
  ['IP-Adresse verschwiegen', 'impressum.html', 'Alle sechs sehen die IP-Adresse deines Geräts und dass', 'Alle sechs sehen, dass', 'fremde Relais sind als fremd'],
  ['Eigenes Relais wird fremd', 'apps/kimboard/index.html', "EIGENE_RELAIS = ['wss://relay.family-projekt.de', 'wss://relay.pwa-toolpoint.de']", "EIGENE_RELAIS = ['wss://relay.family-projekt.de']", 'fremde Relais sind als fremd'],
  ['Zettel gehen an alle', 'apps/kimboard/index.html', 'nurHeim: true };', 'nurHeim: false };', 'geschrieben wird voreingestellt nur'],
  ['Webseite bekommt eine andere Fassung', '.github/workflows/pages.yml', 'npm run build:web', 'true', 'demselben Bau'],
  ['Altes Pinnwand-Fenster wird mitgeliefert', 'tools/native/prepare-web.mjs', "html = html.replace(legacyPin, '');", '', 'demselben Bau'],
  ['Antwort schickt den Text mit', 'modules/23_rendezvous.js', 'var r = { label: String(h.label || ""), score:', 'var r = { label: String(h.label || ""), text: h.text, score:', 'Die Antwort enthält nur'],
  ['Öffentlich verschwiegen', 'impressum.html', 'Öffentlich antwortet die App nie aus deinen Unterlagen.', 'Die App antwortet.', 'öffentlich nie aus Unterlagen'],
  ['Pinnwand verbindet sich beim Öffnen', 'tools/native/prepare-web.mjs', 'if (!window.PBToolNetz.an) { setDot', 'if (false) { setDot', 'keine Verbindung beim Öffnen'],
  ['Klebstoff antwortet überall', 'modules/rendezvous-init.js', 'if (vorher.network !== "eigen") return [];', '', 'öffentlich nie aus Unterlagen'],
  ['Betreffzeilen verschwiegen', 'impressum.html', 'Dateinamen und Betreffzeilen von Mails', 'Treffer', 'Dateinamen und Betreffzeilen'],
  ['Unverschlüsselt verschwiegen', 'impressum.html', 'Im öffentlichen Raum ist das alles unverschlüsselt', 'Der Raum ist offen', 'im öffentlichen Raum unverschlüsselt'],
  ['Anschrift weicht ab', 'impressum.html', '21077 Hamburg', '21078 Hamburg', 'wortgleich zur Pinnwand'],
  ['Speicherdauer als Tatsache', 'impressum.html', 'Vorgesehen ist eine Löschung nach höchstens 7 Tagen.', 'Das Relais speichert höchstens 7 Tage.', 'nur als vorgesehen'],
  ['Dienst verschwiegen', 'impressum.html', 'Hugging Face, jsDelivr und unpkg', 'Andere', 'was der Code anspricht'],
  ['Analyse-Dienst eingebaut', 'index.html', '</head>', '<script src="https://www.google-analytics.com/x.js"></script></head>', 'Kein Analyse- oder Hosting-Dienst'],
  ['Foto-Knopf verschwiegen', 'impressum.html', 'geht zum Lesen unverdeckt an', 'wird gelesen von', 'Foto-Knopf in Pinnwand'],
  ['KI zu einer Datei ohne Maske', 'index.html', 'await PBClaude.verdecken([q,t.text])', '{texte:[q,t.text]}', 'läuft durch die Maske'],
  ['Seite sagt das Gegenteil zum KI-Richter', 'impressum.html', RICHTER_ALT, RICHTER_NEU, 'KI-Richter: die Seite sagt'],
  ['Spracheingabe verschwiegen', 'impressum.html', 'Internet an ihren Anbieter schicken', 'Gerät lesen', 'Spracheingabe'],
  ...(gesperrt ? [['Sperre des KI-Richters fällt heraus', 'index.html', 'assets/richter-sperre.js', 'assets/weg.js', 'KI-Richter: die Seite sagt']]
    : [['Ein Anbieter des KI-Richters fehlt', 'impressum.html', 'OpenAI, ', '', 'offen sind alle Anbieter']]),
  ...((await readFile('impressum.html', 'utf8')).includes('bleiben dort oft lesbar') ? [['Lesbare Nummern verschwiegen', 'impressum.html', ', und Telefonnummern ohne Ländervorwahl bleiben dort oft lesbar', '', 'Ältere Antworthilfe']] : []),
];
let gefangen = 0, durch = 0, tot = 0;
for (const [name, datei, alt, neu, zeile] of FAELLE) {
  if (process.env.NUR_FALL && !name.includes(process.env.NUR_FALL)) continue;
  const k = await mkdtemp(join(tmpdir(), 'gp-daten-'));
  try {
    for (const d of ['assets', 'modules', 'apps', 'native', 'index.html', 'impressum.html', 'tools/native', 'windows/tools', '.github/workflows']) await cp(d, join(k, d), { recursive: true });
    const t = await readFile(join(k, datei), 'utf8'); if (!t.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name); continue; }
    await writeFile(join(k, datei), t.replace(alt, () => neu));
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/test-datenschutz-seite.mjs'], { env: { ...process.env, PB_ROOT: k }, timeout: 120000 }, (e, so, se) => r(so + se)));
    if (aus.split('\n').some((z) => z.startsWith('✗ ROT') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 4).join('\n')); }
  } finally { await rm(k, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Datenschutz-Seite: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`); process.exit(durch || tot ? 1 : 0);
