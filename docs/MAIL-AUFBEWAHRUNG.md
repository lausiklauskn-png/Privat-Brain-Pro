# Mail-Aufbewahrung: Papierkorb, Newsletter-Ablauf, Stern, Kopien im Tresor, Mail öffnen

Klaus 09.12.2026 (Gerätetest, BookLedgerPro zeigte „Private Brain · 537 · nur lesen · Mail · 537“): viele dieser Mails waren
im Postfach längst gelöscht, die Kopien in Private Brain und im Fach „Private Brain“ des Pro-Tresors wuchsen endlos.
Klaus' Entscheidungen (über die Hauptsitzung Familienakte):

- „wie macht es ein normales E-Mail-Programm … im Tresor würden sie noch liegen bleiben, 7 oder 30 Tage“ (gewählt 7),
  „aus dem Papierkorb gelöscht bedeutet auch gelöscht“;
- „aus dem Papierkorb kann man auch wiederherstellen machen. Man kann auch den Papierkorb sofort leeren. Die Newsletter, das
  machen wir genauso. Genau, die Markierung für die Apps mit Sternchen als Favorit.“;
- abgelaufene Newsletter zusätzlich beim Anbieter in dessen Papierkorb, ohne Rückfrage; Wiederherstellen holt sie dort zurück;
- „in allen Private Brains, auch in den eingebauten … die müssen synchron laufen“.

Umsetzung: `native/native-mail-aufbewahrung.js` (`window.PBMailAufbewahrung`), angeschlossen in `native/native-mail-index.js`,
`native/native-tresorordner.js`, `native/native-mail.js`, `assets/arbeitstisch.js`, `assets/workspace.js`,
`assets/live-mail.js`; Gerät: `MailAufbewahrung.java` (Android und Windows), `ProTresorordner`, `ProVaultPlugin`,
`ProMailPlugin`, `ProSharePlugin`, `TresorEinzug`, Windows `DesktopProTresor`/`DesktopService`.
Probe `tools/native/test-mail-aufbewahrung.mjs` (in `test:native-web`), Gegenprobe `tools/native/gegenprobe-mail-aufbewahrung.mjs`,
Windows `windows/engine/tests/EngineTests.java` (Marken, Sperre, Kopien).

## Was ist die „Kopie“ einer Mail?

- der Eintrag im Katalog von Private Brain (Absender, Betreff, Text bis 8 000 Zeichen, Angaben der Anhänge) – angelegt vom
  Abruf „Alle Postfächer“;
- **neu:** die ganze Mail (.eml mit Anhängen) als Datei im gemeinsamen Format im Fach „Private Brain“ des Pro-Tresors
  (`Private Brain/Mail/<uuid>.fpt`) – für die anderen Pro-Apps lesbar (Abschnitt 6);
- die Zeile im **Inhaltsverzeichnis** des Fachs (geschrieben von Private Brain Pro), die die anderen Apps sehen.

## 1. Papierkorb von Private Brain

- Ist eine Mail im Postfach gelöscht (in der App gelöscht, oder der wöchentliche volle Abruf findet sie beim Anbieter nicht
  mehr), wird ihre Kopie **nicht mehr sofort vergessen**, sondern liegt im Papierkorb von Private Brain
  (`r.papierkorb = <Zeitpunkt>`, `r.papierkorbGrund = 'postfach'`). In keiner Mail-Liste zählt sie mehr mit.
- Frist: **ab Werk 7 Tage**, wählbar 7 · 14 · 30 (`pb_mail_korb_tage_v1`). Danach endgültig weg (beim Öffnen der App,
  stündlich und nach jedem Abruf).
- Ansicht: Explorer › „Papierkorb (n)“. Jede Mail-Zeile trägt „im Papierkorb bis <Datum>“; oben **„Alle wiederherstellen (n)“**,
  **„Papierkorb leeren (n)“** (sofort, nach einer Rückfrage) und der Satz „Gelöschte Mails bleiben 7 Tage im Papierkorb …“ mit der
  Wahl der Tage, Erklärung hinter ⓘ. Je Zeile „Wiederherstellen“ und „Endgültig entfernen“.
- **Wiederherstellen** gibt der Mail den **Stern** (Stern = behalten, Abschnitt 3); hatte Private Brain sie beim Anbieter in
  dessen Papierkorb gelegt (abgelaufener Newsletter), holt es sie dort an ihren alten Ort zurück (gefunden über die Message-ID).
  Eine im Postfach selbst gelöschte Mail holt Private Brain beim Anbieter nicht zurück (ihr alter Ort ist nicht sicher bekannt).
- Liegt die Mail wieder beim Anbieter (dort zurückgeholt), verlässt die Kopie den Papierkorb von selbst.
- **Endgültig weg** heißt: Katalog-Eintrag gelöscht, Datei im Tresor gelöscht, **Grabstein** gemerkt
  (`pb_mail_grabsteine_v1`: Message-ID, sonst Kennung; höchstens 5 000, 400 Tage) – ein späterer Abruf legt die Mail nicht
  wieder an, auch wenn sie beim Anbieter noch im Papierkorb liegt. Ist der Tresor gerade zu, wird das Löschen der Datei gemerkt
  (`pb_mail_kopien_weg_v1`) und beim nächsten Aufräumen nachgeholt.
- Dateien und selbst eingelesene Mail-Dateien im Papierkorb haben keine Frist (wie bisher); „Papierkorb leeren“ nimmt auch sie
  aus Private Brain, die Originale bleiben, wo sie liegen.

## 2. Newsletter laufen ab – genauso in den Papierkorb

- **Newsletter** heißt: Kopfzeile `List-Id`/`Precedence: bulk` oder `List-Unsubscribe` (mit Web- oder Mail-Adresse), oder der
  Absender ist als „Ist Werbung“ markiert. **Nie** Newsletter: Absender „Ist wichtig“, Mails mit Anhang (Rechnungen, Belege),
  Mails, in denen nur im Text ein Abmelde-Link steht (Fußzeile einer Rechnung).
- **Ablauf**: das späteste Datum aus dem Text („gültig bis“, „Angebot endet“, „vom … bis …“, „KW 43“ – `native-mail-expiry.js`)
  plus ein Tag Nachsicht; ohne eindeutiges Datum **14 Tage nach Eingang**.
- Abgelaufen → **beim Anbieter in dessen Papierkorb** (ohne Rückfrage, dort zurückholbar; nur mit Message-ID) und die Kopie in den
  **Papierkorb von Private Brain** (`papierkorbGrund = 'newsletter'`) – wiederherstellbar wie jede gelöschte Mail, nach der Frist
  endgültig weg.
- Mit Stern oder übernommen: nie.
- Proben älterer Werkzeuge schalten den Ablauf mit `window.pbMailNewsletterAblauf = false` ab (wie `pbMailPrefetch`).

## 3. Immer behalten = Stern (Favorit)

Eine Mail mit **Stern** löscht Private Brain nie von selbst – weder als abgelaufenen Newsletter noch nach der Frist im
Papierkorb. Im Postfach gelöscht, bleibt sie als Kopie „nur noch in Private Brain“ (`r.mailNurHier`) und geht nicht in den
Papierkorb; liegt sie schon dort und bekommt den Stern, holt Private Brain sie heraus.

- Stern heißt: Stern beim Anbieter (`\Flagged`) oder in Private Brain (`r.mailStar`). Dazu zählen weiter Absender „Ist wichtig“
  und frühere „Zurückholen“-Vermerke.
- **In eine App abgelegt → Stern automatisch**: in Private Brain und, solange die Mail beim Anbieter liegt, auch dort – so ist er
  überall sichtbar, auch in den eingebauten Private Brains. Erkannt an:

  | Kennzeichen | wer setzt es |
  |---|---|
  | `r.akte` | Private Brain im Rahmen der Privaten Akte oder Familienakte nach `akte-ablegen`/`akte-abgelegt` |
  | `r.mailAbgelegt = {app, am}` | Private Brain nach „An Familienakte senden“ (`familienakte`) und „An BookLedgerPro“ über den Tresor (`bookledgerpro`) |
  | **Marke „übernommen“ im Tresor** | die andere App – siehe unten |

- Nimmt Klaus den Stern im Postfach wieder ab, gilt das auch in Private Brain.
- Explorer: Mail-Zeilen mit Stern tragen die Marke „Favorit“.

### Vertrag: Marke „übernommen“ (BookLedgerPro, Familienakte, Workflow PDF Pro, Private Brain V3)

Die App, die eine Mail aus dem Fach **„Private Brain“** übernimmt (z. B. BookLedgerPro „Als Beleg übernehmen“), setzt mit dem
Tresor-Paket die vorhandene Marke:

```java
tresor.markeSetzen("private-brain", eintrag.id);   // eintrag aus tresor.verzeichnis("private-brain")
```

Das legt `Tresorordner/marken/<app>/private-brain--<id>.json` an. Private Brain liest die Marken aller anderen Apps
(`marken("private-brain", app)`) vor jedem Abruf und vor jedem Aufräumen (`ProVault.tresorMarken`) und gibt der Mail den Stern.
Gilt für beide Kennungen: Datei-Kennung einer Kopie und Katalog-Kennung einer „app“-Zeile. Eine Marke zurückzunehmen ist nicht
vorgesehen.

**Sicherheitsregel:** Ist ein Tresor gewählt, aber gesperrt oder nicht erreichbar, kennt Private Brain die Marken nicht und
**löscht dann gar nichts**.

**Grenze:** Die Private Akte steht (noch) nicht in der App-Liste des Tresor-Pakets (`Fach.APPS`) und kann deshalb keine Marke
setzen; was sie im Rahmen übernimmt, trägt ihr eingebautes Private Brain als `r.akte` ein (und gibt den Stern).

## 4. Gleichlauf: dieselbe Regel in allen Private Brains, nur eins räumt zur Zeit auf

- **Dieselbe Regel:** `native-mail-aufbewahrung.js` plus Anschlüsse (oben) und `MailAufbewahrung.java`. Die eingebauten Private
  Brains ziehen diesen Stand als Klon nach: Familienakte `public/apps/pb-mail` (`tools/pbmail-nachziehen.mjs`), Private Akte
  `klone/privat-brain-pro` (`tools/klon-nachziehen.mjs`). **Neue Datei** `native-mail-aufbewahrung.js` muss in deren Dateiliste
  und **vor** `native-mail-index.js` geladen werden (wie in `tools/native/prepare-web.mjs`). Fehlt sie, bleibt alles wie vorher
  (Mails sofort vergessen, Newsletter nicht im Papierkorb) – nichts geht kaputt, aber die Apps laufen nicht gleich.
- **Nur eine zur Zeit:** vor jedem Aufräumen nimmt die App eine Sperre, danach gibt sie sie frei.
  - Mit gewähltem Pro-Tresor: Datei `Private Brain/aufraeumen-sperre.json`
    (`{"format":"pb-aufraeumen-sperre","version":1,"wer":"<Paketname>","am":…,"bis":…}`; kein Inhalt einer Mail), höchstens
    10 Minuten. Angelegt nur, wenn es sie nicht gibt, danach zurückgelesen – wer sie zuerst anlegt, gewinnt. Eine fremde, noch
    gültige Sperre wird nie angefasst; eine abgelaufene wird ersetzt (`ProVault.aufraeumSperre`). `wer` = Paketname der App,
    Windows `de.familyprojekt.privatebrain.pro.windows`.
  - Ohne Tresor: Sperre im Speicher der Seite (`pb_mail_aufraeumen_sperre_v1`) – für mehrere Fenster derselben App.
  - Hält eine andere App die Sperre, räumt diese App diesmal nicht auf und versucht es beim nächsten Mal.
- Jede App räumt ihre **eigene** Kopie auf (eigener Katalog). Dateien im Fach „Private Brain“ legt **nur Private Brain Pro selbst**
  an (nicht das eingebaute im Rahmen einer Akte), damit nichts doppelt im Fach liegt.

## 5. Mail gezielt öffnen – Vertrag für andere Pro-Apps

Android-Intent an Private Brain Pro mit dem String-Extra **`fp_oeffnen`**:

```json
{"art":"mail","datei":"<name der Zeile>","messageId":"<Message-ID oder leer>","id":"<Zeilen-id>","verweis":"<verweis der Zeile>"}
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

Ab Android 11 braucht die aufrufende App im Manifest
`<queries><package android:name="de.familyprojekt.privatebrain.pro.preview"/><package android:name="de.familyprojekt.privatebrain.pro"/></queries>`.

- Gefunden wird in dieser Reihenfolge: `messageId`, `id` (Datei-Kennung der Kopie oder Katalog-Kennung), `verweis`, `datei`.
  Höchstens 4 KiB; nur `art: "mail"`. Läuft Private Brain schon (`singleTask`), kommt der Auftrag über `onNewIntent`
  (`ProSharePlugin`, Ereignis `oeffnen`, `ProShare.oeffnenAbholen`).
- Private Brain (`PBMailAufbewahrung.mailOeffnen`): liegt die Mail noch im Postfach → dort öffnen (gilt danach als gelesen);
  sonst die Kopie in Private Brain, auch aus dem Papierkorb, mit „Diese Mail liegt nicht mehr im Postfach …“ (beim Papierkorb mit
  Datum); sonst „Diese Mail gibt es nicht mehr: sie wurde in Private Brain endgültig gelöscht.“ bzw. „… findet Private Brain
  nicht – weder im Postfach noch als Kopie.“ Geöffnet wird nur; gelöscht, verschoben oder gesendet wird nichts.

## 6. Kopien im Fach „Private Brain“ – Vertrag für BookLedgerPro und die anderen Apps

- Je Mail legt Private Brain Pro die **ganze Mail** (.eml mit Anhängen, beim Anbieter geholt) mit `TresorOrdner.ablegen` ins
  eigene Fach: Datei `Private Brain/Mail/<uuid>.fpt`, Zeile `verschluesselung: "fpt1"`, `art: "message/rfc822"`,
  `name: "<Betreff>.eml"`, `verweis: "Mail/<uuid>.fpt"`, **`id = <uuid>`** (das Tresor-Paket verlangt `datei == id + ".fpt"`;
  die Zeile kann die alte Katalog-Kennung deshalb nicht behalten). Lesen: `tresor.oeffnen("private-brain", eintrag)`.
- Neue Mails bekommen ihre Kopie beim nächsten Aufräumen, vorhandene werden schrittweise nachgezogen (höchstens 40 je Lauf,
  neueste zuerst; eine Mail, die nicht ging, wird einen Tag später wieder versucht). Bis dahin steht sie als „app“-Zeile
  (`id` = Katalog-Kennung, `verweis` `Mail/<Absender>/<Betreff>`, nur Name/Datum/Auszug).
- **Papierkorb = Unterordner:** die Datei wandert nach `Private Brain/Papierkorb/<uuid>.fpt`, `verweis: "Papierkorb/<uuid>.fpt"`,
  gleiche `id` (verschlüsselte Bytes kopiert, per SHA-256 verglichen, dann die alte entfernt; die Verschlüsselung hängt an Kennung
  und Fach, nicht am Ordner). „app“-Zeilen im Papierkorb: `verweis` beginnt mit `Papierkorb/`. Wiederherstellen: zurück nach
  `Mail/`. Nach der Frist oder „Papierkorb leeren“: Datei und Zeile weg.
- Verschoben oder gelöscht werden nur eigene Kopien genau nach dem Muster `(Mail|Papierkorb)/<uuid>.fpt`
  (`MailAufbewahrung.kopieVerschieben`/`kopieLoeschen`, `ProVault.tresorKopieAendern`, `ProMail.tresorKopie`).
- Die Message-ID steht nicht in der Zeile, sondern im Kopf der .eml.

## Proben und Grenzen

- `test-mail-aufbewahrung` (gestellte Brücke, erfundene Mails), Gegenprobe `gegenprobe-mail-aufbewahrung.mjs`, Windows-Engine
  (Marken, Sperre, Kopien ablegen/verschieben/lesen/löschen).
- **Ungeprüft:** Gradle (nur CI), Gerät, echtes Intent einer anderen App, echte große Postfächer (Nachzug von 500 Mails dauert
  mehrere Abrufe).
