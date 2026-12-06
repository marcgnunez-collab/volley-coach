'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=require('node:path').resolve(__dirname,'../..');
const read=p=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,p);

test('Training filters use typed primary computation with native fallback and unchanged storage',()=>{
 const entry=read('src/vc2055-entry.ts');
 const native=read('002-core-training-v150-monolithic.js');
 const core=read('src/features/training/library-filter.ts');
 const runtime=read('src/features/training/library-filter-runtime.ts');
 assert.ok(entry.includes("from './features/training/library-filter-runtime'"));
 assert.ok(entry.includes(' installTrainingFilterBridge(window);'));
 assert.ok(core.includes('export function filterTrainingLibrary'));
 assert.ok(!/\b(?:localStorage|indexedDB|supabase|fetch|document)\b/i.test(core));
 assert.ok(runtime.includes('verify:<T extends TrainingExerciseFilterRow>'));
 assert.ok(native.includes('const typed=window.VC_TRAINING_FILTER_20744;'));
 assert.ok(native.includes('if(Array.isArray(next))d=next;'));
 assert.ok(native.includes('if(!d)d=baseDeDatos.filter(e=>{'));
 assert.ok(native.includes('catch(_error){typed.noteFailure?.();}'));
 assert.ok(native.includes('catch(_error){typed.noteFailure?.();}'));
 assert.ok(native.includes("const APP_STORAGE_KEY='volleyCoachStateV43';"));
 assert.ok(native.includes('guardarEstadoLocalSinCloud()'));
 assert.ok(read('index.html').includes('id="vc2076-training-catalog-data"'));
});

test('Typed filter matches the original predicate on exercise searches, sections and custom/favorite data',()=>{
 const code=String.raw`
 import assert from 'node:assert/strict';
 import {filterTrainingLibrary} from './src/features/training/library-filter.ts';
 const fixtures=[
 {id:1,nombre:'Recepción 6x6',descripcion:'Partido',objetivo:'Salida K1',fundamentos:['Recepción'],nivel:'Avanzado',escuela:'Propia',favorito:true,tipo:'Juego',material:'Balones',sector:'t'},
 {id:2,nombre:'Ataque rápido',descripcion:'Tiempo corto',objetivo:'Central',fundamentos:['Ataque'],nivel:null,escuela:'Italia',favorito:false,tipo:'Analítico',material:'Red',sector:'r'},
 {id:3,nombre:'Defensa baja',descripcion:'Baja y giro',objetivo:'control',fundamentos:['Defensa','Control'],nivel:'Intermedio',escuela:'Propia',favorito:true,tipo:'',material:'',sector:'t'},
 {id:4,nombre:'Colocación precisa',descripcion:'Toque alto',objetivo:'Técnica',fundamentos:['Colocación'],nivel:'Iniciación',escuela:'Otra',favorito:0,tipo:'',material:'Balón',sector:'r'},
 {id:5,nombre:'Saque',descripcion:'Táctico',objetivo:'Flotante',fundamentos:[],nivel:'Intermedio',escuela:'Propia',favorito:'yes',tipo:'Juego',material:'Conos',sector:'r'},
 ];
 const fundamentals=e=>e.fundamentos||[];
 const inSection=e=>e.sector==='t';
 function legacy(list,f){
  const q=f.query,escuela=f.school,funs=f.fundamentals,nivel=f.level,tipo=f.type,fav=f.favorites,seccionDestinoSesion=f.sectionActive;
  return list.filter(e=>{const fs=fundamentals(e);return (!seccionDestinoSesion||q||inSection(e))&&(!escuela||escuela==='Todas'||e.escuela===escuela)&&(!funs.length||funs.every(v=>fs.includes(v)))&&(!nivel||nivel==='Todos'||(e.nivel||'Intermedio')===nivel)&&(!tipo||tipo==='Todos'||(e.tipo||'')===tipo)&&(!fav||fav==='Todos'||e.favorito)&&(!q||[e.nombre,e.descripcion,e.objetivo,fs.join(' '),e.material,e.tipo||''].join(' ').toLowerCase().includes(q))});
 }
 const options=[];
 for(const query of ['','recepción','6x6','control','red','nones'])
 for(const school of ['','Todas','Propia','Italia'])
 for(const level of ['','Todos','Intermedio','Avanzado'])
 for(const type of ['','Todos','Juego','Analítico'])
 for(const favorites of ['','Todos','Sí'])
 for(const sectionActive of [false,true])
 for(const fundamentalsRequired of [[],['Recepción'],['Control'],['Defensa','Control']])
 options.push({query,school,level,type,favorites,sectionActive,fundamentals:fundamentalsRequired});
 for(const filters of options){
  const result=filterTrainingLibrary(fixtures,filters,fundamentals,inSection);
  assert.deepEqual(result,legacy(fixtures,filters));
  result.forEach(e=>assert.ok(fixtures.includes(e)));
 }
 console.log('typed/native parity OK',options.length);
 `;
 const r=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','--eval',code],{cwd:root,encoding:'utf8'});
 assert.equal(r.status,0,r.stderr||r.stdout);
 assert.match(r.stdout,/typed\/native parity OK/);
});
