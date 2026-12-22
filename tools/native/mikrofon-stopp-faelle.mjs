// Eingriffe für die Gegenprobe zu test-mikrofon-stopp.mjs: je Fall fällt ein Schutz weg, und die genannte Zeile muss ROT werden.
const E='native-spracherkennung.js',S='native-speech.js';
export const FAELLE=[
  {name:'Diktat nimmt die Aufnahme des Kerns',datei:E,suche:'aufnahme: aufnehmenSicher, ',ersatz:'',zeile:'Diktat, Stopp vor dem Öffnen: der Knopf'},
  {name:'Spät geöffnetes Mikrofon bleibt offen',datei:E,suche:'if (zu) { schliessen(s); throw',ersatz:'if (zu) { throw',zeile:'Diktat, Stopp vor dem Öffnen: das Mikrofon'},
  {name:'Nach Fehler im Kern bleibt es offen',datei:E,suche:'kern.fertig.catch(() => schliessen(strom))',ersatz:'kern.fertig.catch(() => {})',zeile:'Kern scheitert nach dem Öffnen'},
  {name:'Stopp während der Abfrage geht verloren',datei:E,suche:'lauf = warten = g;',ersatz:'warten = g;',zeile:'Diktat, Stopp während der Abfrage: das Mikrofon'},
  {name:'Abgebrochene Abfrage meldet „nicht erlaubt“',datei:E,suche:"if (darf === null) return '';",ersatz:'',zeile:'keine falsche Meldung'},
  {name:'Abgebrochene Abfrage öffnet trotzdem',datei:E,suche:"if (darf === null) return '';",ersatz:'if (darf !== null)',zeile:'Diktat, Stopp während der Abfrage: das Mikrofon'},
  {name:'Testfeld nimmt die Aufnahme des Kerns',datei:E,suche:'aufn = aufnehmenSicher({ maxSek: 60',ersatz:'aufn = SE.aufnehmen({ maxSek: 60',zeile:'Testfeld, „Fertig“ vor dem Öffnen: die Knöpfe'},
  {name:'Testfeld: „Fertig“ während der Abfrage wirkungslos',datei:E,suche:"erlaubnis('testfeld', (g) => { aufn = g; })",ersatz:"erlaubnis('testfeld', () => {})",zeile:'Testfeld, während der Abfrage: „Fertig“'},
  {name:'Android hört nach dem Stopp doch zu',datei:S,suche:'if (frueh) return;',ersatz:'',zeile:'Android, Stopp während der Mikrofon-Suche'},
  {name:'Android im Kalender hört nach dem Stopp doch zu',datei:S,suche:'if (aus) return;   // inzwischen',ersatz:'   // inzwischen',zeile:'Android im Kalender, Stopp'},
  {name:'Browser mit gewähltem Mikrofon hört nach dem Stopp doch zu',datei:'native-microphone.js',suche:'recognizer.stop = own; recognizer.abort = own;',ersatz:'',zeile:'Browser mit gewähltem Mikrofon, Stopp'},
];
