// „Direkt mit Claude“ in der App-Fassung (www/, Capacitor nachgestellt): ✦-Knopf und Fenster in der Pro-Oberfläche, Handy und Tablet,
// Internetschalter der App, „auf diesem Gerät merken“. Anthropic wird nachgestellt; erfundene Dateien, erfundener Schlüssel.
// Was hinausgeht (Maske, Prüfliste, Gesundheit, EU-Schalter, Karten), misst tools/e2e-claude.mjs an der Web-Fassung.
// BILDER=<Ordner> legt Bilder der Pro-Oberfläche ab (docs/design/direkt-mit-claude/).
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
const root=resolve('www'),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}try{const bytes=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(bytes);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,count=0;const ok=(name,value,info='')=>{assert.ok(value,name+(info?' – '+info:''));console.log('✓ '+name);count++;};
const SCHLUESSEL=`sk-ant-api03-${'Probe_'.repeat(14)}`; // erfunden, hat nur die Form
const DATEIEN=[
  ['Abschlag_November.txt','Stadtwerke Beispielstadt GmbH\nHafenstraße 4, 12345 Beispielstadt\n\nHerrn Max Mustermann\nLindenweg 3\n12345 Beispielstadt\n\nRechnung Nr. 4711 – Abschlag Strom November\n\nSehr geehrter Herr Mustermann,\nfür November berechnen wir einen Abschlag von 84,00 EUR. Bitte überweisen Sie den Betrag bis zum 15.11.2026.\n\nMit freundlichen Grüßen\nStadtwerke Beispielstadt GmbH'],
  ['Mietvertrag_Lindenweg.txt','Wohnungsbau Beispielstadt eG\nMarktplatz 1, 12345 Beispielstadt\n\nMietvertrag über Wohnraum\n\nZwischen der Wohnungsbau Beispielstadt eG (Vermieterin) und Herrn Max Mustermann (Mieter) wird folgender Mietvertrag geschlossen. Die Miete beträgt 640,00 EUR monatlich.'],
];
const strom=msg=>{const ev=(type,daten)=>`event: ${type}\ndata: ${JSON.stringify({type,...daten})}\n\n`;let aus=ev('message_start',{message:{...msg,content:[],stop_reason:null,usage:{...msg.usage,output_tokens:0}}});
  msg.content.forEach((b,i)=>{aus+=b.type==='text'?ev('content_block_start',{index:i,content_block:{type:'text',text:''}})+ev('content_block_delta',{index:i,delta:{type:'text_delta',text:b.text}}):ev('content_block_start',{index:i,content_block:{type:'tool_use',id:b.id,name:b.name,input:{}}})+ev('content_block_delta',{index:i,delta:{type:'input_json_delta',partial_json:JSON.stringify(b.input)}});aus+=ev('content_block_stop',{index:i});});
  return aus+ev('message_delta',{delta:{stop_reason:msg.stop_reason,stop_sequence:null},usage:{output_tokens:msg.usage.output_tokens}})+ev('message_stop',{});};
let nr=0;const antwort=content=>({id:`msg_${++nr}`,type:'message',role:'assistant',model:'claude-opus-5-5',content,stop_reason:content.some(c=>c.type==='tool_use')?'tool_use':'end_turn',stop_sequence:null,usage:{input_tokens:2000,output_tokens:150,cache_creation_input_tokens:0,cache_read_input_tokens:0}});
const text=t=>({type:'text',text:t}),ruf=(name,input)=>({type:'tool_use',id:`toolu_${++nr}`,name,input});
const letztes=body=>{const m=body.messages[body.messages.length-1];return Array.isArray(m.content)?m.content.map(c=>typeof c.content==='string'?c.content:Array.isArray(c.content)?c.content.map(x=>x.text||'').join('\n'):c.text||'').join('\n'):String(m.content);};
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const BILDER=process.env.BILDER;
  for(const [name,viewport] of [['handy',{width:390,height:844}],['tablet',{width:1280,height:800}]]){
    const context=await browser.newContext({viewport,permissions:['clipboard-read','clipboard-write'],...(BILDER?{deviceScaleFactor:2}:{})});
    const page=await context.newPage(),url=`http://127.0.0.1:${server.address().port}/`,errors=[];page.on('pageerror',e=>errors.push(e.message));
    const anfragen=[];let drehbuch=()=>antwort([text('ohne Drehbuch')]);
    await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2'))return r.fulfill({status:404,body:''});return u.startsWith(url)?r.continue():r.abort();});
    await page.route('https://api.anthropic.com/**',async route=>{const req=route.request(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, OPTIONS'};
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});const body=JSON.parse(req.postData()||'{}');anfragen.push(body);
      return route.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:strom(drehbuch(body))});});
    await page.addInitScript(()=>{
      localStorage.setItem('cb_ai_euonly','0'); // der EU-Schalter ist in e2e-claude gemessen; hier ist er aus
      window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{
        ProSpeech:{async listen(){return{text:'Was zahle ich den Stadtwerken',cancelled:false};}},
        ProLinks:{async open({url}){window.__offen=url;return{ok:true};}},
        ProNetwork:{async getState(){return{offline:localStorage.getItem('fixture-offline')==='true'};},async setOffline({offline}){localStorage.setItem('fixture-offline',String(offline));return{offline};}},
      }};
    });
    const bild=async(n,ganz=true)=>{if(!BILDER)return;await page.waitForTimeout(350);await(ganz?page:page.locator('[data-pb-claude]')).screenshot({path:`${BILDER}/pro-${name}-${n}.png`});};
    await page.goto(url);
    await page.waitForFunction(()=>window.PBClaude&&window.PBWorkspace&&typeof db!=='undefined'&&db&&window.PBNetwork&&window.PBNetwork.ready);
    await page.evaluate(async dateien=>{await signBatch(dateien.map(([n,t])=>({file:new File([t],n,{type:'text/plain'}),path:'Eingang/'+n,dirId:null})));},DATEIEN);
    await page.waitForFunction(()=>CATALOG.length>=2,null,{timeout:20000});
    await page.waitForTimeout(600);
    const knopf=page.locator('[data-pb-claude-knopf]'),fenster=page.locator('[data-pb-claude]');
    ok(name+': der ✦-Knopf steht in der Pro-Oberfläche, ganz im Bild',await knopf.isVisible()&&await knopf.evaluate(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>=36&&r.width<=48;}));
    ok(name+': der Knopf liegt oben (nichts verdeckt ihn)',await knopf.evaluate(b=>{const r=b.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e===b||b.contains(e);}));
    ok(name+': die Seite läuft nicht quer',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await bild('1-knopf');
    await knopf.click();
    await fenster.locator('[data-pb-ki-wege]').waitFor();
    ok(name+': das Fenster „Mit KI arbeiten“ zeigt beide Wege, der Umschalter passt in eine Zeile',await fenster.locator('[data-pb-ki-wege]').evaluate(w=>{const k=[...w.querySelectorAll('button')];return k.length===2&&Math.abs(k[0].getBoundingClientRect().top-k[1].getBoundingClientRect().top)<2&&w.getBoundingClientRect().right<=innerWidth;}));
    // In der App setzt native-speech.js das Mikrofon von selbst ans Eingabefeld; der diktierte Text landet im Auftrag.
    await page.waitForFunction(()=>document.querySelector('[data-pb-claude] .pb-dictate-wrap [data-pb-ki-auftrag]'),null,{timeout:5000}).catch(()=>{});
    const mikro=fenster.locator('.pb-dictate-wrap:has([data-pb-ki-auftrag]) .pb-dictate');
    ok(name+': am Eingabefeld sitzt das Mikrofon der App',await mikro.count()===1&&await mikro.isVisible());
    await mikro.click();
    await page.waitForFunction(()=>document.querySelector('[data-pb-ki-auftrag]')?.value.includes('Stadtwerken'),null,{timeout:5000}).catch(()=>{});
    ok(name+': der diktierte Text steht im Eingabefeld',/Was zahle ich den Stadtwerken/.test(await fenster.locator('[data-pb-ki-auftrag]').inputValue()));
    await fenster.locator('[data-pb-ki="claude"]').click();
    await page.waitForFunction(()=>window.__offen||document.querySelector('[data-pb-ki-status]'),null,{timeout:10000});
    await page.waitForFunction(()=>!window.PBClaude.zustand().laeuft);
    ok(name+': „Claude“ im Kopierweg öffnet die Seite über die App (ProLinks), nichts geht an Anthropic',await page.evaluate(()=>window.__offen==='https://claude.ai/new')&&anfragen.length===0,await page.evaluate(()=>String(window.__offen)+' '+(document.querySelector('[data-pb-ki-status]')?.textContent||'')));
    await bild('2a-kopieren');
    await fenster.locator('[data-pb-claude-stufe="klein"]').click();
    // Das Mikrofon setzt die App einen Bildaufbau später ans neu gezeichnete Feld: darauf warten, dann messen.
    await page.waitForFunction(()=>document.querySelector('[data-pb-claude] .pb-dictate-wrap [data-pb-ki-auftrag]'),null,{timeout:5000}).catch(()=>{});
    ok(name+': klein bleibt das Eingabefeld mit Mikrofon',await fenster.locator('[data-pb-ki-auftrag]').count()===1&&await fenster.locator('.pb-dictate').count()===1&&await fenster.evaluate(f=>f.getBoundingClientRect().height<230));
    await bild('2b-kopieren-klein');
    await fenster.locator('[data-pb-claude-stufe="normal"]').click();
    await fenster.locator('[data-pb-ki-weg="direkt"]').click();
    await fenster.locator('[data-pb-claude-schluessel]').waitFor();
    ok(name+': in der App gibt es den Haken „auf diesem Gerät merken“, ab Werk aus',await fenster.locator('[data-pb-claude-merken]').count()===1&&!(await fenster.locator('[data-pb-claude-merken]').isChecked()));
    ok(name+': das Fenster passt auf den Bildschirm',await fenster.evaluate(f=>{const r=f.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1;}));
    await bild('2-schluessel');
    await fenster.locator('[data-pb-claude-schluessel]').fill(SCHLUESSEL);await fenster.locator('[data-pb-claude-schluessel-ja]').click();
    await fenster.locator('[data-pb-claude-frage]').waitFor();
    ok(name+': ohne den Haken wird der Schlüssel nicht abgelegt',await page.evaluate(()=>!Object.keys(localStorage).some(k=>String(localStorage.getItem(k)).includes('sk-ant'))));
    // Internetschalter der App: aus → nichts geht hinaus.
    const ausGeschaltet=await page.evaluate(async()=>{try{await window.PBNetwork.setOffline(true);}catch{}return window.PBNetwork.offline;});
    if(ausGeschaltet){
      await fenster.locator('[data-pb-claude-frage]').fill('Was zahle ich den Stadtwerken?');await fenster.locator('[data-pb-claude-senden]').click();
      await page.waitForFunction(()=>!window.PBClaude.zustand().laeuft&&document.querySelector('[data-pb-claude-beitrag="meldung"]'),null,{timeout:15000});
      ok(name+': mit dem Internetschalter der App auf „aus“ geht nichts an Anthropic',anfragen.length===0&&/Internet/.test((await fenster.locator('[data-pb-claude-beitrag="meldung"]').allTextContents()).join(' ')));
      await page.evaluate(()=>window.PBNetwork.setOffline(false));
      await page.waitForFunction(()=>!window.PBNetwork.offline,null,{timeout:5000});
    } else ok(name+': Selbst-Riegel – der Schalter der Probe ließ sich nicht umlegen',false);
    let n=0;const gesehen=[];
    drehbuch=body=>{const e=letztes(body);gesehen.push(e);n++;
      if(n===1)return antwort([ruf('suchen',{frage:'Stadtwerke Abschlag'})]);
      if(n===2)return antwort([ruf('unterlage_lesen',{kennung:(e.match(/U\d+/)||['U1'])[0]})]);
      if(n===3)return antwort([ruf('mail_vorschlagen',{an:'',betreff:'Abschlag November',text:'Guten Tag,\n\nden Abschlag von 84,00 EUR überweise ich bis zum 15.11.2026.\n\nMit freundlichen Grüßen',kennung:''})]);
      return antwort([text('Laut Abschlag_November sind 84,00 EUR bis zum 15.11.2026 fällig. Ich habe eine kurze Mail an die Stadtwerke vorgeschlagen.')]);};
    await fenster.locator('[data-pb-claude-frage]').fill('Was zahle ich, Max Mustermann, den Stadtwerken? Schreib ihnen kurz.');await fenster.locator('[data-pb-claude-senden]').click();
    await page.waitForFunction(()=>!window.PBClaude.zustand().laeuft&&document.querySelector('[data-pb-claude-vorschlag]'),null,{timeout:20000});
    ok(name+': der Auftrag läuft in der App-Fassung durch (suchen, lesen, Karte, Antwort)',anfragen.length===4&&/84,00/.test(gesehen[2])&&!/Mustermann|Lindenweg/.test(JSON.stringify(anfragen))&&await fenster.locator('[data-pb-claude-beitrag="claude"]').count()===1,String(anfragen.length));
    ok(name+': das Fenster bleibt im Bild und läuft nicht quer',await fenster.evaluate(f=>{const r=f.getBoundingClientRect();return r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&f.scrollWidth<=f.clientWidth+1;}));
    await bild('3-antwort');await bild('3-antwort-fenster',false);
    await fenster.locator('[data-pb-claude-stufe="klein"]').click();await bild('4-klein');
    await fenster.locator('[data-pb-claude-stufe="voll"]').click();
    ok(name+': Vollbild füllt die Breite',await fenster.evaluate(f=>Math.abs(f.getBoundingClientRect().width-innerWidth)<2));
    await bild('5-vollbild');
    await fenster.locator('[data-pb-claude-stufe="normal"]').click();
    // Mit Haken: in der App liegt der Schlüssel im Speicher der App.
    await fenster.locator('[data-pb-claude-schluessel-aendern]').click();
    await fenster.locator('[data-pb-claude-merken]').check();await fenster.locator('[data-pb-claude-schluessel]').fill(SCHLUESSEL);await fenster.locator('[data-pb-claude-schluessel-ja]').click();
    await fenster.locator('[data-pb-claude-frage]').waitFor();
    ok(name+': mit dem Haken merkt die App den Schlüssel, „entfernen“ nimmt ihn wieder weg',await page.evaluate(()=>localStorage.getItem('pb_claude_schluessel_v1')!==null)&&await(async()=>{await fenster.locator('[data-pb-claude-schluessel-weg]').click();return page.evaluate(()=>localStorage.getItem('pb_claude_schluessel_v1')===null);})());
    await fenster.locator('[data-pb-claude-zu]').click();
    // Einstellungen: der Kasten steht im Thema „KI-Schlüssel“.
    await page.evaluate(()=>window.PBWorkspace?.navigate?.('settings')||document.querySelector('[data-tab="settings"]')?.click());
    await page.waitForTimeout(300);
    ok(name+': der Kasten in den Einstellungen gehört zum Thema „KI-Schlüssel“',await page.evaluate(()=>{const k=document.getElementById('pbClaudeBox');return !!k&&(!k.dataset.pbThema||k.dataset.pbThema==='ki');}),await page.evaluate(()=>document.getElementById('pbClaudeBox')?.dataset.pbThema||'ohne'));
    ok(name+': keine Fehler in der Seite',errors.length===0,errors.slice(0,3).join(' | '));
    await context.close();
  }
  console.log(`${count} Prüfungen „Direkt mit Claude“ in der App-Fassung bestanden (Capacitor und Anthropic nachgestellt).`);
} finally { await browser?.close(); await new Promise(r=>server.close(r)); }
