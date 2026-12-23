'use strict';
// V21.30.0: the indoor regulation of the scouting profile closes sets, the match and warns on substitutions (DV4 p. 30).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const lines=read('021-core-scouting-v150-monolithic.js').split('\n');
const exact=marker=>lines.find(line=>line.startsWith(marker));
function harness(rule){
 const ctx={globalThis:{},Number,Math,Object,Array};
 if(rule)ctx.globalThis.VC_SCOUT_SET_TARGET_21300=n=>Number(n)===rule.sets?rule.decider:rule.points;
 vm.runInNewContext([exact('function scoutSetTarget('),exact('function scoutSetHasWinner(')].join('\n'),ctx);
 return ctx;
}
test('the generated native rules read the regulation and keep 25/15 by default',()=>{
 const base=harness();
 assert.deepEqual([1,4,5].map(n=>base.scoutSetTarget(n)),[25,25,15]);
 const short=harness({sets:3,points:21,decider:15});
 assert.deepEqual([1,2,3].map(n=>short.scoutSetTarget(n)),[21,21,15]);
 assert.equal(short.scoutSetHasWinner({number:1,scoreUs:21,scoreOpponent:19}),true);
 assert.equal(short.scoutSetHasWinner({number:1,scoreUs:21,scoreOpponent:20}),false);
 const bad=harness({sets:5,points:0,decider:15});assert.equal(bad.scoutSetTarget(1),25);
 const ctx={globalThis:{VC_SCOUT_SET_TARGET_21300:()=>null},Number,Math};vm.runInNewContext(exact('function scoutSetTarget('),ctx);assert.equal(ctx.scoutSetTarget(5),15);
});
test('typed projections and writers use the same regulation',async()=>{
 const rb=fs.readFileSync('src/domain/rally-boundaries.ts','utf8');
 assert.match(rb,/VC_SCOUT_REGULATION_21300/);assert.match(rb,/Math\.ceil\(rule\.sets\/2\)/);
 for(const f of ['src/features/scouting/engine/native-rally-writer.mjs','src/features/scouting/engine/native-finalization-writer.mjs']){
  const s=fs.readFileSync(f,'utf8');assert.ok(!s.includes('sets.us>=3||sets.opponent>=3'),f);assert.match(s,/VC_SCOUT_SETS_TO_WIN_21300/);
 }
 const sets=3,need=Math.ceil(sets/2);assert.equal(need,2);
});
test('the console publishes the indoor regulation and guards the substitution limit',()=>{
 const pc=fs.readFileSync('src/features/scouting/workspace/pro-console.mjs','utf8');
 assert.match(pc,/win\.VC_SCOUT_REGULATION_21300=indoorRegulation/);assert.match(pc,/VC_SCOUT_SET_TARGET_21300=n=>/);assert.match(pc,/Math\.ceil\(r\.sets\/2\)/);
 assert.match(pc,/done>=rule\.substitutions&&!win\.confirm/);
 assert.match(pc,/guardSubstitutionLimit\(\);/);
});
test('closing the scouting offers to review errors first, and Supr deletes from the code list',()=>{
 const pc=fs.readFileSync('src/features/scouting/workspace/pro-console.mjs','utf8');
 assert.match(pc,/report\.errors>0&&win\.confirm/);assert.match(pc,/guardCloseScouting\(\);/);
 const list=fs.readFileSync('216-vc20241-data-volley-layout-refinement.js','utf8');
 assert.match(list,/\['delete','Eliminar en editor','Supr'/);assert.match(list,/e\.key==='Delete'/);
});
test('practice: training opponent in the team database and Alt+F focuses the court',async()=>{
 const sheets=fs.readFileSync('src/features/scouting/workspace/match-sheets.mjs','utf8');
 assert.match(sheets,/'Entrenamiento \(Practice\)'/);
 const {PRESET_SHORTCUTS,remapDefaults,validateRemap}=await import('../../src/features/scouting/engine/keyboard-remap.mjs');
 assert.ok(PRESET_SHORTCUTS.some(([k])=>k==='Alt+F'));
 const t=remapDefaults();t.rows.push({kind:'command',value:'endLeft',key:{code:'KeyF',alt:true}});assert.match(validateRemap(t).error,/atajo fijo/);
});
