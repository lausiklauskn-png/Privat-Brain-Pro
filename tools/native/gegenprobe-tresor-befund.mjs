// Gegenprobe zum halben Stand im Pro-Tresor: Seite (test-tresor-befund.mjs) und Java (EngineTests tresor-befund, einzelne Klassen neu übersetzt
// und vor den Klassenpfad gestellt; braucht vorher node windows/engine/test.mjs). NUR_FALL='a|b' für einzelne, drei Fälle zugleich.
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { dirname, join, resolve } from 'node:path'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
const lauf = promisify(execFile), J = 'native-tresor-befund.js', P = 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/', V = 'native-pro-verbund.js';
const FAELLE = [
  { name: '„Nichts Neues“ trotz halbem Verzeichnis (alter Stand)', www: V, alt: '(e.unlesbar?zusatz(e):[', neu: '(false?zusatz(e):[', zeile: 'B: halbes Verzeichnis' },
  { name: 'Anderer Tresor leer: „Nichts Neues“ (alter Stand)', www: V, alt: 'unlesbar=halbesVerzeichnis(x,x.kennung);', neu: 'unlesbar=false;', zeile: 'B: halbes Verzeichnis' },
  { name: 'Verwaiste Briefe nicht genannt', www: V, alt: 'e.verwaist&&et(', neu: 'false&&et(', zeile: 'B: geht es nur um den anderen' },
  { name: 'Suchknopf sucht im falschen Tresor (alter Stand)', www: J, alt: 'else if (!schonOffen)', neu: 'else if (false)', zeile: 'B: geht es nur um den anderen' },
  { name: 'Java: eigener Eingang nicht durchsucht (alter Stand)', java: P + 'ProVerbund.java', alt: 'if(!Boolean.TRUE.equals(m.get("quittiert")))items.put', neu: 'if(false)items.put', text: 'found in the own inbox' },
  { name: 'Java: Suche im anderen Tresor verboten (alter Stand)', java: P + 'ProVerbund.java', alt: '"quittieren","ohneEintrag")', neu: '"quittieren")', text: 'TRESOR_UEBERGABE_VERTRAG' },
  { name: 'Antworten nicht zentral gemeldet', www: J, alt: 'p.then(melden) : p', neu: 'p : p', zeile: 'B: der Hinweis erscheint' },
  { name: 'Fenster bei jeder Antwort wieder', www: J, alt: ' && !gesehen().includes(schluessel(h))', neu: '', zeile: 'B: auch nach einem Neustart' },
  { name: 'Neues landet im geschlossenen Fenster (alter Stand)', www: J, alt: "if (alt?.open) return alt; alt?.dispatchEvent(new Event('close'));", neu: 'if (alt) return alt;', zeile: 'B: ein Hinweis genau beim Schließen' },
  { name: 'Fehlender Fach-Schlüssel nur als Code', www: J, alt: 'W[c] ? t(c) :', neu: 'false ? t(c) :', zeile: 'B: fehlt der Schlüssel' },
  { name: 'Eigene App soll sich selbst aktualisieren', www: J, alt: ' && !h.beiseite && h.schreiber !== EIGEN', neu: '', zeile: 'B: danach sagt' },
  { name: 'Anderer Tresor ohne Ort', www: J, alt: "(h.anderer ? t('andererOrt', { ort: h.ort || '' }) : '')", neu: "''", zeile: 'B: ist der andere Tresor' },
  { name: 'Schlussmeldung verschweigt, dass etwas fehlen kann', www: V, alt: "e.unlesbar&&et('unlesbar')", neu: "''", zeile: 'B: der Brief davor' },
  { name: 'Fremdes lässt sich senden', www: J, alt: 'if (m.lesbar !== false && auftrag)', neu: 'if (m.lesbar !== false)', zeile: 'B: „Dateien ohne Eintrag“' },
  { name: 'Windows-Brücke meldet nicht', datei: 'windows/bridge/capacitor-tauri.js', alt: 'window.PBTresorBefund?.melden(result);', neu: ';', zeile: 'C: unter Windows' },
  { name: 'Halber Passwort-Platz nicht genannt (Fenster)', datei: 'windows/dialog/dialog.js', alt: "(value.halberPlatz?' '+s[1]:'')", neu: "''", zeile: 'D: falsches' },
  { name: 'Mail-Zugang neben dem Thread', datei: P + 'ProTresorordner.java', alt: 'return TresorFaden.lauf(() -> mitHinweisen(mailAblegenDort(eml, name, datum, auszug, vault)));', neu: 'return mitHinweisen(mailAblegenDort(eml, name, datum, auszug, vault));', zeile: 'A: jeder Zugang' },
  { name: 'Antwort ohne Hinweise (Android)', datei: P + 'ProTresorordner.java', alt: 'mitHinweisen(fachLesenDort(slug))', neu: 'fachLesenDort(slug)', zeile: 'A: jede Antwort' },
  { name: 'Gemerkter Schlüssel heilt nicht (Android)', datei: P + 'ProTresorordner.java', alt: 'TresorFaden.geoeffnet(TresorOrdner.mitHauptschluessel(a, TresorEinzug.APP, haupt))', neu: 'TresorOrdner.mitHauptschluessel(a, TresorEinzug.APP, haupt)', zeile: 'A: nach jedem Öffnen' },
  { name: 'Eigener Thread je Activity (alter Stand)', datei: P + 'ProVaultPlugin.java', alt: 'TresorFaden.DIENST.execute(task);', neu: 'reader.execute(task);', zeile: 'A: Einrichten, Umzug' },
  { name: 'Java ohne alleHinweise', java: P + 'TresorFaden.java', alt: 'return antwort.put("tresorHinweise", alle);', neu: 'return antwort;', text: 'A cut-off table of contents falls back' },
  { name: 'Java ohne heilenErlauben (alter Stand)', java: P + 'TresorFaden.java', alt: 't.heilenErlauben(); return t;', neu: 'return t;', text: 'TRESOR_BESCHAEDIGT' },
  { name: 'Windows: gemerkter Schlüssel heilt nicht', java: 'windows/engine/src/DesktopProTresor.java', alt: 'open=TresorFaden.geoeffnet(TresorOrdner.mitHauptschluessel(storage,TresorEinzug.APP,key));', neu: 'open=TresorOrdner.mitHauptschluessel(storage,TresorEinzug.APP,key);', text: 'TRESOR_BESCHAEDIGT' },
  { name: 'Windows: anderer Tresor heilt nicht', java: 'windows/engine/src/DesktopProTresor.java', alt: 'TresorFaden.geoeffnet(TresorOrdner.oeffnen(f.ablage,TresorEinzug.APP,password))', neu: 'TresorOrdner.oeffnen(f.ablage,TresorEinzug.APP,password)', text: 'TRESOR_BESCHAEDIGT' },
  { name: 'Windows: falsches Passwort bricht ab (alter Stand)', java: 'windows/engine/src/DesktopProTresor.java', alt: 'catch(TresorOrdner.PasswortFalsch wrong){question=again(question,wrong);}\n            }\n        }\n        return', neu: 'catch(TresorOrdner.PasswortFalsch wrong){throw wrong;}\n            }\n        }\n        return', text: 'TRESOR_PASSWORT_FALSCH' },
  { name: 'Mail-Kopie legt dem eigenen Fach einen neuen Schlüssel an', java: 'windows/engine/src/DesktopProTresor.java', bestand: true, alt: 'TresorOrdner t=checked();if(!TresorEinzug.eingezogen(t))throw new IOException("TRESOR_FACH_FEHLT");', neu: 'TresorOrdner t=checked();', text: 'eigenes Fach nur mit .pbv' },
  { name: 'Mail-Kopie prüft „eingezogen“ nicht (Android)', datei: P + 'ProTresorordner.java', alt: 'if (!TresorEinzug.eingezogen(offen)) throw new IOException("TRESOR_FACH_FEHLT");\n        if (vault != null && !"PASST".equals(pruefung(vault.tresorId()))) throw new IOException("TRESOR_ORDNER_PASST_NICHT");\n        return MailAuf', neu: 'return MailAuf', zeile: 'A: das eigene Fach' },
  { name: 'Windows: Passwort-Fenster hält den Tresor-Thread fest', java: 'windows/engine/src/DesktopProTresor.java', alt: 'if("tresorEinziehen".equals(method))return connect(args);', neu: 'if("tresorEinziehen".equals(method))return TresorFaden.lauf(()->connect(args));', text: 'TimeoutException' },
];
const nur = process.env.NUR_FALL?.split('|'), liste = FAELLE.filter((f) => !nur || nur.some((n) => f.name.includes(n))), hier = process.cwd(); let gefangen = 0, durch = 0, tot = 0, i = 0;
async function einer(f) {
  const tmp = await mkdtemp(join(tmpdir(), 'gp-befund-'));
  try {
    const von = f.www ? join('www', f.www) : f.datei || f.java, text = await readFile(von, 'utf8'), neu = text.replace(f.alt, () => f.neu); if (neu === text) { tot++; return console.log('TOTER ANKER    ' + f.name); }
    let aus = '';
    if (f.java) {
      const klassen = join(tmp, 'k'), datei = join(tmp, f.java.split('/').pop()), cp0 = resolve('windows/engine/build/classes'), jars = resolve('windows/engine/build/lib') + '/*'; if (!existsSync(cp0)) throw Error('Erst node windows/engine/test.mjs');
      await mkdir(klassen); await writeFile(datei, neu); await lauf('javac', ['-nowarn', '-encoding', 'UTF-8', '-cp', cp0 + ':' + jars, '-d', klassen, datei]);
      try { const r = await lauf('java', ['-cp', [klassen, cp0, jars].join(':'), 'de.familyprojekt.privatebrain.pro.' + (f.bestand ? 'BestandTest' : 'EngineTests'), hier, ...(f.bestand ? ['lesen', 'windows/engine/tests/bestand-1.0.81.zip'] : ['tresor-befund'])], { timeout: 90000 }); aus = 'GRÜN' + r.stdout; } catch (e) { aus = String(e.stderr || ''); }
      if (!aus.startsWith('GRÜN') && aus.includes(f.text)) { gefangen++; return console.log('GEFANGEN       ' + f.name); }
    } else {
      const env = { ...process.env, BILDER: '' };
      if (f.www) { await cp('www', join(tmp, 'www'), { recursive: true }); await writeFile(join(tmp, 'www', f.www), neu); env.WWW = join(tmp, 'www'); }
      else { for (const p of [P, 'android/app/src/main/java/de/familyprojekt/hintergrund', 'windows/engine/src', 'windows/bridge', 'windows/dialog']) await cp(p, join(tmp, 'q', p), { recursive: true }); await mkdir(dirname(join(tmp, 'q', f.datei)), { recursive: true }); await writeFile(join(tmp, 'q', f.datei), neu); env.QUELLE = join(tmp, 'q'); }
      try { aus = (await lauf('node', ['tools/native/test-tresor-befund.mjs'], { env, timeout: 90000 })).stdout; } catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
      if (aus.split('\n').some((z) => z.startsWith('✗ ' + f.zeile))) { gefangen++; return console.log('GEFANGEN       ' + f.name); }
    }
    durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => /^✗|rror|Exception/.test(z)).slice(0, 6).join('\n'));
  } finally { await rm(tmp, { recursive: true, force: true }); }
}
await Promise.all([1, 2, 3].map(async () => { while (i < liste.length) await einer(liste[i++]); }));
console.log(`Gegenprobe Tresor-Befund: ${gefangen} gefangen, ${durch} durchgerutscht, ${tot} tote Anker`); if (durch || tot) process.exitCode = 1;
