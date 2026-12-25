/* Stapel prüfen in Private Brain Pro (Klaus 09.12.2026 über die Leitsitzung M; derselbe Ablauf wie „Stapel prüfen“ der Familienakte,
   Bausitzung L, Kern byte-gleich unter assets/stapelkern/ – nie von Hand ändern, nur tools/stapelkern-nachziehen.mjs).

   Reihenfolge (verbindlich, Klaus): PDF herein → Seiten putzen → Texterkennung (Lesekern: PaddleOCR „Genau“ oder Tesseract „Schnell“,
   über PBOCR.lesen) → Stapel trennen (Trennblatt-QR „FA-TRENNBLATT-1“ = sicher, sonst Vorschlag) → Vorschläge je Brief (Ort, Titel,
   Datum, Absender, Termine). BIS HIERHER automatisch im Hintergrund, Seite für Seite, Fortschritt sichtbar, man arbeitet weiter;
   danach die Meldung „n Briefe bereit zum Prüfen“. ERST DANN bestätigt der Mensch → Ablegen (in die vorhandenen Ablagen über
   signBatch) und Termine (Kalender). Ohne Bestätigung wird nichts abgelegt, nichts eingetragen, nichts gelöscht; das Original bleibt.

   Start: per Tipp („Stapel prüfen“ unter Dateien hinzufügen) oder wenn mehrseitige PDFs hereinkommen (Hinzufügen, Teilen, Eingang
   aus dem Tresor, Mail-Anhänge über denselben Weg signBatch). Keine Daueraufsicht über Ordner.
   Masse: jede Seite wird gelesen (keine Grenze), jede fertige Seite gemerkt (IndexedDB „pb_stapel_v1“); „Abbrechen“ hält an,
   „Fortsetzen“ macht an derselben Seite weiter. In der Android-App hält ProHintergrund (Vordergrund-Dienst mit Mitteilung) den Lauf
   auch bei ausgeschaltetem Bildschirm am Leben.
   Benannte Grenze: Texte nur Deutsch (wie das Werkzeug der Familienakte). */
import * as K from './assets/stapelkern/erkennung.js';
import { lesbarName, eindeutigerName, lesbareKopie } from './assets/stapelkern/lesbar.js';
import { datumeImText } from './assets/sortierkern/erkennen.js';

if (!window.PBStapel) {
const DB = 'pb_stapel_v1', QR_BREITE = 1000, OCR_BREITE = 1800, BILD_BREITE = 150;
const $ = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const deutsch = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : '–'; };
// CATALOG ist eine globale let-Bindung von index.html (kein window-Feld) – immer frisch lesen.
// eslint-disable-next-line no-undef
const katalog = () => (typeof CATALOG !== 'undefined' ? CATALOG : []);
const melden = (t) => { try { (window.toast || (() => {}))(t, 4200); } catch {} };

/* ---------- Gerätespeicher: Stapel (mit PDF, bis abgelegt) und jede fertige Seite (für das Fortsetzen) ---------- */
let dbP = null;
function db() {
  if (!dbP) dbP = new Promise((ok, nein) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('stapel', { keyPath: 'key' }); d.createObjectStore('seiten'); }; r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
  return dbP;
}
async function tx(store, art, fn) { const d = await db(); return new Promise((ok, nein) => { const t = d.transaction(store, art), s = t.objectStore(store); let erg; const r = fn(s); if (r) r.onsuccess = () => { erg = r.result; }; t.oncomplete = () => ok(erg); t.onerror = () => nein(t.error); t.onabort = () => nein(t.error); }); }
const alleStapel = () => tx('stapel', 'readonly', (s) => s.getAll()).then((a) => (a || []).sort((x, y) => x.zeit - y.zeit));
const stapelHolen = (key) => tx('stapel', 'readonly', (s) => s.get(key));
const stapelSchreiben = (st) => tx('stapel', 'readwrite', (s) => s.put(st));
const seiteSchreiben = (key, i, seite) => tx('seiten', 'readwrite', (s) => s.put(seite, key + '|' + i));
const seiteHolen = (key, i) => tx('seiten', 'readonly', (s) => s.get(key + '|' + i));
async function stapelLoeschen(key, n) { await tx('seiten', 'readwrite', (s) => { for (let i = 0; i < n; i++) s.delete(key + '|' + i); }); await tx('stapel', 'readwrite', (s) => s.delete(key)); }
async function sha(bytes) { const h = await crypto.subtle.digest('SHA-256', bytes); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }

/* ---------- Werkzeuge ---------- */
let pdfjsP = null;
function pdfjs() {
  if (!pdfjsP) pdfjsP = (async () => {
    if (!window.pdfjsLib) await new Promise((ok, nein) => { const s = document.createElement('script'); s.src = 'vendor/pdfjs/pdf.min.js'; s.onload = ok; s.onerror = () => nein(new Error('pdf.js fehlt')); document.head.append(s); });
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
    return window.pdfjsLib;
  })().catch((e) => { pdfjsP = null; throw e; });
  return pdfjsP;
}
const leinwand = () => document.createElement('canvas');
async function zeichnen(seite, breite) {
  const v1 = seite.getViewport({ scale: 1 }), vp = seite.getViewport({ scale: breite / v1.width });
  const c = leinwand(); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  await seite.render({ canvasContext: x, viewport: vp }).promise; return c;
}
function grau(c) { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; return g; }
function bildchen(c) { const k = leinwand(); k.width = BILD_BREITE; k.height = Math.round(c.height * BILD_BREITE / c.width); k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); const u = k.toDataURL('image/jpeg', 0.7); k.width = k.height = 0; return u; }
/** Zeilen der Textebene (digitale PDFs), Lage oben = 0 % – wie textZeilen im Kern der Familienakte (index.ts). */
async function textZeilen(seite) {
  const t = await seite.getTextContent(), v = seite.getViewport({ scale: 1 }), h = v.height, b = v.width, reihen = new Map();
  for (const it of t.items) {
    const s = String(it.str || '').trim(); if (!s || !it.transform) continue;
    const gr = Math.abs(it.transform[3]) || 10, y = Math.round((1 - (it.transform[5] + gr * 0.8) / h) * 200) / 2, x0 = it.transform[4], x1 = x0 + (it.width ?? s.length * gr * 0.5);
    const r = reihen.get(y); if (r) { r.teile.push(s); r.x0 = Math.min(r.x0, x0); r.x1 = Math.max(r.x1, x1); r.gr = Math.max(r.gr, gr); } else reihen.set(y, { teile: [s], x0, x1, gr });
  }
  const pz = (z) => Math.round(z * 100) / 100;
  return [...reihen.entries()].sort((a, c) => a[0] - c[0]).map(([y, r]) => ({ text: r.teile.join(' '), y, x: pz(r.x0 / b * 100), w: pz((r.x1 - r.x0) / b * 100), h: pz(r.gr * 1.15 / h * 100) }));
}
/** Texterkennung einer gezeichneten Seite über den Lesekern (geputzt, PSM 3, Wortebene) → Zeilen in % mit unsicheren Wörtern. */
async function ocrZeilen(c, signal) {
  const r = await window.PBOCR.lesen(c, { signal }), d = r.data || {}, W = c.width, H = c.height, pz = (z) => Math.round(z * 100) / 100;
  const schwelle = typeof d.unsicherSchwelle === 'number' ? d.unsicherSchwelle : 0.63, zeilen = [];
  for (const b of d.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
    const text = String(l.text || '').replace(/\s+/g, ' ').trim(); if (!/[\p{L}\p{N}]/u.test(text) || !l.bbox) continue;
    const unsicher = []; let pos = 0;
    for (const w of l.words || []) { const t = String(w.text || '').trim(); if (!t) continue; const at = text.indexOf(t, pos); if (at < 0) continue; pos = at + t.length; if ((Number(w.confidence) || 0) / 100 < schwelle) unsicher.push({ s: at, l: t.length }); }
    zeilen.push({ text, y: pz(l.bbox.y0 / H * 100), x: pz(l.bbox.x0 / W * 100), w: pz((l.bbox.x1 - l.bbox.x0) / W * 100), h: pz((l.bbox.y1 - l.bbox.y0) / H * 100), ...(unsicher.length ? { unsicher } : {}) });
  }
  return zeilen.sort((a, b) => a.y - b.y);
}
class Abgebrochen extends Error { constructor(seite) { super('Lesen angehalten'); this.name = 'StapelAbgebrochen'; this.seite = seite; } }

/** Liest einen Stapel EINMAL Seite für Seite (wie stapelAnalysieren der Familienakte): Bildchen, Trennblatt, leer, Zeilen aus der
 *  Textebene, sonst Texterkennung (geputzt) – sofort für diese Seite; jede fertige Seite wird gemerkt (Fortsetzen). */
async function analysieren(st, bytes, signal, stand) {
  const lib = await pdfjs(), pdf = await lib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
  try {
    const n = pdf.numPages, seiten = []; let ocr = false, fortgesetzt = 0;
    if (st.n !== n) { st.n = n; await stapelSchreiben(st); }
    for (let i = 1; i <= n; i++) {
      if (signal.aborted) throw new Abgebrochen(i);
      const alt = await seiteHolen(st.key, i - 1);
      if (alt) { seiten.push(alt); fortgesetzt++; if (alt.ocr) ocr = true; continue; }
      const bisher = i > 1 ? K.schnitteVorschlagen(seiten) : null, briefe = bisher ? K.teileAusSchnitten(seiten.length, bisher.schnitte.keys(), bisher.weg).length : 0;
      stand(`Seite ${i} von ${n}${briefe ? ` · Brief ${briefe}` : ''}${fortgesetzt ? ' (fortgesetzt)' : ''}`, i, n);
      const s = await pdf.getPage(i), c = await zeichnen(s, QR_BREITE), g = grau(c), qr = K.trennblattImBild(g, c.width, c.height);
      const seite = { bild: bildchen(c), trennblatt: qr.gefunden, leer: K.leerSeite(g, c.width, c.height), zeilen: null, qr: qr.treffer, dunkel: K.dunkelAnteil(g, c.width, c.height), abdruck: K.seitenAbdruck(g, c.width, c.height) };
      c.width = c.height = 0;
      const text = await textZeilen(s).catch(() => []);
      if (text.map((z) => z.text).join(' ').length > 40) seite.zeilen = text;
      else if (!seite.leer && !seite.trennblatt && window.PBOCR?.lesen) {
        if (signal.aborted) throw new Abgebrochen(i);
        const gross = await zeichnen(s, OCR_BREITE);
        try { seite.zeilen = await ocrZeilen(gross, signal); seite.ocr = true; ocr = true; }
        catch (e) { if (signal.aborted || e?.name === 'AbortError') { gross.width = gross.height = 0; throw new Abgebrochen(i); } seite.zeilen = text.length ? text : null; }
        gross.width = gross.height = 0;
        if (seite.zeilen && K.istTrennblattText(seite.zeilen.map((z) => z.text).join(' '))) seite.trennblatt = true;
      } else if (text.length) seite.zeilen = text;
      s.cleanup?.();
      seiten.push(seite); await seiteSchreiben(st.key, i - 1, seite);
    }
    const v = K.schnitteVorschlagen(seiten), wv = K.wegVorschlagen(seiten, v), weg = [...wv.weg.keys()].sort((a, b) => a - b);
    return { seiten, schnitte: Object.fromEntries(v.schnitte), gruende: Object.fromEntries(v.gruende), mitTrennblatt: v.mitTrennblatt, weg, wegGrund: Object.fromEntries(wv.weg), beilage: wv.beilage, teile: K.teileAusSchnitten(n, v.schnitte.keys(), weg), gelesen: ocr ? 'ocr' : 'text' };
  } finally { await pdf.destroy?.().catch(() => {}); }
}

/* ---------- Vorschlag je Brief: Ort, Titel, Datum, Absender, Termine (Sortier-Kern des Datei-Organizers + Textstellen) ---------- */
const teilText = (seiten, idx) => idx.map((i) => (seiten[i]?.zeilen || []).map((z) => z.text).join('\n')).filter(Boolean).join('\n\n');
const TERMIN = /\b(bis\s+(?:zum|spätestens)?|spätestens(?:\s+(?:am|bis))?|fällig(?:\s+am)?|zahlbar\s+bis|frist|termin(?:\s+am)?|einspruch|widerspruch|vorsprechen\s+am|am)\b/i;
function terminVorschlaege(text, heute) {
  const aus = [], gesehen = new Set();
  for (const d of datumeImText(text)) {
    if (d.iso < heute || gesehen.has(d.iso)) continue;
    const vor = text.slice(Math.max(0, d.pos - 70), d.pos), satzAnfang = Math.max(vor.lastIndexOf('.') + 1, vor.lastIndexOf('\n') + 1, 0);
    const davor = vor.slice(satzAnfang); if (!TERMIN.test(davor)) continue;
    const ende = text.indexOf('\n', d.pos), zitat = (davor + text.slice(d.pos, ende < 0 ? d.pos + 60 : Math.min(ende, d.pos + 60))).replace(/\s+/g, ' ').trim();
    gesehen.add(d.iso); aus.push({ datum: d.iso, titel: zitat.replace(/\s*\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}.*$/, '').slice(0, 60) || 'Termin', zitat: zitat.slice(0, 140), an: true });
  }
  return aus.slice(0, 5);
}
function briefVorschlag(text, name) {
  let f = {};
  try { f = window.PBSortierkern?.felder({ name, snippet: text.slice(0, 12000), ende: text.slice(-600), path: name, type: 'application/pdf', size: text.length }) || {}; } catch {}
  const iso = (v) => { const s = String(v || ''); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); const d = datumeImText(s)[0]; return d ? d.iso : null; };
  const betreff = (text.match(/^\s*(?:betreff|betr\.?)\s*[:\-]?\s*(.{4,80})$/im) || [])[1];
  const titel = (betreff || f.art || 'Brief').replace(/\s+/g, ' ').trim().slice(0, 80);
  const heute = new Date().toISOString().slice(0, 10);
  return { ort: f.bereich || 'Sonstiges', titel, datum: iso(f.datum) || (datumeImText(text.slice(0, 1500))[0] || {}).iso || null, absender: String(f.absender || '').slice(0, 60), termine: window.PBSortierkern?.ohneFrist?.(f.art) ? [] : terminVorschlaege(text, heute), stimmt: false };
}

/* ---------- Hintergrund: Warteschlange, Seite für Seite, Fortschritt, Abbrechen, Fortsetzen ---------- */
const zustand = { laeuft: false, text: '', i: 0, n: 0, angehalten: false, abbruch: null };
const hoerer = new Set();
const sagen = () => { for (const h of hoerer) try { h(); } catch {} window.dispatchEvent(new CustomEvent('pb:stapel', { detail: { ...zustand, abbruch: undefined } })); };
/** Stapel, die nicht mehr gebraucht werden (1.0.81): bis 1.0.80 gingen Briefe aus der Familienakte, der Privaten Akte und vom Organizer noch
 *  einmal hier durch, obwohl sie schon getrennt und als Eintrag da sind. Beweis ist die Quittung des Pro-Tresors mit derselben Prüfsumme. */
async function schonAbgelegt(liste) {
  const kandidaten = liste.filter((s) => s.quelle !== 'tipp' && s.status !== 'erledigt' && !(s.abgelegt || []).length); if (!kandidaten.length) return [];
  const quittungen = await window.PBProVerbund?.receipts?.().catch(() => []) || [], da = new Set();
  for (const r of quittungen) if (r.kind === 'eingang' && r.stand === 'gespeichert' && (['familienakte', 'private-akte'].includes(r.vertrag.quelle) || String(r.vertrag.bezug || '').startsWith('organizer-'))
    && CATALOG.some((x) => x.hash === r.vertrag.sha256)) da.add(r.vertrag.sha256.slice(0, 32));
  return kandidaten.filter((s) => da.has(s.key));
}
async function offeneStapel() { const a = await alleStapel(), weg = new Set((await schonAbgelegt(a)).map((s) => s.key)); return a.filter((s) => !weg.has(s.key)); }
const ueberzaehlige = async () => schonAbgelegt(await alleStapel());
async function ueberzaehligeEntfernen() {
  const weg = await ueberzaehlige(); for (const s of weg) await stapelLoeschen(s.key, Number(s.n) || 0);
  melden(weg.length === 1 ? '1 Stapel entfernt. Der Brief und sein Original bleiben.' : `${weg.length} Stapel entfernt. Die Briefe und ihre Originale bleiben.`); sagen(); return weg.length;
}
const wegWort = (n) => (n === 1 ? '1 Stapel ist schon abgelegt · Entfernen' : `${n} Stapel sind schon abgelegt · Entfernen`);
async function bereiteBriefe() { const a = await offeneStapel(); return a.filter((s) => s.status === 'bereit').reduce((n, s) => n + s.plan.teile.filter((_, j) => !(s.abgelegt || []).includes(j)).length, 0); }

/** Dateien zum Prüfen vormerken. quelle „tipp“ = immer zeigen; „eingang“ = nur, wenn es nach mehreren Briefen aussieht. */
async function hinzufuegen(dateien, quelle = 'tipp') {
  let neu = 0;
  for (const f of dateien) {
    if (!(f && (/\.pdf$/i.test(f.name || '') || f.type === 'application/pdf'))) continue;
    const bytes = new Uint8Array(await f.arrayBuffer()); if (!bytes.length) continue;
    const key = (await sha(bytes)).slice(0, 32), alt = await stapelHolen(key);
    if (alt && alt.status !== 'erledigt') continue;
    await stapelSchreiben({ key, name: f.name || 'Stapel.pdf', size: bytes.length, quelle, status: 'wartet', n: 0, bytes, zeit: Date.now() }); neu++;
  }
  if (neu) laufen();
  return neu;
}
async function laufen() {
  if (zustand.laeuft) return;
  zustand.laeuft = true; zustand.angehalten = false; const ab = new AbortController(); zustand.abbruch = ab; sagen();
  let hg = null;
  try { hg = await window.ProHintergrund?.beginnen({ art: 'stapel', titel: 'Stapel prüfen', text: 'Seiten werden gelesen' }); hg?.signal?.addEventListener('abort', () => ab.abort()); } catch {}
  const lauf = window.PBActivity?.start({ label: () => 'Stapel prüfen · ' + zustand.text });
  try {
    for (;;) {
      const offen = (await offeneStapel()).filter((s) => s.status === 'wartet' || s.status === 'liest');
      if (!offen.length) break;
      const st = offen[0]; st.status = 'liest'; await stapelSchreiben(st);
      const nr = (await alleStapel()).filter((s) => s.status !== 'erledigt').indexOf(st) + 1;
      const a = await analysieren(st, st.bytes, ab.signal, (t, i, n) => { zustand.text = `${st.name}: ${t}`; zustand.i = i; zustand.n = n; sagen(); hg?.stand(zustand.text, i, n); lauf?.update?.({}); });
      const teile = a.teile.length ? a.teile : [a.seiten.map((_, i) => i)];
      const mehrere = teile.length > 1 || a.mitTrennblatt || a.weg.length;
      if (st.quelle !== 'tipp' && !mehrere) { await stapelLoeschen(st.key, a.seiten.length); continue; } // ein einzelner Brief aus dem Eingang: nichts zu tun
      st.plan = { schnitte: a.schnitte, gruende: a.gruende, mitTrennblatt: a.mitTrennblatt, weg: a.weg, wegGrund: a.wegGrund, beilage: a.beilage, teile, gelesen: a.gelesen };
      st.vorschlaege = teile.map((t) => briefVorschlag(teilText(a.seiten, t), st.name));
      st.status = 'bereit'; st.abgelegt = []; await stapelSchreiben(st);
      void nr;
    }
    const n = await bereiteBriefe();
    zustand.text = n ? `${n} Briefe bereit zum Prüfen` : '';
    if (n) melden(`${n} Briefe bereit zum Prüfen`);
  } catch (e) {
    if (e?.name === 'StapelAbgebrochen' || ab.signal.aborted) { zustand.angehalten = true; zustand.text = 'Angehalten – die gelesenen Seiten sind gemerkt. „Fortsetzen“ macht dort weiter.'; }
    else { zustand.angehalten = true; zustand.text = 'Der Stapel ließ sich nicht lesen: ' + String(e?.message || e).slice(0, 120); }
  } finally { zustand.laeuft = false; zustand.abbruch = null; lauf?.finish?.(); hg?.ende?.(); sagen(); }
}
function abbrechen() { zustand.abbruch?.abort(); }

/* ---------- Prüffenster: 1 Trennen (Scrollband) · 2 Einordnen · 3 Ablegen ---------- */
let fenster = null;
async function pruefen() {
  const liste = (await offeneStapel()).filter((s) => s.status === 'bereit');
  if (!liste.length) { melden('Kein Stapel bereit zum Prüfen.'); return; }
  const ansicht = { liste, k: 0, schritt: 'trennen', seiten: [], schnitte: new Map(), weg: new Map(), kopie: false, offenWort: null, offenText: new Set() };
  fenster?.remove();
  fenster = $('div', 'pb-stapel-fenster'); fenster.setAttribute('role', 'dialog'); fenster.setAttribute('aria-modal', 'true'); fenster.setAttribute('aria-label', 'Stapel prüfen');
  document.body.append(fenster);
  const zu = () => { fenster?.remove(); fenster = null; removeEventListener('keydown', esc); sagen(); };
  const esc = (e) => { if (e.key === 'Escape' && !ansicht.arbeit) zu(); };
  addEventListener('keydown', esc);
  async function laden() {
    const st = ansicht.liste[ansicht.k], p = st.plan;
    ansicht.seiten = []; for (let i = 0; i < st.n; i++) ansicht.seiten.push(await seiteHolen(st.key, i));
    ansicht.schnitte = new Map(Object.entries(p.schnitte).map(([i, a]) => [Number(i), a]));
    ansicht.weg = new Map(Object.entries(p.wegGrund || {}).map(([i, g]) => [Number(i), g]));
    ansicht.offenText = new Set(); ansicht.offenWort = null;
  }
  const teileJetzt = () => K.teileAusSchnitten(ansicht.seiten.length, ansicht.schnitte.keys(), ansicht.weg.keys());
  const unsichereWoerter = () => { const a = []; ansicht.seiten.forEach((s, i) => (s?.zeilen || []).forEach((z, zi) => (z.unsicher || []).forEach((u) => a.push({ seite: i, zeile: zi, s: u.s, l: u.l })))); return a; };
  function kopf(titel) {
    const h = $('div', 'pb-st-kopf');
    const schritte = $('ol', 'pb-st-schritte'); ['Trennen', 'Einordnen', 'Ablegen'].forEach((s, i) => { const li = $('li', '', s); if (['trennen', 'einordnen', 'ablegen'][i] === ansicht.schritt) li.setAttribute('aria-current', 'step'); schritte.append(li); });
    const x = $('button', 'pb-st-zu', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Fenster schließen'); x.onclick = zu;
    h.append($('h2', '', titel), schritte, x); return h;
  }
  function malen() {
    if (!fenster) return;
    fenster.replaceChildren();
    if (ansicht.schritt === 'trennen') malenTrennen(); else if (ansicht.schritt === 'einordnen') malenEinordnen(); else malenErgebnis();
  }
  function malenTrennen() {
    const st = ansicht.liste[ansicht.k], teile = teileJetzt(), teilVon = new Map(); teile.forEach((t, j) => t.forEach((s) => teilVon.set(s, j)));
    const uw = unsichereWoerter();
    fenster.append(kopf(`Stapel prüfen · ${st.name}${ansicht.liste.length > 1 ? ` (Stapel ${ansicht.k + 1} von ${ansicht.liste.length})` : ''}`));
    const leiste = $('div', 'pb-st-leiste');
    const info = $('p', 'pb-st-info'); info.setAttribute('role', 'status');
    info.textContent = `${teile.length} ${teile.length === 1 ? 'Brief' : 'Briefe'} · ${uw.length} unsicher · ${ansicht.weg.size} ${ansicht.weg.size === 1 ? 'Seite' : 'Seiten'} weggelassen` + (st.plan.mitTrennblatt ? ' · Trennblatt erkannt' : ' · Vorschlag – bitte prüfen');
    const naechsteU = $('button', 'ghost', 'Nächste unsichere'); naechsteU.type = 'button'; naechsteU.dataset.stNaechste = '';
    naechsteU.onclick = () => { const alle = [...fenster.querySelectorAll('.pb-st-spalt.vorschlag')]; if (!alle.length) return; ansicht.zeigeU = ((ansicht.zeigeU ?? -1) + 1) % alle.length; alle[ansicht.zeigeU].scrollIntoView({ block: 'center' }); alle[ansicht.zeigeU].focus(); };
    const naechstesW = $('button', 'ghost', `Nächstes unsicheres Wort (${uw.length})`); naechstesW.type = 'button'; naechstesW.dataset.stNaechstesWort = ''; naechstesW.disabled = !uw.length;
    naechstesW.onclick = () => { const w = uw[0]; if (!w) return; ansicht.offenText.add(w.seite); ansicht.offenWort = w; malen(); fenster.querySelector('.pb-st-wortfeld input')?.focus(); };
    leiste.append(info, naechsteU, naechstesW);
    const band = $('div', 'pb-st-band'); band.setAttribute('aria-label', 'Seiten des Stapels');
    ansicht.seiten.forEach((s, i) => {
      if (i > 0) {
        const art = ansicht.schnitte.get(i), sp = $('button', 'pb-st-spalt ' + (art === 'sicher' ? 'sicher' : art === 'vorschlag' ? 'vorschlag' : art === 'hand' ? 'hand' : 'keiner'));
        sp.type = 'button'; sp.dataset.stSpalt = String(i);
        const gr = (st.plan.gruende[i] || []).join(', ');
        sp.setAttribute('aria-label', art ? 'Tippen: Schnitt entfernen' : 'Tippen: hier trennen'); sp.title = art ? (gr ? 'Warum hier getrennt? ' + gr : 'Schnitt (von dir)') : 'Tippen: hier trennen';
        sp.append($('span', 'pb-st-linie'), $('span', 'pb-st-spalt-wort', art === 'sicher' ? 'Trennblatt erkannt' : art === 'vorschlag' ? 'Briefanfang erkannt · Vorschlag' : art === 'hand' ? 'Schnitt (von dir)' : ''));
        sp.onclick = () => { if (ansicht.schnitte.has(i)) ansicht.schnitte.delete(i); else ansicht.schnitte.set(i, 'hand'); malen(); fenster.querySelector(`[data-st-spalt="${i}"]`)?.focus(); };
        band.append(sp);
      }
      const fig = $('figure', 'pb-st-seite' + (ansicht.weg.has(i) ? ' weg' : '')); fig.dataset.stSeite = String(i);
      const img = $('img'); img.src = s?.bild || ''; img.alt = `Seite ${i + 1}`; img.loading = 'lazy';
      const cap = $('figcaption'); const t = teilVon.get(i);
      cap.append($('b', '', `Seite ${i + 1}`), $('span', '', ansicht.weg.has(i) ? `weggelassen · ${ansicht.weg.get(i)}` : t != null ? `Brief ${t + 1}` : ''));
      const knoepfe = $('div', 'pb-st-seitenknoepfe');
      const weg = $('button', 'ghost', ansicht.weg.has(i) ? 'Zurückholen' : 'Seite weglassen'); weg.type = 'button'; weg.dataset.stWeg = String(i);
      weg.onclick = () => { if (ansicht.weg.has(i)) ansicht.weg.delete(i); else ansicht.weg.set(i, 'von dir'); malen(); };
      knoepfe.append(weg);
      const zahl = (s?.zeilen || []).reduce((n, z) => n + (z.unsicher?.length || 0), 0);
      if (s?.zeilen?.length) { const tb = $('button', 'ghost', ansicht.offenText.has(i) ? 'Text zu' : `Text${zahl ? ` · ${zahl} unsicher` : ''}`); tb.type = 'button'; tb.dataset.stText = String(i); tb.onclick = () => { if (ansicht.offenText.has(i)) ansicht.offenText.delete(i); else ansicht.offenText.add(i); malen(); }; knoepfe.append(tb); }
      cap.append(knoepfe); fig.append(img, cap);
      if (ansicht.offenText.has(i)) fig.append(textAnsicht(st, i));
      band.append(fig);
    });
    const fuss = $('div', 'pb-st-fuss');
    const weiter = $('button', 'primary', ansicht.k + 1 < ansicht.liste.length ? 'Trennung stimmt – nächster Stapel' : 'Trennung stimmt – weiter zum Einordnen'); weiter.type = 'button'; weiter.dataset.stWeiter = '';
    weiter.onclick = async () => { await planUebernehmen(); if (ansicht.k + 1 < ansicht.liste.length) { ansicht.k++; await laden(); } else ansicht.schritt = 'einordnen'; malen(); };
    fuss.append(weiter);
    if (ansicht.k + 1 < ansicht.liste.length) { const rest = $('button', 'ghost', 'Alle übrigen übernehmen'); rest.type = 'button'; rest.dataset.stRest = ''; rest.onclick = async () => { await planUebernehmen(); ansicht.schritt = 'einordnen'; malen(); }; fuss.append(rest); }
    fenster.append(leiste, band, fuss);
  }
  /** Text einer Seite mit unsicheren Wörtern (gelb). Tipp → ändern / „Stimmt“ / wegklicken. Korrektur geht in den gemerkten Text. */
  function textAnsicht(st, i) {
    const box = $('div', 'pb-st-text'), s = ansicht.seiten[i];
    (s.zeilen || []).forEach((z, zi) => {
      const p = $('p'); let pos = 0;
      [...(z.unsicher || [])].sort((a, b) => a.s - b.s).forEach((u) => {
        p.append(document.createTextNode(z.text.slice(pos, u.s)));
        const w = $('button', 'pb-st-wort', z.text.slice(u.s, u.s + u.l)); w.type = 'button'; w.title = 'Unsicher gelesen – tippen zum Prüfen'; w.dataset.stWort = `${i}:${zi}:${u.s}`;
        w.onclick = () => { ansicht.offenWort = { seite: i, zeile: zi, s: u.s, l: u.l }; malen(); fenster.querySelector('.pb-st-wortfeld input')?.focus(); };
        p.append(w); pos = u.s + u.l;
      });
      p.append(document.createTextNode(z.text.slice(pos))); box.append(p);
      const ow = ansicht.offenWort;
      if (ow && ow.seite === i && ow.zeile === zi) {
        const feld = $('div', 'pb-st-wortfeld'); const inp = $('input'); inp.value = z.text.slice(ow.s, ow.s + ow.l); inp.setAttribute('aria-label', 'Wort');
        const aendern = $('button', 'primary', 'Ändern'), stimmt = $('button', 'ghost', 'Stimmt'), weg = $('button', 'ghost', '✕');
        [aendern, stimmt, weg].forEach((b) => { b.type = 'button'; }); weg.setAttribute('aria-label', 'Schließen ohne Änderung');
        const setzen = async (neu) => { s.zeilen[zi] = K.wortKorrigieren(z, ow.s, ow.l, neu); await seiteSchreiben(st.key, i, s); ansicht.offenWort = null; malen(); };
        aendern.onclick = () => setzen(inp.value.trim() || null); stimmt.onclick = () => setzen(null); weg.onclick = () => { ansicht.offenWort = null; malen(); };
        inp.onkeydown = (e) => { if (e.key === 'Enter') setzen(inp.value.trim() || null); };
        feld.append(inp, aendern, stimmt, weg); box.append(feld);
      }
    });
    return box;
  }
  /** Teile übernehmen; Vorschläge neu, wo sich die Seiten eines Briefs geändert haben. */
  async function planUebernehmen() {
    const st = ansicht.liste[ansicht.k], teile = teileJetzt(), alt = st.plan.teile, altV = st.vorschlaege || [];
    st.vorschlaege = teile.map((t) => { const j = alt.findIndex((a) => a.join() === t.join()); return j >= 0 && altV[j] ? altV[j] : briefVorschlag(teilText(ansicht.seiten, t), st.name); });
    st.plan = { ...st.plan, teile, schnitte: Object.fromEntries(ansicht.schnitte), weg: [...ansicht.weg.keys()], wegGrund: Object.fromEntries(ansicht.weg) };
    st.abgelegt = []; st.geprueft = true; await stapelSchreiben(st);
    for (let j = ansicht.k + 1; j < ansicht.liste.length; j++) ansicht.liste[j].geprueft = ansicht.liste[j].geprueft || false;
  }
  function orte() { const s = new Set(['Finanzen', 'Versicherung', 'Gesundheit', 'Wohnen', 'Arbeit', 'Behörden', 'Auto', 'Korrespondenz', 'Sonstiges']); try { for (const r of katalog()) { const o = String(r.path || '').split('/')[0]; if (o && !/\.[a-z0-9]{2,5}$/i.test(o)) s.add(o); } } catch {} return [...s].slice(0, 60); }
  function malenEinordnen() {
    fenster.append(kopf('Stapel prüfen · Einordnen'));
    const opt = $('div', 'pb-st-leiste');
    const kl = $('label', 'pb-st-kopie'); const kc = $('input'); kc.type = 'checkbox'; kc.checked = ansicht.kopie; kc.dataset.stKopie = ''; kc.onchange = () => { ansicht.kopie = kc.checked; malen(); };
    kl.append(kc, document.createTextNode(' Lesbare Kopie je Brief (PDF mit Namen, Metadaten und Textschicht)'));
    const warn = $('p', 'hint pb-st-warn', 'Die lesbare Kopie ist nicht verschlüsselt. Sie liegt dort, wo du sie speicherst.'); warn.hidden = !ansicht.kopie;
    const alle = $('button', 'ghost', 'Alle als stimmig markieren'); alle.type = 'button'; alle.dataset.stAlleStimmen = '';
    alle.onclick = () => { for (const st of ansicht.liste) if (st.geprueft) st.vorschlaege.forEach((v, j) => { if (!(st.abgelegt || []).includes(j)) v.stimmt = true; }); malen(); };
    opt.append(kl, alle, warn);
    const dl = $('datalist'); dl.id = 'pbStapelOrte'; for (const o of orte()) { const x = $('option'); x.value = o; dl.append(x); }
    const karten = $('div', 'pb-st-karten'); let n = 0, stimmen = 0;
    for (const st of ansicht.liste) {
      if (!st.geprueft) continue;
      st.plan.teile.forEach((t, j) => {
        if ((st.abgelegt || []).includes(j)) return;
        const v = st.vorschlaege[j]; n++; if (v.stimmt) stimmen++;
        const k = $('section', 'pb-st-karte' + (v.stimmt ? ' stimmt' : '')); k.dataset.stKarte = `${st.key}:${j}`;
        const h = $('h3', '', `Brief ${j + 1} · ${st.name} · Seite ${t[0] + 1}${t.length > 1 ? '–' + (t[t.length - 1] + 1) : ''}`);
        const feld = (name, wert, art, setz, list) => { const l = $('label', 'pb-st-feld'); l.append($('span', '', name)); const i = $('input'); i.type = art || 'text'; i.value = wert || ''; if (list) i.setAttribute('list', list); i.dataset.stFeld = name; i.oninput = () => setz(i.value); l.append(i); return l; };
        const felder = $('div', 'pb-st-felder');
        felder.append(feld('Ort', v.ort, 'text', (x) => { v.ort = x; }, 'pbStapelOrte'), feld('Titel', v.titel, 'text', (x) => { v.titel = x; }), feld('Datum', v.datum, 'date', (x) => { v.datum = x || null; }), feld('Absender', v.absender, 'text', (x) => { v.absender = x; }));
        k.append(h, felder);
        if (v.termine?.length) {
          const tl = $('div', 'pb-st-termine'); tl.append($('b', '', 'Termine'));
          v.termine.forEach((tm) => { const l = $('label', 'pb-st-termin'); const c = $('input'); c.type = 'checkbox'; c.checked = tm.an; c.dataset.stTermin = ''; c.onchange = () => { tm.an = c.checked; };
            const d = $('input'); d.type = 'date'; d.value = tm.datum; d.setAttribute('aria-label', 'Tag des Termins'); d.oninput = () => { tm.datum = d.value; };
            l.append(c, d, $('span', '', tm.titel), $('small', '', '„' + tm.zitat + '“')); tl.append(l); });
          k.append(tl);
        }
        if (ansicht.kopie) k.append(feld('Name der lesbaren Kopie', v.dateiname ?? lesbarName({ datum: v.datum, absender: v.absender, titel: v.titel, scan: new Date(st.zeit) }), 'text', (x) => { v.dateiname = x; }));
        const sl = $('label', 'pb-st-stimmt'); const sc = $('input'); sc.type = 'checkbox'; sc.checked = !!v.stimmt; sc.dataset.stStimmt = ''; sc.onchange = () => { v.stimmt = sc.checked; malen(); };
        sl.append(sc, document.createTextNode(' Stimmt')); k.append(sl);
        karten.append(k);
      });
    }
    const fuss = $('div', 'pb-st-fuss');
    const ab = $('button', 'primary', `Ablegen (${stimmen})`); ab.type = 'button'; ab.disabled = !stimmen; ab.dataset.stAblegen = '';
    ab.onclick = () => ablegen();
    const zur = $('button', 'ghost', 'Zurück zum Trennen'); zur.type = 'button'; zur.onclick = async () => { ansicht.schritt = 'trennen'; ansicht.k = 0; await laden(); malen(); };
    const hin = $('p', 'hint', n ? 'Abgelegt wird nur, was du mit „Stimmt“ bestätigst. Das Original bleibt unverändert.' : 'Nichts mehr einzuordnen.');
    fuss.append(ab, zur, hin);
    fenster.append(opt, dl, karten, fuss);
  }
  async function ablegen() {
    ansicht.arbeit = true; ansicht.schritt = 'ablegen';
    const status = $('p', 'pb-st-info', 'Briefe werden abgelegt …'); status.setAttribute('role', 'status'); fenster.replaceChildren(kopf('Stapel prüfen · Ablegen'), status);
    const erg = { briefe: 0, termine: 0, kopien: [], fehler: [] }; const termine = [];
    let ordner = null;
    try {
      if (!window.PDFLib) throw new Error('pdf-lib fehlt');
      const belegt = new Set(katalog().map((r) => r.path));
      for (const st of ansicht.liste) {
        if (!st.geprueft) continue;
        const nimm = st.plan.teile.map((t, j) => ({ t, j, v: st.vorschlaege[j] })).filter((x) => x.v.stimmt && !(st.abgelegt || []).includes(x.j));
        if (!nimm.length) continue;
        const seiten = []; for (let i = 0; i < st.n; i++) seiten.push(await seiteHolen(st.key, i));
        const quelle = await window.PDFLib.PDFDocument.load(st.bytes, { ignoreEncryption: true });
        const items = [];
        for (const x of nimm) {
          status.textContent = `Briefe werden abgelegt … ${erg.briefe + items.length + 1}`;
          const ziel = await window.PDFLib.PDFDocument.create(); ziel.setProducer('Private Brain Pro'); ziel.setCreator('Private Brain Pro · Stapel getrennt');
          (await ziel.copyPages(quelle, x.t)).forEach((p) => ziel.addPage(p));
          const bytes = await ziel.save();
          const name = eindeutigerName(lesbarName({ datum: x.v.datum, absender: x.v.absender, titel: x.v.titel, scan: new Date(st.zeit) }), [...belegt].map((p) => String(p).split('/').pop()));
          const ort = String(x.v.ort || 'Sonstiges').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Sonstiges', pfad = `${ort}/${name}`; belegt.add(pfad);
          items.push({ file: new File([bytes], name, { type: 'application/pdf', lastModified: Date.now() }), path: pfad, dirId: null, x, bytes, text: teilText(seiten, x.t), zeilen: x.t.map((i) => (seiten[i]?.ocr ? seiten[i].zeilen : null)) });
        }
        ablageLaeuft = true;
        try { await window.signBatch(items.map(({ file, path, dirId }) => ({ file, path, dirId })), { durable: !!window.PBOriginals?.verifyStored }); }
        finally { ablageLaeuft = false; }
        for (const it of items) {
          const rec = katalog().find((r) => r.path === it.path) || katalog().filter((r) => r.name === it.file.name).sort((x, y) => (y.date || 0) - (x.date || 0))[0];
          if (!rec) { erg.fehler.push(it.path + ': nicht im Katalog'); continue; }
          // Gelesener (geputzter, von dir korrigierter) Text in den gespeicherten Text des Eintrags
          if (it.text.trim() && window.PBOCR?.reindex) { try { window.PBOCR.reindex(rec, { text: it.text, art: 'pdf', ocr: { passes: 1, engine: window.PBOCR.engine + '-lesekern', state: 'read' } }, it.bytes); rec.stapel = { aus: st.name, absender: it.x.v.absender, datum: it.x.v.datum, titel: it.x.v.titel }; if (typeof window.idbPut === 'function') await window.idbPut('catalog', rec); } catch (e) { erg.fehler.push(it.path + ': Text ' + (e?.message || e)); } }
          st.abgelegt = [...(st.abgelegt || []), it.x.j]; erg.briefe++;
          for (const tm of it.x.v.termine || []) if (tm.an && tm.datum) termine.push({ datum: tm.datum, titel: (it.x.v.titel ? it.x.v.titel + ': ' : '') + tm.titel, zitat: tm.zitat, quelle: it.path });
          if (ansicht.kopie) {
            const kname = it.x.v.dateiname || it.file.name;
            const kb = await lesbareKopie(it.bytes, { datum: it.x.v.datum, absender: it.x.v.absender, titel: it.x.v.titel, bereich: it.x.v.ort, scan: new Date(st.zeit) }, it.zeilen, window.PDFLib);
            ordner = await kopieSpeichern(kname, kb, ordner).catch((e) => { erg.fehler.push(kname + ': ' + (e?.message || e)); return ordner; }); erg.kopien.push(kname);
          }
        }
        if (st.abgelegt.length >= st.plan.teile.length) { st.status = 'erledigt'; await stapelLoeschen(st.key, st.n); } else await stapelSchreiben(st);
      }
      if (termine.length && window.PBKalender?.termineEintragen) { status.textContent = 'Termine werden eingetragen …'; erg.termine = await window.PBKalender.termineEintragen(termine).catch((e) => { erg.fehler.push('Kalender: ' + (e?.message || e)); return 0; }); }
    } catch (e) { erg.fehler.push(String(e?.message || e)); }
    ansicht.arbeit = false; ansicht.erg = erg; ansicht.schritt = 'fertig'; malen(); sagen();
    window.dispatchEvent(new CustomEvent('pb:stapel-abgelegt', { detail: erg }));
  }
  function malenErgebnis() {
    const e = ansicht.erg || { briefe: 0, termine: 0, kopien: [], fehler: [] };
    fenster.append(kopf('Stapel prüfen · Fertig'));
    const p = $('p', 'pb-st-info', `${e.briefe} ${e.briefe === 1 ? 'Brief' : 'Briefe'} abgelegt · ${e.termine} ${e.termine === 1 ? 'Termin' : 'Termine'} im Kalender${e.kopien.length ? ` · ${e.kopien.length} lesbare Kopien` : ''}`); p.setAttribute('role', 'status'); p.dataset.stErgebnis = '';
    fenster.append(p);
    if (e.fehler.length) fenster.append($('p', 'pb-st-warn', 'Nicht alles ging: ' + e.fehler.slice(0, 4).join(' · ')));
    const f = $('div', 'pb-st-fuss'), ok = $('button', 'primary', 'Fertig'); ok.type = 'button'; ok.onclick = zu; f.append(ok); fenster.append(f);
  }
  await laden(); malen();
}
/** Lesbare Kopie speichern: Browser mit Ordnerwahl → in den gewählten Ordner; sonst Teilen/Speichern des Geräts; sonst Herunterladen. */
async function kopieSpeichern(name, bytes, ordner) {
  if (window.showDirectoryPicker) {
    ordner = ordner || await window.showDirectoryPicker({ id: 'pb-lesbare-kopien', mode: 'readwrite' });
    const h = await ordner.getFileHandle(name, { create: true }), w = await h.createWritable(); await w.write(bytes); await w.close(); return ordner;
  }
  const file = new File([bytes], name, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return ordner; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return ordner;
}
/** Trennblatt zum Ausdrucken: QR-Code „FA-TRENNBLATT-1“ (aus dem Kern, nie ändern) und Beschriftung. */
async function trennblatt() {
  const P = window.PDFLib; if (!P) throw new Error('pdf-lib fehlt');
  const d = await P.PDFDocument.create(), s = d.addPage([595.28, 841.89]), f = await d.embedFont(P.StandardFonts.HelveticaBold), N = K.TRENNBLATT_QR.length, m = 12, x0 = (595.28 - N * m) / 2, y0 = 470;
  K.TRENNBLATT_QR.forEach((reihe, r) => [...reihe].forEach((c, k) => { if (c === '#') s.drawRectangle({ x: x0 + k * m, y: y0 + (N - 1 - r) * m, width: m, height: m, color: P.rgb(0, 0, 0) }); }));
  s.drawText('TRENNBLATT – Familienakte', { x: 120, y: 760, size: 30, font: f }); s.drawText('Zwischen zwei Briefe legen und mitscannen.', { x: 120, y: 420, size: 14, font: f });
  d.setTitle('Trennblatt'); const b = await d.save();
  return kopieSpeichern('Trennblatt Familienakte.pdf', b, null);
}

/* ---------- Anschluss: Karte unter „Dateien hinzufügen“, Meldung überall, mehrseitige PDFs beim Hereinkommen ---------- */
let ablageLaeuft = false;
function karte() {
  const host = document.getElementById('panel-intake'); if (!host || document.getElementById('pbStapelKarte')) return;
  // Klaus (Gerätetest 1.0.52): „Hinzufügen“ hat EINE Überschrift und EIN ⓘ – die Karte trägt keine eigene Überschrift und kein eigenes ⓘ;
  // ihre Erklärung steht hinter dem vorhandenen ⓘ (import-drop).
  const k = $('section', 'card pb-stapel-karte'); k.id = 'pbStapelKarte'; k.setAttribute('aria-label', 'Stapel prüfen');
  const h = $('p', 'pb-st-titel'); h.append($('b', '', 'Stapel prüfen'), document.createTextNode(' · ein PDF mit mehreren Briefen trennen und einordnen'));
  const erklaerung = 'Stapel prüfen: ein PDF vom Scanner mit mehreren Briefen (auch 30 Stapel und mehr) – die App putzt jede Seite, liest sie, trennt die Briefe (Trennblatt = sicher, sonst Vorschlag) und schlägt Ort, Titel, Datum, Absender und Termine vor, im Hintergrund, Seite für Seite. Dann prüfst du und legst ab. Ohne deine Bestätigung wird nichts abgelegt; das Original bleibt.';
  const hilfeSetzen = () => { const z = host.querySelector('[data-pb-help-content="import-drop"]'); if (z && !z.querySelector('.pb-st-erklaerung')) z.append($('p', 'pb-st-erklaerung', erklaerung)); };
  hilfeSetzen(); setTimeout(hilfeSetzen, 1500);
  const zeile = $('div', 'btnrow');
  const inp = $('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf'; inp.multiple = true; inp.hidden = true; inp.dataset.stDatei = '';
  const ord = $('input'); ord.type = 'file'; ord.multiple = true; ord.hidden = true; ord.setAttribute('webkitdirectory', ''); ord.dataset.stOrdner = '';
  const w = $('button', 'primary', 'PDF-Stapel wählen …'); w.type = 'button'; w.onclick = () => inp.click();
  const o = $('button', 'ghost', 'Ordner wählen …'); o.type = 'button'; o.onclick = () => ord.click();
  const tb = $('button', 'ghost', 'Trennblatt drucken'); tb.type = 'button'; tb.onclick = () => trennblatt().catch((e) => melden('Trennblatt: ' + (e?.message || e)));
  const nimm = async (el) => { const f = [...el.files].sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, 'de', { numeric: true })); el.value = ''; const n = await hinzufuegen(f, 'tipp'); melden(n ? `${n} ${n === 1 ? 'Stapel wird' : 'Stapel werden'} im Hintergrund vorbereitet.` : 'Keine neue PDF gewählt.'); };
  inp.onchange = () => nimm(inp); ord.onchange = () => nimm(ord);
  zeile.append(w, o, tb, inp, ord);
  const st = $('p', 'pb-st-stand'); st.setAttribute('role', 'status'); st.setAttribute('aria-live', 'polite');
  const bar = $('div', 'pb-st-balken'); const fuell = $('i'); bar.append(fuell);
  const ak = $('div', 'btnrow');
  const abb = $('button', 'ghost', 'Abbrechen'); abb.type = 'button'; abb.dataset.stAbbrechen = ''; abb.onclick = abbrechen;
  const fort = $('button', 'ghost', 'Fortsetzen'); fort.type = 'button'; fort.dataset.stFortsetzen = ''; fort.onclick = () => laufen();
  const bereit = $('button', 'primary', ''); bereit.type = 'button'; bereit.dataset.stBereit = ''; bereit.onclick = () => pruefen();
  const raus = $('button', 'ghost', ''); raus.type = 'button'; raus.hidden = true; raus.dataset.stWeg = ''; raus.onclick = () => ueberzaehligeEntfernen();
  ak.append(abb, fort, bereit, raus);
  k.append(h, zeile, st, bar, ak);
  (host.querySelector('#drop') || host).after(k);
  const neu = async () => {
    const n = await bereiteBriefe().catch(() => 0), weg = await ueberzaehlige().catch(() => []), offen = (await offeneStapel().catch(() => [])).some((s) => s.status === 'wartet' || s.status === 'liest');
    st.textContent = zustand.text || (n ? '' : offen ? 'Angehalten – „Fortsetzen“ macht dort weiter.' : '');
    bar.hidden = !zustand.laeuft; fuell.style.width = zustand.n ? (zustand.i / zustand.n * 100).toFixed(1) + '%' : '0%';
    abb.hidden = !zustand.laeuft; fort.hidden = zustand.laeuft || !offen;
    bereit.hidden = !n || zustand.laeuft && !n; bereit.textContent = `${n} ${n === 1 ? 'Brief' : 'Briefe'} bereit zum Prüfen`;
    raus.hidden = !weg.length; raus.textContent = wegWort(weg.length);
    chip(n, weg.length);
  };
  hoerer.add(() => { void neu(); }); void neu();
}
function chip(n, weg = 0) {
  let c = document.getElementById('pbStapelMeldung');
  if (!(n || weg) || fenster) { c?.remove(); return; }
  if (!c) { c = $('button', 'pb-stapel-meldung'); c.id = 'pbStapelMeldung'; c.type = 'button'; document.body.append(c); }
  c.onclick = () => (n ? pruefen() : ueberzaehligeEntfernen());
  c.textContent = n ? `${n} ${n === 1 ? 'Brief' : 'Briefe'} bereit zum Prüfen` : wegWort(weg);
}
/** Mehrseitige PDFs, die über die vorhandenen Wege hereinkommen (Hinzufügen, Teilen, Eingang, Mail-Anhang), werden mitgeprüft. */
function anschliessen() {
  const alt = window.signBatch; if (typeof alt !== 'function' || alt.__stapel) return;
  const neu = async function (items, options) {
    const erg = await alt.apply(this, arguments);
    // Vom Datei-Organizer fertig Getrenntes und Sortiertes nicht noch einmal trennen und lesen (1.0.79).
    if (!ablageLaeuft && !options?.sammlung?.fertigSortiert) {
      const pdfs = (items || []).map((x) => x && x.file).filter((f) => f && (/\.pdf$/i.test(f.name || '') || f.type === 'application/pdf'));
      if (pdfs.length) void (async () => {
        const lib = await pdfjs().catch(() => null); if (!lib) return; const mehr = [];
        for (const f of pdfs) { try { const d = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false }).promise; if (d.numPages > 1) mehr.push(f); await d.destroy(); } catch {} }
        if (mehr.length) await hinzufuegen(mehr, 'eingang');
      })();
    }
    return erg;
  };
  neu.__stapel = true; window.signBatch = neu;
}
window.PBStapel = Object.freeze({ hinzufuegen, laufen, abbrechen, pruefen, bereiteBriefe, trennblatt, stand: () => ({ ...zustand, abbruch: undefined }), _alle: alleStapel, _vorschlag: briefVorschlag });
const start = async () => {
  karte(); anschliessen(); new MutationObserver(karte).observe(document.body, { childList: true, subtree: false });
  const a = await alleStapel().catch(() => []);
  if (a.some((s) => s.status === 'liest')) { zustand.angehalten = true; zustand.text = 'Angehalten – die gelesenen Seiten sind gemerkt. „Fortsetzen“ macht dort weiter.'; }
  sagen();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
}
