# Mail-Aufbewahrung: Papierkorb, Newsletter-Ablauf, immer behalten, Mail öffnen

Klaus 09.12.2026 (Gerätetest, BookLedgerPro zeigte „Private Brain · 537 · nur lesen · Mail · 537“): viele dieser Mails waren
im Postfach längst gelöscht, die Kopien in Private Brain und im Fach „Private Brain“ des Pro-Tresors wuchsen endlos.
Klaus' Entscheidung: „wie macht es ein normales E-Mail-Programm … im Tresor würden sie noch liegen bleiben, 7 oder 30 Tage“
(gewählt 7), „aus dem Papierkorb gelöscht bedeutet auch gelöscht“.

Umsetzung: `native/native-mail-aufbewahrung.js` (`window.PBMailAufbewahrung`), angeschlossen in
`native/native-mail-index.js`, `native/native-tresorordner.js`, `assets/arbeitstisch.js`, `assets/workspace.js`.
Probe `tools/native/test-mail-aufbewahrung.mjs` (in `test:native-web`), Gegenprobe `tools/native/gegenprobe-mail-aufbewahrung.mjs`.

## Was ist die „Kopie“ einer Mail?

- der Eintrag im Katalog von Private Brain (Absender, Betreff, Text bis 8 000 Zeichen, Angaben der Anhänge) – angelegt vom
  Abruf „Alle Postfächer“ (`native-mail-index.js`);
- daraus die Zeile im **Inhaltsverzeichnis** des Fachs „Private Brain“ im Pro-Tresor (`PBTresorordner.zeilen`, geschrieben
  von Private Brain Pro). Diese Zeilen sehen die anderen Pro-Apps (BookLedgerPro: „nur lesen“).

## 1. Papierkorb von Private Brain

- Ist eine Mail im Postfach gelöscht (in der App gelöscht, oder der wöchentliche volle Abruf findet sie beim Anbieter nicht
  mehr), wird ihre Kopie **nicht mehr sofort vergessen**, sondern liegt im Papierkorb von Private Brain:
  `r.papierkorb = <Zeitpunkt>`, `r.papierkorbGrund = 'postfach'`. In keiner Mail-Liste zählt sie mehr mit.
- Frist: **ab Werk 7 Tage**, wählbar 7 · 14 · 30 (`pb_mail_korb_tage_v1`). Danach ist sie endgültig weg (beim Öffnen der App
  und stündlich, außerdem nach jedem Abruf).
- Ansicht: Explorer › „Papierkorb (n)“ (Arbeitstisch). Jede Mail-Zeile trägt „im Papierkorb bis <Datum>“; oben der Satz
  „Gelöschte Mails bleiben 7 Tage im Papierkorb …“ mit der Wahl der Tage, die Erklärung hinter ⓘ.
  „Wiederherstellen“ holt die Kopie zurück und merkt sie als **behalten** (`r.mailBehalten`; nie mehr von selbst gelöscht).
  „Endgültig entfernen“ löscht sofort.
- Liegt die Mail wieder beim Anbieter (dort aus dem Papierkorb geholt), verlässt die Kopie den Papierkorb von selbst.
- **Endgültig weg** heißt: Katalog-Eintrag gelöscht (Gerät und Speicher) und ein **Grabstein** gemerkt
  (`pb_mail_grabsteine_v1`: Message-ID, sonst Kennung; höchstens 5 000, 400 Tage). Ein späterer Abruf legt diese Mail nicht
  wieder an, auch wenn sie beim Anbieter noch im Papierkorb liegt. Das Inhaltsverzeichnis im Tresor folgt sofort.

### Vertrag für andere Apps: Kopie im Papierkorb

Im Inhaltsverzeichnis des Fachs `private-brain` beginnt der `verweis` einer Kopie im Papierkorb mit **`Papierkorb/`**
(sonst z. B. `Mail/<Absender>/<Betreff>`). Andere Apps zeigen sie als „im Papierkorb von Private Brain“ oder lassen sie weg.
Ist die Frist um, fehlt die Zeile im nächsten Stand des Inhaltsverzeichnisses.

## 2. Newsletter laufen ab

Klaus: „Newsletter, die so und so ungültig sind … ist der Newsletter abgelaufen, soll er auch gleich komplett gelöscht werden.
Nicht mehr hervorholen. Auch nicht in Book Ledger Pro.“

- **Newsletter** heißt: Kopfzeile `List-Id`/`Precedence: bulk` oder `List-Unsubscribe` (mit Web- oder Mail-Adresse), oder der
  Absender ist als „Ist Werbung“ markiert.
  **Nie** Newsletter: Absender „Ist wichtig“, Mails mit Anhang (Rechnungen, Belege), Mails, in denen nur im Text ein
  Abmelde-Link steht (Fußzeile einer Rechnung).
- **Ablauf**: das späteste Datum aus dem Text („gültig bis“, „Angebot endet“, „vom … bis …“, „KW 43“ – `native-mail-expiry.js`)
  plus ein Tag Nachsicht; ohne eindeutiges Datum **14 Tage nach Eingang**.
- Abgelaufen → die Kopie ist **sofort endgültig weg** (nicht erst im Papierkorb), mit Grabstein: der nächste Abruf legt sie
  nicht wieder an, das Inhaltsverzeichnis im Tresor (und damit BookLedgerPro) zeigt sie nicht mehr.
- **Beim Anbieter ändert sich dadurch nichts.** Dort legt Private Brain eine Mail nur in den Papierkorb, wenn Klaus das für den
  Absender in „Aufräumen“ gewählt hat („künftig selbst“) – wie bisher.
- Proben älterer Werkzeuge schalten den Ablauf mit `window.pbMailNewsletterAblauf = false` ab (wie `pbMailPrefetch`).
