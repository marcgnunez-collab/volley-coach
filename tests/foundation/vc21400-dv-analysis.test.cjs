// V21.40.0 · DV4 §9.5 (pp. 109–116): analysis engine on native saved matches.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const R=path.resolve(__dirname,'../..');
const load=()=>import('../../src/features/analytics/dv/analysis-engine.mjs');
const act=(team,skill,evaluation,n,extra={})=>({id:Math.random(),team,skill,evaluation,playerNumberSnapshot:n,playerNameSnapshot:'P'+n,...extra});
const rally=(serving,winner,rot,orot,actions,us,op)=>({id:Math.random(),servingBefore:serving,winner,rotationBefore:rot,opponentRotationBefore:orot,scoreBefore:{us,opponent:op},actions});
function match(){
 const r1=rally('opponent','ours',1,3,[act('opponent','S','-',7),act('ours','R','#',5),act('ours','E','+',1),act('ours','A','#',10,{startZone:'Z4',attackCode:'X5'})],0,0);
 const r2=rally('ours','opponent',1,3,[act('ours','S','+',4),act('opponent','R','+',8),act('opponent','E','#',2),act('opponent','A','+',9),act('ours','D','+',5),act('ours','E','+',1),act('ours','A','=',10,{startZone:'Z2'})],1,0);
 const r3=rally('opponent','ours',6,4,[act('opponent','S','-',7),act('ours','R','-',6),act('ours','A','+',10,{startZone:'Z6'}),act('opponent','D','-',9),act('ours','A','#',4,{startZone:'Z4'})],20,21);
 return {id:'m1',opponent:'Rival',date:'2026-01-01',sets:[{number:1,scoreUs:25,scoreOpponent:20,rallies:[r1,r2]},{number:5,scoreUs:10,scoreOpponent:15,rallies:[r3]}]};
}
test('contacts get rally context: attack after reception vs transition, phase and rotation',async()=>{
 const e=await load();const c=e.collectContacts([match()]);
 const attacks=c.filter(x=>x.team==='ours'&&x.skill==='A').map(x=>[x.number,x.sub,x.phase,x.rotation]);
 assert.deepEqual(attacks,[[10,'AR','SO',1],[10,'AT','BP',1],[10,'AR','SO',6],[4,'AT','SO',6]]);
 assert.equal(c.find(x=>x.team==='opponent'&&x.skill==='A').rotation,3);
});
test('player / skill / rotation tables, counts, percentages, BP and pS',async()=>{
 const e=await load();const c=e.collectContacts([match()]);
 const t=e.buildTable(c,{...e.defaultParams('player'),players:'detail',skills:'list',skillList:['A','AR','AT']});
 const p10=t.rows.filter(r=>r.player==='10').map(r=>[r.skill,r.tot,r.counts['#'],r.counts['='],r.bp['='],r.ps['#']]);
 assert.deepEqual(p10,[['A',3,1,1,1,1],['AR',2,1,0,0,1],['AT',1,0,1,1,0]]);
 const rot=e.buildTable(c,{...e.defaultParams('rotation'),skills:'list',skillList:['R']});
 assert.deepEqual(rot.rows.map(r=>[r.rotation,r.tot]),[['1',1],['6',1]]);
 const sk=e.buildTable(c,{...e.defaultParams('skill'),players:'detail',skills:'list',skillList:['S']});
 assert.deepEqual(sk.rows.map(r=>r.player),['team','4']);
 assert.equal(Math.round(e.buildTable(c,{...e.defaultParams('player'),skills:'list',skillList:['R']}).rows[0].eff),50);
});
test('code filter rules, AND / OR and custom formula (DV4 pp. 110–111)',async()=>{
 const e=await load();const c=e.collectContacts([match()]);
 const base={...e.defaultParams('skill'),skills:'list',skillList:['A']};
 const tot=x=>e.buildTable(c,{...base,...x}).rows[0]?.tot||0;
 assert.equal(tot({codeFilters:[{rule:'previous',pattern:'E'}]}),2);
 assert.equal(tot({codeFilters:[{rule:'prevPossession',pattern:'aD'}]}),1);
 assert.equal(tot({codeFilters:[{rule:'inRally',pattern:'*R#'}]}),1);
 assert.equal(tot({codeFilters:[{rule:'notInRally',pattern:'aD'}]}),2);
 assert.equal(tot({codeFilters:[{rule:'equal',pattern:{start:'4'}},{rule:'previous',pattern:'E'}],filterMode:'AND'}),1);
 assert.equal(tot({codeFilters:[{rule:'equal',pattern:{start:'4'}},{rule:'previous',pattern:'E'}],filterMode:'OR'}),3);
 assert.equal(tot({codeFilters:[{rule:'equal',pattern:{start:'4'}},{rule:'previous',pattern:'E'}],filterMode:'custom',formula:'A and not B'}),1);
 assert.throws(()=>e.compileFormula('A or C',2),/no existe/);
 assert.deepEqual(e.parsePattern('*14A#X6'),{team:'*',number:14,skill:'A',type:'',evaluation:'#',combo:'X6',start:'',end:''});
});
test('advanced filter: part of the set with the 5th set rule, deviation, setter zone, attack row',async()=>{
 const e=await load();const c=e.collectContacts([match()]);
 assert.deepEqual(e.partRange({from:20,to:25},5),[10,15]);assert.deepEqual(e.partRange({from:20,to:25},1),[20,25]);
 assert.equal(e.deviationHolds('both',20,21,20),true);assert.equal(e.deviationHolds('-1',20,21),true);assert.equal(e.deviationHolds('+1',20,21),false);assert.equal(e.deviationHolds('±1',20,21),true);
 const base={...e.defaultParams('skill'),skills:'list',skillList:['A']};
 const tot=x=>e.buildTable(c,{...base,...x}).rows[0]?.tot||0;
 assert.equal(tot({advanced:{part:true,from:20,to:25}}),0);
 assert.equal(tot({advanced:{part:true,from:16,to:15}}),0);
 assert.equal(tot({advanced:{setterZone:4}}),2);
 assert.equal(tot({attackRow:'back'}),1);assert.equal(tot({attackRow:'front'}),3);
 assert.equal(tot({sets:'lost'}),2);assert.equal(tot({phase:'BP'}),1);
});
test('saved analyses keep folder and shortcut, refuse duplicated shortcuts; Excel export',async()=>{
 const e=await load();const mem=new Map(),storage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v))};
 const s=e.createSavedAnalyses(storage,'t1');
 const a=s.save({kind:'player',name:'Ataque',folder:'Ataque',shortcut:'F2',params:e.defaultParams('player')});assert.ok(a.ok);
 assert.match(s.save({kind:'skill',name:'Otro',shortcut:'F2',params:e.defaultParams('skill')}).error,/F2/);
 assert.equal(s.byShortcut('F2').name,'Ataque');assert.ok(s.rename(a.item.id,'Ataque 2','Sets'));assert.equal(s.list()[0].folder,'Sets');
 assert.ok(s.remove(a.item.id));assert.equal(s.list().length,0);
 const t=e.buildTable(e.collectContacts([match()]),e.defaultParams('player'));
 assert.match(e.tableToXLS('T',t),/<table>.*Fundamento.*Saque/s);
 assert.equal(e.analysisLabel({...e.defaultParams('player'),players:'list',playerList:[12,15]},'USA'),'USA | Jugador 12,15 | Detalle fundamento');
});
test('workspace is installed from the Vite entry and replaces the stacked screens',()=>{
 const entry=fs.readFileSync(path.join(R,'src/vc2054-entry.ts'),'utf8');assert.match(entry,/installDVAnalysis\(window\)/);
 const w=fs.readFileSync(path.join(R,'src/features/analytics/dv/analysis-workspace.mjs'),'utf8');
 // V21.45.0: the old screens are removed from the view, not hidden, and the static sheet is gone.
 assert.match(w,/function ownView\(view\)/);assert.doesNotMatch(w,/openLegacy|data-vc21400=on/);
 assert.doesNotMatch(fs.readFileSync(path.join(R,'src/features/analytics/views/analysis.html'),'utf8'),/scout-analysis-shell/);
 for(const label of ['Análisis por jugador','Análisis por fundamento','Análisis por rotación','Estadísticas generales','Zone Chart','Directions Chart','Worksheet','Last Hits','Action details'])assert.ok(w.includes(label),label);
});
