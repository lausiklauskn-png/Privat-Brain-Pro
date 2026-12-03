// Erzeugt aus Meine-Familienakte lib/einrichten.ts (tools/sicherungskern-nachziehen.mjs). Nicht von Hand ändern.
// Einrichten-Leiste (Plan 02.12.2026 Punkt 9, Vorbild Private Akte `einrichtenLeiste`/`einrSchritte`/`backupNoetig`). Rein, ohne DOM.
                                             
                                                                                    
                                                                                       
export const BACKUP_TAGE = 30;

/** Backup nötig = kein Backup der letzten 30 Tage UND seitdem etwas geändert (Klaus 02.12., P11). Ohne Daten nie. */
export function backupNoetig(letzte                           , zuletztGeaendert                           , jetzt = Date.now())          {
  if (!zuletztGeaendert) return false;
  const t = letzte ? new Date(letzte).getTime() : NaN;
  if (Number.isNaN(t)) return true;
  const frisch = jetzt - t < BACKUP_TAGE * 864e5;
  return !frisch && zuletztGeaendert > new Date(t).toISOString();
}

                                                                                                                                                                                                                            
/** Die Pillen mit Stand. pflicht = lässt sich nicht grau schalten. Geräte abgleichen ist grau, bis man es wählt (kein Muss). */
export function schritte(e          )            {
  return [
    { id: "tresor", wort: e.tresor === "gesperrt" ? "Tresor entsperren" : "Tresor", stand: e.tresor === "offen" ? "gruen" : "rot", pflicht: true },
    { id: "backup", wort: "Backup", stand: !e.backupMoeglich ? "grau" : e.backupNoetig ? "rot" : "gruen", pflicht: true },
    { id: "sprache", wort: "Spracherkennung", stand: e.sprache ? "gruen" : "grau" },
    { id: "ki", wort: "KI-Schlüssel", stand: e.ki ? "gruen" : e.weg.ki ? "grau" : "rot" },
    { id: "auto", wort: "Auto-Backup", stand: !e.backupMoeglich ? "grau" : e.auto ? "gruen" : e.weg.auto ? "grau" : "rot" },
    { id: "geraete", wort: "Geräte abgleichen", stand: e.geraete ? "gruen" : "grau" },
  ];
}
/** Was die Leiste zeigt: vor „fertig“ alle; danach nur noch, was als Pflicht wieder fehlt. */
export function zeigen(liste           , fertig         , heuteNicht         )                                             {
  const sichtbar = liste.filter((s) => !(s.id === "backup" && heuteNicht && s.stand === "rot"));
  const alleBereit = sichtbar.every((s) => s.stand !== "rot") && !(heuteNicht && liste.some((s) => s.id === "backup" && s.stand === "rot"));
  return { pillen: fertig ? sichtbar.filter((s) => s.pflicht && s.stand === "rot") : sichtbar, alleBereit };
}
/** Beim Schließen fragen: nur bei nötigem Backup, ohne Auto-Backup und nicht schon „Nein, heute nicht“. */
export const beimSchliessenFragen = (e                                                               ) => e.backupNoetig && !e.auto && !e.heuteNicht;
