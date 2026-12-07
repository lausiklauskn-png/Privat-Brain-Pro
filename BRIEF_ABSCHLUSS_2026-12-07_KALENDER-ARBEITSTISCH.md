# Abschluss Hauptsitzung: Kalender und Arbeitstisch (Test „läuft es allein?“, 04.–07.12.2026)

Auftrag: `BRIEF_HAUPTSITZUNG_2026-12-04_KALENDER-ARBEITSTISCH.md` (Zweig `claude/umzug-beiseite`). Hauptsitzung `session_01PwFFS1nhDffNLZdwEyiJaz`.

## Ergebnis – alles auf main, veröffentlicht, Downloads per SHA-256 geprüft

| App | Fassung | PRs | Nachweis |
|---|---|---|---|
| Private Brain Pro | 1.0.71 (enthält 1.0.70) | #203 Kalender (N1), #204 Arbeitstisch (N2) | `docs/VEROEFFENTLICHUNG-1.0.71.md` |
| Private Akte | 0.9.38 (enthält 0.9.36, 0.9.37) | #203, #205, #204 (P) | dort `docs/VEROEFFENTLICHUNG-0.9.38.md` |
| Familienakte | 2.28.103 (enthält 2.28.102) | #305, #306 (F) | dort `docs/VEROEFFENTLICHUNG-2.28.103.json` |

Je Android und Windows; Marktplatz-Läufe für Private Brain Pro und Familienakte gestartet. Am Gerät ungeprüft (Klaus hat Familienakte
2.28.103 am Tablet installiert).

## Was allein lief

- Vier Nebensitzungen gestartet (N1 `session_01PwFFS3DkdPTagFqFBc1KCg`, N2 `session_01PwFFS2BtyUTfL6WgCbiU91`,
  F `session_01PwFFS1GLqeVnLd6ZHLvgVE`, P `session_01PwFFS271Y3oD6ktwc3MvRJ`), „Festgelegt“ in die Briefe eingetragen, Fassungen vergeben.
- Meldungen Start / PR / CI grün / Fertig kamen von allen; die Hauptsitzung hat CI und PR je selbst geprüft und dann zusammengeführt (7 PRs).
- Rote Läufe haben die Nebensitzungen selbst behoben (F: Lint, Android- und Windows-Proben auf die neue Seite „Einstellungen“; N1: Probe
  lief im neuen Rahmen; N2: echter Fund – Getipptes im Stift ging beim Neuzeichnen verloren).
- Nachzüge über gemeldete main-Commits (PB `c8621b3`, `8e01226`; FA `3def22a`), Ausgabe und Download-Prüfung durch die Hauptsitzung.

## Wo es hakte

1. **Wochenlimit:** am 04.12. 18:09 UTC hielt das Nutzungslimit alle Sitzungen an (bis 07.12. 10:00 UTC). N1/N2/P liefen danach von selbst
   weiter, F musste angestoßen werden. Die Wachrunde der Hauptsitzung (send_later) feuerte in der Pause nicht.
2. **Format doppelt entworfen:** F und N2 entwarfen gleichzeitig das Übergabe-Format; die Hauptsitzung hat N2 (Quelle) festgelegt, F glich an.
   Besser: im Brief vorher sagen, wer ein gemeinsames Format festlegt.
3. **Ein roter main-Lauf** (PB windows, Probe „abgebrochener Modell-Download“) – einmal neu gestartet, grün; Ursache nicht belegt (vermutlich Netz).
4. **Zweig mit Code:** `claude/umzug-beiseite` trug außer den Briefen ungemergten Code (Umzug-Knopf); er kam mit N1/N2 auf main.

## Offen (braucht Klaus oder eine andere Sitzung)

- Geheimnis `FA_GOOGLE_DESKTOP_SECRET` im Repo Private-Akte (Kalender unter Windows mit Google).
- Rückkehr-Adresse `https://lausiklauskn-png.github.io/Privat-Brain-Pro/assets/kalender-rahmen/` bei Google/Microsoft.
- Fach `Eingang-Private-Akte` im Tresor-Paket (Workflow PDF Pro).
- Private Akte: gemeinsamer Ordner `Family_Projekt_de-Sicherung` nicht gebaut; Pille „Auto-Backup“ steht noch neben „Backup“.
- Backup-Datum (Klaus 07.12.: „3.12. im Dateinamen am 7.12.“): im Code wird beim Backup das aktuelle Datum genommen; alte Daten zeigen
  nur Auto-Backup-Notfallblatt (Einrichtungstag), „Notfallblatt zur Sicherung vom …“, „letztes Backup“. Klaus beobachtet weiter.
- **Fehler aus Klaus' Test der Familienakte 2.28.103:** Brief `BRIEF_SITZUNG_2026-12-08_EINGANG-UEBERNOMMEN-FEHLER.md` im Repo Meine-Familienakte
  („Übernommen“ ohne „Löschen“; „Zum Dokument“ führt in eine leere Dokumentenbibliothek; evtl. Doppelte im Eingang).
- Gerätetest aller drei Apps.

## Startauftrag nächste Sitzung

```
Lies CLAUDE.md. Repo Meine-Familienakte: BRIEF_SITZUNG_2026-12-08_EINGANG-UEBERNOMMEN-FEHLER.md abarbeiten (Fassung 2.28.104),
Probe und Gegenprobe, zusammenführen, ausgeben. Danach Private Akte: Klon familienakte nachziehen (0.9.39).
```
