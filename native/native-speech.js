/* App-owned dictation: Android/Windows supplies a native speech dialog. Only
   recognized text returns to the page, and a microphone never starts by itself. */
(() => {
  'use strict';
  const plugin = window.Capacitor?.Plugins?.ProSpeech;
  if (typeof plugin?.listen !== 'function') return;
  const LANG = { de: 'de-DE', en: 'en-US', ru: 'ru-RU', pl: 'pl-PL' };
  const WORDS = {
    de: ['Sprechen Sie jetzt', 'Auf diesem Gerät ist keine Spracherkennung eingerichtet. Tippen geht immer.', 'Spracheingabe hat nicht geklappt.', 'Diktieren', 'Zuhören …', 'Das gewählte Mikrofon ist nicht verbunden: {name}. Bitte anschließen oder in den Einstellungen ein anderes wählen.'],
    en: ['Speak now', 'No speech recognition is set up on this device. Typing always works.', 'Voice input did not work.', 'Dictate', 'Listening …', 'The chosen microphone is not connected: {name}. Plug it in or choose another one in the settings.'],
    ru: ['Говорите', 'На этом устройстве не настроено распознавание речи. Ввод текста работает всегда.', 'Голосовой ввод не удался.', 'Диктовать', 'Слушаю …', 'Выбранный микрофон не подключён: {name}. Подключите его или выберите другой в настройках.'],
    pl: ['Mów teraz', 'Na tym urządzeniu nie skonfigurowano rozpoznawania mowy. Pisanie zawsze działa.', 'Wprowadzanie głosowe nie powiodło się.', 'Dyktuj', 'Słucham …', 'Wybrany mikrofon nie jest podłączony: {name}. Podłącz go lub wybierz inny w ustawieniach.']
  };
  const lang = () => Object.hasOwn(LANG, document.documentElement.lang) ? document.documentElement.lang : 'de';
  const say = i => WORDS[lang()][i];
  const note = message => (typeof window.toast === 'function' ? window.toast(message) : alert(message));
  const candidates = 'input,textarea,[contenteditable="true"],[contenteditable="plaintext-only"],[contenteditable=""]';
  const controls = new Map(), remembered = new WeakMap();
  let busy = false, androidStopp = null;
  /* Klaus 02.12.2026 (wie im Familienbüro): dritte Erkennung „Android“ – Androids Erkennung OHNE Fenster (Plugin
     AndroidDiktat, Vorlage tools/native/vorlagen/). Sie hört, bis noch einmal getippt wird; Pausen sind erlaubt, jeder fertige
     Abschnitt kommt sofort an die Cursorstelle. Gewählt in Einstellungen › Spracherkennung (pb_sprache_v1, weg „android“). */
  const AD = () => { const p = window.Capacitor?.Plugins?.AndroidDiktat; return typeof p?.start === 'function' ? p : null; };
  const androidGewaehlt = () => !!AD() && window.PBSpracherkennung?.android?.() === true;
  const ART = { bluetooth: 'bluetooth', usb: 'usb', wired: 'kabel' };
  /* Die eine Mikrofon-Wahl der App (native-microphone.js) gilt auch hier: dasselbe Gerät über Name, sonst über die Art. */
  async function androidMikrofon() {
    const c = window.PBMicrophone?.choice?.() || {}, kind = String(c.input || '').split(':')[0];
    if (!c.input || kind === 'builtin' || typeof AD()?.mikrofone !== 'function') return 0;
    try {
      const liste = (await AD().mikrofone())?.mikrofone || [], name = String(c.inputName || '').trim();
      const gleich = liste.filter((m) => m.art === (ART[kind] || kind));
      return (liste.find((m) => name && String(m.name || '').trim() === name) || (gleich.length === 1 ? gleich[0] : null))?.id || 0;
    } catch { return 0; }
  }
  window.PBDiktatAndroid = Object.freeze({ mikrofon: androidMikrofon });   /* fürs Testfeld (native-spracherkennung.js) */
  /* Löst auf, wenn das Zuhören endet; wirft den Fehlernamen des Plugins (DIKTAT_UNAVAILABLE, not-allowed …). */
  async function androidHoeren(field, saved, language) {
    const P = AD(), mikrofon = await androidMikrofon();
    let stand = saved, etwas = false;
    await new Promise((fertig, fehler) => {
      const abos = []; let zu = false;
      const ende = (f) => {
        if (zu) return; zu = true; androidStopp = null;
        for (const a of abos) void Promise.resolve(a).then((x) => x?.remove?.()).catch(() => {});
        if (f) fehler(Object.assign(new Error(f), { code: f, etwas })); else fertig();
      };
      abos.push(P.addListener('teil', (d) => {
        const t = String(d?.text || '').trim().slice(0, 2000);
        if (!t || zu || !d.fertig || !eligible(field)) return;
        insert(field, t, stand); stand = snapshot(field); etwas = true;
      }), P.addListener('ende', (d) => ende(String(d?.fehler || ''))));
      androidStopp = () => { void Promise.resolve(P.stop()).catch(() => ende('')); };
      Promise.resolve(P.start({ language, ...(mikrofon > 0 ? { mikrofon } : {}) })).catch((f) => ende(String(f?.code || f?.message || 'DIKTAT_UNAVAILABLE')));
    });
  }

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
  async function dictate(mic, field) {
    // Nachtsitzung 01.12.2026: ein zweiter Tipp beendet das Zuhören von Whisper (native-spracherkennung.js).
    if (busy) { if (androidStopp) androidStopp(); else window.PBSpracherkennung?.stopp?.(); return; }
    if (!eligible(field)) return;
    const saved = snapshot(field);
    busy = true; mic.dataset.speaking = 'true'; mic.setAttribute('aria-busy', 'true'); paint(mic, field);
    try {
      const language = window.PBInputLanguage?.locale?.(field) || LANG[lang()];
      // „Auf dem Gerät“ gewählt: Whisper hört; geht dabei etwas schief, hört wieder das System (fail-soft).
      const geraet = window.PBSpracherkennung;
      if (geraet?.wahl?.(language)) {
        try {
          const text = String(await geraet.erkennen({ language, anker: mic.closest('.pb-dictate-wrap') || mic }) || '').trim().slice(0, 2000);
          if (text && eligible(field)) insert(field, text, saved);
          return;
        } catch (error) {
          if (String(error?.code || '') === 'not-allowed') { note(say(2)); return; }
          console.warn('Whisper ging nicht, das System hört:', error?.message || error);
        }
      }
      // „Android“ gewählt (nur App): ohne Fenster bis zum zweiten Tipp. Gibt es keinen Erkennungsdienst, hört das Sprachfenster.
      if (androidGewaehlt()) {
        try { await androidHoeren(field, saved, language); return; }
        catch (error) {
          const code = String(error?.code || '');
          if (error?.etwas || !/UNAVAILABLE|nicht-da/i.test(code)) { note(say(2)); return; }
          console.warn('Android-Erkennung nicht da, das Sprachfenster hört:', code);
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
  /* Klaus 02.12.2026: beim Mail-Schreiben EIN Mikrofon oben in der Leiste neben „Senden“ (dort sieht man es sofort), nicht am Feld.
     Es spricht in das eine Textfeld der Mail. */
  function composeBar(field) {
    if (field.id !== 'pb-live-text') return null;
    for (let at = field.parentElement; at; at = at.parentElement) { const bar = at.querySelector(':scope > .mail-compose-actions'); if (bar) return bar; }
    return null;
  }
  function add(field) {
    const bar = composeBar(field);
    if (bar) {
      const mic = document.createElement('button'); mic.type = 'button'; mic.className = 'ghost compact-tool pb-dictate pb-dictate-oben';
      mic.dataset.mailCaption = 'true';
      const nach = bar.querySelector('[data-live-text="attach"]') || bar.querySelector('[data-live-text="send"]');
      if (nach) nach.after(mic); else bar.prepend(mic);
      field.dataset.pbDictate = '1';
      mic.addEventListener('pointerdown', () => snapshot(field));
      mic.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); void dictate(mic, field); });
      controls.set(field, { mic, wrap: null }); paint(mic, field); window.PBInputLanguage?.applyField?.(field);
      return;
    }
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
      if (!eligible(field)) {
        if (wrap && wrap.isConnected && field.parentElement === wrap) { wrap.before(field); wrap.remove(); }
        else { mic.remove(); if (wrap?.isConnected && !wrap.childNodes.length) wrap.remove(); }
        delete field.dataset.pbDictate; controls.delete(field);
      } else paint(mic, field);
    }
    for (const field of document.querySelectorAll(candidates)) {
      if (field.id === 'q' || controls.has(field)) continue;
      if (!eligible(field)) { if (textLike(field)) window.PBInputLanguage?.applyField?.(field); continue; }
      add(field);
    }
    const search = document.getElementById('q'), mic = document.getElementById('mic');
    if (search && mic) { mic.classList.add('compact-tool', 'pb-search-dictate'); paint(mic, search); window.PBInputLanguage?.applyField?.(search); }
  }
  let pending = false;
  const refresh = () => { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; equip(); }); } };
  new MutationObserver(refresh).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['lang', 'disabled', 'readonly', 'type', 'contenteditable', 'data-no-dictate'] });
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
  equip();
})();
