'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const root=require('node:path').resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
test('catalog warm-up creates no discarded public copy; single-group calls clone only selected records',()=>{
 const script=`
 import assert from 'node:assert/strict';
 import {readFileSync} from 'node:fs';
 import {runInThisContext} from 'node:vm';
 import {warmTrainingCatalog,loadTrainingCatalog,loadTrainingGroup} from './src/features/training/catalog-loader.ts';
 runInThisContext((await import('./scripts/build-classic-assets.mjs')).renderClassicAsset(process.cwd(),'vc2076-training-catalog-data.js').toString('utf8'));
 const clone=globalThis.structuredClone,copies=[];let calls=0;
 globalThis.structuredClone=value=>{copies.push(Array.isArray(value)?value.length:Object.values(value).reduce((n,g)=>n+g.length,0));return clone(value);};
 globalThis.fetch=async()=>{calls++;throw Error('offline');};
 await Promise.all([warmTrainingCatalog(),warmTrainingCatalog()]);
 assert.deepEqual(copies,[846]);
 const group=await loadTrainingGroup('LIMPIEZA_DEFENSA_BLOQUEO_V1');
 assert.deepEqual(copies,[846,14]); group[0].nombre='changed';group.pop();
 const next=await loadTrainingGroup('LIMPIEZA_DEFENSA_BLOQUEO_V1');assert.equal(next.length,14);assert.notEqual(next[0].nombre,'changed');
 await warmTrainingCatalog();assert.deepEqual(copies,[846,14,14]);
 const all=await loadTrainingCatalog();assert.equal(all.defaults.length,379);assert.equal(calls,0);assert.deepEqual(copies,[846,14,14,846]);
 `;
 const r=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','--eval',script],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr||r.stdout);
});
test('warm-up shares pending request, allows retry, and invalid groups make no fetch',()=>{
 const script=`
 import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
 import {warmTrainingCatalog,loadTrainingGroup} from './src/features/training/catalog-loader.ts';
 const data=JSON.parse(readFileSync('src/features/training/data/training-catalog.json','utf8'));let requests=0;
 globalThis.fetch=async()=>{requests++;if(requests===1)throw Error('offline');return {ok:true,json:async()=>data};};
 await assert.rejects(loadTrainingGroup('unknown'),/nombre inválido/);assert.equal(requests,0);
 const errors=await Promise.allSettled([warmTrainingCatalog(),loadTrainingGroup('defaults')]);assert.ok(errors.every(x=>x.status==='rejected'));assert.equal(requests,1);
 const [,group]=await Promise.all([warmTrainingCatalog(),loadTrainingGroup('defaults')]);assert.equal(group.length,379);assert.equal(requests,2);
 `;
 const r=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','--eval',script],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr||r.stdout);
});
function worker({generated=true,fail=false}={}){
 const scope='https://example.test/volley/',events=new Map(),lookups=[],network=[],saved=new Map(),pending=[];
 const valid={ok:true,type:'basic',clone(){return this;}};
 const cache={async match(req){lookups.push(req.url??String(req));return saved.get(req.url??String(req));},async put(req,res){saved.set(req.url,res);}};
 const context={URL,Response:{error:()=>({offline:true})},self:{registration:{scope},location:{origin:'https://example.test'},addEventListener:(e,fn)=>events.set(e,fn)},caches:{open:async()=>cache},fetch:async req=>{network.push(req.url);if(fail)throw Error('offline');return valid;}};
 const source=read('service-worker.js').replace('/* VC2054_VITE_PRECACHE_INSERTION */',generated?'SHELL.push("./assets/index-AbC123xy.js","./assets/view-Qwerty123.css");':'');
 vm.runInNewContext(source,context);
 return {saved,valid,network,lookups,async request(name,mode='cors'){
  const url=new URL(name,scope).href;let response;events.get('fetch')({request:{url,method:'GET',mode},respondWith(p){response=p;},waitUntil(p){pending.push(p);}});
  const result=response?await response:undefined;await Promise.all(pending.splice(0));return result;
 },scope};
}
test('only exact immutable Vite URLs skip the network; classic, unknown and query variants remain network-first',async()=>{
 const w=worker();const base=w.scope;
 const cached={...w.valid,tag:'cached'};
 w.saved.set(base+'assets/index-AbC123xy.js',cached);w.saved.set(base+'assets/view-Qwerty123.css',cached);
 assert.equal(await w.request('assets/index-AbC123xy.js'),cached);assert.equal(await w.request('assets/view-Qwerty123.css'),cached);assert.equal(w.network.length,0);
 for(const name of ['assets/index-AbC123xy.js?rev=1','assets/other-AbC123xy.js','021-core-scouting-v150-monolithic.js','index.html','/other/assets/index-AbC123xy.js']){
  w.saved.set(new URL(name,base).href,cached);assert.equal(await w.request(name,name==='index.html'?'navigate':'cors'),w.valid);
 }
 assert.equal(w.network.length,5);assert.equal(await w.request('/rest/v1/test.js'),undefined);assert.equal(w.network.length,5);
 const raw=worker({generated:false});raw.saved.set(base+'assets/index-AbC123xy.js',cached);assert.equal(await raw.request('assets/index-AbC123xy.js'),raw.valid);assert.equal(raw.network.length,1);
});
test('missing or invalid immutable cache entry uses network, and a valid offline cache still works',async()=>{
 const w=worker();const url=w.scope+'assets/index-AbC123xy.js';
 w.saved.set(url,{ok:true,type:'opaque'});assert.equal(await w.request('assets/index-AbC123xy.js'),w.valid);assert.equal(w.network.length,1);
 assert.equal(await w.request('assets/index-AbC123xy.js'),w.valid);assert.equal(w.network.length,1);
 const offline=worker({fail:true});offline.saved.set(url,offline.valid);assert.equal(await offline.request('assets/index-AbC123xy.js'),offline.valid);assert.equal(offline.network.length,0);
});
test('source graph separates eager, lazy and type-only named dependencies',async()=>{
 const {auditArchitecture}=await import('../../scripts/audit-architecture.mjs');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-graph63-'));
 try{fs.mkdirSync(path.join(dir,'src'));fs.copyFileSync(path.join(root,'tsconfig.json'),path.join(dir,'tsconfig.json'));
  for(const [name,source] of Object.entries({'vc2055-entry.ts':"import {type T} from './types'; import './eager'; void import('./lazy');",'types.ts':'export type T=number;','eager.ts':'export const x=1;','lazy.ts':'export const y=2;'}))fs.writeFileSync(path.join(dir,'src',name),source);
  const g=auditArchitecture(dir);assert.deepEqual(g.errors,[]);assert.equal(g.typeEdges,1);assert.equal(g.eagerModules,2);assert.deepEqual(g.lazyOnly,['src/lazy.ts']);assert.deepEqual(g.notRuntimeReachable,['src/types.ts']);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
