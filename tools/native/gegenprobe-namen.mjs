// Gegenprobe zu test-namen.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff; die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-namen.mjs   (braucht ein gebautes www/; NUR_FALL='a|b' für einzelne Fälle)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const I = 'index.html', K = 'native-categories.js', P = 'native-check.js', N = 'native-navigation.js', V = 'native-pro-verbund.js';
const karte = '${catIcon(r.category)} ${escapeHtml(anzeigeName(r))}', alt = '${catIcon(r.category)} ${escapeHtml(r.name)}';
const FAELLE = [
  { name: 'Suche zeigt den Dateinamen (alter Stand)', datei: I, alt: karte + '${origin}</div>${dateiNameHtml(r)}', neu: alt + '${origin}</div>', zeile: 'Suche: Titel' },
  { name: 'Suche ohne den Dateinamen darunter', datei: I, alt: '${origin}</div>${dateiNameHtml(r)}', neu: '${origin}</div>', zeile: 'Suche: Titel' },
  { name: 'Name-Suche kennt den Titel nicht', datei: I, alt: 'const hay=fold(r.name+" "+(r.titel||""));', neu: 'const hay=fold(r.name);', zeile: 'Suche nach dem Namen' },
  { name: 'Frage-Suche kennt den Titel nicht', datei: 'assets/such-frage.js', alt: 'return fold([r.titel, r.name, r.path,', neu: 'return fold([r.name, r.path,', zeile: 'Die Frage-Suche' },
  { name: 'Gruppe zeigt den Dateinamen', datei: I, alt: karte + '</div>${dateiNameHtml(r)}', neu: alt + '</div>', zeile: 'Gruppe:' },
  { name: 'Doppelte zeigen den Dateinamen', datei: I, alt: '<div class="h"><div class="fname">' + karte + '\n', neu: '<div class="h"><div class="fname">' + alt + '\n', zeile: 'Doppelte:' },
  { name: 'Dateiliste ohne Titel', datei: 'assets/arbeitstisch.js', alt: 'r.titel || fallback || anzeigeName(r)', neu: 'fallback || r.name', zeile: 'Dateiliste:' },
  { name: 'Themen-Karte zeigt den Dateinamen (Befund am Gerät)', datei: K, alt: "el('span', 'topic-file-name', anzeigeName(r))", neu: "el('span', 'topic-file-name', r.name)", zeile: 'Themen-Karte' },
  { name: 'Kategorien-Baum zeigt den Dateinamen', datei: 'pb-arrange.js', alt: "make('span', '', nameVon(r))", neu: "make('span', '', r.name)", zeile: 'Kategorien-Baum' },
  { name: 'KI-Fenster nennt den Dateinamen', datei: I, alt: 'KI zu „${escapeHtml(anzeigeName(r))}“', neu: 'KI zu „${escapeHtml(r.name)}“', zeile: 'KI zu einer Datei' },
  { name: 'Bildansicht nennt den Dateinamen', datei: I, alt: 'cap.textContent = anzeigeName(r)', neu: 'cap.textContent = r.name', zeile: 'Bildansicht' },
  { name: 'Prüfstand nennt den Dateinamen', datei: P, alt: "'⚠ ' + anzeigeName(rec) + ' — '", neu: "'⚠ ' + rec.name + ' — '", zeile: 'Prüfstand' },
  { name: 'Prüfbericht nennt den Dateinamen', datei: P, alt: 'show(anzeigeName(rec), rec.pruefung,', neu: 'show(rec.name, rec.pruefung,', zeile: 'Prüfbericht' },
  { name: '„Gerade hinzugefügt“ nennt den Dateinamen', datei: I, alt: 'el("button","ra-name",anzeigeName(rec)||e.name)', neu: 'el("button","ra-name",e.name)', zeile: '„Gerade' },
  { name: 'Dateiansicht nennt den Dateinamen', datei: N, alt: "active?.titel||active?.name||''", neu: "active?.name||''", zeile: 'Dateiansicht' },
  { name: 'Teilen mit dem alten Namen', datei: N, alt: 'if(entry.teilen){', neu: 'if(false){', zeile: 'Teilen schlägt' },
  { name: '„An Pro-App“ nennt den Dateinamen', datei: V, alt: '(entry.titel||entry.name)', neu: 'entry.name', zeile: '„An Pro-App“' },
  { name: 'Weitergeben mit dem alten Namen', datei: V, alt: "if(entry.teilen&&!/\\.eml$/i.test(file.name))", neu: 'if(false)', zeile: 'Weitergegeben' },
  { name: 'Verzeichnis mit dem alten Namen', datei: 'native-tresorordner.js', alt: "window.teilName?.(r)", neu: "''", zeile: 'Das Inhaltsverzeichnis' },
  { name: 'Name kann die Endung wechseln', datei: I, alt: 'return s ? s.slice(0,120).trim()+endung : name;', neu: 'return s || name;', zeile: 'Der vorgeschlagene' },
  { name: 'Copilot nennt den Dateinamen', datei: 'assets/claude-direkt.js', alt: "kurz(zeigeName(x.r), 48)", neu: "kurz(titelVon(x.r), 48)", zeile: 'Copilot' },
  { name: '„gefunden über“ nennt den Dateinamen (alter Stand)', datei: I, alt: 'viaName: bvia && anzeigeName(bvia)', neu: 'viaName: bvia && bvia.name', zeile: '„gefunden über“' },
  { name: 'Vorlesetext nennt den Dateinamen (alter Stand)', datei: N, alt: 'img.alt=active.titel||active.name;', neu: 'img.alt=active.name;', zeile: 'Der Vorlesetext' },
];
const quelle = join(process.cwd(), 'www'), nur = process.env.NUR_FALL?.split('|');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (nur && !nur.some((n) => f.name.includes(n))) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-namen-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8'), neu = text.replace(f.alt, () => f.neu);
    if (neu === text) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, neu);
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-namen.mjs'], { env: { ...process.env, GEGEN: '1', PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    if (aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile))) { gefangen++; console.log('GEFANGEN     ' + f.name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Namen: ${gefangen} gefangen, ${durch} durchgerutscht, ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
