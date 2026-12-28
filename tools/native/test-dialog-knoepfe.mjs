// Dialoge der Android-App belegen ihre Knöpfe direkt nach show() (Fund aus BookLedgerPro, 26.12.2026). Im OnShowListener kommt das erst eine
// Nachricht später: Ein sehr schneller Tipp trifft dann noch die Vorgabe, das Fenster geht zu, und das Getippte ist weg. QUELLE=<Ordner> für die Gegenprobe.
import { readdirSync, readFileSync } from 'node:fs'; import { join } from 'node:path';
const D = join(process.env.QUELLE || '.', 'android/app/src/main/java/de/familyprojekt'); let gut = 0, rot = 0; const ok = (n, w, x = '') => { if (w) { gut++; console.log('✓ ' + n); } else { rot++; console.log('✗ ' + n + ' → ' + JSON.stringify(x)); } };
const pruefen = (dateien) => { const horcht = [], fern = []; let dialoge = 0;
  for (const [f, roh] of dateien) { const t = roh.replace(/\/\/[^\n]*/g, ''); if (/setOnShowListener/.test(t)) horcht.push(f);
    const belegt = (t.match(/Runnable belegen = \(\) ->/g) || []).length, gleich = (t.match(/dialog\.show\(\); belegen\.run\(\);/g) || []).length; dialoge += belegt; if (belegt !== gleich) fern.push([f, belegt, gleich]); }
  return { horcht, fern, dialoge }; };
const dateien = readdirSync(D, { recursive: true }).filter((f) => f.endsWith('.java')).map((f) => [String(f), readFileSync(join(D, String(f)), 'utf8')]), e = pruefen(dateien);
ok('Kein Dialog belegt seine Knöpfe erst im OnShowListener', !e.horcht.length, e.horcht);
ok('Alle acht Dialoge mit eigenem Knopf belegen ihn in derselben Zeile wie show()', e.dialoge === 8 && !e.fern.length, e);
const alt = pruefen([['A.java', 'dialog.setOnShowListener(d -> {}); dialog.show();'], ['B.java', 'Runnable belegen = () -> {};\n dialog.show();\n view.post(belegen);']]); ok('Gegenprobe: alter Stand und späteres Belegen fallen auf', alt.horcht.length === 1 && alt.fern.length === 1, alt);
console.log(`Dialog-Knöpfe: ${gut} gut, ${rot} ROT`); if (rot) process.exitCode = 1;
