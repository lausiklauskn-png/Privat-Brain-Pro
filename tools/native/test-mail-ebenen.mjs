// Probe „Postfach im Handyformat“ (Klaus 07.12.2026, Brief Familienakte Teil 7, Punkte 21–26; Vorbild Telekom Mail).
// Schmal: Vollbild im Mail-Reiter, drei Ebenen Ordner → Mails → Mail, Schreiben im Vollbild, EIN Zurück an derselben Stelle,
// runder Knopf unten rechts. Breit: geteilte Ansicht, Ordnerspalte auf Symbole einklappbar, „übereinander“ mit kleiner Liste.
// Meldungen flach, ein Tipp schließt. Postfach gestellt (ProMail im Browser), kein echter Anbieter.
// BILDER=1 legt die Bilder der Vorschau docs/vorschau/mail-handyformat-1.0.72/ neu an.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {existsSync} from 'node:fs';
import {chromium} from 'playwright-core';

const root=resolve('www');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));
  if(!path.startsWith(root+sep))return res.writeHead(403).end();
  let data;try{data=await readFile(path);}catch{return res.writeHead(404).end();}
  res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(data);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
const BILDER=process.env.BILDER==='1'?'docs/vorschau/mail-handyformat-1.0.72/':'';
let count=0;
const ok=(name,value,details)=>{assert.ok(value,details===undefined?name:name+'; '+JSON.stringify(details));console.log('✓ '+name);count++;};
const exe=process.env.CB_CHROMIUM||['/usr/bin/chromium','/opt/pw-browsers/chromium'].find(p=>existsSync(p));
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:390,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.context().route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const stellen=()=>{
    window.pbMailPrefetch=false;window.mailCalls=[];
    const acc={id:'11111111-1111-4111-8111-111111111111',email:'klaus@example.invalid',provider:'telekom'};
    const items=Array.from({length:12},(_,i)=>({uid:100-i,subject:['Rechnung Dezember','Termin Zahnarzt','Newsletter Herbst','Paket unterwegs','Einladung Grillfest'][i%5],from:['stadtwerke@example.invalid','praxis@example.invalid','shop@example.invalid'][i%3],flags:i%3?['\\Seen']:[],size:1000,date:Date.parse('2026-12-07T14:00:00Z')-i*3600e3}));
    const log=(method,args)=>window.mailCalls.push({method,args});
    window.Capacitor={Plugins:{ProDevice:{async getInfo(){return{platform:'android',versionName:'1.0.72',nativeMail:true};}},ProMail:{
      async accounts(){return{items:[acc]};},async addAccount(){return acc;},
      async folders(){return{items:[{path:'INBOX',name:'INBOX',specialUse:'',total:42},{path:'Spam',name:'Spam',specialUse:'',total:2},{path:'Trash',name:'Trash',specialUse:'',total:4},{path:'Sent',name:'Sent',specialUse:''},{path:'Drafts',name:'Drafts',specialUse:''},{path:'Erledigt',name:'Erledigt',specialUse:''}]};},
      async messages(a){log('messages',a);return{validity:'1',total:a.folder==='INBOX'?42:a.folder==='Spam'?2:0,items:a.folder==='INBOX'?items:a.folder==='Spam'?[{uid:5,subject:'Gewinnspiel',from:'x@example.invalid',flags:[],size:10,date:Date.now()}]:[],next:null};},
      async message(a){log('message',a);return{subject:'Rechnung Dezember',from:'stadtwerke@example.invalid',to:acc.email,messageId:'<x@example.invalid>',replyTo:'stadtwerke@example.invalid',text:'Sehr geehrter Herr Muster,\n\nanbei Ihre Rechnung.\n\nViele Grüße',raw:'From: stadtwerke@example.invalid\r\n\r\nx',attachments:[{name:'rechnung.pdf',type:'application/pdf',data:btoa('x')}]};},
      async action(a){log('action',a);return{ok:true};},async actions(a){log('actions',a);return{ok:true,done:a.uids.length,missing:0};},
      async saved(){return{items:[]};},async saveDraft(){return{ok:true};},async send(a){log('send',a);return{status:'sent'};}
    }}};
  };
  await page.addInitScript(stellen);
  await page.goto(url);await page.waitForFunction(()=>window.PBMailDevice&&window.PBWorkspace&&window.PBNavigation);
  await page.locator('[data-tab="mail"]').click();
  await page.locator('#mailWorkspace [data-live-uid="100"]').waitFor({state:'visible'});
  const mail=page.locator('#mailWorkspace');
  const zustand=()=>page.evaluate(()=>{
    const vis=e=>Boolean(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
    const app=document.querySelector('#mailWorkspace .live-mail'),kopf=document.querySelector('[data-mail-ebenen-kopf]');
    const zurueck=[...document.querySelectorAll('#mailWorkspace [data-live-text=back],#mailWorkspace [data-mail-zurueck]')].filter(vis);
    return {ebene:app.dataset.ebene||'',kopf:vis(kopf),titel:kopf.querySelector('.mail-ebene-titel').textContent,zahl:kopf.querySelector('.mail-ebene-titel').dataset.zahl||'',
      knoepfe:[...kopf.querySelectorAll('[data-mail-ebene-knopf]')].filter(vis).map(b=>b.dataset.mailEbeneKnopf),
      zurueck:zurueck.length,zurueckOben:zurueck[0]?Math.round(zurueck[0].getBoundingClientRect().top):-1,zurueckLinks:zurueck[0]?Math.round(zurueck[0].getBoundingClientRect().left):-1,
      ordner:vis(app.querySelector('.mail-folders')),liste:vis(app.querySelector('.mail-list')),leser:vis(app.querySelector('.mail-reader')),
      konto:vis(document.querySelector('#mailWorkspace .mail-account-bar')),
      kopfApp:vis(document.querySelector('.wrap>header.top')),reiter:vis(document.querySelector('.wrap>.native-toolbar-row')),
      vollbild:document.documentElement.classList.contains('pb-mail-vollbild'),
      fab:vis(app.querySelector('[data-mail-fab]'))?app.querySelector('[data-mail-fab]').dataset.mailFab:'',
      menu:vis(app.querySelector('.mail-reader>.mail-reader-actions')),
      seite:document.querySelector('.panel.on')?.id,scroll:document.documentElement.scrollWidth<=innerWidth};
  });
  const zurueck=()=>page.locator('[data-mail-zurueck]').click();
  const bild=async name=>{if(BILDER){await page.waitForTimeout(250);await page.screenshot({path:BILDER+name+'.png'});}};

  // ---- schmal: Liste ----
  let z=await zustand();
  ok('Narrow: the Mail tab opens on the list of the inbox, alone in the window',z.ebene==='liste'&&z.liste&&!z.ordner&&!z.leser,z);
  ok('Narrow: the Mail tab is a true full screen – app header and tab bar are gone (Punkt 26)',z.vollbild&&!z.kopfApp&&!z.reiter,z);
  ok('Narrow: exactly ONE back control on screen, top left',z.zurueck===1&&z.zurueckOben<60&&z.zurueckLinks<30,z);
  ok('List level header shows the folder name and its count',z.titel==='Posteingang'&&z.zahl==='42',z);
  ok('List level: the account row is out of the way; refresh stays in the header',!z.konto&&z.knoepfe.join()==='refresh',z);
  ok('List level: round button bottom right writes a new mail',z.fab==='compose',z);
  ok('No horizontal overflow on the phone',z.scroll,z);
  const zeile=await page.evaluate(()=>{const n=document.querySelector('#mailWorkspace .live-mail>.mail-notice');return {ort:n.hasAttribute('data-mail-ort'),sichtbar:n.getClientRects().length>0};});
  ok('The place line "account · folder" is not repeated under the header',zeile.ort&&!zeile.sichtbar,zeile);
  await bild('schmal-2-liste');

  // ---- schmal: Ordner ----
  const obenVorher=z.zurueckOben;
  await zurueck();await page.waitForTimeout(150);z=await zustand();
  ok('Back from the list shows the folder list alone, with counts',z.ebene==='ordner'&&z.ordner&&!z.liste&&!z.leser&&await mail.locator('.live-mail [data-mail-folder=inbox] small').textContent()==='42',z);
  ok('Folder level: the account row (account, refresh, more) is there; still one back control at the same place',z.konto&&z.zurueck===1&&z.zurueckOben===obenVorher,z);
  const ordnerZeilen=await page.evaluate(()=>[...document.querySelectorAll('#mailWorkspace .live-mail .mail-folders>.mail-folder')].map(b=>Math.round(b.getBoundingClientRect().width)));
  ok('Folder level: one folder per line across the window',ordnerZeilen.length>=8&&ordnerZeilen.every(w=>w>300),ordnerZeilen);
  await bild('schmal-1-ordner');
  await mail.locator('.live-mail [data-mail-folder=spam]').click();
  await page.waitForFunction(()=>window.mailCalls.filter(c=>c.method==='messages').at(-1)?.args.folder==='Spam');await page.waitForTimeout(150);
  z=await zustand();
  ok('A tap on a folder opens its mails (same loading as before)',z.ebene==='liste'&&z.titel==='Spam'&&z.liste,z);
  await zurueck();await mail.locator('.live-mail [data-mail-folder=inbox]').click();
  await mail.locator('[data-live-uid="100"]').waitFor({state:'visible'});

  // ---- schmal: Mail ----
  await mail.locator('[data-live-uid="100"]').click();
  await mail.locator('.live-mail .mail-reader h3').waitFor({state:'visible'});await page.waitForTimeout(200);
  z=await zustand();
  ok('A mail opens alone in the full window',z.ebene==='mail'&&z.leser&&!z.liste&&!z.ordner,z);
  ok('Mail header: "1 von 42", forward and "⋯" – nothing else',z.titel==='1 von 42'&&z.knoepfe.join()==='forward,mehr',z);
  ok('Mail: still ONE back control at the same place; the old row of buttons is folded away',z.zurueck===1&&z.zurueckOben===obenVorher&&!z.menu,z);
  ok('Mail: the round button answers',z.fab==='reply',z);
  const absender=mail.locator('.live-mail .mail-reader>h3+.mail-muted');
  const zu=await absender.evaluate(e=>({h:e.getBoundingClientRect().height,ws:getComputedStyle(e).whiteSpace}));
  await absender.click();
  const auf=await absender.evaluate(e=>({offen:e.hasAttribute('data-offen'),ws:getComputedStyle(e).whiteSpace}));
  ok('Sender line is one line; a tap shows "An" as well',zu.ws==='nowrap'&&auf.offen&&auf.ws!=='nowrap',{zu,auf});
  await bild('schmal-3-mail');
  await page.locator('[data-mail-ebene-knopf=mehr]').click();await page.waitForTimeout(150);
  const menu=await page.evaluate(()=>{const a=document.querySelector('#mailWorkspace .mail-reader>.mail-reader-actions'),r=a.getBoundingClientRect(),k=document.querySelector('[data-mail-ebenen-kopf]').getBoundingClientRect();
    const vis=e=>e.getClientRects().length>0;
    return {offen:a.hasAttribute('data-ebene-menu'),top:Math.round(r.top),kopf:Math.round(k.bottom),rechts:Math.round(r.right),breite:innerWidth,
      eintraege:[...a.querySelectorAll('[data-live-text]')].filter(vis).map(b=>b.dataset.liveText),verschieben:vis(a.querySelector('select'))};});
  ok('"⋯" opens the mail actions as a list under the header',menu.offen&&menu.top>=menu.kopf-1&&menu.rechts<=menu.breite,menu);
  ok('The list has trash, spam, unread, move – and not reply/forward/back twice',['trash','spam','read'].every(k=>menu.eintraege.includes(k))&&menu.verschieben&&!menu.eintraege.some(k=>['reply','forward','back'].includes(k)),menu);
  await bild('schmal-4-menu');
  await page.mouse.click(40,500);await page.waitForTimeout(120);
  ok('A tap beside the list closes it',!(await zustand()).menu);
  await page.locator('[data-mail-ebene-knopf=mehr]').click();
  await mail.locator('.live-mail .mail-reader-actions[data-ebene-menu] [data-live-text=read]').click();await page.waitForTimeout(150);
  const eintrag=await page.evaluate(()=>({calls:window.mailCalls.filter(c=>c.method==='action').map(c=>c.args.action)}));
  ok('An entry works and closes the list (mark as unread goes to the provider)',!(await zustand()).menu&&eintrag.calls.includes('unread'),{...eintrag,menu:(await zustand()).menu});
  await page.waitForFunction(()=>!document.querySelector('[data-mail-ebene-knopf=forward]').disabled,null,{timeout:15000});
  await page.evaluate(()=>{window.weiter=0;document.querySelector('#mailWorkspace .mail-reader-actions [data-live-text=forward]').addEventListener('click',()=>window.weiter++);});
  await page.locator('[data-mail-ebene-knopf=forward]').click();await page.waitForTimeout(150);
  ok('Forward in the header presses the mail\'s own forward button (same way as before)',await page.evaluate(()=>window.weiter)===1);
  await zurueck();await page.waitForTimeout(150);
  await mail.locator('[data-live-uid="100"]').click();await mail.locator('.live-mail .mail-reader h3').waitFor({state:'visible'});
  await page.locator('[data-mail-fab]').click();await page.waitForTimeout(150);
  z=await zustand();
  ok('The round button answers: writing in full screen with "Re:"',z.ebene==='schreiben'&&(await page.locator('#pb-live-subject').inputValue())==='Re: Rechnung Dezember',z);

  // ---- schmal: Schreiben ----
  z=await zustand();
  const schreiben=await page.evaluate(()=>{const t=document.querySelector('#pb-live-text').getBoundingClientRect(),s=document.querySelector('[data-live-field=subject] .mail-ebene-feldknopf');
    return {textHoehe:Math.round(t.height),fenster:innerHeight,unten:Math.round(t.bottom),klammer:Boolean(s&&s.getClientRects().length),
      cc:Boolean(document.querySelector('#mailWorkspace .mail-copy-fields>summary')?.getClientRects().length)};});
  ok('Writing header: close, send and "⋯"; no round button',z.knoepfe.join()==='send,mehr'&&z.zurueck===1&&!z.fab&&await page.locator('[data-mail-zurueck]').getAttribute('aria-label')==='Schließen',z);
  ok('Writing: To with Cc/Bcc, subject with a paper clip, the text takes the rest of the window',schreiben.cc&&schreiben.klammer&&schreiben.textHoehe>schreiben.fenster*0.4&&schreiben.unten<=schreiben.fenster,schreiben);
  await page.locator('[data-mail-ebene-knopf=mehr]').click();await page.waitForTimeout(100);
  const schreibMenu=await page.evaluate(()=>[...document.querySelectorAll('#mailWorkspace .mail-compose-actions[data-ebene-menu] [data-live-text]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.liveText));
  ok('"⋯" while writing: attachments, check, save draft (send is in the header)',['attach','check','draft'].every(k=>schreibMenu.includes(k))&&!schreibMenu.includes('send'),schreibMenu);
  await page.mouse.click(40,700);
  await page.locator('#pb-live-to').fill('');await page.locator('#pb-live-subject').fill('');await page.locator('#pb-live-text').fill('');
  await page.locator('#pb-live-to').fill('receiver@example.invalid');await page.locator('#pb-live-subject').fill('Hallo');await page.locator('#pb-live-text').fill('Text');
  if(BILDER)await page.evaluate(()=>{document.querySelector('#mailWorkspace .live-mail>.mail-notice').textContent='';}); // gestelltes Postfach ohne Tresor: dessen Meldung gehört nicht ins Bild
  await bild('schmal-5-schreiben');
  await page.locator('[data-mail-ebene-knopf=send]').click();
  await page.waitForFunction(()=>window.mailCalls.some(c=>c.method==='send'));await page.waitForTimeout(250);
  z=await zustand();
  ok('Send in the header sends once and the list stands there again',z.ebene==='liste'&&await page.evaluate(()=>window.mailCalls.filter(c=>c.method==='send').length)===1,z);

  // ---- Meldungen ----
  const meldung=await page.evaluate(()=>{const n=document.querySelector('#mailWorkspace .live-mail>.mail-notice'),r=n.getBoundingClientRect(),lh=parseFloat(getComputedStyle(n).lineHeight)||20;return {text:n.textContent,h:r.height,lh,sicht:r.height>0};});
  ok('Messages are flat: at most two lines',meldung.sicht&&meldung.text.startsWith('Gesendet.')&&meldung.h<=meldung.lh*2+10,meldung);
  await mail.locator('.live-mail>.mail-notice').click();
  ok('A tap closes the message',await mail.locator('.live-mail>.mail-notice').isHidden());
  await page.evaluate(()=>{document.querySelector('#mailWorkspace .live-mail>.mail-notice').textContent='Neuer Satz.';});
  ok('A new message stands there again',await mail.locator('.live-mail>.mail-notice').isVisible());

  // ---- Zurück aus dem Postfach, auch mit Androids Zurück ----
  await mail.locator('[data-live-uid="100"]').click();await mail.locator('.live-mail .mail-reader h3').waitFor({state:'visible'});
  await page.evaluate(()=>window.PBNavigation.back());await page.waitForTimeout(150);
  ok('Android back from a mail goes to the list, not out of the mailbox',(await zustand()).ebene==='liste');
  await page.evaluate(()=>window.PBNavigation.back());await page.waitForTimeout(150);
  ok('Android back from the list goes to the folders',(await zustand()).ebene==='ordner');
  await zurueck();await page.waitForTimeout(300);
  z=await zustand();
  ok('Back on the folder level leaves the mailbox to the page with the tab bar',z.seite!=='panel-mail'&&!z.vollbild&&z.kopfApp&&z.reiter,z);
  await page.locator('[data-tab="mail"]').click();await page.waitForTimeout(200);
  ok('Coming back: full screen again',(await zustand()).vollbild);

  // ---- breit ----
  await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(250);
  await mail.locator('.live-mail [data-mail-folder=inbox]').click();
  await mail.locator('[data-live-uid="100"]').click();await mail.locator('.live-mail .mail-reader h3').waitFor({state:'visible'});await page.waitForTimeout(200);
  z=await zustand();
  ok('Wide: split view stays – folders, list and mail side by side, no level header, app header back',!z.ebene&&!z.kopf&&z.ordner&&z.liste&&z.leser&&z.kopfApp&&!z.vollbild&&z.fab==='',z);
  await bild('breit-1-nebeneinander');
  const breiteVorher=await mail.locator('.live-mail .mail-folders').evaluate(e=>e.getBoundingClientRect().width);
  await page.locator('[data-mail-ordner-klappe]').click();await page.waitForTimeout(200);
  const klein=await page.evaluate(()=>{const n=document.querySelector('#mailWorkspace .live-mail .mail-folders'),b=n.querySelector('[data-mail-folder=inbox]'),icon=b.querySelector('svg,.workspace-icon');
    return {breite:Math.round(n.getBoundingClientRect().width),schrift:getComputedStyle(b).fontSize,icon:icon?Math.round(icon.getBoundingClientRect().width):0,zahl:b.querySelector('small')?.getClientRects().length||0,
      liste:Math.round(document.querySelector('#mailWorkspace .live-mail .mail-list').getBoundingClientRect().left)};});
  ok('Wide: the folder column folds to line symbols',breiteVorher>120&&klein.breite<=60&&klein.schrift==='0px'&&klein.icon>=12&&klein.zahl===0,{breiteVorher,klein});
  await bild('breit-2-eingeklappt');
  await page.reload();await page.waitForFunction(()=>window.PBWorkspace);await page.locator('[data-tab="mail"]').click();
  await mail.locator('[data-live-uid="100"]').waitFor({state:'visible'});await page.waitForTimeout(250);
  ok('The folded column is remembered',await mail.locator('.live-mail .mail-layout').evaluate(e=>e.hasAttribute('data-ordner-klein')));
  await mail.locator('.live-mail [data-mail-folder=spam]').click();
  await page.waitForFunction(()=>window.mailCalls.filter(c=>c.method==='messages').at(-1)?.args.folder==='Spam');
  ok('A folder symbol still opens its folder',true);
  await page.locator('[data-mail-ordner-klappe]').click();await page.waitForTimeout(200);
  ok('One click opens the column again with names',await mail.locator('.live-mail .mail-folders').evaluate(e=>e.getBoundingClientRect().width>120&&getComputedStyle(e.querySelector('[data-mail-folder=inbox]')).fontSize!=='0px'));
  // Übereinander
  await page.evaluate(()=>localStorage.setItem('pb_arrange_v1',JSON.stringify({mail:{mode:'stack',tree:true}})));
  await page.reload();await page.waitForFunction(()=>window.PBWorkspace);await page.locator('[data-tab="mail"]').click();
  await mail.locator('[data-live-uid="100"]').click();await mail.locator('.live-mail .mail-reader h3').waitFor({state:'visible'});await page.waitForTimeout(250);
  await page.locator('[data-mail-ordner-klappe]').click();await page.waitForTimeout(200);
  const stapel=await page.evaluate(()=>{const l=document.querySelector('#mailWorkspace .live-mail .mail-list'),r=l.getBoundingClientRect(),rows=[...l.querySelectorAll('[data-live-uid]')].map(x=>x.getBoundingClientRect()).filter(x=>x.top>=r.top&&x.bottom<=r.bottom+2);
    const f=document.querySelector('#mailWorkspace .live-mail .mail-folders'),s=l.querySelector('input[type=search]').getBoundingClientRect(),a=l.querySelector('.mail-list-actions').getBoundingClientRect();
    return {hoehe:Math.round(r.height),fenster:innerHeight,ganz:rows.length,leiste:Math.round(f.getBoundingClientRect().height),schrift:getComputedStyle(f.querySelector('[data-mail-folder=inbox]')).fontSize,eineZeile:Math.abs(s.top-a.top)<8};});
  ok('Stacked: the list on top is small (about three mails), search and buttons in one line',stapel.hoehe<=stapel.fenster*0.4&&stapel.ganz>=3&&stapel.eineZeile,stapel);
  ok('Stacked: the folder bar folds to small symbols without text',stapel.schrift==='0px'&&stapel.leiste<=48,stapel);
  await bild('breit-3-uebereinander');
  await page.locator('[data-mail-ordner-klappe]').click();
  await page.evaluate(()=>localStorage.removeItem('pb_arrange_v1'));
  // Wechsel breit → schmal mit offener Mail
  await page.setViewportSize({width:390,height:800});await page.waitForTimeout(250);
  z=await zustand();
  ok('Turning to narrow with an open mail shows that mail alone, with the level header',z.ebene==='mail'&&z.kopf&&z.vollbild,z);
  ok('No runtime errors',errors.length===0,errors);

  // ---- im Rahmen einer Akte (Familienakte/Private Akte): Zurück auf der Ordner-Ebene geht zur Navi der Akte ----
  // Gestellter Rahmen auf derselben Adresse; mit Akte antwortet er auf „akte-bereit“ mit „akte-hallo“, ohne Akte schweigt er.
  const rahmen=async(mitAkte)=>{
    const p=await browser.newPage({viewport:{width:390,height:800}});
    const fehler=[];p.on('pageerror',e=>fehler.push(e.message));
    await p.addInitScript(stellen);
    await p.route(url+'__rahmen.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset=utf-8><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style>
      <script>window.got=[];addEventListener('message',e=>{if(e.origin!==location.origin)return;window.got.push(e.data);
        if(${mitAkte}&&e.data&&e.data.typ==='akte-bereit')e.source.postMessage({typ:'akte-hallo',akte:'familienakte',name:'Familienakte',bereiche:[],orte:[]},location.origin);});</script>
      <iframe src="${url}"></iframe>`}));
    await p.goto(url+'__rahmen.html');
    const f=p.frames().find(x=>x!==p.mainFrame());
    await f.waitForFunction(()=>window.PBMailDevice&&window.PBWorkspace&&window.PBNavigation&&window.PBAkte);
    if(mitAkte)await f.waitForFunction(()=>window.PBAkte.imRahmen());
    await f.locator('[data-tab="mail"]').click();
    await f.locator('#mailWorkspace [data-live-uid="100"]').waitFor({state:'visible'});
    await f.locator('[data-mail-zurueck]').click();await p.waitForTimeout(150);
    const ebene=()=>f.evaluate(()=>document.querySelector('#mailWorkspace .live-mail').dataset.ebene||'');
    const zurueckAn=()=>p.evaluate(()=>window.got.filter(d=>d&&d.typ==='akte-zurueck'));
    return {p,f,fehler,ebene,zurueckAn};
  };
  {
    const r=await rahmen(true);
    ok('In a file frame: back from the list still goes to the folders first',await r.ebene()==='ordner');
    // Auf die Nachricht warten statt fest 200 ms (in der CI kam sie einmal später an, seit die App beim Start mehr lädt).
    const angekommen=n=>r.p.waitForFunction(n=>window.got.filter(d=>d&&d.typ==='akte-zurueck').length>=n,n,{timeout:3000}).catch(()=>{});
    await r.f.locator('[data-mail-zurueck]').click();await angekommen(1);await r.p.waitForTimeout(150);
    const an=await r.zurueckAn(),seite=await r.f.evaluate(()=>document.querySelector('.panel.on')?.id);
    ok('In a file frame: back on the folder level sends exactly {typ:"akte-zurueck"} to the frame and stays in the mailbox',an.length===1&&JSON.stringify(an[0])==='{"typ":"akte-zurueck"}'&&seite==='panel-mail',{an,seite});
    await r.f.evaluate(()=>window.PBNavigation.back());await angekommen(2);await r.p.waitForTimeout(150);
    ok('In a file frame: Android back on the folder level does the same',(await r.zurueckAn()).length===2&&await r.f.evaluate(()=>document.querySelector('.panel.on')?.id)==='panel-mail');
    // Frischt sich das Postfach zwischen Drücken und Loslassen auf, geht der Klick auf Zurück nicht verloren (rot in der CI, 25.12.2026).
    const kasten=await r.f.locator('[data-mail-zurueck]').boundingBox();
    await r.p.mouse.move(kasten.x+kasten.width/2,kasten.y+kasten.height/2);await r.p.mouse.down();
    await r.f.evaluate(async()=>{window.PBMailEbenen.ordner();await new Promise(x=>requestAnimationFrame(()=>requestAnimationFrame(x)));});
    await r.p.mouse.up();await angekommen(3);
    ok('In a file frame: a redraw between press and release does not swallow the tap on back',(await r.zurueckAn()).length===3,await r.zurueckAn());
    ok('In a file frame: no runtime errors',r.fehler.length===0,r.fehler);
    await r.p.close();
  }
  {
    const r=await rahmen(false);
    ok('In a frame without a file: back from the list goes to the folders',await r.ebene()==='ordner');
    // Auf den Seitenwechsel warten statt fest 300 ms (Browser-Zurück kommt unter Last später an); bleibt er aus, wird die Zeile rot.
    await r.f.locator('[data-mail-zurueck]').click();const t0=Date.now();await r.f.waitForFunction(()=>document.querySelector('.panel.on')?.id!=='panel-mail',null,{timeout:5000}).catch(()=>{});if(process.env.ZEIT)console.log('Seitenwechsel nach '+(Date.now()-t0)+' ms');await r.p.waitForTimeout(150);
    const an=await r.zurueckAn(),seite=await r.f.evaluate(()=>document.querySelector('.panel.on')?.id);
    ok('In a frame without a file: back on the folder level leaves the mailbox as before, nothing sent',an.length===0&&seite!=='panel-mail',{an,seite});
    await r.p.close();
  }
  console.log(count+' mailbox level checks passed (simulated native mailbox; no real provider).');
}finally{await browser.close();server.close();}
