'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),ts=require('typescript');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const source=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,'002-core-training-v150-monolithic.js');
const ast=ts.createSourceFile('training.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const names=['sincronizarSesionConPlanVinculado','save','vcTrainingFlushDraft','vcTrainingSaveDraftSoon','guardarNotaBloque','guardarSesionMeta'];
const declarations=names.map(name=>{
 const nodes=ast.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);
 assert.equal(nodes.length,1,name);return nodes[0].getText(ast);
}).join('\n');
const copy=v=>JSON.parse(JSON.stringify(v));
function fixture(){
 const counts={write:0,cloud:0,render:0,timers:0},timers=new Map(),elements={};
 let fail=false,now=1700000000000;
 const meta={fecha:'2026-12-02',equipo:'Cadete',jugadores:'12',duracionObjetivo:'90',intensidad:'Media',objetivo:'Recepción',notas:'',playerIds:[1,2],notasBloques:{activacion:'A',tecnica:'T'},calentamiento:'A',planificacionId:42,updatedAt:'old'};
 for(const field of ['fecha','jugadores','intensidad','objetivo','notas'])elements['sesion-'+field]={value:meta[field]};
 elements['sesion-duracion-objetivo']={value:meta.duracionObjetivo};elements['save-indicator']={};
 const c={meta,planificacion:[],equiposData:{cadete:{trainingUpdatedAt:'old'}},equipoActivo:'cadete',EQUIPOS:{cadete:{nombre:'Cadete',corto:'Cad'}},SECCIONES_ENTRENO:{activacion:{},tecnica:{}},$:id=>elements[id],normalizarSeccionEntreno:s=>s,mapaNotasBloques:()=>c.meta.notasBloques,
  Date:class extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}},
  setTimeout(fn){const id=++counts.timers;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id),
  construirPlanSesion:id=>({id,objetivo:c.meta.objetivo,notasBloques:copy(c.meta.notasBloques),ejercicios:[{id:1},{id:2}]}),
  guardarEquipoEnMemoria(){c.equiposData.cadete.meta=copy(c.meta);c.equiposData.cadete.planificacion=copy(c.planificacion);},
  guardarEstadoLocalSinCloud(){if(fail)throw Error('quota');counts.write++;},programarSubidaCloud(){counts.cloud++;},renderizarSesion(){counts.render++;}};
 c.planificacion=[{...c.construirPlanSesion(42),realizado:false,actualizadoEnSesion:123,custom:'preserve'}];
 vm.createContext(c);vm.runInContext('let vcTrainingAutosaveTimer=null,vcTrainingAutosaveDirty=false;\n'+declarations,c);
 return {c,counts,timers,elements,fail:v=>{fail=v;},advance:()=>{now+=1000;},dirty:()=>vm.runInContext('vcTrainingAutosaveDirty',c)};
}
test('no-op form input and identical phase notes do not schedule storage or cloud changes',()=>{
 const f=fixture(),before=copy(f.c.meta);
 for(let i=0;i<30;i++){f.c.guardarSesionMeta('typing');f.c.guardarNotaBloque('activacion','A');f.c.guardarNotaBloque('tecnica','T');f.c.vcTrainingFlushDraft();}
 assert.deepEqual(copy(f.c.meta),before);assert.equal(f.counts.timers,0);assert.equal(f.counts.write,0);assert.equal(f.counts.cloud,0);assert.equal(f.dirty(),false);
});
test('real edits coalesce; identical events do not cancel or extend a pending draft',()=>{
 const f=fixture();f.elements['sesion-objetivo'].value='Ataque';f.c.guardarSesionMeta('typing');
 const timer=[...f.timers.keys()][0];f.c.guardarSesionMeta('typing');assert.deepEqual([...f.timers.keys()],[timer]);
 f.c.guardarNotaBloque('tecnica','Nuevo');assert.equal(f.timers.size,1);assert.equal(f.dirty(),true);
 f.advance();f.c.vcTrainingFlushDraft();f.c.vcTrainingFlushDraft();
 assert.equal(f.counts.write,1);assert.equal(f.counts.cloud,1);assert.equal(f.timers.size,0);assert.equal(f.dirty(),false);
 assert.equal(f.c.planificacion[0].objetivo,'Ataque');assert.equal(f.c.planificacion[0].notasBloques.tecnica,'Nuevo');assert.equal(f.c.planificacion[0].actualizadoEnSesion,1700000001000);
 assert.equal(f.c.planificacion[0].custom,'preserve');
});
test('failed local write remains pending and retry persists before scheduling cloud',()=>{
 const f=fixture();f.c.guardarNotaBloque('tecnica','Pendiente');f.fail(true);
 assert.throws(()=>f.c.vcTrainingFlushDraft(),/quota/);assert.equal(f.dirty(),true);assert.equal(f.counts.cloud,0);
 f.c.guardarNotaBloque('tecnica','Pendiente');assert.equal(f.dirty(),true);f.fail(false);f.c.vcTrainingFlushDraft();
 assert.equal(f.dirty(),false);assert.equal(f.counts.write,1);assert.equal(f.counts.cloud,1);assert.equal(f.c.planificacion[0].notasBloques.tecnica,'Pendiente');
});
test('unchanged linked plan keeps original identity and revision even when metadata keys are reordered',()=>{
 const f=fixture(),p=f.c.planificacion[0];p.notasBloques={tecnica:'T',activacion:'A'};
 for(let i=0;i<20;i++){f.advance();assert.equal(f.c.sincronizarSesionConPlanVinculado(),false);}
 assert.equal(f.c.planificacion[0],p);assert.equal(p.actualizadoEnSesion,123);
 f.c.save();assert.equal(f.c.planificacion[0],p);assert.equal(p.actualizadoEnSesion,123);assert.equal(f.counts.cloud,1);
});
test('real array order and typed value changes trigger revisions; finished or unlinked plans remain untouched',()=>{
 const f=fixture();const p=f.c.planificacion[0];p.ejercicios.reverse();assert.equal(f.c.sincronizarSesionConPlanVinculado(),true);
 assert.deepEqual(copy(f.c.planificacion[0].ejercicios),[{id:1},{id:2}]);
 f.c.planificacion[0].ejercicios[0].id='1';assert.equal(f.c.sincronizarSesionConPlanVinculado(),true);
 const current=f.c.planificacion[0];current.realizado=true;f.c.meta.objetivo='Otro';assert.equal(f.c.sincronizarSesionConPlanVinculado(),false);assert.equal(f.c.planificacion[0],current);
 current.realizado=false;f.c.meta.planificacionId=null;assert.equal(f.c.sincronizarSesionConPlanVinculado(),false);
});
