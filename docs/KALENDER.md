# Kalender in Private Brain Pro – wie in der Familienakte (Fassung 1.0.70)

Klaus, 04.12.2026, nach dem Blick auf 1.0.69 am Tablet: „Du hast nicht ganz alles richtig rüber kopiert. Schau dir mal den Unterschied an.
Allein Notizen, Tagebuch, App-Glocke und das Ganze sieht völlig anders aus.“ Vorgabe: Kalender in allen Apps „immer gleich, gepinnt“.

**1.0.69** hatte nur die Rechnung der Familienakte gepinnt und die Oberfläche selbst nachgebaut. **1.0.70** zeigt die **unveränderten
Ansichten der Familienakte** in einem Rahmen – derselbe Weg wie in der Privaten Akte. Der eigene Nachbau ist heraus.

## Was man sieht

Die Seite „Fristen und Aufgaben“ der Familienakte, Zeichen für Zeichen aus ihrem Quelltext:

- Kopf „Fristen und Aufgaben“ mit ⓘ und Knopf „alle“ (alles auf-/zuklappen); jeder Kasten klappt einzeln, gemerkt je Gerät.
- **Mein Kalender** mit Notizen · Tagebuch · App-Glocke, „Ton und Dauer“, Ansichten Tag … Jahr, „+ Termin“, « ‹ Heute › ⤢ (Vollbild),
  Monatsraster mit Farbbalken, Liste „In diesem Zeitraum“ (Zeitraum / Alle offenen, „+ Eintrag“, ✓, Stift, Mülleimer, Auge), Doppelte.
- Zähler Überfällig / Bald fällig / Offen (antippbar = Filter), „Frist oder Aufgabe anlegen“, „Offene Fristen und Aufgaben“,
  „Erledigte und zurückgestellte Punkte“, Papierkorb, „Kalender verbinden“.
- **Das eine Eingabefenster**: Chips Erinnerung · Tagebuch · Notiz, Textfeld, Mikrofon, Kamera, Haken; Tagebuch mit den fünf
  Stimmungs-Gesichtern der Familienakte (Klaus 04.12.: im Kalender benannte Ausnahme von „keine Emojis“) und „Alle Tagebucheinträge ›“.
- Darunter ein Kasten „Tagebuch und Notizen“ (Ziel von „Alle Tagebucheinträge ›“; in der Familienakte ist das eine eigene Seite).
- App-Glocke: ein unsichtbarer zweiter Rahmen läuft immer mit und zeigt sich oben, wenn eine Erinnerung läutet – auch auf anderen Seiten.

Bilder: `docs/design/kalender-1.0.70/`.

## Wie es gebaut ist

| Teil | Ort |
|---|---|
| Gestell (Tresor öffnen, Register lesen, Ansichten hinstellen, Backup-Brücke) | `kalender-rahmen/seite.tsx`, `index.html`, `seite.css` |
| Eigener Speichername | `kalender-rahmen/arbeitsbereich.ts` |
| Bau | `node tools/kalender-rahmen-bauen.mjs --quelle ../Meine-Familienakte` (esbuild, Tailwind wie die Familienakte) |
| Ergebnis, gepinnt | `assets/kalender-rahmen/` (`kalender.js`, `kalender.css`, `index.html`, `seite.css`, `HERKUNFT.json` mit Commit und SHA-256) |
| Prüfung | `--pruefen` in `npm test`: Fingerabdrücke von Bündel **und** Gestell. Neu gebaut wird dabei nicht (die Familienakte liegt hier nicht). |
| Anschluss in der App | `assets/kalender.js` (Knopf, Seite, Glocke-Rahmen, `PBKalender`), `assets/kalender.css` |
| Brücke im Rahmen | `assets/kalender-bruecke.js` (Gerätekalender, Windows, Mikrofon) |
| Gerätekalender Android | `FamilienakteKalenderPlugin.java`, byte-gleich aus der Familienakte bis auf die Paketzeile (`tools/native/geraetekalender-nachziehen.mjs`, `--pruefen` in `npm test`) |

Nie von Hand ändern: `assets/kalender-rahmen/*`, das Plugin. Verbesserungen in der Familienakte, dann neu bauen.

**Benannte Abweichungen (nur im Bau, die Dateien der Familienakte bleiben unverändert):**

1. `ReminderCenter` steht in `app/health-portal.tsx` (5400 Zeilen, die ganze App) und ist nicht exportiert. Das Werkzeug schneidet über den
   Syntaxbaum von TypeScript genau diese Erklärung und alles, was sie braucht, heraus (Namen im Pin: `auszugHealthPortal`) und hängt
   `export { ReminderCenter };` an. Ganz genommen wären es 2,4 MB und 277 Quelldateien; so sind es rund 490 KB.
2. `lib/demo-workspace.ts` wird durch `arbeitsbereich.ts` ersetzt: der Browser-Tresor heißt „PrivatBrainPro:Browser-Tresor“. Ohne das
   teilte sich die Web-App auf github.io den Speicher mit der Familienakte und der Privaten Akte (gleicher Ursprung).
3. Tagebuch-Kasten unter der Seite (siehe oben) und `onGo`: Sprünge zu anderen Seiten der Familienakte gibt es hier nicht.

## Speicher und Backup

- Gespeichert wird mit dem Speicher der Familienakte (`browserVault()`: OPFS, sonst IndexedDB) auf diesem Gerät.
- **Backup des Tresors** nimmt den Kalender mit (`art: "kalender"`, jetzt Form v2: Einträge und Verknüpfungen aus `akteFuerAbgleich`);
  Einlesen ergänzt nur (`akteNachAbgleichSchreiben`), Sicherungen der 1.0.69 (Form v1) werden weiter gelesen.
- **Übernahme aus 1.0.69:** `pb_kalender_v1` (localStorage) wird beim ersten Start einmal übernommen; die alte Ablage bleibt liegen.

## Je Gerät

| | Gerätekalender | Google / Microsoft | Kalenderdatei (.ics) |
|---|---|---|---|
| Android | ja („Kalender auf diesem Gerät“, Rechte erst beim Verbinden) | über den Gerätekalender | ja |
| Windows | – | benannt weggelassen (kein `fa_kalender` in dieser App) | ja |
| Web-App | – | ja, **sobald die Rückkehr-Adresse eingetragen ist** (unten) | ja |

**Rückkehr-Adresse für Klaus (Web-App):** `https://lausiklauskn-png.github.io/Privat-Brain-Pro/assets/kalender-rahmen/` – einzutragen bei
Google (Projekt Familienakte › Clients › Webanwendung › Autorisierte Weiterleitungs-URIs) und Microsoft (Entra › App „Familienakte“ ›
Authentication › Single-Page-Webanwendung). Der Ort des Rahmens bleibt fest; aus dem Pfad abgeleitet, nicht an der laufenden PWA abgelesen.

Mikrofon: in der App über die Spracheingabe der App (`PBDiktat.sitzung` in `native/native-speech.js`, gleiche Wahl wie überall); in der
Web-App die Erkennung des Browsers.

## Proben

- `tools/test-kalender.mjs` (in `npm test`): 47 – Pin, Seite wie Familienakte, Eingabefenster, Eintrag in Raster und Listen, Papierkorb,
  Backup hin und zurück, Übernahme aus 1.0.69, eigener Speichername, PBNetwork, Thema, 360/700/1024/1440 px, Android/Windows gestellt, Glocke.
- `tools/native/test-kalender-app.mjs` (gebautes `www/`, in `test:native-web`): 20.
- `tools/gegenprobe-kalender.mjs`: 13 von 13 Sabotagen gefangen (Bündel ein Zeichen anders, Rahmen fehlt, Gestell ohne Neubau, …).

## Grenzen

- Die Ansichten der Familienakte sprechen Deutsch; nur der Knopf der App folgt DE/EN/RU/PL.
- Erinnerung bei **geschlossener** App nur über den verbundenen Gerätekalender oder die .ics (das Glocken-Plugin der Familienakte ist nicht übernommen).
- Fotos zu Notizen gehen nicht ins Backup. Kein gemeinsamer Kalender mit Familienakte oder Privater Akte.
- Dunkles Thema: nur die Grundfarben folgen. Gradle, Windows-Bau und Gerät sind hier nicht geprüft.
