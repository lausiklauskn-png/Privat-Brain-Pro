/* KI-Richter gesperrt (seit Sage 3dd85dd verdeckt die Quelle selbst; das hier bleibt die zweite Sperre, Entscheidung HS5 22.12.2026) (Befund HS-WPP über HS5, 22.12.2026): er schickte Frage und Texte im Klartext an
   Claude, Gemini, OpenRouter … – ab Werk aus, nur mit eigenem Schlüssel, aber ohne Maske. Drei Orte, eine Sperre, die gepinnten Module
   bleiben unverändert:
     1. Mycel-Fenster und Membran (Modul 23/15 → Modul 04): SbkimMatch kommt ohne die drei Funktionen an, die eine KI fragen; beide Module
        fallen dann von selbst auf die Reihenfolge nach Bedeutung (auf dem Gerät) zurück. Die Zeile „🧠 KI-Richter“ ist ausgeblendet.
     2. Pinnwand der Web-App (modules/pinnwand-widget.js, app-eigen): fragt PBRichterGesperrt, keine Cloud-Anbieter mehr.
     3. Such-Tool und Pinnwand-Werkzeug (apps/, eigenes Fenster, window.PB_TOOL_ID): dazu geht kein Text an eine KI hinaus (fetch),
        auch nicht über „⚡ Automatisch“. Die Texterkennung (api.mistral.ai/v1/ocr, Google Vision) bleibt.
   Die KI im Browser (WebLLM) schickt nichts hinaus und bleibt. Muss VOR modules/04_match.js laden. Aufheben: erst, wenn die Quelle
   (Sage-Protokol) verdeckt und nachgezogen ist – Probe tools/native/test-richter-sperre.mjs. */
(() => {
  'use strict';
  window.PBRichterGesperrt = true;
  window.SAGE_KI_RICHTER_AUS = true; // Schalter der Quelle (Modul 04, Such-Tool, Pinnwand) seit Sage 3dd85dd
  const FRAGT_KI = ['hybridMatch', 'queryLocalJudged', 'explainMatchLLM'];
  let match = window.SbkimMatch;
  const ohne = (m) => { if (!m || typeof m !== 'object') return m; const k = Object.create(Object.getPrototypeOf(m), Object.getOwnPropertyDescriptors(m)); for (const f of FRAGT_KI) delete k[f]; return k; };
  match = ohne(match);
  Object.defineProperty(window, 'SbkimMatch', { configurable: false, enumerable: true, get: () => match, set: (m) => { match = ohne(m); } });

  if (window.PB_TOOL_ID) {
    const KI = (u) => /(^|\.)(anthropic\.com|openai\.com|openrouter\.ai|generativelanguage\.googleapis\.com|aiplatform\.googleapis\.com|groq\.com|deepseek\.com)$/.test(u.hostname) || (/(^|\.)mistral\.ai$/.test(u.hostname) && !u.pathname.startsWith('/v1/ocr'));
    const echt = window.fetch;
    window.fetch = function (ziel, init) {
      let u = null; try { u = new URL(typeof ziel === 'string' || ziel instanceof URL ? ziel : ziel.url, location.href); } catch { /* fetch meldet es selbst */ }
      if (u && KI(u)) return Promise.reject(new Error('Hier gesperrt: Dieser Weg schickt Texte unverdeckt an eine KI. / Blocked here: this way sends texts to an AI unmasked.'));
      return echt.call(this, ziel, init);
    };
  }

  const stil = document.createElement('style');
  stil.textContent = '[data-pb-richter-aus],label[for=sbkim-sw-richter],.sbkim-sw-richterrow,label[for=sbkim-sw-view-ki],.sbkim-sw-aiauto,#judgeprov option:is([value=claude],[value=gemini],[value=openrouter]){display:none!important}';
  (document.head || document.documentElement).append(stil);
  // Die Zeile im Mycel-Fenster hat keine Kennung: am Knopftext erkennen (Modul 23 zeichnet sie beim Bauen und nach Sprachwechsel neu).
  const aufraeumen = () => {
    for (const b of document.querySelectorAll('#sbkim-rdv-panel button')) if (/^🧠 (KI-Richter|AI judge)/.test(b.textContent) && !b.parentElement.dataset.pbRichterAus) b.parentElement.dataset.pbRichterAus = 'ja';
    for (const o of document.querySelectorAll('#judgeprov option')) if (['claude', 'gemini', 'openrouter'].includes(o.value)) o.disabled = true;
  };
  let geplant = false;
  const an = () => { aufraeumen(); new MutationObserver(() => { if (geplant) return; geplant = true; queueMicrotask(() => { geplant = false; aufraeumen(); }); }).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) an(); else document.addEventListener('DOMContentLoaded', an);
})();
