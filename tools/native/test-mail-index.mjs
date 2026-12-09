// "Alle Konten": fetch all accounts, overwrite instead of duplicating, bundle by sender.
// Simulated native transport only; no real provider login and no network.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
import {navigateTo} from './test-navigation-helper.mjs';
const root=resolve('www');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json'};
const server=createServer(async(req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));
  if(!path.startsWith(root+sep))return res.writeHead(403).end();
  try{const data=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(data);}
  catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
let browser,count=0;
const ok=(name,value,details)=>{assert.ok(value,details?name+'; '+JSON.stringify(details):name);console.log('✓ '+name);count++;};
// PB_CAPTURE_DESIGN=1 stores phone pictures for the preview page; never part of CI.
async function capture(page,name){if(process.env.PB_CAPTURE_DESIGN!=='1')return;const size=page.viewportSize();await mkdir('docs/design/alle-konten',{recursive:true});await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);await page.screenshot({path:`docs/design/alle-konten/${name}.png`});await page.setViewportSize(size);}
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[],remote=[];
  page.on('pageerror',e=>errors.push(e.message));
  const dialogs=[];page.on('dialog',d=>{dialogs.push(d.message());d.accept();});
  /* Modul 03's library address is answered by the app itself (MainActivity/BundledLibrary), never by the internet. */
  await page.context().route('**/*',r=>{if(r.request().url().startsWith(url))return r.continue();if(r.request().url().startsWith('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2'))return r.fulfill({status:404,body:''});remote.push(r.request().url());return r.abort();});
  // Diese Probe prüft „Aufräumen“ mit abgelaufenen Angeboten; der Newsletter-Ablauf (Klaus 09.12.2026) hat seine eigene Probe.
  await page.addInitScript(()=>{window.pbMailPrefetch=false;window.pbMailNewsletterAblauf=false;
    const day=864e5,now=Date.now();
    window.mailCalls=[];window.offline=false;
    const A={id:'11111111-1111-4111-8111-111111111111',email:'klaus@example.invalid',provider:'telekom'};
    const B={id:'22222222-2222-4222-8222-222222222222',email:'zweit@example.invalid',provider:'gmail'};
    window.mailAccounts=[A,B];
    const m=(uid,from,subject,ageDays,extra={})=>({uid,messageId:extra.messageId??`<m${uid}@example.invalid>`,from,subject,date:now-ageDays*day,size:2000,seen:false,flagged:Boolean(extra.flagged),list:Boolean(extra.list),bulk:false,text:extra.text??`Text ${subject}`,html:extra.html||''});
    const d=n=>{const x=new Date(now+n*day);return x.getDate()+'.'+(x.getMonth()+1)+'.'+x.getFullYear();};
    window.dateIn=d;window.m=m;
    // Account A: inbox spans two pages; one Aldi newsletter is also in account B (same Message-ID).
    const inboxA=[];
    for(let i=0;i<120;i++)inboxA.push(m(1000-i,'Kollege <kollege@example.invalid>','Notiz '+i,10+i*2));
    inboxA.splice(0,0,
      m(2001,'ALDI SÜD <news@aldi.invalid>','Angebote neu',1,{list:true,messageId:'<aldi43@aldi.invalid>',text:'Gültig bis '+d(5)}),
      m(2000,'ALDI SÜD <news@aldi.invalid>','Angebote alt',8,{list:true,messageId:'<aldi42@aldi.invalid>',text:'Angebote vom '+d(-10)+' bis '+d(-3)}),
      m(1994,'Rabattshop <deals@rabatt.invalid>','Mit Stern',4,{list:true,flagged:true,text:'nur bis '+d(-3)}),
      m(1999,'Stadtwerke <rechnung@stadtwerke.invalid>','Ihre Rechnung Oktober',3,{text:'Rechnungsbetrag 54,20 EUR'}),
      m(1993,'Portal <portal@example.invalid>','Bitte bestaetigen',2.5,{text:'Mit einem Klick im Browser öffnen [https://portal.example.invalid/bestaetigen/'+'a'.repeat(120)+'?token=abc&x=1]\nDanach weiter. Nackt: https://lang.example.invalid/pfad/'+'b'.repeat(90)+'.\nSpitz: <https://spitz.example.invalid/x>\nKein Link: javascript:alert(1) und http://localhost/x und https://user:pw@boese.example.invalid/'}),
      m(1998,'Shop <info@shop.invalid>','Bestellung',5,{messageId:'',text:'Version eins'}),
      m(1997,'Shop <info@shop.invalid>','Bestellung',5.2,{messageId:'',text:'Version zwei, anders'}),
      m(1996,'Verein <verein@example.invalid>','Nur HTML',6,{text:'',html:'<p>Treffen <b>Samstag</b></p><script>window.pwned=1</script><img src="https://tracker.invalid/p.png">'}),
      m(1995,'Altbekannt <alt@example.invalid>','Schon katalogisiert',7,{messageId:''}));
    const archiveA=[m(50,'Y-Food <hello@yfood.invalid>','Neue Sorte',20,{list:true})];
    const inboxB=[m(3001,'Aldi Süd <news@aldi.invalid>','Angebote neu',1,{list:true,messageId:'<aldi43@aldi.invalid>',text:'Gültig bis '+d(5)}),m(3000,'Mutter <mama@example.invalid>','Sonntag',2)];
    window.server={[A.id]:{INBOX:inboxA,Archiv:archiveA,Papierkorb:[m(9,'x@y.invalid','weg',1)],Spam:[m(8,'x@y.invalid','spam',1)],Gesendet:[m(7,'klaus@example.invalid','raus',1)],Entwürfe:[m(6,'klaus@example.invalid','entwurf',1)]},
      [B.id]:{INBOX:inboxB,'[Gmail]/Alle Nachrichten':[...inboxB],'[Gmail]/Sent Mail':[m(5,'zweit@example.invalid','raus',1)]}};
    const folders={[A.id]:[{path:'INBOX',name:'INBOX',specialUse:'',collection:false},{path:'Archiv',name:'Archiv',specialUse:'',collection:false},{path:'Papierkorb',name:'Papierkorb',specialUse:'',collection:false},{path:'Spam',name:'Spam',specialUse:'',collection:false},{path:'Gesendet',name:'Gesendet',specialUse:'',collection:false},{path:'Entwürfe',name:'Entwürfe',specialUse:'',collection:false}],
      [B.id]:[{path:'INBOX',name:'INBOX',specialUse:'',collection:false},{path:'[Gmail]/Alle Nachrichten',name:'Alle Nachrichten',specialUse:'',collection:true},{path:'[Gmail]/Sent Mail',name:'Sent Mail',specialUse:'\\Sent',collection:false}]};
    const log=(method,args)=>window.mailCalls.push({method,args:structuredClone(args)});
    const offline=()=>{if(window.offline)throw{code:'APP_OFFLINE'};};
    window.Capacitor={Plugins:{
      ProDevice:{async getInfo(){return{platform:'android',versionName:'0.1.0-preview.20-debug',nativeMail:true};}},
      ProLinks:{async open(args){log('linkOpen',args);if(window.linkFails)throw{code:'NO_BROWSER'};return{};}},
      ProMail:{
        async accounts(args){log('accounts',args);return{items:window.mailAccounts};},
        async folders(args){log('folders',args);offline();return{items:folders[args.account]};},
        async messages(args){log('messages',args);const list=window.server[args.account]?.[args.folder]||[];return{validity:'7',total:list.length,items:list.slice(0,50).map(x=>({uid:x.uid,subject:x.subject,from:x.from,date:new Date(x.date).toString(),flags:[],size:x.size})),next:null};},
        async message(args){log('message',args);offline();if(args.validity&&args.validity!=='7')throw{code:'FOLDER_CHANGED'};const x=window.server[args.account][args.folder].find(y=>y.uid===args.uid);return{subject:x.subject,from:x.from,to:'klaus@example.invalid',messageId:x.messageId,text:x.text,html:'',raw:'Subject: '+x.subject+'\r\n\r\n'+x.text,attachments:[]};},
        async index(args){log('index',args);offline();
          const list=(window.server[args.account]?.[args.folder]||[]).filter(x=>x.date>=args.since&&(!args.before||x.uid<args.before)).sort((a,b)=>b.uid-a.uid);
          const page=list.slice(0,100);
          return{validity:'7',items:page.map(({text,html,...head})=>head),next:list.length>100?page.at(-1).uid:null};},
        async indexText(args){log('indexText',args);offline();
          if(args.uids.length>10)throw{code:'INVALID_INPUT'};
          return{items:args.uids.map(uid=>{const x=window.server[args.account][args.folder].find(y=>y.uid===uid);return{uid,text:x.text,html:x.html,attachments:false};})};},
        async action(args){log('action',args);
          if(args.action==='move'){if(window.noMove)throw{code:'MOVE_UNSUPPORTED'};const from=window.server[args.account][args.folder],i=from.findIndex(x=>x.uid===args.uid);if(i<0)throw{code:'MESSAGE_MISSING'};
            const [x]=from.splice(i,1),to=(window.server[args.account][args.target]??=[]);to.push({...x,uid:Math.max(0,...to.map(y=>y.uid))+5000});}
          return{ok:true};},
        async locate(args){log('locate',args);const x=(window.server[args.account][args.folder]||[]).find(y=>y.messageId===args.messageId);return{validity:'7',uid:x?x.uid:null};},
        async saved(args){log('saved',args);return{items:[]};},
        async send(args){log('send',args);throw{code:'INVALID_INPUT'};},
        async saveDraft(args){log('saveDraft',args);return{ok:true};},
        async removeAccount(args){log('removeAccount',args);return{ok:true};}
      }
    }};
  });
  await page.goto(url);await page.waitForFunction(()=>window.PBMailDevice&&window.PBMailIndex&&typeof db!=='undefined'&&db);
  // An older entry from the former "Katalogisieren" button: same mail without identifier.
  await page.evaluate(async()=>{const x=window.server['11111111-1111-4111-8111-111111111111'].INBOX.find(y=>y.uid===1995);
    await PBMail.addEntry({subject:x.subject,from:x.from,to:'klaus@example.invalid',date:new Date(x.date).toUTCString(),dateMs:x.date,body:x.text},null);rebuildIndex();refreshAll();});
  const before=await page.evaluate(()=>CATALOG.length);
  await page.locator('[data-tab="mail"]').click();
  const mail=page.locator('#mailWorkspace'), panel=mail.locator('#pb-mail-all');
  // Generalprüfung 16.11.2026: mit gespeichertem Konto steht das Postfach beim Öffnen des Reiters von selbst da.
  await page.waitForFunction(()=>!document.querySelector('.live-mail').hidden&&document.querySelector('.live-mail [data-mail-all=open]'));
  await mail.locator('.live-mail [data-live-uid]').first().waitFor();
  ok('With a saved account the mailbox stands there by itself when the Mail tab opens – no tap on "Mailkonto verbinden"',await mail.locator('.live-mail').isVisible()&&await mail.locator('[data-live-text=connect]').isHidden()&&await mail.locator('.mail-app:not(.live-mail):not(.mail-all):not(.mail-account-bar)').first().isHidden()&&await mail.locator('.mail-account-bar select').first().inputValue()==='11111111-1111-4111-8111-111111111111');
  ok('Only the saved accounts were read for that: no account dialog, the first account\'s folders and inbox are shown',await page.evaluate(()=>window.mailCalls.some(c=>c.method==='accounts')&&!window.mailCalls.some(c=>c.method==='addAccount')&&window.mailCalls.some(c=>c.method==='folders'&&c.args.account==='11111111-1111-4111-8111-111111111111')));
  const allAccountsEntry=mail.locator('.live-mail .mail-folders > :first-child');
  await allAccountsEntry.locator('svg.native-folder-icon[data-icon-key="accounts"]').waitFor();
  ok('"Alle Konten" is the first named folder entry with the shared accounts symbol',await allAccountsEntry.evaluate(button=>button.dataset.mailAll==='open'&&button.querySelector('.native-mail-all-label')?.innerText.trim()==='Alle Postfächer'&&Boolean(button.querySelector('svg.native-folder-icon[data-icon-key="accounts"][aria-hidden="true"]'))&&button.getBoundingClientRect().height>0));
  // Klaus 22.11.2026: mit zwei Konten schaltet „Alle Konten“ das Postfach selbst um (Probe test-mail-alle-konten.mjs).
  // Diese Probe prüft weiter den Index und seine Werkzeuge auf der eigenen Seite, wie sie bei nur einem Konto erscheint.
  await page.evaluate(()=>PBMailIndex.show(true));
  await capture(page,'1-erster-abruf');
  ok('First view explains reading only, 12 months and no attachments',(await panel.textContent()).includes('12 Monate')&&(await panel.textContent()).includes('Anhänge werden nicht geladen'));
  ok('Other mailbox parts are hidden while the overview is open',await mail.locator('.live-mail').isHidden()&&await mail.locator('.mail-account-bar').isHidden());
  // Generalprüfung 16.11.2026: am Handy vor dem ersten Abruf – Überschrift in einer Zeile, der blaue Knopf darunter ganz lesbar.
  await page.setViewportSize({width:360,height:740});
  const firstHead=await page.evaluate(()=>{const h=document.querySelector('#pb-mail-all .mail-all-head'),t=h.querySelector('h2'),b=h.querySelector('.mail-primary'),box=e=>{const r=e.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)};};
    const lines=e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),tops=new Set();for(let n;n=w.nextNode();){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const c of r.getClientRects())if(c.width>0)tops.add(Math.round(c.top));}return tops.size;};
    return {title:box(t),titleLines:lines(t),titleText:t.textContent,button:box(b),buttonLines:lines(b),buttonCut:b.scrollWidth>b.clientWidth+1,head:box(h),back:box(h.querySelector('.mail-back')),more:box(h.querySelector('details')),width:innerWidth,scroll:document.documentElement.scrollWidth};});
  ok('Phone, before the first fetch: the heading "Alle Konten" stands in one line, not letter by letter',firstHead.titleText==='Alle Postfächer'&&firstHead.titleLines===1&&firstHead.title.height<=32&&firstHead.title.width>=80,firstHead);
  ok('Phone, before the first fetch: the blue fetch button has its own row below, in full width, with its whole text in one line',firstHead.button.top>=firstHead.title.top+firstHead.title.height&&firstHead.button.width>=300&&firstHead.buttonLines===1&&!firstHead.buttonCut&&firstHead.button.right<=firstHead.width&&firstHead.button.height<=36,firstHead);
  ok('Phone, before the first fetch: back, heading and the menu share the first row and nothing leaves the screen',Math.abs(firstHead.back.top-firstHead.more.top)<=8&&firstHead.more.right<=firstHead.width&&firstHead.scroll<=firstHead.width&&firstHead.head.height<=90,firstHead);
  await page.setViewportSize({width:1280,height:900});
  ok('Wide screen, before the first fetch: everything stays in one row as before',await page.evaluate(()=>{const h=document.querySelector('#pb-mail-all .mail-all-head');return new Set([...h.children].map(c=>Math.round(c.getBoundingClientRect().top/20))).size===1;}));
  await panel.getByRole('button',{name:'Postfächer abrufen und einordnen'}).click();
  await page.waitForFunction(()=>!PBMailIndex.running()&&localStorage.getItem('pb_mail_index_last'));
  const calls=await page.evaluate(()=>window.mailCalls);
  const indexed=calls.filter(c=>c.method==='index');
  ok('Both accounts are fetched',new Set(indexed.map(c=>c.args.account)).size===2);
  // Klaus 22.11.2026: der Index merkt auch Gesendet, Entwürfe, Spam und Papierkorb; nur Sammelansichten (Gmail „Alle Nachrichten“) nicht.
  ok('Every folder is read – inbox, own folders, sent, drafts, spam, trash – but no Gmail collection',
    ['INBOX','Archiv','Papierkorb','Spam','Gesendet','Entwürfe','[Gmail]/Sent Mail'].every(f=>indexed.some(c=>c.args.folder===f))&&!indexed.some(c=>c.args.folder==='[Gmail]/Alle Nachrichten'));
  ok('Second page of a large inbox is requested below the last UID',indexed.some(c=>c.args.folder==='INBOX'&&c.args.before>0));
  ok('Fetch window is the last 12 months',Math.abs(indexed[0].args.since-(Date.now()-365*864e5))<60000);
  ok('No full message download, no server action, nothing sent',!calls.some(c=>['message','action','send','saveDraft'].includes(c.method)));
  ok('Text requests stay in small batches',calls.filter(c=>c.method==='indexText').every(c=>c.args.uids.length<=10));
  const stats=await page.evaluate(()=>{const mails=CATALOG.filter(r=>r.mailIndex);const aldi=mails.filter(r=>r.mailMessageId==='<aldi43@aldi.invalid>');
    return{total:mails.length,aldi:aldi.length,places:aldi[0]?.mailRemotes.length,html:mails.find(r=>r.name==='Nur HTML')?.mailBody,legacy:CATALOG.filter(r=>r.name==='Schon katalogisiert').length,adopted:CATALOG.find(r=>r.name==='Schon katalogisiert')?.mailRemotes?.length,pwned:window.pwned||0};});
  ok('Same mail in two accounts is one entry that knows both places',stats.aldi===1&&stats.places===2);
  ok('Older catalog entry is adopted instead of copied',stats.legacy===1&&stats.adopted===1);
  ok('HTML-only mail becomes readable text without running its script',stats.html.includes('Treffen Samstag')&&!stats.html.includes('<')&&!stats.html.includes('pwned')&&stats.pwned===0);
  if(remote.length)console.log('REMOTE',remote);ok('No remote images or other network requests',remote.length===0);
  const total=stats.total;
  ok('Catalog grew by the indexed mails only',await page.evaluate(()=>CATALOG.length)===before+total-1);
  // Sender bundles
  ok('Sender view is the default and shows one Aldi bundle with both mails',await panel.locator('[data-mail-sender="news@aldi.invalid"]').count()===1&&(await panel.locator('[data-mail-sender="news@aldi.invalid"]').textContent()).includes('2 Mails'));
  await capture(page,'2-nach-absender');
  const senders=await panel.locator('[data-mail-sender]').evaluateAll(n=>n.map(x=>x.dataset.mailSender));
  ok('Bundles are sorted by their newest mail',senders[0]==='news@aldi.invalid');
  await panel.locator('[data-mail-sender="news@aldi.invalid"]').click();
  // Den gespeicherten Text öffnet ein Tipp nur noch, wenn der Anbieter nicht erreichbar ist; die Probe öffnet ihn direkt.
  const lesen=async loc=>{const id=await loc.first().getAttribute('data-mail-all-id');await page.evaluate(id=>PBMailIndex.read(id),id);};
  const subjects=async()=>panel.locator('[data-mail-all-id] .mail-subject').allTextContents();
  await capture(page,'3-buendel-aldi');
  ok('Inside a bundle the newest mail is on top',JSON.stringify(await subjects())===JSON.stringify(['Angebote neu','Angebote alt']));
  await panel.locator('[data-mail-all=order]').click();
  ok('↕ turns the order around',JSON.stringify(await subjects())===JSON.stringify(['Angebote alt','Angebote neu']));
  await panel.locator('[data-mail-all=order]').click();
  await lesen(panel.locator('[data-mail-all-id]'));
  ok('Reader shows text, both accounts and the newsletter mark',(await panel.textContent()).includes('Gültig bis '+await page.evaluate(()=>dateIn(5)))&&(await panel.textContent()).includes('zweit@example.invalid')&&(await panel.textContent()).includes('📰'));
  // Search over all accounts
  await panel.getByRole('button',{name:'← Zurück',exact:true}).click();
  // Punkt 21 (Klaus 16.11.2026): „Liste / Absender“ gelten auch bei einer Suche.
  await panel.locator('[data-mail-all=search]').fill('angebote');
  ok('A new search starts over all senders, not inside the bundle that was open',await panel.locator('[data-mail-sender]').count()===1&&await panel.locator('[data-mail-all-id]').count()===0);
  ok('Search in the sender view bundles the hits by sender and counts hits per sender',(await panel.locator('[data-mail-sender="news@aldi.invalid"]').textContent()).includes('2 Mails')&&await panel.locator('[data-mail-sender="news@aldi.invalid"]').evaluate(b=>b.parentElement.querySelector('.mail-count-badge').textContent)==='2');
  ok('The hit line names hits, the search word and the number of senders',(await panel.locator('.mail-count').textContent())==='2 Treffer für „angebote“ · 1 Absender');
  await panel.locator('[data-mail-sender="news@aldi.invalid"]').click();
  ok('A tap on a sender during a search shows that sender\'s hits',JSON.stringify(await subjects())===JSON.stringify(['Angebote neu','Angebote alt'])&&await panel.locator('[data-mail-all=search]').inputValue()==='angebote');
  await panel.locator('[data-mail-all=search]').fill('angebote neu');
  ok('Typing on keeps the chosen sender while it still has hits',JSON.stringify(await subjects())===JSON.stringify(['Angebote neu'])&&(await panel.locator('.mail-count').textContent())==='1 Treffer für „angebote neu“ · 1 Absender');
  await panel.locator('[data-mail-all=search]').fill('rechnung');
  ok('A sender without hits gives way to the bundles that have some',await panel.locator('[data-mail-sender]').count()===1&&await panel.locator('[data-mail-sender="rechnung@stadtwerke.invalid"]').count()===1);
  await panel.locator('[data-mail-all=search]').fill('o');
  const bundled=await panel.locator('[data-mail-sender]').count();
  await panel.locator('[data-mail-all=list]').click();
  ok('"Liste" shows the same hits flat, the hit line without senders',bundled>1&&await panel.locator('[data-mail-sender]').count()===0&&await panel.locator('[data-mail-all-id]').count()>bundled&&/^\d+ Treffer für „o“$/.test(await panel.locator('.mail-count').textContent()));
  await panel.locator('[data-mail-all=clean]').click();
  ok('"Aufräumen" says that the search does not apply there and shows its sections',(await panel.locator('[data-mail-clean-search]').textContent())==='Die Suche gilt in „Aufräumen“ nicht. Für Treffer „Liste“ oder „Absender“ wählen.'&&await panel.locator('[data-mail-clean]').count()>=3&&await panel.locator('.mail-count').count()===0);
  await panel.locator('[data-mail-all=senders]').click();
  await panel.locator('[data-mail-all=search]').fill('gultig');
  await capture(page,'4-suche');
  ok('Word search finds across accounts and ignores umlauts',await panel.locator('[data-mail-sender]').count()===1&&(await panel.textContent()).includes('1 Treffer'));
  await panel.locator('[data-mail-all=list]').click();
  ok('The same search as a flat list shows the one mail',await panel.locator('[data-mail-all-id]').count()===1&&(await panel.textContent()).includes('1 Treffer'));
  await panel.locator('[data-mail-all=search]').fill('rechnungsbetrag oktober');
  ok('All search words must occur (body and subject)',await panel.locator('[data-mail-all-id]').count()===1);
  ok('Search field keeps focus while typing',await page.evaluate(()=>document.activeElement?.dataset?.mailAll==='search'));
  await panel.locator('[data-mail-all=search]').fill('');
  await panel.locator('[data-mail-all=senders]').click();
  // Re-run overwrites; user marks survive; server changes are taken over.
  await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailMessageId==='<aldi42@aldi.invalid>');r.mailStar=true;r.tags=['behalten'];await idbPut('catalog',r);
    const s=window.server['11111111-1111-4111-8111-111111111111'].INBOX.find(y=>y.uid===2000);s.flagged=true;s.seen=true;
    localStorage.removeItem('pb_mail_index_state');});
  await page.evaluate(()=>PBMailIndex.sync());
  const again=await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<aldi42@aldi.invalid>');return{total:CATALOG.filter(x=>x.mailIndex).length,star:r.mailStar,tags:r.tags,flagged:r.mailFlagged,seen:r.mailSeen};});
  ok('Fetching again creates no second version',again.total===total);
  ok('Own marks stay, server flags are overwritten',again.star===true&&again.tags[0]==='behalten'&&again.flagged&&again.seen);
  // Klaus 01.12.2026: „wenn ich sie gelöscht habe, sind sie auch da weg“ – a mail the provider no longer has leaves the index.
  // Bewusst nachgezogen (Klaus 09.12.2026): sie verlässt die Listen und liegt als Kopie im Papierkorb von Private Brain (Frist ab Werk
  // 7 Tage, test-mail-aufbewahrung.mjs); vorher wurde sie hier sofort vergessen.
  const weg=await page.evaluate(async()=>{const A='11111111-1111-4111-8111-111111111111',inbox=window.server[A].INBOX;
    const x=inbox.find(y=>y.uid===1999);inbox.splice(inbox.indexOf(x),1);
    const sichtbar=()=>PBMailIndex.places({role:'inbox'}).filter(p=>!p.rec.papierkorb).length;
    const vorher=sichtbar(),hatte=CATALOG.some(r=>r.mailMessageId===x.messageId);
    // the weekly full read is due: pretend the last one was eight days ago
    const st=JSON.parse(localStorage.getItem('pb_mail_index_state')||'{}');for(const k in st)if(st[k].full)st[k].full-=8*864e5;localStorage.setItem('pb_mail_index_state',JSON.stringify(st));
    await PBMailIndex.sync();
    const r=CATALOG.find(r=>r.mailMessageId===x.messageId),db=(await idbGetAll('catalog')).find(r=>r.mailMessageId===x.messageId);
    inbox.push(x);return{vorher,nachher:sichtbar(),hatte,korb:Boolean(r?.papierkorb),dbKorb:Boolean(db?.papierkorb),orte:r?.mailRemotes?.length};});
  ok('A mail deleted at the provider leaves the lists at the weekly full read and waits in the Private Brain trash (list and storage)',weg.hatte&&weg.korb&&weg.dbKorb&&weg.orte===0&&weg.nachher===weg.vorher-1,weg);
  const geloescht=await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailIndex&&x.mailMessageId&&!x.papierkorb&&!x.mailStar&&!x.mailFlagged&&x.mailRemotes?.length===1),l=r.mailRemotes[0];
    await PBMailIndex.forget([{account:l.account,folder:l.folder,uid:l.uid}],true);return{korb:CATALOG.includes(r)&&Boolean(r.papierkorb)&&(await idbGetAll('catalog')).some(x=>x.hash===r.hash&&x.papierkorb)};});
  ok('Deleting in the app moves a mail without any other place into the Private Brain trash',geloescht.korb);
  await page.evaluate(()=>{localStorage.removeItem('pb_mail_index_state');return PBMailIndex.sync();});
  ok('A complete folder only needs its newest page next time',await page.evaluate(async()=>{const n=window.mailCalls.length;await PBMailIndex.sync();return window.mailCalls.slice(n).filter(c=>c.method==='index'&&c.args.before>0).length===0;}));
  // A check applies to the text and reconstructed headers that were actually checked.
  // An equal-length subject edit must invalidate the current check and rebuild searchable text.
  const checkedHash=await page.evaluate(()=>CATALOG.find(r=>r.mailMessageId==='<m1000@example.invalid>').hash);
  await panel.locator('[data-mail-all=list]').click(); // die Probe sucht die eine Mail-Zeile, also flach
  await panel.locator('[data-mail-all=search]').fill('Notiz 0');
  await lesen(panel.locator(`[data-mail-all-id="${checkedHash}"]`));
  const textStatus=panel.locator('.pb-mail-index-status'),checkReport=page.locator('dialog.pb-check-report');
  ok('Indexed reader names stored text and the absence of locally confirmed attachment originals',(await textStatus.textContent()).includes('8.000')&&(await textStatus.textContent()).includes('Anhänge'));
  await textStatus.locator('.pb-check-badge').click();
  await checkReport.waitFor();
  ok('Explicit index-mail check reports only stored text, not attachment inspection',(await checkReport.locator('.pb-check-scope').textContent()).includes('Anhänge wurden in dieser Textprüfung nicht geprüft'));
  await checkReport.getByRole('button',{name:'Schließen',exact:true}).click();
  const checkBefore=await page.evaluate(hash=>CATALOG.find(r=>r.hash===hash).pruefung.zeit,checkedHash);
  await panel.getByRole('button',{name:'← Zurück',exact:true}).click();
  await page.evaluate(()=>{window.server['11111111-1111-4111-8111-111111111111'].INBOX.find(x=>x.uid===1000).subject='Bericht';});
  await page.evaluate(()=>PBMailIndex.sync());
  ok('Equal-length server header refresh preserves the historical result but marks it stale',await page.evaluate(({hash,when})=>{const r=CATALOG.find(r=>r.hash===hash);return r.name==='Bericht'&&r.pruefung.mailStale===true&&r.pruefung.zeit===when;},{hash:checkedHash,when:checkBefore}));
  ok('The same-length header edit rebuilds and persists current searchable text',await page.evaluate(async hash=>{const r=CATALOG.find(r=>r.hash===hash),saved=await idbGet('catalog',hash);return r.snippet.startsWith('Bericht\n')&&saved.snippet.startsWith('Bericht\n')&&saved.pruefung.mailStale===true&&saved.name==='Bericht';},checkedHash));
  await panel.locator('[data-mail-all=search]').fill('Bericht');
  await lesen(panel.locator(`[data-mail-all-id="${checkedHash}"]`));
  ok('The reader visibly identifies the prior mailtext check',(await textStatus.locator('.pb-check-badge').textContent()).includes('Früherer Mailtext-Prüfstand'));
  await textStatus.locator('.pb-check-badge').click();
  await checkReport.waitFor();
  ok('The historical report explicitly warns that the stored version changed',(await checkReport.locator('.pb-check-error').textContent()).includes('frühere Fassung'));
  await checkReport.getByRole('button',{name:'Erneut prüfen',exact:true}).click();
  await page.waitForFunction(hash=>!CATALOG.find(r=>r.hash===hash).pruefung.mailStale,checkedHash);
  await checkReport.waitFor();
  ok('Only explicit recheck replaces the stale result with a check of the current text',await page.evaluate(({hash,when})=>{const r=CATALOG.find(r=>r.hash===hash);return r.pruefung.mail===true&&!r.pruefung.mailStale&&r.pruefung.zeit>when;},{hash:checkedHash,when:checkBefore}));
  await checkReport.getByRole('button',{name:'Schließen',exact:true}).click();
  await panel.getByRole('button',{name:'← Zurück',exact:true}).click();
  await panel.locator('[data-mail-all=search]').fill('');
  await panel.locator('[data-mail-all=senders]').click();
  // Uncertain twins wait in "Doppelte"
  await navigateTo(page,'dupes');
  const dupes=page.locator('#pb-mail-dupes');
  await page.evaluate(()=>document.getElementById('pb-mail-dupes').scrollIntoView());await capture(page,'5-doppelte');
  ok('Twin without identifier and different text waits in "Doppelte"',await dupes.isVisible()&&await dupes.locator('[data-mail-dupe]').count()===1&&(await dupes.textContent()).includes('Nichts wurde überschrieben'));
  await dupes.getByRole('button',{name:'Gleich – zusammenlegen'}).click();
  await page.waitForFunction(()=>CATALOG.filter(r=>r.mailIndex&&r.name==='Bestellung').length===1,null,{timeout:5000}).catch(()=>{});
  ok('"Gleich – zusammenlegen" leaves one entry',await page.evaluate(()=>CATALOG.filter(r=>r.mailIndex&&r.name==='Bestellung').length)===1&&await dupes.isHidden());
  // Local mailbox stays as it was
  ok('Local mailbox does not list the overview entries',await page.evaluate(()=>!document.querySelector('.mail-app:not(.live-mail) [data-mail-id]')||[...document.querySelectorAll('.mail-app:not(.live-mail) [data-mail-id]')].every(b=>!CATALOG.find(r=>r.hash===b.dataset.mailId)?.mailIndex||CATALOG.find(r=>r.hash===b.dataset.mailId)?.mailLegacy)));
  // Clean-up by validity
  await page.locator('[data-tab="mail"]').click();
  // The earlier star protects that Aldi mail; take it away again for the clean-up checks.
  await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailMessageId==='<aldi42@aldi.invalid>');r.mailStar=false;r.mailFlagged=false;window.server['11111111-1111-4111-8111-111111111111'].INBOX.find(y=>y.uid===2000).flagged=false;await idbPut('catalog',r);});
  await panel.locator('[data-mail-all=clean]').click();
  // Generalprüfung 16.11.2026: „keine Emojis, nirgends“ gilt auch in „Alle Konten“. Sichtbarer Text und Namen der Knöpfe.
  const shownEmojis=()=>page.evaluate(()=>{const root=document.getElementById('pb-mail-all'),found=[],walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),plain=/[↗©™®↔↕↺↻★✓]/g;let n;
    while((n=walk.nextNode())){const v=n.nodeValue.replace(plain,'');if(!/\p{Extended_Pictographic}/u.test(v))continue;const e=n.parentElement;
      if(!e||e.closest('.pb-icon-fallback,[hidden],script,style'))continue;const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect(),cs=getComputedStyle(e),own=e.getBoundingClientRect();
      if(b.width<1||b.height<1||own.width<=1||own.height<=1||/inset\(50%\)/.test(cs.clipPath)||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)continue;found.push(v.trim().slice(0,30));}
    const tips=[...root.querySelectorAll('[title],[aria-label]')].filter(e=>e.getClientRects().length).map(e=>(e.title||'')+' '+(e.getAttribute('aria-label')||'')).filter(x=>/\p{Extended_Pictographic}/u.test(x.replace(plain,'')));
    return [...found,...tips.map(x=>'tip: '+x.trim().slice(0,30))];});
  await page.waitForTimeout(250);
  const cleanEmojis=await shownEmojis();
  ok('"Aufräumen" shows no emojis: headings, explanation, unsubscribe ways and buttons are plain words or line icons'+(cleanEmojis.length?' — still: '+cleanEmojis.join(' | '):''),cleanEmojis.length===0&&await page.evaluate(()=>{const h=k=>document.querySelector('#pb-mail-all [data-mail-clean='+k+']'),icon=(k,i)=>h(k).querySelectorAll('svg').length===1&&h(k).querySelector('svg').dataset.iconKey===i;
    return /^Abgelaufen \(\d+\)$/.test(h('expiredH').innerText.trim())&&/^Läuft noch \(\d+\)$/.test(h('runningH').innerText.trim())&&h('checkH').innerText.trim().startsWith('Zum Prüfen')&&icon('expiredH','pending')&&icon('runningH','check')&&icon('checkH','info')&&!/[⚡✉🌐]/u.test(document.getElementById('pb-mail-all').innerText);}));
  for(const lang of ['en','ru','pl']){await page.evaluate(l=>{document.documentElement.lang=l;},lang);await page.waitForTimeout(250);const left=await shownEmojis();ok('"Aufräumen" without emojis in '+lang+(left.length?' — still: '+left.join(' | '):''),left.length===0);}
  await page.evaluate(()=>{document.documentElement.lang='de';});await page.waitForTimeout(150);
  for(const mode of ['list','senders']){await panel.locator('[data-mail-all='+mode+']').click();await page.waitForTimeout(250);const left=await shownEmojis();ok('"Alle Konten" view "'+mode+'" shows no emojis'+(left.length?' — still: '+left.join(' | '):''),left.length===0);}
  await panel.locator('[data-mail-all=clean]').click();
  const section=async key=>{const all=await panel.locator('.mail-all-list > *').evaluateAll(n=>n.map(x=>({clean:x.dataset.mailClean||'',ids:[...x.querySelectorAll('[data-mail-all-id]')].map(b=>b.dataset.mailAllId)})));let on=false,ids=[];for(const x of all){if(x.clean)on=x.clean===key;else if(on)ids.push(...x.ids);}return ids;};
  const hashOf=id=>page.evaluate(id=>CATALOG.find(r=>r.mailMessageId===id)?.hash,id);
  ok('Expired offer is listed as expired, the running one as running',JSON.stringify(await section('expiredH'))===JSON.stringify([await hashOf('<aldi42@aldi.invalid>')])&&(await section('runningH')).includes(await hashOf('<aldi43@aldi.invalid>')));
  ok('No clear date and starred mails wait in "Zum Prüfen"',(await section('checkH')).includes(await hashOf('<m50@example.invalid>'))&&(await section('checkH')).includes(await hashOf('<m1994@example.invalid>')));
  ok('Nothing was moved before Klaus decides',!(await page.evaluate(()=>window.mailCalls.some(c=>c.method==='action'))));
  ok('One question per sender with expired offers',await panel.locator('[data-mail-ask]').count()===1&&await panel.locator('[data-mail-ask="news@aldi.invalid"]').count()===1);
  await panel.getByRole('button',{name:'Ja, künftig selbst'}).click();
  await page.waitForFunction(()=>window.mailCalls.some(c=>c.method==='action'&&c.args.action==='move'));
  await page.waitForFunction(()=>CATALOG.find(r=>r.mailMessageId==='<aldi42@aldi.invalid>')?.mailTrashed);
  const moved=await page.evaluate(()=>window.mailCalls.filter(c=>c.method==='action').map(c=>c.args));
  ok('"Ja" moves exactly the expired mail into the provider trash',moved.length===1&&moved[0].uid===2000&&moved[0].folder==='INBOX'&&moved[0].target==='Papierkorb'&&moved[0].action==='move');
  ok('Running offer and starred mail stay where they are',await page.evaluate(()=>window.server['11111111-1111-4111-8111-111111111111'].INBOX.some(x=>x.uid===2001)&&window.server['11111111-1111-4111-8111-111111111111'].INBOX.some(x=>x.uid===1994)));
  ok('Trashed mail leaves the lists and an undo appears',await panel.locator('[data-mail-undo]').isVisible()&&!(await section('expiredH')).length&&await panel.locator('[data-mail-run]').count()===1);
  await capture(page,'6-aufraeumen');
  await panel.locator('[data-mail-undo]').getByRole('button',{name:'Rückgängig'}).click();
  // Wait for the new place on the server, not only for "not in trash": the follow-up fetch starts a moment later.
  await page.waitForFunction(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<aldi42@aldi.invalid>');return r&&!r.mailTrashed&&r.mailRemotes?.length===1&&!PBMailIndex.running();});
  const back=await page.evaluate(()=>({calls:window.mailCalls.filter(c=>c.method==='locate').map(c=>c.args),inbox:window.server['11111111-1111-4111-8111-111111111111'].INBOX.some(x=>x.messageId==='<aldi42@aldi.invalid>'),places:CATALOG.find(r=>r.mailMessageId==='<aldi42@aldi.invalid>').mailRemotes.length}));
  ok('Rückgängig finds the mail in the trash by its ID and moves it back',back.calls.length===1&&back.calls[0].folder==='Papierkorb'&&back.calls[0].messageId==='<aldi42@aldi.invalid>'&&back.inbox);
  ok('After undo the mail is filed at its place again, without a copy',back.places===1&&await page.evaluate(()=>CATALOG.filter(r=>r.mailMessageId==='<aldi42@aldi.invalid>').length)===1);
  ok('A mail taken back is not moved again automatically',await page.evaluate(()=>!CATALOG.find(r=>r.mailMessageId==='<aldi42@aldi.invalid>').mailTrashed&&window.mailCalls.filter(c=>c.method==='action'&&c.args.uid!==undefined&&c.args.folder==='INBOX').length===1));
  // Approved sender: new expired offers go to the trash by themselves after fetching.
  await page.evaluate(()=>{window.server['11111111-1111-4111-8111-111111111111'].INBOX.push(m(2002,'ALDI SÜD <news@aldi.invalid>','Angebote vorletzte Woche',12,{list:true,messageId:'<aldi41@aldi.invalid>',text:'gültig bis '+dateIn(-6)}));});
  await page.evaluate(()=>PBMailIndex.sync());
  const auto=await page.evaluate(()=>({trashed:CATALOG.filter(r=>r.mailTrashed).map(r=>r.mailMessageId).sort(),reason:CATALOG.find(r=>r.mailMessageId==='<aldi41@aldi.invalid>')?.mailTrashed?.reason}));
  ok('Approved sender: expired offers are cleaned up after fetching, marked automatic',JSON.stringify(auto.trashed)===JSON.stringify(['<aldi41@aldi.invalid>'])&&auto.reason==='auto');
  ok('New mails of the sender inherit the approval',await page.evaluate(()=>CATALOG.find(r=>r.mailMessageId==='<aldi41@aldi.invalid>').mailSenderRule)==='auto');
  // Klaus takes a mail back himself in the provider's webmail: the next fetch shows it again.
  await page.evaluate(()=>{const a=window.server['11111111-1111-4111-8111-111111111111'],i=a.Papierkorb.findIndex(x=>x.messageId==='<aldi41@aldi.invalid>');const [x]=a.Papierkorb.splice(i,1);a.INBOX.push({...x,uid:2100});});
  await page.evaluate(()=>PBMailIndex.sync());
  ok('A mail restored at the provider is visible again and not moved again',await page.evaluate(()=>{const r=CATALOG.find(x=>x.mailMessageId==='<aldi41@aldi.invalid>');return !r.mailTrashed&&r.mailKeep===1&&r.mailRemotes.some(l=>l.uid===2100)&&window.server['11111111-1111-4111-8111-111111111111'].INBOX.some(x=>x.uid===2100);}));
  ok('Starred newsletter is never moved',await page.evaluate(()=>!window.mailCalls.some(c=>c.method==='action'&&c.args.uid===1994)));
  // Marks per sender
  await page.evaluate(()=>{PBMailIndex.show(true);});
  const yfood=await hashOf('<m50@example.invalid>');
  await lesen(panel.locator(`[data-mail-all-id="${yfood}"]`));
  await panel.locator('[data-mail-mark=important]').click();
  await panel.getByRole('button',{name:'← Zurück',exact:true}).click();
  await panel.locator('[data-mail-all=clean]').click();
  ok('"Ist wichtig" takes the sender out of clean-up',await page.evaluate(()=>CATALOG.find(r=>r.mailMessageId==='<m50@example.invalid>').mailSenderMark)==='important'&&(await section('runningH')).length>0&&![...await section('checkH'),...await section('expiredH'),...await section('runningH')].includes(yfood));
  const bill=await page.evaluate(()=>CATALOG.find(x=>x.name==='Ihre Rechnung Oktober').hash);
  await panel.locator('[data-mail-all=clean]').click();
  ok('A sender without newsletter mark is not in clean-up',!(await section('checkH')).includes(bill));
  await panel.locator('[data-mail-all=list]').click();
  await lesen(panel.locator(`[data-mail-all-id="${bill}"]`));
  await panel.locator('[data-mail-mark=ad]').click();
  await panel.getByRole('button',{name:'← Zurück',exact:true}).click();
  await panel.locator('[data-mail-all=clean]').click();
  ok('"Ist Werbung" brings the sender into clean-up, without a date only "Zum Prüfen"',(await section('checkH')).includes(bill)&&!(await section('expiredH')).includes(bill));
  await page.evaluate(()=>{window.noMove=true;});
  await page.evaluate(async()=>{await PBMailIndex.trash([CATALOG.find(r=>r.mailMessageId==='<m1994@example.invalid>')]);});
  ok('Provider without safe move: nothing happens and the reason is shown',await page.evaluate(()=>!CATALOG.find(r=>r.mailMessageId==='<m1994@example.invalid>').mailTrashed)&&(await panel.locator('[role=status]').textContent()).includes('MOVE_UNSUPPORTED'));
  await page.evaluate(()=>{window.noMove=false;});
  ok('Mails without ID are never moved',await page.evaluate(async()=>{const r=CATALOG.find(x=>x.mailIndex&&!x.mailMessageId);await PBMailIndex.trash([r]);return !r.mailTrashed;}));
  // Punkt 20 (Klaus 16.11.2026): „Aufräumen“ ohne Inhalt sagt es in einem Satz.
  await page.evaluate(()=>{window.savedMarks=[];for(const r of CATALOG)if(r.mailIndex&&(r.mailList||r.mailSenderMark)){window.savedMarks.push([r,r.mailList,r.mailSenderMark]);r.mailList=false;delete r.mailSenderMark;}});
  await panel.locator('[data-mail-all=clean]').click();
  ok('Clean-up with nothing to do says so in one sentence instead of empty headings',(await panel.locator('[data-mail-clean-empty]').textContent().catch(()=>''))==='Nichts aufzuräumen. Abgelaufene Newsletter erscheinen hier von selbst.'&&await panel.locator('[data-mail-clean]').count()===0);
  await page.evaluate(()=>{for(const [r,list,mark] of window.savedMarks){r.mailList=list;if(mark)r.mailSenderMark=mark;}});
  await panel.locator('[data-mail-all=clean]').click();
  ok('With newsletters the sentence is gone and the sections are back',await panel.locator('[data-mail-clean-empty]').count()===0&&await panel.locator('[data-mail-clean]').count()>=3);
  // Getrennt diktierte Wörter (Klaus 16.11.2026): findet die Wortsuche nichts, wird mit der zusammengezogenen Frage gesucht.
  await panel.locator('[data-mail-all=list]').click();
  await panel.locator('[data-mail-all=search]').fill('stat werke');
  ok('Words dictated apart are searched again as the known word, and the hit line says so',await panel.locator('[data-mail-all-id]').count()===1&&await panel.locator(`[data-mail-all-id="${bill}"]`).count()===1&&(await panel.locator('.mail-count').textContent())==='1 Treffer für „stat werke“ · auch gesucht als „stadtwerke“');
  await panel.locator('[data-mail-all=senders]').click();
  ok('The joined search is bundled by sender as well',await panel.locator('[data-mail-sender="rechnung@stadtwerke.invalid"]').count()===1&&(await panel.locator('.mail-count').textContent())==='1 Treffer für „stat werke“ · 1 Absender · auch gesucht als „stadtwerke“');
  await panel.locator('[data-mail-all=search]').fill('angebote neu');
  ok('A search with hits of its own is never rewritten',!(await panel.locator('.mail-count').textContent()).includes('auch gesucht'));
  await panel.locator('[data-mail-all=search]').fill('xyzzy qwert');
  ok('Nothing known to join: no hits, nothing invented',(await panel.locator('.mail-count').textContent())==='0 Treffer für „xyzzy qwert“ · 0 Absender'&&(await panel.textContent()).includes('Keine Mails gefunden.'));
  await panel.locator('[data-mail-all=search]').fill('');
  // Punkt 18 (Klaus 16.11.2026): lange Adressen im gespeicherten Text werden ein Knopf „Link öffnen ↗“.
  await page.evaluate(id=>PBMailIndex.read(id),await hashOf('<m1993@example.invalid>'));
  const stored=panel.locator('.mail-all-reader .mail-text');
  const linkButtons=await stored.locator('button[data-mail-link]').evaluateAll(n=>n.map(b=>({text:b.textContent,title:b.title,h:Math.round(b.getBoundingClientRect().height)})));
  const storedText=await stored.textContent();
  ok('Web addresses in the stored text become "Link öffnen ↗" buttons; the address stands only in the title',linkButtons.length===3&&linkButtons.every(l=>l.text==='Link öffnen ↗')&&linkButtons[0].title==='https://portal.example.invalid/bestaetigen/'+'a'.repeat(120)+'?token=abc&x=1'&&linkButtons[1].title==='https://lang.example.invalid/pfad/'+'b'.repeat(90)&&linkButtons[2].title==='https://spitz.example.invalid/x'&&!/portal\.example|lang\.example|spitz\.example/.test(storedText),{linkButtons,storedText});
  ok('The brackets around an address go with it, the sentence around it stays',storedText.includes('Mit einem Klick im Browser öffnen Link öffnen ↗\nDanach weiter. Nackt: Link öffnen ↗.\nSpitz: Link öffnen ↗\n'),storedText);
  ok('Anything that is not a plain web address stays text and gets no button',storedText.includes('javascript:alert(1)')&&storedText.includes('http://localhost/x')&&storedText.includes('https://user:pw@boese.example.invalid/'));
  ok('The link button is small and flat ('+linkButtons.map(l=>l.h).join(', ')+' px)',linkButtons.every(l=>l.h>=18&&l.h<=28));
  await page.evaluate(()=>document.querySelector('#pb-mail-all button[data-mail-link]').click());
  ok('A click made by a script opens nothing',await page.evaluate(()=>!window.mailCalls.some(c=>c.method==='linkOpen')));
  await stored.locator('button[data-mail-link]').first().click();
  ok('A real tap hands exactly this address to the safe browser way (ProLinks)',await page.evaluate(()=>{const c=window.mailCalls.filter(c=>c.method==='linkOpen');return c.length===1&&c[0].args.url===document.querySelector('#pb-mail-all button[data-mail-link]').title;}));
  await page.evaluate(()=>{window.linkFails=true;});
  await stored.locator('button[data-mail-link]').nth(1).click();
  await page.waitForFunction(()=>document.querySelector('#pb-mail-all [role=status]')?.textContent.includes('Der Link ließ sich nicht öffnen.'));
  ok('A link that cannot be opened is named',true);
  await page.evaluate(()=>{window.linkFails=false;document.documentElement.lang='en';});
  await page.waitForFunction(()=>document.querySelector('#pb-mail-all button[data-mail-link]')?.textContent==='Open link ↗');
  ok('The link button follows the language',true);
  await page.evaluate(()=>{document.documentElement.lang='de';});
  await page.waitForFunction(()=>document.querySelector('#pb-mail-all button[data-mail-link]')?.textContent==='Link öffnen ↗');
  await panel.getByRole('button',{name:'← Zurück',exact:true}).click();
  // Offline: nothing breaks, the reason is shown
  await page.locator('[data-tab="mail"]').click();
  await page.evaluate(()=>{window.offline=true;});
  await panel.locator('[data-mail-all=refresh]').click();
  await page.waitForFunction(()=>!PBMailIndex.running());
  ok('App internet off: fetching waits and says why',(await panel.locator('[role=status]').textContent()).includes('App-Internet ist aus'));
  await page.evaluate(()=>{window.offline=false;});
  // Open at the provider uses the right account, folder and UID
  await panel.locator('[data-mail-all=senders]').click();
  await panel.locator('[data-mail-sender="mama@example.invalid"]').click();
  await panel.locator('[data-mail-all-id]').first().click();
  await page.waitForFunction(()=>window.mailCalls.some(c=>c.method==='message'));
  const opened=await page.evaluate(()=>window.mailCalls.find(c=>c.method==='message').args);
  ok('A tap on a mail in "Alle Konten" opens it whole, like in its own account (Klaus 15.11.)',opened.account==='22222222-2222-4222-8222-222222222222'&&opened.folder==='INBOX'&&opened.uid===3000&&await panel.isHidden());
  await page.waitForFunction(()=>!document.querySelector('.live-mail').hasAttribute('aria-busy'));
  // Anbieter nicht erreichbar: der gespeicherte Text erscheint, mit einem Satz dazu – nichts bleibt still hängen.
  await page.evaluate(()=>PBMailIndex.show(true));
  await panel.locator('[data-mail-all=list]').click();
  await page.evaluate(()=>{window.offline=true;});
  await panel.locator('[data-mail-all-id]').first().click();
  await panel.locator('.mail-all-reader').waitFor();
  ok('Provider unreachable: the stored text opens with a sentence why',await panel.isVisible()&&(await panel.textContent()).includes('Beim Anbieter gerade nicht zu öffnen'));
  // Klaus 16.11.2026: „An Familienakte“ in der Leseansicht von „Alle Konten“ (Pro-Tresor gestellt).
  // Generalprüfung 16.11.2026: der Knopf „Übersetzen“ der Leseansicht hat seinen Namen (vorher nur das Symbol, ohne Text).
  const translateOpen=await page.evaluate(()=>{const b=document.querySelector('#pb-mail-all .mail-all-reader [data-mail-translate=open]');if(!b)return null;const r=b.getBoundingClientRect();return {text:b.textContent.trim(),width:Math.round(r.width),icon:Boolean(b.querySelector('svg')),shown:r.height>0};});
  ok('The "Übersetzen" button in the stored reader of "Alle Konten" carries its name, like in the mailbox',translateOpen?.text==='Übersetzen'&&translateOpen.icon&&translateOpen.shown&&translateOpen.width>60,translateOpen);
  await page.evaluate(()=>{document.documentElement.lang='en';});
  await page.waitForFunction(()=>document.querySelector('#pb-mail-all .mail-all-reader [data-mail-translate=open]')?.textContent.trim()==='Translate');
  ok('Its name follows the language',true);
  await page.evaluate(()=>{document.documentElement.lang='de';});
  await page.waitForFunction(()=>document.querySelector('#pb-mail-all .mail-all-reader [data-mail-translate=open]')?.textContent.trim()==='Übersetzen');
  const readerEmojis=await shownEmojis();
  ok('The stored reader shows no emojis either'+(readerEmojis.length?' — still: '+readerEmojis.join(' | '):''),readerEmojis.length===0);
  ok('Without a Pro vault the stored reader shows no "An Familienakte" button',await panel.locator('.mail-all-reader [data-mail-familienakte]').isHidden());
  await page.evaluate(()=>{window.famCalls=[];window.PBProVerbund={familienakteTresor:async()=>({vorhanden:true,offen:true}),familienakteOeffnen:async()=>true,
    mailAnFamilienakte:async(args,meta)=>{if(meta.pruefen)await meta.pruefen();window.famCalls.push({args,name:meta.name,still:meta.still});return{ergebnis:'uebergeben',begleit:'ja'};}};});
  await panel.getByRole('button',{name:'← Zurück',exact:true}).click();
  await panel.locator('[data-mail-all-id]').first().click();
  const famIndex=panel.locator('.mail-all-reader [data-mail-familienakte]');
  await page.waitForFunction(()=>{const b=document.querySelector('#pb-mail-all .mail-all-reader [data-mail-familienakte]');return b&&!b.hidden&&b.querySelector('.compact-icon');});
  ok('With a Pro vault the stored reader offers "An Familienakte" with the line icon and its name',await famIndex.getAttribute('aria-label')==='An Familienakte'&&await famIndex.locator('.compact-icon[data-icon-key=share]').count()===1&&await famIndex.locator('.compact-caption').textContent()==='An Familienakte');
  const famRecord=await page.evaluate(()=>{const name=document.querySelector('#pb-mail-all .mail-all-reader h3').textContent,r=CATALOG.find(x=>x.name===name&&x.mailRemotes?.length);return{name,...r.mailRemotes[0],hash:r.hash};});
  await page.evaluate(()=>{window.mailCalls=window.mailCalls.filter(c=>!['message','locate'].includes(c.method));});
  const famNote=()=>panel.locator('.mail-all-reader [data-mail-fam-note]').textContent();
  const famDialogs=dialogs.length;
  await famIndex.click();
  await page.waitForFunction(()=>!document.querySelector('.live-mail').hasAttribute('aria-busy')&&!document.querySelector('#pb-mail-all [data-mail-fam-note]')?.hidden);
  ok('Provider unreachable: the sentence says that only the stored text is here and nothing was sent',/nur der gespeicherte Text/.test(await famNote())&&/Nichts wurde übergeben/.test(await famNote())&&await page.evaluate(()=>window.famCalls.length===0)&&await panel.locator('.mail-all-reader').isVisible(),await famNote());
  ok('The sentence comes once: in a status line right below the buttons, in view, and not again as a window to tap away',dialogs.length===famDialogs&&await page.evaluate(()=>{const n=document.querySelector('#pb-mail-all [data-mail-fam-note]'),r=n.getBoundingClientRect(),all=document.getElementById('pb-mail-all');return n.getAttribute('role')==='status'&&n.dataset.mailResult==='offen'&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&all.textContent.split(n.textContent).length===2&&n.previousElementSibling.matches('.mail-reader-actions,.pb-mail-translation');}),dialogs.slice(famDialogs));
  await page.evaluate(()=>{window.offline=false;window.mailCalls=window.mailCalls.filter(c=>!['message','locate'].includes(c.method));});
  await famIndex.click();
  await page.waitForFunction(()=>window.famCalls.length===1);await page.waitForFunction(()=>!document.querySelector('.live-mail').hasAttribute('aria-busy'));
  const famIndexCall=await page.evaluate(()=>window.famCalls[0]);
  ok('The whole mail is fetched from its provider place and handed over quietly; the reader stays',famIndexCall.still===true&&famIndexCall.args.account===famRecord.account&&famIndexCall.args.folder===famRecord.folder&&famIndexCall.args.uid===famRecord.uid&&famIndexCall.args.validity==='7'&&famIndexCall.name===famRecord.name+'.eml'&&await page.evaluate(uid=>window.mailCalls.filter(c=>c.method==='message').map(c=>c.args.uid).join()===String(uid),famRecord.uid)&&await famNote()==='An die Familienakte übergeben: 1 von 1.'&&dialogs.length===famDialogs&&await page.evaluate(()=>document.querySelector('#pb-mail-all [data-mail-fam-note]').dataset.mailResult==='fertig')&&await panel.locator('.mail-all-reader').isVisible(),{famIndexCall,famRecord,last:await famNote()});
  await page.evaluate(hash=>{const r=CATALOG.find(x=>x.hash===hash);r.mailRemotes[0].validity='6';window.famCalls=[];window.mailCalls=window.mailCalls.filter(c=>c.method!=='locate');},famRecord.hash);
  await famIndex.click();
  await page.waitForFunction(()=>window.famCalls.length===1);await page.waitForFunction(()=>!document.querySelector('.live-mail').hasAttribute('aria-busy'));
  ok('If the provider renumbered the folder the mail is found again by its Message-ID',await page.evaluate(()=>window.mailCalls.some(c=>c.method==='locate')&&window.famCalls[0].args.validity==='7')&&(await page.evaluate(()=>window.famCalls[0].args.uid))===famRecord.uid);
  await page.evaluate(hash=>{CATALOG.find(x=>x.hash===hash).mailRemotes[0].validity='7';delete window.PBProVerbund;window.offline=true;},famRecord.hash);
  await page.evaluate(()=>{window.offline=false;});
  await page.evaluate(()=>PBMailIndex.show(false));
  await page.waitForFunction(()=>!document.querySelector('.live-mail').hasAttribute('aria-busy'));
  // A background redraw keeps the reading position
  await page.evaluate(()=>PBMailIndex.show(true));
  await panel.locator('[data-mail-all=list]').click();
  await page.setViewportSize({width:390,height:600});
  const kept=await page.evaluate(async()=>{const p=document.getElementById('pb-mail-all');p.scrollTop=400;const before=p.scrollTop;await PBMailIndex.sync();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return [before,p.scrollTop];});
  ok('Background update keeps the scroll position ('+kept.join(' → ')+')',kept[0]>100&&Math.abs(kept[0]-kept[1])<2);
  await page.setViewportSize({width:1280,height:900});
  await panel.getByRole('button',{name:'Zurück zum Postfach'}).click();
  // One header row: Zurück, account choice, ⟳ (no text), ⋯
  await page.evaluate(()=>PBMailIndex.show(true));
  await panel.locator('[data-mail-all=list]').click();
  const head=await page.evaluate(()=>{const h=document.querySelector('#pb-mail-all .mail-all-head'),kids=[...h.children].filter(x=>!x.hidden);const children=kids.map(x=>{const r=x.getBoundingClientRect(),s=getComputedStyle(x);return {tag:x.tagName,class:x.className,top:r.top,height:r.height,width:r.width,display:s.display,transform:s.transform,open:x.open};});const mids=children.map(r=>r.top+r.height/2);return {rows:Math.max(...mids)-Math.min(...mids)<6?1:2,back:h.querySelector('.mail-back').textContent,refresh:h.querySelector('[data-mail-all=refresh]')?.textContent.trim(),label:h.querySelector('[data-mail-all=refresh]')?.getAttribute('aria-label'),options:[...h.querySelector('[data-mail-all=account]').options].map(o=>o.textContent),viewport:{width:innerWidth,height:innerHeight},fontStatus:document.fonts.status,running:PBMailIndex.running(),children};});
  ok('Header is one row: "← Zurück", account choice, refresh symbol without text',head.rows===1&&head.back==='← Zurück'&&head.refresh===''&&head.label==='Jetzt aktualisieren'&&JSON.stringify(head.options)===JSON.stringify(['Alle Postfächer','klaus@example.invalid','zweit@example.invalid']),head);
  await panel.locator('[data-mail-all=account]').selectOption('22222222-2222-4222-8222-222222222222');
  const only=await page.evaluate(()=>[...document.querySelectorAll('#pb-mail-all [data-mail-all-id]')].map(b=>CATALOG.find(r=>r.hash===b.dataset.mailAllId)).every(r=>r.mailRemotes.some(l=>l.account==='22222222-2222-4222-8222-222222222222'))&&document.querySelectorAll('#pb-mail-all [data-mail-all-id]').length>0);
  ok('Choosing one account shows only its mails, the header names it',only&&await panel.locator('[data-mail-all=account] option:checked').textContent()==='zweit@example.invalid');
  await panel.locator('[data-mail-all=account]').selectOption('all');
  // Slim buttons, larger touch area, grow under the finger
  const touch=await page.evaluate(()=>{const b=document.querySelector('#pb-mail-all [data-mail-all=refresh]'),after=getComputedStyle(b,'::after');return {h:b.getBoundingClientRect().height,top:parseFloat(after.top),bottom:parseFloat(after.bottom)};});
  ok('Touch area reaches beyond the slim button ('+touch.h+' px visible, +7 px above and below)',touch.h<=32&&touch.top<=-7&&touch.bottom<=-7);
  await panel.locator('[data-mail-all=refresh]').hover();await page.mouse.down();
  await page.waitForFunction(()=>{const transform=getComputedStyle(document.querySelector('#pb-mail-all [data-mail-all=refresh]')).transform;return /^matrix\(/.test(transform)&&parseFloat(transform.slice(7))>=1.10;},null,{timeout:3000});
  const grow=await page.evaluate(()=>getComputedStyle(document.querySelector('#pb-mail-all [data-mail-all=refresh]')).transform);
  await page.mouse.up();
  ok('Button grows while pressed ('+grow+')',/matrix\((1\.1[0-9]*|1\.12)/.test(grow));
  await page.waitForFunction(()=>!PBMailIndex.running());
  await panel.getByRole('button',{name:'Zurück zum Postfach'}).click();
  // Languages and phone width
  await page.evaluate(()=>PBMailIndex.show(true));
  await page.evaluate(()=>{document.documentElement.lang='en';});
  await page.waitForFunction(()=>document.querySelector('#pb-mail-all h2')?.textContent==='All mailboxes');
  ok('Switches to English without reload',(await panel.textContent()).includes('Senders')&&(await panel.textContent()).includes('Clean up'));
  await panel.locator('.mail-all-head>.mail-back').click();
  await page.waitForFunction(()=>{const entry=document.querySelector('.live-mail [data-mail-all=open]');return !document.querySelector('.live-mail').hidden&&entry?.querySelector('.native-mail-all-label')?.innerText.trim()==='All mailboxes';});
  ok('The existing all-accounts folder label also follows the locale without losing its SVG',await mail.locator('.live-mail [data-mail-all=open]').evaluate(button=>button.querySelector('.native-mail-all-label')?.innerText.trim()==='All mailboxes'&&button.querySelectorAll('svg.native-folder-icon[data-icon-key=accounts]').length===1));
  await page.evaluate(()=>PBMailIndex.show(true));
  await page.evaluate(()=>{document.documentElement.lang='de';});
  await page.setViewportSize({width:360,height:740});
  ok('Fits a phone screen without sideways scrolling',await page.evaluate(()=>{const p=document.querySelector('#pb-mail-all');return p.scrollWidth<=p.clientWidth+1&&document.documentElement.scrollWidth<=window.innerWidth+1;}));
  // Measured in one step: a background fetch may redraw the panel between finding and measuring.
  const small=await page.evaluate(()=>[...document.querySelectorAll('#pb-mail-all .mail-all-switch .mail-button')].map(b=>Math.round(b.getBoundingClientRect().height)));
  ok('Narrow window: Back stays on one text line with a reachable pointer-sized target',await page.evaluate(()=>{const b=document.querySelector('#pb-mail-all .mail-all-head .mail-back'),walker=document.createTreeWalker(b,NodeFilter.SHOW_TEXT),tops=new Set();for(let node;node=walker.nextNode();){if(!node.nodeValue.trim()||!node.parentElement.getClientRects().length)continue;const range=document.createRange();range.selectNodeContents(node);for(const rect of range.getClientRects())if(rect.width>0)tops.add(Math.round(rect.top));}const target=matchMedia('(any-pointer:fine)').matches?32:44;return tops.size===1&&b.getBoundingClientRect().height>=target;}));
  ok('Phone: view buttons stay in one row and are not cut off',await page.evaluate(()=>{const row=document.querySelector('#pb-mail-all .mail-all-switch'),b=[...row.children];return new Set(b.map(x=>Math.round(x.getBoundingClientRect().top))).size===1&&row.clientHeight>=b[0].getBoundingClientRect().height;}));
  ok('Buttons are flat, 26–32 px ('+small.join(', ')+' px)',small.length===4&&small.every(h=>h>=26&&h<=32));
  await panel.getByRole('button',{name:'Zurück zum Postfach'}).click();
  ok('"Zurück zum Postfach" returns to the normal mailbox',await panel.isHidden()&&await mail.locator('.live-mail').isVisible());
  // Punkt 19 (Klaus 16.11.2026): im einzelnen Postfach bleibt die Liste beim Öffnen einer Mail an ihrer Stelle.
  await page.setViewportSize({width:1280,height:900});
  const idle=()=>page.waitForFunction(()=>!document.querySelector('.live-mail').hasAttribute('aria-busy'));
  await idle();
  await mail.locator('.live-mail select[aria-label=Mailkonto]').selectOption('11111111-1111-4111-8111-111111111111');
  // Klaus 22.11.2026: 15 Mails je Seite – für eine lange Liste zweimal „Weitere laden“.
  await page.waitForFunction(()=>document.querySelectorAll('.live-mail .mail-list [data-live-uid]').length>=15);await idle();
  for(let i=0;i<2;i++){await mail.locator('.live-mail .mail-list>[data-live-text=more]').click();await idle();}
  await page.waitForFunction(()=>document.querySelectorAll('.live-mail .mail-list [data-live-uid]').length>=40);
  await idle();
  const listState=()=>page.evaluate(()=>{const l=document.querySelector('.live-mail .mail-list'),c=l.querySelector('[data-live-uid][aria-current=true]'),lr=l.getBoundingClientRect(),cr=c?.getBoundingClientRect();
    return {top:Math.round(l.scrollTop),max:l.scrollHeight-l.clientHeight,page:Math.round(scrollY+document.scrollingElement.scrollTop),current:c?.dataset.liveUid||'',inView:Boolean(cr&&cr.top>=lr.top-1&&cr.bottom<=lr.bottom+1)};});
  const far=await page.evaluate(()=>{const l=document.querySelector('.live-mail .mail-list');l.scrollTop=l.scrollHeight;const rows=[...l.querySelectorAll('[data-live-uid]')];return {uid:rows.at(-3).dataset.liveUid,top:Math.round(l.scrollTop),page:Math.round(scrollY+document.scrollingElement.scrollTop)};});
  await mail.locator(`.live-mail .mail-list [data-live-uid="${far.uid}"]`).click();
  await page.waitForFunction(()=>document.querySelector('.live-mail .mail-reader h3'));await idle();
  let at=await listState();
  ok('Opening a mail far down keeps the list where it was ('+far.top+' → '+at.top+' px) and marks the opened row',far.top>300&&Math.abs(at.top-far.top)<2&&at.current===far.uid&&at.inView,{far,at});
  ok('The page itself does not jump',at.page===far.page,{far,at});
  const marked=await page.evaluate(()=>{const l=document.querySelector('.live-mail .mail-list'),c=l.querySelector('[aria-current=true]'),o=l.querySelector('[data-live-uid][aria-current=false]');return [getComputedStyle(c).backgroundColor,getComputedStyle(o).backgroundColor];});
  ok('The opened row is visibly marked ('+marked.join(' / ')+')',marked[0]!==marked[1]&&!/rgba\(0, 0, 0, 0\)|transparent/.test(marked[0]));
  // A row that is only half visible is brought fully into view when it is opened.
  const half=await page.evaluate(()=>{const l=document.querySelector('.live-mail .mail-list'),rows=[...l.querySelectorAll('[data-live-uid]')],row=rows[20],lr=l.getBoundingClientRect();l.scrollTop+=row.getBoundingClientRect().top-lr.top+Math.round(row.getBoundingClientRect().height/2);const r=row.getBoundingClientRect();return {uid:row.dataset.liveUid,top:Math.round(l.scrollTop),x:r.left+r.width/2,y:(Math.max(r.top,lr.top)+r.bottom)/2,cut:Math.round(lr.top-r.top)};});
  await page.mouse.click(half.x,half.y); // a real tap at the visible half; a locator click would scroll the row itself
  await page.waitForFunction(uid=>document.querySelector('.live-mail .mail-list [aria-current=true]')?.dataset.liveUid===uid,half.uid);await idle();
  at=await listState();
  ok('A half-hidden row is moved fully into view, by a few pixels only ('+half.top+' → '+at.top+' px)',at.current===half.uid&&at.inView&&half.cut>5&&Math.abs(at.top-(half.top-half.cut))<3,{half,at});
  // Phone: the list is hidden while the mail is read; coming back it stands where it was.
  await page.setViewportSize({width:390,height:700});
  await page.locator('[data-mail-zurueck]').click(); // Klaus 07.12.2026: schmal steht der Weg zurück oben im Kopf der Ebenen
  const phone=await page.evaluate(()=>{const l=document.querySelector('.live-mail .mail-list');l.scrollTop=l.scrollHeight;const rows=[...l.querySelectorAll('[data-live-uid]')];return {uid:rows.at(-2).dataset.liveUid,top:Math.round(l.scrollTop)};});
  await mail.locator(`.live-mail .mail-list [data-live-uid="${phone.uid}"]`).click();
  await page.waitForFunction(()=>document.querySelector('.live-mail').dataset.view==='reader'&&document.querySelector('.live-mail .mail-reader h3'));await idle();
  await page.locator('[data-mail-zurueck]').click();
  at=await listState();
  ok('Phone: back from the mail, the list stands where it was ('+phone.top+' → '+at.top+' px) with the opened row in view',phone.top>300&&Math.abs(at.top-phone.top)<2&&at.current===phone.uid&&at.inView,{phone,at});
  await page.setViewportSize({width:1280,height:900});
  await mail.locator('.live-mail .mail-folders .mail-folder').nth(2).click();await idle();
  await mail.locator('.live-mail .mail-folders .mail-folder').nth(1).click();
  await page.waitForFunction(()=>document.querySelectorAll('.live-mail .mail-list [data-live-uid]').length>=15);await idle();
  ok('Changing the folder still starts at the top, with the first 15 mails again',(await listState()).top===0&&await page.evaluate(()=>document.querySelectorAll('.live-mail .mail-list [data-live-uid]').length===15));
  // Generalprüfung 16.11.2026: wer das Postfach selbst schließt, bekommt es in dieser Sitzung nicht von selbst wieder; „Lokale
  // Mails“ bleibt erreichbar. Nach einem neuen Start steht es wieder da – bei getrenntem Internet ohne Abruf, mit dem Grund.
  await mail.locator('.mail-account-tools>summary').first().click();await mail.locator('.mail-account-menu [data-live-text=local]').click();
  ok('"Lokale Mails" is still in the menu and shows the local mailbox; the way back stays',await mail.locator('.live-mail').isHidden()&&await mail.locator('#pb-mail-folders,.mail-app:not(.live-mail):not(.mail-all) .mail-folders').first().isVisible()&&await mail.locator(':scope>.mail-head [data-live-text=remote]').isVisible());
  await page.locator('[data-tab="search"]').click();await page.locator('[data-tab="mail"]').click();await page.waitForTimeout(400);
  ok('Coming back to the Mail tab keeps the local mailbox the user chose',await mail.locator('.live-mail').isHidden());
  await mail.locator(':scope>.mail-head [data-live-text=remote]').click();await mail.locator('.live-mail [data-live-uid]').first().waitFor();
  await mail.locator('.mail-account-tools>summary').first().click();await mail.locator('.mail-account-menu [data-live-text=disconnect]').click();
  await page.locator('[data-tab="search"]').click();await page.locator('[data-tab="mail"]').click();await page.waitForTimeout(400);
  ok('After "Postfach schließen" the mailbox stays closed in this session; "Mailkonto verbinden" is there again',await mail.locator('.live-mail').isHidden()&&await mail.locator('[data-live-text=connect]').isVisible());
  await page.locator('[data-tab="search"]').click();
  await page.reload();await page.waitForFunction(()=>window.PBMailDevice&&window.PBMailIndex&&typeof db!=='undefined'&&db);
  await page.evaluate(()=>{window.offline=true;window.mailCalls=[];});
  await page.locator('[data-tab="mail"]').click();
  await page.waitForFunction(()=>!document.querySelector('.live-mail').hidden&&!document.querySelector('.live-mail').hasAttribute('aria-busy')&&/getrennt/.test(document.querySelector('.live-mail > .mail-notice').textContent));
  ok('After a new start with the app\'s internet switch off the mailbox is shown without fetching: the account is chosen, nothing is loaded, and the notice says why',await mail.locator('.mail-account-bar select').first().inputValue()==='11111111-1111-4111-8111-111111111111'&&await page.evaluate(()=>!window.mailCalls.some(c=>['messages','message','index','indexText','action','send'].includes(c.method)))&&await mail.locator('.live-mail [data-live-uid]').count()===0&&/Internet getrennt/.test(await mail.locator('.live-mail > .mail-notice').textContent()),await mail.locator('.live-mail > .mail-notice').textContent());
  await page.evaluate(()=>{window.offline=false;});
  ok('No runtime errors',errors.length===0,errors);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
console.log(`${count} all-accounts checks passed (simulated native transport; no real provider login).`);
