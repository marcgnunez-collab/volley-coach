'use strict';
// V21.51.0 · DV4 scouting fixes that can be checked without a browser (the rest: tests/e2e/dv4-scouting.test.cjs).
const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>import('../../src/features/scouting/workspace/season-matches.mjs');
const set=(number,us,op,finished)=>({number,scoreUs:us,scoreOpponent:op,finished,rallies:[]});

test('My Season counts the sets a finished match won by the score, even when a set was never closed',async()=>{
 const {seasonMatchGroups}=await load();
 const m={id:1,opponent:'R',status:'finished',sets:[set(1,25,20,true),set(2,23,25,false),set(3,25,18,false),set(4,15,10,false)]};
 assert.equal(seasonMatchGroups([m]).finished[0].sets,'2–1');
});
test('a live match still counts only the sets that were closed',async()=>{
 const {seasonMatchGroups}=await load();
 const m={id:2,opponent:'R',status:'live',currentSet:2,sets:[set(1,25,20,true),set(2,25,23,false)]};
 assert.equal(seasonMatchGroups([m]).started[0].sets,'1–0');
});
test('the fifth set is won at 15 with two points of lead',async()=>{
 const {seasonMatchGroups}=await load();
 const m={id:3,opponent:'R',status:'finished',sets:[set(1,25,20,true),set(2,20,25,true),set(3,25,20,true),set(4,20,25,true),set(5,15,13,false)]};
 assert.equal(seasonMatchGroups([m]).finished[0].sets,'3–2');
});

test('the DV4 composition: scouting window left, tall code list right, bar under the window, no video (pp. 62–65)',async()=>{
 const {defaultFloatingLayout,FLOATING_PRESETS}=await import('../../src/features/scouting/workspace/floating-desktop.mjs');
 assert.ok(FLOATING_PRESETS.some(([id])=>id==='dv4'));
 const b={w:1240,h:560,left:6,top:6},l=defaultFloatingLayout(b,'dv4');
 assert.equal(l.video.mode,'closed');
 for(const id of ['scoreboard','codes','scouting'])assert.equal(l[id].mode,'open',id);
 const s=l.scoreboard.rect,c=l.codes.rect,bar=l.scouting.rect;
 assert.ok(s.w>c.w,'the scouting window is wider than the code list');
 assert.ok(c.x>=s.x+s.w,'the code list is on the right');
 assert.ok(c.h>=b.h-2,'the code list takes the whole height');
 assert.ok(bar.y>=s.y+s.h&&bar.x===s.x&&bar.w===s.w,'the bar sits under the scouting window');
});
