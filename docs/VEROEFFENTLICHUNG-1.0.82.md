# Private Brain Pro 1.0.82 veröffentlicht (Android, Windows, Marktplatz)

Veröffentlicht am 26.12.2026, 16:45 UTC (Android) und 16:16 UTC (Windows), gestartet von der Hauptsitzung (HS-NEU).
Inhalt: PR #227, Merge `fe1b45ce268823d6ce26da1a3e808adeaa551c2f`. Was neu ist: [Was ist neu in 1.0.82](WAS-IST-NEU-1.0.82.md).
Version 1.0.82/82, Windows gleich, Updateprobe 1.0.41 → 1.0.82, Cache v125. Beide Releases stehen auf dem Merge.

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.82/Private-Brain-Pro-1.0.82.apk):
  78.940.586 Bytes, SHA-256 `ab832fa5a9d7572f3c84455ddfd5868171bd9cf27536601331f46ecf62a35b8e`; daneben `.aab`
  (78.596.539 Bytes, SHA-256 `033d5daff2837c30700e42a7d2f3bc0efb0f1f92bc996ff7e2c2cec9a4fb021f`, nach Angabe von GitHub, nicht
  heruntergeladen). Lauf 51973730369, grün.
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.82/Private-Brain-Pro-Windows-1.0.82-x64-setup.exe):
  118.203.806 Bytes, SHA-256 `ea48248840f32705d4bfc721fe817bfe3ad80e5d03d831491fa8f821e8a149d3`. Lauf 51973732395, grün.
  Der Installer ist wie bisher nicht signiert.
- Marktplatz (Setup zusätzlich am Release v1.0.82, gleiche Prüfsumme): Lauf 51977513521, grün.

Prüfungen auf main am selben Stand, alle grün im 1. Versuch: Android 51969379607, Windows 51969379584, Webseite 51969379595, Signierung 51969379611.

APK und Setup wurden für diesen Nachweis am 28.12.2026 über die öffentlichen Adressen geladen; Größe und SHA-256 stimmen. Vier geänderte
Dateien (`native-tresor-befund.js`, `native-semantic.js`, `native-nachlesen.js`, `assets/arbeitstisch.js`) liegen in der APK zeichengleich wie auf main.

**Ungeprüft:** Tablet und andere echte Geräte, der halbe Tresor-Stand auf einer echten SD-Karte und die Bedeutungssuche mit dem echten Modell
(in den Proben gestellt). Die Webseite selbst ist von hier gesperrt, nur der Lauf ist grün.

**Vorgemerkt für 1.0.83** (unabhängige Prüfung von 1.0.82):
- B1: „Dateien ohne Eintrag suchen“ sagt „Keine gefunden“, obwohl im halben Verzeichnis einer anderen App ein Brief liegt.
- B2: „Nichts Neues“ trotz halben Verzeichnisses im anderen Tresor.
- B3: Briefe aus 1.0.81 ohne lesbaren Text können beim zweiten Lesen doppelt zählen.
- B4: Der Stift meldet „Gespeichert.“, obwohl bei vollem Speicher nichts gespeichert ist.
- B5: Voller Speicher beim Nachlesen: kein Grund genannt, „Weiter lesen“ hilft erst nach einem Neustart.
- B6: Hängt der Start des Suchmodells, bleibt „Modell wird gestartet …“ stehen.
- Android 15: Weist das System den Hintergrund-Dienst ab, muss die App das abfangen.
- N4 (aus 1.0.81, Quelle: Datei-Organizer): Der Sortier-Kern nennt manchmal zu Unrecht Art und Absender „sicher“.

Nicht erneut ausgeben; nächste 1.0.83.
