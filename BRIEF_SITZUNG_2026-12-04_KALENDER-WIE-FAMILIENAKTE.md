# Auftrag: Kalender in Private Brain Pro genau wie in der Familienakte (Fassung 1.0.70)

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
7. **Version 1.0.70** (Code 70): `android/app/build.gradle`, `windows/package.json`, `package-lock.json` (2 Stellen), `src-tauri/Cargo.toml`,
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

## Regeln

- Bau hier: Node 24 + `NODE_USE_ENV_PROXY=1` + `PB_FILM_SOURCE=<Klon Family-Projekt.de-Video, sparse videos/private-brain-pro-handbuch>`;
  `CB_CHROMIUM=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`; `WFPDF_KLON=tests/fixtures/Workflow-PDF` für `npm test`.
- Klaus: **erst hochladen/ausgeben auf sein Wort** („Du brauchst erstmal weiter noch nichts hochladen“). Sichern als Zweig ist erlaubt.
  Familienakte und Private Akte verbessern den Kalender gerade noch – vor dem Bau den neuesten FA-main-Stand nehmen.
- Codex ist raus. Warteregel: nur auf Laufendes warten (10 min, höchstens 3×).

## Entscheidungen

- Stimmungs-Gesichter im Tagebuch (Emojis der FA) trotz „keine Emojis“ in Pro: _offen, Klaus fragen_.

---

# Teil 2: Dateien in Private Brain bearbeiten und entfernen (Klaus 04.12.2026)

Klaus: „in Private Brain … Dateien, die ich nur öffnen kann. Ich kann sie in Kategorien ablegen, ja, aber ich kann sie nicht löschen …
die Bearbeitungsmöglichkeiten, die ich in Privatakte habe, die habe ich nicht. Mit Stift, mit Löschen, mit Abhaken“. Betrifft Private
Brain Pro und seinen Klon in der Privaten Akte (dort v0.9.34, Band „Private Brain – Mails und Dateien – die eigene App“).

**Vorbild (Bild von Klaus):** Private Akte › Privater Aktenschrank › „Unterlagen“: Liste „Alle Unterlagen (14)“, je Zeile PDF-Symbol,
Dateiname fett, darunter „Bereich · Datum · Dateiname“, rechts **Auge · Stift · Mülleimer**; links „Alle Kategorien“, oben „Sortieren
Bereich ↑“. Genau diese Zeile und diese drei Knöpfe gehören in Private Brain › Dateien (Explorer), statt nur „Öffnen“ + „+ Kategorie“.

**Vorschlag (an Klaus, Antworten unten eintragen):** Private Brain = **Arbeitstisch**, Familienakte = **Archiv** – das Alter spielt keine
Rolle, nur „fertig oder nicht“.
1. Alles kommt hier an (Mail-Anhänge, Scans, Fotos, Geteiltes).
2. Hier wird es sauber gemacht: **Stift** (Name, Kategorie, Datum, Absender, Notiz, erkannten Text berichtigen), **Bearbeiten** (Scan
   drehen/zuschneiden, PDF zusammenfügen/teilen – Workflow PDF Pro anschließen), **Mülleimer** (Papierkorb mit Wiederherstellen; die Mail
   beim Anbieter bleibt, außer ausdrücklich gewählt), **Haken** (erledigt), **Auge** (ansehen); Sammelaktionen für Markierte.
3. Fertig → „An Familienakte“ (gibt es für Mails schon) → Zeile zeigt „in der Akte abgelegt“.
4. Abgelegtes verschwindet nach einer Frist aus der Arbeitsfläche; der Sucheintrag bleibt, damit „Überall suchen“ es findet.

**Klaus' Entscheidung (04.12.2026), wörtlich im Kern:** „Private Brain ist der Arbeitstisch, wo E-Mails hereinkommen, ich bearbeite,
beantworte, wieder zurückschicke, wieder kommen, Datei abspeichern und dann geht es in den Aktenordner. Das Büro ist, wo ich Word-Dateien
bearbeiten kann und ähnliche Sachen … geht auch wieder zurück in die Akte. Und Datei-Organizer ist dafür da, alte Dateien … aus meinen
Rümpelordnern, aus dem Rechner oder vom Tablet … sortieren und in Private Brain rein.“ Also:

| App | Rolle |
|---|---|
| **Private Brain Pro** | Arbeitstisch: Mails rein/raus, bearbeiten, beantworten, Dateien ablegen → fertig in die Familienakte |
| **Familienbüro** | Büro: Word-Dateien und Ähnliches bearbeiten → zurück in die Akte |
| **Datei-Organizer** | Rümpelordner (Rechner, Tablet, überall) sortieren → in Private Brain |
| **Familienakte / Private Akte** | Aktenordner (Archiv) |

**Ansicht – verbindlich (Klaus):** „Ansicht … genau wie bei Privatakte … es darf auf gar keinen Fall anders sein, also nicht abweichen …
auch vom Platz, da darf es nicht größer werden.“ Heute braucht eine Mail im Explorer 4–5 Zeilen (Betreff, von/Größe/Datum, „Mailtext geprüft ·
kein Fund · Mailquelle verknüpft“, Kategorien, „+ Kategorie“, „Öffnen“) – bei 10 Mails 50 Zeilen, „das ist zu viel“. Ziel: **eine Zeile wie in
der Privaten Akte** (Symbol, Name fett, darunter eine graue Zeile „Bereich · Datum · Name“, rechts Auge · Stift · Mülleimer); Prüfstand,
Kategorie und „Mailquelle verknüpft“ nur noch als kleines Zeichen bzw. hinter dem Stift. Die Aufteilung (Baum links, Liste rechts) bleibt.
Mail schreiben bleibt, wie es ist („funktioniert alles, das ist gut“). Bild der neuen Liste neben das Bild der Privaten Akte legen und Klaus
zeigen, bevor ausgegeben wird.

**Noch offene Entscheidungen Klaus:**
- Nach Übergabe an die Akte: selbst aufräumen nach Frist (welche?) oder nur markieren: _offen_
- Löschen einer Mail-Datei: nur aus Private Brain oder auf Wunsch auch beim Anbieter: _offen_

---

# Teil 3: Dateien aus Private Brain in die Akte – auch wenn Private Brain IN der Akte läuft (Klaus 04.12.2026)

Klaus: „Ich meine auch für Private Brain, das innerhalb der Privatakte ist, wie wir da die Daten rüberbekommen. Dasselbe trifft ja auf
Familienakte zu.“ Dazu: „ich habe noch gar nichts gefunden, wo man das ablegen kann, in die Kategorie.“

**Ist-Stand (gelesen 04.12.):**
- **Private Akte** zeigt Private Brain als Rahmen (`app.js` `RAHMEN.brain`, Klon `klone/privat-brain-pro`) – mit **eigenem** Katalog. Die Akte
  nimmt aus Rahmen schon an: `pa-wfpdf-ablegen` (Workflow PDF → `T().ablegen(datei,{bereich:'Sonstiges',…})`, immer „Sonstiges“) und
  `pa-organizer-uebergabe` (Datei-Organizer → Auswahl). **Für Private Brain gibt es keinen Weg** – Dateien bleiben im Katalog von PB.
- **Familienakte** zeigt nur die Mail-Technik von PB (`public/apps/pb-mail`, `fa-pbmail-bruecke.js`: kein Katalog, „An Familienakte“ →
  `fa-pbmail-eingang` → Eingang der Akte, Akte schlägt vor). Dateien-Ansicht gibt es dort nicht.
- **Private Brain Pro allein** (eigene App): „An Familienakte“ für Mails über den Pro-Tresor (Fach `eingang-familienakte`, Begleitdatei mit
  Vorsortierung). Für Dateien und für die Private Akte: nichts. Ein Fach „Eingang-Private-Akte“ gibt es im Tresor-Paket nicht.

**Vorschlag (eine Bedienung, drei Wege dahinter):**
1. **Kategorie = Bereich der Akte.** Läuft PB in einer Akte, meldet die Akte beim Öffnen ihre Bereiche (`akte-bereiche`, Nachricht an den
   Rahmen, nur gleiche Adresse); PB zeigt dann **diese** Bereiche als Kategorien (eine Liste, nicht zwei). Allein: die Bereiche der zuletzt
   gewählten Akte (aus dem Tresor) bzw. die gemeinsamen Hauptbereiche. Vorschlag je Datei vom Sortier-Kern, Bestätigen oder Stift.
2. **Knopf „In die Akte“** je Zeile (neben Auge · Stift · Mülleimer) und für Markierte. Er schickt Datei + Bereich + Datum + Titel + Absender +
   erkannten Text:
   - **in der Privaten Akte**: Nachricht `akte-ablegen` an das Fenster darüber → die Akte legt mit `T().ablegen(datei,{bereich,…})` **direkt in
     den Bereich** (nicht mehr „Sonstiges“) und antwortet `akte-abgelegt` (ok/Text) – Muster `pa-wfpdf-ablegen`;
   - **in der Familienakte**: dieselbe Nachricht; FA legt ab bzw. in den Eingang mit Vorschlag (Muster `fa-pbmail-eingang`) – dort erst die
     Dateien-Ansicht von PB zulassen oder nur Mail-Anhänge übergeben (mit Klaus klären);
   - **PB als eigene App**: über den Pro-Tresor wie „An Familienakte“ heute (Begleitdatei trägt den Bereich); für die Private Akte ein Fach
     „Eingang-Private-Akte“ im Tresor-Paket – Quelle des Pakets ist Workflow PDF Pro (dort ergänzen, hier nachziehen, nie von Hand).
3. **Danach** zeigt die Zeile klein „in der Akte · <Bereich>“ (Rückmeldung der Akte), Weiteres nach Teil 2 (Frist/markieren).
4. **Gleiches Protokoll für alle Rahmen**: `akte-ablegen`/`akte-abgelegt` auch für Workflow PDF und Datei-Organizer nutzbar machen, damit
   jede Pro-App gleich in die Akte gibt. Änderungen an Private Akte und Familienakte gehören in deren Repos (eigene Sitzung bzw. Brief an die
   Hauptsitzung); hier nur der PB-Teil und der Brief.

**Fehler (Klaus 04.12.):** „Nur ist an Familienakte falsch, weil es an Privatakte geht. In dem Fall hier. Weil es ist ja die App von
Privatakte.“ Im Private Brain der Privaten Akte heißt der Knopf (Mail, Auswahl-Leiste, „Weitere Aktionen“, Datei-Fenster „An Pro-App …“)
**„An Familienakte“** und geht über den Pro-Tresor an die Familienakte – falsches Ziel. Regel: **Name und Ziel folgen der Akte, in der
Private Brain läuft** – in der Privaten Akte „An Private Akte“ (Nachricht an die Akte darüber, Muster `pa-wfpdf-ablegen`), in der
Familienakte „An Familienakte“, allein: die Akte, die im Tresor verbunden ist (beide da → einmal fragen, merken). Die Akte meldet sich beim
Öffnen des Rahmens (`akte-hallo` mit Name und Bereichen), sonst gilt „allein“. Alle Stellen in `assets/live-mail.js`
(`sendFamilienakte`, `data-mail-familienakte-send`, Texte DE/EN/RU/PL), `native-pro-verbund.js`, `assets/familienakte-begleitung.js`.
Probe: im Rahmen einer gestellten Privaten Akte heißt nirgends ein Knopf „Familienakte“, und die Übergabe landet bei ihr.

**Entscheidung Klaus:** Vorschlag so: _offen_ · Familienakte: Dateien-Ansicht von PB zulassen oder nur Mail-Anhänge: _offen_

---

# Teil 4: Mail mit Anhängen in die Akte – Anhänge als eigene Unterlagen, Mail als Rückweg (Klaus 04.12.2026)

Klaus (Idee, „mach bitte bessere Vorschläge“): Anhänge (PDFs) getrennt als Dateien, „klick, klick, klick und dann rüberschicken zur
Privatakte … getrennt von den E-Mails. Oder die E-Mails als Link mitgeschickt, der wieder zurückführt zu Private Brain Pro und zwar genau zu
der E-Mail … Kopie bleibt hier … Wenn die E-Mail dann nicht mehr existiert, dann haben wir zumindest noch die Unterlagen.“ Dazu die Idee
eines Ordners/einer Kategorie „gesendet an …“.

**Vorschlag:**
1. **Ein Fenster „In die Akte“ an der geöffneten Mail** (und für markierte Mails): oben die Mail (Absender, Betreff, Datum), darunter **jeder
   Anhang als eigene Zeile mit Haken** – PDFs und Dokumente ab Werk an, Logos/Signaturbildchen/Kalender-Einladungen ab Werk aus. Je Zeile
   Bereich (Vorschlag des Sortier-Kerns), Titel und Datum, mit dem Stift änderbar. Unten: „Mail selbst als Unterlage“ (aus; an, wenn die Mail
   das Schriftstück ist und kein Anhang da ist – dann als PDF bzw. .eml). Ein Knopf: „N Unterlagen an <Akte>“.
2. **In der Akte** wird jeder Anhang eine **eigene Unterlage** im gewählten Bereich. Jede trägt die Herkunft: „aus Mail von X, 12.11.2026 ·
   **Mail öffnen ›**“ – der Rückweg führt zu genau dieser Mail in Private Brain (Konto + Ordner + Message-ID; in der Akte als Rahmen geöffnet,
   allein über die App). Der Mailtext liegt in der Akte nur als kurzer Auszug für die Suche.
3. **Sicherheit, wenn die Mail weg ist:** die Unterlagen liegen ohnehin in der Akte. Zusätzlich behält Private Brain von übergebenen Mails die
   Original-.eml verschlüsselt im Tresor (gibt es für geöffnete Mails schon). „Mail öffnen ›“ zeigt dann: „Liegt nicht mehr im Postfach –
   Kopie in Private Brain öffnen“.
4. **Kein Ordner „gesendet an“, sondern ein Zeichen und eine Ansicht:** Mail-Liste und Dateien zeigen klein „in der Akte · <Bereich>“.
   Unter Dateien eine Ansicht/Filter **„An die Akte gegeben“** (Datum, Akte, Bereich) – Kategorien bleiben die Bereiche der Akte (Teil 3).
   Andere Empfänger (Workflow PDF, BookLedgerPro …) erscheinen in derselben Ansicht mit ihrem Namen.
5. **Nichts doppelt:** derselbe Anhang (SHA-256) aus mehreren Mails kommt einmal in die Akte, mit Rückweg zu allen Mails; schon Abgegebenes
   ist im Fenster als „schon in der Akte“ markiert und ab Werk aus.

**Entscheidung Klaus:** Vorschlag so: _offen_

---

# Grundsatz (Klaus 04.12.2026): Private Brain bleibt in der Privaten Akte – und läuft auch allein

Klaus: „die App soll in der Privatakte deshalb drin bleiben, weil die App als Ganzes weggehen kann. Ohne dass man sich zusätzlich nochmal das
Programm Private Brain Pro runterladen muss … Wenn Private Brain Pro separat bearbeitet wird, ich zum Beispiel andere E-Mail-Konten damit
verbunden habe … Firmenkonto … Da soll dann auch drin stehen, senden an Familienakte oder an Privatakte … Oder E-Mails teilen mit … Wichtig
ist nur, dass hier nichts auseinandergerissen wird, was zusammengehört.“

Daraus folgt für Teil 3/4:
- **Zwei Betriebsarten, eine App, ein Code:** (a) **in der Privaten Akte** (Klon, eigene Konten der Akte) – Ziel ist ohne Frage die Private
  Akte, Knopf „An Private Akte“; (b) **allein** (eigene App, z. B. mit Firmenkonto) – Knopf „Senden an …“ mit Wahl **Familienakte** oder
  **Private Akte** (beide über den Pro-Tresor; Wahl gemerkt, je Übergabe änderbar), daneben wie bisher „Teilen mit …“ (Android-/Windows-
  Teilen, andere Mail-Programme). Familienakte als Rahmen (nur Postfach) bleibt bei „An Familienakte“.
- **Nichts auseinanderreißen:** Anhänge, Mail-Rückweg (Konto + Ordner + Message-ID), Bereich, Datum und Herkunft reisen **immer gemeinsam**
  in **einer** Übergabe (ein Paket je Mail, Begleitdatei mit allen Teilen); die Akte legt die Unterlagen nur zusammen mit ihrem Herkunftsvermerk
  ab. Teilübergabe (einzelne Anhänge gewählt) behält den Verweis auf dieselbe Mail.
- **Getrennte Bestände bleiben getrennt:** die Konten und der Katalog von Private Brain in der Akte und die der eigenständigen App sind zwei
  Speicher (wie heute) – keine stille Zusammenführung. Der Rückweg „Mail öffnen ›“ öffnet die Mail dort, wo sie liegt (Rahmen in der Akte oder
  die eigenständige App); fehlt sie, die Kopie im Tresor.
