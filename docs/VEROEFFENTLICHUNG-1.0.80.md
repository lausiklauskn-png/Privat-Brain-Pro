# Private Brain Pro 1.0.80 veröffentlicht (Android, Windows, Marktplatz)

Veröffentlicht am 25.12.2026, 02:50 UTC (Android) und 02:51 UTC (Windows), gestartet von der Hauptsitzung Workflow PDF Pro.
Inhalt: PR #223, Merge `17ef79afb8e73b1fbb68a93cd2e46223b8523270`. Was neu ist: [Was ist neu in 1.0.80](WAS-IST-NEU-1.0.80.md).
Version 1.0.80/80, Windows gleich, Updateprobe 1.0.41 → 1.0.80, Cache v123. Beide Releases stehen auf dem Merge.

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.80/Private-Brain-Pro-1.0.80.apk):
  78.886.426 Bytes, SHA-256 `10a4756a59485176b9b2ef5e4f03793da801cdb3a7eb604137627cb5f29aa3e9`; daneben `.aab`
  (78.541.686 Bytes, SHA-256 `90108dd907daa31a2a74ff84e34c4b1fbeea994707d46668abe35bea9ceb1875`, nach Angabe von GitHub, nicht
  heruntergeladen). Lauf 51709177311, grün im 1. Versuch.
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.80/Private-Brain-Pro-Windows-1.0.80-x64-setup.exe):
  118.089.759 Bytes, SHA-256 `b82e7ad253d5b1d2b1ea317004af8cd0747a4f9f8451ca99aaaccdb68164b06c`. Lauf 51712366487, grün.
  Der Installer ist wie bisher nicht signiert.
- Marktplatz (Setup zusätzlich am Release v1.0.80, gleiche Prüfsumme): Lauf 51712509360, grün.

Prüfungen auf main am selben Stand, alle grün im 1. Versuch: Android 51702854086, Windows 51702854386, Webseite 51702854047,
Signierung 51702854095.

APK und Setup wurden für diesen Nachweis über die öffentlichen Adressen geladen; Größe und SHA-256 stimmen. Vier geänderte Dateien
(`native-pro-verbund.js`, `native-meaning.js`, `native-toolbar.js`, `assets/workspace.js`) liegen in der APK zeichengleich wie auf main.

**Ungeprüft:** Tablet und andere echte Geräte, besonders „Briefe aus der Familienakte holen“ (echte Ordnerauswahl), Karte ziehen und wieder
stecken, das Update am Tablet und das Tempo dort. Gemessen wurde nur im Browser mit gedrosselter Rechenleistung; einzelne Blöcke von 0,2–0,4 s
bleiben, beim Start bis 0,6 s. Die Webseite selbst ist von hier gesperrt, nur der Lauf ist grün.

Nicht erneut ausgeben; nächste 1.0.81.
