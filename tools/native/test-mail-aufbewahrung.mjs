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
  const dialoge=[];page.on('dialog',d=>{dialoge.push(d.message());d.accept();});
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
        async action(args){log('action',args);const box=window.server[args.account],from=box[args.folder]||[],i=from.findIndex(x=>x.uid===args.uid);
          if(args.action==='move'){if(i<0)throw{code:'MESSAGE_MISSING'};const [x]=from.splice(i,1),to=(box[args.target]??=[]);to.push({...x,uid:Math.max(5000,...to.map(y=>y.uid))+1});}
          if(args.action==='star'&&i>=0)from[i].flagged=true;
          return{ok:true};},
        async locate(args){const x=(window.server[args.account][args.folder]||[]).find(y=>y.messageId===args.messageId);return{validity:'7',uid:x?x.uid:null};},
        async saved(){return{items:[]};}
      }
    }};
  });
  await page.goto(url);await page.waitForFunction(()=>window.PBMailDevice&&window.PBMailIndex&&window.PBMailAufbewahrung&&typeof db!=='undefined'&&db);
  const sync=async(voll=true)=>{await page.evaluate(async(voll)=>{if(voll)localStorage.removeItem('pb_mail_index_state');await PBMailIndex.sync();},voll);};
  await sync();
  const rec=(id)=>page.evaluate(id=>{const r=CATALOG.find(x=>x.mailMessageId===id);return r?{korb:r.papierkorb||0,grund:r.papierkorbGrund||'',remotes:(r.mailRemotes||[]).length,behalten:r.mailBehalten||0,stern:Boolean(r.mailStar)}:null;},id);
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
  // Fund 23.12.2026: Arbeiten im Hintergrund hielten den Eintrag noch in der Hand und speicherten ihn nach dem Löschen erneut –
  // nach dem nächsten Start wäre er wieder da gewesen. Gestellt: Einordnen läuft an, dann wird der letzte Eintrag gelöscht.
  const nachlauf=await page.evaluate(async()=>{
    await PBSortierkern.nachordnen();const vorlage=CATALOG.find(x=>x.mailIndex),neu=k=>({...structuredClone(vorlage),hash:k.repeat(64),mailMessageId:`<nachlauf${k}@example.invalid>`});
    const a=neu('a'),b=neu('b'),c=neu('c');for(const r of[a,b,c]){await idbPut('catalog',r);CATALOG.push(r);HASHSET.add(r.hash);}
    let geordnet=0;const lauf=PBSortierkern.nachordnen({alle:true}).then(n=>{geordnet=n;});await idbGet('catalog',a.hash);
    await PBMailAufbewahrung.wegNehmen(c);const sofort=!(await idbGet('catalog',c.hash));await lauf;await new Promise(f=>setTimeout(f,50));
    const danach=!(await idbGet('catalog',c.hash)),andere=Boolean(await idbGet('catalog',a.hash))&&Boolean(await idbGet('catalog',b.hash));
    await idbPutDa(c);const auchNicht=!(await idbGet('catalog',c.hash)); // die übrigen Hintergrund-Arbeiten (Bedeutung, Bildbeschreibung …)
    await idbPut('catalog',c);const wieder=Boolean(await idbGet('catalog',c.hash));
    for(const r of[a,b,c])await PBMailAufbewahrung.wegNehmen(r);
    return{geordnet,anzahl:CATALOG.length,sofort,danach,auchNicht,andere,wieder};});
  ok('Endgültig gelöscht bleibt gelöscht, auch wenn das Einordnen im Hintergrund den Eintrag noch in der Hand hat',nachlauf.sofort&&nachlauf.danach&&nachlauf.auchNicht&&nachlauf.andere&&nachlauf.geordnet===nachlauf.anzahl+3,nachlauf);
  ok('Dieselbe Datei neu aufgenommen wird wieder gespeichert',nachlauf.wieder,nachlauf);
  const huelle=await readFile(resolve(root,'index.html'),'utf8');
  ok('Bedeutung, Bildbeschreibung und Vorschaubild speichern im Hintergrund über dieselbe Sperre',['await idbFelder(batch[k].hash,{evec:batch[k].evec,evecModell:batch[k].evecModell})','r.needsCap = false; await idbPutDa(r)','if(r.thumb){ await idbPutDa(r)'].every(x=>huelle.includes(x)));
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
  ok('„Wiederherstellen“ holt die Kopie zurück und gibt ihr den Stern (Stern = behalten)',back&&back.korb===0&&back.stern,back);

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
  // Der Abruf räumt am Ende selbst auf (Klaus 09.12.2026, zweite Festlegung): abgelaufene Newsletter gehen in den Papierkorb von
  // Private Brain (wiederherstellbar) und beim Anbieter in dessen Papierkorb.
  const ABGELAUFEN=['<m200@example.invalid>','<m202@example.invalid>','<m207@example.invalid>'];
  const nl=await page.evaluate(async(ids)=>{await PBMailAufbewahrung.aufraeumen();const by=id=>CATALOG.find(r=>r.mailMessageId===id);const s=window.server['11111111-1111-4111-8111-111111111111'];
    return{korb:ids.map(id=>by(id)?.papierkorb?by(id).papierkorbGrund:'-'),grab:ids.filter(id=>PBMailAufbewahrung.begraben(id)),
      anbieterKorb:ids.filter(id=>s.Papierkorb.some(x=>x.messageId===id)),anbieterInbox:ids.filter(id=>s.INBOX.some(x=>x.messageId===id))};},ABGELAUFEN);
  ok('Abgelaufene Newsletter gehen in den Papierkorb von Private Brain: Datum im Text vorbei (200), ohne Datum älter als 14 Tage (202), Kopfzeile List-Unsubscribe (207)',
    nl.korb.every(g=>g==='newsletter')&&nl.grab.length===0,nl);
  ok('… und beim Anbieter in dessen Papierkorb (dort zurückholbar), ohne Rückfrage',nl.anbieterKorb.length===3&&nl.anbieterInbox.length===0,nl);
  ok('Es bleiben: Angebot läuft noch (201), ohne Datum erst 10 Tage alt (203), Newsletter mit Anhang (204), normale Mail (205), Abmelde-Link nur im Text (206)',
    await page.evaluate(()=>['<m201@example.invalid>','<m203@example.invalid>','<m204@example.invalid>','<m205@example.invalid>','<m206@example.invalid>'].every(id=>{const r=CATALOG.find(x=>x.mailMessageId===id);return r&&!r.papierkorb;})));
  await sync();
  ok('Von Klaus markiert (Stern beim Anbieter): ein abgelaufener Newsletter bleibt trotzdem',await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m208@example.invalid>');return r&&!r.papierkorb;}));
  ok('Nächster Abruf: im Papierkorb des Anbieters gefunden – die Kopien bleiben im Papierkorb von Private Brain',
    await page.evaluate(ids=>ids.every(id=>CATALOG.find(r=>r.mailMessageId===id)?.papierkorbGrund==='newsletter'),ABGELAUFEN));
  // Wiederherstellen eines Newsletters: auch beim Anbieter zurück, mit Stern – er läuft danach nicht wieder ab.
  const zurueck=await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m200@example.invalid>');const a=await PBMailAufbewahrung.zurueckholen(r);
    const s=window.server['11111111-1111-4111-8111-111111111111'];await PBMailIndex.sync();await PBMailAufbewahrung.aufraeumen();
    const n=CATALOG.find(x=>x.mailMessageId==='<m200@example.invalid>');return{a,inbox:s.INBOX.some(x=>x.messageId==='<m200@example.invalid>'),korb:Boolean(n?.papierkorb),stern:Boolean(n?.mailStar)};});
  ok('Wiederherstellen eines abgelaufenen Newsletters: beim Anbieter zurück im Posteingang, mit Stern, und er läuft nicht wieder ab',zurueck.a?.zurueck===1&&zurueck.inbox&&!zurueck.korb&&zurueck.stern,zurueck);
  // Frist um: endgültig weg, auch wenn er beim Anbieter noch im Papierkorb liegt – kommt nicht wieder.
  await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m202@example.invalid>');r.papierkorb=Date.now()-8*864e5;});
  await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());await sync();
  ok('Nach der Frist im Papierkorb endgültig weg und nicht mehr hervorzuholen, obwohl er beim Anbieter noch im Papierkorb liegt',
    await page.evaluate(()=>!CATALOG.some(r=>r.mailMessageId==='<m202@example.invalid>')&&PBMailAufbewahrung.begraben('<m202@example.invalid>')&&window.server['11111111-1111-4111-8111-111111111111'].Papierkorb.some(x=>x.messageId==='<m202@example.invalid>')));
  // Papierkorb in Private Brain: alle wiederherstellen und leeren (mit einer Rückfrage).
  await page.evaluate(async()=>{for(const id of ['<m205@example.invalid>','<m206@example.invalid>']){const r=CATALOG.find(x=>x.mailMessageId===id);r.papierkorb=Date.now();r.papierkorbGrund='postfach';await idbPut('catalog',r);}PBWorkspace.renderExplorer();});
  await page.locator('[data-tab="explorer"]').click();
  await page.locator('[data-at-ansicht="korb"]').click();
  ok('Papierkorb-Ansicht: Knöpfe „Alle wiederherstellen (3)“ und „Papierkorb leeren (3)“',await page.locator('[data-at-korb-alle="zurueck"]').textContent()==='Alle wiederherstellen (3)'&&await page.locator('[data-at-korb-alle="leeren"]').textContent()==='Papierkorb leeren (3)');
  await page.locator('[data-at-korb-alle="zurueck"]').click();
  await page.waitForFunction(()=>!CATALOG.some(r=>r.papierkorb)&&document.body.textContent.includes('Alle wiederhergestellt'),null,{timeout:10000}).catch(()=>{});
  const alle=await page.evaluate(()=>['<m205@example.invalid>','<m206@example.invalid>','<m207@example.invalid>'].map(id=>{const r=CATALOG.find(x=>x.mailMessageId===id);return r?{korb:r.papierkorb||0,stern:r.mailStar||false,trashed:Boolean(r.mailTrashed)}:null;}));
  ok('„Alle wiederherstellen“: alle drei zurück, jede mit Stern',alle.every(x=>x&&!x.korb&&x.stern),alle);
  await page.evaluate(async()=>{for(const id of ['<m205@example.invalid>','<m206@example.invalid>']){const r=CATALOG.find(x=>x.mailMessageId===id);r.papierkorb=Date.now();r.papierkorbGrund='postfach';delete r.mailStar;await idbPut('catalog',r);}PBWorkspace.renderExplorer();});
  await page.locator('[data-at-ansicht="korb"]').click();
  dialoge.length=0;const fragen=dialoge;
  await page.locator('[data-at-korb-alle="leeren"]').click();
  await page.waitForFunction(()=>!CATALOG.some(r=>r.papierkorb),null,{timeout:10000}).catch(()=>{});
  ok('„Papierkorb leeren“: nach einer Rückfrage sofort endgültig weg (mit Grabstein)',fragen.length===1&&fragen[0].includes('2 Einträge')&&await page.evaluate(()=>!['<m205@example.invalid>','<m206@example.invalid>'].some(id=>CATALOG.some(r=>r.mailMessageId===id))&&PBMailAufbewahrung.begraben('<m205@example.invalid>')),fragen);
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
  ok('Übergeben → Stern in Private Brain und beim Anbieter (überall sichtbar)',await page.evaluate(()=>CATALOG.find(r=>r.mailMessageId==='<m302@example.invalid>').mailStar===true
    &&window.server['11111111-1111-4111-8111-111111111111'].INBOX.find(x=>x.uid===302).flagged===true&&window.mailCalls.some(c=>c.method==='action'&&c.args.action==='star'&&c.args.uid===302)));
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
  await page.evaluate(()=>{window.tresorGesperrt=true;const r=CATALOG.find(x=>x.mailMessageId==='<m102@example.invalid>');r.papierkorb=Date.now()-30*864e5;r.papierkorbGrund='postfach';delete r.mailBehalten;delete r.mailStar;});
  const gesperrt=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Tresor gesperrt (Marken der anderen Apps unbekannt): nichts wird gelöscht',gesperrt.uebersprungen==='tresor'&&await page.evaluate(()=>CATALOG.some(r=>r.mailMessageId==='<m102@example.invalid>')),gesperrt);
  await page.evaluate(()=>{window.tresorGesperrt=false;});
  const frei=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  ok('Tresor wieder offen: die abgelaufene Kopie ohne Marke ist weg',frei.korb===1&&await page.evaluate(()=>!CATALOG.some(r=>r.mailMessageId==='<m102@example.invalid>')),frei);
  // Übergeben (Vermerk), aber noch ohne Stern – z. B. von einem älteren Stand: das Aufräumen gibt ihr den Stern.
  const st305=await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m305@example.invalid>');delete r.mailStar;r.mailFlagged=false;r.mailAbgelegt={app:'bookledgerpro',am:1};
    await PBMailAufbewahrung.aufraeumen();return Boolean(r.mailStar);});
  ok('Übergeben, aber noch ohne Stern: beim Aufräumen bekommt die Mail den Stern',st305);
  await page.evaluate(()=>{delete window.Capacitor.Plugins.ProVault;});

  // ---------- Punkt 4: nur eine App zur Zeit räumt auf ----------
  let probeId='<m201@example.invalid>';
  const faellig=()=>page.evaluate(id=>{const r=CATALOG.find(x=>x.mailMessageId===id);r.papierkorb=Date.now()-30*864e5;r.papierkorbGrund='postfach';delete r.mailBehalten;delete r.mailStar;return r.hash;},probeId);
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

  // ---------- Kopien im Fach „Private Brain“ (gemeinsames Format, Vertrag mit BookLedgerPro) ----------
  await page.evaluate(()=>{window.kopieCalls=[];window.verzeichnisse=[];window.tresorZu=false;let n=0;
    const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
    window.Capacitor.Plugins.ProMail.tresorKopie=async a=>{window.kopieCalls.push({m:'ablegen',a});const id=uuid();return{id,name:a.name,art:'message/rfc822',verweis:'Mail/'+id+'.fpt',verschluesselung:'fpt1',sha256:'a'.repeat(64),groesse:1234};};
    window.Capacitor.Plugins.ProVault={async tresorMarken(){return{ort:'tresor',marken:[],apps:{}};},async aufraeumSperre(){return{ort:'keiner'};},async state(){return{};},
      async tresorZustand(){return{offen:true,eingezogen:true,pruefung:'PASST',gewaehlt:true};},
      async tresorVerzeichnis(a){window.verzeichnisse.push(a.zeilen);return{geschrieben:true};},
      async tresorKopieAendern(a){window.kopieCalls.push({m:'aendern',a});if(window.tresorZu)throw{code:'TRESOR_GESPERRT'};return a.nach==='weg'?{geloescht:true}:{verweis:a.nach+'/'+a.verweis.split('/')[1]};}};});
  await page.addScriptTag({url:'native-tresorordner.js?kopien=1'});
  let kp=await page.evaluate(()=>PBMailAufbewahrung.aufraeumen());
  const ohne=await page.evaluate(()=>CATALOG.filter(r=>r.mailIndex&&!r.papierkorb&&!r.tresorKopie&&(r.mailRemotes||[]).some(l=>!['trash','spam'].includes(l.role))).length);
  ok('Aufräumen legt je Mail eine Kopie ins Fach (ganze Mail, Name .eml, aus dem Postfach geholt)',kp.kopien>0&&ohne===0&&await page.evaluate(()=>window.kopieCalls.filter(c=>c.m==='ablegen').every(c=>c.a.account&&c.a.folder&&Number.isInteger(c.a.uid)&&c.a.name.endsWith('.eml'))),{kp,ohne});
  const zeile=await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m401@example.invalid>');const z=window.verzeichnisse.at(-1)?.find(x=>x.id===r.tresorKopie.id);return{k:r.tresorKopie,z};});
  ok('Inhaltsverzeichnis: die Zeile steht auf der Kopie (fpt1, Kennung der Datei, Verweis Mail/<id>.fpt)',zeile.z&&zeile.z.verschluesselung==='fpt1'&&zeile.z.verweis==='Mail/'+zeile.k.id+'.fpt'&&zeile.z.art==='message/rfc822'&&zeile.z.name.endsWith('.eml'),zeile);
  // Im Postfach gelöscht: die Datei wandert in den Unterordner Papierkorb/.
  await page.evaluate(()=>{const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX=s.INBOX.filter(x=>x.uid!==401);});
  await page.evaluate(A=>PBMailIndex.forget([{account:A,folder:'INBOX',uid:401}],true),A1);
  // Erst wandert die Datei, dann schreibt die App das Inhaltsverzeichnis: auf beides warten, sonst las die Probe manchmal dazwischen.
  await page.waitForFunction(()=>{const k=CATALOG.find(x=>x.mailMessageId==='<m401@example.invalid>')?.tresorKopie;return k?.verweis.startsWith('Papierkorb/')&&window.verzeichnisse.at(-1)?.find(x=>x.id===k.id)?.verweis===k.verweis;},null,{timeout:8000}).catch(()=>{});
  const imKorb=await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<m401@example.invalid>');return{v:r.tresorKopie.verweis,z:window.verzeichnisse.at(-1)?.find(x=>x.id===r.tresorKopie.id)?.verweis};});
  ok('Im Postfach gelöscht: die Kopie liegt jetzt unter Papierkorb/<id>.fpt, die Zeile zeigt das an',imKorb.v.startsWith('Papierkorb/')&&imKorb.z===imKorb.v,imKorb);
  erg=await page.evaluate(id=>PBMailAufbewahrung.mailOeffnen({art:'mail',datei:'',messageId:'',id}),zeile.k.id);
  ok('fp_oeffnen mit der Zeilen-Kennung (id) findet die Mail auch ohne Message-ID',erg==='kopie',erg);
  // Wiederherstellen: zurück nach Mail/.
  await page.evaluate(async()=>{await PBMailAufbewahrung.zurueckholen(CATALOG.find(x=>x.mailMessageId==='<m401@example.invalid>'));});
  ok('Wiederherstellen: die Kopie kommt zurück nach Mail/',await page.evaluate(()=>CATALOG.find(x=>x.mailMessageId==='<m401@example.invalid>').tresorKopie.verweis.startsWith('Mail/')));
  // Endgültig: die Datei wird gelöscht; ist der Tresor gerade zu, wird es nachgeholt.
  const v203=await page.evaluate(()=>CATALOG.find(x=>x.mailMessageId==='<m203@example.invalid>').tresorKopie.verweis);
  await page.evaluate(async()=>{window.tresorZu=true;await PBMailAufbewahrung.wegNehmen(CATALOG.find(x=>x.mailMessageId==='<m203@example.invalid>'));});
  ok('Tresor gerade zu: die Löschung der Kopie wird gemerkt',await page.evaluate(v=>JSON.parse(localStorage.getItem('pb_mail_kopien_weg_v1')||'[]').includes(v),v203));
  await page.evaluate(async()=>{window.tresorZu=false;window.kopieCalls.length=0;await PBMailAufbewahrung.aufraeumen();});
  ok('… und beim nächsten Aufräumen nachgeholt: Datei gelöscht, Merkliste leer',await page.evaluate(v=>window.kopieCalls.some(c=>c.m==='aendern'&&c.a.nach==='weg'&&c.a.verweis===v)&&JSON.parse(localStorage.getItem('pb_mail_kopien_weg_v1')||'[]').length===0,v203));
  // Im Rahmen einer Akte (eingebautes Private Brain): keine Kopien ins Fach.
  await page.evaluate(async()=>{window.kopieCalls.length=0;window.__altAkte=window.PBAkte;window.PBAkte={...(window.PBAkte||{}),imRahmen:()=>true};
    const s=window.server['11111111-1111-4111-8111-111111111111'];s.INBOX.push(window.m(500,'Neu <neu@example.invalid>','Neue Mail',1));await PBMailIndex.sync();await PBMailAufbewahrung.kopienNachziehen();});
  ok('Im Rahmen einer Akte legt das eingebaute Private Brain keine Kopien ins Fach (nur Private Brain Pro selbst)',await page.evaluate(()=>!CATALOG.find(x=>x.mailMessageId==='<m500@example.invalid>').tresorKopie&&!window.kopieCalls.some(c=>c.m==='ablegen')));
  await page.evaluate(async()=>{window.PBAkte=window.__altAkte;await PBMailAufbewahrung.kopienNachziehen();});
  ok('Allein (ohne Akte) bekommt dieselbe Mail ihre Kopie',await page.evaluate(()=>Boolean(CATALOG.find(x=>x.mailMessageId==='<m500@example.invalid>').tresorKopie)));
  await page.evaluate(()=>{delete window.Capacitor.Plugins.ProVault;});

  ok('Keine Fehler zur Laufzeit',errors.length===0,errors);
  console.log(count+' Proben grün (Mail-Aufbewahrung; gestellte Brücke, keine echten Konten).');
}finally{await browser?.close();server.close();}
