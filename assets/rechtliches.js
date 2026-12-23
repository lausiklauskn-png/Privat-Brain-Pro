/* Rechtliches in den Einstellungen (Klaus 23.12.2026): Impressum, Haftungsausschluss, Datenschutz und Lizenz ohne Fußzeile und ohne
   eigene Seite. Einzige Quelle ist impressum.html (section[data-recht]); hier wird sie nur gezeigt, sobald der Kasten zu sehen ist.
   Oben je ein Knopf zum Springen. Klappt das Laden nicht, bleibt der Verweis auf die Seite selbst. */
(() => {
  'use strict';
  const kasten = document.getElementById('pbRechtliches'), ziel = document.getElementById('pbRechtText');
  if (!kasten || !ziel) return;
  const NAMEN = { impressum: ['Impressum', 'Imprint', 'Выходные данные', 'Nota prawna'], haftung: ['Haftungsausschluss', 'Disclaimer', 'Отказ от ответственности', 'Wyłączenie odpowiedzialności'],
    datenschutz: ['Datenschutz', 'Privacy', 'Конфиденциальность', 'Prywatność'], lizenz: ['Lizenz', 'Licence', 'Лицензия', 'Licencja'] };
  const NUR_DEUTSCH = ['', 'The texts are in German; the German wording applies.', 'Тексты на немецком языке; действует немецкая редакция.', 'Teksty są po niemiecku; obowiązuje wersja niemiecka.'];
  const l = () => Math.max(0, ['de', 'en', 'ru', 'pl'].indexOf((document.documentElement.lang || 'de').slice(0, 2)));
  const leiste = document.createElement('div'), hinweis = document.createElement('p'); leiste.className = 'btnrow pb-recht-leiste'; hinweis.className = 'hint';
  const worte = () => { for (const b of leiste.children) b.textContent = NAMEN[b.dataset.rechtZiel][l()]; hinweis.textContent = NUR_DEUTSCH[l()]; hinweis.hidden = !l(); };
  let fertig = false, laeuft = false;
  async function laden() {
    if (fertig || laeuft) return; laeuft = true;
    try {
      const r = await fetch('impressum.html'); if (!r.ok) throw new Error(String(r.status));
      const seite = new DOMParser().parseFromString(await r.text(), 'text/html'), teile = [...seite.querySelectorAll('section[data-recht]')].filter((t) => NAMEN[t.dataset.recht]);
      if (teile.length !== 4) throw new Error('impressum.html');
      leiste.replaceChildren(...teile.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost'; b.dataset.rechtZiel = t.dataset.recht; b.onclick = () => ziel.querySelector('section[data-recht="' + t.dataset.recht + '"]').scrollIntoView({ block: 'start' }); return b; }));
      ziel.replaceChildren(leiste, hinweis, ...teile.map((t) => document.importNode(t, true))); worte(); fertig = true;
    } catch {
      const a = document.createElement('a'); a.href = 'impressum.html'; a.textContent = NAMEN.impressum[l()] + ' · ' + NAMEN.datenschutz[l()] + ' · ' + NAMEN.lizenz[l()]; ziel.replaceChildren(a);
    } finally { laeuft = false; }
  }
  new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) void laden(); }).observe(kasten);
  new MutationObserver(worte).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
