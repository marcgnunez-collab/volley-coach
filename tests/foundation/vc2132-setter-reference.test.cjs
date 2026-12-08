'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
const engine=require('../../legacy-src/workspaces/analytics/189-vc1938-professional-data-engine.js.part');
const a=(skill,evaluation,extra={})=>({team:'ours',skill,evaluation,playerId:skill==='E'?'s1':skill==='A'?'a1':'r1',playerNameSnapshot:skill==='A'?'Same <name>':'Player',playerNumber:skill==='E'?3:skill==='A'?12:7,...extra});
const r=(id,rotationBefore,actions,extra={})=>({id,rotationBefore,opponentRotationBefore:6,servingBefore:'opponent',winner:'ours',lineupBefore:{ours:{p2:'a1',p3:'a2',p1:'s1'},opponent:{p4:'#9 · Rival'}},lineupRolesBefore:{ours:{p1:'Colocador'},opponent:{}},actions,...extra});
const match={id:'M',sets:[{number:1,rallies:[
 r('one',1,[a('R','#'),a('E','+',{setterCall:'K1'}),a('A','#',{startZone:'3',dvSetType:'F',attackCode:'X5',attackTempo:'Q'})]),
 r('two',1,[a('R','+'),a('A','/',{startZone:'4',playerId:'a2',dvSetType:'C'})]),
 r('three',1,[a('R','!'),a('E','-',{setterCall:'K2',dvSetType:'S'}),a('A','=',{playerId:'a1',setterCall:'K7',dvSetType:'C'})]),
 r('four',6,[a('R','#'),a('E','-',{setterCall:'K1',dvSetType:'P'}),a('A','#',{team:'opponent',playerId:null,playerNumber:9,startZone:'8'})]),
 r('five',6,[a('D','+'),a('E','+',{setterCall:'K1'}),a('A','+',{startZone:'8'}),a('D','#'),a('A','#',{startZone:'5'})]),
 r('six',null,[a('F','+'),a('A','#',{startZone:'9'})]),
 r('open',2,[a('R','#'),a('A','#')],{winner:null})]}]};
const projection={base:engine.normalize(match)};
const rows=api.dvAttackEntries(projection,'ours',match);
const select=(f={})=>api.dvFilter(rows,{...api.dvDefaults(),...f});
const args=(state={})=>({space:'distribution',ctx:{team:'ours',match},projection,state});
test('attack sample counts a partial scout even without E, and excludes opponent and open rallies',()=>{
 assert.equal(rows.length,6);assert.equal(rows[1].explicitSet,false);assert.equal(rows[1].setterId,'');assert.equal(select().length,3);assert.equal(select({phase:'dig'}).length,2);assert.equal(select({phase:'freeball'}).length,1);assert.equal(select({phase:''}).length,6);assert.equal(rows[2].callConflict,true);assert.equal(rows[2].callCode,'');assert.equal(rows[2].attackType,'');
});
test('one attack per row, historic position distinct from attack origin, player ID distinct despite equal names',()=>{
 assert.equal(new Set(rows.map(e=>e.key)).size,rows.length);assert.equal(rows[0].attackZone,3);assert.equal(rows[0].attackerPosition,'P2');assert.equal(rows[1].attackerPosition,'P3');assert.notEqual(rows[0].attackerId,rows[1].attackerId);assert.equal(select({setter:'id:s1'}).length,2);assert.equal(select({reception:'positive'}).length,2);
 const rival=api.dvAttackEntries(projection,'opponent',match);assert.equal(rival.length,1);assert.equal(rival[0].attackerPosition,'P4');assert.equal(rival[0].rotation,6);assert.equal(rival[0].explicitSet,false);
});
test('denominators include unknown destinations, efficiency uses only rated A',()=>{
 const m=api.dvModel(select(),'zone');assert.equal(m.n,3);assert.equal(m.missing,1);assert.equal(m.cells.find(c=>c.key==='Z3').use,33.3);assert.equal(m.metrics.eff,-33.3);assert.equal(api.dvModel([],'zone').cells[0].use,null);
 const pos=api.dvModel(select(),'position');assert.equal(pos.cells.find(c=>c.key==='P2').n,2);assert.equal(pos.cells.find(c=>c.key==='P3').n,1);
});
test('calls without attack are separate cases, conflict not guessed, no duplicated linked E',()=>{
 const cases=api.dvAttackEntries(projection,'ours',match,true);assert.equal(cases.length,7);const orphan=cases.find(e=>!e.attack);assert.equal(orphan.callCode,'K1');assert.equal(orphan.attackType,'P');assert.equal(orphan.rotation,6);const m=api.dvModel(cases,'type');assert.equal(m.metrics.attack,6);assert.equal(m.metrics.rated,6);assert.equal(m.n,7);
});
test('precise rotation/zone and call filters preserve evidence and CSV fields',()=>{
 const state={};let result=api.render(args(state));assert.match(result.html,/Referencia DV4/);assert.match(result.html,/N = 3/);assert.equal(result.rallies.length,3);
 assert.equal(api.handleClick({...args(state),button:{dataset:{vc2132Cell:JSON.stringify({rotation:1,key:'Z3'})}}}).handled,true);result=api.render(args(state));assert.equal(result.rallies.length,1);assert.equal(result.rallies[0].nativeId,'one');assert.match(result.html,/Selección: 1 casos/);
 const csv=api.dvCSV(api.dvFocus(select(),state.dvSetter));assert.match(csv,/Posición histórica/);assert.match(csv,/"P2"/);assert.doesNotMatch(csv,/"P3"/);
 api.handleChange({state,target:{dataset:{vc2132Filter:'dimension'},value:'position'}});assert.equal(state.dvSetter.focus,null);assert.equal(api.render(args(state)).rallies.length,3);
});
test('call view supports joint/individual courts and explicit local routes, with escaping',()=>{
 const state={dvSetter:{...api.dvDefaults(),view:'calls',dimension:'type',paths:true}};const win={VC_SCOUT_SPEED_2021:{readCalls:()=>({rows:[{code:'K1',path:'6>3',label:'<route>'}]})}};let result=api.render({...args(state),win});assert.match(result.html,/Todas las llamadas/);assert.match(result.html,/&lt;route&gt;/);assert.match(result.html,/recorrido previsto/);assert.match(result.html,/Sin ataque registrado/);assert.doesNotMatch(result.html,/<route>/);
 api.handleChange({state,target:{dataset:{vc2132Filter:'callLayout'},value:'combined'}});result=api.render({...args(state),win});assert.doesNotMatch(result.html,/Recorrido previsto del central/);
});
test('switching legacy view and switching match/team remain safe and data is read-only',()=>{
 const before=JSON.stringify(match),state={};api.render(args(state));api.handleClick({...args(state),button:{dataset:{vc2132Action:'legacy'}}});assert.match(api.render(args(state)).html,/Distribución referencia DV4/);api.handleClick({...args(state),button:{dataset:{vc2132Action:'open'}}});assert.match(api.render(args(state)).html,/Referencia DV4/);assert.equal(JSON.stringify(match),before);
});
test('arbitrary reception combinations are explicit and replace presets',()=>{
 const state={};api.render(args(state));for(const grade of ['#','!'])api.handleChange({state,target:{dataset:{vc2132Grade:grade},checked:true}});
 assert.equal(api.dvFilter(rows,state.dvSetter).length,2);assert.equal(state.dvSetter.reception,'');api.handleChange({state,target:{dataset:{vc2132Filter:'reception'},value:'positive'}});assert.equal(state.dvSetter.receptionGrades.length,0);assert.equal(api.dvFilter(rows,state.dvSetter).length,2);
});
test('typed production normalization and global filters use the same observed cases',()=>{
 const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),cache=new Map();
 function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const out=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',out)(m,m.exports,x=>load(path.resolve(path.dirname(file),x+'.ts')));return m.exports;}
 const data=load('src/features/analytics/analysis-normalizer.ts').normalizeAnalysisMatch(match),base=load('src/features/analytics/analysis-operations.ts').filterAnalysis(data,{team:'ours',set:1,rotation:1,phase:'K1'});
 const typed=api.dvAttackEntries({base},'ours',match);assert.deepEqual(typed.map(x=>[x.key,x.phase,x.setterId,x.attackerPosition,x.attackZone]),rows.filter(x=>x.rotation===1).map(x=>[x.key,x.phase,x.setterId,x.attackerPosition,x.attackZone]));
});
