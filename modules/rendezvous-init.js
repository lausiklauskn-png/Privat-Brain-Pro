/*
 * Private Brain — Rendezvous-Init (Modul 23, Modus A + Identitäts-Erzeuger).
 *
 * App-eigener Klebstoff (NICHT byte-kopiert) nach dem Rezept des Skills
 * `saubere-netz-anmeldung`. Die Bedien-Oberfläche (Verbinden/Wer ist im Raum?/
 * Fragen/Briefkasten/KI-Richter) ist seit 2026-10-21 das Mycel-Fenster des Kanons,
 * `modules/23_rendezvous_ui.js` (byte-1:1). Es dockt seine 🌐-Pille in den Platz
 * `[data-sbkim-mycel-platz]` der Kopfleiste, lässt sich herausziehen, zur Pille
 * minimieren und mit ✕ bis zum Neuladen ausblenden. Das frühere app-eigene
 * `net-widget.js` ist damit abgelöst.
 *
 *   - Modus A (SbkimRendezvous.init … ensureIdentity:true): sanft, automatisch
 *     beim Mount, idempotent, NICHT zerstörend, KEINE Netz-Aktion — sichert die
 *     eigene Schublade `sbkim_privatbrain` + eine stabile Identität.
 *   - createIdentity: erzeugt (nur bei Bedarf, im Verbinden-Fluss) die Spore aus
 *     Modul 02/03 mit Modell-Ladebalken (dispatcht `sbkim:embedding-progress`,
 *     die das Netz-Werkzeug anzeigt).
 *   - Antworten: der Katalog beantwortet Fragen nur im eigenen Netz, öffentlich nie.
 *   - Gerätename: frei wählbarer Anzeige-Name (nur Anzeige, NICHT in die Spore) —
 *     der Raum-/Karten-Name wird „App · Gerätename", die signierte Identität
 *     behält CFG.nodeName.
 *
 * Verfassungstreu: alles nutzer-ausgelöst, kein Dauer-Piepser, `init()` baut
 * nichts ins Netz auf (Empfangsmodus). Fail-soft: fehlt ein Modul/Netz, bleibt
 * die App voll nutzbar — nur der Netz-Knopf meldet ehrlich, was fehlt.
 */
(function () {
  "use strict";

  var DB_SUFFIX = "privatbrain";
  var CFG = {
    nodeName: "Private Brain",
    domain: "Privates Daten-Gehirn",
    endpoint: "https://lausiklauskn-png.github.io/Privat-Brain/",
    nodeType: "hybrid",
    domainDescription: "Private Brain — dein privates zweites Gehirn: durchsucht deine eigenen Daten (Mails, Dokumente, Fotos, Notizen) nach Bedeutung, offline, ohne dass Originale bewegt werden. Es liest jede Datei einmal, behält nur einen winzigen Bedeutungs-Katalog aus Vektor, Steckbrief und Zeiger aufs Original und lässt die Originale unangetastet — liest nur, schlägt vor, bewegt nichts. Diese App ist zugleich ein eigenständiger Knoten im SBKIM-Mycel: Semantisches Bidirektionales KI-Matching nach der offenen Spezifikation aus dem Sage-Protokol. Sie trägt eine eigene Ed25519-Identität, kündigt sich mit einer signierten Spore an und findet über ihren Bedeutungs-Vektor andere Knoten des Netzes — server-los, ohne Konto, der private Schlüssel bleibt im Browser. SBKIM, Mycel, Knoten, Spore, Sage-Protokol, semantisches Matching.",
    domainKeywords: ["Datei", "Dokument", "Bedeutungssuche", "Mail", "Foto", "Notiz", "privat", "Ordnung", "Katalog"],
  };

  // Gerätename (frei wählbarer Anzeige-Name) — nur Anzeige, NICHT in die Spore
  // (kein Re-Sign): der Raum-/Karten-Name wird "App · Gerätename", die signierte
  // Identität behält CFG.nodeName. SICHERHEIT: Name ist ein Hinweis, kein Vertrauen.
  function geraetename() { try { return (localStorage.getItem("sbkim_geraetename") || "").trim().slice(0, 40); } catch (_e) { return ""; } }
  // Alle Namensfelder der Seite gleichziehen. Eine App darf mehrere haben (Panel +
  // eigenes Feld in den Einstellungen); sie schreiben denselben Speicher und dürfen
  // beim Tippen nicht auseinanderlaufen. Programmatisches Setzen von .value löst
  // kein "input" aus — deshalb keine Schleife.
  function syncGeraetenameFields() {
    try {
      var v = geraetename();
      var list = document.querySelectorAll("[data-sbkim-geraetename]");
      for (var i = 0; i < list.length; i++) { if (list[i].value !== v) list[i].value = v; }
    } catch (_e) {}
  }
  // NETZWEITE BAUREGEL (INTERFACES §11.7): jeder Knoten mit Verbinden-Panel trägt
  // das Gerätenamen-Feld IM Panel. Der Einbau hängt sich an das geteilte Panel
  // (#sbkim-rdv-panel) — kein index.html-Eingriff, und NIEMALS in die byte-kopierte
  // Panel-Datei schreiben (Drift-Guard).
  function injectGeraetenameField() {
    function tryInject() {
      var panel = document.getElementById("sbkim-rdv-panel");
      if (!panel) return false;
      // Erkennungs-Marke statt fester id, und bewusst NUR im Panel gesucht: ein
      // app-eigenes Feld an anderer Stelle bleibt erlaubt (es zieht per
      // syncGeraetenameFields mit), aber im Panel steht nie ein zweites.
      if (panel.querySelector("[data-sbkim-geraetename]")) return true;
      var wrap = document.createElement("div");
      wrap.style.cssText = "margin:8px 0;display:flex;gap:6px;align-items:center;flex-wrap:wrap";
      var lab = document.createElement("span"); lab.textContent = "🏷️ Gerätename:"; lab.style.cssText = "color:#9aa7b6;font-size:.85rem";
      var inp = document.createElement("input"); inp.id = "sbkim-geraetename"; inp.type = "text"; inp.maxLength = 40;
      inp.setAttribute("data-sbkim-geraetename", "1");
      inp.placeholder = "z. B. Klaus-Handy (frei wählbar)"; inp.value = geraetename();
      inp.style.cssText = "flex:1;min-width:120px;padding:4px 6px;border-radius:6px;border:1px solid #33414f;background:#0d1520;color:#dfeaf2;font:inherit";
      inp.title = "Nur ein Anzeige-Hinweis, kein Vertrauens-Beweis — die Kennung bleibt daneben.";
      inp.addEventListener("input", function () {
        try { localStorage.setItem("sbkim_geraetename", String(inp.value || "").trim().slice(0, 40)); } catch (_e) {}
        try { window.dispatchEvent(new CustomEvent("sbkim:geraetename-changed")); } catch (_e) {}
      });
      wrap.appendChild(lab); wrap.appendChild(inp);
      panel.insertBefore(wrap, panel.children[1] || null);
      return true;
    }
    if (tryInject()) return;
    try { var mo = new MutationObserver(function () { if (tryInject()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); } catch (_e) {}
  }
  function displayNodeName() { var g = geraetename(); return g ? (CFG.nodeName + " · " + g) : CFG.nodeName; }

  // ---- app-eigener Identitäts-Erzeuger (Spore aus Modul 02/03, mit %-Balken) ----
  function createIdentity() {
    if (!window.SbkimEmbedding || !window.SbkimSpore) {
      return Promise.reject(new Error("Bedeutungs-Modell/Spore (Modul 02/03) nicht geladen."));
    }
    return window.SbkimEmbedding.init()
      .then(function () { return window.SbkimEmbedding.embedPassage(CFG.domainDescription + ". " + CFG.domainKeywords.join(", ")); })
      .then(function (vec) {
        return window.SbkimSpore.generateOwnSpore({
          domain: CFG.domain, endpoint: CFG.endpoint, nodeType: CFG.nodeType, nodeName: CFG.nodeName,
          domainDescription: CFG.domainDescription, domainKeywords: CFG.domainKeywords, domainVector: Array.from(vec),
        });
      });
  }

  // ---- Antworten im Netz (Bauregel „Netz und Inhalte“, Sage docs/BAUREGEL_NETZ_UND_INHALTE.md; Klaus 28.12.2026: öffentlich nur, was die App ist und kann) ----
  // Der Katalog antwortet NUR im eigenen Netz (Modul 23 `_meta.network === "eigen"`) und nur bei offenem Speicherort und Pro-Tresor,
  // bei jeder Frage neu geprüft, vor UND nach dem Suchen. Öffentlich gibt es nur die Karte mit der App-Beschreibung.
  // Der Bestand steht deshalb nie in Modul 04 (setLocalCorpus): dort läse ihn auch Modul 05 (listenNostr) und die Membran (Modul 15), und er
  // bliebe nach „Antworten: aus“ liegen. Er geht je Frage als `corpus` mit und nur an den `match`, den allein Modul 23 bekommt.
  var AW = {
    oeffentlich: ["Öffentlich antwortet Private Brain nie aus deinen Unterlagen. Antworten gibt es nur im eigenen Netz (Chefcode in den Einstellungen).",
      "In public, Private Brain never answers from your files. Answers are only given in your own network (boss code in the settings).",
      "В открытой сети Private Brain никогда не отвечает по вашим документам. Ответы есть только в своей сети (код руководителя в настройках).",
      "W sieci publicznej Private Brain nigdy nie odpowiada z twoich dokumentów. Odpowiedzi są tylko we własnej sieci (kod szefa w ustawieniach)."],
    gesperrt: ["Antworten ist aus: Der Speicherort oder der Pro-Tresor ist gesperrt.", "Answering is off: the storage location or the Pro vault is locked.",
      "Ответы выключены: хранилище или Pro-сейф заблокированы.", "Odpowiadanie jest wyłączone: miejsce zapisu lub sejf Pro jest zablokowany."],
    hinweis: ["Antworten: nur im eigenen Netz, mit Dateinamen und Betreffzeilen. Öffentlich zeigt die App nur, was sie ist und kann.",
      "Answering: only in your own network, with file names and subject lines. In public the app only shows what it is and what it can do.",
      "Ответы: только в своей сети, имена файлов и темы писем. В открытой сети видно лишь, что это за приложение и что оно умеет.",
      "Odpowiadanie: tylko we własnej sieci, z nazwami plików i tematami wiadomości. Publicznie widać tylko, czym jest aplikacja i co potrafi."]
  };
  function wort(k) { return AW[k][Math.max(0, ["de", "en", "ru", "pl"].indexOf(String(document.documentElement.lang || "de").slice(0, 2)))]; }
  function lage() { var r = window.SbkimRendezvous; return (r && r._meta) || {}; }
  /** Der Bestand liegt nie dort; steht doch einmal etwas in Modul 04, ist es hiermit weg. */
  function leeren() { try { if (window.SbkimMatch) window.SbkimMatch.setLocalCorpus(null); } catch (_e) {} }
  /** Speicherort oder Pro-Tresor eingerichtet, aber zu? Lässt es sich nicht feststellen, gilt gesperrt. */
  async function gesperrt() {
    try {
      var v = window.PBVault, api = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ProVault, z;
      if (v && typeof v.zustand === "function") { z = v.zustand(); if (z.configured && !z.unlocked) return true; }
      if (api && typeof api.state === "function") { z = await api.state(); if (z && z.configured && !z.unlocked) return true; }
      if (api && typeof api.tresorZustand === "function") { z = await api.tresorZustand({}); if (z && z.gewaehlt && !z.offen) return true; }
      return false;
    } catch (_e) { return true; }
  }
  /** Die Erlaubnis für Modul 23: eigenes Netz und offen. Modul 05 bekommt absichtlich KEINE und schweigt damit: seine Antworten gehen immer
      unverschlüsselt hinaus, auch im eigenen Netz (Bauregel, Punkt 3). Geantwortet wird nur über Modul 23; dass eine Antwort nie in ein
      anderes Netz gerät als das, aus dem die Frage kam, prüft Modul 23 selbst (Sage 7f84ad6). */
  async function darf() { var ja = lage().network === "eigen" && !(await gesperrt()) && lage().network === "eigen"; if (!ja) leeren(); return ja; }
  var nie = function () { return new Promise(function () {}); };   // Modul 23 wartet darauf und schickt dann nichts hinaus
  async function antworte(frage, k, opts) {
    var vorher = lage(), marke = vorher.queryTag;
    if (vorher.network !== "eigen") return [];
    if (await gesperrt()) return nie();
    var katalog = lage().network === "eigen" && typeof window.__CB_getCorpus === "function" ? window.__CB_getCorpus() : [];
    var treffer = await window.SbkimMatch.queryLocal(frage, k, Object.assign({}, opts, { corpus: katalog }));
    var zu = await gesperrt(), jetzt = lage();
    return zu || !jetzt.answering || jetzt.network !== "eigen" || jetzt.queryTag !== marke ? nie() : treffer;
  }
  /** Modul 04 für Modul 23: alles wie dort, nur die Suche geht durch `antworte`. */
  function match() { var m = window.SbkimMatch; return m ? Object.create(m, { queryLocal: { value: antworte } }) : null; }
  function erlaubnis() {
    try { window.SbkimRendezvous.configure({ match: match(), canAnswer: darf }); } catch (_e) {}
  }
  /** „Antworten“ lässt sich nur im eigenen, offenen Netz einschalten; sonst nennt der Schalter den Grund. Das Modul selbst bleibt unverändert. */
  function schalter() {
    var echt = window.SbkimRendezvous;
    if (!echt || typeof echt.enableAnswering !== "function" || echt.pbNurEigen) return;
    window.SbkimRendezvous = Object.create(echt, {
      pbNurEigen: { value: true },
      enableAnswering: { value: async function (o) {
        for (var i = 0; i < 100 && lage().network === "wird-abgeleitet"; i++) await new Promise(function (r) { setTimeout(r, 100); });
        if (lage().network !== "eigen") return { ok: false, reason: wort("oeffentlich") };
        if (await gesperrt()) return { ok: false, reason: wort("gesperrt") };
        leeren(); erlaubnis();
        return echt.enableAnswering(o);
      } },
      disableAnswering: { value: function () { leeren(); return echt.disableAnswering(); } },
      setNetwork: { value: function (o) { leeren(); return echt.setNetwork(o); } },
      applyNetwork: { value: function (o) { leeren(); return echt.applyNetwork(o); } }
    });
    erlaubnis();
  }

  // Der Satz zum Schalter steht im Fenster direkt unter den Knöpfen und folgt der Sprache der App.
  function antwortHinweis() {
    var panel = document.getElementById("sbkim-rdv-panel"); if (!panel) return;
    var p = panel.querySelector("[data-pb-antwort-hinweis]");
    if (!p) {
      var b = Array.prototype.find.call(panel.querySelectorAll("button"), function (x) { return /^💬 (Antworten|Answer)/.test(x.textContent.trim()); });
      if (!b) return;
      p = document.createElement("p"); p.setAttribute("data-pb-antwort-hinweis", ""); p.setAttribute("data-kein-ue", "");
      p.style.cssText = "margin:6px 0;color:#9aa7b6;font-size:.8rem;line-height:1.4";
      b.parentElement.after(p);
    }
    if (p.textContent !== wort("hinweis")) p.textContent = wort("hinweis");
  }

  var R = function () { return window.SbkimRendezvous; };

  function mount() {
    schalter();
    if (R() && typeof R().init === "function") {
      try {
        R().init({ nodeName: displayNodeName(), dbSuffix: DB_SUFFIX, createIdentity: createIdentity, ensureIdentity: true });
      } catch (e) { console.warn("[PrivateBrain] Rendezvous Modus A übersprungen:", e); }
    } else {
      console.warn("[PrivateBrain] Netz-Modul (Modul 23) nicht geladen — „Mit dem Knotennetz verbinden“ ist aus.");
    }
    // Kopplung: ändert der Nutzer den Gerätenamen, den Raum-/Karten-Namen neu setzen
    // (fail-soft; die signierte Spore bleibt unangetastet — nur die Anzeige wechselt).
    try {
      injectGeraetenameField();
      window.addEventListener("sbkim:geraetename-changed", function () {
        syncGeraetenameFields();
        try { if (window.SbkimRendezvous && window.SbkimRendezvous.configure) window.SbkimRendezvous.configure({ nodeName: displayNodeName() }); } catch (_e) {}
      });
    } catch (_e) {}
    // Mycel-Fenster des Kanons (Modul 23-UI). Ohne Sprachangabe folgt es <html lang>
    // (DE/EN; RU/PL fallen wie im Kanon auf Deutsch zurück).
    var UI = window.SbkimRendezvousUI;
    if (UI && typeof UI.init === "function") {
      try {
        UI.init({ nodeName: displayNodeName(), dbSuffix: DB_SUFFIX, createIdentity: createIdentity });
      } catch (e) { console.warn("[PrivateBrain] Mycel-Fenster (Modul 23-UI) übersprungen:", e); }
    } else {
      console.warn("[PrivateBrain] Mycel-Fenster (Modul 23-UI) nicht geladen.");
    }
  }
  function start() {
    mount();
    var geplant = false;
    var bald = function () { if (geplant) return; geplant = true; setTimeout(function () { geplant = false; antwortHinweis(); }, 0); };
    bald();
    try {
      new MutationObserver(bald).observe(document.body, { childList: true });
      new MutationObserver(bald).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      var panel = document.getElementById("sbkim-rdv-panel"); if (panel) new MutationObserver(bald).observe(panel, { childList: true });
    } catch (_e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
