'use strict';
// V21.27.3 · DV4 2.3.4.1 (p. 15) «Points or Side Out».
const test=require('node:test'),assert=require('node:assert/strict');
const engine=()=>import('../../src/features/scouting/engine/point-effects.mjs');
const api=require('../../215-vc2023-professional-scouting-workspace.js');
const contact=(team,skill,evaluation,number)=>({team,skill,evaluation,playerNumberSnapshot:number,code:`${team==='opponent'?'a':'*'}${number}${skill}${evaluation}`});
const rally=(winner,actions)=>({id:1,servingBefore:'ours',rotationBefore:1,opponentRotationBefore:1,scoreBefore:{us:0,opponent:0},scoreAfter:winner==='ours'?{us:1,opponent:0}:{us:0,opponent:1},winner,actions});
const match=r=>({id:1,currentSet:1,servingTeam:'ours',sets:[{number:1,rallies:[r]}]});
const results=(report)=>report.issues.filter(x=>x.kind==='result');

test('defaults reproduce the handbook window: losing and winning symbols per skill',async()=>{
 const {pointEffectsDefaults,effectSymbols}=await engine(),d=pointEffectsDefaults();
 const lose={S:'=',R:'=/',A:'=/',B:'=',D:'=',E:'=',F:'='},win={S:'#',R:'',A:'#',B:'#',D:'',E:'',F:''};
 for(const s of Object.keys(lose)){assert.equal(effectSymbols(d,s,'lose'),lose[s],s);assert.equal(effectSymbols(d,s,'win'),win[s],s);}
});
test('terminal side credits the contact team or the opponent and ignores rally-continuing grades',async()=>{
 const {pointEffectsDefaults,terminalSide}=await engine(),d=pointEffectsDefaults();
 assert.equal(terminalSide(d,contact('ours','S','#',5)),'ours');
 assert.equal(terminalSide(d,contact('opponent','R','/',7)),'ours');
 assert.equal(terminalSide(d,contact('ours','B','/',3)),null);
 assert.equal(terminalSide(d,contact('opponent','D','=',2)),'ours');
 assert.equal(terminalSide(d,contact('ours','A','+',9)),null);
 assert.equal(terminalSide(d,{team:'x',skill:'S',evaluation:'#'}),null);
 assert.equal(terminalSide(null,contact('ours','A','#',9)),'ours');
});
test('typed columns are validated and never mutate the source table',async()=>{
 const {pointEffectsDefaults,withEffectSymbols,validatePointEffects,effectSymbols}=await engine(),d=pointEffectsDefaults(),before=JSON.stringify(d);
 const next=withEffectSymbols(d,'B',' = / ','#');assert.equal(effectSymbols(next,'B','lose'),'=/');assert.equal(JSON.stringify(d),before);
 for(const [l,w] of [['=x','#'],['==','#'],['=','=#'],['=','#'],['','']])if(l==='='&&w==='#')assert.ok(withEffectSymbols(d,'S',l,w));else if(l===''&&w==='')assert.ok(withEffectSymbols(d,'R',l,w));else assert.equal(withEffectSymbols(d,'S',l,w),null);
 assert.equal(withEffectSymbols(d,'X','=','#'),null);
 assert.deepEqual(validatePointEffects(undefined),pointEffectsDefaults());
 for(const bad of [null,[],{},{...d,S:{...d.S,'#':'point'}},{...d,R:null}])assert.equal(validatePointEffects(bad),null);
});
test('settings keep the table, read older profiles as defaults and reject a damaged table',async()=>{
 const {settingsDefaults,validateSettings}=await import('../../src/features/scouting/engine/scouting-settings.mjs'),{pointEffectsDefaults}=await engine();
 const old=settingsDefaults();delete old.pointEffects;assert.deepEqual(validateSettings(old).pointEffects,pointEffectsDefaults());
 const p=settingsDefaults();p.pointEffects.B['/']='lose';assert.equal(validateSettings(p).pointEffects.B['/'],'lose');
 const bad=settingsDefaults();bad.pointEffects.A['#']='yes';assert.equal(validateSettings(bad),null);
});
test('VER uses the saved table for the point check; without rules the built-in check is unchanged',async()=>{
 const {verificationRules}=await import('../../src/features/scouting/engine/rally-verification.mjs'),{pointEffectsDefaults}=await engine();
 // Reception overpass R/ loses the point in the handbook table.
 const r=rally('ours',[contact('opponent','S','+',4),contact('ours','R','/',7)]);
 assert.equal(results(api.rallyAudit(match(r))).length,0);
 assert.equal(results(api.rallyAudit(match(r),'partial',verificationRules(null))).length,1);
 const custom=pointEffectsDefaults();custom.R['/']=null;
 assert.equal(results(api.rallyAudit(match(r),'partial',verificationRules(null,custom))).length,0);
 const ok=rally('opponent',[contact('opponent','S','+',4),contact('ours','R','/',7)]);
 assert.equal(results(api.rallyAudit(match(ok),'partial',verificationRules(null))).length,0);
});
test('Códigos Pro+ shows the table as two columns, rejects bad symbols and saves locally',async()=>{
 const {launch}=require('../e2e/chromium.cjs'),path=require('node:path'),fs=require('node:fs');
 const modules=new Map();function url(file){if(modules.has(file))return modules.get(file);const source=fs.readFileSync(file,'utf8').replace(/(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,(_,a,spec,z)=>a+url(path.resolve(path.dirname(file),spec))+z);const result='data:text/javascript;base64,'+Buffer.from(source).toString('base64');modules.set(file,result);return result;}
 const entry=url(path.resolve(__dirname,'../../src/features/scouting/workspace/pro-console.mjs'));let b;
 try{
  b=await launch();
  await b.evaluate(`(async()=>{document.body.innerHTML='<div id="v112-video-drawer"><div class="v800-video-actions"></div><input id="v113-video-code"></div>';const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});window.fixtureMatch={id:1};window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>fixtureMatch,getTeamId:()=> 'A'};const mod=await import(${JSON.stringify(entry)});mod.installProConsole(window);document.getElementById('vc217-video-codes').click();return true;})()`);
  const cell=(s,v)=>`document.getElementById('vc21273-effect-${s}-${v}')`;
  assert.deepEqual(await b.evaluate(`[${cell('R','lose')}.value,${cell('R','win')}.value,${cell('B','lose')}.value,${cell('A','win')}.value]`),['=/','','=','#']);
  await b.evaluate(`{const i=${cell('B','lose')};i.value='=#';i.dispatchEvent(new Event('input'));document.getElementById('vc2175-save').click();}true`);
  assert.equal(await b.evaluate(`${cell('B','lose')}.getAttribute('aria-invalid')`),'true');
  assert.match(await b.evaluate(`document.getElementById('vc2175-settings-status').textContent`),/efectos de los puntos/);
  assert.equal(await b.evaluate(`localStorage.getItem('vc2175.scouting-settings.A')`),null);
  await b.evaluate(`{const i=${cell('B','lose')};i.value='=/';i.dispatchEvent(new Event('input'));document.getElementById('vc2175-save').click();}true`);
  assert.equal(await b.evaluate(`JSON.parse(localStorage.getItem('vc2175.scouting-settings.A')).pointEffects.B['/']`),'lose');
  await b.evaluate(`document.getElementById('vc217-code-dialog').close();document.getElementById('vc217-video-codes').click();true`);
  assert.equal(await b.evaluate(`${cell('B','lose')}.value`),'=/');
  if(process.env.VC_EFFECTS_PREVIEW){await b.command('Emulation.setDeviceMetricsOverride',{width:900,height:700,deviceScaleFactor:1,mobile:false});await b.evaluate(`document.body.style.cssText='background:#0c1422;font:15px Arial;color:#eaf3ff';const t=document.getElementById('vc21273-point-effects');t.open=true;t.scrollIntoView({block:'start'});true`);const shot=await b.command('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.VC_EFFECTS_PREVIEW,Buffer.from(shot.data,'base64'));}
 }finally{b?.close();}
});
