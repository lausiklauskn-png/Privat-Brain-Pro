/* Arbeitstisch (Klaus 04.12.2026, Brief Teil 2): eine Zeile je Datei wie in der Privaten Akte (Unterlagen-Liste) –
   Art-Kästchen, Name fett, darunter grau „Bereich · Datum · Name“, rechts Auge · Stift · In die Akte · Mülleimer.
   Klaus: „Ansicht … genau wie bei Privatakte … es darf auf gar keinen Fall anders sein … auch vom Platz“. Maße aus der Privaten
   Akte (app.css: #echt .zeile 4px 10px, .art 26px, strong 13,5px, small 11,5px, runde Knöpfe 30px).
   Was bisher in der Zeile stand (Prüfstand, Mailquelle, Kategorie, Bildbeschreibung, Vorschlag) bleibt im Baum der Zeile und steht
   unter dem Stift – die anderen Module hängen sich weiter an dieselben Stellen.
   Stift: Titel, Bereich (der Akte), Datum, Absender, Notiz, erledigt. Mülleimer: in den Papierkorb von Private Brain (Wiederherstellen
   möglich); bei Mails dazu ein eigener Klick „Auch beim Anbieter löschen“ mit Rückfrage (Papierkorb des Anbieters). Festgelegt
   04.12.: nach „In die Akte“ nur markieren, nichts verschwindet von selbst. */
(function () {
  'use strict';
  const L = {
    de: { stern: 'Favorit', alleZurueck: 'Alle wiederherstellen ({n})', leeren: 'Papierkorb leeren ({n})', leerenFrage: 'Den Papierkorb leeren? {n} Einträge sind danach endgültig weg – Mails auch im Tresor. Dateien bleiben, wo sie liegen.', geleert: 'Papierkorb geleert.', alleZurueckGelegt: 'Alle wiederhergestellt.', anbieterZurueck: 'Wiederhergestellt – auch beim Anbieter zurückgeholt.', anbieterNichtDa: 'Wiederhergestellt. Beim Anbieter lag die Mail nicht mehr im Papierkorb.', auge: 'Ansehen', stift: 'Bearbeiten', akte: 'An {akte}', muell: 'Entfernen', zurueck: 'Wiederherstellen', weg: 'Endgültig entfernen',
      titel: 'Titel', bereich: 'Bereich – auswählen oder eintippen', datum: 'Datum', absender: 'Absender', notiz: 'Notiz', erledigt: 'Erledigt',
      uebernehmen: 'Übernehmen', abbrechen: 'Abbrechen', mehr: 'Prüfung, Herkunft, Kategorie',
      inAkte: 'in der {name}', imKorb: 'im Papierkorb', erledigtMarke: 'erledigt',
      korbFrage: '„{name}“ aus Private Brain nehmen?', korbNur: 'In den Papierkorb von Private Brain', korbNurHinweis: 'Lässt sich unter „Papierkorb“ wiederherstellen. Dein Original bleibt.',
      anbieter: 'Auch beim Anbieter löschen', anbieterHinweis: 'Die Mail geht zusätzlich in den Papierkorb deines Postfachs.', anbieterFrage: 'Die Mail „{name}“ auch beim Anbieter löschen? Sie geht dort in den Papierkorb.',
      anbieterFehler: 'Beim Anbieter ging das Löschen nicht: {t}. In Private Brain liegt die Mail im Papierkorb.',
      gelegt: 'In den Papierkorb gelegt.', zurueckGelegt: 'Wiederhergestellt.', entfernt: 'Endgültig aus Private Brain genommen.', wegFrage: '„{name}“ endgültig aus Private Brain nehmen? Das Original bleibt, wo es ist.',
      filterAkte: 'An die Akte gegeben', filterKorb: 'Papierkorb', filterAlle: 'Arbeitstisch', akteFehlt: 'Original fehlt – erst „Originale suchen“, dann in die Akte.',
      wfpdf: 'Mit Workflow PDF bearbeiten', wfpdfOk: 'An Workflow PDF Pro weitergegeben.', gespeichert: 'Gespeichert.', nichtGespeichert: 'Nicht gespeichert: Der Speicher ist voll oder gestört. Es ist alles wie vorher. Mach Platz und versuche es noch einmal.' },
    en: { stern: 'Favourite', alleZurueck: 'Restore all ({n})', leeren: 'Empty bin ({n})', leerenFrage: 'Empty the bin? {n} entries will be gone for good – emails also in the vault. Files stay where they are.', geleert: 'Bin emptied.', alleZurueckGelegt: 'All restored.', anbieterZurueck: 'Restored – also brought back at the provider.', anbieterNichtDa: 'Restored. The email was no longer in the provider’s bin.', auge: 'View', stift: 'Edit', akte: 'To {akte}', muell: 'Remove', zurueck: 'Restore', weg: 'Remove for good',
      titel: 'Title', bereich: 'Area – choose or type', datum: 'Date', absender: 'Sender', notiz: 'Note', erledigt: 'Done',
      uebernehmen: 'Apply', abbrechen: 'Cancel', mehr: 'Check, source, category',
      inAkte: 'in {name}', imKorb: 'in the bin', erledigtMarke: 'done',
      korbFrage: 'Remove “{name}” from Private Brain?', korbNur: 'Into Private Brain’s bin', korbNurHinweis: 'Can be restored under “Bin”. Your original stays.',
      anbieter: 'Also delete at the provider', anbieterHinweis: 'The email also goes to your mailbox’s bin.', anbieterFrage: 'Also delete the email “{name}” at the provider? It goes into the bin there.',
      anbieterFehler: 'Deleting at the provider failed: {t}. In Private Brain the email is in the bin.',
      gelegt: 'Moved to the bin.', zurueckGelegt: 'Restored.', entfernt: 'Removed from Private Brain for good.', wegFrage: 'Remove “{name}” from Private Brain for good? The original stays where it is.',
      filterAkte: 'Passed to the file', filterKorb: 'Bin', filterAlle: 'Desk', akteFehlt: 'Original missing – first “Find originals”, then into the file.',
      wfpdf: 'Edit with Workflow PDF', wfpdfOk: 'Passed on to Workflow PDF Pro.', gespeichert: 'Saved.', nichtGespeichert: 'Not saved: storage is full or failing. Everything is as before. Free some space and try again.' },
    ru: { stern: 'Избранное', alleZurueck: 'Восстановить все ({n})', leeren: 'Очистить корзину ({n})', leerenFrage: 'Очистить корзину? {n} записей будут удалены навсегда – письма и в сейфе. Файлы останутся на месте.', geleert: 'Корзина очищена.', alleZurueckGelegt: 'Всё восстановлено.', anbieterZurueck: 'Восстановлено – и у провайдера.', anbieterNichtDa: 'Восстановлено. У провайдера письма в корзине уже нет.', auge: 'Просмотр', stift: 'Изменить', akte: 'В {akte}', muell: 'Удалить', zurueck: 'Восстановить', weg: 'Удалить насовсем',
      titel: 'Название', bereich: 'Раздел – выбрать или ввести', datum: 'Дата', absender: 'Отправитель', notiz: 'Заметка', erledigt: 'Готово',
      uebernehmen: 'Применить', abbrechen: 'Отмена', mehr: 'Проверка, источник, категория',
      inAkte: 'в {name}', imKorb: 'в корзине', erledigtMarke: 'готово',
      korbFrage: 'Убрать «{name}» из Private Brain?', korbNur: 'В корзину Private Brain', korbNurHinweis: 'Можно восстановить в «Корзине». Оригинал остаётся.',
      anbieter: 'Удалить и у провайдера', anbieterHinweis: 'Письмо также попадёт в корзину почтового ящика.', anbieterFrage: 'Удалить письмо «{name}» и у провайдера? Оно попадёт там в корзину.',
      anbieterFehler: 'У провайдера удалить не удалось: {t}. В Private Brain письмо в корзине.',
      gelegt: 'Перемещено в корзину.', zurueckGelegt: 'Восстановлено.', entfernt: 'Удалено из Private Brain насовсем.', wegFrage: 'Удалить «{name}» из Private Brain насовсем? Оригинал остаётся на месте.',
      filterAkte: 'Передано в архив', filterKorb: 'Корзина', filterAlle: 'Рабочий стол', akteFehlt: 'Нет оригинала – сначала «Найти оригиналы».',
      wfpdf: 'Изменить в Workflow PDF', wfpdfOk: 'Передано в Workflow PDF Pro.', gespeichert: 'Сохранено.', nichtGespeichert: 'Не сохранено: память заполнена или недоступна. Всё осталось как было. Освободите место и попробуйте ещё раз.' },
    pl: { stern: 'Ulubione', alleZurueck: 'Przywróć wszystko ({n})', leeren: 'Opróżnij kosz ({n})', leerenFrage: 'Opróżnić kosz? {n} wpisów zniknie na stałe – wiadomości także w sejfie. Pliki zostają tam, gdzie są.', geleert: 'Kosz opróżniony.', alleZurueckGelegt: 'Wszystko przywrócono.', anbieterZurueck: 'Przywrócono – także u dostawcy.', anbieterNichtDa: 'Przywrócono. U dostawcy wiadomości nie było już w koszu.', auge: 'Podgląd', stift: 'Edytuj', akte: 'Do {akte}', muell: 'Usuń', zurueck: 'Przywróć', weg: 'Usuń na stałe',
      titel: 'Tytuł', bereich: 'Obszar – wybierz lub wpisz', datum: 'Data', absender: 'Nadawca', notiz: 'Notatka', erledigt: 'Załatwione',
      uebernehmen: 'Zastosuj', abbrechen: 'Anuluj', mehr: 'Sprawdzenie, źródło, kategoria',
      inAkte: 'w {name}', imKorb: 'w koszu', erledigtMarke: 'załatwione',
      korbFrage: 'Usunąć „{name}” z Private Brain?', korbNur: 'Do kosza Private Brain', korbNurHinweis: 'Można przywrócić w „Koszu”. Oryginał zostaje.',
      anbieter: 'Usuń także u dostawcy', anbieterHinweis: 'Wiadomość trafi też do kosza skrzynki.', anbieterFrage: 'Usunąć wiadomość „{name}” także u dostawcy? Trafi tam do kosza.',
      anbieterFehler: 'Usunięcie u dostawcy nie powiodło się: {t}. W Private Brain wiadomość jest w koszu.',
      gelegt: 'Przeniesiono do kosza.', zurueckGelegt: 'Przywrócono.', entfernt: 'Usunięto z Private Brain na stałe.', wegFrage: 'Usunąć „{name}” z Private Brain na stałe? Oryginał zostaje na miejscu.',
      filterAkte: 'Przekazane do akt', filterKorb: 'Kosz', filterAlle: 'Biurko', akteFehlt: 'Brak oryginału – najpierw „Znajdź oryginały”.',
      wfpdf: 'Edytuj w Workflow PDF', wfpdfOk: 'Przekazano do Workflow PDF Pro.', gespeichert: 'Zapisano.', nichtGespeichert: 'Nie zapisano: pamięć jest pełna lub niedostępna. Wszystko pozostało jak było. Zwolnij miejsce i spróbuj ponownie.' }
  };
  const lang = () => document.documentElement.lang || 'de';
  const t = (k, v = {}) => String((L[lang()] || L.de)[k] || L.de[k]).replace(/\{(\w+)\}/g, (_, x) => x === 'akte' ? (window.PBAkte ? PBAkte.name() : 'Familienakte') : String(v[x] ?? ''));
  // Liniensymbole (Klaus: keine Emojis), 24er Raster.
  const ICON = {
    auge: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    stift: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    akte: '<path d="M3 7h6l2 2h10v10H3z"/><path d="M12 11v6m-3-3l3 3 3-3"/>',
    muell: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v6m4-6v6"/>',
    zurueck: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'
  };
  const svg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[k] + '</svg>';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function rund(k, label, tun) {
    const b = el('button', 'at-rund'); b.type = 'button'; b.innerHTML = svg(k); b.title = label; b.setAttribute('aria-label', label); b.dataset.at = k;
    b.onclick = (ev) => { ev.stopPropagation(); tun(b); }; return b;
  }
  /** Speichert den Eintrag und sagt, ob es wirklich geklappt hat. Mit `vorher` (Kopie von vor der Änderung) steht er nach einem Fehler wieder
   *  so da wie auf dem Datenträger; sonst sähe die Änderung bis zum Neustart gespeichert aus (Fund der Prüfung von 1.0.82, volles Tablet). */
  const speichern = async (r, vorher) => {
    try { if (typeof idbPut === 'function') await idbPut('catalog', r); return true; }
    catch { if (vorher) { for (const k of Object.keys(r)) if (!(k in vorher)) delete r[k]; Object.assign(r, vorher); } hinweis(t('nichtGespeichert')); return false; }
  };
  const neu = () => { try { if (typeof rebuildIndex === 'function') rebuildIndex(); } catch {} try { if (typeof refreshAll === 'function') refreshAll(); else window.PBWorkspace?.renderExplorer(); } catch {} };
  const hinweis = (m) => { try { if (typeof toast === 'function') toast(m, 5000); } catch { /* still */ } };

  /* ---------- Ansicht: Arbeitstisch · An die Akte gegeben · Papierkorb ---------- */
  let ansicht = 'tisch';
  try { const a = sessionStorage.getItem('pb_arbeitstisch_ansicht'); if (['tisch', 'akte', 'korb'].includes(a)) ansicht = a; } catch { /* ab Werk */ }
  /** Steht der Eintrag in der gewählten Ansicht? (Explorer, workspace.js entries()). */
  function passt(r) { return ansicht === 'korb' ? !!r.papierkorb : ansicht === 'akte' ? !!r.akte && !r.papierkorb : !r.papierkorb; }
  function ansichtWaehlen(a) { ansicht = a; try { sessionStorage.setItem('pb_arbeitstisch_ansicht', a); } catch {} window.PBWorkspace?.renderExplorer(); }
  /** Kleine Leiste über der Liste – nur, wenn es Abgegebenes oder einen Papierkorb gibt (oder eine dieser Ansichten gewählt ist). */
  function kopf(files) {
    const kat = typeof CATALOG !== 'undefined' ? CATALOG : [];
    const nAkte = kat.filter((r) => r.akte && !r.papierkorb).length, nKorb = kat.filter((r) => r.papierkorb).length;
    if (!nAkte && !nKorb && ansicht === 'tisch') return;
    const bar = el('div', 'at-ansicht'); bar.setAttribute('role', 'group');
    for (const [a, k, n] of [['tisch', 'filterAlle', null], ['akte', 'filterAkte', nAkte], ['korb', 'filterKorb', nKorb]]) {
      if (a !== 'tisch' && !n && ansicht !== a) continue;
      const b = el('button', 'ghost at-chip', t(k) + (n != null ? ' (' + n + ')' : '')); b.type = 'button'; b.dataset.atAnsicht = a;
      b.setAttribute('aria-pressed', String(ansicht === a)); b.onclick = () => ansichtWaehlen(a); bar.append(b);
    }
    // Im Papierkorb: alle wiederherstellen, leeren (mit Rückfrage) und wie lange gelöschte Mails dort bleiben (Erklärung hinter ⓘ).
    if (ansicht === 'korb' && nKorb) {
      const alle = el('button', 'ghost at-chip', t('alleZurueck', { n: nKorb })); alle.type = 'button'; alle.dataset.atKorbAlle = 'zurueck'; alle.onclick = () => void alleWiederherstellen();
      const leer = el('button', 'ghost at-chip', t('leeren', { n: nKorb })); leer.type = 'button'; leer.dataset.atKorbAlle = 'leeren'; leer.onclick = () => void leeren();
      bar.append(alle, leer);
    }
    if (ansicht === 'korb' && window.PBMailAufbewahrung) bar.append(PBMailAufbewahrung.einstellungZeile());
    files.append(bar);
  }

  /* ---------- Eine Zeile ---------- */
  const ART = { mail: 'MAIL', note: 'TEXT' };
  function art(r, kind) {
    if (kind === 'mail') return 'MAIL';
    const e = String(r.ext || String(r.name || '').split('.').pop() || '').replace(/^\./, '').toUpperCase();
    return e && e.length <= 4 && /^[A-Z0-9]+$/.test(e) ? (e === 'JPEG' ? 'JPG' : e) : (ART[kind] || 'DATEI');
  }
  const datumVon = (r) => { const d = r.dokDatum || r.date; const x = d ? new Date(d) : null; return x && !isNaN(x) ? x.toLocaleDateString(document.documentElement.lang || 'de') : ''; };
  const bereichVon = (r) => r.bereich || r.kern?.bereich || r.eigeneKategorie || (r.category && r.category !== 'E-Mail' ? r.category : '') || '';
  const titelVon = (r, fallback) => r.titel || fallback || anzeigeName(r);
  const tidy = (s) => String(s || '').replace(/\s*<[^>]*>\s*/, ' ').replace(/"/g, '').trim();

  /** e: Eintrag des Explorers ({r, path, dirId}); opt: { kind, name, oeffnen, extra: [Knoten aus dem bisherigen Aufbau] }. */
  function zeile(e, opt) {
    const r = e.r, kind = opt.kind;
    const row = el('article', 'explorer-row at-row'); row.dataset.hash = r.hash; row.dataset.kind = kind;
    if (r.papierkorb) row.dataset.atKorb = '1'; if (r.akte) row.dataset.atAkte = r.akte.akte || '1'; if (r.erledigt) row.dataset.atErledigt = '1';
    const kasten = el('span', 'at-art', art(r, kind)); kasten.dataset.art = art(r, kind); kasten.setAttribute('aria-hidden', 'true');
    const mitte = el('div', 'at-mitte');
    const name = el('strong', 'at-name', titelVon(r, opt.name));
    const unter = el('small', 'explorer-meta at-unter');
    const wer = kind === 'mail' ? tidy(r.mail?.from) : String(e.path || r.name || '').split('/').pop();
    unter.textContent = [bereichVon(r), datumVon(r), wer].filter(Boolean).join(' · ');
    const marken = el('span', 'at-marken');
    if (r.akte) { const m = el('span', 'at-marke at-marke-akte', t('inAkte', { name: r.akte.name || '' }) + (r.akte.bereich ? ' · ' + r.akte.bereich : '')); m.dataset.atMarke = 'akte'; marken.append(m); }
    if (r.erledigt) { const m = el('span', 'at-marke at-marke-ok', t('erledigtMarke')); m.dataset.atMarke = 'erledigt'; marken.append(m); }
    // Klaus 09.12.2026: Stern = Favorit = immer behalten; überall sichtbar.
    if (r.mail && (r.mailStar || r.mailFlagged)) { const m = el('span', 'at-marke at-marke-stern', t('stern')); m.dataset.atMarke = 'stern'; marken.append(m); }
    if (r.papierkorb) { const bis = window.PBMailAufbewahrung?.korbMarke(r); const m = el('span', 'at-marke at-marke-korb', bis || t('imKorb')); m.dataset.atMarke = 'korb'; marken.append(m); }
    if (marken.childElementCount) unter.append(marken);
    mitte.append(name, unter, ...(opt.extra || []));
    mitte.onclick = (ev) => { if (ev.target === mitte || ev.target === name || ev.target === unter) opt.oeffnen(); };
    const knoepfe = el('div', 'at-knoepfe');
    if (r.papierkorb) knoepfe.append(rund('zurueck', t('zurueck'), () => wiederherstellen(r)), rund('muell', t('weg'), () => endgueltig(r)));
    else knoepfe.append(rund('auge', t('auge'), opt.oeffnen), rund('stift', t('stift'), (b) => stift(row, r, b)), rund('akte', t('akte'), () => inDieAkte(r, e, kind)), rund('muell', t('muell'), () => muell(r)));
    // Die Mitte steht im Baum zuerst (andere Module hängen sich an das erste DIV der Zeile); gezeigt wird Kästchen · Mitte · Knöpfe.
    row.append(mitte, kasten, knoepfe);
    if (offen === r.hash) stift(row, r, knoepfe.querySelector('[data-at="stift"]'), true);
    return row;
  }

  /* ---------- Stift ---------- */
  let offen = null, entwurf = null;
  function stift(row, r, knopf, wieder) {
    const alt = row.querySelector(':scope > .at-stift');
    if (alt && !wieder) { alt.remove(); row.classList.remove('at-offen'); knopf?.setAttribute('aria-pressed', 'false'); offen = null; entwurf = null; return; }
    if (offen !== r.hash) entwurf = null;
    offen = r.hash; row.classList.add('at-offen'); knopf?.setAttribute('aria-pressed', 'true');
    const f = el('form', 'at-stift'); f.dataset.atStift = r.hash;
    const feld = (k, name, wert, typ = 'text') => { const l = el('label', 'at-feld'); l.append(el('span', '', t(k))); const i = el(typ === 'textarea' ? 'textarea' : 'input'); if (typ !== 'textarea') i.type = typ; i.name = name; i.value = wert || ''; if (typ === 'textarea') i.rows = 2; l.append(i); return l; };
    const liste = 'at-bereiche-' + r.hash.slice(0, 8);
    const b = feld('bereich', 'bereich', r.bereich || (window.PBAkte ? PBAkte.vorschlag(r) : bereichVon(r))); b.querySelector('input').setAttribute('list', liste);
    const dl = el('datalist'); dl.id = liste; for (const x of (window.PBAkte ? PBAkte.bereiche() : [])) { const o = el('option'); o.value = x; dl.append(o); }
    const d = r.dokDatum || r.date; const iso = d && !isNaN(new Date(d)) ? new Date(d).toISOString().slice(0, 10) : '';
    const erl = el('label', 'at-haken'); const cb = el('input'); cb.type = 'checkbox'; cb.name = 'erledigt'; cb.checked = !!r.erledigt; erl.append(cb, el('span', '', t('erledigt')));
    f.append(feld('titel', 'titel', titelVon(r)), b, dl, feld('datum', 'datum', iso, 'date'), feld('absender', 'absender', r.absender || tidy(r.mail?.from) || r.kern?.absender || ''), feld('notiz', 'notiz', r.notiz || '', 'textarea'), erl);
    const reihe = el('div', 'at-reihe');
    const ok = el('button', 'primary', t('uebernehmen')); ok.type = 'submit';
    const ab = el('button', 'ghost', t('abbrechen')); ab.type = 'button'; ab.onclick = () => stift(row, r, knopf);
    reihe.append(ok, ab);
    const V = window.PBProVerbund, pdfBild = /\.(pdf|png|jpe?g|webp)$/i.test(r.name || '') || /^(application\/pdf|image\/)/.test(r.type || '');
    if (V?.send && pdfBild && window.PBOriginals) { const w = el('button', 'ghost', t('wfpdf')); w.type = 'button'; w.dataset.atWfpdf = ''; w.onclick = async () => { try { const s = await PBOriginals.verifyStored(r.hash); await V.send(new File([s], teilName(r), { type: r.type || s.type }), r.hash, 'workflow-pdf-pro'); hinweis(t('wfpdfOk')); } catch (err) { hinweis(String(err?.message || err)); } }; reihe.append(w); }
    f.append(reihe, el('p', 'at-mehr-titel', t('mehr')));
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const v = Object.fromEntries(new FormData(f)), vorher = { ...r };
      if (geaendert('titel')) { const titel = String(v.titel || '').trim(); r.titel = titel && titel !== r.name ? titel.slice(0, 160) : undefined; if (!r.titel) delete r.titel; r.titelVonHand = true; delete r.titelAus; } // auch geleert ist gewollt: nichts trägt ihn wieder ein
      // Ein Vorschlag, der sichtbar im Feld steht, gilt mit „Übernehmen“ – außer, es steht inzwischen schon etwas Gespeichertes am Eintrag.
      if (gewaehlt('bereich') || !r.bereich) { const bereich = String(v.bereich || '').trim().slice(0, 60); if (bereich) r.bereich = bereich; else delete r.bereich; if (r.organizer && bereich) r.category = bereich; } // Organizer-Bereich = Kategorie, am Stift änderbar (21.12.2026)
      if (geaendert('datum')) { if (v.datum) r.dokDatum = Date.parse(v.datum + 'T12:00:00'); else delete r.dokDatum; }
      if (gewaehlt('absender') || !r.absender) { const abs = String(v.absender || '').trim().slice(0, 160); if (abs && abs !== tidy(r.mail?.from)) r.absender = abs; else delete r.absender; }
      if (geaendert('notiz')) { const notiz = String(v.notiz || '').trim().slice(0, 2000); if (notiz) r.notiz = notiz; else delete r.notiz; }
      if (geaendert('erledigt')) if (cb.checked) r.erledigt = r.erledigt || Date.now(); else delete r.erledigt;
      if (!await speichern(r, vorher)) return;   // das Formular bleibt offen, nichts Getipptes geht verloren
      offen = null; entwurf = null; hinweis(t('gespeichert')); neu();
    };
    // Übernommen wird nur, was du geändert hast: verglichen mit dem, was beim Öffnen (oder beim ersten Tippen in dieses Feld) dastand.
    // Kam der Name inzwischen im Hintergrund, bleibt er, wenn du nur die Notiz geändert hast.
    const wertVon = (i) => (i.type === 'checkbox' ? i.checked : i.value), felder = () => [...f.elements].filter((i) => i.name);
    const start = Object.fromEntries(felder().map((i) => [i.name, wertVon(i)])), geaendert = (k) => wertVon(f.elements[k]) !== start[k];
    // Einen vorgeschlagenen Bereich oder Absender bestätigst du auch, indem du ihn noch einmal eingibst oder auswählst.
    const angefasst = new Set(wieder && entwurf?.hash === r.hash ? entwurf.angefasst : []), gewaehlt = (k) => geaendert(k) || angefasst.has(k);
    // Zeichnet die Liste neu, während jemand tippt (Nachordnen, Prüfung im Hintergrund), bleibt das Getippte stehen.
    if (wieder && entwurf && entwurf.hash === r.hash) for (const [k, v] of Object.entries(entwurf.werte)) { const i = f.elements[k]; if (!i) continue; start[k] = entwurf.start[k]; if (i.type === 'checkbox') i.checked = !!v; else i.value = v; }
    f.addEventListener('input', (ev) => { if (ev.target.name) angefasst.add(ev.target.name); const neu = felder().filter((i) => gewaehlt(i.name)); entwurf = { hash: r.hash, angefasst: [...angefasst], werte: Object.fromEntries(neu.map((i) => [i.name, wertVon(i)])), start: { ...start } }; });
    alt?.remove(); row.append(f);
    if (!wieder) f.querySelector('input')?.focus();
  }

  /* ---------- Mülleimer, Papierkorb ---------- */
  function dialog(titel, knoepfe) {
    return new Promise((fertig) => {
      const d = el('dialog', 'live-dialog at-dialog'); d.append(el('h2', '', titel)); let wahl = null;
      for (const k of knoepfe) { const b = el('button', k.cls || '', k.text); b.type = 'button'; b.dataset.atWahl = k.wert || ''; if (k.hinweis) { b.append(el('small', '', k.hinweis)); } b.onclick = () => { wahl = k.wert; d.close(); }; d.append(b); }
      document.body.append(d); d.addEventListener('close', () => { d.remove(); fertig(wahl); }, { once: true }); d.showModal();
    });
  }
  async function muell(r) {
    const mail = !!(r.mailRemote && window.PBMailDevice?.request);
    const wahl = await dialog(t('korbFrage', { name: titelVon(r) }), [
      { text: t('korbNur'), hinweis: t('korbNurHinweis'), wert: 'korb', cls: 'primary' },
      ...(mail ? [{ text: t('anbieter'), hinweis: t('anbieterHinweis'), wert: 'anbieter' }] : []),
      { text: t('abbrechen'), wert: null }]);
    if (!wahl) return;
    if (wahl === 'anbieter') {
      if (!confirm(t('anbieterFrage', { name: titelVon(r) }))) return;
      const m = r.mailRemote;
      try { await PBMailDevice.request('/' + encodeURIComponent(m.account) + '/messages/' + m.uid + '/action', { folder: m.folder, validity: m.validity, action: 'delete' }); r.beimAnbieterGeloescht = Date.now(); }
      catch (err) { hinweis(t('anbieterFehler', { t: String(err?.message || err) })); }
    }
    const vorher = { ...r }; r.papierkorb = Date.now(); if (await speichern(r, vorher)) hinweis(t('gelegt')); neu();
  }
  // Mails: wer eine Kopie zurückholt, will sie behalten – sie wird nie mehr von selbst gelöscht (native-mail-aufbewahrung.js).
  // Mails: Wiederherstellen gibt den Stern (Stern = behalten) und holt einen abgelaufenen Newsletter auch beim Anbieter zurück.
  async function zurueckEines(r) {
    if (r.mail && window.PBMailAufbewahrung) return PBMailAufbewahrung.zurueckholen(r);
    const vorher = { ...r }; delete r.papierkorb; return await speichern(r, vorher) ? null : { fehler: true };
  }
  async function wiederherstellen(r) {
    const vorher = { ...r }, a = await zurueckEines(r); if (a?.fehler || r.mail && !await speichern(r, vorher)) return neu();
    hinweis(a?.zurueck ? t('anbieterZurueck') : a?.weg ? t('anbieterNichtDa') : t('zurueckGelegt')); neu();
  }
  async function alleWiederherstellen() {
    for (const r of (typeof CATALOG !== 'undefined' ? CATALOG : []).filter((x) => x.papierkorb)) { const vorher = { ...r }, a = await zurueckEines(r); if (a?.fehler || r.mail && !await speichern(r, vorher)) return neu(); }   // bei vollem Speicher nicht jeden einzeln versuchen
    hinweis(t('alleZurueckGelegt')); neu();
  }
  /** Papierkorb leeren (Klaus 09.12.2026): sofort, nach einer Rückfrage. Mails samt Kopie im Tresor, bei Dateien nur der Eintrag. */
  async function leeren() {
    const korb = (typeof CATALOG !== 'undefined' ? CATALOG : []).filter((x) => x.papierkorb);
    if (!korb.length || !confirm(t('leerenFrage', { n: korb.length }))) return;
    for (const r of korb) {
      if (r.mail && window.PBMailAufbewahrung) { await PBMailAufbewahrung.wegNehmen(r); continue; }
      const i = CATALOG.findIndex((x) => x.hash === r.hash); if (i >= 0) CATALOG.splice(i, 1);
      try { HASHSET.delete(r.hash); SESSION_FILES?.delete?.(r.hash); } catch {}
      try { if (typeof idbDelete === 'function') await idbDelete('catalog', r.hash); } catch {}
    }
    window.PBMailAufbewahrung?.nachziehen(); hinweis(t('geleert')); neu();
  }
  async function endgueltig(r) {
    if (!confirm(t('wegFrage', { name: titelVon(r) }))) return;
    // Mails: endgültig heißt endgültig – auch der nächste Abruf legt sie nicht wieder an, und das Inhaltsverzeichnis im Tresor folgt.
    if (r.mail && window.PBMailAufbewahrung) { await PBMailAufbewahrung.wegNehmen(r); PBMailAufbewahrung.nachziehen(); hinweis(t('entfernt')); neu(); return; }
    const i = CATALOG.findIndex((x) => x.hash === r.hash); if (i >= 0) CATALOG.splice(i, 1);
    try { HASHSET.delete(r.hash); SESSION_FILES?.delete?.(r.hash); } catch {}
    try { if (typeof idbDelete === 'function') await idbDelete('catalog', r.hash); } catch {}
    hinweis(t('entfernt')); neu();
  }

  /* ---------- In die Akte ---------- */
  async function inDieAkte(r, e, kind) {
    if (kind === 'mail' && r.mailRemote && window.PBArbeitstischMail?.fenster) return PBArbeitstischMail.fenster({ rec: r });
    let datei = null;
    try { if (window.PBOriginals?.verifyStored) { const s = await PBOriginals.verifyStored(r.hash); datei = new File([s], teilName(r), { type: r.type || s.type || '' }); } } catch { datei = null; }
    try { if (!datei && typeof SESSION_FILES !== 'undefined' && SESSION_FILES.has(r.hash)) datei = SESSION_FILES.get(r.hash); } catch { /* weiter */ }
    if (!datei && r.dirId && typeof DIR_HANDLES !== 'undefined' && typeof getByPath === 'function') {
      try { let h = DIR_HANDLES.get(r.dirId); if (!h) { const d = await idbGet('dirs', r.dirId); h = d && d.handle; } if (h && (await h.requestPermission({ mode: 'read' })) === 'granted') datei = await getByPath(h, r.path); } catch { datei = null; }
    }
    if (!datei && r.mailBody != null) datei = new File([String(r.mailBody)], (r.name || 'mail') + '.txt', { type: 'text/plain' });
    if (!datei) return hinweis(t('akteFehlt'));
    const erg = await PBAkte.ablegen([{ datei, hash: r.hash, bereich: r.bereich || PBAkte.vorschlag(r) || 'Sonstiges', titel: titelVon(r), datum: r.dokDatum || r.date, absender: r.absender || r.kern?.absender || tidy(r.mail?.from), text: String(r.mailBody || r.snippet || '').slice(0, 60000), notiz: r.notiz }]);
    hinweis(erg.text || ''); neu();
  }

  /** Öffnet den Stift einer Zeile (auch für Proben: was unter dem Stift steht, ist erst dann zu sehen). */
  function oeffnen(hash) { window.PBWorkspace?.zeigeZeile?.(hash); const row = document.querySelector('#explorerFiles .at-row[data-hash="' + hash + '"]'); if (!row || row.classList.contains('at-offen')) return !!row; row.querySelector('[data-at="stift"]')?.click(); return true; }
  window.PBArbeitstisch = { oeffnen, offen: () => offen, zeile, passt, kopf, ansicht: () => ansicht, ansichtWaehlen, bereichVon, titelVon, art };
})();
