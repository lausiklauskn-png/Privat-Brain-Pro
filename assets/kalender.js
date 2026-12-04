/* Kalender in Private Brain Pro (Klaus 04.12.2026: „der Kalender komplett, so wie er … mit Privatakte und Familienakte fertig ist, in
 * Private Brain hineingezogen … funktionsfähig integriert“; in allen Apps „immer gleich, gepinnt“).
 *
 * Die Rechnung kommt unverändert aus der Familienakte: assets/kalenderkern/ (byte-gleich mit Pin, nur über tools/kalender-nachziehen.mjs,
 * `--pruefen` in npm test): Termine und Erinnerungen (kalender.ts), Ansichten und Farben (kalender-ansicht.ts), das eine Eingabefenster
 * für Erinnerung, Tagebuch und Notiz (kalender-eingabe.ts), doppelte Termine (kalender-doppelte.ts) und das Erkennen von
 * „erinnere mich morgen um 9 …“ / „Tagebucheintrag …“ (kalender-text.ts, Auszug aus family-memory.ts). Hier steht nur der Anschluss:
 * Seite, Fenster, Speicher, Glocke, Übergabe an den Gerätekalender.
 *
 * Gespeichert wird auf diesem Gerät (localStorage `pb_kalender_v1`), in der Form der Familienakte (recordType „task“ für Termine,
 * „memory“ für Tagebuch und Notiz), und mit „Backup des Tresors“ (native-sicherung.js: PBKalender.snapshot/mergeSnapshot).
 * Grenzen (docs/KALENDER.md): die Glocke läutet nur, solange die App offen ist; für Erinnerungen bei geschlossener App die Termine
 * mit „In den Gerätekalender“ übergeben (.ics mit Erinnerungen). Kein Abgleich mit Google/Microsoft.
 */
(() => {
  'use strict';
  if (window.PBKalender) return;
  const KEY = 'pb_kalender_v1', AUS = 'pb_kalender_doppelt_aus_v1', GEMELDET = 'pb_kalender_gemeldet_v1', ANSICHT = 'pb_kalender_ansicht_v1', KAESTEN = 'pb_kalender_kaesten_v1';
  const LANGS = ['de', 'en', 'ru', 'pl'];
  const sprache = () => { const l = (document.documentElement.lang || 'de').slice(0, 2); return LANGS.includes(l) ? l : 'de'; };
  const W = {
    titel: ['Kalender', 'Calendar', 'Календарь', 'Kalendarz'],
    heute: ['Heute', 'Today', 'Сегодня', 'Dziś'], zurueck: ['Zurück', 'Previous', 'Назад', 'Wstecz'], weiter: ['Weiter', 'Next', 'Вперёд', 'Dalej'],
    erinnerung: ['Erinnerung', 'Reminder', 'Напоминание', 'Przypomnienie'], tagebuch: ['Tagebuch', 'Diary', 'Дневник', 'Dziennik'], notiz: ['Notiz', 'Note', 'Заметка', 'Notatka'],
    notizen: ['Notizen', 'Notes', 'Заметки', 'Notatki'],
    hErinnerung: ['Mit Tag und Uhrzeit – die Glocke meldet sich', 'With day and time – the bell rings', 'С датой и временем – сработает колокольчик', 'Z dniem i godziną – zadzwoni dzwonek'],
    hTagebuch: ['Ein Eintrag ins Tagebuch, mit Stimmung', 'A diary entry, with mood', 'Запись в дневник с настроением', 'Wpis do dziennika z nastrojem'],
    hNotiz: ['Kurz festhalten, ohne Erinnerung', 'Jot it down, no reminder', 'Коротко записать, без напоминания', 'Krótko zapisać, bez przypomnienia'],
    pErinnerung: ['Zum Beispiel: Erinnere mich morgen um 9 Uhr, Jens anzurufen', 'For example: remind me tomorrow at 9 to call Jens', 'Например: напомни завтра в 9 позвонить Йенсу', 'Na przykład: przypomnij mi jutro o 9, żeby zadzwonić do Jensa'],
    pTagebuch: ['Was war heute?', 'What happened today?', 'Что было сегодня?', 'Co było dzisiaj?'], pNotiz: ['Was möchtest du festhalten?', 'What would you like to note?', 'Что записать?', 'Co chcesz zapisać?'],
    pWeiter: ['Nächster Eintrag …', 'Next entry …', 'Следующая запись …', 'Następny wpis …'],
    ansichten: { tag: ['Tag', 'Day', 'День', 'Dzień'], woche: ['Woche', 'Week', 'Неделя', 'Tydzień'], w2: ['2 Wochen', '2 weeks', '2 недели', '2 tygodnie'], w3: ['3 Wochen', '3 weeks', '3 недели', '3 tygodnie'], monat: ['Monat', 'Month', 'Месяц', 'Miesiąc'], jahr: ['Jahr', 'Year', 'Год', 'Rok'] },
    kw: ['KW', 'Wk', 'Нед.', 'Tydz.'],
    demnaechst: ['Demnächst', 'Coming up', 'Скоро', 'Wkrótce'], keineTermine: ['Keine offenen Termine.', 'No open appointments.', 'Нет открытых встреч.', 'Brak otwartych terminów.'],
    keineNotiz: ['Noch keine Notiz.', 'No note yet.', 'Пока нет заметок.', 'Brak notatek.'], keinTagebuch: ['Noch kein Eintrag.', 'No entry yet.', 'Пока нет записей.', 'Brak wpisów.'],
    leerTag: ['An diesem Tag steht nichts.', 'Nothing on this day.', 'В этот день ничего нет.', 'Tego dnia nic nie ma.'],
    text: ['Text', 'Text', 'Текст', 'Tekst'], datum: ['Tag', 'Date', 'Дата', 'Data'], uhrzeit: ['Uhrzeit', 'Time', 'Время', 'Godzina'],
    bis: ['bis (Tag)', 'until (day)', 'до (дата)', 'do (dzień)'], ende: ['Ende', 'End', 'Конец', 'Koniec'], farbe: ['Farbe', 'Colour', 'Цвет', 'Kolor'],
    erinnern: ['Erinnern', 'Remind', 'Напомнить', 'Przypomnij'], erinnernLassen: ['Erinnern lassen', 'Remind me', 'Напомнить мне', 'Przypomnij mi'],
    stimmung: ['Stimmung', 'Mood', 'Настроение', 'Nastrój'],
    stimmungen: [['schlecht', 'bad', 'плохо', 'źle'], ['eher schlecht', 'rather bad', 'скорее плохо', 'raczej źle'], ['mittel', 'okay', 'средне', 'średnio'], ['gut', 'good', 'хорошо', 'dobrze'], ['sehr gut', 'very good', 'очень хорошо', 'bardzo dobrze']],
    speichern: ['Speichern', 'Save', 'Сохранить', 'Zapisz'], fertig: ['Fertig', 'Done', 'Готово', 'Gotowe'], abbrechen: ['Abbrechen', 'Cancel', 'Отмена', 'Anuluj'],
    gespeichert: ['Gespeichert.', 'Saved.', 'Сохранено.', 'Zapisano.'], leer: ['Bitte erst etwas schreiben oder sprechen.', 'Please write or say something first.', 'Сначала напишите или продиктуйте текст.', 'Najpierw coś napisz lub powiedz.'],
    keinDatum: ['Bitte einen Tag wählen.', 'Please choose a date.', 'Выберите дату.', 'Wybierz datę.'],
    bearbeiten: ['Bearbeiten', 'Edit', 'Изменить', 'Edytuj'], loeschen: ['Löschen', 'Delete', 'Удалить', 'Usuń'], erledigt: ['Erledigt', 'Done', 'Выполнено', 'Zrobione'],
    wieder: ['Wieder offen', 'Reopen', 'Снова открыть', 'Otwórz ponownie'], wiederherstellen: ['Wiederherstellen', 'Restore', 'Восстановить', 'Przywróć'],
    endgueltig: ['Endgültig löschen', 'Delete for good', 'Удалить навсегда', 'Usuń na stałe'], papierkorb: ['Papierkorb', 'Bin', 'Корзина', 'Kosz'],
    geloescht: ['In den Papierkorb gelegt.', 'Moved to the bin.', 'Перемещено в корзину.', 'Przeniesiono do kosza.'],
    doppelte: ['Doppelte', 'Duplicates', 'Дубликаты', 'Duplikaty'], zusammen: ['Zusammenführen', 'Merge', 'Объединить', 'Scal'], beide: ['Beide behalten', 'Keep both', 'Оставить оба', 'Zachowaj oba'],
    doppelHilfe: ['Behalten wird der ältere Eintrag; er bekommt Notiz, Farbe und Erinnerungen des anderen, wenn ihm welche fehlen. Der andere geht in den Papierkorb.', 'The older entry is kept and takes over note, colour and reminders it lacks. The other goes to the bin.', 'Сохраняется более ранняя запись; она получает заметку, цвет и напоминания другой. Другая попадает в корзину.', 'Zostaje starszy wpis; przejmuje brakującą notatkę, kolor i przypomnienia. Drugi trafia do kosza.'],
    keineDoppelten: ['Keine doppelten Termine.', 'No duplicate appointments.', 'Дубликатов нет.', 'Brak zduplikowanych terminów.'],
    gleicheKennung: ['gleiche Kennung', 'same identifier', 'тот же идентификатор', 'ten sam identyfikator'], gleicherTitel: ['gleicher Titel, Tag und Uhrzeit', 'same title, day and time', 'то же название, дата и время', 'ten sam tytuł, dzień i godzina'],
    ics: ['In den Gerätekalender', 'To device calendar', 'В календарь устройства', 'Do kalendarza urządzenia'],
    icsHilfe: ['Gibt alle offenen Termine als Kalenderdatei (.ics) mit ihren Erinnerungen weiter – der Gerätekalender erinnert dann auch, wenn Private Brain Pro geschlossen ist.', 'Hands all open appointments over as a calendar file (.ics) with reminders – the device calendar then reminds you even when Private Brain Pro is closed.', 'Передаёт все открытые встречи файлом календаря (.ics) с напоминаниями – календарь устройства напомнит, даже если Private Brain Pro закрыт.', 'Przekazuje wszystkie otwarte terminy jako plik kalendarza (.ics) z przypomnieniami – kalendarz urządzenia przypomni nawet przy zamkniętej aplikacji.'],
    icsLeer: ['Keine offenen Termine zum Übergeben.', 'No open appointments to hand over.', 'Нет открытых встреч для передачи.', 'Brak otwartych terminów do przekazania.'],
    icsGespeichert: ['Kalenderdatei gespeichert.', 'Calendar file saved.', 'Файл календаря сохранён.', 'Zapisano plik kalendarza.'],
    erlauben: ['Mitteilungen erlauben', 'Allow notifications', 'Разрешить уведомления', 'Zezwól na powiadomienia'],
    glocke: ['Erinnerung', 'Reminder', 'Напоминание', 'Przypomnienie'], oeffnen: ['Öffnen', 'Open', 'Открыть', 'Otwórz'], ok: ['OK', 'OK', 'OK', 'OK'],
    info: ['Erklärung', 'Explanation', 'Пояснение', 'Wyjaśnienie'],
    infoText: ['Termine, Erinnerungen, Tagebuch und Notizen bleiben auf diesem Gerät und gehen mit „Backup des Tresors“ mit. Die Glocke läutet, solange Private Brain Pro offen ist. Für Erinnerungen bei geschlossener App „In den Gerätekalender“ wählen.', 'Appointments, reminders, diary and notes stay on this device and are included in “Vault backup”. The bell rings while Private Brain Pro is open. For reminders when the app is closed, choose “To device calendar”.', 'Встречи, напоминания, дневник и заметки остаются на этом устройстве и входят в «Резервную копию сейфа». Колокольчик звонит, пока Private Brain Pro открыт. Для напоминаний при закрытом приложении выберите «В календарь устройства».', 'Terminy, przypomnienia, dziennik i notatki zostają na tym urządzeniu i trafiają do „Kopii sejfu”. Dzwonek działa, gdy Private Brain Pro jest otwarty. Aby przypominać przy zamkniętej aplikacji, wybierz „Do kalendarza urządzenia”.'],
    mehr: ['weitere', 'more', 'ещё', 'więcej'], uhr: [' Uhr', '', '', ''], ganztags: ['ohne Uhrzeit', 'no time', 'без времени', 'bez godziny'],
    fehlerKern: ['Der Kalender konnte nicht geladen werden.', 'The calendar could not be loaded.', 'Не удалось загрузить календарь.', 'Nie udało się wczytać kalendarza.'],
    fragLoeschen: ['Endgültig löschen? Das lässt sich nicht rückgängig machen.', 'Delete for good? This cannot be undone.', 'Удалить навсегда? Это нельзя отменить.', 'Usunąć na stałe? Tego nie można cofnąć.'],
  };
  const t = (k) => { const v = W[k]; return Array.isArray(v) ? v[LANGS.indexOf(sprache())] : k; };
  const ta = (arr) => arr[LANGS.indexOf(sprache())];
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const knopf = (text, cls, fn, attrs = {}) => { const b = make('button', cls || 'ghost', text); b.type = 'button'; if (fn) b.addEventListener('click', fn); for (const [k, v] of Object.entries(attrs)) b.setAttribute(k, v); return b; };
  const SVG = {
    kalender: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    glocke: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    buch: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    blatt: '<path d="M6 3h9l4 4v14H6Z"/><path d="M15 3v4h4M9 12h7M9 16h5"/>',
    stift: '<path d="M4 20l4-1 11-11-3-3L5 16Z"/>', haken: '<path d="m5 12 5 5 9-10"/>', muell: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    links: '<path d="m15 5-7 7 7 7"/>', rechts: '<path d="m9 5 7 7-7 7"/>', teilen: '<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>', i: '<circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-10v.01"/>',
    zurueck: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="m8 5-4 4 4 4"/>', doppelt: '<rect x="4" y="4" width="11" height="11" rx="1.5"/><rect x="9" y="9" width="11" height="11" rx="1.5"/>',
  };
  const icon = (name, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SVG[name]}</svg>`;
  // Ohne „compact-tool“: das zwingt in der App jeden Knopf auf 36 px Breite – Knöpfe mit Wort liefen ineinander (Tablet 1.0.69, Klaus 04.12.2026).
  const symKnopf = (name, label, fn, cls = 'ghost pb-kal-sym') => { const b = knopf('', cls, fn, { title: label, 'aria-label': label }); b.innerHTML = icon(name); return b; };

  /* ---------- Kern ---------- */
  let K = null, kernFehler = null;
  const pfad = (n) => new URL('assets/kalenderkern/' + n + '.js', document.baseURI).href;
  const kern = () => K ? Promise.resolve(K) : Promise.all(['kalender', 'kalender-ansicht', 'kalender-eingabe', 'kalender-doppelte', 'kalender-text'].map((n) => import(pfad(n))))
    .then(([k, a, e, d, x]) => (K = { k, a, e, d, x }));

  /* ---------- Speicher ---------- */
  const lies = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fallback : v; } catch { return fallback; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  let daten = null;
  const laden = () => { const d = lies(KEY, null); daten = d && d.v === 1 && Array.isArray(d.eintraege) ? d : { v: 1, eintraege: [] }; return daten; };
  const alle = () => (daten || laden()).eintraege;
  function speichern() {
    const ok = schreib(KEY, daten);
    dispatchEvent(new CustomEvent('pb:kalender-geaendert'));
    return ok;
  }
  const jetztIso = () => new Date().toISOString();
  const neueId = () => 'PBK-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const lebt = (r) => !r.data?.geloeschtAm;
  const istMemory = (r) => r.recordType === 'memory';
  const termine = () => alle().filter((r) => (r.recordType === 'task' || r.recordType === 'deadline') && lebt(r));
  const memories = (art) => alle().filter((r) => istMemory(r) && lebt(r) && r.data.art === art).sort((a, b) => String(b.data.eventAt).localeCompare(String(a.data.eventAt)));
  const finde = (id) => alle().find((r) => r.id === id);
  function aendern(id, fn) { const r = finde(id); if (!r) return null; fn(r); r.updatedAt = jetztIso(); speichern(); return r; }

  /* ---------- Hilfen ---------- */
  const fmtTag = (tag, opt = { weekday: 'short', day: '2-digit', month: '2-digit' }) => { const [j, m, d] = tag.split('-').map(Number); return new Date(j, m - 1, d).toLocaleDateString(sprache(), opt); };
  const heuteKey = () => K.a.tagKey(new Date());
  const spanne = (r) => ({ id: r.id, von: String(r.data.dueAt).slice(0, 10), bis: K.a.bisTag(String(r.data.dueAt).slice(0, 10), r.data.bisTag), r });
  const farbe = (r) => K.a.farbWert(r.data.farbe, r.recordType === 'deadline' ? 'frist' : 'aufgabe');
  const zeitText = (r) => r.data.dueTime ? r.data.dueTime + t('uhr') + (r.data.endeZeit ? ' – ' + r.data.endeZeit : '') : t('ganztags');
  const art3 = (art) => ({ erinnerung: 'Erinnerung', tagebuch: 'Tagebuch', notiz: 'Notiz' })[art];
  /** Name einer Erinnerungswahl: Deutsch aus dem Kern (erinnerungsName), sonst übersetzt nach derselben Regel. */
  function erinnerungsWort(w) {
    if (sprache() === 'de') return K.k.erinnerungsName(w);
    const min = K.k.erinnerungsMinutenVorher(w), tage = K.k.erinnerungsTage(w), L = LANGS.indexOf(sprache());
    if (w === 'tag9') return ['', 'on the day, 9:00', 'в день, 9:00', 'w dniu, 9:00'][L];
    if (min !== null) return min === 0 ? ['', 'at the time', 'в это время', 'o czasie'][L] : min % 60 === 0 ? `${min / 60} ${['', 'h before', 'ч до', 'godz. przed'][L]}` : `${min} ${['', 'min before', 'мин до', 'min przed'][L]}`;
    if (tage !== null) return tage === 7 ? ['', '1 week before', 'за неделю', 'tydzień przed'][L] : `${tage} ${['', tage === 1 ? 'day before' : 'days before', 'дн. до', tage === 1 ? 'dzień przed' : 'dni przed'][L]}`;
    const z = K.k.erinnerungsZeitpunkt(w); return z ? fmtTag(z.datum) + ', ' + z.uhrzeit : w;
  }

  /* ---------- Knopf und Seite ---------- */
  const tab = make('button', 'tab compact-tool pb-kal-tab'); tab.type = 'button'; tab.dataset.tab = 'kalender'; tab.id = 'pbKalenderTab';
  // Gleicher Aufbau wie das Zahnrad (Symbol + compact-label): in der App-Leiste gelten dann dieselben Maße wie für das Zahnrad.
  tab.innerHTML = icon('kalender', 20).replace('<svg ', '<svg class="compact-icon" ') + '<span class="compact-label pb-kal-tab-wort"></span>';
  tab.addEventListener('click', () => { if (window.PBNavigation) window.PBNavigation.navigate('kalender'); else window.PBWorkspace?.navigate('kalender'); });
  // Sehr schmales Handy (unter 360 px): in der Leiste bliebe für die sieben Hauptwege kein Platz – dort steht der Kalender im ☰-Menü.
  const menuEintrag = make('button', 'ghost pb-kal-menu'); menuEintrag.type = 'button'; menuEintrag.id = 'pbKalenderMenu';
  menuEintrag.innerHTML = icon('kalender') + '<span></span>';
  menuEintrag.addEventListener('click', () => { const d = menuEintrag.closest('details'); if (d) d.open = false; tab.click(); });
  function knopfBeschriften() { const w = t('titel'); tab.title = w; tab.setAttribute('aria-label', w); const l = tab.querySelector('.compact-label,.pb-kal-tab-wort'); if (l) l.textContent = w; menuEintrag.querySelector('span').textContent = w; }
  function knopfSetzen() {
    knopfBeschriften();
    // App: in der Leiste neben dem Zahnrad (wie der Film-Knopf). Die sieben Hauptwege bleiben, wie sie sind.
    const quick = document.querySelector('.native-toolbar-quick'), settings = quick?.querySelector('[data-tab="settings"]');
    const menu = document.querySelector('.native-options-panel');
    if (quick && settings && innerWidth < 360 && menu) { tab.remove(); if (menuEintrag.parentElement !== menu) menu.prepend(menuEintrag); return; }
    menuEintrag.remove();
    if (quick && settings) { tab.classList.add('compact-icon-only'); if (tab.nextElementSibling !== settings) settings.before(tab); return; }
    const tools = document.querySelector('.workspace-tools');
    if (tools && !tab.isConnected) { const s = tools.querySelector('[data-tab="settings"]'); if (s) s.before(tab); else tools.append(tab); }
  }

  const panel = document.getElementById('panel-kalender');
  if (!panel) return;
  panel.classList.add('pb-kal');
  const kopf = make('div', 'pb-kal-kopf'), h2 = make('h2', 'pb-kal-titel');
  const eingaben = make('div', 'pb-kal-eingaben'), werkzeuge = make('div', 'pb-kal-werkzeuge');
  const infoKnopf = symKnopf('i', '', () => { info.hidden = !info.hidden; infoKnopf.setAttribute('aria-expanded', String(!info.hidden)); }, 'pb-help-toggle pb-kal-i');
  infoKnopf.setAttribute('aria-expanded', 'false');
  const info = make('p', 'hint pb-kal-info'); info.hidden = true;
  kopf.append(h2, infoKnopf, eingaben, werkzeuge);
  const leiste = make('div', 'pb-kal-leiste'), ansichtChips = make('div', 'pb-kal-ansichten'); ansichtChips.setAttribute('role', 'group');
  const navGruppe = make('div', 'pb-kal-nav'), raumText = make('strong', 'pb-kal-raum');
  leiste.append(navGruppe, raumText, ansichtChips);
  const meldung = make('p', 'pb-kal-meldung'); meldung.setAttribute('role', 'status');
  const raster = make('div', 'pb-kal-raster');
  const unten = make('div', 'pb-kal-kaesten');
  panel.append(kopf, info, leiste, meldung, raster, unten);
  let ansicht = lies(ANSICHT, 'monat'), bezug = null, meldTimer = 0;
  const melde = (text) => { meldung.textContent = text; clearTimeout(meldTimer); meldTimer = setTimeout(() => { meldung.textContent = ''; }, 6000); };

  function zeichnen() {
    if (!K) return;
    if (!K.a.istAnsicht(ansicht)) ansicht = 'monat';
    bezug = bezug || heuteKey();
    h2.textContent = t('titel'); info.textContent = t('infoText'); infoKnopf.setAttribute('aria-label', t('titel') + ': ' + t('info')); infoKnopf.title = t('info');
    eingaben.replaceChildren(...K.e.EINGABE_ARTEN.map((a) => { const b = symKnopf(a.art === 'erinnerung' ? 'glocke' : a.art === 'tagebuch' ? 'buch' : 'blatt', t(a.art), () => fensterOeffnen(a.art));
      b.dataset.kalEingabe = a.art; b.setAttribute('aria-haspopup', 'dialog'); b.classList.add('pb-kal-mitwort'); b.insertAdjacentHTML('beforeend', '<span>' + t(a.art) + '</span>'); return b; }));
    const gruppen = K.d.doppelteTermine(alle(), lies(AUS, []));
    const dKnopf = symKnopf('doppelt', t('doppelte') + (gruppen.length ? ' (' + gruppen.length + ')' : ''), doppelteZeigen); dKnopf.dataset.kalDoppelte = String(gruppen.length);
    dKnopf.classList.add('pb-kal-mitwort'); dKnopf.insertAdjacentHTML('beforeend', '<span>' + t('doppelte') + (gruppen.length ? ' (' + gruppen.length + ')' : '') + '</span>');
    const iKnopf = symKnopf('teilen', t('ics'), icsWeitergeben); iKnopf.dataset.kalIcs = ''; iKnopf.title = t('icsHilfe'); iKnopf.classList.add('pb-kal-mitwort'); iKnopf.insertAdjacentHTML('beforeend', '<span>' + t('ics') + '</span>');
    const teile = [dKnopf, iKnopf];
    if ('Notification' in window && Notification.permission === 'default' && !window.Capacitor?.isNativePlatform?.()) teile.push(knopf(t('erlauben'), 'ghost', async () => { try { await Notification.requestPermission(); } catch { /* egal */ } zeichnen(); }));
    werkzeuge.replaceChildren(...teile);
    navGruppe.replaceChildren(symKnopf('links', t('zurueck'), () => { bezug = K.a.schritt(ansicht, bezug, -1); zeichnen(); }),
      knopf(t('heute'), 'ghost pb-kal-heute', () => { bezug = heuteKey(); zeichnen(); }),
      symKnopf('rechts', t('weiter'), () => { bezug = K.a.schritt(ansicht, bezug, 1); zeichnen(); }));
    ansichtChips.replaceChildren(...K.a.ANSICHTEN.map((a) => { const b = knopf(ta(W.ansichten[a.id]), 'ghost pb-kal-chip', () => { ansicht = a.id; schreib(ANSICHT, ansicht); zeichnen(); }, { 'aria-pressed': String(a.id === ansicht) }); b.dataset.kalAnsicht = a.id; return b; }));
    const [von, bis] = K.a.zeitraum(ansicht, bezug);
    raumText.textContent = ansicht === 'tag' ? fmtTag(von, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : ansicht === 'monat' ? fmtTag(von, { month: 'long', year: 'numeric' }) : ansicht === 'jahr' ? von.slice(0, 4)
      : `${t('kw')} ${K.a.kw(von)}${ansicht === 'woche' ? '' : '–' + K.a.kw(bis)} · ${fmtTag(von, { day: '2-digit', month: '2-digit' })} – ${fmtTag(bis, { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
    raster.dataset.ansicht = ansicht;
    if (ansicht === 'tag') tagZeichnen(von); else if (ansicht === 'jahr') jahrZeichnen(von); else wochenZeichnen(von, bis);
    kaestenZeichnen();
  }

  const wochentage = () => { const m = K.a.montagVon(heuteKey()); return [0, 1, 2, 3, 4, 5, 6].map((i) => fmtTag(K.a.plusTage(m, i), { weekday: 'short' })); };
  function eintragKnopf(r, extra = '') {
    const b = make('button', 'pb-kal-balken' + extra); b.type = 'button'; b.dataset.kalTermin = r.id; b.style.setProperty('--kal-farbe', farbe(r));
    if (r.status === 'erledigt') b.classList.add('erledigt');
    b.textContent = (r.data.dueTime ? r.data.dueTime + ' ' : '') + (r.data.title || '');
    b.title = r.data.title + ' · ' + zeitText(r); b.addEventListener('click', () => fensterOeffnen('erinnerung', r.id)); return b;
  }
  function wochenZeichnen(von, bis) {
    const kopfZeile = make('div', 'pb-kal-wtage'); for (const w of wochentage()) kopfZeile.append(make('span', null, w));
    const wochen = []; const sp = termine().map(spanne); const heute = heuteKey(), monat = ansicht === 'monat' ? von.slice(0, 7) : null;
    const mem = new Map(); for (const r of alle()) if (istMemory(r) && lebt(r)) { const k = String(r.data.eventAt).slice(0, 10); mem.set(k, (mem.get(k) || 0) + 1); }
    for (let m = K.a.montagVon(von); m <= bis; m = K.a.plusTage(m, 7)) {
      const woche = make('div', 'pb-kal-woche'); woche.dataset.kalWoche = m;
      const balken = K.a.wochenBalken(sp, m), bahnen = ansicht === 'monat' ? 3 : 6;
      for (let i = 0; i < 7; i++) {
        const tag = K.a.plusTage(m, i), zelle = make('button', 'pb-kal-tag'); zelle.type = 'button'; zelle.dataset.kalTag = tag;
        zelle.style.gridColumn = String(i + 1); zelle.style.gridRow = '1 / span ' + (bahnen + 2);
        if (tag === heute) zelle.classList.add('heute'); if (monat && tag.slice(0, 7) !== monat) zelle.classList.add('fremd');
        const nr = make('span', 'pb-kal-nr', String(Number(tag.slice(8)))); zelle.append(nr);
        if (mem.get(tag)) { const p = make('span', 'pb-kal-punkt'); p.title = mem.get(tag) + ' ' + t('tagebuch') + ' / ' + t('notizen'); zelle.append(p); }
        zelle.setAttribute('aria-label', fmtTag(tag, { weekday: 'long', day: 'numeric', month: 'long' }));
        zelle.addEventListener('click', () => { bezug = tag; ansicht = 'tag'; schreib(ANSICHT, ansicht); zeichnen(); });
        woche.append(zelle);
      }
      const voll = new Array(7).fill(0);
      for (const s of balken) {
        if (s.bahn >= bahnen) { for (let i = s.spalte; i < s.spalte + s.laenge; i++) voll[i]++; continue; }
        const b = eintragKnopf(s.e.r, (s.weiterLinks ? ' links' : '') + (s.weiterRechts ? ' rechts' : ''));
        b.style.gridColumn = `${s.spalte + 1} / span ${s.laenge}`; b.style.gridRow = String(s.bahn + 2); woche.append(b);
      }
      voll.forEach((n, i) => { if (!n) return; const mehr = make('span', 'pb-kal-mehr', '+' + n + ' ' + t('mehr')); mehr.style.gridColumn = String(i + 1); mehr.style.gridRow = String(bahnen + 2); woche.append(mehr); });
      wochen.push(woche);
    }
    raster.replaceChildren(kopfZeile, ...wochen);
  }
  function zeile(r, mitTag = false) {
    const li = make('li', 'pb-kal-zeile'); li.dataset.kalZeile = r.id;
    if (istMemory(r)) {
      const st = r.data.stimmung ? ta(W.stimmungen[r.data.stimmung - 1]) : '';
      li.append(make('span', 'pb-kal-wann', fmtTag(String(r.data.eventAt).slice(0, 10))), make('span', 'pb-kal-was', (r.data.title || '') + (st ? ' · ' + st : '')));
      if (r.data.text && r.data.text !== r.data.title) li.title = r.data.text;
      li.append(symKnopf('stift', t('bearbeiten'), () => fensterOeffnen(r.data.art, r.id)), symKnopf('muell', t('loeschen'), () => wegwerfen(r.id)));
      return li;
    }
    const punkt = make('span', 'pb-kal-farbe'); punkt.style.background = farbe(r);
    li.append(punkt, make('span', 'pb-kal-wann', (mitTag ? fmtTag(String(r.data.dueAt).slice(0, 10)) + ' · ' : '') + zeitText(r)), make('span', 'pb-kal-was', r.data.title || ''));
    if (r.status === 'erledigt') li.classList.add('erledigt');
    li.append(symKnopf('haken', r.status === 'erledigt' ? t('wieder') : t('erledigt'), () => { aendern(r.id, (x) => { x.status = x.status === 'erledigt' ? 'offen' : 'erledigt'; }); zeichnen(); }),
      symKnopf('stift', t('bearbeiten'), () => fensterOeffnen('erinnerung', r.id)), symKnopf('muell', t('loeschen'), () => wegwerfen(r.id)));
    return li;
  }
  function tagZeichnen(tag) {
    const liste = make('ul', 'pb-kal-liste'); liste.dataset.kalTagListe = tag;
    const hier = termine().map(spanne).filter((s) => K.a.imRaum(s, tag, tag)).map((s) => s.r).sort((a, b) => String(a.data.dueTime || '').localeCompare(String(b.data.dueTime || '')));
    const mem = alle().filter((r) => istMemory(r) && lebt(r) && String(r.data.eventAt).slice(0, 10) === tag);
    for (const r of [...hier, ...mem]) liste.append(zeile(r));
    raster.replaceChildren(hier.length + mem.length ? liste : make('p', 'muted', t('leerTag')));
  }
  function jahrZeichnen(von) {
    const jahr = Number(von.slice(0, 4)), belegt = new Set(); const heute = heuteKey();
    for (const s of termine().map(spanne)) for (let d = s.von; d <= s.bis && d.slice(0, 4) <= String(jahr); d = K.a.plusTage(d, 1)) belegt.add(d);
    const monate = [];
    for (let m = 0; m < 12; m++) {
      const box = make('div', 'pb-kal-mini'); const erster = K.a.tagKey(new Date(jahr, m, 1));
      const kopfB = knopf(fmtTag(erster, { month: 'long' }), 'ghost pb-kal-mini-kopf', () => { bezug = erster; ansicht = 'monat'; schreib(ANSICHT, ansicht); zeichnen(); });
      const g = make('div', 'pb-kal-mini-raster'); const vorne = (new Date(jahr, m, 1).getDay() + 6) % 7;
      for (let i = 0; i < vorne; i++) g.append(make('span'));
      for (let d = 1; d <= new Date(jahr, m + 1, 0).getDate(); d++) {
        const k = K.a.tagKey(new Date(jahr, m, d)), z = knopf(String(d), 'pb-kal-mini-tag', () => { bezug = k; ansicht = 'tag'; schreib(ANSICHT, ansicht); zeichnen(); });
        z.dataset.kalTag = k; if (belegt.has(k)) z.classList.add('belegt'); if (k === heute) z.classList.add('heute'); g.append(z);
      }
      box.append(kopfB, g); monate.push(box);
    }
    raster.replaceChildren(...monate);
  }
  function kaestenZeichnen() {
    const offen = lies(KAESTEN, {});
    const kasten = (k, titel, kinder, extra) => {
      const d = make('details', 'pb-kal-kasten'); d.dataset.kalKasten = k; d.open = offen[k] !== false && (k !== 'papierkorb' || offen[k] === true);
      d.addEventListener('toggle', () => { const o = lies(KAESTEN, {}); o[k] = d.open; schreib(KAESTEN, o); });
      const s = make('summary', null, titel); if (extra) s.append(extra); d.append(s, ...kinder); return d;
    };
    const heute = heuteKey();
    const kommend = termine().filter((r) => r.status !== 'erledigt' && K.a.bisTag(String(r.data.dueAt).slice(0, 10), r.data.bisTag) >= heute)
      .sort((a, b) => (String(a.data.dueAt) + (a.data.dueTime || '')).localeCompare(String(b.data.dueAt) + (b.data.dueTime || ''))).slice(0, 50);
    const liste = (rs, leer, mitTag) => { if (!rs.length) return make('p', 'muted', leer); const ul = make('ul', 'pb-kal-liste'); for (const r of rs) ul.append(zeile(r, mitTag)); return ul; };
    const tb = memories('tagebuch'), nz = memories('notiz'), weg = alle().filter((r) => !lebt(r));
    const teile = [kasten('demnaechst', t('demnaechst') + ' (' + kommend.length + ')', [liste(kommend, t('keineTermine'), true)]),
      kasten('notizen', t('notizen') + ' (' + nz.length + ')', [liste(nz, t('keineNotiz'))]),
      kasten('tagebuch', t('tagebuch') + ' (' + tb.length + ')', [liste(tb, t('keinTagebuch'))])];
    if (weg.length) {
      const ul = make('ul', 'pb-kal-liste');
      for (const r of weg) { const li = make('li', 'pb-kal-zeile'); li.dataset.kalWeg = r.id;
        li.append(make('span', 'pb-kal-was', r.data.title || ''), symKnopf('zurueck', t('wiederherstellen'), () => { aendern(r.id, (x) => { delete x.data.geloeschtAm; }); zeichnen(); }),
          symKnopf('muell', t('endgueltig'), () => { if (!confirm(t('fragLoeschen'))) return; daten.eintraege = alle().filter((x) => x.id !== r.id); speichern(); zeichnen(); }));
        ul.append(li); }
      teile.push(kasten('papierkorb', t('papierkorb') + ' (' + weg.length + ')', [ul]));
    }
    unten.replaceChildren(...teile);
  }
  function wegwerfen(id) {
    aendern(id, (r) => { r.data.geloeschtAm = jetztIso(); });
    // Eine Notiz mit Erinnerung nimmt ihre Erinnerung mit.
    const r = finde(id); if (r?.data?.erinnerungId) aendern(r.data.erinnerungId, (x) => { x.data.geloeschtAm = jetztIso(); });
    melde(t('geloescht')); zeichnen();
  }

  /* ---------- Das eine Eingabefenster ---------- */
  const dlg = make('dialog', 'live-dialog pb-kal-fenster'); dlg.setAttribute('aria-labelledby', 'pbKalFensterTitel');
  const fForm = make('form'); fForm.method = 'dialog';
  const fKopf = make('div', 'pb-kal-fkopf'), fTitel = make('h2', null); fTitel.id = 'pbKalFensterTitel';
  const fChips = make('div', 'pb-kal-arten'); fChips.setAttribute('role', 'group');
  const fText = make('textarea', 'pb-kal-text'); fText.rows = 3; fText.dataset.kalText = '';
  const fErinnern = make('fieldset', 'pb-kal-erinnern'), fErinnernHaken = make('label', 'pb-kal-haken'), fErinnernBox = make('input'); fErinnernBox.type = 'checkbox';
  fErinnernHaken.append(fErinnernBox, make('span'));
  const feld = (name, typ) => { const l = make('label', 'pb-kal-feld'); const i = make('input'); i.type = typ; i.dataset.kalFeld = name; l.append(make('span'), i); return l; };
  const fDatum = feld('datum', 'date'), fZeit = feld('zeit', 'time'), fBis = feld('bis', 'date'), fEnde = feld('ende', 'time');
  const fErinnerungen = make('div', 'pb-kal-erinnerungen'), fFarben = make('div', 'pb-kal-farben');
  const fZeiten = make('div', 'pb-kal-zeiten'); fZeiten.append(fDatum, fZeit, fBis, fEnde);
  const fErTitel = make('span', 'pb-kal-legende'), fFaTitel = make('span', 'pb-kal-legende');
  fErinnern.append(fErinnernHaken, fZeiten, fErTitel, fErinnerungen, fFaTitel, fFarben);
  const fMemDatum = feld('tag', 'date'); fMemDatum.classList.add('pb-kal-memtag');
  const fStimmung = make('div', 'pb-kal-stimmung'); fStimmung.setAttribute('role', 'group');
  const fStatus = make('p', 'pb-kal-fstatus'); fStatus.setAttribute('role', 'status');
  const fReihe = make('div', 'btnrow pb-kal-freihe');
  const fFertig = knopf('', 'ghost', () => dlg.close()), fSpeichern = make('button', 'primary'); fSpeichern.type = 'submit'; fSpeichern.dataset.kalSpeichern = '';
  fReihe.append(fFertig, fSpeichern);
  fKopf.append(fTitel);
  fForm.append(fKopf, fChips, fText, fMemDatum, fStimmung, fErinnern, fStatus, fReihe);
  dlg.append(fForm);
  let fArt = 'erinnerung', fId = null, fGespeichert = false, fWahl = [], fFarbe = '', fStimm = 0, angefasst = new Set();
  for (const f of [fDatum, fZeit, fBis, fEnde]) f.querySelector('input').addEventListener('input', () => angefasst.add(f.querySelector('input').dataset.kalFeld));
  // Mikrofon: in der App das eine Mikrofon der Leiste (PBDiktat, gleiche Weiche wie überall); sonst (Browser) das Mikrofon, das
  // native-speech.js oder der Browser an ein Textfeld hängt – im Browser ohne Spracherkennung keins.
  function mikrofon() { if (fKopf.querySelector('.pb-dictate-leiste') || !window.PBDiktat?.knopf) return; fKopf.append(window.PBDiktat.knopf(fText)); }

  function fensterZeichnen() {
    const a = K.e.eingabeArtAngabe(fArt), bearbeite = fId ? finde(fId) : null;
    fTitel.textContent = (bearbeite ? t('bearbeiten') + ': ' : '') + t(fArt);
    fChips.replaceChildren(...K.e.EINGABE_ARTEN.map((x) => { const b = knopf(t(x.art), 'ghost pb-kal-chip', () => { fArt = x.art; fensterZeichnen(); textGelesen(); }, { 'aria-pressed': String(x.art === fArt), title: t('h' + art3(x.art)) });
      b.dataset.kalArt = x.art; b.disabled = Boolean(bearbeite) && x.art !== fArt; return b; }));
    fText.placeholder = fGespeichert ? t('pWeiter') : t('p' + art3(fArt)); fText.setAttribute('aria-label', t('text')); void a;
    fDatum.querySelector('span').textContent = t('datum'); fZeit.querySelector('span').textContent = t('uhrzeit'); fBis.querySelector('span').textContent = t('bis'); fEnde.querySelector('span').textContent = t('ende');
    fMemDatum.querySelector('span').textContent = t('datum');
    fErinnernHaken.querySelector('span').textContent = t('erinnernLassen'); fErTitel.textContent = t('erinnern'); fFaTitel.textContent = t('farbe');
    const wahlen = [...K.k.KURZ_ERINNERUNGEN, ...K.k.ALLE_ERINNERUNGEN];
    for (const w of fWahl) if (!wahlen.includes(w)) wahlen.push(w);
    fErinnerungen.replaceChildren(...wahlen.map((w) => { const b = knopf(erinnerungsWort(w), 'ghost pb-kal-chip', () => { fWahl = fWahl.includes(w) ? fWahl.filter((x) => x !== w) : [...fWahl, w]; fensterZeichnen(); }, { 'aria-pressed': String(fWahl.includes(w)) }); b.dataset.kalErinnerung = w; return b; }));
    const { zeigen } = K.a.farbReihen(Math.max(240, (fFarben.clientWidth || 320)), 30);
    fFarben.replaceChildren(...K.a.FARBEN.slice(0, zeigen).map((f) => { const b = knopf('', 'pb-kal-farbknopf', () => { fFarbe = fFarbe === f.id ? '' : f.id; fensterZeichnen(); }, { 'aria-pressed': String(fFarbe === f.id), title: f.name, 'aria-label': f.name });
      b.style.background = f.wert; b.dataset.kalFarbe = f.id; return b; }));
    fStimmung.replaceChildren(make('span', 'pb-kal-legende', t('stimmung')), ...[1, 2, 3, 4, 5].map((n) => { const b = knopf(ta(W.stimmungen[n - 1]), 'ghost pb-kal-chip', () => { fStimm = fStimm === n ? 0 : n; fensterZeichnen(); }, { 'aria-pressed': String(fStimm === n) }); b.dataset.kalStimmung = String(n); return b; }));
    fFertig.textContent = fGespeichert ? t('fertig') : t('abbrechen'); fSpeichern.textContent = t('speichern');
    sichtbarkeit();
  }
  /** Was zu sehen ist, entscheidet der Kern (speicherPlan): Tagebuch mit Stimmung, Erinnerung mit Tag und Zeit, Notiz nur auf Wunsch. */
  function plan() { const text = fText.value; return K.e.speicherPlan(fArt, text, K.x.tagebuchAusText(text), Boolean(K.x.erinnerungAusText(text)?.wunsch)); }
  function sichtbarkeit() {
    const p = plan(), bearbeite = fId ? finde(fId) : null;
    const tagebuch = p.tagebuch, termin = !tagebuch && (fArt === 'erinnerung' || (bearbeite && !istMemory(bearbeite)));
    fStimmung.hidden = !tagebuch; fMemDatum.hidden = termin;
    fErinnernHaken.hidden = termin || tagebuch;   // bei der Notiz: Haken „Erinnern lassen“
    fErinnern.hidden = tagebuch;
    const zeigen = termin || fErinnernBox.checked;
    for (const n of [fZeiten, fErTitel, fErinnerungen, fFaTitel, fFarben]) n.hidden = !zeigen;
  }
  /** Gesprochener oder getippter Text: Tag und Uhrzeit vorschlagen, solange niemand die Felder angefasst hat. */
  function textGelesen() {
    if (!K) return;
    const v = K.x.erinnerungAusText(fText.value), p = plan();
    if (fArt === 'notiz' && !angefasst.has('haken')) fErinnernBox.checked = p.erinnerungAnbieten;
    if (v && !p.tagebuch) {
      if (!angefasst.has('datum')) fDatum.querySelector('input').value = v.dueAt;
      if (!angefasst.has('zeit')) fZeit.querySelector('input').value = v.dueTime || '';
    }
    sichtbarkeit();
  }
  fText.addEventListener('input', textGelesen);
  fErinnernBox.addEventListener('change', () => { angefasst.add('haken'); sichtbarkeit(); });

  function fensterOeffnen(art, id = null) {
    if (!K) return;
    fArt = K.e.eingabeArt(art); fId = id; fGespeichert = false; angefasst = new Set(); fStatus.textContent = '';
    const r = id ? finde(id) : null;
    fText.value = ''; fWahl = ['0m']; fFarbe = ''; fStimm = 0; fErinnernBox.checked = false;
    const tag = bezug && ansicht === 'tag' ? bezug : heuteKey();
    fDatum.querySelector('input').value = tag; fZeit.querySelector('input').value = ''; fBis.querySelector('input').value = ''; fEnde.querySelector('input').value = '';
    fMemDatum.querySelector('input').value = tag;
    if (r && istMemory(r)) {
      fArt = r.data.art === 'tagebuch' ? 'tagebuch' : 'notiz'; fText.value = r.data.text || r.data.title || ''; fStimm = r.data.stimmung || 0;
      fMemDatum.querySelector('input').value = String(r.data.eventAt).slice(0, 10);
      const er = r.data.erinnerungId ? finde(r.data.erinnerungId) : null;
      if (er && lebt(er)) { fErinnernBox.checked = true; terminInsFenster(er); }
      angefasst = new Set(['datum', 'zeit', 'haken']);
    } else if (r) { fArt = 'erinnerung'; fText.value = r.notes || r.data.title || ''; terminInsFenster(r); angefasst = new Set(['datum', 'zeit']); }
    fensterZeichnen(); mikrofon();
    if (!dlg.isConnected) document.body.append(dlg);
    if (!dlg.open) dlg.showModal();
    fText.focus();
  }
  function terminInsFenster(r) {
    fDatum.querySelector('input').value = String(r.data.dueAt).slice(0, 10); fZeit.querySelector('input').value = r.data.dueTime || '';
    fBis.querySelector('input').value = r.data.bisTag || ''; fEnde.querySelector('input').value = r.data.endeZeit || '';
    fWahl = Array.isArray(r.data.erinnerungen) ? [...r.data.erinnerungen] : [...K.k.ERINNERUNG_VORGABE]; fFarbe = r.data.farbe || '';
  }
  function terminFelder(titel) {
    const dueAt = fDatum.querySelector('input').value, dueTime = K.k.gueltigeUhrzeit(fZeit.querySelector('input').value);
    const bis = fBis.querySelector('input').value, ende = K.k.gueltigeUhrzeit(fEnde.querySelector('input').value);
    const d = { title: titel, dueAt, dueTime: dueTime || null, erinnerungen: K.k.erinnerungenOrdnen(fWahl), kalenderEintragen: true };
    if (bis && bis > dueAt) d.bisTag = bis; if (ende) d.endeZeit = ende; if (K.a.istFarbe(fFarbe)) d.farbe = fFarbe;
    return d;
  }
  fForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = fText.value.trim(); if (!text) { fStatus.textContent = t('leer'); return; }
    const p = plan(), jetzt = jetztIso(), bearbeite = fId ? finde(fId) : null;
    if (!p.inhalt) { fStatus.textContent = t('leer'); return; }
    const termin = !p.tagebuch && (fArt === 'erinnerung' || (bearbeite && !istMemory(bearbeite)));
    const mitErinnerung = termin || (!p.tagebuch && fErinnernBox.checked);
    if (mitErinnerung && !/^\d{4}-\d{2}-\d{2}$/.test(fDatum.querySelector('input').value)) { fStatus.textContent = t('keinDatum'); return; }
    if (termin) {
      const titel = K.x.erinnerungsTitel(p.inhalt), felder = terminFelder(titel), notes = titel !== p.inhalt ? p.inhalt : null;
      if (bearbeite) aendern(bearbeite.id, (r) => { const geloescht = r.data.geloeschtAm; r.data = { ...r.data, ...felder }; if (!felder.bisTag) delete r.data.bisTag; if (!felder.endeZeit) delete r.data.endeZeit; if (!felder.farbe) delete r.data.farbe; if (geloescht) r.data.geloeschtAm = geloescht; r.notes = notes; });
      else { alle().push({ id: neueId(), recordType: 'task', status: 'offen', createdAt: jetzt, updatedAt: jetzt, notes, source: 'private-brain-pro', data: felder }); speichern(); }
    } else {
      const art = p.tagebuch ? 'tagebuch' : 'notiz', tag = fMemDatum.querySelector('input').value || heuteKey();
      const eventAt = tag === heuteKey() ? jetzt : tag + 'T12:00:00.000Z';
      const titel = p.inhalt.split('\n')[0].slice(0, 120);
      let r = bearbeite;
      if (r) aendern(r.id, (x) => { x.data = { ...x.data, art, title: titel, text: p.inhalt, eventAt: String(x.data.eventAt).slice(0, 10) === tag ? x.data.eventAt : eventAt }; if (p.stimmungAnbieten && fStimm) x.data.stimmung = fStimm; else delete x.data.stimmung; });
      else { r = { id: neueId(), recordType: 'memory', status: 'offen', createdAt: jetzt, updatedAt: jetzt, notes: null, source: 'private-brain-pro', data: { art, title: titel, text: p.inhalt, eventAt } }; if (p.stimmungAnbieten && fStimm) r.data.stimmung = fStimm; alle().push(r); speichern(); }
      // Notiz mit Erinnerung: ein Termin hängt an der Notiz (wie in der Familienakte eine Aufgabe am Eintrag).
      const alt = r.data.erinnerungId ? finde(r.data.erinnerungId) : null;
      if (mitErinnerung) {
        const felder = terminFelder(K.x.erinnerungsTitel(p.inhalt));
        if (alt) aendern(alt.id, (x) => { x.data = { ...felder, notizId: r.id }; delete x.data.geloeschtAm; });
        else { const er = { id: neueId(), recordType: 'task', status: 'offen', createdAt: jetzt, updatedAt: jetzt, notes: p.inhalt, source: 'private-brain-pro', data: { ...felder, notizId: r.id } }; alle().push(er); aendern(r.id, (x) => { x.data.erinnerungId = er.id; }); }
      } else if (alt) { aendern(alt.id, (x) => { x.data.geloeschtAm = jetztIso(); }); aendern(r.id, (x) => { delete x.data.erinnerungId; }); }
    }
    fStatus.textContent = t('gespeichert'); melde(t('gespeichert'));
    if (bearbeite) { dlg.close(); zeichnen(); return; }
    // Wie in der Familienakte: das Fenster bleibt offen für den nächsten Eintrag derselben Art.
    fGespeichert = true; fText.value = ''; fStimm = 0; angefasst = new Set(); fensterZeichnen(); zeichnen(); fText.focus();
  });
  dlg.addEventListener('close', () => { fId = null; });

  /* ---------- Doppelte ---------- */
  const dDlg = make('dialog', 'live-dialog pb-kal-doppelt');
  function doppelteZeigen() {
    const gruppen = K.d.doppelteTermine(alle(), lies(AUS, []));
    const inhalt = [make('h2', null, t('doppelte')), make('p', 'hint', t('doppelHilfe'))];
    if (!gruppen.length) inhalt.push(make('p', 'muted', t('keineDoppelten')));
    for (const g of gruppen) {
      const box = make('div', 'pb-kal-dgruppe'); box.dataset.kalGruppe = g.schluessel;
      box.append(make('strong', null, g.titel), make('span', 'muted', ' · ' + fmtTag(g.tag) + (g.zeit ? ' ' + g.zeit : '') + ' · ' + g.ids.length + '× · ' + (g.grund === 'gleiche Kennung' ? t('gleicheKennung') : t('gleicherTitel'))));
      const reihe = make('div', 'btnrow');
      reihe.append(knopf(t('zusammen'), 'primary', () => { zusammenfuehren(g); doppelteZeigen(); zeichnen(); }, { 'data-kal-zusammen': '' }),
        knopf(t('beide'), 'ghost', () => { const a = lies(AUS, []); a.push(g.schluessel); schreib(AUS, a); doppelteZeigen(); zeichnen(); }));
      box.append(reihe); inhalt.push(box);
    }
    inhalt.push(knopf(t('fertig'), 'ghost', () => dDlg.close()));
    dDlg.replaceChildren(...inhalt);
    if (!dDlg.isConnected) document.body.append(dDlg);
    if (!dDlg.open) dDlg.showModal();
  }
  function zusammenfuehren(g) {
    const [behalten, ...andere] = g.ids.map(finde).filter(Boolean);
    for (const a of andere) {
      const erg = K.d.ergaenzung(behalten, a);
      aendern(behalten.id, (r) => { if (erg.notes !== undefined) r.notes = erg.notes; Object.assign(r.data, erg.data); });
      aendern(a.id, (r) => { r.data.geloeschtAm = jetztIso(); });
    }
  }

  /* ---------- In den Gerätekalender (.ics mit Erinnerungen) ---------- */
  async function icsWeitergeben() {
    const offen = termine().filter((r) => K.k.soll(r));
    const eintraege = offen.map((r) => K.k.kalenderEintrag(r)).filter(Boolean)
      .map((e) => ({ ...e, uid: e.uid.replace(/@familienakte$/, '@private-brain-pro'), beschreibung: 'Aus Private Brain Pro.' }));
    if (!eintraege.length) { melde(t('icsLeer')); return; }
    // Kopfzeilen der Datei nennen die App (die Rechnung der Datei bleibt die des Kerns).
    const text = K.k.icsDatei(eintraege).replace('PRODID:-//Familienakte//Kalender 1//DE', 'PRODID:-//Private Brain Pro//Kalender 1//DE').replace('X-WR-CALNAME:Familienakte', 'X-WR-CALNAME:Private Brain Pro');
    const name = 'Private-Brain-Pro-Kalender.ics', datei = new File([text], name, { type: 'text/calendar' });
    window.__pbKalenderIcs = text;   // für Proben: genau die übergebene Datei
    const files = window.Capacitor?.Plugins?.ProFiles;
    try {
      if (files?.open && window.PBPDF?.arguments) { await files.open(await window.PBPDF.arguments(datei)); return; }
      if (navigator.canShare?.({ files: [datei] })) { await navigator.share({ files: [datei], title: name }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    const a = make('a'); a.href = URL.createObjectURL(datei); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    melde(t('icsGespeichert'));
  }

  /* ---------- Glocke: meldet fällige Erinnerungen, solange die App offen ist ---------- */
  const glocke = make('div', 'pb-kal-glocke'); glocke.setAttribute('role', 'alert'); glocke.hidden = true; glocke.dataset.kalGlocke = '';
  let anstehend = [];
  function pruefen() {
    if (!K) return;
    const gemeldet = new Set(lies(GEMELDET, [])), jetzt = Date.now(), neu = [];
    for (const r of termine()) {
      if (r.status === 'erledigt') continue;
      for (const z of K.k.erinnerungsZeiten(r)) {
        const um = Date.parse(z.um), key = r.id + '|' + z.wahl + '|' + z.um;
        if (um <= jetzt && jetzt - um < 3 * 864e5 && !gemeldet.has(key)) neu.push({ r, key });
      }
    }
    const neuKeys = neu.filter((n) => !anstehend.some((a) => a.key === n.key));
    if (!neuKeys.length) return;
    anstehend = [...anstehend, ...neuKeys];
    for (const n of neuKeys) try { if ('Notification' in window && Notification.permission === 'granted') new Notification(t('glocke') + ': ' + n.r.data.title, { body: fmtTag(String(n.r.data.dueAt).slice(0, 10)) + ' · ' + zeitText(n.r), tag: n.key }); } catch { /* ohne Mitteilung */ }
    glockeZeichnen();
  }
  function quittieren(n) { const g = lies(GEMELDET, []); g.push(n.key); schreib(GEMELDET, g.slice(-500)); anstehend = anstehend.filter((a) => a.key !== n.key); glockeZeichnen(); }
  function glockeZeichnen() {
    const n = anstehend[0]; glocke.hidden = !n; if (!n) { glocke.replaceChildren(); return; }
    const kopfG = make('div', 'pb-kal-glocke-text'); kopfG.innerHTML = icon('glocke', 20);
    kopfG.append(make('strong', null, n.r.data.title), make('span', null, fmtTag(String(n.r.data.dueAt).slice(0, 10)) + ' · ' + zeitText(n.r) + (anstehend.length > 1 ? ' (+' + (anstehend.length - 1) + ')' : '')));
    glocke.replaceChildren(kopfG, knopf(t('oeffnen'), 'ghost', () => { quittieren(n); bezug = String(n.r.data.dueAt).slice(0, 10); ansicht = 'tag'; zeichnen(); tab.click(); }),
      knopf(t('erledigt'), 'ghost', () => { aendern(n.r.id, (x) => { x.status = 'erledigt'; }); quittieren(n); zeichnen(); }, { 'data-kal-glocke-erledigt': '' }),
      knopf(t('ok'), 'primary', () => quittieren(n), { 'data-kal-glocke-ok': '' }));
  }

  /* ---------- Backup des Tresors: hinein und zurück (ergänzt nur) ---------- */
  function snapshot() { return JSON.stringify({ app: 'private-brain-pro', art: 'kalender', v: 1, created: Date.now(), eintraege: alle() }); }
  function mergeSnapshot(s) {
    const d = typeof s === 'string' ? JSON.parse(s) : s; if (!d || !Array.isArray(d.eintraege)) return 0;
    let neu = 0; const da = new Map(alle().map((r) => [r.id, r]));
    for (const r of d.eintraege) {
      if (!r || typeof r.id !== 'string' || !r.data) continue;
      const h = da.get(r.id);
      if (!h) { alle().push(r); neu++; } else if (String(r.updatedAt || '') > String(h.updatedAt || '')) Object.assign(h, r);
    }
    speichern(); if (K) zeichnen(); return neu;
  }

  window.PBKalender = Object.freeze({ snapshot, mergeSnapshot, oeffnen: (art) => kern().then(() => fensterOeffnen(art)), pruefen: () => pruefen(), anzahl: () => alle().filter(lebt).length });

  laden();
  const start = () => {
    knopfSetzen(); document.body.append(glocke);
    kern().then(() => { zeichnen(); pruefen(); }, (e) => { kernFehler = e; raster.replaceChildren(make('p', 'form-error', t('fehlerKern'))); console.error(e); });
    setInterval(pruefen, 30000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pruefen(); });
    addEventListener('storage', (e) => { if (e.key === KEY) { laden(); zeichnen(); } });
    new MutationObserver(() => { knopfBeschriften(); zeichnen(); if (dlg.open) fensterZeichnen(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    // Die App-Leiste wird nach dem Laden noch umgebaut (Größe, Drehen): der Knopf bleibt neben dem Zahnrad.
    addEventListener('resize', () => setTimeout(knopfSetzen, 0));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else setTimeout(start, 0);
})();
