'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const ts=require('typescript');
// Exercise the actual TypeScript source without depending on a stale domain bundle.
const compiled=new Map();
function loadTS(name){
 const filename=path.resolve(require('node:path').resolve(__dirname,'../..'),name);if(compiled.has(filename))return compiled.get(filename).exports;
 const module={exports:{}};compiled.set(filename,module);
 const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const requireLocal=specifier=>{
  assert.ok(specifier.startsWith('.'),'only local pure source dependencies');
  return loadTS(path.resolve(path.dirname(filename),specifier+'.ts'));
 };
 try{new Function('module','exports','require',source)(module,module.exports,requireLocal);}
 catch(error){compiled.delete(filename);throw error;}
 return module.exports;
}
// Synthetic reference match: all six grades, both teams, unknown serve/winner,
// an unfinished rally, and both sets. No real player or club information.
const {inspectLiveSetStatistics}=loadTS('src/features/analytics/live-statistics.ts');
const {inspectPlayerBoxscore}=loadTS('src/features/players/player-boxscore.ts');
const {attackEfficiency,sideOutBreakPoint}=loadTS('src/domain/statistics.ts');
const {calculateAnalysisPoints,evaluateAnalysisContacts}=loadTS('src/features/analytics/analysis-operations.ts');
const {emptyPhaseTotals,recordPhase,isRatedContact,isPositiveReception,summarizeReception,summarizeAttack}=loadTS('src/domain/statistical-rates.ts');
const make=(team,skill,evaluation,playerId=1)=>({team,skill,evaluation,playerId,playerNumberSnapshot:playerId});
const rally=(servingBefore,winner,rotationBefore,actions=[])=>({servingBefore,winner,rotationBefore,opponentRotationBefore:7-rotationBefore,actions});
const actions=['#','+','!','-','/','=','? ',null].flatMap(e=>['A','R'].map(s=>make('ours',s,e)));
const r=[rally('opponent','ours',1,actions),rally('opponent','opponent',1),rally('ours','ours',2,[make('opponent','A','#',2),make('opponent','R','+',2)]),rally('ours','opponent',2),rally('opponent',null,1),rally(null,'ours',3)];
const match={currentSet:1,sets:[{number:1,rallies:r},{number:2,rallies:[rally('ours','ours',1,[make('ours','A','#')])]}],liveRally:{actions:[make('ours','R','#'),make('ours','A','=')]}};

test('canonical grading, attack and reception summaries preserve empty, zero, negative and ungraded cases',()=>{
 for(const grade of ['#','+','!','-','/','='])assert.equal(isRatedContact(grade),true);
 for(const grade of [null,undefined,'','?',0,' #'])assert.equal(isRatedContact(grade),false);
 assert.equal(isPositiveReception('#'),true);assert.equal(isPositiveReception('+'),true);assert.equal(isPositiveReception('!'),false);
 assert.deepEqual(summarizeReception(0,0,0),{attempts:0,perfect:0,positive:0,positivePct:null,perfectPct:null});
 assert.deepEqual(summarizeReception(6,1,2),{attempts:6,perfect:1,positive:2,positivePct:33,perfectPct:17});
 assert.deepEqual(summarizeAttack(6,1,1,1),{attempts:6,kills:1,errors:1,blocked:1,efficiencyPct:-17});
 assert.equal(summarizeAttack(0,0,0,0).efficiencyPct,null);
 assert.equal(summarizeAttack(4,1,1,0).efficiencyPct,0);
});
test('phase counter preserves both confirmed and historic normalized policies for every server/winner pair',()=>{
 for(const target of ['ours','opponent'])for(const serving of ['ours','opponent',null,'bad'])for(const winner of ['ours','opponent',null,'bad'])for(const policy of ['confirmed','normalized']){
  const totals=emptyPhaseTotals();recordPhase(totals,serving,winner,target,policy);
  const valid=policy==='confirmed'?['ours','opponent'].includes(serving):!!serving;
  const winnerKnown=['ours','opponent'].includes(winner);
  assert.equal(totals.closed,1);assert.equal(totals.unknownServe,valid?0:1);
  for(const key of ['sideOut','breakPoint']){
   const eligible=valid&&(key==='breakPoint'?serving===target:serving!==target);
   assert.deepEqual(totals[key],{attempts:eligible&&(policy==='normalized'||winnerKnown)?1:0,won:eligible&&winner===target?1:0,unknown:eligible&&!winnerKnown?1:0});
  }
 }
});
test('the four active consumers preserve reference match statistics, rotation/team filters and provisional coverage',()=>{
 const before=JSON.stringify(match),live=inspectLiveSetStatistics(match),box=inspectPlayerBoxscore(match,{team:'ours',scope:'current',rotation:null}),domain=sideOutBreakPoint(r);
 assert.deepEqual(live.reception,{attempts:6,perfect:1,positive:2,positivePct:33,perfectPct:17});
 assert.deepEqual(box.players[0].receive,live.reception);assert.deepEqual(box.players[0].attack,live.attack);
 assert.equal(live.attack.efficiencyPct,-17);assert.equal(attackEfficiency(actions).efficiencyPct,-12);
 assert.equal(live.provisional.reception.perfect,2);assert.equal(live.provisional.attack.efficiencyPct,-29);
 assert.deepEqual(domain.sideOut,{attempts:2,won:1,percent:50,unknown:1});
 assert.deepEqual(domain.breakPoint,{attempts:2,won:1,percent:50,unknown:0});
 assert.deepEqual(live.sideOut,{attempts:2,successes:1,percent:50});
 assert.deepEqual(box.rotations[0].sideOut,{attempts:2,won:1,percent:50});
 assert.deepEqual(box.rotations[1].breakPoint,{attempts:2,won:1,percent:50});
 const opp=inspectPlayerBoxscore(match,{team:'opponent',scope:'current',rotation:5});
 assert.equal(opp.players[0].attack.efficiencyPct,100);assert.equal(opp.rotations[4].sideOut.percent,50);
 assert.equal(inspectPlayerBoxscore(match,{team:'ours',scope:'match',rotation:null}).players[0].attack.attempts,7);
 const normalized=r.map(x=>({...x,closed:true,serving:x.servingBefore}));
 normalized.push({closed:false,serving:'ours',winner:'ours'});
 assert.deepEqual(calculateAnalysisPoints(normalized,'ours'),{closed:6,unknownServe:1,k1:{n:3,won:1,pct:33.3},k2:{n:2,won:1,pct:50}});
 const rated=evaluateAnalysisContacts(actions.filter(x=>x.evaluation!=='? ').map(x=>({...x,evaluation:x.evaluation||null})));
 assert.equal(rated.efficiency,-16.7);assert.equal(rated.missing,1);
 assert.equal(JSON.stringify(match),before);
});
test('zero recorded attempts are null, not zero percent; unknown winner never becomes a confirmed loss',()=>{
 const m={currentSet:1,sets:[{number:1,rallies:[rally('opponent',null,1)]}],liveRally:{actions:[]}};
 const live=inspectLiveSetStatistics(m),box=inspectPlayerBoxscore(m,{team:'ours',scope:'current',rotation:null});
 assert.equal(live.sideOut.percent,null);assert.equal(box.rotations[0].sideOut.percent,null);
 assert.deepEqual(sideOutBreakPoint(m.sets[0].rallies).sideOut,{attempts:0,won:0,percent:null,unknown:1});
 assert.equal(calculateAnalysisPoints([{closed:true,serving:'opponent',winner:null}],'ours').k1.pct,0);
});

const {calculateWorksheetMetrics}=loadTS('src/features/analytics/analysis-operations.ts');
const {installAnalysisOperationsBridge}=loadTS('src/features/analytics/analysis-operations-runtime.ts');
const worksheet=require('../../legacy-src/workspaces/reports/200-vc19318-worksheets-reports-pro.js.part');
test('shared worksheet tallies preserve every legacy metric, denominator and rounding on mixed samples',()=>{
 const inputs=['#','+','!','-','/','=','?',null,undefined,'',0,1,' #'];
 const all=['A','R','S','E','D','B','F','C',null].flatMap(skill=>inputs.map(evaluation=>({skill,evaluation})));
 const samples=[[],all,...all.map(c=>[c]),...Array.from({length:80},(_,i)=>all.filter((_,j)=>(j*7+i*13)%31<i%31))];
 for(const sample of samples){const before=JSON.stringify(sample);assert.deepEqual(calculateWorksheetMetrics(sample),worksheet.metrics(sample));assert.equal(JSON.stringify(sample),before);}
 assert.equal(calculateWorksheetMetrics([{skill:'A',evaluation:null}]).ATTACK_EFF,null);
 assert.equal(calculateWorksheetMetrics([{skill:'A',evaluation:'='}]).ATTACK_EFF,-100);
});
test('worksheet table, formulas, charts and evidence share the same typed bridge with exact classic fallback',()=>{
 const bridge=installAnalysisOperationsBridge({performance:{now:()=>0}});let calls=0;
 const context={worksheetMetrics:rows=>{calls++;return bridge.worksheetMetrics(rows);}};
 const rallies=[{key:'r1',set:1,ownRotation:1,winner:'ours',closed:true,serving:'opponent'},{key:'r2',set:2,ownRotation:6,winner:'opponent',closed:true,serving:'ours'}];
 const contacts=['#','+','/','=',null].map((evaluation,i)=>({key:'c'+i,rallyKey:i<3?'r1':'r2',team:'ours',skill:'A',player:i<3?'7':'9',evaluation,set:i<3?1:2}));
 contacts.push({key:'rival',rallyKey:'r1',team:'opponent',skill:'A',player:'7',evaluation:'#',set:1});
 for(const [i,r] of rallies.entries()){r.index=i+1;r.contacts=contacts.filter(c=>c.rallyKey===r.key);}
 const projection={base:{rallies,contacts}},before=JSON.stringify(projection);
 const cfg={...worksheet.defaultConfig(),skill:'A',group:'player',columns:['N','EVAL','ATTACK_EFF']};
 assert.deepEqual(worksheet.calc(projection,'ours',cfg,context),worksheet.calc(projection,'ours',cfg));assert.ok(calls>0);
 const f=worksheet.chartFormula({mode:'stat',skill:'A',metric:'ATTACK_EFF'}),cells={A1:f,B1:f};
 const prev=calls;const evaluated=worksheet.evaluateSheet(cells,projection,'ours',context);assert.deepEqual(evaluated,worksheet.evaluateSheet(cells,projection,'ours'));assert.equal(calls-prev,1);assert.deepEqual(evaluated.evidence.A1,['r1','r2']);
 const chart={type:'column',group:'set',series:[{mode:'stat',skill:'A',metric:'ATTACK_EFF'}]};const prior=calls;assert.deepEqual(worksheet.chartModel(chart,projection,'ours',context),worksheet.chartModel(chart,projection,'ours'));assert.ok(calls>prior);
 const w={VC_ANALYSIS_OPERATIONS_20525:context};const state={};const n=calls;
 assert.equal(worksheet.render({space:'worksheets',ctx:{team:'ours'},projection,state,win:w}).html,worksheet.render({space:'worksheets',ctx:{team:'ours'},projection,state:{}}).html);assert.ok(calls>n);
 assert.equal(JSON.stringify(projection),before);
});
