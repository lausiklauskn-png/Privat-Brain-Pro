// Erzeugt aus Meine-Familienakte lib/family-privacy.ts (tools/kalender-nachziehen.mjs). Nicht von Hand ändern.
const HEALTH_TERMS = /(gesund|arzt|ärzt|medizin|diagnos|krank|krankenkasse|pflege|physio|erkält|heuschnupfen|angst|rücken|zahn|niere|heuschnupfen|icd|therap|medikament|reha)/i;

export function isSensitiveHealthText(...values                                  ) {
  return values.some((value) => Boolean(value && HEALTH_TERMS.test(value)));
}

export function protectedFamilyLabel(input   
                
                           
                        
                      
                                   
 ) {
  // Keine Abdeckung in der App (Klaus 30.11.2026): der Tresor verschlüsselt; verdeckt wird nur, was hinausgeht (KI, Teilen, Kalender-Notizen).
  return input.label;
}

export function protectedFamilySummary(input   
               
                      
                                   
 ) {
  return input.text; // keine Abdeckung in der App (Klaus 30.11.2026)
}
