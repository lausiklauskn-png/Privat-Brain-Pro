// Probe GeteilteStufe (Mittel/Groß der Bedeutungssuche aus der gemeinsamen Ablage, Brief Familienakte 02.12.2026) in der JVM:
// SemanticModel + GeteilteStufe übersetzen, mit erfundenen Bytes prüfen. Braucht javac/java; ohne Android.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), cls = mkdtempSync(join(tmpdir(), 'pbp-stufe-'));
const J = 'android/app/src/main/java/de/familyprojekt/privatebrain/pro/';
// AppNetwork der App hängt an Android; für die Probe ein Gegenstück mit derselben Schnittstelle, die SemanticModel braucht.
const stub = join(cls, 'stub/de/familyprojekt/privatebrain/pro'); mkdirSync(stub, { recursive: true });
writeFileSync(join(stub, 'AppNetwork.java'), `package de.familyprojekt.privatebrain.pro;
final class AppNetwork { static final class Blocked extends java.io.IOException { Blocked() { super("offline"); } }
  static long epoch() { return 0; } static void check() {} static void check(long e) throws Blocked {} static AutoCloseable track(AutoCloseable a) { return a; } static void release(AutoCloseable a) {} }`);
try {
  execFileSync('javac', ['-encoding', 'UTF-8', '-d', join(cls, 'out'), join(stub, 'AppNetwork.java'), J + 'SemanticModel.java', J + 'GeteilteStufe.java', 'tools/native/GeteilteStufeTest.java'], { cwd: root, stdio: 'inherit' });
  execFileSync('java', ['-cp', join(cls, 'out'), 'de.familyprojekt.privatebrain.pro.GeteilteStufeTest'], { cwd: root, stdio: 'inherit', timeout: 60000 });
} finally { rmSync(cls, { recursive: true, force: true }); }
