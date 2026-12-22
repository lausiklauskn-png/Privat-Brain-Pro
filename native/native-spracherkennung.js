/* Spracherkennung auf dem Gerät (Whisper) neben dem Sprachfenster des Systems, mit gemeinsamer Ablage der Modelle
   (Nachtsitzung 01.12.2026; Bauregel Sage docs/BAUREGEL_WHISPER_ABLAGE.md und components/21_spracheingabe.md § „Dritter Weg“).
   Rechnungen, Laden, Aufnahme und Ablage stehen im Sprach-Kern (vendor/sprachkern/, byte-gleich aus dem Küchen-Kern von Mein
   Rezeptbuch, nie von Hand ändern). Hier stehen nur die Gruppe „Spracherkennung“ in den Einstellungen, das Testfeld und die Wahl
   fürs Diktat (native-speech.js fragt PBSpracherkennung.wahl()).
   Entscheidungen: ab Werk das System (Android: Google-Sprachfenster, Windows: SAPI); „Auf dem Gerät“ erst wählbar, wenn eine Stufe
   da ist; Stille geht nie ans Modell; fehlt etwas, hört wieder das System (fail-soft); Erklärungen hinter ⓘ, anfangs zu; nur
   gemessene Werte im Testfeld. Ablage nur in der Android-APK (Plugin ModellAblage); unter Windows im Speicher der App. */
(() => {
  'use strict';
  if (window.PBSpracherkennung) return;
  const plugin = window.Capacitor?.Plugins?.ProSpeech;
  const platform = window.Capacitor?.getPlatform?.() || '';
  const SYSTEM = platform === 'windows' ? 'Windows' : 'Google';
  const APP = 'Private Brain Pro', MERK = 'pb_sprache_v1', WEITER = 'pb_sprache_weiter_v1';
  const BASIS = new URL('vendor/sprachkern/', document.baseURI).href;
  let kern = null;
  const laden = () => kern || (kern = Promise.all(['spracherkennung', 'modellablage', 'sprache'].map((n) => import(BASIS + n + '.mjs')))
    .then(([SE, MA, SP]) => ({ SE, MA, SP })).catch((f) => { kern = null; throw f; }));
  let K = null;   /* geladener Kern */
  const spr = () => String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
  const L = (de, en) => (K ? K.SP.text(spr(), de, en) : (spr() === 'de' ? de : en));
  const F = (m, ...w) => String(m).replace(/\{(\d)\}/g, (_, i) => (w[+i] == null ? '' : String(w[+i])));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const note = (m) => (typeof window.toast === 'function' ? window.toast(m) : console.log(m));
  const gb = () => { const n = Number(navigator.deviceMemory); return Number.isFinite(n) && n > 0 ? n : null; };
  const MODELL = { klein: 'Whisper base', mittel: 'Whisper small', gross: 'Whisper large-v3-turbo' };
  const FOLGE = ['klein', 'mittel', 'gross'];

  let E = { weg: 'system', stufe: 'mittel', jeSprache: {} };
  /* Klaus 02.12.2026 (Muster Familienbüro): dritte Wahl „Android“ – Androids Erkennung ohne Fenster (Plugin AndroidDiktat). Nur in der
     Android-App; ab Werk dort gewählt. Eine Fassung, die „android“ nicht kennt (ältere Private Akte), nimmt Google. */
  const androidDa = () => !!window.PBAndroidDiktat?.androidMoeglich?.();
  let gemerkt = false;
  try { const v = JSON.parse(localStorage.getItem(MERK) || 'null'); if (v && typeof v === 'object') { E = { ...E, ...v, jeSprache: v.jeSprache || {} }; gemerkt = true; } } catch { /* privat */ }
  if (!gemerkt && androidDa()) E.weg = 'android';
  /** Hört „Android“ (ohne Fenster)? Im Browser und unter Windows nie. */
  const android = () => E.weg === 'android' && androidDa();
  const sichern = () => { try { localStorage.setItem(MERK, JSON.stringify(E)); } catch { /* nur Komfort */ } };
  const da = { klein: false, mittel: false, gross: false }, platz = {}, ab = { gewaehlt: false, ort: '', von: {}, bedeutung: '' };
  let nativ = null, laedt = null, bereitGeprueft = false;
  const T = { sprache: '', nr: 0, eigen: null, laeuft: '', zeilen: [] };
  const irgendeine = () => FOLGE.some((x) => da[x]);
  const isolation = (an) => { try { window.Capacitor?.Plugins?.ModellAblage?.isolation?.({ an }); } catch { /* ältere Hülle */ } };

  /* ---------- Stand ---------- */
  async function stand() {
    K = await laden(); const { SE, MA } = K;
    nativ = nativ || MA.nativAndroid();
    if (nativ) { try { const s = await nativ.stand(); ab.gewaehlt = !!s.gewaehlt; ab.ort = s.ort || ''; } catch { ab.gewaehlt = false; } }
    SE.ABLAGE.basis = ab.gewaehlt ? nativ.url(MA.WHISPER_ORDNER) + '/' : ''; SE.ABLAGE.unter = {}; SE.ABLAGE.groesse = {};
    if (ab.gewaehlt) for (const x of FOLGE) { const p = MA.paket(x);
      try { if ((await MA.vorhanden(nativ, p)) === 'ja') { SE.ABLAGE.unter[x] = p.unter; SE.ABLAGE.groesse[x] = MA.paketGroesse(p); ab.von[x] = await MA.geladenVon(nativ, p); } } catch { /* Ordner nicht lesbar */ } }
    for (const x of FOLGE) { da[x] = await SE.stufeDa(x); platz[x] = da[x] ? await SE.belegt(x) : 0; }
    ab.bedeutung = '';
    try { const s = await window.Capacitor?.Plugins?.ProSemantic?.getState?.(); if (s) ab.bedeutung = s.ablage ? 'ablage' : s.installed ? 'app' : 'nein'; } catch { /* ohne Schalter */ }
    if (E.weg === 'geraet' && !da[E.stufe]) { const ers = FOLGE.find((x) => da[x]); if (ers) E.stufe = ers; else E.weg = 'system'; sichern(); }
    bereitGeprueft = true;
  }
  const bereit = () => E.weg === 'geraet' && da[E.stufe];

  /* ---------- „Modell arbeitet“: drei drehende Punkte mit laufender Zeit, ohne Neuzeichnen ---------- */
  const denkZeit = new WeakMap();
  function denkt(anker, text) {
    if (!anker) return;
    let d = anker.nextElementSibling?.classList?.contains('pb-denkt') ? anker.nextElementSibling : null;
    if (!text) { if (d) { clearInterval(denkZeit.get(d)); d.remove(); } return; }
    if (!d) { d = document.createElement('span'); d.className = 'pb-denkt'; d.setAttribute('role', 'status');
      d.innerHTML = '<span class="pb-denkt-punkte" aria-hidden="true"><i></i><i></i><i></i></span><span class="pb-denkt-text"></span>'; anker.after(d); }
    const t0 = Date.now(), tx = d.querySelector('.pb-denkt-text');
    clearInterval(denkZeit.get(d));
    const male = () => { tx.textContent = text + ' ' + Math.floor((Date.now() - t0) / 1000) + ' s'; };
    male(); denkZeit.set(d, setInterval(male, 1000));
  }

  /* ---------- Diktat: Wahl und Erkennung ---------- */
  let lauf = null;
  const ERKENNT_GRENZE = () => { try { const n = +localStorage.getItem('pb_sr_grenze_ms'); if (n > 0) return n; } catch { /* ohne Speicher */ } return 120000; };
  /** Gilt „Auf dem Gerät“ für diese Sprache? (synchron, für native-speech.js) */
  function wahl(sprache) {
    if (!K || !bereitGeprueft || E.weg !== 'geraet') return false;
    return K.SE.wegFuer(sprache || 'de', { ...E, weg: 'geraet' }, da[E.stufe]) === 'geraet';
  }
  /* Aufnahme mit sicherem Ende (Befund WPP/FA/DO/PA, 22.12.2026; Vorlage Workflow PDF Pro native-sprache.mjs). Der gepinnte Sprach-Kern
     verschluckt einen Stopp, der kommt, bevor das Mikrofon offen ist: danach blieb es AN und nichts wurde je fertig. Hier: Stopp vor dem
     Öffnen beendet sofort (leerer Ton = „nichts gehört“), und ein Mikrofon, das danach noch aufgeht, geht im selben Augenblick wieder zu.
     Scheitert der Kern nach dem Öffnen, geht es ebenfalls zu. */
  function aufnehmenSicher(o = {}) {
    const medien = navigator.mediaDevices; let zu = false, strom = null, leer;
    const schliessen = (s) => { if (s) for (const t of s.getTracks()) t.stop(); };
    const vorher = new Promise((gut) => { leer = () => gut({ audio: new Float32Array(0), rate: 16000, sek: 0 }); });
    const kern = K.SE.aufnehmen({ ...o, medien: medien && typeof medien.getUserMedia === 'function' ? { getUserMedia: async (c) => {
      const s = await medien.getUserMedia(c);
      if (zu) { schliessen(s); throw new DOMException('beendet', 'AbortError'); }
      strom = s; return s; } } : undefined });
    kern.fertig.catch(() => schliessen(strom));   /* nach einem frühen Stopp wartet sonst niemand mehr darauf */
    return { fertig: Promise.race([kern.fertig, vorher]), stopp: () => { zu = true; if (strom) kern.stopp(); else leer(); } };
  }
  /** Die Erlaubnis-Abfrage, abbrechbar: true/false = Antwort, null = inzwischen gestoppt. setzen(griff) bekommt den Griff zum Stoppen. */
  function erlaubnis(wo, setzen) {
    return new Promise((gut, schlecht) => {
      setzen({ stop: () => gut(null), stopp: () => gut(null) });
      K.MA.mikroErlaubnis({ wo, schluessel: WEITER, vorher: K.SE.freigeben }).then(gut, schlecht);
    });
  }
  /** Erkennt mit Whisper. Zurück: Text ('' = nichts gehört). Wirft bei Fehlern (dann hört das System). */
  async function erkennen({ language = 'de-DE', anker } = {}) {
    const { SE } = K; let warten = null;
    const darf = await erlaubnis('diktat', (g) => { lauf = warten = g; }).finally(() => { if (lauf === warten) lauf = null; });
    if (darf === null) return '';   /* während der Abfrage gestoppt: das Mikrofon geht nicht mehr auf */
    if (!darf) throw Object.assign(new Error('not-allowed'), { code: 'not-allowed' });
    const phase = { hoert: L('Hört zu …', 'Listening …'), laedt: L('Modell lädt …', 'Model is loading …'), erkennt: L('Modell erkennt …', 'Model is recognising …') };
    /* Klaus 02.12.2026 (Gerätetest Private Akte: „Modell erkennt … 485 s“): der Kern kehrt beim Erkennen manchmal nicht zurück und lässt
       sich dort nicht anhalten. Nach GRENZE löst sich das Diktat vom Kern (späte Antworten zählen nicht), die Anzeige geht weg, und
       native-speech.js lässt das System zuhören. Laden hat keine Grenze (der erste Download darf dauern). */
    let los = false, grenze = null, ende = null;
    const Klasse = SE.geraetErkennung({ stufe: E.stufe, aufnahme: aufnehmenSicher, beiPhase: (p) => { if (los) return; denkt(anker, phase[p] || '');
      if (p === 'erkennt') { clearTimeout(grenze); grenze = setTimeout(() => ende && ende(), ERKENNT_GRENZE()); } } });
    return await new Promise((gut, schlecht) => {
      const r = new Klasse(); r.lang = language; let text = '', fehler = null;
      ende = () => { if (los) return; los = true; clearTimeout(grenze); if (lauf === r) lauf = null; denkt(anker, ''); try { r.abort(); } catch { /* hängt im Kern */ }
        schlecht(Object.assign(new Error('zu-lange'), { code: 'zu-lange' })); };
      r.onresult = (ev) => { if (!los) text = String(ev.results[0][0].transcript || ''); };
      r.onerror = (ev) => { if (!los && ev.error !== 'no-speech') fehler = Object.assign(new Error(ev.message || ev.error), { code: ev.error }); };
      r.onend = () => { if (los) return; los = true; clearTimeout(grenze); if (lauf === r) lauf = null; denkt(anker, ''); if (fehler) schlecht(fehler); else gut(text); };
      lauf = r; r.start();
    });
  }
  const stopp = () => { if (lauf) { lauf.stop(); return true; } return false; };

  /* ---------- Gruppe in den Einstellungen ---------- */
  const stil = `
.pb-sr .pb-sr-zeile{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid var(--line)}
.pb-sr .pb-sr-zeile>span:first-child{flex:1 1 180px;min-width:0}
.pb-sr small{display:block;color:var(--mut);font-size:.85rem}
.pb-sr .pb-sr-marke{font-style:normal;color:var(--mut)} .pb-sr .pb-sr-marke.warn{color:var(--warn)}
.pb-sr .pb-sr-wahl{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}
.pb-sr .pro-knopf[aria-checked="true"],.pb-sr .pro-knopf[aria-pressed="true"]{border-color:var(--acc);color:var(--acc);font-weight:600}
.pb-sr .pb-sr-hin{color:var(--mut);font-size:.88rem;margin:4px 0}
.pb-sr .pb-sr-satz{font-style:italic;margin:6px 0;overflow-wrap:anywhere}
.pb-sr textarea{width:100%;box-sizing:border-box}
.pb-sr .pb-sr-karten{display:grid;gap:6px;margin-top:6px}
.pb-sr .pb-sr-karte{border:1px solid var(--line);border-radius:var(--radius-sm,6px);padding:6px 8px;background:var(--card)}
.pb-sr .pb-sr-karte p{margin:2px 0;overflow-wrap:anywhere}
.pb-sr .pb-sr-zahlen{display:flex;gap:10px;flex-wrap:wrap;color:var(--mut);font-size:.85rem}
.pb-sr details>summary{cursor:pointer;padding:4px 0}
.pb-sr .pb-sr-weg{width:28px;height:28px;padding:0}
.pb-denkt{display:inline-flex;align-items:center;gap:6px;font-size:.85rem;color:var(--mut);margin-left:6px}
.pb-denkt-punkte{display:inline-block;position:relative;width:16px;height:16px;animation:pb-denkt-dreh 1s linear infinite}
.pb-denkt-punkte i{position:absolute;width:4px;height:4px;border-radius:50%;background:currentColor}
.pb-denkt-punkte i:nth-child(1){left:6px;top:0}.pb-denkt-punkte i:nth-child(2){left:0;top:10px}.pb-denkt-punkte i:nth-child(3){left:12px;top:10px}
@keyframes pb-denkt-dreh{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.pb-denkt-punkte{animation:none}}`;
  const muell = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  let box = null, rumpf = null;

  function stufeZeile(x) {
    const { SE } = K, u = SE.speicherUrteil(x, gb()), jetzt = E.weg === 'geraet' && E.stufe === x;
    const marke = x === 'mittel' ? ` <em class="pb-sr-marke">· ${L('empfohlen', 'recommended')}</em>` : u === 'knapp' || u === 'zu-wenig'
      ? ` <em class="pb-sr-marke warn">· ${u === 'knapp' ? L('knapp', 'tight') : L('zu wenig Speicher', 'too little memory')}</em>` : '';
    const unter = laedt && laedt.stufe === x ? F(L('wird geladen: {0} %', 'loading: {0} %'), Math.round(laedt.anteil * 100))
      : da[x] && SE.ABLAGE.unter[x] ? F(L('im Ordner · {0} MB', 'in the folder · {0} MB'), SE.mb(platz[x])) + (ab.von[x] ? ' · ' + F(L('geladen von {0}', 'loaded by {0}'), ab.von[x]) : '')
      : da[x] ? F(L('geladen · belegt {0} MB', 'loaded · uses {0} MB'), SE.mb(platz[x])) : F(L('{0} · Download {1} MB', '{0} · download {1} MB'), MODELL[x], SE.mb(SE.ladeGroesse(x)));
    const knoepfe = laedt && laedt.stufe === x ? '' : da[x]
      ? (jetzt ? `<span>${L('in Gebrauch', 'in use')}</span>` : `<button type="button" class="pro-knopf" data-sr="nehmen" data-st="${x}">${L('Nehmen', 'Use')}</button>`)
        + `<button type="button" class="pro-knopf pb-sr-weg" data-sr="loeschen" data-st="${x}" title="${esc(L('Löschen', 'Delete'))}" aria-label="${esc(F(L('{0} löschen', 'Delete {0}'), SE.stufenName(x, spr())))}">${muell}</button>`
      : `<button type="button" class="pro-knopf" data-sr="laden" data-st="${x}" ${laedt ? 'disabled' : ''}>${L('Herunterladen', 'Download')}</button>`;
    return `<div class="pb-sr-zeile" data-sr-stufe="${x}"><span>${esc(SE.stufenName(x, spr()))}${marke}<small>${esc(unter)}</small></span>${knoepfe}</div>`;
  }
  function ablageTeil() {
    if (!nativ) return '';
    const { MA } = K;
    const bed = ab.bedeutung === 'ablage' ? L('Bedeutungsmodell: im Ordner', 'Meaning model: in the folder') : ab.bedeutung === 'app' ? L('Bedeutungsmodell: im Speicher dieser App', 'Meaning model: in this app’s storage') : '';
    return `<div class="pb-sr-zeile" data-sr-ablage><span>${L('Ablage', 'Storage place')}<small>${ab.gewaehlt ? esc(F(L('„{0}“ in „{1}“', '“{0}” in “{1}”'), MA.WHISPER_ORDNER, ab.ort || '?')) : L('Speicher dieser App', 'This app’s storage')}${bed ? ' · ' + esc(bed) : ''}</small></span>`
      + `<button type="button" class="pro-knopf" data-sr="ablage" ${laedt ? 'disabled' : ''}>${L('Ablage wählen', 'Choose place')}</button></div>`
      + (ab.gewaehlt ? `<p class="pb-sr-hin">${esc(F(L('Das Modell liegt in „{0}“ und bleibt beim Deinstallieren erhalten. Löschen über den Mülleimer oder die Datei-App.', 'The model is in “{0}” and stays when the app is uninstalled. Delete with the bin or the Files app.'), ab.ort || MA.WHISPER_ORDNER))}</p>`
        : `<p class="pb-sr-hin">${L('Lege einen Ordner „KI-Modelle“ an und wähle ihn. Alle Apps wählen denselben.', 'Create a folder “KI-Modelle” and choose it. All apps choose the same one.')}</p>`);
  }
  function testfeld() {
    const { SE } = K, sp = T.sprache || (spr() === 'de' ? 'de' : spr()), satz = T.eigen != null ? T.eigen : SE.probesatz(sp, T.nr, 'kueche');
    const geladen = FOLGE.filter((x) => da[x]);
    const karte = (z) => `<div class="pb-sr-karte" data-sr-karte="${z.weg}"><strong>${esc(z.name)}</strong>${z.text != null
      ? `<p dir="auto">${esc(z.text || '—')}</p><div class="pb-sr-zahlen"><span>${L('Dauer', 'Time')}: ${(z.ms / 1000).toFixed(1)} s</span><span>${L('Trefferquote', 'Match rate')}: ${Math.round(z.quote * 100)} %</span>${z.kerne ? `<span>${L('Kerne', 'Cores')}: ${z.kerne}</span>` : ''}${z.platz ? `<span>${L('Platz', 'Storage')}: ${z.platz} MB</span>` : ''}</div>`
        + (z.weg !== 'system' ? `<button type="button" class="pro-knopf" data-sr="test-nehmen" data-st="${z.weg}">${z.weg === 'android' ? L('Diese Erkennung nehmen', 'Use this recognition') : L('Diese Stufe nehmen', 'Use this level')}</button>` : '')
      : `<p class="pb-sr-hin">${esc(z.hinweis || '')}</p>`}</div>`;
    const sprachen = ['de', 'en', 'ru', 'pl', 'fr', 'es', 'it', 'pt', 'tr', 'uk'];
    return `<details class="pb-sr-test" ${T.offen ? 'open' : ''} data-sr-test><summary>${L('Testfeld', 'Test field')}</summary>
      <div class="pb-sr-wahl"><select data-sr="test-sprache" aria-label="${esc(L('Sprache des Satzes', 'Language of the sentence'))}">${sprachen.map((c) => `<option value="${c}" ${c === sp ? 'selected' : ''}>${c.toUpperCase()}</option>`).join('')}</select>
        <button type="button" class="pro-knopf" data-sr="satz" data-w="anders">${L('Anderer Satz', 'Other sentence')}</button>
        <button type="button" class="pro-knopf" data-sr="satz" data-w="eigen" aria-pressed="${T.eigen != null}">${L('Eigener Satz', 'Own sentence')}</button></div>
      ${T.eigen != null ? `<textarea rows="2" dir="auto" data-sr-eigen data-no-dictate aria-label="${esc(L('Eigener Satz', 'Own sentence'))}">${esc(T.eigen)}</textarea>` : `<p class="pb-sr-satz" dir="auto">„${esc(satz)}“</p>`}
      <div class="pb-sr-wahl" data-sr-los>${T.laeuft === 'whisper-hoert' || T.laeuft === 'android-hoert' ? `<button type="button" class="pro-knopf" data-pro-haupt data-sr="test-fertig">${L('Fertig', 'Done')}</button><span>${T.laeuft === 'android-hoert' ? L('Android hört zu …', 'Android is listening …') : L('Whisper hört zu …', 'Whisper is listening …')}</span>`
        : T.laeuft ? `<span>${T.laeuft === 'system' ? F(L('{0} hört zu …', '{0} is listening …'), SYSTEM) : L('Rechnet …', 'Computing …')}</span>`
        : `<button type="button" class="pro-knopf" data-sr="test-los" data-weg="system" ${plugin ? '' : 'disabled'}>${SYSTEM}</button>${androidDa() ? '<button type="button" class="pro-knopf" data-sr="test-los" data-weg="android">Android</button>' : ''}<button type="button" class="pro-knopf" data-sr="test-los" data-weg="whisper" ${geladen.length ? '' : 'disabled'}>Whisper</button>`}</div>
      <p class="pb-sr-hin">${esc(F(L('Tippe auf „{0}“ und sprich den Satz. Danach „Whisper“: sprechen, dann „Fertig“. Nichts läuft gleichzeitig. Nur gemessene Werte; {0}: Dauer vom Tipp bis zum Text mit Sprechen, Whisper: Rechenzeit.', 'Tap “{0}” and say the sentence. Then “Whisper”: speak, then “Done”. Nothing runs at the same time. Only measured values; {0}: time from tap to text including speaking, Whisper: computing time.'), SYSTEM))}</p>
      <div class="pb-sr-karten">${T.zeilen.map(karte).join('')}</div></details>`;
  }
  function zeichne() {
    if (!rumpf || !K) return;
    const { SE } = K, f = rumpf.querySelector('[data-sr-eigen]'); if (f) T.eigen = f.value;
    const t = rumpf.querySelector('[data-sr-test]'); if (t) T.offen = t.open;
    const andr = android(), sys = E.weg !== 'geraet' && !andr;
    rumpf.innerHTML = `<div class="pb-sr-wahl" role="radiogroup" aria-label="${esc(L('Spracherkennung', 'Speech recognition'))}">
        <button type="button" class="pro-knopf" role="radio" aria-checked="${sys}" data-sr="weg" data-weg="system">${SYSTEM}</button>
        ${androidDa() ? `<button type="button" class="pro-knopf" role="radio" aria-checked="${andr}" data-sr="weg" data-weg="android">Android</button>` : ''}
        <button type="button" class="pro-knopf" role="radio" aria-checked="${E.weg === 'geraet'}" data-sr="weg" data-weg="geraet" ${irgendeine() ? '' : 'disabled'}>${L('Auf dem Gerät', 'On the device')}</button>
        ${irgendeine() ? '' : `<small>${L('„Auf dem Gerät“ wird wählbar, sobald eine Stufe da ist.', '“On the device” becomes available once a level is there.')}</small>`}</div>
      <div class="pb-sr-zeile" data-sr-geraet><span>${L('Dieses Gerät', 'This device')}<small>${esc(SE.urteilText(SE.speicherUrteil(E.stufe, gb()), gb(), spr()))}</small></span></div>
      ${FOLGE.map(stufeZeile).join('')}${ablageTeil()}${testfeld()}`;
  }
  function mount() {
    const panel = document.getElementById('panel-settings');
    if (!panel || document.getElementById('pb-spracherkennung')) return !!panel;
    if (!document.getElementById('pb-sr-stil')) { const s = document.createElement('style'); s.id = 'pb-sr-stil'; s.textContent = stil; document.head.append(s); }
    const hilfe = L('Welche Erkennung schreibt, was du ins Mikrofon sprichst. System: das Sprachfenster des Geräts (unter Android Google, braucht Netz). Android (nur in der App): die Erkennung des Geräts ohne Fenster, wie die Spracheingabe der Tastatur; sie hört, bis du noch einmal tippst, Pausen sind erlaubt. Auf dem Gerät: ein Whisper-Modell rechnet hier, ohne Netz; es wird einmal geladen. Mittel ist ein guter Mittelweg; Groß ist genauer, aber deutlich langsamer. Stille geht nie an das Modell. Fehlt etwas, hört wieder das System.',
      'Which recognition writes what you say into the microphone. System: the device’s speech window (Google on Android, needs a network). Android (only in the app): the device’s recognition without a window, like the keyboard’s voice input; it listens until you tap again, pauses are allowed. On the device: a Whisper model computes here, without a network; it is loaded once. Medium is a good middle way; Large is more accurate but much slower. Silence never goes to the model. If something is missing, the system listens again.');
    const B = window.ProBedienung;
    if (B?.kasten) { const k = B.kasten('spracherkennung', L('Spracherkennung', 'Speech recognition'), { erklaerung: hilfe }); box = k.element; rumpf = k.rumpf; }
    else { box = document.createElement('section'); const h = document.createElement('h3'); h.textContent = L('Spracherkennung', 'Speech recognition'); rumpf = document.createElement('div'); box.append(h, rumpf); }
    box.id = 'pb-spracherkennung'; box.classList.add('note', 'pb-sr');
    const nach = document.getElementById('pb-input-language-settings');
    if (nach) nach.after(box); else panel.append(box);
    rumpf.addEventListener('click', klick); rumpf.addEventListener('change', wechsel);
    zeichne(); return true;
  }

  /* ---------- Testfeld ---------- */
  let aufn = null, andrTest = null;
  async function testLos(weg) {
    const { SE } = K; if (T.laeuft) return;
    const f = rumpf.querySelector('[data-sr-eigen]'); if (f) T.eigen = f.value;
    const sp = T.sprache || (spr() === 'de' ? 'de' : spr()), satz = T.eigen != null ? T.eigen : SE.probesatz(sp, T.nr, 'kueche');
    if (!satz.trim()) { note(L('Bitte zuerst einen Satz eintragen.', 'Please enter a sentence first.')); return; }
    const zeile = (w, name, r, extra = {}) => (r.text ? { weg: w, name, text: r.text, ms: r.ms, quote: SE.trefferquote(satz, r.text, sp).quote, ...extra } : { weg: w, name, hinweis: r.hinweis });
    const setzen = (z) => { T.zeilen = T.zeilen.filter((y) => y.weg !== z.weg).concat(z); };
    const locale = { de: 'de-DE', en: 'en-US', ru: 'ru-RU', pl: 'pl-PL', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-PT', tr: 'tr-TR', uk: 'uk-UA' }[sp] || sp;
    if (weg === 'system') {   /* derselbe Weg wie das Diktat der App (ProSpeech) */
      T.laeuft = 'system'; T.offen = true; zeichne(); const t0 = Date.now();
      let r;
      try { const a = await plugin.listen({ language: locale, prompt: L('Sprechen Sie jetzt', 'Speak now'), ...(window.PBMicrophone?.choice?.() || {}) });
        r = a?.cancelled ? { hinweis: L('Abgebrochen', 'Cancelled') } : { text: String(a?.text || '').trim(), ms: Date.now() - t0 }; if (!r.text && !r.hinweis) r.hinweis = F(L('{0} hat nichts erkannt', '{0} recognised nothing'), SYSTEM); }
      catch (e) { r = { hinweis: String(e?.message || e).slice(0, 80) }; }
      setzen(zeile('system', SYSTEM, r)); T.laeuft = ''; zeichne(); return;
    }
    if (weg === 'android') {   /* derselbe Weg wie das Diktat der App: ohne Fenster, bis „Fertig“ */
      T.laeuft = 'android-hoert'; T.offen = true; zeichne(); const t0 = Date.now(), teile = [];
      const fehler = await new Promise((fertig) => { andrTest = window.PBAndroidDiktat.androidHoeren(locale, { beiText: (t) => teile.push(t), beiEnde: fertig }); });
      andrTest = null; const text = teile.join(' ').trim();
      setzen(zeile('android', 'Android', text ? { text, ms: Date.now() - t0 } : { hinweis: fehler ? L('Hat nicht geklappt', 'Did not work') + ' (' + fehler + ')' : L('Android hat nichts erkannt', 'Android recognised nothing') }));
      T.laeuft = ''; zeichne(); return;
    }
    const stufen = FOLGE.filter((y) => da[y]); if (!stufen.length) return;
    T.laeuft = 'whisper-hoert'; T.offen = true; zeichne();   /* schon jetzt: „Fertig“ wirkt auch während der Abfrage, ein zweiter Tipp startet nichts doppelt */
    let darf = false; try { darf = await erlaubnis('testfeld', (g) => { aufn = g; }); } catch { /* gilt als Nein */ }
    aufn = null;
    if (!darf) { T.laeuft = ''; zeichne(); if (darf === false) note(L('Ohne Mikrofon-Erlaubnis geht es nicht.', 'It does not work without microphone permission.')); return; }
    aufn = aufnehmenSicher({ maxSek: 60, stilleEnde: Infinity });   /* hört bis „Fertig“ */
    let ton; try { ton = await aufn.fertig; } catch (e) { aufn = null; T.laeuft = ''; zeichne(); note(String(e?.message || e)); return; }
    aufn = null; T.laeuft = 'rechnet'; zeichne();
    for (const x of stufen) {
      const n = SE.stufenName(x, spr()), anker = () => rumpf.querySelector('[data-sr-los] span') || rumpf.querySelector('[data-sr-los]');
      try {
        if (SE.geladeneStufe() !== x) { denkt(anker(), F(L('{0}: Modell lädt …', '{0}: model is loading …'), n)); await SE.stufeLaden(x); }
        denkt(anker(), F(L('{0}: Modell erkennt …', '{0}: model is recognising …'), n));
        const r = await SE.erkenne(ton.audio, { stufe: x, sprache: sp }), rs = SE.rechenStand();
        setzen(r.stille ? { weg: x, name: n, hinweis: L('Nur Ruhe gehört, nichts erkannt', 'Only silence heard, nothing recognised') } : zeile(x, n, r, { kerne: rs.kerne, platz: SE.mb(platz[x] || 0) }));
      } catch (e) { setzen({ weg: x, name: n, hinweis: L('Fehler beim Rechnen', 'Error while computing') + ': ' + String(e?.message || e).slice(0, 80) }); }
      denkt(anker(), '');
    }
    T.laeuft = ''; zeichne();
  }

  /* ---------- Laden, Ablage, Löschen ---------- */
  const cache = async () => { try { return await caches.open('transformers-cache'); } catch { return null; } };
  const bedeutungUrl = (d) => new URL('models/Xenova/multilingual-e5-small/' + d, location.href).href;
  async function ablageWaehlen() {
    const { SE, MA } = K;
    let r; try { r = await nativ.wahl(); } catch (f) { const m = String(f?.message || f); if (!/abgebrochen|cancel/i.test(m)) note(m); return; }
    ab.gewaehlt = true; ab.ort = r.ort || '';
    try { await MA.eintragen(nativ, MA.WHISPER_ORDNER, APP); await MA.eintragen(nativ, MA.BEDEUTUNG_ORDNER, APP); } catch { note(L('In den Ordner lässt sich nicht schreiben.', 'Cannot write to the folder.')); return; }
    const c = await cache(); let um = 0;
    for (const x of FOLGE) {
      const n = SE.stufenName(x, spr()); laedt = { stufe: x, anteil: 0 }; zeichne();
      try { const e = await MA.umziehen(nativ, MA.paket(x), { app: APP, cache: c, fortschritt: (a) => { laedt.anteil = a; const el = rumpf.querySelector(`[data-sr-stufe="${x}"] small`); if (el) el.textContent = F(L('{0} zieht um: {1} %', 'Moving {0}: {1} %'), n, Math.round(a * 100)); } });
        if (e === 'umgezogen' || e === 'vorhanden') um++; }
      catch (f) { note(f?.name === 'PinFehler' ? L('Die Datei im App-Speicher stimmt nicht mit der Prüfsumme überein; sie bleibt dort.', 'The file in the app storage does not match the checksum; it stays there.') : L('Umzug hat nicht geklappt.', 'Moving did not work.')); }
    }
    laedt = null;
    /* Bedeutungsmodell der App (e5-small): liegt es im App-Speicher, zieht es um und wird dort gelöscht; die App liest es danach aus dem Ordner. */
    try { const P = window.Capacitor?.Plugins?.ProSemantic, s = await P?.getState?.(), p = MA.paket('bedeutung');
      if (s?.installed && !s.ablage) { const e = await MA.holen(nativ, p, { app: APP, quelle: (d) => fetch(bedeutungUrl(d), { cache: 'no-store' }) });
        if ((await MA.vorhanden(nativ, p)) === 'ja') { await P.remove(); um++; } } }
    catch { /* bleibt im App-Speicher */ }
    /* Mittel/Groß der Bedeutungssuche (ProMeaning) ziehen genauso um (Brief 02.12.2026). */
    for (const x of ['mittel', 'gross']) { try { if ((await bedeutungUmziehen(x)) !== 'nichts') um++; } catch { /* bleibt im App-Speicher */ } }
    SE.freigeben(); await stand(); zeichne();
    note(um ? F(L('Ablage gewählt. {0} Modell(e) liegen jetzt dort.', 'Place chosen. {0} model(s) are there now.'), um) : L('Ablage gewählt. Was du ab jetzt herunterlädst, kommt in den Ordner.', 'Place chosen. What you download from now on goes into the folder.'));
  }
  async function stufeLaden(x) {
    const { SE, MA } = K; if (laedt) return;
    const u = SE.speicherUrteil(x, gb());
    const frage = F(L('{0} laden? {1} MB von Hugging Face. Danach geht die Erkennung ohne Netz.', 'Load {0}? {1} MB from Hugging Face. Afterwards recognition works offline.'), SE.stufenName(x, spr()), SE.mb(SE.ladeGroesse(x)))
      + (u === 'zu-wenig' ? ' ' + L('Achtung: für dieses Gerät eigentlich zu wenig Speicher.', 'Note: actually too little memory for this device.') : '');
    if (!confirm(frage)) return;
    laedt = { stufe: x, anteil: 0 }; zeichne();
    const fort = (a) => { laedt.anteil = a; const el = rumpf.querySelector(`[data-sr-stufe="${x}"] small`); if (el) el.textContent = F(L('wird geladen: {0} %', 'loading: {0} %'), Math.round(a * 100)); };
    const job = window.PBActivity?.start?.({ label: F(L('{0} wird geladen …', 'Loading {0} …'), SE.stufenName(x, spr())), percent: 0 });
    try {
      if (ab.gewaehlt) { const p = MA.paket(x);   /* erst nachsehen, ob die Stufe schon im gemeinsamen Ordner liegt */
        const e = await MA.holen(nativ, p, { app: APP, fortschritt: (a) => { fort(a); job?.update?.({ percent: Math.round(a * 100) }); }, quelle: (d) => fetch(MA.hfUrl(p, d)) });
        note(e === 'vorhanden' ? F(L('{0} lag schon im Ordner und ist übernommen.', '{0} was already in the folder and has been taken over.'), SE.stufenName(x, spr())) : F(L('{0} ist geladen und geprüft.', '{0} is loaded and verified.'), SE.stufenName(x, spr())));
      } else {
        await SE.stufeLaden(x, { fortschritt: (a) => { fort(a); job?.update?.({ percent: Math.round(a * 100) }); } });
        try { await navigator.storage?.persist?.(); } catch { /* darf nein sagen */ }
        note(F(L('{0} ist geladen und geprüft.', '{0} is loaded and verified.'), SE.stufenName(x, spr())));
      }
      if (E.weg !== 'geraet') E.stufe = x; sichern();
    } catch (f) { note(f?.name === 'PinFehler' ? L('Die geladene Datei stimmt nicht mit der Prüfsumme überein und wurde gelöscht.', 'The downloaded file does not match the checksum and was deleted.') : L('Laden hat nicht geklappt. Das System hört weiter.', 'Loading failed. The system keeps listening.')); }
    finally { job?.finish?.(); laedt = null; await stand(); zeichne(); }
  }
  async function stufeLoeschen(x) {
    const { SE, MA } = K;
    if (SE.ABLAGE.unter[x]) { const andere = await MA.andereApps(nativ, MA.WHISPER_ORDNER, APP).catch(() => []);
      if (!confirm(andere.length ? F(L('Wird auch von {0} benutzt. Trotzdem löschen?', 'Also used by {0}. Delete anyway?'), andere.join(', ')) : F(L('{0} löschen? Gibt {1} MB frei.', 'Delete {0}? Frees {1} MB.'), SE.stufenName(x, spr()), SE.mb(platz[x])))) return;
      if (SE.geladeneStufe() === x) SE.freigeben(); await MA.entfernen(nativ, MA.paket(x), APP); }
    else { if (!confirm(F(L('{0} löschen? Gibt {1} MB frei.', 'Delete {0}? Frees {1} MB.'), SE.stufenName(x, spr()), SE.mb(platz[x])))) return; await SE.stufeLoeschen(x); }
    await stand(); zeichne();
  }
  function wegSetzen(weg, stufe) {
    if (weg === 'geraet') { if (!irgendeine()) return; E.weg = 'geraet'; if (stufe) E.stufe = stufe; if (!da[E.stufe]) E.stufe = FOLGE.find((x) => da[x]); }
    else E.weg = weg === 'android' && androidDa() ? 'android' : 'system';
    sichern(); isolation(E.weg === 'geraet'); zeichne();
  }
  function klick(ev) {
    const b = ev.target.closest('[data-sr]'); if (!b || b.disabled) return;
    const w = b.dataset.sr, x = b.dataset.st;
    if (w === 'weg') wegSetzen(b.dataset.weg);
    else if (w === 'test-nehmen' && x === 'android') { wegSetzen('android'); note(L('Spracherkennung: Android', 'Speech recognition: Android')); }
    else if (w === 'nehmen' || w === 'test-nehmen') { wegSetzen('geraet', x); note(F(L('Spracherkennung: {0} auf dem Gerät', 'Speech recognition: {0} on the device'), K.SE.stufenName(x, spr()))); }
    else if (w === 'laden') void stufeLaden(x);
    else if (w === 'loeschen') void stufeLoeschen(x);
    else if (w === 'ablage') { if (nativ && !laedt) void ablageWaehlen(); }
    else if (w === 'satz') { const f = rumpf.querySelector('[data-sr-eigen]'); if (f) T.eigen = f.value;
      if (b.dataset.w === 'anders') { T.eigen = null; T.nr++; } else T.eigen = T.eigen == null ? '' : null;
      T.zeilen = []; T.offen = true; zeichne(); if (T.eigen != null) rumpf.querySelector('[data-sr-eigen]')?.focus(); }
    else if (w === 'test-los') void testLos(b.dataset.weg);
    else if (w === 'test-fertig') { if (aufn) aufn.stopp(); if (andrTest) andrTest.stopp(); }
  }
  function wechsel(ev) { if (ev.target.matches('[data-sr="test-sprache"]')) { T.sprache = ev.target.value; T.nr = 0; T.zeilen = []; T.offen = true; zeichne(); } }

  /* ---------- Bedeutungsmodelle Mittel/Groß in der gemeinsamen Ablage (Brief Familienakte 02.12.2026) ---------- */
  const meaningUrl = (x, d) => new URL('models/Xenova/multilingual-e5-' + (x === 'gross' ? 'large' : 'base') + '/' + d, location.href).href;
  /** Kopiert die Stufe aus dem App-Speicher in den Ordner (Sprach-Kern prüft die Prüfsumme), danach räumt ProMeaning.nurAblage den
   *  App-Speicher – es prüft selbst noch einmal alle Dateien und behält die Bibliothek. Kein Download. */
  async function bedeutungUmziehen(x) {
    if (!K || !nativ || !ab.gewaehlt) return 'nichts';
    const P = window.Capacitor?.Plugins?.ProMeaning, s = (await P?.getState?.())?.stages?.[x];
    if (!s || s.ort !== 'app' || !P.nurAblage) return 'nichts';
    const r = await K.MA.holen(nativ, K.MA.paket('bedeutung-' + x), { app: APP, quelle: (d) => fetch(meaningUrl(x, d), { cache: 'no-store' }) });
    await P.nurAblage({ stage: x });
    return r === 'geladen' ? 'umgezogen' : 'vorhanden';
  }
  const ablageApi = Object.freeze({
    gewaehlt: () => !!(nativ && ab.gewaehlt),
    bedeutungUmziehen,
    bedeutungAndere: async () => (K && nativ ? K.MA.andereApps(nativ, K.MA.BEDEUTUNG_ORDNER, APP) : []),
    bedeutungLoeschen: async (x) => { if (K && nativ) await K.MA.entfernen(nativ, K.MA.paket('bedeutung-' + x), APP); },
  });
  window.PBSpracherkennung = Object.freeze({ wahl, android, erkennen, stopp, laeuft: () => !!lauf, stand: () => ({ ...E, da: { ...da } }), denkt, ablage: ablageApi });

  /* ---------- Start ---------- */
  laden().then(async (k) => {
    K = k; await stand().catch(() => {});
    K.SE.freigebenImHintergrund(document);
    if (E.weg === 'geraet') isolation(true);
    const w = K.MA.weiterNachStart({ schluessel: WEITER });
    if (!mount()) { const settings = document.getElementById('panel-settings') || document.body;
      const wait = new MutationObserver(() => { if (mount()) wait.disconnect(); }); wait.observe(settings, { childList: true, subtree: true }); }
    if (w && w.wo === 'testfeld') { T.offen = true; zeichne(); }
    new MutationObserver(() => zeichne()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }).catch((f) => console.warn('Spracherkennung auf dem Gerät nicht verfügbar:', f?.message || f));
})();
