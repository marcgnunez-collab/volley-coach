'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,name);
const asset='162-vc1830-video-workspaces.js';
function fixture(){
 let time=0,seq=0,active=false;const timers=new Map(),observers=new Set(),listeners=new Set();
 const studio={classList:{contains:x=>x==='active'&&active}};
 const host={Date:{now:()=>time},document:{hidden:false,addEventListener:(name,fn)=>{assert.equal(name,'visibilitychange');listeners.add(fn)},removeEventListener:(name,fn)=>listeners.delete(fn)},
  setTimeout(fn,delay){timers.set(++seq,{fn,due:time+delay});return seq;},clearTimeout(id){timers.delete(id)},console:{warn(){}},
  MutationObserver:class{constructor(fn){this.fn=fn;}observe(node,options){assert.equal(node,studio);assert.deepEqual(options.attributeFilter,['class']);observers.add(this);}disconnect(){observers.delete(this);}}};
 return {host,studio,timers,observers,listeners,show(value){active=value;for(const o of observers)o.fn();},hide(value){host.document.hidden=value;for(const fn of listeners)fn();},advance(ms){const end=time+ms;let i=0;while(true){const next=[...timers].sort((a,b)=>a[1].due-b[1].due)[0];if(!next||next[1].due>end)break;if(++i>1000)throw Error('timer runaway');time=next[1].due;timers.delete(next[0]);next[1].fn();}time=end;}};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function extract(name){return read(asset).split('/* VC20715_SOURCE_BEGIN:'+name+' */\n')[1].split('\n/* VC20715_SOURCE_END:'+name+' */')[0];}
test('three jobs share one timer, one observer and one visibility listener; idle costs zero wakeups',async()=>{
 const {registerVideoRefresh}=await import('../../src/features/video/runtime/visible-refresh.mjs');const f=fixture(),counts=[0,0,0];
 const off=[2000,2500,4000].map((p,i)=>registerVideoRefresh(f.host,f.studio,()=>counts[i]++,p));
 assert.equal(f.timers.size,0);assert.equal(f.observers.size,1);assert.equal(f.listeners.size,1);f.advance(60000);assert.deepEqual(counts,[0,0,0]);
 f.show(true);assert.equal(f.timers.size,1);f.advance(0);assert.deepEqual(counts,[1,1,1]);f.advance(10000);assert.deepEqual(counts,[6,5,3]);assert.equal(f.timers.size,1);
 f.hide(true);assert.equal(f.timers.size,0);f.advance(60000);assert.deepEqual(counts,[6,5,3]);f.hide(false);f.advance(0);assert.deepEqual(counts,[7,6,4]);f.show(false);assert.equal(f.timers.size,0);
 off[0]();off[1]();assert.equal(f.observers.size,1);off[2]();off[2]();assert.equal(f.observers.size,0);assert.equal(f.listeners.size,0);assert.equal(f.timers.size,0);
});
test('slow async UI jobs never overlap and a failing job cannot stop another',async()=>{
 const {registerVideoRefresh}=await import('../../src/features/video/runtime/visible-refresh.mjs');const f=fixture();f.show(true);let resolve,slow=0,fast=0;
 const a=registerVideoRefresh(f.host,f.studio,()=>{slow++;return new Promise(r=>{resolve=r;});},4000);
 const b=registerVideoRefresh(f.host,f.studio,()=>{fast++;throw Error('test');},2000);
 f.advance(12000);assert.equal(slow,1);assert.equal(fast,6);resolve();await flush();f.advance(0);assert.equal(slow,2);
 f.hide(true);resolve();await flush();assert.equal(f.timers.size,0);a();b();
});
test('separate generated IIFEs register against the same clock, not a second capture engine',async()=>{
 const f=fixture(),helper=read('src/features/video/runtime/visible-refresh.mjs').replace(/^export function /gm,'function ');
 for(const name of ['160-vc1810-video-studio-layout.js','161-vc1820-video-reliability.js','162-vc1830-video-workspaces.js']){
  const code=extract(name);assert.ok(code.includes(helper));assert.equal((code.match(/registerVideoRefresh\(root,studio,/g)||[]).length,2);
  new vm.Script(code);assert.doesNotMatch(code,/root\.setInterval\?\.\(\(\)=>\{if\(!doc\.hidden&&studio\.classList\.contains\('active'\)\)/);
 }
 const one=vm.runInThisContext('(function(){'+helper+';return registerVideoRefresh;})()'),two=vm.runInThisContext('(function(){'+helper+';return registerVideoRefresh;})()');
 const a=one(f.host,f.studio,()=>{},2000),b=two(f.host,f.studio,()=>{},2500);assert.equal(f.observers.size,1);f.show(true);assert.equal(f.timers.size,1);a();b();
});
test('quota estimates share pending reads, honor TTL and explicit refresh, recover from rejection',async()=>{
 const {createVideoStorageEstimate}=await import('../../src/features/video/runtime/storage-estimate.mjs');let now=0,calls=0,resolve,reject,errors=0;
 const estimate=createVideoStorageEstimate(()=>{calls++;return new Promise((a,b)=>{resolve=a;reject=b;});},{now:()=>now,onError:()=>errors++});
 const a=estimate(),b=estimate(true);assert.equal(a,b);await flush();assert.equal(calls,1);resolve({usage:1,quota:100});assert.deepEqual(await a,{usage:1,quota:100});now=44999;assert.deepEqual(await estimate(),{usage:1,quota:100});assert.equal(calls,1);
 now=45000;const c=estimate();await flush();assert.equal(calls,2);reject(Error('quota'));assert.equal(await c,null);assert.equal(errors,1);assert.equal(await estimate(),null);
 const d=estimate(true);await flush();resolve({usage:10,quota:100});assert.deepEqual(await d,{usage:10,quota:100});assert.equal(calls,3);
});
test('timeline preserves focus on equal projections, invalidates on changed rows, filter, or replaced DOM',async()=>{
 const {normalizeMarkers,clipTime,createVideoTimelineRevision}=await import('../../src/features/video/runtime/timeline-markers.mjs');
 const rows=[{key:'a',skill:'A',label:' Ataque  4 ',range:{center:7}},{key:'b',type:'rally',range:{start:0}},{key:'c',range:{start:null}},{key:'d',range:{start:' '}},{key:'a',range:{start:8}},{key:'e',range:{start:-1}},{key:'f',range:{start:'9'}}];
 const items=normalizeMarkers(rows,x=>x.range);assert.deepEqual(items,[{key:'b',time:0,type:'rally',label:'Jugada'},{key:'a',time:7,type:'ataque',label:'Ataque 4'},{key:'f',time:9,type:'accion',label:'Jugada'}]);assert.equal(clipTime(3661),'01:01:01');
 const render=createVideoTimelineRevision(),rail={},list={};let count=0;const paint=()=>count++;
 assert.equal(render(rail,list,'all',items,paint),true);for(let i=0;i<100;i++)assert.equal(render(rail,list,'all',structuredClone(items),paint),false);assert.equal(count,1);
 assert.equal(render(rail,list,'rally',items,paint),true);assert.equal(render(rail,list,'rally',[items[0]],paint),true);assert.equal(render({},list,'rally',[items[0]],paint),true);assert.equal(count,4);
 const broken=createVideoTimelineRevision();assert.throws(()=>broken(rail,list,'all',items,()=>{throw Error('render')}));assert.equal(broken(rail,list,'all',items,paint),true);
});
test('the same generated workspace keeps native recording and camera adapters in their original ownership',()=>{
 const layout=extract('160-vc1810-video-studio-layout.js'),reliability=extract('161-vc1820-video-reliability.js'),workspaces=extract('162-vc1830-video-workspaces.js');
 assert.match(layout,/registerVideoRefresh\(root,studio,refresh,2000\)/);assert.match(layout,/addEventListener\('timeupdate',schedule\)/);
 assert.match(reliability,/registerVideoRefresh\(root,studio,\(\)=>checkStorage\(\)/);assert.match(reliability,/disposed=true;unsubscribe\(\);panel.remove\(\)/);
 assert.match(workspaces,/registerVideoRefresh\(root,studio,update,2500\)/);assert.match(workspaces,/renderTimelineIfChanged\(rail,list,filter,items/);
 assert.match(workspaces,/root\.v117ReviewStartLive\(\)/);assert.match(workspaces,/root\.v117ReviewStopLive\(\)/);assert.match(workspaces,/if\(recording.active\|\|recording.stopping\)/);
 for(const part of [layout,reliability,workspaces])assert.doesNotMatch(part,/new MediaRecorder\(|getUserMedia\(|indexedDB\.open\(/);
});

test('timeline keeps late-match markers rather than truncating at 500',async()=>{
 const {normalizeMarkers}=await import('../../src/features/video/runtime/timeline-markers.mjs');
 const items=normalizeMarkers(Array.from({length:750},(_,i)=>({key:String(i),range:{center:i*5}})),x=>x.range);
 assert.equal(items.length,750);assert.equal(items.at(-1).time,3745);
});
