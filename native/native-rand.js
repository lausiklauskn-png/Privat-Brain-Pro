/* Abstand zu den Leisten des Geräts für Skripte, die Listen und Fenster selbst hinstellen (native/handyleiste.css hat die Werte).
   PBRand() → { oben, rechts, unten, links } in px. Bei offener Tastatur zieht Capacitor den unteren Rand selbst ab. */
(() => {
  'use strict';
  let mass = null;
  window.PBRand = () => {
    if (!mass) {
      mass = document.createElement('div'); mass.setAttribute('aria-hidden', 'true');
      mass.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--sicher-oben,0px) var(--sicher-rechts,0px) var(--sicher-unten,0px) var(--sicher-links,0px)';
    }
    if (!mass.isConnected) (document.body || document.documentElement).append(mass);
    const s = getComputedStyle(mass), n = (k) => parseFloat(s[k]) || 0;
    return { oben: n('paddingTop'), rechts: n('paddingRight'), unten: n('paddingBottom'), links: n('paddingLeft') };
  };
})();
