# Erste Schritte, Backup und Auto-Backup (Klaus 03.12.2026)

Klaus: „Baue diesen genauso nach … die Leisten oben mit dem Abhaken als erste Schritte, dass ich den Tresor öffne, dann das Backup
prüfe, ob ich ein Backup gemacht habe, und das Auto-Backup, ob das funktioniert.“ Vorbild: Familienakte (und Private Akte).

## Bedienung

- **Leiste „Erste Schritte“** unter der Suche der Startseite: Tresor · Backup · Spracherkennung · KI-Schlüssel · Auto-Backup.
  Rot = fehlt, grün = läuft, grau = nicht nötig (lange drücken, nicht bei Tresor und Backup), **gelb** = Auto-Backup gewählt, aber das
  Laufwerk steckt gerade nicht. Tipp auf eine Pille springt an ihre Stelle (Tresor gesperrt → entsperren). Alles grün: „✓ Alles bereit“,
  dann verschwindet die Leiste; zurück kommt nur, was als Pflicht wieder fehlt (Backup älter als 30 Tage und seitdem geändert).
  „Geräte abgleichen“ der Familienakte gibt es hier nicht.
- **Einstellungen › Tresor & Ablage › „Backup des Tresors“**: „Speicher fürs Backup wählen“ (Android-Ordnerauswahl, auch USB-SSD; Windows-Dialog) –
  seit 04.12.2026 nur den Speicher: die App legt darin `Private-Brain-Pro-Backup/` an (Plan „Ein Arbeitsplatz, zwei Fragen“, `SicherungsOrt.java`),
  weist den Arbeitsplatz ab und sagt es ruhig, wenn das Ziel auf demselben Datenträger liegt; „Backup einlesen“ legt auch Mail-Anhänge zurück,
  „Backup jetzt“, „Backup einlesen“, „Neues Passwort und Notfallblatt“, „Erste Schritte wieder zeigen“.
- **Auto-Backup (zweiter Ort)**: Ort wählen, danach höchstens einmal am Tag und nur nach einer Änderung von selbst; am Ort bleibt nur
  das neueste eigene Auto-Backup. Steckt das Laufwerk nicht, wird still übersprungen (Pille gelb mit Hinweis) und beim nächsten
  Anlass (Zurückholen der App, stündlich) nachgeholt.

## Aufbau

| Teil | Datei |
|---|---|
| Kern (byte-gleich aus der Familienakte `lib/`, Pin) | `assets/sicherungskern/` – `sicherung-krypto`, `zweiter-ort`, `einrichten` (TS + erzeugtes JS) |
| Nachziehen / Prüfen | `node tools/sicherungskern-nachziehen.mjs [--quelle ../Meine-Familienakte] [--commit …]`, `--pruefen` in `npm test` |
| Anschluss (Leiste, Kasten, Backup, Einlesen, Auto) | `native/native-sicherung.js`, Stil in `native/native.css` |
| Ordner und Dateien (nur eigene Namen, nie überschreiben) | `SicherungsZiel.java` (Android und Windows), `ProSicherungPlugin.java`, `windows/engine/src/DesktopSicherung.java` |

Sicherungsordner `PrivateBrainPro_Vollsicherung_<Zeit>_verschluesselt/`: `00000.fav` Verzeichnis, `00001.fav` Katalog (mit gemerkten
Suchen und Pro-Übergaben), `00002.fav …` Originale und Mail-Anhänge aus dem Speicherort, zuletzt `Vollsicherung_Verschluesselt.json`
(Kopf im Format der Familienakte: AES-GCM-256, PBKDF2-SHA256 600 000, Datenschlüssel mit Passwort **und** Notfallschlüssel eingepackt).
Beim Auto-Backup zuerst `Zweiter_Ort.json` mit der Kennung dieser Einrichtung. Reihenfolge: schreiben → prüfen (Größen aller Dateien,
Verzeichnis und Katalog ganz entschlüsselt) → Kopf → erst dann eigene alte entfernen.

**Löschen** nur in `SicherungsZiel.entfernen`: Ordnername dieser App **und** Kennungsdatei mit derselben Kennung **und** nur Dateinamen
der Sicherung darin – sonst bleibt der Ordner ganz stehen. Fremde Ordner (auch die der Familienakte) und Dateien bleiben unberührt.

**Freigabe** (Android): `takePersistableUriPermission` für Backup-Ordner und zweiten Ort; die App gibt keine Freigabe zurück, auch nicht
beim Wechsel des Ziels (Lehre Datei-Organizer 03.12.).

## Entscheidungen (für Klaus getroffen)

- Schlüssel wie die Familienakte: **Notfallschlüssel mit Notfallblatt**, kein neues Shamir fürs Backup. Die zwei Shamir-Wege
  (Tresor 5/3, Studio 2/3) bleiben, wie sie sind.
- Format des Kopfes unverändert aus dem Kern (Kennung `familienakte-vollsicherung-verschluesselt`, Marke `familienakte-zweiter-ort`);
  Hinweistexte in Kopf, Marke und Notfallblatt nennen Private Brain Pro. Der Ordner trägt den Namen dieser App; die Aufräum-Regel des
  Kerns läuft über eine Namensabbildung, damit sie unverändert bleibt.
- **Ein Sicherungs-Passwort je Einrichtung**: beim ersten Backup festgelegt, gilt für Knopf und Auto-Backup (Familienakte fragt beim
  Knopf jedes Mal). Kopf und Datenschlüssel liegen im App-Speicher (wie Familienakte Stufe C), das Passwort nirgends.

## Grenzen (benannt)

- **Am Gerät ungeprüft** (Tablet, USB-SSD, Windows). Gradle und der Windows-Bau nur in der CI; `SicherungsZiel` mit javac/JUnit
  gegen die Windows-Bibliotheken geprüft.
- Einlesen legt Katalog und Originale zurück (nur ergänzen, nie überschreiben); **Mail-Anhänge** stehen in der Sicherung, werden aber
  nicht in den Speicherort zurückgelegt (beim Anbieter neu laden). Konten und Passwörter der Mailkonten sind nicht in der Sicherung.
- Das Sicherungs-Passwort wird auf der Seite eingegeben (nicht im nativen Dialog wie das Tresor-Passwort) – wie in der Familienakte.
- Texte DE und EN; RU und PL zeigen Englisch.
- „Beim Schließen nach dem Backup fragen“ der Familienakte ist nicht übernommen.

## Proben

- `tools/native/test-sicherung.mjs` (in `test:native-web`): Pin-Gegenprobe (TS-Byte und JS von Hand → ROT), Leiste rot/grün/grau/gelb,
  Backup schreiben, nichts im Klartext, Prüfung fängt ein gekipptes Bit, Einlesen mit falschem Passwort und mit Notfallschlüssel
  (Katalog gleich, Originale bytegleich über 4 MiB), Aufräumen nur eigener Sicherungen, Laufwerk abgezogen/angesteckt.
  Gegenproben von Hand: Aufräumen ohne Grenze, Prüfung aus, gelb zählt nicht, Leiste an anderer Stelle → je ROT.
- `SicherungsZielTest` (JUnit, Gradle): schreiben/lesen über 4 MiB, Pfade ohne Ausbruch, nie überschreiben, Löschen nur mit Name +
  Kennung + nur eigenen Dateien.
