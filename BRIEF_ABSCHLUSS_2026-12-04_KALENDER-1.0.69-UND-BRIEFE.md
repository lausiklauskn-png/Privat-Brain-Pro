# Abschluss 04.12.2026 – Kalender 1.0.69, Umzug-Knopf, Briefe für die Hauptsitzung

Sitzung „Kal PBPro (Pin aus Familienakte)“ (`session_01PwFFS2mzpR74P5iX7cgnKv`). Bleibt Rückgabestelle der Hauptsitzung (Klaus' Wort).

## Erledigt
- **1.0.69 auf main und veröffentlicht** (PR #201, main `3efc5a8`): Kalender-Kern der Familienakte gepinnt (`assets/kalenderkern/`,
  `tools/kalender-nachziehen.mjs`), eigene Kalender-Seite. Android-Lauf 47336627185 und Windows-Lauf 47336631638 grün (ausgelöst von der
  damaligen Hauptsitzung; hier abgelehnt durch die Rechte-Prüfung). **Kein Nachweis `docs/VEROEFFENTLICHUNG-1.0.69.md`, Downloads nicht geprüft,
  Marktplatz nicht gestartet** – Klaus: „erstmal nichts hochladen“. Gehört zur nächsten Ausgabe nachgeholt.
- **Befund Klaus am Tablet:** die Oberfläche war ein eigener Nachbau, nicht die der Familienakte („sieht völlig anders aus“), Knöpfe liefen
  ineinander. Umbau auf die Original-Ansichten steht im Brief N1.
- **Zweig `claude/umzug-beiseite`** (nicht auf main): Umzug in den Tresor mit Satz statt `ABLAGE_UMZUG_FREMD` und Knopf „Umbenennen und umziehen“
  (`ae900d3`), Knopf-Fix Kalender (`6f56a0a`), alle Briefe.
- Am Tablet: Ablage erfolgreich nach `Family_Projekt_de/Private Brain` umgezogen (alter Ordner von Hand in „Private Brain alt“ umbenannt).

## Briefe (Zweig `claude/umzug-beiseite`)
- `BRIEF_HAUPTSITZUNG_2026-12-04_KALENDER-ARBEITSTISCH.md` – Hauptsitzung mit Freibrief, Nebensitzungen N1, N2, F, P, Festlegungen, Go und Rückgabe.
- `BRIEF_SITZUNG_2026-12-04_KALENDER-WIE-FAMILIENAKTE.md` – N1.
- `BRIEF_SITZUNG_2026-12-04_ARBEITSTISCH-DATEIEN-IN-DIE-AKTE.md` – N2.
- Im Repo Private-Akte `docs/`: Sicherung einfach, Private Akte nach 0.9.35, Kalender-Kopf (abgeglichen).

## Offen / Lehren
- Nachweis 1.0.69 und Marktplatz 1.0.69 (oder mit 1.0.70 zusammen) – Hauptsitzung.
- CLAUDE.md-Eintrag zu 1.0.69 sagt „nicht am Gerät“; Klaus hat es am Tablet gesehen (Befund oben).
- Lehre: „Kalender gleich, gepinnt“ heißt Oberfläche gleich, nicht nur Rechnung – Original übernehmen wie die Private Akte, nicht nachbauen.
- Lehre: `compact-tool` zwingt in der App jeden Knopf auf 36 px; Knöpfe mit Wort brauchen eigene Klasse. Proben gegen das gebaute www/ fangen das.
