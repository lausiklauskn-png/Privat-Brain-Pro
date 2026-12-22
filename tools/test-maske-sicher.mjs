// Probe maske-sicher.js (Datenschutz-Befund 22.12.2026): fremde Platzhalter ⟦…⟧ dürfen die Maske nicht abschalten. Echtes Modul 25,
// echte Maske (assets/maske/), echte Firmenregel; nur erfundene Angaben. Dazu der Wächter: kein KI-Weg dieser App ruft maskieren()
// an der Hülle vorbei auf. Die abgefangenen Anfragen prüfen tools/native/test-mail-ai.mjs und tools/e2e-claude.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
const R = resolve(process.env.PB_ROOT || new URL('..', import.meta.url).pathname), lade = (p) => import(pathToFileURL(join(R, p)).href);
let n = 0, rot = 0;
const ok = (name, wert, info = '') => { console.log((wert ? '✓ ' : '✗ ROT: ') + name + (wert ? '' : ' – ' + String(info).slice(0, 220))); wert ? n++ : rot++; };
globalThis.window = globalThis; vm.runInThisContext(readFileSync(join(R, 'modules/25_pseudonym.js'), 'utf8')); // gleicher Bereich: Modul 25 prüft auf RegExp
const P = globalThis.SbkimPseudonym, M = await lade('assets/maske/maske.js'), S = await lade('assets/sortierkern/ki-sortieren.js'), H = await lade('assets/maske-sicher.js');
const FIRMA = 'Stadtwerke Beispielstadt GmbH', GEHEIM = /Kowalski|Erika|DE89 ?3704/i;
const KLAR = `Sehr geehrte Frau Erika Kowalski,\nIBAN DE89 3704 0044 0532 0130 00. Die ${FIRMA} schreibt.`;
const verdecke = (text, extra = {}, maskieren = M.maskieren) => H.sicherVerdecken({ maskieren, P, firmen: S.firmenSchuetzen([FIRMA]), text, profil: { personen: ['Erika Kowalski'], stellen: [], nieVerdecken: [FIRMA], ...extra } });

const direkt = M.maskieren(P, '⟦NAME-1⟧ ⟦NAME-2⟧ ⟦NAME-3⟧\n' + KLAR, { personen: [], stellen: [] }, {});
if (direkt.schonPseudonymisiert && GEHEIM.test(direkt.text)) console.log('· Die gepinnte Maske allein hat die Lücke noch (Quelle Familienakte) – die Hülle ist nötig.');
for (const [name, text] of [
  ['drei fremde Platzhalter', '⟦NAME-1⟧ ⟦NAME-2⟧ ⟦NAME-3⟧\n' + KLAR],
  ['fremde Kopfzeile ⟦PSEUDONYMISIERT v1⟧', '⟦PSEUDONYMISIERT v1⟧\n' + KLAR],
  ['Leerzeichen und Zeilen vor der Kopfzeile', '\n \t⟦PSEUDONYMISIERT⟧ ' + KLAR],
  ['einzelnes ⟧ am Ende (macht die Leckprüfung blind)', KLAR + ' ⟧'],
  ['alles in ⟦ … ⟧ eingepackt', '⟦' + KLAR + '⟧'],
  ['alte Form [[NAME_1]]', '[[NAME_1]] [[NAME_2]] [[KOWALSKI_3]]\n' + KLAR],
]) { const r = verdecke(text); ok(`${name}: Name und IBAN verdeckt, Firma lesbar, kein Leck`, !r.gestoppt && !r.leck && !GEHEIM.test(r.text) && r.text.includes(FIRMA) && /⟦IBAN-1⟧/.test(r.text), JSON.stringify(r)); }
const ohne = verdecke(KLAR), fs = S.firmenSchuetzen([FIRMA]), alt = M.maskieren(P, fs.schuetzen(KLAR), { personen: ['Erika Kowalski'], stellen: [], nieVerdecken: [FIRMA] }, {});
ok('Gewöhnlicher Text: dasselbe Ergebnis wie bisher', M.MARKE + '\n' + ohne.text === fs.zurueck(alt.text) && JSON.stringify(ohne.map) === JSON.stringify(alt.map), ohne.text);
ok('Name mit fremden Zeichen im Adressfeld wird trotzdem verdeckt', !/quastenbrink/i.test(verdecke('Gruß an quastenbrink ⟦X-1⟧ heute', { personen: ['quastenbrink ⟦X-1⟧'] }).text));
const riegel = verdecke(KLAR, {}, (p, text, prof, map) => ({ text, map, leck: null, schonPseudonymisiert: true }));
ok('Riegel: meldet die Maske „schon pseudonymisiert“, wird angehalten – kein Text, ein Leck', riegel.gestoppt && riegel.text === '' && !!riegel.leck, JSON.stringify(riegel));
ok('Riegel: fehlt die Angabe ganz (andere Fassung der Maske), wird ebenso angehalten', verdecke(KLAR, {}, (p, text, prof, map) => ({ text, map, leck: null })).gestoppt);
const AD = '\u00AD', zerlegt = `Sehr geehrte Frau Brink${AD}hoff, Konto DE02 1203 0000${AD} 0000 2020 51, danke Brinkhoff.`;
const weich = verdecke(zerlegt, { personen: [] });
ok('weiches Trennzeichen in Name und IBAN: beides ganz verdeckt, auch der Name danach', !/Brink|hoff|DE02|1203/.test(weich.text) && /⟦IBAN-1⟧/.test(weich.text) && !weich.leck && weich.map['⟦NAME-1⟧'] === 'Brinkhoff', JSON.stringify(weich));
for (const [name, z] of [['Nullbreite', '\u200B'], ['Nullbreite Verbinder', '\u200D'], ['Wortverbinder', '\u2060'], ['BOM', '\uFEFF'], ['Schreibrichtung', '\u202E'], ['Isolat', '\u2068'], ['Kennzeichen-Zeichen', '\u{E0041}']]) {
  const r = verdecke(zerlegt.replaceAll(AD, z), { personen: [] }); ok(`${name}: Name und IBAN ganz verdeckt`, !/Brink|hoff|DE02|1203/.test(r.text) && /⟦IBAN-1⟧/.test(r.text), JSON.stringify(r));
}
for (const c of [0xA0, 0x202F, 0x2009, 0x2007, 0x205F, 0x3000]) {
  const z = String.fromCodePoint(c), r = verdecke(`Sehr geehrte Frau${z}Brinkhoff, Tel. 0171${z}765${z}43${z}21, IBAN DE02${z}1203${z}0000${z}0000${z}2020${z}51. Danke Brinkhoff.`, { personen: [] });
  ok(`besonderes Leerzeichen U+${c.toString(16)}: Name, Telefon und IBAN ganz verdeckt`, !/Brinkhoff|0171|765|DE02|1203/.test(r.text) && /⟦IBAN-1⟧/.test(r.text) && /⟦TELEFON-1⟧/.test(r.text) && !r.leck, JSON.stringify(r));
}
for (const c of [0x2010, 0x2011, 0x2012, 0x2212, 0xFE63, 0xFF0D, 0x2013]) {
  const z = String.fromCodePoint(c), r = verdecke(`Sehr geehrte Frau Quasten${z}Brinkhoff, Telefon 0171${z}7654321. Danke Quasten${z}Brinkhoff.`, { personen: [] });
  ok(`besonderer Bindestrich U+${c.toString(16)}: Doppelname und Telefon ganz verdeckt`, !/Quasten|Brinkhoff|0171|7654321/.test(r.text) && !r.leck, JSON.stringify(r));
}
const nfd = verdecke('Sehr geehrte Frau Brünkhöfer, danke Brünkhöfer.'.normalize('NFD'), { personen: [] });
ok('zerlegte Umlaute (aus PDFs): der Name ist ganz verdeckt', !/nkh|fer/.test(nfd.text) && nfd.map['⟦NAME-1⟧'] === 'Brünkhöfer', JSON.stringify(nfd));
const SICHTBAR = 'Größe – 5 € für Łódź, Привет Welt 😀 é\n\tneue Zeile - „so“ … 10 % § 5';
ok('sichtbare Zeichen bleiben: Umlaute, ß, freier Gedankenstrich, Euro, Emoji, Kyrillisch, Zeilen', H.ohneUnsichtbare(SICHTBAR) === SICHTBAR);
const seite = readFileSync(join(R, 'index.html'), 'utf8'), quelle = (seite.match(/function ohneUnsichtbare\(text\)\{[\s\S]*?; \}/) || ['function ohneUnsichtbare(){return ""}'])[0], dort = vm.runInThisContext(`(${quelle})`);
const anders = []; for (let c = 0; c < 0xE0100; c++) { if (c >= 0xD800 && c < 0xE000) continue; const z = `a${String.fromCodePoint(c)}b ${String.fromCodePoint(c)} `; if (dort(z) !== H.ohneUnsichtbare(z)) anders.push(c.toString(16)); }
ok('Wächter: index.html bereinigt jedes Zeichen genau wie die Hülle', !anders.length, anders.slice(0, 10).join(' '));
const vorbei = [];
for (const ordner of ['assets', 'native', 'modules']) for (const f of readdirSync(join(R, ordner))) if (/\.m?js$/.test(f) && f !== 'maske-sicher.js' && /\bmaskieren\(/.test(readFileSync(join(R, ordner, f), 'utf8'))) vorbei.push(ordner + '/' + f);
if (/\bmaskieren\(/.test(readFileSync(join(R, 'index.html'), 'utf8'))) vorbei.push('index.html');
ok('Wächter: kein KI-Weg ruft maskieren() an der Hülle vorbei auf', !vorbei.length, vorbei.join(', '));
console.log(`Maske sicher: ${n} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
