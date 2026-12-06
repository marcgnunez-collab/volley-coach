'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');
const native=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),'002-core-training-v150-monolithic.js');
const catalog=JSON.parse(fs.readFileSync(require('node:path').resolve(__dirname,'../..')+'/src/features/training/data/training-catalog.json','utf8')).groups;
const slice=(a,b)=>{const start=native.indexOf(a),end=native.indexOf(b,start);assert.ok(start>=0&&end>start);return native.slice(start,end);};
const source=slice('function normalizarFundamentos(e){','function migrarFundamentos()')+slice('function normalizarTextoSimilitud(v){','function cerrarSimilares()')+slice('function calcularParesSimilaresBiblioteca(){','function revisarBibliotecaSimilares()');
function context(rows,bridge){const c=vm.createContext({baseDeDatos:rows,window:{VC_TRAINING_FILTER_20744:bridge}});vm.runInContext(source,c);return c;}
const plain=x=>JSON.parse(JSON.stringify(x));
const fixtures=[...catalog.defaults,...catalog.EJERCICIOS_PROPIOS_183,...catalog.EJERCICIOS_PROPIOS_287_NUEVOS].map((e,i)=>({...e,id:i+1}));
fixtures.push({id:9001,nombre:'Recepción 6x6',fundamento:'Recepción',descripcion:'Balones y control',tipo:'Juego'}, {id:9002,nombre:'Recepcion 6x6',fundamentos:['Recepción'],descripcion:'Balones y control',tipo:'Juego'}, {id:9003,nombre:'',fundamento:[]}, {id:9004,nombre:'a',fundamento:'   '}, {id:9005,nombre:'aa aa aa',fundamentos:['A','A',null]},{id:9006,nombre:'aaaaaa',fundamento:'A'});
let modulePromise;
const load=()=>modulePromise??=import('../../src/features/training/library-similarity.ts');
test('typed duplicate search preserves exact native rankings, scores, thresholds and IDs on real catalog',async()=>{
 const {findSimilarExercises}=await load();const c=context(fixtures);const snapshot=JSON.stringify(fixtures);
 for(const draft of [...fixtures.filter((_,i)=>i%29===0),...fixtures.slice(-6)]){
  c.draft=draft;c.exclude=draft.id;
  const legacy=plain(vm.runInContext('similaresDeEjercicio(draft,exclude)',c));
  const result=findSimilarExercises(fixtures,draft,draft.id,c.normalizarFundamentos);
  assert.deepEqual(plain(result),legacy);assert.ok(result.every(x=>fixtures.includes(x.e)));
 }
 assert.equal(JSON.stringify(fixtures),snapshot);
});
test('complete pair audit has identical order and scores and prepares each exercise once',async()=>{
 const {auditSimilarExercises}=await load();const rows=[...fixtures.slice(0,125),...fixtures.slice(-6)];const c=context(rows);
 const expected=plain(vm.runInContext('calcularParesSimilaresBiblioteca()',c));let calls=0;
 const result=auditSimilarExercises(rows,e=>{calls++;return c.normalizarFundamentos(e);});
 assert.equal(calls,rows.length);assert.deepEqual(plain(result),expected);assert.ok(result.every(x=>rows.includes(x.a)&&rows.includes(x.b)));
});
test('native entry points use typed search and audit and keep old fallback for errors or unavailable module',async()=>{
 const {findSimilarExercises,auditSimilarExercises}=await load();const rows=fixtures.slice(-6);const draft=rows[0];
 const nativeResult=context(rows);nativeResult.draft=draft;const oldSearch=plain(vm.runInContext('similaresDeEjercicio(draft,draft.id)',nativeResult));const oldPairs=plain(vm.runInContext('calcularParesSimilaresBiblioteca()',nativeResult));
 let search=0,audit=0,failures=0;
 const bridge={pureOnly:true,findSimilar(...args){search++;return findSimilarExercises(...args);},auditSimilar(...args){audit++;return auditSimilarExercises(...args);},noteFailure(){failures++;}};
 const c=context(rows,bridge);c.draft=draft;
 assert.deepEqual(plain(vm.runInContext('similaresDeEjercicio(draft,draft.id)',c)),oldSearch);assert.deepEqual(plain(vm.runInContext('calcularParesSimilaresBiblioteca()',c)),oldPairs);assert.equal(search,1);assert.equal(audit,1);
 bridge.findSimilar=()=>{throw Error('offline');};bridge.auditSimilar=()=>{throw Error('offline');};
 assert.deepEqual(plain(vm.runInContext('similaresDeEjercicio(draft,draft.id)',c)),oldSearch);assert.deepEqual(plain(vm.runInContext('calcularParesSimilaresBiblioteca()',c)),oldPairs);assert.equal(failures,2);
});
test('edited and deleted exercises are reflected on next audit, without persistent cache',async()=>{
 const {auditSimilarExercises}=await load();const rows=[{id:1,nombre:'Alpha'},{id:2,nombre:'Beta'}];const fn=()=>[];
 assert.equal(auditSimilarExercises(rows,fn).length,0);rows[1].nombre='Alpha';assert.equal(auditSimilarExercises(rows,fn)[0].score,1);rows.pop();assert.equal(auditSimilarExercises(rows,fn).length,0);
});
