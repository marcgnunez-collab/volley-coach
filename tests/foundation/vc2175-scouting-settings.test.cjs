'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const engine=()=>import('../../src/features/scouting/engine/scouting-settings.mjs');
function memory(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),data};}
test('settings persist per team across reloads, do not persist session opt-in, and use defensive copies',async()=>{
 const {createScoutingSettings,settingsDefaults,settingsKey}=await engine(),storage=memory(),a=createScoutingSettings(()=>storage),p=settingsDefaults();p.draft.skill='S';p.draft.bySkill.S={type:'Q',grade:'-'};p.compound.R['-']='!';p.enabled=true;
 const result=a.save('cadete',p,a.read('cadete').token);assert.ok(result.profile);assert.equal(result.profile.enabled,undefined);p.draft.skill='R';
 const b=createScoutingSettings(()=>storage);assert.equal(b.read('cadete').profile.draft.skill,'S');assert.equal(b.read('cadete').profile.compound.R['-'],'!');assert.equal(b.read('infantil').profile.draft.skill,'A');
 b.read('cadete').profile.compound.R['-']=null;assert.equal(a.read('cadete').profile.compound.R['-'],'!');assert.notEqual(settingsKey('a/b'),settingsKey('a%2Fb'));
 assert.equal(storage.data.size,1);
});
test('invalid drafts and protected terminal correlations cannot be stored',async()=>{
 const {createScoutingSettings,settingsDefaults,validateSettings}=await engine(),storage=memory(),a=createScoutingSettings(()=>storage);
 for(const change of [p=>p.schema='unknown',p=>p.draft.skill='X',p=>p.draft.bySkill.S.type='T',p=>p.draft.bySkill.A.grade='?',p=>delete p.draft.bySkill.E,p=>p.compound.R['=']='-',p=>p.compound.D['+']='#']){const p=settingsDefaults();change(p);assert.equal(validateSettings(p),null);assert.ok(a.save('A',p,null).error);}
 assert.ok(a.save('',settingsDefaults(),null).error);assert.ok(a.save('equipo',settingsDefaults(),null).error);assert.equal(storage.data.size,0);
});
test('stale dialogs and damaged/unavailable storage fail safely without overwriting',async()=>{
 const {createScoutingSettings,settingsDefaults,settingsKey}=await engine(),storage=memory(),a=createScoutingSettings(()=>storage),b=createScoutingSettings(()=>storage),p=settingsDefaults();const start=a.read('A');p.draft.skill='R';assert.ok(b.save('A',p,null).profile);assert.ok(a.save('A',start.profile,start.token).error);assert.equal(a.read('A').profile.draft.skill,'R');
 storage.setItem(settingsKey('B'),'{not json');assert.ok(a.read('B').error);assert.ok(a.save('B',p,null).error);assert.equal(storage.getItem(settingsKey('B')),'{not json');
 const blocked=createScoutingSettings(()=>{throw Error('blocked');});assert.ok(blocked.read('A').error);assert.ok(blocked.save('A',p,null).error);
 const full=createScoutingSettings(()=>({getItem:()=>null,setItem:()=>{throw Error('quota');}}));assert.ok(full.save('A',p,null).error);
 const lost=createScoutingSettings(()=>({getItem:()=>null,setItem:()=>{}}));assert.ok(lost.save('A',p,null).error);
});
test('saved defaults drive shorthand; compound mappings survive a new store instance and reset is explicit',async()=>{
 const {createScoutingSettings,settingsDefaults}=await engine(),{normalizeDraft}=await import('../../src/features/scouting/engine/pro-draft.mjs'),storage=memory(),a=createScoutingSettings(()=>storage),p=settingsDefaults();p.draft.skill='E';p.draft.bySkill.E={type:'Q',grade:'#'};p.compound.D['+']=null;
 assert.ok(a.save('A',p,null).profile);const b=createScoutingSettings(()=>storage),current=b.read('A');assert.equal(normalizeDraft('7',current.profile.draft).code,'*07EQ#');assert.equal(normalizeDraft('7AH#41B',current.profile.draft).code,'7AH#41B');assert.equal(current.profile.compound.D['+'],null);
 assert.ok(b.save('A',settingsDefaults(),current.token).profile);assert.equal(a.read('A').profile.draft.skill,'A');
});
