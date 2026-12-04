// „Ein Arbeitsplatz, zwei Fragen“ (Klaus 03.12.2026, docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md). Zwei Teile:
// 1. JVM: AblageUmzugTest (kopieren, prüfen, nie überschreiben, Kopf zuletzt, alter Ort bleibt) und SicherungsOrtTest (nur Speicher
//    wählen, fester Ordner, nie im Arbeitsplatz). Braucht javac/java und junit-4.13.2.jar + hamcrest-core-1.3.jar in TRESOR_JARS
//    (Vorgabe /opt/gradle-8.14.3/lib). SicherungsZiel braucht org.json – hier steht ein Stummel mit genau seinem ORDNER-Muster.
// 2. Quelltext (ohne Android-SDK nicht übersetzbar): jede Rückgabe einer Android-Ordnerfreigabe ist geprüft (Lehre 1.0.67),
//    Umzug erst kopieren dann umstellen, Backup-Ordner fest, Anhänge zurück nur mit Fingerabdruck, Windows gleich.
// Gegenprobe: GEGEN=1 nimmt in einer Wegwerf-Kopie die Prüfungen heraus – dann muss es rot werden.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repo = resolve(new URL('../..', import.meta.url).pathname);
let count = 0;
const ok = (name, value) => { assert.ok(value, name); console.log('✓ ' + name); count++; };

function quelltextPruefen(basis) {
  const J = join(basis, 'android/app/src/main/java/de/familyprojekt/');
  const lies = (p) => readFileSync(join(basis, p), 'utf8');
  const alle = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? alle(join(dir, d.name)) : d.name.endsWith('.java') ? [join(dir, d.name)] : []);
  const ungeprueft = [];
  for (const f of alle(J)) {
    const zeilen = readFileSync(f, 'utf8').split('\n');
    zeilen.forEach((z, i) => {
      if (!/releasePersistableUriPermission/.test(z)) return;
      const umfeld = zeilen.slice(Math.max(0, i - 3), i + 1).join('\n');
      if (!/freigabeInGebrauch\(/.test(umfeld)) ungeprueft.push(f.slice(J.length) + ':' + (i + 1));
    });
  }
  const r = {};
  r.freigaben = ungeprueft;
  const ma = lies('android/app/src/main/java/de/familyprojekt/modellablage/ModellAblagePlugin.java');
  const wahl = ma.slice(ma.indexOf('private void wahlFertig'), ma.indexOf('public void info'));
  r.modellablageReihenfolge = wahl.indexOf('"Whisper-Sprachmodelle".equals(ort)') > 0 && wahl.indexOf('"Whisper-Sprachmodelle".equals(ort)') < wahl.indexOf('freigabeZurueck(getContext(), Uri.parse(alt))')
    && wahl.indexOf('prefs().edit().putString("baum"') < wahl.indexOf('freigabeZurueck(getContext(), Uri.parse(alt))');
  // Arbeitstisch (04.12.2026): Orte der Akte in derselben Hülle zählen mit – in ProVault über FremdeOrte, in der Modellablage direkt.
  r.fremdeOrte = /return FremdeOrte\.inGebrauch\(context, s\);/.test(lies('android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProVaultPlugin.java'))
    && /"private-akte-pro-tresor"/.test(ma) && /getSharedPreferences\("pb_fremde_orte"/.test(ma);
  r.modellablageListe = ['"vault-v1", "tree"', '"pb-tresorordner-v1", "baum"', '"pb_sicherung", "backup_uri"', '"pb_sicherung", "zweit_uri"', '"modellablage", "baum"'].every((x) => ma.includes(x));
  const pv = lies('android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProVaultPlugin.java');
  const um = pv.slice(pv.indexOf('private JSONObject ablageUmzug'), pv.indexOf('@PluginMethod public void tresorEinziehen'));
  r.umzug = um.indexOf('AblageUmzug.kopieren(') > 0 && um.indexOf('AblageUmzug.kopieren(') < um.indexOf('vault.umstellen(') && !/loeschen\(|deleteDocument|releasePersistable/.test(um);
  const ps = lies('android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProSicherungPlugin.java');
  const g = ps.slice(ps.indexOf('private void gewaehlt'), ps.indexOf('@PluginMethod public void vergessen'));
  r.backupFest = g.indexOf('SicherungsOrt.festerOrdner(') > 0 && g.indexOf('SicherungsOrt.festerOrdner(') < g.indexOf('prefs().edit().putString(rolle + "_uri"') && /_wurzel/.test(g) && /prefs\(\)\.getString\(rolle \+ "_wurzel", ""\)/.test(ps);
  const v = lies('android/app/src/main/java/de/familyprojekt/privatebrain/pro/Vault.java');
  const rb = v.slice(v.indexOf('synchronized String attachmentRestoreBegin'), v.indexOf('MailMime.Sink sink('));
  r.anhangKennung = /sha256"\)\)\) return null/.test(rb) && /attachment\(mail, part\) != null\) return null/.test(rb) && /equals\(p\.writer\.digestHex\(\)\)\) \{ delete\(p\.id\); throw fail\("VAULT_DAMAGED"\)/.test(rb);
  const ds = lies('windows/engine/src/DesktopSicherung.java'), dsv = lies('windows/engine/src/DesktopService.java'), con = lies('windows/bridge/contracts.json'), bm = lies('windows/engine/build.mjs');
  r.windows = /SicherungsOrt\.festerOrdner\(/.test(ds) && /'SicherungsOrt'/.test(bm) && ['anhangZurueckBeginn', 'anhangZurueckTeil', 'anhangZurueckEnde', 'anhangZurueckAbbruch'].every((m) => con.includes('"' + m + '"') && dsv.includes('"' + m + '"'));
  return r;
}

// ---------- 1. JVM ----------
const jars = process.env.TRESOR_JARS || '/opt/gradle-8.14.3/lib', cp = [join(jars, 'junit-4.13.2.jar'), join(jars, 'hamcrest-core-1.3.jar')].join(':');
if (existsSync(join(jars, 'junit-4.13.2.jar')) && !process.env.GEGEN) {
  const J = join(repo, 'android/app/src/main/java/de/familyprojekt/'), T = join(repo, 'android/app/src/test/java/de/familyprojekt/privatebrain/pro/');
  const cls = mkdtempSync(join(tmpdir(), 'arbeitsplatz-')), stub = mkdtempSync(join(tmpdir(), 'arbeitsplatz-stub-'));
  try {
    const muster = /static final Pattern ORDNER = Pattern\.compile\(.*\);/.exec(readFileSync(join(J, 'privatebrain/pro/SicherungsZiel.java'), 'utf8'))[0];
    writeFileSync(join(stub, 'SicherungsZiel.java'), 'package de.familyprojekt.privatebrain.pro;\nimport java.util.regex.Pattern;\nfinal class SicherungsZiel { ' + muster + ' }\n');
    const tresor = readdirSync(join(J, 'tresor')).filter((n) => n.endsWith('.java') && n !== 'SafAblage.java').map((n) => join(J, 'tresor', n));
    execFileSync('javac', ['-encoding', 'UTF-8', '-d', cls, '-cp', cp, ...tresor, join(stub, 'SicherungsZiel.java'), join(J, 'privatebrain/pro/AblageUmzug.java'), join(J, 'privatebrain/pro/SicherungsOrt.java'), join(T, 'AblageUmzugTest.java'), join(T, 'SicherungsOrtTest.java')], { stdio: 'pipe' });
    const out = execFileSync('java', ['-Dfile.encoding=UTF-8', '-cp', cls + ':' + cp, 'org.junit.runner.JUnitCore', 'de.familyprojekt.privatebrain.pro.AblageUmzugTest', 'de.familyprojekt.privatebrain.pro.SicherungsOrtTest'], { encoding: 'utf8', env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } });
    // FremdeOrte braucht android.content.Context/SharedPreferences – hier zwei Stummel nur mit dem, was die Klasse benutzt.
    const andr = join(stub, 'android/content'); execFileSync('mkdir', ['-p', andr]);
    writeFileSync(join(andr, 'Context.java'), 'package android.content;\npublic abstract class Context { public static final int MODE_PRIVATE = 0; public abstract SharedPreferences getSharedPreferences(String n, int m); }\n');
    writeFileSync(join(andr, 'SharedPreferences.java'), 'package android.content;\npublic interface SharedPreferences { String getString(String k, String d); java.util.Map<String, ?> getAll(); Editor edit(); interface Editor { Editor putString(String k, String v); Editor remove(String k); boolean commit(); } }\n');
    execFileSync('javac', ['-encoding', 'UTF-8', '-d', cls, '-cp', cp, join(andr, 'Context.java'), join(andr, 'SharedPreferences.java'), join(J, 'privatebrain/pro/FremdeOrte.java'), join(T, 'FremdeOrteTest.java')], { stdio: 'pipe' });
    const fo = execFileSync('java', ['-cp', cls + ':' + cp, 'org.junit.runner.JUnitCore', 'de.familyprojekt.privatebrain.pro.FremdeOrteTest'], { encoding: 'utf8' });
    ok('JVM: FremdeOrteTest grün (4 Fälle: nur content://, höchstens 20, genau der gemeldete Ort, einfacher Schlüssel)', /OK \(4 tests\)/.test(fo));
    ok('JVM: AblageUmzugTest + SicherungsOrtTest grün (9 Fälle: kopieren/prüfen, Kopf zuletzt, nie überschreiben, fremde Ablage, freier Name „Private Brain alt“; fester Ordner, alte Wahl bleibt, nie im Arbeitsplatz, Datenträger)', /OK \(9 tests\)/.test(out));
  } finally { rmSync(cls, { recursive: true, force: true }); rmSync(stub, { recursive: true, force: true }); }
} else if (!process.env.GEGEN) console.log('– JVM-Teil übersprungen: junit-4.13.2.jar nicht unter ' + jars + ' (TRESOR_JARS setzen)');

// ---------- 2. Quelltext ----------
const r = quelltextPruefen(repo);
ok('Jede Rückgabe einer Android-Ordnerfreigabe fragt vorher freigabeInGebrauch (Lehre 1.0.67)' + (r.freigaben.length ? ': ' + r.freigaben.join(', ') : ''), r.freigaben.length === 0);
ok('Orte der Akte (FremdeOrte, akte-hallo) zählen als „in Gebrauch“ – in ProVault und in der Modellablage', r.fremdeOrte);
ok('Modellablage: erst prüfen, dann umstellen; alte Freigabe erst danach und nur ungebraucht', r.modellablageReihenfolge && r.modellablageListe);
ok('Umzug: erst kopieren und prüfen, dann umstellen; am alten Ort nichts gelöscht, keine Freigabe zurück', r.umzug);
ok('Backup: fester Ordner wird vor dem Merken angelegt, Sicherung schreibt in ihn', r.backupFest);
ok('Anhänge zurück: schon da (gleicher Fingerabdruck oder Mail+Teil) → nichts geschrieben; Fingerabdruck geprüft', r.anhangKennung);
ok('Windows gleich: fester Backup-Ordner, Anhänge zurück im Vertrag und im Dienst', r.windows);
{ const ps = readFileSync(join(repo, 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProSicherungPlugin.java'), 'utf8');
  const w = ps.slice(ps.indexOf('private void work('), ps.indexOf('private Uri uri('));
  ok('ProSicherung: Aufruf nach dem Beenden (handleOnDestroy) wird abgelehnt statt die App abstürzen zu lassen', /catch \(RejectedExecutionException closed\) \{ call\.reject\("NATIVE_ACTIVITY_CLOSED"/.test(w) && /worker\.shutdown\(\)/.test(ps)); }

// ---------- Gegenprobe ----------
if (!process.env.GEGEN) {
  const tmp = mkdtempSync(join(tmpdir(), 'arbeitsplatz-gegen-'));
  try {
    for (const d of ['android/app/src/main/java', 'windows/engine/src', 'windows/bridge', 'windows/engine/build.mjs']) cpSync(join(repo, d), join(tmp, d), { recursive: true });
    const aendern = (p, alt, neu) => { const f = join(tmp, p); const s = readFileSync(f, 'utf8'); assert.ok(s.includes(alt), 'Anker fehlt: ' + alt); writeFileSync(f, s.replace(alt, neu)); };
    const P = 'android/app/src/main/java/de/familyprojekt/';
    aendern(P + 'modellablage/ModellAblagePlugin.java', '        if (freigabeInGebrauch(c, u)) return;\n', '');
    aendern(P + 'modellablage/ModellAblagePlugin.java', 'static void freigabeZurueck(Context c, Uri u) {', 'static void freigabeZurueck(Context c, Uri u) {\n        // zurück\n');
    aendern(P + 'privatebrain/pro/Vault.java', 'for (int i = 0; i < items.length(); i++) if (sha.equals(items.optJSONObject(i).optString("sha256"))) return null;', '');
    aendern(P + 'privatebrain/pro/ProSicherungPlugin.java', 'try { unter = SicherungsOrt.festerOrdner(gewaehlt, anzeigeName(baum)); }', 'try { unter = ""; }');
    aendern(P + 'privatebrain/pro/ProVaultPlugin.java', 'return FremdeOrte.inGebrauch(context, s);', 'return false;');
    const g = quelltextPruefen(tmp);
    const rot = [g.freigaben.length > 0, !g.anhangKennung, !g.backupFest, !g.fremdeOrte];
    ok('Gegenprobe: Prüfung der Freigabe, Fingerabdruck-Abgleich, fester Ordner und Orte der Akte herausgenommen → je ROT (' + rot.filter(Boolean).length + '/4)', rot.every(Boolean));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
console.log(`Ein Arbeitsplatz: ${count} grün`);
