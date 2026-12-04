# Private Brain Pro 1.0.68 veröffentlicht (Android und Windows)

Freigabe Klaus 04.12.2026 in der Sitzung „Kalender einlesen, beide Repos“: „Hiermit gebe ich dir die Genehmigung für die Freigabe oder für die
Veröffentlichung.“ Inhalt: PR #195 – doppelte Mails nach „Backup einlesen“ (Ursache in `mergeData`, Einlesen ohne Doppel, Abruf erkennt die
Mail-Kennung, Karte „Mails, die doppelt sein könnten“ mit „Alle gleichen zusammenlegen (n)“); dazu auf main #196 (Ein Arbeitsplatz), #197
(Warteregel) und #199 (ProSicherung: Aufruf nach dem Beenden der Activity wird abgelehnt statt Absturz).

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.68/Private-Brain-Pro-1.0.68.apk):
  62.583.151 Bytes, SHA-256 `540780ff23617e7811b5faa62d403a35f5eb3c2e8054843accbc3ff7ad79ef7c`, Code 68; daneben `.aab`.
  Quelle main `a476511aeedd31dcd9c4fba2d58d3d38786b60d3` (alle main-Prüfungen grün; `upgrade-probe-smoke` erst im zweiten Versuch – Maven Central
  antwortete 429), Lauf 47294036673. `native-vault.js` und `native-mail-index.js` in der APK bytegleich mit main.
  Ein erster Versuch (Lauf 47293290860) brach vor dem Bau ab, weil `native-smoke` in dem Moment neu lief; nichts veröffentlicht.
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.68/Private-Brain-Pro-Windows-1.0.68-x64-setup.exe):
  102.773.665 Bytes, SHA-256 `f2961ea70b35d75628b2531c597581950278ca656f0f0d8f688f360f387a3d3c`, unsigniert. Lauf 47294040065 (ein erster
  Versuch, 47293294646, brach in der Prüfung ab, weil „Android und Web-Prüfungen“ noch rot war; nichts veröffentlicht);
  Marktplatz (Dateien am Release v1.0.68) Lauf 47297172571.

Beide Downloads ohne Anmeldung geladen, SHA-256 gleich `SHA256SUMS` (Claude, 04.12.).

Nicht erneut ausgeben; nächste 1.0.69. Am Gerät ungeprüft.
