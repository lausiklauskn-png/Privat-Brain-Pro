# Lesekern „Seiten putzen“ und „Stapel prüfen“ (Fassung 1.0.76, Lesekern-Fassung 2 ab 1.0.77)

Auftrag: Klaus 09.12.2026 über die Leitsitzung M (im Auftrag der Hauptsitzung Familienakte). Nicht veröffentlicht, nicht am Gerät.

## Was Klaus sieht

- **Dateien hinzufügen › Stapel prüfen:** „PDF-Stapel wählen …“, „Ordner wählen …“ (auch 30 PDFs und mehr), „Trennblatt drucken“.
  Danach läuft alles im Hintergrund, Seite für Seite, mit Fortschritt („Stapel 3.pdf: Seite 37 von 120 · Brief 9“), „Abbrechen“,
  „Fortsetzen“. Man arbeitet weiter.
- Mehrseitige PDFs, die über die vorhandenen Wege hereinkommen (Dateien hinzufügen, Teilen an die App, Eingang aus dem Tresor,
  Mail-Anhänge über signBatch), werden mitgeprüft – gemeldet wird nur, wenn es nach mehreren Briefen aussieht. Keine Daueraufsicht.
- Meldung unten links (auf jeder Seite): **„n Briefe bereit zum Prüfen“**. Tipp öffnet das Prüffenster.
- **Prüffenster:** 1 Trennen · 2 Einordnen · 3 Ablegen (Texte wie in der Familienakte).
  - Scrollband der Seiten; zwischen den Seiten der Spalt: durchgezogen = Trennblatt (sicher), gestrichelt = Vorschlag, gepunktet = kein
    Schnitt. Tipp in den Spalt = Schnitt setzen/entfernen. „Nächste unsichere“ springt zum nächsten Vorschlag.
  - „Seite weglassen“ / „Zurückholen“ (Vorschläge: Trennblatt, leer, fast leer, doppelt eingezogen sind schon grau). Das Original bleibt.
  - „Text“ je Seite: unsichere Wörter gelb; Tipp → Feld mit „Ändern“, „Stimmt“, „✕“ (wegklicken). Zähler „Nächstes unsicheres Wort (n)“.
    Die Korrektur geht in den gemerkten Text und beim Ablegen in den gespeicherten Text des Eintrags (Suche).
  - „Trennung stimmt – weiter zum Einordnen“ bzw. „– nächster Stapel“, „Alle übrigen übernehmen“.
  - Einordnen: je Brief Ort, Titel, Datum, Absender, Termine (Haken, Tag, Textstelle), „Stimmt“. „Ablegen (n)“ erst mit „Stimmt“.
  - Lesbare Kopie je Brief: ab Werk **aus**; an → Name `JJJJ-MM-TT_Absender_Titel.pdf`, Metadaten, unsichtbare Textschicht, Hinweis
    „Die lesbare Kopie ist nicht verschlüsselt.“ Speichern: Browser mit Ordnerwahl → Ordner; sonst Teilen/Speichern des Geräts.
- **Ablegen:** je bestätigtem Brief eine PDF (Seiten aus dem Original, Original unverändert) über `signBatch` in die vorhandenen
  Ablagen als `Ort/JJJJ-MM-TT_Absender_Titel.pdf`; angehakte Termine als Fristen in den Kalender (`PBKalender.termineEintragen`,
  derselbe Einlese-Weg wie das Backup, ergänzt nur). Nicht Bestätigtes bleibt zum späteren Prüfen.
- **Einstellungen › Texterkennung:** Satz „Seiten putzen …“, Wahl „Genau (PaddleOCR)“ / „Schnell (Tesseract)“, Lizenzzeile.
  Ab Werk „Genau“ nur unter Windows **und** bei isolierter Seite (Klaus über M, wie WPP #105); da Windows nicht isoliert ist (Bedeutungs-Modell, siehe unten), heute überall ab Werk „Schnell“.

## Bauteile

| Teil | Datei | Herkunft / Regel |
|---|---|---|
| Lesekern | `native/lesekern/` (seite-putzen.js, paddle-leser.js, modelle/, onnxruntime/, HERKUNFT.json) | byte-gleich Workflow-PDF-Pro `83eb1f5` (Lesekern-Fassung 2 seit 1.0.77: fast leere Seite wird nicht mehr schwarz, Schwarz-Grenze höchstens 215; vorher `b21607e`); Pin `tools/native/lesekern-herkunft.json`; nur `node tools/native/lesekern-nachziehen.mjs --quelle ../Workflow-PDF-Pro`, `--pruefen` in `npm test` |
| Gradle-429-Schutz | `tools/ci/gradle-mit-wiederholung.sh` | byte-gleich Workflow-PDF-Pro PR #100, im selben Pin; in `android.yml` (+ Gradle-Cache) und `android-release.yml` |
| Anschluss Lesekern | `native/native-ocr.js`, `native/native-lesekern.js` | app-eigen |
| Stapel-Kern | `assets/stapelkern/erkennung.ts`, `lesbar.ts` (+ erzeugtes `.js`) | byte-gleich Familienakte `lib/stapel-kern/`, main `880a9dd` (#345); JS per TypeScript `transpileModule` (nur Typen weg), Quell- und Ergebnis-SHA in `assets/stapelkern/HERKUNFT.json`; nur `node tools/stapelkern-nachziehen.mjs --quelle ../Meine-Familienakte --zweig <z>`, `--pruefen` in `npm test` |
| pdf-lib | `vendor/pdf-lib/pdf-lib.min.js` (+ LICENSE, MIT) | byte-gleich Workflow-PDF-Pro `upstream/workflow-pdf/vendor/`, SHA im Stapel-Pin |
| Ablauf | `native/native-stapel.js`, `.css` | app-eigen, `index.ts` der Familienakte nur Vorlage (zieht Akte-Bibliotheken nach) |

### Der Sonderanschluss (wichtig)

`native-ocr.js` ersetzt `window.Tesseract` durch eine **eingefrorene Fassade** mit geteilter Arbeitskraft. `fensterAnbinden(window)`
träfe die Fassade und täte still nichts (Gegenprobe-Fall). Deshalb: `WFPSeitePutzen.tesseractAnbinden(actual, …)` am echten
Tesseract, mit `auslassen: () => !putzenFuerNeue`. Zwei Arbeitskräfte nacheinander, nie gleichzeitig (eine Warteschlange):
„pruefen“ (Prüfkern `modules/pruefer-anhang.js`, über die Fassade, **ungeputzt wie bisher**, sucht versteckte Anweisungen) und
„lesen“ (`PBOCR.lesen(leinwand)`, geputzt, PSM 3, Wortebene `data.woerter`/`data.unsicher`). Der Wechsel beendet die andere
Arbeitskraft (wie beim Sprachwechsel). Suche und Einlesen einzelner Dateien laufen weiter über den Prüfkern (ungeputzt) – geputzt liest
heute nur „Stapel prüfen“.

`apps/kimseek|kimboard/modules/24_ocr_eingabe.js` (SBKIM-Kanon) nachgesehen: lädt **kein** Tesseract und geht nicht über
`native-ocr.js` – es kennt nur Mistral OCR, Google Vision (beide mit eigenem Schlüssel) und die Browser-Schnittstelle TextDetector.
Nichts zu putzen, unverändert (byte-1:1).

### Isolation (mehrere Rechenfäden für „Genau“)

- **Windows (Tauri): nicht isoliert – gemessen, warum.** Eingebaut und in der Windows-Abnahme gefahren (Lauf 48416765145): COOP
  `same-origin` + COEP `credentialless` in `tauri.conf.json`, dazu COEP/CORP für die Werkzeug-Rahmen (`pbtool.localhost`, `tools.rs`).
  Ergebnis: die Werkzeug-Rahmen luden (PASS „licensed tool is authorized on its own origin“), aber das **Bedeutungs-Modell startete nicht
  mehr**: auf der isolierten Seite wählt transformers.js 2.17.2 die mehrfädige `ort-wasm-simd-threaded.wasm`, die nicht im App-Paket liegt
  („blocked by CORS … ort-wasm-simd-threaded.wasm“, dann „ModelLoadError … APP_OFFLINE“). Modul 03 ist byte-1:1 (nicht anpassbar).
  Deshalb ohne Isolation; „Genau“ ist damit auch unter Windows ab Werk aus (Regel: nur bei isolierter Seite), wählbar mit einem Faden.
  Wieder einschalten erst, wenn die mehrfädige onnxruntime-Datei des Modells mitgeliefert und gepinnt ist (eigene Sitzung).
  Dabei gefunden und behoben (eigener Commit): die Windows-Abnahme war schon auf main zeitabhängig rot („test-only empty publisher
  list is read“, e73eb5c) – die Testumleitung griff nicht immer beim ersten Abruf; jetzt wird bis zu 5 s gelesen (`installed.mjs`).
- **Android:** bereits vorbereitet über `ModellAblage.isolation` (COOP/COEP nur für die Hauptseite bei „Auf dem Gerät“); die Android-WebView
  kann ohnehin kein SharedArrayBuffer (in Workflow PDF Pro gemessen) → 1 Faden, ab Werk „Schnell“. Der Lesekern startet seine Worker über
  Blob-Adressen und läuft damit auch auf einer isolierten Seite.
- CSP unverändert passend: `worker-src 'self' blob:`, `script-src … 'wasm-unsafe-eval'`.

## Proben (alle mit Gegenprobe)

| Probe | Inhalt | Stand |
|---|---|---|
| `tools/native/lesekern-nachziehen.mjs --pruefen` | 12 Dateien byte-gleich, passt zu HERKUNFT.json der Quelle | grün |
| `tools/stapelkern-nachziehen.mjs --pruefen` | TS byte-gleich, JS = frische Übersetzung, Trennblatt-Inhalt, pdf-lib-SHA | grün |
| `tools/native/test-lesekern.mjs` | 13: Putzen wirkt (gemischt leicht/mittel/schwer: ungeputzt PSM 6 66,7 % → geputzt PSM 3 1,3 % Zeichenfehler), Fassade eingefroren, Prüfkern ungeputzt, Wortebene, Genau = PaddleOCR, Kasten, ab Werk Schnell ohne Isolation | grün |
| `tools/native/gegenprobe-lesekern.mjs` | 7 Eingriffe (u. a. `fensterAnbinden(window)`, Prüfkern mitgeputzt, Fassade offen, Genau ohne Isolation) | 7/7 gefangen |
| `tools/native/test-stapel.mjs` | 28: 3-Brief-Stapel → Vorschlag, Trennblatt sicher, fremder QR nicht, Scan geputzt gelesen, NICHTS ohne Bestätigung, Schnitt abwählen, Wort korrigieren → Text, Ablegen nur „Stimmt“, Ort/Name, Termine im Kalender, lesbare Kopie, Masse 31 PDFs/124 Seiten mit Abbrechen + Fortsetzen | grün |
| `tools/native/gegenprobe-stapel.mjs` | 8 Eingriffe (u. a. legt ohne Bestätigung ab, fremder QR als Trennblatt, am Lesekern vorbei, Fortsetzen von vorn) | siehe Abschlussbrief |

CI: eigener Job „Lesekern und Stapel prüfen“ in `android.yml` (Bau, Proben, Gegenproben).

## Ehrliche Grenzen

- Auf sauberen Seiten kostet Putzen etwa 1 % Zeichen (gemessen 0,3 % → 1,3 %); auf gemusterten/schrägen Seiten rettet es alles.
- Massenlauf gemessen mit Seiten **mit Textebene** (124 Seiten in ~9 s); Scan-Seiten brauchen zusätzlich die Texterkennung (Tesseract
  hier ~1–3 s je Seite, PaddleOCR mit einem Faden mehr). Nicht am Tablet gemessen.
- Texte des Prüffensters nur Deutsch.
- Termin-Vorschläge: Datum hinter „bis“, „spätestens“, „fällig“, „Frist“, „Termin“, „am“ … (nur künftige Tage); die zweite Lesung der
  Familienakte (Fristen-Ankunft) gibt es hier nicht.
- Gradle, Windows-Bau, Gerät: nur CI bzw. ungeprüft.
