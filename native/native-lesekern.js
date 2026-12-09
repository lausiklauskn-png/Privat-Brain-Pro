/* Lesekern „Seiten putzen“ in Private Brain Pro (Klaus 09.12.2026 über die Leitsitzung M; Kern byte-gleich aus Workflow PDF Pro,
   native/lesekern/, Pin tools/native/lesekern-herkunft.json – nie von Hand ändern).

   Anschluss wie in Workflow PDF Pro (native/native-lesekern.js dort als Vorlage), aber NICHT über fensterAnbinden(window):
   native-ocr.js ersetzt window.Tesseract durch eine eingefrorene Fassade; der Kern wird dort am echten Tesseract angebunden
   (WFPSeitePutzen.tesseractAnbinden(actual, …)). Diese Datei liefert nur die Schalter (PBLesekern) und die Wahl in den Einstellungen.

   Geputzt (Farbmuster weg, Papier ausgeglichen, gerade gezogen, Seitenaufteilung PSM 3) wird nur, was Stapel prüfen über
   PBOCR.lesen liest. Der Prüfkern (pruefer-anhang.js) liest unverändert – er sucht versteckte Anweisungen, auch blasse.
   Leser: „Genau“ (PaddleOCR) oder „Schnell“ (Tesseract). Ab Werk „Genau“ nur unter Windows UND bei isolierter Seite (Klaus über M, wie WPP #105);
   Windows ist (noch) nicht isoliert – mit COOP/COEP startete das Bedeutungs-Modell nicht –, also heute überall ab Werk „Schnell“ (WebView kann keine Isolation, gemessen in WPP 4,4×).
   Aus nur für Proben/Gegenproben: localStorage „pb_seite_putzen_v1“ = „aus“. */
(() => {
  'use strict';
  if (window.PBLesekern) return;
  const SCHLUESSEL = 'pb_seite_putzen_v1', LESER = 'pb_texterkennung_v1';
  const plattform = window.Capacitor?.getPlatform?.() || '';
  const mehr = window.WFPPaddleLeser?.mehrfaden ? window.WFPPaddleLeser.mehrfaden() : !!self.crossOriginIsolated;
  // Klaus (über M, wie Workflow PDF Pro #105): „Genau ab Werk nur unter Windows, Android/PWA Schnell“ – und nur, wenn die Seite
  // isoliert ist (mehrere Rechenfäden). Ohne Isolation (heute auch unter Windows, siehe docs/LESEKERN-UND-STAPEL.md) rechnet PaddleOCR
  // mit einem Faden (~10 s je Seite) – für den Massenlauf zu langsam, dann ab Werk „Schnell“.
  const VORGABE = plattform === 'windows' && mehr && self.crossOriginIsolated && (navigator.hardwareConcurrency || 1) >= 2 ? 'genau' : 'schnell';
  const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const wahl = () => { const w = lies(LESER); return w === 'schnell' || w === 'genau' ? w : VORGABE; };
  const stand = { fassung: window.WFPSeitePutzen?.FASSUNG || 0, geputzt: 0, paddle: 0, ersatz: 0, letzte: null };
  window.PBLesekern = Object.freeze({
    da: !!window.WFPSeitePutzen,
    an: () => lies(SCHLUESSEL) !== 'aus',
    wahl, vorgabe: VORGABE,
    leser: () => (wahl() === 'genau' ? 'paddle' : 'tesseract'),
    waehlen: (w) => { try { localStorage.setItem(LESER, w === 'schnell' ? 'schnell' : 'genau'); } catch {} malen(); },
    melde: (m) => { stand.geputzt++; stand.letzte = m; if (m.leser === 'paddle') stand.paddle++; if (m.ersatz) { stand.ersatz++; stand.ersatzGrund = m.ersatz; } },
    stand,
  });

  /* Einstellungen: im vorhandenen Kasten „Texterkennung“ (native-ocr.js) die Wahl Genau/Schnell und die Lizenzzeile. */
  const de = () => String(document.documentElement.lang || 'de').slice(0, 2) !== 'en' && String(document.documentElement.lang || 'de').slice(0, 2) !== 'ru' && String(document.documentElement.lang || 'de').slice(0, 2) !== 'pl';
  const T = (d, e) => (de() ? d : e);
  function malen() {
    const karte = document.getElementById('pb-ocr-settings'); if (!karte) return;
    let teil = karte.querySelector('.pb-lesekern');
    if (!teil) {
      teil = document.createElement('div'); teil.className = 'pb-lesekern';
      teil.addEventListener('change', (e) => { if (e.target.matches('[data-ocr-wahl]')) window.PBLesekern.waehlen(e.target.value); });
      const legal = karte.querySelector('a[href="ocr-notices.html"]'); if (legal) legal.before(teil); else karte.append(teil);
    }
    const w = wahl();
    const html = '<p class="pb-lesekern-satz">' + T('Seiten putzen: vor dem Lesen werden Farbmuster entfernt, das Papier ausgeglichen und die Seite gerade gezogen. Dein Original bleibt unverändert.',
      'Page cleaning: before reading, colour patterns are removed, the paper is evened out and the page straightened. Your original stays unchanged.') + '</p>'
      + '<div class="pb-lesekern-wahl" role="radiogroup" aria-label="' + T('Leser', 'Reader') + '">'
      + [['genau', T('Genau (PaddleOCR)', 'Accurate (PaddleOCR)')], ['schnell', T('Schnell (Tesseract)', 'Fast (Tesseract)')]].map(([v, n]) =>
        '<label><input type="radio" name="pbOcrLeser" value="' + v + '"' + (w === v ? ' checked' : '') + ' data-ocr-wahl> ' + n
        + (v === VORGABE ? ' <em>· ' + T('ab Werk', 'default') + '</em>' : '') + '</label>').join('') + '</div>'
      + '<p class="hint pb-lesekern-lizenz">' + T('Auf dem Gerät, ohne Netz. Lizenzen: PaddleOCR-Modelle (Apache-2.0), ONNX Runtime Web (MIT), Tesseract (Apache-2.0) – Texte in der App unter lesekern/ und ocr-licenses/.',
        'On the device, no network. Licences: PaddleOCR models (Apache-2.0), ONNX Runtime Web (MIT), Tesseract (Apache-2.0) – texts in the app under lesekern/ and ocr-licenses/.') + '</p>';
    if (teil.dataset.html !== html) { teil.innerHTML = html; teil.dataset.html = html; }
  }
  const stil = document.createElement('style');
  stil.textContent = '.pb-lesekern-wahl{display:flex;flex-wrap:wrap;gap:4px 16px;margin:4px 0}.pb-lesekern-wahl label{display:inline-flex;align-items:center;gap:6px;min-height:32px;overflow-wrap:anywhere}.pb-lesekern-wahl em{color:var(--muted,#667);font-style:normal;font-size:.86em}.pb-lesekern-satz{margin:6px 0 2px}.pb-lesekern-lizenz{margin:4px 0 0;font-size:.82em;overflow-wrap:anywhere}';
  document.head.append(stil);
  const start = () => { malen(); new MutationObserver(malen).observe(document.getElementById('panel-settings') || document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  new MutationObserver(malen).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
