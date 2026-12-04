'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
const core=read('021-core-scouting-v150-monolithic.js');
const old=require('../../test-audit/fixtures/scout-command-lanes-v2091.json');
const first=core.indexOf('/* V20.5.75 · Typed orchestration'),last=core.indexOf('function v857StampVideo',first);
assert.ok(first>=0&&last>first);
const current=core.slice(first,last);
function historical(source){
 for(const id of ['DIRECT','REGISTER']){
  const begin=`/* VC2092_COMMAND_${id}_BEGIN */`,end=`/* VC2092_COMMAND_${id}_END */`;
  const a=source.indexOf(begin),b=source.indexOf(end,a),prefix=id==='REGISTER'?'  v20575RegistrationStats.native++;\n':'';
  assert.ok(a>=0&&b>a);assert.equal(source.slice(a-prefix.length,a),prefix);
  source=source.slice(0,a-prefix.length)+old[id]+source.slice(b+end.length);
 }
 return source;
}
function harness(source,options){
 const action={skill:'A',code:options.code,videoTime:11.5,endCone:4},set={finished:!!options.closed},m={status:options.finished?'finished':'live',currentSet:1,liveRally:{actions:[]}},other={...m};
 let active=m,activeSet=set;const trace=[];
 const context={window:{},Error,alert:msg=>trace.push(['alert',msg]),scoutActive:()=>active,scoutSet:()=>activeSet,
  scoutArr:v=>Array.isArray(v)?v:[],v857LiveCount:m=>m.liveRally.actions.length,v857Preprocess:r=>String(r||'').trim(),v857CheckedGuard:e=>e,
  v857PrepareNativeOnce(){trace.push(['parse']);if(options.parseThrow)throw Error('parse failure');if(options.stale)active=other;if(options.staleSet)activeSet={finished:false};return options.bad?{error:'bad code'}:{action};},
  scoutPushAction(candidate){trace.push(['push',candidate===action]);if(options.throwBefore)throw Error('before write');if(!options.noMutation)m.liveRally.actions.push(candidate);if(options.throwAfter)throw Error('after write');return !options.decline;}};
 vm.runInNewContext(source,context);if(options.preStale)active=other;
 let result;try{result=options.direct?context.v20576CommitDirectAction(action,m,set):context.v857RegisterRaw(options.code,m);}catch(error){result={thrown:error.message};}
 if(result?.ok){assert.strictEqual(result.match,m);assert.strictEqual(result.action,action);}
 assert.ok(trace.filter(t=>t[0]==='push').length<=1,'never dispatch twice');assert.ok(trace.filter(t=>t[0]==='parse').length<=1,'never parse twice');
 return JSON.parse(JSON.stringify({result,trace,count:m.liveRally.actions.length,direct:context.window.VC_SCOUT_DIRECT_DIAGNOSTICS_20576(),registration:context.window.VC_SCOUT_REG_LANE_DIAGNOSTICS_20575()}));
}
test('canonical command blocks exactly generated from typed lanes and prebuild rejects drift',async()=>{
 const {generateCommands,rewriteCommands,routes}=await import('../../scripts/generate-scout-command-core.mjs');
 assert.equal(generateCommands(root),2);assert.equal(routes.length,2);assert.equal(rewriteCommands(root,core),core);
 assert.throws(()=>rewriteCommands(root,core.replace('/* VC2092_COMMAND_DIRECT_BEGIN */','/* damaged */')),/boundary/);
 assert.match(JSON.parse(read('package.json')).scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-scout-command-core.mjs'));
 const entry=read('src/vc2055-entry.ts');for(const name of ['installScoutRegistrationLane','installScoutDirectActionLane']){assert.ok(!entry.includes(`${name}(window)`));assert.ok(entry.includes(`export {${name}}`));}
});
test('synchronous quick code and direct action preserve historical outcomes, identity, diagnostics and single dispatch',()=>{
 const original=historical(current);
 const cases=[{}, {bad:true},{stale:true},{staleSet:true},{preStale:true},{closed:true},{finished:true},{parseThrow:true},{throwBefore:true},{throwAfter:true},{noMutation:true},{decline:true},{decline:true,noMutation:true}];
 let count=0;
 for(const direct of [false,true])for(const code of ['7A#',' 8s+ ','R12A#','', '7E+:PIPE','7D-'])for(const variant of cases){
  const options={direct,code,...variant};assert.deepEqual(harness(current,options),harness(original,options),JSON.stringify(options));count++;
 }
 assert.equal(count,156);
});
