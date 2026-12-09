/* Kalender in Private Brain Pro – Anschluss (Klaus 04.12.2026: „Du hast nicht ganz alles richtig rüber kopiert. Schau dir mal den
 * Unterschied an.“; Vorgabe: Kalender in allen Apps „immer gleich, gepinnt“).
 *
 * Die Seite selbst sind die UNVERÄNDERTEN Ansichten der Familienakte (Seite „Fristen und Aufgaben“ mit „Mein Kalender“, dem einen
 * Eingabefenster, App-Glocke, Papierkorb, „Kalender verbinden“), gebaut aus ihrem Commit nach assets/kalender-rahmen/ (Pin,
 * tools/kalender-rahmen-bauen.mjs; nie von Hand ändern). Hier steht nur der Anschluss, wie in der Privaten Akte:
 *   - Knopf links neben dem Zahnrad (App; unter 360 px im ☰-Menü), in der Web-App in der Werkzeugzeile;
 *   - die Seite #panel-kalender zeigt den Rahmen (gleicher Ursprung), geladen erst beim ersten Öffnen;
 *   - ein unsichtbarer Rahmen „nur Glocke“ läuft immer mit und zeigt sich oben, wenn eine Erinnerung läutet;
 *   - window.PBKalender: Schnappschuss und Einlesen für „Backup des Tresors“ (native/native-sicherung.js) über die Wege der
 *     Familienakte im Rahmen (window.PBKalenderDaten), dazu öffnen.
 * Gespeichert wird im Browser-Tresor der Familienakte unter eigenem Namen („PrivatBrainPro:Browser-Tresor“, OPFS bzw. IndexedDB).
 */
(() => {
  'use strict';
  if (window.PBKalender) return;
  const RAHMEN = 'assets/kalender-rahmen/index.html';
  const LANGS = ['de', 'en', 'ru', 'pl'];
  const sprache = () => { const l = (document.documentElement.lang || 'de').slice(0, 2); return LANGS.includes(l) ? l : 'de'; };
  const TITEL = ['Kalender', 'Calendar', 'Календарь', 'Kalendarz'];
  const titel = () => TITEL[LANGS.indexOf(sprache())];
  const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const SYMBOL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';

  /* ---------- Knopf neben dem Zahnrad ---------- */
  const tab = make('button', 'tab compact-tool pb-kal-tab'); tab.type = 'button'; tab.dataset.tab = 'kalender'; tab.id = 'pbKalenderTab';
  // Gleicher Aufbau wie das Zahnrad (Symbol + compact-label): in der App-Leiste gelten dann dieselben Maße wie für das Zahnrad.
  tab.innerHTML = SYMBOL.replace('<svg ', '<svg class="compact-icon" ') + '<span class="compact-label pb-kal-tab-wort"></span>';
  const oeffnen = () => { if (window.PBNavigation) window.PBNavigation.navigate('kalender'); else window.PBWorkspace?.navigate('kalender'); };
  tab.addEventListener('click', oeffnen);
  // Sehr schmales Handy (unter 360 px): in der Leiste bliebe für die sieben Hauptwege kein Platz – dort steht der Kalender im ☰-Menü.
  const menuEintrag = make('button', 'ghost pb-kal-menu'); menuEintrag.type = 'button'; menuEintrag.id = 'pbKalenderMenu';
  menuEintrag.innerHTML = SYMBOL + '<span></span>';
  menuEintrag.addEventListener('click', () => { const d = menuEintrag.closest('details'); if (d) d.open = false; oeffnen(); });
  function knopfBeschriften() { const w = titel(); tab.title = w; tab.setAttribute('aria-label', w); const l = tab.querySelector('.pb-kal-tab-wort'); if (l) l.textContent = w; menuEintrag.querySelector('span').textContent = w; }
  function knopfSetzen() {
    knopfBeschriften();
    const quick = document.querySelector('.native-toolbar-quick'), settings = quick?.querySelector('[data-tab="settings"]');
    const menu = document.querySelector('.native-options-panel');
    if (quick && settings && innerWidth < 360 && menu) { tab.remove(); if (menuEintrag.parentElement !== menu) menu.prepend(menuEintrag); return; }
    menuEintrag.remove();
    if (quick && settings) { tab.classList.add('compact-icon-only'); if (tab.nextElementSibling !== settings) settings.before(tab); return; }
    const tools = document.querySelector('.workspace-tools');
    if (tools && !tab.isConnected) { const s = tools.querySelector('[data-tab="settings"]'); if (s) s.before(tab); else tools.append(tab); }
  }

  /* ---------- Seite: der Rahmen mit den Ansichten der Familienakte ---------- */
  const panel = document.getElementById('panel-kalender');
  if (!panel) return;
  panel.classList.add('pb-kal');
  let seite = null;
  function seiteLaden() {
    if (seite) return seite;
    seite = make('iframe', 'pb-kal-rahmen'); seite.title = titel(); seite.dataset.kalRahmen = 'seite';
    seite.src = RAHMEN; panel.replaceChildren(seite); hoehe();
    return seite;
  }
  // Der Rahmen füllt den sichtbaren Platz unter der Kopfleiste und rollt in sich (Vollbild ⤢ der Familienakte bleibt im Rahmen).
  function hoehe() { if (!seite || panel.hidden || !panel.offsetParent) return; const oben = seite.getBoundingClientRect().top; seite.style.height = Math.max(420, Math.round(innerHeight - Math.max(0, oben) - 4)) + 'px'; }
  const sichtbar = () => panel.classList.contains('active') || (!panel.hidden && panel.offsetParent !== null && getComputedStyle(panel).display !== 'none');
  new MutationObserver(() => { if (sichtbar()) { seiteLaden(); requestAnimationFrame(hoehe); } }).observe(panel, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  addEventListener('resize', () => { hoehe(); setTimeout(knopfSetzen, 0); });

  /* ---------- Glocke: unsichtbarer Rahmen, zeigt sich nur, wenn eine Erinnerung läutet ---------- */
  const glocke = make('iframe', 'pb-kal-glocke-rahmen'); glocke.title = 'Erinnerung'; glocke.dataset.kalRahmen = 'glocke';
  glocke.src = RAHMEN + '?nur=glocke'; glocke.setAttribute('aria-hidden', 'true'); glocke.tabIndex = -1;
  addEventListener('pb:kalender-glocke', (e) => { const an = !!e.detail?.an; glocke.classList.toggle('laeutet', an); if (an) { glocke.removeAttribute('aria-hidden'); glocke.tabIndex = 0; } else { glocke.setAttribute('aria-hidden', 'true'); glocke.tabIndex = -1; } });
  // „Ansehen“ an der Glocke: Kalender öffnen und den Tag zeigen.
  addEventListener('pb:kalender-oeffnen', (e) => {
    const { tag, id } = e.detail || {}; oeffnen(); const f = seiteLaden();
    const senden = () => f.contentWindow?.postMessage({ typ: 'pb-kalender-tag', tag, id }, location.origin);
    if (f.contentDocument?.readyState === 'complete' && f.contentWindow?.PBKalenderDaten) setTimeout(senden, 50); else { f.src = RAHMEN + '?tag=' + encodeURIComponent(tag || '') + (id ? '&id=' + encodeURIComponent(id) : ''); }
  });
  addEventListener('pb:kalender-meldung', (e) => { const m = e.detail; if (m?.text && m.kind === 'error' && typeof window.toast === 'function') window.toast(m.text); });

  /* ---------- Backup des Tresors (native-sicherung.js): über den Glocke-Rahmen, der immer läuft ---------- */
  function daten() {
    return new Promise((fertig, fehler) => {
      const bis = Date.now() + 20000;
      const sehen = () => { let d = null; try { d = glocke.contentWindow?.PBKalenderDaten; } catch { /* noch nicht da */ }
        if (d) fertig(d); else if (Date.now() > bis) fehler(new Error('Kalender nicht erreichbar')); else setTimeout(sehen, 100); };
      sehen();
    });
  }
  window.PBKalender = Object.freeze({
    snapshot: async () => (await daten()).schnappschuss(),
    mergeSnapshot: async (text) => (await daten()).einlesen(text),
    anzahl: async () => (await daten()).anzahl(),
    oeffnen,
    /** Stapel prüfen (native/native-stapel.js): bestätigte Termine als Fristen der Familienakte („deadline“) eintragen – über denselben
     *  Einlese-Weg wie das Backup (ergänzt nur). Nur nach Bestätigung im Prüffenster. Gibt die Zahl der neu eingetragenen zurück. */
    termineEintragen: async (liste) => {
      const jetzt = new Date().toISOString(), basis = Date.now().toString(36);
      const records = (liste || []).filter((t) => t && /^\d{4}-\d{2}-\d{2}$/.test(String(t.datum || ''))).map((t, i) => ({
        id: 'FRIST-PB-' + basis + '-' + i, recordType: 'deadline', createdAt: jetzt, updatedAt: jetzt, status: 'offen',
        source: 'Private Brain Pro · Stapel prüfen' + (t.quelle ? ' · ' + t.quelle : ''), notes: t.zitat ? '„' + t.zitat + '“' : null,
        data: { title: String(t.titel || 'Termin').slice(0, 120), dueAt: t.datum } }));
      if (!records.length) return 0;
      return (await daten()).einlesen(JSON.stringify({ app: 'private-brain-pro', art: 'kalender', v: 2, created: Date.now(), records, relations: [] }), 'Stapel prüfen');
    },
  });

  const start = () => {
    knopfSetzen(); document.body.append(glocke);
    if (sichtbar()) seiteLaden();
    new MutationObserver(() => { knopfBeschriften(); if (seite) seite.title = titel(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else setTimeout(start, 0);
})();
