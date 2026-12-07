# Arbeitstisch: Dateien bearbeiten und in die Akte geben (Klaus 04.12.2026)

Auftrag: `BRIEF_SITZUNG_2026-12-04_ARBEITSTISCH-DATEIEN-IN-DIE-AKTE.md` (Teil 2–4, „Festgelegt“). Private Brain = Arbeitstisch, die Akte = Archiv.

## Bedienung

**Dateien (Explorer).** Jede Datei ist eine Zeile wie in der Privaten Akte (Unterlagen): Art-Kästchen, Name fett, darunter grau
„Bereich · Datum · Name“, rechts **Auge · Stift · In die Akte · Mülleimer**. Gemessen: 40 px je Zeile (vorher 144–192 px, am Handy bis 265 px).
- **Auge**: ansehen (wie bisher „Öffnen“).
- **Stift**: klappt unter der Zeile auf – Titel, Bereich (Bereiche der Akte zur Auswahl), Datum, Absender, Notiz, „Erledigt“. Darunter steht,
  was früher in der Zeile stand (Prüfstand, Herkunft, Kategorie, Bildbeschreibung). PDF/Bild mit Pro-Tresor: „Mit Workflow PDF bearbeiten“.
- **In die Akte**: gibt die Datei mit Bereich, Titel, Datum, Absender und Text an die Akte. Danach ist die Zeile nur markiert
  („in der … · Bereich“); nichts verschwindet von selbst. Ansicht „An die Akte gegeben (n)“ über der Liste.
- **Mülleimer**: fragt. „In den Papierkorb von Private Brain“ (Wiederherstellen unter „Papierkorb (n)“, dort auch „Endgültig entfernen“).
  Bei einer Mail vom Anbieter zusätzlich ein eigener Klick **„Auch beim Anbieter löschen“** mit Rückfrage (Papierkorb des Anbieters).

**Mail.** Der Knopf an der Mail öffnet das Fenster „An <Akte>“: oben die Mail, darunter jeder Anhang mit Haken (PDF/Dokumente an; Logos,
Signaturbildchen, Kalender-Einladungen aus), je Zeile Titel, Bereich, Datum; unten „Mail selbst als Unterlage“ (an, wenn kein Anhang gewählt
werden kann). Ein Knopf „N Unterlagen an <Akte>“. Schon Abgegebenes (gleicher Inhalt, SHA-256) steht als „schon in der …“ da und ist aus.
Markierte Mails in der Liste gehen mit derselben Auswahl ab Werk (ohne Fenster).

**Name und Ziel folgen der Akte.** Läuft Private Brain im Rahmen einer Akte, meldet sie sich (`akte-hallo`); dann heißt jeder Knopf
„An Private Akte“ (bzw. der Name der Akte) und die Übergabe geht per Nachricht an sie. Allein: Familienakte über den Pro-Tresor; Wahl
„Private Akte“ ist da und sagt ehrlich, dass dafür das Fach „Eingang-Private-Akte“ im Tresor-Paket fehlt.

## Protokoll (alle Nachrichten nur zwischen Fenstern derselben Adresse)

| Nachricht | Richtung | Inhalt |
|---|---|---|
| `akte-bereit` | Private Brain → Akte | `{typ, app:'private-brain', protokoll:1}` beim Laden |
| `akte-hallo` | Akte → Private Brain | `{typ, akte:'private-akte'\|'familienakte', name, bereiche:[…], orte:['content://…']}` |
| `akte-ablegen` | Private Brain → Akte | `{typ, id, quelle:'private-brain', dateien:[{datei:File, bereich, titel, datum:'JJJJ-MM-TT', absender, text, notiz, herkunft}]}` |
| `akte-abgelegt` | Akte → Private Brain | `{typ, id, ok, text}` |

`herkunft` (bei Mails): `{art:'mail', konto, ordner, validity, uid, messageId, von, betreff, datum, rueckweg}`. `rueckweg` ist die Adresse
dieses Private Brain mit `#pb-mail=<JSON a,f,v,u,m>`; die Akte öffnet damit den Rahmen. Liegt die Mail nicht mehr im Postfach, bietet
Private Brain „Kopie in Private Brain öffnen“ an (Katalog-Eintrag über die Message-ID), sonst ein Satz.

Über den Pro-Tresor (allein → Familienakte): jede Datei eine Übergabe `familienakte-uebergabe/1`, dazu **eine** Begleitdatei
`familienakte-uebergabe.json`; ihre Einträge tragen neu `titel`, `datum`, `herkunft` (neben `lebensbereich`, `dokumentart`, `vorgang`, `hinweis`).

## Freigaben der Akte (Bedarf Private Akte „nach 0.9.35“, Punkt 4)

`ProVaultPlugin.freigabeInGebrauch` und `ModellAblagePlugin.freigabeInGebrauch` kennen jetzt auch die Orte der Akte:
fest `private-akte-pro-tresor`/`uri` (PaTresorPlugin) und alles, was über `akte-hallo` → `ProVault.orteMelden({app, orte})` bzw. nativ
`FremdeOrte.melden(context, app, orte)` gemeldet wurde (Einstellungsdatei `pb_fremde_orte`, nur `content://`, höchstens 20 je App).

## Dateien

`assets/arbeitstisch.js`/`.css` (Zeile, Stift, Papierkorb) · `assets/akte.js` (Ziel, Handschlag, Ablegen, Rückweg) · `assets/akte-mail.js`
(Fenster, Auswahl ab Werk, nichts doppelt) · Einhängen in `assets/workspace.js` (`fileRow`, `entries`) und `assets/live-mail.js`
(`T`, `shareFamilienakte`, `handToFamilienakte`, `mailDaten`) · `android/…/FremdeOrte.java`, `ProVault.orteMelden`.
Am Katalog-Eintrag neu: `titel`, `bereich`, `dokDatum`, `absender`, `notiz`, `erledigt`, `papierkorb`, `akte{akte,name,bereich,am,weg}`.

## Proben

- `tools/native/test-arbeitstisch.mjs` (gebautes `www/`, gestellte Brücke und gestellte Akte; in `test:native-web`), `BILDER=<Ordner>` legt Bilder ab.
- `tools/native/gegenprobe-arbeitstisch.mjs` (Wegwerf-Kopie von `www/`, je Eingriff muss die Probe rot werden).
- `tools/native/test-ein-arbeitsplatz.mjs` (JVM `FremdeOrteTest`, Wächter „Orte der Akte zählen als in Gebrauch“, Gegenprobe).
- Bilder: `docs/design/arbeitstisch/`.

## Grenzen

- Sammelaktionen für markierte **Dateien** gibt es nicht (die Zeile der Privaten Akte hat keine Haken); markierte **Mails** gehen wie bisher
  über die Auswahl-Leiste (Löschen dort = Papierkorb des Anbieters).
- Der Papierkorb leert sich nicht von selbst. Gesichert wird er mit (Katalog).
- Scan drehen/zuschneiden, PDF teilen: nur über „Mit Workflow PDF bearbeiten“ (Pro-Tresor), nicht in Private Brain selbst.
- Allein → Private Akte: fehlt (Fach im Tresor-Paket, Quelle Workflow PDF Pro).
- Private Akte und Familienakte müssen `akte-bereit/-hallo/-ablegen` annehmen (ihre Sitzungen); bis dahin läuft Private Brain dort „allein“.
- Anhänge, die nur im Speicherort liegen (ohne Daten in der geöffneten Mail), lassen sich im Fenster nicht wählen.
- Windows: `orteMelden` gibt es nur unter Android (dort gibt es die Freigaben). Gradle nur CI, nicht am Gerät.
