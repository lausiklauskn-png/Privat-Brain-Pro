# Handbuchvideo Private Brain Pro

Klaus: *„ein Erklärvideo … genauso wie Workflow PDF … mit dem Finger“*, *„alle Hauptteile“*,
*„Elemente aus dem Video von Private Brain, wo es sich zusammensetzt … als Start“*.

**Eine Fassung (Klaus 2026-10-25):** quer, 3:43, 1920×1080, 30 Bilder/s, H.264 High (Level 4.1, yuv420p), AAC 48 kHz
Stereo 192 kbit/s, `+faststart`. Kein Hochkant, keine zweite Musikfassung mehr.

## Entwurf 2027-01-01: neu aufgenommen mit 1.0.87 (nicht freigegeben)

Klaus (2027-01-01, über HS-VIDEO): Szene für Szene gegen den heutigen Stand prüfen, ersetzen, was nicht mehr stimmt,
ergänzen, was seit .35 neu ist, im selben Stil. Der Entwurf liegt als 720p-Fassung auf der Videoseite, Kennung
`private-brain-pro-handbuch-entwurf` (3:54). Der bisherige Eintrag `private-brain-pro-handbuch` ist unverändert.

- **Ganz neu aufgenommen:** jedes Bild zeigt 1.0.87.
- **Angepasst**, weil die App anders aussieht:
  - Explorer: die Datei öffnet das Auge in der Zeile (`data-at="auge"`), nicht mehr „Öffnen“.
  - Prüfen: die Explorer-Zeile trägt keine Prüfmarke mehr; gezeigt wird „Geprüft“ am Treffer der Suche.
  - Postfach: „Alle Postfächer“ (hieß „Alle Konten“), die Liste steht sofort da.
  - Werkzeuge: acht Farbthemen statt vier; öffnet das Themen-Menü nicht, tippt das Drehbuch noch einmal.
- **Ergänzt:** „Stapel prüfen“ unter „Dateien hinzufügen“, Kapitel 8 „Neu dabei“ mit Kalender und dem Knopf ✦.
- **Eröffnung neu** (Klaus 2027-01-01): Titelkarte, dann „Was kann Private Brain Pro?“ mit sieben Punkten nacheinander
  (Sammeln, Finden, Ordnen, Prüfen, Post lesen, Planen, Schützen), danach alle sieben zusammen. Der Puzzle-Anfang aus dem
  Werbefilm (Stand .35) ist nicht mehr drin; `zusammen.mjs` wird für den Entwurf nicht gebraucht, das Video kommt fertig
  aus `schnitt.mjs quer`. Länge 4:05.
- **Kapitel:** `schnitt.mjs quer` schreibt `kapitel.json` (Kennung, Sekunde, Titel) für die Kapitelleiste der Videoseite.
- **Ton:** die Musik aus der Tonspur des Handbuchs vom 2026-10-25, ab Sekunde 24 (ohne die Puzzle-Töne), nach 192 s in
  ganzen Takten überblendet wiederholt (`MUSIK=… MUSIK_LAUT=1`). In der alten Tonspur stecken deren Tipp-Geräusche an den
  alten Stellen, leise hörbar. Sauber wird das erst mit der Musikdatei, die in keinem Depot liegt.
- Gemessen am Entwurf: keine schwarzen Bilder, keine stille Stelle außer Ein- und Ausblende.
- `aufnahme.mjs --dev` listet an den geänderten Stellen die sichtbaren Elemente (`liste`), zum Nachziehen beim nächsten Mal.

Bau hier im Behälter: die acht OCR-Dateien aus `tools/native/ocr-assets.json` mit curl nach `.cache/ocr/pinned/<sha256>`,
dann `npm run build:web`; das Drehbuch erwartet das Depot unter `/home/user/Privat-Brain-Pro`.

### Später korrigieren (Entwurf 2027-01-01, auf der Videoseite als `private-brain-pro-handbuch-entwurf`, `-480p`, `-1080p`)

- **Im Depot:** Bühne, Drehbuch (`aufnahme.mjs`), Schnitt, `kapitel.json` (11 Kapitel), `zeiten-film.json` (Filmlänge
  244,9 s, Tipp-Zeitpunkte, Szenenanfänge, Zeitpunkte der Puzzle-Töne), `ton-tauschen.mjs`, `kodieren.sh`.
- **Nicht im Depot:** jede Musik. Die jetzige Tonspur stammt aus dem Handbuch vom 2026-10-25 (mit dessen leisen
  Tipp-Geräuschen).
- **Nur neu zu rechnen:** Einzelbilder und Meisterfilm (`_roh/`). Neu aufnehmen: `CB_CHROMIUM=… node aufnahme.mjs`,
  dann `MUSIK=… MUSIK_LAUT=1 node schnitt.mjs quer` (schreibt auch `kapitel.json`), dann `bash kodieren.sh …`.
- **Nur die Musik tauschen, Bild bleibt:** die abgelegte 1080p-Fassung aus ihren Teilen zusammensetzen, dann
  `MUSIK=/pfad/musik.wav node ton-tauschen.mjs film-1080p.mp4 zeiten-film.json neu-1080p.mp4`, daraus 720p und 480p
  mit `kodieren.sh`. Dabei fallen die Puzzle-Töne der Übergänge weg (sie stecken in der alten Tonspur; ihre Zeitpunkte
  stehen in `zeiten-film.json` unter `puzzle`, `schnitt.mjs` erzeugt sie nur mit Einzelbildern). Die alten
  Tipp-Geräusche sind dann auch weg.
- **Vorschlag für dieselbe Musikfolge wie bei Workflow PDF Pro (A, W, A), nicht gebaut, nicht gehört:** A ab 0 bis zum
  Kapitel „Postfach“ (123,0 s), W von dort bis „Neu dabei“ (223,9 s), dann der Schluss von A bis zum Filmende. Rechenweg,
  Pegel (A −4,2 dB, W −3,7 dB für rund −17,5 LUFS), der herausgenommene Takt Pause in A und die Einsatzstellen stehen in
  Workflow-PDF-Pro `docs/erklaervideo/musik.mjs` und der README dort.

## Stand 2026-10-25: neu aufgenommen im neuen Design (Android .35)

- **Aufbau:** 0–22,4 s der Puzzle-Aufbau aus dem neuen Werbefilm (`docs/film/`), dann die echte App (`www/`) im
  Tablet-Rahmen der Bühne `buehne.html`. Die Comic-Hand tippt echte Knöpfe, unten ein Erklärband, links das Kapitel.
- **Kapitel:** Dateien hinzufügen · Suchen (Schalter „Bedeutung“, Mikrofon, Sprachkürzel) · Explorer · Prüfen ·
  Postfach (Lesen, **Übersetzen** auf dem Gerät, **Spalten ziehen**, Alle Konten) · Privat (Speicherort, Internet-Lampe) ·
  Werkzeuge (☰, vier Sprachen, **vier Farbthemen** Klarblau/Graphit/Petrol/Nachtblau statt Hell/Dunkel) · Schluss.
- **Daten:** alles erfunden (`beispiel/`, Konten `jens@` und `familie@example.invalid`). Android-Teile sind im Browser
  nachgestellt (ProMail, ProVault, ProNetwork, ProDevice in `aufnahme.mjs`); geprüft am Gerät ist damit nichts.
  Die Texterkennung läuft echt (Tesseract im `www`-Bau); bei den Fotos meldet die Prüfung deshalb ehrlich „Teilweise geprüft“.
- **Schnitt beim Einlesen:** Lesen, Texterkennung und Prüfung der sechs Beispieldateien dauern im Browser fast eine
  Minute. Diese Wartezeit wird nicht aufgenommen (`schnitte` in `zeiten.json`, `schnitt.mjs` schneidet sie heraus).
- **Ton:** Die Musik (♪1 „Inspiring“ → „City Travel“) liegt nicht im Repo. Unter dem neuen Video liegt die fertige Tonspur
  des Handbuchs vom 2026-10-23 (FP Video `private-brain-pro-handbuch`, SHA-256 geprüft), darüber die neuen Tipp- und
  Puzzle-Geräusche. Weil das neue Video 28 s länger ist, wiederholt `zusammen.mjs` ab 2:56 ein Stück „City Travel“ in
  ganzen Takten (15 Takte, weich überblendet). Die Geräusche des Puzzle-Anfangs stammen aus der alten Tonspur.

```bash
# Repo: npm ci && npm run build:web; neuer Werbefilm fertig (docs/film/)
CB_CHROMIUM=/pfad/chrome node aufnahme.mjs          # --dev: nur Standbilder an den Szenenenden
node schnitt.mjs quer                               # App-Teil mit Klicks, ohne Musik
FILMVIDEO=/pfad/private-brain-pro-film.mp4 TON=/pfad/altes-handbuch.mp4 SCHNITT=176 \
  AUS=private-brain-pro-handbuch.mp4 node zusammen.mjs
# ohne TON wie früher: MUSIK=/pfad/titel.mp3 node zusammen.mjs (Musik sucht Klaus selbst aus, nie ins Repo)
```

## Regeln, die bleiben

- Ausgabe immer **yuv420p, H.264 High**: eine frühere Fassung war yuv444p und zeigte auf Handys nur Ton.
- Seitenwechsel: erst Zoom auf den Knopf, dann setzt sich die neue Seite aus Puzzleteilen zusammen (`ARTEN` in `buehne.html`).
- Beim Heranzoomen blendet die Bühne die Kapitelzeile aus.
- Keine Worte wie „in Heimarbeit gebaut“ (Klaus 2026-10-23).
- Sonnenuntergänge in `beispiel/` hat Klaus mit ChatGPT erzeugen lassen (2026-10-23).

⚠ Grenzen: am Tablet nicht angesehen. Auf Englisch übersetzt die App einen Teil der Einstellungen noch nicht (sichtbar im
Kapitel Werkzeuge). Ob die Takt-Wiederholung in der Musik ganz sauber auf dem Schlag liegt, ist nur am Spektrum
geprüft, nicht angehört.

Früher (2026-10-23): quer 3:15 in zwei Musikfassungen und hochkant 2:51 (`--hoch`, `beispiel-hoch/`, `HOCH=1`). Diese
Fassungen werden ersetzt; die Hochkant-Werkzeuge sind noch da, aber nicht neu geprüft.
