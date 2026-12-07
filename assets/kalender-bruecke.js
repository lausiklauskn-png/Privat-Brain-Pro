/* Brücke im Kalender-Rahmen (assets/kalender-rahmen/index.html, vor dem Bündel geladen): was die Ansichten der Familienakte von der App
 * brauchen, aus der Seite darüber (gleicher Ursprung).
 *
 * 1. Gerätekalender (Android): die Ansichten fragen window.Capacitor.Plugins.FamilienakteKalender. Hier steht nur genau dieses Plugin
 *    der App (FamilienakteKalenderPlugin, byte-gleich aus der Familienakte) – nicht das ganze Capacitor, damit das Diktat der Ansichten
 *    nicht am Weg der App vorbei geht.
 * 2. Google/Microsoft unter Windows: benannt weggelassen (die Windows-App von Private Brain Pro hat den Befehl „fa_kalender“ der
 *    Familienakte nicht). Leere Kennungen → die Ansichten sagen „noch nicht eingerichtet“; Gerätedatei (.ics) bleibt.
 * 3. Mikrofon: die Ansichten der Familienakte diktieren über
 * window.SpeechRecognition. In der App von Private Brain Pro führt das hier zur Spracheingabe der App (native/native-speech.js,
 * PBDiktat.sitzung): dieselbe Wahl wie überall (Android ohne Fenster, Whisper auf dem Gerät, Sprachfenster). In der Web-App fehlt
 * PBDiktat – dann bleibt die Erkennung des Browsers, wie in der Familienakte. Muster: Private Akte lädt dort sprache.js vor dem Bündel. */
(() => {
  'use strict';
  let P = null;
  try { P = window.parent !== window ? window.parent : null; void P?.document; } catch { P = null; /* fremder Rahmen */ }
  if (!P) return;
  const cap = P.Capacitor, plattform = cap?.getPlatform?.();
  const geraet = cap?.Plugins?.FamilienakteKalender;
  if (plattform === 'android' && geraet) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { FamilienakteKalender: geraet } };
  if (plattform === 'windows') window.FamilienakteKalenderKonten = { googleWeb: '', googleDesktop: '', microsoft: '' };
  const D = P.PBDiktat;
  if (!D || typeof D.sitzung !== 'function') return;
  const SPRACHE = { de: 'de-DE', en: 'en-US', ru: 'ru-RU', pl: 'pl-PL' };
  class PBErkennung {
    constructor() { this.lang = 'de-DE'; this.continuous = true; this.interimResults = true; this.oneShot = true; this.onstart = this.onresult = this.onerror = this.onend = null; this._teile = []; this._griff = null; }
    start() {
      let oben = 'de'; try { oben = (window.parent.document.documentElement.lang || 'de').slice(0, 2); } catch { /* bleibt de */ }
      let sprache = SPRACHE[oben] || this.lang; try { sprache = window.parent.PBInputLanguage?.locale?.() || sprache; } catch { /* Sprache der Seite */ }
      setTimeout(() => this.onstart?.(), 0);
      this._griff = D.sitzung(sprache, (text) => {
        this._teile.push(text);
        const results = this._teile.map((t) => Object.assign([{ transcript: t }], { isFinal: true }));
        this.onresult?.({ resultIndex: results.length - 1, results });
      }, (fehler) => { if (fehler && fehler !== 'no-speech') this.onerror?.({ error: fehler }); this.onend?.(); });
    }
    stop() { this._griff?.stopp(); }
    abort() { this._griff?.stopp(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = PBErkennung;
  // Auf dem Gerät: auch mit getrenntem Internet erlaubt (die Familienakte fragt dann nicht nach dem Internetschalter).
  window.FamilienakteDiktat = { offlineFaehig: true };
})();
