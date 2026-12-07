'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const source=read('021-core-scouting-v150-monolithic.js');
const fragment=source.slice(source.indexOf('/* V21.2.10 · Data Volley dot coding'),source.indexOf('function v857RegisterRaw'));
function harness(options={}){
 const m={status:'live',liveRally:{actions:[]}},s={finished:false};let active=m,calls=0,stamps=0;
 const ctx={scoutActive:()=>active,scoutSet:()=>s,scoutArr:x=>x||[],v857LiveCount:m=>m.liveRally.actions.length,
 scoutV6108ParseRaw:(code)=>options.rejectSecond&&/^a/.test(code)?{error:'invalid'}:{action:{code,startZone:'1'}},
 v20576CommitDirectAction(a){calls++;if(options.failSecond&&calls===2)throw Error('failure');m.liveRally.actions.push({...a,id:calls});if(options.switchAfterFirst)active={};return true;},v857StampVideo:()=>stamps++};
 vm.runInNewContext(fragment,ctx);return {m,s,ctx,calls:()=>calls,stamps:()=>stamps};
}
const plain=x=>JSON.parse(JSON.stringify(x));
test('documented dot coding: serve and opposite reception, reversed teams, default H and block shorthand',()=>{
 const {ctx}=harness();for(const [input,codes] of [['5SQ1.3-5',['*05SQ+15','a03RQ-15']],['a4SQ.8#',['a04SQ-','*08RQ#']],['5S1.2#7',['*05SH-17','a02RH#17']],['a3Q.4#',['a03AQ/','*04BQ#']],['6SQ.8=',['*06SQ#','a08RQ=']],['7AH.12D#',['*07AH-','a12DH#']]])assert.deepEqual(plain(ctx.v230ExpandCompound(input)).codes,codes,input);
});
test('all six reception grades use documented complement, undefined defensive values and historical zone suffixes remain distinct',()=>{
 const {ctx}=harness();for(const [r,s] of Object.entries({'#':'-','+':'!','!':'+','-':'+','/':'/','=':'#'}))assert.equal(ctx.v230ExpandCompound('5SQ.3'+r).codes[0],'*05SQ'+s);
 for(const c of ['7AH.12D+','7AH.12D!','7AH.12B/','7AQ.12-','7ST.12#'])assert.ok(ctx.v230ExpandCompound(c).error,c);
 for(const c of ['12A#.4B>5D','R7R+.6A','12A#.4','5SQ.3- 7AH#'])assert.equal(ctx.v230ExpandCompound(c),null,c);
});
test('two prevalidated contacts go to the native direct lane, with no automatic point and linked reception',()=>{
 const h=harness();const out=h.ctx.v230RegisterCompound('5SQ1.3-5',h.m,h.s);assert.ok(out.ok);assert.equal(h.calls(),2);assert.equal(h.stamps(),2);assert.equal(h.m.liveRally.actions[1].sourceActionId,1);assert.equal(h.m.liveRally.actions[1].dvCompoundInput,'5SQ1.3-5');assert.equal(out.after,2);
});
test('prevalidation error writes nothing; failure or changed match interrupts without retry',()=>{
 let h=harness({rejectSecond:true});assert.equal(h.ctx.v230RegisterCompound('5SQ.3-',h.m,h.s).ok,false);assert.equal(h.calls(),0);
 for(const opts of [{failSecond:true},{switchAfterFirst:true}]){h=harness(opts);const r=h.ctx.v230RegisterCompound('5SQ.3-',h.m,h.s);assert.equal(r.ok,false);assert.equal(r.clearDraft,true);assert.equal(h.m.liveRally.actions.length,1);assert.equal(h.calls(),opts.failSecond?2:1);}
});
