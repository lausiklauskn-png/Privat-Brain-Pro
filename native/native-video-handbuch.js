/* Video-Handbuch in Private Brain (Klaus 01.01.2027: das Erklärvideo als Handbuch, je Ansicht das passende Kapitel, eine kleine Strich-Kamera oben).
   Anschluss des gemeinsamen Bausteins pro-video-handbuch.js (Quelle Workflow PDF Pro, byte-gleich). Ersetzt den Knopf „Filme“ und das fest eingebaute
   Video von 2026-10: dessen Inhalt war veraltet, und es machte die App 42 MB größer. Ins Netz geht es erst nach einem Tipp. */
(() => {
  'use strict';
  const B = window.FPVideoHandbuch; if (!B) return;
  /* Kennungen der Videoseite, nie umbenennen. In den Einstellungen steht das ganze Handbuch. */
  const KAPITEL = { dash: ['ueberblick'], intake: ['dateien'], search: ['suchen'], explorer: ['explorer'], dupes: ['pruefen'], order: ['pruefen', 'werkzeuge'], mail: ['postfach'], kalender: ['werkzeuge'],
    settings: ['ueberblick', 'dateien', 'suchen', 'explorer', 'pruefen', 'postfach', 'privat', 'werkzeuge', 'neu-dabei'] };
  const panel = () => [...document.querySelectorAll('[id^="panel-"]')].find(p => p.getClientRects().length)?.id.slice(6);
  const V = B.einrichten({ video: 'private-brain-pro-erklaervideo', ansicht: () => KAPITEL[panel()] || [], coep: () => window.crossOriginIsolated === true, rahmen: () => !window.PBNetwork?.offline });
  window.PBVideoHandbuch = V;
  // Maße wie Zahnrad und Farbknopf: Finger 44 px, Maus/DeX 32 px
  const css = 'html .native-toolbar-quick>#pbVideoKamera:not([hidden]){display:inline-flex;flex:none;width:44px;min-width:44px;height:44px;min-height:44px;color:inherit}'
    + 'html .native-toolbar-quick>#pbVideoKamera>svg{width:20px;height:20px;flex:none}'
    + '@media(any-pointer:fine){html .native-toolbar-quick>#pbVideoKamera:not([hidden]){width:32px;min-width:32px;height:32px;min-height:32px}}';
  const setzen = () => {
    const rad = document.querySelector('.native-toolbar-quick [data-tab="settings"], .workspace-tools [data-tab="settings"], .main-pages [data-tab="settings"]'); if (!rad) return false;
    const k = V.kamera(); k.id = 'pbVideoKamera'; rad.after(k); const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    new MutationObserver(() => { if (!k.isConnected && rad.isConnected) rad.after(k); /* nie um den Platz streiten: andere Module sortieren hier auch */ }).observe(rad.parentElement, { childList: true });
    const o = new MutationObserver(() => V.zeigen()); for (const p of document.querySelectorAll('[id^="panel-"]')) o.observe(p, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    return true;
  };
  const start = () => { if (setzen()) return; const w = new MutationObserver(() => { if (setzen()) w.disconnect(); }); w.observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
