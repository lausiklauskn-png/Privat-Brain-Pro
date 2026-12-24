# Organizer-Eingang: Dateien aus dem Datei-Organizer über den Pro-Tresor (Klaus 21.12.2026 über HS5, Fassung 1.0.78)

Klaus' Richtung: **kein eigener Datei-Organizer in Private Brain Pro.** Der Datei-Organizer (eigene App oder in Familienakte/Private Akte)
bekommt das Ziel „Private Brain Pro“ und legt bestätigte Dateien in den gemeinsamen Pro-Tresor. Private Brain holt sie dort ab und
ordnet sie in seinen Dateibaum ein.

## Format (für die Sitzungen Datei-Organizer, Familienakte, Private Akte)

| | |
|---|---|
| Fach | `eingang-private-brain` (Ordner „Eingang-Private-Brain“, steht im Tresor-Kanon) |
| Vertrag | `familienakte-uebergabe/1`, `ziel: "private-brain"`, `quelle`: `datei-organizer`, `familienakte` oder `private-akte` |
| Je Datei | eine Übergabe, höchstens 20 MiB, `dokumentId` `organizer:<sha256[0:32]>` |
| Bezug | alle Dateien einer Übergabe tragen denselben `bezug` `organizer-<kennung>` (wie `bezugFuer` in `lib/organizer-ziel.ts` der Familienakte) |
| Index | **zuletzt** `organizer-index.json` (`format: "datei-organizer-index"`, Fassung 1, nur mit genau diesen Dateien, mit `text`), gleicher `bezug` |
| Quittung | wie bisher: Marke `im-eingang` erst nach Katalogeintrag und SHA-256-Prüfung der Originalkopie |

## Was Private Brain damit tut

- **Abholen** automatisch beim Öffnen der App, beim Zurückholen und nach dem Entsperren des Pro-Tresors (nur wenn er offen ist und etwas
  im Eingang liegt); Meldung „n Dateien aus dem Pro-Tresor übernommen (Explorer › Dateien)“. Der Knopf „Eingang prüfen und übernehmen“
  (Einstellungen › Tresor & Ablage › Zusammenarbeit mit Pro-Apps) bleibt. Immer nur ein Abholen zugleich.
- **Index zuerst lesen** (`indexLesen` aus dem Sortier-Kern). Jede Datei bekommt ihren Steckbrief über SHA-256; über den
  Dateinamen nur, wenn der Index dort keine Prüfsumme nennt und der Name genau einmal vorkommt (1.0.79):
  - **Text aus dem Index – keine zweite Texterkennung.** Fehlt der Text im Index, liest Private Brain wie sonst selbst.
  - **Anzeigename „Art · Absender · Datum“** (`r.titel`); die Originaldatei behält ihren Namen.
  - **Bereich = Kategorie** (`r.bereich`, `r.category`), am Stift änderbar (ändert dann auch die Kategorie).
  - **Absender** gegen die in Private Brain schon bekannten vereinheitlicht (`absenderVereinheitlichen`, Kern `abgleich.js`), **Datum** als Dokumentdatum.
- **Nichts doppelt:** gleiche Datei (SHA-256) wird kein zweiter Eintrag; dort wird nur ergänzt, was fehlt – nie überschrieben, was du gesetzt hast.
- **Warten auf den Index (1.0.79):** eine Datei mit Organizer-Bezug ohne ihren Index wartet, bis 30 Minuten nichts Neues derselben Übergabe
  dazugekommen ist (`WARTEN_RUHE_MS`, gemerkt in `pb_organizer_warten_v1`, übersteht Neustarts); dann wird sie beim nächsten Abholen ohne übernommen.
  Kommt der Index später, werden Name, Bereich, Absender, Datum und (nur wo selbst kein Text gelesen wurde) der Text nachgetragen – nie
  überschrieben, was du gesetzt hast.
- **Fortschritt und Abbruch (1.0.79):** „Aus dem Pro-Tresor: k von n“; „Abbrechen“ hält nach der laufenden Datei an, auch nach einem Schließen
  der App kommt genau der Rest. Dateien ohne lesbaren Text werden genannt (Bilder zählen nicht mit).
- **Speicher (1.0.79):** übernommene Dateien werden nicht in `SESSION_FILES` gehalten; Suche und Listen ziehen alle 100 Dateien und am Ende nach
  (`sammlungFertig`), nicht je Datei. Dateien des Organizers gehen nicht mehr durch „Stapel prüfen“.
- **Der Index wird kein Eintrag**; er wird quittiert, wenn **alle** seine Dateien übernommen sind (1.0.79; „n angekündigte Dateien fehlen noch“).
- **Nur die App** (Android, Windows). Die PWA hat keinen Tresor-Eingang (Klaus 21.12.).

## Teile

- `assets/organizer-eingang.js` (rein, Node-prüfbar): Index auswerten, Steckbrief zuordnen, Anzeigename, Vorlage, Anwenden.
- `native/native-pro-verbund.js`: `receive` (Index zuerst, Warten, Index zuletzt quittieren, Gleichlauf-Sperre), `autoAbholen`; erlaubte Absender jetzt auch `datei-organizer`, `private-akte`.
- `index.html` `signFile(…, vor)`: übernimmt den Text statt `readContent`.
- `assets/sortierkern/` auf Datei-Organizer `76fe197` (0.4.49), neue Einstiege `index-format.js`, `abgleich.js`, `neu-auswerten.js`, `titelmuster.js` (nur über `tools/sortierkern-nachziehen.mjs`).
- Tresor-Paket `de.familyprojekt.tresor` auf Workflow PDF Pro `d2b7910` (nur über `tools/native/tresor-nachziehen.mjs`): kennt jetzt die
  Schreiber `datei-organizer` und `private-akte` – **ohne das sah Private Brain die Einträge des Organizers im Eingang gar nicht.**

## Proben

`tools/native/test-eingang-menge.mjs` (1.0.79: 557 erfundene Dateien, Abbruch, Neustart, Speicher; `MENGE=`, `KB=`) und
`tools/native/test-organizer-eingang.mjs` 36 (Teil A Modul in Node, Teil B gebaute App mit gestelltem Tresor und Originalablage;
`BILDER=` legt die Fotos ab), Gegenprobe `tools/native/gegenprobe-organizer-eingang.mjs` 29 Fälle, darunter (doppelte Texterkennung, kein Warten, Index
zu früh quittiert, Überschreiben, kein Absender-Abgleich, alter Absender-Stand, Bereich nicht Kategorie, kein Gleichlauf-Schutz, kein
automatisches Abholen). Beim Bau gefunden: ohne Gleichlauf-Sperre griffen Knopf und automatisches Abholen auf dieselben Einträge zu.

**Ungeprüft:** echter Datei-Organizer als Sender (das dritte Ziel bauen andere Sitzungen), Gradle, Windows-Bau, Gerät.
