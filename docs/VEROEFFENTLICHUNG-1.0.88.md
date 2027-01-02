# Private Brain Pro 1.0.88 veröffentlicht (Android, Windows)

Veröffentlicht am 02.01.2027, 01:38 UTC (Android) und 01:04 UTC (Windows), von der Hauptsitzung HS-WPP 2.
Inhalt: PR #235, Merge `501cb2736eee3c709ddcbcc6678a63ddc4c33d69`. Version 1.0.88/88, Windows gleich, Updateprobe 1.0.41 → 1.0.88, Cache v131.

- Kalender zwischen Familienakte, Privater Akte und Private Brain, auf dem Stand der Familienakte 2.28.166 (`58cffc9a`).
- Erklärvideo von der Videoseite statt des eingebauten Films; am schmalen Handy im ☰-Menü.
- Kein Absturz mehr, wenn nach dem Schließen noch ein Plugin gerufen wird.

Dateien:

- Android-APK `Private-Brain-Pro-1.0.88.apk`: 37.073.459 Bytes, SHA-256 `d8305db08e9c3b060931da2dac42741b60b26532433d030f9f7e3bf67bf4c761`;
  daneben `.aab`: 36.919.976 Bytes, SHA-256 `c3a1e85d26df1179ef0a504ade510d149ec01dae43b859f7bfcdd35108782541`. Lauf 53226855033, grün.
- Windows-Setup `Private-Brain-Pro-Windows-1.0.88-x64-setup.exe`: 76.046.142 Bytes, SHA-256
  `220d5326b808dd40d6afb8c7ce6f5e197b450f2d6ffbb8cc27d85d850a5e55a5`, auch am Release v1.0.88. Lauf 53226856988, grün.

Größen und Prüfsummen für diesen Nachweis mit den Angaben von GitHub verglichen; HS-WPP 2 hat die Dateien ohne Anmeldung geladen, sie waren gleich.

**Ungeprüft:** echte Geräte, echte Konten bei Google und Microsoft, das Video in dieser App mit der echten Videoseite. Im Android-Emulator (35 und 36)
meldete die echte Videoseite „bereit“, gemessen mit Workflow PDF Pro (Lauf 53219310213).

**Offen:** In einzelnen Emulator-Läufen blieb die Zurück-Taste im Betrachter ohne Wirkung. 36 weitere Läufe waren grün, die Ursache ist unbekannt. Die Probe
`pdfPagesAndAndroidBackUseRealNativeBridge` zeichnet jetzt auf, ob die Taste bei der App ankam.

Der Zweig `claude/pb-mail-stand-1075` (`7315b3c`) bleibt stehen: Die Familienakte pinnt ihren Mail-Teil darauf.

Nicht erneut ausgeben; nächste 1.0.89.
