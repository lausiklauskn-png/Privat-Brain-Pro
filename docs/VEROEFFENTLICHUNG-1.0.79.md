# Private Brain Pro 1.0.79 veröffentlicht (Android, Windows, Marktplatz)

Veröffentlicht am 24.12.2026, 15:41 UTC (Android) und 15:43 UTC (Windows), gestartet von der Hauptsitzung Workflow PDF Pro.
Inhalt: PR #221, Merge `5bc721f2e4e38d5b66143de8bd15f71af93a2fda`. Was neu ist: [Was ist neu in 1.0.79](WAS-IST-NEU-1.0.79.md).
Version 1.0.79/79, Windows gleich, Updateprobe 1.0.41 → 1.0.79, Cache v122. Beide Tags zeigen auf den Merge.

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.79/Private-Brain-Pro-1.0.79.apk):
  78.870.042 Bytes, SHA-256 `2851fa122db0ddee8f262a73a8ad4cee119f7939e08a3cd8c53532f6b143ca77`; daneben `.aab`
  (78.525.338 Bytes, SHA-256 `219865d405b5254f8c81b6c0c8c68883c346accade35f3a6e4229f62e8f4a2bd`, nach Angabe von GitHub, nicht
  heruntergeladen). Lauf 51612639399, grün im 1. Versuch.
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.79/Private-Brain-Pro-Windows-1.0.79-x64-setup.exe):
  118.073.283 Bytes, SHA-256 `f5f00c31f577d30732d8a503639ca63761f54e4f5f818b97145c45ab198530fa`. Lauf 51617264404, grün.
  Der Installer ist wie bisher nicht signiert.
- Marktplatz (Setup zusätzlich am Release v1.0.79, gleiche Prüfsumme): Lauf 51617460610, grün.

Prüfungen auf main am selben Stand: Android 51600333900 (**grün im 2. Versuch**), Windows 51600333944, Webseite 51600334000,
Signierung 51600333868. Im 1. Versuch war `validate` rot: `tools/e2e-mail-workspace.mjs` suchte „171“ und „765“ auch in der zufälligen
Marke um den Text an die KI; in rund 1 von 100 Läufen kommt eine der Folgen dort vor. Mit fester Marke nachgestellt, die Marke des roten
Laufs steht nicht im Protokoll. Die Probe prüft jetzt den Text zwischen den Marken (in diesem Nachweis-PR); die App war nicht betroffen.

APK und Setup wurden für diesen Nachweis über die öffentlichen Adressen geladen; Größe und SHA-256 stimmen. Das Abholen aus dem
Pro-Tresor (`native-pro-verbund.js`) liegt in der APK zeichengleich wie auf main.

**Ungeprüft:** Tablet und andere echte Geräte, auch der Speicherbedarf dort (Browser am PC mit 557 Dateien: Spitze 2,2 GB, danach wieder
frei); echter Datei-Organizer als Absender; die Webseite selbst (von hier gesperrt, nur der Lauf ist grün).

Nicht erneut ausgeben; nächste 1.0.80.
