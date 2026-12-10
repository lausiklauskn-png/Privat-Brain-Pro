# Knopf zeigt das Ziel (Klaus 10.12.2026, Fassung 1.0.78)

> „Was ich beim Klicken auf einen Knopf erwarte, muss auf dem Knopf stehen – nicht, was gerade ist.“
> Beispiel: Die Bedienung ist auf Deutsch, und oben steht ein Knopf „DE“. Wieso sollte ich auf Deutsch klicken, wenn es schon Deutsch ist?

Auf einem Knopf steht die **Handlung** oder das **Ziel**. Ausgenommen sind echte Schalter mit Ein/Aus-Optik (gedrückt/farbig,
`aria-pressed`/`role=switch`) und Auswahlgruppen, in denen die aktive Wahl sichtbar markiert ist.

## Geändert (vorher → nachher)

| Knopf | vorher | nachher |
|---|---|---|
| Such- und Diktatsprache (Suchfeld, `#pb-search-language`, 11 Sprachen) | Code der aktiven Sprache „DE“, „TR“ … | Weltkugel (Strichgrafik) + „Sprache“ / „Language“ / „Язык“ / „Język“; öffnet die Liste, die aktive Sprache hat einen Haken ✓; die Beschreibung nennt die aktive Sprache |
| Hell/Dunkel (`#themeToggle`, ☰-Menü bzw. Kopf der PWA) | „Hell / Dunkel umschalten“, in der App immer das Mond-Symbol | Hell aktiv: „Dunkles Design“ mit Mond · Dunkel aktiv: „Helles Design“ mit Sonne (DE/EN/RU/PL); das PWA-Zeichen 🌙/🌞 zeigte schon das Ziel |
| Sortierrichtung im Explorer der Web-App (`#explorerOrder`) | jetzige Richtung „↕ Neueste oben“, Tipp dreht um | das Ziel: „↕ Älteste oben“ bzw. „↕ Neueste oben“ nach dem Umdrehen (ebenso Name, Größe, Typ) |
| Oberflächensprache DE · EN · RU · PL (`#langsw`) | aktive nur farbig | zusätzlich `aria-pressed` an der aktiven (Auswahlgruppe, siehe Grenzfälle) |

## Geprüft, schon richtig (Handlung steht drauf)

Internet-Lampe und Menüeintrag („App vom Internet trennen“ / „Internetzugriff wieder erlauben“) · Ablage „Kopieren ausschalten“ /
„Kopieren einschalten“ · Mail „Bilder anzeigen“/„Bilder ausblenden“ und „Als Text“/„Original“ · Explorer Ordnerbaum ein-/ausblenden ·
Tresor „Entsperren“ · Texterkennung Genau/Schnell, Farbpalette, Spracherkennung Google/Android/Auf dem Gerät, Mail-Ansicht
Liste/Absender/Aufräumen (Auswahlgruppen mit markierter Wahl) · Bedeutung, Bildbeschreibung, Überall, Mikrofon (Schalter mit Ein/Aus-Optik).

## Grenzfälle

- **Oberflächensprache bleibt eine Gruppe aus vier Knöpfen**, kein „Sprache“-Menü: alle vier Ziele stehen nebeneinander, die aktive ist
  markiert – das ist die erlaubte Auswahlgruppe. Ein Menü daraus würde 15 Proben und die Android-Updateprobe (`UpgradeProbe.java` klickt
  `[data-lang]`) umwerfen, ohne dass ein Knopf dann mehr sagt.
- **Weltkugel als Strichgrafik statt 🌐:** Klaus' Regel „keine Emojis, nirgends“ (Wächter `test-design-26`).
- **Sortierknopf „D ↓“ in der App** (`native/pb-arrange.js`, Klon aus V3, siehe unten): zeigt die gewählte Sortierung und öffnet die Liste
  wie ein Auswahlfeld (die aktive Wahl ist dort markiert). So hat Klaus ihn am 26.10.2026 bestellt (Sitzung 2); nicht geändert – zur Entscheidung.

## In kopierten/geklonten Teilen (nicht von Hand geändert)

- `native/pb-arrange.js` (byte-gleich Private Brain V3): Sortierknopf „D ↓“ (zeigt die gewählte Sortierung, öffnet die Liste) und Menü „Anordnung“ mit „Ordnerbaum anzeigen“ / „Ordner anzeigen“ als
  Haken-Einträge (`aria-pressed` + Haken-Symbol) – Haken-Menüpunkte, Beschriftung ändert sich nicht mit dem Zustand.
- `assets/kalender-rahmen/` (Familienakte, React): Knöpfe des Kalenders – in der Familienakte prüfen.
- `modules/16_siegel.js`, `17_floating_widget.js`, `23_rendezvous_ui.js` (Sage-Kanon): Siegel- und SBKIM-Fenster – in Sage prüfen.
- `native/pro-bedienung.js` (Bedien-Bausteine, Quelle hier, byte-gleich in WPP/BLP): Chefcode-Kasten zeigt „Gesperrt/Entsperrt“ als
  Zustandszeile, der Knopf heißt „Entsperren“ – schon richtig.
- `assets/filme.js`, `native/pb-bildbeschreibung.js` (V3): Film-Knopf („Anleitungsvideo“) und Schalter „Bildbeschreibung“ – richtig bzw. Schalter.

Probe `tools/native/test-knopf-ziel.mjs` (14, DE und EN, auch nach dem Neuladen), Gegenprobe `tools/native/gegenprobe-knopf-ziel.mjs` (6/6 am alten Stand rot).
