// Gegenprobe zu test-rechtliches.mjs: je Fall eine Wegwerf-Kopie (Quelle und www/) mit einem Fehler; die genannte Zeile muss rot werden. NUR_FALL=… einzeln.
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const I = ['index.html', 'www/index.html'], T = ['assets/einstellungen-themen.js', 'www/assets/einstellungen-themen.js'], R = ['assets/rechtliches.js', 'www/assets/rechtliches.js'], P = ['impressum.html', 'www/impressum.html'], C = ['assets/workspace.css', 'www/assets/workspace.css'];
const FAELLE = [
  ['Fußzeile kommt zurück', I, '</body>', '<footer>Impressum</footer></body>', 'keiner Seite steht eine Fußzeile'],
  ['Kasten steht in jedem Thema', T, "e.id === 'pbThemen' ||", "e.id === 'pbThemen' || e.id === 'pbRechtliches' ||", 'keiner Seite steht eine Fußzeile'],
  ['Thema fehlt', T, '[...THEMEN, WEITERES, RECHT]', '[...THEMEN, WEITERES]', 'ist das letzte Thema'],
  ['Roter Punkt durch den Rechtstext', T, "k !== 'recht' && ", '', 'auch mit geladenem Text kein roter Punkt'],
  ['Texte erst nach einem dritten Tipp', R, 'if (e.some((x) => x.isIntersecting)) void laden();', '', 'nach zwei Tipps stehen alle vier'],
  ['Haftungsausschluss fehlt', P, '<section data-recht="haftung">', '<section>', 'nach zwei Tipps stehen alle vier'],
  ['Lizenz gekürzt', P, 'Es gilt das Recht der Bundesrepublik Deutschland.', '', 'wortgleich zur Datei LICENSE'],
  ['Knöpfe wieder groß', C, 'padding:2px 8px;font-size:.8rem}', 'padding:2px 60px;font-size:.8rem}', 'platzsparend'],
  ['Versionszeile wieder darüber', ['www/index.html'], '    <div class="note" id="pbRechtliches">', '    <p class="native-status"></p><div class="note" id="pbRechtliches">', 'platzsparend'],
  ['Ohne Netzantwort bleibt der Kasten leer', R, 'ziel.replaceChildren(a);', '', 'bleibt der Verweis auf die Seite'],
  ['Englisch ohne Hinweis', R, 'hinweis.textContent = NUR_DEUTSCH[l()];', '', 'Englisch: Knöpfe'],
  ['Skript nicht im Vorrat', ['sw.js'], '  "./assets/rechtliches.js",\n', '', 'liegen im Vorrat'],
];
let gefangen = 0, durch = 0, tot = 0;
const einer = async ([name, dateien, alt, neu, zeile]) => {
  const k = await mkdtemp(join(tmpdir(), 'gp-recht-'));
  try {
    for (const d of ['assets', 'modules', 'models', 'vendor', 'sbkim', 'www', 'index.html', 'impressum.html', 'sw.js', 'LICENSE', 'pb-caption.js']) await cp(d, join(k, d), { recursive: true });
    for (const d of dateien) { const t = await readFile(join(k, d), 'utf8'), i = t.lastIndexOf(alt); if (i < 0) { tot++; console.log('TOTER ANKER    ' + name + ' – ' + d); return; } await writeFile(join(k, d), t.slice(0, i) + neu + t.slice(i + alt.length)); }
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/native/test-rechtliches.mjs'], { env: { ...process.env, BILDER: '', PB_ROOT: k }, timeout: 300000, maxBuffer: 1 << 25 }, (e, so, se) => r(so + se)));
    if (aus.split('\n').some((z) => z.startsWith('✗ ROT') && z.includes(zeile))) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + '\n' + aus.split('\n').filter((z) => /ROT|Error/.test(z)).slice(0, 4).join('\n')); }
  } finally { await rm(k, { recursive: true, force: true }); }
};
const offen = FAELLE.filter(([n]) => !process.env.NUR_FALL || n.includes(process.env.NUR_FALL));
await Promise.all([0, 1, 2].map(async () => { for (let f; (f = offen.shift());) await einer(f); }));
console.log(`Gegenprobe Rechtliches: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`); process.exit(durch || tot ? 1 : 0);
