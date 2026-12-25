// V21.43.0 · DV4 pp. 130–138: Consecutive and Setter Call Distribution, Chart Analysis,
// Screen Composition, Last Hits and Action details.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const R=path.resolve(__dirname,'../..');
const eng=()=>import('../../src/features/analytics/dv/analysis-engine.mjs');
const dist=()=>import('../../src/features/analytics/dv/distribution-engine.mjs');
const dws=()=>import('../../src/features/analytics/dv/distribution-workspace.mjs');
let id=1;const act=(team,skill,evaluation,n,extra={})=>({id:id++,team,skill,evaluation,playerNumberSnapshot:n,playerNameSnapshot:'P'+n,...extra});
const lineup={ours:{p1:101,p2:102,p3:103,p4:104,p5:105,p6:106},opponent:{p1:'#7',p2:'#8',p3:'#9',p4:'#10',p5:'#11',p6:'#12'}};
const rally=(serving,winner,rot,actions,us,op)=>({id:id++,servingBefore:serving,winner,rotationBefore:rot,opponentRotationBefore:1,lineupBefore:lineup,scoreBefore:{us,opponent:op},actions});
const match=()=>({id:'m1',opponent:'Rival',date:'2026-01-01',sets:[{number:1,scoreUs:25,scoreOpponent:20,rallies:[
 rally('opponent','ours',1,[act('opponent','S','-',7),act('ours','R','#',5),act('ours','E','#',1,{playerId:101,setterCall:'K1'}),act('ours','A','#',3,{playerId:103,startZone:'Z3',attackCode:'X1'})],0,0),
 rally('opponent','opponent',1,[act('opponent','S','+',7),act('ours','R','-',5),act('ours','E','+',1,{playerId:101,setterCall:'K2'}),act('ours','A','=',4,{playerId:104,startZone:'Z4',attackCode:'V5'})],1,0),
 rally('opponent','ours',6,[act('opponent','S','-',7),act('ours','R','+',6),act('ours','E','+',1,{playerId:101,setterCall:'K1'}),act('ours','A','#',2,{playerId:102,startZone:'Z2'})],1,1),
 rally('ours','ours',6,[],2,1),
 rally('opponent','ours',6,[act('opponent','S','-',7),act('ours','R','+',6),act('ours','E','+',1,{playerId:101,setterCall:'K1'}),act('ours','A','#',6,{playerId:106,startZone:'Z2'})],2,2)]}]});
test('consecutive distribution: per rotation, newest first with set separators, zone header and reception',async()=>{
 const e=await eng(),d=await dist();const cs=e.collectContacts([match()]);
 const r=d.consecutiveDistribution(cs,e.defaultParams('consecutive'),c=>c==='X1'?'Quick':'');
 assert.deepEqual(r.columns.map(c=>c.label),['S1','S6','S5','S4','S3','S2']);
 const s1=r.columns[0];assert.equal(s1.n,2);assert.equal(s1.items[0].sep,true);assert.equal(s1.items[1].score,'01:00');assert.equal(s1.items[2].description,'Quick');
 assert.equal(s1.items[2].receiver,5);assert.equal(s1.items[2].sourceEval,'#');assert.equal(s1.zones['3'].n,1);assert.equal(s1.zones['3'].ptsPct,100);
 assert.equal(d.consecutiveDistribution(cs,{...e.defaultParams('consecutive'),rotations:'ignore'}).columns.length,1);
});
test('setter call distribution: calls, attacker targets (C F B P S and negative reception) and middle paths',async()=>{
 const e=await eng(),d=await dist();const cs=e.collectContacts([match()]);
 const r=d.setterCallDistribution(cs,{...e.defaultParams('setter')});
 assert.deepEqual(r.calls,['K1','K2']);const g=r.groups[0];assert.equal(g.total.n,4);
 const k1=g.calls.find(c=>c.code==='K1');assert.equal(k1.n,3);assert.equal(k1.targets.C.n,1);assert.equal(k1.targets.B.n,1);assert.equal(k1.targets.S.n,1,'the setter attacking is S');
 assert.equal(g.calls.find(c=>c.code==='K2').targets['-'].n,1,'a negative reception is «-»');
 assert.equal(d.setterCallDistribution(cs,e.defaultParams('setter'),{calls:['K2']}).total,1);
 assert.equal(d.DEFAULT_CALLS.KM[1],'6>3>2');assert.equal(d.callTarget('KE'),null);
});
test('chart analysis evaluates up to six worksheet functions per category',async()=>{
 const e=await eng(),d=await dist();const ctx={contacts:e.collectContacts([match()]),matches:[match()],teamName:'Equipo'};
 const r=d.chartData(ctx,{detail:'rotations',selections:[{formula:'=WON("*")',label:'Ganados'},{formula:'N("*A#")',label:'Puntos'},{formula:'=N("*X")'}]});
 assert.equal(r.categories.length,6);assert.equal(r.series.length,3);
 assert.deepEqual(r.series[0].values.slice(0,2).map(v=>v.value),[1,2]);assert.equal(r.series[1].values[1].value,2);
 assert.ok(r.series[2].values[0].error,'a wrong function reports its error');
 const p=d.chartData(ctx,{detail:'players',selections:[{formula:'=N("*A")'}]});assert.ok(p.categories.some(c=>c.label.startsWith('3 ')));
});
test('last hits and action details',async()=>{
 const e=await eng(),d=await dist();const m=match();const cs=e.collectContacts([m]);
 const l=d.lastHits(cs,'ours');assert.equal(l.rows[0].label,'Equipo');assert.deepEqual(l.rows[0].skills.R.last,['#','-','+','+']);
 const p6=l.rows.find(r=>r.key==='6');assert.deepEqual(p6.skills.A.last,['#']);
 const a=d.actionDetails([m],cs,{});assert.equal(a.rows.filter(r=>r.kind==='rally').length,5);assert.ok(a.rows.some(r=>r.kind==='rotation'&&r.codes[0].text==='*z6'));
 const first=a.rows[0];assert.equal(first.score,'1 : 0');assert.equal(first.codes[0].text,'*p01:00');assert.equal(first.codes[1].text,'a07S-');
 assert.equal(d.actionDetails([m],cs,{rotation:6}).rows.filter(r=>r.kind==='rally').length,3);
 assert.equal(d.actionDetails([m],cs,{team:'opponent'}).rows[0].codes.length,2);
});
test('screen compositions are stored per team and the menu entries are rebuilt',async()=>{
 const w=await dws();const mem=new Map();const st=w.createCompositionStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)},'t1');
 assert.match(st.save('A',[]).error,/abiertos/);const r=st.save('Ataque',[{kind:'zone',params:{kind:'zone'},size:'max'}]);assert.ok(r.ok);
 assert.ok(st.rename(r.item.id,'Ataque 2'));assert.equal(st.list()[0].name,'Ataque 2');assert.ok(st.remove(r.item.id));assert.equal(st.list().length,0);
 const src=fs.readFileSync(path.join(R,'src/features/analytics/dv/analysis-workspace.mjs'),'utf8');
 for(const id of ['consecutive','setter','chart','composition','lastHits','actionDetails'])assert.match(src,new RegExp(`id:'${id}',label:'[^']+',ready:true`),id);
 assert.doesNotMatch(src,/legacy:'(distribution|charts|composition|lastHits|actionDetails)'/);
});
