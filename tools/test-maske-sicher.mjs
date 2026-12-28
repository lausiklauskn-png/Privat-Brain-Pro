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
const ohne = verdecke(KLAR), fs = S.firmenSchuetzen([FIRMA]), alt = M.maskieren(P, fs.schuetzen(KLAR), { personen: ['Erika Kowalski'], stellen: [], nieVerdecken: [FIRMA] }, {}, { firmen: true });
ok('Gewöhnlicher Text: dasselbe Ergebnis wie bisher', M.MARKE + '\n' + ohne.text === fs.zurueck(alt.text) && JSON.stringify(ohne.map) === JSON.stringify(alt.map), ohne.text);
ok('Name mit fremden Zeichen im Adressfeld wird trotzdem verdeckt', !/quastenbrink/i.test(verdecke('Gruß an quastenbrink ⟦X-1⟧ heute', { personen: ['quastenbrink ⟦X-1⟧'] }).text));
const riegel = verdecke(KLAR, {}, (p, text, prof, map) => ({ text, map, leck: null, schonPseudonymisiert: true }));
ok('Riegel: meldet die Maske „schon pseudonymisiert“, wird angehalten – kein Text, ein Leck', riegel.gestoppt && riegel.text === '' && !!riegel.leck, JSON.stringify(riegel));
ok('Riegel: fehlt die Angabe ganz (andere Fassung der Maske), wird ebenso angehalten', verdecke(KLAR, {}, (p, text, prof, map) => ({ text, map, leck: null })).gestoppt);
const AD = '\u00AD', zerlegt = `Sehr geehrte Frau Brink${AD}hoff, Konto DE02 1203 0000${AD} 0000 2020 51, danke Brinkhoff.`;
const weich = verdecke(zerlegt, { personen: [] });
ok('weiches Trennzeichen in Name und IBAN: beides ganz verdeckt, auch der Name danach', !/Brink|hoff|DE02|1203/.test(weich.text) && /⟦IBAN-1⟧/.test(weich.text) && !weich.leck && weich.map['⟦NAME-1⟧'] === `Brink${AD}hoff` && P.rehydrate(weich.text, weich.map) === zerlegt, JSON.stringify(weich));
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
ok('zerlegte Umlaute (aus PDFs): der Name ist ganz verdeckt', !/nkh|fer/.test(nfd.text) && nfd.map['⟦NAME-1⟧'].normalize('NFC') === 'Brünkhöfer', JSON.stringify(nfd));
const SICHTBAR = 'Größe – 5 € für Łódź, Привет Welt 😀 é\n\tneue Zeile - „so“ … 10 % § 5';
ok('sichtbare Zeichen bleiben: Umlaute, ß, freier Gedankenstrich, Euro, Emoji, Kyrillisch, Zeilen', H.ohneUnsichtbare(SICHTBAR) === SICHTBAR);
const seite = readFileSync(join(R, 'index.html'), 'utf8'), quelle = (seite.match(/function ohneUnsichtbares\(text\)\{[^\n]*\nfunction ohneUnsichtbare\(text\)\{[\s\S]*?; \}/) || ['function ohneUnsichtbare(){return ""}'])[0], dort = vm.runInThisContext(`(() => { ${quelle}; return ohneUnsichtbare; })()`);
const anders = []; for (const x of ['Mara\u200BTestfeld', 'Jo\u0308rg\u00ADTestfeld', 'e\u00ADMail', 'Brink\u00ADhoff', 'A\u200BB', 'ab\u00ADCD']) if (dort(x) !== H.ohneUnsichtbare(x)) anders.push(x); for (let c = 0; c < 0xE0100; c++) { if (c >= 0xD800 && c < 0xE000) continue; const z = `a${String.fromCodePoint(c)}b ${String.fromCodePoint(c)} `; if (dort(z) !== H.ohneUnsichtbare(z)) anders.push(c.toString(16)); }
ok('Wächter: index.html bereinigt jedes Zeichen genau wie die Hülle', !anders.length, anders.slice(0, 10).join(' '));
// Rückweg (Präzisierung HS-WPP über HS5): geglättet wird nur zum Erkennen; Text und Zuordnung behalten das Original, Byte für Byte.
const zurueck = (r) => P.rehydrate(r.text, r.map), sagt = (r) => JSON.stringify({ t: r.text, m: r.map });
const BUNT = 'Sehr geehrte Frau Quasten\u2011Brinkhoff,\nIBAN DE02\u00A01203\u00A00000\u00A00000\u00A02020\u00A051, Tel. 0171\u2011765\u202F43\u202F21 – zum\u00A0Beispiel am 3.\u00A0Mai, 10\u202F% von 5\u00A0€, E\u2011Mail\u2028Seite 3–5, S\u2010Bahn.\nDanke, Quasten\u2011Brinkhoff';
const bunt = verdecke(BUNT, { personen: [] });
ok('Rückweg: besondere Striche und Leerzeichen kommen Byte für Byte zurück', zurueck(bunt) === BUNT, sagt(bunt));
ok('Rückweg: dabei ist alles Persönliche verdeckt, der übrige Text geht unverändert hinaus', !bunt.leck && !/Quasten|Brinkhoff|DE02|1203|0171|765/.test(bunt.text) && bunt.text.includes('zum\u00A0Beispiel am 3.\u00A0Mai, 10\u202F% von 5\u00A0€, E\u2011Mail\u2028Seite 3–5'), sagt(bunt));
const ZWEI = 'IBAN DE02\u00A01203\u00A00000\u00A00000\u00A02020\u00A051 oder DE02 1203 0000 0000 2020 51. Frau Quasten\u2011Brinkhoff, danke Quasten-Brinkhoff.', zwei = verdecke(ZWEI, { personen: [] });
ok('Rückweg: dieselbe Angabe in zwei Schreibweisen – jede kommt so zurück, wie sie dastand', zurueck(zwei) === ZWEI && !/DE02|1203|Quasten|Brinkhoff/.test(zwei.text), sagt(zwei));
const nfdText = 'Sehr geehrte Frau Brünkhöfer, schöne Grüße für Brünkhöfer.'.normalize('NFD'), nfdR = verdecke(nfdText, { personen: [] });
ok('Rückweg: zerlegte Umlaute bleiben zerlegt', zurueck(nfdR) === nfdText && !/nkh/.test(nfdR.text), sagt(nfdR));
const mitAD = BUNT.replaceAll('ink', 'in\u00ADk'), adR = verdecke(mitAD, { personen: [] });
ok('Rückweg byte-gleich: verdeckte Angaben behalten auch unsichtbare Zeichen', zurueck(adR) === mitAD, sagt(adR));
const aussen = verdecke('Bitte\u00AD lesen: Frau Brink\u00ADhoff\u200B zahlt \u{E0041}heute.', { personen: [] });
ok('Unsichtbares im übrigen Text geht nicht an die KI (versteckte Anweisungen)', aussen.text === 'Bitte lesen: Frau ⟦NAME-1⟧ zahlt heute.' && zurueck(aussen) === 'Bitte lesen: Frau Brink\u00ADhoff zahlt heute.', sagt(aussen));
const eins = verdecke('Sehr geehrte Frau Quasten\u2011Brinkhoff, hallo.', { personen: [] }), weiter = (text) => H.sicherVerdecken({ maskieren: M.maskieren, P, firmen: S.firmenSchuetzen([FIRMA]), text, profil: { personen: [], stellen: [], nieVerdecken: [FIRMA] }, map: eins.map });
const A2 = 'Anruf von Quasten-Brinkhoff.', B2 = 'Anruf\u00A0von Quasten\u2011Brinkhoff.', a2 = weiter(A2), b2 = weiter(B2);
ok('Zuordnung geht im nächsten Text weiter: beide Schreibweisen verdeckt, beide genau zurück', zurueck(a2) === A2 && zurueck(b2) === B2 && !/Quasten|Brinkhoff/.test(a2.text + b2.text) && b2.text.includes(Object.keys(eins.map)[0]) && Object.entries(eins.map).every(([k, w]) => a2.map[k] === w && b2.map[k] === w), sagt(a2) + sagt(b2));
const F2 = `Die ${FIRMA.toUpperCase()} schreibt\u00A0Ihnen: Diagnose: I10.9, Lindenweg\u00A07 in\u00A0Kiel, Haus\u00A0über Nacht.`, f2 = verdecke(F2, { personen: [] });
// Strenger seit Familienakte 2.28.138: hinter ⟦ICD-n⟧ steht keine Gruppe („[Kreislauf]“) mehr, sie verriet Gesundheitliches
ok('Rückweg mit Firma, Diagnose und Straße: genau das Original, die Gesundheitsgruppe geht nicht hinaus', zurueck(f2) === F2 && /⟦ICD-1⟧,/.test(f2.text) && !/Kreislauf/.test(f2.text) && !/Lindenweg/.test(f2.text), sagt(f2));
// Viele zufällige Mischungen: nie ein anderer Rückweg, nie mehr lesbar als bei der geglätteten Fassung.
let saat = 7; const zufall = (k) => (saat = (saat * 48271) % 2147483647) % k, WERTE = ['Frau Quasten-Brinkhoff', 'Quasten-Brinkhoff', 'DE02 1203 0000 0000 2020 51', 'Tel. 0171 765 43 21', 'Herrn Jörg Dünnebier', 'Lindenweg 7', 'post@beispiel-dorf.example', 'am 3. Mai', '5 €', 'für - und', 'E-Mail', FIRMA], schief = [];
for (let i = 0; i < 400; i++) {
  let x = ''; for (let j = 0; j < 9; j++) x += WERTE[zufall(WERTE.length)] + [', ', '. ', '\n', ' und '][zufall(4)];
  x = x.replace(/ /g, (c) => ['\u00A0', '\u202F', ' ', ' '][zufall(4)]).replace(/-/g, (c) => ['\u2011', '\u2010', '-'][zufall(3)]); if (zufall(3) === 0) x = x.normalize('NFD');
  const r = verdecke(x, { personen: [] }), g = verdecke(H.ohneUnsichtbare(x), { personen: [] }), muster = (t) => H.ohneUnsichtbare(t).replace(/-\d+⟧/g, '⟧');
  if (zurueck(r) !== x || muster(r.text) !== muster(g.text) || r.leck !== g.leck) schief.push(JSON.stringify(x) + ' → ' + sagt(r));
}
ok('400 gemischte Texte: Rückweg genau, verdeckt genau dasselbe wie in der geglätteten Fassung', !schief.length, schief.length + ' schief: ' + schief[0]);
const PERSOENLICH = ['Frau Quasten-Brinkhoff', 'DE02 1203 0000 0000 2020 51', 'post@beispiel-dorf.example', 'Frau Mara Testfeld'], UNS = ['\u00AD', '\u200B', '\u2060', '\u{E0041}', '\uFE0F'], anders2 = [];
for (let i = 0; i < 400; i++) {
  let x = ''; for (let j = 0; j < 6; j++) x += PERSOENLICH[zufall(4)].replace(/(?<=[\p{L}\p{N}])(?=[\p{Ll}\p{N}])(?<!F|Fr|Fra)/gu, () => (zufall(5) ? '' : UNS[zufall(5)])) + [', ', '. ', '\n', ' und '][zufall(4)];
  const r = verdecke(x, { personen: [] }); if (zurueck(r) !== x || r.leck) anders2.push(JSON.stringify(x) + ' → ' + sagt(r));
}
ok('Rückweg byte-gleich: 400 Texte mit unsichtbaren Zeichen in Namen, IBAN und Adressen', !anders2.length, anders2.length + ' schief: ' + anders2[0]);
for (const [z, zn] of [['\u00AD', 'weiches Trennzeichen'], ['\u200B', 'Nullbreite'], ['\u2060\u200B', 'zwei Zeichen']]) {
  const r = verdecke(`Frau Testfeld${z}Probewald ruft an. Mara${z}Testfeld schreibt, Probewald zahlt. Brink${z}hof bleibt ein Wort.`, { personen: ['Mara Testfeld'] });
  ok(`Nur Unsichtbares zwischen zwei Namen (${zn}): es trennt sie, beide sind verdeckt; im Wort verschwindet es`, !/Testfeld|Probewald|Mara/.test(r.text) && !r.leck && zurueck(r) === `Frau Testfeld${z}Probewald ruft an. Mara${z}Testfeld schreibt, Probewald zahlt. Brinkhof bleibt ein Wort.`, sagt(r));
}
const zeiten = []; // beim ersten zu langen Fall ist Schluss: sonst braucht ein festlaufender Stand Minuten, bis die Zeile rot dasteht
for (const z of ['\u200B', '\u00AD', '\u034F', '\uFE0F', '\u200B\uFE0F', '\u{E0041}', '\u0301']) { let ms = 0; for (const e of ['x', 'Probewald', '']) { const ab = performance.now(); H.ohneUnsichtbare('Testfeld' + z.repeat(20000) + e); ms += performance.now() - ab; if (ms >= 700) break; } zeiten.push(Math.round(ms)); if (ms >= 700) break; }
ok('Lange Ketten unsichtbarer Zeichen (20000) laufen nicht fest', Math.max(...zeiten) < 700, zeiten.join(' '));
// Straßen mit eigenem Straßenwort (Leck der gepinnten Maske, Fund Private Akte und Datei-Organizer über HS5, 22.12.2026)
const STRASSEN = ['Karl-von-Ossietzky-Straße 5', 'Mara-Testfeld-Weg 7', 'Straße des 17. Juni 5', 'Alte Straße 12', 'Berliner Allee 10', 'Karl-Marx-Str. 5', 'Platz der Einheit 2', 'Lange Gasse 1', 'Heinrich-Heine-Ring 12', 'Lange Straße 4a', 'Neuer Weg 2', 'Karl Marx Straße 5', 'Platz der Republik 1', 'Straße der Einheit 4-6', 'Von-der-Heydt-Straße 12', 'LANGE STRASSE 7'], offenS = [];
for (const st of STRASSEN) for (const x of [`Ich wohne jetzt ${st} und freue mich.`, `Er zog um: ${st}, 12345 Beispielstadt.`, `${st}\n12345 Beispielstadt`, `Anschrift: ${st}`, `Wir ziehen in die ${st}.`]) {
  const r = verdecke(x, { personen: [] }); if (r.text !== x.replace(st, '⟦ADRESSE-1⟧').replace('12345 Beispielstadt', '⟦ORT-1⟧') || zurueck(r) !== x || r.leck) offenS.push(x + ' → ' + sagt(r));
}
ok('Straßen mit eigenem Straßenwort sind verdeckt, allein, mit Ort und am Zeilenende', !offenS.length, offenS.length + ' offen: ' + offenS[0]);
const SAETZE = ['Platz 3 im Rennen', 'Die Karl-Marx-Straße ist gesperrt.', 'Parkplatz 20,00 EUR', 'Der Weg 2 km weiter', 'Arbeits-Platz 3 ist frei', 'Wir treffen uns am Platz 12 Uhr', 'Zahlungs-Weg 3 gilt', 'Die Straße 5 mal kehren', 'Seit dem Platz 2024 im Turnier'], zuViel = SAETZE.filter((x) => verdecke(x, { personen: [] }).text !== x);
ok('Gewöhnliche Sätze mit Platz, Weg und Straße bleiben lesbar', !zuViel.length, zuViel.map((x) => verdecke(x, { personen: [] }).text).join(' | '));
ok('OFFEN in der Quelle: „Auf dem Weg 5 Minuten warten“ hält die Maske für eine Straße (harmlos; behoben? dann oben zu den Sätzen)', /⟦ADRESSE-1⟧/.test(verdecke('Auf dem Weg 5 Minuten warten', { personen: [] }).text));
const VIER = 'Karl-Marx-Straße 5, Lange Straße 7, Karl-Marx-Straße 5, Alte Gasse 3, Neuer Weg 2 und Lindenweg 9.', vier = verdecke(VIER, { personen: [] }), folge = H.sicherVerdecken({ maskieren: M.maskieren, P, firmen: S.firmenSchuetzen([FIRMA]), text: 'Neu: Lange\u00A0Straße 7, dann Lange Straße 7 und Platz der Einheit 2.', profil: { personen: [], stellen: [], nieVerdecken: [FIRMA] }, map: vier.map });
ok('Mehrere Straßen: gleiche Straße gleicher Platzhalter, auch im nächsten Text; jede kommt genau zurück', !vier.leck && zurueck(vier) === VIER && new Set(vier.text.match(/⟦ADRESSE-\d+⟧/g)).size === 5 && folge.text.includes(Object.keys(vier.map).find((k) => vier.map[k] === 'Lange Straße 7')) && zurueck(folge) === 'Neu: Lange\u00A0Straße 7, dann Lange Straße 7 und Platz der Einheit 2.' && !/Straße|Einheit/.test(folge.text), sagt(vier) + sagt(folge));
// Viele Bindestriche: zwei Muster der gepinnten Maske verdoppeln je Strich die Rechenzeit („Rechnung “ und 40 Striche: 12 Sekunden)
const STRICHE = ['Rechnung ' + '-'.repeat(60) + ' Ende, Frau Brinkhoff', 'Rechnung' + '-'.repeat(60) + ' Frau Brinkhoff', 'Ab-'.repeat(60) + 'Ab, Frau Brinkhoff', 'Haus-und-Hof-'.repeat(12) + 'Rest, Frau Brinkhoff', 'Mia-Ab Cd-Ef '.repeat(12) + 'Ende, Frau Brinkhoff', 'Müll-Strom ' + '-'.repeat(2) + 'Gas-'.repeat(25) + ' Frau Brinkhoff'], strichZeit = [];
let strichRot = ''; for (const x of STRICHE) { const ab = performance.now(), r = verdecke(x, { personen: [] }); strichZeit.push(Math.round(performance.now() - ab)); if (zurueck(r) !== x || /Brinkhoff/.test(r.text) || /[\uE000\uE001]/.test(sagt(r))) strichRot ||= x + ' → ' + sagt(r); }
ok('Viele Bindestriche: die Maske läuft nicht fest', Math.max(...strichZeit) < 1500, strichZeit.join(' '));
ok('Viele Bindestriche: Name verdeckt, der Text kommt genau zurück', !strichRot, strichRot);
ok('Doppelnamen in einer langen Zeile bleiben als Ganzes erkannt', !/Müller|Lüdtke/.test(verdecke('E-Mail-Liste, Erst-Kontakt und Zweit-Kontakt, dann Vor-Ort-Termin mit Rück-Ruf und Nach-Weis bei Frau Mara Müller-Lüdtke am Mittwoch', { personen: [] }).text));
// Nachname in GROSS nach Anrede, Hausnummer mit Kommazahl (Funde Private Akte über HS5, 22.12.2026)
const GROSS = ['Frau Mara TESTFELD zahlt.', 'Frau TESTFELD kommt. Später zahlt Testfeld.', 'Herrn JÖRG TESTFELD-PROBE, bitte.', 'Sehr geehrter Herr Dr. TESTFELD,', 'Familie TESTFELD zieht um. TESTFELD zahlt.', 'Herr VON TESTFELD kommt.', 'Frau M. TESTFELD', 'FRAU TESTFELD kommt.'], offenG = GROSS.filter((x) => { const r = verdecke(x, { personen: [] }); return /testfeld|probe|mara|jörg/i.test(r.text) || r.leck || zurueck(r) !== x; });
ok('Nachnamen in GROSS nach Herr, Frau, Familie sind verdeckt', !offenG.length, offenG.map((x) => verdecke(x, { personen: [] }).text).join(' | '));
ok('Großgeschriebenes, das kein Name ist, bleibt: „Familie UND Beruf“, die Firma nach „Herr“', ['Familie UND Beruf', 'Die AOK und der ADAC schreiben.', 'WICHTIG: BITTE LESEN'].every((x) => verdecke(x, { personen: [] }).text === x) && verdecke('Herr ADAC', { personen: [], nieVerdecken: ['ADAC'] }).text === 'Herr ADAC');
const KOMMAS = [['Lindenweg 17,2. OG', 'Lindenweg 17'], ['Karl-Marx-Straße 5,3. Stock', 'Karl-Marx-Straße 5'], ['Lange Straße 4,12345 Beispielstadt', 'Lange Straße 4']], offenK = KOMMAS.filter(([x, st]) => { const t = 'Sie wohnt ' + x, r = verdecke(t, { personen: [] }); return r.text.includes(st.slice(0, 6)) || zurueck(r) !== t || /[\uE000-\uE002]/.test(sagt(r)); });
ok('Hausnummer mit Komma und Stockwerk oder PLZ dahinter: die Straße ist verdeckt', !offenK.length, offenK.map(([x]) => verdecke('Sie wohnt ' + x, { personen: [] }).text).join(' | '));
ok('Betrag hinter „Parkplatz“ bleibt lesbar', verdecke('Parkplatz 20,00 EUR und Stellplatz 17,50', { personen: [] }).text === 'Parkplatz 20,00 EUR und Stellplatz 17,50', verdecke('Parkplatz 20,00 EUR und Stellplatz 17,50', { personen: [] }).text);
// Telefon mit Klammer oder Schrägstrich, ohne „Tel.“ (Fund HS-WPP über HS5, 22.12.2026)
const TELE = ['+49 (0) 4321 987654', '(04321) 987654', '0049 (0) 171 9876543', '+49 (4321) 987654', '04321 / 98 76 54', '(0 43 21) 98 76 54', '+49 (0)4321-98765-0', '04321/987654'], offenT = [];
for (const n2 of TELE) for (const x of [`Bitte ruf ${n2} an, danke.`, `Erreichbar: ${n2}`, `${n2}\n12345 Beispielstadt`, `Unter ${n2}.`]) { const r = verdecke(x, { personen: [] }), z = verdecke('Noch einmal: ' + n2, { personen: [] }); if (r.leck || zurueck(r) !== x || !/⟦TELEFON-1⟧/.test(r.text) || /4321|43 21|987|171/.test(r.text) || /4321|43 21/.test(z.text)) offenT.push(x + ' → ' + sagt(r)); }
ok('Telefonnummern mit Klammer oder Schrägstrich sind auch ohne „Tel.“ verdeckt', !offenT.length, offenT.length + ' offen: ' + offenT[0]);
const KEINT = ['Betrag (04) 100,00 EUR', 'im Jahr (1998) 2001', 'Siehe (0) 12 34', 'Stand 01.02.2027 / 12345 Stück', 'Seite 04/12 von 98'], zuVielT = KEINT.filter((x) => /TELEFON/.test(verdecke(x, { personen: [] }).text));
ok('Beträge, Jahre und Seitenzahlen werden keine Telefonnummer', !zuVielT.length, zuVielT.join(' | '));
// Rufnummern am Satzende, direkt hinter Komma, Strich, Datum oder Nummer (Fund über HS5, 23.12.2026)
const VOR_NR = ['Ruf an unter ', 'Anna, ', 'Bitte melden,', '- ', '– ', 'am 03.01.2027 ', 'am 03.01.2027,', 'Kunde 4711 ', 'Kunde 4711, ', 'Mobil/', 'Nr. 12 - ', '1. '], NACH_NR = ['', '.', '. Danke.', '.\nGruß', '..', '."', '!', ', danke'];
const NRN = ['0171 9876543', '04321 987654', '01719876543', '+49 171 9876543', '0431/2345678', '0431-2345678', '04321 98 76 54', '0049 171 9876543', '(04321) 987654', '04321 / 98 76 54'], offenR = [];
for (const a of VOR_NR) for (const b of NRN) for (const c of NACH_NR) { const x = a + b + c, r = verdecke(x, { personen: [] }); if (r.leck || zurueck(r) !== x || r.text !== a + '⟦TELEFON-1⟧' + c || Object.keys(r.map).length !== 1) offenR.push(x + ' → ' + sagt(r)); }
ok('Rufnummer am Satzende ist verdeckt, gleich was davor steht (960 Fälle), der Rückweg stimmt', !offenR.length, offenR.length + ' offen: ' + offenR[0]);
const halbN = verdecke('Anna, 0049 171 9876543. Danke.', { personen: [] }); ok('Halb verdeckte Rufnummer (0049 …) wird ganz verdeckt', halbN.text === 'Anna, ⟦TELEFON-1⟧. Danke.', sagt(halbN));
const zweiN = verdecke('Erreichbar 0171 9876543 0431 2345678. Danke.', { personen: [] }); ok('Zwei Rufnummern hintereinander sind zwei Platzhalter', /^Erreichbar ⟦TELEFON-\d⟧ ⟦TELEFON-\d⟧\. Danke\.$/.test(zweiN.text) && zurueck(zweiN) === 'Erreichbar 0171 9876543 0431 2345678. Danke.', sagt(zweiN));
const KEINR = ['Rechnung 2026-0012345678.', 'am 03.01.2027 05.02.2027.', 'von 08 00 bis 09 30.', 'Stand 04321 1234567890123456.', 'Bestellt am 03.01.2027, 0815 Stück.'], zuVielR = KEINR.filter((x) => /TELEFON/.test(verdecke(x, { personen: [] }).text));
ok('Datum, Uhrzeit und Rechnungszahl am Satzende werden keine Rufnummer', !zuVielR.length, zuVielR.join(' | '));
// Strenger seit Familienakte 2.28.138: eine Handynummer direkt hinter einem Komma ist eine Nummer, auch nach einer Ziffer (bis 1.0.84 blieb sie lesbar)
const kommaN = verdecke('Wert 1,0171 9876543.', { personen: [] }); ok('Handynummer direkt hinter Ziffer und Komma ist verdeckt, der Rückweg stimmt', kommaN.text === 'Wert 1,⟦TELEFON-1⟧.' && zurueck(kommaN) === 'Wert 1,0171 9876543.', sagt(kommaN));
const ibanR = verdecke('Konto DE02 1203 0000 0000 2020 51, 0171 9876543.', { personen: [] }); ok('IBAN bleibt IBAN, die Rufnummer dahinter ist verdeckt', ibanR.text === 'Konto ⟦IBAN-1⟧, ⟦TELEFON-1⟧.', sagt(ibanR));
const t0 = performance.now(); H.restNummern('0171 '.repeat(20000)); H.restNummern('0'.repeat(100000)); H.restNummern('01'.repeat(50000) + 'x'); H.restNummern('0171-98 '.repeat(20000) + '1.5'); ok('Lange Zahlenreihen bremsen nicht', performance.now() - t0 < 1500, Math.round(performance.now() - t0) + ' ms');
// Dateinamen (Fund Private Akte und hier, 23.12.2026): Unterstriche, Bindestriche und die Endung dürfen Name, Nummer, IBAN, Anschrift nicht lesbar machen.
// Je Fall ein eigener Lauf mit leerem Profil: stünde die Person in einer anderen Datei, sähe die Messung zu gut aus.
const DATEI = [['Brief_Mara_Testfeld_2026.pdf', /Mara|Testfeld/], ['Brief-Mara-Testfeld-2026.pdf', /Mara|Testfeld/], ['Brief_an_Frau_Testfeld.pdf', /Testfeld/], ['Brief.Mara.Testfeld.pdf', /Mara|Testfeld/], ['Eingang/2026/Brief_Mara_Testfeld.pdf', /Mara|Testfeld/], ['Brief_Mara_Testfeld_2026', /Mara|Testfeld/],
  ['Tel_04321_987654.pdf', /04321|987654/], ['Tel 04321 987654.pdf', /04321|987654/], ['DE02_1203_0000_0000_2020_51.pdf', /DE02|1203|2020/], ['DE02-1203-0000-0000-2020-51.pdf', /DE02|1203|2020/], ['Lindenweg_17_Kiel.pdf', /Lindenweg|17/], ['Karl-Marx-Straße_5.pdf', /Marx|Straße/]];
const leerP = { personen: [], stellen: [], nieVerdecken: [FIRMA] }, offenD = DATEI.filter(([x, weg]) => { for (const s of [x, `Bitte fasse „${x}“ zusammen.`, `Fasse ${x} zusammen.`, `[D01] ${x}\ndatei · datum: 2026-12-23`]) { const r = verdecke(s, leerP); if (weg.test(r.text) || r.leck || r.gestoppt || zurueck(r) !== s) return true; } return false; });
ok('Dateinamen: Name, Telefon, IBAN und Anschrift sind verdeckt, der Rückweg stimmt', !offenD.length, offenD.map(([x]) => verdecke(x, leerP).text).join(' | '));
const HARMLOS = ['Rechnung_2026_12_0815.pdf', 'IMG_20261223_143022.jpg', '2026_12_23_Kontoauszug.pdf', 'Scan_0001.pdf', 'Abschlag_November.txt', 'Steuerbescheid-2025.pdf', 'pb_mail_index_folders', `2026-12-23_Rechnung_${FIRMA.replace(/ /g, '_')}.pdf`, 'Vertrag Nr 4711-22.pdf', 'Urlaub_Ostsee.pdf', 'Konto_2026_12_23.pdf', 'Konto_2026-12-23.pdf', 'Allianz-Versicherung_Kfz-Haftpflicht.pdf'], zuVielD = HARMLOS.filter((x) => verdecke(x, leerP).text !== x);
ok('Dateinamen: Datum, Zähler und die Firma bleiben lesbar', !zuVielD.length, zuVielD.map((x) => verdecke(x, leerP).text).join(' | '));
const satzD = verdecke('Fasse Brief_Mara_Testfeld_2026.pdf zusammen. Testfeld zahlt.', leerP), diag = verdecke('Diagnose E11.9 in Arztbrief_an_Frau_Testfeld.pdf', leerP);
ok('Dateinamen: der Name daraus ist auch im übrigen Text verdeckt', !/Testfeld|Mara/.test(satzD.text) && !satzD.leck, sagt(satzD));
ok('Dateinamen: hinter einer Diagnose wird nur der Name verdeckt, nicht die ganze Datei', /Arztbrief_an_Frau_⟦NAME-1⟧\.pdf$/.test(diag.text), sagt(diag));
ok('Dateinamen: eine Mailadresse mit Unterstrich bleibt ein Stück', /^⟦MAIL-1⟧$/.test(verdecke('mara_testfeld@example.test', leerP).text));
const kaputt = verdecke('Brief_an_Frau_Testfeld.pdf liegt da', leerP, (p, text, ...rest) => { const r = M.maskieren(p, text, ...rest); return /_/.test(text) ? r : { ...r, text: 'ganz anders ' + r.text }; });
ok('Dateinamen: lässt sich die Stelle nicht zuordnen, ist der ganze Name verdeckt', !/Mara|Testfeld/.test(kaputt.text), sagt(kaputt));
const dZeit = performance.now(); for (const x of [Array.from({ length: 300 }, (_, i) => `Brief_Mara_Testfeld_${i}.pdf liegt da`).join('\n'), 'a_'.repeat(20000), 'a-'.repeat(3000) + '.pdf ' + 'x_y '.repeat(5000)]) verdecke(x, leerP);
ok('Dateinamen: lange Listen und Ketten laufen nicht fest', performance.now() - dZeit < 4000, Math.round(performance.now() - dZeit) + ' ms');
// Zwei Namen nebeneinander (Fund Datei-Organizer über HS5 und hier, 23.12.2026). Direkt an der Hülle: allein in einer Datei gälte die Zeile als Absender und sähe verdeckt aus.
const PAARE = ['Bernd Ahlrichs        Okka Tiedemann', 'Bernd Ahlrichs  Okka Tiedemann', 'Bernd Ahlrichs\tOkka Tiedemann', 'Bernd Ahlrichs        Mara Tiedemann', 'Okka Tiedemann        Bernd Ahlrichs', 'Herr Bernd Ahlrichs        Frau Okka Tiedemann', 'Herrn Bernd Ahlrichs Frau Okka Tiedemann', 'Bernd Ahlrichs        Okka Tiedemann        Wiebo Hinrichs', '  Bernd Ahlrichs        Dr. Okka Tiedemann.', 'Vermieter            Mieter\nBernd Ahlrichs        Okka Tiedemann'];
const offenZ = PAARE.filter((x) => { for (const s of [x, `Mietvertrag vom 01.03.2026\n\n${x}\n\nEnde.`]) { const r = verdecke(s, leerP); if (/Bernd|Ahlrichs|Okka|Tiedemann|Mara|Wiebo|Hinrichs/.test(r.text) || r.leck || r.gestoppt || zurueck(r) !== s) return true; } return false; });
ok('Zwei Namen in einer Zeile: beide ganz verdeckt, der Rückweg stimmt', !offenZ.length, offenZ.map((x) => verdecke(x, leerP).text).join(' | '));
const anr = verdecke('Herr Bernd Ahlrichs        Frau Okka Tiedemann', leerP), spaeter = verdecke('Bernd Ahlrichs        Okka Tiedemann\n\nTiedemann zahlt die Miete.', leerP);
ok('Zwei Namen in einer Zeile: Anrede und Abstand bleiben stehen, jeder Name hat seinen Platzhalter', anr.text === 'Herr ⟦NAME-1⟧        Frau ⟦NAME-2⟧', sagt(anr));
ok('Zwei Namen in einer Zeile: der zweite Nachname ist auch später allein verdeckt', !/Tiedemann/.test(spaeter.text), sagt(spaeter));
const spaltOk = ['Bernd Ahlrichs        Datum Unterschrift', 'Bernd Ahlrichs        Kiel, 03.03.2026', `${FIRMA}        Bernd Ahlrichs`].filter((x) => { const r = verdecke(x, leerP); return /Bernd|Ahlrichs/.test(r.text) || r.text.replace(/⟦NAME-\d+⟧/, 'Bernd Ahlrichs') !== x; });
ok('Neben einem Namen bleiben Beschriftung, Ort, Datum und Firma lesbar', !spaltOk.length, spaltOk.map((x) => verdecke(x, leerP).text).join(' | '));
const tab = verdecke('Name\tVorname\tGeburtsdatum\nTiedemann\tOkka\t12.03.1961\nAhlrichs\tBernd\t01.02.1970', leerP), fl = 'Pos   Menge   Preis Netto\n1     2       Blaue Fliesen   14,00';
ok('Tabellen: die Werte sind verdeckt, die Kopfzeile bleibt, eine Preisliste bleibt lesbar', /^Name\tVorname\tGeburtsdatum\n/.test(tab.text) && !/Okka|Tiedemann|Bernd|Ahlrichs|1961|1970/.test(tab.text) && verdecke(fl, leerP).text === fl, sagt(tab));
const zZeit = performance.now(); for (const x of [Array.from({ length: 400 }, () => 'Bernd Ahlrichs        Okka Tiedemann').join('\n'), 'A' + 'a'.repeat(3000) + '  Bernd Ahlrichs', 'x' + ' '.repeat(40000) + 'Bernd Ahlrichs', 'x' + '\t '.repeat(20000) + 'Bernd Ahlrichs']) verdecke(x, leerP);
ok('Zwei Namen in einer Zeile: lange Tabellen und Ketten laufen nicht fest', performance.now() - zZeit < 3000, Math.round(performance.now() - zZeit) + ' ms');
// Fehlertext der Maske kann den Wert enthalten (Fund HS-WPP): nichts geht hinaus, nichts davon wird sichtbar
const LANG = 'Geheimwert'.repeat(5000), wirft = verdecke('Frau Brinkhoff', {}, () => { throw new Error('Invalid regular expression: /' + LANG + '/'); });
ok('Wirft die Maske, geht nichts hinaus, und der Fehlertext nennt den Wert nicht', wirft.gestoppt && wirft.text === '' && !!wirft.leck && !/Geheimwert/.test(JSON.stringify(wirft)), wirft.leck);
let langR; try { langR = H.sicherVerdecken({ maskieren: M.maskieren, P, firmen: S.firmenSchuetzen([]), text: 'Frau Brinkhoff schreibt.', profil: { personen: [LANG], stellen: [], nieVerdecken: [] }, map: {} }); } catch (e) { langR = { text: 'wirft' }; }
ok('Überlanger Eintrag im Profil hält die Maske nicht auf', langR.text === 'Frau ⟦NAME-1⟧ schreibt.', String(langR.leck || langR.text).slice(0, 80));
let langM; try { langM = H.sicherVerdecken({ maskieren: M.maskieren, P, firmen: S.firmenSchuetzen([]), text: 'Frau Brinkhoff schreibt.', profil: { personen: [], stellen: [], nieVerdecken: [] }, map: { '⟦NAME-1⟧': LANG } }); } catch (e) { langM = { text: 'wirft ' + String(e).slice(0, 60) }; }
ok('Überlanger gespeicherter Wert: verdeckt oder angehalten, nie ein Fehler mit dem Wert', langM.gestoppt ? langM.text === '' && !/Geheimwert/.test(langM.leck) : !/Brinkhoff|wirft/.test(langM.text), String(langM.leck || langM.text).slice(0, 80));
const riesig = verdecke('A' + 'a'.repeat(40000) + '  Bernd Ahlrichs', leerP);
ok('Riesiges Wort im Text: angehalten oder verdeckt, nie ein Fehler mit dem Wert', riesig.gestoppt ? riesig.text === '' && !/aaa|Ahlrichs/.test(riesig.leck) : !/Ahlrichs/.test(riesig.text), String(riesig.leck || riesig.text).slice(0, 80));
// Teile verdeckter Doppelnamen (Fund Datei-Organizer über HS5)
for (const [name, text, extra, weg] of [
  ['nach Anrede, ohne Profil', 'Frau Mara Müller-Lüdtke bittet um Rückruf. Lüdtke zahlt morgen, Müller nicht.', { personen: [] }, /Müller|Lüdtke/],
  ['nur der Nachname nach Anrede', 'Sehr geehrte Frau Quasten-Brinkhoff,\ndanke. Brinkhoff kommt, Quasten auch.', { personen: [] }, /Quasten|Brinkhoff/],
  ['Name aus dem Profil, ohne Anrede', 'Mara Müller-Lüdtke war da. Lüdtke zahlt.', { personen: ['Mara Müller-Lüdtke'] }, /Müller|Lüdtke/],
  ['mit besonderem Bindestrich', 'Frau Quasten\u2011Brinkhoff. Brinkhoff kommt.', { personen: [] }, /Quasten|Brinkhoff/],
]) { const r = verdecke(text, extra); ok(`Doppelname, ${name}: auch die einzelnen Teile sind verdeckt, der Rückweg stimmt`, !weg.test(r.text) && !r.leck && zurueck(r) === text, sagt(r)); }
const AMT = 'Rhein-Main-Verkehrsverbund schreibt: Der Main steigt. Kfz-Haftpflicht Versicherung: Die Haftpflicht endet.', amt = verdecke(AMT, { personen: [] });
ok('Doppelname: ein Name mit Bindestrich und ein bloßes Wortpaar machen Allerweltswörter nicht zu Platzhaltern', amt.text === AMT, sagt(amt));
// Strenger seit Familienakte 2.28.138: steht der Name im Profil, sind auch seine Teile verdeckt. Lieber ein Wort zu viel („Main“ bei einem Absender Rhein-Main-…) als ein Nachname lesbar.
const amtP = verdecke(AMT, { personen: ['Rhein-Main-Verkehrsverbund'] });
ok('Doppelname im Profil: auch die Teile verdeckt, der Rest bleibt, der Rückweg stimmt', !/Main/.test(amtP.text) && /Die Haftpflicht endet/.test(amtP.text) && zurueck(amtP) === AMT, sagt(amtP));
ok('Doppelname: die Teile gehen für die nächsten Texte mit hinaus', JSON.stringify(verdecke('Frau Mara Müller-Lüdtke ruft an.', { personen: [] }).teile) === '["Mara Müller-Lüdtke"]');
// Übersetzung und älteres Postfach-Fenster (Modul 25 direkt): Rufnummern als Werte, dieselben Muster wie in der Hülle (23.12.2026)
const fn = (t, name) => (t.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n\\}`)) || [''])[0], huelle = readFileSync(join(R, 'assets/maske-sicher.js'), 'utf8');
for (const name of ['telefonStellen', 'restNummern']) ok(`Wächter: ${name} in index.html ist zeichengleich mit der Hülle`, fn(seite, name).length > 200 && fn(seite, name) === fn(huelle, name));
const rufNummern = vm.runInThisContext(`(() => { ${['telefonStellen', 'restNummern', 'rufNummern'].map((x) => fn(seite, x)).join('\n')}; return rufNummern; })()`), offen25 = [];
for (const a of VOR_NR) for (const b of NRN) for (const c of NACH_NR) { const x = a + b + c, r = P.pseudonymize(x, { values: rufNummern(x), map: {} }); if (r.text.replace('⟦DATUM-1⟧', '03.01.2027') !== a + '⟦TELEFON-1⟧' + c || P.rehydrate(r.text, r.map) !== x) offen25.push(x + ' → ' + r.text); }
ok('Modul 25 mit den Rufnummern aus index.html verdeckt alle 960 Schreibweisen', !offen25.length, offen25.length + ' offen: ' + offen25[0]);
const iban25 = 'IBAN DE89 3704 0044 0532 0130 00, 0171 9876543.', i25 = P.pseudonymize(iban25, { values: rufNummern(iban25), map: {} }); ok('Modul 25: die IBAN bleibt dabei ganz', i25.text === 'IBAN ⟦IBAN-1⟧, ⟦TELEFON-1⟧.', i25.text);
const rumpf = (t) => (t.match(/function mitUrschrift\([\s\S]*?\n\}/) || [''])[0];
ok('Wächter: mitUrschrift in index.html ist zeichengleich mit der Hülle', rumpf(seite).length > 500 && rumpf(seite) === rumpf(readFileSync(join(R, 'assets/maske-sicher.js'), 'utf8')));
const vorbei = [];
for (const ordner of ['assets', 'native', 'modules']) for (const f of readdirSync(join(R, ordner))) if (/\.m?js$/.test(f) && f !== 'maske-sicher.js' && /\bmaskieren\(/.test(readFileSync(join(R, ordner, f), 'utf8'))) vorbei.push(ordner + '/' + f);
if (/\bmaskieren\(/.test(readFileSync(join(R, 'index.html'), 'utf8'))) vorbei.push('index.html');
ok('Wächter: kein KI-Weg ruft maskieren() an der Hülle vorbei auf', !vorbei.length, vorbei.join(', '));
// Personentabellen, Nachnamen mit Vorwort, gelernte Werte (Fund Private Akte über HS5, 23.12.2026)
{ const leer = { personen: [] }, leute = [['Mara Testfeld', '12.03.1980'], ['Okka Tiedemann', '04.11.1975'], ['Bernd Ahlrichs', '1.7.2012']], G = /Mara|Testfeld|Okka|Tiedemann|Bernd|Ahlrichs|12\.03\.1980|04\.11\.1975|1\.7\.2012/;
  for (const [name, z] of [['„ · “', ' · '], ['„ – “', ' – '], ['„ / “', ' / '], ['„ | “', ' | '], ['Tab', '\t'], ['Semikolon', '; ']]) {
    const mit = ['Name', 'Geburtsdatum', 'Ort'].join(z) + '\n', ohneKopf = leute.map((x) => [...x, 'Kiel'].join(z)).join('\n'), einzeln = ['Vorname', 'Nachname', 'geb.'].join(z) + '\n' + leute.map(([a, b]) => [...a.split(' '), b].join(z)).join('\n');
    const e = [mit + ohneKopf, ohneKopf, einzeln].map((x) => verdecke(x, leer)); ok(`Personentabelle mit ${name}: Namen und Geburtstage verdeckt, mit und ohne Kopfzeile, Vor- und Nachname getrennt`, e.every((r) => !G.test(r.text) && !r.leck), e.map((r) => r.text).join(' ‖ '));
    ok(`Personentabelle mit ${name}: der Rückweg gibt das Original`, P.rehydrate(e[1].text, e[1].map) === ohneKopf || M.zurueckfuehren(P, e[1].text, e[1].map).text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, '') === ohneKopf, e[1].text); }
  // Volltext und einzeilige Zusammenfassung zusammen, dazu ein gelernter Name über das Zeilenende: so liest „Mit KI arbeiten“ die Unterlage. Der junge Geburtstag muss gelernt werden.
  { const kind = 'Ruderriege Teilnehmer\nName · Geburtsdatum · Ort\nOkka Tiedemann · 04.11.1975 · Kiel\nWiebold Harkensee · 17.08.2024 · Kiel\nBernd Ahlrichs · 01.07.2012 · Kiel', r = verdecke(kind + '\n' + kind.replace(/\n/g, ' '), { personen: ['Kiel Wiebold Harkensee'] });
    ok('Überschrift „Geburtsdatum“ reicht: auch ein junger Geburtstag gilt als Geburtstag', Object.entries(r.map).some(([k, w]) => /^⟦GEBURTSDATUM/.test(k) && w === '17.08.2024'), JSON.stringify(r.map)); }
  const harmlos = 'Montag – Freitag 8 – 12 Uhr\nBildung · Kultur · Sport\nja / nein\nStrom · 84,00 EUR · 02.11.2026\nHamburg – Berlin – München\nRechnung; 4711; offen'; ok('Aufzählungen mit denselben Zeichen bleiben lesbar', verdecke(harmlos, leer).text === harmlos, verdecke(harmlos, leer).text);
  const termin = `Mara Testfeld · 12.03.${new Date().getFullYear()} · Rechnung`; ok('Ein frisches Datum neben einem Namen ist kein Geburtstag (Rechnung, Termin)', new RegExp(`12\\.03\\.${new Date().getFullYear()}`).test(verdecke(termin, leer).text));
  for (const x of ['Sehr geehrte Frau von der Heide,', 'Frau zu Rantzow kommt.', 'Herrn van den Berg']) ok(`Nachname mit Vorwort nach der Anrede: ${x}`, !/Heide|Rantzow|Berg/.test(verdecke(x, leer).text), verdecke(x, leer).text);
  const vor = verdecke('Bitte ruf quendrik von der Heide an.', { personen: ['quendrik'] }); ok('Vorname verdeckt, Nachname mit Vorwort dahinter: beides ein Platzhalter', !/Heide|von der/.test(vor.text) && Object.values(vor.map).includes('quendrik von der Heide'), JSON.stringify(vor));
  ok('„von der Sparkasse“ hinter einem Namen bleibt lesbar', /von der Sparkasse/.test(verdecke('Bitte ruf quendrik von der Sparkasse an.', { personen: ['quendrik'] }).text));
  const w = verdecke('am 09.03.2025 und 2025-03-09, nicht 109.03.20251', { personen: [], werte: [{ typ: 'GEBURTSDATUM', wert: '09.03.2025' }] }); ok('Gelernter Geburtstag: in beiden Schreibweisen verdeckt, nie mitten in einer Zahl', /^am ⟦GEBURTSDATUM-([12])⟧ und ⟦GEBURTSDATUM-(?!\1)[12]⟧, nicht 109\.03\.20251$/.test(w.text), w.text);
  const teil = verdecke('Konto DE02 1203 0000 0000 2020 51, Ruf 0000 2020 51.', { personen: [], werte: [{ typ: 'TELEFON', wert: '0000 2020 51' }, { typ: 'TELEFON', wert: '2020 51' }] }); ok('Ein gelernter Teilwert zerlegt keine IBAN, allein stehend gilt er', /^Konto ⟦IBAN-1⟧, Ruf ⟦TELEFON-1⟧\.$/.test(teil.text), teil.text);
  const lang = Array.from({ length: 1500 }, (_, i) => `Posten ${i} · ${i},00 EUR · 02.11.2026`).join('\n'), t0 = Date.now(); verdecke(lang, leer); ok('1500 Tabellenzeilen in unter 6 Sekunden', Date.now() - t0 < 6000, `${Date.now() - t0} ms`); console.log(`· 1500 Tabellenzeilen: ${Date.now() - t0} ms`); }
console.log(`Maske sicher: ${n} grün · ${rot} ROT`); process.exit(rot ? 1 : 0);
