# ✦ Mit KI arbeiten (Kopieren für jede KI · Direkt mit Claude)

Klaus 01.12.2026: „Danach bitte auch Private Brain Pro nachziehen“ – dasselbe wie in der Familienakte (Plan dort
`docs/PLAN_2026-12-01_CLAUDE-ZUGANG.md`, Stufe K7). Und: „Auch da bitte den Flying Widget Button für die Kommunikation mit
Claude oder mit anderen KI. Wie bei Familienakte. Gleicher Stil. … wenn ich es kleiner ziehe, dann auch nur das
Texteingabefeld zum Sprechen. Und kann es frei bewegen.“ **Nicht veröffentlicht, Version nicht erhöht, nicht am Gerät.**

## Bedienung

- Unten rechts schwebt der runde, gefüllte Knopf **✦** (wie in der Familienakte). Er lässt sich versetzen (ziehen) und in den
  Einstellungen abschalten („✦-Knopf zeigen“ im Kasten „KI-Schlüssel für Claude“, Thema „KI-Schlüssel“). Dort steht auch der
  Knopf „✦ Mit KI arbeiten“.
- Das Fenster „Mit KI arbeiten“ hat keinen dunklen Schleier: die Seite dahinter bleibt bedienbar. Am Kopf ziehen verschiebt es
  (Platz gemerkt, Doppeltipp setzt zurück). Drei Größen: **klein** (Kopf, eine Zeile Stand, das Eingabefeld mit Mikrofon) ·
  **normal** · **Vollbild**. Wer das Fenster am Griff unten rechts kleiner zieht (unter 230 px Höhe), bekommt von selbst „klein“.
- **Mikrofon** am Eingabefeld: in der App das Mikrofon der App (Androids Sprachfenster, Whisper, Windows), im Browser dessen
  Spracherkennung, wo er eine hat.
- Oben der Umschalter mit zwei Hälften, die Wahl wird gemerkt:
  - **Kopieren und einfügen** (ab Werk) – für jede KI: Auftrag schreiben oder sprechen, auf Wunsch Dateien oder Mails aus der
    Sammlung dazulegen (D01 …), dann „Claude“, „ChatGPT“, „Gemini“ (kopiert und öffnet die Seite), „Auftrag kopieren“ oder
    „Als Datei“. Haken „KI fragt erst nach“ (derselbe Merker wie „KI beim Schreiben“). „Was sieht die KI?“ zeigt genau den
    kopierten Text, „Wer ist wer?“ die Zuordnung (nur auf dem Gerät). Antwort der KI einfügen → „Echte Angaben einsetzen“
    mit Rückweg-Prüfung. Auf diesem Weg geht nichts ins Netz.
  - **✦ Direkt mit Claude** – Gespräch über den eigenen Schlüssel:
- Beim ersten Öffnen dieses Wegs: Schlüssel eintragen (Link „Schlüssel bei Anthropic holen“). Modell neben dem Umschalter
  wählbar (Opus 5.5 ab Werk, Sonnet 5.5, Haiku 5.5); ein Wechsel beginnt ein neues Gespräch.
- Fragen stellen. Claude sucht und liest in der Sammlung (Dateien und gespeicherte Mails) und kann den **Entwurf einer E-Mail**
  vorschlagen: die Karte zeigt An, Betreff, Text; „Im Schreibfenster öffnen“ öffnet das Postfach der App mit dem Entwurf
  (ohne verbundenes Konto: die Mail-App des Geräts). **Gesendet wird nie von hier**, nur mit dem eigenen Tipp dort.
- „Was ging hinaus?“ zeigt genau den Text, der an Anthropic ging. Darunter die Kosten dieses Auftrags und von heute.

## Regeln im Code

| Regel | Wo |
|---|---|
| Kopierweg: Auftrag und dazugelegte Einträge gehen durch dieselbe Maske und Prüfliste; kopiert oder geöffnet wird nur auf Tipp; bliebe trotz Maske etwas lesbar, wird nichts kopiert | `kopierAuftrag()`, `kopierenTun()` |
| Direkt: ohne Schlüssel und ohne Tipp auf „Senden“ geht nichts hinaus | `assets/claude-direkt.js` `senden()` |
| **„Nur EU-Anbieter zulassen“ sperrt „Direkt mit Claude“** (Anthropic ist kein EU-Anbieter; der Schalter ist ab Werk an). Der Kopierweg bleibt offen wie in „KI beim Schreiben“ | `euNur()`, im Boten und in `senden()` |
| Der Internetschalter der App gilt | `netzAus()` im Boten |
| Frage und jedes Stück aus der Sammlung gehen durch die Maske (Namen, Anschriften, Nummern → Platzhalter; Firmen und Stellen bleiben lesbar) | `torBauen()` über `assets/maske`, `assets/sortierkern/ki-sortieren.js`, Rückweg-Prüfung `assets/pseudokern` |
| Was nach einer Anweisung an eine KI aussieht, unsichtbare Zeichen oder versteckten Text trägt, geht nicht hinaus; ohne Prüfliste gar nichts | `anweisung()` über `modules/pruefer-mail.js`, ausgewertet im Kern |
| Gesundheit: Treffer nur als „gesperrt“; lesen erst nach Ja, je Auftrag | `gesundheit()`, `ausfuehrerBauen()` |
| Einträge mit Warnung der Prüfung (`rec.pruefung.funde`) gehen nicht hinaus; ein PDF, dessen versteckter Text nicht geprüft werden konnte, auch nicht | `ausfuehrerBauen()` |
| „ohne Maske“ gilt für einen Auftrag; danach geht das Gespräch dort weiter, wo es vor dem Klartext stand – der Klartext geht nicht noch einmal mit, und das Fenster sagt es (22.12.2026) | `senden()` (finally, `vorOffen`) |
| Ein Name ohne Anrede in Frage, Auftrag oder Dateiname wird verdeckt, wenn die Sammlung (gespeicherter Text) oder eine gelesene bzw. dazugelegte Datei ihn mit Anrede verrät (22.12.2026) | `stellenZu()`, `tor.lernen()`, `mitLernen()` |
| Unsichtbare Zeichen (weiches Trennzeichen, Nullbreite …) kommen vor Maske und Prüfliste heraus (22.12.2026) | `ohneUnsichtbare()` in `assets/maske-sicher.js` und `index.html` |
| Dasselbe Tor verdeckt auch Frage und Datei-Text im Fenster „KI zu einer Datei“ (Mistral, 22.12.2026) | `PBClaude.verdecken()`, `openKiModal()` in `index.html` |
| Meldungen der App an Claude nennen keine zurückgesetzten Angaben („Zu dieser Suche steht nichts …“) | `ausfuehrerBauen()` |
| Grenzen: 0,50 € je Auftrag, 5 € je Tag (1 $ zählt wie 1 €), danach Rückfrage | Kern `kosten.js`, `weiter` |
| Claude hat vier Werkzeuge: `suchen`, `unterlage_lesen`, `uebersicht` (lesen) und `mail_vorschlagen` (Karte). Keines ändert, löscht oder sendet | `zuschnittBauen()`; der Kern lässt nichts außerhalb seiner festen Liste zu |
| Geöffnet wird nur an einer Stelle, ausgelöst vom Tipp auf der Karte | `entwurfOeffnen()` |
| Der Schlüssel steht in keiner Meldung. Im Browser (geteilte Adresse) wird er **nie** abgelegt; in der App nur mit Haken „auf diesem Gerät merken“ | `schluesselStart()`, `schluesselTeil()` |
| Antworten, Gespräch und Protokoll bleiben in der Sitzung; gespeichert wird nur die Tagessumme, der Platz des Fensters und das Modell | – |

## Bausteine

- **Kern** `assets/claudekern/` (`lauf`, `werkzeuge`, `kosten`, `schluessel`; TS byte-gleich aus der Familienakte `lib/claudekern/`,
  daneben die erzeugte JS-Fassung; Pin `HERKUNFT.json`). Nie von Hand ändern: nur
  `node tools/claudekern-nachziehen.mjs [--quelle ../Meine-Familienakte]`, `--pruefen` läuft in `npm test`.
  Private Brain stellt den Kern über `zuschnitt` ein (eigene Anweisung, Auswahl aus der festen Werkzeug-Liste).
- **SDK** `vendor/anthropic-sdk/anthropic-sdk.mjs`: `@anthropic-ai/sdk` 1.15.0 als eine Browser-Datei (esbuild, aus dem
  `node_modules` der Familienakte; Apache-2.0, `LICENSE` daneben). Keine fremde Adresse zur Laufzeit außer `api.anthropic.com`.
  Dasselbe Werkzeug bündelt und pinnt sie.
- **Anschluss** `assets/claude-direkt.js`/`.css` (Fenster, Tor, Bote, Ausführer). Geladen werden Kern und SDK erst beim
  ersten Öffnen bzw. Senden.
- **Postfach** `assets/live-mail.js`: neuer Haken `PBLiveMail.entwurf({to, subject, text})` – öffnet das Schreibfenster, sendet nichts.
  (Die Familienakte zieht `pb-mail` bei Gelegenheit nach; ihr eigener Weg über die Brücke bleibt.)

## Proben

- `node tools/e2e-claude.mjs` (in `npm test`): 75 Prüfungen (beide Wege) im echten Chromium, Anthropic gestellt, erfundene Dateien, erfundener Schlüssel.
- `node tools/native/test-claude.mjs` (in `npm run test:native-web`): 36 Prüfungen an der App-Seite (`www/`, Capacitor nachgestellt), Handy und Tablet: Knopf und Fenster in der Pro-Oberfläche, Mikrofon der App am Eingabefeld (diktierter Text kommt an), Kopierweg über ProLinks, Internetschalter der App, „auf diesem Gerät merken“. Mit `BILDER=<Ordner>` nimmt sie die Bilder unter `docs/design/direkt-mit-claude/` auf.
- `tools/e2e-live-mail.mjs`: 2 neue Prüfungen zum Haken (40).
- `node tools/claudekern-nachziehen.mjs --pruefen` (in `npm test`).
- Gegenproben von Hand an einer Kopie (je ein eingebauter Fehler, die Probe muss rot werden): 19 von 19 gefangen – EU-Schalter übergangen · Maske fehlt · Prüfliste prüft nichts · Gesundheit gilt nie · Schlüssel im Browser abgelegt · Karte öffnet sich von selbst · Zuschnitt fehlt · „ohne Maske“ bleibt stehen · Freigabe gilt für immer · Grenze fragt nicht · Firmen mitverdeckt · Verwerfen öffnet doch · ein Byte im Kern geändert · Kopierweg: ohne Maske · Anweisung an eine KI geht mit · Seite öffnet ohne den Knopf der KI · Rückweg ohne Prüfung · Haken „KI fragt erst nach“ wirkungslos · Vorschau weicht vom Kopierten ab.

## Benannte Grenzen

- Nie gegen die echte Schnittstelle und nie am Gerät gelaufen (kein Schlüssel in der Sitzung); Kosten nicht gemessen.
- App-Paket (Android, Windows): die Dateien reisen über `assets/` und `vendor/` mit. Hier lief die App-Seite nur als
  Vorschau-Bau (ohne Modell, Texterkennung und Film, die in der Sitzung nicht ladbar sind) mit `test-claude`; die ganze
  `test:native-web`-Kette und Gradle laufen erst in der CI. Am Gerät ungeprüft (auch: ✦-Knopf neben Androids Randgesten).
- „Nur EU-Anbieter zulassen“ ist ab Werk an: wer Claude nutzen will, muss den Schalter ausschalten. Das Thema der
  Einstellungen heißt weiter „KI-Schlüssel (EU)“, obwohl dort jetzt auch der Kasten für Claude steht (Klaus' Entscheidung offen).
- Gelesen wird der Text, den die App für die KI bereitstellt (`getTextForKI`: höchstens 8000 Zeichen, bei PDFs ohne
  versteckte Stücke); ist das Original nicht erreichbar, nur der gespeicherte Auszug (steht dann dabei).
- Gesundheit wird am Bereich und an der Kategorie erkannt, nicht am Inhalt.
- Die Maske kennt keine Profile: Namen kommen aus Absendern der Sammlung und aus den Mustern der Maske. Sie hält auch
  Wortpaare in Großschreibung für Namen (Claude sieht dann mehr Platzhalter als nötig).
- Maske: der Stand hier ist der Pin aus dem Datei-Organizer; die Korrektur der Familienakte vom 01.12. (Rufnummer ohne
  Stichwort direkt vor dem Satzende) kommt erst mit dem nächsten Nachziehen der Maske.
- Der Entwurf geht ins Schreibfenster, wenn das Postfach in dieser Sitzung schon ein Konto kennt; sonst an die Mail-App
  (Text dort auf 1800 Zeichen gekürzt). Ohne Anhänge, nur „An“.
- Kopierweg: nur Text (keine Bilder, keine PDF-Seiten als Bild); Mistral über die Schnittstelle gibt es hier nicht (bleibt in „KI beim Schreiben“).
- „Kleiner ziehen“ geht nur, wo das Fenster einen Griff hat (breite Fenster ab 900 px); am Handy der Knopf „–“.
- Gespräch und Protokoll sind nach dem Neuladen weg. Kein Vorfilter für neue Mails und kein Zettel an die Familienakte
  (Plan V2), kein gemeinsamer Schlüssel im Pro-Tresor (Plan V3).
- Texte Deutsch und Englisch; Russisch und Polnisch zeigen Englisch. Claudes Anweisung ist Deutsch, Claude antwortet in
  der Sprache der Frage.
