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
