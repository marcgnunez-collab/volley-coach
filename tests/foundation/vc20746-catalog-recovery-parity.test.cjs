'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const classic=require('../../scripts/build-classic-assets.mjs').readClassicTrainingCatalog(path.resolve(__dirname,'../..'));
const groups=JSON.parse(read('src/features/training/data/training-catalog.json')).groups;
// Test the *actual* startup and persistence functions against JSON data, not a
// replacement recovery implementation. Lexical declarations preserve classic
// semantics; this fixture does not yet replace the browser boot process.
const jsonDeclarations=Object.entries(groups).map(([name,value])=>`const ${name}=${JSON.stringify(value)};`).join('\n');
const core=read('002-core-training-v150-monolithic.js');
const start=core.indexOf('\ncargarEstadoLocal();\ncargarEquipoEnVariables(equipoActivo);');
const a=core.indexOf('function archivarPlanificacionesPasadasEnEquipo(');
const z=core.indexOf('function procesarArchivadoAutomaticoPlanificaciones(',a);
assert.ok(start>0&&a>start&&z>a);
const boot=core.slice(0,start)+'\n'+core.slice(a,z);
const custom={id:999999,nombre:'Ejercicio personalizado',escuela:'Club',fundamento:'Control',favorito:true,usos:7,tiempo:12};
const deleted={id:999998,nombre:'Ejercicio eliminado',escuela:'Club',fundamento:'Ataque'};
const team={sesionActual:[999999],meta:{playerIds:[71],seccionesEjercicios:{999999:'tecnica'},notas:'sesión guardada'},historial:[{id:14,ejercicios:[{...custom}]}],planificacion:[{id:15,fecha:'2030-01-01',ejercicios:[{...custom}]}],plantillas:[{id:16}],jugadores:[{id:71}],scoutingMatches:[{id:'scout-preserved'}],extraModule:{retained:true}};
const payload={bibliotecaCompartida:[custom,deleted],equiposData:{infantil:team,cadete:{...team,sesionActual:[]}}};
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(data,initial={},compact=false){
 const storage=new Map(Object.entries(initial)),writes=[],idle=[],alerts=[];
 const fixed=Date.parse('2026-12-03T12:00:00Z');
 class FixedDate extends Date{constructor(...args){super(...(args.length?args:[fixed]))}static now(){return fixed}}
 const win={requestIdleCallback(){}};
 const ctx=vm.createContext({window:win,Date:FixedDate,TextEncoder,TextDecoder,atob,btoa,document:{getElementById:()=>null},console:{info(){},warn(){},error(){}},alert:x=>alerts.push(x),requestIdleCallback:fn=>idle.push(fn),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{writes.push(k);storage.set(k,String(v));}}});
 vm.runInContext(data,ctx,{timeout:5000});vm.runInContext(boot,ctx,{timeout:5000});
 if(compact)storage.set('volleyCoachStateV43',win.VC_STORAGE_QUOTA_1531.pack(JSON.stringify(payload)));
 return {ctx,storage,writes,idle,alerts,run:()=>vm.runInContext('cargarEstadoLocal();',ctx,{timeout:5000}),snapshot:()=>clone(vm.runInContext('({library:baseDeDatos,teams:equiposData,active:equipoActivo})',ctx))};
}
function verifyPair(initial,compact=false){
 const old=fixture(classic,initial,compact),modern=fixture(jsonDeclarations,initial,compact);
 for(const f of [old,modern]){f.run();assert.deepEqual(f.writes,[],'no immediate write during recovery');assert.equal(f.idle.length,1);}
 assert.deepEqual(modern.snapshot(),old.snapshot(),'JSON catalog reproduces actual native recovery result');
 for(const f of [old,modern])f.idle[0]();
 assert.deepEqual(modern.writes,old.writes);assert.ok(modern.writes.includes('volleyCoachStateV43'));
 assert.deepEqual([...modern.storage],[...old.storage],'deferred native persistence also matches');
 return modern.snapshot();
}
test('clean boot with JSON declarations produces the exact native exercise library and teams',()=>{
 const result=verifyPair({});assert.ok(result.library.length>0);assert.equal(result.active,'infantil');
});
test('current saved sessions, assistants, custom exercise and deletion markers survive JSON-based recovery',()=>{
 const result=verifyPair({volleyCoachStateV43:JSON.stringify(payload),volleyCoachLibraryDeletedV1:JSON.stringify(['id|999998']),volleyCoachActiveTeamV43:'cadete'});
 assert.equal(result.active,'cadete');assert.deepEqual(result.teams.infantil.sesionActual,[999999]);
 assert.deepEqual(result.teams.infantil.meta.playerIds,[71]);assert.deepEqual(result.teams.infantil.scoutingMatches,[{id:'scout-preserved'}]);assert.deepEqual(result.teams.infantil.extraModule,{retained:true});
 assert.equal(result.teams.infantil.planificacion[0].id,15);assert.equal(result.teams.infantil.historial[0].id,14);
 assert.equal(result.library.find(e=>e.id===999999).favorito,true);assert.ok(!result.library.some(e=>e.id===999998));
});
test('legacy per-team backup and compact current state match with the JSON data',()=>{
 const result=verifyPair({volleyCoachTeamsV42:JSON.stringify({infantil:{...team,baseDeDatos:[custom]},cadete:{}})});
 assert.ok(result.library.some(e=>e.id===999999));assert.deepEqual(result.teams.infantil.meta.playerIds,[71]);
 const compact=verifyPair({},true);assert.deepEqual(compact.teams.infantil.sesionActual,[999999]);
});
test('corrupt compact state aborts recovery before any deferred or direct writes',()=>{
 for(const catalog of [classic,jsonDeclarations]){
  const f=fixture(catalog,{volleyCoachStateV43:'VC-LZW16-1:AA=='});
  assert.throws(f.run,/truncado|corrupto/);assert.equal(f.idle.length,0);assert.deepEqual(f.writes,[]);assert.equal(f.alerts.length,1);
 }
});
