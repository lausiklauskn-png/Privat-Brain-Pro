# Private Brain Pro 1.0.64 veröffentlicht (Android und Windows)

Klaus' Wort 01.12.2026 („Wenn alles grün ist, bitte mergen und ausgeben“ / „Ja, gilt für beide PRs“). Inhalt: PR #182 –
✦ „Mit KI arbeiten“ (schwebendes Fenster; „Kopieren und einfügen“ für jede KI · „Direkt mit Claude“ mit eigenem Schlüssel, Kern der
Familienakte mit Pin).

- [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.64/Private-Brain-Pro-1.0.64.apk):
  62.520.457 Bytes, SHA-256 `94a8a2550a0ed07a5149105faf96e55aa6e5c699cdf1d42eac962d49b5a2c9ae`, Code 64; daneben `.aab`.
  Quelle main `5a65152f0fc130791aadd52bc127e58ebe75eb44`, Lauf 46721931152 (Signatur, Updateprobe, Veröffentlichung).
- [Windows-Installer](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.64/Private-Brain-Pro-Windows-1.0.64-x64-setup.exe)
  (auch am Release `v1.0.64`): 102.654.570 Bytes, SHA-256 `5e2e0b428757d7a715cd70e5bd401a0d546a8e67c8e7012dfe479de6a2164b57`, unsigniert.
  Lauf 46721936041, angehängt an v1.0.64 durch Lauf 46726999291 (Marktplatz).

Beide Downloads ohne Anmeldung geladen, SHA-256 gleich `SHA256SUMS` und `SHA256SUMS-marktplatz` (Claude, 01.12.).

**Update aus der App (Befund am Tablet, Klaus 01.12., 20:31 Uhr, 1.0.63):** „Update ließ sich nicht laden.“ Seit 1.0.63 steht der
öffentliche Schlüssel im Manifest, die App fragt für das Fähnchen also family-projekt.de. Der Schritt „Update-Server“ lief aber nur beim
Kanal `stable`; veröffentlicht wird über `public`. Auf dem Server lag keine Liste, und die App fiel nicht auf GitHub zurück.
(Der Satz im Nachweis 1.0.63 „das Fähnchen nimmt weiter den GitHub-Weg“ war falsch.) Behoben im Folge-PR: der Schritt läuft auch bei
`public`; `update-feed.yml` legt die Liste für eine schon veröffentlichte Fassung nach; die App fällt künftig auf GitHub zurück, wenn der
Server nicht antwortet (kommt mit 1.0.65). **Nachgeliefert 01.12., 20:13 UTC:** Lauf 46734371342 (`update-feed.yml`, Fassung 1.0.64, von main `4194c94`) hat die Liste und die APK auf `family-projekt.de/updates/privat-brain-pro/` gelegt und von außen gegen die eigenen Dateien geprüft. Ob 1.0.63 das Update damit über die Versionsnummer lädt, bestätigt Klaus am Tablet.

Nicht erneut ausgeben; nächste 1.0.65. Der ✦-Knopf ist am Gerät noch nicht bestätigt.
