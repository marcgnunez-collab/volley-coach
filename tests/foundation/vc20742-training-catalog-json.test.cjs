'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=require('node:path').resolve(__dirname,'../..');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,name);

test('V20.7.42 seven canonical JSON groups preserve 846 exact legacy records',()=>{
 const result=spawnSync(process.execPath,['scripts/verify-training-catalog-json.mjs'],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 assert.match(result.stdout,/7 groups, 846 records/);
 const data=JSON.parse(read('src/features/training/data/training-catalog.json'));
 assert.deepEqual(Object.keys(data.groups),[
  'defaults','EJERCICIOS_PROPIOS_183','EJERCICIOS_PROPIOS_287_NUEVOS',
  'LIMPIEZA_RECEPCION_V1','LIMPIEZA_COLOCACION_V1','LIMPIEZA_ATAQUE_V1','LIMPIEZA_DEFENSA_BLOQUEO_V1']);
});
test('V20.7.42 legacy training startup, storage and offline fallback remain unchanged',()=>{
 const html=read('index.html');
 const sw=read('service-worker.js');
 assert.match(html,/<script id="vc2076-training-catalog-data" src="\.\/vc2076-training-catalog-data\.js\?v=20\.7\.6"/);
 assert.ok(html.indexOf('id="vc2076-training-catalog-data"')<html.indexOf('id="core-training-v150-monolithic"'));
 assert.ok(sw.includes("'./vc2076-training-catalog-data.js'"));
 assert.ok(sw.includes("'./002-core-training-v150-monolithic.js'"));
 assert.ok(read('002-core-training-v150-monolithic.js').includes("const APP_STORAGE_KEY='volleyCoachStateV43';"));
});
test('V20.7.42 new module only loads JSON on first call, validates it and protects the cache',()=>{
 const script=`
 import assert from 'node:assert/strict';
 import {readFileSync} from 'node:fs';
 import {loadTrainingCatalog,loadTrainingGroup,TRAINING_CATALOG_SCHEMA} from './src/features/training/catalog-loader.ts';
 const data=JSON.parse(readFileSync('src/features/training/data/training-catalog.json','utf8'));
 globalThis.document={baseURI:'https://volley-coach.example/app/index.html'};
 let calls=0;
 globalThis.fetch=async(url)=>{calls++;assert.equal(url.href,'https://volley-coach.example/app/vc20742-training-catalog.json');return {ok:true,json:async()=>data};};
 assert.equal(TRAINING_CATALOG_SCHEMA,'vc-training-catalog/1');
 assert.equal(calls,0,'must not fetch during module startup');
 const [first,second]=await Promise.all([loadTrainingCatalog(),loadTrainingCatalog()]);
 assert.equal(calls,1,'must deduplicate simultaneous requests');
 assert.equal(first.defaults.length,379);
 first.defaults[0].nombre='TEMPORARY CHANGE';
 assert.notEqual(second.defaults[0].nombre,'TEMPORARY CHANGE','callers cannot mutate cache');
 const one=await loadTrainingGroup('LIMPIEZA_DEFENSA_BLOQUEO_V1');
 assert.equal(one.length,14);
 assert.equal(calls,1,'must reuse cached response');
 console.log('lazy catalog mock OK');`;
 const result=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','--eval',script],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||result.stdout);
 assert.match(result.stdout,/lazy catalog mock OK/);
});
test('V20.7.42 module loader rejects invalid data and permits retry',()=>{
 const script=`
 import assert from 'node:assert/strict';
 import {readFileSync} from 'node:fs';
 import {loadTrainingCatalog} from './src/features/training/catalog-loader.ts';
 const data=JSON.parse(readFileSync('src/features/training/data/training-catalog.json','utf8'));
 globalThis.document={baseURI:'https://volley-coach.example/app/index.html'};
 let calls=0;
 globalThis.fetch=async()=>{calls++;return calls===1?{ok:true,json:async()=>({schema:'bad',groups:{}})}:{ok:true,json:async()=>data};};
 await assert.rejects(loadTrainingCatalog(),/esquema incompatible/);
 assert.equal((await loadTrainingCatalog()).defaults.length,379);
 assert.equal(calls,2);
 console.log('retry mock OK');`;
 const result=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','--eval',script],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||result.stdout);
 assert.match(result.stdout,/retry mock OK/);
});
test('V20.7.42 only ESM exposes lazy catalog; old classic script stays the source for boot',()=>{
 const entry=read('src/vc2055-entry.ts');
 assert.ok(entry.includes("from './features/training/catalog-loader'"));
 assert.ok(read('src/features/training/catalog-loader.ts').includes("new URL(CATALOG_FILE, base)"));
 const html=read('index.html');
 assert.ok(!html.includes('vc20742-training-catalog.json'));
});
