// Gegenprobe zu test-netz-antwort.mjs: je Fall eine Kopie von www/ (harte Verweise) mit einem Fehler; genau die genannte Prüfung muss rot werden. NUR_FALL=… nimmt einzelne.
import { execFile, execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
const M23 = 'configure({ match: match(), canAnswer: darf });', K = 'modules/rendezvous-init.js', P = 'kimboard/index.html';
const FAELLE = [
  ['Such-Tool lauscht wieder beim Öffnen', 'A', 'kimseek/index.html', [['</body>', '<script>addEventListener("load",()=>setTimeout(()=>SbkimAnastomose.init().then(()=>SbkimAnastomose.listenNostr()),500))</script></body>']], 'Such-Tool öffnen: keine Verbindung'],
  ['Pinnwand verbindet sich beim Öffnen', 'A', P, [['window.PBToolNetz.bereit(() => {', 'window.PBToolNetz.an = true; setTimeout(() => {']], 'Pinnwand öffnen: keine Verbindung'],
  ['Pinnwand verbindet sich beim Zurückkommen', 'A', P, [["if (!window.PBToolNetz.an) { setDot(url, ''); return; }", '']], 'Pinnwand öffnen|Zurück in die App'],
  ['Schalter geht öffentlich an', 'B', K, [['if (lage().network !== "eigen") return { ok: false, reason: wort("oeffentlich") };', '']], 'lässt sich „Antworten“ nicht einschalten, mit Grund'],
  ['Modul 23 ohne Erlaubnis', 'B', K, [[M23, 'configure({ match: match() });']], 'Auch am Schalter vorbei'],
  ['Öffentliche Frage bekommt den Katalog', 'B', K, [['if (vorher.network !== "eigen") return [];', ''], ['var katalog = lage().network === "eigen" && ', 'var katalog = '], [' || jetzt.network !== "eigen"', '']], 'Öffentliche Frage: kein Treffer'],
  ['Modul 05 bekommt eine Erlaubnis', 'B', K, [[M23, M23 + ' window.SbkimAnastomose.configure({ canAnswer: function () { return true; } });']], 'über Modul 05: es schweigt'],
  ['Modul 05 darf im eigenen Netz', 'C', K, [[M23, M23 + ' window.SbkimAnastomose.configure({ canAnswer: darf });']], 'schweigt auch im eigenen Netz'],
  ['Andock-Assistent bekommt Titel', 'C', 'assets/siegel-inhalt.js', [['nodeType: "hybrid",', 'nodeType: "hybrid", sampleContent: function () { return CATALOG.map(function (r) { return r.snippet; }); },']], 'Der Andock-Assistent bekommt keine Inhalte'],
  ['Bestand liegt wieder in Modul 04', 'C', K, [['leeren(); erlaubnis();\n        return', 'erlaubnis(); window.SbkimMatch.setLocalCorpus(window.__CB_getCorpus);\n        return']], 'hält auch jetzt keinen Bestand'],
  ['Speicherort nicht gefragt', 'D', K, [['if (z.configured && !z.unlocked) return true; }\n      if (api && typeof api.state', '}\n      if (api && typeof api.state'], ['if (z && z.configured && !z.unlocked) return true;', '']], 'Speicherort gesperrt: keine Antwort'],
  ['Pro-Tresor nicht gefragt', 'D', K, [['if (z && z.gewaehlt && !z.offen) return true;', '']], 'Pro-Tresor gesperrt: keine Antwort'],
  ['Nach dem Suchen nicht noch einmal geprüft', 'D', K, [['return zu || !jetzt.answering || jetzt.network !== "eigen" || jetzt.queryTag !== marke ? nie() : treffer;', 'return treffer;']], 'Mitten in einer Antwort'],
  ['Offene Antwort geht hinaus', 'D', 'modules/23_rendezvous.js', [['if (net !== netzBeimStart) return;          // vor dem Verpacken', ''], ['if (net !== netzBeimStart) return;          // unmittelbar vor dem Senden', '']], 'genau beim Unterschreiben'],
];
let gefangen = 0, durch = 0, tot = 0;
for (const [name, nur, datei, tausch, zeile] of FAELLE) {
  if (process.env.NUR_FALL && !name.includes(process.env.NUR_FALL)) continue;
  const k = await mkdtemp(join(tmpdir(), 'gp-netz-')), www = join(k, 'www');
  try {
    execFileSync('cp', ['-al', resolve('www'), www]);
    const ziel = join(www, datei); let t = await readFile(ziel, 'utf8');
    if (tausch.some(([alt]) => !t.includes(alt))) { tot++; console.log('TOTER ANKER    ' + name); continue; }
    for (const [alt, neu] of tausch) t = t.replace(alt, () => neu);
    await rm(ziel); await writeFile(ziel, t);   // erst lösen, sonst träfe es das Original
    const aus = await new Promise((r) => execFile(process.execPath, ['tools/native/test-netz-antwort.mjs'], { env: { ...process.env, PB_WWW: www, NUR: nur }, timeout: 180000 }, (e, so, se) => r(e ? so + se : 'GRÜN')));
    const fehler = /AssertionError[^\n:]*: ([^\n]*)/.exec(aus)?.[1] || '';
    if (zeile.split('|').some((z) => fehler.includes(z))) { gefangen++; console.log('GEFANGEN       ' + name); } else { durch++; console.log('DURCHGERUTSCHT ' + name + ' – ' + (fehler || aus.slice(-300))); }
  } finally { await rm(k, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Netz: ${gefangen} gefangen · ${durch} durchgerutscht · ${tot} tote Anker`);
if (durch || tot || !gefangen) process.exit(1);
