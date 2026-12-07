# Private Brain Pro 1.0.74 veröffentlicht (Android, Windows, Marktplatz)

Freigabe: Klaus 07.12.2026 (Freibrief der Bausitzung über die Hauptsitzung: bauen, prüfen, zusammenführen, veröffentlichen).
Inhalt: PR #210 – im Postfach (schmal) führt Zurück auf der Ordner-Ebene im Rahmen einer Akte, die sich mit `akte-hallo` gemeldet hat,
zur Akte: `window.parent.postMessage({ typ: "akte-zurueck" }, location.origin)` (Knopf „‹“ und Androids Zurück; Format mit der Familienakte
vereinbart, FA hört ab 2.28.106). Allein unverändert. Version 1.0.74/74, Windows gleich, Updateprobe 1.0.41 → 1.0.74, Cache v117.

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.74/Private-Brain-Pro-1.0.74.apk):
  62.848.501 Bytes, SHA-256 `57948e430dea28991946ab06e5a419920f05b4d2f0619d126cb714495f77f283`, Code 74, Zertifikat `362ee70d…74fa80`; daneben `.aab`
  (SHA-256 `2e291fc8c6194cc7e91284b1484a610c90e4cf4d88a4a5eb9d62ddaf3d68df4e`). Quelle main `b4cae969eb3d76958e2f73f4f70409fdbbb483c7`, Lauf 47943330760.
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.74/Private-Brain-Pro-Windows-1.0.74-x64-setup.exe):
  102.978.534 Bytes, SHA-256 `462f7a55eba95a30c77352045df8deabeaf18a61fe032b4bbcddb9c0b1748ba9`, unsigniert. Lauf 47943334721.
- Marktplatz (Dateien am Release v1.0.74): Lauf 47947352438 (von der Hauptsitzung gestartet), grün.

Main-CI auf dem Merge-Commit grün; die Windows-Abnahme (Lauf 47936817286) erst im zweiten Versuch: Versuch 1 scheiterte an
„test-only empty publisher list is read“ (Lizenz-Probe, nicht im Diff; derselbe Baum war im PR grün). Im PR scheiterte native-smoke einmal an Maven 429.
Gestartet hat die Release-Läufe die Hauptsitzung (der Bausitzung war das Starten von Workflows verwehrt).

APK, AAB und Setup ohne Anmeldung geladen, SHA-256 gleich `SHA256SUMS` (Bausitzung, 07.12.2026).

Nicht erneut ausgeben; nächste 1.0.75. Am Gerät ungeprüft. Familienakte (`tools/pbmail-nachziehen.mjs`) und Private Akte (`tools/klon-nachziehen.mjs`) ziehen nach.
