// Deliberate defects in disposable generated copies; each must trip its behavioral assertion.
import {cp,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const cases=[
 ['request-before-commit','native-pro-verbund.js','store.put(result);',"store.put(result).addEventListener('success',()=>resolve(result));",'Receipt transaction abort leaves an imported original unacknowledged'],
 ['mark-before-import','native-pro-verbund.js',"const accepted=await signBatch([{file,path:m.name,dirId:null,...(vorgelesen?{vorgelesen}:{})}],{durable:true,sammlung});","await api.tresorUebergabe({aktion:'quittieren',vaultId:z.kennung,entryId:item.entryId,sha256:m.sha256});const accepted=await signBatch([{file,path:m.name,dirId:null,...(vorgelesen?{vorgelesen}:{})}],{durable:true,sammlung});",'Canonical input uses the normal catalog and only then acknowledges'],
 ['memory-instead-of-disk','native-originals.js','const file=await readOriginal({hash},true);','const file=await readOriginal({hash},false);','A corrupt stored original never gets a receiver mark'],
 ['delivery-is-not-acceptance','native-pro-verbund.js',"stand:old.stand==='im-eingang'?'im-eingang':'weitergegeben'","stand:'im-eingang'",'Transport delivery is still awaiting the real target mark'],
 ['backup-missing-receipts','native-vault.js',"saved, proUebergaben });\n    return huelle","saved, proUebergaben: [] });\n    return huelle",'Encrypted catalog snapshot also contains the stable transfer receipts'],
 ['mail-not-into-vault','native-pro-verbund.js',"const result=await send(new File([bytes],name,{type:'message/rfc822'}),rec?.hash||null,'familienakte',still?{einmal:true,vorher:meta.pruefen}:{});","const result=await teilen();",'Open Pro vault: the raw .eml with its PDF attachment goes to Familienakte through the canonical handover'],
 ['viewer-sends-text','native-pro-verbund.js',"if(target==='familienakte'){const eml=await mailEml(entry.recordHash);if(eml)file=eml;}","",'File viewer: "To Pro app" sends a catalogued mail to Familienakte as the raw .eml, not as .txt'],
 ['locked-vault-shares-silently','native-pro-verbund.js',"if(z?.gewaehlt&&z.uebergaben&&z.erreichbar!==false){","if(false){",'Locked Pro vault asks first'],
 // Generalprüfung 16.11.2026
 ['unreachable-vault-shares-silently','native-pro-verbund.js',"}else if(z?.gewaehlt&&z.uebergaben&&z.erreichbar===false){","}else if(false){",'Vault chosen but its folder cannot be reached'],
 ['companion-row-in-outbox','native-pro-verbund.js',"if(eigen.has(r))continue;","",'The outbox list no longer shows the technical companion file'],
 ['again-forgets-companion','native-pro-verbund.js',"async()=>{for(const x of fehlt)await deliver(x);}","()=>deliver(r)",'"Erneut weitergeben" at the mail still works and passes on both'],
 ['companion-not-sent','native-pro-verbund.js',"let begleit='keine';try{begleit=await begleitung(result,rec,meta,bytes);}catch{begleit='nein';}","let begleit='keine';",'After the mail its pre-sorting follows as a second handover'],
 ['companion-without-relation','native-pro-verbund.js',"{type:'application/json'}),null,'familienakte',{bezug:m.id});","{type:'application/json'}),null,'familienakte',{});",'After the mail its pre-sorting follows as a second handover'],
 ['companion-failure-hidden','native-pro-verbund.js',"catch{begleit='nein';}","catch{begleit='ja';}",'If only the companion fails the mail still counts as handed over'],
 ['companion-without-classification','native-pro-verbund.js',"if(!(e.lebensbereich||e.dokumentart||e.hinweis))return'keine';","",'A mail without any classification gets no companion file'],
 ['list-sends-unchecked','native-pro-verbund.js',"if(wahl.vorher&&!(await wahl.vorher()))return{ungeprueft:true};","",'List mode: a mail whose attachments are not checked is not handed over'],
 ['list-sends-twice','native-pro-verbund.js',"if(alt?.entryId&&alt.stand!=='offen')return{...alt,schon:true};","",'List mode never sends twice'],
 ['list-asks-per-mail','native-pro-verbund.js',"if(still)return{ergebnis:'fehler',grund:'gesperrt'};","",'List mode with a locked vault sends nothing and asks nothing per mail'],
 ['receipt-restoration-overwrites','native-pro-verbund.js',"if(db!==database||old&&(JSON.stringify(old.vertrag)!==JSON.stringify(r.vertrag)||old.vaultId!==r.vaultId))throw Error(t(23));\n   if(!old)store.add(r);","if(db!==database)throw Error(t(23));store.put(r);",'Conflicting restoration never overwrites existing receipt metadata']
];
function run(root){return spawnSync(process.execPath,['tools/native/test-pro-verbund.mjs'],{env:{...process.env,PB_PRO_TEST_ROOT:root},encoding:'utf8',timeout:120000,maxBuffer:2*1024*1024});}
const baseline=run(resolve('www'));if(baseline.status!==0)throw Error('Baseline failed:\n'+baseline.stdout+baseline.stderr);console.log('PASS unchanged baseline');
for(const [name,file,old,replacement,marker] of cases){
 const scratch=await mkdtemp(join(tmpdir(),'pb-pro-counter-'));
 try{
  await cp(resolve('www'),scratch,{recursive:true});const path=join(scratch,file),source=await readFile(path,'utf8');
  if(source.split(old).length!==2)throw Error('Ambiguous mutation: '+name);await writeFile(path,source.replace(old,replacement));
  const result=run(scratch),output=result.stdout+result.stderr;
  if(result.status===0||!output.includes('AssertionError')||!output.includes(marker))throw Error('Fault not caught for intended reason: '+name+'\n'+output);
  console.log('CAUGHT '+name+': '+marker);
 }finally{await rm(scratch,{recursive:true,force:true});}
}
console.log(`${cases.length} behavioral faults caught; production files unchanged.`);
