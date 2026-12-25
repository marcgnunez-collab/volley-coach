// V21.42.0 · DV4 pp. 124–130: Point Analysis, Combination Analysis and the Worksheet.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const eng=()=>import('../../src/features/analytics/dv/analysis-engine.mjs');
const ch=()=>import('../../src/features/analytics/dv/chart-engine.mjs');
const ws=()=>import('../../src/features/analytics/dv/worksheet-engine.mjs');
let id=1;const act=(team,skill,evaluation,n,extra={})=>({id:id++,team,skill,evaluation,playerNumberSnapshot:n,playerNameSnapshot:'P'+n,...extra});
const lineup={ours:{p1:101,p2:102,p3:103,p4:104,p5:105,p6:106},opponent:{p1:'#7',p2:'#8',p3:'#9',p4:'#10',p5:'#11',p6:'#12'}};
const rally=(serving,winner,rot,actions)=>({id:id++,servingBefore:serving,winner,rotationBefore:rot,opponentRotationBefore:1,lineupBefore:lineup,scoreBefore:{us:0,opponent:0},actions});
const match=()=>({id:'m1',opponent:'Rival',date:'2026-01-01',sets:[{number:1,scoreUs:25,scoreOpponent:20,rallies:[
 rally('ours','ours',1,[act('ours','S','#',4)]),
 rally('ours','ours',1,[act('ours','S','+',4),act('opponent','R','-',8),act('opponent','A','=',10)]),
 rally('ours','ours',1,[act('ours','S','-',4),act('opponent','R','#',8),act('opponent','A','-',10),act('ours','D','+',5),act('ours','A','#',2,{attackCode:'X5'})]),
 rally('ours','opponent',1,[act('ours','S','=',4)]),
 rally('opponent','ours',2,[act('opponent','S','-',7),act('ours','R','+',5),act('ours','A','#',3,{attackCode:'V5'})]),
 rally('opponent','opponent',2,[act('opponent','S','-',7),act('ours','R','+',5),act('ours','A','=',3,{attackCode:'X5'})])]}]});
test('point analysis: break points by cause, serve and reception percentages per rotation',async()=>{
 const e=await eng(),c=await ch();const cs=e.collectContacts([match()]);
 const r=c.pointAnalysis(cs,{...e.defaultParams('points'),rotations:'detail'});
 const p1=r.rows.find(x=>x.key==='1').lines[0];
 assert.equal(p1.bp,3);assert.equal(p1.causes.ace.n,1);assert.equal(p1.causes.attack.n,1);assert.equal(p1.causes.errAttack.n,1);
 assert.equal(p1.serves,4);assert.equal(p1.bpPct,75);
 const p2=r.rows.find(x=>x.key==='2').lines[0];assert.equal(p2.receptions,2);assert.equal(p2.soPct,50);
 assert.equal(c.pointCause([{team:'ours',skill:'S',evaluation:'+'},{team:'opponent',skill:'R',evaluation:'='}],'ours'),'ace');
});
test('combination analysis: combinations as columns and the player/rotation restriction',async()=>{
 const e=await eng(),c=await ch();const cs=e.collectContacts([match()]);
 const r=c.combinationAnalysis(cs,{...e.defaultParams('combination'),players:'detail'});
 assert.deepEqual(r.combos,['V5','X5']);assert.equal(r.rows[0].total.tot,3);assert.equal(r.rows[0].cells.X5.tot,2);
 const p3=r.rows.find(x=>x.key==='3');assert.equal(p3.cells.V5.tot,1);assert.equal(p3.cells.V5.pts,100);
 assert.match(c.combinationAnalysis(cs,{...e.defaultParams('combination'),players:'detail',rotations:'detail'}).error,/no se puede/);
});
test('worksheet: formulas, Work Up by player with labels and shifted references, store',async()=>{
 const e=await eng(),w=await ws();const ctx={contacts:e.collectContacts([match()]),matches:[match()],teamName:'Equipo A',profile:null};
 const s=w.emptySheet('Prueba');
 Object.assign(s.cells,{A1:{v:'=TEAM("*")'},B2:{v:'=N("*$PS")'},C2:{v:'=N("*$PS#")'},D2:{v:'=C2/B2*100'},E1:{v:'=SUM(B2:B3)'}});
 const one=w.evaluateSheet(s,ctx);assert.equal(one.values.A1,'Equipo A');
 s.workUps={B2:{by:'player',team:'*',dir:'v',macro:true},C2:{by:'player',team:'*',dir:'v'},D2:{by:'player',team:'*',dir:'v'}};
 const r=w.evaluateSheet(s,ctx);
 const rows=[2,3,4,5].map(n=>r.grid.cells['A'+n]?.v);assert.ok(rows[0].startsWith('2 '),'player label next to the work up');
 const p4=[2,3,4,5,6].find(n=>String(r.grid.cells['A'+n]?.v).startsWith('4 '));
 assert.equal(r.values['B'+p4],4);assert.equal(r.values['C'+p4],1);assert.equal(r.grid.cells['D'+p4].v,`=C${p4}/B${p4}*100`);assert.equal(r.values['D'+p4],25);
 assert.equal(w.evaluateSheet({...w.emptySheet(),cells:{A1:{v:'=A1+1'}}},ctx).errors.A1,'Referencia circular.');
 assert.equal(w.shiftRefs('=N("*A2")+A2',0,2),'=N("*A2")+A4');
 const mem=new Map();const st=w.createWorksheetStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)},'t1');
 assert.ok(st.save(s).ok);assert.equal(st.list()[0].sheet.name,'Prueba');assert.match(st.save({...s,name:' '}).error,/nombre/);
 assert.match(w.sheetToXLS(s,r),/<table>/);
});
