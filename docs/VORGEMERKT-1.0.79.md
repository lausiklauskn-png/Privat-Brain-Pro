# Vorgemerkt für 1.0.79

- native-tresorordner.js: Knopf „Inhaltsverzeichnis jetzt schreiben“ bleibt manchmal ohne Rückmeldung (test-tresorordner:129, 1 von 14 Läufen, 23.12.2026).
  Wege: zeigen() ohne Text (später(), 150 ms) überschreibt den Hinweis; oder Tipp während busy -> aktualisieren gibt null -> Text ''.
  Kein Datenverlust, Schreiben wird nachgeholt. Fix: Hinweis einige Sekunden behalten, bei busy auf den laufenden Auftrag warten; beides nachstellen + Gegenprobe.
- idbPutDa/ENTFERNT aus 1.0.78 mitnehmen.

## Empfang aus dem Pro-Tresor (Frage HS-WPP, 24.12.2026; am Code von main geprüft, Vorbild private-akte#279)

Zeilen: `native/native-pro-verbund.js` (NPV), `index.html`, `assets/organizer-eingang.js` (OE).

1. **Falscher Steckbrief bei gleichem Namen (nachgestellt).** `steckbriefFuer` (OE 39) nimmt den Dateinamen, wenn die Prüfsumme nicht im
   Index steht. Steht dort eine andere Datei gleichen Namens, bekommt die Datei deren Text, Titel und Absender. Fix: über den Namen nur,
   wenn der Index-Eintrag keine eigene Prüfsumme hat und der Name dort genau einmal vorkommt.
2. **Speicher wächst.** Gelesen wird einzeln (NPV 90–99), aber `signFile` behält jede Datei bis zum Schließen in `SESSION_FILES`
   (index.html 1495, 1539). Fix: beim dauerhaften Import nicht behalten, das Original liegt schon in der App. Mit vielen großen Dateien messen.
3. **Index zu früh abgehakt.** Er wird quittiert, wenn gerade keine seiner Dateien offen ist (NPV 101–105). Kommen Dateien derselben
   Übergabe später (Absender unterbrochen), fehlt ihnen Text und Titel. Fix: erst abhaken, wenn alle Dateien des Index da waren.
4. **Warten zählt Abholungen, nicht Zeit** (NPV 92, `WARTEN_HOECHSTENS` 3): schreibt der Absender lange, werden Dateien ohne Index übernommen.
5. **„Abbrechen“ beendet nur die laufende Datei**, die Abholung geht weiter (jede Datei ist ein eigener `signBatch`).
6. Je Datei wird das Verzeichnis des Fachs mehrmals neu gelesen (`Uebergaben.finden`); mit 557 Dateien messen.
7. Dateien ohne lesbaren Text werden mit Namen und Original aufgenommen und quittiert; dem Nutzer am Ende sagen, wie viele.
