# Sitzungskette „Ein Arbeitsplatz, zwei Fragen“ (Klaus 03.12.2026)

Klaus' Auftrag: jede Pro-App setzt den Plan [`PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md`](PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md)
um. Eine Sitzung startet die nächste; **keine Rückfragen an Klaus**, jede Sitzung arbeitet ihr Repo bis zum Ende durch.

## Reihenfolge (so wenig Abhängigkeiten wie möglich)

Am 03.12. abends arbeitete die Sitzung „Kalender einlesen und Doppelte“ in Familienakte, Private Akte und Privat-Brain-Pro (PR #195).
Diese drei Repos kommen deshalb zuletzt; die anderen hängen für diesen Auftrag von niemandem ab.

| Welle | Repo | startet danach |
|---|---|---|
| A (sofort, zwei Ketten parallel) | Workflow-PDF-Pro | BookLedgerPro |
| A | Datei-Organizer | Familienbuero-Pro |
| A2 | BookLedgerPro | – (Ende dieser Kette) |
| A2 | Familienbuero-Pro | Welle B |
| B (parallel) | Meine-Familienakte | – |
| B | Privat-Brain-Pro | Private-Akte (wenn Familienakte fertig) |
| C | Private-Akte | Abschlussbrief |

## Der Auftrag jeder Sitzung

1. Frisch von `origin/main`, `CLAUDE.md` des Repos lesen und befolgen (Versionsregeln, Proben, byte-gleiche Kerne).
2. Den Plan lesen (Link oben; aus einem anderen Repo: `https://raw.githubusercontent.com/lausiklauskn-png/Privat-Brain-Pro/main/docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md`).
3. In der App umsetzen, was dort fehlt:
   - Der Nutzer wählt nur den **Speicher**; die App legt `Family_Projekt_de/` (gemeinsamer Pro-Tresor) an bzw. findet ihn, darin
     ihren **eigenen Unterordner** mit festem Namen für ihre Arbeitsdateien. Liegen Arbeitsdateien heute außerhalb, ein ruhiger Hinweis
     mit „In den Tresor umziehen“: kopieren, prüfen, erst dann umstellen; der alte Ordner bleibt, bis der Nutzer ihn löscht.
   - Backup: nur Speicher wählen, die App legt einen festen Backup-Ordner an; Hinweis, dass es ein **anderer Datenträger** sein soll.
   - Einlesen ergänzt nur, ohne Doppelungen: jeder Eintrag hat eine feste Kennung (Inhalt-Fingerabdruck, Mail-Kennung oder eine beim
     Anlegen vergebene Kennung); gleiche Kennung = derselbe Eintrag.
   - **Fehler aus Private Brain Pro 1.0.67 suchen:** gibt die App eine Android-Ordnerfreigabe zurück (`releasePersistableUriPermission`),
     obwohl ein anderer Teil der App (Ablage, Tresor, Backup, Auto-Backup, Modellablage) denselben Ordner benutzt? Dann wie in
     Privat-Brain-Pro PR #194 (`freigabeInGebrauch`) beheben.
   - Erklärtexte hinter ein ⓘ (i im Kreis), keine Kästen im Kasten (Klaus' Rückmeldung zu 1.0.67).
4. Die PWA bzw. Web-Fassung desselben Repos gleich mit.
5. **Byte-gleiche Kerne** (Sicherungskern, Tresor-Paket, Claude-Kern, Maske …) nie hier ändern. Braucht ein Kern eine Änderung, im
   Abschlussbrief der Sitzung für das Quell-Repo notieren und ohne diese Änderung weiterarbeiten.
6. Proben schreiben und grün machen, Gegenprobe rot; PR anlegen, CI grün, **selbst zusammenführen** (Freibrief). Ein CI-Lauf, der an
   einem Download scheitert, darf einmal neu gestartet werden.
7. **Keine Version erhöhen, nichts veröffentlichen** – das entscheidet Klaus.
8. Regel und Stand in die `CLAUDE.md` des Repos.
9. **Warten nur, wenn es sich von selbst erledigt** (Klaus 04.12.2026: „die Zeit verkürzen … da muss man nicht warten, zum Beispiel auf
   eine Windows-Ausgabe, wenn die noch gar nicht gestartet ist“):
   - Nicht warten auf etwas, das nicht läuft oder auf Klaus' Wort wartet (offene PRs, die auf Ausgabe warten, nicht gestartete
     Windows-/Android-Ausgaben, liegengebliebene ältere PRs) – sofort weitermachen und es im Auftrag bzw. Abschluss nennen.
   - Warten nur auf etwas, das gerade läuft und von selbst fertig wird (CI-Lauf, eine arbeitende Vorgänger-Sitzung): mit `send_later`
     **10 Minuten**, höchstens **3 Mal**, dann trotzdem weiter und es nennen.
10. Nächste Sitzung mit `create_session` starten (Repo als `source_url`, Titel „Ein Arbeitsplatz: <Repo>“), Auftrag: dieser Text und
    die eigene Zeile der Tabelle. Geht `create_session` nicht, im eigenen Abschlussbericht sagen, wo die Kette steht.
11. Die letzte Sitzung (Private-Akte) schreibt einen Abschlussbrief mit dem Stand aller sieben Repos in
    `Privat-Brain-Pro/BRIEF_ABSCHLUSS_<Datum>_EIN-ARBEITSPLATZ.md` (PR, selbst zusammenführen).
