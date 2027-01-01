// Gegenprobe zum Kalender-Rahmen: jede Sabotage an einer Wegwerf-Kopie muss die Probe rot machen – und zwar an der Zeile, die dafür da ist.
//   node tools/gegenprobe-kalender.mjs            (CB_CHROMIUM wie bei der Probe)
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { spawnSync } from 'node:child_process';
const PB = new URL('..', import.meta.url).pathname;
const ersetze = (datei, von, nach) => (k) => { const p = join(k, datei), s = readFileSync(p, 'utf8'); if (!s.includes(von)) throw new Error('toter Anker in ' + datei + ': ' + von.slice(0, 60)); writeFileSync(p, s.replace(von, nach)); };
const probe = ['tools/test-kalender.mjs'], pin = ['tools/kalender-rahmen-bauen.mjs', '--pruefen'], plugin = ['tools/native/geraetekalender-nachziehen.mjs', '--pruefen'];
const FAELLE = [
  { name: 'Bündel ein Zeichen anders', tun: ersetze('assets/kalender-rahmen/kalender.js', 'Offene Fristen und Aufgaben', 'Offene Fristen und Aufgabem'), lauf: pin, erwartet: /kalender\.js weicht vom Pin ab/ },
  { name: 'Bündel ein Zeichen anders (Probe im Browser)', tun: ersetze('assets/kalender-rahmen/kalender.js', 'Offene Fristen und Aufgaben', 'Offene Fristen und Aufgabem'), lauf: probe, erwartet: /ROT: Rahmen ist gepinnt/ },
  { name: 'Gestell geändert, nicht neu gebaut', tun: ersetze('kalender-rahmen/seite.tsx', 'PrivatBrainPro', 'PrivatBrainPro2'), lauf: pin, erwartet: /Gestell seite\.tsx geändert/ },
  { name: 'Rahmen fehlt', tun: (k) => rmSync(join(k, 'assets/kalender-rahmen/index.html')), lauf: pin, erwartet: /index\.html fehlt/ },
  { name: 'Rahmen fehlt (Probe im Browser)', tun: (k) => rmSync(join(k, 'assets/kalender-rahmen/index.html')), lauf: probe, erwartet: /ROT: (Abbruch|Tipp öffnet|Seite heißt)/ },
  { name: 'Eigener Speichername weg (Tresor der Familienakte)', tun: ersetze('assets/kalender-rahmen/kalender.js', 'PrivatBrainPro:', ''), lauf: probe, erwartet: /ROT: Gespeichert wird im eigenen Browser-Tresor/ },
  { name: 'Glocke-Rahmen wird nicht angehängt', tun: ersetze('assets/kalender.js', 'knopfSetzen(); document.body.append(glocke);', 'knopfSetzen();'), lauf: probe, erwartet: /ROT: Vor dem ersten Öffnen/ },
  { name: 'Seite schon beim Start geladen', tun: ersetze('assets/kalender.js', 'if (sichtbar()) seiteLaden();', 'seiteLaden();'), lauf: probe, erwartet: /ROT: Vor dem ersten Öffnen/ },
  { name: 'Brücke ohne Gerätekalender', tun: ersetze('assets/kalender-bruecke.js', "if (plattform === 'android' && geraet)", 'if (false)'), lauf: probe, erwartet: /ROT: Android: „Kalender auf diesem Gerät“/ },
  { name: 'Brücke reicht das ganze Capacitor durch', tun: ersetze('assets/kalender-bruecke.js', 'Plugins: { FamilienakteKalender: geraet } }', 'Plugins: { FamilienakteKalender: geraet, AndroidDiktat: {} } }'), lauf: probe, erwartet: /ROT: Android: der Rahmen bekommt nur das Kalender-Plugin/ },
  { name: 'Windows: Google/Microsoft nicht weggelassen', tun: ersetze('assets/kalender-bruecke.js', "if (plattform === 'windows') window.FamilienakteKalenderKonten", "if (plattform === 'windows') window.__nichts"), lauf: probe, erwartet: /ROT: (Windows: Google und Microsoft|Abbruch)/ },
  { name: 'Mikrofon geht nicht über die App', tun: ersetze('assets/kalender-bruecke.js', 'window.SpeechRecognition = window.webkitSpeechRecognition = PBErkennung;', ''), lauf: probe, erwartet: /ROT: Mikrofon im Eingabefenster/ },
  { name: 'Gerätekalender-Plugin von Hand geändert', tun: ersetze('android/app/src/main/java/de/familyprojekt/privatebrain/pro/FamilienakteKalenderPlugin.java', 'CalendarContract', 'CalendarContract '), lauf: plugin, erwartet: /weicht von der Vorlage ab/ },
];
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
for (const f of FAELLE) {
  const k = mkdtempSync(join(tmpdir(), 'pb-kal-'));
  try {
    cpSync(PB, k, { recursive: true, filter: (q) => !/\/(node_modules|www|\.git|android\/app\/build|docs\/design)(\/|$)/.test(q.slice(PB.length - 1)) });
    symlinkSync(join(PB, 'node_modules'), join(k, 'node_modules'));
    try { f.tun(k); } catch (e) { console.log(`✗ TOTER ANKER: ${f.name} – ${e.message}`); tot++; continue; }
    const r = spawnSync('node', [join(k, f.lauf[0]), ...f.lauf.slice(1)], { cwd: k, encoding: 'utf8', env: { ...process.env, PB_ROOT: k + '/', PB_OHNE_GLOCKE: '1' }, timeout: 300000 });
    const aus = (r.stdout || '') + (r.stderr || '');
    if (r.status === 0) { console.log(`✗ DURCHGERUTSCHT: ${f.name}`); durch++; }
    else if (!f.erwartet.test(aus)) { console.log(`✗ ROT AUS FALSCHEM GRUND: ${f.name}\n   ${aus.split('\n').filter((z) => /ROT/.test(z)).slice(0, 3).join('\n   ')}`); falsch++; }
    else { console.log(`✓ gefangen: ${f.name}`); gefangen++; }
  } finally { rmSync(k, { recursive: true, force: true }); }
}
console.log(`\nGegenprobe Kalender: ${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exit(durch || falsch || tot ? 1 : 0);
