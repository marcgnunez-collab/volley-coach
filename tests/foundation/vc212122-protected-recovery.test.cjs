'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const p=require('../../173-vc1915-conflicts-recovery.js');
const fixture=()=>({updatedAt:'old',equiposData:{cadete:{planificacion:[{id:1,title:'old'}],scoutingMatches:[{id:9,sets:[1]}]}}});
function harness(){
 let state=fixture(),context={account:'a',team:'cadete',revision:4,syncing:false,blocked:false,storage:'disk'},active=true;
 const calls=[];const imported={equiposData:{cadete:{planificacion:[{id:1,title:'restored'},{id:2}],scoutingMatches:[{id:9,sets:[2]}]}}};
 const deps={readState:()=>structuredClone(state),readContext:()=>({...context}),isCurrent:()=>active,
  async backup(){calls.push('backup');return {id:'backup-1',stateJson:JSON.stringify(state)}},
  apply(value){calls.push('apply');state=value},save(){calls.push('save')},dirty(){calls.push('dirty');return true}};
 return {deps,imported,calls,context,get state(){return state},invalidate(){active=false}};
}
test('review reports new, replaced and protected existing scouting separately',()=>{
 const h=harness();const rows=p.recoveryPreview(h.state,h.imported);
 assert.deepEqual(rows.find(r=>r.type==='planificacion'),{team:'cadete',type:'planificacion',added:1,replaced:1,preserved:0});
 assert.deepEqual(rows.find(r=>r.type==='scoutingMatches'),{team:'cadete',type:'scoutingMatches',added:0,replaced:0,preserved:1});
});
test('protected restore requires a matching durable receipt and calls the existing owners once',async()=>{
 const h=harness(),review=p.captureRecoveryReview(h.deps);
 h.state.updatedAt='volatile';h.state.v138SyncMeta={device:'test'};
 await p.restoreReviewedBackup(review,h.imported,h.deps);
 assert.deepEqual(h.calls,['backup','apply','save','dirty']);
 assert.equal(h.state.equiposData.cadete.planificacion[0].title,'restored');
 assert.deepEqual(h.state.equiposData.cadete.scoutingMatches[0].sets,[1]);
});
for(const key of ['account','team','revision','storage','syncing','blocked'])test('changed '+key+' prevents restoration before backup',async()=>{
 const h=harness(),review=p.captureRecoveryReview(h.deps);h.context[key]=key==='syncing'||key==='blocked'?true:'changed';
 await assert.rejects(p.restoreReviewedBackup(review,h.imported,h.deps));assert.deepEqual(h.calls,[]);
});
for(const change of [h=>{h.state.equiposData.cadete.planificacion[0].title='later'},h=>{h.context.account='b'},h=>{h.context.revision++},h=>h.invalidate()])test('change during backup prevents every mutation',async()=>{
 const h=harness(),review=p.captureRecoveryReview(h.deps),backup=h.deps.backup;
 h.deps.backup=async()=>{const receipt=await backup();change(h);return receipt};
 await assert.rejects(p.restoreReviewedBackup(review,h.imported,h.deps));assert.deepEqual(h.calls,['backup']);
});
test('invalid backup receipt, failed backup or missing writer never apply a restore',async()=>{
 for(const configure of [h=>{h.deps.backup=async()=>({id:'bad',stateJson:'{}'})},h=>{h.deps.backup=async()=>{throw Error('disk')}},h=>{delete h.deps.save}]){
  const h=harness(),review=p.captureRecoveryReview(h.deps);configure(h);
  await assert.rejects(p.restoreReviewedBackup(review,h.imported,h.deps));assert.ok(!h.calls.includes('apply'));
 }
});
test('a storage failure after apply is not retried or marked dirty by recovery',async()=>{
 const h=harness(),review=p.captureRecoveryReview(h.deps);h.deps.save=()=>{h.calls.push('save');throw Error('disk')};
 await assert.rejects(p.restoreReviewedBackup(review,h.imported,h.deps),/no confirmada/);assert.deepEqual(h.calls,['backup','apply','save']);
});

test('Chromium: original JSON recovery panel blocks stale review and preserves protected scouting',{timeout:60000},async()=>{
 const {launch}=require('../e2e/chromium.cjs'),fs=require('node:fs');let b;
 try{
  b=await launch();const code=fs.readFileSync('173-vc1915-conflicts-recovery.js','utf8');
  await b.evaluate(`(()=>{document.body.innerHTML='<div id="vc191-data-panel"></div>';const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});window.current=${JSON.stringify(fixture())};window.account='a';window.equipoActivo='cadete';window.calls=[];window.confirm=()=>true;window.estadoLocal=()=>JSON.parse(JSON.stringify(current));window.VC_V179_SYNC_SAFETY={manualBackup:async()=>{calls.push('backup');return {id:'copy',stateJson:JSON.stringify(current)}}};window.VC_V962_CLOUD_EFFICIENT={getAccountId:()=>account,diagnostics:()=>({connected:true,dirty:false,syncing:false,localRevision:4}),markDirty:()=>{calls.push('dirty');return true}};window.aplicarEstadoCloud=s=>{calls.push('apply');current=s};window.guardarEstadoLocalSinCloud=()=>calls.push('save');${code}\nwindow.selectBackup=()=>{const input=document.querySelector('#vc1915-panel input[type=file]'),dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(JSON.stringify(harness().imported))}],'backup.json',{type:'application/json'}));input.files=dt.files;input.dispatchEvent(new Event('change'));};window.confirmRestore=()=>Array.from(document.querySelectorAll('#vc1915-panel button')).find(e=>e.textContent==='Confirmar restauración protegida').click();selectBackup();return true;})()`);
  await b.until(`document.querySelector('#vc1915-panel').textContent.includes('1 protegidos')`);
  await b.evaluate(`account='b';confirmRestore()`);
  await b.until(`document.querySelector('#vc1915-panel').textContent.includes('han cambiado')`);
  assert.deepEqual(await b.evaluate('calls'),[]);
  await b.evaluate('selectBackup()');await b.until(`Array.from(document.querySelectorAll('#vc1915-panel button')).some(e=>e.textContent==='Confirmar restauración protegida'&&!e.disabled)`);
  await b.evaluate('confirmRestore();confirmRestore()');
  await b.until(`document.querySelector('#vc1915-panel').textContent.includes('guardada localmente')`);
  assert.deepEqual(await b.evaluate('calls'),['backup','apply','save','dirty']);
  assert.deepEqual(await b.evaluate('current.equiposData.cadete.scoutingMatches[0].sets'),[1]);
 }finally{b?.close()}
});
