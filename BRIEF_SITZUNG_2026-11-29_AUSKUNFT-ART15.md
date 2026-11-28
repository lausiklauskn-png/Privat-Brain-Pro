# Brief nächste Sitzung: Werkzeug „Auskunft nach Art. 15“ in Private Brain Pro (Stand 28.11.2026)

Klaus ist kein Programmierer: Deutsch, Schritt für Schritt, bei jedem Befehl sagen, auf welcher Maschine er läuft.

## Auftrag (Klaus 2026-11-28, gekürzt)

*„Kann man das mit Private Brain verbinden? Da habe ich ja meine E-Mail-Konten laufen. Kommt eine E-Mail herein, die diese
Daten über Artikel 15 verarbeitet hat, wird sie automatisch in Private Brain identifiziert und die Daten werden eingetragen …
und die E-Mails gleich rüber kopiert.“* — *„Erst einmal in Private Brain einbauen, um zu sehen, wie sie wirkt. Dann in die
Pro-Versionen: Private Akte, Private Brain Pro und Familienakte. Immer an das Design angepasst, und es soll als Tool zu
erkennen sein, so wie Workflow PDF Pro in der Private Akte. Ein zusätzliches Modul.“* — *„Private Brain Pro holt mir die Mails.“*

## Wann und wie (Klaus 28.11.)

- **Eigene Sitzung ab Montag 30.11.**, nach der Kette in Sage (`docs/BRIEF_SITZUNG_2026-11-29_KETTE-PSEUDO-KI-SORTIEREN.md`). Vorher in
  Private Brain Pro `git log origin/main` lesen: die Kette kann dort den lokalen Assistenten (L0–L2) gebaut haben; daran anschließen.
- **Freibrief:** keine Rückfragen, keine Vorschau-Wartezeit (Stufe 0 entfällt, Design aus Private Brain Pro), Fragen aus diesem Brief
  selbst beantworten. Token sparen: im Chat eine Zeile je Stufe, lange Läufe im Hintergrund.
- **Ziel: fertige APK und Windows** (Pro-Fassung liegt in diesem Repo), native Proben grün. Am Ende Pakete bauen; veröffentlichen nach
  Klaus' „Ja“ wie in `CLAUDE.md` beschrieben. Keine Forschungseinträge (später).
- Repos für die Sitzung: `Privat-Brain-Pro`; für Stufe 4 zusätzlich `Private-Akte` und `Meine-Familienakte`.

Kein eigenes Repo. Der Baustein lebt hier, bis er reif ist; später kann eine eigene App daraus werden.

## Was das Werkzeug tut

1. **Stellen**: Liste der Stellen, die Daten haben dürften (Versicherungen, Kasse, Bank, Auskunftei, Händler).
   Stufe 1 von Hand; später Vorschläge aus Absendern im Postfach und aus der Akte.
2. **Brief**: Auskunftsersuchen nach Art. 15 DSGVO aus einer **festen Vorlage** (keine KI nötig): Kopie der Daten, Zwecke,
   Herkunft, **Empfänger**, Speicherdauer, Einwilligungen und Schweigepflicht-Entbindungen; Frist ein Monat (Art. 12 Abs. 3).
   Jeder Brief trägt im Betreff eine **eigene Kennung** (z. B. `Art15-2026-7K3Q`), damit die Antwort sich zuordnen lässt.
3. **Versand** über das vorhandene Mailkonto (SMTP vom Gerät). **Abschicken drückt Klaus**, nicht der Agent.
4. **Fristen**: Tag x von 30, Erinnerung, danach Entwurf für eine Beschwerde bei der Aufsichtsbehörde.
5. **Eingang erkennen**: eine eingehende Mail gehört zu einem Fall, wenn sie die Kennung trägt **oder** vom Absender/der
   Domain einer offenen Anfrage kommt. Dann: Marke „Auskunft“, Fall auf „beantwortet“, Mail **und** Anhänge in den Fall kopieren.
6. **Auslesen**: Empfänger, Einwilligungen und Lücken aus Text und PDF-Anhang herausziehen. Gesundheitsdaten sind
   Art. 9 → nur lokal oder über die Pseudonymisierung (Modul 25), nie unverschlüsselt an eine Cloud-KI.
7. **In die Akte**: über den vorhandenen Weg „An Familienakte teilen“ (Pro-Tresor, `familienakte-uebergabe/1`).

## Bauweise (verbindlich)

- **Ein Baustein, eine Quelle**: eigener Ordner (Vorschlag `werkzeuge/auskunft/`), Kern ohne Oberfläche (Fälle, Vorlage,
  Kennung, Zuordnung, Fristen) getrennt von der Oberfläche. Kern ohne Netz und ohne Uhr aus der Umgebung prüfbar.
- **Als Werkzeug erkennbar**, wie Workflow PDF in der Private Akte (`rahmen/wfpdf-bruecke.js` dort ansehen): eigener
  Knopf mit eigener Farbe, eigener Name „Auskunft“, läuft im Design der Wirts-App.
- **Speicher**: im vorhandenen Tresor der App, eigener Schlüsselname, nie localStorage im Klartext.
- **Kein Server.** Laufende Kosten 0 €.
- Später byte-gleich mit Pin in Private Akte und Familienakte (Klon-Weg wie dort beschrieben). Die Private Akte trägt
  Private Brain Pro schon als Klon — dort braucht es nur den Werkzeug-Knopf.

## Reihenfolge (Schätzung, keine Messung)

| Stufe | Inhalt | Erfolgsmerkmal | Stunden |
|---|---|---|---|
| 0 | HTML-Vorschau der vier Bildschirme im Design von Private Brain Pro, **Klaus' Ja abwarten** | Klaus sagt Ja | 3–5 |
| 1 | Kern + Vorlage + Stellen von Hand + Versand + Fristen | Testbrief an die eigene Adresse, Frist läuft | 15–25 |
| 2 | Eingang erkennen (Kennung, Absender) + Kopie in den Fall + Marke | Antwort mit Kennung landet ohne Klick im Fall | 15–25 |
| 3 | Auslesen (lokal/pseudonymisiert) + Erinnerung + Widerruf-Entwurf | Empfängerliste aus einer echten Antwort | 15–30 |
| 4 | Werkzeug in Private Akte und Familienakte | Knopf dort, gleiche Fälle | 10–20 |
| | **zusammen** | | **55–105 h** |

Stufe 1–2 zuerst; Stufe 3 erst, wenn eine **echte Antwort** einer Stelle vorliegt (Klaus fragt vorher eine Versicherung von Hand an).

## Regeln in der App

- Nur Stellen, mit denen eine echte Beziehung besteht. Keine Serienanfragen an Fremde (sonst „exzessiv“, Art. 12 Abs. 5).
- Keine Gesundheitsdaten in den Brief; zur Zuordnung reicht Kunden-/Policennummer.
- Für Familie nur mit Vollmacht; Anfragen für Fremde gegen Geld vorher rechtlich prüfen lassen (Rechtsdienstleistung).
- Der Agent zeigt nur, was eine Stelle zugibt — so steht es auch in der App.

## Grundlagen

- Planungsseite „Auskunfts-Agent“: https://claude.ai/artifact/DdjNbMHcukicu9kiQ5cKJS (Aufwand, Ansicht, Vergleich mit Mine/datarequests.org).
- Zusammenhang: „Privater Raum oder offenes Netz“: https://claude.ai/artifact/Qfr4gLsChn2quDJoCP9MjC
- Vorhandenes hier: `docs/NATIVE-MAIL-ARCHITEKTUR.md` (IMAP/SMTP vom Gerät), Modul 25 (Pseudonym), „An Familienakte teilen“.

## Offen

- Echte Antwort einer Stelle liegt noch nicht vor (Klaus).
- Ob Windows denselben Mailweg hat wie Android, vor Stufe 2 nachsehen.

## Startauftrag zum Einfügen (neue Sitzung im Repo Privat-Brain-Pro)

```
Lies CLAUDE.md und BRIEF_SITZUNG_2026-11-29_AUSKUNFT-ART15.md. Baue das Werkzeug „Auskunft nach Art. 15“ in Private Brain Pro.
Fang mit Stufe 0 an: eine HTML-Vorschau der vier Bildschirme (Stellen · Brief · Fristen · Antwort) im Design von
Private Brain Pro, als Werkzeug erkennbar wie Workflow PDF in der Private Akte. Zeig sie mir als Link und warte auf mein Ja.
Danach Stufe 1 und 2: Kern ohne Oberfläche mit Proben, Briefvorlage mit eigener Kennung im Betreff, Versand über mein
Mailkonto (abschicken drücke ich), Fristen, und eingehende Antworten automatisch dem Fall zuordnen und hineinkopieren.
Kein Server, Speicher im Tresor, Gesundheitsdaten nie ungeschützt an eine Cloud-KI. Frisch von origin/main abzweigen,
selbst mergen, nicht veröffentlichen ohne mein Wort. Am Ende Abschlussbrief, Kimhub-Eintrag und Brief für Stufe 3.
```
