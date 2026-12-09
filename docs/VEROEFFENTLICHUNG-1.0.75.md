# Private Brain Pro 1.0.75 veröffentlicht (Android, Windows, Marktplatz)

Freigabe: Klaus 09.12.2026 über die Hauptsitzung Familienakte („Hochladen freigegeben“; Bausitzung I baute, die Hauptsitzung veröffentlichte).
Inhalt: PR #212 (Mail-Aufbewahrung) und PR #213 (Fassung) – gelöschte Mails 7 Tage im Papierkorb von Private Brain (Wiederherstellen
einzeln/alle, „Papierkorb leeren“), abgelaufene Newsletter in den Papierkorb hier und beim Anbieter, Stern = immer behalten (Übergaben setzen
den Stern auch beim Anbieter), je Mail eine Kopie im Fach „Private Brain“ des Pro-Tresors (`Mail/<uuid>.fpt`, Papierkorb `Papierkorb/`),
Intent-Extra `fp_oeffnen` öffnet eine Mail aus anderen Pro-Apps. Verträge: [MAIL-AUFBEWAHRUNG.md](MAIL-AUFBEWAHRUNG.md).
Version 1.0.75/75, Windows gleich, Updateprobe 1.0.41 → 1.0.75, Cache v118.

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.75/Private-Brain-Pro-1.0.75.apk):
  62.864.724 Bytes, SHA-256 `300b268aae4faae65956156dc8244791ee7212185a2a0e8fd059f81bb04c17dd`, Code 75; daneben `.aab`
  (62.516.383 Bytes, SHA-256 `420a18736f7ae774bf94eb1ad82b5d7da720754c365608430400d9d481e936d8`). Quelle main `dbc0cca30a50d8fa58766f92f473c1a68aebcbd2`, Lauf 48280177926.
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.75/Private-Brain-Pro-Windows-1.0.75-x64-setup.exe):
  102.969.941 Bytes, SHA-256 `ee2a42a9d1997229ebe3634ced001db6d5064b7a9d6d93cb4684f0352505b86e`, unsigniert. Lauf 48284245755.
- Marktplatz (Dateien am Release v1.0.75): Lauf 48284504698, grün.

Main-CI auf `dbc0cca` grün, nach je einem Neustart von `validate` (Lauf 48273940454: `test-explorer-kinds` wartete auf ein Warnsymbol im
Baum, nicht im Diff, lokal 3× grün auf demselben Stand) und `native-smoke` (Maven-Abruf `protobuf-java` im CI-Netz).
Gestartet hat die Release-Läufe die Hauptsitzung.

APK und Setup ohne Anmeldung geladen, Größe und SHA-256 gleich `SHA256SUMS` (Hauptsitzung und Bausitzung I, 09.12.2026).

Nicht erneut ausgeben; nächste 1.0.76. Am Gerät ungeprüft. Private Akte 0.9.43 (Sitzung H) und Familienakte 2.28.110 (Sitzung K) ziehen nach.
