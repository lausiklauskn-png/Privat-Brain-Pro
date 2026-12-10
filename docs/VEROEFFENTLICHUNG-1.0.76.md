# Private Brain Pro 1.0.76 veröffentlicht (Android, Windows, Marktplatz)

Freigabe: Klaus über die Leitsitzung M / Hauptsitzung Familienakte (Bausitzung M4 baute, die Hauptsitzung veröffentlichte, 10.12.2026).
Inhalt: PR #215 – Lesekern „Seiten putzen“ + PaddleOCR (Einstellungen › Texterkennung: Genau / Schnell, ab Werk überall Schnell),
„Stapel prüfen“ (PDF → putzen → lesen → trennen → Vorschläge → Prüffenster → Ablegen und Termine), Gradle-429-Schutz.
Bedienung und Grenzen: [LESEKERN-UND-STAPEL.md](LESEKERN-UND-STAPEL.md).
Version 1.0.76/76, Windows gleich, Updateprobe 1.0.41 → 1.0.76, Cache v119.

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.76/Private-Brain-Pro-1.0.76.apk):
  78.624.601 Bytes, SHA-256 `16952b15e2caf484e9aef1f76afeae250fc5ba372e1d74f7e430389c04326b98`, Code 76; daneben `.aab`
  (78.278.495 Bytes, SHA-256 `6ef40925437ae0bc5b89f788dbb5ad7120ea7392b627915109df486f363451fc`). Quelle main `008a3d7baa0cd6ead3287626d6c6e6a9f4ae0450`,
  Lauf 48436538641 (grün im 2. Versuch; der erste scheiterte am Maven-Abruf, HTTP 429).
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.76/Private-Brain-Pro-Windows-1.0.76-x64-setup.exe):
  117.821.777 Bytes, SHA-256 `fd83d2b5e848fb032f9e900030999dfbe7e8c43c9b8d0a9f75f86dd3ca565786`, unsigniert. Lauf 48447961764.
- Marktplatz (Dateien am Release v1.0.76): Lauf 48448164086, grün.

Größenzuwachs gegenüber 1.0.75: APK +15,8 MB, Setup +14,9 MB (Lesekern mit PaddleOCR und onnxruntime).
Gestartet hat die Release-Läufe die Hauptsitzung. APK und Setup geladen und geprüft (Hauptsitzung); Größen und SHA-256 hier gegen
die Release-Dateien und `SHA256SUMS` beider Releases nachgesehen (Bausitzung M4, 10.12.2026).

Nicht erneut ausgeben; nächste 1.0.77. Am Gerät ungeprüft.
