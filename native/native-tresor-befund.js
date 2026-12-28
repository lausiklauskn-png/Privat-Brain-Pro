/* Unlesbares Inhaltsverzeichnis im gemeinsamen Pro-Tresor (26.12.2026; Vorlage Workflow PDF Pro native/native-tresor-befund.js): Endete eine App
   mitten im Schreiben, nimmt der Tresor den Stand davor und legt einen Hinweis in jede Antwort (tresorHinweise, Java TresorFaden.mitHinweisen).
   Hier wird er gezeigt, nie still. Zentral: Jede Antwort der Tresor-Brücke läuft durch melden() (Android: hier umhüllt, Windows:
   windows/bridge/capacitor-tauri.js); kein Aufrufer kann einen Hinweis verwerfen. Das Fenster kommt einmal je Stand, danach steht eine ruhige
   Zeile im Kasten „Zusammenarbeit mit Pro-Apps“, bis die andere App neu geschrieben hat. Von selbst fragt diese Datei nie nach.
   Auch der andere Tresor („Briefe aus der Familienakte holen“) kann betroffen sein: Hinweise daraus tragen `anderer` und den Ort.
   „Dateien ohne Eintrag suchen“ nennt nur; noch einmal senden lässt sich, was im eigenen Ausgang steht. Gelöscht wird nie etwas. */
(() => {
  'use strict';
  if (window.PBTresorBefund || !window.Capacitor?.Plugins?.ProVault) return;
  const W = {
    titel: ['Pro-Tresor: Inhaltsverzeichnis', 'Pro vault: table of contents', 'Pro-сейф: оглавление', 'Sejf Pro: spis treści'],
    abgeschnitten: ['„{ordner}“, geschrieben von {app}: Das neueste Inhaltsverzeichnis ist abgeschnitten. Die App wurde wohl beim Schreiben beendet.', '“{ordner}”, written by {app}: the newest table of contents is cut off. The app was probably closed while writing.', '«{ordner}», записано {app}: последнее оглавление обрывается. Вероятно, приложение закрылось во время записи.', '„{ordner}”, zapisane przez {app}: najnowszy spis treści jest urwany. Aplikacja prawdopodobnie została zamknięta podczas zapisu.'],
    veraendert: ['„{ordner}“, geschrieben von {app}: Das neueste Inhaltsverzeichnis wurde nachträglich verändert oder ist beschädigt.', '“{ordner}”, written by {app}: the newest table of contents was changed afterwards or is damaged.', '«{ordner}», записано {app}: последнее оглавление было изменено позже или повреждено.', '„{ordner}”, zapisane przez {app}: najnowszy spis treści został później zmieniony lub jest uszkodzony.'],
    andererOrt: ['Tresor „{ort}“: ', 'Vault “{ort}”: ', 'Сейф «{ort}»: ', 'Sejf „{ort}”: '],
    stand: ['Benutzt wird der Stand davor. Die letzte Änderung kann darin fehlen. Es wurde nichts gelöscht.', 'The previous version is used. The last change may be missing. Nothing was deleted.', 'Используется предыдущая версия. Последнего изменения в ней может не быть. Ничего не удалено.', 'Używana jest poprzednia wersja. Może w niej brakować ostatniej zmiany. Niczego nie usunięto.'],
    zeile: ['„{ordner}“: Ein Inhaltsverzeichnis von {app} ist unlesbar, benutzt wird das davor. Bitte {app} aktualisieren, öffnen und dort einmal etwas weitergeben; dann schreibt sie es neu.', '“{ordner}”: a table of contents from {app} is unreadable, the previous one is used. Please update {app}, open it and pass something on there once; it then writes a new one.', '«{ordner}»: оглавление от {app} не читается, используется предыдущее. Обновите {app}, откройте и один раз передайте там что-нибудь; тогда оно запишет новое.', '„{ordner}”: spis treści aplikacji {app} jest nieczytelny, używany jest poprzedni. Zaktualizuj {app}, otwórz ją i przekaż tam raz cokolwiek; wtedy zapisze nowy.'],
    suchen: ['Dateien ohne Eintrag suchen', 'Find files without an entry', 'Найти файлы без записи', 'Szukaj plików bez wpisu'],
    sucht: ['Sucht …', 'Searching …', 'Поиск …', 'Szuka …'],
    keine: ['Keine Dateien ohne Eintrag gefunden.', 'No files without an entry found.', 'Файлов без записи не найдено.', 'Nie znaleziono plików bez wpisu.'],
    liste: ['Diese Dateien liegen im Tresor, stehen aber in keinem Inhaltsverzeichnis. Sie können auch von einer anderen App stammen, die gerade etwas weitergibt. Noch einmal senden geht nur, was im Ausgang dieser App steht.', 'These files are in the vault but in no table of contents. They may also come from another app that is passing something on right now. Only files from this app’s own outbox can be sent again.', 'Эти файлы лежат в сейфе, но их нет ни в одном оглавлении. Они могут быть и от другого приложения, которое сейчас что-то передаёт. Отправить снова можно только то, что есть в исходящих этого приложения.', 'Te pliki leżą w sejfie, ale nie ma ich w żadnym spisie treści. Mogą też pochodzić z innej aplikacji, która właśnie coś przekazuje. Ponownie wysłać można tylko to, co jest w wychodzących tej aplikacji.'],
    senden: ['Noch einmal senden', 'Send again', 'Отправить снова', 'Wyślij ponownie'], gesendet: ['Wieder eingetragen.', 'Entered again.', 'Снова внесено.', 'Ponownie wpisano.'],
    unklar: ['Herkunft unklar', 'origin unknown', 'происхождение неизвестно', 'pochodzenie nieznane'], quittiert: ['schon übernommen', 'already taken over', 'уже принято', 'już przejęte'], unlesbar: ['nicht lesbar', 'not readable', 'не читается', 'nieczytelne'],
    // Fehler beim Schreiben (Wortlaut wie Workflow PDF Pro native/native-tresorordner.js; Polnisch von hier)
    TRESOR_FACH_SCHLUESSEL_FEHLT: ['Im Tresor fehlt die Schlüsseldatei eines Fachs, in dem schon etwas liegt. Es wurde nichts geschrieben. Bitte die Datei fach-….json im Ordner „Tresorordner“ aus einer Kopie des Tresors zurückholen.', 'The key file of a vault section that already has content is missing. Nothing was written. Please restore the file fach-….json in the folder “Tresorordner” from a copy of the vault.', 'В сейфе нет файла ключа раздела, в котором уже что-то лежит. Ничего не записано. Верните файл fach-….json в папку «Tresorordner» из копии сейфа.', 'W sejfie brakuje pliku klucza działu, w którym już coś jest. Niczego nie zapisano. Przywróć plik fach-….json w folderze „Tresorordner” z kopii sejfu.'],
    TRESOR_FACH_SCHLUESSEL_ANDERS: ['Die Schlüsseldatei eines Fachs im Tresor wurde ausgetauscht. Es wurde nichts geschrieben. Bitte den Tresor sperren und neu öffnen.', 'The key file of a vault section was replaced. Nothing was written. Please lock the vault and open it again.', 'Файл ключа раздела сейфа был заменён. Ничего не записано. Заблокируйте сейф и откройте его снова.', 'Plik klucza działu w sejfie został podmieniony. Niczego nie zapisano. Zablokuj sejf i otwórz go ponownie.'],
    fremd: ['von einer anderen App, bitte dort noch einmal weitergeben', 'from another app, please pass it on there once more', 'из другого приложения, передайте его там ещё раз', 'z innej aplikacji, przekaż to tam jeszcze raz'],
    schliessen: ['Schließen', 'Close', 'Закрыть', 'Zamknij'], fehler: ['Das hat nicht geklappt: ', 'That did not work: ', 'Не получилось: ', 'Nie udało się: ']
  };
  const APPS = { 'workflow-pdf-pro': 'Workflow PDF Pro', familienakte: 'Familienakte', 'private-brain': 'Private Brain Pro', 'private-brain-v3': 'Private Brain V3', bookledgerpro: 'BookLedgerPro', 'private-akte': 'Private Akte', 'datei-organizer': 'Datei-Organizer' };
  const EIGEN = 'private-brain', MERK = 'pb_tresor_befund_v1';
  const lang = () => Math.max(0, ['de', 'en', 'ru', 'pl'].indexOf(document.documentElement.lang));
  const t = (k, v = {}) => W[k][lang()].replace(/\{(\w+)\}/g, (_, x) => String(v[x] ?? ''));
  const el = (tag, text) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; };
  const knopf = (label, tun, id) => { const b = el('button', label); b.type = 'button'; b.className = 'ghost'; b.dataset.tresorBefund = id; b.onclick = tun; return b; };
  /** Was ein Tresor-Fehler heißt; ohne eigenen Satz der Code. */
  const fehler = e => { const c = String(e?.code || e?.message || ''); return /^TRESOR_/.test(c) && W[c] ? t(c) : String(e?.message || c); };
  const satz = (k, h) => (h.anderer ? t('andererOrt', { ort: h.ort || '' }) : '') + t(k, { ordner: h.ordner || h.fach, app: APPS[h.schreiber] || h.schreiber });
  const schluessel = h => (h.tresor || '') + '|' + h.schluessel;

  function fenster() {
    // „close“ kommt erst mit dem nächsten Bild: ein schon geschlossenes Fenster gleich abräumen, sonst stünde Neues unsichtbar darin.
    const alt = document.getElementById('pbTresorBefund'); if (alt?.open) return alt; alt?.dispatchEvent(new Event('close'));
    const d = el('dialog'); d.id = 'pbTresorBefund'; d.className = 'live-dialog';
    const texte = el('div'), liste = el('div'), note = el('p'), fuss = el('div');
    texte.dataset.texte = ''; liste.dataset.liste = ''; note.dataset.note = ''; note.setAttribute('role', 'status'); fuss.className = 'btnrow';
    fuss.append(knopf(t('suchen'), () => void suchen(d), 'suchen'), knopf(t('schliessen'), () => d.close(), 'zu'));
    d.append(el('h2', t('titel')), texte, liste, note, fuss); document.body.append(d);
    d.addEventListener('close', () => { gesehenMerken([...d.querySelectorAll('[data-hinweis]')].map(x => x.dataset.schluessel)); d.remove(); }, { once: true });
    d.showModal(); return d;
  }
  /** Nur auf Tipp: Dateien im Tresor, die in keinem Verzeichnis stehen. */
  async function suchen(d) {
    const V = Capacitor.Plugins.ProVault, note = d.querySelector('[data-note]'), liste = d.querySelector('[data-liste]'), s = d.querySelector('[data-tresor-befund=suchen]');
    s.disabled = true; note.textContent = t('sucht'); liste.replaceChildren();
    try {
      const z = await V.tresorZustand({}); if (!z.offen) throw Error('TRESOR_GESPERRT');
      const items = (await V.tresorUebergabe({ vaultId: z.kennung, aktion: 'ohneEintrag' }))?.items || [], ausgang = items.length ? await window.PBProVerbund.ausgang(z.kennung) : [];
      note.textContent = t(items.length ? 'liste' : 'keine');
      const ul = el('ul');
      for (const m of items) {
        const name = String(m.verweis || '').split('/')[1] || m.id, auftrag = ausgang.find(x => x.vertrag.id === name && x.vertrag.ziel === m.ziel && x.stand !== 'im-eingang'), li = el('li');
        const dazu = m.lesbar === false ? t('unlesbar') : m.quittiert ? t('quittiert') : m.ziel === EIGEN ? t('fremd') : auftrag ? '' : t('unklar');
        li.append(el('span', [m.ordner, auftrag ? auftrag.vertrag.name : name, Math.max(1, Math.round((m.groesse || 0) / 1024)) + ' KB', dazu].filter(Boolean).join(' · '))); li.style.overflowWrap = 'anywhere';
        if (m.lesbar !== false && auftrag) { const b = knopf(t('senden'), async () => { b.disabled = true; try { await window.PBProVerbund.nochmal(auftrag.id); b.replaceWith(el('span', t('gesendet'))); } catch (e) { b.disabled = false; note.textContent = t('fehler') + fehler(e); } }, 'senden'); li.append(' ', b); }
        ul.append(li);
      }
      if (items.length) liste.append(ul);
    } catch (e) { note.textContent = t('fehler') + fehler(e); } finally { s.disabled = false; }
  }

  // Je Gerät einmal für jeden Stand; ein neuer unlesbarer Stand zeigt das Fenster wieder. Gemerkt wird erst beim Schließen.
  const gesehen = () => { try { const l = JSON.parse(localStorage.getItem(MERK)); return Array.isArray(l) ? l : []; } catch { return []; } };
  function gesehenMerken(neu) { try { localStorage.setItem(MERK, JSON.stringify([...new Set([...gesehen(), ...neu])].slice(-200))); } catch { /* dann beim nächsten Öffnen noch einmal */ } }
  const gezeigt = new Set(); let kennung = null, offen = [];   // offen: was im eigenen Tresor noch gilt, für die ruhige Zeile
  function zeigen(alle) {
    const neu = alle.filter(h => h?.schluessel && !gezeigt.has(schluessel(h)) && !gesehen().includes(schluessel(h))); if (!neu.length) return;
    const schonOffen = !!document.getElementById('pbTresorBefund')?.open, d = fenster(), texte = d.querySelector('[data-texte]'); texte.querySelector('[data-stand]')?.remove();
    for (const h of neu) { gezeigt.add(schluessel(h)); const p = el('p', satz(h.art === 'veraendert' ? 'veraendert' : 'abgeschnitten', h)); p.dataset.hinweis = h.art; p.dataset.schluessel = schluessel(h); if (h.anderer) p.dataset.anderer = ''; texte.append(p); }
    // Gesucht wird im eigenen Tresor. Geht es nur um den anderen, sagt „Briefe aus der Familienakte holen“ selbst, was dort ohne Eintrag liegt.
    if (texte.querySelector('[data-hinweis]:not([data-anderer])')) d.querySelector('[data-tresor-befund=suchen]').hidden = false; else if (!schonOffen) d.querySelector('[data-tresor-befund=suchen]').hidden = true;
    const s = el('p', t('stand')); s.dataset.stand = ''; texte.append(s);
  }
  function fuellen(box) {
    const soll = offen.map(h => satz('zeile', h));
    if (JSON.stringify([...box.children].map(x => x.textContent)) !== JSON.stringify(soll)) box.replaceChildren(...soll.map(x => el('p', x)));
    box.hidden = !soll.length;
  }
  /** Platz für die ruhige Zeile; füllt sich mit jeder Antwort neu. */
  const zeile = eltern => { const b = el('div'); b.className = 'hint'; b.dataset.tresorZeile = ''; fuellen(b); eltern.append(b); return b; };
  /** Jede Antwort der Tresor-Brücke geht hier durch und kommt unverändert zurück. */
  function melden(r) {
    if (r && typeof r === 'object') try {
      if (r.offen === false || r.offen === true && r.kennung !== kennung) gezeigt.clear();   // neu geöffnet oder ein anderer Tresor
      if (r.offen === true) kennung = r.kennung;
      if (r.offen === false) offen = []; else if (Array.isArray(r.tresorHinweise)) offen = r.tresorHinweise.filter(h => h?.schluessel && !h.anderer && !h.beiseite && h.schreiber !== EIGEN);
      for (const box of document.querySelectorAll('[data-tresor-zeile]')) fuellen(box);
      if (Array.isArray(r.tresorHinweise)) zeigen(r.tresorHinweise);
    } catch (e) { console.error(e); }
    return r;
  }
  // Android stellt die Brücke als gewöhnliches Objekt bereit: jede Methode, die den Tresor anfasst, einmal umhüllen.
  for (const api of [Capacitor.Plugins.ProVault, Capacitor.Plugins.ProMail]) if (api && !Object.isFrozen(api)) for (const m of Object.keys(api))
    if (/^tresor|^aufraeumSperre$|^ablageUmziehen$/.test(m) && typeof api[m] === 'function') { const ruf = api[m]; api[m] = (...a) => { const p = ruf.apply(api, a); return p && typeof p.then === 'function' ? p.then(melden) : p; }; }
  window.PBTresorBefund = Object.freeze({ melden, zeile, fehler, oeffnen: () => { void suchen(fenster()); }, wort: t });
})();
