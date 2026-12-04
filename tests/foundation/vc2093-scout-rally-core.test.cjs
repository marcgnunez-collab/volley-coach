'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
const source=read('021-core-scouting-v150-monolithic.js');
const old=require('../../test-audit/fixtures/scout-rally-core-v2092.json');
const begin='/* VC2093_RALLY_BEGIN */',end='/* VC2093_RALLY_END */';
const block=source.slice(source.indexOf(begin),source.indexOf(end)+end.length);
function harness(code,mode){
 const match={status:'live'},set={scoreUs:0,scoreOpponent:0,rallies:[]};let calls=0,active=match;
 const trace=[],pending=[];
 const window={scoutAwardPoint(w){calls++;if(mode==='none')return false;if(mode==='before')throw Error('before');if(w==='ours')set.scoreUs++;else set.scoreOpponent++;if(mode==='partial')throw Error('partial');set.rallies.push({winner:w});if(mode==='switch')active={...match};if(mode==='after')throw Error('after');},scoutUndoRally(){calls++;const r=set.rallies.pop();if(r?.winner==='ours')set.scoreUs--;else if(r)set.scoreOpponent--;}};
 const ctx={window,v857SelectedMatch:()=>match,scoutActive:()=>active,v857Set:()=>set,scoutSet:()=>set,v857Score:s=>({us:s.scoreUs,op:s.scoreOpponent}),v857RallyCount:s=>s.rallies.length,v857Status:(m,l)=>trace.push(l),v857Refresh:()=>trace.push('refresh'),console:{error:()=>{}},setTimeout:f=>pending.push(f)};
 if(mode==='stale')active={...match};if(mode==='closed')set.finished=true;
 if(mode==='finished')match.status='finished';
 vm.runInNewContext(code,ctx);
 const result=window.scoutAwardPoint('ours'),duplicate=window.scoutAwardPoint('ours');
 assert.equal(duplicate,false);assert.ok(calls<=1);
 while(pending.length)pending.shift()();
 return {result,calls,score:set.scoreUs,rallies:set.rallies.length,trace,diag:JSON.parse(JSON.stringify(window.VC_RALLY_CONTROLLER_DIAGNOSTICS_20580()))};
}
test('all six canonical blocks regenerate exactly, missing markers fail and retired globals cannot install automatically',async()=>{
 const {generateRallyCore,rewriteRallyCore}=await import('../../scripts/generate-scout-rally-core.mjs');
 assert.equal(generateRallyCore(root),6);assert.equal(rewriteRallyCore(root,source),source);
 assert.throws(()=>rewriteRallyCore(root,source.replace(begin,'/* broken */')), /boundary/);
 assert.match(JSON.parse(read('package.json')).scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-scout-rally-core.mjs'));
 for(const name of ['VC_RALLY_COMMAND_LANE_20579','VC_RALLY_CONTROLLER_20580','VC_NATIVE_SCORE_RULES_20581'])assert.ok(!source.includes('window.'+name));
});
test('generated production controller is equivalent to canonical typed controller under nine success/failure scenarios',async()=>{
 // Load the actual TS source, not a stale compiled bundle; build the comparison
 // harness with the historical Vite-primary controller as the reference.
 const ts=require('typescript');
 const lane=read('src/features/match/scout-rally-command-lane.ts').replace(/^export /gm,'');
 const controller=read('src/features/match/scout-rally-controller.ts').replace(/^import[\s\S]*?from '\.\/scout-rally-command-lane';\n/m,'').replace(/^export /gm,'');
 const js=ts.transpileModule(lane+'\n'+controller,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
 const original=js+'\nwindow.VC_RALLY_CONTROLLER_20580={VERSION:"20.5.80",nativeOnly:true,singleNativeWriter:true,create:createLiveRallyController};\n'+old.controller;
 for(const mode of ['ok','none','before','partial','after','switch','stale','closed','finished']){
  assert.deepEqual(harness(block,mode),harness(original,mode),mode);
 }
});
test('generated score helpers preserve historical score and rotation results across normalized sets',()=>{
 const names=Object.keys(old.score),ctx={window:{},SCOUT_POS:['p1','p2','p3','p4','p5','p6'],scoutArr:x=>Array.isArray(x)?x:[],scoutNormalizeLineup:structuredClone,vcEnsureProMatch:()=>{},vcPlayerRole:()=> 'Central'};
 const run=code=>{const c={...ctx};vm.runInNewContext(code,c);return c;};
 const before=run(Object.values(old.score).join('\n')),after=run(names.map(n=>source.split('\n').find(l=>l.startsWith('function '+n+'('))).join('\n'));
 for(const number of [1,2,3,4,5,'5',undefined])for(let us=0;us<=35;us++)for(let opponent=0;opponent<=35;opponent++){
  const set={number,scoreUs:us,scoreOpponent:opponent};assert.equal(after.scoutSetHasWinner(set),before.scoutSetHasWinner(set));
 }
 for(let i=0;i<36;i++){
  const sets=Array.from({length:i%6},(_,n)=>({finished:(n+i)%3!==0,winner:(n+i)%2?'ours':'opponent'}));assert.equal(JSON.stringify(after.scoutSetsScore({sets})),JSON.stringify(before.scoutSetsScore({sets})));
  const lineup={ours:{p1:1,p2:2,p3:3,p4:4,p5:5,p6:6},opponent:{p1:7,p2:8,p3:9,p4:10,p5:11,p6:12}};
  const team=i%2?'ours':'opponent',dir=[-1,0,1][i%3];assert.equal(JSON.stringify(after.scoutRotateTeamLineup(lineup,team,dir)),JSON.stringify(before.scoutRotateTeamLineup(lineup,team,dir)));
 }
});

test('native scoring and undo cannot re-enter each other, even via synchronous UI callbacks',()=>{
 const match={status:'live'},set={scoreUs:1,scoreOpponent:0,rallies:[{winner:'ours'}]},pending=[];
 const nested=[],window={
  scoutAwardPoint(w){nested.push(window.scoutUndoRally());set.scoreUs++;set.rallies.push({winner:w});},
  scoutUndoRally(){nested.push(window.scoutAwardPoint('ours'));set.rallies.pop();set.scoreUs--;}
 };
 const ctx={window,v857SelectedMatch:()=>match,scoutActive:()=>match,v857Set:()=>set,scoutSet:()=>set,
  v857Score:s=>({us:s.scoreUs,op:s.scoreOpponent}),v857RallyCount:s=>s.rallies.length,
  v857Status:()=>{},v857Refresh:()=>{},console:{error:()=>{}},setTimeout:f=>pending.push(f)};
 vm.runInNewContext(block,ctx);
 assert.equal(window.scoutAwardPoint('ours'),true);assert.deepEqual(nested,[false]);
 assert.equal(set.scoreUs,2);assert.equal(set.rallies.length,2);
 // The opposite command remains available after the synchronous operation,
 // without requiring the same-kind double-click cooldown to expire.
 assert.equal(window.scoutUndoRally(),true);assert.deepEqual(nested,[false,false]);
 assert.equal(set.scoreUs,1);assert.equal(set.rallies.length,1);
 assert.equal(window.VC_RALLY_CONTROLLER_DIAGNOSTICS_20580().nativeDispatches,2);
 assert.equal(window.VC_RALLY_CONTROLLER_DIAGNOSTICS_20580().busyRejected,2);
 pending.splice(0).forEach(f=>f());
 assert.equal(window.scoutAwardPoint('ours'),true);
});
