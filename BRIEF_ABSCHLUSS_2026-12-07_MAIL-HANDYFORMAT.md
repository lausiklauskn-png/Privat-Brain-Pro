# Abschluss 07.12.2026 – Postfach im Handyformat wie Telekom Mail (Private Brain Pro 1.0.72)

Auftrag: Hauptsitzung (session_01PwFFS1nhDffNLZdwEyiJaz) nach Klaus' Brief `BRIEF_SITZUNG_2026-12-08_EINGANG-UEBERNOMMEN-FEHLER.md`
(Meine-Familienakte), Teil 7, Punkte 21–26. Freibrief 07.12.2026: bauen, prüfen, zusammenführen, veröffentlichen.

**Vorschau mit Bildern:** [docs/vorschau/mail-handyformat-1.0.72/vorschau.html](docs/vorschau/mail-handyformat-1.0.72/vorschau.html)
(schmal 390 px: Ordner, Liste, Mail, „⋯“, Schreiben; breit 1280 px: nebeneinander, eingeklappt, übereinander).
Klaus hatte das Telekom-Muster schon gewählt – gebaut wurde direkt danach.

## Was gebaut ist

| Punkt | Umsetzung |
|---|---|
| 21 Meldungen | flach, höchstens zwei Zeilen; ein Tipp schließt, ein neuer Satz steht wieder da. Schmal fällt die Ortszeile „Konto · Ordner“ weg (steht im Kopf). |
| 22 Schmal: drei Ebenen | Ordner (je Zeile mit Zahl, darüber Konto/Abrufen/„⋯“) → Mails („‹ Posteingang · 42“) → Mail im Vollbild („‹“, „3 von 42“, Weiterleiten, „⋯“ mit Verschieben, Papierkorb, Spam, ungelesen, Stern, Teilen). Absender-Zeile einzeilig, Tipp zeigt „An“. Runder Knopf unten rechts: Antworten bzw. Neue Mail. Dreimal Zurück = wieder bei der Navi-Leiste; Androids Zurück geht dieselben Schritte. |
| 23 Schreiben im Vollbild | ✕, Senden, „⋯“ (Anhänge, Prüfung, Entwurf, Schreibhilfe); An mit Cc/Bcc, Betreff mit Büroklammer, Mikrofon am Text, der Text nimmt den Rest des Fensters; Anhänge darunter. |
| 24 Breit | geteilte Ansicht bleibt; Ordnerspalte klappt auf Strich-Symbole (Pfeil unten in der Spalte oder Zusammenschieben), gemerkt; in „übereinander“ dasselbe für die Leiste oben; dort die Liste nur rund drei Mails hoch, Suche und Knöpfe in einer Zeile (auch beim Schreiben). |
| 25 Weniger oben | ein Pfeil, immer an derselben Stelle; Kontozeile nur auf der Ordner-Ebene. |
| 26 Vollbild | im Mail-Reiter (schmal) sind App-Name, ←/→/☰ und Reiterleiste weg; „‹“ auf der Ordner-Ebene führt zurück zur Ansicht mit Navi-Leiste. |

Schmal heißt wie bisher: Fenster bis 900 px breit oder hochkant (also auch Tablet hochkant). Nur die App (Android, Windows); die
Web-App (PWA) bleibt wie sie war. Alle Knöpfe im Kopf drücken die vorhandenen Knöpfe – Ordner laden, Senden, Weiterleiten,
Antworten gehen dieselben Wege wie vorher (gesperrt, solange Anhänge geprüft werden).

Nicht übernommen: „Drucken“ (die Mail steht in einem abgeschotteten Rahmen ohne Skripte), Wischen zwischen Mails.

## Proben

- neu `tools/native/test-mail-ebenen.mjs` 43 (in `test:native-web`; `BILDER=1` legt die Vorschau-Bilder neu an)
- Gegenprobe `tools/native/gegenprobe-mail-ebenen.mjs`: 13 von 13 gefangen, Kontrolle grün (ein Fall war zuerst falsch gesetzt – die Mail-Zeile hatte dreifachen Schutz; jetzt eine Regel, ein Wächter)
- bewusst nachgezogen, weil schmal jetzt Ebenen statt Ordnerleiste, Zurück oben statt in der Mail und kein App-Kopf im Mail-Reiter:
  `test-mail-device` 145, `test-adaptive`, `test-panes` 55, `test-compact-network` 42, `test-mail-index` 126
- grün ohne Änderung: `test-mail-alle-konten` 37, `test-compact-controls`, `test-folders-layout`, `test-claude`, `test-android-diktat`,
  `test-speech`, `test-mail-translation`, `test-arbeitstisch`, `test-kalender-app`, `test-design-26`, `test-help` …

## Veröffentlichung

**Veröffentlicht 07.12.2026** Android (Lauf 47876874087, APK SHA-256 `c77b234b…38cc`), Windows (Lauf 47876880101, Setup SHA-256 `8549435a…16dc`), Marktplatz angestoßen; Nachweis `docs/VEROEFFENTLICHUNG-1.0.72.md`. Nicht erneut auslösen; nächste 1.0.73.

## Startauftrag für die nächste Sitzung

1. **Familienakte:** Klon `public/apps/pb-mail/` mit `node tools/pbmail-nachziehen.mjs` auf 1.0.72 nachziehen. **Nicht** `app/postfach.tsx`
   anfassen – das baut die Familienakte-Sitzung (session_01PwFFS3kKPYZLs2G9t7eN7X) parallel (flache Kopfzeile, „‹ Zurück“).
   Prüfen, ob die Ebenen im Rahmen greifen (der Block hängt an `native` = `PBMailDevice`; die Brücke `apps/fa-pbmail-bruecke.js` stellt es).
2. **Private Akte:** Klon mit `node tools/klon-nachziehen.mjs` nachziehen.
3. In beiden Akten: Zurück auf der Ordner-Ebene führt im Rahmen heute zur Suche von Private Brain (`PBNavigation.back` / `navigate('search')`),
   nicht zur Navi der Akte. Dafür braucht es eine Nachricht an den Rahmen (z. B. `akte-zurueck`), die die Akte annimmt.
4. Am Gerät mit Klaus ansehen: Handy (Telekom-Konto), Tablet hochkant und quer, DeX.
