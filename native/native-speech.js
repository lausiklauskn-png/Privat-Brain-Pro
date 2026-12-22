/* App-owned dictation: Android/Windows supplies a native speech dialog. Only
   recognized text returns to the page, and a microphone never starts by itself. */
(() => {
  'use strict';
  const plugin = window.Capacitor?.Plugins?.ProSpeech;
  if (typeof plugin?.listen !== 'function') return;
  const LANG = { de: 'de-DE', en: 'en-US', ru: 'ru-RU', pl: 'pl-PL' };
  const WORDS = {
    de: ['Sprechen Sie jetzt', 'Auf diesem Gerät ist keine Spracherkennung eingerichtet. Tippen geht immer.', 'Spracheingabe hat nicht geklappt.', 'Diktieren', 'Zuhören …', 'Das gewählte Mikrofon ist nicht verbunden: {name}. Bitte anschließen oder in den Einstellungen ein anderes wählen.', 'Auf dem Gerät dauert es zu lange – bitte noch einmal sprechen, das System hört zu.'],
    en: ['Speak now', 'No speech recognition is set up on this device. Typing always works.', 'Voice input did not work.', 'Dictate', 'Listening …', 'The chosen microphone is not connected: {name}. Plug it in or choose another one in the settings.', 'On the device it takes too long – please speak again, the system is listening.'],
    ru: ['Говорите', 'На этом устройстве не настроено распознавание речи. Ввод текста работает всегда.', 'Голосовой ввод не удался.', 'Диктовать', 'Слушаю …', 'Выбранный микрофон не подключён: {name}. Подключите его или выберите другой в настройках.', 'На устройстве слишком долго – скажите ещё раз, слушает система.'],
    pl: ['Mów teraz', 'Na tym urządzeniu nie skonfigurowano rozpoznawania mowy. Pisanie zawsze działa.', 'Wprowadzanie głosowe nie powiodło się.', 'Dyktuj', 'Słucham …', 'Wybrany mikrofon nie jest podłączony: {name}. Podłącz go lub wybierz inny w ustawieniach.', 'Na urządzeniu trwa to za długo – powiedz jeszcze raz, słucha system.']
  };
  const lang = () => Object.hasOwn(LANG, document.documentElement.lang) ? document.documentElement.lang : 'de';
  const say = i => WORDS[lang()][i];
  const note = message => (typeof window.toast === 'function' ? window.toast(message) : alert(message));
  const candidates = 'input,textarea,[contenteditable="true"],[contenteditable="plaintext-only"],[contenteditable=""]';
  const controls = new Map(), remembered = new WeakMap();
  let busy = false;

  function eligible(field) {
    if (!field.isConnected || field.matches(':disabled,[readonly]') || field.closest('[data-no-dictate],[data-secret],[data-pb-private]')) return false;
    if (['trShares', 'aiKey'].includes(field.id) || /(?:^|\s)(?:current-password|new-password|one-time-code)(?:\s|$)/.test(field.autocomplete || '')) return false;
    // Klaus 2026-10-28 (in allen Pro-Apps gleich): Mikrofon nur an Suchfeldern und an Freitext (mehrzeilig: Mail-Text,
    // Notizen). Einzeilige Felder (Namen, Adressen, Beträge, Betreff) nur, wenn sie ausdrücklich data-dictate tragen.
    if (field instanceof HTMLInputElement) return field.type === 'search' || field.getAttribute('role') === 'searchbox' || (field.hasAttribute('data-dictate') && ['text', 'email', 'url', 'tel'].includes(field.type));
    if (field instanceof HTMLTextAreaElement) return true;
    if (!field.isContentEditable) return false;
    return !field.parentElement?.closest('[contenteditable="true"],[contenteditable="plaintext-only"],[contenteditable=""]');
  }
  // Fields without a microphone still get the chosen input language and spelling (Klaus 2026-10-28: only the microphone goes).
  function textLike(field) {
    if (!field.isConnected || field.matches(':disabled,[readonly]') || field.closest('[data-secret],[data-pb-private]')) return false;
    if (/(?:^|\s)(?:current-password|new-password|one-time-code)(?:\s|$)/.test(field.autocomplete || '')) return false;
    return field instanceof HTMLInputElement ? ['text', 'search', 'email', 'url', 'tel'].includes(field.type) : field instanceof HTMLTextAreaElement;
  }
  function fieldName(field) {
    const own = field.getAttribute('aria-label');
    if (own) return own.trim();
    const labelled = (field.getAttribute('aria-labelledby') || '').split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
    if (labelled) return labelled;
    const label = [...(field.labels || [])].map(node => node.textContent).join(' ').trim();
    return label || field.getAttribute('placeholder') || '';
  }
  function paint(mic, field) {
    const active = mic.dataset.speaking === 'true', name = fieldName(field);
    const label = (active ? say(4) : say(3)) + (name ? ': ' + name : '');
    if (mic.title !== label) mic.title = label;
    if (mic.getAttribute('aria-label') !== label) mic.setAttribute('aria-label', label);
    if (!mic.querySelector(':scope > svg.pb-speech-icon')) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('pb-speech-icon'); svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      svg.setAttribute('width', '18'); svg.setAttribute('height', '18');
      svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.8'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3m-4 0h8');
      svg.append(path); mic.replaceChildren(svg);
    }
  }
  function snapshot(field) {
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      let start = field.value.length, end = start;
      try { if (field.selectionStart != null) { start = field.selectionStart; end = field.selectionEnd ?? start; } } catch { /* email/URL controls may not expose a text selection */ }
      const saved = { value: field.value, start, end }; remembered.set(field, saved); return saved;
    }
    const selection = getSelection();
    if (selection?.rangeCount && field.contains(selection.getRangeAt(0).commonAncestorContainer)) {
      const saved = { value: field.textContent, range: selection.getRangeAt(0).cloneRange() }; remembered.set(field, saved); return saved;
    }
    return remembered.get(field) || { value: field.textContent, range: null };
  }
  function insert(field, text, saved) {
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      let { start, end } = saved;
      // A user can keep typing while a recognizer is open. Never replace those
      // newer edits with the earlier value or a now-outdated selected range.
      if (field.value !== saved.value) {
        const fresh = document.activeElement === field ? snapshot(field) : { start: field.value.length, end: field.value.length };
        start = fresh.start; end = fresh.end;
      }
      const before = field.value.slice(0, start), after = field.value.slice(end);
      const left = before && !/\s$/.test(before) ? ' ' : '';
      const right = after && /^[\p{L}\p{N}]/u.test(after) && /[\p{L}\p{N}]$/u.test(text) ? ' ' : '';
      let inserted = left + text + right;
      if (field.maxLength >= 0) inserted = inserted.slice(0, Math.max(0, field.maxLength - before.length - after.length));
      if (!inserted) return;
      field.value = before + inserted + after;
      field.focus();
      try { field.setSelectionRange(start + inserted.length, start + inserted.length); } catch { /* not supported by email/URL inputs */ }
    } else {
      let range = saved.range;
      if (field.textContent !== saved.value || !range || !field.contains(range.commonAncestorContainer)) {
        range = document.createRange(); range.selectNodeContents(field); range.collapse(false);
      }
      const node = document.createTextNode(text); range.deleteContents(); range.insertNode(node); range.setStartAfter(node); range.collapse(true);
      field.focus(); const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
    }
    field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }
  /* Klaus 02.12.2026 (Muster Familienbüro): „Android“ hört ohne Fenster, bis zum zweiten Tipp (Plugin AndroidDiktat, byte-gleich
     aus dem Familienbüro, native/pb-android-diktat.js). Das Mikrofon aus den Einstellungen (native-microphone.js) wird weitergereicht:
     gesucht wird dasselbe Gerät (Art und Name) in der Liste des Plugins. Ein gewähltes, aber nicht verbundenes Mikrofon wird gemeldet,
     nie still ersetzt (wie beim Diktat mit Fenster). */
  let android = null, frueh = false;
  const ART = { bluetooth: 'bluetooth', usb: 'usb', wired: 'kabel' };
  async function androidMikrofon() {
    const wahl = window.PBMicrophone?.choice?.() || {}, id = String(wahl.input || '');
    if (!id || id === 'builtin') return 0;
    const art = ART[id.split(':')[0]];
    const liste = (await window.PBAndroidDiktat.androidDiktat()?.mikrofone?.().catch(() => null))?.mikrofone || [];
    const treffer = liste.filter((m) => m.art === art && (!wahl.inputName || m.name === wahl.inputName));
    if (treffer.length === 1) return Number(treffer[0].id) || 0;
    throw Object.assign(new Error('Chosen microphone missing'), { code: 'MICROPHONE_MISSING' });
  }
  function androidHoeren(field, saved, language, mikrofon) {
    let stelle = saved;
    return new Promise((fertig) => {
      android = window.PBAndroidDiktat.androidHoeren(language, {
        beiText(text) { if (!eligible(field)) return; insert(field, text.slice(0, 2000), stelle); stelle = snapshot(field); },
        beiEnde(fehler) {
          android = null;
          if (fehler === 'not-allowed') note(say(2));
          else if (fehler === 'nicht-da') note(say(1));
          else if (fehler && fehler !== 'no-speech') note(say(2));
          fertig();
        },
      }, window, mikrofon);
    });
  }
  async function dictate(mic, field) {
    // Nachtsitzung 01.12.2026: ein zweiter Tipp beendet das Zuhören von Whisper (native-spracherkennung.js).
    if (android) { android.stopp(); return; }
    if (busy) { frueh = true; window.PBSpracherkennung?.stopp?.(); return; }
    if (!eligible(field)) return;
    const saved = snapshot(field);
    busy = true; frueh = false; mic.dataset.speaking = 'true'; mic.setAttribute('aria-busy', 'true'); paint(mic, field);
    try {
      const language = window.PBInputLanguage?.locale?.(field) || LANG[lang()];
      if (window.PBSpracherkennung?.android?.() && window.PBAndroidDiktat?.androidMoeglich?.()) {
        const mikrofon = await androidMikrofon();
        if (frueh) return;   // zweiter Tipp, während das Mikrofon noch gesucht wurde: gar nicht erst zuhören
        await androidHoeren(field, saved, language, mikrofon);
        return;
      }
      // „Auf dem Gerät“ gewählt: Whisper hört; geht dabei etwas schief, hört wieder das System (fail-soft).
      const geraet = window.PBSpracherkennung;
      if (geraet?.wahl?.(language)) {
        try {
          const text = String(await geraet.erkennen({ language, anker: mic.closest('.pb-dictate-wrap') || mic }) || '').trim().slice(0, 2000);
          if (text && eligible(field)) insert(field, text, saved);
          return;
        } catch (error) {
          if (String(error?.code || '') === 'not-allowed') { note(say(2)); return; }
          if (String(error?.code || '') === 'zu-lange') note(say(6));
          console.warn('Whisper ging nicht, das System hört:', error?.message || error);
        }
      }
      // Windows: a microphone chosen in the settings (native-microphone.js); empty = system default.
      const result = await plugin.listen({ language, prompt: say(0), ...(window.PBMicrophone?.choice?.() || {}) });
      const text = typeof result?.text === 'string' ? result.text.trim().slice(0, 2000) : '';
      if (!result?.cancelled && text && eligible(field)) insert(field, text, saved);
    } catch (error) {
      const code = String(error?.code || error?.message || '');
      if (code.includes('MICROPHONE_MISSING')) { note(say(5).replace('{name}', window.PBMicrophone?.name?.() || '')); void window.PBMicrophone?.refresh?.(); }
      else note(say(code.includes('UNAVAILABLE') ? 1 : 2));
    } finally { busy = false; delete mic.dataset.speaking; mic.removeAttribute('aria-busy'); paint(mic, field); }
  }
  function add(field) {
    const focused = document.activeElement === field, saved = focused ? snapshot(field) : null;
    const path = node => { const out = []; for (let at = node; at && at !== field; at = at.parentNode) out.unshift([...at.parentNode.childNodes].indexOf(at)); return out; };
    const richSelection = saved?.range && field.contains(saved.range.commonAncestorContainer) ? {
      start: path(saved.range.startContainer), startOffset: saved.range.startOffset,
      end: path(saved.range.endContainer), endOffset: saved.range.endOffset
    } : null;
    const mic = document.createElement('button'); mic.type = 'button'; mic.className = 'ghost compact-tool pb-dictate';
    const wrap = document.createElement('span'); wrap.className = 'pb-dictate-wrap';
    field.before(wrap); wrap.append(field, mic); field.dataset.pbDictate = '1';
    // Reparenting an already focused field can blur it and move live DOM
    // ranges. Restore the same focus/selection without emitting input events.
    if (focused) {
      field.focus({ preventScroll: true });
      if (richSelection) {
        const node = steps => steps.reduce((at, index) => at.childNodes[index], field), range = document.createRange();
        range.setStart(node(richSelection.start), richSelection.startOffset); range.setEnd(node(richSelection.end), richSelection.endOffset);
        const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
        remembered.set(field, { value: field.textContent, range: range.cloneRange() });
      } else { try { field.setSelectionRange(saved.start, saved.end); } catch { /* email/URL inputs still retain focus */ } }
    }
    mic.addEventListener('pointerdown', () => snapshot(field));
    mic.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); void dictate(mic, field); });
    controls.set(field, { mic, wrap }); paint(mic, field); window.PBInputLanguage?.applyField?.(field);
  }
  function equip() {
    for (const [field, { mic, wrap }] of controls) {
      if (!eligible(field) || field.hasAttribute('data-diktat-leiste')) {
        if (wrap.isConnected && field.parentElement === wrap) { wrap.before(field); wrap.remove(); }
        else { mic.remove(); if (wrap.isConnected && !wrap.childNodes.length) wrap.remove(); }
        delete field.dataset.pbDictate; controls.delete(field);
      } else paint(mic, field);
    }
    for (const field of document.querySelectorAll(candidates)) {
      if (field.id === 'q' || controls.has(field)) continue;
      if (field.hasAttribute('data-diktat-leiste')) { window.PBInputLanguage?.applyField?.(field); continue; }   // Mikrofon in der Leiste; Sprache und Rechtschreibung bleiben
      if (!eligible(field)) { if (textLike(field)) window.PBInputLanguage?.applyField?.(field); continue; }
      add(field);
    }
    const search = document.getElementById('q'), mic = document.getElementById('mic');
    if (search && mic) { mic.classList.add('compact-tool', 'pb-search-dictate'); paint(mic, search); window.PBInputLanguage?.applyField?.(search); }
  }
  let pending = false;
  const refresh = () => { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; equip(); }); } };
  new MutationObserver(refresh).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['lang', 'disabled', 'readonly', 'type', 'contenteditable', 'data-no-dictate', 'data-diktat-leiste'] });
  window.addEventListener('pb-input-language-change', refresh);
  document.addEventListener('selectionchange', () => {
    const field = document.activeElement;
    if (field?.matches(candidates) && eligible(field)) snapshot(field);
  });
  // Capture overrides the inherited browser Web Speech handler, which is
  // advertised but refused by Android WebView on the user's device.
  document.addEventListener('pointerdown', event => {
    if (event.target.closest?.('#mic')) { const field = document.getElementById('q'); if (field) snapshot(field); }
  }, true);
  document.addEventListener('click', event => {
    const mic = event.target.closest?.('#mic'); if (!mic) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const field = document.getElementById('q'); if (field) void dictate(mic, field);
  }, true);
  /* Klaus 02.12.2026: beim Schreiben einer Mail EIN Mikrofon in der Leiste des Schreibbereichs statt am Feld. Das Feld trägt
     data-diktat-leiste (dann bekommt es kein eigenes Mikrofon); der Knopf geht durch dieselbe Weiche wie jedes andere Mikrofon. */
  function knopf(field) {
    field.setAttribute('data-diktat-leiste', '');
    const mic = document.createElement('button'); mic.type = 'button'; mic.className = 'ghost compact-tool pb-dictate pb-dictate-leiste';
    mic.dataset.diktatLeiste = '';
    mic.addEventListener('pointerdown', () => snapshot(field));
    mic.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); void dictate(mic, field); });
    paint(mic, field);
    new MutationObserver(() => paint(mic, field)).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    return mic;
  }
  /* Kalender-Rahmen (assets/kalender-rahmen/, Ansichten der Familienakte, Klaus 04.12.2026): ihr Mikrofon (VoiceInput) nimmt
     window.SpeechRecognition. assets/kalender-bruecke.js stellt dort eine Erkennung hin, die hierher führt – dieselbe Weiche wie jedes
     andere Mikrofon der App (Android ohne Fenster, Whisper auf dem Gerät, Sprachfenster des Systems). beiText bekommt jedes erkannte
     Stück, beiEnde(fehler|null) einmal am Schluss; stopp() beendet das Zuhören (zweiter Tipp). */
  function sitzung(language, beiText, beiEnde) {
    let stop = null, aus = false;
    const ende = (f) => { if (aus) return; aus = true; busy = false; beiEnde(f || null); };
    (async () => {
      if (busy || android) { ende('aborted'); return; }
      busy = true;
      try {
        if (window.PBSpracherkennung?.android?.() && window.PBAndroidDiktat?.androidMoeglich?.()) {
          const mikrofon = await androidMikrofon();
          if (aus) return;   // inzwischen beendet: nicht mehr zuhören
          android = window.PBAndroidDiktat.androidHoeren(language, {
            beiText(text) { beiText(String(text).slice(0, 2000)); },
            beiEnde(fehler) { android = null; ende(fehler === 'nicht-da' ? 'service-not-allowed' : fehler === 'not-allowed' ? 'not-allowed' : null); },
          }, window, mikrofon);
          stop = () => android?.stopp();
          return;
        }
        const geraet = window.PBSpracherkennung;
        if (geraet?.wahl?.(language)) {
          stop = () => geraet.stopp?.();
          try {
            const text = String(await geraet.erkennen({ language, anker: document.body }) || '').trim().slice(0, 2000);
            if (text) beiText(text); ende(); return;
          } catch (error) { if (String(error?.code || '') === 'not-allowed') { ende('not-allowed'); return; } }
        }
        const result = await plugin.listen({ language, prompt: say(0), ...(window.PBMicrophone?.choice?.() || {}) });
        const text = typeof result?.text === 'string' ? result.text.trim().slice(0, 2000) : '';
        if (!result?.cancelled && text) beiText(text);
        ende();
      } catch (error) {
        const code = String(error?.code || error?.message || '');
        ende(code.includes('MICROPHONE_MISSING') ? 'audio-capture' : code.includes('UNAVAILABLE') ? 'service-not-allowed' : 'network');
      }
    })();
    return { stopp() { if (stop) stop(); else ende('aborted'); } };
  }
  window.PBDiktat = Object.freeze({ knopf, sitzung });
  equip();
})();
