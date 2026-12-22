// Gegenprobe zu test-mikrofon-stopp.mjs: greift nur in das ausgelieferte Skript der Probe ein (keine Datei wird geändert).
// Aufruf: node tools/native/gegenprobe-mikrofon-stopp.mjs (CB_CHROMIUM; www/ gebaut; NUR_FALL=…)
import {execFile} from 'node:child_process';
import {FAELLE} from './mikrofon-stopp-faelle.mjs';
let gefangen=0,durch=0;
for(const [i,f] of FAELLE.entries()){
  if(process.env.NUR_FALL&&!f.name.includes(process.env.NUR_FALL))continue;
  const aus=await new Promise(r=>execFile(process.execPath,['tools/native/test-mikrofon-stopp.mjs'],{env:{...process.env,SABOTAGE:String(i)},timeout:180000},(e,o,x)=>r(String(o)+String(x))));
  if(aus.split('\n').some(z=>z.startsWith('ROT ')&&z.includes(f.zeile))){gefangen++;console.log('GEFANGEN       '+f.name);}else{durch++;console.log('DURCHGERUTSCHT '+f.name+'\n'+aus.slice(0,1500));}
}
console.log(`Gegenprobe Mikrofon-Stopp: ${gefangen} gefangen · ${durch} durchgerutscht`);process.exit(durch?1:0);
