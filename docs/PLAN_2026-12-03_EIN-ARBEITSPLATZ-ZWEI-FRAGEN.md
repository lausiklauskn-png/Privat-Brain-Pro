# Ein Arbeitsplatz, zwei Fragen (Klaus 2026-12-03)

Anlass: Gerätetest 1.0.67 am Tablet. Ablage („Private Brain Pro Arbeitsordner“), Pro-Tresor („Family_Projekt_de“) und
Backup lagen an drei einzeln gewählten Orten; eine Sitzung hatte „Arbeitsordner getrennt vom Tresor“ gesagt, die Tresor-Hilfe
meldete „zwei Ordner“ als Fehler. Klaus' Entscheidung, gilt für alle Pro-Apps (Private Brain, Familienakte, Private Akte, …):

## Die Regel

**Ein Gerät, ein Arbeitsplatz. Jede Kopie auf einem anderen Datenträger. Von Gerät zu Gerät über das Backup.**

Der Nutzer beantwortet nur zwei Fragen und wählt dabei nur den **Speicher**, nie einen Ordner:

| Frage | Antwort | Was die App selbst anlegt (feste Namen) |
|---|---|---|
| „Wo arbeitest du auf diesem Gerät?“ | SD-Karte oder interner Speicher | `Family_Projekt_de/` = gemeinsamer Pro-Tresor; darin je App ihr eigener Unterordner (Private Brain: `Private Brain/`), in den nur sie schreibt, und die Fächer für Übergaben |
| „Wohin sicherst du?“ | SSD, Festplatte, andere Karte | einen festen Backup-Ordner je App; Auto-Backup höchstens einmal am Tag, wenn der Datenträger steckt |

- Jede App schreibt ihre Arbeitsdateien in **ihren** Unterordner im gemeinsamen Tresor. „Getrennt“ heißt: eigener Unterordner,
  nicht eigener Ort. Dateien tauschen die Apps über die Fächer.
- Jede App macht ihr **eigenes** Backup und liest nur ihr eigenes wieder ein. Fällt eine App weg, geht nichts verloren; sie gibt
  nur nichts Neues mehr hinein.
- Schutz vor Verlust kommt vom zweiten **Datenträger**, nicht von mehreren Ordnern auf derselben Karte.
- Gerät zu Gerät: Backup auf die SSD, am anderen Gerät „Backup einlesen“ (Sicherungs-Passwort oder Notfallschlüssel; das Backup
  hängt am Passwort, nicht am Gerät). Einlesen **ergänzt** nur, überschreibt nie.

## Doppelungen

- **Private Brain:** Katalog und Originale sind am Inhalt erkannt (SHA-256). Dieselbe Datei aus drei Handy-Backups wird **ein**
  Eintrag (`mergeData` in `native/native-vault.js` überspringt bekannte Fingerabdrücke). Eine an einem Gerät geänderte Datei ist
  ein anderer Inhalt und erscheint als zweite Fassung – gewollt, nichts wird still ersetzt. Mails tragen ihre Message-ID.
- **Doppelt wird es bei Einträgen ohne feste Kennung**, die auf mehreren Geräten getrennt entstehen oder abgeglichen werden
  (Befund Private Akte: Kalender). Dort braucht jeder Eintrag eine eigene, beim Anlegen vergebene Kennung, und beim Einlesen gilt:
  gleiche Kennung = derselbe Eintrag, die jüngere Änderung zählt. Das ist in der Privaten Akte zu bauen, nicht hier.

## Stand und Schritte

1. Erledigt (PR #194): ein beim Pro-Tresor abgewiesener Ordner nimmt der Ablage nicht mehr die Android-Freigabe; die Hilfe führt
   nicht mehr zu „Anderen Ordner wählen“ am verbundenen Tresor.
2. Offen: Liegt die Ablage außerhalb des Tresors, ruhiger Hinweis statt roter Leiste, mit **„Ablage in den Tresor umziehen“**
   (kopieren, prüfen, erst dann umstellen; alter Ordner bleibt, bis der Nutzer ihn löscht).
3. Offen: Backup nur mit Speicherwahl; die App legt einen festen Backup-Ordner an.
4. Offen: Einlesen legt auch Mail-Anhänge zurück.
5. Für die anderen Pro-Apps dieselbe Regel; Kalender-Kennungen in der Privaten Akte.

Ältere Pläne mit dem Tresor im Mittelpunkt (`docs/TRESORORDNER.md`, Tresor-Hilfe 15.11.) bleiben gültig; dieser Plan legt fest,
dass die Ablage **im** Tresor liegt und der Nutzer nur Speicher wählt.
