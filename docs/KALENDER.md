# Kalender in Private Brain Pro (Fassung 1.0.69)

Klaus, 04.12.2026: „… der Kalender komplett, so wie er … mit Privatakte und Familienakte fertig ist, in Private Brain hineingezogen …
an der passenden Stelle. Auch da soll der Kalender funktionsfähig integriert sein.“ Dazu: Kalender in allen Apps „immer gleich, gepinnt“.

## Wo

- **App (Android, Windows):** Kalender-Symbol in der Leiste links neben dem Zahnrad. Die sieben Hauptwege bleiben, wie sie sind.
  Auf sehr schmalen Handys (unter 360 px Breite) steht „Kalender“ stattdessen oben im ☰-Menü – dort bliebe in der Leiste kein Platz
  für die Hauptwege (gemessen mit `test-gp-kopfleiste`).
- **Web-App (PWA):** Knopf „Kalender“ in der Werkzeugzeile neben „Einstellungen“.
- Eigene Seite (`#panel-kalender`, Adresse `#kalender`), Zurück/Vorwärts und Android-Zurück wie bei jeder Seite.

## Was

| Teil | Bedienung |
|---|---|
| Ansichten | Tag · Woche · 2 Wochen · 3 Wochen · Monat · Jahr, ‹ Heute ›, Kalenderwoche; Wahl gemerkt (`pb_kalender_ansicht_v1`) |
| Termine | farbige Balken, „von – bis“ über mehrere Tage, 20 Farben; Tipp auf einen Termin öffnet ihn zum Bearbeiten |
| Ein Eingabefenster | Glocke (Erinnerung), Buch (Tagebuch), Blatt (Notiz) öffnen **dasselbe** Fenster mit der passenden Art; die Chips im Fenster schalten nur die Art. Nach dem Speichern bleibt es offen („Nächster Eintrag …“) |
| Sprechen | Mikrofon im Fenster (in der App das eine Mikrofon der Leiste, `PBDiktat`, gleiche Weiche wie überall). „Erinnere mich morgen um 9 Uhr, Jens anzurufen“ füllt Tag und Uhrzeit und wird „Jens anzurufen“; „Tagebucheintrag …“ wird ein Tagebucheintrag ohne das Schlüsselwort |
| Tagebuch | mit Stimmung (fünf Stufen, in Worten, keine Emojis), ohne Erinnerung |
| Notiz | ohne Erinnerung; will der Text ausdrücklich erinnert werden, ist „Erinnern lassen“ schon an und ein Termin hängt an der Notiz |
| Erinnerungen | zur Uhrzeit, 15/60 Min., 1/2/7 Tage vorher, am Tag 9 Uhr (mehrere zugleich) |
| Glocke | meldet fällige Erinnerungen oben auf dem Bildschirm (Öffnen · Erledigt · OK); im Browser auch als Mitteilung, wenn erlaubt |
| Listen | „Demnächst“, „Notizen“, „Tagebuch“, „Papierkorb“ (ab Werk zu), je auf- und zuklappbar |
| Doppelte | gleiche Termine (gleiche Kennung oder gleicher Titel, Tag, Uhrzeit): „Zusammenführen“ behält den älteren, der bekommt Notiz/Farbe/Erinnerungen des anderen, der andere geht in den Papierkorb; „Beide behalten“ merkt die Gruppe |
| In den Gerätekalender | alle offenen Termine als `.ics` mit ihren Erinnerungen (VALARM): in der App „Öffnen mit …“ (Kalender-App übernimmt sie), im Browser Teilen oder Speichern. Tagebuch und Notizen gehen nicht hinaus |
| Sprachen | Deutsch, Englisch, Russisch, Polnisch |

## Gleich in allen Apps: der gepinnte Kern

Die Rechnung kommt **byte-gleich aus der Familienakte** (`lib/`) nach `assets/kalenderkern/` – TypeScript und daraus erzeugtes JS,
Pin `HERKUNFT.json` (Quelle Familienakte `61a3e85`, Fassung 2.28.99, PR #299):

| Datei | Inhalt |
|---|---|
| `kalender.ts` | Termine, Erinnerungen (`erinnerungsZeiten`, `erinnerungsName`), `.ics` (`icsDatei`) |
| `kalender-ansicht.ts` | Ansichten, Zeitraum, Wochen-Balken, 20 Farben, KW |
| `kalender-eingabe.ts` | das eine Eingabefenster: Arten, `speicherPlan` |
| `kalender-doppelte.ts` | `doppelteTermine`, `ergaenzung` |
| `family-privacy.ts` | von `kalender.ts` gebraucht |
| `kalender-text.ts` | **Auszug** aus `family-memory.ts`: `erinnerungAusText`, `tagebuchAusText`, `erinnerungsTitel` |

Nur über `node tools/kalender-nachziehen.mjs [--quelle ../Meine-Familienakte] [--commit <ref>]`; `--pruefen` läuft in `npm test`.
Nie von Hand ändern – in der Familienakte pflegen, dann hier nachziehen.

**Benannte Abweichung (Auszug):** `family-memory.ts` zieht über seine Importe den ganzen Sortier-Kern der Familienakte nach
(rund 1,5 MB Modelldaten). Das Werkzeug schneidet deshalb genau den Block „`export type ErinnerungsVorschlag`“ bis vor
„`function exactDeadline`“ heraus, Zeichen für Zeichen; der Pin trägt den Fingerabdruck der ganzen Quelldatei und des Auszugs.
Findet das Werkzeug die beiden Marken nicht mehr, bricht es ab (dann Werkzeug anpassen, nicht den Auszug).

Die Private Akte nimmt dieselben Dateien über ihren Klon der Familienakte; die Oberfläche hier ist eigene (Vanilla-JS, kein React),
die Regeln dieselben. Die `.ics` trägt „Private Brain Pro“ statt „Familienakte“ im Kopf und eine eigene UID-Endung
(`@private-brain-pro`) – die Rechnung der Datei bleibt die des Kerns.

## Speicher

- Auf diesem Gerät, `localStorage` `pb_kalender_v1`, in der Form der Familienakte (`recordType` „task“ für Termine, „memory“ mit
  `data.art` „tagebuch“/„notiz“ für Tagebuch und Notizen). Gelöscht wird zuerst in den Papierkorb (`data.geloeschtAm`).
- **Backup des Tresors** nimmt den Kalender als eigene verschlüsselte Datei mit (`art: "kalender"` im Verzeichnis); „Backup einlesen“
  ergänzt nur (gleiche Kennung: der neuere Stand gilt, nichts doppelt). Jede Kalenderänderung zählt fürs Auto-Backup wie eine
  Katalogänderung. Ein Backup geht jetzt auch, wenn nur Kalendereinträge da sind.

## Grenzen (ehrlich)

- **Die Glocke läutet nur, solange Private Brain Pro offen ist** (auch im Hintergrund-Tab des Browsers, solange die Seite lebt).
  Für Erinnerungen bei geschlossener App: „In den Gerätekalender“ – dann erinnert der Kalender des Geräts. Ein eigener Weckdienst
  (Android AlarmManager) ist nicht gebaut.
- Kein Abgleich mit Google- oder Microsoft-Kalender und kein Einlesen fremder Kalender (die Familienakte kann das; hier nicht übernommen).
  Die `.ics` legt Termine an; ändert man einen Termin später, entsteht beim erneuten Übergeben je nach Kalender-App ein Update
  (gleiche UID, höhere SEQUENCE) oder ein zweiter Eintrag.
- Die Einträge liegen im Speicher der App (wie Einstellungen und Katalog), nicht verschlüsselt im Tresor-Ordner; verschlüsselt sind sie
  im Backup.
- Kein gemeinsamer Kalender mit der Familienakte oder der Privaten Akte (jede App eigener Speicher).
- Erkannt wird Deutsch („erinnere mich …“, „Tagebucheintrag …“) – wie im Kern; in den anderen Sprachen Tag und Zeit von Hand.

## Proben

- `node tools/test-kalender.mjs` (in `npm test`): echter Chromium-Lauf über `index.html`, 42 Punkte – Knopf und Seite, Ansichten,
  Fenster mit allen drei Arten, „erinnere mich morgen um 9“, „Tagebucheintrag …“, Bearbeiten, Jahr → Tag, Papierkorb, Doppelte,
  Glocke, `.ics`, Backup-Schnappschuss, vier Sprachen, keine Emojis, Kern-Dateien geladen, 360 px ohne Querlaufen.
- `node tools/gegenprobe-kalender.mjs`: elf Eingriffe in einer Wegwerf-Kopie (Skript fehlt, Navigation, Kern-Plan übergangen,
  Text nicht gelesen, Löschen ohne Papierkorb, Doppelte, Glocke, `.ics`-Name, Backup, doppeltes Einlesen, Englisch) und ein
  geändertes Byte im Kern – jeder muss ROT werden.
- App-Leiste gegen das gebaute `www/`: `test-gp-kopfleiste`, `test-compact-network`, `test-compact-controls`, `test-folders-layout`,
  `test-first-paint`, `test-filme`, `test-adaptive` grün.
- Ungeprüft: Gerät, Gradle/Windows-Bau (nur CI), echte Übergabe der `.ics` an eine Kalender-App.
