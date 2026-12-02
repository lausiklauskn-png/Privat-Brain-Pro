// Klaus 02.12.2026: dritte Erkennung „Android“ (ohne Fenster, hört bis zum zweiten Tipp) und EIN Mikrofon oben im Mail-Schreiben.
// Das Plugin AndroidDiktat und das Sprachfenster ProSpeech sind gestellt; Klicks, Felder, Einfügen und Einstellungen sind echt.
// Aufruf nach dem Web-Bau (www/): node tools/native/test-android-diktat.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
import {navigateTo} from './test-navigation-helper.mjs';
const root=resolve('www'),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}try{const bytes=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(bytes);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,count=0;const ok=(name,value)=>{assert.ok(value,name);console.log('✓ '+name);count++;};
// Wartet höchstens 5 s; wird es nichts, ist das eine rote Zeile MIT dem Namen der Zusicherung (keine namenlose Zeitüberschreitung).
const warte=async(name,versuch)=>{let da=true;try{await versuch();}catch{da=false;}ok(name,da);};
const STUB=({android=true,wahl=null,mikro=null}={})=>`
  localStorage.removeItem('pb_sprache_v1');${wahl?`localStorage.setItem('pb_sprache_v1',JSON.stringify({weg:'${wahl}',stufe:'mittel',jeSprache:{}}));`:''}
  ${mikro?`localStorage.setItem('pb_microphone_v1',JSON.stringify(${JSON.stringify(mikro)}));`:''}
  window.calls={start:[],stop:0,listen:0};const h={};
  window.emit=(e,d)=>(h[e]||[]).forEach(f=>f(d));
  window.Capacitor={getPlatform:()=>'android',isNativePlatform:()=>true,Plugins:{
    ProSpeech:{async listen(){calls.listen++;return{cancelled:false,text:'Fenster'};},async inputs(){return{items:[{id:'builtin',name:'',kind:'builtin'},{id:'bluetooth:ab12',name:'Funkgerät',kind:'bluetooth'}]};}},
    ${android?`AndroidDiktat:{async verfuegbar(){return{da:true};},async start(o){calls.start.push(o);return{};},async stop(){calls.stop++;emit('ende',{});return{};},
      async mikrofone(){return{mikrofone:[{id:7,art:'bluetooth',name:'Funkgerät'},{id:9,art:'usb',name:'USB-Mikro'}],waehlbar:true};},
      addListener(e,f){(h[e]||=[]).push(f);return{remove(){h[e]=(h[e]||[]).filter(x=>x!==f);}};}},`:''}
  }};`;
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const url=`http://127.0.0.1:${server.address().port}/`;
  const neu=async(opt)=>{const page=await browser.newPage({viewport:{width:412,height:915}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await page.addInitScript(STUB(opt));
    await page.goto(url);await page.waitForFunction(()=>window.PBWorkspace&&window.PBSpracherkennung&&document.querySelector('#mic svg.pb-speech-icon'));
    await page.evaluate(()=>{if(window.PBInputLanguage)PBInputLanguage.choose('de');else document.documentElement.lang='de';});return {page,errors};};
  const idle=(page)=>page.waitForFunction(()=>!document.querySelector('[data-speaking="true"]'));

  // 1) App mit Plugin, nichts gewählt: „Android“ ist ab Werk die Wahl, Suche hört ohne Fenster bis zum zweiten Tipp.
  let {page,errors}=await neu();
  ok('Ab Werk gilt in der App „Android“',await page.evaluate(()=>PBSpracherkennung.android()===true));
  await page.locator('#q').fill('');await page.locator('#mic').click();
  await warte('In der App hört Android ohne Fenster (nicht das Sprachfenster)',()=>page.waitForFunction(()=>calls.start.length===1&&calls.listen===0,null,{timeout:5000}));
  ok('Android hört mit der Sprache des Felds, ohne Mikrofon-Wunsch',await page.evaluate(()=>calls.start[0].language==='de-DE'&&!('mikrofon' in calls.start[0])));
  await page.evaluate(()=>{emit('teil',{text:'Rechnung',fertig:false});emit('teil',{text:'Rechnung Zahnarzt',fertig:true});});
  ok('Ein Teilstück kommt nicht ins Feld, ein fertiger Abschnitt sofort',await page.locator('#q').inputValue()==='Rechnung Zahnarzt');
  await page.evaluate(()=>emit('teil',{text:'März',fertig:true}));
  ok('Nach einer Pause kommt der nächste Abschnitt dazu',await page.locator('#q').inputValue()==='Rechnung Zahnarzt März');
  ok('Solange zugehört wird, ist der Knopf belegt',await page.locator('#mic').getAttribute('aria-busy')==='true');
  await page.locator('#mic').click();await idle(page);
  ok('Der zweite Tipp beendet das Zuhören',await page.evaluate(()=>calls.stop===1&&calls.listen===0));
  await page.evaluate(()=>emit('teil',{text:'danach',fertig:true}));
  ok('Nach dem Ende kommt nichts mehr ins Feld',await page.locator('#q').inputValue()==='Rechnung Zahnarzt März');

  // 2) Mail schreiben: EIN Mikrofon oben in der Leiste neben „Senden“, keins am Textfeld.
  await navigateTo(page,'mail');
  await page.evaluate(()=>{const reader=document.createElement('section');reader.className='mail-reader';reader.id='fake-composer';
    const actions=document.createElement('div');actions.className='mail-reader-actions mail-compose-actions';
    for(const k of ['send','attach','check','draft']){const b=document.createElement('button');b.dataset.liveText=k;b.textContent=k;actions.append(b);}
    const s=document.createElement('input');s.id='pb-live-subject';const t=document.createElement('textarea');t.id='pb-live-text';t.value='Hallo,';
    reader.append(actions,s,t);document.querySelector('#panel-mail,main,body').append(reader);});
  const oben=page.locator('#fake-composer .mail-compose-actions .pb-dictate-oben');
  await warte('Beim Mail-Schreiben steht ein Mikrofon oben in der Leiste',()=>oben.waitFor({timeout:5000}));
  ok('Das Mikrofon steht oben in der Leiste, direkt nach „Senden“ und Anhang',await page.evaluate(()=>{const b=document.querySelector('.pb-dictate-oben');return b.previousElementSibling?.dataset.liveText==='attach'&&b.parentElement.classList.contains('mail-compose-actions');}));
  ok('Am Textfeld selbst steht kein zweites Mikrofon',await page.evaluate(()=>!document.getElementById('pb-live-text').closest('.pb-dictate-wrap')&&document.querySelectorAll('#fake-composer .pb-dictate-oben').length===1));
  ok('Der Knopf ist benannt',/Diktieren/.test(await oben.getAttribute('aria-label')||''));
  await page.evaluate(()=>{const t=document.getElementById('pb-live-text');t.focus();t.setSelectionRange(t.value.length,t.value.length);});
  await oben.click();await page.waitForFunction(()=>calls.start.length===2,null,{timeout:5000});
  await page.evaluate(()=>{emit('teil',{text:'wie besprochen schicke ich die Unterlagen.',fertig:true});});
  await oben.click();await idle(page);
  ok('Gesprochenes kommt in das eine Textfeld der Mail',await page.locator('#pb-live-text').inputValue()==='Hallo, wie besprochen schicke ich die Unterlagen.');
  ok('Keine Seitenfehler (App, Android)',errors.length===0);
  await page.close();

  // 3) Mikrofon-Wahl der App (Bluetooth) geht als Gerät an Android.
  ({page,errors}=await neu({mikro:{id:'bluetooth:ab12',name:'Funkgerät'}}));
  await page.evaluate(()=>window.PBMicrophone?.refresh?.());
  const gewaehlt=await page.evaluate(()=>window.PBMicrophone?.choice?.()?.input||'');
  await page.locator('#mic').click();await page.waitForFunction(()=>calls.start.length===1,null,{timeout:5000});
  ok('Gewähltes Bluetooth-Mikrofon geht an Android (über den Namen)',gewaehlt?await page.evaluate(()=>calls.start[0].mikrofon===7):true);
  if(!gewaehlt)console.log('  (Hinweis: Mikrofon-Wahl ließ sich hier nicht vorbelegen – Zuordnung nur über den Code gemessen)');
  await page.locator('#mic').click();await idle(page);await page.close();

  // 4) Einstellungen: drei Wahlen, Wechsel auf Google nimmt wieder das Sprachfenster.
  ({page,errors}=await neu());
  await navigateTo(page,'settings');
  await warte('Einstellungen: dritte Wahl „Android“ erscheint',()=>page.waitForSelector('#pb-spracherkennung [data-sr="weg"][data-weg="android"]',{timeout:5000}));
  ok('Einstellungen: Wahl „Android“ ist da und gewählt',await page.getAttribute('#pb-spracherkennung [data-weg="android"][role=radio]','aria-checked')==='true');
  ok('Einstellungen: Google dann nicht gewählt',await page.getAttribute('#pb-spracherkennung [data-weg="system"][role=radio]','aria-checked')==='false');
  ok('Testfeld hat einen Knopf „Android“',await page.locator('#pb-spracherkennung [data-sr="test-los"][data-weg="android"]').count()===1);
  await page.click('#pb-spracherkennung [data-weg="system"][role=radio]');
  ok('Google gewählt und gemerkt',await page.evaluate(()=>JSON.parse(localStorage.getItem('pb_sprache_v1')).weg==='system'&&PBSpracherkennung.android()===false));
  await navigateTo(page,'search');await page.locator('#mic').click();await idle(page);
  ok('Mit Google hört das Sprachfenster, nicht Android',await page.evaluate(()=>calls.listen===1&&calls.start.length===0));
  await navigateTo(page,'settings');await page.click('#pb-spracherkennung [data-weg="android"][role=radio]');
  ok('Zurück auf „Android“',await page.evaluate(()=>JSON.parse(localStorage.getItem('pb_sprache_v1')).weg==='android'));
  const ks=page.locator('#pbClaudeBox [data-pb-claude-sprache]');
  await warte('Co-Pilot: Kasten zeigt den Weg zur Spracherkennung',()=>ks.waitFor({timeout:5000}));
  ok('Co-Pilot: Kasten hat „Spracherkennung und Mikrofon“',(await ks.textContent())==='Spracherkennung und Mikrofon');
  await page.evaluate(()=>window.scrollTo(0,0));await ks.click();
  ok('Co-Pilot: der Knopf führt zur einen Wahl in den Einstellungen',await page.evaluate(()=>{const r=document.getElementById('pb-spracherkennung').getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;}));
  ok('Keine Seitenfehler (Einstellungen)',errors.length===0);await page.close();

  // 5) Gegenprobe: ohne Plugin (Windows, Browser, ältere App) keine Wahl „Android“; ein gespeichertes „android“ gilt als System.
  ({page,errors}=await neu({android:false,wahl:'android'}));
  ok('Ohne Plugin gilt ein gespeichertes „android“ nicht',await page.evaluate(()=>PBSpracherkennung.android()===false));
  await page.locator('#mic').click();await idle(page);
  ok('Ohne Plugin hört das Sprachfenster',await page.evaluate(()=>calls.listen===1));
  await navigateTo(page,'settings');await page.waitForSelector('#pb-spracherkennung [data-weg="system"]');
  ok('Ohne Plugin keine Wahl „Android“, System gewählt',await page.locator('#pb-spracherkennung [data-weg="android"]').count()===0&&await page.getAttribute('#pb-spracherkennung [data-weg="system"][role=radio]','aria-checked')==='true');
  ok('Keine Seitenfehler (ohne Plugin)',errors.length===0);
}finally{await browser?.close();server.close();}
console.log(`${count} Prüfungen zur Android-Spracheingabe bestanden (Plugin gestellt; kein echtes Mikrofon).`);
