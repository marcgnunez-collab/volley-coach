// V21.38.0 · DV4 p. 29: automatic lineup «ask» mode after each side-out.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
test('side-out turn numbering and unknown lineup',async()=>{
 const o=await import('../../src/features/scouting/engine/serve-observations.mjs');
 const r=(servingBefore,winner,id)=>({id,servingBefore,winner});
 const set={number:2,rallies:[r('ours','ours',1),r('ours','opponent',2)]};
 assert.deepEqual(o.sideOutTurn(set),{team:'opponent',offset:1,set:2,rallyId:2});
 set.rallies.push(r('opponent','opponent',3));assert.equal(o.sideOutTurn(set),null);
 set.rallies.push(r('opponent','ours',4),r('ours','opponent',5));assert.deepEqual(o.sideOutTurn(set),{team:'opponent',offset:2,set:2,rallyId:5});
 assert.equal(o.lineupUnknown({lineupBefore:{opponent:{p1:'#1',p2:'#2',p3:'#3',p4:'#4',p5:'#5',p6:''}}},'opponent'),true);
 assert.equal(o.lineupUnknown({lineupBefore:{ours:{p1:1,p2:2,p3:3,p4:4,p5:5,p6:6}}},'ours'),false);
 const mem=new Map(),s=o.createServeObservations(()=>({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)}));
 assert.equal(s.set(9,2,'opponent',1,'7'),true);assert.equal(s.get(9,2,'opponent',1),'7');assert.equal(s.set(9,2,'opponent',1,'x'),false);
 assert.equal(s.set(9,2,'opponent',1,''),true);assert.equal(s.get(9,2,'opponent',1),'');
});
test('ask prompt and reconstruction panel are wired to the same turns',()=>{
 const root=path.join(__dirname,'..','..');
 const pc=fs.readFileSync(path.join(root,'src/features/scouting/workspace/pro-console.mjs'),'utf8');
 assert.match(pc,/lineupMode!=='ask'/);assert.match(pc,/vc21380-ask-server/);
 assert.match(fs.readFileSync(path.join(root,'src/features/scouting/workspace/automatic-lineup-panel.mjs'),'utf8'),/asked\.get\(m\.id,s\.number,side\.value,t\.offset\)/);
});
