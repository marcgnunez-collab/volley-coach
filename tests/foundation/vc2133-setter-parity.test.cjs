'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
const engine=require('../../legacy-src/workspaces/analytics/189-vc1938-professional-data-engine.js.part');
const action=(skill,evaluation,extra={})=>({team:'ours',skill,evaluation,playerId:skill==='E'?'s1':skill==='A'?'a1':'r1',playerNameSnapshot:skill==='E'?'Setter':skill==='A'?'Attacker':'Receiver',...extra});
const rally=(id,actions,extra={})=>({id,rotationBefore:1,opponentRotationBefore:6,servingBefore:'opponent',winner:'ours',lineupBefore:{ours:{p1:'a2',p2:'a1',p3:'s1'},opponent:{p6:'#9 · Rival'}},lineupRolesBefore:{ours:{p3:'Colocador'},opponent:{p6:'Setter'}},actions,...extra});
const R=(g)=>action('R',g),E=(g,extra)=>action('E',g,extra),A=(g,extra)=>action('A',g,extra);
const match={id:'parity',sets:[{number:1,rallies:[
 rally('attack',[R('-'),E('+',{setterCall:'K1',contactZone:'3A'}),A('#',{dvSetType:'F',startZone:'4',blockers:'2'})]),
 rally('poor',[R('/'),E('/',{setterCall:'K1',dvSetType:'C'})],{winner:'opponent'}),
 rally('error',[R('='),E('=',{setterCall:'K2'})],{winner:'opponent'}),
 rally('coded',[R('#'),E('-',{setterCall:'K2',dvSetType:'-'})],{winner:'opponent'}),
 rally('interrupted',[R('/'),E('!',{setterCall:'K3'}),E('#',{setterCall:'K1'}),A('+',{dvSetType:'P',blockers:'0'})]),
 rally('partial',[R('+'),A('=',{startZone:'3',dvSetType:'C'})],{lineupRolesBefore:{ours:{p3:'Colocador'},opponent:{}}}),
 rally('unknown',[R('#'),A('/',{startZone:'2',dvSetType:'B'})],{lineupRolesBefore:null}),
 rally('onlyE',[R('#'),E('#',{startZone:'2B',setTarget:'4'})]),
 rally('ambiguous',[R('#'),E('+'),A('!',{dvSetType:'S'})],{lineupRolesBefore:{ours:{p1:'Colocador',p3:'Colocador'}}})
]}]};
const projection={base:engine.normalize(match)};
const args=(state={})=>({space:'distribution',ctx:{team:'ours',match},projection,state});
const defaults=(v={})=>({...api.dvDefaults(),...v});
const getRows=(f)=>api.dvViewRows(projection,'ours',match,f);
const byId=(rows,id)=>rows.filter(e=>e.rallyKey.includes('id:'+id));

test('P is historic setter position, not stored R; partial scouting uses nominal identity only when explicitly selected',()=>{
 const f=defaults(),rows=getRows(f),first=byId(rows,'attack')[0],partial=byId(rows,'partial')[0],unknown=byId(rows,'unknown')[0],ambiguous=byId(rows,'ambiguous')[0];
 assert.equal(f.rotationBasis,'setter');assert.equal(first.rotation,1);assert.equal(first.setterPosition,3);assert.equal(api.dvRotation(first,f),3);assert.equal(api.dvRotation(first,defaults({rotationBasis:'recorded'})),1);
 assert.equal(partial.setterId,'');assert.equal(partial.onCourtSetterId,'id:s1');assert.equal(unknown.setterPosition,null);assert.equal(ambiguous.setterPosition,null);
 assert.ok(!api.dvFilter(rows,defaults({setter:'id:s1'})).includes(partial));assert.ok(api.dvFilter(rows,defaults({setter:'id:s1',setterScope:'lineup'})).includes(partial));
 assert.equal(api.dvFocus(rows,defaults({focus:{rotation:3}})).length,3);assert.equal(api.dvFocus(rows,defaults({focus:{rotation:null}})).length,2);
 const raw=match.sets[0].rallies[0],r=projection.base.rallies[0];assert.equal(api.dvHistoricalSetter(r,'opponent',match).key,'dorsal:9');
 const bad=structuredClone(match);bad.sets[0].rallies[0].lineupBefore.opponent.p1='#09 · Another';assert.equal(api.dvHistoricalSetter(r,'opponent',bad).position,null);assert.equal(raw.lineupBefore.opponent.p6,'#9 · Rival');
});
test('negative reception is not inferred from R- or a missing contact; explicit category and optional observed candidates are separate',()=>{
 const f=defaults({view:'calls',dimension:'outcome'}),rows=getRows(f),selected=rows.filter(e=>e.callCode);
 assert.equal(byId(rows,'attack')[0].outcomeType,'F');assert.equal(byId(rows,'attack')[0].negativeCandidate,false);
 assert.equal(byId(rows,'poor')[0].negativeCandidate,true);assert.equal(byId(rows,'poor')[0].outcomeType,'');assert.equal(byId(rows,'coded')[0].outcomeType,'-');
 assert.equal(byId(rows,'interrupted').length,2);assert.ok(byId(rows,'interrupted').every(e=>!e.negativeCandidate));
 const m=api.dvModel(selected,'outcome');assert.equal(m.n,6);assert.equal(m.metrics.attack,2);assert.equal(m.cells.find(c=>c.key==='-').n,1);assert.equal(m.missing,3);
 const approximate=api.dvFilter(getRows({...f,negativePolicy:'observed'}),{...f,callCodes:['K1','K2','K3']});const am=api.dvModel(approximate,'outcome');assert.equal(am.cells.find(c=>c.key==='-').n,3);assert.equal(am.metrics.rated,2);assert.equal(am.missing,1);
 assert.equal(api.dvFilter(rows,{...f,callCodes:['K2']}).length,2);
});
test('standalone E view includes all explicit sets even when no A or K; execution and target zones and recorded blocks remain distinct',()=>{
 const f=defaults({view:'sets',dimension:'setterZone'}),rows=getRows(f);assert.equal(rows.length,8);
 const only=byId(rows,'onlyE')[0],first=byId(rows,'attack')[0];assert.equal(only.explicitSet,true);assert.equal(only.attack,null);assert.equal(only.setterZone,2);assert.equal(only.setterTarget,4);assert.equal(first.setterZone,3);assert.equal(first.blockers,'2');
 assert.equal(api.dvModel(rows,'setterZone').cells.find(c=>c.key==='Z2').n,1);assert.equal(api.dvFilter(rows,{...f,setGrade:'#'}).length,2);assert.equal(api.dvFilter(rows,{...f,blockers:'0'}).length,1);assert.equal(api.dvFilter(rows,{...f,blockers:'2'}).length,1);
 const s=api.dvSetStats(rows);assert.equal(s.total,8);assert.equal(s.rated,8);assert.deepEqual(s.grades,{'#':2,'+':2,'!':1,'-':1,'/':1,'=':1});assert.equal(s.eff,25);
 const state={dvSetter:f};const result=api.render(args(state));assert.match(result.html,/Colocaciones E · N/);assert.match(result.html,/Valoraciones y denominadores/);assert.match(result.html,/Zona de ejecución E/);
});
test('weighted index is independent of efficiency, missing grade excluded and invalid weights produce no value',()=>{
 const rows=['#','+','!','-','/','=',''].map(setterEval=>({explicitSet:true,setterEval,attack:null}));const base=api.dvSetStats(rows);assert.equal(base.total,7);assert.equal(base.rated,6);assert.equal(base.unrated,1);assert.equal(base.eff,0);assert.equal(base.index,null);
 const rule={positive:'#+!',negative:'=',weights:'4;3;2;1;0;0',factor:'1'};const custom=api.dvSetStats(rows,rule);assert.equal(custom.eff,33.3);assert.equal(custom.index,1.67);
 assert.equal(api.dvSetStats(rows,{...rule,factor:'100'}).index,166.67);assert.equal(api.dvSetStats(rows,{...rule,weights:'4;3;2;1;0;11'}).index,null);assert.equal(api.dvSetStats(rows,{...rule,weights:'4;3;;1;0;0'}).index,null);assert.equal(api.dvSetStats([],rule).eff,null);
});
test('profile edits, multi-call filters, export and drilldown are consistent and never change native match',()=>{
 const before=JSON.stringify(match),state={},arg=args(state);api.render(arg);
 api.handleClick({...arg,button:{dataset:{vc2132View:'calls'}}});assert.equal(state.dvSetter.dimension,'outcome');
 api.handleChange({state,target:{dataset:{vc2132CallCode:'K1'},checked:true}});api.handleChange({state,target:{dataset:{vc2132CallCode:'K2'},checked:true}});
 const rows=api.dvFilter(getRows(state.dvSetter),state.dvSetter);assert.equal(rows.length,5);
 api.handleChange({state,target:{dataset:{vc2132Eff:'A:+'},value:'1'}});api.handleChange({state,target:{dataset:{vc2132Index:'E'},value:'4;3;2;1;0;0'}});api.handleChange({state,target:{dataset:{vc2132Factor:'E'},value:'100'}});
 const m=api.dvModel(rows,'outcome',state.dvSetter.effRules);assert.equal(m.metrics.eff,100);assert.equal(m.cells.find(c=>c.key==='P').metrics.eff,100);
 assert.match(api.dvCSV(rows,state.dvSetter),/Regla EFF E/);assert.match(api.dvCSV(rows,state.dvSetter),/4;3;2;1;0;0/);
 api.handleClick({...arg,button:{dataset:{vc2132Action:'eff'}}});let res=api.render(arg);assert.match(res.html,/Configurar EFF \/ IND/);assert.match(res.html,/grid-template-areas:/);
 api.handleClick({...arg,button:{dataset:{vc2132Cell:JSON.stringify({rotation:3,call:'K1',key:'F'})}}});res=api.render(arg);assert.equal(res.rallies.length,1);assert.equal(res.rallies[0].nativeId,'attack');assert.match(res.html,/Selección: 1 casos/);
 api.handleClick({...arg,button:{dataset:{vc2132Action:'reset-eff'}}});assert.equal(state.dvSetter.effRules.A.positive,'#');assert.equal(JSON.stringify(match),before);
});
