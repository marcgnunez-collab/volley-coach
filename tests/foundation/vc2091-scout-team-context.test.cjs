'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
const source=read('021-core-scouting-v150-monolithic.js');
const changes=require('../../test-audit/fixtures/scout-team-context-v2090.json');
const compiled=()=>import('../../src/features/match/scout-team-context.ts');
function context(){const start=source.indexOf('/* VC2091_TEAM_CONTEXT_BEGIN */'),end=source.indexOf('/* VC2091_TEAM_CONTEXT_END */');const c={};vm.runInNewContext(source.slice(start,end),c);return c;}
const old={matches:(raw,normalize)=>(Array.isArray(raw)?raw:[]).map(normalize),active:raw=>Number(raw)||null,find:(records,id)=>records.find(m=>Number(m.id)===Number(id))||null,set:m=>m?.sets?.find(s=>Number(s.number)===Number(m.currentSet))||null,open:(matches,id)=>{const wanted=Number(id)||0;return wanted&&matches.some(x=>Number(x.id)===wanted&&x.status!=='finished')?wanted:null;}};
test('canonical source generates the exact synchronous runtime, with every migrated callsite accounted for',async()=>{
 const {generateTeamContext,rewriteTeamContext,names}=await import('../../scripts/generate-scout-team-context.mjs');
 assert.equal(generateTeamContext(root),5);assert.equal(names.length,5);
 const beforeSession=require('../../test-audit/fixtures/scouting-core-before-lazy-reports.cjs').restoreSessionBindings(source);
 for(const {after,count} of changes)assert.equal(beforeSession.split(after).length-1,count);
 assert.equal(changes.reduce((n,r)=>n+r.count,0),21);
 assert.throws(()=>rewriteTeamContext(root,source.replace('/* VC2091_TEAM_CONTEXT_BEGIN */','/* broken */')),/boundary/);
 assert.match(JSON.parse(read('package.json')).scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-scout-team-context.mjs'));
});
test('context queries preserve legacy coercion, references and finished-match eligibility across 600 generated cases',async()=>{
 const typed=await compiled(),generated=context();
 const values=[undefined,null,0,'0',1,'1',2,'2','',NaN,'invalid',-3,Infinity,true,false];
 for(let i=0;i<600;i++){
  const id=values[i%values.length],records=Array.from({length:i%9},(_,j)=>({id:values[(i+j*3)%values.length],status:j%3===0?'finished':'live'}));
  const sets=records.map(r=>({number:r.id})),m=i%13===0?null:{sets:i%11===0?null:sets,currentSet:id};
  const raw=i%7===0?null:records;
  for(const api of [typed,generated]){
   assert.strictEqual(api.scoutContextActiveId(id),old.active(id));
   assert.strictEqual(api.scoutContextFind(records,id),old.find(records,id));
   assert.strictEqual(api.scoutContextSet(m),old.set(m));
   assert.strictEqual(api.scoutContextOpenId(records,id),old.open(records,id));
   const normalized=api.scoutContextMatches(raw,x=>x);assert.equal(normalized.length,old.matches(raw,x=>x).length);
   if(raw)for(let j=0;j<raw.length;j++)assert.strictEqual(normalized[j],raw[j]);
  }
 }
});
test('team switches keep separate records and hydration calls normalize once per record in native order',async()=>{
 const typed=await compiled(),generated=context();
 const a=[{id:'4',status:'live'},{id:5,status:'finished'}],b=[{id:4,status:'finished'},{id:6,status:'live'}];
 for(const api of [typed,generated]){
  const trace=[],normalize=(m,i,all)=>{trace.push([m.id,i,all]);return {...m};};
  const first=api.scoutContextMatches(a,normalize),second=api.scoutContextMatches(b,normalize);
  assert.equal(trace.length,4);assert.strictEqual(trace[0][2],a);assert.strictEqual(trace[2][2],b);
  assert.equal(api.scoutContextOpenId(first,4),4);assert.equal(api.scoutContextOpenId(second,4),null);
  assert.strictEqual(api.scoutContextFind(first,4),first[0]);assert.strictEqual(api.scoutContextFind(second,4),second[0]);
  assert.notStrictEqual(first[0],a[0]);assert.notStrictEqual(first[0],second[0]);
  assert.throws(()=>api.scoutContextMatches(a,()=>{throw Error('normalize failed');}),/normalize failed/);
 }
});
