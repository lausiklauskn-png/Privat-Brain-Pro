/* Netz der mitgelieferten Werkzeuge erst auf Tipp (Entscheidung Klaus 28.12.2026: keine Verbindung beim Öffnen). Lädt als zweites Skript in
   jeder Werkzeug-Seite; tools/native/prepare-web.mjs hängt die Pinnwand an (apps/ bleibt unverändert). Die Seiten lauschen auch nicht mehr von
   selbst: assets/nostr-listen-init.js wird nicht mitgeliefert. Wer sich im SBKIM-Fenster verbindet, lauscht wie bisher (Modul 23). */
(() => {
  'use strict';
  const T = {
    aus: ['Noch nicht verbunden', 'Not connected yet', 'Пока не подключено', 'Jeszcze nie połączono'],
    knopf: ['Pinnwand verbinden', 'Connect pin board', 'Подключить доску', 'Połącz tablicę'],
    satz: ['Die Pinnwand ist nicht verbunden. Zum Lesen und Schreiben von Zetteln braucht sie das Internet.',
      'The pin board is not connected. It needs the internet to read and write notes.',
      'Доска не подключена. Чтобы читать и писать заметки, ей нужен интернет.',
      'Tablica nie jest połączona. Do czytania i pisania kartek potrzebuje internetu.']
  };
  // Die Pinnwand selbst ist deutsch; die Sprache der App nimmt sie, wo sie das App-Fenster lesen darf.
  const sprache = () => { let l = ''; try { l = parent.document.documentElement.lang; } catch { /* Windows: eigenes Fenster */ } return Math.max(0, ['de', 'en', 'ru', 'pl'].indexOf(String(l || document.documentElement.lang || 'de').slice(0, 2))); };
  const wort = k => T[k][sprache()];
  let start = null, leiste = null;
  // Antwort-Erlaubnis (Bauregel „Netz und Inhalte“): nur im eigenen Netz. Unterlagen haben beide Werkzeuge nicht; Modul 05 bekommt keine Erlaubnis und schweigt.
  const erlaubnis = () => { try { const r = window.SbkimRendezvous; r?.configure({ canAnswer: () => r._meta.network === 'eigen' }); return !!r; } catch { return false; } };
  const uhr = setInterval(() => { if (erlaubnis()) clearInterval(uhr); }, 200);   // die Pinnwand lädt die Module erst nach dem Öffnen
  const N = window.PBToolNetz = {
    an: false, wort,
    /** Die Pinnwand meldet, was beim Verbinden zu tun ist; vorher passiert nichts davon. */
    bereit(tun) {
      start = tun;
      leiste = document.createElement('div'); leiste.id = 'pb-tool-netz'; leiste.className = 'card';
      const p = document.createElement('p'), b = document.createElement('button');
      p.textContent = wort('satz'); p.style.margin = '0 0 8px'; b.type = 'button'; b.className = 'tbtn'; b.textContent = wort('knopf'); b.onclick = () => N.verbinden();
      leiste.append(p, b); (document.querySelector('main') || document.body).prepend(leiste);
    },
    verbinden() { if (N.an || !start) return; N.an = true; leiste?.remove(); start(); }
  };
})();
