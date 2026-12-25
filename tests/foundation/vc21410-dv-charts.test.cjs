// V21.41.0 · DV4 pp. 116–124: general statistics, Zone Chart, Directions Chart.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const eng=()=>import('../../src/features/analytics/dv/analysis-engine.mjs');
const ch=()=>import('../../src/features/analytics/dv/chart-engine.mjs');
let id=1;const act=(team,skill,evaluation,n,extra={})=>({id:id++,team,skill,evaluation,playerNumberSnapshot:n,playerNameSnapshot:'P'+n,...extra});
const lineup={ours:{p1:101,p2:102,p3:103,p4:104,p5:105,p6:106},opponent:{p1:'#7',p2:'#8',p3:'#9',p4:'#10',p5:'#11',p6:'#12'}};
const rally=(serving,winner,rot,actions,us=0,op=0)=>({id:id++,servingBefore:serving,winner,rotationBefore:rot,opponentRotationBefore:1,lineupBefore:lineup,scoreBefore:{us,opponent:op},actions});
function match(mid,opp){return {id:mid,opponent:opp,date:'2026-01-0'+mid.length,sets:[{number:1,scoreUs:25,scoreOpponent:20,rallies:[
 rally('opponent','ours',1,[act('opponent','S','-',7,{startZone:'Z1',endZone:'Z5'}),act('ours','R','+',5),act('ours','E','+',1,{playerId:101}),act('ours','A','#',4,{playerId:104,startZone:'Z4',endZone:'Z1'})]),
 rally('ours','ours',1,[act('ours','S','#',4,{playerId:104,startZone:'Z1',endZone:'Z6'})]),
 rally('ours','opponent',1,[act('ours','S','-',4,{startZone:'Z1',endZone:'Z5'}),act('opponent','R','#',8),act('opponent','A','#',10,{startZone:'Z4'}),act('ours','D','=',5)]),
 rally('opponent','ours',2,[act('opponent','S','-',7),act('ours','R','-',5),act('ours','A','#',2,{playerId:102,startZone:'Z2',endZone:'Z5',dvEndCone:'3'})])]}]};}
test('general statistics: player rows, points, and historical summary rows',async()=>{
 const e=await eng(),c=await ch();
 const one=c.generalStatistics(e.collectContacts([match('a','R1')]),e.defaultParams('general'));
 assert.equal(one.historical,false);
 const team=one.rows[0];assert.equal(team.label,'Equipo');assert.deepEqual([team.points.tot,team.points.bp],[3,1]);
 assert.deepEqual([team.S.tot,team.S.pts,team.S.err,team.A.tot,team.A.pts],[2,1,0,2,2]);
 const p4=one.rows.find(r=>r.key==='4');assert.equal(p4.points.tot,2);
 const hist=c.generalStatistics(e.collectContacts([match('a','R1'),match('bb','R2')]),e.defaultParams('general'));
 assert.equal(hist.historical,true);assert.equal(hist.rows.length,2);assert.equal(hist.total.points.tot,6);
 assert.equal(hist.summary.avg['points.tot'],3);assert.equal(hist.summary.sd['points.tot'],0);
});
test('zone chart: four values, lowest/highest, classic vs target attacker with setter box',async()=>{
 const e=await eng(),c=await ch();const cs=e.collectContacts([match('a','R1')]);
 const p={...e.defaultParams('zone'),skills:'list',skillList:['A']};
 const z=c.zoneChart(cs,p,{items:['total','totalPct','won','lost']});
 assert.deepEqual(Object.keys(z.zones).sort(),['2','4']);assert.deepEqual(z.zones['4'].values,[1,50,1,0]);
 const t=c.zoneChart(cs,p,{mode:'target'});
 assert.ok(t.zones.S,'attack by the setter (position = rotation) goes to the setter box');
 const sv=c.zoneChart(cs,{...e.defaultParams('zone'),skills:'list',skillList:['S']},{items:['total']});assert.equal(sv.zones['1'].values[0],2);
 assert.equal(c.stepRotation({rotations:'list',rotationList:[1]},1).rotationList[0],6);assert.equal(c.stepRotation({rotations:'list',rotationList:[2]},1).rotationList[0],1);
 assert.equal(c.stepRotation({rotations:'ignore',rotationList:[]},1),null);
});
test('directions chart: header, one court per rotation, combination split, cones and hit kinds',async()=>{
 const e=await eng(),c=await ch();const cs=e.collectContacts([match('a','R1')]);
 const d=c.directionChart(cs,{...e.defaultParams('directions'),skills:'list',skillList:['A']});
 assert.equal(d.courts.length,1);assert.deepEqual([d.courts[0].header.n,d.courts[0].header.pts],[2,2]);
 assert.equal(d.courts[0].lines.length,2);assert.deepEqual(d.courts[0].cones,{'2>3':1});assert.equal(d.courts[0].kinds.H,2);
 const r=c.directionChart(cs,{...e.defaultParams('directions'),skills:'list',skillList:['A'],rotations:'detail'});assert.deepEqual(r.courts.map(x=>x.key),['P1','P2']);
 const z=c.directionChart(cs,{...e.defaultParams('directions'),skills:'list',skillList:['A']},{singleCourt:false});assert.deepEqual(z.courts.map(x=>x.key).sort(),['Z2','Z4']);
 const s=c.directionChart(cs,{...e.defaultParams('directions'),skills:'list',skillList:['S']});assert.equal(s.courts[0].lines.length,2);
 assert.equal(c.directionChart(cs,{...e.defaultParams('directions'),skills:'list',skillList:['A']},{kind:'T'}).total,0);
});
