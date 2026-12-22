/* The multilingual embedding model does not take a UI-language argument.
   This independent preference controls actual speech-recognition and input
   language. It never translates, rewrites or filters a semantic query. */
(() => {
  'use strict';
  if (window.PBInputLanguage) return;
  const KEY = 'pb_input_language_v1';
  const languages = Object.freeze([
    {code:'de', locale:'de-DE', name:'Deutsch'},
    {code:'en', locale:'en-US', name:'English'},
    {code:'ru', locale:'ru-RU', name:'Русский'},
    {code:'pl', locale:'pl-PL', name:'Polski'},
    {code:'tr', locale:'tr-TR', name:'Türkçe'},
    {code:'ar', locale:'ar-SA', name:'العربية'},
    {code:'uk', locale:'uk-UA', name:'Українська'},
    {code:'es', locale:'es-ES', name:'Español'},
    {code:'fr', locale:'fr-FR', name:'Français'},
    {code:'it', locale:'it-IT', name:'Italiano'},
    {code:'pt', locale:'pt-PT', name:'Português'}
  ].map(Object.freeze));
  // Klaus 10.12.2026: „Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf stehen – nicht, was gerade ist.“
  // Elf Sprachen → der Knopf heißt „Sprache“ und öffnet die Liste; die aktive hat den Haken. Symbol (M 10.12.2026): „translate“ aus
  // Google Material Icons, Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0), Pfad unverändert, als Inline-SVG – kein Emoji.
  const TRANSLATE = 'M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z';
  const words = {
    de: {title:'Welche Sprache sprichst du?', label:'Such- und Diktatsprache', quick:'Ich spreche', knopf:'Sprache',
      help:'Die Bedeutungssuche ist mehrsprachig. Diese Wahl steuert Diktat und Eingabesprache. Treffer bleiben sprachübergreifend; die Sprache der Oberfläche wird getrennt gewählt.',
      saved:'Gewählt: {name}. Bleibt unabhängig von der Sprache der Oberfläche.',
      unsaved:'Die Auswahl gilt in dieser Sitzung; sie konnte nicht dauerhaft gespeichert werden.'},
    en: {title:'Which language do you speak?', label:'Search and dictation language', quick:'I speak', knopf:'Language',
      help:'Meaning search is multilingual. This choice controls dictation and input language. Results remain cross-language; the interface language is selected separately.',
      saved:'Selected: {name}. Independent of the interface language.',
      unsaved:'The choice applies to this session; it could not be saved permanently.'},
    ru: {title:'На каком языке вы говорите?', label:'Язык поиска и диктовки', quick:'Я говорю', knopf:'Язык',
      help:'Поиск по смыслу многоязычный. Выбор задаёт язык диктовки и ввода. Результаты могут быть на разных языках; язык интерфейса выбирается отдельно.',
      saved:'Выбрано: {name}. Не зависит от языка интерфейса.',
      unsaved:'Выбор действует в этом сеансе; сохранить настройку не удалось.'},
    pl: {title:'W jakim języku mówisz?', label:'Język wyszukiwania i dyktowania', quick:'Mówię po', knopf:'Język',
      help:'Wyszukiwanie znaczeniowe jest wielojęzyczne. Ten wybór określa język dyktowania i wprowadzania tekstu. Wyniki nadal obejmują różne języki; język interfejsu wybiera się osobno.',
      saved:'Wybrano: {name}. Niezależnie od języka interfejsu.',
      unsaved:'Wybór obowiązuje w tej sesji; nie udało się go zapisać na stałe.'}
  };
  const copy = () => words[String(document.documentElement.lang || 'de').slice(0,2)] || words.de;
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const valid = code => languages.some(item => item.code === code);
  let current = read(KEY), unsaved = false;
  if (!valid(current)) {
    const ui = read('pb_lang') || String(document.documentElement.lang || 'de').slice(0,2);
    current = valid(ui) ? ui : 'de';
    save();
  }
  const fields = new Set();
  let quickMenu=null,quickButton=null,quickPopup=null;
  function save() {
    try { localStorage.setItem(KEY,current); unsaved = false; }
    catch { unsaved = true; }
  }
  function fieldCode(field) {
    const override = field?.getAttribute?.('data-pb-input-language');
    return valid(override) ? override : current;
  }
  function locale(field) { return languages.find(item => item.code === fieldCode(field)).locale; }
  function applyField(field) {
    if (!field || field.readOnly || field.disabled || field.matches?.('#trShares,#aiKey') || field.closest?.('[data-no-dictate],[data-secret],[data-pb-private]')) return;
    const tag = field.tagName?.toLowerCase();
    if (tag === 'input' && !['text','search','email','url','tel'].includes(field.type)) return;
    if (tag !== 'input' && tag !== 'textarea' && !field.isContentEditable) return;
    if (/(?:^|\s)(?:current-password|new-password|one-time-code)(?:\s|$)/.test(field.getAttribute?.('autocomplete') || '')) return;
    fields.add(field);
    const code = fieldCode(field);
    if (field.lang !== code) field.lang = code;
    if (!field.hasAttribute('dir')) field.dir = 'auto';
    if (!field.hasAttribute('spellcheck') && (tag === 'textarea' || field.isContentEditable || ['text','search'].includes(field.type))) field.spellcheck = true;
  }
  function picker(id) {
    const select = document.createElement('select');
    select.id = id; select.className = 'pb-input-language-select';
    for (const item of languages) {
      const option = document.createElement('option');
      option.value = item.code; option.textContent = item.name; option.lang = item.code;
      select.append(option);
    }
    select.addEventListener('change', () => choose(select.value));
    return select;
  }
  function positionQuick() {
    if(!quickMenu?.open)return;
    const anchor=quickButton.getBoundingClientRect(),width=quickPopup.getBoundingClientRect().width,margin=8,rand=window.PBRand?.() || { oben: 0, rechts: 0, unten: 0, links: 0 };
    quickPopup.style.left=Math.max(margin+rand.links,Math.min(anchor.left,document.documentElement.clientWidth-margin-rand.rechts-width))+'px';
    const below=Math.max(0,innerHeight-rand.unten-anchor.bottom-margin-4),above=Math.max(0,anchor.top-rand.oben-margin-4),upward=below<180&&above>below;
    quickPopup.style.maxHeight=Math.max(1,upward?above:below)+'px';
    quickPopup.style.top=upward?'auto':(anchor.bottom+4)+'px';quickPopup.style.bottom=upward?(innerHeight-anchor.top+4)+'px':'auto';
  }
  function closeQuick(focus=false) {
    if(!quickMenu)return;quickMenu.open=false;quickButton.setAttribute('aria-expanded','false');
    if(focus)quickButton.focus({preventScroll:true});
  }
  function mountQuick(searchbox) {
    quickMenu=document.getElementById('pb-input-language-quick')||document.createElement('details');quickMenu.id='pb-input-language-quick';quickMenu.className='pb-input-language-quick';
    quickButton=quickMenu.querySelector('#pb-search-language')||document.createElement('summary');quickButton.id='pb-search-language';quickButton.className='compact-tool';
    quickPopup=quickMenu.querySelector('#pb-search-language-menu')||document.createElement('div');quickPopup.id='pb-search-language-menu';quickPopup.className='pb-input-language-menu';quickPopup.setAttribute('role','group');
    quickButton.setAttribute('aria-controls',quickPopup.id);
    for(const item of languages){
      const button=quickPopup.querySelector('[data-input-language="'+item.code+'"]')||document.createElement('button');button.type='button';button.dataset.inputLanguage=item.code;button.lang=item.code;button.textContent=item.name;
      button.addEventListener('click',()=>{choose(item.code);closeQuick(true);});if(!button.isConnected)quickPopup.append(button);
    }
    if(!quickButton.parentNode)quickMenu.append(quickButton);
    if(!quickPopup.parentNode)quickMenu.append(quickPopup);
    if(!quickMenu.isConnected){const mode=searchbox.querySelector('#mode');if(mode)mode.before(quickMenu);else searchbox.append(quickMenu);}
    quickMenu.addEventListener('toggle',()=>{quickButton.setAttribute('aria-expanded',String(quickMenu.open));positionQuick();});
    quickMenu.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&quickMenu.open){event.preventDefault();closeQuick(true);return;}
      if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
      event.preventDefault();const buttons=[...quickPopup.children],index=buttons.indexOf(document.activeElement);
      if(!quickMenu.open)quickMenu.open=true;positionQuick();
      const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:index<0?(buttons.findIndex(button=>button.dataset.inputLanguage===current)+buttons.length)%buttons.length:(index+(event.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
      buttons[next].focus({preventScroll:true});
    });
    document.addEventListener('pointerdown',event=>{if(quickMenu.open&&!quickMenu.contains(event.target))closeQuick();});
    window.addEventListener('resize',positionQuick,{passive:true});
    document.addEventListener('scroll',event=>{if(quickMenu.open&&!quickPopup.contains(event.target))positionQuick();},true);
    new MutationObserver(()=>{if(!document.getElementById('panel-search').classList.contains('on'))closeQuick();}).observe(document.getElementById('panel-search'),{attributes:true,attributeFilter:['class']});
    if(typeof ResizeObserver==='function')new ResizeObserver(positionQuick).observe(quickButton);
  }
  function quickCaption(caption){
    let glyph=quickButton.querySelector(':scope>.pb-sprache-icon'),word=quickButton.querySelector(':scope>.pb-sprache-wort');
    if(!glyph||!word){
      quickButton.replaceChildren();
      glyph=document.createElementNS('http://www.w3.org/2000/svg','svg');glyph.setAttribute('class','pb-sprache-icon');glyph.setAttribute('viewBox','0 0 24 24');
      glyph.setAttribute('aria-hidden','true');glyph.setAttribute('focusable','false');glyph.setAttribute('width','16');glyph.setAttribute('height','16');
      glyph.setAttribute('fill','currentColor');glyph.dataset.symbol='translate';
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',TRANSLATE);glyph.append(path);
      word=document.createElement('span');word.className='pb-sprache-wort';
      quickButton.append(glyph,word);
    }
    if(word.textContent!==caption)word.textContent=caption;
  }
  function mount() {
    const searchbox = document.querySelector('#panel-search .searchbox');
    if (searchbox && !quickMenu) {
      mountQuick(searchbox);
    }
    const panel = document.getElementById('panel-settings');
    if (panel && !document.getElementById('pb-input-language-settings')) {
      const box = document.createElement('section'); box.id = 'pb-input-language-settings'; box.className = 'note pb-input-language-settings';
      const title = document.createElement('h3'); title.dataset.inputLanguageCopy = 'title';
      const help = document.createElement('p'); help.className = 'hint'; help.dataset.inputLanguageCopy = 'help';
      const label = document.createElement('label'); label.htmlFor = 'pb-input-language-setting'; label.dataset.inputLanguageCopy = 'label';
      const status = document.createElement('p'); status.className = 'hint pb-input-language-status'; status.setAttribute('role','status');
      box.append(title,help,label,picker('pb-input-language-setting'),status); panel.prepend(box);
    }
  }
  function refresh() {
    mount(); const text = copy();
    for (const node of document.querySelectorAll('[data-input-language-copy]')) {
      const value = text[node.dataset.inputLanguageCopy]; if (node.textContent !== value) node.textContent = value;
    }
    for (const select of document.querySelectorAll('.pb-input-language-select')) {
      select.setAttribute('aria-label',text.label); select.title = text.help;
      if (select.value !== current) select.value = current;
    }
    if(quickButton){
      const language=languages.find(item=>item.code===current),caption=text.knopf,label=text.label+': '+language.name;
      quickCaption(caption);
      quickButton.setAttribute('aria-label',label);quickButton.title=label;quickButton.setAttribute('aria-expanded',String(quickMenu.open));quickPopup.setAttribute('aria-label',text.label);
      for(const button of quickPopup.children)button.setAttribute('aria-pressed',String(button.dataset.inputLanguage===current));
      positionQuick();
    }
    const status = document.querySelector('.pb-input-language-status');
    if (status) {
      status.classList.toggle('pb-help-status-redundant',!unsaved);
      const value = unsaved ? text.unsaved : text.saved.replace('{name}',languages.find(item => item.code === current).name);
      if (status.textContent !== value) status.textContent = value;
    }
    for (const field of fields) { if (!field.isConnected) fields.delete(field); else applyField(field); }
    applyField(document.getElementById('q'));
  }
  function choose(code) {
    if (!valid(code)) return false;
    current = code; save(); refresh();
    window.dispatchEvent(new CustomEvent('pb-input-language-change',{detail:{code:current,locale:locale()}}));
    return true;
  }
  window.PBInputLanguage = Object.freeze({current:()=>current, locale, choose, refresh, applyField, languages});
  let pending = false;
  function schedule() { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; refresh(); }); }
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
  refresh();
})();
