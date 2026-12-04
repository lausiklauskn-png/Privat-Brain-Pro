# Abschluss Hauptsitzung 04.12.2026: Ausgaben und Kalender

Hauptsitzung (Klaus): Kette „Ein Arbeitsplatz, zwei Fragen“, danach Ausgaben aller Pro-Apps und Kalender. Vorheriger Brief: `BRIEF_ABSCHLUSS_2026-12-04_EIN-ARBEITSPLATZ.md`.

## Veröffentlicht am 04.12. (Android + Windows, Nachweise in den Repos)

| App | Fassung |
|---|---|
| BookLedgerPro | 0.1.21 |
| Datei-Organizer | 0.4.37 |
| Familienbüro | 0.1.8 |
| Workflow PDF Pro | 1.0.22 |
| Familienakte | 2.28.98, 2.28.99 (Kalender-Eingabefenster, Nachweis #300) |
| Private Akte | 0.9.32, 0.9.33 (Kalender), 0.9.34 (Kalender-Eingabe gepinnt aus FA, Nachweis #189) |
| Private Brain Pro | 1.0.68 (Nachweis #200), **1.0.69** (Kalender, #201) |

**1.0.69 ohne Marktplatz und ohne Nachweis – auf Klaus' Wort** (12:44: „erstmal weiter noch nichts hochladen“; Android-Lauf 47336627185 durchlaufen lassen, Windows 47336631638; beide success). Nicht erneut auslösen; nächste 1.0.70.

## Kalender: eine Quelle, gepinnt

- Quelle: Familienakte `lib/kalender-eingabe.ts` (ein Eingabefenster, Art vorgewählt: Glocke = Erinnerung, Buch = Tagebuch, Notiz; Chips schalten nur die Art).
- Private Akte: Klon mit Pin (`klone/familienakte`, `--pruefen` in npm test).
- Private Brain Pro: `tools/kalender-nachziehen.mjs` (Pin, `--pruefen` in npm test), eigene Seite neben dem Zahnrad.

## Offen

1. Kalender-Fehler (Tag-Knopf, Tag greift nicht, Stift/Erledigt treffen falschen Termin – Verdacht doppelte Kennungen, Glocke aus Notizen, Kästen, Sprung): laufen in Familienakte 2.28.100 und Private Akte 0.9.35 (Brief Private-Akte `docs/BRIEF_SITZUNG_2026-12-05_KALENDER-BEIDE-REPOS.md`). Danach hier nur `node tools/kalender-nachziehen.mjs --quelle ../Meine-Familienakte` + Proben → **1.0.70** (mit Marktplatz und Nachweis).
2. **Pro-Tresor anlegen:** Datei-Organizer und Private Akte können nur verbinden, nicht anlegen (Meldung „Hier liegt kein Pro-Tresor“). Anlegen geht in Familienakte („Tresor einrichten – nur Speicher wählen …“) und Private Brain Pro. Der Hinweistext im Datei-Organizer („Anlegen kann ihn … die Private Akte“) ist falsch. Laut Plan „Ein Arbeitsplatz, zwei Fragen“ soll jede App selbst anlegen; FA schlägt „Family-Projekt“ statt „Family_Projekt_de“ vor. Auftrag an DO/PA steht aus (Klaus' Antwort offen).
3. Lehre: Sitzungen nehmen weitergereichte Freigaben oft nicht an (Merge/Release/add_repo). Klaus' Regel 04.12.: Sitzungen mergen und geben selbst aus; tun sie es nicht, macht es die Hauptsitzung.
