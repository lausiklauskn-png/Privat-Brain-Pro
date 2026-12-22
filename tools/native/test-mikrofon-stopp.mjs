// Mikrofon geht wieder zu (Befund WPP/FA/DO/PA über HS5, 22.12.2026): „Stopp“, bevor das Mikrofon offen ist oder während Android noch
// nach der Erlaubnis fragt. Echter Browser, gebautes www/, echter Sprach-Kern; gestellt sind Erlaubnis, Öffnen des Mikrofons (ein echter,
// stiller Tonstrom, der erst auf Kommando kommt) und AndroidDiktat. Gemessen wird der Zustand der Tonspur selbst.
// SABOTAGE=<n> nimmt je einen Schutz heraus (tools/native/gegenprobe-mikrofon-stopp.mjs).
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
import {navigateTo} from './test-navigation-helper.mjs';
import {bis} from '../bis.mjs';
import {FAELLE} from './mikrofon-stopp-faelle.mjs';
const root=resolve('www'),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
const fall=process.env.SABOTAGE===undefined?null:FAELLE[+process.env.SABOTAGE];
const server=createServer(async(req,res)=>{const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  try{let b=await readFile(path);
    if(fall&&path.endsWith(sep+fall.datei)){const t=String(b);if(t.split(fall.suche).length!==2){console.log('TOTER ANKER');process.exit(3);}b=Buffer.from(t.replace(fall.suche,()=>fall.ersatz));}
    res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,gruen=0,rot=0;const ok=(name,value,d)=>{if(value){console.log('✓ '+name);gruen++;}else{console.log('ROT '+name+(d===undefined?'':' '+JSON.stringify(d)));rot++;}};
const G='#pb-spracherkennung ';
const start=async({weg='geraet',erlaubt=true}={})=>{
  const ctx=await browser.newContext({viewport:{width:412,height:915}}),page=await ctx.newPage(),url=`http://127.0.0.1:${server.address().port}/`,fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(({weg,erlaubt})=>{
    delete window.SpeechRecognition;delete window.webkitSpeechRecognition;
    localStorage.setItem('pb_sprache_v1',JSON.stringify({weg,stufe:'klein'}));
    if(weg==='android')localStorage.setItem('pb_microphone_v1',JSON.stringify({id:'bluetooth:aa',name:'Funkgerät',kind:'bluetooth'}));
    const m=window.mik={fenster:0,fragen:0,verlangt:0,spuren:[],auf:null,ja:null,starts:0,liste:null,erlaubt};
    const P={ProSpeech:{async listen(){m.fenster++;return{cancelled:true};},async inputs(){return{items:[{id:'bluetooth:aa',name:'Funkgerät',kind:'bluetooth'}]};}},
      ProSemantic:{async getState(){return{installed:false,ablage:false};}},
      ModellAblage:{async stand(){return{gewaehlt:false,ort:'',schreiben:true,binaer:true};},async info(){return{da:false};},async isolation(){return{};},
        async checkPermissions(){return{mikrofon:m.erlaubt?'granted':'prompt'};},requestPermissions(){m.fragen++;return new Promise(g=>{m.ja=()=>g({mikrofon:'granted'});});}}};
    if(weg==='android')P.AndroidDiktat={async start(){m.starts++;return{};},async stop(){},mikrofone(){return new Promise(g=>{m.liste=()=>g({mikrofone:[{id:7,art:'bluetooth',name:'Funkgerät'}]});});},addListener(){return{remove(){}};}};
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:P};
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{enumerateDevices:async()=>[],getUserMedia:()=>{m.verlangt++;return new Promise(g=>{m.auf=()=>{
      const c=new AudioContext(),z=c.createMediaStreamDestination(),o=c.createOscillator(),leise=c.createGain();leise.gain.value=0;o.connect(leise).connect(z);o.start();
      m.spuren.push(...z.stream.getTracks());g(z.stream);};});}}});
    m.offen=()=>m.spuren.filter(t=>t.readyState==='live').length;
    caches.open('transformers-cache').then(c=>Promise.all(['onnx/encoder_model_int8.onnx','onnx/decoder_model_merged_int8.onnx'].map(d=>
      c.put('https://huggingface.co/onnx-community/whisper-base/resolve/27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c/'+d,new Response('x',{headers:{'content-length':'1'}})))));
  },{weg,erlaubt});
  await page.goto(url);await page.waitForFunction(()=>window.PBWorkspace&&window.PBSpracherkennung);
  await page.reload();await page.waitForFunction(()=>window.PBWorkspace&&window.PBSpracherkennung&&document.querySelector('#mic svg.pb-speech-icon'));
  if(weg==='geraet')await page.waitForFunction(()=>PBSpracherkennung.wahl('de-DE'));
  return{page,fehler,ctx};
};
const da=(page,f,ms=4000)=>page.waitForFunction(f,null,{timeout:ms}).then(()=>true).catch(()=>false);
const frei=page=>da(page,()=>!document.querySelector('[data-speaking="true"]'));
const ruhe=page=>page.waitForTimeout(400);   /* Zeit, in der ein Fehler das Mikrofon offen ließe */
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  /* 1 · Diktat: Stopp, bevor das Mikrofon offen ist */
  {const {page,fehler,ctx}=await start();await navigateTo(page,'search');
    await page.locator('#mic').click();await da(page,()=>mik.verlangt===1);await page.locator('#mic').click();
    ok('Diktat, Stopp vor dem Öffnen: der Knopf ist sofort wieder frei',await frei(page));
    await page.evaluate(()=>mik.auf());await ruhe(page);
    ok('Diktat, Stopp vor dem Öffnen: das Mikrofon geht wieder zu',await page.evaluate(()=>mik.spuren.length===1&&mik.offen()===0));
    ok('Diktat, Stopp vor dem Öffnen: kein Sprachfenster springt auf, keine Anzeige bleibt',await page.evaluate(()=>mik.fenster===0&&!document.querySelector('.pb-denkt')));
    await page.locator('#mic').click();const wieder=await da(page,()=>mik.verlangt===2);if(wieder)await page.evaluate(()=>mik.auf());
    ok('Danach hört das Diktat wieder zu (Mikrofon offen)',wieder&&await da(page,()=>mik.offen()===1));
    await ruhe(page);await page.locator('#mic').click();
    ok('Gewöhnlicher Stopp: Knopf frei, Mikrofon zu',await frei(page)&&await page.evaluate(()=>mik.offen()===0));
    ok('Keine Seitenfehler (Diktat)',fehler.length===0,fehler);await ctx.close();}
  /* 2 · Diktat: Stopp während der Erlaubnis-Abfrage */
  {const {page,fehler,ctx}=await start({erlaubt:false});await navigateTo(page,'search');
    await page.evaluate(()=>{window.meldungen=[];const t=window.toast;window.toast=(m,...r)=>{meldungen.push(m);return t?.(m,...r);};window.alert=m=>meldungen.push(m);});
    await page.locator('#mic').click();await da(page,()=>mik.fragen===1);await page.locator('#mic').click();
    ok('Diktat, Stopp während der Abfrage: der Knopf ist sofort wieder frei',await frei(page));
    await page.evaluate(()=>mik.ja());await ruhe(page);
    ok('Diktat, Stopp während der Abfrage: das Mikrofon wird gar nicht erst geöffnet',await page.evaluate(()=>mik.verlangt===0&&mik.fenster===0));
    ok('Diktat, Stopp während der Abfrage: keine falsche Meldung „nicht erlaubt“',await page.evaluate(()=>meldungen.length===0),await page.evaluate(()=>meldungen));
    ok('Keine Seitenfehler (Abfrage)',fehler.length===0,fehler);await ctx.close();}
  /* 3 · Der Kern scheitert nach dem Öffnen */
  {const {page,ctx}=await start();await navigateTo(page,'search');
    await page.locator('#mic').click();await da(page,()=>mik.verlangt===1);
    await page.evaluate(()=>{const o=AudioContext.prototype.createScriptProcessor;AudioContext.prototype.createScriptProcessor=()=>{AudioContext.prototype.createScriptProcessor=o;throw new Error('gestellt');};mik.auf();});
    ok('Kern scheitert nach dem Öffnen: Mikrofon zu, das System hört',await da(page,()=>mik.fenster===1&&mik.offen()===0));await ctx.close();}
  /* 4 · Kalender (PBDiktat.sitzung) */
  {const {page,ctx}=await start();
    await page.evaluate(()=>{window.enden=[];window.griff=PBDiktat.sitzung('de-DE',()=>{},f=>enden.push(f));});await da(page,()=>mik.verlangt===1);
    await page.evaluate(()=>griff.stopp());const e=await da(page,()=>enden.length===1);await page.evaluate(()=>mik.auf());await ruhe(page);
    ok('Kalender-Mikrofon, Stopp vor dem Öffnen: beendet und zu',e&&await page.evaluate(()=>mik.offen()===0&&mik.fenster===0));await ctx.close();}
  /* 5 · Testfeld */
  {const {page,fehler,ctx}=await start();await navigateTo(page,'settings');
    await page.locator(G+'[data-sr-test] > summary').click();const w=page.locator(G+'[data-sr="test-los"][data-weg="whisper"]'),f=page.locator(G+'[data-sr="test-fertig"]');
    await w.click();await da(page,()=>mik.verlangt===1);await f.click();
    ok('Testfeld, „Fertig“ vor dem Öffnen: die Knöpfe stehen wieder da',await w.waitFor({timeout:4000}).then(()=>true).catch(()=>false));
    await page.evaluate(()=>mik.auf());await ruhe(page);
    ok('Testfeld, „Fertig“ vor dem Öffnen: das Mikrofon geht wieder zu',await page.evaluate(()=>mik.spuren.length===1&&mik.offen()===0));
    ok('Keine Seitenfehler (Testfeld)',fehler.length===0,fehler);await ctx.close();}
  {const {page,ctx}=await start({erlaubt:false});await navigateTo(page,'settings');
    await page.locator(G+'[data-sr-test] > summary').click();const w=page.locator(G+'[data-sr="test-los"][data-weg="whisper"]'),f=page.locator(G+'[data-sr="test-fertig"]');
    await w.click();await da(page,()=>mik.fragen===1);const fertig=await f.waitFor({timeout:2000}).then(()=>true).catch(()=>false);if(fertig)await f.click();
    ok('Testfeld, während der Abfrage: „Fertig“ steht da und beendet',fertig&&await w.waitFor({timeout:4000}).then(()=>true).catch(()=>false));
    await page.evaluate(()=>mik.ja());await ruhe(page);
    ok('Testfeld, während der Abfrage beendet: das Mikrofon wird gar nicht erst geöffnet',await page.evaluate(()=>mik.verlangt===0));await ctx.close();}
  /* 6 · Weg „Android“: Stopp, während das gewählte Mikrofon noch gesucht wird */
  {const {page,ctx}=await start({weg:'android'});await navigateTo(page,'search');
    const id=await page.evaluate(()=>window.PBMicrophone?.choice?.().input);
    await page.locator('#mic').click();const sucht=await bis(page,()=>!!mik.liste,{}).then(()=>true).catch(()=>false);await page.locator('#mic').click();await page.evaluate(()=>mik.liste?.());await ruhe(page);
    ok('Android, Stopp während der Mikrofon-Suche: hört gar nicht erst zu',sucht&&await frei(page)&&await page.evaluate(()=>mik.starts===0),{id,sucht});
    await page.evaluate(()=>{mik.liste=null;window.griff=PBDiktat.sitzung('de-DE',()=>{},()=>{});});await da(page,()=>!!mik.liste);await page.evaluate(()=>{griff.stopp();mik.liste?.();});await ruhe(page);
    ok('Android im Kalender, Stopp während der Mikrofon-Suche: hört gar nicht erst zu',await page.evaluate(()=>mik.starts===0));
    await page.evaluate(()=>{mik.liste=null;window.griff=PBDiktat.sitzung('de-DE',()=>{},()=>{});});await da(page,()=>!!mik.liste);await page.evaluate(()=>mik.liste?.());
    ok('Android ohne Stopp: hört zu (die Probe misst etwas)',await da(page,()=>mik.starts===1));await ctx.close();}
  /* 7 · Browser mit fest gewähltem Mikrofon (native-microphone.js) */
  {const ctx=await browser.newContext(),page=await ctx.newPage(),url=`http://127.0.0.1:${server.address().port}/`;
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.addInitScript(()=>{
      localStorage.setItem('pb_microphone_v1',JSON.stringify({id:'g1',name:'Funkgerät',kind:'other'}));
      const m=window.mik={verlangt:0,starts:0,enden:0,spuren:[],auf:null};
      window.SpeechRecognition=class extends EventTarget{start(){m.starts++;}stop(){this.dispatchEvent(new Event('end'));}abort(){this.stop();}};window.webkitSpeechRecognition=undefined;
      Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{enumerateDevices:async()=>[{kind:'audioinput',deviceId:'g1',label:'Funkgerät'}],addEventListener(){},getUserMedia:()=>{m.verlangt++;return new Promise(g=>{m.auf=()=>{
        const z=new AudioContext().createMediaStreamDestination();m.spuren.push(...z.stream.getTracks());g(z.stream);};});}}});
      window.neu=()=>{const r=new SpeechRecognition();r.addEventListener('end',()=>m.enden++);r.start();return r;};});
    await page.goto(url);await page.waitForFunction(()=>window.PBMicrophone&&window.PBWorkspace);
    await page.evaluate(()=>{window.r1=neu();});const eins=await da(page,()=>mik.verlangt===1);await page.evaluate(()=>{r1.stop();mik.auf?.();});await ruhe(page);
    ok('Browser mit gewähltem Mikrofon, Stopp vor dem Öffnen: hört nicht zu, Mikrofon zu',eins&&await page.evaluate(()=>mik.starts===0&&mik.enden===1&&mik.spuren.length===1&&mik.spuren.every(t=>t.readyState==='ended')),await page.evaluate(()=>({...mik,spuren:mik.spuren.map(t=>t.readyState)})));
    await page.evaluate(()=>{window.r2=neu();});await da(page,()=>mik.verlangt===2);await page.evaluate(()=>mik.auf());const hoert=await da(page,()=>mik.starts===1);await page.evaluate(()=>r2.stop());
    ok('Browser, gewöhnlicher Stopp: hörte zu, danach zu',hoert&&await page.evaluate(()=>mik.spuren.every(t=>t.readyState==='ended')));await ctx.close();}
}finally{await browser?.close();server.close();}
console.log(`${gruen} grün · ${rot} ROT`);process.exit(rot?1:0);
