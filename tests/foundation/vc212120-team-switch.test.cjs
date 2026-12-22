'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {launch}=require('../e2e/chromium.cjs');
const root=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const cas=require('../../test-audit/fixtures/production-cas-script.cjs')();
const originalScripts=[cas,read('233-vc20512-match-state-core.js'),read('095-vc154-collaboration-runtime.js'),read('109-vc16041-team-switch-pro.js'),read('legacy-src/workspaces/sync/083-v138-realtime-mobile-runtime.js.part')];
// Render the original selector and use the exact production CAS engine and
// event subscribers. Fake only the remote server, disk and sports data.
const fixture=String.raw`(()=>{
 document.body.innerHTML='<header id="v11-topbar"><div class="v11-topbar-actions"></div></header><main id="dashboard" class="view active"><p id="save-indicator"></p></main>';
 const store=new Map();const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 Object.defineProperty(window,'localStorage',{configurable:true,value:storage});Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem:()=>null,setItem(){}}});
 const nativeTimeout=window.setTimeout.bind(window);window.setTimeout=(fn,ms,...args)=>ms>=250?0:nativeTimeout(fn,ms,...args);window.setInterval=()=>0;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const makeTeam=(id,dorsal)=>({jugadores:[{id:dorsal,numero:dorsal}],scoutingMatches:[{id,status:'finished',currentSet:1,rotationNo:1,updatedAt:'old',sets:[{scoreUs:25,scoreOpponent:15}],events:[]}],scoutingActiveId:id,scoutingGamePlans:[],partidos:[],meta:{objetivo:'Recepción'}});
 window.EQUIPOS={infantil:{nombre:'Infantil'},cadete:{nombre:'Cadete'}};window.ACTIVE_TEAM_KEY='test-active-team';window.equipoActivo='infantil';
 window.equiposData={infantil:makeTeam(101,4),cadete:makeTeam(202,9)};
 window.cargarEquipoEnVariables=id=>{const t=equiposData[id];window.scoutingMatches=copy(t.scoutingMatches);window.scoutingActiveId=t.scoutingActiveId;window.scoutingGamePlans=copy(t.scoutingGamePlans);window.partidosEquipo=copy(t.partidos);};cargarEquipoEnVariables(equipoActivo);
 window.guardarEquipoEnMemoria=()=>{Object.assign(equiposData[equipoActivo],{scoutingMatches:copy(scoutingMatches),scoutingActiveId,scoutingGamePlans:copy(scoutingGamePlans),partidos:copy(partidosEquipo)});};
 window.calls={local:0,journal:0,write:0,read:0,render:0};window.failSave=false;window.draft=false;window.persisted=null;
 window.guardarEstadoLocalSinCloud=()=>{if(failSave)throw Error('quota test');calls.local++;persisted=copy(equiposData);};
 window.vcTrainingFlushDraft=()=>{if(draft){equiposData[equipoActivo].meta.objetivo='Defensa';guardarEstadoLocalSinCloud();draft=false;programarSubidaCloud();}};
 window.estadoLocal=()=>{guardarEquipoEnMemoria();return {equiposData:copy(equiposData),updatedAt:new Date().toISOString(),bibliotecaCompartida:[{id:1}],bibliotecaBorrados:[],v154Activity:[]};};
 window.aplicarEstadoCloud=s=>{window.equiposData=copy(s.equiposData);cargarEquipoEnVariables(equipoActivo);};
 window.cloudUser={id:'fixture-account'};window.cloudApplying=false;window.setCloudUI=()=>{};window.alert=()=>{};
 window.remote={state:estadoLocal(),updated_at:'2026-12-17T00:00:00.000Z'};
 window.cloudClient={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>{calls.read++;return {data:copy(remote),error:null};}})}),update:payload=>{const q={eq:()=>q,select:()=>({maybeSingle:async()=>{calls.write++;remote=copy(payload);return {data:{updated_at:payload.updated_at},error:null};}})};return q;}})};
 window.VC_SYNC_2011_JOURNAL={guardCleanPull:async()=>true,noteDirty(){calls.journal++;},prepare:async()=>({id:'batch'}),acknowledge:async()=>({acknowledged:1})};
 window.renderDashboard=()=>{calls.render++;queueMicrotask(()=>MatchState.sync('workspace-render'));};
 window.scoutActive=()=>scoutingMatches.find(m=>m.id===scoutingActiveId)||null;window.scoutSet=m=>m?.sets[0]||null;
 window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>scoutActive()};
 return true;
})()`;
async function openFixture(){
 const b=await launch();
 try{
  await b.evaluate(fixture);for(const script of originalScripts)await b.evaluate(script);
  await b.evaluate(`VC_V962_CLOUD_EFFICIENT.sync({reason:'passive',allowWrite:false,pullOnly:true})`);
  await b.until(`!VC_V962_CLOUD_EFFICIENT.diagnostics().syncing`);
  return b;
 }catch(err){b.close();throw err;}
}
test('V21.21.20 original selector and event subscribers: pure team navigation is local, with no CAS write or dirty revision',async()=>{
 const b=await openFixture();
 try{
  assert.equal(await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().dirty`),false);
  await b.evaluate(`document.getElementById('vc16041-team-trigger').click()`);
  await b.evaluate(`document.getElementById('vc16041-select-cadete').click()`);
  await b.until(`equipoActivo==='cadete'&&!VC_TEAM_SWITCH_PRO.diagnostics().busy`);
  assert.equal(await b.evaluate(`document.querySelector('.vc16041-team-label').textContent`),'Cadete');
  assert.equal(await b.evaluate(`document.getElementById('save-indicator').textContent`),'✓ Cadete · sin cambios para sincronizar');
  assert.equal(await b.evaluate(`scoutingMatches[0].id`),202);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.switchNow('infantil')`),true);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.switchNow('infantil')`),true);
  assert.deepEqual(await b.evaluate(`({active:equipoActivo,match:scoutingMatches[0].id,revision:VC_V962_CLOUD_EFFICIENT.diagnostics().localRevision,dirty:VC_V962_CLOUD_EFFICIENT.diagnostics().dirty,skips:VC_TEAM_SWITCH_PRO.diagnostics().skippedCloudSwitches,activity:VC_V154_COLLAB.diagnostics().activityCount,local:calls.local,journal:calls.journal,write:calls.write})`),{active:'infantil',match:101,revision:0,dirty:false,skips:2,activity:0,local:2,journal:0,write:0});
 }finally{b.close();}
});
test('V21.21.20 real outgoing edit, draft flush, and non-navigation MatchState event keep original persistence path',async()=>{
 const b=await openFixture();
 try{
  await b.evaluate(`draft=true;VC_TEAM_SWITCH_PRO.switchNow('cadete')`);
  assert.equal(await b.evaluate(`persisted.infantil.meta.objetivo`),'Defensa');
  assert.equal(await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().dirty`),true);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.diagnostics().skippedCloudSwitches`),0);
  await b.evaluate(`VC_V962_CLOUD_EFFICIENT.sync({reason:'manual',bypassBackoff:true})`);
  assert.equal(await b.evaluate(`remote.state.equiposData.infantil.meta.objetivo`),'Defensa');
  assert.equal(await b.evaluate(`calls.write`),1);
  await b.evaluate(`scoutingMatches[0].sets[0].scoreUs=26;MatchState.sync('workspace-render')`);
  assert.equal(await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().dirty`),true);
  await b.evaluate(`VC_TEAM_SWITCH_PRO.switchNow('infantil')`);
  assert.equal(await b.evaluate(`persisted.cadete.scoutingMatches[0].sets[0].scoreUs`),26);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.diagnostics().skippedCloudSwitches`),0);
 }finally{b.close();}
});
test('V21.21.20 disk failure blocks the switch; unavailable comparison falls back without losing team records',async()=>{
 const b=await openFixture();
 try{
  await b.evaluate(`failSave=true`);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.switchNow('cadete')`),false);
  assert.equal(await b.evaluate(`equipoActivo`),'infantil');
  assert.equal(await b.evaluate(`calls.journal`),0);
  assert.match(await b.evaluate(`document.getElementById('save-indicator').textContent`),/No se ha cambiado/);
  await b.evaluate(`failSave=false;VC_V962_CLOUD_EFFICIENT.skipUnchangedTeamSwitch=undefined`);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.switchNow('cadete')`),true);
  assert.equal(await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().dirty`),true);
  assert.equal(await b.evaluate(`persisted.infantil.scoutingMatches[0].id`),101);
  assert.equal(await b.evaluate(`scoutingMatches[0].id`),202);
 }finally{b.close();}
});
test('V21.27.2 con el espacio local lleno se cambia de equipo, se avisa y no se pierde nada en memoria',async()=>{
 const b=await openFixture();
 try{
  await b.evaluate(`(()=>{let depth=0;window.VC_LOCAL_SPACE={full:false,tolerate(fn){depth++;try{return fn()}finally{depth--}}};const save=guardarEstadoLocalSinCloud;window.guardarEstadoLocalSinCloud=()=>{VC_LOCAL_SPACE.full=true;if(!depth)throw Error('lleno');};scoutingMatches[0].sets[0].scoreUs=26;return true})()`);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.switchNow('cadete')`),true);
  assert.equal(await b.evaluate(`equipoActivo`),'cadete');
  assert.equal(await b.evaluate(`equiposData.infantil.scoutingMatches[0].sets[0].scoreUs`),26);
  assert.match(await b.evaluate(`document.getElementById('save-indicator').textContent`),/sin espacio en este dispositivo/);
  assert.equal(await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().dirty`),true);
 }finally{b.close();}
});
test('V21.21.20 a team change without an active match still emits one navigation event, without sport mutation',async()=>{
 const b=await openFixture();
 try{
  await b.evaluate(`scoutingMatches=[];scoutingActiveId=null;equiposData.cadete.scoutingMatches=[];equiposData.cadete.scoutingActiveId=null;guardarEquipoEnMemoria();programarSubidaCloud();`);
  await b.evaluate(`VC_V962_CLOUD_EFFICIENT.sync({reason:'manual',bypassBackoff:true})`);
  await b.evaluate(`MatchState.sync('workspace-render');VC_V962_CLOUD_EFFICIENT.sync({reason:'manual',bypassBackoff:true})`);
  await b.evaluate(`window.navEvents=[];MatchState.subscribe(d=>navEvents.push(d.reason));`);
  const rev=await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().localRevision`);
  assert.equal(await b.evaluate(`VC_TEAM_SWITCH_PRO.switchNow('cadete')`),true);
  assert.deepEqual(await b.evaluate(`navEvents`),['team:changed']);
  assert.equal(await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().localRevision`),rev);
  assert.equal(await b.evaluate(`VC_V962_CLOUD_EFFICIENT.diagnostics().dirty`),false);
 }finally{b.close();}
});
