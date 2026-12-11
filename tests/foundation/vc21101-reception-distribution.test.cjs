'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
const engine=require('../../legacy-src/workspaces/analytics/189-vc1938-professional-data-engine.js.part');
const act=(team,skill,evaluation,extra={})=>({team,skill,evaluation,playerId:team==='ours'?(skill==='E'?'s':'a'):null,playerNumber:team==='ours'?7:9,...extra});
const row=(id,rotation,actions,winner='ours')=>({id,rotationBefore:rotation,opponentRotationBefore:6,servingBefore:'opponent',winner,lineupBefore:{ours:{p1:'s',p4:'a'},opponent:{p6:'#9 Rival'}},lineupRolesBefore:{ours:{p1:'Colocador'},opponent:{p6:'Colocador'}},actions});
const o=(...args)=>act('ours',...args),v=(...args)=>act('opponent',...args);
const match={id:'fixture',sets:[{number:1,rallies:[
 row('perfect',1,[o('R','#',{startZone:'5A',endZone:'3B'}),o('E','+'),o('A','#',{startZone:'4',attackCode:'X5'}),o('D','#'),o('A','#',{startZone:'3'})]),
 row('positive',2,[o('R','+',{startZone:'5B',endZone:'3'}),o('A','/',{startZone:'2',attackCode:'X6'})]),
 row('unknown',null,[o('R','',{startZone:'6'}),o('A','',{startZone:''})]),
 row('negative',3,[o('R','='),o('E','-')]),
 row('opponent',4,[v('R','#',{startZone:'1',endZone:'2A'}),v('E','+'),v('A','#',{startZone:'3'})],'opponent'),
 row('cross',5,[o('R','+'),v('B','+'),o('A','#')]),
 row('open',6,[o('R','#'),o('A','#')],null)
]}]};
const projection={base:engine.normalize(match)};
const filters=extra=>({...api.dvDefaults(),view:'reception',rotationBasis:'recorded',...extra});
const all=api.dvAttackEntries(projection,'ours',match);
const select=extra=>api.dvFilter(all,filters(extra));
const args=(state,team='ours')=>({space:'distribution',ctx:{match,team},projection,state});
test('only actual attacks after the preceding reception; partial scout E optional; no transition or open rally',()=>{
 const rows=select({phase:'dig'});assert.equal(rows.length,3);assert.deepEqual(rows.map(x=>x.receptionEval),['#','+','']);assert.equal(rows[1].explicitSet,false);assert.equal(rows[0].receptionOrigin,'Z5A');assert.equal(rows[0].receptionTarget,'Z3B');
});
test('reception zones match exact quadrant or whole zone without inventing target',()=>{
 assert.equal(select({receptionOrigin:'Z5'}).length,2);assert.equal(select({receptionOrigin:'Z5A'}).length,1);assert.equal(select({receptionTarget:'Z3'}).length,2);assert.equal(select({receptionTarget:'Z3B'}).length,1);assert.equal(select({receptionTarget:'Z6'}).length,0);assert.equal(select({reception:'unknown'}).length,1);
});
test('grade and P/R groups reconcile totals and preserve unknown position and unknown destination',()=>{
 const rows=select();const groups=api.dvReceptionGroups(rows,filters());assert.equal(groups.reduce((n,g)=>n+g.cases.length,0),3);for(const g of groups)assert.equal(g.rotations.reduce((n,r)=>n+r.cases.length,0),g.cases.length);
 const unknown=groups.find(g=>g.grade==='');assert.equal(unknown.rotations[0].rotation,null);const m=api.dvModel(unknown.cases,'zone');assert.equal(m.missing,1);assert.equal(m.metrics.eff,null);
 const p=api.dvReceptionGroups(rows,filters({rotationBasis:'setter'}));assert.equal(p[0].rotations[0].rotation,1);
});
test('grade/position/destination focus, evidence and CSV use the same cases',()=>{
 const state={dvSetter:filters()};const before=JSON.stringify(match);let result=api.render(args(state));assert.match(result.html,/Distribución condicionada por recepción/);assert.match(result.html,/Sin valoración R/);assert.equal(result.rallies.length,3);
 api.handleClick({...args(state),button:{dataset:{vc2132Cell:JSON.stringify({receptionGrade:'#',rotation:1,key:'Z4'})}}});result=api.render(args(state));assert.deepEqual(result.rallies.map(r=>r.nativeId),['perfect']);const csv=api.dvCSV(api.dvFocus(select(),state.dvSetter),state.dvSetter);assert.match(csv,/Origen R registrado/);assert.match(csv,/Z5A/);assert.doesNotMatch(csv,/Z5B/);assert.equal(JSON.stringify(match),before);
 api.handleChange({state,target:{dataset:{vc2132Filter:'receptionOrigin'},value:'Z5B'}});assert.equal(state.dvSetter.focus,null);assert.deepEqual(api.render(args(state)).rallies.map(r=>r.nativeId),['positive']);
});
test('opponent perspective and grade controls are isolated; switching view is safe',()=>{
 const rows=api.dvAttackEntries(projection,'opponent',match);assert.equal(api.dvFilter(rows,filters()).length,1);const state={dvSetter:filters()};api.render(args(state));api.handleChange({state,target:{dataset:{vc2132Grade:'#'},checked:true}});assert.equal(api.render(args(state)).rallies.length,1);api.handleClick({...args(state),button:{dataset:{vc2132View:'sequence'}}});assert.equal(state.dvSetter.view,'sequence');assert.equal(state.dvSetter.focus,null);
});
