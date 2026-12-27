'use strict';
// V21.52.0 · Live scouting checks found by testing the handbook chapters one by one (DV4 pp. 31–32, 75–76).
const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>import('../../src/features/scouting/workspace/live-checks.mjs');
const rally=endedAt=>({endedAt,actions:[]});
const match=(id,...ends)=>({id,sets:[{number:1,rallies:ends.map(rally)}]});
const now=Date.parse('2026-12-27T21:00:00Z'),ago=ms=>new Date(now-ms).toISOString();

test('automatic verification checks the first rally scouted in a new match (p. 32)',async()=>{
 const {nextAutoVerify}=await load();
 const step=nextAutoVerify('',match(7,ago(150)),now);
 assert.deepEqual(step,{key:'7:0:0',check:true,si:0,ri:0});
});
test('opening a match with old rallies does not re-check its history',async()=>{
 const {nextAutoVerify}=await load();
 assert.equal(nextAutoVerify('',match(7,ago(600000),ago(500000)),now).check,false);
 assert.equal(nextAutoVerify('3:0:4',match(7,ago(600000)),now).check,false,'switching to another saved match');
});
test('each newly closed rally is checked once',async()=>{
 const {nextAutoVerify}=await load();
 const m=match(7,ago(60000),ago(200));
 assert.deepEqual(nextAutoVerify('7:0:0',m,now),{key:'7:0:1',check:true,si:0,ri:1});
 assert.equal(nextAutoVerify('7:0:1',m,now).check,false);
 assert.deepEqual(nextAutoVerify('7:0:1',match(7),now),{key:'7:0:1',check:false,si:0,ri:-1});
});

test('after «Guardar y salir» the studio does not resume the saved match on its own (p. 76)',async()=>{
 const {createExitRelease}=await load();
 const calls=[];const bridge={activateMatch:id=>{calls.push(id);return {id};}};
 const release=createExitRelease(bridge);
 release.released(12);
 assert.equal(release.automatic(()=>bridge.activateMatch(12)),undefined);
 assert.equal(release.automatic(()=>bridge.activateMatch(12)),undefined,'still released on a later visit');
 assert.deepEqual(calls,[]);
 assert.deepEqual(bridge.activateMatch(12),{id:12},'an explicit choice opens it');
 assert.deepEqual(release.automatic(()=>bridge.activateMatch(12)),{id:12},'and clears the release');
 assert.deepEqual(calls,[12,12]);
});
test('a match that was not released is resumed as before',async()=>{
 const {createExitRelease}=await load();
 const bridge={activateMatch:id=>({id})};const release=createExitRelease(bridge);
 assert.deepEqual(release.automatic(()=>bridge.activateMatch(5)),{id:5});
 release.released(12);
 assert.deepEqual(release.automatic(()=>bridge.activateMatch(5)),{id:5},'another open match');
});

// DV4 p. 73 «C6.7 3.2»: a double substitution in the command window.
const keyboard=()=>require('../../215-vc2023-professional-scouting-workspace.js');
const snapshot=()=>({id:'1',set:'1',canChange:true,
 ours:[{pos:'p1',id:'101',base:'101',number:'6',observed:true},{pos:'p2',id:'102',base:'102',number:'3',observed:true}],
 opponent:[{pos:'p3',id:'#8',base:'#8',number:'8',observed:true}],
 bench:[{id:'110',number:'7',libero:false},{id:'111',number:'2',libero:false}]});
test('the command window reads a double substitution as two pairs',()=>{
 const api=keyboard();
 assert.deepEqual(api.parseMatchCommand('C6.7 3.2'),{kind:'sub',side:'ours',out:6,incoming:7,then:{out:3,incoming:2}});
 assert.deepEqual(api.parseMatchCommand('ac8.12 9.13'),{kind:'sub',side:'opponent',out:8,incoming:12,then:{out:9,incoming:13}});
 for(const code of ['C6.7 6.2','C6.7 3.7','C6.7  3.2','C6.7 3.2 4.5','C6.7 3.'])assert.equal(api.parseMatchCommand(code),null,code);
});
test('a double substitution previews both changes and needs both to be valid',()=>{
 const api=keyboard(),s=snapshot();
 const plan=api.commandPreview('C6.7 3.2',s);
 assert.equal(plan.label,'Cambio doble propio · Sale #6 y entra #7 (P1) · Sale #3 y entra #2 (P2)');
 assert.deepEqual([plan.target.pos,plan.second.pos],['p1','p2']);
 assert.ok(api.commandPreview('C6.7 3.9',s).error,'#9 is not on the bench');
 assert.ok(api.commandPreview('C6.7 5.2',s).error,'#5 is not on court');
 assert.ok(api.commandPreview('C6.7 3.2',{...s,canChange:false}).error);
});
