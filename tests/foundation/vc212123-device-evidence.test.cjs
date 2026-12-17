'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const compiled=()=>import('../../dist-domain/vc2055-domain-core.mjs');
const time=Date.parse('2026-12-17T10:00:00Z'),stamp='2026-12-17T09:59:50Z';
const fixture=(report,cloud={},now=time)=>report({now,cloud:{connected:true,validationReady:true,lastReadAt:now-1000,lastObservedRemoteStamp:stamp,...cloud},journal:{pendingCount:0}});
test('current comparison expires relative to the actual verification time, not merely the imported reports',async()=>{
 const {reportDeviceValidation:report,compareDeviceValidation:compare}=await compiled();
 const a=fixture(report,{lastConfirmedWriteStamp:stamp}),b=fixture(report,{lastAppliedRemoteStamp:stamp});
 assert.equal(compare(a,b,time).status,'matched');
 assert.equal(compare(a,b,time+120001).status,'unproven');
 assert.equal(compare(a,b,time-1).status,'unproven','a future report is not current evidence');
});
test('a report cannot certify itself, even if its creation time changed but its directional telemetry did not',async()=>{
 const {reportDeviceValidation:report,compareDeviceValidation:compare}=await compiled();
 const a=fixture(report,{lastAppliedRemoteStamp:stamp,lastConfirmedWriteStamp:stamp,lastWriteAt:time-2000});
 assert.equal(compare(a,a,time).status,'unproven');
 assert.equal(compare(a,{...a,createdAt:new Date(time+1000).toISOString()},time+1000).status,'unproven');
 assert.equal(compare(a,{...a,lastReadAt:time,createdAt:new Date(time+1000).toISOString()},time+1000).status,'unproven');
});
test('a subsequent read error or active sync error cannot be presented as current evidence',async()=>{
 const {reportDeviceValidation:report,compareDeviceValidation:compare}=await compiled();
 const a=fixture(report,{lastConfirmedWriteStamp:stamp}),b=fixture(report,{lastAppliedRemoteStamp:stamp,lastReadErrorAt:time});
 assert.equal(b.validationReady,false);
 assert.equal(compare(a,b,time).status,'unproven');
 assert.equal(fixture(report,{lastSyncError:'test'}).validationReady,false);
 const recovered=fixture(report,{lastAppliedRemoteStamp:stamp,lastReadErrorAt:time-2000});
 assert.equal(compare(a,recovered,time).status,'matched');
});
function panelHarness(report, mount){
 class Element extends EventTarget{
  constructor(doc){super();this.doc=doc;this.children=[];this.parentNode=null;this.isConnected=false;this.textContent='';this.dataset={};}
  set id(v){this._id=v;this.doc.items.set(v,this)} get id(){return this._id}
  append(...els){for(const e of els){e.isConnected=true;e.parentNode=this;this.children.push(e)}}
  appendChild(el){this.append(el);return el}
  set innerHTML(v){for(const m of v.matchAll(/id="([^"]+)"/g)){const n=this.doc.createElement();n.id=m[1];this.append(n)}}
  querySelector(q){return q==='.vc16040-card'?this.card:null}
  remove(){this.isConnected=false;this.parentNode=null}
 }
 class Doc extends EventTarget{constructor(){super();this.items=new Map();this.body=new Element(this);this.readyState='complete'} createElement(){return new Element(this)} getElementById(id){return this.items.get(id)||null}}
 const doc=new Doc(),modal=doc.createElement(),card=doc.createElement();modal.id='vc16040-sync-modal';modal.card=card;doc.body.append(modal);modal.append(card);
 const win=new EventTarget(),timers=new Map();let seq=0,account='a';win.document=doc;
 win.setTimeout=(fn,delay)=>{timers.set(++seq,{fn,delay});return seq};win.clearTimeout=id=>timers.delete(id);
 win.VC_V962_CLOUD_EFFICIENT={getAccountId:()=>account,diagnostics:()=>({connected:true,dirty:false,syncing:false,validationReady:account==='a',lastReadAt:time-1000,lastAppliedRemoteStamp:stamp,lastObservedRemoteStamp:stamp,localRevision:0})};
 win.VC_SYNC_2011_JOURNAL={inspect:async()=>({pendingCount:0})};
 const panel=mount(win),peer=fixture(report,{lastConfirmedWriteStamp:stamp});
 const flush=()=>new Promise(r=>setImmediate(r));
 return {panel,win,doc,timers,flush,feedback:()=>doc.getElementById('vc2012-feedback'),switchAccount:()=>{account='b';win.dispatchEvent(new Event('vc200:sync-state'))},load:async()=>{const file=doc.getElementById('vc2012-file');file.files=[{size:100,text:async()=>JSON.stringify(peer)}];file.dispatchEvent(new Event('change'));await flush();await flush()}};
}
test('existing panel invalidates a matched comparison on account change and at the evidence deadline without writing data',async()=>{
 const {reportDeviceValidation:report,mountMultiDevicePanel:mount}=await compiled();
 const real=Date.now;Date.now=()=>time;let h;
 try{
  h=panelHarness(report,mount);await h.flush();await h.load();assert.equal(h.feedback().dataset.status,'matched');
  assert.equal(h.timers.size,1,'one bounded expiry timer');
  const timer=[...h.timers.entries()][0];assert.ok(timer[1].delay<=120001);
  h.timers.delete(timer[0]);Date.now=()=>time+120001;timer[1].fn();await h.flush();assert.equal(h.feedback().dataset.status,'unproven');
  Date.now=()=>time;await h.load();assert.equal(h.feedback().dataset.status,'matched');h.switchAccount();await h.flush();
  assert.equal(h.feedback().dataset.status,'idle');assert.match(h.feedback().textContent,/cuenta/);assert.equal(h.timers.size,0);
 }finally{h?.panel.dispose();Date.now=real}
});
test('expiry removes an old positive result even while a journal read is suspended',async()=>{
 const {reportDeviceValidation:report,mountMultiDevicePanel:mount}=await compiled();
 const real=Date.now;Date.now=()=>time;let h,release;
 try{
  h=panelHarness(report,mount);await h.flush();await h.load();assert.equal(h.feedback().dataset.status,'matched');
  h.win.VC_SYNC_2011_JOURNAL={inspect:()=>new Promise(r=>{release=r})};
  const pending=h.panel.refresh(),timer=[...h.timers.entries()][0];assert.ok(timer,'expiry must survive an asynchronous refresh');
  h.timers.delete(timer[0]);Date.now=()=>time+120001;timer[1].fn();
  assert.equal(h.feedback().dataset.status,'unproven','a suspended journal cannot keep a green result visible');
  h.panel.dispose();release({pendingCount:0});await pending;assert.equal(h.timers.size,0);
 }finally{h?.panel.dispose();Date.now=real}
});
test('a file read completing after account change cannot be reused in the new session',async()=>{
 const {reportDeviceValidation:report,mountMultiDevicePanel:mount}=await compiled();
 const real=Date.now;Date.now=()=>time;let h,release;
 try{
  h=panelHarness(report,mount);await h.flush();await h.load();assert.equal(h.feedback().dataset.status,'matched');
  const input=h.doc.getElementById('vc2012-file');input.files=[{size:100,text:()=>new Promise(r=>{release=r})}];input.dispatchEvent(new Event('change'));
  assert.equal(h.feedback().dataset.status,'idle');h.switchAccount();await h.flush();
  release(JSON.stringify(fixture(report,{lastConfirmedWriteStamp:stamp})));await h.flush();
  assert.equal(h.feedback().dataset.status,'idle');assert.match(h.feedback().textContent,/cuenta/);
 }finally{h?.panel.dispose();Date.now=real}
});
