// The overview must count the same files as Explorer and open its actual folders.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright-core';
const root=resolve('www'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.json':'application/json'};
const server=createServer(async(req,res)=>{const path=resolve(root,'.'+new URL(req.url,'http://local').pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root+sep))return res.writeHead(403).end();try{const bytes=await readFile(path);res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}).end(bytes);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,count=0;const ok=(name,value)=>{assert.ok(value,name);console.log('✓ '+name);count++;};
try{
  browser=await chromium.launch({executablePath:process.env.CB_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[],origin=`http://127.0.0.1:${server.address().port}/`;
  /* Die Video-Kamera steht bei wenig Platz im ☰-Menü (Klaus 01.01.2027): dann ist sie hier unsichtbar, und „Erklärvideo“ MUSS im Menü bereitstehen, sonst zählt sie als fehlender Knopf. */
  const KOPF=()=>{window.__kopfKnoepfe=was=>[...document.querySelectorAll(was)].filter(b=>!(b.id==='pbVideoKamera'&&!b.getClientRects().length&&(b.hidden||(b.classList.contains('pb-unten')&&document.getElementById('pbVideoMenue')?.hidden===false))));};await page.addInitScript(KOPF);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
  await page.goto(origin);await page.waitForFunction(()=>window.PBOverview&&window.PBWorkspace?.overview&&typeof db!=='undefined'&&db);
  await page.evaluate(async()=>{
    window.__overviewReads=0;
    const local=new Set(['a'.repeat(64)]);
    window.PBOriginals={stored:local,statusFor:hash=>local.has(hash)?'local':'missing',snapshot:()=>({ready:true,error:false}),notice(){},async resolve(){window.__overviewReads++;return null;}};
    const make=(letter,name,path,size,category,extra={})=>{const terms=tokens(name);return{hash:letter.repeat(64),name,path,size,category,type:name.endsWith('.png')?'image/png':'application/pdf',ext:name.split('.').pop(),date:Date.now(),vector:buildVector(terms),tf:termFreq(terms),nameTokens:terms,snippet:'',summary:'',tags:[],dupes:[],dirId:null,pruefung:{zeit:1,funde:[],angaben:[],hinweise:[],ungeprueft:false},...extra};};
    const records=[make('a','Invoice.pdf','Docs/2026/Invoice.pdf',1200,'Rechnung / Verträge',{dupes:[{path:'Other/Invoice.pdf',dirId:null}]}),make('b','Photo.png','Trips/Photo.png',2800,'Fotos'),make('c','Receipt.pdf','Docs/Receipt.pdf',800,'Rechnung / Verträge'),make('d','Mail index','Mail/index',500,'E-Mail',{mailIndex:true,mail:{from:'sender@example.invalid'},mailBody:'Only indexed, not a saved file'})];
    for(const record of records){await idbPut('catalog',record);CATALOG.push(record);HASHSET.add(record.hash);}rebuildIndex();refreshAll();
  });
  const overview=()=>page.evaluate(()=>PBWorkspace.overview());
  let data=await overview();
  ok('Overview uses Explorer unique files, excluding duplicate source locations and index-only mail',data.total.count===3&&data.total.knownBytes===4800);
  ok('Local original copies are separate from all recorded file sizes',data.originalsReady&&data.total.localCount===1&&data.total.localBytes===1200);
  ok('Folder summaries retain actual Explorer hierarchy and file totals',data.folders.some(folder=>folder.path==='dir:doc:Docs'&&folder.count===2&&folder.knownBytes===2000));
  await page.locator('.main-pages [data-tab="dash"]').click();
  await page.locator('.pb-overview-folders [data-overview-path="dir:doc:Docs"]').waitFor();
  ok('The generic welcome explanation is absent from the overview',await page.locator('#panel-dash [data-i18n="dashH"],#panel-dash [data-i18n="dashP"]').count()===0);
  ok('Overview is directly available in the main navigation',await page.locator('.main-pages [data-tab="dash"]').isVisible()&&await page.locator('#panel-dash').evaluate(panel=>panel.classList.contains('on')));
  ok('A wide mouse workspace has flat navigation and pinned actions',await page.evaluate(()=>matchMedia('(any-pointer:fine)').matches&&window.__kopfKnoepfe('.main-pages>.tab,.native-toolbar-quick>button').every(button=>{const height=button.getBoundingClientRect().height;return height>=32&&height<=34;})));
  ok('Existing catalog metadata size remains explicitly distinct from original file storage',(await page.locator('#kpiSize').locator('..').textContent()).includes('nur Steckbriefe, keine Originale'));
  ok('Storage summary names local copies and does not claim free disk space',(await page.locator('#pb-overview-local').textContent()).includes('1')&&(await page.locator('.pb-overview-help').textContent()).includes('keine Anzeige des freien'));
  await page.locator('.pb-overview-folders [data-overview-path="dir:doc:Docs"]').click();
  await page.waitForFunction(()=>PBWorkspace.explorerState().path==='dir:doc:Docs');
  ok('A folder row opens that exact folder in Explorer',await page.locator('#panel-explorer').evaluate(panel=>panel.classList.contains('on'))&&await page.locator('#explorerFiles .explorer-dir[data-path="dir:doc:Docs/2026"]').count()===1);
  await page.locator('.main-pages [data-tab="dash"]').click();
  await page.locator('#kpiCats').locator('..').click();
  await page.waitForFunction(()=>document.getElementById('panel-order').classList.contains('on'));
  ok('The existing category KPI links to the category view',await page.locator('.main-pages [data-tab="order"] .compact-caption').textContent()==='Kategorien');
  await page.evaluate(()=>refreshAll());
  await page.waitForFunction(()=>document.querySelectorAll('#groups button[data-overview-category]').length===2);
  ok('Refreshing an unchanged catalog preserves real category-folder links',await page.locator('#groups button[data-overview-category]').count()===2);
  const path='category:'+encodeURIComponent('Rechnung / Verträge');
  await page.locator('#groups [data-overview-path]').filter({hasText:'Rechnung / Verträge'}).click();
  // Klaus 15.11.2026 (Punkt 3): eine Kategorie öffnet sich als Kästchen „Rechnung / Verträge ×“ im Suchfeld über allen Dateien.
  await page.waitForFunction(()=>PBWorkspace.explorerState().chips.some(c=>c.feld==='gruppe'&&c.wert==='Rechnung / Verträge')) // Generalprüfung 16.11.2026: Kategorie-Kästchen heißt jetzt „gruppe“ (Zahl und Liste nach derselben Regel);
  ok('Category names containing slashes open as a filter chip with their real files',await page.locator('#explorerFiles .explorer-row').count()===2&&(await page.locator('#explorerChips .explorer-chip').first().textContent()).startsWith('Rechnung / Verträge'));
  ok('Category views do not offer the unrelated semantic-topic removal action',await page.locator('#explorerFiles [data-topic-not]').count()===0);
  await page.locator('.main-pages [data-tab="dupes"]').click();
  ok('Duplicates remain directly reachable from their original primary button',await page.locator('#panel-dupes').evaluate(panel=>panel.classList.contains('on'))&&await page.locator('.main-pages [data-tab="dupes"]').count()===1);
  await page.locator('.main-pages [data-tab="dash"]').click();
  await page.evaluate(()=>{CATALOG.find(record=>record.hash==='c'.repeat(64)).size=null;refreshAll();});
  data=await overview();
  ok('Unknown file sizes stay unknown rather than being fabricated as occupied bytes',data.total.knownBytes===4000&&data.total.unknownSizes===1);
  await page.evaluate(()=>{PBOriginals.snapshot=()=>({ready:false,error:true});window.dispatchEvent(new Event('pb-originals-change'));});
  await page.waitForFunction(()=>document.getElementById('pb-overview-local').textContent.includes('Nicht verfügbar'));
  ok('A failed native availability lookup is not presented as zero stored originals',(await page.locator('#pb-overview-local').textContent()).includes('Nicht verfügbar'));
  ok('Counting and navigating never reads or restores original bytes',await page.evaluate(()=>window.__overviewReads===0));
  await page.setViewportSize({width:320,height:720});await page.evaluate(()=>document.documentElement.style.fontSize='24px');
  for(const pageName of ['dash','order']){const button=page.locator(`.main-pages [data-tab="${pageName}"]`);await button.scrollIntoViewIfNeeded();await button.click();}
  ok('Phone layout keeps all seven primary destinations in one scrollable row',await page.evaluate(()=>{const bar=document.querySelector('.main-pages'),buttons=[...bar.querySelectorAll('.tab')],rects=buttons.map(button=>button.getBoundingClientRect());return buttons.length===7&&Math.max(...rects.map(rect=>rect.top))-Math.min(...rects.map(rect=>rect.top))<2&&bar.scrollWidth>bar.clientWidth&&document.documentElement.scrollWidth<=innerWidth+1;}));
  ok('Phone category cards stay inside the active panel at large font size',await page.evaluate(()=>{const panel=document.getElementById('panel-order');return panel.scrollWidth<=panel.clientWidth+1;}));
  ok('The original Settings tab stays directly available outside the scrolling destinations',await page.locator('.native-toolbar-quick [data-tab="settings"]').count()===1&&await page.locator('.native-menu-views .tab').count()===0&&await page.locator('[data-tab="settings"]').count()===1);
  await page.evaluate(()=>document.querySelector('.main-pages').scrollLeft=0);
  ok('Pinned quick actions remain fully visible to the right with large text on a phone',await page.evaluate(()=>document.querySelector('.main-pages').getBoundingClientRect().right<=document.querySelector('.native-toolbar-quick').getBoundingClientRect().left&&window.__kopfKnoepfe('.native-toolbar-quick>button').every(button=>{const rect=button.getBoundingClientRect(),target=matchMedia('(any-pointer:fine)').matches?32:44;return rect.width>=target&&rect.height>=target&&rect.left>=0&&rect.right<=innerWidth;})));
  await page.locator('.native-toolbar-quick [data-tab="settings"]').click();
  ok('The pinned gear opens the existing Settings panel',await page.locator('#panel-settings').evaluate(panel=>panel.classList.contains('on'))&&await page.locator('.native-toolbar-quick [data-tab="settings"]>svg[data-icon-key="settings"]').count()===1);
  await page.setViewportSize({width:1280,height:900});await page.evaluate(()=>document.documentElement.style.fontSize='20px');
  await page.locator('.main-pages [data-tab="dash"]').click();
  await page.setViewportSize({width:320,height:720});await page.evaluate(()=>document.documentElement.style.fontSize='24px');
  await page.waitForFunction(()=>{const bar=document.querySelector('.main-pages').getBoundingClientRect(),active=document.querySelector('.main-pages .tab.on').getBoundingClientRect();return active.left>=bar.left-1&&active.right<=bar.right+1;});
  ok('Changing font size keeps the active destination fully visible without another click',await page.evaluate(()=>{const bar=document.querySelector('.main-pages').getBoundingClientRect(),active=document.querySelector('.main-pages .tab.on').getBoundingClientRect();return active.left>=bar.left-1&&active.right<=bar.right+1;}));
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.evaluate(()=>{document.querySelector('.main-pages').scrollLeft=0;refreshAll();});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  ok('Background refresh does not undo manual navigation-strip scrolling',await page.evaluate(()=>document.querySelector('.main-pages').scrollLeft===0));
  const touch=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true}),touchPage=await touch.newPage();await touchPage.addInitScript(KOPF);
  try{
    await touchPage.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
    await touchPage.goto(origin);await touchPage.waitForSelector('.native-toolbar-quick [data-tab="settings"]',{state:'attached'});
    ok('A wide touch-only device retains large navigation and quick actions',await touchPage.evaluate(()=>!matchMedia('(any-pointer:fine)').matches&&window.__kopfKnoepfe('.main-pages>.tab,.native-toolbar-quick>button').every(button=>{const rect=button.getBoundingClientRect();return rect.width>=44&&rect.height>=44;})));
  }finally{await touch.close();}
  await page.setViewportSize({width:1280,height:1600});
  ok('Portrait mouse windows retain flat navigation',await page.evaluate(()=>!matchMedia('(orientation:landscape)').matches&&matchMedia('(any-pointer:fine)').matches&&window.__kopfKnoepfe('.main-pages>.tab,.native-toolbar-quick>button').every(button=>{const rect=button.getBoundingClientRect();return rect.height>=32&&rect.height<=34;})));
  ok('Overview and category navigation raise no runtime errors',errors.length===0);
  console.log(`${count} overview and category checks passed (real Explorer model, synthetic catalog, no original-byte reads).`);
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
