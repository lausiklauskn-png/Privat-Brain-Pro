/* Erste Schritte, Backup an einen gewählten Ordner und Auto-Backup („Zweiter Ort“) – Klaus 03.12.2026: „Baue diesen genauso nach …
   die Leisten oben mit dem Abhaken als erste Schritte, dass ich den Tresor öffne, dann das Backup prüfe, ob ich ein Backup gemacht habe,
   und das Auto-Backup, ob das funktioniert.“ Vorbild Familienakte (lib/einrichten.ts, lib/sicherung-krypto.ts, lib/zweiter-ort.ts);
   diese drei liegen byte-gleich unter assets/sicherungskern/ (Pin, tools/sicherungskern-nachziehen.mjs) – hier steht nur der Anschluss.

   Sicherung = ein Ordner „PrivateBrainPro_Vollsicherung_<Zeit>_verschluesselt“ im gewählten Ziel:
     Vollsicherung_Verschluesselt.json   Kopf (Format der Familienakte: Datenschlüssel mit Passwort UND Notfallschlüssel eingepackt)
     00000.fav                           Inhaltsverzeichnis (verschlüsselt)
     00001.fav                           Katalog mit gemerkten Suchen und Pro-Übergaben (verschlüsselt)
     00002.fav …                         Originale und Mail-Anhänge aus dem Speicherort (verschlüsselt, Stücke zu 4 MiB)
     Zweiter_Ort.json                    nur beim Auto-Backup: Kennung dieser Einrichtung (nur solche Ordner räumt die App auf)
   Der Kopf wird zuletzt geschrieben; ohne ihn gilt ein Ordner als unvollständig. Erst schreiben, dann prüfen, dann alte löschen. */
(() => {
  'use strict';
  const api = window.Capacitor?.Plugins?.ProSicherung;
  if (typeof api?.zustand !== 'function') return;
  const files = window.Capacitor?.Plugins?.ProFiles;
  const MERK = 'pb_sicherung_v1', EINR = 'pb_einrichten_v1', NEIN = 'pb_backup_nein', NEU = 'pb-einrichten-neu';
  const NAME = 'PrivateBrainPro_Vollsicherung_', KOPF = 'Vollsicherung_Verschluesselt.json', MARKE = 'Zweiter_Ort.json';
  const TEIL = 1024 * 1024;

  /* ---------- Wörter (DE, EN; RU und PL zeigen Englisch wie der Sprach-Kern) ---------- */
  const W = {
    leiste: ['Erste Schritte', 'First steps'],
    tresor: ['Tresor', 'Vault'], tresorZu: ['Tresor entsperren', 'Unlock vault'], backup: ['Backup', 'Backup'],
    sprache: ['Spracherkennung', 'Speech recognition'], ki: ['KI-Schlüssel', 'AI key'], auto: ['Auto-Backup', 'Auto backup'],
    bereit: ['✓ Alles bereit', '✓ All set'],
    langDruck: ['Lange drücken: „nicht nötig“ (grau) oder wieder rot', 'Long press: “not needed” (grey) or red again'],
    autoFehlt: ['Laufwerk nicht angeschlossen – das Auto-Backup sichert, sobald es wieder steckt.', 'Drive not connected – auto backup runs once it is plugged in again.'],
    angehalten: ['Angehalten. Das Backup ist nicht vollständig; bitte noch einmal starten.', 'Stopped. The backup is not complete; please start it again.'],
    angehaltenLesen: ['Angehalten. Was schon eingelesen war, ist da; noch einmal einlesen macht weiter.', 'Stopped. What was already restored is there; restore again to continue.'],
    titel: ['Backup des Tresors', 'Vault backup'],
    hilfe: ['Eine verschlüsselte Vollsicherung (Katalog, Originale, Mail-Anhänge aus dem Speicherort). Du wählst nur den Speicher, zum Beispiel die externe SSD; die App legt darin den Ordner „Private-Brain-Pro-Backup“ an. Nimm einen anderen Datenträger als den, auf dem du arbeitest – nur dann schützt das Backup vor Verlust. Öffnen lässt es sich mit deinem Passwort oder mit dem Notfallschlüssel vom Notfallblatt; „Backup einlesen“ ergänzt nur, doppelt wird nichts.',
      'An encrypted full backup (catalog, originals, mail attachments from the storage location). You only choose the storage, for example an external SSD; the app creates the folder “Private-Brain-Pro-Backup” there. Use a different drive than the one you work on – only then does the backup protect against loss. It opens with your password or with the emergency key from the emergency sheet; “Restore backup” only adds, nothing is duplicated.'],
    keinBackup: ['Noch kein Backup.', 'No backup yet.'], letztes: ['Letztes Backup: ', 'Last backup: '],
    schluesselDa: ['Passwort und Notfallblatt sind eingerichtet.', 'Password and emergency sheet are set up.'],
    schluesselFehlt: ['Noch kein Sicherungs-Passwort. Es wird beim ersten Backup festgelegt.', 'No backup password yet. It is set with the first backup.'],
    schluesselNeu: ['Neues Passwort und Notfallblatt', 'New password and emergency sheet'],
    ordnerWaehlen: ['Speicher fürs Backup wählen', 'Choose storage for backup'], ordnerAnders: ['Anderen Speicher wählen', 'Choose other storage'],
    gleicherTraeger: ['Das Backup liegt auf demselben Datenträger wie dein Arbeitsplatz. Nimm besser einen anderen (SSD, Festplatte, andere Karte).', 'The backup is on the same drive as your workplace. Better use a different one (SSD, hard disk, other card).'],
    imTresor: ['Das ist dein Arbeitsplatz (Pro-Tresor). Bitte einen anderen Speicher wählen, am besten einen anderen Datenträger.', 'That is your workplace (Pro vault). Please choose other storage, ideally a different drive.'],
    backupJetzt: ['Backup jetzt', 'Back up now'], einlesen: ['Backup einlesen', 'Restore backup'],
    autoTitel: ['Auto-Backup (zweiter Ort)', 'Auto backup (second place)'],
    autoHilfe: ['Höchstens einmal am Tag und nur nach einer Änderung sichert die App von selbst an diesen Ort. Dort bleibt nur das neueste Auto-Backup; ältere eigene werden erst nach dem geprüften neuen entfernt. Fremde Ordner und Dateien bleibt unberührt. Steckt das Laufwerk nicht, wird still übersprungen.',
      'At most once a day and only after a change, the app backs up to this place by itself. Only the newest auto backup stays there; older own ones are removed only after the new one is checked. Other folders and files stay untouched. If the drive is not plugged in, it is skipped quietly.'],
    autoWaehlen: ['Speicher fürs Auto-Backup wählen', 'Choose storage for auto backup'], autoJetzt: ['Jetzt sichern', 'Back up now'],
    autoAus: ['Auto-Backup ausschalten', 'Turn off auto backup'], autoKein: ['Auto-Backup ist aus.', 'Auto backup is off.'],
    zeigen: ['„Erste Schritte“ wieder zeigen', 'Show “First steps” again'],
    pwTitel: ['Passwort für die Sicherung', 'Password for the backup'],
    pwHilfe: ['Mindestens 10 Zeichen. Das Passwort wird nirgends gespeichert. Danach zeigt die App das Notfallblatt.', 'At least 10 characters. The password is stored nowhere. Then the app shows the emergency sheet.'],
    pw1: ['Passwort', 'Password'], pw2: ['Passwort wiederholen', 'Repeat password'], ungleich: ['Die beiden Passwörter sind nicht gleich.', 'The two passwords differ.'],
    weiter: ['Weiter', 'Continue'], abbrechen: ['Abbrechen', 'Cancel'], fertig: ['Fertig', 'Done'],
    nbTitel: ['Notfallblatt', 'Emergency sheet'],
    nbHilfe: ['Der Notfallschlüssel öffnet jede Sicherung auch ohne Passwort. Bitte ausdrucken oder abschreiben und zu den wichtigen Papieren legen – nicht auf dieselbe Festplatte wie die Sicherung.',
      'The emergency key opens every backup even without the password. Please print or copy it and keep it with your important papers – not on the same drive as the backup.'],
    kopieren: ['Kopieren', 'Copy'], kopiert: ['Kopiert.', 'Copied.'], teilen: ['Als Textdatei teilen', 'Share as text file'],
    notiert: ['Ich habe den Notfallschlüssel sicher notiert.', 'I have written down the emergency key safely.'],
    oeffnenTitel: ['Sicherung öffnen', 'Open backup'],
    oeffnenHilfe: ['Passwort der Sicherung – oder bei „Passwort vergessen?“ den Notfallschlüssel vom Notfallblatt.', 'Backup password – or under “Forgot password?” the emergency key from the emergency sheet.'],
    vergessen: ['Passwort vergessen? Notfallschlüssel eingeben', 'Forgot password? Enter emergency key'], notfall: ['Notfallschlüssel', 'Emergency key'],
    laeuft: ['Backup wird geschrieben …', 'Writing backup …'], prueft: ['Backup wird geprüft …', 'Checking backup …'], liest: ['Backup wird eingelesen …', 'Restoring backup …'],
    gelungen: ['Backup geschrieben und geprüft: ', 'Backup written and checked: '],
    eingelesen: ['Eingelesen: ', 'Restored: '], eintraege: [' Einträge ergänzt, ', ' entries added, '], originale: [' Originale zurückgelegt', ' originals restored'],
    anhaengeZurueck: [', %d Mail-Anhänge zurückgelegt', ', %d mail attachments restored'],
    kalenderZurueck: [', %d Kalendereinträge', ', %d calendar entries'],
    anhaengeNicht: ['. %d Mail-Anhänge konnten nicht zurückgelegt werden (Tresor entsperrt? Sonst beim Anbieter neu laden).', '. %d mail attachments could not be put back (vault unlocked? Otherwise reload them from the provider).'],
    keineSicherung: ['In diesem Ordner liegt keine Sicherung von Private Brain Pro. Bitte den Ordner „PrivateBrainPro_Vollsicherung_…“ selbst wählen.', 'This folder holds no Private Brain Pro backup. Please choose the folder “PrivateBrainPro_Vollsicherung_…” itself.'],
    falsch: ['Passwort oder Notfallschlüssel passt nicht.', 'Password or emergency key does not match.'],
    nichtErreichbar: ['Ordner nicht erreichbar. Ist das Laufwerk angeschlossen?', 'Folder not reachable. Is the drive connected?'],
    keinZiel: ['Erst einen Ordner wählen.', 'Choose a folder first.'], tresorZuText: ['Erst den Tresor entsperren – sonst fehlen die Mail-Anhänge im Backup.', 'Unlock the vault first – otherwise mail attachments are missing from the backup.'],
    fehler: ['Backup nicht gelungen: ', 'Backup failed: '], leer: ['Noch nichts zu sichern.', 'Nothing to back up yet.'],
    heute: ['heute', 'today'], gestern: ['gestern', 'yesterday'], vorTagen: ['vor %d Tagen', '%d days ago'],
  };
  const de = () => String(document.documentElement.lang || 'de').startsWith('de');
  const t = (k) => W[k][de() ? 0 : 1];
  const lies = (k, s = localStorage) => { try { return JSON.parse(s.getItem(k) || 'null'); } catch { return null; } };
  const schreib = (k, v, s = localStorage) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* gilt bis zum Neuladen */ } };
  const merk = () => lies(MERK) || {};
  const merkAendern = (f) => { const m = merk(); f(m); schreib(MERK, m); melden(); };
  const melden = () => { try { window.dispatchEvent(new Event(NEU)); } catch { /* ohne Ereignis zeichnet das Intervall */ } };
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const knopf = (text, cls, fn) => { const b = make('button', text, cls || 'ghost'); b.type = 'button'; b.onclick = fn; return b; };
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
  const unb64 = (s) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const katalog = () => { try { return typeof CATALOG !== 'undefined' && Array.isArray(CATALOG) ? CATALOG : []; } catch { return []; } }; // eslint-disable-line no-undef

  let K = null;
  const kern = async () => K || (K = await Promise.all(['sicherung-krypto', 'zweiter-ort', 'einrichten'].map((n) => import(new URL('assets/sicherungskern/' + n + '.js', document.baseURI).href)))
    .then(([kr, zo, ei]) => ({ kr, zo, ei })));
  let version = '';
  const appVersion = async () => { if (!version) try { version = (await window.Capacitor.Plugins.ProDevice.getInfo()).versionName || ''; } catch { version = ''; } return version || 'unbekannt'; };
  const fehlerText = (e) => { const c = String(e?.code || e?.message || e); return /ANGEHALTEN/.test(c) ? t('angehalten') : /PASSWORT_FALSCH/.test(c) ? t('falsch') : /NICHT_ERREICHBAR/.test(c) ? t('nichtErreichbar') : /KEIN_ZIEL/.test(c) ? t('keinZiel') : /IM_TRESOR/.test(c) ? t('imTresor') : c; };
  const wann = (iso) => { const tage = Math.floor((Date.now() - Date.parse(iso)) / 864e5); return tage <= 0 ? t('heute') : tage === 1 ? t('gestern') : t('vorTagen').replace('%d', tage); };

  /* ---------- „seit dem Backup geändert“: jede Katalogänderung merkt die Zeit ---------- */
  let geaendertGemerkt = 0;
  const geaendert = () => { const jetzt = Date.now(); if (jetzt - geaendertGemerkt < 5000) return; geaendertGemerkt = jetzt; merkAendern((m) => { m.geaendert = new Date(jetzt).toISOString(); }); planen(); };
  for (const name of ['idbPut', 'idbDelete', 'idbClear']) {
    const original = window[name];
    if (typeof original !== 'function') continue;
    window[name] = function (store, ...rest) { const r = original.call(this, store, ...rest); if (store === 'catalog' || store === 'proUebergaben') Promise.resolve(r).then(geaendert, () => {}); return r; };
  }
  addEventListener('pb:kalender-geaendert', geaendert);   // Kalender (assets/kalender.js) zählt wie eine Katalogänderung

  /* ---------- Dialoge ---------- */
  function dialog(titel, hilfe, inhalt, knoepfe) {
    return new Promise((resolve) => {
      const d = make('dialog', null, 'pb-sicherung-dialog'); d.setAttribute('aria-label', titel);
      const form = make('form'); form.method = 'dialog';
      form.append(make('h3', titel), make('p', hilfe, 'hint'), ...inhalt);
      const reihe = make('div', null, 'btnrow');
      for (const [text, wert, cls] of knoepfe) { const b = make('button', text, cls || 'ghost'); b.value = wert; b.type = wert === 'ok' ? 'submit' : 'button'; if (wert !== 'ok') b.onclick = () => d.close(wert); reihe.append(b); }
      form.append(reihe); d.append(form); document.body.append(d);
      form.addEventListener('submit', (e) => { e.preventDefault(); const pruef = d.pruef?.(); if (pruef) { d.querySelector('.pb-sicherung-fehler').textContent = pruef; return; } d.close('ok'); });
      d.addEventListener('close', () => { const w = d.returnValue; const werte = [...d.querySelectorAll('input')].map((i) => i.type === 'checkbox' ? i.checked : i.value); d.remove(); resolve(w === 'ok' ? werte : null); }, { once: true });
      d.showModal(); d.querySelector('input')?.focus();
    });
  }
  const feld = (label, typ = 'password') => { const l = make('label', null, 'pb-sicherung-feld'); const i = make('input'); i.type = typ; i.autocomplete = 'new-password'; l.append(make('span', label), i); return l; };
  const fehlerZeile = () => { const p = make('p', '', 'pb-sicherung-fehler'); p.setAttribute('role', 'alert'); return p; };

  async function notfallblattZeigen(notfall, ordner) {
    const { kr } = await kern();
    const text = kr.notfallblattText({ notfall, createdAt: new Date().toISOString(), ordner, appVersion: await appVersion() })
      .replace('FAMILIENAKTE – NOTFALLBLATT', 'PRIVATE BRAIN PRO – NOTFALLBLATT')
      .replace(/Familienakte installieren[^\n]*\n[^\n]*/, 'Private Brain Pro installieren (Android oder Windows), Einstellungen › Tresor & Ablage › „Backup einlesen“,\nden Sicherungsordner wählen, bei „Passwort vergessen?“ den Notfallschlüssel eintippen. 0 und O, 1, I und L werden gleich gelesen.');
    const schluessel = make('pre', notfall, 'pb-sicherung-notfall');
    const ok = make('p', '', 'hint');
    const kopie = knopf(t('kopieren'), 'ghost', async () => { try { await navigator.clipboard.writeText(text); ok.textContent = t('kopiert'); } catch { ok.textContent = ''; } });
    const teile = knopf(t('teilen'), 'ghost', async () => {
      const datei = new File([text], 'Private-Brain-Pro_Notfallblatt.txt', { type: 'text/plain' });
      try { if (navigator.canShare?.({ files: [datei] })) await navigator.share({ files: [datei], title: t('nbTitel') }); else { await navigator.clipboard.writeText(text); ok.textContent = t('kopiert'); } } catch { /* abgebrochen */ }
    });
    const haken = make('label', null, 'pb-sicherung-haken'); const box = make('input'); box.type = 'checkbox'; haken.append(box, make('span', t('notiert')));
    const zeile = make('div', null, 'btnrow'); zeile.append(kopie, teile);
    const fz = fehlerZeile();
    const p = dialog(t('nbTitel'), t('nbHilfe'), [schluessel, zeile, ok, haken, fz], [[t('fertig'), 'ok', 'primary']]);
    const d = document.querySelector('dialog.pb-sicherung-dialog:last-of-type');
    if (d) { d.pruef = () => box.checked ? '' : t('notiert'); d.addEventListener('cancel', (e) => { if (!box.checked) e.preventDefault(); }); }
    await p;
  }

  /** Passwort festlegen → Datenschlüssel mit Passwort und Notfallschlüssel eingepackt; Kopf und Schlüssel bleiben im App-Speicher. */
  async function schluesselEinrichten() {
    const { kr } = await kern();
    const a = feld(t('pw1')), b = feld(t('pw2')), fz = fehlerZeile();
    const p = dialog(t('pwTitel'), t('pwHilfe'), [a, b, fz], [[t('abbrechen'), 'nein'], [t('weiter'), 'ok', 'primary']]);
    const d = document.querySelector('dialog.pb-sicherung-dialog:last-of-type');
    if (d) d.pruef = () => { const x = a.querySelector('input').value, y = b.querySelector('input').value; return kr.passwortPruefen(x) || (x !== y ? t('ungleich') : ''); };
    const werte = await p; if (!werte) return false;
    const tresor = await kr.tresorAnlegen(werte[0], { appVersion: await appVersion(), createdAt: new Date().toISOString() });
    tresor.kopf.hinweis = 'Verschlüsselte Sicherung von Private Brain Pro. Zum Öffnen braucht es Private Brain Pro und das Passwort oder den Notfallschlüssel vom Notfallblatt. Ohne beides sind die Daten nicht lesbar.';
    const roh = await kr.schluesselExportieren(await kr.tresorOeffnen(tresor.kopf, { passwort: werte[0] }, true));
    merkAendern((m) => { m.kopf = tresor.kopf; m.schluessel = roh; m.kennung = m.kennung || crypto.randomUUID(); });
    await notfallblattZeigen(tresor.notfall, '');
    return true;
  }

  /* ---------- Schreiben ---------- */
  /** Wie ein Blob (size, slice().arrayBuffer()), liest aber erst beim Verschlüsseln stückweise von der Brücke. */
  const quelle = (size, lesen, schritt) => ({
    size,
    slice(a, b) { return { arrayBuffer: async () => { const ende = Math.min(b, size), out = new Uint8Array(Math.max(0, ende - a)); let at = 0;
      while (a + at < ende) { const s = await lesen(a + at, ende - a - at); if (!s.length) throw new Error('SICHERUNG_KURZ'); const n = Math.min(s.length, ende - a - at); out.set(s.subarray(0, n), at); at += n; if (schritt && s.length < schritt && a + at < ende) throw new Error('SICHERUNG_KURZ'); }
      return out.buffer; } }; },
  });
  async function dateiSchreiben(rolle, pfad, datenSchluessel, q, kr) {
    const { ticket } = await api.beginn({ rolle, pfad });
    let puffer = [], laenge = 0, gesamt = 0;
    const weg = async () => { if (!laenge) return; const u = new Uint8Array(laenge); let at = 0; for (const p of puffer) { u.set(p, at); at += p.length; } puffer = []; laenge = 0;
      for (let i = 0; i < u.length; i += TEIL) await api.teil({ ticket, data: b64(u.subarray(i, i + TEIL)) }); };
    try {
      await kr.dateiVerschluesseln(datenSchluessel, q, async (teil) => { puffer.push(teil); laenge += teil.length; gesamt += teil.length; if (laenge >= TEIL) await weg(); });
      await weg();
      const { bytes } = await api.ende({ ticket });
      if (Number(bytes) !== gesamt) throw new Error('SICHERUNG_KURZ');
      return gesamt;
    } catch (e) { await api.abbruch({ ticket }).catch(() => {}); throw e; }
  }
  const textQuelle = (text) => new Blob([new TextEncoder().encode(text)]);
  async function rohSchreiben(rolle, pfad, text) {
    const { ticket } = await api.beginn({ rolle, pfad });
    try { await api.teil({ ticket, data: b64(new TextEncoder().encode(text)) }); await api.ende({ ticket }); } catch (e) { await api.abbruch({ ticket }).catch(() => {}); throw e; }
  }
  const nameJetzt = (iso) => NAME + iso.replace(/[:.]/g, '-').replace(/-\d{3}Z$/, 'Z') + '_verschluesselt';
  const zurueckLesen = (rolle, pfad, size) => quelle(size, async (offset, rest) => unb64((await api.lesen({ rolle, pfad, offset, laenge: Math.max(1, Math.min(4 * 1024 * 1024 + 64, rest)) })).data));

  /** Sichern und Einlesen laufen bei dunklem Bildschirm und hinter anderen Apps weiter (Mitteilung mit Stand und „Anhalten“). */
  const imHintergrund = async (art, wort) => { try { return await window.ProHintergrund?.beginnen({ art, titel: t(wort) }) || null; } catch { return null; } };
  let laeuft = null;
  /** Ein Backup nach `rolle` ("backup" = Knopf, "zweit" = Auto-Backup). Liefert { ok, ordner, grund, nichtErreichbar }. */
  function sichern(rolle, auto = false) { if (laeuft) return laeuft; laeuft = sichernLauf(rolle, auto).finally(() => { laeuft = null; melden(); }); return laeuft; }
  async function sichernLauf(rolle, auto) {
    const { kr, zo } = await kern();
    if (!katalog().length && !(await Promise.resolve(window.PBKalender?.anzahl?.()).catch(() => 0))) return { ok: false, grund: t('leer') };
    let m = merk();
    if (!m.kopf || !m.schluessel) { if (auto || !(await schluesselEinrichten())) return { ok: false, grund: t('schluesselFehlt') }; m = merk(); }
    const ziel = (await api.zustand())[rolle];
    if (!ziel?.gewaehlt) return { ok: false, grund: t('keinZiel') };
    if (!ziel.erreichbar) return { ok: false, grund: t('nichtErreichbar'), nichtErreichbar: true };
    const vault = window.PBVault;
    const fortschritt = window.PBActivity?.start({ label: () => t('laeuft'), percent: 0 }), hg = await imHintergrund('sichern', 'laeuft');
    const erstellt = new Date().toISOString();
    let ordner = nameJetzt(erstellt);
    try {
      const daten = await kr.schluesselImportieren(m.schluessel);
      for (let n = 2; ; n++) { try { await api.ordner({ rolle, name: ordner }); break; } catch (e) { if (!/SICHERUNG_DA/.test(String(e?.code || e?.message)) || n > 20) throw e; ordner = nameJetzt(erstellt) + '_' + n; } }
      if (auto) {
        const marke = zo.markeBauen({ kennung: m.kennung, ziel: 'zweit', erstellt, appVersion: await appVersion(), verschluesselt: true });
        marke.hinweis = 'Selbsttätige Sicherung von Private Brain Pro. Die App räumt hier nur ihre eigenen älteren Sicherungen auf (gleiche Kennung).';
        await rohSchreiben(rolle, ordner + '/' + MARKE, JSON.stringify(marke, null, 2));
      }
      // Was hinein kommt
      const liste = [];
      const snap = vault?.snapshot ? await vault.snapshot() : JSON.stringify({ app: 'private-brain-pro', v: 1, created: Date.now(), catalog: katalog().map(({ evec, ...r }) => r) });
      liste.push({ art: 'katalog', q: textQuelle(snap), size: snap.length });
      // Kalender (Termine, Fristen, Erinnerungen, Tagebuch, Notizen; Speicher der Familienakte im Kalender-Rahmen, assets/kalender.js)
      // als eigene Datei der Sicherung. Ist der Kalender nicht erreichbar, geht die Sicherung ohne ihn weiter und sagt es in der Konsole.
      if (window.PBKalender?.anzahl) try { if (await window.PBKalender.anzahl()) { const kal = await window.PBKalender.snapshot(); liste.push({ art: 'kalender', q: textQuelle(kal), size: new TextEncoder().encode(kal).length }); } }
      catch (e) { console.warn('Kalender nicht in der Sicherung:', e?.message || e); }
      if (files?.listOriginals) for (const hash of (await files.listOriginals()).items || []) {
        const info = await files.originalInfo({ hash }).catch(() => null); if (!info || info.missing) continue;
        liste.push({ art: 'original', hash, name: info.name, type: info.type || '', size: Number(info.size),
          q: quelle(Number(info.size), async (offset) => unb64((await files.readOriginal({ hash, offset })).data), 256 * 1024) });
      }
      if (vault?.anhaenge) for (const a of await vault.anhaenge().catch(() => [])) {
        if (!a.id || !Number.isFinite(Number(a.size))) continue;
        // Mail und Teil, Absender, Betreff, Datum: damit „Backup einlesen“ den Anhang wieder seiner Mail zuordnet (feste Kennung = SHA-256).
        const zu = {}; for (const k of ['mail', 'part', 'account', 'from', 'subject', 'date']) if (a[k] != null && a[k] !== '') zu[k] = a[k];
        liste.push({ art: 'anhang', id: a.id, name: a.name, type: a.type || '', size: Number(a.size), sha256: a.sha256 || '', ...zu, q: quelle(Number(a.size), (offset) => vault.anhangTeil(a.id, offset), 256 * 1024) });
      }
      const gesamt = liste.reduce((n, x) => n + x.size, 0) || 1; let fertig = 0;
      const inhalt = []; const groessen = {};
      for (const [i, x] of liste.entries()) {
        const datei = kr.geheimerName(i + 1);
        groessen[datei] = await dateiSchreiben(rolle, ordner + '/' + datei, daten, x.q, kr);
        const { q, ...angaben } = x; inhalt.push({ datei, ...angaben });
        fertig += x.size; fortschritt?.update({ percent: Math.round(fertig / gesamt * 100) }); hg?.stand(i + 1 + ' / ' + liste.length, i + 1, liste.length);
        if (hg?.signal.aborted) throw new Error('SICHERUNG_ANGEHALTEN'); // ohne Kopfdatei gilt sie nie als fertig
      }
      const verzeichnis = JSON.stringify({ app: 'private-brain-pro', format: 'private-brain-pro-vollsicherung', v: 1, createdAt: erstellt, appVersion: await appVersion(), dateien: inhalt });
      groessen['00000.fav'] = await dateiSchreiben(rolle, ordner + '/00000.fav', daten, textQuelle(verzeichnis), kr);
      const kopf = { ...m.kopf, createdAt: erstellt, appVersion: await appVersion(), dateien: inhalt.length + 1 };
      // Prüfen, bevor der Kopf die Sicherung „fertig“ macht: Größen aller Dateien, Verzeichnis und Katalog ganz entschlüsselt.
      fortschritt?.update({ label: () => t('prueft') });
      for (const [datei, g] of Object.entries(groessen)) if (Number((await api.groesse({ rolle, pfad: ordner + '/' + datei })).groesse) !== g) throw new Error('SICHERUNG_KURZ');
      const lesen = async (datei) => kr.textEntschluesseln(daten, zurueckLesen(rolle, ordner + '/' + datei, groessen[datei]));
      if (await lesen('00000.fav') !== verzeichnis || await lesen('00001.fav') !== snap) throw new Error('SICHERUNG_PRUEFUNG');
      await rohSchreiben(rolle, ordner + '/' + KOPF, JSON.stringify(kopf, null, 2));
      // Erst jetzt: eigene ältere Auto-Backups an diesem Ort entfernen (am zweiten Ort bleibt eines).
      let entfernt = 0;
      if (auto) {
        const vorhanden = ((await api.liste({ rolle })).ordner || []).map((o) => ({ name: o.name.replace(NAME, 'Familienakte_Vollsicherung_'), marke: o.marke ? zo.markeLesen(o.marke) : null }));
        for (const alt of zo.aufraeumen(vorhanden, m.kennung, ordner.replace(NAME, 'Familienakte_Vollsicherung_'), zo.BEHALTEN.zweit)) {
          try { await api.entfernen({ rolle, ordner: alt.replace('Familienakte_Vollsicherung_', NAME), kennung: m.kennung }); entfernt++; } catch { /* bleibt stehen; nächstes Mal wieder */ }
        }
      }
      return { ok: true, ordner, entfernt, dateien: inhalt.length };
    } catch (e) {
      return { ok: false, ordner, grund: fehlerText(e), nichtErreichbar: /NICHT_ERREICHBAR/.test(String(e?.code || e?.message)) };
    } finally { fortschritt?.finish(); hg?.ende(); }
  }
  async function fingerabdruck() { const { zo } = await kern(); const m = merk(); return zo.fingerabdruck({ updatedAt: m.geaendert || '', documentCount: katalog().length }); }
  async function ergebnisMerken(rolle, r) {
    const eintrag = { zeit: new Date().toISOString(), ordner: r.ordner || '', ok: !!r.ok, grund: r.grund || '', fingerabdruck: await fingerabdruck() };
    merkAendern((m) => { m[rolle] = m[rolle] || {}; m[rolle].letzte = eintrag; if (r.ok) m[rolle].gelungen = eintrag; m[rolle].nichtErreichbar = !!r.nichtErreichbar; });
  }

  /* ---------- Auto-Backup: höchstens einmal am Tag, nur nach Änderung, nur wenn der Ort erreichbar ist ---------- */
  let planTimer = 0;
  function planen(ms = 120000) { clearTimeout(planTimer); planTimer = setTimeout(() => void autoPruefen(), ms); }
  async function autoPruefen() {
    try {
      const m = merk(); if (!m.kopf || !m.schluessel || laeuft) return;
      const z = await api.zustand(); if (!z.zweit?.gewaehlt) return;
      if (!z.zweit.erreichbar) { if (!m.zweit?.nichtErreichbar) merkAendern((x) => { x.zweit = x.zweit || {}; x.zweit.nichtErreichbar = true; }); return; }
      const { zo } = await kern();
      const faellig = zo.jetztFaellig({ letzte: m.zweit?.nichtErreichbar ? null : m.zweit?.letzte || null, letzteGelungen: m.zweit?.gelungen || null, fingerabdruck: await fingerabdruck(), hatDaten: katalog().length > 0, jetzt: Date.now() });
      if (m.zweit?.nichtErreichbar) merkAendern((x) => { x.zweit.nichtErreichbar = false; });
      if (!faellig) return;
      await ergebnisMerken('zweit', await sichern('zweit', true));
    } catch { /* still: nächster Anlass */ }
  }
  setTimeout(() => void autoPruefen(), 20000);
  setInterval(() => void autoPruefen(), 60 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') planen(15000); });

  /* ---------- Einlesen ---------- */
  /** Einen Mail-Anhang aus der Sicherung zurück in den Speicherort legen. true = zurückgelegt oder schon da; false = ging nicht. */
  async function anhangZurueck(x, entschluesseln) {
    const pv = window.Capacitor?.Plugins?.ProVault;
    if (typeof pv?.anhangZurueckBeginn !== 'function' || !/^[a-f0-9]{64}$/i.test(String(x.sha256 || ''))) return false;
    if (window.PBVault?.zustand && !window.PBVault.zustand()?.unlocked) return false;
    const meta = { sha256: x.sha256, name: x.name || 'Anhang', type: x.type || '' };
    for (const k of ['mail', 'part', 'account', 'from', 'subject', 'date']) if (x[k] != null) meta[k] = x[k];
    let ticket = null;
    try {
      const b = await pv.anhangZurueckBeginn(meta);
      if (b?.da) return true;
      ticket = b?.ticket; if (!ticket) return false;
      let offset = 0;
      await entschluesseln(async (u) => {
        for (let o = 0; o < u.length; o += 256 * 1024) { const s = u.subarray(o, o + 256 * 1024); await pv.anhangZurueckTeil({ ticket, offset, data: b64(s) }); offset += s.length; }
      });
      await pv.anhangZurueckEnde({ ticket }); ticket = null;
      return true;
    } catch { if (ticket) await pv.anhangZurueckAbbruch({ ticket }).catch(() => {}); return false; }
  }
  async function einlesen() {
    const { kr } = await kern();
    const wahl = await api.waehlen({ rolle: 'einlesen' }); if (!wahl || wahl.cancelled) return null;
    const dateien = (await api.liste({ rolle: 'einlesen' })).dateien || [];
    const groesse = Object.fromEntries(dateien.map((d) => [d.name, Number(d.groesse)]));
    if (!groesse[KOPF] || !groesse['00000.fav']) throw new Error(t('keineSicherung'));
    const kopf = JSON.parse(new TextDecoder().decode(await zurueckLesen('einlesen', KOPF, groesse[KOPF]).slice(0, groesse[KOPF]).arrayBuffer()));
    const pw = feld(t('pw1')), nf = feld(t('notfall'), 'text'); nf.hidden = true;
    const umschalten = knopf(t('vergessen'), 'ghost', () => { pw.hidden = true; nf.hidden = false; nf.querySelector('input').focus(); });
    const werte = await dialog(t('oeffnenTitel'), t('oeffnenHilfe'), [pw, umschalten, nf, fehlerZeile()], [[t('abbrechen'), 'nein'], [t('weiter'), 'ok', 'primary']]);
    if (!werte) return null;
    const daten = await kr.tresorOeffnen(kopf, nf.hidden ? { passwort: werte[0] } : { notfall: werte[1] });
    const fortschritt = window.PBActivity?.start({ label: () => t('liest'), percent: 0 }), hg = await imHintergrund('einlesen', 'liest');
    try {
      const text = async (datei) => kr.textEntschluesseln(daten, zurueckLesen('einlesen', datei, groesse[datei]));
      const verzeichnis = JSON.parse(await text('00000.fav'));
      if (verzeichnis?.app !== 'private-brain-pro' || !Array.isArray(verzeichnis.dateien)) throw new Error(t('keineSicherung'));
      let eintraege = 0, originale = 0, anhaenge = 0, anhaengeZurueck = 0, kalender = 0;
      for (const [i, x] of verzeichnis.dateien.entries()) {
        fortschritt?.update({ percent: Math.round(i / verzeichnis.dateien.length * 100) }); hg?.stand(i + 1 + ' / ' + verzeichnis.dateien.length, i, verzeichnis.dateien.length);
        if (hg?.signal.aborted) throw new Error(t('angehaltenLesen'));
        if (!groesse[x.datei]) continue;
        if (x.art === 'kalender') { if (window.PBKalender?.mergeSnapshot) kalender += await window.PBKalender.mergeSnapshot(await text(x.datei)); }
        else if (x.art === 'katalog') { if (!window.PBVault?.mergeSnapshot) throw new Error('VAULT_DAMAGED'); eintraege += await window.PBVault.mergeSnapshot(JSON.parse(await text(x.datei))); }
        else if (x.art === 'original' && files?.beginImport && /^[a-f0-9]{64}$/.test(x.hash)) {
          const da = await files.originalInfo({ hash: x.hash }).catch(() => ({ missing: true })); if (da && !da.missing) continue;
          const teile = []; await kr.dateiEntschluesseln(daten, zurueckLesen('einlesen', x.datei, groesse[x.datei]), async (u) => { teile.push(u); });
          const bytes = new Uint8Array(await new Blob(teile).arrayBuffer());
          const start = await files.beginImport({ hash: x.hash, size: bytes.length, name: x.name || 'Datei', type: x.type || '' });
          if (start.stored) continue;
          for (let o = 0; o < bytes.length; o += 256 * 1024) await files.appendImport({ ticket: start.ticket, offset: o, data: b64(bytes.subarray(o, o + 256 * 1024)) });
          await files.finishImport({ ticket: start.ticket }); originale++;
        } else if (x.art === 'anhang') {
          // Plan „Ein Arbeitsplatz, zwei Fragen“, Schritt 4: Anhänge zurück in den Speicherort; schon da (gleicher Fingerabdruck) → übersprungen.
          if (await anhangZurueck(x, (fn) => kr.dateiEntschluesseln(daten, zurueckLesen('einlesen', x.datei, groesse[x.datei]), fn))) anhaengeZurueck++;
          else anhaenge++;
        }
      }
      return t('eingelesen') + eintraege + t('eintraege') + originale + t('originale') + (kalender ? t('kalenderZurueck').replace('%d', kalender) : '') + (anhaengeZurueck ? t('anhaengeZurueck').replace('%d', anhaengeZurueck) : '')
        + (anhaenge ? t('anhaengeNicht').replace('%d', anhaenge) : '.');
    } finally { fortschritt?.finish(); hg?.ende(); }
  }

  /* ---------- Einstellungen › Tresor & Ablage: Kasten „Backup des Tresors“ ---------- */
  const karte = make('div', null, 'note pb-sicherung'); karte.id = 'pbSicherung';
  const kTitel = make('h3'), kHilfe = make('p', null, 'hint'), kStand = make('p', null, 'pb-sicherung-stand'), kSchluessel = make('p', null, 'hint');
  const kReihe = make('div', null, 'btnrow'), aTitel = make('h4'), aHilfe = make('p', null, 'hint'), aStand = make('p', null, 'pb-sicherung-stand'), aReihe = make('div', null, 'btnrow');
  const kMeldung = make('p', null, 'pb-sicherung-meldung'); kMeldung.setAttribute('role', 'status');
  const kTraeger = make('p', null, 'hint pb-sicherung-traeger'); kTraeger.hidden = true; kTraeger.dataset.gleicherTraeger = '';
  kReihe.style.justifyContent = aReihe.style.justifyContent = 'flex-start';
  // Klaus 03.12.2026: „die Erklärungen alle in den Info-Button. I, Kreis drum, fertig.“ Sichtbar bleiben Zustand und Knöpfe;
  // beide Erklärungen (Backup und Auto-Backup) klappen unter der Überschrift auf.
  const kKopf = make('div', null, 'pb-sicherung-kopf'), kInfo = make('div', null, 'pb-sicherung-info');
  const kInfoKnopf = make('button', null, 'pb-help-toggle pb-sicherung-i'); kInfoKnopf.type = 'button'; kInfoKnopf.setAttribute('aria-expanded', 'false');
  kInfoKnopf.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-10v.01"/></svg>';
  kInfo.hidden = true; kInfoKnopf.onclick = () => { kInfo.hidden = !kInfo.hidden; kInfoKnopf.setAttribute('aria-expanded', String(!kInfo.hidden)); };
  const aInfoTitel = make('b');
  kKopf.append(kTitel, kInfoKnopf); kInfo.append(kHilfe, aInfoTitel, aHilfe);
  karte.append(kKopf, kInfo, kStand, kTraeger, kSchluessel, kReihe, aTitel, aStand, aReihe, kMeldung);
  const einsetzenKarte = () => { const v = document.getElementById('vaultPlace'), s = document.getElementById('panel-settings'); if (!s || karte.isConnected) return; if (v) v.after(karte); else s.prepend(karte); };
  let meldung = '', zustandZiel = { backup: {}, zweit: {} };
  const tun = (fn) => async () => { try { meldung = ''; await fn(); } catch (e) { meldung = fehlerText(e); } zeichnen(); melden(); };
  async function zielHolen() { try { zustandZiel = await api.zustand(); } catch { /* bleibt */ } }
  function zeichnen() {
    einsetzenKarte();
    const m = merk(), b = zustandZiel.backup || {}, z = zustandZiel.zweit || {};
    kTitel.textContent = t('titel'); kHilfe.textContent = t('hilfe');
    const g = [m.backup?.gelungen, m.zweit?.gelungen].filter(Boolean).sort((x, y) => String(y.zeit).localeCompare(String(x.zeit)))[0];
    kStand.textContent = (g ? t('letztes') + wann(g.zeit) + ' · ' + g.ordner : t('keinBackup')) + (m.backup?.letzte && !m.backup.letzte.ok ? ' · ' + t('fehler') + m.backup.letzte.grund : '');
    kSchluessel.textContent = m.kopf ? t('schluesselDa') : t('schluesselFehlt');
    kTraeger.textContent = b.gleicherDatentraeger || z.gleicherDatentraeger ? t('gleicherTraeger') : ''; kTraeger.hidden = !kTraeger.textContent;
    kReihe.replaceChildren(
      knopf(b.gewaehlt ? t('ordnerAnders') : t('ordnerWaehlen'), b.gewaehlt ? 'ghost' : 'primary', tun(async () => { await api.waehlen({ rolle: 'backup' }); await zielHolen(); })),
      ...(b.gewaehlt ? [knopf(t('backupJetzt') + ' → „' + b.name + '“', 'primary', tun(async () => { const r = await sichern('backup'); await ergebnisMerken('backup', r); meldung = r.ok ? t('gelungen') + r.ordner : t('fehler') + r.grund; }))] : []),
      knopf(t('einlesen'), 'ghost', tun(async () => { const r = await einlesen(); if (r) meldung = r; })),
      ...(m.kopf ? [knopf(t('schluesselNeu'), 'ghost', tun(async () => { await schluesselEinrichten(); }))] : []),
      knopf(t('zeigen'), 'ghost', () => { const e = lies(EINR) || {}; delete e.fertig; schreib(EINR, e); try { sessionStorage.removeItem(NEIN); } catch { /* egal */ } melden(); }));
    aTitel.textContent = aInfoTitel.textContent = t('autoTitel'); aHilfe.textContent = t('autoHilfe');
    kInfoKnopf.setAttribute('aria-label', t('titel') + ': ' + (({ en: 'Explanation', ru: 'Пояснение', pl: 'Wyjaśnienie' })[(document.documentElement.lang || 'de').slice(0, 2)] || 'Erklärung'));
    aStand.textContent = !z.gewaehlt ? t('autoKein') : (z.erreichbar === false ? t('autoFehlt') + ' ' : '') + (K ? K.zo.zustandSatz({ eingerichtet: true, name: z.name, letzte: m.zweit?.letzte || null, letzteGelungen: m.zweit?.gelungen || null, jetzt: Date.now() }) : '„' + z.name + '“');
    aReihe.replaceChildren(
      knopf(t('autoWaehlen'), z.gewaehlt ? 'ghost' : 'primary', tun(async () => { const r = await api.waehlen({ rolle: 'zweit' }); await zielHolen(); if (r && !r.cancelled && !merk().kopf) await schluesselEinrichten(); planen(3000); })),
      ...(z.gewaehlt ? [knopf(t('autoJetzt'), 'ghost', tun(async () => { const r = await sichern('zweit', true); await ergebnisMerken('zweit', r); meldung = r.ok ? t('gelungen') + r.ordner : t('fehler') + r.grund; })),
        knopf(t('autoAus'), 'ghost', tun(async () => { await api.vergessen({ rolle: 'zweit' }); await zielHolen(); }))] : []));
    kMeldung.textContent = meldung;
  }

  /* ---------- Leiste „Erste Schritte“ unter der Suche (Familienakte lib/einrichten.ts) ---------- */
  const leiste = make('div', null, 'pb-einr'); leiste.setAttribute('role', 'group'); leiste.dataset.einrichten = '';
  let tresorZuletzt = null, tresorSeit = 0, bereitBis = 0;
  const springe = (thema, ziel) => { window.PBWorkspace?.navigate?.('settings'); window.PBEinstellungen?.oeffne?.(thema); if (ziel) setTimeout(() => document.getElementById(ziel)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); };
  const ziele = {
    tresor: async () => { const v = window.PBVault?.zustand?.(); if (v?.configured && !v.unlocked) { await window.PBVault.unlock?.().catch(() => false); melden(); } else springe('tresor', 'vaultPlace'); },
    backup: () => springe('tresor', 'pbSicherung'), auto: () => springe('tresor', 'pbSicherung'),
    sprache: () => springe('sprache'), ki: () => springe('ki'),
  };
  const kiDa = () => { try { if (localStorage.getItem('cb_ai_key')) return true; return Object.keys(localStorage).some((k) => /claude/i.test(k) && /schl|key/i.test(k) && !!localStorage.getItem(k)); } catch { return false; } };
  const spracheDa = () => !!(window.Capacitor?.Plugins?.ProSpeech || window.SpeechRecognition || window.webkitSpeechRecognition);
  async function leisteZeichnen() {
    const box = document.querySelector('#panel-search .searchbox'); if (!box) return;
    if (!leiste.isConnected) box.after(leiste);
    const { ei } = await kern();
    const v = window.PBVault?.zustand?.() || { configured: false };
    const tresorJetzt = v.configured ? (v.unlocked ? 'offen' : 'gesperrt') : 'fehlt';
    // Beim Start ist der Tresor kurz unbekannt: „nicht offen“ gilt erst, wenn es 1,5 s so bleibt (Gerätetest Familienakte 03.12.).
    if (tresorJetzt === 'offen') { tresorZuletzt = 'offen'; tresorSeit = 0; }
    else if (tresorZuletzt !== tresorJetzt) { if (!tresorSeit) tresorSeit = Date.now(); if (Date.now() - tresorSeit >= 1500) tresorZuletzt = tresorJetzt; else setTimeout(() => void leisteZeichnen(), 1600); }
    if (!tresorZuletzt) { leiste.hidden = true; return; }
    // Daten da, aber nie eine Änderung gemerkt (erster Start mit dieser Fassung): gilt als „jetzt geändert“ – sonst wäre Backup grün ohne Backup.
    if (!merk().geaendert && katalog().length) { const jetzt = new Date().toISOString(); const x = merk(); x.geaendert = jetzt; schreib(MERK, x); }
    const m = merk(), e = lies(EINR) || {}, z = zustandZiel.zweit || {};
    const g = [m.backup?.gelungen, m.zweit?.gelungen].filter(Boolean).map((x) => x.zeit).sort().pop() || null;
    const heuteNicht = (() => { try { return sessionStorage.getItem(NEIN) === '1'; } catch { return false; } })();
    const liste = ei.schritte({ tresor: tresorZuletzt, backupMoeglich: katalog().length > 0, backupNoetig: ei.backupNoetig(g, m.geaendert || null),
      sprache: spracheDa(), ki: kiDa(), auto: !!(z.gewaehlt && m.kopf && z.erreichbar !== false && !m.zweit?.nichtErreichbar && !(m.zweit?.letzte && !m.zweit.letzte.ok)), geraete: false, weg: e.weg || {} })
      .filter((s) => s.id !== 'geraete');   // Geräte abgleichen gibt es in Private Brain Pro nicht
    const { pillen, alleBereit } = ei.zeigen(liste, !!e.fertig, heuteNicht);
    if (!e.fertig && alleBereit) { schreib(EINR, { ...e, fertig: true }); bereitBis = Date.now() + 1800; setTimeout(() => void leisteZeichnen(), 1900); }
    leiste.setAttribute('aria-label', t('leiste'));
    if (Date.now() < bereitBis) { leiste.hidden = false; leiste.replaceChildren(make('span', t('bereit'), 'pb-einr-bereit')); return; }
    leiste.hidden = !pillen.length;
    leiste.replaceChildren(...pillen.map((s) => {
      // Auto-Backup gewählt, Laufwerk steckt nicht: gelb mit Hinweis (Klaus 03.12.: „still überspringen, Pille gelb/rot“).
      const gelb = s.id === 'auto' && z.gewaehlt && m.kopf && (z.erreichbar === false || m.zweit?.nichtErreichbar);
      const wort = s.id === 'tresor' ? (tresorZuletzt === 'gesperrt' ? t('tresorZu') : t('tresor')) : t(s.id);
      const b = make('button', (s.stand === 'gruen' && !gelb ? '✓ ' : '') + wort, 'pb-einr-k'); b.type = 'button';
      b.dataset.stand = gelb ? 'gelb' : s.stand; b.dataset.einrichtenPille = s.id;
      b.title = gelb ? t('autoFehlt') : (!s.pflicht && s.stand !== 'gruen' ? t('langDruck') : '');
      let druck = 0, lang = false;
      b.onpointerdown = () => { lang = false; clearTimeout(druck); druck = setTimeout(() => { lang = true; if (s.pflicht || s.stand === 'gruen') return; const n = lies(EINR) || {}; n.weg = n.weg || {}; if (n.weg[s.id]) delete n.weg[s.id]; else n.weg[s.id] = true; schreib(EINR, n); melden(); }, 550); };
      b.onpointerup = b.onpointerleave = () => clearTimeout(druck);
      b.oncontextmenu = (ev) => ev.preventDefault();
      b.onclick = () => { if (lang) { lang = false; return; } void ziele[s.id]?.(); };
      return b;
    }));
  }
  const alles = async () => { await zielHolen(); try { await kern(); } catch { /* Kern fehlt: Leiste und Kasten bleiben aus */ return; } zeichnen(); await leisteZeichnen(); };
  window.addEventListener(NEU, () => { zeichnen(); void leisteZeichnen(); });
  window.addEventListener('focus', () => void alles());
  new MutationObserver(() => { zeichnen(); void leisteZeichnen(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  setInterval(() => void alles(), 30000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => void alles(), { once: true }); else void alles();

  window.PBSicherung = Object.freeze({ sichern: (rolle = 'backup') => sichern(rolle, rolle === 'zweit').then(async (r) => { await ergebnisMerken(rolle, r); return r; }), einlesen, autoPruefen, schluesselEinrichten });
})();
