// V21.46.0 · DV4 §2.4.1 (p. 20) and §2.4.4 (p. 23): report and analysis options applied; p. 140 modify a code
// from the search window; p. 162 close all analyses.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const R=path.join(__dirname,'../..');
const ce=()=>import('../../src/features/analytics/dv/chart-engine.mjs');
const de=()=>import('../../src/features/analytics/dv/distribution-engine.mjs');
const ae=()=>import('../../src/features/analytics/dv/analysis-engine.mjs');
const ro=()=>import('../../src/features/reports/report-options.mjs');
let id=1;const act=(team,skill,evaluation,n,extra={})=>({id:id++,team,skill,evaluation,playerNumberSnapshot:n,playerNameSnapshot:'P'+n,...extra});
const lineup={ours:{p1:101,p2:102,p3:103,p4:104,p5:105,p6:106},opponent:{}};
const rally=(serving,winner,rot,actions,us,op)=>({id:id++,servingBefore:serving,winner,rotationBefore:rot,opponentRotationBefore:2,lineupBefore:lineup,scoreBefore:{us,opponent:op},actions});
const M=()=>({id:'m1',opponent:'Rival',date:'2026-01-01',sets:[{number:1,rallies:[
 rally('opponent','ours',1,[act('opponent','S','-',7),act('ours','R','#',5),act('ours','E','#',1),act('ours','A','#',2,{playerId:102,startZone:'Z3',endZone:'Z5',attackCode:'X1'})],0,0),
 rally('opponent','opponent',1,[act('opponent','S','-',7),act('ours','R','+',5),act('ours','A','/',4,{playerId:104,startZone:'Z4',endZone:'Z2',attackCode:'V5'})],1,0),
 rally('opponent','ours',1,[act('opponent','S','-',7),act('ours','R','+',5),act('ours','A','#',4,{playerId:104,startZone:'Z4',attackCode:'V5'})],1,1)]}]});
test('attack distribution: start zone by default, attacker position with the option on (p. 23)',async()=>{
 const e=await ae(),c=await ce(),d=await de();const cs=e.collectContacts([M()]).filter(x=>x.skill==='A');
 const x1=cs.find(x=>x.combo==='X1');assert.equal(c.attackZone(x1,false),'3');assert.equal(c.attackZone(x1,true),'2');
 assert.equal(d.attackTarget(x1,'ours',false),'C');assert.equal(d.attackTarget(x1,'ours',true),'B');
 const all=e.collectContacts([M()]);const base={...e.defaultParams('consecutive'),rotations:'ignore'};
 assert.equal(d.consecutiveDistribution(all,base).columns[0].zones['3'].n,1);
 assert.equal(d.consecutiveDistribution(all,{...base,attackFromZone:true}).columns[0].zones['2'].n,1);
});
test('combinations by number of hits or in list order; players in the given list order',async()=>{
 const e=await ae(),c=await ce();const cs=e.collectContacts([M()]);
 assert.deepEqual(c.combinationAnalysis(cs,e.defaultParams('combination')).combos,['V5','X1']);
 assert.deepEqual(c.combinationAnalysis(cs,{...e.defaultParams('combination'),byCount:true}).combos,['V5','X1']);
 const m2=M();m2.sets[0].rallies[2].actions[2].attackCode='X1';m2.sets[0].rallies[1].actions[2].attackCode='V5';
 m2.sets[0].rallies.push(rally('opponent','ours',1,[act('opponent','S','-',7),act('ours','R','+',5),act('ours','A','#',4,{playerId:104,startZone:'Z4',attackCode:'X1'})],2,1));
 assert.deepEqual(c.combinationAnalysis(e.collectContacts([m2]),{...e.defaultParams('combination'),byCount:true}).combos,['X1','V5']);
 const p={...e.defaultParams('player'),players:'detail'};
 const order=t=>[...new Set(t.rows.map(r=>r.key?.player??r.player).filter(k=>k&&k!=='team'))];
 assert.deepEqual(order(e.buildTable(cs,p)),['1','2','4','5']);
 assert.deepEqual(order(e.buildTable(cs,{...p,playerOrder:['5','4','2']})),['5','4','2','1']);
});
test('match report options remove columns, rotations and print symbol grades (p. 20)',async()=>{
 const r=await ro();const {JSDOM}=(()=>{try{return require('jsdom');}catch{return {};}})();
 assert.equal(r.gradeSymbol('8.5'),'#');assert.equal(r.gradeSymbol('6.25'),'!');assert.equal(r.gradeSymbol('5'),'=');assert.equal(r.gradeSymbol('—'),'—');
 const src=fs.readFileSync(path.join(R,'src/features/reports/report-options.mjs'),'utf8');
 for(const k of ['pointsPerRotation','attackPercent','perfectReception',"evaluation==='symbol'",'o.logo','defineProperty'])assert.ok(src.includes(k),k);
 const entry=fs.readFileSync(path.join(R,'src/vc2054-entry.ts'),'utf8');assert.match(entry,/installReportOptions\(window\)/);
 if(!JSDOM)return;
 const doc=new JSDOM('').window.document;
 const html='<div class="v757-report official"><div class="v757-title"></div><div class="v757-team"><table><thead><tr><th rowspan="2">Jugador</th><th rowspan="2">Nota</th><th colspan="2">Recepción</th><th colspan="2">Ataque</th></tr><tr><th>Pos%</th><th>Exc%</th><th>Tot</th><th>Pts%</th></tr></thead><tbody><tr><td>A</td><td>7.5</td><td>50%</td><td>20%</td><td>4</td><td>25%</td></tr></tbody></table></div><div class="phase"><div class="side"><div class="rot"></div></div></div></div>';
 const out=r.applyReportOptions(html,{pointsPerRotation:false,attackPercent:false,perfectReception:false,evaluation:'symbol'},doc);
 assert.doesNotMatch(out,/Exc%|Pts%|class="rot"/);assert.match(out,/<td>\+<\/td>/);assert.match(out,/colspan="1">Recepción|Recepción/);
 assert.equal(r.applyReportOptions(html,{},doc).includes('Exc%'),true);
});
test('workspace applies the options at run time and offers modify code and close all',()=>{
 const w=fs.readFileSync(path.join(R,'src/features/analytics/dv/analysis-workspace.mjs'),'utf8');
 for(const k of ['withOptions(w.params,contacts)','backDirection:generalOptions().backDirection',"clickToRally===false","data-vc21460-print","function editCode","VC_SCOUTING_EDITOR_19315","function closeAll","data-vc21460-closeall","function printLogo","generalOptions().attackFromZone?'target':'classic'"])assert.ok(w.includes(k),k);
 const v=fs.readFileSync(path.join(R,'src/features/analytics/dv/chart-views.mjs'),'utf8');assert.ok(v.includes('data-vc21460-back'));
 const s=fs.readFileSync(path.join(R,'src/features/analytics/dv/rallies-views.mjs'),'utf8');assert.ok(s.includes('data-vc21460-edit'));
});
