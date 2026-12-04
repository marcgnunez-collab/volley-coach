'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=require('node:path').resolve(__dirname,'../..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function execute(code){
 const r=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','--eval',code],{cwd:root,encoding:'utf8'});
 assert.equal(r.status,0,r.stderr||r.stdout);
}
test('canonical JSON generates the exact classic startup file and prebuild enforces parity',async()=>{
 const {renderClassicTrainingCatalog,generateTrainingCatalog}=await import('../../scripts/generate-training-catalog.mjs');
 const json=JSON.parse(read('src/features/training/data/training-catalog.json'));
 assert.equal(renderClassicTrainingCatalog(json),read('vc2076-training-catalog-data.js'));
 assert.equal(generateTrainingCatalog(root).bytes,481364);
 assert.ok(require('../../package.json').scripts.prebuild.includes('verify-generated.mjs'));assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-training-catalog.mjs'));
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vc-catalog-'));
 try {
  fs.mkdirSync(path.join(tmp,'src/features/training/data'),{recursive:true});fs.writeFileSync(path.join(tmp,'src/features/training/data/training-catalog.json'),JSON.stringify(json));
  fs.writeFileSync(path.join(tmp,'vc2076-training-catalog-data.js'),'stale');
  assert.throws(()=>generateTrainingCatalog(tmp),/out of sync/);
  assert.equal(fs.readFileSync(path.join(tmp,'vc2076-training-catalog-data.js'),'utf8'),'stale','check never rewrites files');
  generateTrainingCatalog(tmp,true);
  assert.equal(fs.readFileSync(path.join(tmp,'vc2076-training-catalog-data.js'),'utf8'),read('vc2076-training-catalog-data.js'));
  json.groups.defaults.pop();
  fs.mkdirSync(path.join(tmp,'src/features/training/data'),{recursive:true});fs.writeFileSync(path.join(tmp,'src/features/training/data/training-catalog.json'),JSON.stringify(json));
  assert.throws(()=>generateTrainingCatalog(tmp,true),/Invalid catalog group/);
  assert.equal(fs.readFileSync(path.join(tmp,'vc2076-training-catalog-data.js'),'utf8'),read('vc2076-training-catalog-data.js'),'invalid input never overwrites the last valid generated catalog');
 } finally {fs.rmSync(tmp,{recursive:true,force:true});}
});
test('native classic lexical arrays are reused, with zero network calls and isolated snapshots',()=>execute(`
 import assert from 'node:assert/strict';
 import {runInThisContext} from 'node:vm';
 import {readFileSync} from 'node:fs';
 import {loadTrainingCatalog,loadTrainingGroup} from './src/features/training/catalog-loader.ts';
 const expected=JSON.parse(readFileSync('src/features/training/data/training-catalog.json','utf8')).groups;
 runInThisContext(readFileSync('vc2076-training-catalog-data.js','utf8'));
 assert.equal(Object.hasOwn(globalThis,'defaults'),false,'classic bindings are lexical, not global properties');
 let calls=0;globalThis.fetch=async()=>{calls++;throw Error('offline');};
 const [a,b]=await Promise.all([loadTrainingCatalog(),loadTrainingCatalog()]);
 assert.deepEqual(a,expected);assert.deepEqual(b,expected);assert.equal(calls,0);
 a.defaults[0].nombre='changed';a.defaults.pop();
 assert.deepEqual(b,expected);assert.deepEqual(await loadTrainingCatalog(),expected);
 const group=await loadTrainingGroup('defaults');group[0].nombre='other change';
 assert.equal(runInThisContext('defaults[0].nombre'),expected.defaults[0].nombre);
 assert.deepEqual(await loadTrainingCatalog(),expected);assert.equal(calls,0);
`));
test('incomplete or invalid classic data falls back to one validated JSON request',()=>execute(`
 import assert from 'node:assert/strict';
 import {runInThisContext} from 'node:vm';
 import {readFileSync} from 'node:fs';
 import {loadTrainingCatalog} from './src/features/training/catalog-loader.ts';
 const payload=JSON.parse(readFileSync('src/features/training/data/training-catalog.json','utf8'));
 runInThisContext('const defaults=[];');
 let calls=0;globalThis.fetch=async()=>{calls++;return {ok:true,json:async()=>payload};};
 const [a,b]=await Promise.all([loadTrainingCatalog(),loadTrainingCatalog()]);
 assert.deepEqual(a,payload.groups);assert.deepEqual(b,payload.groups);assert.equal(calls,1);
`));
test('invalid complete native catalog cannot bypass schema checks; offline failure can be retried',()=>execute(`
 import assert from 'node:assert/strict';
 import {runInThisContext} from 'node:vm';
 import {readFileSync} from 'node:fs';
 import {loadTrainingCatalog} from './src/features/training/catalog-loader.ts';
 const payload=JSON.parse(readFileSync('src/features/training/data/training-catalog.json','utf8'));
 runInThisContext(readFileSync('vc2076-training-catalog-data.js','utf8'));
 runInThisContext('defaults.pop()');
 let calls=0;globalThis.fetch=async()=>{calls++;if(calls===1)throw Error('offline');return {ok:true,json:async()=>payload};};
 await assert.rejects(loadTrainingCatalog(),/offline/);
 assert.deepEqual(await loadTrainingCatalog(),payload.groups);assert.equal(calls,2);
`));
