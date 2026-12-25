# Private Brain Pro 1.0.81 veröffentlicht (Android, Windows, Marktplatz)

Veröffentlicht am 25.12.2026, 19:29 UTC (Android) und 19:01 UTC (Windows), gestartet von der Hauptsitzung (HS-NEU) nach Klaus' Freigabe.
Inhalt: PR #225, Merge `2e4a5093b91b19a3b8e2d9e7c2f9f3209ad51a2d`. Was neu ist: [Was ist neu in 1.0.81](WAS-IST-NEU-1.0.81.md).
Version 1.0.81/81, Windows gleich, Updateprobe 1.0.41 → 1.0.81, Cache v124. Beide Releases stehen auf dem Merge.

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.81/Private-Brain-Pro-1.0.81.apk):
  78.914.219 Bytes, SHA-256 `7414b938a7996ff789df646f4ac409385d467a7949c8c27f2babc7bb37af08af`; daneben `.aab`
  (78.570.082 Bytes, SHA-256 `8140e7d1ae7f1cc490b6f9cfb9f67fe9e417679fbd9b94112667f27d9473b118`, nach Angabe von GitHub, nicht
  heruntergeladen). Lauf 51833065801, grün.
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.81/Private-Brain-Pro-Windows-1.0.81-x64-setup.exe):
  118.168.697 Bytes, SHA-256 `f6c2a17c796dc0629320054a83e243e867fc774c85e4f5af3cf2ffbbdde0826e`. Lauf 51833069047, grün.
  Der Installer ist wie bisher nicht signiert.
- Marktplatz (Setup zusätzlich am Release v1.0.81, gleiche Prüfsumme): Lauf 51836708389, grün.

Prüfungen auf main am selben Stand, alle grün im 1. Versuch: Android 51828176990, Windows 51828176878, Webseite 51828176944, Signierung 51828176892.

APK und Setup wurden für diesen Nachweis über die öffentlichen Adressen geladen; Größe und SHA-256 stimmen. Vier geänderte Dateien
(`native-holen.js`, `native-nachlesen.js`, `pro-hintergrund.js`, `assets/organizer-eingang.js`) liegen in der APK zeichengleich wie auf main.

**Ungeprüft:** Tablet und andere echte Geräte, besonders Holen und Lesen bei dunklem Bildschirm (nur im Emulator, der Wechsel vom Holen zum
Lesen nur mit gestelltem Dienst), das Energiesparen von Samsung und die Suche mit dem echten Bedeutungs-Modell. Die Webseite selbst ist von
hier gesperrt, nur der Lauf ist grün.

**Vorgemerkt für 1.0.82:**
- N1: Der Stift speichert einen nur angezeigten Vorschlag für Bereich oder Absender nicht, meldet aber „gespeichert“.
- N2: „n Dateien ohne lesbaren Text“ ist zu niedrig, wenn die App im Leselauf beendet wurde.
- N3: Wird geholt, während schon gelesen wird, steht die Mitteilung vom Holen bis zu 60 s zu lang da.
- N4: Der Sortier-Kern (Quelle: Datei-Organizer) nennt bei krummem Text manchmal zu Unrecht Art und Absender „sicher“.
- N5: CI-Job „Lesekern und Stapel prüfen“ teilen (39 und 50 von 60 Minuten).
- Alltagswörter aus der Familienakte neu nachziehen: „AU“ neben HU oder TÜV ist keine Krankschreibung (dort `1ed62a1c`, hier noch `256028d`).

Nicht erneut ausgeben; nächste 1.0.82.
