// Gegenprobe zu test-holen.mjs: Wegwerf-Kopie von www/, je Fall ein Eingriff; die Probe muss an der genannten Zeile ROT werden.
// Aufruf: node tools/native/gegenprobe-holen.mjs   (braucht ein gebautes www/; NUR_FALL='a|b' für einzelne Fälle)
import { cp, readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const H = 'native-holen.js', V = 'native-pro-verbund.js', I = 'index.html', A = 'native-vault.js';
const FAELLE = [
  { name: 'Bildschirm bleibt nicht wach (alter Stand)', datei: H, alt: 'if (bildschirm) void wach(true);', neu: '', zeile: 'A: beim Holen bleibt' },
  { name: 'Kein Vordergrund-Dienst (alter Stand)', datei: H, alt: 'window.ProHintergrund?.beginnen({ art,', neu: 'null && ({ art,', zeile: 'A: beim Holen bleibt' },
  { name: 'Bildschirm bleibt danach an', datei: H, alt: 'vorbei = true; if (bildschirm) void wach(false);', neu: 'vorbei = true;', zeile: 'A: danach ist' },
  { name: 'Dienst läuft weiter', datei: H, alt: 'void dienst.then((a) => a?.ende()); }', neu: '}', zeile: 'A: danach ist' },
  { name: 'Zählt vorwärts', datei: H, alt: 'const satz = () => text(gesamt - da,', neu: 'const satz = () => text(da,', zeile: 'A: die Zahl läuft' },
  { name: 'Restzeit sofort', datei: H, alt: 'da < MIN_DATEIEN || zuletzt - start < MIN_MS', neu: 'da < 0', zeile: 'A: die Restzeit' },
  { name: 'Mitteilung ohne Stand', datei: H, alt: 'aufgabe?.stand(satz(), da, gesamt);', neu: '', zeile: 'A: die Mitteilung' },
  { name: 'Abbrechen der Mitteilung wirkungslos', datei: H, alt: 'if (!vorbei) abbrechen?.();', neu: '', zeile: 'A: „Abbrechen“' },
  { name: 'Schlussmeldung nicht gemerkt', datei: H, alt: 'localStorage.setItem(FERTIG, JSON.stringify(e));', neu: '', zeile: 'A: die Schlussmeldung' },
  { name: 'Nach dem Neustart weg', datei: H, alt: 'nicht da */ } zeigen(); }', neu: 'nicht da */ } zeigen(); localStorage.removeItem(FERTIG); }', zeile: 'A: sie bleibt stehen' },
  { name: 'Schließen gilt nicht dauerhaft', datei: H, alt: 'localStorage.removeItem(FERTIG);', neu: '', zeile: 'A: „Schließen“' },
  { name: 'Wake Lock der Seite nicht freigegeben', datei: H, alt: 'await s?.release?.().catch(() => {});', neu: '', zeile: 'B: ohne Brücke' },
  { name: 'Offenes nicht genannt', datei: V, alt: 'offen:e.failed+e.rest+e.waiting', neu: 'offen:0', zeile: 'A: „Abbrechen“' },
  { name: 'Insgesamt zählt nur diesen Lauf', datei: V, alt: 'insgesamt:alle.length', neu: 'insgesamt:e.imported', zeile: 'A: insgesamt' },
  { name: 'Byte-gleiche verschwiegen', datei: V, alt: 'doppelt:alle.length-', neu: 'doppelt:0*', zeile: 'A: byte-gleiche' },
  { name: 'Formularmails fallen zusammen (alter Stand)', datei: I, alt: 'if(await addMailEntry(msgs[i], source, dateiHash)) added++;', neu: 'if(await addMailEntry(msgs[i], source)) added++;', zeile: 'C: drei verschiedene' },
  { name: 'Eintrag findet sein Original nicht', datei: I, alt: 'if(rec.mailDatei===hash && messages.length===1)', neu: 'if(false)', zeile: 'C: jeder Eintrag öffnet' },
  { name: 'Abschrift derselben Mail doppelt', datei: I, alt: 'return id && id===msg.messageId ? key : dateiHash;', neu: 'return dateiHash;', zeile: 'C: dieselbe Mail in zwei' },
  { name: 'Alte Einträge ohne Prüfsumme übersehen', datei: I, alt: '"":da.localSource?.originalHash);', neu: '"":"");', zeile: 'C: neben Einträgen' },
  { name: 'Postfach-Mail doppelt', datei: I, alt: 'if(!andere || andere===dateiHash) return key;', neu: 'if(andere===dateiHash) return key;', zeile: 'C: die .eml einer Mail' },
  { name: 'Liest schon beim Holen (alter Stand)', datei: I, alt: 'const spaeter = !!(window.PBSammelt', neu: 'const spaeter = false && !!(window.PBSammelt', zeile: 'D: beim Holen wird nur abgelegt' },
  { name: 'Prüft schon beim Holen (alter Stand)', datei: 'native-check.js', alt: '&& !rec.pruefung && !rec.nachlesen)', neu: '&& !rec.pruefung)', zeile: 'D: beim Holen wird nur abgelegt' },
  { name: 'Zeile wechselt auf die Texterkennung (alter Stand)', datei: 'native-activity.js', alt: 'alle.filter(j => j.vorrang).at(-1) || alle.at(-1)', neu: 'alle.at(-1)', zeile: 'D: die feste Zeile' },
  { name: 'Zweite Zeile der Texterkennung kommt dazu (alter Stand)', datei: 'native-activity.js', alt: "rowNeben.hidden = !fest;", neu: "rowNeben.hidden = !klein;", zeile: 'D: die feste Zeile' },
  { name: 'Lesen lässt sich nicht anhalten', datei: 'native-nachlesen.js', alt: 'halt = angehalten = true;', neu: '', zeile: 'D: „Lesen anhalten“' },
  { name: 'Nach dem Neustart geht es nicht weiter', datei: 'native-nachlesen.js', alt: 'if (offen().length && !angehalten) void lesen();', neu: '', zeile: 'D: nach einem Neustart' },
  { name: 'Weiterlesen startet gegen das Anhalten an', datei: 'native-nachlesen.js', alt: 'if (offen().length && !angehalten) void', neu: 'if (offen().length) void', zeile: 'D: wer gleich' },
  { name: 'Marke bleibt gespeichert', datei: 'native-nachlesen.js', alt: 'delete rec.nachlesen; await idbPutDa(rec);', neu: 'delete rec.nachlesen;', zeile: 'D: danach trägt' },
  { name: 'Ohne Text verschwiegen', datei: 'native-nachlesen.js', alt: 'e.ohneText++;', neu: ';', zeile: 'D: was ohne lesbaren' },
  { name: 'Briefe der Akte noch einmal durch den Stapel (alter Stand)', datei: V, alt: "||['familienakte','private-akte'].includes(m.quelle)", neu: '', zeile: 'D: Briefe aus der Familienakte' },
  { name: 'Alte Scans ohne Text bleiben liegen', datei: 'native-nachlesen.js', alt: 'await altesVormerken().catch(() => {});', neu: '', zeile: 'D: Scans aus dem Tresor' },
  { name: 'Alles Alte bei jedem Start noch einmal', datei: 'native-nachlesen.js', alt: "localStorage.setItem(ALT, '1');", neu: '', zeile: 'D: das geschieht nur einmal' },
  { name: 'Abgelegte Stapel bleiben bereit zum Prüfen (alter Stand)', datei: 'native-stapel.js', alt: 'return kandidaten.filter((s) => da.has(s.key));', neu: 'return [];', zeile: 'D: Stapel, deren Brief' },
  { name: 'Auch selbst gewählte Stapel gelten als abgelegt', datei: 'native-stapel.js', alt: "s.quelle !== 'tipp' && s.status", neu: 's.status', zeile: 'D: Stapel, deren Brief' },
  { name: 'Kein Versuchszähler', datei: 'native-nachlesen.js', alt: 'if (versuch <= VERSUCHE)', neu: 'if (true)', zeile: 'D: nach zwei' },
  { name: 'Schon übernommene Briefe werden nicht nachbenannt', datei: V, alt: 'if(K.anwenden(r,v,true)||text)', neu: 'if(false)', zeile: 'E: alle tragen' },
  { name: 'Nachbenennen überschreibt die eigene Wahl', datei: 'assets/organizer-eingang.js', alt: 'if (!rec.titelVonHand && v.titel', neu: 'if (v.titel', zeile: 'E: von Hand Benanntes' },
  { name: 'Halb übernommener Brief ohne Titel', datei: I, alt: 'if(OE.anwenden(ex, vor, true) || t) await idbPut', neu: 'if(false) await idbPut', zeile: 'E: alle tragen' },
  { name: 'Namen erst am Ende (Reihenfolge)', datei: V, alt: ' // 2. Der Index kam später', neu: ' if(0)// 2. Der Index kam später', zeile: 'E: die schon geholten' },
  { name: 'Verzeichnis zählt als Brief', datei: V, alt: 'Number.isInteger(x.briefe)?x.briefe:x.anzahl', neu: 'x.anzahl', zeile: 'E: „9 Briefe gefunden“' },
  { name: 'Kein Satz zu Briefen ohne Namen', datei: V, alt: 'if(ohneName){', neu: 'if(false){', zeile: 'E: solange geholte' },
  { name: 'Kein Ersatz aus dem Text', datei: 'native-nachlesen.js', alt: "if (t) { r.titel = t;", neu: "if (false) { r.titel = t;", zeile: 'E: ohne Angaben' },
  { name: 'Ersatz auch für eigene Dateien', datei: 'native-nachlesen.js', alt: 'if (ausTresor.has(r.hash)) { const t', neu: 'if (true) { const t', zeile: 'E: steht dort nichts Klares' },
  { name: 'Ersatz auch ohne Art', datei: 'assets/organizer-eingang.js', alt: "leer(rec.kern?.art) || leer(rec.kern?.absender)) return '';", neu: "false) return '';", zeile: 'E: steht dort nichts Klares' },
  { name: 'Ersatz schlägt spätere Angaben', datei: 'assets/organizer-eingang.js', alt: 'if (rec.titel === rec.titelAus) delete rec.titel;', neu: '', zeile: 'E: spätere Angaben' },
  { name: 'Themen-Karte mit altem Namen (Abnahmefall)', datei: 'native-categories.js', alt: "el('span', 'topic-file-name', anzeigeName(r))", neu: "el('span', 'topic-file-name', r.name)", zeile: 'E: „Brief n von' },
  { name: 'USB-Platte heißt SD-Karte (alter Stand)', datei: A, alt: "(state.location !== 'device' && state.datentraeger) || ", neu: '', zeile: 'A: der Datenträger heißt' },
  { name: 'Auswahl nennt SD-Karte (alter Stand)', datei: A, alt: "(v.label || t('sdcard'))", neu: "t('sdcard') + ' – ' + v.label", zeile: 'A: auch in der Auswahl' },
];
const quelle = join(process.cwd(), 'www'), nur = process.env.NUR_FALL?.split('|');
let gefangen = 0, durch = 0, tot = 0;
for (const f of FAELLE) {
  if (nur && !nur.some((n) => f.name.includes(n))) continue;
  const kopie = await mkdtemp(join(tmpdir(), 'gp-holen-'));
  try {
    await cp(quelle, kopie, { recursive: true });
    const datei = join(kopie, f.datei), text = await readFile(datei, 'utf8'), neu = text.replace(f.alt, () => f.neu);
    if (neu === text) { console.log('TOTER ANKER  ' + f.name); tot++; continue; }
    await writeFile(datei, neu);
    let aus = '';
    try { aus = execFileSync(process.execPath, ['tools/native/test-holen.mjs'], { env: { ...process.env, GEGEN: '1', TEIL: f.zeile[0], PB_WEB_ROOT: kopie }, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (e) { aus = String(e.stdout || '') + String(e.stderr || ''); }
    if (aus.split('\n').some((z) => z.startsWith('ROT ' + f.zeile))) { gefangen++; console.log('GEFANGEN     ' + f.name); }
    else { durch++; console.log('DURCHGERUTSCHT ' + f.name + '\n' + aus.split('\n').filter((z) => z.startsWith('ROT') || /Error/.test(z)).join('\n')); }
  } finally { await rm(kopie, { recursive: true, force: true }); }
}
console.log(`Gegenprobe Holen: ${gefangen} gefangen, ${durch} durchgerutscht, ${tot} tote Anker`);
if (durch || tot) process.exitCode = 1;
