/* Viele Dateien holen (1.0.81, Klaus 25.12.2026 über HS-WPP: 557 Briefe auf einmal). Drei Dinge rund um das Abholen aus dem Pro-Tresor:
   1. Solange geholt wird, bleibt der Bildschirm an und die App am Leben (Android: ProVault.bildschirmWach und der Vordergrund-Dienst
      ProHintergrund mit Stand und „Abbrechen“; Windows und Browser: Wake Lock der Seite). Danach gilt sofort wieder die Einstellung des Geräts.
   2. „noch 498 von 557 · etwa 12 min“: zählt rückwärts; die Restzeit kommt aus den letzten Dateien und steht erst da, wenn sie etwas taugt.
   3. Die Schlussmeldung bleibt stehen, auch über einen Neustart, bis man sie schließt. Sie zählt aus den dauerhaften Quittungen, was aus
      diesem Tresor insgesamt da ist – so stimmt die Zahl auch nach Abbruch oder wenn Android die App zwischendurch beendet hat. */
(() => {
  'use strict';
  if (window.PBHolen) return;
  const FERTIG = 'pb_holen_fertig_v1', LETZTE = 30, MIN_DATEIEN = 5, MIN_MS = 3000;
  const W = {
    de: { noch: 'Noch {k} von {n}', lesen: 'Texte lesen: noch {k} von {n}', titelLesen: 'Texte werden gelesen', anhaltenHolen: 'Holen anhalten', anhaltenLesen: 'Lesen anhalten', liest: 'Alle Dateien liegen sicher da. Die Texte werden noch gelesen: {n} offen.', steht: 'Alle Dateien liegen sicher da. Noch nicht gelesen: {n}.', weiter: 'Weiter lesen', voll: 'Das Lesen steht: Der Speicher ist voll oder gestört, die Texte ließen sich nicht speichern. Offen: {n}. Mach Platz und tippe auf „Weiter lesen“.', ohne1: '1 Datei ohne lesbaren Text.', ohne: '{n} Dateien ohne lesbaren Text.', min: 'etwa {m} min', kurz: 'unter 1 min', std: 'etwa {h} h {m} min', titel: 'Briefe werden geholt',
      geholt: 'Geholt: {k} von {n}, aus {o}.', geholtOhne: 'Geholt: {k} von {n}.', alles: 'Nichts ist offen geblieben.', offen: 'Noch offen: {n}. Einfach noch einmal holen, der Rest liegt weiter im Tresor.',
      gesamt: 'Insgesamt aus diesem Tresor da: {n}.', doppelt1: '1 Datei kam mit genau gleichem Inhalt zweimal und steht nur einmal da.', doppelt: '{n} Dateien kamen mit genau gleichem Inhalt noch einmal und stehen nur einmal da.', ansehen: 'Ansehen', zu: 'Schließen' },
    en: { noch: '{k} of {n} left', lesen: 'Reading texts: {k} of {n} left', titelLesen: 'Reading texts', anhaltenHolen: 'Stop fetching', anhaltenLesen: 'Stop reading', liest: 'All files are safely stored. Texts are still being read: {n} left.', steht: 'All files are safely stored. Not read yet: {n}.', weiter: 'Continue reading', voll: 'Reading has stopped: storage is full or failing, the texts could not be saved. Open: {n}. Free some space and tap “Continue reading”.', ohne1: '1 file without readable text.', ohne: '{n} files without readable text.', min: 'about {m} min', kurz: 'under 1 min', std: 'about {h} h {m} min', titel: 'Getting letters',
      geholt: 'Fetched: {k} of {n}, from {o}.', geholtOhne: 'Fetched: {k} of {n}.', alles: 'Nothing is left open.', offen: 'Still open: {n}. Just fetch again, the rest is still in the vault.',
      gesamt: 'Here in total from this vault: {n}.', doppelt1: '1 file came twice with exactly the same content and is listed once.', doppelt: '{n} files came again with exactly the same content and are listed once.', ansehen: 'View', zu: 'Close' },
    ru: { noch: 'Осталось {k} из {n}', lesen: 'Чтение текстов: осталось {k} из {n}', titelLesen: 'Чтение текстов', anhaltenHolen: 'Остановить', anhaltenLesen: 'Остановить чтение', liest: 'Все файлы надёжно сохранены. Тексты ещё читаются: {n}.', steht: 'Все файлы надёжно сохранены. Ещё не прочитано: {n}.', weiter: 'Читать дальше', voll: 'Чтение остановлено: память заполнена или недоступна, тексты не удалось сохранить. Осталось: {n}. Освободите место и нажмите «Читать дальше».', ohne1: '1 файл без читаемого текста.', ohne: 'Файлов без читаемого текста: {n}.', min: 'около {m} мин', kurz: 'меньше 1 мин', std: 'около {h} ч {m} мин', titel: 'Письма загружаются',
      geholt: 'Получено: {k} из {n}, из {o}.', geholtOhne: 'Получено: {k} из {n}.', alles: 'Ничего не осталось.', offen: 'Осталось: {n}. Просто заберите ещё раз, остальное лежит в сейфе.',
      gesamt: 'Всего из этого сейфа: {n}.', doppelt1: '1 файл пришёл дважды с одинаковым содержимым и показан один раз.', doppelt: 'Файлов с одинаковым содержимым: {n}, они показаны один раз.', ansehen: 'Показать', zu: 'Закрыть' },
    pl: { noch: 'Jeszcze {k} z {n}', lesen: 'Czytanie tekstów: jeszcze {k} z {n}', titelLesen: 'Czytanie tekstów', anhaltenHolen: 'Zatrzymaj', anhaltenLesen: 'Zatrzymaj czytanie', liest: 'Wszystkie pliki są bezpiecznie zapisane. Teksty są jeszcze czytane: {n}.', steht: 'Wszystkie pliki są bezpiecznie zapisane. Jeszcze nieprzeczytane: {n}.', weiter: 'Czytaj dalej', voll: 'Czytanie zatrzymane: pamięć jest pełna lub niedostępna, tekstów nie udało się zapisać. Pozostało: {n}. Zwolnij miejsce i stuknij „Czytaj dalej”.', ohne1: '1 plik bez czytelnego tekstu.', ohne: 'Pliki bez czytelnego tekstu: {n}.', min: 'około {m} min', kurz: 'poniżej 1 min', std: 'około {h} h {m} min', titel: 'Pobieranie listów',
      geholt: 'Pobrano: {k} z {n}, z {o}.', geholtOhne: 'Pobrano: {k} z {n}.', alles: 'Nic nie pozostało.', offen: 'Pozostało: {n}. Pobierz jeszcze raz, reszta leży nadal w sejfie.',
      gesamt: 'Razem z tego sejfu: {n}.', doppelt1: '1 plik przyszedł dwa razy z identyczną treścią i jest widoczny raz.', doppelt: 'Pliki z identyczną treścią: {n}, widoczne są raz.', ansehen: 'Pokaż', zu: 'Zamknij' }
  };
  const w = (k, v = {}) => (W[document.documentElement.lang] || W.de)[k].replace(/\{(\w)\}/g, (_, n) => v[n] ?? '');

  /* ---------- Bildschirm ---------- */
  const vault = () => window.Capacitor?.Plugins?.ProVault;
  let soll = false, sperre = null;
  async function seiteWach() {
    if (!soll || sperre || document.hidden || !navigator.wakeLock?.request) return;
    try {
      const s = await navigator.wakeLock.request('screen');
      if (!soll || sperre) { await s.release().catch(() => {}); return; }
      sperre = s; s.addEventListener?.('release', () => { if (sperre === s) sperre = null; });
    } catch { /* Gerät erlaubt es nicht: es wird trotzdem geholt */ }
  }
  async function wach(an) {
    soll = an;
    try { if (typeof vault()?.bildschirmWach === 'function') { await vault().bildschirmWach({ an }); return; } } catch { /* dann über die Seite */ }
    if (an) await seiteWach(); else { const s = sperre; sperre = null; await s?.release?.().catch(() => {}); }
  }
  // Der Wake Lock der Seite endet, sobald sie verdeckt ist: beim Zurückkommen neu nehmen.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && soll && typeof vault()?.bildschirmWach !== 'function') void seiteWach(); });
  // Eine neu geladene Seite holt noch nichts: ein hängen gebliebenes „an“ der vorigen aufheben.
  try { if (typeof vault()?.bildschirmWach === 'function') void Promise.resolve(vault().bildschirmWach({ an: false })).catch(() => {}); } catch { /* ohne Brücke */ }

  /* ---------- Restzeit ---------- */
  function restText(ms) {
    if (!Number.isFinite(ms) || ms < 0) return '';
    const min = Math.ceil(ms / 60000);
    return ms < 60000 ? w('kurz') : min < 60 ? w('min', { m: min }) : w('std', { h: Math.floor(min / 60), m: min % 60 });
  }
  const text = (offen, gesamt, ms, wort = 'noch') => { const r = restText(ms ?? NaN); return w(wort, { k: offen, n: gesamt }) + (r ? ' · ' + r : ''); };

  /* Android ab 12 darf den Start eines neuen Dienstes ablehnen, wenn die App verdeckt ist. Endet das Holen bei dunklem Bildschirm und sind noch
     Texte zu lesen, läuft deshalb derselbe Dienst weiter: ende() gibt ihn nicht ab, sondern legt ihn für das Lesen bereit. */
  const BEREIT_MS = 60000; let bereit = null, leser = 0;   // leser: Leseläufe, die schon ihre eigene Aufgabe haben
  function bereitlegen(a) {
    const b = { a, uhr: 0 }, weg = () => { if (bereit !== b) return; bereit = null; clearTimeout(b.uhr); a.ende(); };
    b.uhr = setTimeout(weg, BEREIT_MS); bereit = b;
    a.signal.addEventListener('abort', () => { if (bereit === b) { window.PBNachlesen?.anhalten(); weg(); } });
  }
  function uebernehmen(titel) { const b = bereit; if (!b) return null; bereit = null; clearTimeout(b.uhr); b.a.titel?.(titel); return b.a; }

  /** Ein Holen (oder mit art „lesen“ ein Nachlesen) von `gesamt` Dateien. fertig(n) nach jeder; ende() immer (finally). abbrechen läuft bei „Abbrechen“ in der Mitteilung. */
  function beginnen({ gesamt, abbrechen, art = 'holen', wach: bildschirm = true }) {
    const lesen = art === 'lesen'; if (lesen) leser++;
    const dauer = [], start = performance.now(); let zuletzt = start, da = 0, vorbei = false;
    const rest = () => (da < MIN_DATEIEN || zuletzt - start < MIN_MS ? NaN : dauer.reduce((a, b) => a + b, 0) / dauer.length * (gesamt - da));
    const satz = () => text(gesamt - da, gesamt, rest(), lesen ? 'lesen' : 'noch');
    if (bildschirm) void wach(true);
    // Nicht darauf warten: die Frage nach der Mitteilung (einmal je Gerät) soll das Holen nicht aufhalten.
    const titel = w(lesen ? 'titelLesen' : 'titel');
    const dienst = Promise.resolve((lesen && uebernehmen(titel)) || window.ProHintergrund?.beginnen({ art, titel, text: satz() })).then((a) => {
      if (vorbei) { a?.ende(); return null; }
      a?.signal?.addEventListener('abort', () => { if (!vorbei) abbrechen?.(); }); if (a) a.stand(satz(), da, gesamt); return a;
    }).catch(() => null);
    let aufgabe = null; void dienst.then((a) => { aufgabe = a; });
    return Object.freeze({
      text: satz, prozent: () => (gesamt ? da / gesamt * 100 : 0),
      gesamtWird(n) { if (n > gesamt) gesamt = n; },   // es kam noch etwas dazu
      fertig(n) { const t = performance.now(); if (n > da) { dauer.push((t - zuletzt) / (n - da)); if (dauer.length > LETZTE) dauer.shift(); } zuletzt = t; da = n; aufgabe?.stand(satz(), da, gesamt); },
      ende() { if (vorbei) return; vorbei = true; if (lesen) leser--; if (bildschirm) void wach(false); if (!lesen && !leser && aufgabe && !aufgabe.signal.aborted && !bereit && window.PBNachlesen?.offen()) bereitlegen(aufgabe); /* gleich, nicht erst im nächsten Zug: das Lesen beginnt sofort */ else void dienst.then((a) => a?.ende()); }
    });
  }

  /* ---------- Schlussmeldung ---------- */
  let karte = null;
  const lesen = () => { try { return JSON.parse(localStorage.getItem(FERTIG) || 'null'); } catch { return null; } };
  const ungelesen = () => window.PBNachlesen?.offen() || 0;
  const satzTeile = (e) => [
    e.ort ? w('geholt', { k: e.geholt, n: e.gesamt, o: e.ort }) : w('geholtOhne', { k: e.geholt, n: e.gesamt }),
    e.offen ? w('offen', { n: e.offen }) : w('alles'),
    e.insgesamt > e.geholt ? w('gesamt', { n: e.insgesamt }) : '',
    e.doppelt ? w(e.doppelt === 1 ? 'doppelt1' : 'doppelt', { n: e.doppelt }) : '', ...(e.zusatz || []),
    ungelesen() ? w(window.PBNachlesen.laeuft() ? 'liest' : window.PBNachlesen.grund?.() === 'voll' ? 'voll' : 'steht', { n: ungelesen() }) : e.ohneText ? w(e.ohneText === 1 ? 'ohne1' : 'ohne', { n: e.ohneText }) : ''
  ].filter(Boolean);
  function zeigen() {
    const e = lesen(); if (!e) { karte?.remove(); karte = null; return; }
    if (!karte) { karte = document.createElement('div'); karte.id = 'pbHolenFertig'; karte.className = 'pb-holen-fertig'; karte.setAttribute('role', 'status'); }
    const p = document.createElement('p'); p.textContent = satzTeile(e).join(' ');
    const knopf = (k, fn, kl) => { const b = document.createElement('button'); b.type = 'button'; b.className = kl; b.textContent = w(k); b.dataset.holen = k; b.onclick = fn; return b; };
    const steht = ungelesen() && !window.PBNachlesen.laeuft();
    karte.replaceChildren(p, ...(steht ? [knopf('weiter', () => void window.PBNachlesen.lesen({ nochmal: true }), 'primary')] : []), knopf('ansehen', () => window.PBWorkspace?.navigate('explorer'), 'ghost'), knopf('zu', () => { try { localStorage.removeItem(FERTIG); } catch { /* dann bis zum Neustart */ } karte?.remove(); karte = null; }, 'ghost'));
    const wrap = document.querySelector('.wrap') || document.body, anker = wrap.querySelector(':scope>.native-toolbar-row') || wrap.querySelector(':scope>header.top');
    if (!karte.isConnected) { if (anker) anker.after(karte); else wrap.prepend(karte); }
  }
  /** Ergebnis merken und stehen lassen: {geholt, gesamt, offen, insgesamt, doppelt, ort, zusatz[]}. */
  function fertigMelden(e) { try { localStorage.setItem(FERTIG, JSON.stringify(e)); } catch { /* ohne Speicher nur bis zum Neustart nicht da */ } zeigen(); }

  /** Beim Nachlesen, Brief für Brief: was ohne lesbaren Text blieb (oder ihn doch bekam), steht sofort in der Schlussmeldung. false = es gibt keine. */
  function nachtragen(n) { const e = lesen(); if (!e) return false; fertigMelden({ ...e, ohneText: Math.max(0, (e.ohneText || 0) + n) }); return true; }
  /** Am Ende des Nachlesens: was in keiner Schlussmeldung steht, kurz als Hinweis. */
  function nachtrag(ohneText) { if (ohneText > 0) try { toast(w(ohneText === 1 ? 'ohne1' : 'ohne', { n: ohneText })); } catch { /* ohne Hinweis */ } }
  // Gibt es keine Schlussmeldung (eigene Dateien, schon geschlossen), sagt es ein Hinweis.
  let gesagt = false;
  window.addEventListener('pb-nachlesen', () => { zeigen(); const voll = window.PBNachlesen?.grund?.() === 'voll'; if (voll && !gesagt && !lesen()) try { toast(w('voll', { n: ungelesen() }), 9000); } catch { /* ohne Hinweis */ } gesagt = voll; });

  window.PBHolen = Object.freeze({ beginnen, wort: w, nachtrag, nachtragen, fertigMelden, text, restText, saetze: satzTeile });
  new MutationObserver(zeigen).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', zeigen, { once: true }); else zeigen();
})();
