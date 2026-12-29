// Gegenprobe zu test-maske-listen.mjs: mit dem Stand 1.0.84 (Schalter `__strichListeAlt`) muss jeder Weg zu einer KI ROT sein, und die Probe muss bis zum Ende laufen.
import { execFile } from 'node:child_process';
const lauf = (alt) => new Promise((r) => execFile(process.execPath, [new URL('test-maske-listen.mjs', import.meta.url).pathname, alt], { maxBuffer: 1 << 24 }, (e, so, se) => r({ code: e ? e.code : 0, text: so + se })));
const [aus, aus86] = await Promise.all([lauf('--alt'), lauf('--alt86')]);
const WEGE = ['Hülle, wie geschrieben: kein Name', 'Hülle, zitiert', '„KI zu einer Datei“', '„Mit KI arbeiten“, Kopieren', 'Postfach, „Verdeckten Text kopieren“', '„Mail übersetzen“, Kopieren', '„Mail übersetzen“, Mistral', 'Schreibhilfe', 'Postfach, Anrede', '„Mail übersetzen“, Kopieren, Anrede', '„Mail übersetzen“, Mistral, Anrede'];
const fehlt = WEGE.filter((w) => !aus.text.includes('✗ ROT: ' + w)), ganz = aus.code === 1 && /Namen in Listen: \d+ grün · \d+ ROT/.test(aus.text) && !/abgebrochen/.test(aus.text);
console.log(ganz && !fehlt.length ? `✓ Gegenprobe Listen: alle ${WEGE.length} Stellen sind mit dem alten Stand rot` : `✗ ROT: Gegenprobe Listen – ${ganz ? 'nicht rot: ' + fehlt.join(', ') : 'Probe lief nicht bis zum Ende\n' + aus.text.slice(-800)}`);
// Stand 1.0.86: Diagnosen in Mails lesbar, aus halben Zeilen gelernte Wörter
const WEGE86 = ['… gewöhnliche Sätze neben den Listen', 'Postfach, „Verdeckten Text kopieren“', '„Mail übersetzen“, Kopieren', '„Mail übersetzen“, Mistral'], fehlt86 = WEGE86.filter((w) => !aus86.text.includes('✗ ROT: ' + w)), gut86 = aus86.code === 1 && !/abgebrochen/.test(aus86.text) && !fehlt86.length;
console.log(gut86 ? `✓ Gegenprobe 1.0.86: alle ${WEGE86.length} Stellen sind mit dem alten Stand rot` : `✗ ROT: Gegenprobe 1.0.86 – ${fehlt86.join(', ') || aus86.text.slice(-800)}`);
process.exit(ganz && !fehlt.length && gut86 ? 0 : 1);
