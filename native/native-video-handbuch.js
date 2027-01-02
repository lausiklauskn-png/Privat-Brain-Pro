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
  const V = B.einrichten({ video: 'private-brain-pro-erklaervideo', ansicht: () => kapitel(), coep: () => window.crossOriginIsolated === true, rahmen: () => !window.PBNetwork?.offline });
  window.PBVideoHandbuch = V;
  // Maße wie Zahnrad und Farbknopf: Finger 44 px, Maus/DeX 32 px
  const css = 'html .native-toolbar-quick>#pbVideoKamera:not([hidden]){display:inline-flex;flex:none;width:44px;min-width:44px;height:44px;min-height:44px;color:inherit}'
    + 'html .native-toolbar-quick>#pbVideoKamera>svg{width:20px;height:20px;flex:none}'
    + 'html .native-toolbar-quick>#pbVideoKamera.pb-unten{display:none!important}#pbVideoMenue:not([hidden]){display:flex;align-items:center;gap:8px;min-height:44px}#pbVideoMenue[hidden]{display:none}'
    + '@media(any-pointer:fine){html .native-toolbar-quick>#pbVideoKamera:not([hidden]){width:32px;min-width:32px;height:32px;min-height:32px}}';
  const WORT = { film: { de: 'Erklärvideo', en: 'Video guide', ru: 'Видеоинструкция', pl: 'Film z instrukcją' }, aus: { de: 'Das Internet der App ist aus. Schalte es oben ein, dann noch einmal.', en: 'App internet is off. Turn it on at the top, then try again.', ru: 'Интернет приложения выключен. Включите его вверху и попробуйте ещё раз.', pl: 'Internet aplikacji jest wyłączony. Włącz go u góry i spróbuj ponownie.' } };
  const wort = k => WORT[k][document.documentElement.lang] || WORT[k].de;
  const kapitel = () => KAPITEL[panel()] || [];
  /* Ist das Internet in der App aus, sagt sie das, statt das Laden scheitern zu lassen. */
  const ausSagen = () => window.toast?.(wort('aus'), 6000);
  const aus = () => !!window.PBNetwork?.offline && !V.offen;
  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-fpv-kamera],[data-fpv-zeigen]') && aus()) { e.preventDefault(); e.stopImmediatePropagation(); ausSagen(); return; }
    /* Windows lässt kein neues Fenster zu: der Browser geht über den Weg der App. */
    const a = e.target.closest?.('a[data-fpv-browser]'), links = window.Capacitor?.Plugins?.ProLinks;
    if (a && typeof links?.open === 'function') { e.preventDefault(); e.stopImmediatePropagation(); if (window.PBNetwork?.offline) { ausSagen(); return; } Promise.resolve(links.open({ url: a.href })).catch(() => {}); }
  }, true);
  const setzen = () => {
    const rad = document.querySelector('.native-toolbar-quick [data-tab="settings"], .workspace-tools [data-tab="settings"], .main-pages [data-tab="settings"]'); if (!rad) return false;
    const k = V.kamera(); k.id = 'pbVideoKamera'; rad.after(k); const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    new MutationObserver(() => { if (!k.isConnected && rad.isConnected) rad.after(k); /* nie um den Platz streiten: andere Module sortieren hier auch */ }).observe(rad.parentElement, { childList: true });
    /* Entscheidung Klaus 01.01.2027: oben nur, wo Platz ist; sonst mit Wort im ☰-Menü, nie an beiden Stellen. Eng heißt: links passt ein Reiter nicht mehr ganz hinein. */
    const reiter = document.querySelector('.native-toolbar-row .main-pages'), klappe = document.querySelector('.native-options-panel'), m = document.createElement('button'); m.type = 'button'; m.className = 'ghost'; m.id = 'pbVideoMenue'; m.hidden = true;
    m.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h11v10H4zM15 11l5-3v8l-5-3"/></svg><span></span>';
    m.addEventListener('click', () => { if (aus()) ausSagen(); else V.auf(kapitel()); }); { const v = klappe?.querySelector('.native-menu-views'); if (v) v.after(m); else klappe?.prepend(m); }
    /* Gemessen wird im nächsten Bild und nur, wenn sich wirklich etwas geändert hat: die eigene Änderung macht die Reiter breiter und riefe sonst sich selbst wieder auf. */
    let bild = 0, zuletzt = ''; const platz = () => { if (!bild) bild = requestAnimationFrame(() => { bild = 0; messen(); }); };
    const messen = () => { const vor = k.classList.contains('pb-unten'); k.classList.remove('pb-unten'); const eng = !!klappe && !!reiter && reiter.scrollWidth > reiter.clientWidth + 1, unten = eng && !k.hidden, lage = [innerWidth, reiter.scrollWidth, reiter.clientWidth, k.hidden, document.documentElement.lang].join(); if (lage === zuletzt) { k.classList.toggle('pb-unten', vor); return; } zuletzt = lage; k.classList.toggle('pb-unten', eng); if (m.hidden === unten) m.hidden = !unten; const w = wort('film'); if (m.lastChild.textContent !== w) m.lastChild.textContent = w; };
    if (reiter) { const r = new ResizeObserver(platz); r.observe(reiter); for (const b of reiter.children) r.observe(b); new MutationObserver(platz).observe(reiter, { childList: true }); } new MutationObserver(platz).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    const o = new MutationObserver(() => { V.zeigen(); platz(); }); for (const p of document.querySelectorAll('[id^="panel-"]')) o.observe(p, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    messen(); addEventListener('resize', platz);
    addEventListener('pb:network', () => { if (window.PBNetwork?.offline) V.zu(); });
    return true;
  };
  const start = () => { if (setzen()) return; const w = new MutationObserver(() => { if (setzen()) w.disconnect(); }); w.observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
