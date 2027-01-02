**Kalender-Kern nachgezogen, 1.0.89 (HS-NEU 02.01.2027, Zweig `claude/pb-kalender-89`; Version **1.0.89**/89, Windows gleich, Updateprobe 1.0.41 → 1.0.89, Cache v132; nicht am Gerät):** Kalender-Rahmen und Android-Baustein aus Familienakte 2.28.168 (02c2bda): Hat jemand einen Eintrag von Private Brain im Kalender kopiert oder verschoben, überschreibt ihn die App nicht mehr, wenn sie ihren Eintrag neu sucht (neues Handy, neue Nummern); sie trägt ihren eigenen daneben ein, nennt die Zahl und fragt unter „Doppelte im Kalender suchen“ nach jedem einzeln. Stockt der Speicher beim Sichern, entsteht kein Eintrag doppelt. Geht zusammen mit Familienakte 2.28.168 und Privater Akte 0.9.91 hinaus.

**Kalender zwischen den Apps, 1.0.88 (HS-NEU 01.01.2027, Zweig `claude/pb-kalender-88`; Version **1.0.88**/88, Windows gleich, Updateprobe 1.0.41 → 1.0.88, Cache v131; nicht am Gerät):** Klaus: Termine aus der Privaten Akte stehen im Kalender des Tablets, kamen aber weder in der Familienakte noch hier herein. Alle drei schrieben „Aus der Familienakte“ und hielten die Einträge der anderen für eigene. Der Kalender-Rahmen steht jetzt auf Familienakte 2.28.166 (58cffc9a); `kalender-rahmen/seite.tsx` setzt `kalenderAppSetzen("private-brain")` (**⛔ Name nie ändern**), Einträge heißen „Aus Private Brain (…)“, alte werden einmal neu geschrieben. Das Android-Plugin löscht und ändert nur noch, was wirklich zu dieser Frist gehört (bis 1.0.87 allein nach der Nummer). Die Seite heißt wie dort „Kalender & Fristen“. **⚠ Gebaut wird der Rahmen nur aus einer Quelle ohne `node_modules`** (sonst stecken zwei React darin und die Seite bleibt leer): `git worktree add --detach`. Eigene Stildateien der Ansichten kommen in `kalender.css`. **Dazu in 1.0.88 (01.01.2027):** (1) geholte Termine werden im Gerätekalender nur geändert, wenn dort noch derselbe steht, auch bei Serien; eigene Einträge, die im Kalender geändert wurden, übernimmt die App, bei Fristen mit Frage. Wer den Kalender trägt, steht in Meine-Familienakte `docs/KALENDER-TRAEGER.md`. Der Haken „Familie“ fehlt hier mit Absicht (kein Portemonnaie). (2) **Video-Handbuch** statt „Filme“: gemeinsamer Baustein `native/pro-video-handbuch.*` (Quelle Workflow PDF Pro @ 6d3e26f6, Pin, nie von Hand ändern), Anschluss `native/native-video-handbuch.js`, Kamera neben dem Zahnrad, in den Einstellungen das ganze Handbuch; Netz erst nach einem Tipp; `VideoRahmen.java` lässt nur die Videoseite und nur im Rahmen zu. Das fest eingebaute Video (42 MB, veraltet) und `assets/filme.js` sind aus der App, die Quelle `filme.js` bleibt für V3 liegen. Probe `tools/native/test-video-handbuch-app.mjs` (GEGEN=1). (3) Bedien-Bausteine Fassung 12: die Mitteilung „Anhalten“ auch Russisch, Arabisch, Polnisch. Nicht am Gerät. **Dazu (rote Emulator-Probe):** Späte Plugin-Aufrufe nach dem Schließen des Fensters stürzen die App nicht mehr ab: neue Arbeitsfäden ohne eigenes Abfangen immer über `StillerFaden.neu()`. **Video:** `frame-src` erlaubt die Videoseite nur der Hauptseite (`HANDBUCH` in `prepare-web.mjs`), sonst bleibt der Film gesperrt; die Probe verlangt „bereit“. „Im Browser öffnen“ geht über `ProLinks`. Wo links ein Reiter nicht mehr ganz passt, steht die Kamera als „Erklärvideo“ im ☰-Menü (Klaus 01.01.2027), nie an beiden Stellen. Unter Windows darf nur die Videoseite in ihrem Rahmen einen Service Worker anmelden (`network-frames.js`), sonst spielt der Film nie. Gemessen wird im nächsten Bild, nie direkt im ResizeObserver. **Veröffentlicht 02.01.2027** Android + Windows aus 501cb27 (Nachweis `docs/VEROEFFENTLICHUNG-1.0.88.md`, nicht erneut ausgeben; nächste 1.0.89).

**Diagnosen in Mails, Lernen aus ganzen Zeilen, 1.0.87 (HS-NEU 29.12.2026, Zweig `claude/pb-1087b`; Version **1.0.87**/87, Windows gleich, Updateprobe 1.0.41 → 1.0.87, Cache v130; nicht am Gerät):** `mailNamen` (`assets/maske-sicher.js`) gibt Modul 25 auch Diagnosen und Spaltennummern mit; bis 1.0.86 blieben sie beim Beantworten und Übersetzen von Mails lesbar. `stellenZu` (`assets/claude-direkt.js`) liefert ganze Zeilen und jede Stelle einzeln an `tor.lernen`: aneinandergehängte halbe Zeilen einer Liste machten „Treffpunkt“ und „Klasse“ zu Namen. Probe `tools/test-maske-listen.mjs` 33, `--alt86` → 4 rot. Dazu Hintergrundaufgabe: kein Absturz beim Schließen (#233).

**Nummernspalten und Firmen in der Maske, 1.0.86 (HS-NEU 29.12.2026, Zweig `claude/pb-1086`; Version **1.0.86**/86, Windows gleich, Updateprobe 1.0.41 → 1.0.86, Cache v129; nur gebaut, nicht veröffentlicht, nicht am Gerät):** Maske aus der Familienakte @ 338b724 („Name | Kundennummer“ verdeckt, Spaltenwörter keine Namen), Sortier-Kern aus dem Datei-Organizer @ 9b1d3be (`firmenSchuetzen` nur ganze Wörter, nie hinter einer Anrede; dazu der zweite Betragsleser `blp-betrag.js`). Probe in `tools/test-maske-listen.mjs`.

**Namen in Listen verdeckt, 1.0.85 (Auftrag HS-NEU 28.12.2026, Zweig `claude/pb-1.0.85`; Version **1.0.85**/85, Windows gleich, Updateprobe 1.0.41 → 1.0.85, Cache v128; nur gebaut, nicht veröffentlicht, nicht am Gerät):** nur Datenschutz. „Name – Klasse / Zoraya Quendelin – 3a“, auch nur der Nachname unter „Name – Beitrag“, blieb ohne bekannten Vornamen lesbar, bevor Text an eine KI ging. Maske nachgezogen auf Familienakte @ 20253f6 (auch Komma-Listen, nummerierte Zeilen, fremde Spalten, nur ein Titel „Klassenliste 3a“; über Datei-Organizer 0.4.66), damit kommen auch 2.28.138 bis 2.28.144 der Maske mit. `listenNamen` in `assets/maske-sicher.js` liest dieselben Listen auch in zitierten Mails („> …“) und wenn darunter eine zweite Liste mit anderem Trennzeichen folgt (beides erkennt die Quelle noch nicht, gemeldet). **Zwei Wege benutzen nicht diese Maske, sondern nur Modul 25:** „Mail übersetzen“ (`native/native-mail-translation.js`) und „Was die KI sieht“ (`assets/mail-workspace.js`); sie bekommen über `window.mailNamen` alle Namen, die die volle Maske im selben Text findet (Anrede, Grußzeile, Doppelname), dazu die aus Listen (`mailNamen` in `maske-sicher.js`, wie `maskeNamen` der Familienakte @ 94e82ee6); ohne den Baustein oder bei einem Fehler geht nichts hinaus. ⚠ Offen dort: Anschriften, Kfz-Kennzeichen, Kunden- und Versichertennummern kennt Modul 25 nicht, sie bleiben auf diesen zwei Wegen lesbar. In Tabellen reicht die Überschrift „Geburtsdatum“, damit auch junge Geburtstage verdeckt sind (`geb` in `tabellenStellen`; mit der neuen Maske fiel sonst einer durch, e2e-claude rot). Drei Erwartungen in `tools/test-maske-sicher.mjs` sind strenger, wie die Quelle seit 2.28.138: keine Gesundheitsgruppe hinter ⟦ICD-n⟧, Handynummer auch nach „1,“, Teile eines Doppelnamens aus dem Profil verdeckt. Probe `npm run test:maske-listen` (gebaute App, abgefangene Anfragen) mit Gegenprobe.

**Netz erst auf Tipp, öffentlich nie aus Inhalten, 1.0.84 (Entscheidung Klaus 28.12.2026 über HS-NEU; Bauregel Sage `docs/BAUREGEL_NETZ_UND_INHALTE.md` @ 7f84ad6; Version **1.0.84**/84, Windows gleich, Updateprobe 1.0.41 → 1.0.84, Cache v127; nur gebaut, nicht veröffentlicht, nicht am Gerät):** **Beim Öffnen verbindet sich nichts:** Such-Tool und Pinnwand lauschten bis 1.0.83 von selbst (`assets/nostr-listen-init.js`, wird nicht mehr mitgeliefert), die Pinnwand verbindet sich erst mit „Pinnwand verbinden“ (`native/tool-netz.js`, eingebettet und angeschlossen in `prepare-web.mjs`; `apps/` bleibt unverändert). Einzige Ausnahme: ein selbst eingerichtetes eigenes Netz mit Code meldet Modul 23 beim nächsten Öffnen wieder an. **Antworten** (`modules/rendezvous-init.js`): nur im eigenen Netz, eingeschaltet, Speicherort UND Pro-Tresor offen (`gesperrt()`, im Zweifel zu), geprüft vor und nach jeder Suche; öffentlich weist der Schalter ab und nennt den Grund. **Der Katalog kommt nie in Modul 04** (`setLocalCorpus` nur mit `null`): dort läsen ihn auch Modul 05 und die Membran; er geht je Frage als `corpus` mit, nur an den `match` von Modul 23. Modul 05 bekommt **absichtlich kein** `canAnswer` (es sendet immer unverschlüsselt) und schweigt. Wechselt das Netz während einer Antwort, geht sie nicht hinaus (Modul 23 selbst, dazu `antworte`). Der Andock-Assistent bekommt kein `sampleContent`; der Vektor der Karte kommt nur aus der App-Beschreibung. Module 05 und 23 byte-gleich aus Sage 7f84ad6, im Paket auch für die Werkzeuge (bis deren Quellen nachziehen). **Bedien-Bausteine Fassung 11** (Chefcode Fassung 4: Satz zum öffentlichen Netz); andere Pro-Apps dürfen ihn erst übernehmen, wenn sie öffentlich auch nichts mehr beantworten. **Sortier-Kern** auf Datei-Organizer main `634a5ea` (betraege, erkennen, gehalt, ki-sortieren, siebe; `test-betragskern` 172, am alten Kern 47 rot). Die App zeigt keine Beträge und lässt keine ändern (`kern.betrag` geht nur als Hinweis an die Familienakte), darum hier kein „Beträge nachrechnen“; neu gerechnet wird nach dem Update von selbst. Proben `test-netz-antwort` 31 (gestelltes Relais, zwei Browser, echte Module; mit 1.0.83 rot), Gegenprobe 14, `test-datenschutz-seite` 23. **Ungeprüft:** Gerät, echtes Relais.

**Ehrlich bei vollem Speicher und kleine Funde, 1.0.83 (Auftrag HS-NEU, 26.12.2026, aus der unabhängigen Prüfung von 1.0.82; Version **1.0.83**/83, Windows gleich, Updateprobe 1.0.41 → 1.0.83, Cache v126; nur gebaut, nicht veröffentlicht, nicht am Gerät):** **Stift und Papierkorb** (`speichern(r, vorher)` in `assets/arbeitstisch.js`) melden „Nicht gespeichert“, stellen den Eintrag zurück und lassen das Formular offen; **nie wieder ein leeres `catch` um `idbPut`, wenn danach „Gespeichert.“ steht**. **Nachlesen** (`native-nachlesen.js`): Schreibfehler (`speicher: true`) halten den Lauf an (`grund()` = „voll“), zählen nicht als Versuch, der gelesene Text bleibt; „Weiter lesen“ = `lesen({ nochmal: true })` nimmt auch nicht Erreichbares wieder dran; Briefe aus 1.0.81 (`leseStopp`) zählen nicht doppelt. **Tresor:** `ohneEintrag` durchsucht auch `eingang-private-brain` und ist im anderen Tresor erlaubt; bei halbem Verzeichnis kein „Nichts Neues“ (`halbesVerzeichnis`, `verwaiste`). **Suche:** Werte tragen `evecModell`; `bedWertPruefen` verwirft beim Start falsche Länge, kaputte Zahlen und fremdes Modell (ohne Angabe = e5-small, bleibt); im Voll-Export stehen keine Werte mehr, daneben steht sichtbar „nicht verschlüsselt“. **Dialoge:** Knöpfe direkt nach `show()` belegen (`belegen.run()`), nie im `OnShowListener` (Probe `test-dialog-knoepfe`). **Bedien-Bausteine Fassung 10:** `ProHintergrundDienst` fängt ein abgewiesenes `startForeground` ab (Android 15, 6 h verbraucht); andere Pro-Apps nachziehen. **Sortier-Kern** auf Datei-Organizer `f0d505e` (Zweig `claude/do-0464`, nach dem Merge dort neu nachziehen): Beträge ohne Tausenderpunkt („1409,46“ wurde 409,46); mitgekommen sind auch alle übrigen Änderungen am Kern seit `76fe197`, neu `namen.js`. Probe `tools/test-betragskern.mjs` (110 Fälle von dort, byte-gleich; am alten Kern 93 rot). **Haftung** in `impressum.html`, Wortlaut von Klaus bestätigt (Wächter). CI: Bibliotheken der Engine im Zwischenspeicher (Maven 429). Proben `test-holen` Teil H, `test-arbeitstisch` 45, `test-tresor-befund` 29 (Gegenprobe 28/28), `test-bedeutung-luecke` 19 (14/14), Engine `tresor-befund` 15. **Offen:** B6 (Start des Suchmodells hängt) nach der gemeinsamen Bauregel; Werte versiegeln: jetzt nicht. **Ungeprüft:** Gerät, das Abweisen unter Android 15 (nur am Code).

**Halber Stand im Pro-Tresor heilt, 1.0.82 (Auftrag HS-NEU, 26.12.2026; Version **1.0.82**/82, Windows gleich, Updateprobe 1.0.41 → 1.0.82, Cache v125; **veröffentlicht 26.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.82.md`, nicht erneut ausgeben; nächste 1.0.83; nicht am Gerät):** Brach eine App beim Schreiben des Inhaltsverzeichnisses ab, blieb eine halbe `v-….fpt`, und das Fach meldete danach dauerhaft `TRESOR_BESCHAEDIGT`, obwohl die Briefe da waren. Tresor-Paket byte-gleich aus Workflow PDF Pro `1b9049d` (#159; nach dem Merge dort neu nachziehen, Anleitung am Ende von dessen `docs/TRESORORDNER.md`). **Anschluss:** `TresorFaden.java` (Android und Windows) ist der **eine** Arbeits-Thread für alles, was den Tresor anfasst, auch Hintergrund-Aufgaben, Mail-Übergabe und der Tresor des anderen Geräts; in `ProTresorordner` heißt der Rumpf `…Dort` und läuft nur über `TresorFaden.lauf`. Nach jedem Öffnen `geoeffnet()` (= `heilenErlauben`), an jeder Antwort `tresorHinweise` (`mitHinweisen`). **Neue Tresor-Aufrufe immer so bauen; Passwort-Fenster nie im Tresor-Thread.** Oberfläche `native/native-tresor-befund.js` (lädt als erstes: ein Fenster je Befund, danach ruhige Zeile bei „Pro-Apps verbinden“, „Dateien ohne Eintrag suchen“ und noch einmal senden; stellt nie selbst eine Anfrage). Falsches Passwort = neuer Versuch, bei halbem Passwort-Platz mit Zusatz. **Dazu:** Stift speichert auch den sichtbaren Vorschlag für Bereich/Absender; „ohne lesbaren Text“ zählt Brief für Brief (`leseOhne`); Mitteilung vom Holen endet sofort, wenn schon ein Leselauf seine eigene hat; Alltagswörter auf Familienakte main `f899907e` („HU/AU“); CI-Job „Eingang, Maske und Knöpfe prüfen“ aus „Lesekern“ gelöst. **Bedeutungssuche ehrlich (Fund im Rezeptbuch, hier nachgestellt):** Es stand „aktiv“, obwohl kein Eintrag gelesen war, Aus/An versuchte es nicht neu, eine stumme Frage endete ohne Meldung. Jetzt „n von m“ an Schild, Kasten und Trefferzeile (`pbBedeutungStand`), „Bedeutung“ an = neuer Versuch, Fristen `BED_FRIST` (Frage 20 s, Stapel 180 s; eine späte Antwort gilt noch), Worttreffer bleiben; ebenso das zweite Modell (`native-meaning.js`). Der Klick wird beim Bau ersetzt (`tools/native/adapt-search.mjs`), dort mitändern. Ließ sich der Wert nicht speichern (voller Speicher), steht „nicht gespeichert: n“ da (`NUR_JETZT`). Probe `test-bedeutung-luecke` 16, Gegenprobe 10/10. **Für 1.0.83 (HS-NEU):** verstummt Modul 03 im Betrieb (Standby), einmal frisch laden (`resetLoaders` ist dort nicht öffentlich), Wächter je Eintrag und je Suche, Knopf „Noch einmal“; langsames Tablet (17 bis 20 Abschnitte je Minute) ist nicht stumm. Proben `test-tresor-befund` 27, `gegenprobe-tresor-befund` 22/22 (Java-Fälle brauchen vorher `LC_ALL=C.UTF-8 node windows/engine/test.mjs`, dort `tresor-befund` 13; `BestandTest` 11 liest `tests/bestand-1.0.81.zip`, geschrieben mit den Klassen der veröffentlichten 1.0.81), Emulator `NativeProVerbundTest.halberVerzeichnisStandWirdGemeldetUndNichtsGehtVerloren`. **Neue Fächer** entstehen nie halb; fehlt oder wechselt ein Fach-Schlüssel, wird nichts geschrieben (`TRESOR_FACH_SCHLUESSEL_FEHLT`/`_ANDERS`, Sätze in `PBTresorBefund.fehler`). **Eigenes Fach: nur `fachEinziehen`, nie `fachAnlegen`** – die Leer-Prüfung des Pakets kennt die `.pbv`-Dateien der Ablage nicht (Probe). Eine schon halbe `fach-….json` heilt absichtlich nicht (Handgriff in der Anleitung dort). `gegenprobe-tresorordner` übersetzte in den Java-Fällen nicht und galt deshalb als gefangen; behoben. **Merke:** Chromium meldet `close` eines Dialogs erst mit dem nächsten Bild; wer dazwischen in das alte Fenster schreibt, verliert den Text (rot in der CI, behoben). **Vorgemerkt (Datei-Organizer):** Sortier-Kern sagt „sicher“, wo es nicht stimmt („Rechnung · Nr 77 von heute“). **Ungeprüft:** Gerät.

**Gegenprüfung von 1.0.81 (HS-NEU, 25.12.2026):** (1) Ein Ersatz-Titel entsteht nur bei `kern.artSicher` und `kern.absenderSicher`, das Datum nur bei `kern.datumSicher` (neu; ohne Datum im Text nimmt der Sortier-Kern sonst das Änderungsdatum der Datei, also den Tag des Holens). (2) Der Organizer-Index wird erst erledigt, wenn alle Namen gespeichert sind; ein Schreibfehler hält nur den einen Brief auf. (3) Der Stift übernimmt nur, was wirklich geändert wurde. (4) Bricht Android die Texterkennung eines geholten Briefs ab, gibt es genau einen zweiten Versuch (`PBOCR.nochmal`, die Marke nennt den Brief); danach `leseStopp`, gezählt als „ohne lesbaren Text“, auch Fotos; „Texterkennung erneut freigeben“ holt sie nach. (5) „Weiter lesen“ gleich nach „Lesen anhalten“ wirkt. (6) Nach dem Holen läuft für das Lesen **derselbe** Vordergrund-Dienst weiter (Android ab 12 kann einen neuen bei verdeckter App ablehnen). Der Namen-Wächter sieht jetzt **jedes** `.name`, egal wie die Variable heißt (468 begründete Stellen; `node tools/test-namen-wache.mjs --neu` druckt neue). Proben `test-holen` Teil F, `test-namen` 24. **Ungeprüft:** Gerät.

**Alltagswörter der Suche (Wunsch Klaus über HS-NEU, 25.12.2026; 1.0.81):** „ich suche meine Krankschreibungen“ fand nur die Gehaltsabrechnung, in der das Wort steht. Die Wörter kommen **byte-gleich aus der Familienakte** `lib/alltagswoerter.ts` nach `assets/alltag/` (Pin, nur `node tools/alltag-nachziehen.mjs --quelle … --commit …`, `--pruefen` in `npm test`; **hier keine eigene Liste**). Der Pin zeigt noch auf den Zweig `claude/fa-144` (`256028d`); nach dem Merge dort neu nachziehen. Anschluss in `assets/such-frage.js` (`alltagStufe`: 3 = ist das Papier, 2 = nennt es nur, 1 = umschreibt es; je Eintrag gemerkt) für „Dateien“ und in `renderResults` für die Startseite, auch vor dem Urteil des Modells. Die Trefferzeile nennt, was fehlt (`unvollstaendig`: „nach Bedeutung bisher n von m“, „n Dateien werden noch gelesen“). Probe `tools/native/test-alltag.mjs` 26, Gegenprobe 11/11. **Dabei behoben:** Im Postfach tauschte jedes Auffrischen das Symbol im Zurück-Knopf aus; geschah das zwischen Drücken und Loslassen, ging der Klick verloren (einmal rot in der CI, nachgestellt; `symbol` in `assets/live-mail.js`, Fall in `test-mail-ebenen` 50).

**Titel statt Dateiname an allen Stellen (Gerätebefund Klaus 25.12.2026: „Ich sehe nicht, dass die Dateinamen angepasst wurden“; 1.0.81):** Ein Eintrag heißt überall `anzeigeName(r)` (`index.html`: Titel, sonst Dateiname), darunter klein `dateiName(r)` (Klasse `dateiname`); beim Teilen, Weitergeben und im Inhaltsverzeichnis für andere Pro-Apps `teilName(r)` („Rechnung - Stadtwerke - 03.11.2026.pdf“, Endung immer die des Originals, auch in Java `OriginalFileStore.vorschlag`). **Nie `r.name` anzeigen:** Wächter `tools/test-namen-wache.mjs` (in `npm test`) macht jede neue Stelle rot, Ausnahmen mit Grund in `tools/namen-ausnahmen.json`. An die KI geht weiter nur der Dateiname: der Titel kann einen Personennamen ohne Anrede tragen, den die Maske nicht kennt. **Nachbenennen:** liegt der Index noch im Fach, bekommen schon übernommene Briefe Titel und Text (eigener Tresor beim Öffnen, anderer Tresor beim nächsten Holen, dort zuerst und auch, wenn kein Brief mehr offen ist); gesperrt oder nicht erreichbar heißt später, nichts gilt als erledigt. `r.titelVonHand` (am Stift geändert oder geleert) bleibt immer. Ohne Angaben kommt der Titel aus dem gelesenen Text, nur mit Art und Absender (`ersatzTitel`, `r.titelAus` = dieser Ersatz), nur für Briefe aus dem Tresor; spätere Angaben des Absenders gehen vor. Einträge im Papierkorb zählen in den Themen-Vorschlägen nicht mehr mit. Proben `test-namen` 22 (Gegenprobe 21), `test-holen` Teil E (Klaus' Lage: mit 1.0.80 begonnen, Update, Rest geholt, ein Brief halb übernommen). Bilder `docs/vorschau/namen-1.0.81/`. Nebenbei behoben: in „Alle Postfächer“ überschrieb das stille Auffrischen der Liste die Ergebnismeldung („An die Familienakte übergeben …“).

**Holen vieler Briefe, zweite Runde (Klaus 25.12.2026 über HS-WPP; Version **1.0.81**/81, Windows gleich, Updateprobe 1.0.41 → 1.0.81, Cache v124; **veröffentlicht 25.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.81.md` (mit der Liste für 1.0.82), nicht erneut ausgeben; nächste 1.0.82; nicht am Gerät):** `native/native-holen.js` (`PBHolen`): beim Holen aus dem Pro-Tresor bleibt der Bildschirm an (`ProVault.bildschirmWach`, Windows/Browser Wake Lock der Seite) und der Vordergrund-Dienst läuft (`ProHintergrund`, Abbrechen in der Mitteilung hält an); „noch k von n · etwa m min“ aus den letzten 30 Dateien; Schlussmeldung `#pbHolenFertig` bleibt bis „Schließen“ (`pb_holen_fertig_v1`), zählt aus den dauerhaften Quittungen, was aus diesem Tresor insgesamt da ist, und nennt byte-gleiche; immer nach „Briefe aus der Familienakte holen“, sonst ab 5 Dateien. **Mails:** eine einzelne .eml gilt an der Prüfsumme der Datei (`eigeneMail` in `index.html`, Felder `mailDatei`, `mailDateiId`), denn Formularmails mit gleichem Kopf und gleichen ersten 4000 Zeichen fielen zu einem Eintrag zusammen; gleich bleiben dieselbe Mail aus dem Postfach und Abschriften mit gleicher Message-ID. **Datenträger** heißen wie bei Android (`Datentraeger.java`, Name gemerkt, auch wenn er nicht steckt): eine SSD hieß vorher „SD-Karte“. Dateien (PDF, Bild, Text) galten schon immer an der Prüfsumme. **Weiterrechnen bei dunklem Bildschirm** (Wunsch Klaus): Bedien-Bausteine **Fassung 9**, `pro-hintergrund.js` Fassung 2: der Dienst hält den Prozessor wach (Wake Lock, läuft nach 30 min ohne Stand ab; jede App braucht `WAKE_LOCK` im Manifest), und solange eine Aufgabe läuft, kommen `requestAnimationFrame` und `setTimeout` der verdeckten Seite aus einem Arbeiter – sonst blieb pdf.js beim Zeichnen gescannter Seiten stehen. Nach fünf Minuten verdeckt friert die WebView die Seite ganz ein (gemessen); solange eine Aufgabe läuft, sagt das Plugin ihr deshalb „Fenster sichtbar“, `document.hidden` bleibt dann `false`. Knopf der Mitteilung heißt „Anhalten“. Auch „Backup jetzt“, Auto-Backup und „Backup einlesen“ melden sich an und lassen sich anhalten. Gemessen in der CI (Job „Rechnet bei dunklem Bildschirm weiter“, `NativeHintergrundTest`, je Lage 400 s); ein Emulator schläft nicht wie ein Gerät. **Erst ablegen, dann lesen** (Gerätebefund Klaus): beim Holen (`PBSammelt`) bekommen PDFs und Bilder nur Eintrag, Original und die Marke `rec.nachlesen`; `native/native-nachlesen.js` (`PBNachlesen`) liest und prüft danach Brief für Brief, auch nach Neustart, höchstens zwei Versuche je Datei (Zähler wird vor dem Lesen gespeichert). Gemessen im Prüfrechner mit 30 eingescannten Briefen: Holen 104 s (1.0.80) → 6,5 s, das Lesen danach dauert so lange wie früher. Einmal nach dem Update holt es Scans aus dem Tresor nach, die 1.0.80 ohne Text aufnahm (`pb_nachlesen_alt_v1`). `PBActivity.start({vorrang, stop})` ist die eine feste Zeile (gleiche Höhe, was sonst läuft steht klein darunter); die eigene Zeile der Texterkennung bleibt dann weg. Briefe aus `familienakte`/`private-akte` gehen nicht mehr durch „Stapel prüfen“; schon wartende Stapel solcher Briefe (Quittung mit gleicher Prüfsumme) gelten nicht als bereit, angeboten wird „n Stapel sind schon abgelegt · Entfernen“. Bricht Android die Texterkennung ab, ist nur noch diese Datei gesperrt (`pb_ocr_gesperrt_v1`), vorher alle weiteren. Text ohne eigenes Lesen: der Absender legt einen Index `organizer-index.json` mit `text` je Prüfsumme dazu (geht seit 1.0.78). In einem Rahmen räumt `pro-hintergrund.js` nie fremde Aufgaben ab. Probe `test-holen` 61 (in `test:native-web`), Gegenprobe `gegenprobe-holen` 48 Fälle. **Ungeprüft:** echtes Gerät, Wake Lock unter Windows. Text: `docs/WAS-IST-NEU-1.0.81.md`.

**Briefe aus einem anderen Tresor, Modelle bleiben (Klaus 24.12.2026 über HS-WPP; auch 1.0.80):** (1) „Briefe aus der Familienakte holen“ im Kasten „Zusammenarbeit mit Pro-Apps“ (sichtbar, wenn im eigenen Tresor nichts liegt, sonst unter „Mehr“): `ProVault.tresorEinmal` (Android, Windows), `AndererTresor.java` (gleiche Regel wie Private Akte 0.9.69: Ordner selbst oder der darüber, der verbundene zählt nicht), Seite `einmalHolen` in `native/native-pro-verbund.js`. Der andere Tresor ist nur für dieses Holen offen, wird dort abgehakt und danach geschlossen; keine dauerhafte Freigabe, kein Passwort gemerkt, die feste Verbindung bleibt. „Nichts da“ nennt immer Datenträger und Ordner (`ort`, `fachDa` in `tresorZustand`). (2) Modelle: geladen bleiben sie über Updates (Dateien im App-Speicher, Fingerabdrücke `semantic-model.json`/`meaning-models.json` – **nie ändern ohne Übernahme**, Wächter in der Probe). Belegter Fehler: Fehlte die Karte beim Start, sprang die Spracherkennung dauerhaft auf „System“ zurück, und alle Kästen boten neues Laden an. Jetzt meldet `ModellAblagePlugin.lage/kannte` „fern“ oder „erlaubnis“, die Kästen sagen es ruhig mit „Noch einmal nachsehen“, die Wahl bleibt. Die Freigabe-Prüfung vor dem Zurückgeben war schon da. Proben `test-einmal-modell` 23, Gegenprobe 13/13, Windows-Engine (`einmalAnderer`). Ein von Hand gesperrter Tresor bleibt auch über diesen Weg zu, „Sperren“ schließt den anderen mit (Engine, `test-tresorordner`, Gegenprobe; deren Browser-Fälle waren vorher aus dem falschen Grund rot, jetzt gerichtet). Im Rahmen einer Akte gibt es den Knopf nicht, dort holt die Akte selbst. **Grenze:** Wechselt man den Modell-Ordner, ziehen Modelle aus dem alten Ordner nicht mit um. **Ungeprüft:** Gerät, Kartenwechsel, echte Ordnerauswahl.

**Tempo mit vielen Unterlagen (Klaus 24.12.2026 über HS-WPP; Version **1.0.80**/80, Windows gleich, Updateprobe 1.0.41 → 1.0.80, Cache v123; **veröffentlicht 25.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.80.md`, nicht erneut ausgeben; nächste 1.0.81; nicht am Gerät):** Gemessen im Bau mit 600 erfundenen Unterlagen, 557 über den gestellten Pro-Tresor, Rechenleistung 5-fach gedrosselt (vorher → nachher): Start ruhig 43,5 → 7 s, Abholen über 25 min (abgebrochen) → 130 s, Explorer öffnen 3,1 → 0,6 s, Speichern am Stift 4,0 → 0,5 s, Wortsuche je Buchstabe 3,5–6 → 0,2 s, gleiche Bedeutungsfrage 2,7 → 0,25 s, neuer Eintrag 15 → 1,1 s. Einzelne Blöcke liegen gedrosselt noch bei 0,2–0,45 s (Seitenaufbau beim Start, erstes Öffnen). **Regeln, damit es so bleibt:** (1) Der Explorer baut nur, wenn er zu sehen ist (`explorerNachholen`), sonst gilt er als veraltet – wer Zeilen braucht, nimmt `PBWorkspace.zeigeZeile(hash)`, nie einen Griff in die verdeckte Liste. (2) Lange Listen in Teilen: `inTeilen` (`assets/workspace.js`), `listeInTeilen` (`index.html`). (3) Symbole (`native-toolbar.js` `spaeter`) sofort nach der Änderung (später springt die Leseposition, 16 px in „Alle Postfächer“), beim Start einmal je Bild, beim Einlesen seltener; erst alle Maße lesen, dann schreiben (`native-result-cards.js` `fitAll`). (4) Bedeutungswerte speichern nur ihr Feld (`idbFelder`); kommt während `embedBackfill` etwas dazu, läuft es danach noch einmal (vorher blieb es ohne Wert). Die Katalogsicherung (`snapshot`) schreibt in Teilen, beim Schließen ohne Pausen. **Zeichen bei Arbeit über 0,3 s:** `PBActivity` setzt `html.pb-arbeitet` (Mauszeiger als Rad), beim Start „Unterlagen werden geladen …“. **Fristen:** Kontoauszug nie (`ohneFrist` in `assets/sortierkern-anschluss.js`, Organizer-Eingang, Stapel; alte werden entfernt); das Jahr von heute wurde nie genommen, Überschriften legten nie Themen an (beides bewacht). Probe `test-tempo` 17, Gegenprobe 14/14, eigener CI-Job „Tempo mit vielen Unterlagen“. `test-first-paint` zählt seine Bilder jetzt je Abschnitt (die gemeinsame Grenze war vorher zufällig aufgebraucht, auch am alten Stand knapp). `pb-arrange.js` weicht damit weiter von V3 ab. Offen: Vorschaubild und Bildbeschreibung speichern noch den ganzen Eintrag; Notizen auf Zweig `claude/pb-1.0.79-stand`.

**Empfang vieler Dateien aus dem Pro-Tresor (Klaus 24.12.2026 über HS-WPP, „Private Brain gehört dazu“; Version **1.0.79**/79, Windows gleich, Updateprobe 1.0.41 → 1.0.79, Cache v122; **veröffentlicht 24.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.79.md`, nicht erneut auslösen; nächste 1.0.80; nicht am Gerät):** 1.0.79 ist nur das; **alles Übrige, was unten „für 1.0.79“ heißt, ist jetzt 1.0.80** und liegt im Zweig `claude/pb-1.0.79-stand` (mit `docs/VORGEMERKT-1.0.79.md`). `receive` in `native/native-pro-verbund.js`: „k von n“, Abbrechen und Neustart holen genau den Rest; Steckbrief nur über die Prüfsumme (Name nur, wenn der Index dort keine nennt und der Name einmal vorkommt); ohne Index wird gewartet, bis 30 Minuten nichts Neues kam; später Index trägt nach (`textNachtragen` in `index.html`), nie über Eigenes; der Index wird erst abgehakt, wenn alle seine Dateien da sind; Dateien ohne lesbaren Text werden genannt; nichts bleibt in `SESSION_FILES`. `signBatch(…, {sammlung})` ist ein Einzellauf einer Sammlung: Anzeige und Nachläufe macht der Aufrufer (`sammlungFertig`). Organizer-Dateien gehen nicht mehr durch „Stapel prüfen“. Dazu ein älterer Fehler (gefunden an `test-text-input`): das Einordnen im Hintergrund schrieb den ganzen Eintrag und damit alte Schlagwörter über eine gleichzeitige Änderung; es setzt jetzt nur sein Feld (`idbFelder` in `index.html`). **Offen (1.0.80):** Bedeutungswerte, Vorschaubilder und Bildbeschreibung schreiben noch den ganzen Eintrag. Proben `test-organizer-eingang` 36, `test-eingang-menge` (557 Dateien samt Speicher), Gegenprobe 29 Fälle. [Format und Grenzen](docs/ORGANIZER-EINGANG.md).

**1.0.78 veröffentlicht 23.12.2026 Android + Windows + Marktplatz** (Quelle `3d5c22f`, PR #219; Nachweis `docs/VEROEFFENTLICHUNG-1.0.78.md`, nicht erneut auslösen; nicht am Gerät). Beim Start von `windows-release` ist `commit` Pflicht (voller SHA) und muss der aktuelle main-Stand sein: vorher nichts auf main zusammenführen, auch keinen Nachweis.

**Suche in „Direkt mit Claude“ war ein Leck, Maske der Familienakte 2.28.137 jetzt schon in 1.0.78 (Fund Private Akte, Entscheidung HS5, 23.12.2026):** Der Ausschnitt eines Treffers ging als eine Zeile ohne Zusammenhang durch die Maske; Namen und Geburtstage aus Listen blieben lesbar (auf dem echten Weg gemessen). Jetzt lernt das Tor erst aus der **ganzen Unterlage** (`zusammenhangVon`, geht nur an die Maske), auch Geburtstage in anderer Schreibweise (die Lagezeile nannte „2024-08-17“), und das Gespräch behält es für die nächste Nachricht (`g.wissen`, nur im Speicher). In `assets/maske-sicher.js` neu: `tabellenStellen` (· – / | Tab ;, auch ohne Kopfzeile), `adelStellen` („Frau von der Heide“, „⟦NAME-1⟧ von der Heide“), `werteStellen` (läuft **nach** der Maske; aus abgeschnittenen Stellen lernt das Tor nur Namen, nie Nummern: ein halber IBAN-Rest galt sonst als Telefonnummer und zerlegte die ganze IBAN, von `e2e-ki-reinigung` gefangen). Dafür kamen Maske und Hülle aus dem 1.0.79-Stand herüber (Pin `dba6a8c`), dazu `rufNummern` für Übersetzung und älteres Postfach. **Grenze:** Dateien werden dafür höchstens 6 s gelesen, danach gilt der gemerkte Text; Daten jünger als drei Jahre gelten ohne Kopfzeile nicht als Geburtstag. Proben `test-maske-sicher` 118, `e2e-claude` 103. Im 1.0.79-Zweig steht noch der Stand davor: beim Zusammenführen gilt der von hier.

**Impressum mit Name, Anschrift, Kontakt; Speicherdauer (Entscheidung Klaus über HS5, 23.12.2026; in 1.0.78 und 1.0.79):** Angaben in `impressum.html` wortgleich aus Kimboard (Betreiber, Verantwortlicher, Rechte), Wächter in `tools/test-datenschutz-seite.mjs` (19). Beim eigenen Relais steht „**Vorgesehen** ist eine Löschung nach höchstens 7 Tagen“: der Server wird erst eingestellt, dann den Satz ändern. Genannt sind auch die Dienste, die IP-Adressen sehen (GitHub, family-projekt.de, Hugging Face, jsDelivr, unpkg, abuse.ch, VirusTotal); Vercel oder Ähnliches nutzt die App nicht.

**KI-Richter gesperrt (Entscheidung HS5, 23.12.2026; aus 1.0.79 vorgezogen):** `assets/richter-sperre.js` lädt vor Modul 04 und nimmt ihm die drei Wege zur KI (`hybridMatch`, `queryLocalJudged`, `explainMatchLLM`); in Such-Tool und Pinnwand-Werkzeug sperrt sie jeden Text an eine KI im Netz, auch „⚡ Automatisch“ (beim Bau eingebettet). Vorher gingen Frage und Texte mit eigenem Schlüssel unverdeckt hinaus. Texterkennung dort, „Direkt mit Claude“ und die KI im Browser bleiben. Die gepinnten Module sind unverändert und verdecken in 1.0.78 noch nicht selbst (das kommt mit 1.0.79). Nicht gesperrt: „Prompt → KI (öffnen + kopieren)“ im Such-Tool. Probe `test-richter-sperre`, Gegenprobe `gegenprobe-richter-sperre` (beide in der CI).

**Datenschutz-Seite berichtigt (Entscheidung HS5, 23.12.2026; in 1.0.78):** `impressum.html` nennt SBKIM-Netz, Pinnwand (sechs Relais, vier fremde sehen die IP-Adresse) und die KI-Wege, gemessen am ausgelieferten App-Bau. Die Hinweise an den Knöpfen kommen erst dort. Wer Relais, KI-Wege oder den Bau ändert, ändert die Seite mit: `tools/test-datenschutz-seite.mjs` 15 (in `npm test`), Gegenprobe 16/16.

**Drei Proben gerichtet (23.12.2026, erster voller Lauf von `test:native-web` seit dem Organizer-Eingang):** `gegenprobe-pro-verbund` suchte eine Codezeile von vor dem Organizer-Eingang (wäre in der CI rot gewesen). `test-pro-verbund` hielt den Tresor-Zustand an und merkte sich nur einen Wartenden; fragte ein zweiter Teil der App, hing sie (etwa 1 von 60 Läufen, nachgestellt 2/2). `test-tresor-ein-schritt` übersetzte `MailAufbewahrung.KOPIE_MUSTER` nicht mit (nur sichtbar, wo JUnit liegt; die CI überspringt den Teil sonst). **Nach jeder Änderung an einer Datei die Anker aller Gegenproben prüfen, nicht nur der eigenen.**

**Probe der Bildbeschreibung hing am Zufall (23.12.2026):** `test-caption-model` setzte nur den gespeicherten Wert, der Schalter blieb aus; beschrieben wurde allein durch den einmaligen Startlauf nach 2,5 s. War das Laden unter Last später fertig: Zeitgrenze (nachgestellt 3/3). Dadurch war sie auch blind dafür, ob das fertige Laden das Beschreiben auslöst. Jetzt legt sie den Schalter um und wartet den Startlauf ab (36; 24/24 unter Last; ohne `afterInstall` rot, die alte Probe blieb da grün). An der App lag es nicht.

**Gelöschtes kam wieder (eigener Fund an einer roten CI-Probe, 23.12.2026; in 1.0.78):** Arbeiten im Hintergrund (Einordnen, Bedeutungswerte, Bildbeschreibung, Vorschaubilder, Dateiprüfung, Mail-Abruf) hielten einen Eintrag noch in der Hand, wenn er endgültig gelöscht wurde, und speicherten ihn danach erneut; nach dem nächsten Start war er wieder da. Jetzt merkt `idbDelete` die Kennung (`ENTFERNT` in `index.html`, bis zum Neustart), und **Hintergrund-Arbeiten speichern nur über `idbPutDa(eintrag)`, nie über `idbPut`**; neu Aufgenommenes (`idbPut`) gilt wieder. Klone (pb-mail) ohne `idbPutDa` laufen wie bisher, dort bleibt der Fehler, bis sie nachziehen. Probe `test-mail-aufbewahrung` 67 (Löschen mitten im Einordnen gestellt), vier neue Fälle in der Gegenprobe. **Für 1.0.79 mitnehmen.**

**Rufnummer am Satzende verdeckt (Fund über HS5, 23.12.2026; in 1.0.78 und 1.0.79):** „Anna, 0171 9876543.“, „- 04321 987654.“, „am 03.01.2027 0171 9876543.“, „Bitte melden,0431 2345678.“ blieben für die KI lesbar, ohne Leck; eigene Funde: „0049 171 9876543.“ und „04321 98 76 54.“ nur halb verdeckt, „0171 9876543..“ und mit Anführungszeichen gar nicht. `restNummern` in `assets/maske-sicher.js` läuft **nach** der Maske über ihr Ergebnis (IBAN, Konto, Aktenzeichen sind dann schon verdeckt), halb Verdecktes wird zurückgesetzt und als Ganzes verdeckt. **Grenze:** nur mit Vorwahl (0…, 00…, +…) und 9 bis 15 Ziffern; eine andere lange Zahl mit 0 vorn wird mit verdeckt (kommt im Rückweg wieder); **Offen in 1.0.78, zu in 1.0.79:** Übersetzung und älteres Postfach-Fenster (Modul 25 direkt) – gemessen bleiben dort 630 bzw. 2100 von 2310 Schreibweisen lesbar. Mit der Quelle abgleichen, sobald die Familienakte es hat. Probe `test-maske-sicher` 78, sechs neue Fälle in `gegenprobe-maske-sicher`.

**Zwei Namen nebeneinander verdeckt (Fund Datei-Organizer über HS5, 23.12.2026; in 1.0.78 und 1.0.79):** „Bernd Ahlrichs        Okka Tiedemann“ (Unterschriften, Spalten, Tab) und „Herr … Frau …“ in einer Zeile blieben teils lesbar, ohne Leck; die Maske 2.28.137 ließ den zweiten Namen sogar trotz Anrede stehen. `spaltenStellen` in `assets/maske-sicher.js` trennt nur zum Erkennen am Spaltenabstand (ab 2 Leerzeichen oder Tab) und vor der zweiten Anrede; neben einem erkannten Namen gilt auch die Nachbarzelle aus 2–3 großen Wörtern als Name (nicht „Datum Unterschrift“). **Messfalle:** direkt an der Hülle messen – allein in einer Datei gilt die Zeile als Absender und sieht verdeckt aus. **Grenze:** nur ein Leerzeichen dazwischen, „Ahlrichs, Bernd        Tiedemann, Okka“, in 1.0.79 zwei Namen, deren Vornamen beide nicht in der Liste stehen. Mit der Quelle abgleichen, sobald die Familienakte es hat. Probe `test-maske-sicher` 72, Gegenprobe 69/69. Wirft die Maske (etwa bei einem Wort mit 40000 Buchstaben), hält die Hülle mit festem Satz an: Fehlertext nie zeigen oder protokollieren, er kann den Wert enthalten.

**Dateinamen verdeckt (Fund Private Akte über HS5, 23.12.2026; in 1.0.78 und 1.0.79):** „Brief_Mara_Testfeld_2026.pdf“, „Tel_04321_987654.pdf“, IBAN und Anschrift mit Unterstrich blieben für die KI lesbar, ohne Leck; auch „Tel 04321 987654.pdf“, weil die Endung an der Nummer klebt. `dateiStellen` in `assets/maske-sicher.js` glättet nur zum Erkennen (Endung ab, `_`, `-`, Punkte als Leerzeichen), Text und Rückweg bleiben byte-gleich; was sich nicht zuordnen lässt, wird ganz verdeckt. **Messfalle:** je Fall eine frische Sammlung, sonst verrät eine andere Datei den Namen. **Grenze:** Nachname zuerst („Testfeld_Mara_Rechnung.pdf“), klein oder zusammengeschrieben, Dateinamen in Netzadressen; Übersetzung und älteres Postfach-Fenster (Modul 25 direkt) gar nicht. Hat die Familienakte die Regel in der Quelle, abgleichen. Proben `test-maske-sicher` (63), `e2e-claude` (4 neu), Gegenprobe 65/65.

**Straßen und viele Bindestriche vor der Maske (Funde Private Akte, Datei-Organizer über HS5 und eigener, 22.12.2026; in 1.0.78):** „Karl-Marx-Straße 5“, „Lange Straße 7“, „Berliner Allee 10“, „Straße des 17. Juni 5“, „Platz der Einheit 2“ gingen **ohne Leck lesbar** an die KI (die gepinnte Maske verlangt das Straßenwort klein); „Rechnung “ und 40 Striche hielten sie 12 s auf, ab etwa 50 hing die App. Beides in der eigenen Hülle `assets/maske-sicher.js` behoben (Maske unverändert): `strassenStellen`, `bremsenLoesen`. Dazu `telefonStellen`: „+49 (0) 4321 987654“, „(04321) 987654“ ohne „Tel.“ waren lesbar (Fund HS-WPP). Und `grossNamen` („Frau TESTFELD“, „Frau Mara TESTFELD“), `hausKomma` („Karl-Marx-Straße 5,3. Stock“), Funde Private Akte; ohne Anrede bleibt „Mara TESTFELD“ lesbar. Gilt nicht für Übersetzung und älteres Postfach-Fenster (Modul 25 direkt; ehrlich genannt in `docs/WAS-IST-NEU-1.0.78.md`). Kommt die Maske mit Familienakte #471 hier an, können beide Teile weg.

**Organizer-Eingang über den Pro-Tresor (Klaus 21.12.2026 über HS5: kein eigener Datei-Organizer in PB; Fassung **1.0.78** zusammen mit „Knopf zeigt das Ziel“, 1.0.77 ist seit 10.12.2026 veröffentlicht, Android und Windows, Quelle `91e1267` (Nachweis `docs/VEROEFFENTLICHUNG-1.0.77.md`, nachgetragen 23.12.2026; hier stand „nie veröffentlicht“, das war falsch); Cache v121; veröffentlicht 23.12.2026, nicht am Gerät):** Der Datei-Organizer (eigene App, in FA/PA) legt bestätigte Dateien ins Fach `eingang-private-brain` (Vertrag `familienakte-uebergabe/1`, `ziel "private-brain"`, `bezug organizer-…`, zuletzt `organizer-index.json`). PB holt automatisch ab (Öffnen, Zurückholen, Entsperren; Knopf bleibt; immer nur ein Lauf), liest den Index zuerst und übernimmt je Datei **den Text (keine zweite Texterkennung)**, Anzeigename „Art · Absender · Datum“ (`r.titel`, Original behält den Namen), Bereich = Kategorie (am Stift änderbar), Absender vereinheitlicht, Datum; nichts doppelt, nichts überschrieben; Datei ohne Index wartet ≤ 3 Abholungen; der Index wird kein Eintrag. Teile `assets/organizer-eingang.js`, `native/native-pro-verbund.js`, `index.html` `signFile(…, vor)`. Sortier-Kern auf DO `76fe197` mit neuen Einstiegen (index-format, abgleich, neu-auswerten, titelmuster), Tresor-Paket auf WPP `d2b7910` (kennt Schreiber `datei-organizer`/`private-akte` – vorher sah PB deren Einträge nicht). Probe `test-organizer-eingang` 22, Gegenprobe 9/9; Fotos `docs/vorschau/organizer-eingang-1.0.78/`. PWA ohne Tresor-Eingang. [Format und Grenzen](docs/ORGANIZER-EINGANG.md). Offen (andere Sitzung): drittes Ziel „Private Brain Pro“ in DO/FA/PA.

**Fremde Platzhalter schalten die Maske nicht mehr ab (Datenschutz-Befund über HS5, 22.12.2026; in 1.0.78):** `maskieren()` der gepinnten Maske (`assets/maske/`, **Quelle Familienakte `lib/maske.ts`**, dort noch offen) gibt einen Text mit ≥ 3 ⟦WORT-n⟧ oder Kopfzeile ⟦PSEUDONYMISIERT…⟧ unverändert und ohne Leck zurück – Namen und IBAN gingen im Klartext an die KI. Jetzt läuft jeder KI-Weg über `assets/maske-sicher.js` (`sicherVerdecken`): fremde ⟦⟧ und [[TYP_n]] werden vorher zu runden Klammern, meldet die Maske trotzdem „schon pseudonymisiert“, wird angehalten. **Nie `maskieren()` direkt aufrufen** (Wächter in `tools/test-maske-sicher.mjs`, in `npm test`). Betroffen waren „KI beim Schreiben“ und „Mit KI arbeiten“ (beide Wege); Übersetzung und älteres Postfach-Fenster nutzen Modul 25 direkt, ohne diese Abkürzung. Proben: `test-maske-sicher` 44, abgefangene Anfragen in `test-mail-ai` 155, `e2e-claude` 89, `test-mail-translation` 59, `e2e-mail-workspace` 49, Gegenprobe `tools/gegenprobe-maske-sicher.mjs` 43/43. Auch das Wunschfeld „Was soll in der Mail stehen?“ (Entwurf) ging bis dahin unverdeckt hinaus; jetzt dieselbe Hülle, gemeinsame Zuordnung mit der Mail (`mask()` → `wunsch`). **Vier weitere Wege geprüft (Befund WPP, 22.12.2026)** in „Direkt mit Claude“/Kopierweg (`assets/claude-direkt.js`): Suchmeldung nannte den zurückgesetzten Namen, Klartext aus „ohne Maske“ ging im nächsten Auftrag noch einmal mit (`vorOffen`), Name ohne Anrede in Frage/Dateiname blieb lesbar (`tor.lernen`, `stellenZu` über die Sammlung) – behoben; Lagezeile war sauber. **„KI zu einer Datei“ (Mistral, `openKiModal` in `index.html`)** schickte Frage und Datei-Text bis dahin offen; jetzt `PBClaude.verdecken` (gleiche Hülle, gemeinsame Zuordnung, Antwort zurück mit Rückweg-Prüfung, ohne Maske geht nichts; das Fenster sagt es; `e2e-ki-reinigung` 50, 6 neue Fälle in `gegenprobe-ki-reinigung`). Bilder und Scans an Mistral/Google (OCR, Bildbeschreibung) lassen sich so nicht verdecken. **Unsichtbare Zeichen (22.12.2026):** weiches Trennzeichen, Nullbreite, BOM, Schreibrichtung … zerlegten Name und IBAN vor der Maske, ohne Leck; jetzt kommen sie vorher heraus (`ohneUnsichtbare` in `assets/maske-sicher.js`, gleiche Regel in `index.html` für Übersetzung und älteres Postfach-Fenster, Wächter vergleicht), geschützte/schmale Leerzeichen und besondere Bindestriche werden gewöhnliche, zerlegte Umlaute zusammengesetzt (sonst blieb „DE02&nbsp;1203 …“ ganz lesbar; Fund DO), und die Prüfliste sieht jeden KI-Text auch bereinigt (`kiTextPruefen`; `pruefer-mail.js` selbst kennt U+00AD nicht → Sage-Quelle, 1.0.79). **Geglättet wird nur zum Erkennen** (Präzisierung HS-WPP über HS5): Text und Zuordnung behalten besondere Striche, Leerzeichen und zerlegte Umlaute, der Rückweg gibt das Original Byte für Byte wieder (nur Unsichtbares fehlt, fremde ⟦⟧ bleiben Klammern); dieselbe Angabe in zwei Schreibweisen bekommt zwei Platzhalter. `mitUrschrift` in `assets/maske-sicher.js`, zeichengleich in `index.html` (Übersetzung, älteres Postfach; Wächter). Lässt sich ein Ergebnis nicht Zeichen für Zeichen zuordnen, gilt die geglättete Fassung. Leckprüfungen immer auf geglättetem Text und geglätteter Zuordnung. **Für 1.0.79:** Drei-Tasten-Leiste (gemessen 22.12. mit gestellten Rändern): hoch und Tablet liegen Meldung `.toast` und – aus dem CSS abgelesen – das Ende von „Stapel prüfen“ 28 px unter den Tasten; quer am Handy (Leiste rechts, 48 px) liegt auf allen Seiten der rechte Rand darunter, weil `design-layout.css` `.wrap` den rechten Rand fest setzt; auch lightbox, Fenster `.modal-bg` und `.pb-tool-frame` ansehen. Kalender: korrigierten FA-Stand nachziehen (erledigt bleibt erledigt, auch bei neuer Kennung; Serien im Gerätekalender teilen sich eine Kennung; falsche Rückfrage nach eigener Änderung). Kürzen erst nach dem Verdecken (halbe IBAN an der Grenze 300/600/8000/40000), Maske FA `ca42808f`, `pro-pdf-rein.js` in `native-stapel.js` zwischen `copyPages` und `save` (weggelassene Seiten bleiben über Links in der Datei); configChanges im Android-Manifest wie WPP (18 Werte, WPP docs/ANDROID-GERAETE.md auf claude/wpp-1.0.31, mit Probe – sonst startet Android bei Schrift-/Sprachwechsel neu und Getipptes geht verloren); Prüfkern modules/pruefer-anhang.js aus Auslieferung-Pruefer 1c48d1c (sha256 127b44f2…). **Grenze:** einen Namen, den weder Anrede noch Sammlung noch Datei verrät, erkennt die Maske nicht; steht er nur mitten in einer noch nicht gelesenen Datei, geht die erste Frage „Direkt“ mit ihm hinaus. **Offen:** Maske in der Familienakte selbst; Klone pb-mail (FA, PA) brauchen `assets/maske-sicher.js` mit (fehlt sie, bleibt die Schreibhilfe zu: „noch nicht bereit“).

**Chefcode-Kasten zeichnet nach (Befund Workflow PDF Pro über HS5, 21.12.2026; in 1.0.78):** gemeinsamer Baustein `native/pro-chefcode.js` Fassung 3 (Bedien-Bausteine **Fassung 8**, Quelle hier): ist Modul 23 beim Zeichnen noch nicht geladen (langsames Gerät), sieht der Kasten alle 0,3 s nach, nur solange „fehlt“, höchstens 60 s, und zeichnet sich dann selbst nach. In PB selbst lädt Modul 23 vor dem Kasten, der Fehler traf die anderen Apps. Probe `test-chefcode` 51 (CPU 6-fach gedrosselt, echtes Modul 23 nachgeladen), Gegenprobe 11/11 (`NUR_FALL='a|b'` nimmt mehrere Fälle). **Offen (andere Sitzungen):** Workflow PDF Pro und BookLedgerPro ziehen die Bausteine nach; danach kann der Hüllen-Ersatz in WPP `native/native-chefcode.js` weg.

**Grundregel Knöpfe (Klaus 10.12.2026, fest, gilt für jeden Knopf):** „Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf stehen – nicht, was gerade ist.“ (Beispiel: Bedienung auf Deutsch, oben ein Knopf „DE“ – „Wieso sollte ich auf Deutsch klicken, wenn es schon Deutsch ist?“) Auf dem Knopf steht als **Text die Handlung oder das Ziel**; das **Symbol zeigt den Ist-Zustand** (Präzisierung M 10.12.2026: Hell aktiv → Sonne + „Dunkles Design“, gesperrt → geschlossenes Schloss + „Entsperren“) – kein Symbol täuscht einen Zustand vor. Ausgenommen echte Schalter mit Ein/Aus-Optik und Auswahlgruppen mit markierter aktiver Wahl. Mehr als zwei Sprachen: ein Knopf „Sprache“ mit dem Symbol „translate“ (Material Icons, Apache-2.0, Inline-SVG, keine Emojis) und Liste, die aktive hat den Haken.

**Knopf zeigt das Ziel (M 10.12.2026 von der Hauptsitzung; Version **1.0.78**/78, Windows gleich, Updateprobe 1.0.41 → 1.0.78, Cache v120 (index.html); veröffentlicht 23.12.2026, nicht am Gerät):** Suchfeld-Sprachknopf „DE“ → Symbol „translate“ + „Sprache“ (DE/EN/RU/PL), Liste mit Haken an der aktiven (`native/native-input-language.js`, erstes Bild `tools/native/prerender-shell.mjs`, `native/design-layout.css`); Hell/Dunkel: Text = Ziel („Dunkles Design“ / „Helles Design“), Symbol = Ist-Zustand (Sonne bei Hell, Mond bei Dunkel; `index.html` `applyTheme`, `native/native-toolbar.js`); Tresor-Schloss: „Entsperren“ mit geschlossenem, „Sperren“ mit offenem Schloss (`index.html`, `native/native-vault.js`); Sortierrichtung im Explorer der Web-App (`#explorerOrder`, `assets/workspace.js`) zeigt die Richtung nach dem Tipp; Oberflächensprache DE·EN·RU·PL bleibt Auswahlgruppe, jetzt mit `aria-pressed`. Liste vorher → nachher, Grenzfälle und Klon-Teile: [docs/KNOPF-ZEIGT-ZIEL.md](docs/KNOPF-ZEIGT-ZIEL.md). Probe `test-knopf-ziel` 15 (in `test:native-web` und im CI-Job „Lesekern und Stapel prüfen“), Gegenprobe `gegenprobe-knopf-ziel` 9/9; bewusst nachgezogen: `test-input-language` (Code → „Sprache“ + Beschreibung), `test-first-paint`.

**Lesekern Fassung 2 (M 10.12.2026 von der Hauptsitzung; Version **1.0.77**/77, Windows gleich, Updateprobe 1.0.41 → 1.0.77, Cache v119 unverändert (keine PWA-Datei geändert); veröffentlicht 10.12.2026 (Android, Windows), nicht am Gerät; Ausgabe nur auf Klaus' Wort):** `native/lesekern/` byte-gleich nachgezogen aus Workflow-PDF-Pro main `83eb1f5` (`seite-putzen.js` FASSUNG 2, sha256 `f135a1aa…`; `paddle-leser.js` unverändert): Befund L der Familienakte – eine fast leere Seite (Schrift < 0,3 % der Fläche) wurde geputzt schwarz und las sich leer; die Schwarz-Grenze ist jetzt höchstens 215. Probe `test-lesekern` 15 (2 neu: fast leere Seite bleibt hell, liest sich), Gegenprobe-Fall „Fassung-2-Grenze weg“ gefangen (`gegenprobe-lesekern` 8). Kein WP-Basic-Klon in diesem Repo (nur `modules/reinigung.js` als gepinntes Modul) – nichts nachzuziehen. Die WPP-Notiz „Windows Genau ab Werk“ gilt hier nicht: Windows ist nicht isoliert (siehe 1.0.76), ab Werk bleibt überall Schnell.

**Lesekern „Seiten putzen“ und „Stapel prüfen“ (Klaus 09.12.2026 über die Leitsitzung M / Hauptsitzung Familienakte; Version **1.0.76**/76, Windows gleich, Updateprobe 1.0.41 → 1.0.76, Cache v119; PR #215, Merge `008a3d7`; **veröffentlicht 10.12.2026 Android + Windows + Marktplatz** (von der Hauptsitzung), Nachweis `docs/VEROEFFENTLICHUNG-1.0.76.md`, nicht erneut ausgeben; nächste 1.0.77; nicht am Gerät):** Lesekern byte-gleich aus Workflow-PDF-Pro `b21607e` unter `native/lesekern/` (Putzen + PaddleOCR + onnxruntime, +26,3 MB) mit Gradle-429-Schutz `tools/ci/gradle-mit-wiederholung.sh` (WPP #100), Pin `tools/native/lesekern-herkunft.json`, nur `node tools/native/lesekern-nachziehen.mjs --quelle ../Workflow-PDF-Pro`, `--pruefen` in `npm test`; nie von Hand ändern. **Sonderanschluss:** `native-ocr.js` bindet am ECHTEN Tesseract an (`WFPSeitePutzen.tesseractAnbinden(actual, …)`), nie `fensterAnbinden(window)` (träfe die eingefrorene Fassade, wirkungslos); Prüfkern `pruefer-anhang.js` liest weiter ungeputzt (Arbeitskraft „pruefen“), geputzt (PSM 3, Wortebene) liest nur `PBOCR.lesen` (Arbeitskraft „lesen“). Einstellungen › Texterkennung: Genau (PaddleOCR) / Schnell (Tesseract), ab Werk Genau nur unter Windows UND isolierter Seite (wie WPP #105) – heute überall Schnell: **Windows NICHT isoliert**, gemessen in der Windows-Abnahme: mit COOP/COEP startet das Bedeutungs-Modell nicht (transformers.js wählt die nicht mitgelieferte `ort-wasm-simd-threaded.wasm`); erst mit gepinnter Mehrfaden-Datei wieder einschalten. Dabei repariert: Windows-Abnahme war auf main zeitabhängig rot („test-only empty publisher list is read“), `installed.mjs` liest jetzt, bis die Testumleitung wirkt, Android Schnell. **Stapel prüfen** (`native/native-stapel.js`): Kern `erkennung.ts`/`lesbar.ts` byte-gleich aus der Familienakte (main `880a9dd` (#345, endgültiger Pin von M)), JS per `node tools/stapelkern-nachziehen.mjs` (TypeScript transpileModule, Quell- und Ergebnis-SHA in `assets/stapelkern/HERKUNFT.json`), pdf-lib `vendor/pdf-lib/` gepinnt. Ablauf: PDF → putzen → lesen → trennen (Trennblatt `FA-TRENNBLATT-1` = sicher, nie ändern) → Vorschläge (Ort/Titel/Datum/Absender/Termine) automatisch im Hintergrund, Seite für Seite (IndexedDB `pb_stapel_v1`, Abbrechen/Fortsetzen, ProHintergrund auf Android) → Meldung „n Briefe bereit zum Prüfen“ → Prüffenster (Scrollband, Spalt-Tipp = Schnitt, Seiten weglassen/Zurückholen, unsichere Wörter gelb → Ändern/Stimmt/✕) → erst nach „Stimmt“ Ablegen über `signBatch` als `Ort/JJJJ-MM-TT_Absender_Titel.pdf` (korrigierter Text in den Eintrag) und Termine über `PBKalender.termineEintragen`; lesbare Kopie ab Werk aus („nicht verschlüsselt“). Start per Tipp (Dateien hinzufügen › Stapel prüfen) oder wenn mehrseitige PDFs über signBatch hereinkommen; keine Daueraufsicht. Proben `test-lesekern` 13, `test-stapel` 28 (Masse 31 PDFs/124 Seiten), Gegenproben `gegenprobe-lesekern` 7/7, `gegenprobe-stapel` 8; CI-Job „Lesekern und Stapel prüfen“. Grenzen und Bedienung: [docs/LESEKERN-UND-STAPEL.md](docs/LESEKERN-UND-STAPEL.md).

**Mail-Aufbewahrung (Klaus 09.12.2026 über die Hauptsitzung Familienakte, Bausitzung I; PR #212, Merge `7120d36`; Version **1.0.75**/75, Windows gleich, Updateprobe 1.0.41 → 1.0.75, Cache v118; Fassung PR #213, Merge `dbc0cca`; **veröffentlicht 09.12.2026 Android + Windows + Marktplatz** (von der Hauptsitzung), Nachweis `docs/VEROEFFENTLICHUNG-1.0.75.md`, nicht erneut ausgeben; nächste 1.0.76; nicht am Gerät):** im Postfach gelöschte Mail → Kopie 7 Tage im Papierkorb von Private Brain (7/14/30, Explorer › Papierkorb: Wiederherstellen einzeln/alle, „Papierkorb leeren“ mit Rückfrage), danach endgültig samt Grabstein (`pb_mail_grabsteine_v1`, kommt beim Abruf nicht wieder). Abgelaufene Newsletter (List-Id/bulk/List-Unsubscribe/„Ist Werbung“; nie mit Anhang, Stern, „Ist wichtig“; Datum im Text + 1 Tag, sonst 14 Tage) → Papierkorb hier **und** beim Anbieter; Wiederherstellen holt dort zurück. **Stern = immer behalten**; Übergaben (r.akte, r.mailAbgelegt, Tresor-Marke „übernommen“ anderer Apps) setzen den Stern auch beim Anbieter; Tresor gesperrt → nichts gelöscht. Je Mail eine Kopie im Fach `Private Brain/Mail/<uuid>.fpt` (fpt1, für alle Apps lesbar; Papierkorb = `Papierkorb/`; Nachzug 40 je Lauf, nur PB Pro selbst). Aufräum-Sperre `Private Brain/aufraeumen-sperre.json`. Intent-Extra `fp_oeffnen` {art,datei,messageId,id,verweis} öffnet eine Mail. Kern `native/native-mail-aufbewahrung.js` (vor `native-mail-index.js` laden), Java `MailAufbewahrung.java` (Android + Windows). Verträge: [docs/MAIL-AUFBEWAHRUNG.md](docs/MAIL-AUFBEWAHRUNG.md). Proben `test-mail-aufbewahrung` 64 (Gegenprobe 48 gefangen), Windows-Engine 27. Klone: Private Akte 0.9.43 (Sitzung H, nachgezogen), Familienakte 2.28.110 (Sitzung K, mit Papierkorb-Ansicht und markeSetzen).

**Zurück im Postfach führt zur Akte (Klaus 07.12.2026, mit der HS Familienakte vereinbart; Version **1.0.74**/74, Windows gleich, Updateprobe 1.0.41 → 1.0.74, Cache v117; PR #210, Merge `b4cae96`; **veröffentlicht 07.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.74.md`, nicht erneut ausgeben; nächste 1.0.75; nicht am Gerät):** schmal auf der Ordner-Ebene (oberste Ebene) schickt „‹“ – und Androids Zurück über `PBMailEbenen.zurueck` – im Rahmen einer Akte, die sich mit `akte-hallo` gemeldet hat (`PBAkte.imRahmen()`, `window.parent !== window`), `window.parent.postMessage({ typ: "akte-zurueck" }, location.origin)` statt zur Suche von Private Brain (`akteZurueck` in `assets/live-mail.js`, Block „Ebenen“). Format nicht abändern: die Familienakte hört ab 2.28.106 in `app/postfach.tsx` darauf. Allein (kein Rahmen / keine Akte) wie bisher. Probe `test-mail-ebenen` 49 (6 neu: gestellter Rahmen mit/ohne Akte), Gegenprobe 3 neue Fälle gefangen. Danach: Familienakte (`tools/pbmail-nachziehen.mjs`) und Private Akte (`tools/klon-nachziehen.mjs`) ziehen nach.

**Kalender-Rahmen auf Familienakte 2.28.104 (Klaus 07.12.2026: „PR #207 zusammenführen … Private Brain Pro danach auch ausgeben“; Version **1.0.73**/73, Windows gleich, Updateprobe 1.0.41 → 1.0.73, Cache v116; PR #207; **veröffentlicht 07.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.73.md`, nicht erneut ausgeben; nächste 1.0.74):** `assets/kalender-rahmen/` neu gebaut aus Familienakte f346b19 – Kalender holen nimmt das Ende mit („bis“-Tag, Ende-Uhrzeit; Nachtrag für schon Geholtes), Tagesliste so hoch wie ihr Inhalt, Termin-Fenster am Handy flach. **Bauhinweis:** `tools/kalender-rahmen-bauen.mjs` nur aus einem Arbeitsbaum der Familienakte OHNE eigenes `node_modules` (sonst zwei React-Kopien, Seite leer). Probe `test-kalender` 47. Am Gerät ungeprüft.

**Postfach im Handyformat wie Telekom Mail (Klaus 07.12.2026, Brief Familienakte `BRIEF_SITZUNG_2026-12-08_EINGANG-UEBERNOMMEN-FEHLER.md` Teil 7, Punkte 21–26; Version **1.0.72**/72, Windows gleich, Updateprobe 1.0.41 → 1.0.72, Cache v115; **veröffentlicht 07.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.72.md`, nicht erneut auslösen; nächste 1.0.73; nicht am Gerät):** nur in der App (`native`), Block „Ebenen“ in `assets/live-mail.js` + `native/mail-ebenen.css` (zuletzt geladen). **Schmal** (`max-width:900px` oder hochkant; `#mailWorkspace.pb-mail-schmal`, `.live-mail[data-ebene]` = ordner · liste · mail · schreiben): drei Ebenen, je allein im Fenster (Sichtbarkeit folgt sofort `data-view`, der Kopf zieht per rAF nach); **Vollbild** im Mail-Reiter (`html.pb-mail-vollbild` blendet `header.top` und `.native-toolbar-row` aus); oben EIN Kopf `[data-mail-ebenen-kopf]` mit EINEM Zurück `[data-mail-zurueck]` immer an derselben Stelle (Mail → Liste → Ordner → aus dem Postfach; Androids Zurück über `PBMailEbenen.zurueck` in `native-navigation.js`); Liste: „Posteingang · 42“ + Abrufen; Mail: „3 von 42“, Weiterleiten, „⋯“ (die Knopfzeile der Mail als Liste unter dem Kopf, unsichtbare Decke schließt); Schreiben: ✕, Senden, „⋯“, Büroklammer am Betreff, Mikrofon am Text, Text füllt den Rest; runder Knopf `[data-mail-fab]` unten rechts (über ✦): Neue Mail bzw. Antworten. Kontozeile (Konto, Abrufen, Weitere Aktionen) nur auf der Ordner-Ebene; die Ortszeile „Konto · Ordner“ fällt schmal weg (`data-mail-ort`). Die Kopf-Knöpfe **drücken die vorhandenen Knöpfe** (gesperrt gespiegelt) – kein zweiter Weg. **Breit:** geteilte Ansicht bleibt; Ordnerspalte auf Symbole einklappbar (Pfeil unten in der Spalte, Zusammenschieben < 96 px, gemerkt `pb_mail_ordner_klein_v1`, `data-ordner-klein`), auch in „übereinander“ (Leiste nur Symbole); „übereinander“: Liste rund drei Mails hoch, Suche und Knöpfe in einer Zeile. **Meldungen** flach (höchstens 2 Zeilen), Tipp schließt (`data-mail-zu`), neuer Satz steht wieder da. `pb-arrange.*` (byte-gleich V3) unverändert. Probe `test-mail-ebenen` 43 (in `test:native-web`, `BILDER=1` legt die Vorschau-Bilder an), Gegenprobe `gegenprobe-mail-ebenen.mjs`; bewusst nachgezogen (schmal jetzt Ebenen statt Ordnerleiste/Zurück in der Mail/Kopfleiste): `test-mail-device`, `test-adaptive`, `test-panes`, `test-compact-network`, `test-mail-index`. Vorschau `docs/vorschau/mail-handyformat-1.0.72/vorschau.html`. Nicht übernommen: Drucken, Wischen zwischen Mails. **Offen:** Klone pb-mail in Familienakte (`tools/pbmail-nachziehen.mjs`) und Private Akte (`tools/klon-nachziehen.mjs`) nachziehen; Zurück auf der Ordner-Ebene im Rahmen einer Akte: erledigt mit 1.0.74 (oben).

**Arbeitstisch: Dateien bearbeiten und in die Akte geben (Klaus 04.12.2026, Nebensitzung N2, Brief `BRIEF_SITZUNG_2026-12-04_ARBEITSTISCH-DATEIEN-IN-DIE-AKTE.md`; Version **1.0.71**/71, Windows gleich, Updateprobe 1.0.41 → 1.0.71, Cache v114; **veröffentlicht 07.12.2026 Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.71.md`, nicht erneut auslösen; nächste 1.0.72; Abschluss `BRIEF_ABSCHLUSS_2026-12-07_KALENDER-ARBEITSTISCH.md`; nicht am Gerät):** Dateien (Explorer): **eine Zeile je Datei wie in der Privaten Akte** (Art-Kästchen, Name fett, grau „Bereich · Datum · Name“, rechts Auge · Stift · In die Akte · Mülleimer; 40 px statt 144–192 px) – `assets/arbeitstisch.js`/`.css`; was früher in der Zeile stand (Prüfstand, Herkunft, Kategorie, Bildbeschreibung), steht unter dem Stift (die Mitte bleibt das erste DIV der Zeile, andere Module hängen sich dort an). Stift: Titel, Bereich, Datum, Absender, Notiz, Erledigt. Mülleimer: Papierkorb von Private Brain (Ansicht „Papierkorb (n)“, Wiederherstellen), bei Mails ein **eigener Klick „Auch beim Anbieter löschen“** mit Rückfrage. **Name und Ziel folgen der Akte** (`assets/akte.js`): im Rahmen meldet sich die Akte mit `akte-hallo` (Name, Bereiche, Orte) → Knöpfe heißen „An Private Akte“, Übergabe per `akte-ablegen`/`akte-abgelegt` (nur gleiche Adresse); allein Familienakte über den Pro-Tresor, „Private Akte“ allein sagt, dass das Fach `Eingang-Private-Akte` im Tresor-Paket fehlt. Mail: Fenster „An <Akte>“ (`assets/akte-mail.js`) – Anhänge einzeln mit Haken (Logos/Einladungen aus), „Mail selbst als Unterlage“, Herkunft mit Rückweg `#pb-mail=…` (fehlt die Mail: „Kopie in Private Brain öffnen“), nichts doppelt (SHA-256, `pb_akte_gegeben_v1`). Nach der Übergabe **nur markiert** („in der … · Bereich“, Ansicht „An die Akte gegeben“). **Freigaben:** `freigabeInGebrauch` kennt die Orte der Akte (`FremdeOrte.java`, `ProVault.orteMelden`, fest `private-akte-pro-tresor`). Proben `test-arbeitstisch` 42 (in `test:native-web`), `gegenprobe-arbeitstisch` 18 Fälle (16 im vollen Lauf mit Namen gefangen, 2 danach einzeln), `test-ein-arbeitsplatz` 11 (JVM `FremdeOrteTest`, Gegenprobe 4/4); bewusst nachgezogen: `test-categories`, `test-explorer-kinds`, `test-check`, `test-originals`, `test-caption-model`, `test-adaptive`, `e2e-workspace`, `e2e-sortierkern`. **Offen (andere Sitzungen):** Private Akte und Familienakte nehmen `akte-bereit/-hallo/-ablegen` an und ziehen den Klon nach; Fach `Eingang-Private-Akte` (Workflow PDF Pro); Familienakte liest `titel`/`datum`/`herkunft` der Begleitdatei. Keine Sammelaktionen für Dateien. [Details](docs/ARBEITSTISCH.md).

**Kalender in Private Brain Pro (Klaus 04.12.2026 über die Hauptsitzung: „der Kalender komplett, so wie er … mit Privatakte und Familienakte fertig ist, in Private Brain hineingezogen … funktionsfähig integriert“, Kalender in allen Apps „immer gleich, gepinnt“; Version **1.0.69**/69, Windows gleich, Updateprobe 1.0.41 → 1.0.69, Cache v112; nicht am Gerät):** Kern **byte-gleich aus der Familienakte** `lib/` (kalender, kalender-ansicht, kalender-eingabe, kalender-doppelte, family-privacy + **Auszug** aus family-memory.ts als `kalender-text.ts`: erinnerungAusText/tagebuchAusText/erinnerungsTitel – benannte Abweichung, ganze Datei zöge 1,5 MB Sortier-Kern nach) unter `assets/kalenderkern/` (TS + erzeugtes JS, Pin `HERKUNFT.json` @ `61a3e85` = FA 2.28.99/#299), nur über `node tools/kalender-nachziehen.mjs [--quelle ../Meine-Familienakte]`, `--pruefen` in `npm test`; nie von Hand ändern. Anschluss `assets/kalender.js`/`.css` (Vanilla): eigene Seite `#panel-kalender` (`data-pb-seite`, `workspace.js` nimmt solche Seiten in die Navigation), Knopf links neben dem Zahnrad (App; Symbol `kalender` in `native-toolbar.js`, unter 360 px im ☰-Menü, die sieben Hauptwege unverändert), in der PWA in der Werkzeugzeile. Ansichten Tag…Jahr, Balken „von – bis“, 20 Farben, **ein Eingabefenster** (Glocke/Buch/Blatt, Chips schalten nur die Art, `speicherPlan` des Kerns, Mikrofon `PBDiktat`), Tagebuch mit Stimmung in Worten, Notiz mit „Erinnern lassen“, Bearbeiten, Papierkorb, Doppelte zusammenführen, Glocke (nur bei offener App), „In den Gerätekalender“ (.ics mit VALARM über `ProFiles.open`, Browser Teilen/Speichern). Speicher `localStorage` `pb_kalender_v1` (Form der FA: task/memory); **Backup des Tresors** nimmt ihn mit (`art: "kalender"`, Einlesen ergänzt nur, Änderung zählt fürs Auto-Backup). Proben `tools/test-kalender.mjs` 42 (in `npm test`), `tools/gegenprobe-kalender.mjs` 12/12 rot; App-Leiste gegen gebautes www/ grün (gp-kopfleiste, compact-network, compact-controls, folders-layout, first-paint, filme, adaptive). Bau hier: Node 24 + `NODE_USE_ENV_PROXY=1` + `PB_FILM_SOURCE=<Klon Family-Projekt.de-Video>`. **Grenzen:** keine Erinnerung bei geschlossener App ohne .ics, kein Google/Microsoft-Abgleich, kein gemeinsamer Kalender mit FA/PA. [Details](docs/KALENDER.md).
**Kalender genau wie in der Familienakte (Klaus 04.12.2026 nach dem Tablet-Blick auf 1.0.69: „Du hast nicht ganz alles richtig rüber kopiert … Notizen, Tagebuch, App-Glocke und das Ganze sieht völlig anders aus“; Nebensitzung N1; Version **1.0.70**/70 vorläufig, Windows gleich, Updateprobe 1.0.41 → 1.0.70, Cache v113; ausgegeben mit 1.0.71, nicht am Gerät):** Der eigene Nachbau (1.0.69: `assets/kalender.js` mit Raster/Fenster, `assets/kalenderkern/`) ist **heraus**. `#panel-kalender` zeigt jetzt die **unveränderten React-Ansichten der Familienakte** im Rahmen (Muster Private Akte): Seite „Fristen und Aufgaben“ (ReminderCenter: Mein Kalender mit Notizen · Tagebuch · App-Glocke, Zähler, Anlegen, offene/erledigte Punkte, Papierkorb, Kalender verbinden), das eine Eingabefenster (Mikrofon, Kamera, Haken; **Stimmungs-Gesichter wie Familienakte – im Kalender benannte Ausnahme von „keine Emojis“**), App-Glocke in eigenem unsichtbaren Rahmen. Gestell `kalender-rahmen/` (seite.tsx …), Bau **nur** `node tools/kalender-rahmen-bauen.mjs --quelle ../Meine-Familienakte` → `assets/kalender-rahmen/` mit Pin `HERKUNFT.json` @ `0380ecf` (FA 2.28.101), `--pruefen` in `npm test` (SHA von Bündel und Gestell, kein Neubau); nie von Hand ändern. Benannte Abweichungen im Bau: ReminderCenter als Auszug aus `health-portal.tsx` über den TypeScript-Syntaxbaum (sonst 2,4 MB), `lib/demo-workspace.ts` → `arbeitsbereich.ts` (**eigener Speichername „PrivatBrainPro:…“**, sonst teilt die PWA auf github.io den Tresor mit Familienakte/Privater Akte). Anschluss `assets/kalender.js` (dünn: Knopf, Rahmen, Glocke, `PBKalender` jetzt **async**), Brücke `assets/kalender-bruecke.js` (Android: nur Plugin `FamilienakteKalender` – byte-gleich aus der FA bis auf die Paketzeile, `tools/native/geraetekalender-nachziehen.mjs`, angemeldet nur bei `getClass() == MainActivity.class`, Manifest READ/WRITE_CALENDAR; Windows: Google/Microsoft benannt weggelassen; Mikrofon über neues `PBDiktat.sitzung`). Backup: `art: "kalender"` v2 über `akteFuerAbgleich`/`akteNachAbgleichSchreiben`, v1 wird weiter gelesen, `pb_kalender_v1` einmal übernommen. Proben `test-kalender` 47, `test-kalender-app` 20 (jetzt in `test:native-web`), `gegenprobe-kalender` 13/13; Nachbarn grün (sicherung 37, speech 28, android-diktat 28, design-26 71, compact-controls 68, gp-kopfleiste 41, first-paint 50, folders-layout 71, help 112, compact-network 38, filme 12, adaptive 439). **Für Klaus (PWA, Google/Microsoft):** Rückkehr-Adresse `https://lausiklauskn-png.github.io/Privat-Brain-Pro/assets/kalender-rahmen/` eintragen. Neue devDependencies nur für den Bau (esbuild, react, tailwind, typescript …). **Ungeprüft:** Gradle, Windows-Bau, Gerät. [Details](docs/KALENDER.md).

**(Überholt durch 1.0.70, siehe oben – Nachbau entfernt.) Kalender in Private Brain Pro (Klaus 04.12.2026 über die Hauptsitzung: „der Kalender komplett, so wie er … mit Privatakte und Familienakte fertig ist, in Private Brain hineingezogen … funktionsfähig integriert“, Kalender in allen Apps „immer gleich, gepinnt“; Version **1.0.69**/69, Windows gleich, Updateprobe 1.0.41 → 1.0.69, Cache v112; nicht am Gerät):** Kern **byte-gleich aus der Familienakte** `lib/` (kalender, kalender-ansicht, kalender-eingabe, kalender-doppelte, family-privacy + **Auszug** aus family-memory.ts als `kalender-text.ts`: erinnerungAusText/tagebuchAusText/erinnerungsTitel – benannte Abweichung, ganze Datei zöge 1,5 MB Sortier-Kern nach) unter `assets/kalenderkern/` (TS + erzeugtes JS, Pin `HERKUNFT.json` @ `61a3e85` = FA 2.28.99/#299), nur über `node tools/kalender-nachziehen.mjs [--quelle ../Meine-Familienakte]`, `--pruefen` in `npm test`; nie von Hand ändern. Anschluss `assets/kalender.js`/`.css` (Vanilla): eigene Seite `#panel-kalender` (`data-pb-seite`, `workspace.js` nimmt solche Seiten in die Navigation), Knopf links neben dem Zahnrad (App; Symbol `kalender` in `native-toolbar.js`, unter 360 px im ☰-Menü, die sieben Hauptwege unverändert), in der PWA in der Werkzeugzeile. Ansichten Tag…Jahr, Balken „von – bis“, 20 Farben, **ein Eingabefenster** (Glocke/Buch/Blatt, Chips schalten nur die Art, `speicherPlan` des Kerns, Mikrofon `PBDiktat`), Tagebuch mit Stimmung in Worten, Notiz mit „Erinnern lassen“, Bearbeiten, Papierkorb, Doppelte zusammenführen, Glocke (nur bei offener App), „In den Gerätekalender“ (.ics mit VALARM über `ProFiles.open`, Browser Teilen/Speichern). Speicher `localStorage` `pb_kalender_v1` (Form der FA: task/memory); **Backup des Tresors** nimmt ihn mit (`art: "kalender"`, Einlesen ergänzt nur, Änderung zählt fürs Auto-Backup). Proben `tools/test-kalender.mjs` 42 (in `npm test`), `tools/gegenprobe-kalender.mjs` 12/12 rot; App-Leiste gegen gebautes www/ grün (gp-kopfleiste, compact-network, compact-controls, folders-layout, first-paint, filme, adaptive). Bau hier: Node 24 + `NODE_USE_ENV_PROXY=1` + `PB_FILM_SOURCE=<Klon Family-Projekt.de-Video>`. **Grenzen:** keine Erinnerung bei geschlossener App ohne .ics, kein Google/Microsoft-Abgleich, kein gemeinsamer Kalender mit FA/PA. [Details](docs/KALENDER.md).

**Fassung 1.0.68 (Code 68) – veröffentlicht 04.12.2026 Android und Windows, Nachweis `docs/VEROEFFENTLICHUNG-1.0.68.md`, nicht erneut ausgeben; nächste 1.0.69.** **Doppelte Mails nach „Backup einlesen“ (Klaus 03.12.2026, im Postfach der Privaten Akte gefunden; Version nicht erhöht, nicht veröffentlicht, nicht am Gerät):**
Ursache: `mergeData` (`native/native-vault.js`) verglich beim Einlesen nur die interne Kennung (`hash`); dieselbe Mail unter anderer Kennung (früher ohne Mail-Kennung
abgelegt, anderer Text beim Ablegen) kam doppelt, und die Karte „Mails, die doppelt sein könnten“ griff nur bei Mails **ohne** Mail-Kennung. Jetzt: (1) Einlesen legt eine Mail
nicht neu an, wenn dieselbe schon da ist (gleiche `mailMessageId`, ohne Kennung gleicher Absender/Betreff ±2 min); fehlende Orte kommen zum vorhandenen. (2) Abruf
(`create` in `native/native-mail-index.js`) ordnet eine Mail mit bekannter Kennung dem vorhandenen Eintrag zu, auch bei anderem `hash`. (3) Aufräumen: die Karte zeigt auch
Mails mit gleicher Kennung, Knopf „Alle gleichen zusammenlegen (n)“ mit Rückfrage (`data-mail-merge-all`), behalten wird der ältere mit allen Orten; beim Anbieter ändert sich nichts.
Probe `test-vault` 37 (3 neu; Gegenprobe ohne Änderung rot), grün: `test-mail-index` 126, `test-mail-alle-konten` 37, `test-sicherung` 30, `test-mail-device` 145, `e2e-live-mail` 40, `drift-guard` 23.
Postfach der Familienakte (`public/apps/pb-mail`, Pin `40ec8b0`) hat kein `native-vault.js`; Abruf und Karte kommen dort erst mit einem Nachzug. Klon in der Privaten Akte nachziehen.
**Ein Arbeitsplatz, zwei Fragen (Klaus 03.12.2026, Entscheidung für alle Pro-Apps):** Der Nutzer wählt nur den **Speicher**, nie einen Ordner: „Wo arbeitest du auf diesem Gerät?“ → die App legt `Family_Projekt_de/` (Pro-Tresor) an, darin je App ihren eigenen Unterordner (hier `Private Brain/` = Ablage) und die Fächer; „Wohin sicherst du?“ → fester Backup-Ordner je App auf einem **anderen Datenträger**. Jede App sichert und liest nur ihr eigenes Backup; von Gerät zu Gerät über das Backup (ergänzt nur). „Getrennt“ heißt eigener Unterordner, nicht eigener Ort – keine Sitzung erzählt mehr „Arbeitsordner außerhalb des Tresors“. Doppelungen: hier am Inhalt (SHA-256) erkannt; Einträge ohne feste Kennung (Kalender der Privaten Akte) brauchen eine. Dazu PR #194: abgewiesener Tresor-Ordner nimmt der Ablage nicht mehr die Android-Freigabe (`freigabeInGebrauch`), Hilfe-Blase lesbar, Pro-Apps-Kasten schlank, Backup-Erklärungen hinter ⓘ. Offen: „Ablage in den Tresor umziehen“, Backup nur mit Speicherwahl, Mail-Anhänge beim Einlesen. [Plan](docs/PLAN_2026-12-03_EIN-ARBEITSPLATZ-ZWEI-FRAGEN.md).

**Warteregel (Klaus 04.12.2026):** Nicht warten auf etwas, das nicht läuft oder auf Klaus' Wort wartet (z. B. eine nicht gestartete Windows-Ausgabe, PRs vor der Ausgabe) – gleich weitermachen und es nennen. Warten nur auf Laufendes (CI, arbeitende Sitzung): 10 Minuten, höchstens 3 Mal. Steht auch in `docs/KETTE_2026-12-03_EIN-ARBEITSPLATZ.md` Punkt 9.

**Ein Arbeitsplatz, Welle B (Sitzungskette Klaus 03.12.2026, 04.12.; Version nicht erhöht, nicht veröffentlicht, nicht am Gerät):** Plan-Schritte 2–4 gebaut. (2) Ablage außerhalb des Tresors = **ruhiger Hinweis** (grau, `role=status`, kein „Beheben“, Erklärung hinter ⓘ) mit „Ablage in den Tresor umziehen“ (`native-tresor-hilfe.js` `umziehen`, `ProVault.ablageUmziehen`, `AblageUmzug.java`: kopieren nach `<Tresor>/Private Brain/`, jede Datei SHA-256, Kopf zuletzt, nie überschreiben, dann `Vault.umstellen`; alter Ordner und seine Freigabe bleiben). (3) Backup/Auto-Backup: „Speicher … wählen“, die App legt `Private-Brain-Pro-Backup/` an (`SicherungsOrt.java`, Android `_wurzel`, Windows `DesktopSicherung`); Wahl aus 1.0.67 mit Sicherungen darin bleibt; Arbeitsplatz abgewiesen (`SICHERUNG_IM_TRESOR`), gleicher Datenträger → Hinweis. (4) „Backup einlesen“ legt Mail-Anhänge zurück (`ProVault.anhangZurueck*`, `Vault.attachmentRestore*`, Kennung SHA-256 bzw. Mail+Teil; Sicherungen tragen jetzt Mail, Teil, Absender, Betreff). **Zweite ungeprüfte Freigabe-Rückgabe behoben:** `ModellAblagePlugin.wahlFertig` (Vorlage Mein-Mixarium, benannte Abweichung) gab die alte Freigabe ungeprüft zurück, auch bei abgewiesener Wahl; jetzt erst prüfen, dann umstellen, Rückgabe nur ungebraucht. **Regel:** jede `releasePersistableUriPermission` fragt vorher `freigabeInGebrauch` – Wächter `tools/native/test-ein-arbeitsplatz.mjs` (8, JVM `AblageUmzugTest` + `SicherungsOrtTest`, Gegenprobe 3/3 rot). Dazu `test-tresor-hilfe` 23, `test-sicherung` 37. PWA: Tresor, Ablage und Backup gibt es nur in der App (ohne Capacitor laufen diese Skripte nicht) – nichts nachzuziehen; Cache v111 wegen `workspace.css`. Bedarf an Quellen (nicht geändert): Tresor-Paket `Hauptordner.suchen`/Vorschlagsname, Modellablage-Vorlage ohne Freigabe-Prüfung. **Ungeprüft:** Gradle, Windows-Engine (Abhängigkeiten hier nicht ladbar), Gerät, `test-design-26`/`test-help` (Web-Bau bricht hier an der OCR ab).

**Erste Schritte, Backup an einen gewählten Ordner, Auto-Backup (Klaus 03.12.2026: „Baue diesen genauso nach“ wie Familienakte/Private Akte; Version **1.0.67**/67, Windows gleich, Updateprobe 1.0.41 → 1.0.67; **veröffentlicht 03.12. Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.67.md`, nicht erneut auslösen; nächste 1.0.68; nicht am Gerät):** Leiste „Erste Schritte“ unter der Suche (Tresor · Backup · Spracherkennung · KI-Schlüssel · Auto-Backup; rot/grün/grau, gelb = Auto-Backup-Laufwerk steckt nicht), Einstellungen › Tresor & Ablage › „Backup des Tresors“ (Backup-Ordner, „Backup jetzt“, „Backup einlesen“, Notfallblatt), Auto-Backup an einen zweiten Ort (höchstens 1×/Tag bei Änderung, dort 1 behalten, nicht erreichbar → still überspringen). Kern **byte-gleich aus der Familienakte** `lib/sicherung-krypto.ts`, `zweiter-ort.ts`, `einrichten.ts` unter `assets/sicherungskern/` (TS + erzeugtes JS, Pin `HERKUNFT.json`, nur `node tools/sicherungskern-nachziehen.mjs [--quelle ../Meine-Familienakte]`, `--pruefen` in `npm test`; nie von Hand ändern). Anschluss `native/native-sicherung.js`; Ordner über `SicherungsZiel.java` (nur eigene Namen `PrivateBrainPro_Vollsicherung_…`, nie überschreiben, Löschen nur mit Name + Kennungsdatei + Kennung) – Android `ProSicherungPlugin` (dauerhafte Freigabe, nie zurückgegeben), Windows `DesktopSicherung`. Entscheidungen: Notfallschlüssel statt Shamir, ein Sicherungs-Passwort je Einrichtung, Kopf-Format unverändert. Proben `test-sicherung` 30 (Gegenproben 4/4 rot), `SicherungsZielTest` 2. **Ungeprüft:** Gerät, USB-SSD, Gradle/Windows-Bau nur CI; Einlesen legt Mail-Anhänge nicht zurück. [Details](docs/BACKUP-UND-ERSTE-SCHRITTE.md).

**1.0.66 (Klaus 02.12.2026: „Private Brain 66 ausgeben“; Version **1.0.66**/66, Windows gleich, Updateprobe 1.0.41 → 1.0.66, Cache v109):** bringt #186 in die App (Spracheingabe „Android“ ohne Fenster, ein Mikrofon oben beim Mail-Schreiben, Wahl über den Co-Piloten; Whisper mit Zeitgrenze; Bedeutungsmodell Mittel/Groß aus der Ablage). **Windows (Klaus 02.12.):** die Windows-Spracheingabe bleibt drin, ab Werk, und ist neben „Auf dem Gerät“ wählbar – nicht herausnehmen. **Veröffentlicht 02.12. Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.66.md`, nicht erneut auslösen; nächste 1.0.67.

**Spracheingabe „Android“ ohne Fenster und ein Mikrofon beim Mail-Schreiben (Klaus 02.12.2026, Muster Familienbüro 0.1.7, Brief `Familienbuero-Pro/docs/BRIEF_SPRACHEINGABE_PRIVATE-BRAIN_2026-12-02.md`; Version nicht erhöht, nicht veröffentlicht, nicht am Gerät):** Plugin `AndroidDiktat` (SpeechRecognizer ohne Fenster, hört bis zum zweiten Tipp, Pausen erlaubt, nimmt den Erkennungsdienst des Geräts, z. B. Samsung) und `android-diktat.ts` **byte-gleich aus dem Familienbüro** (Pin `tools/native/diktat-herkunft.json`, Quellen unter `native/diktat/`, daraus `AndroidDiktatPlugin.java` mit Paket dieser App und `native/pb-android-diktat.js`; nur über `node tools/native/diktat-nachziehen.mjs --quelle ../Familienbuero-Pro [--commit …]`, `--pruefen` in `npm test`; nie von Hand ändern). Angemeldet in `MainActivity` neben ProSpeech (Familienakte und Private Akte erben es mit), Manifest: Abfrage `android.speech.RecognitionService`. Weiche in `native-speech.js`: Wahl `pb_sprache_v1.weg` = `system` (Fenster) · `android` · `geraet` (Whisper); **ab Werk in der App „Android“**, solange nichts gemerkt ist; ohne Plugin (Browser, Windows) fällt `android` still auf das Fenster. Mikrofon: die eigene Wahl (`native-microphone.js`, `pb_microphone_v1`) geht weiter – dasselbe Gerät (Art, Name) wird in der Liste des Plugins gesucht; ein gewähltes, nicht verbundenes wird gemeldet. `mikrofon.ts` des Familienbüros ist **nicht** übernommen (benannte Abweichung: hier gibt es schon eine Mikrofon-Wahl). Einstellungen › Spracherkennung: Chips Google · Android · Auf dem Gerät, Testfeld mit Knopf Android (bis „Fertig“). Mail › Verfassen: **ein** Mikrofon in der Leiste des Schreibbereichs (`PBDiktat.knopf`, schreibt an die Cursorstelle des Mailtextes; das Feld selbst trägt keins mehr). ✦-Fenster und Kasten „KI-Schlüssel“: „Spracherkennung und Mikrofon ›“ führt zur Wahl. Probe `test-android-diktat` 28 (Plugin gestellt; Gegenprobe `GEGEN=1` Weiche aus → 7 ROT), dazu grün `test-speech` 28, `test-spracherkennung` 33, `test-microphone` 30, `test-mail-device` 145, `test-claude` 36, `e2e-claude` 75, `e2e-live-mail` 40, `test-compact-controls` 68, `test-modellablage-paket` 14. **Ungeprüft:** Gradle (nur CI), Gerät. Familienbüro-PR #41 (Fassung 0.1.7) ist noch offen – der Pin zeigt auf dessen Stand `5df95d1`; nach dem Zusammenführen dort neu nachziehen (Inhalt gleich). Danach: Klon in der Privaten Akte nachziehen, ihre Hülle (`sprache.js`) bekommt dieselbe Weiche.

**Spracheingabe: Whisper mit Zeitgrenze (Klaus 02.12.2026, Gerätetest der Privaten Akte: „Modell erkennt … 485 s“, Mikrofon danach tot; nicht veröffentlicht):** `erkennen()` in `native/native-spracherkennung.js` löst sich nach 2 min „Modell erkennt“ vom Kern (späte Antworten zählen nicht, Grenze für Proben `pb_sr_grenze_ms`), die Anzeige geht weg, `native-speech.js` meldet „Auf dem Gerät dauert es zu lange …“ und lässt das System zuhören; das Mikrofon ist wieder frei. Laden hat keine Grenze. Derselbe Code liegt im Klon der Privaten Akte. Probe `test-spracherkennung` 33 (5 neu, Gegenprobe `GEGEN=1` 3 ROT), `test-speech` 28, `test-claude` 36.

**„An Familienakte senden“ für markierte Mails (Klaus 01.12.2026; Version **1.0.65**/65, Windows gleich, Updateprobe 1.0.41 → 1.0.65, Cache v108; **veröffentlicht 02.12. Android + Windows + Marktplatz**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.65.md`, nicht erneut auslösen; nächste 1.0.66; nicht am Gerät):** Mail › Mails markieren › „Weitere Aktionen“ › „An Familienakte senden“ (`sendFamilienakte` in `assets/live-mail.js`, Eintrag `data-mail-familienakte-send`, DE/EN/RU/PL) – derselbe Weg wie der Knopf in der Auswahl-Leiste (jede Mail ganz als `.eml` mit Anhängen und Vorsortierung über den Pro-Tresor, höchstens 20). Der Eintrag ist immer da und sagt, was fehlt: nichts markiert → „Erst Mails in der Liste markieren …“, kein Pro-Tresor verbunden → wo man ihn verbindet. **Dabei gefunden und behoben:** in „Alle Postfächer“ tat „An Familienakte“ ohne Meldung nichts – die Auswahl merkt dort Konto + Ordner + uid (`keyOf`), der Weg suchte nach der uid und nahm Konto/Ordner der Ansicht statt der Mail (`famChosen`, `famRef`, `famKey`). Proben `test-mail-alle-konten` 37 (7 neu; Tresor gestellt), `test-mail-device` 145 (4 neu); Gegenproben an der gebauten Kopie 5 von 5 rot mit dem Namen ihrer Zusicherung (die erste Fassung fing eine nicht: „nicht übergebene Mail bleibt markiert“ hatte keinen Wächter, ergänzt). Nachbarn grün: `test-compact-controls` 68, `test-mail-accounts` 22, `test-mail-index` 126, `test-folders-layout` 71, `e2e-live-mail` 40, `test-claude` 36, `test-pro-verbund`. Benannte Grenzen: die ganze `test:native-web`-Kette und Gradle nur in der CI (im Behälter bricht der Web-Bau am Film ab; Proben gegen `www/` mit nachgezogenen Schritten, Node 24 für die OCR-Beschaffung) · der Update-Rückfall aus #183 (`serverJetzt`) kommt mit dieser Version in die App.

**Bedeutungsmodell Mittel/Groß in der gemeinsamen Ablage (Klaus 02.12.2026, Brief Familienakte „Bedeutungsmodell in der gemeinsamen Ablage“; Version nicht erhöht, nicht veröffentlicht, nicht am Gerät):** ProMeaning sieht vor dem Laden in `KI-Modelle/Bedeutungsmodelle/Xenova/multilingual-e5-<base|large>/` nach (Größe und SHA-256 aller Modelldateien aus `meaning-models.json`; neue Klasse `GeteilteStufe`, ohne Android, Lesezugang über `ModellAblageZugang.quelle` → `ModellAblagePlugin.groesse/sha256/oeffne`, benannte Abweichung). Liegt die Stufe dort, lädt „Modell laden“ nur die Bibliothek nach `files/meaning-lib` (rund 20 MB), `getState` meldet `ort: "ablage"`, MainActivity liefert die Modelldateien aus dem Ordner. Falscher Fingerabdruck → `ablage: "falsch"`, nicht benutzt, nicht gelöscht. `ProMeaning.nurAblage` = Umzug (Seite kopiert mit dem Sprach-Kern, dann prüft die App, übernimmt die Bibliothek, räumt den App-Speicher). Einstellungen: Zeile mit dem Ort, Knopf „In die gemeinsame Ablage legen“, Mülleimer fragt nach den anderen Apps (`PBSpracherkennung.ablage`); „Ablage wählen“ zieht Mittel/Groß mit um. **Lücke geschlossen:** e5-small nur in der Ablage ließ Modul 03 ohne Bibliothek (seit 1.0.62); jetzt lädt ProSemantic dann nur die Bibliothek, und das Entfernen nach dem Umzug behält sie. Sprach-Kern @ `a351a4d` (Kern 0.38.0, Mein-Rezeptbuch #570, noch Zweig). Proben `tools/native/test-geteilte-stufe.mjs` 16 (in `npm test`; Gegenproben SHA-Prüfung weg / Datei ohne Prüfen / Bibliothek ohne Prüfsumme → je rot), `test-modellablage-paket` 14 (Wächter auf den Ablage-Zweig bewusst nachgezogen, einer neu). **Ungeprüft:** Gradle, Gerät, `test-meaning`/`test-spracherkennung` (brauchen `www/`, im Behälter nicht gebaut). Familienakte und Private Akte übernehmen das Paket beim nächsten Nachziehen.

**1.0.64 veröffentlicht 01.12.2026 Android + Windows** (beide auch am Release `v1.0.64`, Quelle 5a65152; Nachweis `docs/VEROEFFENTLICHUNG-1.0.64.md`, nicht erneut auslösen; nächste 1.0.65).

**Update aus der App repariert (Klaus 01.12.2026, Tablet 1.0.63: „Update ließ sich nicht laden“; nach 1.0.64, Version nicht erhöht):** seit 1.0.63 steht der öffentliche Schlüssel im Manifest (#179), die App fragt also family-projekt.de – der Schritt „Update-Server“ in `android-release.yml` lief aber nur bei `stable`, veröffentlicht wird über `public`; auf dem Server lag keine Liste. Jetzt: (1) der Schritt läuft bei `public` und `stable`; (2) `.github/workflows/update-feed.yml` (von Hand, von main, Eingabe `fassung`) legt die Liste für eine **schon veröffentlichte** Fassung nach (für 1.0.64 gelaufen: Lauf 46734371342, Liste liegt auf dem Server; Bestätigung am Tablet offen) – APK unverändert aus dem Release, gegen dessen `SHA256SUMS` geprüft, Manifest und Version vom Tag, kein Bau, keine Signatur der App; (3) `native/native.js`: antwortet der Server nicht, gilt für diese Prüfung und ihr Laden der GitHub-Weg (`serverJetzt`; kommt mit 1.0.65 in die App). Probe `test-update-fahne` 37 (3 neu; Gegenprobe ohne Rückfall: Probe bricht ab). Der Claude-Kern ist jetzt auf den main-Stand der Familienakte gepinnt (`292dda6`, Inhalt unverändert), Cache v107. **Klaus' Wünsche für 1.0.65:** „An Familienakte senden“ für markierte Mails ist gebaut (oben) · offen: ✦-Knopf am Gerät prüfen (Mails verschicken mit Claude).

**✦ Mit KI arbeiten (Klaus 01.12.2026: „Danach bitte auch Private Brain Pro nachziehen“; „auch da bitte den Flying Widget Button … mit Claude oder mit anderen KI. Wie bei Familienakte. Gleicher Stil“; Version **1.0.64**/64, Windows gleich, Updateprobe 1.0.41 → 1.0.64, Cache v106; Ausgabe auf Klaus' Wort 01.12.: „Wenn alles grün ist, bitte mergen und ausgeben“; nicht am Gerät):** runder gefüllter ✦-Knopf unten rechts (versetzbar, in den Einstellungen abschaltbar) öffnet das schwebende Fenster „Mit KI arbeiten“ ohne Schleier (verschieben, klein/normal/Vollbild; kleiner gezogen oder „klein“ = nur das Eingabefeld mit Mikrofon). Zwei Wege wie in der Familienakte, Wahl gemerkt (`pb_ki_weg_v1`): **„Kopieren und einfügen“** (ab Werk; für jede KI: Auftrag und dazugelegte Einträge D01 … durch Maske und Prüfliste, Knöpfe Claude/ChatGPT/Gemini/kopieren/Datei, „KI fragt erst nach“ mit dem Merker von „KI beim Schreiben“, „Was sieht die KI?“, „Wer ist wer?“, Antwort zurück mit Rückweg-Prüfung; nichts geht ins Netz) und **„✦ Direkt mit Claude“**: Gespräch über den **eigenen API-Schlüssel** – dasselbe wie in der Familienakte (Plan dort K7). **Kern** `assets/claudekern/` byte-gleich aus der Familienakte `lib/claudekern/` (TS + erzeugtes JS, Pin `HERKUNFT.json`), **SDK** `vendor/anthropic-sdk/anthropic-sdk.mjs` (`@anthropic-ai/sdk` 1.15.0 als eine lokale Datei, gepinnt) – beides nur über `node tools/claudekern-nachziehen.mjs [--quelle ../Meine-Familienakte]`, `--pruefen` in `npm test`; nie von Hand ändern. **Anschluss** `assets/claude-direkt.js`/`.css`: Tor = Maske dieser App (Firmen lesbar, Rückweg-Prüfung), Prüfliste `pruefer-mail.js` (ohne Liste geht nichts hinaus), Bote = einziger Netzweg (fragt Internetschalter), Ausführer `suchen`/`unterlage_lesen`/`uebersicht` über den Katalog (`PBSuchFrage`, `getTextForKI`, `mailBody`), Vorschlag `mail_vorschlagen` → Karte → neuer Haken `PBLiveMail.entwurf` (Schreibfenster; ohne Konto Mail-App). **Regeln:** „Nur EU-Anbieter zulassen“ (ab Werk an) sperrt „Direkt mit Claude“ ganz (der Kopierweg bleibt offen wie in „KI beim Schreiben“) · Gesundheit nur nach Ja, je Auftrag · Warnung der Prüfung und ungeprüfte PDFs gehen nicht hinaus · „ohne Maske“ gilt für einen Auftrag · 0,50 € je Auftrag / 5 € je Tag, dann Rückfrage · Schlüssel im Browser nie abgelegt, in der App nur mit Haken · gesendet, geändert, gelöscht wird nie von Claude; geöffnet nur in `entwurfOeffnen()` nach dem Tipp. Proben `e2e-claude` 75 (Anthropic gestellt), `tools/native/test-claude.mjs` 36 (App-Seite, Handy und Tablet, Mikrofon der App, in `test:native-web`; mit `BILDER=` nimmt sie die Bilder `docs/design/direkt-mit-claude/` auf), `e2e-live-mail` 40 (2 neu), Gegenproben an einer Kopie 19 von 19 rot. Bedienung, Regeln, Grenzen: `docs/DIREKT-MIT-CLAUDE.md`. Offen: ganze `test:native-web`-Kette und Gradle nur in der CI (hier nur ein Vorschau-Bau der App-Seite) · Thema heißt weiter „KI-Schlüssel (EU)“ · Maske ohne die Telefon-Korrektur der Familienakte vom 01.12. (kommt über den Datei-Organizer) · Vorfilter für Mails und Zettel an die Akte (V2), gemeinsamer Schlüssel im Tresor (V3).

**1.0.63 veröffentlicht 01.12.2026 Android + Windows** (beide auch am Release `v1.0.63`, Quelle 40ec8b0; Nachweis `docs/VEROEFFENTLICHUNG-1.0.63.md`, nicht erneut auslösen; nächste 1.0.64).

**1.0.62 veröffentlicht 01.12.2026 Android + Windows** (beide auch am Release `v1.0.62`; Android von f00e0df ohne #177, Windows von e31d8d5; Nachweis `docs/VEROEFFENTLICHUNG-1.0.62.md`, nicht erneut auslösen; nächste 1.0.63).

**Alle Postfächer, gelöschte Mails, neue Maske (Klaus 01.12.2026, Gesamtplan Private Akte 3.1 und Frage 2.3; Version **1.0.63**/63, Windows gleich, Updateprobe 1.0.41 → 1.0.63; Ausgabe auf Klaus' Wort 01.12.):** (1) „Alle Konten“ heißt „**Alle Postfächer**“ (DE/EN/RU/PL; Klaus: klang wie Bankkonto); der Abruf-Knopf heißt „Postfächer abrufen und einordnen“ (mit „Alle“ zweizeilig am Handy, CI). (2) **Gelöschte Mails verlassen das Verzeichnis** (Klaus: Verzeichnis 12 Monate bleibt, „wenn ich sie gelöscht habe, sind sie auch da weg“): `forget(list, gone)` – bei Löschen in der App und „liegt dort nicht mehr“ fällt ein Eintrag ohne weiteren Ort aus Katalog und Speicher (`dropOrKeep`); nach Verschieben bleibt er bis zum nächsten Abruf. Dazu liest der Abgleich jeden Ordner **einmal pro Woche ganz** (nur Kopfzeilen, `st.full`) und vergisst Orte, die der Anbieter nicht mehr hat (`pruneFolder`, nur Mails im Abrufzeitraum). (3) **„KI beim Schreiben“ auf der Maske der Familienakte** (Vorname allein, Straßen auch aus der Texterkennung, Kfz-Kennzeichen, Name nach Anrede ohne Tipp): `assets/maske/` byte-gleich mit Pin (nur über `node tools/maskekern-nachziehen.mjs [<datei-organizer>]`, `--pruefen` in `npm test`; nie von Hand ändern), Sortier-Kern nachgezogen (Datei-Organizer `963e354`, `echteLecks`: Firmen, Stellen, Berufe sind kein Leck); was die Prüfung noch findet, wird bis zu dreimal mitverdeckt wie im Datei-Organizer; bleibt etwas, nennt die Meldung es. Proben `test-mail-ai` 138 (Straße jetzt verdeckt, „Frau Kowalski“ ohne Tipp), `test-mail-index` 126 (2 neu, Gegenprobe ohne Aufräumen rot), `test-mail-alle-konten` 30, `test-mail-device` 141, `test-unsubscribe` 24, `e2e-sortierkern` 35. Gefunden, nicht hier lösbar: die Maske frisst nach einer Straße das Leerzeichen („⟦ADRESSE-1⟧in Kiel“) – in der Familienakte beheben. Bau hier nur mit Node 24 + `NODE_USE_ENV_PROXY=1` und `PB_FILM_SOURCE` (Film von raw.githubusercontent). Nicht am Gerät.

**Update-Fähnchen über family-projekt.de (Klaus 01.12.2026, Brief Sage `BRIEF_SITZUNG_2026-12-02_UPDATE-FAEHNCHEN-ALLE-PRO-APPS`; Version bleibt 1.0.62, nicht veröffentlicht):** DoUpdatesPlugin, UpdateFeed, Json, PluginWorker, NativeUtil **byte-gleich aus dem Datei-Organizer** unter `android/app/src/main/java/de/familyprojekt/dateiorganizer/` (Pin `tools/native/update-herkunft.json`, nur `node tools/native/update-nachziehen.mjs --quelle ../Datei-Organizer`, Prüfung in `npm test`). Angemeldet in `MainActivity` per Reflexion und nur, wenn `getClass() == MainActivity.class` (Familienakte/Private Akte erben die Klasse; die Akte meldet DoUpdates selbst an). Ziel als Meta-Daten im Manifest (`…/updates/privat-brain-pro/`, Datei `Private-Brain-Pro`), **Schlüssel leer** → `UPDATE_NICHT_EINGERICHTET` → das Fähnchen (`native/native.js`, `updPruefen`) nimmt weiter den **GitHub-Weg** (ProUpdates). Mit Schlüssel: Fähnchen und Tipp über DoUpdates; der Knopf „Auf Updates prüfen“ in den Einstellungen bleibt bei GitHub. Im Rahmen einer anderen App (window.top ≠ window) nie DoUpdates. Release: Schritt „Update-Server“ in `android-release.yml` nur bei `stable`, ohne Schlüssel übersprungen (Geheimnisse `UPDATE_SIGNING_KEY`, `UPDATE_UPLOAD_KEY` in `android-production`). Windows bleibt beim GitHub-Weg (`DesktopUpdates`). Probe `test-update-fahne` 34 (4 neu; Gegenprobe ohne Server-Weg rot). Gradle nur CI, nicht am Gerät.

**Whisper und gemeinsame Ablage (Nachtsitzung 01.12.2026, Freibrief; Version **1.0.62**/62, Windows gleich, Updateprobe 1.0.41 → 1.0.62 (auch `expectedCode` in `windows/pruefung/upgrade.mjs` – beim ersten Lauf vergessen, Windows-Abnahme rot); nicht veröffentlicht, nicht am Gerät):** Sprach-Kern byte-gleich aus Mein-Rezeptbuch @ `43f935b` (Kern 0.36.0) unter `vendor/sprachkern/` (`sprache.mjs`, `spracherkennung.mjs`, `modellablage.mjs`, Pin `HERKUNFT.json`, nur über `node tools/sprachkern-nachziehen.mjs [--quelle …] [--commit …]`, `--pruefen` in `npm test`; nie von Hand ändern). Einstellungen › Gruppe „Spracherkennung“ (`native/native-spracherkennung.js`, nach der Diktatsprache, Erklärung hinter ⓘ): Wahl System (Android: Google-Sprachfenster über ProSpeech, Windows: SAPI) oder „Auf dem Gerät“ (erst mit Stufe), Stufen Klein/Mittel/Groß mit Herunterladen/Mülleimer, „Dieses Gerät“, Testfeld (zwei Knöpfe System/Whisper, Whisper hört bis „Fertig“, Karten mit Dauer, Trefferquote, Kerne, Platz, „Diese Stufe nehmen“). Diktat: `native-speech.js` fragt `PBSpracherkennung.wahl()`; Whisper scheitert → das System hört (fail-soft); zweiter Tipp beendet das Zuhören; „Hört zu / Modell lädt / erkennt … N s“ mit drei drehenden Punkten (`.pb-denkt`). **Ablage (nur APK):** Plugin `de.familyprojekt.modellablage.ModellAblagePlugin` aus der Mixarium-Vorlage @ `76326c5`, **eigenes Paket** und angeschlossen nur über `privatebrain/pro/ModellAblageZugang` (Reflexion) – Familienakte und Private Akte erben MainActivity und übernehmen `privatebrain/pro`, ohne die Klasse bleibt die Ablage dort aus und nichts bricht (sie brauchen sonst `androidx.webkit`). Abweichung von der Vorlage: kein eigener WebViewClient, `/_modellablage/` wird im vorhandenen Abfänger `interceptAppRequest` gelesen (auch für Arbeiter), COOP/COEP credentialless nur, wenn „Auf dem Gerät“ gewählt ist (`ModellAblage.isolation`, ab dem nächsten Start). **Bedeutungsmodell** (e5-small, gleicher Stand und SHA-256 wie `BEDEUTUNG`): ProSemantic sieht vor dem Laden in `KI-Modelle/Bedeutungsmodelle/` nach und meldet es als geladen, die App liest es dann aus dem Ordner; beim Wählen der Ablage zieht ein Modell aus dem App-Speicher um (kopieren, prüfen, dann `ProSemantic.remove`). RECORD_AUDIO im Manifest, CSP um transformers.js 4.3.2 und onnxruntime-web 1.31.0-dev.20260914 erweitert. Proben `test-spracherkennung` 28 (Gegenproben: Rückfall weg 1 ROT, Isolation/Punkte weg 3 ROT), `test-modellablage-paket` 13 (Gegenprobe eigener WebViewClient rot), Pin-Gegenprobe (ein Byte → ROT). **Benannte Grenzen:** echtes Whisper hier nicht gelaufen (kein Netz) · Gradle nur in der CI · Windows ohne Ablage (Modelle im Speicher der WebView), ob WebView2 dort das Mikrofon für Whisper freigibt, ist ungeprüft · Mittel/Groß der Bedeutungssuche (e5-base/-large, ProMeaning) bleiben im App-Speicher · Texte der Gruppe nur DE/EN (RU/PL zeigen Englisch, wie der Kern) · Whisper rechnet am Tab S6 laut Mixarium mit 1 Kern.

**1.0.61 veröffentlicht 29.11.2026 Android + Windows** (beide auch am Release `v1.0.61` für den Pro-Marktplatz, Ablauf `marktplatz-release.yml`; Nachweis `docs/VEROEFFENTLICHUNG-1.0.61.md`, nicht erneut auslösen; nächste 1.0.62).

**KI beim Schreiben wie im Datei-Organizer (Klaus 28.11.2026, „ein Weg zur KI“; Version **1.0.61**/61, Windows gleich, Updateprobe 1.0.41 → 1.0.61, Cache v105; nicht veröffentlicht, nicht am Gerät):** Mail › Schreiben › „KI“ (`native/native-mail-ai.js`): Modul 25 verdeckt (byte-1:1), Firmen/Behörden bleiben lesbar (`firmenBleiben`/`firmenSchuetzen` aus `assets/sortierkern/ki-sortieren.js`, Sortier-Kern jetzt mit diesem Einstieg), Knöpfe Claude/ChatGPT/Gemini (kopieren + Seite öffnen), „Nur kopieren“, „Als Datei“, Mistral (EU) mit eigenem Schlüssel; Haken „KI fragt erst nach“ (ab Werk an, `pb-mail-ai-rueckfragen`); Klappfenster „Was sieht die KI?“ (genau der kopierte Auftrag) und „Wer ist wer?“ (nur auf dem Gerät, Fragen der KI mit echten Namen); Antwort → **Rückweg-Prüfung** (`rueckwegPruefen`) → echte Angaben zurück ins Schreiben-Fenster, Rückgängig. Pseudo-Kern aus PseudoDoc byte-gleich mit Pin unter `assets/pseudokern/` (TS + daraus erzeugtes JS, nur über `node tools/pseudokern-nachziehen.mjs`, `--pruefen` in `npm test`; nie von Hand ändern). Probe `test-mail-ai` 139 (Gegenprobe Rückweg rot). Danach Klon in der Privaten Akte nachziehen.

**Codex ist raus (Klaus 28.11.2026: „Codex braucht nicht mehr geprüft werden … Codex ist raus“):** keine Codex-Prüfungen anstoßen, Codex-Kommentare an PRs („Review failed“, „usage limits“) nicht abwarten und nicht als Befund behandeln; auch Codex als unabhängiger Prüfer (Briefkasten) ruht. Gilt für jede Sitzung in allen Repos der Gruppe.

**Lokaler Assistent (Klaus 28.11.2026):** Sprachmodell nach Leistung des Geräts laden (wie die Bedeutungs-Modelle hier und `FamilyModels` in der Familienakte), wahlweise auf der SD-Karte; Auftragsfeld mit festen Werkzeugen (lesen, entwerfen, ordnen, aussortieren nur mit Bestätigung). [Bauplan L0–L5](BRIEF_SITZUNG_2026-11-29_LOKALER-ASSISTENT.md).

**Nächste Sitzung (Klaus 28.11.2026): Werkzeug „Auskunft nach Art. 15“** – Briefe an Versicherungen, Kassen, Banken; Antworten im Postfach automatisch erkennen und in den Fall kopieren; zuerst hier, später als Werkzeug in Private Akte und Familienakte. [Auftrag mit Stufen](BRIEF_SITZUNG_2026-11-29_AUSKUNFT-ART15.md). Erst Vorschau, dann bauen.

**1.0.60 veröffentlicht 27.11.2026 Android + Windows** (Nachweis `docs/VEROEFFENTLICHUNG-1.0.60.md`, nicht erneut auslösen; nächste 1.0.61).

**Gerätetest 27.11.2026 am DeX-Monitor (Klaus, Bilder; Version **1.0.60**/60, Windows gleich, Updateprobe 1.0.41 → 1.0.60, Cache v104; veröffentlicht, nicht am Gerät):** „Alle Konten“ zeigte Posteingang 0 bei voller Liste (Serverzahlen kannte der Index erst für ein Konto) – jetzt je Konto die größere Zahl aus Serverzahl und schon geladenen Mails, wächst während des Abrufs mit (`allTotals`, Ereignis `pb:mail-index-progress`). „Übersetzen“ steht nicht mehr oben, sondern klappt unten unter der Mail auf und zu wie „Prüfung“ (Abstand und Linie zum Mailtext, Knopf so hoch wie die Schrift, Wahl gemerkt `pb_mail_translation_open_v1`; zugeklappt läuft keine Übersetzung). Lange Anhangnamen „Anfang…Ende.png“, ganzer Name im Hinweis (`shortName`). Siegel schwebt nirgends mehr (lag unter der DeX-Fensterleiste), Module 16/17 laufen unverändert im Hintergrund; Einstellungen › „Siegel und SBKIM“ mit „Siegel öffnen“ und „SBKIM-Fenster öffnen“, ohne Emojis. Tempo: Anhang öffnen lädt die Mail nicht mehr ein zweites Mal vom Anbieter (die letzten vier geholten Mails bleiben im Speicher, höchstens 24 Mio. Zeichen, Android `ProMailPlugin.recentMessage`, Windows `DesktopService.recentMessage`; nie auf der Platte); das Vorausladen pausiert, sobald eine Mail angetippt wird, und geht nach „Zurück“ weiter; vorausgeladene Mails bleiben für erneutes Öffnen. Proben `test-mail-translation` 56, `test-mail-alle-konten` 30, `test-mycel` 32 (neu geschrieben), `test-mail-device` 141, `test-mail-index` 124, Windows-Engine 118 + 15 (mit `LC_ALL=C.UTF-8`), Zwischenspeicher einzeln mit javac 6/6. Hier vorbestehend rot (auch ohne die Änderung): `test-compact-network` (Ladephase), `test-adaptive`, `test-help` (Web-Bau bricht im Behälter an der OCR ab). Gradle hier nicht gelaufen. **DeX-Leiste in anderen Pro-Apps:** Private Brain Pro hält oben `env(safe-area-inset-top)` ein; Workflow PDF Pro (#79), Private Akte (#103, 0.9.12) und BookLedgerPro (#483) am 27.11. repariert und in main (nicht als App veröffentlicht); Rezeptbuch seit 0.19.15, Mixarium, Familienakte, V3 hielten den Abstand schon.

**1.0.59 veröffentlicht 26.11.2026 Android + Windows** (Symbole: Pro dunkel mit Verlauf, Basic hell; Nachweis `docs/VEROEFFENTLICHUNG-1.0.59.md`, nicht erneut auslösen; nächste 1.0.60).

**Abschluss 22.11.2026 (Alle Konten, Themen aus V3, V3 Schritt 1 Mail):** [Abschlussbrief mit Startauftrag](BRIEF_ABSCHLUSS_2026-11-22_ALLE-KONTEN-THEMEN-V3-MAIL.md). Erledigt: V3 PR #35 (Mail) und #36 (Suche), Private-Akte PR #89 (0.9.9, Web-App über Pages). **V3 bleibt eigenständig** (Klaus 22.11. nach Schritt 2): Gegenprobe ohne Familienakte, Schritte 3 und 4 entfallen; was an V3 besser gefällt, kommt hier in Pro. **1.0.58 veröffentlicht 22.11. Android + Windows** (Nachweis `docs/VEROEFFENTLICHUNG-1.0.58.md`, nicht erneut auslösen; nächste 1.0.59). Private Akte 0.9.9 ebenfalls veröffentlicht. Offen: V3 3.0.0-preview.9 als App nur auf Klaus' Wort.

**Themen aus V3 (Klaus 22.11.2026: „alle vier Themen“; 1.0.58, Cache v102, nicht veröffentlicht):** Farbpalette und Einstellungen haben acht Themen – neu Erdton, Petrol warm, Schiefer kompakt, Weich und luftig (Farben aus V3 `assets/themes.css` und V3-Grundton, `native/design-tokens.css`, Namen in DE/EN/RU/PL in `native/native-theme.js`, Startfarben in `native-theme-early.js`). Akzente von Erdton (`#7d5c2e`) und Schiefer (`#ad4410`) gegenüber V3 abgedunkelt, damit Schrift und Knöpfe mindestens 4,5:1 erreichen. Alle neuen sind helle Themen; Dunkel bleibt Nachtblau. Proben `test-theme` 125, `test-first-paint` 50, `test-design-26` 71, `test-help` 112, `test-adaptive` 439; Bild `docs/design/alle-konten-1.0.58/themen-aus-v3.png`.

**„Alle Konten“ als drittes Postfach-Konto (Klaus 22.11.2026, Vorschau `docs/design/alle-konten-1.0.58/vorschau.html`; Version **1.0.58**/58, Windows gleich, Updateprobe 1.0.41 → 1.0.58, Cache v101; nicht veröffentlicht, nicht am Gerät):** In der Kontenauswahl steht „Alle Konten“ an erster Stelle (ab zwei Konten, Wahl gemerkt `pb_mail_account_choice`); das Postfach zeigt dann dieselbe Ordnerspalte, Liste, Leseansicht und Anordnung wie ein einzelnes Konto (`allMode` in `assets/live-mail.js`). Klaus' Antwort auf die Vorschau: **der Index merkt alle Ordner** (auch Gesendet, Entwürfe, Spam, Papierkorb; Sammelansichten wie Gmail „Alle Nachrichten“ nicht) **und die Anhänge** (Name, Art, Größe – `MailIndex.Body.files`, nie Inhalt), die Ansicht liest nur daraus (`PBMailIndex.places/forget/setFlags/folderInfo`, Ordner je Konto mit Rolle und Serverzahl in `pb_mail_index_folders`); jede Mail trägt Farbpunkt und Adresse ihres Kontos; Aktionen je Konto und Ordner in einem Auftrag (`allBatch`, Ziel je Konto über die Rolle), danach liest der Index nur die betroffenen Konten neu (`sync(true, [konten])`). **Liste in Seiten zu 15 Mails** mit „Weitere laden“ (auch im einzelnen Konto; „Alle auswählen“ gilt für die gezeigten). **Vorausladen:** die Mails der gezeigten Seite werden nach 2,5 s einzeln samt Anhängen geholt (schreibgeschützt, nichts gilt als gelesen; mit Speicherort dort verschlüsselt, sonst höchstens 30 im Speicher, keine über 20 MB; Proben schalten es mit `window.pbMailPrefetch=false` ab). „Nach Absender“ und „Aufräumen“ stehen unten in der Ordnerspalte und zeichnen sich in der Liste (`PBMailIndex.mount`); die eigene Seite gibt es nur noch mit einem Konto. Mails nur noch in Spam/Papierkorb zählen dort nicht mit. Proben `test-mail-alle-konten` 29 (neu, in `test:native-web`), `test-mail-device` 141, `test-mail-index` 124, JUnit `MailIndexFilesTest` 3, Gegenprobe `gegenprobe-mail-alle-konten.mjs` 12/12. **Grenzen:** eine anderswo gelöschte Mail fällt erst beim Öffnen aus der Liste („liegt dort nicht mehr“); Ordnerzahlen stammen vom letzten Abruf; Gradle hier nicht gelaufen (MailIndex mit javac und JUnit gegen javax.mail geprüft). Klaus 22.11.: alle vier Themen, V3 in der Reihenfolge Mail → Suche → Tresor/Ablage → Gerät nachziehen.

**Nächste Sitzung (Klaus 22.11.2026): „Alle Konten“ wie ein Postfach (Ordner, Anordnung, Spam …), fehlende Themen aus V3, V3 auf den Stand von Pro bringen (PWA, APK, Windows).** [Auftrag mit Startauftrag](BRIEF_SITZUNG_2026-11-23_ALLE-KONTEN-V3-THEMEN.md). Nebenbei: Update 1.0.56 → 1.0.57 fror am Tablet im Pop-up-Fenster ein (Abschnitt im Brief).

**Telekom-Fenster füllt die Server (**veröffentlicht 19.11. Android + Windows**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.57.md`, nicht erneut auslösen; nächste 1.0.58; Klaus 19.11.2026 abends, Befund am Tablet: „Der Klick geht gar nicht durch“; Version **1.0.57**/57, Windows gleich, Updateprobe 1.0.41 → 1.0.57):** „Mailkonto verbinden“ (Android) füllte IMAP/SMTP nur beim **Wechsel** des Anbieters; Telekom steht oben und ist schon gewählt → Serverfelder leer, `MailAccount` warf INVALID_INPUT, die App zeigte „Anmeldung fehlgeschlagen“, ohne die Telekom zu fragen. Jetzt wird der gewählte Anbieter beim Öffnen gleich angewendet (`applyPreset` in `ProMailPlugin.addAccount`). Fehlt ein Eintrag, sagt die App welcher (`missing`), lehnt der Server ab, steht seine Antwort dabei (`serverReply`, nie das Passwort). Windows-Dialog war nicht betroffen (`provider()` beim Laden). Gradle hier nicht gelaufen, Java mit `javac` auf Syntax geprüft. Am Gerät ungeprüft.

**Passwort erneuern (Klaus 19.11.2026: Telekom-Passwort geändert, beide Apps ohne Zugang; „bau den Knopf Passwort erneuern ein“; Version **1.0.56**/56, Windows gleich, Updateprobe 1.0.41 → 1.0.56):** Mail › „Weitere Aktionen“ › „Passwort erneuern“ (nur App, nur Konten mit Passwort, nicht Gmail): Androids Dialog bzw. der Windows-Dialog fragt nur das neue Passwort, Anbieter und Adresse stehen fest; die Anmeldung wird geprüft, erst dann ersetzt `MailEngine.replaceAccount` das gespeicherte Konto (gleiche Kennung, Entwürfe und Versandnachweise bleiben; Adresse, Benutzer oder Server dürfen sich nicht ändern). Brückenmethode `ProMail.renewPassword` (Android, Windows `contracts.json`). Proben `test-mail-device` 139 (5 neu), Engine-Tests (renew). Cache v100. **Veröffentlicht 19.11. Android + Windows** (Nachweis `docs/VEROEFFENTLICHUNG-1.0.56.md`, nicht erneut auslösen; nächste 1.0.57). Am Gerät ungeprüft.

**Mailtext ohne Gestaltungsregeln (Klaus 19.11.2026, Befund am Tablet in 1.0.54 und in der Privaten Akte 0.9.0; Klaus 19.11.: „veröffentlichen, sobald es grün ist“; Version **1.0.55**/55, Windows gleich, Updateprobe 1.0.41 → 1.0.55):** Explorer › Mail › „Öffnen“ zeigte bei reinen HTML-Mails (Newsletter) den `<style>`-Inhalt als Text. Ursache: `Html.fromHtml` in `MailMime.java` lässt Inhalt von `<style>`/`<head>` stehen; dieser Text kam beim Merken einer Mail (`catalogOne` in `assets/live-mail.js`) als `mailBody` in den Katalog. Jetzt `MailMime.htmlText` (style, script, head, title, Kommentare vorher weg; Windows `DesktopHtml` nimmt auch `head` heraus) und beim Anzeigen schon gespeicherter Texte `mailLesbar` in `index.html` (Explorer, „Alle Konten“, Postfach; entfernt nur eindeutiges CSS „Selektor {Eigenschaft: Wert}“, gespeicherter Text bleibt unverändert). Probe `tools/test-mail-lesbar.mjs` (in `npm test`). Cache v99. Nicht gebaut: „Öffnen“ im Explorer mit der gestalteten Ansicht wie unter „Mail“ (wechselt die Seite und braucht Netz – auf Klaus' Ja). Gradle hier nicht gelaufen (kein Android-SDK), die Java-Regeln mit `javac` nachgeprüft. Am Gerät ungeprüft.

**Generalprüfung 1.0.53 → 1.0.54 (Klaus 16.11.2026, PR #150; zehn Rollen, 80 Befunde, alle gegengeprüft; **1.0.54 veröffentlicht Android + Windows**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.54.md`, nicht erneut auslösen; nächste 1.0.55; nicht am Gerät; **nächste Sitzung: Einfachheit E1–E15** nach `BRIEF_SITZUNG_2026-11-16_EINFACHHEIT-E1-E15.md`, Befunde `docs/design/generalpruefung-1.0.53/befunde.json`):** Einlesen mit Warteschlange (später gewählte Dateien warten, „Abbrechen“ nimmt auch sie heraus), späte Modell-Antwort holt nach × keine alten Treffer zurück, Trefferzeile/-karte in DE/EN/RU/PL (`SEARCH_T` in `index.html`), „auch gesucht als“ nur noch bei Nicht-Wörtern. Mail: Postfach steht mit gespeichertem Konto von selbst da (nach „Postfach schließen“ bis zum nächsten Start nicht), „Gesendet.“ mit Weg zurück, Stern/Gelesen lassen die Mail offen, geöffnete Mail mit einem Tipp in den Papierkorb, „An BookLedgerPro“ merkt „schon abgelegt“, Ausgang zeigt die Begleitdatei bei ihrer Mail. Kopf am Handy: Pfeile am Rand der Hauptleiste (Klaus: Pfeil bleibt, keine Symbol-Leiste), Update-Fähnchen bis 640 px unter dem Namen. Kategorien: Kachel und Liste zählen gleich, zweite Kategorie ersetzt die erste (`gruppePasst` in `assets/workspace.js`). Einstellungen nach Themen in vier Sprachen, „Zurück“ erst zu „Alle Themen“; Tresor gesperrt: „Entsperren“ ist Hauptknopf. Proben neu `test-gp-kopfleiste`, `test-gp-kategorien`, `test-gp-einstellungen`. Lehren: `git stash` nie in parallelen Arbeitskopien (gemeinsamer Stapel); liegengebliebene Arbeitskopien unter `.claude/worktrees/` machen `tools/sbkim-beschreibung.mjs` rot. Offen: Aufbau-Punkte E1–E15 (Klaus' Antworten im Sitzungsbrief: „Teilen“, „Pro-Tresor“, Startseite „Was möchtest du tun?“ mit Bubbles). Version **1.0.54**/54, Cache v98.

**Gerätetest 1.0.52 → 1.0.53 (Klaus 16.11.2026, PR #148; Ja zu V1–V8, Vorschau `docs/design/geraetetest-1.0.52/vorschau.html`; **1.0.53 veröffentlicht Android + Windows**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.53.md`, nicht erneut auslösen; nächste 1.0.54; nicht am Gerät):** Startseite: eine Suche, eine Trefferliste – Lupe und × im Feld, Reihe „Bildbeschreibung · Bedeutung · Überall“ (Quellen am Pfeil, Treffer anderer Pro-Apps unter der Liste), Filter mit Namen, alles 32 px flach auch am Tablet (`native/native-ueberall.js`). Suche zieht getrennt Diktiertes zusammen (`PBSuchFrage.zusammen`, Probe `tools/test-such-klaus.mjs`). Modell startet nicht mehr beim Öffnen, erst bei „Bedeutung“ (`PBSemantic.wanted`). ⓘ überall anfangs zu. Hinzufügen: eine Ablagefläche, ein ⓘ, „Gerade hinzugefügt“. Dateien: Vorschlag zeigt die gemeinten Dateien, „+ Kategorie“. Kategorien: Kachel „+ Neuer Ordner“. Mail: Liste/Absender bei Suche, „Nichts aufzuräumen“, „Link öffnen ↗“, Mail sofort und Anhänge danach, **„An Familienakte“ in der Mail-Liste mit Vorsortierung** (Begleitdatei als zweite Tresor-Übergabe; Gegenstück Familienakte PR #199, kommt dort mit 2.28.71 – die gibt die Datei-Organizer-Sitzung aus). Einlesen steht in der gemeinsamen Ladezeile. Abgleich mit anderen Sitzungen: `BRIEF_ABGLEICH_2026-11-16_PRIVATE-BRAIN-PRO.md` auf main der Familienakte. Lehre: im Behälter bricht `build:web` bei der OCR-Beschaffung ab, bevor es `tool-icons`, OCR-Dateien und Modell-Pins kopiert – ohne Nachzug sind `test-help`/`test-design-26` hier rot, obwohl der Stand stimmt. Version **1.0.53**/53.

**Abschluss 16.11.2026:** [Abschlussbrief](BRIEF_ABSCHLUSS_2026-11-16_GERAETETEST-1.0.51-1.0.52.md); nächste Sitzung nach [Gerätetest-Plan 1.0.52](BRIEF_SITZUNG_2026-11-16_GERAETETEST-1.0.52.md) (25 Punkte, Vorschau V1–V7). Warte-Zeile nur nach Tipp (PR #147) auf main, nicht veröffentlicht.

**Gerätetest 1.0.51 → 1.0.52 (Klaus 15.11.2026, PR #144; **1.0.52 veröffentlicht Android + Windows**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.52.md`, nicht erneut auslösen; nächste 1.0.53; nicht am Gerät):** Suche erste Seite wartet höchstens 0,4 s aufs Modell, sonst Wortsuche zuerst und Bedeutung nachgereicht (`renderResults`); „Alle Konten“ öffnet eine Mail ganz beim Anbieter (gespeicherter Text nur als Rückfall); `openRemote` lädt nach Kontowechsel frisch, findet über Message-ID; Ladeanzeige überall: Geräteaufrufe über 0,5 s zeigen kreisende Punkte, `PBActivity.start({percent})` mit Prozent und Balken (`native/native-activity.js`, Windows-Brücke meldet Aufrufe). Version **1.0.52**/52.

**Suche mit Sortier-Kern, eigene Kategorien, Einstellungen nach Themen, Tresor-Hilfe (Klaus 15.11.2026, PR #142; **1.0.51 veröffentlicht Android + Windows**, Nachweis `docs/VEROEFFENTLICHUNG-1.0.51.md`, nicht erneut auslösen; nächste 1.0.52; nicht am Gerät):** Sortier-Kern des Datei-Organizers byte-gleich mit Pin (`assets/sortierkern/`, nur über `tools/sortierkern-nachziehen.mjs`, nie von Hand; `--pruefen` in `npm test`), Einordnung je Eintrag `rec.kern` (`assets/sortierkern-anschluss.js`). Ein Suchfeld für alles im Explorer (`assets/such-frage.js`: Füllwörter, Einzahl/Mehrzahl, Kästchen, Sortierung nach Absender/Bereich/Art, Bedeutung darunter), eigene Kategorien (`assets/eigene-kategorien.js`), Begleitdatei für die Familienakte (`assets/familienakte-begleitung.js`, über den Tresor noch nicht). Einstellungen nach Themen (`assets/einstellungen-themen.js`; in Playwright nur mit `pb_einstellungen_themen=an`), SBKIM statt Mycel in eigenen Texten, Tresor-Hilfe (`native/native-tresor-hilfe.js`, `ProVault.diagnose`, `tresorEinrichten` mit `reparatur`). Mail öffnet auch ohne erreichbaren Speicherort. Such-Proben 50 Fragen: alt 8/20 → neu 43. [Abschlussbrief](BRIEF_ABSCHLUSS_2026-11-15_SUCHE-SORTIERKERN-TRESORHILFE.md).

**🔬 Regel: Forschung nur in Kimhub (Klaus 2026-10-31):** jeder Forschungseintrag (Sitzungs-Befunde, Messungen, Stunden-Auswertungen, Forschungsnotizen) kommt nach Kimhub `forschung/messungen/`; in diesem Repo werden keine Forschungseinträge geführt und keine Forschungsdateien angelegt. Öffentliche Forschungsaufgaben stehen in Sage-Protokol.

**Versionsnummer lädt direkt (Klaus 2026-11-13/14; 1.0.50 veröffentlicht Android + Windows, Nachweis `docs/VEROEFFENTLICHUNG-1.0.50.md`, nicht erneut auslösen):** Tipp auf „v1.0.xx“ oder das Fähnchen prüft, lädt die APK der geprüften Veröffentlichung, prüft sie (Größe, SHA-256, Paket, Zertifikat, versionCode) und öffnet Androids Installieren-Fenster (#138); die Versionsnummer öffnet nicht mehr die Einstellungen (dafür das Zahnrad). Version **1.0.50**/50 (Windows gleich, Updateprobe 1.0.41 → 1.0.50).

**Update-Fähnchen (Klaus 2026-11-13; 1.0.49 veröffentlicht Android + Windows, Nachweis `docs/VEROEFFENTLICHUNG-1.0.49.md`):** neben „v1.0.xx“ im Kopf erscheint von selbst das Fähnchen „Update X.Y.Z“ (`#pbUpdateFahne`, `native/native.js`), sobald `ProUpdates.check` ein Update meldet; Tipp → Einstellungen mit „Neu: …“ und dem Herunterladen-Knopf. Still geprüft wird beim Start, beim Zurückholen der App und höchstens stündlich (nach Fehler 5 Minuten); ist der Internetschalter der App getrennt oder sein Stand unbekannt, geht kein Abruf hinaus; ohne Netz, bei Fehler, Entwicklungs- oder aktueller Fassung nichts. Benannte Änderung: bis 1.0.48 lief keine Updateprüfung ohne Tipp. Version **1.0.49**/49 (Windows-Updateprobe 1.0.41 → 1.0.49). Probe `test-update-fahne` 27 · Gegenprobe von Hand 6/6. PWA ohne Fähnchen (kein `ProUpdates`; Pages-Generationen unberührt). Nicht am Gerät.

**Pro-App-Verbund als Vorschau (Klaus 2026-11-09, Zweig, nicht veröffentlicht):** Einstellungen → Kasten „Pro-App-Verbund (Vorschau)“ (ⓘ, Knopf „Karte ansehen“, nur App, `native/native-verbund-karte.js`) öffnet `assets/pro-verbund.html` im Vollbild-Rahmen (Dialog mit iframe; Schließen, Esc und Android-Zurück über `native-navigation.js`). Die Karte ist **byte-1:1 aus BookLedgerPro** (Pin `assets/pro-verbund.herkunft.json`, Drift-Guard) – nie hier ändern, dort pflegen und neu kopieren. Proben `test-verbund-karte` 11 · Gegenprobe 3/3. Nicht am Gerät.

**Mail an die Familienakte (Klaus 2026-11-09, Zweig, nicht veröffentlicht):** geöffnete Mail → „An Familienakte teilen“ legt die unveränderte `.eml` mit Anhängen über den gemeinsamen Pro-Tresor (`familienakte-uebergabe/1`, Fach `eingang-familienakte`, ≤ 20 MiB) ab; gesperrt → erst fragen, ohne Tresor → Teilen-Auswahl. Datei-Fenster „An Pro-App …“ schickt bei Mails die `.eml` statt `.txt`. Neue Brückenmethode `ProMail.original` (Android/Windows), Teilen-Name nach Betreff. Proben `test-pro-verbund` 42 · `test-mail-device` 84 · Gegenprobe 9/9. [Details](docs/PRO-VERBUND-NATIV.md#mail-mit-anhängen-an-die-familienakte-klaus-2026-11-09-zweig-nicht-veröffentlicht). Nicht am Gerät.

**Tresor einrichten – nur Speicher wählen (Klaus 2026-11-04, Entwurf, nicht veröffentlicht):** `ProVault.tresorEinrichten` (Android): Speicher wählen → Tresor finden oder Hauptordner anlegen → ein Passwort für Tresor und Ablage „Private Brain“ darin. Vault arbeitet ab einem Ordner innerhalb der Freigabe, `ProTresorordner` merkt `wurzel`. Zieht eine schon eingerichtete Ablage nie still um. [Details](docs/TRESORORDNER.md#tresor-einrichten--nur-speicher-wählen-klaus-2026-11-04-zweig-nicht-veröffentlicht). Probe `test-tresor-ein-schritt` 20.

**Android 1.0.45 veröffentlicht 2026-11-04 (Klaus 2026-11-03: „Ja zu 1 und 2“, Tablet-Testfassung, nur Android):** [APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.45/Private-Brain-Pro-1.0.45.apk), Code 45, Quelle main `7d6035f4118f2a2918f3c80b37c4c384d2a49015` (PR #127), Release-Lauf 41746092281 (signiertes Update, Veröffentlichung), 61.068.501 B, SHA-256 `fbed7652e094c9e57e1ee895e14bf49d5bda19593502a4e263cf996e36b8d1b7`, unabhängig geladen und gleich `SHA256SUMS`. Windows bleibt bei 1.0.44 (nur Metadaten/Updateprobe nachgezogen). [Nachweis](docs/VEROEFFENTLICHUNG-1.0.45.md). Nicht erneut auslösen; Tablet nicht gemessen.

**Aktueller Stand, 2026-11-02:** Android und Windows **1.0.44 veröffentlicht**, einschließlich
freiwilligem Familienakte-Pro-Verbund. Tatsächliche installierte App-Paare auf beiden
Plattformen, signiertes Android-Update und öffentliche Downloads geprüft.
[Nachweis und Links](docs/PRO-VERBUND-VEROEFFENTLICHUNG-1.0.44.md). Keine erneute Veröffentlichung
dieser Versionen. Persönliche Geräte und Scanner folgen im Nutzertest.

**Pro-Umbau 14, Sitzung A2 (Klaus 2026-10-31: „Herr Meier am Ende wird nicht gefunden“):** Netz-Korpus (`window.__CB_getCorpus` in `index.html`) gab Vektoren als Liste und Einträge ohne Vektor weiter — Modul 04 warf bei **jeder** Netzfrage, die App antwortete anderen nie. Jetzt nur Einträge mit Vektor als `Float32Array`; der Katalog merkt sich auch das **Ende** langer Texte (`ende`, 600 Zeichen; Mails aus `mailBody`), der Vergleichstext trägt Anfang und Ende; nach dem Einschalten liest Modul 04 den Katalog live (`modules/rendezvous-init.js`). Probe `tools/native/test-netzbrief.mjs` 9 · Gegenprobe 3/3. Ältere Dateien ohne gemerktes Ende: neu einlesen. Nicht am Gerät.

**Pro-Umbau 14 A3 (Klaus 2026-10-31, Antworten 1, 2):** Tresor-Paket mit neun Fächern (neu „Private Brain V3“, „Familienakte“, „Eingang-Familienakte“, inzwischen auch `eingang-private-brain` „Eingang-Private-Brain“ – Korrektur 2026-11-03, vorher stand hier „acht“; Quelle Workflow PDF Pro #49, hier nachgezogen); Bedien-Bausteine **Fassung 7**: `pro-ueberall.js` Fassung 3 sucht auch in den neuen Fächern (fällt bei Apps mit älterem Paket still weg). Proben `test-pro-bedienung` 64 · `test-ueberall` 18 · `test-chefcode` 46 · `test-tresorordner` 38. Nicht am Gerät.

**Pro-Umbau 14, Sitzung A (Klaus 2026-10-31): Chef getrennt, Quelle hier.** `native/pro-chefcode.js` Fassung 2 (Bedien-Bausteine **Fassung 6**): Chef-PIN (6–12 Ziffern, nur PBKDF2-Prüfwert im Speicher der App), gesperrt nur Zustand und „Entsperren“; Mitarbeiter treten mit dem Beitritts-Zettel `CHEF1-…` bei, sehen den Code nie, ändern nur mit Chef-PIN. Version **1.0.44**/44 (Windows-Updateprobe 1.0.41 → 1.0.44). Probe `test-chefcode` 46 · Gegenprobe `gegenprobe-chefcode` 8/8. Nicht am Gerät, nicht veröffentlicht. [Details](docs/UEBERALL-SUCHEN.md#chef-getrennt-chef-pin-und-beitritts-zettel-pro-umbau-14-2026-10-31).

**Pro-Umbau 13 (Klaus 2026-10-30): Chefcode, Quelle hier.** `native/pro-chefcode.js` (Bedien-Bausteine **Fassung 5**, byte-gleich nach WPP und BLP): ein Kasten „Chefcode“ in den Einstellungen (nach dem Mycel-Kasten, `native/native-chefcode.js`) — gleicher Code = eigenes Netz über Modul 23 (`saveNetwork`/`applyNetwork`, byte-1:1), mindestens 12 Zeichen, Feld danach leer, Wechsel gilt sofort. `pro-ueberall.js` Fassung 2 (`gruppe`, `nachSuche`). Probe `test-chefcode` 20 · Gegenprobe 3/3. Nicht am Gerät, nicht veröffentlicht. [Details](docs/UEBERALL-SUCHEN.md#chefcode-pro-umbau-13-2026-10-30).

**Pro-Umbau 12 (Klaus 2026-10-30): „Überall suchen“ als gemeinsamer Baustein, Quelle hier.** `native/pro-ueberall.js`/`.css` (Bedien-Bausteine Fassung 4, byte-gleich nach Workflow PDF Pro): eine Liste mit Herkunft — diese App (Katalog), Tresorordner-Fächer der anderen Pro-Apps (`ProVault.tresorFach`, nur Zeilen, nur offen), Netz über Modul 23 nur mit Haken. Dazu Schriftgröße „A··A“ (`ProBedienung.schriftKnopf`, hier im ☰-Menü, weil der Kopf am Handy voll ist) und `setTextZoom(100)`. Version **1.0.43**/43 (Windows-Updateprobe 1.0.41 → 1.0.43). Proben `test-pro-bedienung` 63 · `test-ueberall` 18 · `test-tresorordner` 38 · Gegenprobe 5/5. Nicht am Gerät, nicht veröffentlicht. [Details](docs/UEBERALL-SUCHEN.md).

**Pro-Umbau 5, Schritt 2 (Klaus 2026-10-28): zweites Bedeutungs-Modell nur für die Suche in der App.** Stufe Mittel (e5-base) /
Groß (e5-large) in den Einstellungen mit Empfehlung aus dem Gerätecheck, Laden per Schalter (`ProMeaning`, Android + Windows, eigene Ordner
`meaning-*`, Pins `tools/native/meaning-models.json`), „Einordnen“ nur auf Tipp als Hintergrundaufgabe, Werte getrennt (IndexedDB
`pb_meaning_v1`); die Suche nutzt sie nur, wenn alles eingeordnet ist, sonst Modul 03. Mycel/Siegel/Modul 03 unverändert (e5-small).
Proben `test-meaning` 34 · Gegenprobe 12/12 · Engine 110. Echtes Modell in der App und am Gerät nicht gemessen. [Details](docs/BEDEUTUNGSSUCHE-ZWEITES-MODELL.md).

**Pro-Umbau 4 (Klaus 2026-10-28): Hintergrundaufgabe für alle Pro-Apps, Quelle hier.** `native/pro-hintergrund.js` + Android-Dienst
`de.familyprojekt.hintergrund` (Vordergrund-Dienst „dataSync“ mit Mitteilung, Stand, „Abbrechen“, WebView-Vorrang), gepinnt mit den
Bedien-Bausteinen (Fassung 2, `native/pro-bedienung-herkunft.json` → `pfade`), byte-gleich nach Workflow PDF Pro und BookLedgerPro
(`tools/native/bedienung-nachziehen.mjs`). Hier melden „Alle prüfen“ und Einordnen sich an. Nie `stopService`; Erlaubnis-Frage nur aus
einem Tipp. Proben `test-pro-bedienung` 33 · `test-hintergrund` 9. Windows-Angaben auf 1.0.42 nachgezogen (main war rot: #109 hatte nur
Android gesetzt; Updateprobe jetzt 1.0.41 → 1.0.42). Nicht am Gerät. [Details](docs/HINTERGRUNDAUFGABE.md). **#111:** Mikrofon nur an Suche/Freitext, Gerätecheck vor dem Modell-Laden (`native/pro-geraet.js`, Fassung 3), Lernlauf zweites Bedeutungs-Modell (`tools/native/meaning-models.json`, noch nicht verdrahtet). Abschluss und Brief: BookLedgerPro `BRIEF_ABSCHLUSS_2026-10-28_PRO-UMBAU-4.md`, `BRIEF_SITZUNG_PRO-UMBAU-5.md`.

**Designumbau in Sitzungen (Klaus 2026-10-26):** zehn Punkte für alle sechs Varianten (Pro + V3, je Android/Windows/PWA), [Sammlung und Sitzungsplan](docs/design/aenderungen-2026-10-26/SAMMLUNG.md). **Sitzung 1 erledigt** (Zählerzeile, Mail-Ordnerleiste, Doppelte kurz, Zustand/Speicher, Workflow PDF frei): [Abschluss](docs/design/aenderungen-2026-10-26/ABSCHLUSS-SITZUNG-01.md). **Sitzung 2 erledigt** (Explorer-Leiste: Ansichtswahl ⌂ ▾ mit PDF, Suche, „D ↓“, ohne ↑; Anordnungs-Knopf in Explorer/Postfach/Kategorien; Dateizeilen flach): [Abschluss](docs/design/aenderungen-2026-10-26/ABSCHLUSS-SITZUNG-02.md). Gemeinsame Datei `native/pb-arrange.js`/`.css`, byte-gleich in V3 `assets/`. **Sitzung 3 erledigt** (ⓘ-Klapper überall, anfangs offen und gemerkt; Schutz-Texte hinter ⓘ; Tresor-Inhalt im Tresor-Block): [Abschluss](docs/design/aenderungen-2026-10-26/ABSCHLUSS-SITZUNG-03.md). `native/native-help.js`, `help-layout.css` und `native-protect.js` sind jetzt in beiden Repos byte-gleich. **Nachtrag: keine Emojis, nirgends** – Strichgrafiken, Wächter in `test-design-26` (Klaus: „kein Bilderbuch“). Sitzungen 2/3 + Nachtrag sind auf main (Pro PR #88, V3 PR #23, übernommen 2026-10-26; PWA über Pages, keine App-Releases): [Abschlussbrief](BRIEF_ABSCHLUSS_2026-10-26_SITZUNGEN-02-03.md). **Sitzung 4 erledigt** (Bildbeschreibung: Bildmodell nativ in Android/Windows mit Fingerabdrücken, gemessen 256 MB Download und 1,2 GB Arbeitsspeicher im Prüfrechner, nicht Tablet; Feld „Bildbeschreibung“ mit eigenen Worten per Text/Mikrofon an jedem Bild; Schalter in der Suche; Workflow-PDF 1.1.3 und Workflow-PDF-Pro 1.0.5 nachgezogen): [Abschluss](docs/design/aenderungen-2026-10-26/ABSCHLUSS-SITZUNG-04.md), [Forschung](https://github.com/lausiklauskn-png/Kimhub/blob/main/forschung/messungen/privat-brain-pro-designumbau-sitzung-04-2026-10-26.md); PRs Pro #89, V3 #24, Workflow-PDF #134, Workflow-PDF-Pro #26 **auf main übernommen 2026-10-26 (Klaus' Wort)**; PWAs über Pages, **keine App-Releases** (Android/Windows nicht ausgelöst). Gemeinsam byte-gleich: `native/pb-bildbeschreibung.js`/`.css` (V3 `assets/`). **Sitzung 5 erledigt** (3D-Knöpfe: Übersichts- und Kategorie-Kacheln ohne Streifen, Tönung aus dem Thema, Glanz, Neigung ≤ 3°, still bei „weniger Bewegung“, kleiner und gemessen lesbar in allen Themen; Kategorien: „Vorschau ansehen“ und der echte Zielordner nach dem Kopieren als Baum unter den Knöpfen statt im Fenster, ⓘ-Satz Übersicht ↔ Explorer ↔ Kategorien): [Abschluss](docs/design/aenderungen-2026-10-26/ABSCHLUSS-SITZUNG-05.md), [Forschung](https://github.com/lausiklauskn-png/Kimhub/blob/main/forschung/messungen/privat-brain-pro-designumbau-sitzung-05-2026-10-26.md). Gemeinsam byte-gleich: `native/pb-3d.js`/`.css`, `native/pb-zielordner.js`/`.css` (V3 `assets/`, Cache v97). PRs Pro #92, V3 #26 **auf main übernommen und veröffentlicht 2026-10-26 (Klaus' Wort): Pro 1.0.39, V3 3.0.0-preview.8, je Android + Windows, PWAs über Pages, Geschenk für Jens Fassung 24** – [Veröffentlichung](docs/design/aenderungen-2026-10-26/VEROEFFENTLICHUNG-SITZUNG-05.md), [Abschlussbrief des Abends](BRIEF_ABSCHLUSS_2026-10-26_SITZUNG-05-VEROEFFENTLICHUNG.md) (auch Workflow PDF Pro 1.0.5; Geschenk-Artefakt bewusst auf Fassung 24 belassen). Lehre: die Kontrast-Probe las `color(srgb …)` als Schwarz (blind), jetzt behoben. **Nächste: Sitzung 6** (6b Zielordner echt bearbeiten): [Brief](BRIEF_SITZUNG-06_ZIELORDNER-BEARBEITEN.md). Sitzungen fortlaufend nummerieren, nichts ohne Klaus' Wort veröffentlichen.

**1.0.41 veröffentlicht 2026-10-27 (Klaus' Wort „veröffentliche 1.0.41 für Windows und Android“, mit Tresorordner D2):** [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.41/Private-Brain-Pro-1.0.41.apk) · [Windows-Setup](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.41/Private-Brain-Pro-Windows-1.0.41-x64-setup.exe). Enthält die Modell-Führung (gelbe Lampe, PR #101) und Tresorordner D2 (PR #102), Version PR #103. Quelle main `c4d0c5fdec8a80b7c4b821ad0593c4c1a0278c29`, main-CI Android 40589834114 / Windows 40589834102, Release-Läufe Windows 40592142031 (Updateprobe 1.0.40 → 1.0.41) und Android 40592146491 (signiertes Update). APK 60.972.919 B, SHA-256 `92a2dd1b418dedf5c33c4d6db8472d59f414cf0a10da6c07ffb6df01341ac2d2`, Code 41; Setup 101.184.564 B, SHA-256 `1becda0823e54f7a692f36bc15e149ee8ba48db0fc12eb2de604c01e2c297f62`. Beide unabhängig geladen, gleich `SHA256SUMS`; `native-semantic.js` in der APK bytegleich mit main. Nicht erneut auslösen.

**Gelbe Lampe/Siegel-Identität geklärt (Klaus 2026-10-27):** Mycel und Andock-Assistent rufen Modul 03 direkt; ohne in den Einstellungen geladenes Modell (jede App eigener Speicher) scheiterten sie. Jetzt fragt `native-semantic.js` beim ausgelösten Schritt „Jetzt laden?“, lädt mit Fortschritt und macht weiter; Hintergrund nur klare Meldung. Modul 03 byte-1:1. `test-semantic-guard.mjs` 10. [Befund](docs/MODELL-FEHLT-MYCEL-SIEGEL.md). Veröffentlicht in 1.0.41. **Plan 2026-10-27 (Klaus, nichts bauen ohne sein Wort):** Analyse-Werkzeug ohne Netz und ohne Dateiinhalte, Modelle je Rechner nach Messung nachladen (Whisper-Diktat bis groß, größere Embedding-Modelle), offener Fehler gelbe Lampe/Siegel-Identität, Vorsortierung beim Hochladen, lokale KI mit Auftragsfeld: [Plan](docs/PLAN_2026-10-27_ANALYSE-MODELLE-SORTIERUNG-KI.md). **Mikrofonwahl auch für Android und PWA (Klaus 2026-10-27):** Android leitet per Audio-Weiche (`setCommunicationDevice`/SCO, nur `MODIFY_AUDIO_SETTINGS`, weiter keine Aufnahme, keine Mikrofon-Berechtigung), PWA reicht in Chrome/Edge ab 135 das Mikrofon als Audiospur an die Spracherkennung, ältere Browser sagen es klar. `test-microphone.mjs` 30. Am Tablet zu prüfen. **Android 1.0.40 veröffentlicht 2026-10-27 (Klaus' Wort „damit ich das am Tablet prüfen kann“):** [APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.40/Private-Brain-Pro-1.0.40.apk), PR #99, Quelle `595cd754d4df2f54271a841b320d23f8e258d2da`, main-CI Android 40567456817 / Windows 40567456855, Release-Lauf 40569926227 (signiertes Update 1.0.39 → 1.0.40), APK 60.935.065 B, SHA-256 `c247297c65b93c8c3b115435c738df6f9212fd8f73fd58aacc152102b2215a04`, Code 40, Zertifikat `362ee70d…74fa80`; unabhängig geladen, gleich `SHA256SUMS`, `native-microphone.js` in der APK bytegleich. PWA mit Mikrofonwahl über Pages (pages-deploy auf `595cd75` grün). Nicht erneut auslösen. **Mikrofon fürs Diktat wählbar (Windows, Klaus 2026-10-27):** Windows-Fassung hörte immer auf das jeweilige Windows-Standardmikrofon, das Windows selbst wechselt (z. B. Bluetooth-Headset). Jetzt Einstellungen → Diktatsprache → „Mikrofon fürs Diktat“: festes Gerät (SAPI `SetInput`), Verbindungsart aus dem Namen als Hinweis, kein stiller Rückfall, Sprechfenster nennt das Mikrofon. `native/native-microphone.js`, `ProSpeech.inputs`, Probe `test-microphone.mjs` (16). Android/PWA unverändert. Nicht an echter Hardware gemessen; V3 noch nicht nachgezogen. [Details](docs/MIKROFON-WAHL-WINDOWS.md). **Windows 1.0.40 veröffentlicht 2026-10-27 (Klaus' Wort):** [Setup](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.40/Private-Brain-Pro-Windows-1.0.40-x64-setup.exe), PR #97, Quelle `aae5013dabd8251051a8d731104dc64fba723b98`, Abnahme 40531337324 (Updateprobe 1.0.39 → 1.0.40), Release-Lauf 40541743653, 101.191.212 B, SHA-256 `a11d4f177b924f765f204b895a5bec91b9025ee70197e1f58d790bb8e2c62546`, unabhängig geladen und gleich `SHA256SUMS`. Android-Lauf auf main: Versuch 1 rot an der Mycel-Probe „Verbinden fail-soft offline“ (gleicher Inhalt im PR grün), Versuch 2 grün. Android bleibt veröffentlicht bei 1.0.39 (versionName 1.0.40 nur wegen gleicher Metadaten). Nicht erneut auslösen.

**1.0.39 veröffentlicht (2026-10-26, Claude, Sitzung 5):** [Android-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.39/Private-Brain-Pro-1.0.39.apk) · [Windows-Setup](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.39/Private-Brain-Pro-Windows-1.0.39-x64-setup.exe) · [PWA](https://lausiklauskn-png.github.io/Privat-Brain-Pro/). **Veröffentlicht 2026-10-26 (Klaus' Wort: „übernimm die PRs, übertrag sie in die anderen Varianten und ins Geschenk“):** Pro 1.0.39 Android (Lauf 40371549303, APK 60.926.381 B, SHA-256 `c776d549ac84a31351445c73c4f68dd94ac3a63af8d0cddb90a607d55f3a1a8c`, Code 39, signiertes Update 1.0.38 → 1.0.39) und Windows (Lauf 40371555575, Setup 101.205.944 B, SHA-256 `3a579d3fca546ef3544d163e966b192c45c4170cb0de2b4d78ccce7ec670440d`), Quelle `e3f5c1190fc68a287c89b7665ab1c94cf9289e7b`; V3 3.0.0-preview.8 Android (Lauf 40373235903, APK 49.714.329 B, SHA-256 `89df481e2027803d7d8826d0d688155a36d1e090f9c123079e975f64d4c257cf`) und Windows (Lauf 40371604897, Setup 91.425.392 B, SHA-256 `80e2381c906729913de12cfc1c137bcc446478a05de6c5a419d58188df7b188d`), Quelle `969ed38ae66e09c2262ff45a302d28a7fbb14f87`. Alle vier Downloads unabhängig geladen, Größe und SHA-256 gleich `SHA256SUMS`. PWAs über Pages. Geschenk für Jens Fassung 26 (`https://claude.ai/artifact/XPEQpCH7axafiTRB7y1RB7`, Quelle `docs/geschenk/geschenk-jens.html`; **Klaus 2026-10-26: nur Kurzfassung** – je App ein Satz wofür, Knöpfe Browser/Android/Windows, ein Tipp-Block, Filme; keine Verbesserungs- oder „Neu“-Listen, keine Wiederholungen, keine Emojis). Windows-Updateprobe jetzt 1.0.38 → 1.0.39. Diese Veröffentlichung ist erledigt; nicht erneut auslösen.

**1.0.38 veröffentlicht (2026-10-25):** Film-Knopf neben dem Zahnrad, nur mit dem Anleitungsvideo (`assets/filme.js` byte-gleich mit V3, `native/native-filme.js`, Probe `test-filme.mjs`); [Abschluss im V3-Repo](https://github.com/lausiklauskn-png/Privat-Brain-Pro-V3/blob/main/BRIEF_ABSCHLUSS_2026-10-25_FILME-GESCHENK-KIMSYNC.md).

# Private Brain Pro — Sitzungs-Anker

**Gemeinsamer Tresorordner, Schritt D2 (Klaus 2026-10-27):** Einzug in den Ordner aller Pro-Apps — Knopf im Kasten „Speicherort und
Verschlüsselung“, Ordner über „Private Brain“ (auch eine Kopie zur Probe, geprüft über die Kennung), Inhaltsverzeichnis aus dem Katalog,
„An BookLedgerPro teilen“ legt auf Wunsch die .eml ins Fach „Eingang-BookLedgerPro“. Paket `de.familyprojekt.tresor` byte-gleich aus
Workflow PDF Pro (`tools/native/tresor-nachziehen.mjs`, nie von Hand). Nicht am Gerät gemessen. [Bedienung, Proben, Grenzen](docs/TRESORORDNER.md).

**📒 „An BookLedgerPro teilen" (Klaus 2026-10-26, Claude):** in jeder geöffneten Mail neben „Original teilen / sichern" ein eigener
Knopf (`assets/live-mail.js`, Schlüssel `bookledger`, DE/EN/RU/PL; nativ Liniensymbol „share" in `native-toolbar.js`). Pro-App:
derselbe enge `openOriginal`-Weg (ACTION_SEND `message/rfc822` über den FileProvider, Android-Auswahl zeigt die installierte
BookLedgerPro-PWA). Web/PWA: Web Share mit der `.eml`-Datei; ohne Web Share wird die `.eml` gespeichert und der Weg genannt.
BookLedgerPro legt die Mail als Beleg ab und liest Rechnungs-Anhänge aus (BookLedgerPro PR #358, `docs/MAIL-TEILEN.md` dort).
Gemessen: `test-mail-device` 81 · `e2e-live-mail` 37 · `test-compact-controls` 60. Cache v92. ⚠ Kein Tablet, keine echte
Teilen-Auswahl; `npm run build:web` scheitert im Behälter an der OCR-Beschaffung (Node 24, Netz) — Proben gegen das kopierte `www/`.
Keine Veröffentlichung; der Knopf kommt mit der nächsten Version auf Klaus' Wort.

Android und Windows **1.0.37** sowie die gebaute PWA sind veröffentlicht (25.10.2026); PR #85 übernommen.
[Android-Update-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.37/Private-Brain-Pro-1.0.37.apk) · [Windows-x64-Setup](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.37/Private-Brain-Pro-Windows-1.0.37-x64-setup.exe) · [PWA öffnen / installieren](https://lausiklauskn-png.github.io/Privat-Brain-Pro/).
Gemeinsame unveränderliche Appquelle `015c9a1266a64f44a1896ead56349094c64e2f9a`. Die kompakte Oberfläche steht
bereits im ausgelieferten HTML; gespeicherte Farben und Eingabesprache gelten
vor dem ersten sichtbaren Aufbau. Die Laufzeit übernimmt dieselben Bedienelemente.
Die PWA behält ihre Installationsidentität und verwendet isolierte, vollständig
geprüfte Offline-Dateigenerationen. Es gibt keinen Ladevorhang und keine Löschung
von Katalog, Konten, Originalen oder fremden App-Caches.
13 reguläre main-Checks; die Anforderung erfolgte separat auf geprüften Dispatcherbranches (13 tatsächliche Sourcechecks; bestätigter Legacy-Übergang); zwei Windows-Veröffentlichungschecks sind getrennt gebunden.
[60 native Fälle](https://github.com/lausiklauskn-png/Privat-Brain-Pro/actions/runs/40222186336/job/121255957083) ohne Fehler/Skips und
[38 Start-/Laufzeitübernahmeprüfungen](https://github.com/lausiklauskn-png/Privat-Brain-Pro/actions/runs/40222186336/job/121255956911) erfolgreich.
Android: signierte Updateprobe mit Seed/Baseline/Verify, Code 37, ursprüngliche Kennung/Signatur;
Release `40225104221`, 18.674.232 Bytes, SHA-256 `ce013e4693101983fe12f0d5d4c41bc4e1a98d49250709815af64d0859664d98`.
Windows: echte installierte Übernahme 1.0.36 → 1.0.37 einschließlich Originalen,
PBV1-Sicherung, DPAPI und Entsperren; Release `40224745892`,
58.666.944 Bytes, SHA-256 `8452d322b2ebbbc8ef9de11ab548a61f0e129d94503354812db1abdc4ca4b71a`. Setup weiterhin unsigniert.
Beide öffentlichen Downloads unabhängig geprüft. Vier öffentliche PWA-Dateien
wurden im tatsächlichen [Pages-Job](https://github.com/lausiklauskn-png/Privat-Brain-Pro/actions/runs/40222186331/job/121258534134) ohne Anmeldung gegen den geprüften
Bau verglichen; Generation `691368c910961ae3ab643606eb096bfea4237047063a79ee4bfae8110ac19a44`. Das ist ein öffentlicher
CI-Bytecheck und kein behaupteter lokaler Download vom hier gesperrten Pages-Host.
[Umfang und Grenzen](docs/design/umbau-2026-10-24/STARTDARSTELLUNG-37.md),
[Android-Beleg](docs/design/umbau-2026-10-24/android-1.0.37-pruefung.json),
[Windows-Beleg](docs/design/umbau-2026-10-24/windows-1.0.37-pruefung.json),
[PWA-Beleg](docs/design/umbau-2026-10-24/pwa-1.0.37-pruefung.json).
Physisches Samsung DeX/Tab S6 und reale Gerätegeschwindigkeit bleiben ungemessen.
Diese Veröffentlichungen sind abgeschlossen und dürfen nicht erneut ausgelöst werden.
Der bestehende Freibrief für weitere beauftragte Arbeit gilt weiter.

## Vorherige Veröffentlichung: 1.0.36

Android und Windows 1.0.36 sind öffentlich verfügbar (25.10.2026); PR #82 übernommen.
[Android-Update-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.36/Private-Brain-Pro-1.0.36.apk) · [Windows-x64-Setup](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/windows-v1.0.36/Private-Brain-Pro-Windows-1.0.36-x64-setup.exe).
Gemeinsame Quelle `a1bd98f40b0186c5a9a148dbd04d19979e6262c4`. Suche, Explorer und Kategorien verwenden dieselben
hashbasierten Bild-/PDF-Miniaturen und denselben Originalstatus. Eine gespeicherte
Miniatur ist kein Beleg für eine vollständige Datei; tatsächliche Doppelmeldungen
entfallen. Der bekannte Dateiinhalt wird beim Wiederimport erneut gespeichert.
Alle elf fachlichen main-Prüfungen und der getrennte Windows-Anforderungscheck
sind erfolgreich; 60 native Fälle ohne Fehler/Skips.
Android-VersionCode 36, bisherige Paketkennung und ursprünglicher Signierer erhalten.
Android: signiertes Update .35 → 1.0.36 mit Seed/Baseline/Verify erfolgreich,
Release `40196553168`, 18.671.196 Bytes, SHA-256 `e32b9975c8c3b67749d182b79c618b92bc1741240d67e1ba3743aab9cbdaa9ad`.
Windows: echte Überinstallation .29 → 1.0.36 mit gleichem Datenpfad, Originalbytes,
Einstellungen, PBV1-Sicherung und Entsperren nach Kaltstart erfolgreich;
Release `40196030462`, 58.666.597 Bytes, SHA-256 `138bf5e8b4635e12bd87c70148c54539684c36fc130b7693913c8e4397bde091`.
Der Windows-Installer ist wie bisher unsigniert; der Auslieferungsbau besitzt
keinen Prüfzugang. Beide öffentlichen Downloads wurden unabhängig geprüft.
[Bedienung und Grenzen](docs/design/umbau-2026-10-24/ERGEBNISSE-36.md),
[Android-Nachweis](docs/design/umbau-2026-10-24/android-1.0.36-pruefung.json),
[Windows-Nachweis](docs/design/umbau-2026-10-24/windows-1.0.36-pruefung.json).
Physisches Samsung DeX/Tab S6 und reale Reaktionszeiten bleiben ungemessen.
Beide Veröffentlichungen sind erledigt; diese Version nicht erneut auslösen.
Der bestehende Freibrief für weitere beauftragte Arbeit bleibt erhalten.

## Frühere Veröffentlichungen

Android .35 ist veröffentlicht (25.10.2026): [Update-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.0-preview.35/Private-Brain-Pro-1.0.0-preview.35.apk),
VersionCode 35, Quelle `d5635b7af9614757b36e3157023d5b68008ddb7a`, PR #81 übernommen.
Suchintro vollständig entfernt; lokale Bild-/PDF-Vorschauen, kompakte Typ-/Tag-/
Pfadzeile und vollständiger Pfad per Hover/Fokus/Tippen. Wiederholte Herkunfts-
und Fehlstatus entfallen; Schutz und tatsächliche Öffnungsverfügbarkeit bleiben.
Maus/DeX behält bei allen Fensterbreiten und Orientierungen 32-Pixel-Steuerungen,
Touch-only 44 Pixel. Zusätzliche Ablagekopien lassen sich im gespeicherten Ordner
nach Zugriffsprüfung wieder einschalten; App-Originalkopien bleiben getrennt.
Vorschauen verändern Originale und gespeicherten Suchtext nicht und starten keine OCR.
Alle elf Prüfungen desselben main-Quellstands erfolgreich: Android `40170769470`,
Windows `40170769501`, Signierung `40170769520`, Pages `40170769001`.
60 native Fälle ohne Fehler/Skips, Job `121100956974`; Release `40171548476`
mit signiertem Update .34 → .35, Seed/Baseline/Verify und Veröffentlichung erfolgreich.
Öffentlicher Download unabhängig geprüft: 18.667.332 Bytes,
SHA-256 `59f0c3793e8bb0f5c2920de9250562e2445f31a36515740ecd96887fae5d067b`.
[Bedienung](docs/design/umbau-2026-10-24/ERGEBNISSE-35.md),
[Download- und Quellnachweis](docs/design/umbau-2026-10-24/android-preview35-pruefung.json).
Veröffentlichung erledigt; nicht erneut auslösen. Physisches Samsung DeX/Tab S6
und reale Reaktionszeiten bleiben ungemessen; Windows-Download bleibt .29.
Der vorhandene Freibrief gilt weiter; keine erneute Merge-/Release-Freigabe verlangen.

Android .34 ist veröffentlicht (24.10.2026): [Update-APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.0-preview.34/Private-Brain-Pro-1.0.0-preview.34.apk),
VersionCode 34, Quelle `1fe0f684ec3b6c7e645c55387ec698f8e96204fb`, PR #80 übernommen.
Kompakte Suche mit einem Bedeutungsschalter, sieben direkte Hauptwege,
Farbpalette und Sprachcode; echte Einstellungen stehen vor gewöhnlichen
Erklärungen hinter Linien-i. Flachere Maus-/DeX-Steuerungen, 44-Pixel-Ziele für
Touch/Hochformat, kompakte Importhilfe und ein gemeinsames Sortiermenü.
Android ab Version 10 kann nach neuer Ordnerfreigabe, SHA-256-Inhaltsprüfung und
konkreter Bestätigung Dateikopien bereinigen; mindestens eine unmittelbar erneut
geprüfte Kopie bleibt erhalten. Katalogverweise und App-Originalkopien bleiben
getrennt. Der physische Löschweg fehlt unter Windows.
Vier Werkzeugzugänge hinter der vorhandenen Freigabe: natives Workflow PDF Pro mit festem Paket
und ausdrücklichem Installationsweg, Kim-Sync, Datei-Post und BookLedgerPro im Browser.
Menüsperre schützt App-Zugänge, keine externen Programme/Webseiten. Studio-AES/
Schnorr unverändert; öffentlicher Herausgeber-Schlüssel fehlt weiterhin,
Käufergerätefreischaltung offen. Externe HTTPS-Proben waren durch Netzrichtlinie
blockiert; keine aktuelle Erreichbarkeit behaupten. Lokale OCR aus .33 bleibt
enthalten; V3-Repo und geschützte Module bleiben erhalten.
Alle elf main-Prüfungen erfolgreich: Android `40141502607`, Windows
`40141502613`, Signierung `40141502616`, Pages `40141502059`.
60 native Fälle ohne Fehler/Skips, nativer Job `121014024355`.
Release `40142276521` erfolgreich; signiertes Update .33 → .34 mit Seed/Baseline/Verify
bestanden. Öffentlicher Download unabhängig geprüft: 18.655.798 Bytes,
SHA-256 `0c71eb60fd5a5a607189df2adeb7fdde1c616617a19315b6da3c1e164cfda0b6`.
[Bedienung](docs/design/umbau-2026-10-24/SUCHE-34.md), [Werkzeuggrenzen](docs/design/umbau-2026-10-24/WERKZEUGE-34.md),
[Download- und Quellnachweis](docs/design/umbau-2026-10-24/android-preview34-pruefung.json).
Veröffentlichung erledigt; nicht erneut auslösen. Physisches Samsung DeX/Tab S6
und reale Reaktionszeiten sind nicht gemessen. Windows-Download bleibt .29.
Der dokumentierte Freibrief für die beauftragte Umsetzung gilt weiterhin;
keine neue Merge-/Release-Freigabe verlangen.

**Android .33 veröffentlicht (24.10.2026):** [APK als Update](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.0-preview.33/Private-Brain-Pro-1.0.0-preview.33.apk),
Quelle `457b20e08193a8383761ab2542dcd145f6f34b56`, PR #79 und Release `40123045873` vollständig erfolgreich.
Echte lokale OCR für Bilder und Scan-PDFs, DE/EN/RU/PL für Suche und Prüfung;
kyrillische Stichwortsuche und bewusstes „Erneut prüfen“ vorhandener Originale.
Keine Cloudübertragung, kein Pflicht-Erstdownload der OCR und keine automatische
Massenverarbeitung. Unsichere/ungelesene Bereiche bleiben ehrlich gekennzeichnet.
Android-/Windows-main, Signierung und Pages grün; 56 native Tests ohne Fehler/Skips,
einschließlich tatsächlicher OCR bei gesperrten Netzwerkladewegen. Signiertes
Update .32 → .33 bestanden. Öffentliche APK unabhängig geprüft: 18.618.467 Bytes,
SHA-256 `56020cf2e362d1b575ebd7472b9d9d10af5a1330b03b8390c3378e1534e3e5ab`. 39 OCR-Dateien,
29 Lizenztexte und 22 geschützte Module geprüft; Lizenz-/Quellnachweis enthalten.
[Bedienung](docs/NATIVE-TEXTERKENNUNG.md), [Prüfnachweis](docs/design/umbau-2026-10-24/android-preview33-pruefung.json).
Nicht erneut veröffentlichen. Physisches Tab S6/DeX und reale Reaktionszeiten
sind nicht gemessen; Windows-Download bleibt .29. Freibrief gilt weiterhin.

**Android .32 veröffentlicht (24.10.2026):** [APK als Update](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.0-preview.32/Private-Brain-Pro-1.0.0-preview.32.apk),
Quelle `a4a2cd69a3caa7ad3c1a9eb332c7137504eb4608`, PR #78 und Release `40117059939` vollständig erfolgreich.
Konsistente Liniensymbole und Mailtitelzeile, verschiebbare Datei-/Mailbereiche,
Info-Erklärungen und sofortige Wartepunkte. PDF-Bridgekopien entfallen für
verfügbare Originale; Öffnen/Teilen besitzt eine unabhängige native Warteschlange.
Android-/Windows-main und Signierung grün, 55 native Tests ohne Fehler/Skips,
signiertes Update .31 → .32 bestanden. Öffentliche APK unabhängig geprüft:
7.529.379 Bytes, SHA-256 `632aada11ed73f61618e737c3743768b2d4884c762ab1ea7f384c5e305c747b5`.
[Bedienung](docs/design/umbau-2026-10-24/NACHBESSERUNGEN-32.md),
[Prüfnachweis](docs/design/umbau-2026-10-24/android-preview32-pruefung.json).
Nicht erneut veröffentlichen. Keine physische Tab-S6-/DeX-Messung behaupten;
Windows-Download bleibt .29, gemeinsamer Quellstand ist geprüft.

**Android .31 veröffentlicht (24.10.2026):** [APK als Update](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.0-preview.31/Private-Brain-Pro-1.0.0-preview.31.apk),
Quelle `5c3cd2115a5abbf3d5daa50b126182f4d360001d`, Release `40107514450` vollständig grün.
Signiertes Update .30 → .31, echte automatische Offlineübersetzung und 54 native
Tests bestanden. Öffentlicher Download unabhängig geprüft: 7.512.142 Bytes,
SHA-256 `ba0f5a9bab788c1aac1b209f550811b00bb8bf86746791643e291f813bbd56b7`.
[Bedienung](docs/NATIVE-LOKALE-UEBERSETZUNG.md), [Prüfnachweis](docs/design/umbau-2026-10-24/android-preview31-pruefung.json).
Die Veröffentlichung ist erledigt; nicht erneut auslösen. Echter Samsung-DeX-Test
steht aus. Windows-Download bleibt .29; gemeinsamer Quellstand ist geprüft.

**Erweiterter .31-Auftrag:** Samsung Galaxy DeX unter Android und automatische
Hochformatansicht auch auf Tablets; Eingabe-/Diktatsprache unabhängig wählen,
Mikrofone an gewöhnlichen Texteingaben und automatische lokale Mailübersetzung
unter dem Original (DE/EN/RU/PL). Bestehende Verdeckung für ausdrücklich gewählte
Cloudwege erhalten. [Auftrag und Nachweise](docs/design/umbau-2026-10-24/ERWEITERUNGEN-NATIVE-BEDIENUNG.md),
[lokale Übersetzung](docs/NATIVE-LOKALE-UEBERSETZUNG.md). In PR #77 umgesetzt und
als .31 mit ursprünglicher Signatur veröffentlicht. Freibrief gilt.

**Eigenständige Fortsetzung für Android .31 (24.10.2026):** Originalverfügbarkeit
und Prüfbericht getrennt, ausdrücklich begrenzte Mailtextprüfung, historische
Befunde bei Lesefehlern erhalten und Speicherfehler sichtbar. Klaus hat die
Weiterarbeit ohne sein Zutun erneut beauftragt. [Bedienung und Grenzen](docs/design/umbau-2026-10-24/STATUS-ORIGINALE-PRUEFUNG.md).
Dieser Schritt ist ebenfalls in .31 enthalten; aktueller Download oben.

**Android .30 veröffentlicht (24.10.2026):** [APK als Update](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.0-preview.30/Private-Brain-Pro-1.0.0-preview.30.apk),
Quelle `a81d33ba2048ff6ea646a79f7a311c1e9661e1b7`, Release-Lauf `40094110986` vollständig grün.
Android-/Windows-main und Signierung grün; signiertes Update .28 → .30 bestanden.
Öffentliche APK unabhängig geladen: 7.461.797 Bytes, SHA-256 `15f75701de03e3c70fb65132ec7c0e029e09266efe7c0eb988b4f4ab99dd1b88`.
Vier Themen, klare Liniensymbole, kompakte Navigation, Senden oben und Cc/Bcc klappbar.
Windows bleibt veröffentlicht bei .29; sein gemeinsamer neuer Quellstand ist geprüft.
Die [weiteren Funktionsvorschläge](docs/design/umbau-2026-10-24/README.md) sind vorbereitet, nicht als eingebaute Sammlung behaupten.

**Aktueller Freibrief (Klaus 2026-10-24): Designumbau umsetzen, PRs/Commits selbstständig übernehmen,
Repo aktualisieren und die native Android-App als signierte Update-APK mit direktem Link veröffentlichen.**
Erster App-Schritt für .30: vier Themen, ruhige native Oberfläche, vier Hauptwege,
klare Symbole, Senden oben, Cc/Bcc klappbar, Katalogaktion sichtbar. Paket/Signatur erhalten.
[Umbau und weitere Vorschläge](docs/design/umbau-2026-10-24/README.md).
Keine erneute Merge-/Release-Freigabe für diesen Auftrag verlangen; Prüfungen und Updateprobe abschließen.
Vier erste Designrichtungen positiv bewertet, noch kein einzelnes Thema gewählt. **Outlook ist Anregung, keine Kopiervorlage.**
[Kurzer Ziel-/Funktionsabgleich und Designstand](docs/ZIEL-FUNKTIONEN-DESIGNSTAND-2026-10-24.md).
[Designbrief](BRIEF_NACHFOLGE_2026-10-24_DESIGN.md) mit Ist-Bildern (`docs/design/ist-2026-10-24/`) und Referenzen.

**Videos 2026-10-23 abends:** Siegel im Kopf korrigiert (★ in der Kugel, kein Wort „SIEGEL“, PR #73), Werbefilm und
Handbuchvideo neu aufgenommen. FP Video (#23) zeigt nur Full HD: Werbefilm quer + hochkant, Handbuch quer ♪1/♪2, Handbuch
hochkant (Uplifting). Geschenkseite kompakt, nur Querformat (Version 10). [Film](docs/film/README.md), [Handbuch](docs/handbuchvideo/README.md).

**Übergabe 2026-10-23:** Geschenkbox für Jens nur mit Private Brain Pro und Workflow PDF Pro (Android + Windows,
ohne iOS/PWA) und drei Filmen, `https://claude.ai/artifact/XPEQpCH7axafiTRB7y1RB7`, Quelle `docs/geschenk/geschenk-jens.html`.
Desktop-OAuth-Client „Private Brain Pro Windows“ im Projekt `privat-brain-pro` angelegt. [Brief](BRIEF_UEBERGABE_2026-10-23_GESCHENK.md).

**Windows .29 veröffentlicht (23.10.2026):** PR #69 und die enthaltenen Korrekturen
aus #67 sind übernommen. [Windows-Release](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/tag/windows-v1.0.0-preview.29),
Quelle `7e6fbfd821c6c105661ff638045f6b41e1ffb75b`, Release 39920396303 grün;
Windows-main 39918739441 und Android-main 39918739332 vollständig grün.
Installer SHA-256 `55d5728a4623e079ac0303442c6ff94fe77c35621f1c935c0342d1cfeab52e97`,
48.562.317 Bytes, öffentlicher Download geprüft. Anleitung, feste Downloadpfade
und manuelles Ergänzen des Geschenk-ZIPs: [Übergabe an Claude Code](docs/GESCHENKPAKET-WINDOWS.md).
Keine App-Daten von Klaus ins Geschenk kopieren. Android bleibt veröffentlicht bei .28.

**Windows-Freigabe 23.10.2026:** Klaus beauftragt die Übernahme von PR #69 mit
allen nötigen Voraussetzungen und die Veröffentlichung zum Herunterladen für
ein Geschenkpaket durch Claude Code. #69 enthält die gemeinsamen Korrekturen
aus #67. Windows- und Android-Abnahme auf `079433d` vollständig grün
(39885843960 / 39885843963). Anleitung und feste Downloadpfade:
[Geschenkpaket für Windows](docs/GESCHENKPAKET-WINDOWS.md). Die Veröffentlichung
verlangt erneut beide grünen main-Ketten; kein Android-Release zusätzlich auslösen.

**Aktueller Auftrag 23.10.2026:** Klaus beauftragt die erneute Prüfung der
veröffentlichten V28, Fehlerkorrekturen und eine zusätzliche Windows-Version.
`AGENTS.md` und `docs/BAUSTAND-WINDOWS.md` sind der aktuelle Anker. Die Windows-
Erweiterung baut auf der veröffentlichten V28 mit den geprüften Korrekturen auf.

**Vorschau .28 veröffentlicht (2026-10-22), in der App „v1.0.28“.** [APK .28](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v1.0.0-preview.28/Private-Brain-Pro-1.0.0-preview.28.apk) über die vorhandene App installieren; daneben `.aab`.
PR #66, VersionCode 28, Tag `v1.0.0-preview.28`, Quelle main `8dae28113f7fa19a4446406f492e0c307c4ef0cb` (Main-CI 39857714825: native-smoke grün). Release-Lauf 39859560733: Signatur, Updateprobe .27 → .28, Veröffentlichung.
APK SHA-256 `a8a4de0e…d424a647` (7.446.584 Bytes), AAB `dcd69685…6055641b9` (7.267.253 Bytes), unabhängig geladen, gleich SHA256SUMS.
Geschenk- und Updateseite auf .28 umgestellt. Tablet nicht gemessen.

**Inhalt .28 (Klaus 2026-10-22):** Explorer als echter Ordnerbaum (E-Mails › Absender ›
Mail › Anhänge, jede Datei einmal; Handy eine Ebene mit Pfad, breit Baum ▸/▾ mit ⊟), ehrlicher Prüfstand („⊘ Original
fehlt · nicht prüfbar“, Zeile über alle Dateien, „Originale suchen“), Prüfbericht in einfachen Worten. Mail: Löschen in
den Papierkorb des Anbieters, ♻ Wiederherstellen, ✓ Kein Spam, Spam in den Spam-Ordner, Zahlen vom Server (STATUS),
Anbieter-Ordner unter „▸ Weitere Ordner“ (`MailEngine.moveTo`, Java nur in CI gebaut). ☰-Menü mit eigenen App-Symbolen
(`native/tool-icons/`). Freischalt-Kasten schlicht; **Herausgeber-Studio erst nach langem Druck (1,5 s) auf „© 2026“
unten in den Einstellungen**, wie bei den anderen Studios; Käuferfeld „Pseudonym“. Version **v1.0.28** klein neben dem Namen (`versionName` 1.0.0-preview.28,
Code 28). [Ordnerbaum/Prüfstand/Papierkorb](docs/ORDNERBAUM-PRUEFSTAND-PAPIERKORB.md),
[Werkzeuge](docs/WERKZEUGE-UND-FREISCHALTUNG.md).

**Vorschau .27 veröffentlicht (2026-10-22).** [APK .27](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.27/Private-Brain-Pro-0.1.0-preview.27.apk) über die vorhandene App installieren; daneben `.aab`.
PR #64, VersionCode 27, Quelle main `7530505d08f8409498972061e4a66295993340ad` (Main-CI 39807480053 Versuch 2 grün inkl. native-smoke; Versuch 1 hing in „Browser-Engine installieren“ für WebKit). Release-Lauf 39818777974: Signatur, Updateprobe .26 → .27, Veröffentlichung.
APK SHA-256 `8011f622…5bc52a9c` (7.375.750 Bytes), AAB `dde15fd6…00744481b` (7.195.337 Bytes), gleich SHA256SUMS.
Enthält: 🧠 Passwort-Probe und 🧩 Ersatzschlüssel fürs Studio. Tablet nicht gemessen. Lehre: ein Neustart der Main-CI setzt
`native-smoke` zurück, der Release-Gate verlangt es grün; erst nach dem Neustart-Lauf veröffentlichen.
Geschenkseite für Jens mit allen Apps: `https://claude.ai/artifact/XPEQpCH7axafiTRB7y1RB7`. Nächste Sitzung: [Windows](BRIEF_NACHFOLGE_2026-10-22_WINDOWS.md).

**Vorschau .26 veröffentlicht (2026-10-22).** [APK .26](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.26/Private-Brain-Pro-0.1.0-preview.26.apk) über die vorhandene App installieren; daneben `.aab`.
PR #63, VersionCode 26, Quelle main `e21b286ff9773580505fd4665f7405ede67a6855` (Main-CI 39801158046 grün inkl. native-smoke). Release-Lauf 39803351849: Signatur, Updateprobe .25 → .26, Veröffentlichung.
APK SHA-256 `824497dd…af4de30b` (7.372.114 Bytes), AAB `24757fe7…dd937c4ca` (7.191.695 Bytes), gleich SHA256SUMS.
Enthält: ☰ Werkzeuge (Pinnwand, Such-Tool), Freischalt-Codes mit Herausgeber-Studio, neues hellgraues Logo. Tablet nicht gemessen.

**🧠 Passwort-Probe und 🧩 Ersatzschlüssel fürs Studio (Klaus 2026-10-22, für .27):** etwa alle 28 Tage fragt die App
auf Klaus' Gerät nach dem Studio-Passwort (nur prüfen, nichts ins Netz); „Jetzt zur Probe eingeben“ im Studio. Der
Studio-Schlüssel lässt sich in 5 Teile `JT3v5-…` teilen (JasonLib), 3 holen ihn mit neuem Passwort zurück, nur passend
zum vorhandenen Schlüssel. Klaus' Termux-Tresore (`pbpro-`/`wfpdf-freigabe-neu.age`, age -p, neu verschlüsselt
2026-10-22, offene Kopien entfernt) bewahren `PB_SIGNING_UNLOCK`/`WF_PDF_SIGNING_UNLOCK`; nie neu erzeugen.
[Details](docs/WERKZEUGE-UND-FREISCHALTUNG.md#herausgeber-studio-nur-klaus).

**Vorschau .25 veröffentlicht (2026-10-22).** [APK .25](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.25/Private-Brain-Pro-0.1.0-preview.25.apk) über die vorhandene App installieren; daneben `.aab`.
PR #60–#62, VersionCode 25, Quelle main `edf76aa70d30a98ba5bbfdc327544dd7b2264378` (Main-CI grün inkl. native-smoke). Release-Lauf 39773902642: Signatur, Updateprobe .24 → .25, Veröffentlichung.
APK SHA-256 `09e37ee1…b985b4a735` (6.220.958 Bytes), AAB `b26970bb…58754e7d` (6.034.985 Bytes), gleich SHA256SUMS.
Enthält: Prüfung beim Hinzufügen mit Befund je Datei, Marken, „Alle prüfen“, Mail-Anhänge im Speicherort geprüft
(`native/native-check.js`), pdf.js unter `vendor/pdfjs/`, Explorer nach Art, Originale wiederfinden, 🎤 in Textfeldern,
Google-Vision-Knöpfe, Diagnose versteckt (7 Tipps auf die Versionszeile). Text in Bildern noch ungeprüft. Tablet nicht gemessen.

**Logo neu (Klaus 2026-10-22, für .26):** wie Workflow PDF Pro: außen hellgrau `#a3a6ad`, zur Mitte weicher heller
Verlauf, ohne gemalten Rahmen; 3D-Motiv unverändert. Vorlage `artwork/private-brain-pro-grey.png`, gebaut von
`tools/native/icon/make-pro-icon.py` aus `private-brain-pro-light.png`; Größen über `export-pro-icons.mjs`. Adaptives Icon:
Hintergrund `#a3a6ad`, Vordergrund `inset 13%`. Grenze: feiner heller Glasrand (1–2 px) um die Kugeln.

**🧰 Werkzeuge und 🔑 Freischalt-Codes (Klaus 2026-10-22, nach .25):** ☰ → Werkzeuge; Pinnwand (Kimboard) und Such-Tool
(Kimseek) laufen im App-Fenster, Dateien daraus gehen ins Einlesen. Freigabe je Käufer per signiertem Code aus dem
Herausgeber-Studio; Klaus' öffentlicher Schlüssel fehlt noch in `native/license-keys.json`. Tools nur über
`tools/native/vendor-apps.mjs` kopieren, nie in `apps/` von Hand ändern. [Details](docs/WERKZEUGE-UND-FREISCHALTUNG.md).

**Vorschau .24 veröffentlicht (2026-10-22).** [APK .24](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.24/Private-Brain-Pro-0.1.0-preview.24.apk) über die vorhandene App installieren, nicht deinstallieren; daneben `.aab` für Google Play.
PR #58, VersionCode 24, Quelle main `18a2edc38c42b4562c169603437cc4e5e8dcec22` (Main-CI 39711900162 grün inkl. native-smoke). Release-Lauf 39714226568: Signatur, Updateprobe .23 → .24, Veröffentlichung.
APK SHA-256 `ac255ddd…caf8d21f` (5.791.582 Bytes), AAB `f10fe265…293548fe` (5.605.275 Bytes), beide gleich SHA256SUMS. Neu: Links „Mistral-/Google-Schlüssel holen“ neben dem KI-Schlüssel (`native/native-keys.js`). Tablet nicht gemessen.

**Klaus' Test .23 am Tablet (2026-10-22), Reparaturen für .24:** Modell laden klappt am Tablet. 🎤: die WebView meldet
`webkitSpeechRecognition`, verweigert es aber („Mikrofon nicht verfügbar oder abgelehnt“) → in der App immer Androids
Sprachfenster (`native-speech.js`). Mehrere Mails löschen/verschieben dauerte Minuten (je Mail eine Anmeldung) → ein
Aufruf, eine Verbindung (`MailEngine.actions`, Route `messages/batch/action`, je 200). „Bedeutungssuche“ führt, solange
das Modell fehlt, direkt zum Schalter in den Einstellungen. Gmail: „Löschen“ verschiebt in den Ordner mit `\\Trash`
(Gmails Papierkorb); ob Klaus' 50 Mails dort liegen, ist am Gerät noch zu sehen. Probe-IMAP-Server kann kein MOVE:
Sammel-Verschieben nur im Browser-Test geprüft.

**Vorschau .23 veröffentlicht (2026-10-21).** [APK .23](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.23/Private-Brain-Pro-0.1.0-preview.23.apk) über die vorhandene App installieren, nicht deinstallieren; daneben `Private-Brain-Pro-0.1.0-preview.23.aab` für Google Play.
PR #56, VersionCode 23, Quelle main `8ee68c64ada630f63d7ca450be16faf265e87e2b` (Main-CI 39661901310 grün inkl. native-smoke mit echtem Modell-Download und Offline-Start). Release-Lauf 39664148878: Signatur, Updateprobe .22 → .23, Veröffentlichung.
APK SHA-256 `bc4d52ad…cf19be3` (5.788.208 Bytes), AAB `97aeddaa…1dda5192` (5.601.799 Bytes), beide gleich SHA256SUMS. Tablet nicht gemessen.

**Bedeutungs-Modell per Schalter, App Bundle (Klaus 2026-10-21, für .23):** Einstellungen → „🧠 Modell für die
Bedeutungssuche“ lädt ~155 MB nativ in den App-Speicher (zuerst `family-projekt.de/models/`, sonst Hugging Face;
Bibliothek jsDelivr/unpkg; jede Datei per SHA-256 aus `semantic-model.json`), Weitermachen nach Abbruch, Entfernen.
`SemanticModel`, `ProSemanticPlugin`, `native/native-semantic.js`; Modul 03 byte-1:1 über `/models/`. Endet die WebView,
öffnet die App neu und startet das Modell nicht von selbst wieder. Jeder Release trägt zusätzlich ein signiertes
App Bundle `.aab` (gleiches Zertifikat wie die APK, Paket `…pro.preview`) für Google Play.
[Details](docs/BEDEUTUNGSSUCHE-UND-LADEBALKEN.md#stand-für-23-laden-per-schalter-klaus-2026-10-21).

**🤖 KI beim Schreiben (Klaus 2026-10-21, für .23):** Im Schreiben-Fenster gegenlesen oder Entwurf schreiben lassen,
per Mistral-Schlüssel (EU) oder Kopieren fürs eigene Abo. Vorher verdeckt Modul 25 neuen Text, Zitat und Betreff, dazu
Namen aus An/Cc/Bcc und Zitatzeilen, Telefon mit Leerzeichen und alles, was Klaus festlegt (Liste, Vorschläge, markierter
Text). Vorschau „Das sieht die KI“, Halt bei KI-Anweisung, Rückweg mit Rückgängig. `native/native-mail-ai.js`.
[Details](docs/KI-BEIM-SCHREIBEN.md).

**Bedeutungs-Modell fest in der App, Ladebalken in Schritten (Klaus 2026-10-21, für .22):** Das Modell lud in der
Pro-App nie (CSP sperrte jsDelivr). Jetzt bringt der Bau e5-small (118 MB) und transformers.js 2.17.2 mit
(`tools/native/fetch-semantic-model.mjs`, Fingerabdrücke in `semantic-model.json`, auf GitHub streng);
`BundledLibrary` beantwortet Modul 03s jsDelivr-Adresse aus dem APK, Modul 03 bleibt byte-1:1. Einlesen zeigt den Stand
innerhalb einer Datei (`PBImportStep`). **In .22 noch aus** (`enabled: false`): im Emulator stürzte die App beim Laden des Modells ab; Lösung für .23. [Details](docs/BEDEUTUNGSSUCHE-UND-LADEBALKEN.md).

**Teilen an Private Brain Pro (Klaus 2026-10-21, für .22):** Die App steht in Androids Teilen-Liste
(`ACTION_SEND`/`SEND_MULTIPLE`, `ProSharePlugin`, `ShareInbox`, `native/native-share.js`). Geteilte Dateien gehen
durch denselben Import wie „Dateien hinzufügen“ (`signBatch`, 80 MB je Datei, Mail-Exporte bis 200 MB), Text ohne
Datei wird eine Textdatei. Nur `content://` der sendenden App. Tablet nicht gemessen. [Details](docs/TEILEN-EMPFANG.md).

**Vorschau .22 veröffentlicht (2026-10-21).** [APK .22](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.22/Private-Brain-Pro-0.1.0-preview.22.apk) über die vorhandene App installieren, nicht deinstallieren.
Enthält PR #54 (Teilen, Ladebalken in Schritten, KI beim Schreiben), VersionCode 22, Quelle main `64046085730fa56992678e1c5091e2382f360465` (Main-CI 39640944240 grün inkl. native-smoke).
Release-Lauf 39643202428 erfolgreich: Signatur, Updateprobe .21 → .22, Veröffentlichung. Unabhängiger Download: SHA-256 `479abec09a686d9ec46231ec60ea21754054e4f301559b2d2a67aac4e5bd3fa5`, 5.774.747 Bytes, gleich SHA256SUMS.
Bedeutungs-Modell **nicht** enthalten (aus; für .23: Laden per Schalter aus der App, zuerst Klaus' Server, sonst Hugging Face, plus Absturz klären). Tablet nicht gemessen.

**Vorschau .21 veröffentlicht (2026-10-21).** [APK .21](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.21/Private-Brain-Pro-0.1.0-preview.21.apk) über die vorhandene App installieren, nicht deinstallieren.
Enthält PR #53 (Newsletter abmelden, Internet-Lampe, Android-Spracheingabe, ein „Datei auswählen“), VersionCode 21, Quelle main `114989a05e37a7261fbd88a98a97fbdeea29686d` (Main-CI 39627948087 grün inkl. native-smoke).
Release-Lauf 39630287203 (workflow_dispatch, auf Klaus' Bitte) erfolgreich: Signatur, Updateprobe .20 → .21, Veröffentlichung.
Unabhängiger Download: SHA-256 `552fa8d53a026cc339ee1fb4074aaed04d611ae1d15008e333e329d770a98b38`, 5.759.643 Bytes, gleich SHA256SUMS. Teilen an Private Brain Pro **nicht** enthalten (.22). Tablet nicht gemessen.

**Vorschau .20 veröffentlicht (2026-10-21).** [APK .20](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.20/Private-Brain-Pro-0.1.0-preview.20.apk) über die vorhandene App installieren, nicht deinstallieren.
Enthält PR #48–#52 (Alle Konten, Aufräumen, Explorer ↕/Inhalt, Kategorien, flache Knöpfe, rundes Siegel mit Mycel), VersionCode 20, Quelle main `ca2e4dccf39599b65f4de70848ef8bc6595f0e07` (Main-CI 39609980272 grün inkl. native-smoke).
Release-Lauf 39613483028 (workflow_dispatch mit `source_commit`, von dieser Claude-Sitzung auf Klaus' ausdrückliche Bitte gestartet; der Tag-Push war gesperrt) erfolgreich: Signatur, Updateprobe .19 → .20, Veröffentlichung.
Unabhängiger Download: SHA-256 `936649e6faa6eb23af07ed2fa7b5cdef4e884d13f0de68fcb3b1eca2a5c33d14`, 5.749.114 Bytes, gleich SHA256SUMS. Newsletter-Abmelden (PR #53) **nicht** enthalten. Tablet nicht gemessen.

**Mikrofon, Internet-Lampe, Dateiwahl (Klaus 2026-10-21):** 🎤 in der Suche nutzt in der Pro-App das Sprach-Fenster von
Android (`ProSpeechPlugin`, `native/native-speech.js`), nur der erkannte Text kommt zurück. Kleine Lampe oben vor ← → ☰:
grün = Internet erlaubt, rot = getrennt, Tippen schaltet, Hinweis beim Darüberfahren; Menü-Schalter bleibt. Siegel-Start
jetzt 152 px vom Rand (unberührter .20-Startplatz rückt mit). „Original erneut auswählen“ zeigt nur einen Knopf.
405 beim Teilen an Workflow PDF liegt beim Empfänger → Codex-Brief. [Details](docs/MIKROFON-LAMPE-DATEIWAHL.md).

**Newsletter abmelden (Klaus 2026-10-21):** unsichtbares `List-Unsubscribe` (+ RFC 8058 One-Click) wird gelesen; in „🧹 Aufräumen“ ⚡ direkt, ✉ Abmelde-Mail **nur nach Bestätigung**, 🌐 Webseite. Selbst abmelden nur mit Freigabe und nur ⚡ für „Ist Werbung“-Absender; bei Betrugsverdacht nie. [Details](docs/AUFRAEUMEN-NEWSLETTER.md#newsletter-abmelden-klaus-2026-10-21).

**Siegel und Mycel (Klaus 2026-10-21):** nur der **runde Siegel-Knopf** schwebt (Modul 17, byte-1:1), am Knopf
ziehen, oben an der Kopfleiste rastet er ein (`data-sbkim-leiste`), ✕ blendet aus, Rückweg in Einstellungen. Das
**Mycel** ist das Kanon-Fenster `23_rendezvous_ui.js` (byte-1:1, gepinnt) statt `net-widget.js` und öffnet sich **aus
dem Siegel-Fenster** (eigene Pille ausgeblendet, „nicht so viel Platz verschwenden“). Lampen nicht angezeigt. Glue
`native/native-mycel.js`, Probe `tools/native/test-mycel.mjs`. Eigene Identität „Private Brain Pro“ noch offen.
[Bedienung, Abweichungen, Grenzen](docs/SIEGEL-UND-MYCEL.md).

**Knöpfe flach halten (Klaus 2026-10-21):** „flach wie bei Notion, aber nicht ganz so flach, gut lesbar“ – damit
Mails und Dokumente Platz haben, auch am Handy. **Überall** in der Pro-App etwa 28 px, ohne Schatten; unsichtbare
Tippfläche 7 px darüber/darunter (hinter Nachbarn), beim Antippen wächst der Knopf (×1,12). Symbole statt Wörter, wo
allgemein bekannt: Lupe, Zahnrad, ☰ fürs App-Menü, ⟳ fürs Aktualisieren. Neue Knöpfe nicht größer bauen. [Details](docs/EXPLORER-SORTIEREN-UND-INHALT.md#flache-knöpfe-klaus-2026-10-21).

**Ordnen, Sortieren, Suchen (2026-10-21): Plan freigegeben, Grundlage + A1–A4 gebaut, noch keine Vorschau.**
A4: Kategorien per Vorschlag im Explorer (nur Ansicht): [Kategorien](docs/KATEGORIEN-VORSCHLAG.md).
A3: Explorer neueste oben, ↕, „🔎 auch im Inhalt“: [Explorer](docs/EXPLORER-SORTIEREN-UND-INHALT.md).
Nachfolge: [Brief](docs/BRIEF_2026-10-21_nachfolge-ordnen-sortieren-suchen.md). Klaus: GitHub-Kommentare nicht beobachten; CI selbst prüfen.
A2 „🧹 Aufräumen“: Newsletter nach Ablaufdatum, Papierkorb des Anbieters + Rückgängig (`locate` über Message-ID),
Freigabe je Absender, Stern/„Ist wichtig“/zurückgeholte Mails nie automatisch: [Aufräumen](docs/AUFRAEUMEN-NEWSLETTER.md).
Mail → „👥 Alle Konten“: Kopfzeilen und Text aller Konten (12 Monate, keine Anhänge, nur lesen),
Überschreiben statt Doppeln über `Message-ID`, unsichere Zwillinge in „Doppelte“, Bündel nach
Absender (↕), Wortsuche über alle Konten; automatisch beim Öffnen und alle 30 Minuten.
`MailIndex`/`index`/`indexText`, `native/native-mail-index.js`. Echte Konten/Tablet nicht gemessen.
Nächste Abschnitte A5 (Scanner-Übergabe) und A6:
[Plan](docs/PLAN_2026-10-21_ordnen-sortieren-suchen.md), [Bedienung/Grenzen](docs/ALLE-KONTEN-UND-ABSENDER.md).

**Vorschau .19 veröffentlicht (2026-10-21), Nachfolgeversion von .18.**
[APK .19](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.19/Private-Brain-Pro-0.1.0-preview.19.apk) über die vorhandene App installieren, nicht deinstallieren.
Tag `v0.1.0-preview.19` exakt auf main-Commit `418ff2eeced686af8145aecd2d5e82a746a25f18`, VersionCode 19. Enthält PR #44 (Schutz-Prüfstelle) und PR #46 (Versionsnummer), einschließlich der Reparaturen aus .18.
Vollständige Main-CI 39570196725 einschließlich native-smoke grün: 46 Android-Fälle ohne Fehler/Überspringen, 34 Schutz-Simulationen und 18 Ersatzschlüssel-Gegenproben. Release 39575223652: Signatur/Metadaten 119138967179, signiertes Update **.18 → .19** 119141943511 und Veröffentlichung 119142938424 erfolgreich. Daten, Sprache, Offline-Kaltstart, Speicherort-Einstellung und Android-Ordnerauswahl erhalten/geprüft.
Öffentlicher Download im Release-Job mit `cmp` bytegleich zum signierten Artefakt. Zusätzlicher unabhängiger Download stimmt in SHA-256 und Größe mit SHA256SUMS und GitHub-Assetdaten überein; die ausgelieferten Dateien `native-protect.js` und `native-recovery.js` stimmen bytegleich mit der Quelle überein.
SHA-256: `b5851f24eee940078f1cd5805e64e0eb5482ab4d3cdf8e3d83f216ffef6d6604` (5.667.836 Bytes). Originalsignierer ausschließlich in Actions; `PB_SIGNING_UNLOCK` behalten. PWA und geschützte Module unverändert.
Die Schutz-Prüfstelle ist enthalten, bleibt aber ein begrenzter Schutz anhand von Regeln/Listen. Echte Anbieterzugänge und Klaus' Tablet wurden nicht getestet; die dokumentierten Anbieter-/Lizenzgrenzen bleiben bestehen.
[Bedienung und Grenzen](docs/SCHUTZ-VIREN-SPAM-BETRUG.md), [Prüfstand](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-version-19--2026-10-21).

**Vorschau .18 veröffentlicht (2026-10-21): Ersatzschlüssel repariert.**
[APK .18](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.18/Private-Brain-Pro-0.1.0-preview.18.apk) über die vorhandene App installieren, nicht deinstallieren.
Unterer Tresor: echte Android-Dateisicherung der fünf Anteile; Einrichtung erst nach erfolgreichem Export und Bestätigung. Abbruch/Fehler, Passwortwechsel und verspätete Antworten nach Schließen abgesichert. Drei Anteile stellen dessen Passwort wieder her, nicht das getrennte Tablet-/SD-Speicherort-Passwort.
Quelle/Tag `090503e1b4115e0e9bea07359d637b47de0e10e6` (`v0.1.0-preview.18`, Code 18); vollständige Quell-CI 39508996409 mit 41 Android-Fällen und Identitätsprüfung 39508996281 grün. Release 39510666137: signiertes .17→.18-Update 118933109306 und Veröffentlichung 118933930393 erfolgreich.
SHA-256: `6258bbb6d340b0e2404ff02c294bf011f4824b2cbfea5b6487ed8c102f803fa9` (5.637.591 Bytes). Der Release-Job hat den öffentlichen APK-Download mit `cmp` bytegleich zum signierten Artefakt geprüft. Der zusätzliche unabhängige Download stimmt in SHA-256 und Größe mit den veröffentlichten Prüfsummen und GitHub-Assetdaten überein.
Release-Werkzeuge von `235c7b124267e06e3d16fdb550d22cb7c147e2f6` (PR #45, CI 39508757517 mit tatsächlichen Activity-Neustarts in allen drei Phasen). Enthalten: Export-, VaultCode- und Navigationsreparatur; PR #44 **nicht** in dieser APK. Zum .18-Release blieb die Schutzfunktion auf main vorbereitet. PWA/geschützte Module und Originalsignierer unverändert.
[Bedienung/Prüfgrenzen](docs/TRESOR-ERSATZSCHLUESSEL.md), [Release-Nachweis](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-version-18--2026-10-21). Keine Messung an Klaus' Tablet. `PB_SIGNING_UNLOCK` behalten.

**Bauabschnitt 5 in Vorschau .19 veröffentlicht (2026-10-21): Schutz vor Viren, Spam, Betrug.**
Prüfstelle `native/native-protect.js` (`PBSchutz`) mit Einschüben: Regeln für Spam/Betrug
(ohne Netz), MalwareBazaar-/URLhaus-Listen (abuse.ch, persönlicher Auth-Key), VirusTotal
nur Fingerabdruck auf Tipp, Übergabe an Virenscanner-App. Listen, Stand und Schlüssel
**nur** verschlüsselt im Speicherort-Ordner unter `Schutzlisten/` mit lesbaren Namen,
nie im App-Speicher (`Protection`/`ProtectionList`/`ProProtectPlugin`). Automatisch alle
12 h, Gesamtliste nur im WLAN, Internetschalter beachtet. Nie „virenfrei“ schreiben.
Anbieter nicht erreichbar gemessen, Lizenz für Verkauf offen, Tablet nicht gemessen.
[Bedienung, Grenzen, Nachweise](docs/SCHUTZ-VIREN-SPAM-BETRUG.md).

**Vorschau .17 veröffentlicht (2026-10-20).**
[APK .17](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.17/Private-Brain-Pro-0.1.0-preview.17.apk)
über die vorhandene .16 installieren, nicht deinstallieren. Unveränderter Tag
`v0.1.0-preview.17` auf `39e8fae98671870962e70d5263416acd21502e37`;
vollständige Main-CI 39482528010 und Identitätsprüfung 39482529491 grün.
Release 39484440521, Versuch 2: signiertes Update .16 → .17 (Job 118867063256)
mit Daten, Sprache, Offline-Kaltstart, Speicherort-Einstellung und Android-Ordnerauswahl
bestanden; Veröffentlichung 118868309640 erfolgreich. Öffentlicher Download mit
`cmp` bytegleich zum ursprünglichen signierten Artefakt geprüft (5.634.429 Bytes).
SHA-256: `859c0b16c3517527a21deff909767e572603f7818e2c5ce9e8424dfa3ade097c`.
Der erste Versuch scheiterte schon beim .16-Start an einem WebView-Antworttimeout;
unveränderte APKs und Probe bestanden im Diagnoselauf 39491051454 und im Release-Wiederanlauf.
Keine belegte tiefere Ursache und kein geänderter App-Code; keine Prüfung abgeschwächt.
Originalsignierer bleibt ausschließlich verschlüsselt auf main; Freigabe nur in Actions.
Die alten vier Signier-Secrets sind nach Release und Downloadprüfung zur Löschung
freigegeben, wurden von dieser Sitzung aber nicht gelöscht. `PB_SIGNING_UNLOCK` behalten.
[Prüfstand](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-version-17--2026-10-20),
[Release-Ablauf](docs/VEROEFFENTLICHEN.md), [Signierung](docs/SIGNIERUNG-UND-GITHUB.md).
PWA und geschützte Drift-Guard-Module unverändert. Noch keine Messung an Klaus' Tablet.

**Bauabschnitt 1 (Vorschau .17, 2026-10-20): eigener Speicherort mit Passwort.**
Einstellungen → „🔐 Speicherort und Verschlüsselung“: Tablet oder SD-Karte über die
Android-Ordnerauswahl, Passwort nur im nativen Dialog (PBKDF2 600k → AES-256-GCM,
Format PBV1, `VaultCrypto`/`Vault`/`ProVaultPlugin`, Seite `native/native-vault.js`).
Mail-Anhänge bis 1 GiB je Datei werden von Android stückweise in `Anhänge/` gestreamt,
nie durch die WebView; geöffnete Mails, Konten/Entwürfe, Originale und Katalogsicherung
liegen verschlüsselt im Ordner; „Vorhandenen Ordner öffnen“ stellt auf neuem Gerät
wieder her (nur ergänzen, nie überschreiben). Explorer „📎 Mail-Anhänge“ mit „Ganzen
Ordner leeren“ → Mails zeigen „Anhang gelöscht“. Ohne Speicherort bleibt .16-Verhalten.
Prüfen im Ordner, VirusTotal, Senden großer Anhänge, Passwortwechsel: noch offen.
Am Tablet nicht gemessen. [Bedienung, Format, Grenzen, Nachweise](docs/SPEICHERORT-UND-TRESOR.md).

**Private Brain Pro .16 veröffentlicht:** kleinere Navigationsnamen stehen direkt
rechts neben den Symbolen, auch auf dem Handy. Alle acht Ansichten bleiben sichtbar;
bei wenig Platz oder größerer Schrift verteilen sie sich auf flache Zeilen. Suche,
Zähler und Filter sind kompakter; beide Suchmodi passen vollständig in schmale
Fenster. Keine animierten Buttonbreiten beim Fensterwechsel. Tooltips, Zahnrad,
Statuslampen, Ordnerauswahl und App-Internetschalter bleiben erhalten.
[APK .16](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.16/Private-Brain-Pro-0.1.0-preview.16.apk) über die vorhandene App installieren, nicht deinstallieren.
Anwendungscommit `0b7fef62a989be4200c1372df8c229ae7253d6c8` (PR31), Quelle `4d668e9ef122060f9b1d96deab52f6515ae4b61e`;
vollständige CI 39443580790 und 39443590674 bestanden: 319 native
Browser-Gegenproben plus je 101 in Firefox/WebKit, 37 Android-Fälle ohne
Fehler/Überspringen, Web-/Mail-Suiten, Unit, Build und Lint. Signiertes Update
.15 → .16 39443727118 mit erhaltener Sprache, Offline-Kaltstart und erneutem
Einschalten sowie wiederholter Android-Ordnerauswahl bestanden. Veröffentlichung
39445984706; öffentlicher Download bytegleich geprüft.
[Bedienung/Grenzen](docs/BESCHRIFTUNGEN-UND-ORDNER.md),
[Bilder](docs/design/compact16/README.md),
[Nachweis](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-version-16--2026-10-20).
Plattformen: Oberflächentests in Chromium, Firefox und WebKit unter Linux;
keine echten iOS-/Windows-/macOS-/Samsung-/DeX-Gerätetests. Installierbar ist
weiterhin Android. Native iOS-/Desktop-Ausgaben und deren Geräteadapter fehlen.
Die unabhängige PWA bleibt unberührt. Google-Konto/Client nicht neu registrieren.
Der getrennte Speicher-/Quarantäne-/Modell-Auftrag bleibt offen.

**Private Brain Pro .15 veröffentlicht:** kurze Namen in der Navigation, sichtbare
Tooltips, kleinere anklickbare Dashboard-Kacheln und ein echtes Zahnrad.
Alle acht Ansichten bleiben direkt sichtbar, auf dem Handy in zwei flachen Zeilen.
Android-Ordnerauswahl bleibt nach „Nicht mehr zeigen“, Abbrechen und Neustart
bedienbar. Neue zusätzliche Ablagekopien werden geprüft und überschreiben keine
vorhandenen Dateien; alte Originalkopien/Katalogeinträge bleiben beim Wechsel.
Die großen Hinweisboxen stehen klein unter dem Einwurf. Der Mail-Ladehinweis
unterscheidet Abruf, Ansicht und tatsächliche Regelprüfung; kein vollständiger
Virenscanner. [APK .15](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.15/Private-Brain-Pro-0.1.0-preview.15.apk) über die bestehende App installieren, nicht deinstallieren.
Anwendungscommit `161e9156d46b9b36007cedc322881d124f802ed2` (PR29), vollständige CI 39436653702
mit 275 Browser- und 37 Android-Fällen bestanden. Signiertes Update .14 → .15
39437954389 einschließlich echter Android-Ordnerauswahl nach ausgeblendetem
Hinweis, Offline-Kaltstart und erneutem Einschalten bestanden. Veröffentlichung
39438829136, öffentlicher Download bytegleich geprüft.
[Bedienung/Grenzen](docs/BESCHRIFTUNGEN-UND-ORDNER.md),
[Bilder](docs/design/compact15/README.md),
[Nachweis](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-version-15--2026-10-20).
Die Zusatzablage ist noch keine passwortverschlüsselte externe Ablage. Keine
automatische Ordnersynchronisierung; Wechsel gilt für zukünftige Kopien.
Der getrennte Speicher-/Quarantäne-/Modell-Auftrag bleibt offen. Mailfunktion am
Gerät wurde vom Nutzer bereits bestätigt; keine neue Google-Registrierung nötig.

**Private Brain Pro .14 veröffentlicht:** kompakte Symbolleisten und echter
App-Internetschalter im App-Menü, in beide Richtungen und nach Neustart erhalten.
[APK .14](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.14/Private-Brain-Pro-0.1.0-preview.14.apk) über die vorhandene App installieren, nicht deinstallieren.
Anwendungscommit `31a27eeba707cad4f4752ceccfd3c0e0b49a50e1` (PR27), vollständige CI 39425363587
mit 231 Browser- und 34 Android-Fällen erfolgreich. Signiertes Update .13 → .14
39425723720 einschließlich Offline-Kaltstart und erneutem Einschalten bestanden.
Veröffentlichung 39427132118, öffentlicher Download bytegleich geprüft.
[Bedienung](docs/KOMPAKTE-ANSICHT-UND-OFFLINE.md),
[Nachweis](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-version-14--2026-10-20).

**Neuer Stand .14:** Kompakte Symbolleisten nach Outlook-Vorbild, auch in der
Handyansicht. Offline-Informationshinweis entfernt. Echten App-Internetschalter im
App-Menü in beide Richtungen implementiert; Konten/Entwürfe und Betriebssystemnetz
unverändert lassen, niemals automatisch Mails erneut senden. Details und Grenzen:
[Kompakte Ansicht und Offline](docs/KOMPAKTE-ANSICHT-UND-OFFLINE.md).

**Private Brain Pro .13 veröffentlicht**, ohne „Test“ im Appnamen.
[APK .13](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.13/Private-Brain-Pro-0.1.0-preview.13.apk) über die bestehende App installieren, nicht deinstallieren.
Anwendungscommit `a5440d3bb01977a762f4e40ab2c170a8f14c37e6` (PR24), vollständige CI 39415063064
mit 31 Android-Fällen erfolgreich; signiertes Update .12 → .13 39415186477
mit Pro-Namen, erhaltener Spracheinstellung und Rückwegen bestanden.
Veröffentlichung 39416838139, öffentlicher Download bytegleich geprüft.
Google-Branding bereits Pro laut Nutzerbildern; vorhandener Client und Testnutzer
bleiben gültig. [Name und Google](docs/APP-NAME.md),
[Nachweis](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-version-13--2026-10-20).

**Nutzerauftrag ab Version .13:** App sichtbar **Private Brain Pro**, ohne „Test“.
Paketkennung und Signatur unverändert lassen, bestehende App aktualisieren.
Google-Branding heißt laut Bildern bereits Pro; keine neue Registrierung nötig.
Google-Testnutzerstatus nicht automatisch auf Produktion umstellen.
[Name, Installation und Google](docs/APP-NAME.md).

**Vorheriger Stand, 2026-10-20: Vorschau .12 mit sieben Anbietervorlagen veröffentlicht.**
.12 enthält sieben native Vorlagen und erhält die Googlemail-/Kontowechsel-Reparatur
aus .11. 31 native Fälle und signiertes Update .11→.12 bestanden.
Der Nutzer hat ein gespeichertes Google-Konto und eigene Serverordner gezeigt;
Nachrichtenabruf und Versand am Gerät sind weiterhin offen. Nicht pauschal ein
neues Google-Projekt oder Konto anlegen lassen. Neu: WEB.DE, GMX, Yahoo und IONOS
sind als native Vorlagen verfügbar; Microsoft mangels eigener Registrierung zunächst
nur vorbereiten, ohne Passwortlogin oder behauptete fertige Verbindung.
[Anbietervorlagen/Microsoft](docs/MAIL-ANBIETER.md),
[Google-Diagnose](docs/GMAIL-RUECKGABE-DIAGNOSE.md),
[Prüfstand](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-vorschau-12--2026-10-20),
[Übergabe](BRIEF_NACHFOLGE_2026-10-20_gmail.md). Ältere Zwischenstände unten historisch.

**Nächster Auftrag (2026-10-20):** eigener Speicherort (SD-Karte/Tablet, Passwort-verschlüsselt), Quarantäne für Mail-Anhänge bis 1 GB, Bedeutungssuche mit Modell im APK, Sicherheitspaket, Mycel/Siegel nach aktuellem Kanon (oben verankern, minimieren, ausblenden) mit eigener Identität, Vorbereitung Viren-/Spam-/Scam-Schutz (Scanner-Schnittstelle) — Stand .16 abgeglichen — [Brief](docs/BRIEF_2026-10-20_speicherort-quarantaene-suche-sicherheit.md). Nutzer 2026-10-20: Mailabruf und -versand funktionieren am Gerät in jede Richtung, auch mit Anhang.

**Kurz-Verfassung.** Netzweites steht in **Sage-Protokol**; hier steht nur, was eine
Sitzung wissen muss, **bevor** sie hier etwas anfasst.

## Veröffentlichter Pro-Verbund, 2026-11-02

Der Nutzer hat den Verbund mit Familienakte einschließlich Windows, geprüfter
Main-Übernahmen und Updates freigegeben. Der Gesamtauftrag wird im Familienakte-Repository
protokolliert; das Geschenk entsteht erst nach dem Bau. Erster abgesicherter PB-Abschnitt:
[Teileingang und Prüfgrenzen](docs/PRO-VERBUND-EINGANG.md). Fehlgeschlagene Importe
bleiben erhalten, Quittung erst nach Katalogabschluss und frisch geprüften
Originalbytes. Keine Änderung von Appkennung oder Datenbanknamen.

Der übernommene Abschnitt verbindet den gemeinsamen Tresor unabhängig von der eigenen
Ablage, mit quittiertem Hin-/Rückweg und erhaltenen Sicherungsquittungen auf Android
und Windows: [Umfang und Prüfgrenzen](docs/PRO-VERBUND-NATIV.md).
**Private Brain Pro 1.0.44 ist auf beiden Plattformen veröffentlicht.**
Main-Prüfungen, signiertes Android-Update und tatsächliche App-Paare mit Familienakte
bestanden. [Veröffentlichung, Downloads und Grenzen](docs/PRO-VERBUND-VEROEFFENTLICHUNG-1.0.44.md).
Die historischen Versionsangaben oben werden dadurch ergänzt. Diese Veröffentlichungen
nicht erneut auslösen; persönliche Geräte folgen im Nutzertest.

## Was dieses Repo ist

**Private Brain** ist Klaus' **fokussiertes Zusammenführungs-Repo** (Entscheid 2026-07-16):
hier läuft alles zusammen, was ein **privates, offline betriebenes „zweites Gehirn"** ausmacht.

- **Die Box / der private Raum:** eine offline-fähige PWA, durch die man einmal **alle eigenen
  Daten** (Mails, Dokumente, Fotos, Notizen) laufen lässt. Sie liest jede Datei **einmal**,
  **signiert** sie, behält nur einen winzigen **Bedeutungs-Katalog** (Vektor + Steckbrief +
  Zeiger aufs Original) und lässt die **Originale unangetastet**. Danach: **semantische,
  kombinierende Suche** über gemischte Daten. Drei Vertrauens-Säulen: *liest nur · schlägt vor ·
  bewegt nichts.*
- **Herkunft:** das lauffähige Fundament ist **byte-kopiert aus Company-Brain** (v0.1) und für
  die **Privatperson** umgewidmet. Company-Brain und alle anderen Repos **bleiben unangetastet** —
  nur Private Brain wird gebündelt/gebaut.
- **Zugleich ein SBKIM-Endknoten:** eigene Identität, DB-Schublade `sbkim_privatbrain`,
  optionale server-lose Verbindung (Modul 23), Standard **aus** (offline-first).
- **Positionierung:** *„kein großes Unternehmen dahinter, in Heimarbeit gebaut"* — der
  Vertrauens-Keil für Menschen, die den großen Namen (Microsoft & Co.) nicht mehr trauen.

## Sprache, Befehle, Design

Seit dem Umbau vom 2026-10-19 sind Suche (Startseite), Dateien hinzufügen und Explorer
die drei Hauptseiten. Gemeinsame Navigation und lokale Kopienablage stehen in
`assets/workspace.js`/`.css`. Das bestehende Design und die vier Sprachen bleiben
verbindlich. Kopien werden nur nach Wahl eines lokalen Ablageordners geschrieben;
Browser ohne Ordner-API dürfen keinen dauerhaften Gerätezugriff vortäuschen.
Details und Prüfgrenzen: `docs/BRIEF_2026-10-19_suche-ablage-explorer.md`.

Das ergänzende **Postfach** verwendet den Sende-Prüfer-Aufbau in
`assets/mail-workspace.js`/`.css`. Modul 25 und die neuen Anhang-/Format-/HTML-Prüfer
sind bytegleich kopiert und gepinnt; nie hier abwandeln. Lokale Ordner sind keine
IMAP-Ordner, Export ist kein Versand, Vormerken kein Senden. Die zusätzliche optionale
Anbindung in `assets/live-mail.js`/`mail-service/` spricht dagegen echte IMAP-/SMTP-Server
über einen privaten HTTPS-Dienst an (Hetzner, Telekom). Sie ist opt-in, ohne Konten
standardmäßig getrennt; Kontozugangsdaten niemals in Git, localStorage oder Logs.
Betrieb und Grenzen: `docs/MAIL-DIENST.md`. Nach unklarem Versandresultat niemals
automatisch wiederholen; die serverseitige Kennung bleibt dauerhaft gespeichert. Beim KI-Weg nur den
verdeckten Text und ausschließlich den Schlüssel des ausgewählten Anbieters
weitergeben; die Zuordnung bleibt lokal. Gegenprobe:
`python3 tools/gegenprobe-mail-workspace.py` (nur Wegwerfkopien).

- Doku auf **Deutsch**, Code-Bezeichner auf **Englisch**. Datum `YYYY-MM-DD`.
- **UI-Sprachen:** Deutsch · English · Русский · Polski (DE/EN/RU/PL).

```bash
npm install     # einmalig: playwright-core (Chromium ist im Environment vorhanden)
npm test        # Beweis: Drift-Guard (8 Module byte-1:1) + 6 headless e2e-Suiten
npm run serve   # python3 -m http.server 8000  → http://localhost:8000/
```

## Design-Vorgabe (Klaus 2026-07-16)

- **Optik angelehnt an das Warenwirtschafts-Dashboard** von Perfect-Skin-Fashion
  (`warehouse.html`) + die Design-Sprache von Alis-Moderaum: dunkle Karten, KPI-Kacheln
  (`.tile`, Regenbogen-Kante), Emoji-Tab-Leiste, Status-Pills, `data-theme` am `<html>`.
- **Nur** Hell/Dunkel-Umschalter (zwei Themes) **+ Hard-Reload-Knopf** — kein weiterer
  Design-Umbau ohne Auftrag.
- **Warenwirtschaft als Ordnungs-Metapher:** jede Datei = ein „Artikel" (Pfad, Kategorie,
  Status neu/gepflegt/archiviert, Tags), jede Sortier-/Pflege-Aktion = ein **Journal**-Eintrag.

## Was hier leicht kaputtgeht

- **Kopieren, nicht klonen.** Die byte-1:1 übernommenen Module
  (`modules/01,02,03,04,05,05b,23,noble-secp256k1`) werden **nicht abgewandelt** — der
  Drift-Guard (`tools/drift-guard.mjs`, Teil von `npm test`) wacht per SHA-256.
  Reift ein Modul, wird es **in Sage gepflegt und neu kopiert**. App-eigener Klebstoff
  (`rendezvous-init.js`, `index.html`) ist frei.
- **DB-Suffix `privatbrain` nie ändern** — geteilter Origin auf GitHub Pages, sonst
  kollidiert der Datenbestand mit Geschwister-Apps.
- **Der Gerätename** wird vom app-eigenen Glue ins Verbinden-Panel gehängt — hier
  `rendezvous-init.js`, **nie** in eine byte-kopierte Panel-Datei.
  Regel: [NETZWEIT § 2](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md).
- **Echte Krypto.** AES-256-GCM / PBKDF2-SHA256 600k (WebCrypto), Ed25519
  (`node:crypto`). Das semantische Modell ist bis zu Klaus' Browser-Lauf klar als
  Stub markiert, wo nötig.
- **Offline.** Keine CDNs, keine Laufzeit-Abhängigkeiten im Browser. Fremde Origins
  (bewusst freigeschaltete EU-KI) nur nutzer-ausgelöst.

## Stufen-Fahrplan (Klaus 2026-07-16, alle bestätigt)

| Stufe | Was | Stand |
|---|---|---|
| 0 | Fundament aus Company-Brain kopiert + umgewidmet + Dashboard-Optik + DE/EN/RU/PL + Hell/Dunkel + Hard-Reload | in Arbeit |
| 1 | Verschlüsselung des Katalogs/privater Texte (JasonLib-Tresor / Modul 20) | geplant |
| 2 | **Mail-Import** (Gmail-Takeout `.mbox`/`.eml`, offline) — der Unterschied zu NAS | geplant |
| 3 | Bild-Verstehen-Stufe (Bild→Text→Sinn, Late-Fusion; Florence-2 via Transformers.js) | geplant |
| 4 | Kombinierende Mehrschritt-Suche (Urlaub → ähnliche Orte → Reisebüro-Angebot) | geplant |
| 5 | Selbstlernende Sortierung aus Korrekturen (Classification-by-Retrieval, kein Training) | geplant |
| 6 | Optionale Freunde-Verbindung server-los (Modul 23, Default aus) | geplant |
| 7 | Später: echte Offline-Box (lokales Relais + lokales Modell + lokaler Richter-Slot) | geplant |

## Test & Ehrlichkeit über den Zustand

- **Headless `npm test`** bestätigt die Motor-Logik — unser Beweis.
- Die **App** ist erst „grün", wenn **Klaus sie im Browser angesehen** hat. Solange das
  aussteht: ehrlich **„ungeprüft, wartet auf Klaus' Browser-Lauf"**.
- **Hard-Reload** nach jedem Pull — Service-Worker und HTTP-Cache sind hartnäckig.
- **Plan-vor-Code:** erst Pflichtlektüre, dann ein kurzer Plan an Klaus, bevor größere
  Bauten starten. Gibt Klaus ausdrücklich einen Freibrief, entfällt das im
  freigegebenen Umfang. **Keine stillen Workarounds.**

## Branch

Entwicklung auf dem **für die Sitzung vorgegebenen Branch** (steht im ersten Prompt).
Ein Commit pro abgegrenzter Aufgabe, sprechende Nachricht auf Deutsch.

> Bis 2026-08-22 stand hier ein fest verdrahteter Branch-Name aus einer alten
> Sitzung. Er stand gegen den Branch, den die Sitzung tatsächlich vorgegeben
> bekommt — wer der Datei folgte, pushte ins Leere.

---

## 🌐 DAS MYCEL-FENSTER SPRICHT DEUTSCH UND ENGLISCH (Klaus 2026-09-16)

Klaus: *„Private Brain soll zweisprachig werden … der Zweisprach-Modus für Mycel
und für das Siegel."*

**Das Siegel war schon zweisprachig.** `modules/16_siegel.js` ist byte-1:1 aus Sage
und trägt seit dem Modul-15/16-Rollout eine eigene `TEXTE.en` — ebenso 15 und 17.
Nachgemessen, nicht angenommen:

| Modul | byte-1:1 mit Sage | eigene EN-Tabelle |
|---|---|---|
| 15 Membran · 16 Siegel · 17 Widget | ✔ | ✔ |
| 23 Rendezvous | ✔ | — (trägt keine Anzeigetexte) |

**Offen war das Mycel-Fenster** — `modules/net-widget.js`, 838 Zeilen app-eigener
Klebstoff, **null** Übersetzungs-Treffer. Es trägt jetzt dieselbe Mechanik:
schlüssellos, der deutsche Satz IST der Schlüssel, **98 Einträge**.

⚠ **WARUM EINE EIGENE TABELLE.** Die Kanon-Module sind byte-1:1-Kopien, ihre `TEXTE`
sind modul-intern. Modul 16 hat aus demselben Grund eine eigene. Dieses Fenster ist
app-eigen — seine Sätze gehören ihm.

### ⚠ DER FUND, AUF DEN ES ANKAM: das Panel wird beim LADEN gebaut, nicht beim Öffnen

`T()` wirkt in dem Augenblick, in dem ein Text **entsteht**. Wer danach die Sprache
umschaltet, bekommt die alten Sätze. **Gemessen im echten Browser:** mit
`<html lang="en">` nach dem Laden stand das Fenster **vollständig auf Deutsch** —
obwohl Tabelle und `T()` tadellos waren.

⚠ **EIN WÄCHTER AUF DIE TABELLE HÄTTE DAS NICHT GESEHEN.** Er liest den Quelltext;
hier ging es um den Schirm. Gefunden hat es die **Browser-Hälfte** der Probe.

**Was jetzt gilt:** ein `MutationObserver` auf `<html lang>` mountet das Fenster über
**dieselbe** `mountFlying()` neu. Ein zweiter Nachtrage-Weg wäre eine zweite Fassung
derselben Beschriftungen, und zwei Fassungen laufen auseinander. Getippte Frage und
Gerätename werden gerettet; Auf/Zu, Lage und Erklär-Zustand liegen im `localStorage`,
die Verbindung lebt in Modul 23 — nichts davon wird angefasst.

### ⚠ UND DIE RETTUNG HAT PROMPT EINEN DEUTSCHEN SATZ ZURÜCKGEHOLT

Die gerettete Statuszeile ist selbst übersetzt. Wörtlich hinübergereicht stand
„Noch nicht verbunden." mitten in der englischen Oberfläche — **genau die halb
übersetzte Tafel**, gegen die alles hier gebaut ist. Gefangen hat es der Wächter
„KEIN deutscher Tabellen-Satz bleibt stehen", nicht das Nachdenken. Sie wird jetzt
erst **nach Deutsch normalisiert** (`nachDeutsch()`) und dann neu übersetzt — das
trägt **beide** Richtungen.

⚠ **BENANNTE GRENZE:** eine Zeile aus Bruchstücken **und** einem Knoten-Namen
(`✓ Antwort von „Kimboard" — siehe unten.`) steht in keiner Tabelle und behält ihren
Wortlaut bis zur nächsten Aktion. Sie zu zerlegen hieße raten.

⚠ **BENANNTE GRENZE: die App kennt VIER Sprachen, der Kanon zwei.** Bei `lang="ru"`
und `lang="pl"` fällt das Fenster — wie Modul 15 und 16 — fail-soft auf **Deutsch**
zurück, nicht auf Englisch. Das ist die Entscheidung des Kanons; sie hier anders zu
treffen hieße, dass das Fenster etwas anderes spricht als das Siegel daneben.
**In beide Richtungen bewacht.**

### ⚠ Zwei Fehler im eigenen WERKZEUG, keiner im Code

| Was | warum es nichts maß |
|---|---|
| `[^,]*` im Umschließ-Muster | **die Klasse überspringt Zeilenumbrüche.** Ein gieriger Treffer verschluckte mehrere Zeilen und übersprang die Stellen darin — 14 Beschriftungen blieben unübersetzt, darunter der ganze Erklär-Absatz des Fensters. Gefangen hat es der Verwaisten-Wächter |
| die Anker-Prüfung der Gegenprobe | sie zählte den Anker **nach** dem Eingriff. Ein Ersatztext darf den Anker enthalten (Einfügungen tun das) — zwei tadellose Fälle meldeten sich als „toter Anker". Gemessen wird jetzt, **ob sich die Datei wirklich geändert hat** (PWA-Toolpoint-Lehre) |

### Geprüft

```bash
node tools/e2e-netwidget-sprache.mjs          # echter Browser, DE · EN · EN→DE · RU
bash tools/gegenprobe-netwidget-sprache.sh    # Wegwerf-Kopie, node_modules verwiesen
```

Zuletzt gemessen (2026-09-16): **17 grün · 0 rot** · Gegenprobe **9 gefangen ·
0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**. Beide Rückgabewerte
**direkt** gelesen, nicht hinter einer Pipe.

✅ **`npm test` LÄUFT SEIT DEM 2026-10-13 WIEDER BIS ZUM ENDE.** Hier stand:
*„`tools/e2e-siegel.mjs` hat vier vorbestehende Rote (Andock-Wizard-Injektion) … die
Kette hängt an `&&`, deshalb laufen die drei Proben dahinter gar nicht."*

**Die Ursache lag in der Probe, nicht im Code.** Seit A18 (#87, 2026-09-14) legt der
Kanon-Wizard (`assets/sbkim-andock-wizard.js`) seine Elemente als `sbkim-si-*` an.
#87 hat in der Probe nur das Präfix der vier Schritte (`sbwiz-`) nachgezogen; die fünf
Element-Kennungen (`pb-ident-open`, `pb-semantik-block`, `pb-semantik-resign`,
`pb-schutz-block`, `pb-ident-wizard`) blieben stehen. Der Wizard war da, die Probe sah
ihn nicht. *Ein Umzug macht jeden Wächter tot, der auf die alte Stelle zeigt.*

Gemessen: `e2e-siegel` **16 bestanden · 0 fehlgeschlagen**. Von Hand gegengeprüft in
einer Wegwerf-Kopie: ohne die Wizard-Zeile werden genau die vier Zeilen rot, ohne den
Semantik-Block nur dessen eine. `npm test` gibt **0** zurück; die drei Pinnwand-Proben
laufen mit (57 · 21 · 15 grün) — direkt gelesen, nicht hinter einer Pipe.

⚠ **Cache-Bump:** `net-widget.js` steht im Vorrat von `sw.js` → `CACHE` v63 → **v64**,
**gegen `origin/main` geprüft**, nicht gegen die eigene Datei (NETZWEIT § 3a: zwei
Sitzungen haben schon einmal dieselbe Nummer vergeben).

## Netzweit — gilt in jedem Repo, steht in Sage

Freibrief zum Selbst-Mergen · Gerätename im Verbinden-Panel · frisch von
`origin/main` vor jeder Arbeit · Ton (Klaus ist kein Programmierer: Deutsch,
Einzelschritte, keine Terminal-Kommandos wo ein Knopf reicht) · kein PII ·
Ehrlichkeit: **[`Sage-Protokol/docs/NETZWEIT.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md)**

Verbindliche Verträge: **[`INTERFACES.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/INTERFACES.md)**. Die Fallen beim
Abzweigen und Veröffentlichen: **[`LEHREN.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/LEHREN.md)**.

```bash
git fetch origin --quiet && git checkout -B <branch> origin/main
git push -u origin refs/heads/<branch>:refs/heads/<branch>
git diff --stat origin/main origin/<branch>     # leer = der PR wäre leer
```

> Die alte Fassung dieser Datei steht vollständig in
> [`docs/archiv/CLAUDE-2026-08-22.md`](docs/archiv/CLAUDE-2026-08-22.md).


## 🛡 Prüfliste vor dem KI-Richter (Sage Bau 04.J, 2026-10-14)

Modul 04 kommt neu aus dem Kanon (Sage #1082). Der Richter prüft die Suchfrage und jede fremde Antwort mit der Prüfliste (`pruefer-mail.js`). Fehlt die Liste, läuft er nicht. Eine Antwort, in der eine Anweisung an eine KI steht, geht nicht an die KI. Sie bekommt „gefahr“ und `ausgeschlossen: "ki-anweisung"`.
`modules/pruefer-mail.js` ist neu. Die Datei ist byte-1:1 und im Drift-Guard gepinnt; `index.html` lädt sie direkt nach 04, und sie steht im Vorrat. Gemessen: `npm test` Rückgabe 0; im Browser ist `prueflisteGeladen` true. ✅ Das Mycel-Fenster ist seit Sitzung 2 gemessen (Abschnitt unten). Hier stand: *„Im Code nachgesehen, nicht im Browser gefahren: das Mycel-Fenster zeigt einen ausgeschlossenen Treffer mit ⚠️ (sicherheit „gefahr“) und der Begründung.“* Cache v70. Am Tablet nicht gemessen.

## 🧽 Reinigung und Prüfung vor der KI (Klaus 2026-10-14, Sitzung 2 von 4)

Vorbild sind Workflow PDF #112/#113 und die Rezeptbücher (Klaus' Antworten dort: „Seiten als Bild“, „einmal anhalten“).
Privat-Brain hat **vier eigene KI-Wege**. Bis hierher ging dort alles ungeprüft hinaus:

| Weg | vorher | jetzt |
|---|---|---|
| 🖼 Bild-Beschreibung (Mistral pixtral) · Mistral OCR · Google Vision | ein Foto bis 1024 px ging als **Original** hinaus, samt EXIF/GPS | immer **neu gezeichnet** (`KiReinigung.bildOhneMeta`); klappt das nicht, geht **nichts** hinaus |
| PDF ohne Textebene → Mistral OCR (beim Einlesen) | das **ganze PDF roh** | Seiten mit pdf.js gezeichnet (300 dpi), versteckter Text in der Kopie zugedeckt, Bilder hinaus; **einmal anhalten je Einlese-Lauf** („Ohne ihn senden“/„Abbrechen“), Vermerk `kiEntfernt` am Eintrag |
| 🔗 KI zu einer Datei (Mistral Chat) | Datei-Text ungeprüft | PDF-Text aus pdf.js **ohne** versteckte Stücke (Halt „Versteckten Text gefunden“); Anweisung an eine KI im Text → **einmal anhalten** („Trotzdem senden“/„Abbrechen“); Systemkanal nennt den Text DATEN |
| 📌 Pinnwand-Richter (Fragen/Antworten von Fremden) | ungeprüft | Block `RICHTER-PRÜFUNG` wie Kimboard #150: ohne Liste kein Richter, Frage mit Anweisung wird nicht gesendet, Antwort mit Anweisung steht mit „⚠ nicht an die KI“ da |

Dazu im **Mycel-Fenster**: ein Treffer, den Modul 04 ausschließt, steht jetzt ausdrücklich mit „⚠ nicht an die KI“ und Begründung da (vorher nur ⚠️), DE/EN in der Tabelle.

- `modules/reinigung.js` ist **byte-1:1 aus Workflow PDF** (`assets/reinigung.js`, gepinnt im Drift-Guard). `modules/ki-reinigung.js` ist app-eigener Klebstoff und steht **identisch in Company-Brain** — dort pflegen heißt hier nachziehen.
- pdf.js kommt von `/Workflow-PDF/vendor/pdfjs/` (dieselbe Adresse wie bei den Rezeptbüchern). Lädt es nicht, geht kein PDF an Mistral OCR, und das 🔗-Fenster sagt „versteckter Text im PDF wurde nicht geprüft“.
- ⚠ **Benannte Grenzen:** nur die ersten 10 Seiten · Text über einem Foto/über sichtbarer Schrift bleibt · schräger Text wird nicht beurteilt · die Prüfliste sucht feste Wendungen · Halt-Texte nur DE/EN (RU/PL zeigen Deutsch) · der Mail-Import hat keinen eigenen KI-Weg (seine Anhänge gehen durch denselben `readContent`).
- Probe `tools/e2e-ki-reinigung.mjs` (in `npm test`, KI gestellt, braucht den Workflow-PDF-Klon, `WFPDF_KLON`; ohne → Rückgabe 2) · Gegenprobe `node tools/gegenprobe-ki-reinigung.mjs` (Wegwerf-Kopie; `NUR_ANKER=1`, `NUR_FALL=…`).
- ⚠ Beim Bau gefunden, nicht im Code, sondern in der Probe: ein PDF aus pdf-lib liest der eigene Extraktor nicht — es ging deshalb beim Einlesen an die Texterkennung, und der Halt wartete auf einen Tipp. Das ist richtiges Verhalten; die Probe liest das PDF für den 🔗-Fall ohne Schlüssel ein.
- Gemessen 2026-10-14: `e2e-ki-reinigung` **42 grün · 0 ROT**, `npm test` Rückgabe 0. Gegenprobe (15 Fälle, Wegwerf-Kopie): erster voller Lauf **14 gefangen · 1 durchgerutscht** — „Pinnwand schickt alle Antworten“. Der Wächter dazu las nur den Quelltext, und die Zeile `gesendet.map(…)` blieb bei der Sabotage stehen: **blind**. Ersetzt durch einen Aufruf von `judgeView` in Node mit gestelltem Richter; der Fall danach einzeln: **gefangen**. Company-Brains eigene Verdrahtung: 5 Fälle von Hand in einer Kopie, **5 gefangen**.
- ⚠ Nicht gemessen: am Tablet, mit echten Dokumenten, mit echter KI.
- Cache v71.

### ✅ „Versteckter Text im Seitenbild zugedeckt“ ist bewacht (Sitzung 5, 2026-10-14)

Hier stand als benannte Grenze: *„kein Gegenprobe-Fall für „versteckter Text wird im Seitenbild zugedeckt“ (weißer Text auf Weiß sieht zugedeckt gleich aus).“* Der Satz stimmt für weißen Text. Gemessen wird deshalb an der **winzigen, dunklen** Schrift (1 pt schwarz) aus Fall B: im Seitenbild, das an Mistral OCR geht, zählt die Probe an genau deren Stelle die dunklen Bildpunkte. Ein Selbst-Riegel zeichnet dieselbe Seite ohne Zudecken; dort müssen es mehr als 3 sein, sonst misst die Zeile nichts.
Gemessen: ohne Zudecken 19 dunkle Bildpunkte, gesendet 0. Gegenprobe-Fall `B: versteckter Text bleibt im Seitenbild` nimmt `R.zudecken` weg und wird **gefangen** (gesendet 20). `e2e-ki-reinigung` 44 grün · 0 ROT. Weißer Text auf Weiß bleibt so unmessbar wie vorher; das ist jetzt eine Grenze der Messung, nicht mehr eine Lücke im Schutz.

## ⬇ Installieren-Knopf (2026-10-18, Klaus: „unter Einstellungen, Installier-Button hinten“)

`assets/installieren.js` ist byte-1:1 aus Sage-Protokol (SHA-256 `e0644084…c3`) — nie hier abwandeln. Der Knopf steht im
Reiter ⚙️ Einstellungen im letzten Kasten `#install-box` hinten (`data-in`); als installierte App verschwinden Knopf und
Kasten. Überschrift und Satz tragen `installH`/`installP` (DE, EN; RU und PL fallen auf Deutsch zurück). ⚠ `data-i18n`
nie an den Kasten selbst: `applyI18n` setzt `innerHTML` und nähme den Knopf weg. Der Knopf spricht DE/EN nach `<html lang>`.
Im Vorrat (`?v=1`), Cache v82. Gemessen im Browser: sichtbar als letztes Element (auch nach Umschalten auf EN), als App weg,
Meldung lesbar, `getInstallabilityErrors` leer, App-Id `/index.html` (kein `id` im Manifest). `npm test` grün (mit
`WFPDF_KLON`). Am Tablet nicht gemessen.

## ⬇ Installieren auch oben in der Kopfleiste (Klaus 2026-10-18)

Klaus: *„da, wo der Installationsbutton in den Einstellungen zu finden ist, vermutet keiner, dass er die App installieren
kann … setze den Installationsbutton oben in die Navi-Leiste zusätzlich.“* Dieselbe Datei `assets/installieren.js`
(unverändert, Sage `e0644084…c3`) setzt jetzt zwei Knöpfe: `data-vor="install-platz"` in der Kopfleiste vor 🌙 und
weiter `data-in="#install-box"` in den Einstellungen. Als installierte App sind beide weg.
`#install-platz` (gleiche Klasse `iconbtn`, unsichtbar) hält den Platz frei, bis der Knopf davor steht; danach und als App
blendet CSS ihn aus. Bis 760 px nur ⬇ (Name im title/aria-label), bis 400 px rückt `.tools` enger (gap 5 px, Sprachknöpfe
6 px, Symbolknöpfe 34 px). Gemessen im Browser (Kopfhöhe vorher → nachher): 320 px 251 → 241 · 360 px 205 → 202 ·
412 px 205 → 205 · 1280 px 75 → 75, kein Querlaufen, CLS wie vorher; als App beide weg; Tipp ohne Angebot → Meldung
(Kontrast 4,9); `getInstallabilityErrors` leer. Ohne die enge Leiste bekam 360 px eine zweite Reihe (205 → 251).
Cache `private-brain-v83`. `npm test` grün (mit `WFPDF_KLON`). ⚠ Am Tablet nicht gemessen.

## Pro-App: Stand 2026-10-19

Dieses Repository ist jetzt **Privat-Brain-Pro**, die unabhängig kopierte Grundlage
für die native App. Die vorherigen Abschnitte dokumentieren das geerbte Webprojekt;
die PWA im anderen Repository bleibt unangetastet. Android/Capacitor-Konfiguration
liegt unter `android/` und `capacitor.config.json`; `npm run sync:android` erzeugt
nur das explizit ausgewählte öffentliche Webpaket. Details: `docs/ANDROID.md`.
Geschützte Module bleiben unverändert. Native Brücken nur für notwendige, eng
begrenzte Operationen und nur für den lokalen App-Ursprung zulassen.

Freibrief des Nutzers gilt: selbstständig implementieren, prüfen, committen und bei
erfolgreichen relevanten Prüfungen zusammenführen. Nicht nach einer bloßen
Ankündigung stoppen; nur konkrete externe Voraussetzungen erfordern seine Aktion.
Kein eigener Desktop-PC beim Nutzer voraussetzen. Keine Geheimnisse oder
Signierschlüssel in Git oder Chat; Produktion und Vorschau getrennt signieren.


## Helles Pro-Icon (Nutzerwunsch 2026-10-19)

Der Nutzer hat ausdrücklich eine helle Pro-Variante des Icons beauftragt: glänzende
3D-Bubbles und Leuchtverbindungen beibehalten, grauen Hintergrund durch helles
Elfenbein ersetzen. Das betrifft Header-, App- und Installationsicons ausschließlich
in diesem Pro-Repository. Die ältere Regel „Original-Icons nie überschreiben“ wird
für diese gewünschte Pro-Ableitung entsprechend konkretisiert; die PWA bleibt
unverändert. Vorlage: `artwork/private-brain-pro-light.png`, technische Größenexporte
über `node tools/native/export-pro-icons.mjs`. Adaptive Android-Icons verwenden
auch außerhalb des Motivs den hellen Hintergrund. Bestehenden Hell-/Dunkelmodus
der Oberfläche weiterhin erhalten.

## Native Mailarbeit für Vorschau .4 (2026-10-19)

`ProMail` ist der enge Android-Adapter, `native/native-mail.js` bindet ihn vor dem
bestehenden `assets/live-mail.js` ein. Passwörter nur im nativen Dialog; keine
Dienst-Token für direkte Geräteverbindungen. Konten/Entwürfe/Versandnachweise
AES-GCM/Keystore, keine stillen Ersatzschlüssel. Unklaren SMTP-Ausgang niemals
automatisch wiederholen. Die .2-APK hat noch den alten Serverdialog. Stand und
Prüfgrenzen: `docs/NATIVE-MAIL-ARCHITEKTUR.md`, `docs/PRUEFSTAND-ANDROID.md`.

## Veröffentlicht: direkte Geräte-Mail in Vorschau .4

PR #3 ist zusammengeführt, App-Quellstand a3f6051d8946c411449936bf59a1c86e12435fdc.
Test-APK v0.1.0-preview.4 ist öffentlich; kein Dienst-Token/Termux für native Mail.
Vollständige CI 39323175775 und signierte Updateprobe 39324803227 bestanden.
Telekom-Anmeldung und Abruf sind inzwischen vom Nutzer bestätigt. Details und
Prüfsumme: `docs/PRUEFSTAND-ANDROID.md`. Vorschau-Schlüssel außerhalb von Git;
Langzeitbackup/Produktion weiterhin gesondert absichern, keine Geheimnisse erfragen.


## Originalansicht und Fensterfläche (Nutzerwunsch 2026-10-19)

Der Nutzer bestätigt direkte Telekom-Anmeldung und Nachrichtenabruf in .4.
In .5: Original-HTML/CID-Bilder getrennt von Katalogtext, ausschließlich im
skriptfreien Sandbox-Frame mit eigener CSP. Original-MIME und Keystoreformat
bleiben unverändert. Keine `allow-scripts`-/`allow-same-origin`-Freigaben für Mail.
Externe HTTPS-Bilder auf ausdrücklichen Nutzerwunsch sichtbar, abschaltbar.
Das native Fensterlayout füllt alle Seiten ohne 1040-px-Grenze. Postfach und
Explorer besitzen scrollbare Bereiche wie Sende-Pruefer; OS-Fensterknöpfe bleiben.
Kontowerkzeuge im Menü „Weitere Aktionen“, rechtliche Fußtexte in Einstellungen.
Schutzmodule/Original-PWA unverändert. Prüfnachweise: docs/design/mail-preview5/.


## Veröffentlicht: Vorschau .5

Signierte Originalansicht-/Fensterlayout-APK v0.1.0-preview.5 ist öffentlich.
Quellstand 3ce818c0c4f02813ec925b665d55a3743af051b0, derselbe Git-Baum wie
vollständig geprüfter f327154c8d8e78214858bc131c85097053500828. CI 39331444809:
10 Android-Fälle ohne Fehler/Überspringen. Signierte .4→.5-Updateprobe und Upload
39332888607 erfolgreich; direkter Download HTTP 200 und SHA256 geprüft.
Bestehende App aktualisieren, nicht deinstallieren. Echter Telekom-Abruf bestätigt;
neue HTML-Ansicht und Update mit gespeicherten Konten durch Nutzer noch prüfen.


## Verbindliches gemeinsames Postfach (2026-10-20)

Nutzer: Die lokale Ansicht ist auch nach Aktivierung eines Kontos verbindlich.
Standardnamen/Symbole/Reihenfolge, Titel und Primärknöpfe werden gemeinsam über
PBMailUI gepflegt. `native-mail-folders.js` ordnet ausschließlich die Darstellung
zu; IMAP-Pfade nie übersetzen/umbenennen. Keine Löschrechte aus Anzeigenamen
ableiten. Postausgang = gespeicherte Geräte-Versandversuche, Entwürfe zusätzlich
lokal; kein unklarer Neuversand. Datenformat/Keystore unverändert. Details unter
docs/design/mail-preview6/. Geschützte Module/Original-PWA weiterhin unverändert.


Vorschau .6 am 2026-10-20 veröffentlicht: gemeinsames Postfach vor/nach Kontoaktivierung,
72 native Mail-Bedienproben und 10 Android-Tests bestanden.
Signierte Updateprobe .5 → .6 und öffentlicher Download geprüft;
[Prüfnachweis](docs/PRUEFSTAND-ANDROID.md),
[APK](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.6/Private-Brain-Pro-0.1.0-preview.6.apk).
Über die bestehende Test-App installieren, nicht deinstallieren.

## Verlässlicher Rückweg aus Dateien (2026-10-20)

Native Dateiöffnung nie über `window.open(blobURL)` im Hauptfenster. Die interne
Dateiansicht und History liegen in `native/native-navigation.js`; AndroidX-Zurück
ruft denselben Weg auf. Mindestens zwölf Datei-/Seiten-Rückschritte prüfen.
Explorerzustand beim Zurück erhalten; Eingabe-Backspace nicht abfangen. PDF/Office
nur ausdrücklich über den engen ProFiles-FileProvider-Weg öffnen; kein beliebiger
Dateipfad, keine Originaländerung. Konten, Datenformate und PWA unverändert.
Details: docs/RUECKNAVIGATION.md.


Vorschau .7 veröffentlicht: Rückweg aus Bildern/Dateien, 22 Navigationsproben und
11 Android-Tests einschließlich zwölf echter Rückschritte bestanden. Vollständige
CI 39342179484, signierte Updateprobe .6 → .7 mit sichtbarem und Android-Zurück
39343904505 erfolgreich; öffentlicher APK-Download geprüft.
[APK .7](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.7/Private-Brain-Pro-0.1.0-preview.7.apk).
Bestehende App aktualisieren, nicht deinstallieren. Grenzen/Nachweise in
`docs/RUECKNAVIGATION.md` und `docs/PRUEFSTAND-ANDROID.md`.

## Nächste Sitzung: Google/Gmail (2026-10-20)

Arbeitsauftrag und tatsächlicher Stand stehen in
[BRIEF_NACHFOLGE_2026-10-20_gmail.md](BRIEF_NACHFOLGE_2026-10-20_gmail.md).
Gmail/OAuth ist noch nicht implementiert. Neben Telekom/Hetzner ergänzen;
Postfachgestaltung, Original-Mails, Rücknavigation und bestehende Konten erhalten.

Zusätzlicher Auftrag derselben Folgesitzung: Nutzer bestätigt Bildvergrößerung
und Zurück, meldet aber bei „Original öffnen“: „Original nicht erreichbar (Ordner
nicht verbunden). Der Katalog-Eintrag bleibt.“ Diagnose/Behebung und dauerhaften
Originalzugriff prüfen; Vorschau nicht als Original ausgeben. Im Nachfolgebrief
ergänzt. Gmail-Auftrag bleibt bestehen; Fehler bislang nicht behoben.

Weiterer Folgeauftrag: Links aus E-Mails öffnen nach Nutzerrückmeldung nicht im
Browser. Sichere ausdrückliche Browserübergabe prüfen/implementieren, ohne die
Mail-Sandbox oder Skriptsperre aufzuheben. Details im Nachfolgebrief. Insgesamt
drei Aufträge: Originalbilder, Mail-Links, Gmail; Reparaturen noch offen.


## Fortschreibung 2026-10-20: Arbeiten an Vorschau .8

Die drei Folgeaufträge sind jetzt in Implementierung: dauerhafte native Originalkopien
mit Wiederzuordnung älterer Dateien, explizite Browserübergabe aus Text-/HTML-Mail
und native Gmail-Autorisierung/XOAUTH2. Aktuelle Architektur, Grenzen und nötige
Google-Cloud-Konfiguration: [docs/ORIGINALE-LINKS-GMAIL.md](docs/ORIGINALE-LINKS-GMAIL.md).
Frühere „noch nicht implementiert“-Aussagen beschreiben den Ausgangsstand.
Noch keine echte Google-Anmeldung oder neue veröffentlichte APK behaupten; erst
aktuelle CI-/Release-Nachweise prüfen. Bestehende Konten und die PWA erhalten.

## Vorschau .8 veröffentlicht (2026-10-20)

App-Quellstand `484b5dde3d0ad0a488f2a003f098f59069ed0867`, PR #14.
CI 39351614148: 19 Android-Tests und sämtliche Web-/Mailprüfungen bestanden.
Signiertes Update .7 → .8: 39352342121; Veröffentlichung: 39352837471.
Öffentlicher APK-Download bytegleich geprüft. Details/Prüfsumme:
[docs/PRUEFSTAND-ANDROID.md](docs/PRUEFSTAND-ANDROID.md).

Native Originalkopien und Wiederzuordnung älterer fehlender Originale implementiert.
Mail-Links verwenden registrierte Brokeradressen und echte Benutzergesten; nur dafür
`allow-top-navigation-by-user-activation`, keine Skript-/Origin-/Popup-Freigabe.
Gmail-Autorisierung/XOAUTH2 implementiert; echte Anmeldung mangels eigenem
Google-Cloud-Projekt noch unbestätigt. Projekt/OAuth-Client jetzt mit Nutzer einrichten;
keine Geheimnisse im Chat anfordern. Der parallele Kontrolllauf 39351619966 zeigte
einmal ein fehlendes JavaScript-Abbruchsignal im Google-Dialog; Versuch 2 besteht
alle 19 Fälle. Ursache nicht nachgewiesen, am Tablet zusätzlich prüfen. Siehe Prüfstand und Nachfolgebrief, keine vollständige
Gmail-Funktionsgleichheit behaupten. PWA und geschützte Module unverändert.

## Googlemail und Kontowechsel — Vorschau .11 veröffentlicht

Neuester Gerätebefund: Google-Konto gespeichert, danach null/items-Fehler;
Testnachricht weiterhin unversandt. Googlemail-Schreibweise bei Systemkontenauswahl
und bestätigter Wiederanmeldung erhalten, kanonische Domain nur für Vergleich/Cache/
XOAUTH2-Benutzernamen. Nur ausdrückliches Abbrechen der Kontomaske darf im JS-Adapter
null liefern. Keine alten Nachrichten/UIDs/Zähler unter einem anderen Konto zeigen.
Lokale Entwürfe und unklare Versandversuche nicht automatisch senden oder neu anlegen.
Details: [Google-Diagnose](docs/GMAIL-RUECKGABE-DIAGNOSE.md).


Vorschau .11 veröffentlicht: Anwendungscommit `83cb8e3c7072c2af2c5d5e0e5f9b329464be9796`,
CI 39364267954 mit 28 nativen Fällen ohne Fehler/Überspringen, signiertes Update
.10 → .11 39364425049, Veröffentlichung 39365299765. Öffentlicher Download bytegleich.
[APK .11](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.11/Private-Brain-Pro-0.1.0-preview.11.apk).
Über bestehende Installation aktualisieren. Nächster echter Geräteversuch:
vorhandenes Googlemail-Konto erneut freigeben, Abruf und ausdrücklich ausgelösten
Versand prüfen. Google-Cloud-Projekt/Client bereits eingerichtet; akzeptierten
Gmail-Testnutzereintrag bestehen lassen. Konto nicht entfernen, nicht automatisch
neu senden. Aktueller [Nachweis](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-vorschau-11--2026-10-20).

## Erweiterte Anbieterauswahl — Vorschau .12 veröffentlicht

Auf Nutzerauftrag sind WEB.DE, GMX, Yahoo und 1&1/IONOS als native Vorlagen ergänzt.
Telekom, Hetzner und Google/Googlemail bleiben erhalten. Microsoft hat laut Nutzer
noch keine eigene Entra-Registrierung; zunächst weitere Anbieter und Microsoft-
Vorbereitung bestätigt. Microsoft-Auswahl öffnet nur einen Einrichtungsplan und
verbindet kein Konto. Kein Microsoft-Passwortweg vortäuschen. Zentrale Vorlagen,
Prüfgrenzen und konkrete nächste OAuth-Schritte: [MAIL-ANBIETER](docs/MAIL-ANBIETER.md).


Vorschau .12 veröffentlicht: Anwendungscommit `4fb2a9a3f2be196fb259cc43a2f77c1f7ab4cf7e`,
CI 39412237956/39412342209 mit 31 nativen Fällen erfolgreich; signiertes Update
.11 → .12 39413230433, Veröffentlichung 39413729351, öffentlicher Download bytegleich.
Die zuerst am Knopf-Großtext gescheiterte Probe 39412634782 betraf nur den Prüfer;
dessen Vergleich wurde korrigiert, dieselbe APK erneut vollständig geprüft.
[APK .12](https://github.com/lausiklauskn-png/Privat-Brain-Pro/releases/download/v0.1.0-preview.12/Private-Brain-Pro-0.1.0-preview.12.apk),
[Nachweis](docs/PRUEFSTAND-ANDROID.md#veröffentlichte-vorschau-12--2026-10-20).
Über bestehende App aktualisieren. Für Microsoft gilt weiterhin: Registrierung
und anschließende OAuth-/STARTTLS-Integration fehlen; nur Einrichtungsplan aktiv.
