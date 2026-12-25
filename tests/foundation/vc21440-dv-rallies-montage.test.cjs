// V21.44.0 · DV4 §9.6 (pp. 138–148): searches, clip length, montages and timeline.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const eng=()=>import('../../src/features/analytics/dv/analysis-engine.mjs');
const ral=()=>import('../../src/features/analytics/dv/rallies-engine.mjs');
const views=()=>import('../../src/features/analytics/dv/rallies-views.mjs');
let id=1;const act=(team,skill,evaluation,n,extra={})=>({id:id++,team,skill,evaluation,playerNumberSnapshot:n,playerNameSnapshot:'P'+n,...extra});
const lineup={ours:{p1:101,p2:102,p3:103,p4:104,p5:105,p6:106},opponent:{}};
const rally=(serving,winner,rot,actions,us,op)=>({id:id++,servingBefore:serving,winner,rotationBefore:rot,opponentRotationBefore:2,lineupBefore:lineup,scoreBefore:{us,opponent:op},actions});
const M=(()=>({id:'m1',opponent:'Rival',date:'2026-01-01',sets:[{number:1,rallies:[
 rally('opponent','ours',1,[act('opponent','S','-',7),act('ours','R','#',5),act('ours','E','#',1),act('ours','A','#',3,{startZone:'Z3',attackCode:'X1'})],0,0),
 rally('ours','opponent',1,[act('ours','S','=',5)],1,0),
 rally('opponent','ours',6,[act('opponent','S','+',7),act('ours','R','-',5),act('ours','A','+',4),act('opponent','D','=',9)],1,1)]},
 {number:2,rallies:[rally('ours','ours',6,[act('ours','S','#',4)],0,0)]}]}))();
test('free search, filters and statistics / rotations search',async()=>{
 const e=await eng(),r=await ral();const cs=e.collectContacts([M]);
 const f=r.freeSearch(cs,'*05');assert.equal(f.rows.length,3);assert.equal(f.rows[0].code.slice(0,4),'*05R');assert.equal(f.rows[0].score,'0:0');assert.equal(f.rows[0].key.startsWith('a:1:'),true);
 assert.equal(r.freeSearch(cs,'*05R').rows.length,2);assert.equal(r.freeSearch(cs,'*R#').rows.length,1);assert.equal(r.freeSearch(cs,'aS').rows.length,2);
 assert.equal(r.freeSearch(cs,'*',{sets:[2]}).rows.length,1);assert.equal(r.freeSearch(cs,'*',{rotations:[6]}).rows.length,3);assert.match(r.freeSearch(cs,'??').error,/no válido/);
 const st=r.statisticsSearch(cs,'ours');assert.equal(st.rows[0].skills.S.tot,2);assert.equal(st.rows[0].skills.S.grades['#'].length,1);assert.equal(st.rows.find(x=>x.key==='5').skills.R.tot,2);
 const ro=r.rotationsSearch(cs,'ours');const p1=ro.rows[0];assert.equal(p1.so.tot.n,1);assert.equal(p1.so.won.n,1);assert.equal(p1.bp.lost.n,1);assert.equal(p1.so.won.rows[0].code.slice(0,4),'*05R');assert.equal(ro.rows[1].bp.won.rows[0].code.slice(0,4),'*04S');
 const adv=r.advancedSearch(cs,{...e.defaultParams('search'),skills:'list',skillList:['A']});assert.equal(adv.rows.length,2);
});
test('clip length: seconds before and until the next set, attack or end of rally',async()=>{
 const e=await eng(),r=await ral();const cs=e.collectContacts([M]);const row=r.freeSearch(cs,'*05R#').rows[0];
 const t={};row.contact.rallyContacts.forEach((c,i)=>{t[`a:${c.set}:${c.rally.id}:${c.action.id}`]={start:10+i*2,end:11+i*2};});const rangeOf=k=>t[k]||null;
 assert.deepEqual(r.clipRange(row,{before:0,length:'play'},rangeOf),{start:12,end:13});
 assert.deepEqual(r.clipRange(row,{before:-2,length:'attack'},rangeOf),{start:10,end:17});
 assert.deepEqual(r.clipRange(row,{before:0,length:'set'},rangeOf),{start:12,end:15});
 assert.deepEqual(r.clipRange(row,{before:1,length:'8'},rangeOf),{start:13,end:21});
});
test('montages: store, analyses queue, ask when processing and timeline edits to segments',async()=>{
 const e=await eng(),r=await ral();const cs=e.collectContacts([M]);const mem=new Map();
 const st=r.createMontageStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)},'t1');
 const m=st.create('Side out').item;assert.match(st.create(' ').error,/nombre/);assert.ok(st.addFolder('Ataque'));assert.ok(st.move(m.id,'Ataque'));
 const cur=st.get(m.id);cur.analyses.push(r.newAnalysis('free',{code:'*R'}),r.newAnalysis('advanced',{params:{...e.defaultParams('search'),skills:'list',skillList:['S']},ask:true}));st.save(cur);
 r.montageAction(cur,'up',1);assert.equal(cur.analyses[0].kind,'advanced');r.montageAction(cur,'clone',0);assert.equal(cur.analyses.length,3);r.montageAction(cur,'delete',1);
 const tl=r.buildTimeline(cur,cs,{asked:{[cur.analyses[0].id]:4}});assert.deepEqual(tl.items.map(i=>i.code.slice(0,4)),['*04S','*05R','*05R']);
 r.timelineEdit(cur,tl.items[1].id,{slow:true,text:'Bien',startDelta:-1});r.timelineEdit(cur,tl.items[2].id,{hidden:true});r.timelineMove(cur,tl.items.map(i=>i.id),tl.items[1].id,-1);
 const t2=r.buildTimeline(cur,cs,{asked:{[cur.analyses[0].id]:4}});assert.equal(t2.items[0].code.slice(0,4),'*05R');assert.equal(t2.items[0].slow,true);
 r.timelineClone(cur,t2.items[0]);assert.equal(r.buildTimeline(cur,cs,{asked:{[cur.analyses[0].id]:4}}).items.length,4);
 const rangeOf=()=>({start:20,end:24});const seg=r.timelineSegments(t2.items,'m1',rangeOf,'file:x');
 assert.equal(seg.segments.length,2);assert.equal(seg.segments[0].rate,.5);assert.equal(seg.segments[0].start,19);assert.equal(seg.segments[0].caption,'Bien');assert.equal(seg.segments[0].sourceMatchId,'m1');
 r.toggleAnalysis(cur,cur.analyses[0].id);assert.equal(r.buildTimeline(cur,cs).analyses[0].on,false);
 st.save(cur);assert.equal(st.list()[0].folder,'Ataque');assert.ok(st.duplicate(m.id).item);assert.equal(st.list().length,2);st.remove(m.id);assert.equal(st.list().length,1);
 const v=await views();assert.equal(v.partsCode({t:'a',n:'5',sk:'r',ev:'#'}),'a05R#');assert.equal(v.partsCode({n:'12'}),'*12');
});
