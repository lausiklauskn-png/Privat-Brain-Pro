/* Tresor-Hilfe (Klaus 15.11.2026, Punkte 1–5 und 7; Vorschau docs/design/tresor-hilfe-2026-11-15/).
   Anlass: der alte Ablageordner war gelöscht, die App meldete nur „SD-Karte eingesteckt?“, Mails gingen nicht auf.
   1 Gegenprobe des Ordnerbaums (beim Start, beim Zurückholen der App, beim Öffnen der Einstellungen, einmal am Tag; nur lesen):
     Ablage da (ProVault.diagnose: Karte · Erlaubnis · Ordner · Kennung), gemeinsamer Tresor erreichbar, beide im selben Hauptordner.
   2 Fällt eine Probe durch: oben ein Satz, was los ist, und „Beheben ›“ (Fehlercode nur hinter „?“).
   3 Beheben: Reparatur in einem Zug über „Tresor einrichten – nur Speicher wählen“ mit reparatur:true (Android prüft selbst, dass die
     alte Ablage wirklich fehlt). Sichtbar nur: „Nichts geschieht ohne deinen Tipp. Kein Ersatzordner.“ – der Rest hinter „?“.
   4 Geführte Schritte: Thema öffnen, der nächste Knopf leuchtet, daneben eine Blase; antippen muss man selbst.
   5 Knopf „Tresor-Hilfe“ im Thema Tresor & Ablage: Zustand in drei Zeilen, „Wo liegt was?“ und die Landkarte darin. */
(() => {
  'use strict';
  const vault = window.Capacitor?.Plugins?.ProVault;
  if (!vault || typeof vault.diagnose !== 'function' || window.PBTresorHilfe) return;
  const W = {
    de: {
      karteName: '„{name}“ ist nicht angeschlossen. Mails gehen trotzdem auf, werden aber nicht gesichert.', karteinName: '„{name}“ anschließen, dann „Erneut prüfen“.',
      karte: 'Die SD-Karte ist nicht eingesteckt. Mails gehen trotzdem auf, werden aber nicht gesichert.',
      erlaubnis: 'Android hat den Zugriff auf den Ablageordner zurückgenommen. Mails gehen trotzdem auf, werden aber nicht gesichert.',
      ordner: 'Der Ablageordner „{pfad}“ ist nicht mehr da (gelöscht oder umbenannt). Mails gehen trotzdem auf, werden aber nicht gesichert.',
      tresor: 'Der gemeinsame Tresor der Pro-Apps ist nicht erreichbar.',
      baum: 'Deine Ablage liegt noch außerhalb des Pro-Tresors.',
      umziehen: 'Ablage in den Tresor umziehen', umzugFrage: 'Ablage in den Tresor umziehen?',
      umzugText: 'Die App kopiert die Ablage nach „{ziel}/Private Brain“, prüft jede Datei und stellt erst dann um. Der alte Ordner „{alt}“ bleibt, bis du ihn selbst löschst.',
      umzugMehr: 'Plan „Ein Arbeitsplatz“: ein Gerät, ein Arbeitsplatz – der Pro-Tresor „Family_Projekt_de“, darin je App ihr eigener Unterordner. Schutz vor Verlust kommt vom Backup auf einem anderen Datenträger, nicht von zwei Ordnern auf derselben Karte.',
      umzugLos: 'Umziehen', umzugLaeuft: 'Kopiert und prüft … {n} von {m}', umzugFertig: 'Umgezogen: {n} Dateien geprüft. Die Ablage liegt jetzt in „{pfad}“. Der alte Ordner „{alt}“ ist noch da – löschen kannst du ihn selbst in der Dateien-App.',
      umzugSchon: 'Die Ablage liegt schon im Tresor.',
      umzugFremd: 'Im Tresor gibt es schon einen anderen Ordner „Private Brain“ (eine früher eingerichtete Ablage). Die App überschreibt ihn nicht. Sie kann ihn in „Private Brain alt“ umbenennen und dann umziehen – gelöscht wird nichts.',
      umzugBeiseiteLos: 'Umbenennen und umziehen', umzugBeiseite: ' Der frühere Ordner im Tresor heißt jetzt „{name}“.',
      umzugBeiseiteNicht: 'Der Ordner ließ sich nicht umbenennen. Bitte in der Dateien-App „Private Brain“ im Tresor selbst umbenennen, dann noch einmal „Umziehen“.', aussen: 'außerhalb – Umzug möglich',
      beheben: 'Beheben ›', hilfe: 'Tresor-Hilfe', titel: 'Tresor-Hilfe', zu: 'Schließen',
      tipp: 'Nichts geschieht ohne deinen Tipp. Kein Ersatzordner.',
      mehr: 'Nichts wird gelöscht oder überschrieben. Der alte, nicht mehr vorhandene Ort wird erst vergessen, wenn der neue funktioniert. Ist der alte Ordner doch noch da und nur die Erlaubnis fehlte, wird er einfach wieder verbunden. Android lässt keine App ohne einen Tipp in der Ordnerwahl auf der Karte suchen.',
      weiter: 'Weiter zur Ordnerwahl', schritte: 'Schritt für Schritt', pruefen: 'Erneut prüfen',
      zeigeKarte: 'In der Ordnerwahl öffnet sich die SD-Karte. Tippe nur „Diesen Ordner verwenden“ – den Tresor darin sucht die App selbst, dann einmal das Tresor-Passwort.',
      zeigeErlaubnis: 'In der Ordnerwahl den Ordner „{pfad}“ wählen und „Zulassen“ tippen, dann das Passwort.',
      kartein: 'SD-Karte einstecken, dann „Erneut prüfen“.',
      fertig: 'Repariert: ', ablage: 'Ablage', gemeinsam: 'Gemeinsamer Tresor', einBaum: 'Ein Baum',
      inOrdnung: 'in Ordnung', fehlt: 'fehlt', getrennt: 'zwei Ordner', ohneTresor: 'nicht verbunden',
      wo: 'Wo liegt was?', karteVerbund: 'Landkarte der Pro-Apps', code: 'Fehlercode',
      s1: 'Hier tippen, dann auf der SD-Karte „Family_Projekt_de“ wählen.', s1erlaubnis: 'Hier tippen und den Ordner „{pfad}“ wieder freigeben.',
      s2: 'Hier tippen und denselben Ordner wählen, in dem „tresorordner.json“ liegt.', schritt: 'Schritt {n} von {m}', ende: 'Hilfe beenden'
    },
    en: {
      karteName: '“{name}” is not connected. Emails still open but are not saved.', karteinName: 'Connect “{name}”, then “Check again”.',
      karte: 'The SD card is not inserted. Emails still open but are not saved.',
      erlaubnis: 'Android withdrew access to the storage folder. Emails still open but are not saved.',
      ordner: 'The storage folder “{pfad}” is gone (deleted or renamed). Emails still open but are not saved.',
      tresor: 'The shared vault of the Pro apps cannot be reached.', baum: 'Your storage is still outside the Pro vault.',
      umziehen: 'Move storage into the vault', umzugFrage: 'Move storage into the vault?',
      umzugText: 'The app copies the storage to “{ziel}/Private Brain”, checks every file and only then switches. The old folder “{alt}” stays until you delete it yourself.',
      umzugMehr: 'Plan “One workplace”: one device, one workplace – the Pro vault “Family_Projekt_de”, with one subfolder per app. Protection against loss comes from the backup on a different drive, not from two folders on the same card.',
      umzugLos: 'Move', umzugLaeuft: 'Copying and checking … {n} of {m}', umzugFertig: 'Moved: {n} files checked. The storage is now in “{pfad}”. The old folder “{alt}” is still there – you can delete it yourself in the Files app.',
      umzugSchon: 'The storage is already in the vault.',
      umzugFremd: 'The vault already contains another “Private Brain” folder (storage set up earlier). The app does not overwrite it. It can rename it to “Private Brain alt” and then move – nothing is deleted.',
      umzugBeiseiteLos: 'Rename and move', umzugBeiseite: ' The earlier folder in the vault is now called “{name}”.',
      umzugBeiseiteNicht: 'The folder could not be renamed. Please rename “Private Brain” in the vault yourself in the Files app, then tap “Move” again.', aussen: 'outside – can be moved',
      beheben: 'Fix ›', hilfe: 'Vault help', titel: 'Vault help', zu: 'Close',
      tipp: 'Nothing happens without your tap. No substitute folder.',
      mehr: 'Nothing is deleted or overwritten. The old, missing location is only forgotten once the new one works. If the old folder is still there and only the permission was missing, it is simply reconnected. Android lets no app search the card without a tap in the folder picker.',
      weiter: 'Continue to folder picker', schritte: 'Step by step', pruefen: 'Check again',
      zeigeKarte: 'The folder picker opens on the SD card. Just tap “Use this folder” – the app finds the vault inside, then asks once for the vault password.',
      zeigeErlaubnis: 'In the folder picker choose “{pfad}” and tap “Allow”, then the password.',
      kartein: 'Insert the SD card, then “Check again”.',
      fertig: 'Fixed: ', ablage: 'Storage', gemeinsam: 'Shared vault', einBaum: 'One tree',
      inOrdnung: 'fine', fehlt: 'missing', getrennt: 'two folders', ohneTresor: 'not connected',
      wo: 'Where is what?', karteVerbund: 'Map of the Pro apps', code: 'Error code',
      s1: 'Tap here, then choose “Family_Projekt_de” on the SD card.', s1erlaubnis: 'Tap here and allow the folder “{pfad}” again.',
      s2: 'Tap here and choose the same folder that holds “tresorordner.json”.', schritt: 'Step {n} of {m}', ende: 'End help'
    }
  };
  const t = (k, v = {}) => String((W[(document.documentElement.lang || 'de').slice(0, 2)] || W.de)[k] ?? W.de[k]).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const knopf = (text, fn, cls = 'ghost') => { const b = make('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
  const optionen = () => ({ language: document.documentElement.lang, dark: document.documentElement.dataset.theme === 'dunkel' });
  let befund = null, laeuft = null, zuletzt = 0;

  /** Gegenprobe (Punkt 7): nur lesen. Ergebnis { fall, pfad, tresor, einBaum, ok }. */
  async function gegenprobe() {
    if (laeuft) return laeuft;
    laeuft = (async () => {
      let d = {}, z = {};
      try { d = await vault.diagnose(); } catch (e) { d = { fall: 'unbekannt', problem: String(e?.code || e?.message || '') }; }
      try { z = typeof vault.tresorZustand === 'function' ? await vault.tresorZustand({}) : {}; } catch { z = {}; }
      const ablagePfad = String(d.pfad || ''), tresorPfad = String(z.pfad || '').replace(/\/+$/, '');
      const einBaum = !z.gewaehlt || !ablagePfad || !tresorPfad ? null : ablagePfad === tresorPfad || ablagePfad.startsWith(tresorPfad + '/');
      const tresorOk = !z.gewaehlt ? null : z.erreichbar !== false;
      befund = { fall: d.fall || 'unbekannt', problem: d.problem || '', pfad: ablagePfad, volume: d.volume || '', datentraeger: d.datentraeger || '', tresor: tresorOk, tresorPfad, einBaum, zeit: Date.now() };
      // Plan „Ein Arbeitsplatz, zwei Fragen“ (Klaus 03.12.2026): eine Ablage außerhalb des Tresors ist kein Fehler mehr (keine rote
      // Leiste), sondern ein ruhiger Hinweis mit „Ablage in den Tresor umziehen“.
      befund.ok = ['ok', 'nicht-eingerichtet'].includes(befund.fall) && tresorOk !== false;
      befund.umziehen = befund.ok && befund.fall === 'ok' && tresorOk === true && einBaum === false && typeof vault.ablageUmziehen === 'function';
      hilfeFarbe();
      zuletzt = Date.now(); zeichneBand(); window.dispatchEvent(new CustomEvent('pb-tresor-gegenprobe', { detail: befund }));
      return befund;
    })().finally(() => { laeuft = null; });
    return laeuft;
  }
  function satz(b) {
    if (b.fall === 'karte' && b.datentraeger) return t('karteName', { name: b.datentraeger });
    if (['karte', 'erlaubnis', 'ordner'].includes(b.fall)) return t(b.fall, { pfad: b.pfad || '?' });
    if (b.tresor === false) return t('tresor');
    return '';
  }
  // ---------- Punkt 2: Satz oben mit „Beheben ›“ ----------
  const band = make('div', 'pb-tresor-band'); band.id = 'pbTresorBand'; band.hidden = true; band.setAttribute('role', 'alert');
  function zeichneBand() {
    if (befund?.ok && befund.umziehen) return zeichneHinweis();
    band.classList.remove('ruhig'); band.setAttribute('role', 'alert');
    const text = befund && !befund.ok ? satz(befund) : '';
    band.hidden = !text; if (!text) return;
    const code = make('details', 'pb-tresor-code'); code.append(make('summary', null, '?'), make('span', null, t('code') + ': ' + (befund.problem || 'VAULT_FOLDER_UNAVAILABLE · ' + befund.fall)));
    band.replaceChildren(make('span', 'pb-tresor-satz', text), knopf(t('beheben'), beheben, 'primary'), code);
    if (!band.isConnected) (document.querySelector('main') || document.body).prepend(band);
  }
  // ---------- Ruhiger Hinweis: Ablage außerhalb des Tresors (Plan „Ein Arbeitsplatz, zwei Fragen“, Schritt 2) ----------
  function iKnopf(inhalt) {
    const k = make('button', 'pb-help-toggle pb-tresor-i'); k.type = 'button'; k.setAttribute('aria-expanded', 'false'); k.setAttribute('aria-label', 'ⓘ');
    k.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-10v.01"/></svg>';
    inhalt.hidden = true; k.onclick = () => { inhalt.hidden = !inhalt.hidden; k.setAttribute('aria-expanded', String(!inhalt.hidden)); };
    return k;
  }
  function zeichneHinweis() {
    band.classList.add('ruhig'); band.setAttribute('role', 'status');
    const mehr = make('p', 'pb-tresor-mehrtext', t('umzugMehr'));
    band.replaceChildren(make('span', 'pb-tresor-satz', t('baum')), knopf(t('umziehen'), umziehen, 'ghost'), iKnopf(mehr), mehr);
    band.hidden = false;
    if (!band.isConnected) (document.querySelector('main') || document.body).prepend(band);
  }
  async function umziehen() {
    const b = befund || await gegenprobe();
    const status = make('p', 'pb-tresor-status'); status.setAttribute('role', 'status');
    const mehr = make('p', 'pb-tresor-mehrtext', t('umzugMehr'));
    const kopf = make('div', 'pb-tresor-kopf'); kopf.append(make('h2', null, t('umzugFrage')), iKnopf(mehr));
    const reihe = make('div', 'btnrow');
    const d = make('dialog', 'live-dialog pb-tresor-dialog'); d.dataset.tresorUmzug = '';
    d.append(kopf, mehr, make('p', null, t('umzugText', { ziel: b.tresorPfad || 'Family_Projekt_de', alt: b.pfad || '?' })), status, reihe);
    document.body.append(d); d.addEventListener('close', () => d.remove(), { once: true }); d.showModal();
    let horcher = null;
    /* Klaus 04.12.2026 (Tablet: „ABLAGE_UMZUG_FREMD“): liegt im Tresor schon ein anderer Ordner „Private Brain“, sagt die App es in
       Worten und bietet „Umbenennen und umziehen“ an – der frühere Ordner heißt dann „Private Brain alt“; nie überschrieben, nie gelöscht. */
    const zeige = (k, an) => { k.hidden = !an; k.style.display = an ? '' : 'none'; };   // Knopf-CSS übergeht [hidden]
    const lauf = async (knopfJetzt, beiseite) => {
      knopfJetzt.disabled = true;
      try {
        horcher = await vault.addListener?.('ablageUmzug', (e) => { status.textContent = t('umzugLaeuft', { n: e?.fertig ?? 0, m: e?.gesamt ?? '?' }); });
        const r = await vault.ablageUmziehen({ ...optionen(), ...(beiseite ? { beiseite: true } : {}) });
        status.textContent = (r?.schon ? t('umzugSchon') : t('umzugFertig', { n: r?.dateien ?? 0, pfad: r?.pfad || '', alt: r?.alt || b.pfad || '' }))
          + (r?.beiseite ? t('umzugBeiseite', { name: r.beiseite }) : '');
        zeige(weiter, false);
        await window.PBVault?.refresh?.(); await window.PBTresorordner?.aktualisieren?.(true); await window.PBProVerbund?.render?.();
        await gegenprobe();
      } catch (e) {
        const code = String(e?.code || e?.message || '');
        knopfJetzt.disabled = false;
        if (code === 'ABLAGE_UMZUG_FREMD') { status.textContent = t('umzugFremd'); zeige(los, false); zeige(weiter, true); weiter.focus(); }
        else if (code === 'ABLAGE_UMZUG_BEISEITE') status.textContent = t('umzugBeiseiteNicht');
        else status.textContent = (window.PBOrdnerHinweis?.meldung?.(code) || String(e?.code || e?.message || e));
      } finally { try { await horcher?.remove?.(); } catch {} }
    };
    const los = knopf(t('umzugLos'), () => lauf(los, false), 'primary');
    const weiter = knopf(t('umzugBeiseiteLos'), () => lauf(weiter, true), 'primary'); zeige(weiter, false); weiter.dataset.tresorBeiseite = '';
    reihe.append(los, weiter, knopf(t('zu'), () => d.close()));
  }
  // ---------- Punkt 3: Reparatur in einem Zug ----------
  function dialog(titel, ...inhalt) {
    const d = make('dialog', 'live-dialog pb-tresor-dialog'); d.dataset.tresorHilfe = '';
    d.append(make('h2', null, titel), ...inhalt);
    document.body.append(d); d.addEventListener('close', () => d.remove(), { once: true }); d.showModal(); return d;
  }
  async function beheben() {
    const b = befund || await gegenprobe();
    const status = make('p', 'pb-tresor-status'); status.setAttribute('role', 'status');
    const tipp = make('p', 'pb-tresor-tipp', t('tipp'));
    const mehr = make('details', 'pb-tresor-mehr'); mehr.append(make('summary', null, '?'), make('p', null, t('mehr')));
    const reihe = make('div', 'btnrow');
    const d = dialog(t('titel'), make('p', null, satz(b) || t('inOrdnung')), status, tipp, mehr, reihe);
    const schliessen = knopf(t('zu'), () => d.close());
    if (b.fall === 'karte') { status.textContent = b.datentraeger ? t('karteinName', { name: b.datentraeger }) : t('kartein'); reihe.append(knopf(t('pruefen'), async () => { await gegenprobe(); d.close(); if (!befund.ok) beheben(); }, 'primary'), schliessen); return; }
    if (b.fall === 'erlaubnis') {
      status.textContent = t('zeigeErlaubnis', { pfad: b.pfad });
      reihe.append(knopf(t('weiter'), () => { d.close(); fuehren([{ thema: 'tresor', ziel: '#vault-openExisting', text: t('s1erlaubnis', { pfad: b.pfad }) }]); document.getElementById('vault-openExisting')?.click(); }, 'primary'), knopf(t('schritte'), () => { d.close(); fuehren(schritteFuer(b)); }), schliessen);
      return;
    }
    status.textContent = t('zeigeKarte');
    const los = knopf(t('weiter'), async () => {
      los.disabled = true;
      try {
        const r = await vault.tresorEinrichten({ ...optionen(), reparatur: true, volume: b.volume || '' });
        if (r?.abgebrochen) { los.disabled = false; return; }
        status.textContent = t('fertig') + (r?.hauptordner || r?.pfad || '');
        await window.PBTresorordner?.aktualisieren?.(true); await window.PBVault?.refresh?.(); await window.PBProVerbund?.render?.();
        await gegenprobe(); if (befund.ok) setTimeout(() => d.close(), 1200);
      } catch (e) { los.disabled = false; status.textContent = (window.PBOrdnerHinweis?.meldung?.(String(e?.code || e?.message || '')) || String(e?.message || e)); }
    }, 'primary');
    reihe.append(los, knopf(t('schritte'), () => { d.close(); fuehren(schritteFuer(b)); }), schliessen);
  }
  // ---------- Punkt 4: geführte Schritte ----------
  function schritteFuer(b) {
    const s = [];
    if (b.fall === 'erlaubnis') s.push({ thema: 'tresor', ziel: '#vault-openExisting', text: t('s1erlaubnis', { pfad: b.pfad }) });
    else if (b.fall !== 'ok') s.push({ thema: 'tresor', ziel: '#vault-choose', text: t('s1') });
    // Klaus 03.12.2026: nur wenn der gemeinsame Tresor selbst nicht erreichbar ist. Vorher führte die Hilfe auch bei
    // „zwei Ordner“ zu „Anderen Ordner wählen“ am verbundenen Tresor – dort wurde der Arbeitsordner gewählt, abgewiesen,
    // und Android verlor die Freigabe der Ablage (Java behebt das jetzt mit freigabeInGebrauch).
    if (b.tresor === false) s.push({ thema: 'tresor', ziel: () => [...document.querySelectorAll('#pro-verbund button')].find((x) => /Anderen Ordner|Other folder|Pro-Tresor verbinden/i.test(x.textContent)), text: t('s2') });
    return s;
  }
  let fuehrung = null;
  function fuehren(schritte, n = 0) {
    fuehrung?.ende();
    if (!schritte.length || n >= schritte.length) return;
    const s = schritte[n];
    window.PBWorkspace?.navigate?.('settings'); window.PBEinstellungen?.oeffne?.(s.thema);
    requestAnimationFrame(() => {
      const ziel = typeof s.ziel === 'function' ? s.ziel() : document.querySelector(s.ziel);
      if (!ziel) return;
      ziel.classList.add('pb-tresor-leucht'); try { ziel.scrollIntoView({ block: 'center' }); } catch {}
      const blase = make('div', 'pb-tresor-blase'); blase.setAttribute('role', 'status');
      blase.append(make('small', null, t('schritt', { n: n + 1, m: schritte.length })), make('p', null, s.text), knopf(t('ende'), () => fuehrung?.ende()));
      // Klaus 03.12.2026: die Blase stand mitten in der Knopfreihe, die Reihe wuchs auf ihre Höhe und zog jeden Knopf
      // darin mit („Riesencontainer“). Jetzt steht sie unter der ganzen Reihe, mit Spitze zum leuchtenden Knopf.
      let anker = ziel;
      while (anker.parentElement && /flex|grid/.test(getComputedStyle(anker.parentElement).display) && !anker.parentElement.matches('section,form,dialog,#panel-settings')) anker = anker.parentElement;
      anker.after(blase);
      try { const links = ziel.getBoundingClientRect().left - blase.getBoundingClientRect().left + Math.min(ziel.offsetWidth / 2, 40); blase.style.setProperty('--spitze', Math.max(12, Math.round(links)) + 'px'); } catch {}
      const weiter = () => { fuehrung?.ende(); setTimeout(() => fuehren(schritte, n + 1), 400); };
      ziel.addEventListener('click', weiter, { once: true });
      fuehrung = { ende() { ziel.classList.remove('pb-tresor-leucht'); ziel.removeEventListener('click', weiter); blase.remove(); fuehrung = null; } };
    });
  }
  // ---------- Punkt 5: Knopf „Tresor-Hilfe“ mit Zustand, „Wo liegt was?“ und Landkarte ----------
  function zeile(name, ok, text) { const z = make('div', 'pb-tresor-zeile' + (ok === false ? ' rot' : ok === null ? ' grau' : '')); z.append(make('span', 'pb-tresor-punkt'), make('b', null, name), make('span', null, text)); return z; }
  async function hilfeZeigen() {
    const b = await gegenprobe();
    const liste = make('div', 'pb-tresor-liste');
    liste.append(
      zeile(t('ablage'), ['ok', 'nicht-eingerichtet'].includes(b.fall) ? true : false, b.fall === 'ok' ? (b.pfad || t('inOrdnung')) : b.fall === 'nicht-eingerichtet' ? '—' : t('fehlt') + (b.pfad ? ': ' + b.pfad : '')),
      zeile(t('gemeinsam'), b.tresor, b.tresor === null ? t('ohneTresor') : b.tresor ? (b.tresorPfad || t('inOrdnung')) : t('fehlt')),
      zeile(t('einBaum'), b.einBaum === false ? null : b.einBaum, b.einBaum === null ? '—' : b.einBaum ? t('inOrdnung') : t('aussen')));
    const reihe = make('div', 'btnrow');
    const d = dialog(t('titel'), liste, reihe);
    if (!b.ok) reihe.append(knopf(t('beheben'), () => { d.close(); beheben(); }, 'primary'));
    else if (b.umziehen) reihe.append(knopf(t('umziehen'), () => { d.close(); umziehen(); }, 'primary'));
    if (document.getElementById('woLiegtWasKnopf')) reihe.append(knopf(t('wo'), () => { d.close(); document.getElementById('woLiegtWasKnopf').click(); }));
    if (window.PBVerbundKarte?.zeigen) reihe.append(knopf(t('karteVerbund'), () => { d.close(); window.PBVerbundKarte.zeigen(); }));
    reihe.append(knopf(t('zu'), () => d.close()));
  }
  function knopfEinsetzen() {
    const alt = document.getElementById('woLiegtWasKnopf');
    if (!alt || document.getElementById('pbTresorHilfeKnopf')) return hilfeFarbe();
    const b = knopf(t('hilfe'), hilfeZeigen, 'primary'); b.id = 'pbTresorHilfeKnopf';
    alt.before(b); alt.classList.add('pb-tresor-alt'); hilfeFarbe();
  }
  // Generalprüfung 16.11.2026: ist der Speicherort nur gesperrt und sonst alles in Ordnung, ist „Entsperren“ der eine blaue Hauptknopf.
  function hilfeFarbe() {
    const b = document.getElementById('pbTresorHilfeKnopf'), unlock = document.getElementById('vault-unlock');
    if (!b) return;
    const cls = unlock && !unlock.hidden && (!befund || befund.ok) ? 'ghost' : 'primary';
    if (b.className !== cls) b.className = cls;
  }
  new MutationObserver(() => knopfEinsetzen()).observe(document.body, { childList: true, subtree: true });
  knopfEinsetzen();
  // Wann geprüft wird: Start, Zurückholen der App, Öffnen der Einstellungen, einmal am Tag.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - zuletzt > 60000) void gegenprobe(); });
  const einstellungen = document.getElementById('panel-settings');
  if (einstellungen) new MutationObserver(() => { if (einstellungen.classList.contains('on') && Date.now() - zuletzt > 10000) void gegenprobe(); }).observe(einstellungen, { attributes: true, attributeFilter: ['class'] });
  setInterval(() => { if (Date.now() - zuletzt > 864e5) void gegenprobe(); }, 36e5);
  setTimeout(() => void gegenprobe(), 1500);
  window.PBTresorHilfe = { gegenprobe, beheben, umziehen, hilfeZeigen, fuehren, get befund() { return befund; } };
})();
