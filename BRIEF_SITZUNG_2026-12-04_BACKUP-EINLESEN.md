# Nächster Auftrag: „Backup einlesen“ – Laufanzeige und doppelte Termine (Klaus 03.12.2026, abends)

Gerätetest am Tablet (DeX) in der **Private Akte Pro 0.9.30**: ein verschlüsseltes Backup der Familienakte eingelesen.
Klaus: „Beim Backup einlesen ist wieder kein Aktivitätsanzeige … Nur der Text. Wenn es mehrere größere Dateien sind, dann denkt
man, es ist abgestürzt. Des Weiteren werden auch Termine mit hereingezogen … Es werden Doppeltermine angelegt. Was natürlich nicht
sein kann. … Notiere das, ist das nächste für den nächsten Auftrag.“ (Bilder hat Klaus; nicht ins öffentliche Repo, sie zeigen
persönliche Termine.)

## 1. Laufanzeige beim Einlesen

- Nach „Prüfen und hereinholen“ sofort drei drehende Punkte (wie die Ladezeile der Pro-Apps), dazu „Datei n von N“ und ein
  Balken – schon während der Schlüssel aus dem Passwort gerechnet wird (PBKDF2 600 000 dauert am Tablet Sekunden).
- Knopf während des Laufs gesperrt, Fenster bleibt offen, am Ende ein Satz mit dem Ergebnis.
- Gilt für Private Akte und Familienakte (gleicher Weg). **Private Brain Pro 1.0.67** zeigt die Ladezeile mit Prozent erst nach
  dem Öffnen des Schlüssels – dieselbe Lücke (Kopf lesen, Schlüssel rechnen) dort mit schließen (`native/native-sicherung.js`, `einlesen`).

## 2. Keine doppelten Termine (und keine doppelten Einträge)

- Befund: „Termine & Fristen“ zeigte nach dem Einlesen 33 statt 16 – jeder Termin zweimal. „Was schon in der Akte liegt, wird
  nicht überschrieben“ führt bisher dazu, dass das Gleiche **zusätzlich** angelegt wird.
- Soll: gleiche Termine beim Einlesen erkennen und nicht neu anlegen – zuerst über die Kennung (`id`), sonst über Titel +
  Zeitpunkt (+ Ort). Ebenso Einträge und Bezüge; Dokumente über die Prüfsumme.
- Schon entstandene Doppel: ein Schritt „Doppelte Termine zusammenführen“ (zeigen, Klaus bestätigt, dann entfernen; der mit
  Notizen bzw. der ältere bleibt).
- Probe: dasselbe Backup zweimal einlesen → Anzahl bleibt gleich; Gegenprobe ohne die Prüfung → rot.

## Wo

Einlesen der Vollsicherung in der Familienakte (`app/local-vault.ts`, Gegenstück zu `writeFullFamilyBackup`); die Private Akte
übernimmt es von dort. Erst in der Familienakte beheben, dann in die Private Akte nachziehen. Private Brain Pro betrifft nur Punkt 1
(es legt nur fehlende Katalog-Einträge und Originale nach Fingerabdruck zurück, Termine hat es nicht).

Diese Sitzung (Private Brain Pro) durfte das Repo der Privaten Akte nicht beschreiben; deshalb liegt der Brief hier.
