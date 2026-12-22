// Probe Kalender ↔ Gerätekalender (Befund 22.12.2026, Quelle Familienakte 2.28.137): das gebaute Bündel gegen einen gestellten Kalender,
// nur erfundene Termine. Abgehaktes kommt nicht wieder, Serien hängen nicht an EINEM Eintrag, keine falsche Rückfrage.
// Serien tragen je Folge „Kennung#Beginn“ wie im Plugin. Gegenprobe: tools/gegenprobe-kalender-geraet.mjs (PB_ROOT, ALT=<Schalter der Quelle>).
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { join, extname } from 'node:path'; import { createRequire } from 'node:module';
const hier=new URL('..',import.meta.url).pathname,root=process.env.PB_ROOT||hier,{ chromium }=createRequire(hier+'package.json')('playwright-core');
let gruen=0,rot=0;const ok=(name,wert,info='')=>{console.log((wert?'✓ ':'✗ ROT: ')+name+(wert?'':' – '+String(typeof info==='string'?info:JSON.stringify(info)).slice(0,400)));wert?gruen++:rot++;};
const TYP={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const HUELLE=`<!doctype html><html lang="de"><meta charset="utf-8"><body><script>
 const lies=()=>JSON.parse(localStorage.getItem('__dort')||'[]'),schreib=l=>localStorage.setItem('__dort',JSON.stringify(l)),ruf=(a,x)=>{const l=JSON.parse(localStorage.getItem('__ruf')||'[]');l.push([a,x]);localStorage.setItem('__ruf',JSON.stringify(l));};
 window.Capacitor={getPlatform:()=>'android',isNativePlatform:()=>true,Plugins:{FamilienakteKalender:{zustand:async()=>({erlaubt:true}),erlauben:async()=>({erlaubt:true}),
  kalender:async()=>({kalender:[{id:'7',name:'Probe Kalender',konto:'probe@example.test',haupt:true}]}),
  lesen:async a=>{const l=lies().filter(t=>t.ende>=a.von&&t.beginn<=a.bis);ruf('lesen',l.length);return{termine:l};},
  schreiben:async a=>{ruf('schreiben',{id:a.eintragId||null,titel:a.titel,beginn:a.beginn});const l=lies();let id=a.eintragId;if(id){const t=l.find(x=>x.eintragId===id);if(t)Object.assign(t,{titel:a.titel,beginn:a.beginn,ende:a.ende});}else{id='N'+l.length;l.push({eintragId:id,titel:a.titel,beginn:a.beginn,ende:a.ende,beschreibung:a.beschreibung,uid:a.uid});}schreib(l);return{eintragId:id};},
  entfernen:async a=>{ruf('entfernen',a.eintragId);schreib(lies().filter(t=>t.eintragId!==a.eintragId));return{};}}}};
 window.PBNetwork={ready:true,offline:false};
</script><iframe id="r" src="/assets/kalender-rahmen/index.html" style="width:100%;height:860px;border:0"></iframe></body></html>`;
const s=createServer(async(q,r)=>{try{const p=decodeURIComponent(q.url.split('?')[0]);if(p==='/h.html'){r.setHeader('content-type','text/html');return r.end(HUELLE);}const d=await readFile(join(root,p));r.setHeader('content-type',TYP[extname(p)]||'application/octet-stream');r.end(d);}catch{r.writeHead(404);r.end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${s.address().port}/`;
const b=await chromium.launch({executablePath:process.env.CB_CHROMIUM,args:['--no-sandbox']});
const um=(tage,h=10)=>{const d=new Date();d.setHours(h,0,0,0);d.setDate(d.getDate()+tage);return d.getTime();};
const T=(id,titel,tage,x={})=>({eintragId:id,titel,beginn:um(tage),ende:um(tage)+36e5,...x});
async function fall(name,dort,tu){
 const c=await b.newContext({viewport:{width:1100,height:900},serviceWorkers:'block'}),p=await c.newPage(),fe=[];if(process.env.ALT)await p.addInitScript(l=>{for(const n of l.split(","))globalThis[n]=true;},process.env.ALT);p.on('pageerror',e=>fe.push(String(e)));
 let f;const auf=async()=>{await p.goto(url+'h.html');f=await(await p.waitForSelector('#r')).contentFrame();await f.waitForSelector('[data-mk-notizen]',{timeout:20000});await p.waitForTimeout(1500);};
 const W={p,get f(){return f;},neustart:auf,dort:l=>p.evaluate(l=>localStorage.setItem('__dort',JSON.stringify(l)),l),dortJetzt:()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__dort')).map(t=>t.eintragId+':'+t.titel+' '+new Date(t.beginn).toLocaleString('sv-SE').slice(5,16))),
  rufe:()=>p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('__ruf')||'[]').filter(x=>x[0]!=='lesen');localStorage.setItem('__ruf','[]');return JSON.stringify(l);}),
  akte:()=>f.evaluate(async()=>JSON.parse(await PBKalenderDaten.schnappschuss()).records),
  liste:async()=>(await W.akte()).map(r=>`${r.data.title}@${r.data.dueAt}${r.data.dueTime?' '+r.data.dueTime:''}=${r.data.geloeschtAm?'papierkorb':r.status}`).sort(),
  frage:()=>f.evaluate(()=>/(Ein Termin wurde|Termine? wurden?) hier und im Kalender geändert/.test(document.body.innerText)),
  holen:async()=>{await f.evaluate(()=>{const d=document.querySelector('[data-klapp="kalender-verbinden"]');if(!d.open)d.open=true;});await f.locator('[data-kalender-jetzt-holen]').click();await p.waitForTimeout(1500);},
  fertig:async titel=>{const r=(await W.akte()).find(x=>x.data.title===titel&&x.status==='offen');await f.locator(`[data-termin-erledigt="${r.id}"]`).first().click();await p.waitForTimeout(1200);return r.id;},
  aendern:async(id,data)=>{const r=(await W.akte()).find(x=>x.id===id);Object.assign(r.data,data);r.updatedAt=new Date(Date.now()+1000).toISOString();await f.evaluate(async r=>PBKalenderDaten.einlesen({records:[r],relations:[]}),r);await p.waitForTimeout(1500);}};
 try{await auf();await W.dort(dort);await p.evaluate(()=>0);
  
  await f.evaluate(()=>{const d=document.querySelector('[data-klapp="kalender-verbinden"]');d.open=true;});
  await f.selectOption('[data-kalender-anbieter-wahl]','geraet');await p.waitForTimeout(800);
  await f.locator('[data-kalender-karte] button.primary').first().click();await p.waitForTimeout(800);
  await f.evaluate(()=>{const d=document.querySelector('[data-klapp="kalender-verbinden"]');d.open=true;});
  await f.locator('[data-kalender-holen-schalter]').check();await p.waitForTimeout(1800);
  await tu(W);if(fe.length)ok(name+': keine Seitenfehler',false,fe);
 }catch(e){ok(name+': läuft durch',false,String(e));}
 await c.close();}
const tag=t=>new Date(um(t)).toLocaleDateString('sv-SE'),gleich=(a,b)=>JSON.stringify(a)===JSON.stringify([...b].sort());
const S=(tage,x={})=>tage.map(t=>T('1#'+um(t),'Müllprobe',t,x));
const F=[
 ['Einfacher Termin',[T('1','Zahnprobe',2)],async W=>{await W.fertig('Zahnprobe');const soll=[`Zahnprobe@${tag(2)} 10:00=erledigt`];await W.holen();const a=await W.liste();await W.neustart();await W.holen();const b=await W.liste();
  ok('Abgehaktes bleibt nach Holen und Neustart erledigt',gleich(a,soll)&&gleich(b,soll),[a,b]);const r=await W.rufe();ok('Abhaken ändert im Kalender nichts',r==='[]',r);}],
 ['Knopf Aktualisieren',[T('1','Zahnprobe',2)],async W=>{await W.dort([T('1','Zahnprobe',2),T('2','Kegelprobe',4)]);await W.f.locator('[data-mein-kalender] [data-aktualisieren], #mein-kalender [data-aktualisieren]').first().click();await W.p.waitForTimeout(1500);const a=await W.liste(),m=await W.f.evaluate(()=>document.querySelector('[data-pb-kal-meldung]')?.textContent||'');ok('Knopf „Aktualisieren“ am Kalender holt neue Termine und sagt es',a.length===2&&/neu/.test(m),[a,m]);}],
 ['Echte Änderung auf beiden Seiten',[T('1','Zahnprobe',2)],async W=>{const id=(await W.akte())[0].id;await W.dort([T('1','Zahnprobe dort',2)]);await W.aendern(id,{title:'Zahnprobe hier'});const r=await W.rufe();ok('Auf beiden Seiten geändert: der Kalender wird nicht ungefragt überschrieben',r==='[]',r);
  await W.neustart();await W.f.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await W.f.getByRole('button',{name:'Jetzt entscheiden'}).click({timeout:4000}).catch(()=>{});await W.p.waitForTimeout(700);ok('… und „Jetzt entscheiden“ in der Meldung öffnet die Frage',await W.frage()&&await W.f.evaluate(()=>/Alle: meine/.test(document.body.innerText)));}],
 ['Neue Kennung',[T('1','Zahnprobe',2)],async W=>{await W.fertig('Zahnprobe');await W.dort([T('99','Zahnprobe',2)]);await W.holen();await W.holen();await W.neustart();await W.holen();const a=await W.liste();ok('Abgehaktes bleibt erledigt, auch wenn der Kalender eine neue Kennung vergibt',gleich(a,[`Zahnprobe@${tag(2)} 10:00=erledigt`]),a);}],
 ['Verschoben',[T('1','Zahnprobe',2)],async W=>{await W.fertig('Zahnprobe');await W.dort([T('1','Zahnprobe',5)]);await W.holen();const a=await W.liste();ok('Abgehaktes bleibt erledigt, wenn der Termin im Kalender verschoben wird',a.length===1&&a[0].endsWith('=erledigt'),a);}],
 ['Serie',S([1,8,15,22]),async W=>{const vor=await W.liste();ok('Serie: jede Folge ist ein eigener Termin',gleich(vor,[1,8,15,22].map(t=>`Müllprobe@${tag(t)} 10:00=offen`)),vor);await W.fertig('Müllprobe');const soll=[1,8,15,22].map((t,i)=>`Müllprobe@${tag(t)} 10:00=${i?'offen':'erledigt'}`);await W.holen();await W.holen();await W.neustart();const a=await W.liste();ok('Serie: nur die abgehakte Folge ist erledigt, sie kommt nicht wieder',gleich(a,soll),a);
  await W.dort(S([1,8,15,22,29]));await W.holen();const b=await W.liste();ok('Serie: rückt das Fenster weiter, kommt nur die neue Folge dazu',gleich(b,[...soll,`Müllprobe@${tag(29)} 10:00=offen`]),b);}],
 ['Serie nach dem Update',[T('1','Müllprobe',1)],async W=>{await W.fertig('Müllprobe');await W.dort(S([1,8,15]));await W.holen();await W.neustart();const a=await W.liste();ok('Serie, die noch an der alten Kennung hängt: Abgehaktes bleibt erledigt, die übrigen Folgen kommen offen dazu',gleich(a,[1,8,15].map((t,i)=>`Müllprobe@${tag(t)} 10:00=${i?'offen':'erledigt'}`)),a);}],
 ['Folge ändern',S([1,8]),async W=>{const r=(await W.akte()).find(x=>x.data.dueAt===tag(8));await W.aendern(r.id,{title:'Müllprobe neu'});const x=JSON.parse(await W.rufe());ok('Serie: eine geänderte Folge geht mit ihrer eigenen Kennung hinaus',x.length===1&&x[0][1].id==='1#'+um(8)&&x[0][1].titel==='Müllprobe neu',x);}],
 ['Doppelt im Kalender',[T('1','Zahnprobe',2),T('2','Zahnprobe',2)],async W=>{await W.fertig('Zahnprobe');await W.holen();await W.neustart();const a=await W.liste();ok('Zweimal derselbe Termin im Kalender: abgehakt bleibt abgehakt',gleich(a,[`Zahnprobe@${tag(2)} 10:00=erledigt`]),a);}],
 ['Eigener Termin',[],async W=>{const j=new Date().toISOString();await W.f.evaluate(async r=>PBKalenderDaten.einlesen({records:[r],relations:[]}),{id:'TASK-0900',recordType:'task',status:'offen',createdAt:j,updatedAt:j,source:'Probe',notes:null,data:{title:'Eigene Probe',dueAt:tag(3),dueTime:'11:00',kalenderEintragen:true}});await W.p.waitForTimeout(1500);const da=await W.dortJetzt();await W.fertig('Eigene Probe');const weg=await W.dortJetzt();await W.holen();const a=await W.liste();ok('Eigener Termin: geht hinaus, abgehakt verschwindet er im Kalender und bleibt hier erledigt',da.length===1&&!weg.length&&gleich(a,[`Eigene Probe@${tag(3)} 11:00=erledigt`]),[da,weg,a]);}],
 ['Einmal geändert',[T('1','Zahnprobe',2)],async W=>{const id=(await W.akte())[0].id;await W.aendern(id,{title:'Zahnprobe neu'});await W.dort([T('1','Zahnprobe neu',2),T('2','Kegelprobe',4)]);await W.neustart();const a=await W.liste(),q=await W.frage();ok('Eigene Änderung steht im Kalender: keine falsche Rückfrage, andere Termine kommen herein',!q&&gleich(a,[`Zahnprobe neu@${tag(2)} 10:00=offen`,`Kegelprobe@${tag(4)} 10:00=offen`]),[q,a]);
  await W.holen();await W.rufe();await W.aendern(id,{dueTime:'15:30'});const r=JSON.parse(await W.rufe());ok('Nach einem Holen dazwischen geht auch die nächste Änderung hinaus',r.length===1&&r[0][1].beginn===um(2,15)+18e5,r);}],
 // OFFENER FUND (Quelle Familienakte 2.28.137, gemeldet 22.12.2026): nach dem Schreiben rückt nur standLokal nach, kalenderQuelle.stand nicht.
 // Die zweite Änderung ohne Holen dazwischen gilt darum als Konflikt und bleibt liegen. Behebt es die Quelle, wird diese Zeile ROT: dann umdrehen.
 ['Zweimal geändert',[T('1','Zahnprobe',2)],async W=>{const id=(await W.akte())[0].id;await W.aendern(id,{title:'Zahnprobe neu'});await W.rufe();await W.aendern(id,{dueTime:'15:30'});const r=JSON.parse(await W.rufe());await W.holen();const q=await W.frage();ok('OFFEN in der Quelle: zweite Änderung ohne Holen dazwischen bleibt liegen und fragt nach (behoben? dann diese Zeile umdrehen)',!r.length&&q,[r,q]);}],
];
const nur=process.env.NUR_FALL;for(const [n,d,t] of F)if(!nur||n===nur)await fall(n,d,t);
await b.close();s.close();console.log(`Kalender ↔ Gerätekalender: ${gruen} grün · ${rot} ROT`);process.exit(rot?1:0);
