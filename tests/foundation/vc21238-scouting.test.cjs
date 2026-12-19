const {test}=require('node:test');
const assert=require('node:assert/strict');
const quick=()=>import('../../src/features/scouting/engine/code-extensions.mjs');
const sequence=()=>import('../../src/features/scouting/engine/scout-sequence.mjs');
test('§4.7 · extend only the hit at the caret and preserve custom columns',async()=>{
 const {selectedContact,applyQuickFields}=await quick();
 const raw='10.5/ 12#37',s=selectedContact(raw,raw.length),patch={subtype:'H',players:'0',special:'X'};
 assert.deepEqual(applyQuickFields(raw,s,patch),{code:'*12AH#~~~37~H0X',value:'10.5/ 12#37H0X',caret:14});
 assert.equal(applyQuickFields(raw,s,{...patch,players:'5'}),null);
 assert.equal(selectedContact(raw,3),null);
 const full='a07AH#X5~41BH2XWH12 2EH+1';
 assert.equal(applyQuickFields(full,selectedContact(full,3),{players:'4'}).value,'a07AH#X5~41BH4XWH12 2EH+1');
});
test('§4.7 · only interpret the bare pair with a known server and actual receiver',async()=>{
 const {initialPair}=await sequence(),m={servingTeam:'opponent',lineup:{ours:{p1:99},opponent:{p1:'#10 Rival'}}},players=[{id:99,number:5}];
 assert.equal(initialPair('10.5/',m,players),'a10S.5/');
 for(const token of ['*10.5/','10.3/','4.5/','10.5B#'])assert.equal(initialPair(token,m,players),null);
 // A change of first serve changes which shorthand pair is legal.
 m.servingTeam='ours';assert.equal(initialPair('10.5/',m,players),null);
 assert.equal(initialPair('5.10/',m,players),'*5S.10/');
});
test('§4.7 · validate the whole line before writing and never replay interrupted registrations',async()=>{
 const {registerSequence}=await sequence();
 let m={id:1,status:'live',liveRally:{actions:[]}},set={},team='a',calls=0;
 const opts={bridge:{getTeamId:()=>team,getCurrentSet:()=>set,getActive:()=>m},core:{parse:code=>code==='invalid'?{error:'invalid'}:{action:{code}}},normalize:code=>({code}),register:code=>{calls++;const action={code};m.liveRally.actions.push(action);return {ok:true,action};},stamp:()=>{}};
 assert.equal(registerSequence('5SH+16 invalid',m,opts).ok,false);assert.equal(calls,0);
 assert.equal(registerSequence('5SH+16 a6RM+16',m,opts).after,2);
 opts.stamp=()=>{team='b';};
 assert.equal(registerSequence('5SH+16 a6RM+16',m,opts).clearDraft,true);
 assert.equal(calls,3);
});
