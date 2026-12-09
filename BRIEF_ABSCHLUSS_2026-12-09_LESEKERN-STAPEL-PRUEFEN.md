# Abschluss 09.12.2026 – Lesekern „Seiten putzen“ und „Stapel prüfen“ (Private Brain Pro 1.0.76)

Auftrag: Leitsitzung M im Auftrag der Hauptsitzung Familienakte (Klaus: „los“). PR #215. **Nicht veröffentlicht, nicht am Gerät.**

## Erledigt

- **Teil A – Lesekern:** `native/lesekern/` byte-gleich aus Workflow-PDF-Pro `b21607e8f43a8fc27781f921a0fc1b61cf815aaf`
  (Pin `tools/native/lesekern-herkunft.json`, Prüfung in `npm test` und im CI-Job). Anschluss am echten Tesseract
  (`tesseractAnbinden(actual)`), Fassade unverändert eingefroren, Prüfkern ungeputzt. Kasten „Texterkennung“ (Genau/Schnell, Lizenzen).
  Windows-Isolation (COOP/COEP) war eingebaut, ist aber wieder heraus (Windows-Abnahme: Testumleitung griff nicht mehr, siehe Doku) – „Genau“ dort vorerst mit einem Rechenfaden; Android über den vorhandenen Isolationsweg vorbereitet, ab Werk „Schnell“.
- **Teil B – Stapel prüfen:** Kern der Familienakte (main `880a9dd8b6f328d18f922ad489e216815db91221` (#345, Fassung 2.28.111))
  per TypeScript übersetzt und gepinnt (`assets/stapelkern/HERKUNFT.json`). Ablauf und Texte wie L; Trennblatt `FA-TRENNBLATT-1`.
- **Teil C – Masse:** 31 PDFs / 124 Seiten, Seite für Seite, Abbrechen + Fortsetzen geprüft; ProHintergrund hält den Lauf auf Android.
- **Teil D – Gradle-429-Schutz** in `android.yml` und `android-release.yml` (Herkunft im Lesekern-Pin).

Bedienung, Bauteile, Proben, Grenzen: [docs/LESEKERN-UND-STAPEL.md](docs/LESEKERN-UND-STAPEL.md).

## Offen / für die nächste Sitzung

1. Stapel-Kern ist auf dem festen Stand Familienakte main `880a9dd` (M, 21:15 UTC); ändert L `lib/stapel-kern/`, neu nachziehen: `node tools/stapelkern-nachziehen.mjs --quelle ../Meine-Familienakte --zweig main`.
2. Am Gerät prüfen (Klaus, siehe unten). Windows-Isolation (mehrere Rechenfäden für „Genau“) in einer Sitzung mit Windows-Abnahme wieder einbauen.
3. Klone: Private Akte (`klone/privat-brain-pro`) und Familienakte (`public/apps/pb-mail`) wurden hier **nicht** angefasst.
4. Veröffentlichen nur auf Klaus' Wort: Android `android-release.yml` (channel `public`, tag `v1.0.76`, source_commit = main-SHA),
   Windows `windows-release.yml` (commit = main-SHA, tag `windows-v1.0.76`), danach `marktplatz-release.yml` (fassung `1.0.76`).

## Was Klaus am Gerät testet

1. App öffnen › „Dateien hinzufügen“ › „Stapel prüfen“ › „PDF-Stapel wählen …“ und einen gescannten Stapel mit 2–3 Briefen wählen.
2. Weiterarbeiten; unten links erscheint „n Briefe bereit zum Prüfen“ – antippen.
3. Im Band prüfen: zwischen zwei Seiten tippen setzt oder entfernt einen Schnitt; gelbe Wörter antippen und korrigieren.
4. „Trennung stimmt – weiter zum Einordnen“, je Brief „Stimmt“ anhaken, „Ablegen“.
5. In der Suche nach einem Wort aus dem Brief suchen; im Kalender nach dem Termin sehen.
6. Optional: „Trennblatt drucken“, zwischen zwei Briefe legen und mitscannen.
