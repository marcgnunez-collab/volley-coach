'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file='173-vc1915-conflicts-recovery.js',p=require('../../'+file);
const row={id:42,fecha:'2026-12-02',ejercicios:[{id:7}],updatedAt:'old'};
const record=(r=row)=>({equiposData:{cadete:{planificacion:[r]}}});
const receipt=(r=row)=>({key:p.conflictKey('cadete','planificacion',String(r.id)),team:'cadete',type:'planificacion',id:String(r.id),use:'local',expectedSemantic:p.semanticDigest(r)});
const copy=v=>JSON.parse(JSON.stringify(v));
function harness({local=record(),remote=record(),pending=[receipt()],choices={},readHook,diag={}}={}){
 const store=new Map([['v20252_resolution_pending_account',JSON.stringify(pending)],['v1915_decisions_account',JSON.stringify(choices)]]);
 let account='account',reads=0,writes=0,applies=0;const state={connected:true,dirty:false,syncing:false,localRevision:0,...diag};
 const win={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},addEventListener(){},dispatchEvent(){},CustomEvent:class{},estadoLocal:()=>copy(local),aplicarEstadoCloud(){applies++;},VC_V962_CLOUD_EFFICIENT:{getAccountId:()=>account,diagnostics:()=>({...state}),async readOnlyRemoteSnapshot(){reads++;if(readHook)await readHook({state,store,setAccount:a=>account=a});return {state:copy(remote),stamp:'2026-12-17T00:00:00Z'};},async sync(){writes++;throw Error('unexpected write');}}};
 vm.runInNewContext(fs.readFileSync(file,'utf8'),win);
 return {api:win.VC_V1915_RELIABILITY,store,stats:()=>({reads,writes,applies}),remaining:()=>JSON.parse(store.get('v20252_resolution_pending_account'))};
}
test('receipt verifies unique exact selected semantic content, not merely matching IDs or timestamps',()=>{
 const r=receipt();assert.equal(p.pendingProof(record(),record({...row,updatedAt:'new'}),r),true);
 assert.equal(p.pendingProof(record({...row,ejercicios:[]}),record({...row,ejercicios:[]}),r),false);
 assert.equal(p.pendingProof(record(),record({...row,ejercicios:[]}),r),false);
 assert.equal(p.pendingProof(record(),{equiposData:{cadete:{planificacion:[]}}},r),false);
 assert.equal(p.pendingProof(record(),{equiposData:{cadete:{planificacion:[row,row]}}},r),false);
 assert.equal(p.pendingProof(record(),record(),{...r,key:'wrong'}),false);
 assert.equal(p.pendingProof(record(),record(),{...r,type:'constructor'}),false);
});
test('old receipts verified in one read; no CAS call, no local data apply, no new decisions',async()=>{
 const second={...row,id:43};const both={equiposData:{cadete:{planificacion:[row,second]}}};
 const h=harness({local:both,remote:both,pending:[receipt(),receipt(second)]});
 const result=await h.api.confirmPendingReadOnly();assert.equal(result.confirmed,2);assert.deepEqual(h.remaining(),[]);assert.deepEqual(h.stats(),{reads:1,writes:0,applies:0});
 assert.equal((await h.api.confirmPendingReadOnly()).confirmed,0);assert.equal(h.stats().reads,1);
});
test('partially verified batch preserves every uncertain receipt, even if both copies have since converged to a different content',async()=>{
 const second={...row,id:43};const later={...second,ejercicios:[]};const both={equiposData:{cadete:{planificacion:[row,later]}}};
 const h=harness({local:both,remote:both,pending:[receipt(),receipt(second)]});
 const result=await h.api.confirmPendingReadOnly();assert.equal(result.confirmed,1);assert.deepEqual(h.remaining(),[receipt(second)]);assert.deepEqual(h.stats(),{reads:1,writes:0,applies:0});
});
test('active decisions, dirty state, blocked state or an in-flight sync refuse verification before reading',async()=>{
 for(const options of [{choices:{[receipt().key]:{use:'local'}}},{diag:{dirty:true}},{diag:{syncing:true}},{diag:{blockedReason:'conflict'}},{diag:{lastSyncError:'network'}},{diag:{pendingAccountMismatch:true}}]){
  const h=harness(options);await assert.rejects(h.api.confirmPendingReadOnly());assert.deepEqual(h.remaining(),[receipt()]);assert.deepEqual(h.stats(),{reads:0,writes:0,applies:0});
 }
});
test('account change, revision change, new decision or modified receipt during read abort without deleting anything',async()=>{
 for(const readHook of [({setAccount})=>setAccount('other'),({state})=>state.localRevision++,({state})=>{state.dirty=true;},({store})=>store.set('v1915_decisions_account',JSON.stringify({other:{use:'remote'}})),({store})=>store.set('v20252_resolution_pending_account',JSON.stringify([{...receipt(),expectedSemantic:'new'}]))]){
  const h=harness({readHook});await assert.rejects(h.api.confirmPendingReadOnly());assert.equal(h.remaining().length,1);assert.deepEqual(h.stats(),{reads:1,writes:0,applies:0});
 }
});
test('network failure leaves durable receipt and retry available; concurrent checks do not start another read',async()=>{
 let release;let first=true;const h=harness({readHook:()=>{if(first){first=false;return new Promise((_,reject)=>{release=()=>reject(Error('offline'));});}}});
 const op=h.api.confirmPendingReadOnly();await assert.rejects(h.api.confirmPendingReadOnly(),/Ya se están/);release();await assert.rejects(op,/offline/);assert.deepEqual(h.remaining(),[receipt()]);assert.equal((await h.api.confirmPendingReadOnly()).confirmed,1);assert.deepEqual(h.stats(),{reads:2,writes:0,applies:0});
});
test('corrupt or oversized receipt stores and invalid decision stores fail closed without rewriting metadata',async()=>{
 for(const [key,raw] of [['v20252_resolution_pending_account','invalid-json'],['v20252_resolution_pending_account',JSON.stringify([receipt(),{}])],['v20252_resolution_pending_account',JSON.stringify(Array.from({length:101},()=>receipt()))],['v1915_decisions_account','invalid-json']]){
  const h=harness();h.store.set(key,raw);await assert.rejects(h.api.confirmPendingReadOnly());assert.equal(h.store.get(key),raw);assert.deepEqual(h.stats(),{reads:0,writes:0,applies:0});
 }
});
test('Chromium: existing cloud dialog closes verified old receipts without activating backup or upload controls',{timeout:60000},async()=>{
 const {launch}=require('../e2e/chromium.cjs');let b;
 try{
  b=await launch();const code=fs.readFileSync(file,'utf8');
  await b.evaluate(`(()=>{document.body.innerHTML='<div id="cloud-status"></div><div id="vc191-data-panel"></div>';const store=new Map([['v20252_resolution_pending_account',${JSON.stringify(JSON.stringify([receipt()]))}]]);Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});const state=${JSON.stringify(record())};window.calls={read:0,write:0,apply:0,backup:0};window.alerts=[];window.alert=s=>alerts.push(s);window.confirm=()=>true;window.estadoLocal=()=>JSON.parse(JSON.stringify(state));window.aplicarEstadoCloud=()=>{calls.apply++;};window.VC_V179_SYNC_SAFETY={manualBackup:()=>{calls.backup++;throw Error('unexpected backup');}};window.VC_V962_CLOUD_EFFICIENT={getAccountId:()=> 'account',diagnostics:()=>({connected:true,dirty:false,syncing:false,localRevision:0}),readOnlyRemoteSnapshot:async()=>{calls.read++;return {state:JSON.parse(JSON.stringify(state)),stamp:'2026-12-17T00:00:00Z'};},sync:async()=>{calls.write++;throw Error('unexpected write');}};window.receiptCount=()=>JSON.parse(store.get('v20252_resolution_pending_account')).length;${code}\nwindow.dispatchEvent(new CustomEvent('vc200:sync-state'));document.getElementById('vc1919-cloud-review').click();return true;})()`);
  assert.equal(await b.evaluate(`document.querySelector('.vc20331-batch-bar button').textContent`),'Comprobar elecciones pendientes');
  await b.evaluate(`document.querySelector('.vc20331-batch-bar button').click()`);
  await b.until(`receiptCount()===0&&document.getElementById('vc1919-cloud-review').hidden&&document.getElementById('vc1919-cloud-conflicts').hidden`);
  assert.deepEqual(await b.evaluate('calls'),{read:1,write:0,apply:0,backup:0});
  assert.equal(await b.evaluate(`alerts.some(x=>x.includes('1 elección'))`),true);
 }finally{b?.close();}
});
