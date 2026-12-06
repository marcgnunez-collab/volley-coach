'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const read=name=>fs.readFileSync(path.join(require('node:path').resolve(__dirname,'../..'),name),'utf8');
// Vite's typed module must retain a frozen independent contract even when the
// historical JS is absent in a disposable retirement rehearsal.
const legacy=fs.existsSync(path.join(require('node:path').resolve(__dirname,'../..'),'182-vc1925-library-health.js'))?
 require('../../182-vc1925-library-health.js'):null;
const fingerprint=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const typed=()=>import('../../dist-domain/vc2055-domain-core.mjs');

test('TypeScript videoteca retains the original formatting, recording labels and quota rules',async()=>{
 const mod=await typed();
 const contract=[mod.LIBRARY_HEALTH_VERSION];
 if(legacy)assert.equal(mod.LIBRARY_HEALTH_VERSION,legacy.VERSION);
 for(const value of [null,-1,0,1,1e6,1048576,1073741824,5e9,Infinity,NaN,'12']){
  const actual=mod.formatLibraryBytes(value);contract.push(actual);
  if(legacy)assert.equal(actual,legacy.fmt(value),'format '+value);
 }
 const samples=[
  {id:'one',training:{team:'A'},completed:true},
  {id:'two',match:{opponent:'B'},mode:'disk'},
  {id:'three',training:{},match:{}},
  {id:'four'}
 ];
 for(const item of samples){
  const kind=mod.recordingKind(item),label=mod.recordingLabel(item);
  contract.push(kind,label);
  if(legacy){assert.equal(kind,legacy.kind(item));assert.equal(label,legacy.label(item));}
 }
 for(const quota of [null,{}, {quota:1000,usage:-1},
  {quota:1024*1024*1024,usage:0},{quota:1024*1024*1024,usage:900*1024*1024},
  {quota:1024*1024*1024,usage:1024*1024*1024}]){
  for(const bitrate of [undefined,0,1000000,4000000]){
   const actual=mod.inspectLibraryQuota(quota,bitrate);contract.push(actual);
   if(legacy)assert.deepEqual(actual,legacy.quotaInfo(quota,bitrate));
  }
 }
 assert.equal(fingerprint(contract),'0e1c7043c8e5ee483e3f3926c843d2f9f59a76710b86afa8db28f6325f283526');
});
test('TypeScript archive diagnostics match v19.2.5 for missing, damaged and recoverable recordings',async()=>{
 const mod=await typed();
 const contract=[];
 for(const keys of [[],[0],[0,1,2],[0,2,3],[-1],[2],[0,1,4,5]]){
  for(const count of [undefined,0,2,4,100]){
   const record={id:'record',chunkCount:count};
   const newCheck=mod.auditLibraryIndices(keys,record),oldCheck=legacy?.auditIndices(keys,record);
   contract.push(newCheck);
   if(legacy)assert.deepEqual(newCheck,oldCheck);
   for(const activeId of [null,'record','other']){
    for(const fixture of [null,record,{...record,mode:'disk'},{...record,completed:true}]){
     const actual=mod.classifyLibraryRecording(fixture,newCheck,activeId);
     contract.push(actual);
     if(legacy)assert.deepEqual(actual,legacy.classify(fixture,oldCheck,activeId));
    }
   }
  }
 }
 const missingCheck=mod.classifyLibraryRecording({id:'one'},null,null);
 contract.push(missingCheck);
 if(legacy)assert.deepEqual(missingCheck,legacy.classify({id:'one'},null,null));
 assert.equal(fingerprint(contract),'d88b9558b1d8d2da90b77d6a7df5ec00dd66acba2a056f5a76a2ec2094ac5341');
});
test('compiled videoteca installs only a read-only mount and no second video/IndexedDB writer',async()=>{
 const mod=await typed();
 const events=[];
 const document={readyState:'loading',addEventListener:(name,fn,opts)=>events.push({name,fn,opts}),
  getElementById:()=>null};
 const window={document,setTimeout:()=>{throw Error('retries only after DOM ready')},
  VC_RECORDING_PRO:{list:async()=>[]}};
 assert.equal(mod.mountVideoLibraryHealth(window),true);
 assert.equal(events.length,1);assert.equal(events[0].name,'DOMContentLoaded');
 assert.equal(events[0].opts.once,true);
 assert.equal(mod.mountVideoLibraryHealth(window),true);
 assert.equal(events.length,1,'idempotent browser registration');
 assert.match(read('src/features/video/library-health.ts'),/db\.transaction\('chunks','readonly'\)/);
 assert.match(read('src/features/video/library-health.ts'),/req\.onupgradeneeded=\(\)=>\{req\.transaction\?\.abort\(\)/);
 for(const mutator of ['deleteDatabase(','store.put(','store.delete(','store.add(','store.clear(','createObjectStore('])
  assert.ok(!read('src/features/video/library-health.ts').includes(mutator),'no '+mutator);
});
test('new and historic videoteca mounts keep the same visible controls, messages and recorder',async()=>{
 const mod=await typed();
 function fakeBrowser(){
  const nodes=new Map(),calls={list:0,persist:0};
  const createElement=tag=>{
   const node={tagName:tag.toUpperCase(),id:'',dataset:{},children:[],value:'',
    textContent:'',listeners:new Map(),
    setAttribute(){},addEventListener(name,fn){this.listeners.set(name,fn);},
    appendChild(child){this.children.push(child);if(child.id)nodes.set(child.id,child);return child;},
    append(child){this.appendChild(child);},replaceChildren(){this.children.length=0;},
    set innerHTML(value){
     this.html=value;
     for(const match of value.matchAll(/id="([^"]+)"/g))
      if(!nodes.has(match[1])){const child=createElement(match[1]==='vc1925-select'?'select':'span');
       child.id=match[1];nodes.set(match[1],child);}
    }
   };
   return node;
  };
  const header=createElement('div');header.id='vc183-library-heading';nodes.set(header.id,header);
  const studio=createElement('div');studio.id='scout-video-hub';studio.dataset.vc183Screen='clips';nodes.set(studio.id,studio);
  const document={readyState:'complete',getElementById:id=>nodes.get(id)||null,
   createElement,addEventListener:()=>{}};
  const recorder={list:async()=>{calls.list++;return [
   {id:'match-1',filename:'Partido 1',completed:true,match:{opponent:'Rival'}},
   {id:'rec-2',filename:'Entreno',completed:false,training:{team:'A'}}
  ]}};
  const window={document,VC_RECORDING_PRO:recorder,
   navigator:{storage:{
    estimate:async()=>({quota:1024*1024*1024,usage:64*1024*1024}),
    persisted:async()=>false,
    persist:async()=>{calls.persist++;return true;}
   }},setTimeout:()=>{throw Error('boot should not retry when elements exist');}};
  return {window,nodes,calls,recorder};
 }
 const old=legacy?fakeBrowser():null,modern=fakeBrowser();
 if(legacy)assert.equal(legacy.mount(old.window),true);
 assert.equal(mod.mountVideoLibraryHealth(modern.window),true);
 if(legacy)assert.equal(old.window.VC_RECORDING_PRO,old.recorder,'old native recorder unchanged');
 assert.equal(modern.window.VC_RECORDING_PRO,modern.recorder,'new native recorder unchanged');
 if(legacy)assert.equal(old.nodes.get('vc1925-health').html,modern.nodes.get('vc1925-health').html);
 if(legacy)assert.equal(await old.window.VC_LIBRARY_HEALTH_1925.refresh(),true);
 assert.equal(await modern.window.VC_LIBRARY_HEALTH_1925.refresh(),true);
 for(const id of ['vc1925-storage','vc1925-help','vc1925-result']){
  if(legacy)assert.equal(modern.nodes.get(id).textContent,old.nodes.get(id).textContent,id+' visible content');
 }
 if(legacy)assert.deepEqual(modern.window.VC_LIBRARY_HEALTH_1925.diagnostics(),
  old.window.VC_LIBRARY_HEALTH_1925.diagnostics());
 if(legacy)assert.equal(old.calls.persist,0);
 assert.equal(modern.calls.persist,0);
 if(legacy)assert.equal(old.calls.list,1);
 assert.equal(modern.calls.list,1);
 assert.equal(fingerprint({html:modern.nodes.get('vc1925-health').html,
  storage:modern.nodes.get('vc1925-storage').textContent,
  help:modern.nodes.get('vc1925-help').textContent,
  result:modern.nodes.get('vc1925-result').textContent,
  diagnostics:modern.window.VC_LIBRARY_HEALTH_1925.diagnostics()}),'d76f90889ac733f4686063d429a84d02848e3a580f66fe4e6dbf795a2ad22595');
});
test('root videoteca source is historical only; live boot loads the typed Vite module',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),sw=read('service-worker.js');
 assert.doesNotMatch(html,/<script[^>]+182-vc1925-library-health\.js/);
 assert.match(html,/vc2055-domain-core\.mjs\?v=20\.7\.0&amp;rev=20\.7\.(?:19|20|21)/);
 assert.ok(sw.includes("'./vc2055-domain-core.mjs'"));
 assert.ok(!sw.includes("'./182-vc1925-library-health.js'"));
 assert.match(read('src/vc2055-entry.ts'),/mountVideoLibraryHealth\(window\)/);
});
