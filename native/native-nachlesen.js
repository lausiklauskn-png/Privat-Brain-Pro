/* Erst ablegen, dann lesen (1.0.81, Gerätebefund Klaus 25.12.2026: 557 Briefe, jeder wurde beim Holen sofort gelesen und geprüft, daran hing
   die ganze Übernahme). Beim Holen aus dem Pro-Tresor bekommen PDFs und Bilder nur ihren Eintrag und die Marke `nachlesen`; ist alles
   sicher da, liest diese Schleife Brief für Brief: Text (wenn der Absender keinen mitgegeben hat) und Prüfung. Sie läuft bei dunklem
   Bildschirm weiter, zählt „noch k von n“, lässt sich anhalten und macht nach einem Neustart von selbst weiter.
   `nachlesen` zählt die Versuche (dauerhaft, VOR dem Lesen geschrieben): eine Datei, an der die App zweimal stirbt, hält die übrigen nicht auf.
   Sie bekommt `leseStopp`, zählt als „ohne lesbaren Text“, und „Texterkennung erneut freigeben“ holt sie nach. */
(() => {
  'use strict';
  if (window.PBNachlesen) return;
  const VERSUCHE = 2, ORDNEN = 25;
  const offen = () => (typeof CATALOG === 'undefined' ? [] : CATALOG.filter(r => r.nachlesen));
  const ohneText = r => !r.mail && !String(r.snippet || '').trim();
  /* Bis 1.0.80 sperrte ein Abbruch durch Android die Texterkennung für ALLE weiteren Dateien; solche Briefe tragen diesen Satz im Prüfbericht. */
  const unterbrochen = r => (r.pruefung?.hinweise || []).some(h => /Texterkennung wurde unterbrochen|recognition was interrupted|распознавание прервано|rozpoznawanie przerwano/i.test(h));
  /** Einmal nach dem Update: was aus dem Pro-Tresor kam und keinen Text hat (oder wegen der Sperre nicht gelesen wurde), wird nachgelesen. */
  const ALT = 'pb_nachlesen_alt_v1';
  async function altesVormerken() {
    if (localStorage.getItem(ALT)) return;
    const ausTresor = await ausDemTresor();
    for (const r of CATALOG) if (!r.mail && !r.nachlesen && ausTresor.has(r.hash) && (r.ext === 'pdf' || r.type === 'application/pdf' || IMG_EXT.has(r.ext) || /^image\//.test(r.type || '')) && (ohneText(r) || unterbrochen(r))) {
      r.nachlesen = 1; await idbFelder(r.hash, { nachlesen: 1 });
    }
    localStorage.setItem(ALT, '1');
  }
  const melden = () => window.dispatchEvent(new Event('pb-nachlesen'));
  /** Ließ sich der Eintrag nicht speichern (voller oder gestörter Speicher), hält das Lesen an und sagt es; jeder weitere Brief ginge ebenso verloren. */
  const sichern = async tun => { try { await tun(); } catch (e) { throw Object.assign(new Error('Speichern: ' + (e?.message || e)), { speicher: true }); } };
  let grund = '';   // 'voll' = angehalten, weil sich nichts speichern ließ
  let laeuft = null, halt = false, angehalten = false; /* angehalten: von dir, dann startet das Weiterlesen beim Öffnen nicht dagegen an */ const fern = new Set();   // fern: Original gerade nicht erreichbar, in dieser Sitzung nicht noch einmal
  const warten = ms => new Promise(r => setTimeout(r, ms));

  async function einer(rec, ki) {
    const file = await window.resolveFile?.(rec).catch(() => null);
    if (!file) { fern.add(rec.hash); return; }
    const versuch = Number(rec.nachlesen) || 1;
    if (versuch <= VERSUCHE) {
      rec.nachlesen = versuch + 1;
      await sichern(() => idbFelder(rec.hash, { nachlesen: rec.nachlesen })).catch(e => { rec.nachlesen = versuch; throw e; });   // zählt nicht als Versuch
      if (versuch > 1) window.PBOCR?.nochmal?.(rec.hash);   // der abgebrochene erste Versuch hat die Datei gesperrt
      window.PBOCR?.fuerBrief?.(rec.hash);
      const leer = ohneText(rec), gesperrt = unterbrochen(rec);
      if (leer) {
        const war = suggestCategory(rec.name, ''), gelesen = await readContent(file, await file.arrayBuffer(), ki);
        if (textNachtragen(rec, gelesen.text)) {
          rec.via = gelesen.via; delete rec.kern;
          if (!rec.bereich && rec.category === war) rec.category = suggestCategory(rec.name, gelesen.text);
        }
        if (gelesen.needsCap) rec.needsCap = true;
        if (gelesen.kiEntfernt?.length) KiReinigung.vermerken(rec, gelesen.kiEntfernt, 'Mistral OCR');
      }
      // Foto mit Aufnahmedaten, dessen Schrift wegen der Sperre fehlt: hier trägt die Prüfung den Text nach. Sonst bleibt der Text, wie er ist.
      if (!rec.pruefung || gesperrt) await window.PBCheck?.checkFile?.(file, rec, { reindex: gesperrt && !leer });
    }
    const vorher = { leseStopp: rec.leseStopp, leseOhne: rec.leseOhne };
    if (versuch > VERSUCHE || unterbrochen(rec)) rec.leseStopp = 1; else delete rec.leseStopp;
    // Am Eintrag gemerkt, damit ein zweites Lesen ihn nicht noch einmal zählt. Ein Foto ohne Schrift ist nichts Fehlendes; ein Foto, dessen Lesen zweimal abbrach, schon.
    if (rec.leseStopp || ohneText(rec) && !/^image\//.test(rec.type || '') && !IMG_EXT.has(rec.ext)) rec.leseOhne = 1; else delete rec.leseOhne;
    delete rec.nachlesen;
    // Nicht gespeichert: Der Brief ist weiter offen, der gelesene Text bleibt im Speicher und muss nicht noch einmal gelesen werden.
    await sichern(() => idbPutDa(rec)).catch(e => { rec.nachlesen = versuch; for (const k of ['leseStopp', 'leseOhne']) if (vorher[k]) rec[k] = vorher[k]; else delete rec[k]; throw e; });
  }
  /** Briefe aus dem Pro-Tresor ohne Titel bekommen „Art · Absender · Datum“ aus ihrem gelesenen Text (organizer-eingang.js, ersatzTitel).
   *  Kommen die Angaben des Absenders später doch, gelten die. Eigene Dateien behalten ihren Namen. */
  async function benennen() {
    const ohne = CATALOG.filter(r => !r.mail && !r.titel && !r.titelVonHand && !r.organizer && !r.nachlesen && r.kern?.art && r.kern?.absender); if (!ohne.length) return 0;
    const OE = await import(new URL('assets/organizer-eingang.js', document.baseURI).href), ausTresor = await ausDemTresor(); let n = 0;
    for (const r of ohne) if (ausTresor.has(r.hash)) { /* Einordnung aus 1.0.80: sagt noch nicht, ob das Datum aus dem Text ist */ if (r.kern.datumSicher === undefined && window.PBSortierkern) { r.kern = PBSortierkern.felder(r); await idbFelder(r.hash, { kern: r.kern }); } const t = OE.ersatzTitel(r); if (t) { r.titel = t; r.titelAus = t; await idbFelder(r.hash, { titel: t, titelAus: t }); /* titelAus = der Ersatz selbst: steht inzwischen etwas anderes da, ist es deins */ n++; } }
    if (n) { refreshAll(); window.PBWorkspace?.refresh?.(); } return n;
  }
  const ausDemTresor = async () => new Set((await idbGetAll('proUebergaben')).filter(r => r.kind === 'eingang' && r.stand === 'gespeichert').flatMap(r => r.hashes || []));
  window.addEventListener('pb-kern-geordnet', () => void benennen().catch(() => {}));
  const ordnen = () => { rebuildIndex(); refreshAll(); window.PBWorkspace?.refresh?.(); void window.PBSortierkern?.nachordnen?.(); void embedBackfill(); };

  async function lauf() {
    const naechster = () => { const a = offen().filter(r => !fern.has(r.hash)); return a.find(ohneText) || a[0]; };   // erst, was noch gar keinen Text hat
    const beschaeftigt = () => window.PBSammelt || (typeof signing !== 'undefined' && signing);
    while (!halt && beschaeftigt()) await warten(400);   // erst dann die eigene Zeile zeigen: solange geholt wird, zählt oben das Holen
    if (halt || !naechster()) return { gelesen: 0, ohneText: 0 };
    const e = { gelesen: 0, ohneText: 0, ohneKarte: 0 }, ki = KiReinigung.reiniger(), zahl = () => offen().filter(r => !fern.has(r.hash)).length;
    const hole = window.PBHolen?.beginnen({ art: 'lesen', gesamt: zahl(), wach: false, abbrechen: anhalten });
    const zeile = window.PBActivity?.start({ vorrang: true, label: () => hole ? hole.text() : '', percent: () => hole ? hole.prozent() : 0, stop: { label: () => window.PBHolen.wort('anhaltenLesen'), tun: anhalten } });
    try {
      for (let rec; !halt && (rec = naechster());) {
        if (beschaeftigt()) { await warten(400); continue; }   // Holen und Hinzufügen gehen vor
        hole?.gesamtWird(e.gelesen + zahl()); zeile?.update({});
        const stand = rec.leseOhne || rec.leseStopp ? 1 : 0;   // schon einmal als „ohne lesbaren Text“ gezählt (leseStopp: Briefe aus 1.0.81 tragen leseOhne noch nicht)
        try { await einer(rec, ki); } catch (fehler) { if (fehler?.speicher) { grund = 'voll'; diag('✗ Nachlesen: ' + rec.name + ' — ' + fehler.message); break; } fern.add(rec.hash); diag('✗ Nachlesen: ' + rec.name + ' — ' + (fehler?.message || fehler)); } finally { window.PBOCR?.fuerBrief?.(); }
        const mehr = rec.nachlesen ? 0 : (rec.leseOhne ? 1 : 0) - stand;
        // Gleich in die Schlussmeldung schreiben: beendet Android die App im Leselauf, fehlte die Zahl sonst.
        e.ohneText += mehr; if (mehr && !window.PBHolen?.nachtragen(mehr)) e.ohneKarte += mehr;
        e.gelesen++; hole?.fertig(e.gelesen); melden();
        if (e.gelesen % ORDNEN === 0) ordnen();
        await warten(0);
      }
    } finally { zeile?.finish(); hole?.ende(); if (e.gelesen) { ordnen(); captionBackfill(); } window.PBHolen?.nachtrag(e.ohneKarte); window.renderOcrFlag?.(); }
    return e;
  }
  /** Weiterlesen (aus einem Tipp oder von selbst); ein zweiter Aufruf hängt sich an den laufenden. Wird der gerade erst angehalten (er liest
   *  seinen Brief noch zu Ende), geht es danach weiter – sonst täte „Weiter lesen“ gleich nach „Lesen anhalten“ nichts. */
  let wieder = null;
  /** nochmal: „Weiter lesen“ von dir. Dann kommt auch wieder dran, was vorhin nicht erreichbar war. */
  function lesen({ nochmal = false } = {}) {
    if (nochmal) fern.clear();
    if (laeuft && halt) { angehalten = false; wieder ||= laeuft.catch(() => {}).then(() => { wieder = null; return angehalten ? null : lesen(); }); melden(); return wieder; }
    if (!laeuft) { halt = angehalten = false; grund = ''; melden(); laeuft = lauf().finally(() => { laeuft = null; melden(); }); } return laeuft;
  }
  function anhalten() { halt = angehalten = true; melden(); }

  window.PBNachlesen = Object.freeze({ lesen, benennen, anhalten, offen: () => offen().length, laeuft: () => !!laeuft && !halt || !!wieder && !angehalten, grund: () => grund, gestoppt: () => typeof CATALOG !== 'undefined' && CATALOG.some(r => r.leseStopp) });
  // „Texterkennung erneut freigeben“ in den Einstellungen: was deshalb ohne Text blieb, wird jetzt wirklich gelesen.
  window.addEventListener('pb-ocr-freigegeben', async () => {
    for (const r of typeof CATALOG === 'undefined' ? [] : CATALOG) if (!r.mail && !r.nachlesen && (r.leseStopp || ohneText(r) && unterbrochen(r))) { r.nachlesen = 1; await idbFelder(r.hash, { nachlesen: 1 }).catch(() => {}); }
    if (offen().length) void lesen();
  });
  const start = async () => { if (typeof db !== 'undefined' && db && window.PBOriginals && CATALOG.length) { await altesVormerken().catch(() => {}); void benennen().catch(() => {}); if (offen().length && !angehalten) void lesen(); } else if (++n < 40) setTimeout(start, 500); };
  let n = 0; setTimeout(start, 2500);
})();
