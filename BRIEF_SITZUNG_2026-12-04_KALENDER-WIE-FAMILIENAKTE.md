# Auftrag: Kalender in Private Brain Pro genau wie in der Familienakte (Fassung 1.0.70)

Erste von zwei Sitzungen (die zweite: `BRIEF_SITZUNG_2026-12-04_ARBEITSTISCH-DATEIEN-IN-DIE-AKTE.md`). Beide gehen vom Zweig
`claude/umzug-beiseite` aus, jede auf eigenem Zweig; wer zuerst zusammenführt, nimmt 1.0.70, die andere 1.0.71. Quelle: Familienakte main
ab 2.28.100 (`f65c3f2`, Kalender-Fixes; die Private Akte 0.9.35 pinnt denselben Stand) – vorher `git fetch` und den neuesten main nehmen.

Klaus 04.12.2026, nach dem Blick auf 1.0.69 am Tablet: „Du hast nicht ganz alles richtig rüber kopiert. Schau dir mal den Unterschied an.
Allein Notizen, Tagebuch, App-Glocke und das Ganze sieht völlig anders aus.“ Dazu zwei Bilder der Familienakte 2.28.99, Seite
„Termine & Aufgaben › Fristen und Aufgaben › Mein Kalender“. Vorgabe seit dem Auftrag: Kalender in allen Apps „immer gleich, gepinnt“.

## Was falsch war (1.0.69, PR #201)

Gepinnt wurde nur die **Rechnung** (`assets/kalenderkern/`, FA `lib/kalender*.ts`). Die **Oberfläche** (`assets/kalender.js`/`.css`) ist ein
eigener Vanilla-Nachbau – deshalb fehlt/abweicht: Kopf „Mein Kalender ▾“ mit ⓘ, Knöpfe **Notizen**, **Tagebuch**, **App-Glocke an**
(„nächste So., 14:00“), „Ton und Dauer“, Ansichten mit **+ Termin**, Navigation « ‹ Monat Heute › ⤢ (Vollbild), Monatsraster mit
durchgehenden Farbbalken und roten Zahl-Plaketten, Liste **„In diesem Zeitraum“** mit „Zeitraum (15) / Alle offenen (26)“ und
**+ Eintrag**, Zeilen mit ↺/✓, Stift, Mülleimer, Auge, Zeile „Frist · 🔔 1 Woche vorher, 1 Tag vorher · im Kalender“;
darunter Zähler **Überfällig / Bald fällig / Offen**, „Frist oder Aufgabe anlegen“, „Offene Fristen und Aufgaben“, „Erledigte und
zurückgestellte Punkte (n)“, **Papierkorb (n)**, **Kalender verbinden** (Gerätekalender).

**Zugeklappt (drittes Bild von Klaus):** die Seite heißt **„Fristen und Aufgaben“** (Symbol, Titel, ⓘ, rechts Knopf **„alle ⌃⌄“** =
alles auf-/zuklappen). Jeder Kasten klappt einzeln: „Mein Kalender ▸“ (Notizen · Tagebuch · App-Glocke bleiben im Kopf sichtbar),
Zähler Überfällig/Bald fällig/Offen (antippbar = Filter), „Manuelle Eingabe · Frist oder Aufgabe anlegen ▸“, „Offene Fristen und
Aufgaben ▸“ mit „11 angezeigt · Alle offenen anzeigen“, „▸ Erledigte und zurückgestellte Punkte (11)“, „Papierkorb (0)“,
„Kalender verbinden ▾“ mit dem verbundenen Kalender. Genau dieser Aufbau gehört nach Private Brain (FA: `ReminderCenter` in
`app/health-portal.tsx` samt `data-klapp`/`klapp.ts`).

**Das eine Eingabefenster (viertes Bild von Klaus):** Kopf mit Art-Symbol und Wort („Notiz“), ✕ rechts oben; darunter drei Chips mit
Symbol **Erinnerung · Tagebuch · Notiz** (gewählter hinterlegt); großes gelbliches Textfeld mit Platzhalter („Was möchtest du festhalten?“),
rechts daneben senkrecht **Mikrofon**, **Kamera** (Foto zum Eintrag) und **Haken** (speichern); unten rechts „Abbrechen“. Das ist
`NotizFensterHost` der FA (`app/notiz-knopf.tsx`) – unverändert übernehmen, auch die Kamera.

**Fenster mit Chip „Tagebuch“ (fünftes Bild):** Kopf „Tagebuch“, Platzhalter „Was war heute?“, unter dem Feld fünf **Stimmungs-Gesichter**
(schlecht … sehr gut, FA `STIMMUNGEN`) und der Weg **„Alle Tagebucheinträge ›“**. Achtung Regel: Private Brain Pro hat „keine Emojis,
nirgends“ (Wächter `test-design-26`) – die Gesichter der FA sind Emojis. Klaus' Entscheidung dazu steht unten unter „Entscheidungen“.

## Wie es richtig geht: wie die Private Akte

Die Private Akte zeigt die **unveränderten React-Ansichten der Familienakte** in einem Rahmen: `src/kalender-seite.tsx` ist nur das
Gestell (Tresor öffnen, Register lesen, Ansichten hinstellen), gebaut mit esbuild aus ihrem Klon `klone/familienakte` @ Pin nach
`rahmen/kalender/kalender.js` + `kalender.css` (`tools/bau.mjs`, Prüfung „frischer Bau“). Vorbild lesen:
- Private-Akte `src/kalender-seite.tsx`, `rahmen/kalender/index.html`, `rahmen/kalender-thema.css`, `tools/bau.mjs` (Zeilen 25–50).
- Familienakte `app/mein-kalender.tsx` (MeinKalender, AppGlocke, meinKalenderOeffnen, doppelteOeffnen), `app/notiz-knopf.tsx`
  (NotizFensterHost, NotizKnopf, ArtSymbol), `app/kalender-karte.tsx` (KalenderVerbinden, useKalenderAutoAbgleich),
  `app/papierkorb-karte.tsx`, `app/health-portal.tsx` → `function ReminderCenter` (Zeile ~4822: Zähler, Anlegen, offene, erledigte).
- Speicher: FA `app/local-vault.ts` `browserVault()` = OPFS (`navigator.storage.getDirectory`), sonst IndexedDB – läuft in Android-WebView
  und WebView2.

## Bauen

1. **Werkzeug** `tools/kalender-nachziehen.mjs` erweitern (oder `tools/kalender-bau.mjs` daneben): aus `../Meine-Familienakte` @ Commit
   ein **Gestell für Private Brain** (`kalender-rahmen/seite.tsx`, hier im Repo, Muster PA `kalender-seite.tsx`) mit esbuild bündeln →
   `assets/kalender-rahmen/kalender.js` + `.css` + `index.html`; Pin mit FA-Commit und SHA-256 des Bündels. `--pruefen` in `npm test`
   prüft Pin und Fingerabdrücke (FA-Quelle ist hier nicht da – also kein Neubau in der Prüfung, nur SHA); nie von Hand ändern.
   React/esbuild nur als devDependencies; im Bündel keine CDN, kein Netz (CSP der App prüfen: `tools/native/prepare-web.mjs`).
2. **Ansicht 1:1**: was die FA-Seite „Mein Kalender“ zeigt – MeinKalender, Notizen/Tagebuch (NotizFensterHost, ein Eingabefenster),
   App-Glocke, ReminderCenter-Teil (Zähler, anlegen, offen, erledigt), Papierkorb, Kalender verbinden (Gerätekalender; Google/Microsoft
   nur, wenn es ohne eigene Anmeldedaten von PB geht – sonst benannt weglassen). Nichts umgestalten; Farben über eine Thema-Datei wie
   PA `kalender-thema.css` an die PB-Themen anpassen.
3. **Einbau**: `#panel-kalender` zeigt `assets/kalender-rahmen/index.html` im iframe (gleicher Ursprung). Knopf neben dem Zahnrad bleibt
   (`assets/kalender.js` wird zum dünnen Anschluss: Knopf, Panel, Rahmen, Glocke-Rahmen wie PA `?nur=glocke`). Mein Nachbau (Raster,
   Fenster, Listen in `assets/kalender.js`) fliegt raus; `assets/kalenderkern/` bleibt nur, wenn der Anschluss es noch braucht.
4. **Mikrofon**: im Rahmen die Spracheingabe der App (PA lädt dafür `sprache.js` vor dem Bündel; hier `PBDiktat`/`native-speech.js` –
   prüfen, ob VoiceInput der FA im Rahmen die Weiche erreicht).
5. **Backup des Tresors**: `native/native-sicherung.js` nimmt heute `PBKalender.snapshot()` (localStorage `pb_kalender_v1`). Neu: den
   Kalender-Bestand aus dem FA-Speicher des Rahmens lesen/zurückschreiben (FA hat Export/Import in `local-vault.ts` – das nehmen, nicht
   nachbauen). 1.0.69-Einträge aus `pb_kalender_v1` einmalig übernehmen (dort steht bei Klaus noch nichts, trotzdem sauber).
6. **Proben**: `tools/test-kalender.mjs` neu (Rahmen lädt, Knöpfe Notizen/Tagebuch/App-Glocke, + Termin, Eintrag anlegen → im Raster und
   in „In diesem Zeitraum“, Papierkorb, Backup-Schnappschuss, keine Seitenfehler, 360 px), `tools/native/test-kalender-app.mjs` (gebautes
   www/), Gegenprobe (Bündel ein Byte anders → Pin rot; Rahmen fehlt → rot). Bild der Seite neben das FA-Bild legen (`docs/design/`).
7. **Version 1.0.70** (Code 70; ist die andere Sitzung schon drin, 1.0.71): `android/app/build.gradle`, `windows/package.json`, `package-lock.json` (2 Stellen), `src-tauri/Cargo.toml`,
   `Cargo.lock`, `tauri.conf.json`, `windows/pruefung/upgrade.mjs` (Version **und** `expectedCode`), `upgrade.ps1` (2 Stellen); `sw.js`
   Cache v113 und Vorrat um die Rahmen-Dateien. CLAUDE.md-Eintrag, `docs/KALENDER.md` neu schreiben.

## Schon da (Zweig `claude/umzug-beiseite`, darauf aufbauen)

- `ae900d3` Umzug in den Tresor: fremder Ordner „Private Brain“ → Satz statt `ABLAGE_UMZUG_FREMD` und Knopf „Umbenennen und umziehen“
  (Klaus: „Ja, soll mit.“). Proben `test-tresor-hilfe` 27, `test-ein-arbeitsplatz` 9.
- Knöpfe mit Wort im Kalender nicht mehr 36 px (`compact-tool` entfernt), Probe `test-kalender-app` 6 (wird mit Schritt 6 ersetzt).

## Abgleich mit dem Bauauftrag „Knopftexte liegen übereinander“ (aus der Sitzung Private Akte, Klaus 04.12.2026)

Gemeldet: in Private Brain Pro (eigene App, 1.0.69) laufen oben „In den Gerätekalender“, „Doppelte“, „Geräte…“ und links „Erinnerung“,
„Tagebuch“, „Notiz“ ineinander; in der Privaten Akte nicht (deren PB-Klon @ `a476511` hat den Kalender noch nicht).
- **Ursache gefunden und auf diesem Zweig behoben** (`6f56a0a`): die Knöpfe trugen `compact-tool`, das in der App jeden Knopf auf 36 px Breite
  zwingt; ohne die Klasse, Breite nach Inhalt, `white-space: nowrap`, Symbol sichtbar. Probe `tools/native/test-kalender-app.mjs` (gebautes
  www/, 1100/1280/412 px) 6 grün, alter Stand 3 rot.
- **Eigentliche Ursache (Klaus):** „weil die Private Brain Pro Sitzung abgewichen ist von dem Original Familienakte … der Bau nicht gleich ist.“ Der
  Knopf-Fix behebt nur das Zeichen; behoben ist es erst mit dem Umbau auf die Original-Ansichten der Familienakte (oben). Kein eigener Nachbau mehr.
- **Bleibt als Anforderung für den Umbau (Schritt 6):** die neue Kalender-Seite (Original-Ansichten der FA) bekommt dieselbe Probe – keine
  Beschriftung in Kopf und Leisten überschneidet sich oder ist abgeschnitten (`scrollWidth <= clientWidth`), bei **360, 700, 1024, 1440 px**,
  auch geteilter Bildschirm, in **allen vier Sprachen** (RU-Wörter länger); lieber umbrechen/seitlich schieben oder kürzer als eine zusätzliche
  Reihe – die Höhe zählt. Gegenprobe mit dem alten Stand rot.
- **Abweichung zum Bauauftrag:** dort steht „veröffentlichen (Freibrief 03.12.)“ – Klaus hat danach gesagt: erst ausgeben auf sein Wort; das gilt.
- **Danach (Sitzung Private Akte, nicht hier):** Klon `privat-brain-pro` in der Akte auf den neuen main-Stand nachziehen, `npm test` und
  test-native, prüfen, dass der Kalender auch im Rahmen der Akte lesbar ist.

## Nachtrag aus der Privaten Akte (Brief `docs/BRIEF_PRIVATE-BRAIN-PRO_2026-12-04_KALENDER-KOPF.md` im Repo Private-Akte, 04.12. abends)

1. **Knopftexte übereinander** – siehe Abgleich oben (behoben auf diesem Zweig, Probe-Anforderung für den Umbau).
2. **Rückkehr-Adresse für Google/Microsoft (Web-App):** Mit dem Umbau kommt „Kalender verbinden“ der Familienakte auch nach Private Brain.
   Die Anmeldung im Browser kehrt auf den Ordner der Seite zurück, in der der Kalender läuft (`rueckkehrAdresse()` im FA-Code). Nach dem Bau:
   PWA öffnen (`https://lausiklauskn-png.github.io/Privat-Brain-Pro/`), Kalender-Rahmen laden, `location.origin + location.pathname` bis zum
   letzten `/` ablesen und Klaus **diese eine Zeile** nennen – einzutragen bei Google (Projekt Familienakte › Google Auth Platform › Clients ›
   „Webanwendung“ `950014505144-jko3…` › Autorisierte Weiterleitungs-URIs) **und** Microsoft (Entra › App „Familienakte“ `7a36668e-…` ›
   Authentication › Single-Page-Webanwendung). Eingetragen sind bisher `…/Meine-Familienakte/` und `…/Private-Akte/rahmen/kalender/`.
   Heute (1.0.69, eigener Nachbau) bietet PB weder Google noch Microsoft an – noch nichts einzutragen. Ort des Rahmens bewusst festlegen
   (z. B. `…/Privat-Brain-Pro/assets/kalender-rahmen/`) und nicht mehr verschieben, sonst neu eintragen.
3. **„Internet für die App ist aus“ vermeiden:** der FA-Code (`internetAus` in `app/kalender-anbieter.ts`) wertet ein **fehlendes**
   `window.PBNetwork` als „aus“ – die Private Akte hatte deshalb Google/Microsoft gesperrt. In der App von PB gibt es `PBNetwork`
   (`native/native-network.js`), in der PWA und im Rahmen nicht: im Rahmen ein kleines `PBNetwork` setzen (in der App das der Seite darüber
   nehmen; sonst `ready:true`, `offline:!navigator.onLine`, bei `online`/`offline` nachführen, `pb:network` auslösen). Probe: Auswahl zeigt
   „Google Kalender“ ohne den Zusatz, Gegenprobe ohne → rot.
4. **Android:** nur Gerätekalender + .ics (nichts einzutragen; prüfen, dass „Kalender auf diesem Gerät“ in der Auswahl steht).
   **Windows:** prüfen, ob der FA-Code dort `__TAURI__ … 'fa_kalender'` ruft; die Windows-App von PB hat keinen solchen Befehl – wie in der
   Privaten Akte (Punkt 6 ihres Briefs `BRIEF_SITZUNG_2026-12-05_PRIVATE-AKTE-NACH-0.9.35.md`) aus der Windows-App der Familienakte übernehmen oder
   unter Windows Google/Microsoft benannt weglassen.

## Regeln

- Bau hier: Node 24 + `NODE_USE_ENV_PROXY=1` + `PB_FILM_SOURCE=<Klon Family-Projekt.de-Video, sparse videos/private-brain-pro-handbuch>`;
  `CB_CHROMIUM=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`; `WFPDF_KLON=tests/fixtures/Workflow-PDF` für `npm test`.
- Klaus: **erst hochladen/ausgeben auf sein Wort** („Du brauchst erstmal weiter noch nichts hochladen“). Sichern als Zweig ist erlaubt.
  Familienakte und Private Akte verbessern den Kalender gerade noch – vor dem Bau den neuesten FA-main-Stand nehmen.
- Codex ist raus. Warteregel: nur auf Laufendes warten (10 min, höchstens 3×).

## Entscheidungen

- Stimmungs-Gesichter im Tagebuch (Emojis der FA) trotz „keine Emojis“ in Pro: _offen, Klaus fragen_.

Teil 2–4 (Dateien, Weg in die Akte, Mail mit Anhängen) stehen jetzt in `BRIEF_SITZUNG_2026-12-04_ARBEITSTISCH-DATEIEN-IN-DIE-AKTE.md` (eigene Sitzung).

## Festgelegt (Klaus 04.12.2026 – gilt, nicht Klaus fragen; eingetragen von der Hauptsitzung)

- Stimmungs-Gesichter im Kalender: **wie Familienakte** (im Kalender benannte Ausnahme von „keine Emojis“).
- Nach „In die Akte“: Datei in Private Brain **nur markieren** („in der Akte · Bereich“), nichts verschwindet von selbst.
- Löschen: Mülleimer nimmt die Datei/Mail aus Private Brain; **dazu ein eigener Klick „Auch beim Anbieter löschen“** (wie in jedem Postfach,
  mit Rückfrage, geht in den Papierkorb des Anbieters). Auch für mehrere markierte Mails.
- **Familienakte nimmt an wie die Private Akte:** Mails mit Anhängen **und** Dateien, die in Private Brain hinzugefügt wurden (aus der eigenen
  App über den Pro-Tresor; im Rahmen der Familienakte gibt es weiter nur das Postfach). Dort separat sortieren und ablegen, wenn man will.
- Vorschläge in Teil 3/4 der Briefe: so umsetzen.
- Fassungen vergibt die Hauptsitzung (wer zuerst grün zusammengeführt wird: 1.0.70, die andere danach main hereinholen: 1.0.71).
  Ausgeben macht die Hauptsitzung.

## Danach: Private Akte zieht nach (Klaus 04.12.2026)

Private Brain Pro (dieses Repo) ist das **Original**; die Private Akte trägt einen **Klon** davon (`klone/privat-brain-pro`, Pin
`klone/privat-brain-pro.herkunft.json`, Stand heute `a476511`, nur über `node tools/klon-nachziehen.mjs privat-brain-pro …`). Sobald diese
Arbeit auf main von Privat-Brain-Pro ist, muss die Private Akte **gleich danach** nachziehen – egal, welche der beiden Sitzungen zuerst fertig ist,
jede löst es für ihren Stand aus:
1. Nach dem Zusammenführen hier: Brief an die Hauptsitzung (session_01PwFFS4Ke7YrLctcY6zBbRY) mit dem main-Commit und was sich geändert hat –
   „Private Akte: Klon privat-brain-pro auf <Commit> nachziehen, npm test und test-native, prüfen, dass <Kalender / Dateien-Liste und
   ‚An Private Akte‘> im Rahmen der Akte lesbar und richtig ist“.
2. Was die Akte selbst braucht (z. B. Annahme von `akte-ablegen`, Bereiche melden `akte-hallo`, Kalender-Rahmen), steht im Brief mit – gebaut
   wird es in der Sitzung der Privaten Akte, nicht hier.
3. Erst wenn Private Akte nachgezogen hat, gilt die Sache als fertig; beide Fassungen gehen auf Klaus' Wort zusammen hinaus.

## Danach auch: Familienakte zieht nach (Klaus 04.12.2026: „Und für die Familienakte zählt das Gleiche.“)

Die Familienakte trägt die **Mail-Technik** von Private Brain Pro als Klon: `public/apps/pb-mail/` (+ Java-Teile unter `android/`), Pin
`public/apps/pb-mail/HERKUNFT.json` (heute `40ec8b0`, also noch vor „Doppelte Mails“ 1.0.68), nur über
`node tools/pbmail-nachziehen.mjs --quelle ../Privat-Brain-Pro [--stand <commit>]`, `--pruefen` dort im Test; Brücke `public/apps/fa-pbmail-bruecke.js`.
Gleiches Vorgehen wie bei der Privaten Akte: nach dem Zusammenführen hier im Brief an die Hauptsitzung auch „Familienakte: pb-mail auf <Commit>
nachziehen, Proben, prüfen“ – mit dem, was die Akte selbst braucht (Kalender: kommt dort aus dem eigenen Original, nichts nachzuziehen;
Arbeitstisch: „An Familienakte“, Anhänge einzeln, `akte-ablegen`/`akte-hallo` in der Brücke, Rückweg „Mail öffnen ›“). Gebaut wird das in der
Sitzung der Familienakte. Fertig erst, wenn Private Akte **und** Familienakte nachgezogen haben; alle Fassungen auf Klaus' Wort zusammen.
