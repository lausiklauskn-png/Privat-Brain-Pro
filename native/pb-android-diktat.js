/* ERZEUGT von tools/native/diktat-nachziehen.mjs aus native/diktat/android-diktat.ts (Familienbüro Pro). Nicht von Hand ändern. */
(() => {
'use strict';
/**
 * Familienbüro Pro: Erkennung „Android“ (Klaus 02.12.2026) -- die Spracherkennung von Android ohne Fenster, wie die
 * Spracheingabe der Tastatur: sie hört weiter, bis „Fertig“ getippt wird, Pausen sind erlaubt. Nur in der Android-App
 * (Plugin „AndroidDiktat“, handy/vorlagen/AndroidDiktatPlugin.java.vorlage). Unter Windows und im Browser gibt es sie nicht.
 * Bauanleitung für die anderen Apps: docs/BAUANLEITUNG_SPRACHEINGABE.md.
 */

               
                                 
 
                                      
                                          
                                                                      
                           
                                                                                                               
                                                                
                                      
                                                                                                         
                                                                                            
                                                                                         
 
                      
                                                                                                      
 

/** Das Plugin, wenn diese Seite in der Android-App läuft und es angemeldet ist. */
function androidDiktat(win         = window)                             {
  const w = win                         ;
  const P = w.Capacitor?.Plugins?.AndroidDiktat;
  return w.Capacitor?.isNativePlatform?.() && P && typeof P.start === 'function' ? P : null;
}
const androidMoeglich = (win         = window)          => androidDiktat(win) !== null;

                                    
                                
                              
                                                    
                               
                                                                                                                       
                                 
 

const CODE                         = {
  DIKTAT_NOT_ALLOWED: 'not-allowed',
  DIKTAT_UNAVAILABLE: 'nicht-da',
  DIKTAT_BAD_INPUT: 'language-not-supported',
};

/** Hört mit Androids Erkennung zu, bis stopp() kommt. */
function androidHoeren(
  sprache        ,
  h                   ,
  win         = window,
  mikrofon = 0,
)                    {
  const P = androidDiktat(win);
  if (!P) {
    h.beiEnde('nicht-da');
    return { stopp() {} };
  }
  let zu = false;
  const abos                            = [];
  const aufraeumen = ()       => {
    for (const a of abos) void Promise.resolve(a).then((x) => x?.remove?.());
    abos.length = 0;
  };
  const ende = (fehler         )       => {
    if (zu) return;
    zu = true;
    aufraeumen();
    h.beiEnde(fehler || undefined);
  };
  abos.push(
    P.addListener('teil', (d) => {
      const t = (d?.text || '').trim();
      if (!t || zu) return;
      if (d.fertig) h.beiText(t);
      else h.beiTeil?.(t);
    }),
    P.addListener('ende', (d) => ende(d?.fehler || undefined)),
  );
  const sp = /^[a-z]{2}-[A-Z]{2}$/.test(sprache) ? sprache : 'de-DE';
  Promise.resolve(P.start({ language: sp, ...(mikrofon > 0 ? { mikrofon } : {}) })).catch(
    (f                                     ) => ende(CODE[String(f?.code || '')] || 'nicht-da'),
  );
  return {
    stopp() {
      if (zu) return;
      Promise.resolve(P.stop()).catch(() => ende());
    },
  };
}

window.PBAndroidDiktat = Object.freeze({ androidDiktat, androidMoeglich, androidHoeren });
})();
