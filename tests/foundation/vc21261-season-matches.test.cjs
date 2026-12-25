// V21.26.1 · My Season list of started and finished scoutings.
const {test}=require('node:test');
const assert=require('node:assert/strict');
test('groups started and finished scoutings, newest first',async()=>{
 const {seasonMatchGroups}=await import('../../src/features/scouting/workspace/season-matches.mjs');
 const sets=[{number:1,finished:true,scoreUs:25,scoreOpponent:20,rallies:[{actions:[{},{}]}]},{number:2,scoreUs:4,scoreOpponent:6,rallies:[{actions:[{}]}]}];
 const g=seasonMatchGroups([
  {id:1,opponent:'A',status:'finished',updatedAt:'2026-12-01',sets:[{number:1,finished:true,scoreUs:20,scoreOpponent:25}]},
  {id:2,opponent:'B',status:'live',currentSet:2,updatedAt:'2026-12-20',sets,liveRally:{actions:[{}]}},
  {id:3,opponent:'C',status:'live',updatedAt:'2026-12-10'},null
 ],2);
 assert.deepEqual(g.started.map(r=>r.id),[2,3]);
 assert.deepEqual(g.finished.map(r=>r.id),[1]);
 const b=g.started[0];
 assert.equal(b.active,true);assert.equal(b.set,2);assert.equal(b.score,'4–6');assert.equal(b.sets,'1–0');assert.equal(b.actions,4);
 assert.equal(g.finished[0].sets,'0–1');assert.equal(g.started[1].active,false);
});
test('empty or missing list gives empty groups',async()=>{
 const {seasonMatchGroups,humanDate}=await import('../../src/features/scouting/workspace/season-matches.mjs');
 assert.deepEqual(seasonMatchGroups(undefined,null),{started:[],finished:[]});
 assert.equal(humanDate('2026-12-21'),'21/12/2026');assert.equal(humanDate(''),'—');
});
test('Scouting Studio owns the former Partidos tabs, not other areas',async()=>{
 const {STUDIO_TABS,studioOwnsView}=await import('../../src/features/scouting/workspace/single-match-hub.mjs');
 assert.deepEqual(STUDIO_TABS.map(x=>x[1]),['Scouting','Banquillo','Calendario','Preparación']);
 assert.equal(studioOwnsView('competicion'),true);assert.equal(studioOwnsView('scout-plan'),true);
 assert.equal(studioOwnsView('scout-dashboard'),false);assert.equal(studioOwnsView('scout-analysis'),false);
});

test('V21.49.0 only the open scouting with its last set closed and a winner can be finished from the list',async()=>{
 const {seasonMatchGroups}=await import('../../src/features/scouting/workspace/season-matches.mjs');
 const set=(number,a,b,finished=true)=>({number,scoreUs:a,scoreOpponent:b,finished});
 const can=(m,active=1)=>{const g=seasonMatchGroups([{id:1,status:'live',...m}],active);return [...g.started,...g.finished][0].canFinish;};
 assert.equal(can({currentSet:2,sets:[set(1,25,20),set(2,25,20)]}),true);
 assert.equal(can({currentSet:2,sets:[set(1,25,20),set(2,25,20)]},2),false);
 assert.equal(can({currentSet:2,sets:[set(1,25,20),set(2,5,2,false)]}),false);
 assert.equal(can({currentSet:2,sets:[set(1,25,20),set(2,20,25)]}),false);
 assert.equal(can({status:'finished',currentSet:1,sets:[set(1,25,20)]}),false);
});
