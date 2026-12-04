# Abschluss der Sitzungskette „Ein Arbeitsplatz, zwei Fragen“ (04.12.2026)

Auftrag: Klaus 03.12.2026. Plan [`docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md`](docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md),
Kette [`docs/KETTE_2026-12-03_EIN-ARBEITSPLATZ.md`](docs/KETTE_2026-12-03_EIN-ARBEITSPLATZ.md). Geschrieben von der letzten Sitzung (Welle C,
„Ein Arbeitsplatz: Private-Akte“). Quellen: die Abschlussbriefe und `CLAUDE.md` der sieben Repos, die Sitzungen „Ein Arbeitsplatz: …“.
**In keinem Repo wurde eine Fassung erhöht oder etwas veröffentlicht.** Nichts davon ist am Gerät geprüft.

## Die Regel (gilt für alle Pro-Apps)

Ein Gerät, ein Arbeitsplatz. Jede Kopie auf einem anderen Datenträger. Von Gerät zu Gerät über das Backup. Der Nutzer wählt nur den
**Speicher**, nie einen Ordner. Arbeitsplatz = `Family_Projekt_de/` (Pro-Tresor), darin je App ihr eigener Unterordner; Backup = fester Ordner je
App auf einem anderen Datenträger; Einlesen ergänzt nur (feste Kennung je Eintrag). Eine Android-Ordnerfreigabe wird nur zurückgegeben, wenn
kein Teil der App den Ordner noch benutzt. Erklärungen hinter ⓘ, keine Kästen im Kasten.

## Stand je Repo

| Repo | PR | auf `main` | Arbeitsplatz / Umzug | fester Backup-Ordner | Einlesen ohne Doppelungen | Freigabe-Fehler (Lehre 1.0.67) |
|---|---|---|---|---|---|---|
| **Workflow-PDF-Pro** | #90 | **nein – wartet auf Klaus** (Zusammenführen wurde dort von der Berechtigungsprüfung abgelehnt) | `Family_Projekt_de` fest; „In den Tresor umziehen …“ (`WorkflowVault.tresorUmziehen`) | `Workflow PDF Pro Backup` | war schon kennungsfest (Kern `zusammenfuehren`) | gefunden in `ModellAblagePlugin` → umgangen (`modellwahlVorher/-Nachher`); `Freigaben.zurueckgeben` |
| **Datei-Organizer** | #136 | ja (`143038d`) | `Datei-Organizer-Arbeit/` im Tresor, Umzug | `Datei-Organizer-Backup/` (Android, Windows, Browser) | `standZusammen` (SHA-256/Pfad) | gefunden in `ModellAblagePlugin` → `Freigaben.inGebrauch` |
| **BookLedgerPro** | #489 | ja (`f1f8e50`) | `Family_Projekt_de` fest, `BookLedgerPro/` war da; keine Ablage außerhalb → kein Umzug | `BookLedgerPro Backup` | Wiederherstellen/Einspielen ergänzen nur (vorher überschrieb ein älteres Backup) | gefunden in `ModellAblagePlugin` → umgangen; `Freigaben.zurueckgeben` |
| **Familienbuero-Pro** | #46 | ja (`2b5da24`) | `Familienbuero/` im Tresor, Umzug (Android) | `Familienbuero-Backup/`, Auto-Backup einmal am Tag (Android) | Kennung SHA-256, belegter Name → „ (2)“ | gefunden in `ModellAblagePlugin` → `Freigaben.inGebrauch` |
| **Meine-Familienakte** | #297 | ja (`57b7512`) | „In den Tresor umziehen“ für Originale (`originaleInTresorUmziehen`) | `Familienakte_Backup` (auch zweiter Ort) | `lib/abgleich.ts` kennungsfest, Probe zweimal Einlesen | gefunden in `FamilienakteTresorPlugin` und `ModellAblagePlugin` → `Freigaben.java` |
| **Privat-Brain-Pro** | #194, #196 | ja (`8ce6166`, dazu #197 Warteregel) | ruhiger Hinweis + „Ablage in den Tresor umziehen“ (`AblageUmzug.java`) | `Private-Brain-Pro-Backup/` (`SicherungsOrt.java`) | Mail-Anhänge zurück (SHA-256, Mail + Teil) | `ProVaultPlugin.freigabeInGebrauch`; zweite Stelle `ModellAblagePlugin.wahlFertig` behoben; Wächter `test-ein-arbeitsplatz` |
| **Private-Akte** | #183 | ja (`0eaf445`) | Akte arbeitet im eigenen App-Speicher – kein Umzug nötig; Umzug von Private Brain im Rahmen kommt über den Klon | `Private-Akte-Backup/`, Arbeitsplatz abgewiesen | Kalender: gleiche Kennung = derselbe Eintrag, **jüngere Änderung zählt** (`kalenderWahl`) | Klon PBP @ `8ce6166`; Hülle gibt nie eine Freigabe zurück; Wächter in `test-native` |

### Private-Akte im Einzelnen (Welle C)

- Backup: nur Speicher wählen → `Private-Akte-Backup/Privatakte_Backup_<Datum>/` (darin die unveränderte Vollsicherung der Familienakte). Speicher
  mit Backups von früher bleibt, wie er ist. Pro-Tresor / `Family_Projekt_de` / App-Unterordner → „Anderen Speicher wählen“ oder „Abbrechen“.
- Einlesen: vom Speicher aus, gesucht am Ort und in `Private-Akte-Backup`, das jüngste genommen.
- Kalender: die Einträge (`task`, `deadline`, `reminder`) tragen die beim Anlegen vergebene Kennung des Registers; die Akte gab beim Einlesen bisher
  keine Wahl (`{}`) → bei Unterschied blieb immer der alte Stand. Jetzt zählt für Kalender-Einträge die jüngere Änderung, alles andere bleibt „hier“.
- ⓘ an Backup, Backup erstellen, Backup einlesen. PWA gleich (dieselbe Hülle).
- Ausgabe: macht die Sitzung „Kalender einlesen und Doppelte“ mit #182 als 0.9.32 (laut Hauptsitzung), mit diesem Stand.
- Proben: `tests/ein-arbeitsplatz.cjs` 18 (drei Gegenproben je rot), `akte-0926` 74, `einrichten` 48, `probe.cjs` 656/0, `test-native` 62; CI grün (Android nach einem Maven-429 einmal neu gestartet).

## Offene PRs anderer Sitzungen (nicht angefasst)

- **Private-Akte #182** „Doppelte für alles, Kalender ohne Doppelte (0.9.32)“ – wartet auf Klaus' Wort zum Ausgeben. Pinnt `familienakte` auf den
  Zweig von Familienakte #296 und `privat-brain-pro` auf den Zweig von PBP #195 → **Konflikt mit #183 im Pin `privat-brain-pro`**. Nach dem
  Zusammenführen von #182 noch offen: Klon `familienakte` auf `main` (≥ `57b7512`) – bringt `Familienakte_Backup`/`fest` für die Kopie
  (Auto-Backup) der Akte und `sicherungFinden`; dann die Kopie der Akte ebenfalls in einen festen Ordner. Doppelte Termine aus Google/Holen und
  „Doppelte (n)“ sind in #182, hier nicht doppelt gebaut.
- **Private-Akte #144** „Gerätetest 02.12.: Backup mit gemerktem Ort“ (älter) – berührt dieselbe Backup-Stelle; vor dem Zusammenführen auf den
  festen Ordner umstellen oder schließen.
- **Privat-Brain-Pro #195** (Kalender-Sitzung, 1.0.68) – Merge-Konflikt nach #196.
- **Meine-Familienakte #296** (2.28.98) – vor dem Gerätetest der Familienakte klären.
- **Workflow-PDF-Pro #90** – grün, wartet auf Klaus.

## Bedarf an Quell-Repos (gesammelt, nirgends geändert)

1. **Tresor-Paket `de.familyprojekt.tresor` (Quelle Workflow-PDF-Pro), `Hauptordner.suchen`:** ein `Family_Projekt_de` ohne `tresorordner.json`
   (nur App-Ordner darin) ergibt `ANLEGEN_DARIN` – eine Tresor-App würde den Tresor darin verschachteln. Vorschlag: der feste Name (bzw. ein Ordner
   nur mit bekannten App-Ordnern) gilt als `ANLEGEN_HIER`; `Hauptordner.VORSCHLAG` heißt „Family-Projekt“ statt `Family_Projekt_de`; App-Unterordner
   (`Private Brain`, `Familienbuero`, `Datei-Organizer-Arbeit` …) sind dort keine Fächer. Danach alle Pro-Apps nachziehen (Pins ändern sich).
2. **Modellablage-Vorlage (Mein-Mixarium `paket/android/ModellAblagePlugin.java.vorlage`):** gibt beim Wechsel die alte Freigabe ohne Prüfung zurück,
   bei abgewiesener Wahl schon vorher. Braucht eine Stelle für die App-eigene Prüfung (z. B. überschreibbares `freigabeInGebrauch(String)`). Jede App
   trägt bis dahin eine eigene Abweichung bzw. einen Umweg (PBP, Familienakte, Datei-Organizer, Familienbüro: Prüfung eingebaut; Workflow PDF Pro,
   BookLedgerPro: Umweg `modellwahlVorher/-Nachher`).
3. **Privat-Brain-Pro als Gast in der Privaten Akte (neu, Welle C):** `ProVaultPlugin.freigabeInGebrauch` und `ModellAblagePlugin.FREIGABEN` kennen
   nur die Orte von Private Brain. In der Akte (gleiche App, gleiche SharedPreferences) halten auch `PaTresorPlugin` (`private-akte-pro-tresor`/`uri`)
   und `FamilienakteOrdnerPlugin` (Backup, Kopie) Freigaben. Eine in Private Brain im Rahmen abgewiesene Wahl desselben Ordners könnte der Akte den
   Pro-Tresor nehmen. Vorschlag: eine gemeinsame Liste „Freigaben in Gebrauch“ (z. B. SharedPreferences `freigaben-in-gebrauch`, Satz von URIs), die
   `freigabeInGebrauch` mitliest und in die eine Gast-App ihre Orte einträgt. Die Akte trägt ihre Orte ein, sobald es die Stelle gibt.
4. **Workflow-PDF (PWA, Kern):** Sicherung ist ein Download; ein Hinweis „auf einen anderen Datenträger speichern“ gehört in den Kern.
5. **Sicherungskern (Meine-Familienakte):** kein Bedarf.

## Offene Punkte

- **Am Gerät:** in keinem Repo geprüft – SAF-Ordnerwahl mit Tresor-Suche, Anlegen von `Family_Projekt_de` auf der SD-Karte, Umzüge mit echter Karte,
  Backup auf USB/SSD, Auto-Backup, Freigaben nach Abbruch/Umzug. Gradle/Java nur in der CI.
- **Anderer Datenträger:** keine App kann es im Browser prüfen; Android-Apps warnen bei gleichem Datenträger, Familienakte und Akte sagen es im ⓘ.
- **Auto-Backup einmal am Tag:** gebaut in Private Brain Pro, Familienakte (zweiter Ort), Familienbüro (Android); nicht in Workflow PDF Pro,
  BookLedgerPro; in der Akte über die Kopie des Klons (fester Ordner erst nach Klon-Nachzug).
- **Private-Akte:** Klon `datei-organizer` → `143038d` (DO #136) nachziehen und prüfen, ob das Backup des Organizers im Rahmen der Akte sichtbar sein soll.
- **BookLedger Basic:** Arbeitsplatz/Backup/Einlesen aus BookLedgerPro #489 nachziehen.
- **Windows:** Workflow PDF Pro und BookLedgerPro ohne Sicherungsort (weiter „Speichern unter“).

## Startauftrag für die nächste Sitzung (Gerätetest)

```
Gerätetest „Ein Arbeitsplatz“ (Plan Privat-Brain-Pro docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md, Abschluss BRIEF_ABSCHLUSS_2026-12-04_EIN-ARBEITSPLATZ.md).
Je App am Tablet: Arbeitsplatz wählen (nur Speicher) → Family_Projekt_de/<App>; „In den Tresor umziehen“; Backup auf SSD (fester Ordner);
Backup einlesen (zweimal, keine Doppelung; Akte: Kalender-Eintrag geändert → jüngere Änderung); Modellablage im Tresor wechseln und
Tresor-Wahl abbrechen → Tresor und Backup bleiben erreichbar. Vorher klären: Workflow-PDF-Pro #90, Private-Akte #182/#144, PBP #195, Familienakte #296.
```
