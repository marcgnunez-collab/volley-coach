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

function sharedHarness(initial={}){
 const states=structuredClone(initial),storage=memory(),calls={saved:0,dirty:0},cloud={account:'fixture-A',diag:{connected:true,validationReady:true,durableJournalLoaded:true},getAccountId(){return this.account;},diagnostics(){return this.diag;},markDirty(reason){assert.equal(reason,'scouting-settings');calls.dirty++;return true;}};
 const win={VC_V1917_TEAM_STATE:()=>states,VC_V962_CLOUD_EFFICIENT:cloud,guardarEstadoLocalSinCloud(){calls.saved++;}};
 return {states,storage,calls,cloud,win};
}
test('shared profile is explicitly published, received by another browser, scoped to team and account',async()=>{
 const {createScoutingSettings,createSharedScoutingSettings,settingsDefaults,SHARED_PROFILE_FIELD}=await engine();
 const a=sharedHarness({A:{},B:{}}),store=x=>createScoutingSettings(()=>x.storage,createSharedScoutingSettings(x.win)),s=store(a),p=settingsDefaults();p.draft.skill='S';p.automaticSet=true;
 assert.ok(s.save('A',p,null).profile);assert.deepEqual(a.calls,{saved:0,dirty:0});assert.equal(a.states.A[SHARED_PROFILE_FIELD],undefined);
 const published=s.save('A',p,s.read('A').token,{share:true});assert.equal(published.shared,true);assert.deepEqual(a.calls,{saved:1,dirty:1});
 const b=sharedHarness(a.states),other=store(b);assert.equal(other.read('A').profile.draft.skill,'S');assert.equal(other.read('A').profile.automaticSet,true);assert.equal(other.read('B').profile.draft.skill,'A');assert.equal(b.storage.data.size,0);
 assert.equal(s.save('A',p,published.token).unchanged,true);assert.deepEqual(a.calls,{saved:1,dirty:1});
 b.cloud.account='fixture-B';assert.ok(other.read('A').error);assert.ok(other.save('A',p,published.token).error);assert.equal(b.calls.dirty,0);
});
test('shared settings fail closed for stale dialogs, pending writes, account uncertainty and disk failure',async()=>{
 const {createScoutingSettings,createSharedScoutingSettings,settingsDefaults,SHARED_PROFILE_FIELD}=await engine();
 const a=sharedHarness({A:{}}),s=createScoutingSettings(()=>a.storage,createSharedScoutingSettings(a.win)),p=settingsDefaults();p.draft.skill='R';
 for(const field of ['syncing','dirty','pendingAccountMismatch','blockedReason','lastSyncError']){a.cloud.diag[field]=true;assert.ok(s.save('A',p,null,{share:true}).error);delete a.cloud.diag[field];}
 a.cloud.diag.validationReady=false;assert.ok(s.save('A',p,null,{share:true}).error);a.cloud.diag.validationReady=true;
 const real=a.win.guardarEstadoLocalSinCloud;a.win.guardarEstadoLocalSinCloud=()=>{throw Error('quota');};assert.ok(s.save('A',p,null,{share:true}).error);assert.equal(a.states.A[SHARED_PROFILE_FIELD],undefined);assert.equal(a.calls.dirty,0);a.win.guardarEstadoLocalSinCloud=real;
 const first=s.save('A',p,null,{share:true});assert.ok(first.profile);p.draft.skill='E';assert.ok(s.save('A',p,first.token).profile);assert.ok(s.save('A',settingsDefaults(),first.token).error);assert.equal(s.read('A').profile.draft.skill,'E');
});
test('existing CAS conflict guard preserves first publication and blocks divergent shared profiles',async()=>{
 const {settingsDefaults,SHARED_PROFILE_FIELD}=await engine(),guard=require('../../173-vc1915-conflicts-recovery.js'),legacy=require('../../171-vc1910-data-reliability.js');
 const state=skill=>{const p=settingsDefaults();p.draft.skill=skill;return {equiposData:{A:{[SHARED_PROFILE_FIELD]:[{id:1,ownerAccount:'fixture-A',profile:p}],scoutingMatches:[{id:2}]}}};};
 const absent={equiposData:{A:{scoutingMatches:[{id:2}]}}},base=state('A'),local=state('S'),remote=state('R');
 let plan=guard.planMerge(local,absent,guard.makeManifest(absent));assert.equal(plan.conflicts.length,0);assert.deepEqual(guard.mergeGuarded(local,absent,plan,legacy).equiposData.A[SHARED_PROFILE_FIELD],local.equiposData.A[SHARED_PROFILE_FIELD]);
 plan=guard.planMerge(local,remote,guard.makeManifest(base));assert.equal(plan.conflicts.length,1);assert.equal(plan.conflicts[0].type,SHARED_PROFILE_FIELD);assert.throws(()=>guard.mergeGuarded(local,remote,plan,legacy));
 plan=guard.planMerge(local,base,guard.makeManifest(base));assert.equal(plan.conflicts.length,0);assert.deepEqual(guard.mergeGuarded(local,base,plan,legacy).equiposData.A[SHARED_PROFILE_FIELD],local.equiposData.A[SHARED_PROFILE_FIELD]);
 plan=guard.planMerge(base,remote,guard.makeManifest(base));assert.deepEqual(guard.mergeGuarded(base,remote,plan,legacy).equiposData.A[SHARED_PROFILE_FIELD],remote.equiposData.A[SHARED_PROFILE_FIELD]);
});

test('original Códigos Pro+ dialog publishes only on explicit save and restores received shared settings',async()=>{
 const {launch}=require('../e2e/chromium.cjs'),path=require('node:path'),fs=require('node:fs');
 // Load the exact ESM source graph via data URLs. No Vite output or network is needed.
 const modules=new Map();function url(file){if(modules.has(file))return modules.get(file);const source=fs.readFileSync(file,'utf8').replace(/(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,(_,a,spec,z)=>a+url(path.resolve(path.dirname(file),spec))+z);const result='data:text/javascript;base64,'+Buffer.from(source).toString('base64');modules.set(file,result);return result;}
 const entry=url(path.resolve(__dirname,'../../src/features/scouting/workspace/pro-console.mjs'));let b;
 try{
  b=await launch();
  await b.evaluate(`(async()=>{document.body.innerHTML='<div id="v112-video-drawer"><div class="v800-video-actions"></div><input id="v113-video-code"></div>';const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});window.fixtureMatch={id:1};window.fixtureTeams={A:{},B:{}};window.fixtureWrites=0;window.fixtureDirty=0;window.fixtureAccount='fixture-A';window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>fixtureMatch,getTeamId:()=> 'A'};window.VC_V1917_TEAM_STATE=()=>fixtureTeams;window.guardarEstadoLocalSinCloud=()=>fixtureWrites++;window.VC_V962_CLOUD_EFFICIENT={getAccountId:()=>fixtureAccount,diagnostics:()=>({connected:true,durableJournalLoaded:true,validationReady:true}),markDirty:()=>{fixtureDirty++;return true;}};const mod=await import(${JSON.stringify(entry)});mod.installProConsole(window);document.getElementById('vc217-video-codes').click();return true;})()`);
  assert.equal(await b.evaluate(`document.getElementById('vc2175-share-profile').checked`),false);
  await b.evaluate(`document.getElementById('vc2175-share-profile').click();document.getElementById('vc2175-default-skill').value='R';document.getElementById('vc2175-default-skill').dispatchEvent(new Event('change'));true`);
  assert.equal(await b.evaluate(`fixtureWrites`),0);
  await b.evaluate(`document.getElementById('vc2175-save').click();true`);
  assert.deepEqual(await b.evaluate(`({writes:fixtureWrites,dirty:fixtureDirty,skill:fixtureTeams.A.scoutingSettingsProfiles[0].profile.draft.skill,other:!!fixtureTeams.B.scoutingSettingsProfiles,local:localStorage.getItem('vc2175.scouting-settings.A')})`),{writes:1,dirty:1,skill:'R',other:false,local:null});
  assert.match(await b.evaluate(`document.getElementById('vc2175-settings-status').textContent`),/envío pendiente/);
  await b.evaluate(`document.getElementById('vc217-code-dialog').close();document.getElementById('vc217-video-codes').click();true`);
  assert.equal(await b.evaluate(`document.getElementById('vc2175-default-skill').value`),'R');
  assert.equal(await b.evaluate(`document.getElementById('vc2175-share-profile').disabled`),true);
  if(process.env.VC_SETTINGS_PREVIEW){await b.command('Emulation.setDeviceMetricsOverride',{width:1000,height:850,deviceScaleFactor:1,mobile:false});await b.evaluate(`document.body.style.cssText='background:#0c1422;font:15px Arial;color:#eaf3ff';document.getElementById('vc2175-share-profile').scrollIntoView({block:'center'});true`);const shot=await b.command('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.VC_SETTINGS_PREVIEW,Buffer.from(shot.data,'base64'));}
  await b.evaluate(`fixtureAccount='fixture-B';document.getElementById('vc2175-save').click();true`);
  assert.match(await b.evaluate(`document.getElementById('vc2175-settings-status').textContent`),/cuenta.*cambiado/i);assert.equal(await b.evaluate(`fixtureWrites`),1);
 }finally{b?.close();}
});
