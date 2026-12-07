'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../213-vc2021-scouting-speed-pro.js'),'utf8');
const store=new Map(),window={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
vm.runInNewContext(source,{window});const api=window.VC_SCOUT_SPEED_2021;
const match=()=>({id:'m',status:'live',lineup:{ours:{p1:135},opponent:{p2:'#8 · Rival'}},lineupRoles:{ours:{p1:'Colocador'},opponent:{p2:'Colocadora'}},liveRally:{actions:[{team:'ours',skill:'R',evaluation:'#'}]}});
const number=id=>id===135?'3':null;
test('setter catalog validates paths, separates teams and preserves saved values on error',()=>{
 const m=match();assert.ok(api.saveCalls(m,'ours','K1;Delante;6>3;3A;Q;+;base').rows);assert.ok(api.saveCalls(m,'opponent','K1;Atrás;6>2;2;H;!').rows);
 assert.equal(api.readCalls(m,'ours').rows[0].path,'6>3');assert.equal(api.readCalls(m,'opponent').rows[0].type,'H');assert.equal(api.readCalls({...m,id:'other'},'ours').rows.length,0);
 for(const row of ['K1;bad;6>0','KX;bad;6>3','K1;bad;6>3;10','K1;bad;6>3;;X','K1;bad;6>3;;;x','K1;ok;6>3\nK1;dup;5>4'])assert.ok(api.saveCalls(m,'ours',row).error,row);
 assert.equal(api.readCalls(m,'ours').rows[0].label,'Delante');
});
test('isolated call resolves the observed possession and unique setter, defaults are explicit only',()=>{
 const m=match(),before=JSON.stringify(m);let r=api.resolveCall('K1#3A',m,number);assert.equal(r.code,'*03EQ#K1');assert.equal(r.zone,'3A');assert.equal(r.row.label,'Delante');
 r=api.resolveCall('K1',m,number);assert.equal(r.code,'*03EQ+K1');assert.equal(r.zone,'');assert.equal(JSON.stringify(m),before);
 r=api.resolveCall('K9+',m,number);assert.equal(r.code,'*03E~+K9');assert.ok(api.resolveCall('K9',m,number).error);assert.equal(api.resolveCall('3EQ+K1',m,number),null);
 m.liveRally.actions[0].team='opponent';r=api.resolveCall('aK1',m,number,n=>n==='8'?'Colocadora':'');assert.equal(r.code,'a08EH!K1');assert.ok(api.resolveCall('*K1+',m,number).error);assert.ok(api.resolveCall('aK1',m,number).error);m.lineup.opponent={p3:'#8 · Rival',p2:'#9 · Otro'};assert.equal(api.resolveCall('aK1',m,number,n=>n==='8'?'Colocadora':'Central').code,'a08EH!K1');
});
test('shorthand rejects missing possession, invalid reception, duplicate setter or repeated E',()=>{
 for(const modify of [m=>m.liveRally.actions=[],m=>m.liveRally.actions[0].evaluation='=',m=>m.liveRally.actions.push({team:'ours',skill:'E',evaluation:'+'}),m=>m.lineup.ours.p1=null,m=>{m.lineup.ours.p2=136;m.lineupRoles.ours.p2='Colocador';},m=>m.status='finished']){const m=match();modify(m);assert.ok(api.resolveCall('K1+',m,number).error);}
 assert.ok(api.resolveCall('K1+',match(),()=>null).error);assert.match(api.markup(),/Setter Call Manager/);
});
