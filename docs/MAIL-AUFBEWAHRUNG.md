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

## 3. Immer behalten – Vertrag für die anderen Apps

Mails, die in eine App übernommen oder von Klaus markiert wurden, löscht Private Brain **nie von selbst** – weder nach Ablauf
im Papierkorb noch als abgelaufenen Newsletter. Wird eine solche Mail im Postfach gelöscht, geht ihre Kopie gar nicht erst in
den Papierkorb, sondern bleibt als Kopie „nur noch in Private Brain“ (`r.mailNurHier`). Wird eine Kopie, die schon im
Papierkorb liegt, nachträglich übernommen, holt Private Brain sie beim nächsten Aufräumen dort heraus.

Woran Private Brain „behalten“ erkennt (`PBMailAufbewahrung.behalten`):

| Kennzeichen | wer setzt es |
|---|---|
| Stern beim Anbieter (`\Flagged`), eigener Stern, Absender „Ist wichtig“, „Wiederherstellen“ im Papierkorb, aus dem Anbieter-Papierkorb zurückgeholt | Klaus (in Private Brain oder seinem Mailprogramm) |
| `r.akte` | Private Brain im Rahmen der Privaten Akte oder Familienakte nach `akte-ablegen`/`akte-abgelegt` (`assets/akte.js`, `assets/akte-mail.js`) |
| `r.mailAbgelegt = {app, am}` | Private Brain selbst nach „An Familienakte senden“ (`familienakte`) und „An BookLedgerPro“ über den Tresor (`bookledgerpro`) |
| **Marke „übernommen“ im Tresor** | die andere App – siehe unten |

### Marke „übernommen“ (für BookLedgerPro, Familienakte, Workflow PDF Pro, Private Brain V3)

Die App, die eine Mail aus dem Fach **„Private Brain“** übernimmt (z. B. BookLedgerPro „Als Beleg übernehmen“), setzt mit dem
vorhandenen Tresor-Paket die Marke:

```java
tresor.markeSetzen("private-brain", eintrag.id);   // eintrag aus tresor.verzeichnis("private-brain")
```

Das legt `Tresorordner/marken/<app>/private-brain--<id>.json` an (die Datei im Fach bleibt, wie sie ist). `id` ist die
Kennung der Zeile im Inhaltsverzeichnis (= Kennung des Katalog-Eintrags in Private Brain). Private Brain liest diese Marken
aller anderen Apps vor jedem Abruf und vor jedem Aufräumen (`ProVault.tresorMarken`, Android `ProTresorordner.aufbewahrungMarken`,
Windows `DesktopProTresor`, gemeinsamer Teil `MailAufbewahrung.marken`). Eine Marke zurückzunehmen ist nicht vorgesehen.

**Sicherheitsregel:** Ist ein Tresor gewählt, aber gesperrt oder nicht erreichbar, kennt Private Brain die Marken nicht und
**löscht dann gar nichts** – es versucht es beim nächsten Mal wieder.

**Grenze:** Die Private Akte steht (noch) nicht in der App-Liste des Tresor-Pakets (`Fach.APPS`) und kann deshalb keine Marke
setzen; was sie im Rahmen übernimmt, trägt ihr eingebautes Private Brain als `r.akte` in seinem eigenen Katalog.

## 4. Gleichlauf: dieselbe Regel in allen Private Brains, nur eins räumt zur Zeit auf

Klaus: „in allen Private Brains, auch in den eingebauten … die müssen synchron laufen: Privatakte, Familienakte und Private
Brain extern“.

- **Dieselbe Regel:** alles steht in `native/native-mail-aufbewahrung.js` (plus die Anschlüsse in `native-mail-index.js`,
  `native-tresorordner.js`, `assets/arbeitstisch.js`, `assets/workspace.js`, `assets/live-mail.js`) und in
  `MailAufbewahrung.java`. Die eingebauten Private Brains ziehen diesen Stand als Klon nach:
  Familienakte `public/apps/pb-mail` mit `tools/pbmail-nachziehen.mjs`, Private Akte `klone/privat-brain-pro` mit
  `tools/klon-nachziehen.mjs`. **Neue Datei:** `native-mail-aufbewahrung.js` muss in deren Dateiliste und vor
  `native-mail-index.js` geladen werden (wie in `tools/native/prepare-web.mjs`). Fehlt sie, bleibt alles wie vorher
  (Mails werden sofort vergessen, Newsletter nicht gelöscht) – es geht nichts kaputt, aber die Apps laufen nicht gleich.
- **Nur eine zur Zeit:** vor jedem Aufräumen nimmt die App eine Sperre, danach gibt sie sie frei.
  - Mit gewähltem Pro-Tresor: Datei `Private Brain/aufraeumen-sperre.json` im Tresor
    (`{"format":"pb-aufraeumen-sperre","version":1,"wer":"<Paketname>","am":…,"bis":…}`; kein Inhalt einer Mail),
    höchstens 10 Minuten gültig. Angelegt wird sie nur, wenn es sie nicht gibt; danach zurückgelesen – wer sie zuerst anlegt,
    gewinnt. Eine fremde, noch gültige Sperre wird nie angefasst; eine abgelaufene wird ersetzt
    (`ProVault.aufraeumSperre`, Android `ProTresorordner.aufraeumSperre`, Windows `DesktopProTresor`,
    gemeinsam `MailAufbewahrung.sperre`). `wer` ist der Paketname der App (Private Brain Pro, Familienakte, Private Akte
    unterscheiden sich daran), Windows `de.familyprojekt.privatebrain.pro.windows`.
  - Ohne Tresor: eine Sperre im Speicher der Seite (`pb_mail_aufraeumen_sperre_v1`) – für mehrere Fenster derselben App.
  - Hält eine andere App die Sperre, räumt diese App diesmal nicht auf und versucht es beim nächsten Mal (stündlich, nach jedem
    Abruf, beim Öffnen).
- Jede App räumt ihre **eigene** Kopie auf (eigener Katalog). Die Zeilen im Inhaltsverzeichnis des Fachs „Private Brain“
  schreibt nur die App mit der Kennung `private-brain`.

## 5. Mail gezielt öffnen – Vertrag für andere Pro-Apps

Eine andere Pro-App (z. B. BookLedgerPro „Mail öffnen“ bei einer Zeile aus dem Fach „Private Brain“) öffnet eine bestimmte Mail
in Private Brain Pro mit einem **Android-Intent** und dem String-Extra **`fp_oeffnen`**:

```json
{"art":"mail","datei":"<Name der .eml im Fach Private Brain>","messageId":"<Message-ID-Kopf>"}
```

```java
// Die veröffentlichte App (Kanal „public“) heißt de.familyprojekt.privatebrain.pro.preview, ein späterer Kanal „stable“
// de.familyprojekt.privatebrain.pro – die erste installierte nehmen.
for (String paket : new String[] {"de.familyprojekt.privatebrain.pro.preview", "de.familyprojekt.privatebrain.pro"}) {
    Intent i = getPackageManager().getLaunchIntentForPackage(paket);
    if (i == null) continue;
    i.putExtra("fp_oeffnen", json.toString());
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    startActivity(i);
    break;
}
```

Ab Android 11 braucht die aufrufende App dafür im Manifest
`<queries><package android:name="de.familyprojekt.privatebrain.pro.preview"/><package android:name="de.familyprojekt.privatebrain.pro"/></queries>`.

- `datei` ist der `name` der Zeile im Inhaltsverzeichnis (Betreff + `.eml`), `messageId` der Kopf `Message-ID` mit spitzen
  Klammern. Eins von beiden genügt; die Message-ID geht vor (Betreffe sind nicht eindeutig).
- Höchstens 4 KiB; nur `art: "mail"` wird angenommen. Die Activity ist `singleTask` – läuft Private Brain schon, kommt der
  Auftrag über `onNewIntent` an (`ProSharePlugin`, Ereignis `oeffnen`, abgeholt mit `ProShare.oeffnenAbholen`).
- Was Private Brain tut (`PBMailAufbewahrung.mailOeffnen`):
  1. liegt die Mail noch im Postfach → sie öffnet sich dort (beim Anbieter geladen, gilt danach als gelesen);
  2. sonst die Kopie in Private Brain – auch aus dem Papierkorb – mit dem Satz „Diese Mail liegt nicht mehr im Postfach …“
     (beim Papierkorb mit dem Datum, bis zu dem sie dort bleibt);
  3. gibt es sie gar nicht mehr: „Diese Mail gibt es nicht mehr: sie wurde in Private Brain endgültig gelöscht.“ bzw.
     „… findet Private Brain nicht – weder im Postfach noch als Kopie.“
- Geöffnet wird nur; gelöscht, verschoben oder gesendet wird nichts.
- Die eingebauten Private Brains (Familienakte, Private Akte) haben ihren eigenen Paketnamen; der Vertrag gilt für die App
  Private Brain Pro. In der Familienakte öffnet der Rückweg `#pb-mail=…` (assets/akte.js) wie bisher.
