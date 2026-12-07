// Tresor-Hilfe (Klaus 15.11.2026): Gegenprobe des Ordnerbaums, Satz mit „Beheben ›“, Reparatur in einem Zug,
// geführte Schritte, Knopf „Tresor-Hilfe“ mit „Wo liegt was?“ und Landkarte. Brücke gestellt; Java nur am Quelltext geprüft.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
const root=resolve('www');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));
  if(!path.startsWith(root+sep))return res.writeHead(403).end();
  let data;try{data=await readFile(path);}catch{return res.writeHead(404).end();}
  res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(data);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
let browser,count=0;
const ok=(name,value)=>{assert.ok(value,name);console.log('✓ '+name);count++;};
const plug=readFileSync('android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProVaultPlugin.java','utf8');
const diag=plug.slice(plug.indexOf('private JSONObject diagnoseAblage'),plug.indexOf('@PluginMethod public void volumes'));
ok('Java: Gegenprobe nur lesend (keine Schreib-, Lösch- oder Freigabe-Aufrufe)',diag.length>200&&!/createDocument|deleteDocument|takePersistable|releasePersistable|openOutputStream|edit\(\)/.test(diag));
// Klaus 03.12.2026 (Tablet 1.0.67): ein beim Pro-Tresor abgewiesener Ordner darf die Freigabe der Ablage (und von Backup, Auto-Backup, Modellablage) nicht zurückgeben.
const frei=plug.slice(plug.indexOf('FREIGABEN ='),plug.indexOf('@PluginMethod public void unlock'));
ok('Java: Freigabe nur zurück, wenn kein Teil der App den Ordner benutzt',['"vault-v1", "tree"','"pb-tresorordner-v1", "baum"','"pb_sicherung", "backup_uri"','"pb_sicherung", "zweit_uri"','"modellablage", "baum"'].every(x=>frei.includes(x))&&/if \(freigabeInGebrauch\(getContext\(\), tree\)\) return;/.test(frei)&&(plug.match(/releasePersistableUriPermission/g)||[]).length===2&&/!freigabeInGebrauch\(getContext\(\), tree\)\)\s*try \{ getContext\(\)\.getContentResolver\(\)\.releasePersistableUriPermission/.test(plug));
ok('Java: drei Fälle in fester Reihenfolge – Karte, Erlaubnis, Ordner',diag.indexOf('"karte"')<diag.indexOf('"erlaubnis"')&&diag.indexOf('"erlaubnis"')<diag.indexOf('"ordner"'));
ok('Java: Reparatur nur, wenn die Gegenprobe den Ordner wirklich vermisst',/reparatur = call\.getBoolean\("reparatur", false\) && vault\.configured\(\) && "ordner"\.equals\(diagnoseAblage\(\)\.optString\("fall"\)\)/.test(plug));
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1100,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    try{localStorage.setItem('pb_einstellungen_themen','an');}catch{}
    window.fall='ordner';window.einrichtenArgs=null;window.tresorPfad='Family_Projekt_de';
    window.Capacitor={Plugins:{ProVault:{
      async state(){return window.fall==='ok'?{configured:true,unlocked:true,reachable:true,pfad:'Family_Projekt_de/Private Brain',location:'sdcard',folder:'SD'}:{configured:true,unlocked:true,reachable:false,problem:'VAULT_FOLDER_UNAVAILABLE',pfad:'Privat Brain Pro Hauptablageordner/Private Brain',location:'sdcard'};},
      async diagnose(){return window.fall==='ok'?{fall:'ok',pfad:'Family_Projekt_de/Private Brain',volume:'3039-3234'}:{fall:window.fall,pfad:'Privat Brain Pro Hauptablageordner/Private Brain',volume:'3039-3234'};},
      async volumes(){return{items:[]};},async attachments(){return{items:[]};},async choose(){return{cancelled:true};},
      async tresorZustand(){return{uebergaben:true,gewaehlt:true,offen:window.fall==='ok',erreichbar:window.fall==='ok',pfad:window.tresorPfad,ordner:'Family_Projekt_de'};},
      async tresorEinrichten(a){window.einrichtenArgs=a;window.fall='ok';return{hauptordner:'Family_Projekt_de',offen:true};},
      async tresorEinziehen(){return{abgebrochen:true};},
      async ablageUmziehen(o={}){window.umzugAufrufe=(window.umzugAufrufe||0)+1;(window.umzugArgs=window.umzugArgs||[]).push(o);if(window.fremd&&!o.beiseite){const e=new Error('ABLAGE_UMZUG_FREMD');e.code='ABLAGE_UMZUG_FREMD';throw e;}window.tresorPfad='Family_Projekt_de';return{dateien:7,kopiert:7,bytes:1234,alt:'Privat Brain Pro Arbeitsordner/Private Brain',pfad:'Family_Projekt_de/Private Brain',eingezogen:true,beiseite:window.fremd?'Private Brain alt':null};},
      async addListener(){return{remove(){}};},async tresorSperren(){return{};},async tresorUebergabe(){return{items:[]};}
    }}};
  });
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.goto(url);
  await page.waitForFunction(()=>window.PBTresorHilfe&&window.PBTresorHilfe.befund);
  const band=page.locator('#pbTresorBand');
  ok('Ordner fehlt: oben steht, was los ist, mit Ordnername – nicht „SD-Karte eingesteckt?“',await band.isVisible()&&/Privat Brain Pro Hauptablageordner\/Private Brain.*nicht mehr da/.test(await band.innerText())&&!/eingesteckt/.test(await band.innerText()));
  ok('Am Satz steht „Beheben ›“, der Fehlercode nur hinter „?“',await band.locator('button',{hasText:'Beheben ›'}).isVisible()&&!(await band.innerText()).includes('VAULT_FOLDER_UNAVAILABLE'));
  await band.locator('button',{hasText:'Beheben ›'}).click();
  const dlg=page.locator('dialog[data-tresor-hilfe]');
  ok('Beheben: sichtbar nur „Nichts geschieht ohne deinen Tipp. Kein Ersatzordner.“, der Rest hinter „?“',(await dlg.locator('.pb-tresor-tipp').innerText())==='Nichts geschieht ohne deinen Tipp. Kein Ersatzordner.'&&!(await dlg.locator('.pb-tresor-mehr').evaluate(d=>d.open))&&!/überschrieben/.test(await dlg.innerText()));
  await dlg.locator('button',{hasText:'Weiter zur Ordnerwahl'}).click();
  await page.waitForFunction(()=>window.einrichtenArgs);
  ok('Reparatur in einem Zug: „Tresor einrichten“ mit reparatur und der SD-Karte als Startort',await page.evaluate(()=>einrichtenArgs.reparatur===true&&einrichtenArgs.volume==='3039-3234'));
  await page.waitForFunction(()=>PBTresorHilfe.befund.ok);
  ok('Danach Gegenprobe grün, der Satz oben verschwindet',!await band.isVisible());
  // Ablage außerhalb des Tresors (Plan „Ein Arbeitsplatz, zwei Fragen“, Klaus 03.12.2026): ruhiger Hinweis statt roter Leiste
  await page.evaluate(async()=>{window.tresorPfad='Anderer_Ordner';await PBTresorHilfe.gegenprobe();});
  ok('Ablage außerhalb: ruhiger Hinweis (kein Alarm, nicht rot), kein „Beheben“',await band.isVisible()&&/außerhalb des Pro-Tresors/.test(await band.innerText())&&await band.evaluate(b=>b.classList.contains('ruhig')&&b.getAttribute('role')==='status'&&!/rgb\(198, 40, 40\)/.test(getComputedStyle(b).borderLeftColor))&&await band.locator('button',{hasText:'Beheben'}).count()===0);
  ok('Ablage außerhalb gilt nicht als Fehler (befund.ok), Umzug angeboten',await page.evaluate(()=>PBTresorHilfe.befund.ok&&PBTresorHilfe.befund.umziehen));
  ok('Erklärung erst hinter ⓘ (i im Kreis), kein Kasten im Kasten',await band.locator('.pb-tresor-i circle').count()===1&&await band.locator('.pb-tresor-mehrtext').isHidden()&&await band.locator('.note,.pb-tresor-dialog,details').count()===0);
  await band.locator('.pb-tresor-i').click();
  ok('ⓘ öffnet die Erklärung (Plan „Ein Arbeitsplatz“)',await band.locator('.pb-tresor-mehrtext').isVisible()&&/Ein Arbeitsplatz/.test(await band.innerText()));
  await band.locator('button',{hasText:'Ablage in den Tresor umziehen'}).click();
  const um=page.locator('dialog[data-tresor-umzug]');
  ok('Umzug fragt erst: kopieren, prüfen, erst dann umstellen; alter Ordner bleibt',/kopiert die Ablage nach „Anderer_Ordner\/Private Brain“, prüft jede Datei und stellt erst dann um/.test(await um.innerText())&&/bleibt, bis du ihn selbst löschst/.test(await um.innerText())&&await page.evaluate(()=>!window.umzugAufrufe));
  await um.locator('button',{hasText:/^Umziehen$/}).click();
  await page.waitForFunction(()=>/Umgezogen/.test(document.querySelector('dialog[data-tresor-umzug] .pb-tresor-status')?.textContent||''));
  ok('Umgezogen: Meldung mit neuem Ort und dem alten Ordner, einmal aufgerufen',/7 Dateien geprüft.*Family_Projekt_de\/Private Brain.*Privat Brain Pro Arbeitsordner/.test(await um.locator('.pb-tresor-status').innerText())&&await page.evaluate(()=>window.umzugAufrufe===1));
  // Der Befund wird nach dem Umzug neu erhoben (asynchron); erst warten, dann prüfen (CI 07.12.2026: prüfte im selben Augenblick).
  await page.waitForFunction(()=>!PBTresorHilfe.befund.umziehen,null,{timeout:5000}).catch(()=>{});
  ok('Danach liegt die Ablage im Tresor: der Hinweis verschwindet',!await band.isVisible()&&await page.evaluate(()=>!PBTresorHilfe.befund.umziehen));
  await um.locator('button',{hasText:'Schließen'}).click();
  // Fremder Ordner „Private Brain“ im Tresor (Klaus 04.12.2026, Tablet: „ABLAGE_UMZUG_FREMD“): Satz statt Code, Knopf „Umbenennen und umziehen“
  await page.evaluate(async()=>{window.tresorPfad='Anderer_Ordner';window.fremd=true;window.umzugAufrufe=0;window.umzugArgs=[];await PBTresorHilfe.gegenprobe();});
  await band.locator('button',{hasText:'Ablage in den Tresor umziehen'}).click();
  await um.locator('button',{hasText:/^Umziehen$/}).click();
  await page.waitForFunction(()=>/anderen Ordner/.test(document.querySelector('dialog[data-tresor-umzug] .pb-tresor-status')?.textContent||''));
  ok('Fremder Ordner im Tresor: ein Satz statt „ABLAGE_UMZUG_FREMD“, nichts umbenannt ohne Tipp',!/ABLAGE_UMZUG/.test(await um.innerText())&&/überschreibt ihn nicht.*gelöscht wird nichts/.test(await um.locator('.pb-tresor-status').innerText())&&await page.evaluate(()=>window.umzugArgs.length===1&&!window.umzugArgs[0].beiseite));
  ok('… und bietet „Umbenennen und umziehen“ an (statt noch einmal „Umziehen“)',await um.locator('[data-tresor-beiseite]').isVisible()&&!await um.locator('button',{hasText:/^Umziehen$/}).isVisible());
  await um.locator('[data-tresor-beiseite]').click();
  await page.waitForFunction(()=>/Umgezogen/.test(document.querySelector('dialog[data-tresor-umzug] .pb-tresor-status')?.textContent||''));
  ok('Umbenennen und umziehen: Auftrag mit „beiseite“, Meldung nennt „Private Brain alt“',await page.evaluate(()=>window.umzugArgs.length===2&&window.umzugArgs[1].beiseite===true)&&/heißt jetzt „Private Brain alt“/.test(await um.locator('.pb-tresor-status').innerText()));
  const java=readFileSync('android/app/src/main/java/de/familyprojekt/privatebrain/pro/ProVaultPlugin.java','utf8');
  ok('Java: fremde Ablage nur mit „beiseite“ umbenannt (renameDocument), sonst ABLAGE_UMZUG_FREMD; nie gelöscht',/if \(!beiseite\) throw new java\.io\.IOException\("ABLAGE_UMZUG_FREMD"\)/.test(java)&&/renameDocument/.test(java)&&!/deleteDocument\([^)]*ziel/.test(java));
  await page.evaluate(()=>{window.fremd=false;});
  await um.locator('button',{hasText:'Schließen'}).click();
  // Knopf Tresor-Hilfe
  await page.evaluate(()=>PBWorkspace.navigate('settings'));await page.click('#pbThemen [data-thema="tresor"]');
  await page.waitForSelector('#pbTresorHilfeKnopf',{state:'visible'});
  ok('Im Thema Tresor & Ablage steht „Tresor-Hilfe“, „Wo liegt was?“ ist darin statt daneben',!await page.locator('#woLiegtWasKnopf').isVisible());
  await page.click('#pbTresorHilfeKnopf');
  const h=page.locator('dialog[data-tresor-hilfe]');
  ok('Tresor-Hilfe zeigt drei Zeilen: Ablage, gemeinsamer Tresor, ein Baum – alle grün',await h.locator('.pb-tresor-zeile').count()===3&&await h.locator('.pb-tresor-zeile.rot').count()===0);
  ok('… und „Wo liegt was?“ sowie die Landkarte der Pro-Apps',await h.locator('button',{hasText:'Wo liegt was?'}).count()===1&&await h.locator('button',{hasText:'Landkarte der Pro-Apps'}).count()===1);
  await h.locator('button',{hasText:'Schließen'}).click();
  // Geführte Schritte
  await page.evaluate(()=>{window.fall='erlaubnis';});await page.evaluate(()=>PBTresorHilfe.gegenprobe());
  ok('Erlaubnis zurückgenommen: eigener Satz',/Zugriff auf den Ablageordner zurückgenommen/.test(await band.innerText()));
  await page.evaluate(()=>PBTresorHilfe.fuehren([{thema:'tresor',ziel:'#vault-choose',text:'Probe'}]));
  await page.waitForSelector('.pb-tresor-blase');
  ok('Geführt: Thema offen, der Knopf leuchtet, daneben Blase mit „Schritt 1 von 1“',await page.locator('#vault-choose.pb-tresor-leucht').count()===1&&/Schritt 1 von 1/.test(await page.locator('.pb-tresor-blase').innerText()));
  await page.click('.pb-tresor-blase button');
  ok('„Hilfe beenden“ nimmt Leuchten und Blase weg',await page.locator('.pb-tresor-leucht').count()===0&&await page.locator('.pb-tresor-blase').count()===0);
  ok('Keine Seitenfehler',errors.length===0);
}finally{await browser?.close();server.close();}
console.log(`Tresor-Hilfe: ${count} grün`);
