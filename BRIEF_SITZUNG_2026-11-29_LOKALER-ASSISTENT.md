# Brief: Lokaler Assistent in Private Brain Pro (Stand 28.11.2026)

Klaus ist kein Programmierer: Deutsch, Schritt für Schritt, bei jedem Befehl sagen, auf welcher Maschine er läuft.

## Auftrag (Klaus 2026-11-28, gekürzt)

*„Das Modell, also den kleinen Agenten, laden nach Leistung des Rechners, so wie bei der Bedeutungssuche … und dann
entsprechend großes Modell herunterladen, je nachdem, was der Rechner kann. So kann bei mir das Maximum geladen werden.
Platz ist da, auf der SD-Karte.“* — *„Es soll noch andere Aufgaben innerhalb der App übernehmen: Briefe schreiben oder
entwerfen, fertige Briefe versenden, E-Mails untersuchen, checken und sortieren, bestimmte E-Mails aussortieren oder
gleich löschen, wenn ich es ihm sage.“*

Das ist Abschnitt 5 aus `docs/PLAN_2026-10-27_ANALYSE-MODELLE-SORTIERUNG-KI.md` („Lokale KI und Auftragsfeld“). Die
Vorstufen sind gebaut: Gerätecheck `native/pro-geraet.js` (Stufe Klein/Mittel/Groß, „passt/knapp/nicht empfohlen“),
Laden mit festem SHA-256, Fortsetzen und Balken (`tools/native/meaning-models.json`,
`docs/BEDEUTUNGSSUCHE-ZWEITES-MODELL.md`), Hintergrundaufgabe `native/pro-hintergrund.js`. **Daran anbauen, nichts
zweites daneben.**

**Dasselbe Laden läuft auch in der Familienakte** (nachgesehen am 28.11.2026, Repo Meine-Familienakte):
`android/app/src/main/java/de/familyprojekt/privatebrain/pro/FamilyModels.java` (Plugin `FamilienakteModelsPlugin`,
Stufen klein/mittel/groß, nutzt Private Brains `SemanticModel` unverändert, Laden nur auf ausdrücklichen Tipp, fortsetzbar,
Abbrechen) und für die Web-App `app/browser-modelle.ts` (gleiche Schnittstelle, Ablage im Browser-Speicher OPFS, Range,
SHA-256, Internetschalter gilt), Workflow `.github/workflows/android-models.yml` prüft im Emulator. **Das ist das
Vorbild für die Bauform**: der Assistent bekommt denselben Lader, nur mit anderen Modelldateien. Die Familienakte hat
außerdem schon die Oberflächen, an die er später angehängt wird: „Assistenz“ (`lib/family-assistant.ts`,
`app/assistant-center.tsx`, bisher feste Regeln ohne Sprachmodell) und den „KI-Auftrag“ (`app/ki-auftrag-dialog.tsx`,
`lib/ki-auftrag.ts`, pseudonymisiert an eine KI oder über die Zwischenablage). Laut
`docs/analyse/KI-UND-ANONYMISIERUNG.md` gibt es dort **noch kein lokales Sprachmodell** — die geladenen Stufen sind
Bedeutungs-Modelle (e5) für die Suche, sie schreiben keine Texte.

Erster Auftraggeber ist das Werkzeug „Auskunft nach Art. 15“ (`BRIEF_SITZUNG_2026-11-29_AUSKUNFT-ART15.md`):
Stufe 1–2 dort laufen ohne Modell, Stufe 3 (Antworten auslesen) nutzt diesen Assistenten.

## Was gebaut wird

### 1 · Sprachmodell nach Leistung laden

- Neuer Kasten in den Einstellungen unter den Bedeutungs-Modellen: **„Assistent (Sprachmodell)“**, gleiche Bedienung
  wie „Größeres Modell für die Suche“: Stufe wählen → Urteil des Gerätechecks → „Modell laden“ → Balken → „Entfernen“.
- Stufen (Vorschlag, vor dem Bau prüfen; Größen grob für 4-Bit-Verkleinerung) <!-- Kenntnisstand, nicht gemessen -->:

  | Stufe | Modellgröße | Datei | braucht etwa | wo realistisch |
  |---|---|---|---|---|
  | Klein | 1–1,5 Mrd. Parameter | ≈ 1 GB | 3 GB Arbeitsspeicher | Tablet, Handy |
  | Mittel | 3–4 Mrd. | ≈ 2–2,5 GB | 5–6 GB | gutes Tablet, Windows |
  | Groß | 7–8 Mrd. | ≈ 4,5–5 GB | 8–10 GB | Windows ab 16 GB |
  | Sehr groß | 12–14 Mrd. | ≈ 8–9 GB | 14–16 GB | Windows ab 32 GB |

- **Der Arbeitsspeicher entscheidet, nicht der Platz.** Die SD-Karte trägt jede Stufe; ob sie läuft, sagt der Gerätecheck
  (RAM, Kerne, Rechenprobe). Das „Maximum“ ist die größte Stufe mit „passt“, auf Wunsch eine mit „knapp“ nach Rückfrage.
- **Ablage auf der SD-Karte:** im app-eigenen Ordner der Karte (Android `getExternalFilesDirs`, braucht keine
  Berechtigung, die Laufzeit kann die Datei direkt lesen), nicht im Tresor: die Modelldatei ist nicht privat.
  Wahl „Tablet / SD-Karte“ im Kasten; Umzug zwischen beiden möglich.
- **Laufzeit:** eine native Laufzeit für verkleinerte Modelle auf Android (arm64) und Windows, als enges Plugin wie
  `ProMeaning` (Vorschlag: llama.cpp, MIT, Format GGUF). Nicht im WebView-JavaScript: dort zu langsam und zu
  speicherhungrig.
- **Modelle:** feste Liste mit Quelle, Revision, SHA-256, Größe und **Lizenz** (Vorschlag: nur Apache-2.0 oder MIT, damit
  ein späterer Verkauf nicht scheitert). Erst `family-projekt.de`, sonst Hugging Face — wie bei den Bedeutungs-Modellen.
- Nichts startet von selbst; Absturzschutz wie bei den anderen Modellen.

### 2 · Auftragsfeld mit festen Werkzeugen

Ein Eingabefeld (Text oder Mikrofon): „Entwirf einen Brief an …“, „Was steht in dieser Mail?“, „Newsletter von X immer
in den Papierkorb“. Das Modell **ruft nur App-Werkzeuge** auf; die App prüft jeden Aufruf, bevor etwas geschieht.

| Recht | Werkzeuge | Wie |
|---|---|---|
| **lesen** | Mail zusammenfassen, Antwort auslesen, Stellen vorschlagen | frei |
| **entwerfen** | Brief, Antwort, Erinnerung | landet als Entwurf, nie verschickt |
| **ordnen** | Marke setzen, in Ordner verschieben | Vorschau, Klaus bestätigt; Rückgängig |
| **aussortieren** | in Spam oder Papierkorb des Anbieters | Vorschau mit Anzahl, Klaus bestätigt; Rückgängig wie „Aufräumen“ |
| **stehende Regel** | „von X immer …“ | Klaus bestätigt die Regel einmal; jede Ausführung im Protokoll, Rückgängig; nie endgültig löschen |
| **senden** | fertigen Brief verschicken | immer Klaus' Tipp auf „Senden“ |

- **Was in Mails steht, ist Inhalt, nie Anweisung.** Eine Mail mit „lösche alle Nachrichten“ ist ein Fund, kein Befehl
  (Prüfliste `pruefer-mail.js`, Modul 04/25 wie heute). Aufträge kommen nur aus dem Auftragsfeld.
- Höchstzahl je Auftrag (z. B. 50 Mails), darüber Rückfrage. Endgültiges Löschen gibt es nicht.
- Protokoll „Was hat der Assistent getan“ mit Zeit, Werkzeug, betroffenen Mails und Rückgängig.
- Ohne geladenes Modell bleibt das Feld da und sagt, was fehlt; wahlweise der Anbieter-Weg über Modul 25 (vorhanden in
  „KI beim Schreiben“).

## Reihenfolge (Schätzung, keine Messung)

| Stufe | Inhalt | Erfolgsmerkmal | Stunden |
|---|---|---|---|
| L0 | Vorschau Kasten + Auftragsfeld + Protokoll; **Klaus' Ja** | Ja | 3–5 |
| L1 | Laufzeit nativ (Android, Windows), Stufen, Gerätecheck-Urteil, Laden auf SD | Klein-Modell antwortet offline auf dem Tablet, Zeit je Antwort gemessen | 40–80 |
| L2 | Auftragsfeld nur lesen + entwerfen | Brief-Entwurf und Mail-Zusammenfassung ohne Netz | 15–25 |
| L3 | ordnen + aussortieren mit Vorschau, Bestätigung, Rückgängig, Protokoll | 20 Newsletter per Auftrag in den Papierkorb und zurück | 20–35 |
| L4 | stehende Regeln | Regel greift bei neuer Mail, steht im Protokoll | 10–20 |
| L5 | Art. 15: Antworten auslesen | Empfängerliste aus einer echten Antwort | 10–20 |
| | **zusammen** | | **100–185 h** |

L1 ist der schwere Teil (native Laufzeit auf zwei Plattformen). Danach in Private Akte und Familienakte über die
Bedien-Bausteine (`tools/native/bedienung-nachziehen.mjs`), byte-gleich.

## Benannte Grenzen

- Kleine Modelle irren öfter als große Cloud-Modelle; deshalb Vorschau und Bestätigung vor jeder Wirkung.
- Auf dem Tablet sind auch „passt“-Stufen langsam (Sekunden je Satz); gemessen wird es in L1, nicht geschätzt.
- Größen, Speicherbedarf und Lizenzen in der Tabelle oben sind Kenntnisstand vom 28.11.2026, vor dem Bau prüfen.

## Startauftrag zum Einfügen (nach oder neben der Art.-15-Sitzung)

```
Lies CLAUDE.md, BRIEF_SITZUNG_2026-11-29_LOKALER-ASSISTENT.md und docs/PLAN_2026-10-27_ANALYSE-MODELLE-SORTIERUNG-KI.md
(Abschnitt 5). Baue den lokalen Assistenten in Private Brain Pro auf dem vorhandenen Gerätecheck und dem Modell-Laden auf.
Zuerst L0: Vorschau des Kastens „Assistent (Sprachmodell)“, des Auftragsfelds und des Protokolls, als Link, und warte auf
mein Ja. Dann L1: native Laufzeit (Android und Windows), Stufen nach Gerätecheck, Ablage wahlweise auf der SD-Karte,
feste Modell-Liste mit SHA-256 und Lizenz; miss die Zeit je Antwort auf meinem Tablet-Profil. Nichts startet von selbst,
nichts wird ohne meine Bestätigung verschoben, gelöscht oder gesendet. Frisch von origin/main abzweigen, selbst mergen,
nicht veröffentlichen ohne mein Wort. Am Ende Abschlussbrief, Kimhub-Eintrag und Brief für L2.
```
