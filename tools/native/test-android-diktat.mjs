// Spracheingabe „Android“ ohne Fenster (Klaus 02.12.2026, Muster Familienbüro, Plugin AndroidDiktat byte-gleich).
// Plugin, Systemfenster und Erkennung sind nachgestellt; geprüft werden Weiche, Einfügen, Ende auf Tipp, Mikrofon-Wahl,
// Einstellung und das eine Mikrofon in der Leiste beim Mail-Schreiben. GEGEN=1 baut die Weiche aus (muss rot werden).
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
import {navigateTo} from './test-navigation-helper.mjs';
const root=resolve('www'),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
const GEGEN=process.env.GEGEN==='1';
const server=createServer(async(req,res)=>{const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  try{let bytes=await readFile(path);
    if(GEGEN&&path.endsWith('native-speech.js'))bytes=Buffer.from(String(bytes).replace("if (window.PBSpracherkennung?.android?.() && window.PBAndroidDiktat?.androidMoeglich?.()) {","if (false) {"));
    res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(bytes);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,gruen=0,rot=0;const ok=(name,value,d)=>{if(value){console.log('✓ '+name);gruen++;}else{console.log('✗ ROT '+name+(d===undefined?'':' '+JSON.stringify(d)));rot++;}};
const start=async(browser,{gemerkt,android=true,mikro}={})=>{
  const page=await browser.newPage({viewport:{width:412,height:915}}),url=`http://127.0.0.1:${server.address().port}/`,errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());if(process.env.LAUT)page.on('console',m=>console.log('  [seite] '+m.text()));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(({gemerkt,android,mikro})=>{
    if(mikro)localStorage.setItem('pb_microphone_v1',JSON.stringify(mikro));
    if(gemerkt)localStorage.setItem('pb_sprache_v1',JSON.stringify(gemerkt));
    delete window.SpeechRecognition;window.webkitSpeechRecognition=undefined;
    window.fensterAufrufe=[];window.ad={starts:[],stops:0,hoerer:{},liste:[{id:7,art:'bluetooth',name:'Funkgerät'},{id:9,art:'usb',name:'USB-Mikro'}]};
    const plugins={
      ProSpeech:{async listen(a){window.fensterAufrufe.push(a);return{cancelled:false,text:'aus dem Fenster'};},
        async inputs(){return{items:[{id:'builtin',name:'',kind:'builtin'},{id:'bluetooth:aa',name:'Funkgerät',kind:'bluetooth'},{id:'bluetooth:bb',name:'Weg',kind:'bluetooth'}]};}},
    };
    if(android)plugins.AndroidDiktat={
      async verfuegbar(){return{da:true};},
      async start(o){window.ad.starts.push(o);setTimeout(()=>window.ad.hoerer.zustand?.({hoert:true}),5);return{abschnitte:true};},
      async stop(){window.ad.stops++;setTimeout(()=>window.ad.hoerer.ende?.({}),5);},
      async mikrofone(){return{mikrofone:window.ad.liste,waehlbar:true};},
      addListener(e,f){window.ad.hoerer[e]=f;return{remove(){delete window.ad.hoerer[e];}};}};
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:plugins};
    window.sag=(text,fertig=true)=>window.ad.hoerer.teil?.({text,fertig});
  },{gemerkt,android,mikro});
  await page.goto(url);await page.waitForFunction(()=>window.PBWorkspace&&document.querySelector('#mic svg.pb-speech-icon')&&window.PBSpracherkennung);
  return {page,errors};
};
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  // 1 · ab Werk in der App: Android, ohne Fenster, Abschnitte bis zum zweiten Tipp
  {const {page,errors}=await start(browser);
    ok('Ab Werk in der Android-App ist „Android“ gewählt',await page.evaluate(()=>PBSpracherkennung.android()));
    await page.locator('#q').fill('');await page.locator('#mic').click();
    await page.waitForFunction(()=>window.ad.starts.length>0||window.fensterAufrufe.length>0);
    ok('Das Suchmikrofon startet Android ohne Fenster (kein Sprachfenster)',await page.evaluate(()=>window.ad.starts.length===1&&window.fensterAufrufe.length===0),await page.evaluate(()=>({s:window.ad.starts.length,f:window.fensterAufrufe.length})));
    ok('Die Sprache geht als de-DE an das Plugin',await page.evaluate(()=>window.ad.starts[0]?.language==='de-DE'));
    await page.evaluate(()=>{sag('Rechnung',false);sag('Rechnung Zahnarzt');});
    ok('Nur fertige Abschnitte kommen ins Feld',await page.locator('#q').inputValue()==='Rechnung Zahnarzt',await page.locator('#q').inputValue());
    await page.waitForTimeout(300);
    await page.evaluate(()=>sag('Oktober'));
    ok('Nach einer Pause hört es weiter, der nächste Abschnitt kommt dazu',await page.locator('#q').inputValue()==='Rechnung Zahnarzt Oktober',await page.locator('#q').inputValue());
    ok('Solange es hört, ist das Mikrofon als aktiv markiert',await page.locator('#mic').getAttribute('aria-busy')==='true');
    await page.locator('#mic').click();await page.waitForFunction(()=>!document.querySelector('#mic[aria-busy]'));
    ok('Der zweite Tipp beendet (stop am Plugin)',await page.evaluate(()=>window.ad.stops===1));
    await page.evaluate(()=>sag('spät'));
    ok('Ein später Abschnitt nach dem Ende landet nicht im Feld',await page.locator('#q').inputValue()==='Rechnung Zahnarzt Oktober');
    // Einstellung
    await navigateTo(page,'settings');
    if(process.env.LAUT)console.log(await page.evaluate(async()=>{try{const m=await import(new URL('vendor/sprachkern/spracherkennung.mjs',document.baseURI).href);return 'kern ok '+!!document.getElementById('panel-settings');}catch(e){return 'kern FEHLER '+e.message;}}));
    await page.locator('#pb-spracherkennung').waitFor({state:'attached'});
    const chips=await page.locator('#pb-spracherkennung [data-sr="weg"]').allTextContents();
    ok('Die Einstellung zeigt Google · Android · Auf dem Gerät',chips.join('|')==='Google|Android|Auf dem Gerät',chips);
    ok('„Android“ ist dort gewählt',await page.locator('#pb-spracherkennung [data-sr="weg"][data-weg="android"]').getAttribute('aria-checked')==='true');
    await page.evaluate(()=>{const b=document.querySelector('#pb-spracherkennung [data-sr="weg"][data-weg="system"]');b.click();});
    ok('Google wählen merkt sich die Wahl in pb_sprache_v1',await page.evaluate(()=>JSON.parse(localStorage.getItem('pb_sprache_v1')).weg==='system'&&!PBSpracherkennung.android()));
    await navigateTo(page,'search');await page.locator('#mic').click();await page.waitForFunction(()=>window.fensterAufrufe.length===1);
    ok('Mit Google hört wieder das Sprachfenster',await page.locator('#q').inputValue().then(v=>v.includes('aus dem Fenster')));
    ok('Keine Fehler in der Seite',errors.length===0,errors);
    await page.close();}
  // 2 · eine ältere Wahl „system“ bleibt; ohne Plugin (Browser/Windows) gibt es kein „Android“
  {const {page,errors}=await start(browser,{gemerkt:{weg:'system',stufe:'mittel',jeSprache:{}}});
    ok('Eine gespeicherte Wahl wird nicht überschrieben',await page.evaluate(()=>!PBSpracherkennung.android()));
    await page.close();
    const b=await start(browser,{gemerkt:{weg:'android',stufe:'mittel',jeSprache:{}},android:false});
    ok('Ohne Plugin fällt „android“ still auf das Fenster zurück',await b.page.evaluate(()=>!PBSpracherkennung.android()));
    await navigateTo(b.page,'settings');await b.page.locator('#pb-spracherkennung').waitFor({state:'attached'});
    ok('Ohne Plugin steht kein Chip „Android“ da',await b.page.locator('#pb-spracherkennung [data-sr="weg"][data-weg="android"]').count()===0);
    ok('Keine Fehler in der Seite (ohne Plugin)',errors.length+b.errors.length===0,[...errors,...b.errors]);
    await b.page.close();}
  // 2b · Mikrofon aus den Einstellungen geht an das Plugin; ein gewähltes, nicht verbundenes wird gemeldet, nie still ersetzt
  {const {page,errors}=await start(browser,{mikro:{id:'bluetooth:aa',name:'Funkgerät'}});
    await page.locator('#mic').click();await page.waitForFunction(()=>window.ad.starts.length===1);
    ok('Das gewählte Bluetooth-Mikrofon geht als Kennung des Plugins an start',await page.evaluate(()=>window.ad.starts[0].mikrofon===7),await page.evaluate(()=>window.ad.starts[0]));
    await page.locator('#mic').click();await page.waitForFunction(()=>!document.querySelector('#mic[aria-busy]'));
    await page.close();
    const b=await start(browser,{mikro:{id:'bluetooth:bb',name:'Weg'}});
    await b.page.locator('#mic').click();await b.page.waitForFunction(()=>!document.querySelector('#mic[aria-busy]'));
    ok('Ein gewähltes, nicht verbundenes Mikrofon wird gemeldet, es startet nichts',await b.page.evaluate(()=>window.ad.starts.length===0&&window.fensterAufrufe.length===0)&&(await b.page.locator('#toast').textContent()).includes('nicht verbunden'));
    ok('Keine Fehler (Mikrofon)',errors.length+b.errors.length===0,[...errors,...b.errors]);
    await b.page.close();}
  // 3 · ein Mikrofon in der Leiste: das Feld bekommt keins, der Knopf schreibt ins Feld
  {const {page,errors}=await start(browser);
    await page.evaluate(()=>{const t=document.createElement('textarea');t.id='probe-text';t.value='Hallo';document.body.append(t);const k=PBDiktat.knopf(t);k.id='probe-knopf';const leiste=document.createElement('div');leiste.append(k);document.body.append(leiste);});
    await page.waitForTimeout(200);
    ok('Das Feld mit Leisten-Mikrofon bekommt kein zweites Mikrofon',await page.evaluate(()=>!document.querySelector('#probe-text + .pb-dictate')&&!document.getElementById('probe-text').closest('.pb-dictate-wrap')));
    await page.evaluate(()=>{const t=document.getElementById('probe-text');t.focus();t.setSelectionRange(5,5);});
    await page.locator('#probe-knopf').click();await page.waitForFunction(()=>window.ad.starts.length===1);
    await page.evaluate(()=>sag('Klaus, wie geht es dir'));
    ok('Der Knopf in der Leiste schreibt an die Cursorstelle des Feldes',await page.locator('#probe-text').inputValue()==='Hallo Klaus, wie geht es dir',await page.locator('#probe-text').inputValue());
    await page.locator('#probe-knopf').click();await page.waitForFunction(()=>window.ad.stops===1);
    ok('Zweiter Tipp auf den Leisten-Knopf beendet',true);
    ok('Keine Fehler (Leiste)',errors.length===0,errors);
    await page.close();}
  // 3b · Co-Pilot (✦) führt zur einen Stelle der Wahl
  {const {page,errors}=await start(browser);
    await page.evaluate(()=>PBClaude.oeffnen());
    const k=page.locator('[data-pb-claude-sprache]:visible').first();await k.waitFor();
    ok('Im ✦-Fenster steht „Spracherkennung und Mikrofon ›“',(await k.textContent()).includes('Spracherkennung und Mikrofon'));
    await k.click();await page.waitForTimeout(400);
    ok('Der Knopf führt zur Wahl in den Einstellungen',await page.evaluate(()=>{const b=document.getElementById('pb-spracherkennung');const r=b?.getBoundingClientRect();return !!b&&document.getElementById('panel-settings')?.contains(b)&&r.top<innerHeight&&r.bottom>0;}));
    ok('Keine Fehler (Co-Pilot)',errors.length===0,errors);
    await page.close();}
  // 4 · live-mail setzt den Knopf in die Leiste des Schreibbereichs (Quelltext; der Schreibbereich braucht das Postfach)
  {const q=await readFile('assets/live-mail.js','utf8');
    ok('Der Schreibbereich holt das Mikrofon über PBDiktat.knopf für den Mailtext',/reader\.querySelector\("#pb-live-text"\), mic = body && window\.PBDiktat\?\.knopf\?\.\(body\)/.test(q)&&/if \(mic\) attachButton\.after\(mic\)/.test(q));}
}finally{await browser?.close();server.close();}
console.log(`${gruen} grün · ${rot} ROT`);
process.exit(rot?1:0);
