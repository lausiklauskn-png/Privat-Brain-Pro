# Was ist neu in 1.0.78

Text für Veröffentlichung, Marktplatz und Pull Request.

**Neu**
- Dateien aus dem Datei-Organizer kommen über den Pro-Tresor von selbst herein, mit Text, Name, Bereich und Datum. Nichts kommt doppelt, nichts wird überschrieben.
- Auf den Knöpfen steht, was beim Tippen passiert, zum Beispiel „Dunkles Design“ oder „Entsperren“.
- Der Kasten „Chefcode“ erscheint auch auf langsamen Geräten.
- Endgültig gelöschte Mails und Dateien bleiben gelöscht. In seltenen Fällen speicherte eine Arbeit im Hintergrund den Eintrag nach dem Löschen noch einmal, und er war nach dem nächsten Start wieder da.

**Besserer Schutz, wenn du eine KI nutzt**
- Platzhalterzeichen in einem fremden Text schalten das Verdecken nicht mehr ab.
- Unsichtbare Zeichen und besondere Leerzeichen oder Bindestriche machen Namen und Kontonummern nicht mehr lesbar.
- Verdeckt werden jetzt auch Straßen wie „Karl-Marx-Straße 5“ oder „Lange Straße 7“, Telefonnummern wie „(04321) 987654“ und Nachnamen in Großbuchstaben nach einer Anrede („Frau TESTFELD“). Rufnummern werden auch am Satzende erkannt, zum Beispiel „Anna, 0171 9876543.“
- Auch in Dateinamen werden Namen, Telefonnummern, IBAN und Anschriften verdeckt, zum Beispiel „Brief_Mara_Testfeld_2026.pdf“ oder „Tel_04321_987654.pdf“.
- In Personenlisten werden Namen und Geburtstage verdeckt, auch in dem kurzen Ausschnitt, den „Direkt mit Claude“ bei der Suche sieht. Auch Nachnamen wie „von der Heide“ werden erkannt.
- Telefonnummern werden auch in der Übersetzung und im älteren Postfach-Fenster verdeckt.
- Stehen zwei Namen nebeneinander, etwa bei den Unterschriften unter einem Vertrag, werden beide verdeckt.
- „KI zu einer Datei“ verdeckt ab dieser Fassung Frage und Text, bevor etwas hinausgeht. Bis einschließlich 1.0.77 gingen beide unverdeckt an Mistral, nur mit deinem eigenen Schlüssel.
- Der KI-Richter ist gesperrt. Im Netz-Fenster, auf der Pinnwand und im Such-Tool konnte er Frage und Texte unverdeckt an eine KI schicken, wenn man ihn mit eigenem Schlüssel eingeschaltet hatte. Die Treffer werden weiter auf dem Gerät nach Bedeutung geordnet.
- Die Datenschutz-Seite sagt genauer, was wohin geht: Netz, Pinnwand, KI und Spracheingabe. Im Impressum stehen Name, Anschrift und Kontakt.
- Lange Strich-Zeilen in Rechnungen halten die App beim Verdecken nicht mehr auf.

**Was noch nicht geht**
- Übersetzung über eine KI im Netz und das ältere Postfach-Fenster verdecken noch keine Anschriften. Bitte dort die Vorschau ansehen, bevor du sendest.
- Fotos gehen unverdeckt an Mistral, wenn du „Bessere Beschreibung per Mistral“ einschaltest, nur mit deinem eigenen Schlüssel. Die Texterkennung läuft auf dem Gerät.
- Einen Namen, den weder Anrede noch Sammlung verrät, erkennt die App nicht sicher, zum Beispiel „Mara TESTFELD“ ohne „Frau“ davor. In Dateinamen gilt das auch, wenn der Nachname zuerst steht („Testfeld_Mara_Rechnung.pdf“) oder alles klein oder zusammengeschrieben ist. Auch zwei Namen mit nur einem Leerzeichen dazwischen erkennt sie nicht ganz.
