// Kalender in Private Brain Pro (Klaus 04.12.2026: „Du hast nicht ganz alles richtig rüber kopiert … Notizen, Tagebuch, App-Glocke und das
// Ganze sieht völlig anders aus.“): die UNVERÄNDERTEN Ansichten der Familienakte – die Seite „Fristen und Aufgaben“ (ReminderCenter mit
// „Mein Kalender“, Zählern, „Frist oder Aufgabe anlegen“, offenen und erledigten Punkten, Papierkorb, „Kalender verbinden“), das eine
// Eingabefenster (NotizFensterHost), die App-Glocke. Hier steht nur das Gestell, nach dem Muster der Privaten Akte (src/kalender-seite.tsx):
// Tresor öffnen, Register lesen, Ansichten hinstellen. Gebaut mit esbuild aus Meine-Familienakte @ Pin (tools/kalender-rahmen-bauen.mjs)
// nach assets/kalender-rahmen/; nie das Bündel von Hand ändern.
//
// Benannte Abweichungen (nur im Bau, die Quellen der Familienakte bleiben Zeichen für Zeichen):
//  1. ReminderCenter ist in app/health-portal.tsx nicht exportiert – der Bau hängt an genau diese Datei die Zeile `export { ReminderCenter };`.
//  2. lib/demo-workspace.ts wird durch kalender-rahmen/arbeitsbereich.ts ersetzt: eigener Name des Browser-Tresors („PrivatBrainPro:…“),
//     sonst teilte sich die Web-App auf github.io den Speicher mit der Familienakte und der Privaten Akte (gleicher Ursprung).
import { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { akteFuerAbgleich, akteNachAbgleichSchreiben, browserVault, readLocalVaultData, updateLocalScheduleStatus } from "@fa/app/local-vault.ts";
import { AppGlocke, meinKalenderOeffnen } from "@fa/app/mein-kalender.tsx";
import { KalenderAnmeldeHinweis, KalenderFragenHost, kalenderJetzt, useKalenderAutoAbgleich } from "@fa/app/kalender-karte.tsx";
import { aktualisiererSetzen } from "@fa/app/start-aktualisieren.tsx";
import { anmeldeRueckkehr } from "@fa/app/kalender-anbieter.ts";
import { NotizFensterHost } from "@fa/app/notiz-knopf.tsx";
import { MemoryBearbeiten } from "@fa/app/memory-bearbeiten.tsx";
import { NotizLoeschen } from "@fa/app/loesch-knopf.tsx";
import { AugeKnopf, FlachText, KnopfLeiste, StiftKnopf } from "@fa/app/flach-zeile.tsx";
import { PageDialogHost } from "@fa/app/page-dialogs.tsx";
import { klappOeffnen } from "@fa/app/klapp.tsx";
import { ReminderCenter } from "@fa/app/health-portal.tsx";
import { memoryData, STIMMUNGEN } from "@fa/lib/family-memory.ts";
import type { FamilyRecordUnion, FamilyRelation } from "@fa/lib/family-data-model.ts";

type Stand = { handle: FileSystemDirectoryHandle | null; records: FamilyRecordUnion[]; relations: FamilyRelation[] };
type Meldung = { kind: "success" | "error" | "info"; text: string; knopf?: { text: string; ereignis: string } };
const frage = new URLSearchParams(location.search);
const NUR_GLOCKE = frage.get("nur") === "glocke";
const kanal = typeof BroadcastChannel === "function" ? new BroadcastChannel("pb-kalender") : null;
/** Der Seite darüber (Private Brain Pro, gleicher Ursprung) etwas melden. */
const anPB = (typ: string, detail?: unknown) => { try { if (parent !== window) { const P = parent as unknown as typeof window; P.dispatchEvent(new P.CustomEvent(typ, { detail })); } } catch { /* ohne Hülle geöffnet */ } };
const aufgabenZu = (s: Stand, id: string) => s.records.filter((r) => (r.recordType === "task" || r.recordType === "deadline") && r.status !== "erledigt" && s.relations.some((rel) => rel.fromId === r.id && rel.toId === id));
const zuDemTagebuch = () => { klappOeffnen("tagebuch"); window.setTimeout(() => document.getElementById("pb-tagebuch")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };

/* „Internet für die App ist aus“ (Brief Private Akte 04.12.): die Familienakte wertet ein fehlendes window.PBNetwork als „aus“. In der App
   gibt es PBNetwork in der Seite darüber (native/native-network.js) – das wird genommen; in der Web-App ein kleines nach navigator.onLine. */
(() => {
  const w = window as unknown as { PBNetwork?: unknown };
  let oben: unknown = null; try { oben = parent !== window ? (parent as unknown as { PBNetwork?: unknown }).PBNetwork : null; } catch { /* fremder Rahmen */ }
  if (oben) { w.PBNetwork = oben; return; }
  const n = { ready: true, offline: !navigator.onLine };
  const neu = () => { n.offline = !navigator.onLine; window.dispatchEvent(new CustomEvent("pb:network", { detail: { ...n } })); };
  addEventListener("online", neu); addEventListener("offline", neu); w.PBNetwork = n;
})();

/* Farben von Private Brain Pro über den Ansichten der Familienakte (Muster Private Akte rahmen/kalender-thema.css): nur Farben, aus dem
   gewählten Thema der Seite darüber; Aufbau, Maße und Lage bleiben die der Familienakte. */
function themaUebernehmen() {
  let oben: HTMLElement | null = null; try { oben = parent !== window ? parent.document.documentElement : null; } catch { /* fremder Rahmen */ }
  if (!oben) return;
  const s = getComputedStyle(oben), v = (n: string) => s.getPropertyValue(n).trim(), r = document.documentElement;
  const acc = v("--acc"), ink = v("--ink"), bg = v("--bg"), card = v("--card"), card2 = v("--card2"), line = v("--line"), mut = v("--mut");
  if (!acc) return;
  const setz = (k: string, w: string) => { if (w) r.style.setProperty(k, w); };
  setz("--teal", acc); setz("--navy-2", acc); setz("--navy", ink); setz("--ink", ink); setz("--canvas", bg); setz("--paper", card);
  setz("--teal-soft", card2); setz("--blue-soft", card2); setz("--line", line); setz("--muted", mut);
  r.dataset.pbTheme = oben.getAttribute("data-pb-theme") || ""; r.lang = oben.lang || "de";
  if (oben.getAttribute("data-theme") === "dunkel") r.dataset.dunkel = "ja"; else delete r.dataset.dunkel;
}
themaUebernehmen();
try { if (parent !== window) new MutationObserver(themaUebernehmen).observe(parent.document.documentElement, { attributes: true, attributeFilter: ["data-pb-theme", "data-theme", "lang"] }); } catch { /* ohne Hülle */ }

/* ---------- Backup des Tresors (native/native-sicherung.js) und Übernahme aus 1.0.69 ---------- */
// Was mitgeht: Termine, Fristen, Aufgaben, Erinnerungen, Tagebuch und Notizen samt Verknüpfungen, aus dem Speicher der Familienakte
// (akteFuerAbgleich). Einlesen ergänzt nur (neue Kennung → dazu; gleiche Kennung → die jüngere Fassung) und schreibt über
// akteNachAbgleichSchreiben – beides Wege der Familienakte, nicht nachgebaut. Fotos zu Notizen (Dateien) gehen nicht mit (benannte Grenze).
const TERMIN_ARTEN = new Set(["task", "deadline", "reminder"]);
/** Zum Kalender gehören Termine, Fristen, Aufgaben, Erinnerungen und die Einträge des Tagebuchs (in der Familienakte „event“ mit memoryVersion). */
const zumKalender = (r: FamilyRecordUnion) => TERMIN_ARTEN.has(r.recordType) || Boolean(memoryData(r));
/** 1.0.69 (eigener Nachbau) legte Tagebuch und Notiz als recordType „memory“ ab: in die Form der Familienakte bringen; Gelöschtes bleibt weg. */
function ausV1(r: FamilyRecordUnion): FamilyRecordUnion | null {
  const d = (r?.data || {}) as Record<string, unknown>;
  if (d.geloeschtAm) return null;
  if ((r.recordType as string) !== "memory") return r;
  const text = String(d.text || d.title || ""), stimmung = Number(d.stimmung);
  return { ...r, recordType: "event", data: { title: String(d.title || text).slice(0, 120), eventAt: String(d.eventAt || r.createdAt), memoryVersion: 1, captureType: "text", originalText: text,
    lifeArea: "Archiv", eventType: d.art === "tagebuch" ? "Tagebuch" : "Notiz", sensitive: false, confidence: "bestätigt", statements: [], openPoint: null, tags: [], media: [], assistantSummary: "",
    ...(stimmung >= 1 && stimmung <= 5 ? { stimmung } : {}) } } as unknown as FamilyRecordUnion;
}
type Schnappschuss = { app: string; art: "kalender"; v: 2; created: number; records: FamilyRecordUnion[]; relations: FamilyRelation[] };
async function schnappschuss(): Promise<string> {
  const { akte } = await akteFuerAbgleich(await browserVault()) as unknown as { akte: { records: FamilyRecordUnion[]; relations: FamilyRelation[] } };
  const records = (akte.records || []).filter(zumKalender);
  const ids = new Set(records.map((r) => r.id));
  const relations = (akte.relations || []).filter((rel) => ids.has(rel.fromId) || ids.has(rel.toId));
  return JSON.stringify({ app: "private-brain-pro", art: "kalender", v: 2, created: Date.now(), records, relations } satisfies Schnappschuss);
}
/** Ein Eintrag aus einer Sicherung bekommt die Pflichtfelder der Familienakte, falls sie fehlen (die Ansichten rechnen damit). */
function ganz(r: FamilyRecordUnion): FamilyRecordUnion {
  const jetzt = new Date().toISOString(), x = r as unknown as Record<string, unknown>;
  return { ...r, createdAt: typeof x.createdAt === "string" ? x.createdAt : jetzt, updatedAt: typeof x.updatedAt === "string" ? x.updatedAt : jetzt,
    status: typeof x.status === "string" ? x.status : "offen", source: typeof x.source === "string" ? x.source : "Private Brain Pro", notes: typeof x.notes === "string" ? x.notes : null } as FamilyRecordUnion;
}
/** Ergänzt nur. Nimmt v2 (dieses Gestell) und v1 (1.0.69: {eintraege: [...]}, Einträge schon in der Form der Familienakte). */
async function einlesen(text: string | object, grund = "Backup des Tresors eingelesen"): Promise<number> {
  const d = (typeof text === "string" ? JSON.parse(text) : text) as Partial<Schnappschuss> & { eintraege?: FamilyRecordUnion[] };
  const neuR = (Array.isArray(d.records) ? d.records : Array.isArray(d.eintraege) ? d.eintraege.map((r) => r && r.data ? ausV1(r) : null) : [])
    .filter((r): r is FamilyRecordUnion => Boolean(r && typeof r.id === "string" && r.data && zumKalender(r))).map(ganz);
  const neuRel = Array.isArray(d.relations) ? d.relations.filter((x) => x && typeof x.id === "string") : [];
  if (!neuR.length && !neuRel.length) return 0;
  const handle = await browserVault();
  const { akte, revision } = await akteFuerAbgleich(handle) as unknown as { akte: { records: FamilyRecordUnion[]; relations: FamilyRelation[] }; revision: number };
  const records = [...(akte.records || [])], relations = [...(akte.relations || [])];
  const da = new Map(records.map((r, i) => [r.id, i]));
  let neu = 0, geaendert = 0;
  for (const r of neuR) {
    const i = da.get(r.id);
    if (i === undefined) { records.push(r); da.set(r.id, records.length - 1); neu++; }
    else if (String((r as { updatedAt?: string }).updatedAt || "") > String((records[i] as { updatedAt?: string }).updatedAt || "")) { records[i] = r; geaendert++; }
  }
  const relDa = new Set(relations.map((x) => x.id));
  for (const x of neuRel) if (!relDa.has(x.id)) { relations.push(x); relDa.add(x.id); geaendert++; }
  if (!neu && !geaendert) return 0;
  await akteNachAbgleichSchreiben(handle, { ...akte, records, relations } as never, revision, "Kalender ergänzt", `${grund}: ${neu} neu, ${geaendert} aktualisiert`);
  // Der andere Rahmen hört auf den Kanal; dieser hier (BroadcastChannel meldet sich nicht selbst) auf das Ereignis.
  kanal?.postMessage("neu"); window.dispatchEvent(new Event("pb-kalender-neu")); anPB("pb:kalender-geaendert");
  return neu;
}
async function anzahl(): Promise<number> { const d = await readLocalVaultData(await browserVault()); return d.records.filter((r) => zumKalender(r) && r.status !== "archiviert").length; }
/** 1.0.69 legte den Kalender in localStorage `pb_kalender_v1` ab: einmal übernehmen, die alte Ablage bleibt unangetastet. */
const ALT = "pb_kalender_v1", ALT_UEBERNOMMEN = "pb_kalender_v1_uebernommen";
async function altUebernehmen() {
  try {
    if (localStorage.getItem(ALT_UEBERNOMMEN)) return;
    const alt = JSON.parse(localStorage.getItem(ALT) || "null");
    const eintraege = Array.isArray(alt) ? alt : Array.isArray(alt?.eintraege) ? alt.eintraege : [];
    if (eintraege.length) await einlesen({ eintraege }, "Übernommen aus Private Brain Pro 1.0.69");
    localStorage.setItem(ALT_UEBERNOMMEN, new Date().toISOString());
  } catch (g) { console.warn("Kalender 1.0.69 nicht übernommen:", g); }
}
(window as unknown as { PBKalenderDaten?: unknown }).PBKalenderDaten = Object.freeze({ schnappschuss, einlesen, anzahl });

function Seite() {
  const [stand, setStand] = useState<Stand>({ handle: null, records: [], relations: [] });
  const [fehler, setFehler] = useState("");
  const [meldung, setMeldung] = useState<Meldung | null>(null);
  const [fokus, setFokus] = useState<string | null>(null);
  const [auf, setAuf] = useState<string | null>(null);
  const [aendern, setAendern] = useState<string | null>(null);
  const laden = useCallback(async (melden = true) => {
    try { const handle = await browserVault(), d = await readLocalVaultData(handle); setStand({ handle, records: d.records, relations: d.relations }); setFehler("");
      if (melden) { kanal?.postMessage("neu"); anPB("pb:kalender-geaendert"); } }
    catch (g) { setFehler(g instanceof Error ? g.message : String(g)); }
  }, []);
  useEffect(() => { void altUebernehmen().then(() => laden(false)); }, [laden]);
  // Der andere Rahmen (Glocke bzw. Seite) hat etwas geändert: neu lesen, ohne selbst wieder zu melden.
  useEffect(() => { const an = () => void laden(false); kanal?.addEventListener("message", an); window.addEventListener("pb-kalender-neu", an);
    return () => { kanal?.removeEventListener("message", an); window.removeEventListener("pb-kalender-neu", an); }; }, [laden]);
  const aktualisieren = useCallback(() => laden(true), [laden]);
  useKalenderAutoAbgleich(NUR_GLOCKE ? null : stand.handle, stand.records, stand.relations, aktualisieren, setMeldung);
  // Runder Knopf „Aktualisieren“ am Kalender (Familienakte 2.28.106): dort meldet health-portal an, was er tut – hier diese Seite, sonst bliebe er stumm.
  useEffect(() => {
    const handle = stand.handle; if (!handle || NUR_GLOCKE) return;
    aktualisiererSetzen(async () => {
      try { const k = await kalenderJetzt(handle); await laden(true); setMeldung(k ? { kind: k.fehler ? "error" : "success", text: k.text } : { kind: "info", text: "Kein Kalender verbunden – unten „Kalender verbinden“." }); }
      catch (g) { setMeldung({ kind: "error", text: `Kalender: ${g instanceof Error ? g.message : String(g)}` }); }
    });
    return () => aktualisiererSetzen(null);
  }, [stand.handle, laden]);
  useEffect(() => { if (!meldung) return; anPB("pb:kalender-meldung", meldung); const t = window.setTimeout(() => setMeldung(null), 8000); return () => window.clearTimeout(t); }, [meldung]);
  // Einstieg aus der Seite darüber: ?tag=JJJJ-MM-TT&id=… (Glocke „Ansehen“), Nachricht pb-kalender-tag.
  useEffect(() => {
    if (!stand.handle || NUR_GLOCKE) return;
    const tag = frage.get("tag"); if (tag) meinKalenderOeffnen(tag, frage.get("id") || undefined);
    const an = (ev: MessageEvent) => { if (ev.origin !== location.origin) return; const d = ev.data || {}; if (d.typ === "pb-kalender-tag" && typeof d.tag === "string") meinKalenderOeffnen(d.tag, d.id || undefined); };
    addEventListener("message", an); return () => removeEventListener("message", an);
  }, [stand.handle]);
  const glocke = <AppGlocke records={stand.records} relations={stand.relations}
    onOeffnen={(z) => anPB("pb:kalender-oeffnen", { tag: new Date(z.beginn).toLocaleDateString("sv-SE"), id: z.recordId })}
    onErledigt={async (z) => { if (stand.handle) { await updateLocalScheduleStatus(stand.handle, z.recordId, "erledigt"); await laden(true); } }}/>;
  const tagebuch = useMemo(() => stand.records.filter((r) => memoryData(r) && r.status !== "archiviert").sort((a, b) => memoryData(b)!.eventAt.localeCompare(memoryData(a)!.eventAt)), [stand.records]);
  if (NUR_GLOCKE) return glocke;
  const bearbeitet = aendern ? stand.records.find((r) => r.id === aendern) || null : null;
  // onGo der Familienakte: in Private Brain gibt es nur diese Seite. Termine springen hin, Tagebuch in den Kasten unten, anderes bleibt stehen.
  const geh = (seite: string, ziel?: string) => { if (seite === "reminders" && ziel) { setFokus(ziel); window.setTimeout(() => document.getElementById(`termin-${ziel}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); } else if (seite === "memory") zuDemTagebuch(); };
  const zeile = (r: FamilyRecordUnion) => { const d = memoryData(r)!, offen = auf === r.id, st = d.stimmung ? STIMMUNGEN.find((x) => x.wert === d.stimmung) : undefined;
    return <li key={r.id} data-pb-tagebuch-eintrag={r.id} className={offen ? "offen" : undefined}><div className="fz-kopf fz-voll">
      <span className="mk-zeit">{st ? <span aria-label={`Stimmung: ${st.wort}`}>{st.zeichen} </span> : null}{new Date(d.eventAt).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</span>
      <span className="mk-text"><strong><FlachText text={d.title} ganz={offen}/></strong>{offen && d.originalText && d.originalText !== d.title && <small>{d.originalText}</small>}</span>
      <KnopfLeiste titel={d.title}>
        {stand.handle && <StiftKnopf titel={d.title} onClick={() => setAendern(r.id)}/>}
        {stand.handle && <NotizLoeschen id={r.id} titel={d.title} vaultHandle={stand.handle} onGeloescht={async (text) => { await laden(true); setMeldung({ kind: "success", text }); }}/>}
        <AugeKnopf offen={offen} titel={d.title} onClick={() => setAuf(offen ? null : r.id)}/>
      </KnopfLeiste></div></li>; };
  return <div className="app-shell pb-kalender">
    <main className="site-main">
      {fehler && <p className="form-error" role="alert" data-pb-kal-fehler>{fehler}</p>}
      <KalenderAnmeldeHinweis vaultHandle={stand.handle} records={stand.records} relations={stand.relations} onRefresh={aktualisieren} onNotice={setMeldung}/>
      <KalenderFragenHost vaultHandle={stand.handle} onRefresh={aktualisieren} onNotice={setMeldung}/>
      {meldung && <p className={meldung.kind === "error" ? "form-error" : "erledigt-meldung"} role="status" data-pb-kal-meldung>{meldung.text}{meldung.knopf && <> <button type="button" className="text-link" onClick={() => window.dispatchEvent(new Event(meldung.knopf!.ereignis))}>{meldung.knopf.text}</button></>}</p>}
      <ReminderCenter vaultHandle={stand.handle} records={stand.records} relations={stand.relations} documents={[]} focusId={fokus}
        onRefresh={aktualisieren} onGo={geh as never} onNotice={setMeldung as never}/>
      {/* „Alle Tagebucheinträge ›“ im Eingabefenster: in der Familienakte eine eigene Seite, hier ein Kasten (wie in der Privaten Akte). */}
      <section className="card" id="pb-tagebuch"><details data-klapp="tagebuch"><summary><strong>Tagebuch und Notizen ({tagebuch.length})</strong></summary>
        {tagebuch.length ? <ul className="mk-liste" data-pb-tagebuch>{tagebuch.map(zeile)}</ul> : <div className="empty-state">Noch kein Eintrag.</div>}</details></section>
      {bearbeitet && stand.handle && memoryData(bearbeitet) && <MemoryBearbeiten event={bearbeitet} data={memoryData(bearbeitet)!} aufgaben={aufgabenZu(stand, bearbeitet.id)} vaultHandle={stand.handle}
        onZu={() => setAendern(null)} onGespeichert={async (text) => { await laden(true); setMeldung({ kind: "success", text: text || "Notiz gespeichert." }); }}/>}
      <NotizFensterHost vaultHandle={stand.handle} records={stand.records} relations={stand.relations}
        onGespeichert={async (text) => { await laden(true); setMeldung({ kind: "success", text }); }} onFehler={(text) => setMeldung({ kind: "error", text })}
        onKalender={(tag) => meinKalenderOeffnen(tag)} onTagebuch={zuDemTagebuch}/>
      <PageDialogHost/>
    </main>
  </div>;
}

// Nur die Glocke (unsichtbarer Rahmen in Private Brain Pro): der Seite darüber sagen, wann sie läutet, damit sie den Rahmen zeigt.
if (NUR_GLOCKE) {
  document.documentElement.classList.add("pb-nur-glocke");
  let an = false;
  new MutationObserver(() => { const jetzt = Boolean(document.querySelector("[data-app-glocke]")); if (jetzt !== an) { an = jetzt; anPB("pb:kalender-glocke", { an }); } }).observe(document.body, { childList: true, subtree: true });
}
// Das Anmeldefenster (Google, Microsoft) kehrt auf diese Seite zurück: dann nur das Ergebnis weitergeben und schließen.
if (!anmeldeRueckkehr()) createRoot(document.getElementById("pb-kalender")!).render(<Seite/>);
