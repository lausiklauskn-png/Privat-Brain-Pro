// Gegenprobe zu test-richter-sperre.mjs: Wegwerf-Kopie (Quellen und www/), je Fall ein Eingriff, die genannte Zeile muss ROT werden.
// Aufruf: node tools/native/gegenprobe-richter-sperre.mjs   (gebautes www/, CB_CHROMIUM; NUR_FALL=<Teil des Namens>)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
const S = ['assets/richter-sperre.js', 'www/assets/richter-sperre.js', 'www/kimseek/index.html', 'www/kimboard/index.html'];
const FAELLE = [
  ['Sperre fehlt auf der Seite', ['index.html', 'www/index.html'], '<script src="assets/richter-sperre.js"></script>', '', 'Web-App: Modul 04 kommt ohne'],
  ['hybridMatch bleibt da', S, "'hybridMatch', ", '', 'App: Modul 04 kommt ohne'],
  ['Zeile im Mycel-Fenster bleibt sichtbar', S, '[data-pb-richter-aus],', '', 'Mycel-Fenster ist der KI-Richter ausgeblendet'],
  ['Pinnwand bietet wieder Cloud an', ['modules/pinnwand-widget.js'], 'if (window.PBRichterGesperrt) wrap', 'if (false) wrap', 'Pinnwand: keine KI im Netz wählbar'],
  ['Pinnwand ruft den Anbieter wieder auf', ['modules/pinnwand-widget.js'], 'window.PBRichterGesperrt ? [] : ', '', 'von Hand gesetzter Cloud-Anbieter'],
  ['Werkzeuge ohne Netz-Sperre', S, 'if (window.PB_TOOL_ID) {', 'if (false) {', 'kein Text geht an eine KI'],
  ['Netz-Sperre kennt Mistral-Chat nicht', S, "(/(^|\\.)mistral\\.ai$/.test(u.hostname) && !u.pathname.startsWith('/v1/ocr'))", 'false', 'kein Text geht an eine KI'],
  ['Netz-Sperre trifft auch die Texterkennung', S, " && !u.pathname.startsWith('/v1/ocr')", '', 'Texterkennung bleibt erreichbar'],
  ['„Automatisch“ bleibt sichtbar', S, '.sbkim-sw-aiauto,', '', '„⚡ Automatisch“ sind ausgeblendet'],
  ['Pinnwand-Werkzeug bietet Cloud an', S, 'o.disabled = true', 'o.disabled = false', 'nur „aus“ und die KI im Browser'],
];
let gefangen = 0, durch = 0, tot = 0;
const einer = async ([name, dateien, alt, neu, zeile]) => {
  const k = await mkdtemp(join(tmpdir(), 'gp-richter-'));
  try {
    for (const d of ['assets', 'modules', 'models', 'vendor', 'sbkim', 'www', 'index.html', 'sw.js']) await cp(d, join(k, d), { recursive: true });
    for (const d of dateien) { const t = await readFile(join(k, d), 'utf8'); if (!t.includes(alt)) { tot++; console.log('TOTER ANKER    ' + name + ' – ' + d); return; } await writeFile(join(k, d), t.replace(alt, () => neu)); }
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/native/test-richter-sperre.mjs'], { env: { ...process.env, PB_ROOT: k }, timeout: 170000, maxBuffer: 1 << 25 }, (e, so, se) => r(so + se)));
    if (aus.split('\n').some((z) => z.startsWith('✗ ROT') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 4).join('\n')); }
  } finally { await rm(k, { recursive: true, force: true }); }
};
const offen = FAELLE.filter(([n]) => !process.env.NUR_FALL || n.includes(process.env.NUR_FALL));
await Promise.all([0, 1, 2].map(async () => { for (let f; (f = offen.shift());) await einer(f); }));
console.log(`Gegenprobe KI-Richter gesperrt: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
process.exit(durch || tot ? 1 : 0);
