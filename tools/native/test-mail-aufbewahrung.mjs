// Mail-Aufbewahrung (Klaus 09.12.2026): Papierkorb von Private Brain für im Postfach gelöschte Mails, Frist 7/14/30 Tage,
// Grabstein nach „endgültig“, Verweis „Papierkorb/“ im Inhaltsverzeichnis des Tresors.
// Gestellte Brücke, erfundene Mails (example.invalid), kein Netz. Braucht ein gebautes www/ (npm run build:web).
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
const root=resolve('www');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));
  if(!path.startsWith(root+sep))return res.writeHead(403).end();
  try{const data=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(data);}
  catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
let browser,count=0;
const ok=(name,value,details)=>{assert.ok(value,details!==undefined?name+'; '+JSON.stringify(details):name);console.log('✓ '+name);count++;};
const DAY=864e5;
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.context().route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.addInitScript(()=>{window.pbMailPrefetch=false;
    const day=864e5,now=Date.now();window.mailCalls=[];
    const A={id:'11111111-1111-4111-8111-111111111111',email:'klaus@example.invalid',provider:'telekom'};
    window.mailAccounts=[A];
    const m=(uid,from,subject,ageDays,extra={})=>({uid,messageId:extra.messageId??`<m${uid}@example.invalid>`,from,subject,date:now-ageDays*day,size:2000,seen:false,flagged:Boolean(extra.flagged),list:Boolean(extra.list),bulk:false,unsubscribe:extra.unsubscribe||'',files:extra.files||[],text:extra.text??`Text ${subject}`,html:''});
    window.m=m;
    const d=n=>{const x=new Date(now+n*day);return x.getDate()+'.'+(x.getMonth()+1)+'.'+x.getFullYear();};window.dateIn=d;
    window.server={[A.id]:{INBOX:[
      m(100,'Kollege <kollege@example.invalid>','Treffen am Montag',3),
      m(101,'Kollegin <kollegin@example.invalid>','Unterlagen',4),
      m(102,'Verein <verein@example.invalid>','Mitgliederversammlung',5)],Papierkorb:[]}};
    const folders=[{path:'INBOX',name:'INBOX',specialUse:'',collection:false},{path:'Papierkorb',name:'Papierkorb',specialUse:'\\Trash',collection:false}];
    const log=(method,args)=>window.mailCalls.push({method,args:structuredClone(args)});
    // Auftrag „Mail gezielt öffnen“ beim Start (fp_oeffnen), für die Probe über sessionStorage gesetzt.
    window.shareListener=null;
    const startAuftrag=sessionStorage.getItem('startAuftrag');
    window.Capacitor={Plugins:{
      ProShare:{async oeffnenAbholen(){log('oeffnenAbholen',{});const a=window.__auftrag??startAuftrag;window.__auftrag=null;sessionStorage.removeItem('startAuftrag');return a?{auftrag:a}:{};},
        addListener(name,fn){if(name==='oeffnen')window.shareListener=fn;return{remove(){}};}},
      ProDevice:{async getInfo(){return{platform:'android',versionName:'1.0.75-debug',nativeMail:true};}},
      ProMail:{
        async accounts(args){log('accounts',args);return{items:window.mailAccounts};},
        async folders(args){log('folders',args);return{items:folders};},
        async messages(args){log('messages',args);const list=window.server[args.account]?.[args.folder]||[];return{validity:'7',total:list.length,items:list.map(x=>({uid:x.uid,subject:x.subject,from:x.from,date:new Date(x.date).toString(),flags:[],size:x.size})),next:null};},
        async index(args){log('index',args);const list=(window.server[args.account]?.[args.folder]||[]).filter(x=>x.date>=args.since&&(!args.before||x.uid<args.before)).sort((a,b)=>b.uid-a.uid);
          return{validity:'7',items:list.map(({text,html,...head})=>head),next:null};},
        async indexText(args){log('indexText',args);return{items:args.uids.map(uid=>{const x=window.server[args.account][args.folder].find(y=>y.uid===uid);return{uid,text:x.text,html:'',attachments:x.files.length>0,files:x.files};})};},
        async message(args){log('message',args);const x=(window.server[args.account][args.folder]||[]).find(y=>y.uid===args.uid);if(!x)throw{code:'MESSAGE_MISSING'};
          return{subject:x.subject,from:x.from,to:'klaus@example.invalid',messageId:x.messageId,text:x.text,html:'',raw:'Subject: '+x.subject+'\r\n\r\n'+x.text,attachments:[]};},
        async action(args){log('action',args);return{ok:true};},
        async locate(args){return{validity:'7',uid:null};},
        async saved(){return{items:[]};}
      }
    }};
  });
  await page.goto(url);await page.waitForFunction(()=>window.PBMailDevice&&window.PBMailIndex&&window.PBMailAufbewahrung&&typeof db!=='undefined'&&db);
  const sync=async(voll=true)=>{await page.evaluate(async(voll)=>{if(voll)localStorage.removeItem('pb_mail_index_state');await PBMailIndex.sync();},voll);};
  await sync();
  const rec=(id)=>page.evaluate(id=>{const r=CATALOG.find(x=>x.mailMessageId===id);return r?{korb:r.papierkorb||0,grund:r.papierkorbGrund||'',remotes:(r.mailRemotes||[]).length,behalten:r.mailBehalten||0}:null;},id);
  ok('Abruf legt die drei Mails an',await page.evaluate(()=>CATALOG.filter(r=>r.mailIndex).length)===3);
  ok('Ab Werk bleiben gelöschte Mails 7 Tage im Papierkorb',await page.evaluate(()=>PBMailAufbewahrung.korbTage())===7);

  // 1. Mail im Postfach gelöscht (anderswo) → nächster voller Abruf: Kopie im Papierkorb, nicht vergessen.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX=s.INBOX.filter(x=>x.uid!==100);});
  await sync();
  const r100=await rec('<m100@example.invalid>');
  ok('Im Postfach gelöscht: die Kopie bleibt, liegt aber im Papierkorb von Private Brain',r100&&r100.korb>0&&r100.grund==='postfach'&&r100.remotes===0,r100);
  ok('Die Kopie im Papierkorb zählt in keiner Mail-Liste mehr mit („Nach Absender“: 3 → 2)',await page.evaluate(()=>PBMailIndex.count('senders'))===2);

  // 2. Löschen in der App (forget mit gone) → ebenfalls Papierkorb.
  await page.evaluate(async()=>{await PBMailIndex.forget([{account:'11111111-1111-4111-8111-111111111111',folder:'INBOX',uid:101}],true);});
  const r101=await rec('<m101@example.invalid>');
  ok('In der App gelöscht: die Kopie geht ebenfalls in den Papierkorb, nicht sofort weg',r101&&r101.korb>0&&r101.grund==='postfach',r101);

  // 3. Inhaltsverzeichnis im Tresor: Verweis beginnt mit „Papierkorb/“.
  // Die Datei läuft nur mit der Tresor-Brücke: kurz gestellt, als eigenes Skript (die Seite erlaubt kein eval).
  await page.evaluate(()=>{window.__altTresor=window.PBTresorordner;window.Capacitor.Plugins.ProVault={async tresorZustand(){return{offen:false};},async state(){return{};}};});
  await page.addScriptTag({url:'native-tresorordner.js?probe=1'});
  const zeilen=await page.evaluate(()=>{const z=window.PBTresorordner.zeilen(CATALOG.filter(r=>r.mailIndex));window.PBTresorordner=window.__altTresor;delete window.Capacitor.Plugins.ProVault;
    return z.map(x=>({name:x.name,verweis:x.verweis}));});
  ok('Inhaltsverzeichnis: Kopien im Papierkorb tragen einen Verweis mit „Papierkorb/“ vorn, die übrigen nicht',
    zeilen.filter(x=>x.verweis.startsWith('Papierkorb/')).length===2&&zeilen.find(x=>x.name.startsWith('Mitgliederversammlung'))?.verweis.startsWith('Mail/'),zeilen);

  // 4. Explorer: Ansicht „Papierkorb (2)“ mit Frist an der Zeile und Wahl der Tage.
  await page.locator('[data-tab="explorer"]').click();
  await page.locator('[data-at-ansicht="korb"]').click();
  await page.locator('[data-mail-korb-tage]').waitFor();
  const ansicht=await page.evaluate(()=>({chip:document.querySelector('[data-at-ansicht="korb"]').textContent,marken:[...document.querySelectorAll('[data-at-marke="korb"]')].map(e=>e.textContent),
    satz:document.querySelector('.pb-aufbewahrung-satz')?.textContent,erklaerungZu:document.querySelector('.pb-aufbewahrung-erklaerung')?.hidden}));
  ok('Explorer: „Papierkorb (2)“ zeigt beide Kopien mit „im Papierkorb bis <Datum>“',/\(2\)/.test(ansicht.chip)&&ansicht.marken.length===2&&ansicht.marken.every(x=>/^im Papierkorb bis \d\d\.\d\d\.\d{4}$/.test(x)),ansicht);
  ok('Explorer: der Satz zur Frist steht da, die Erklärung nur hinter ⓘ',ansicht.satz.includes('7 Tage')&&ansicht.erklaerungZu===true,ansicht);
  await page.setViewportSize({width:340,height:700});
  const rand=await page.evaluate(()=>{const b=document.querySelector('.pb-aufbewahrung');const r=b.getBoundingClientRect();
    // Auch der Text selbst: jede Zeile des Satzes endet im Fenster (ein Satz ohne Umbruch liefe sonst unsichtbar hinaus).
    const range=document.createRange();range.selectNodeContents(b.querySelector('.pb-aufbewahrung-satz'));
    const text=Math.max(...[...range.getClientRects()].map(x=>Math.round(x.right)));
    return{right:Math.round(r.right),w:innerWidth,scroll:document.documentElement.scrollWidth,text,
    teile:[...b.querySelectorAll('.pb-aufbewahrung-satz,select,button')].map(e=>Math.round(e.getBoundingClientRect().right))};});
  ok('Handy 340 px: Satz, Wahl und ⓘ bleiben im Fenster, nichts läuft über den Rand',rand.right<=rand.w&&rand.text<=rand.w&&rand.teile.every(x=>x<=rand.w)&&rand.scroll<=rand.w,rand);
  await page.setViewportSize({width:1280,height:900});

  // 5. Frist: nach 8 Tagen mit 7 Tagen weg, mit 14 Tagen noch da.
  const hashes=await page.evaluate(async()=>{const l=CATALOG.filter(x=>x.papierkorb);for(const r of l)r.papierkorb=Date.now()-8*864e5;return l.map(r=>r.hash);});
  await page.selectOption('[data-mail-korb-tage]','14');
  ok('Wahl 14 Tage wird gemerkt',await page.evaluate(()=>PBMailAufbewahrung.korbTage()===14&&localStorage.getItem('pb_mail_korb_tage_v1')==='14'));
  let n=await page.evaluate(async()=>(await PBMailAufbewahrung.aufraeumen()).korb);
  ok('Mit 14 Tagen: nach 8 Tagen ist noch nichts endgültig weg',n===0&&(await rec('<m100@example.invalid>'))!==null);
  await page.selectOption('[data-mail-korb-tage]','7');
  n=await page.evaluate(async()=>(await PBMailAufbewahrung.aufraeumen()).korb);
  ok('Mit 7 Tagen: nach 8 Tagen sind beide Kopien endgültig weg (Katalog und Speicher)',n===2&&(await rec('<m100@example.invalid>'))===null&&(await rec('<m101@example.invalid>'))===null
    &&await page.evaluate(async(h)=>!(await idbGet('catalog',h[0]))&&!(await idbGet('catalog',h[1])),hashes));
  ok('Endgültig heißt endgültig: ein Grabstein ist gemerkt',await page.evaluate(()=>PBMailAufbewahrung.begraben('<m100@example.invalid>')&&PBMailAufbewahrung.begraben('<m101@example.invalid>')));
  // Die Mail 101 liegt beim Anbieter noch im Papierkorb: der nächste Abruf legt sie nicht wieder an.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.Papierkorb.push(window.m(101,'Kollegin <kollegin@example.invalid>','Unterlagen',4));});
  await sync();
  ok('Nächster Abruf: die endgültig gelöschte Mail kommt nicht wieder',(await rec('<m101@example.invalid>'))===null);

  // 6. Wieder beim Anbieter: Kopie im Papierkorb kommt zurück.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX=s.INBOX.filter(x=>x.uid!==102);});
  await sync();
  ok('Mail 102 im Postfach gelöscht: Kopie im Papierkorb',(await rec('<m102@example.invalid>'))?.korb>0);
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX.push(window.m(102,'Verein <verein@example.invalid>','Mitgliederversammlung',5));});
  await sync();
  ok('Beim Anbieter wieder da (z. B. dort zurückgeholt): die Kopie verlässt den Papierkorb von selbst',(await rec('<m102@example.invalid>'))?.korb===0);

  // 7. Zurückholen im Papierkorb: Mail wird behalten (nie mehr von selbst gelöscht).
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX=s.INBOX.filter(x=>x.uid!==102);});
  await sync();
  await page.evaluate(()=>window.PBWorkspace.renderExplorer());
  await page.locator('[data-at-ansicht="korb"]').click().catch(()=>{});
  await page.locator('article.at-row[data-at-korb] [data-at="zurueck"]').first().click();
  const back=await rec('<m102@example.invalid>');
  ok('„Wiederherstellen“ holt die Kopie zurück und merkt: behalten',back&&back.korb===0&&back.behalten>0,back);

  // ---------- Punkt 2: Newsletter-Ablauf ----------
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'],m=window.m,d=window.dateIn;s.INBOX.push(
    m(200,'Shop <news@shop.invalid>','Angebote abgelaufen',6,{list:true,text:'Alle Angebote gültig bis '+d(-3)}),
    m(201,'Shop <news@shop.invalid>','Angebote laufen',2,{list:true,text:'Alle Angebote gültig bis '+d(5)}),
    m(202,'Blog <news@blog.invalid>','Wochenbrief alt',15,{list:true,text:'Neues aus der Woche'}),
    m(203,'Blog <news@blog.invalid>','Wochenbrief neu',10,{list:true,text:'Neues aus der Woche'}),
    m(204,'Versand <news@versand.invalid>','Ihre Rechnung',30,{list:true,text:'Rechnung anbei',files:[{name:'Rechnung.pdf',type:'application/pdf',size:12000}]}),
    m(205,'Freundin <freundin@example.invalid>','Fotos vom Ausflug',30,{text:'Schöne Grüße'}),
    m(206,'Laden <info@laden.invalid>','Kassenbon',30,{text:'Danke für Ihren Einkauf'}),
    m(207,'Werbung <promo@werbung.invalid>','Nur noch heute',20,{unsubscribe:'<https://werbung.invalid/ab>',text:'Großer Ausverkauf'}),
    m(208,'Shop <news@shop.invalid>','Gutschein mit Stern',9,{list:true,flagged:true,text:'Gutschein gültig bis '+d(-2)}));});
  await sync();
  // Ein Abmelde-Link nur im Text (z. B. Fußzeile einer Rechnung) macht keine Mail zum Newsletter.
  await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m206@example.invalid>');r.mailUnsub={page:'https://laden.invalid/newsletter-abmelden'};await idbPut('catalog',r);});
  // Der Abruf räumt am Ende selbst auf: danach sind die abgelaufenen schon weg.
  const nl=await page.evaluate(async()=>{const erg=await PBMailAufbewahrung.aufraeumen();const da=id=>CATALOG.some(r=>r.mailMessageId===id);
    return{erg,weg:['<m200@example.invalid>','<m202@example.invalid>','<m207@example.invalid>'].filter(id=>!da(id)),grab:['<m200@example.invalid>','<m202@example.invalid>','<m207@example.invalid>'].filter(id=>PBMailAufbewahrung.begraben(id)),
      korb:CATALOG.filter(r=>r.papierkorb).map(r=>r.mailMessageId)};});
  ok('Abgelaufene Newsletter sind nach dem Abruf sofort endgültig weg: Datum im Text vorbei (200), ohne Datum älter als 14 Tage (202), Kopfzeile List-Unsubscribe (207)',
    nl.weg.length===3&&nl.grab.length===3,nl);
  ok('Newsletter gehen nicht erst in den Papierkorb',nl.korb.length===0,nl);
  ok('Es bleiben: Angebot läuft noch (201), ohne Datum erst 10 Tage alt (203), Newsletter mit Anhang (204), normale Mail (205), Abmelde-Link nur im Text (206)',
    await page.evaluate(()=>['<m201@example.invalid>','<m203@example.invalid>','<m204@example.invalid>','<m205@example.invalid>','<m206@example.invalid>'].every(id=>CATALOG.some(r=>r.mailMessageId===id))));
  await sync();
  ok('Von Klaus markiert (Stern beim Anbieter): ein abgelaufener Newsletter bleibt trotzdem',await page.evaluate(()=>CATALOG.some(r=>r.mailMessageId==='<m208@example.invalid>')));
  ok('Nicht mehr hervorholen: der nächste Abruf legt abgelaufene Newsletter nicht wieder an, obwohl sie beim Anbieter noch liegen',
    await page.evaluate(()=>!['<m200@example.invalid>','<m202@example.invalid>','<m207@example.invalid>'].some(id=>CATALOG.some(r=>r.mailMessageId===id))));
  const ende=await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m203@example.invalid>');return{ende:PBMailAufbewahrung.newsletterEnde(r),date:r.date};});
  ok('Ohne Datum: Ende genau 14 Tage nach Eingang',ende.ende===ende.date+14*DAY,ende);

  // ---------- Punkt 3: immer behalten ----------
  // Tresor gestellt: BookLedgerPro hat den Newsletter 304 übernommen (Kennung = sha256 aus „mail-id:<Message-ID>“, wie der Abruf sie bildet).
  await page.evaluate(async()=>{window.tresorMarkenListe=[await sha256(new TextEncoder().encode('mail-id:<m304@example.invalid>').buffer)];
    window.Capacitor.Plugins.ProVault={async tresorMarken(){window.markenGefragt=(window.markenGefragt||0)+1;return window.tresorGesperrt?{ort:'gesperrt'}:{ort:'tresor',marken:window.tresorMarkenListe,apps:{bookledgerpro:window.tresorMarkenListe.length}};}};});
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'],m=window.m;s.INBOX.push(
    m(300,'Bank <bank@example.invalid>','Kontoauszug',3,{flagged:true}),
    m(301,'Amt <amt@example.invalid>','Bescheid',3),
    m(302,'Arzt <praxis@example.invalid>','Befund',3),
    m(303,'Versicherung <vers@example.invalid>','Police',3),
    m(304,'Shop <news@shop.invalid>','Rabatt markiert im Tresor',20,{list:true,text:'Rabatt'}));});
  await sync();
  // 301 in die Akte gegeben (im Rahmen), 302 an die Familienakte aus dem Postfach, 303 im Tresor von BookLedgerPro als übernommen markiert.
  const h=await page.evaluate(async()=>{const by=id=>CATALOG.find(r=>r.mailMessageId===id);
    by('<m301@example.invalid>').akte={akte:'private-akte',name:'Private Akte',am:Date.now()};
    const ok302=await PBMailAufbewahrung.vermerken({account:'11111111-1111-4111-8111-111111111111',folder:'INBOX',uid:302},'familienakte');
    return{ok302,h303:by('<m303@example.invalid>').hash,h304:by('<m304@example.invalid>')?.hash||''};});
  ok('Vermerk „übernommen“ über Konto, Ordner und Nummer der Mail',h.ok302&&await page.evaluate(()=>CATALOG.find(r=>r.mailMessageId==='<m302@example.invalid>').mailAbgelegt.app==='familienakte'));
  // Jetzt markiert BookLedgerPro auch 303.
  await page.evaluate(h=>{window.tresorMarkenListe.push(h.h303);},h);
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX=s.INBOX.filter(x=>![300,301,302,303].includes(x.uid));});
  await sync();
  const bh=await page.evaluate(()=>['<m300@example.invalid>','<m301@example.invalid>','<m302@example.invalid>','<m303@example.invalid>'].map(id=>{const r=CATALOG.find(x=>x.mailMessageId===id);return r?{korb:Boolean(r.papierkorb),nurHier:Boolean(r.mailNurHier)}:null;}));
  ok('Im Postfach gelöscht, aber markiert (Stern) oder übernommen (Akte, Familienakte, Marke im Tresor): kein Papierkorb, die Kopie bleibt nur in Private Brain',
    bh.every(x=>x&&!x.korb&&x.nurHier),bh);
  ok('Die Marken des Tresors werden vor dem Aufräumen gelesen',await page.evaluate(()=>window.markenGefragt>0));
  ok('Ein abgelaufener Newsletter, den eine App im Tresor übernommen hat, bleibt',Boolean(h.h304)&&await page.evaluate(()=>CATALOG.some(r=>r.mailMessageId==='<m304@example.invalid>')),h);
  // Im Tresor markiert, während die Kopie schon im Papierkorb liegt: die Frist läuft ab, gelöscht wird trotzdem nicht.
  await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m303@example.invalid>');r.papierkorb=Date.now()-30*864e5;r.papierkorbGrund='postfach';});
  await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  const r303=await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m303@example.invalid>');return r?{korb:Boolean(r.papierkorb),nurHier:Boolean(r.mailNurHier)}:null;});
  ok('Im Tresor übernommen, während die Kopie schon im Papierkorb lag: nicht gelöscht, sondern aus dem Papierkorb geholt (nur noch in Private Brain)',r303&&!r303.korb&&r303.nurHier,r303);
  // In der App gelöscht (kein Abruf, kein Aufräumen danach): eine übernommene Mail geht gar nicht erst in den Papierkorb.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX.push(window.m(305,'Notar <notar@example.invalid>','Vertrag',2));});
  await sync(false);
  const r305=await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m305@example.invalid>');await PBMailAufbewahrung.vermerken({messageId:r.mailMessageId},'bookledgerpro');
    await PBMailIndex.forget([{account:'11111111-1111-4111-8111-111111111111',folder:'INBOX',uid:305}],true);return{korb:Boolean(r.papierkorb),nurHier:Boolean(r.mailNurHier)};});
  ok('In der App gelöscht, aber vorher an BookLedgerPro gegeben: kein Papierkorb, die Kopie bleibt nur in Private Brain',!r305.korb&&r305.nurHier,r305);
  // Tresor gesperrt: Marken unbekannt → es wird gar nichts gelöscht.
  await page.evaluate(()=>{window.tresorGesperrt=true;const r=CATALOG.find(x=>x.mailMessageId==='<m102@example.invalid>');r.papierkorb=Date.now()-30*864e5;r.papierkorbGrund='postfach';delete r.mailBehalten;});
  const gesperrt=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Tresor gesperrt (Marken der anderen Apps unbekannt): nichts wird gelöscht',gesperrt.uebersprungen==='tresor'&&await page.evaluate(()=>CATALOG.some(r=>r.mailMessageId==='<m102@example.invalid>')),gesperrt);
  await page.evaluate(()=>{window.tresorGesperrt=false;});
  const frei=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Tresor wieder offen: die abgelaufene Kopie ohne Marke ist weg',frei.korb===1&&await page.evaluate(()=>!CATALOG.some(r=>r.mailMessageId==='<m102@example.invalid>')),frei);
  await page.evaluate(()=>{delete window.Capacitor.Plugins.ProVault;});

  // ---------- Punkt 4: nur eine App zur Zeit räumt auf ----------
  let probeId='<m201@example.invalid>';
  const faellig=()=>page.evaluate(id=>{const r=CATALOG.find(x=>x.mailMessageId===id);r.papierkorb=Date.now()-30*864e5;r.papierkorbGrund='postfach';delete r.mailBehalten;return r.hash;},probeId);
  const da=()=>page.evaluate(id=>CATALOG.some(r=>r.mailMessageId===id),probeId);
  await faellig();
  // Ohne Tresor: Sperre im Speicher dieser App (mehrere Fenster). Ein anderes Fenster räumt gerade auf → diesmal nicht.
  await page.evaluate(()=>localStorage.setItem('pb_mail_aufraeumen_sperre_v1',JSON.stringify({wer:'anderes-fenster',bis:Date.now()+600000})));
  let sp=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Ohne Tresor, ein anderes Fenster räumt gerade auf: diesmal wird nichts gelöscht',sp.uebersprungen==='sperre'&&await da(),sp);
  await page.evaluate(()=>localStorage.setItem('pb_mail_aufraeumen_sperre_v1',JSON.stringify({wer:'anderes-fenster',bis:Date.now()-1000})));
  sp=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Abgelaufene Sperre eines anderen Fensters zählt nicht; danach ist die eigene wieder frei',sp.korb===1&&!(await da())&&await page.evaluate(()=>localStorage.getItem('pb_mail_aufraeumen_sperre_v1')===null),sp);
  // Mit Tresor (gestellt): Sperre im Fach „Private Brain“. Hält eine andere App (Familienakte) sie, wird nicht aufgeräumt.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX.push(window.m(209,'Freund <freund@example.invalid>','Grillabend',2));});
  await sync(false);probeId='<m209@example.invalid>';await faellig();
  await page.evaluate(()=>{window.sperreCalls=[];window.Capacitor.Plugins.ProVault={async tresorMarken(){return{ort:'tresor',marken:[],apps:{}};},
    async aufraeumSperre(a){window.sperreCalls.push(a);if(!a.nehmen)return{ort:'tresor',gehalten:false,frei:true};return window.fremdeSperre?{ort:'tresor',gehalten:false,wer:'de.familyprojekt.familienakte',bis:Date.now()+60000}:{ort:'tresor',gehalten:true};}};window.fremdeSperre=true;});
  sp=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Mit Tresor: räumt die Familienakte gerade auf, löscht Private Brain nichts und sagt, wer die Sperre hält',sp.uebersprungen==='sperre'&&sp.wer==='de.familyprojekt.familienakte'&&await da()
    &&await page.evaluate(()=>window.sperreCalls.length===1&&window.sperreCalls[0].nehmen===true&&window.sperreCalls[0].ms===600000),sp);
  await page.evaluate(()=>{window.fremdeSperre=false;window.sperreCalls=[];});
  sp=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Mit Tresor, Sperre frei: aufräumen und die Sperre danach wieder freigeben',sp.korb===1&&!(await da())&&await page.evaluate(()=>JSON.stringify(window.sperreCalls.map(c=>c.nehmen))==='[true,false]'),sp);
  await page.evaluate(()=>{delete window.Capacitor.Plugins.ProVault;});

  // ---------- Punkt 5: Mail gezielt öffnen (fp_oeffnen) ----------
  const A1='11111111-1111-4111-8111-111111111111';
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX.push(window.m(400,'Vermieter <vermieter@example.invalid>','Nebenkostenabrechnung',2,{text:'Abrechnung 2026'}),window.m(401,'Schule <schule@example.invalid>','Elternbrief',3,{text:'Ausflug am Freitag'}));});
  await sync(false);
  await page.evaluate(()=>{window.geoeffnet=[];const o=window.openFile;window.openFile=h=>{window.geoeffnet.push(h);return o(h);};});
  const hinweis=()=>page.evaluate(()=>document.querySelector('[data-mail-oeffnen-hinweis] span')?.textContent||'');
  let erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen(JSON.stringify({art:'mail',datei:'Nebenkostenabrechnung.eml',messageId:'<m400@example.invalid>'})));
  ok('Mail noch im Postfach: sie öffnet sich dort (beim Anbieter geladen)',erg==='postfach'&&await page.evaluate(()=>window.mailCalls.some(c=>c.method==='message'&&c.args.uid===400)&&document.querySelector('[data-tab="mail"]').classList.contains('on')),erg);
  // Nur der Dateiname (ohne Message-ID) reicht auch.
  await page.evaluate(()=>{window.mailCalls.length=0;});
  erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen({art:'mail',datei:'Elternbrief.eml'}));
  ok('Nur der Dateiname aus dem Fach („Elternbrief.eml“) findet dieselbe Mail',erg==='postfach'&&await page.evaluate(()=>window.mailCalls.some(c=>c.method==='message'&&c.args.uid===401)),erg);
  // Gleicher Betreff (also gleicher Dateiname): die Message-ID entscheidet.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX.push(window.m(402,'Stadtwerke <sw@example.invalid>','Rechnung',5,{text:'Januar'}),window.m(403,'Stadtwerke <sw@example.invalid>','Rechnung',4,{text:'Februar'}));});
  await sync(false);await page.evaluate(()=>{window.mailCalls.length=0;});
  erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen({art:'mail',datei:'Rechnung.eml',messageId:'<m402@example.invalid>'}));
  ok('Zwei Mails mit gleichem Betreff: die Message-ID wählt die richtige',erg==='postfach'&&await page.evaluate(()=>{const u=window.mailCalls.filter(c=>c.method==='message').map(c=>c.args.uid);return u.includes(402)&&!u.includes(403);}),erg);
  // Im Postfach gelöscht → Kopie im Papierkorb wird gezeigt.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX=s.INBOX.filter(x=>x.uid!==400);});
  await page.evaluate(A=>PBMailIndex.forget([{account:A,folder:'INBOX',uid:400}],true),A1);
  erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen('{"art":"mail","datei":"Nebenkostenabrechnung.eml","messageId":"<m400@example.invalid>"}'));
  ok('Im Postfach gelöscht: die Kopie aus dem Papierkorb öffnet sich, mit klarem Satz und Datum',erg==='kopie'&&/Papierkorb von Private Brain \(dort bis \d\d\.\d\d\.\d{4}\)/.test(await hinweis())
    &&await page.evaluate(()=>window.geoeffnet.length===1&&CATALOG.find(r=>r.hash===window.geoeffnet[0])?.mailMessageId==='<m400@example.invalid>'),[erg,await hinweis()]);
  erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen({art:'mail',datei:'x.eml',messageId:'<m100@example.invalid>'}));
  ok('Endgültig gelöscht: ein klarer Satz, nichts öffnet sich',erg==='weg'&&(await hinweis()).includes('endgültig gelöscht')&&await page.evaluate(()=>window.geoeffnet.length===1),[erg,await hinweis()]);
  erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen({art:'mail',datei:'Unbekannt.eml',messageId:'<nie@example.invalid>'}));
  ok('Unbekannte Mail: „weder im Postfach noch als Kopie“',erg==='fehlt'&&(await hinweis()).includes('weder im Postfach noch als Kopie'),[erg,await hinweis()]);
  erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen('kein json {'));
  ok('Unlesbarer Auftrag: nichts geöffnet, ein Satz dazu',erg==='ungueltig'&&(await hinweis()).includes('nicht lesbar'),[erg,await hinweis()]);
  erg=await page.evaluate(()=>PBMailAufbewahrung.mailOeffnen({art:'datei',datei:'Nebenkostenabrechnung.eml'}));
  ok('Nur „art: mail“ wird angenommen',erg==='ungueltig');
  // Geöffnet wird wie im Postfach (die Mail gilt danach als gelesen) – gelöscht oder verschoben wird nichts.
  ok('Öffnen löscht und verschiebt nichts (nur „gelesen“ wie beim normalen Öffnen)',await page.evaluate(()=>window.mailCalls.filter(c=>c.method==='action').every(c=>c.args.action==='read')));
  await page.setViewportSize({width:340,height:700});
  const hb=await page.evaluate(()=>{const b=document.querySelector('[data-mail-oeffnen-hinweis]');const r=document.createRange();r.selectNodeContents(b.querySelector('span'));return{w:innerWidth,box:Math.round(b.getBoundingClientRect().right),text:Math.max(...[...r.getClientRects()].map(x=>Math.round(x.right)))};});
  ok('Handy 340 px: der Satz bricht um und bleibt im Fenster',hb.box<=hb.w&&hb.text<=hb.w,hb);
  await page.setViewportSize({width:1280,height:900});
  // Über Android: ein Auftrag beim Start der App wird abgeholt und ausgeführt.
  await page.evaluate(()=>sessionStorage.setItem('startAuftrag',JSON.stringify({art:'mail',datei:'Elternbrief.eml',messageId:'<m401@example.invalid>'})));
  await page.reload();await page.waitForFunction(()=>window.PBMailAufbewahrung&&typeof db!=='undefined'&&db);
  await page.waitForFunction(()=>window.mailCalls.some(c=>c.method==='message'&&c.args.uid===401),null,{timeout:20000}).catch(()=>{});
  ok('Android-Auftrag fp_oeffnen beim Start: abgeholt und die Mail im Postfach geöffnet',await page.evaluate(()=>window.mailCalls.some(c=>c.method==='oeffnenAbholen')&&window.mailCalls.some(c=>c.method==='message'&&c.args.uid===401)));
  // Und während die App schon läuft (Ereignis „oeffnen“).
  await page.evaluate(()=>{window.mailCalls.length=0;window.__auftrag=null;window.shareListener({auftrag:JSON.stringify({art:'mail',datei:'Nebenkostenabrechnung.eml',messageId:'<m400@example.invalid>'})});});
  await page.waitForFunction(()=>document.querySelector('[data-mail-oeffnen-hinweis]'),null,{timeout:20000}).catch(()=>{});
  ok('Android-Auftrag, während die App läuft: die Kopie aus dem Papierkorb öffnet sich',(await hinweis()).includes('Papierkorb von Private Brain'),await hinweis());

  ok('Keine Fehler zur Laufzeit',errors.length===0,errors);
  console.log(count+' Proben grün (Mail-Aufbewahrung; gestellte Brücke, keine echten Konten).');
}finally{await browser?.close();server.close();}
