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
test('canonical JSON generates exact historical boot bytes without writing sources',async()=>{
 const {renderClassicTrainingCatalog,renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');
 const json=JSON.parse(read('src/features/training/data/training-catalog.json'));
 const bytes=renderClassicAsset(root,'vc2076-training-catalog-data.js');
 assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),'01b8e8bb3bf39398b6670c1af2867cb858de829f357bb4b55b01b19adcf95cf7');
 assert.equal(renderClassicTrainingCatalog(json),bytes.toString('utf8'));
 assert.equal(bytes.length,481364);
 assert.equal(fs.existsSync(path.join(root,'vc2076-training-catalog-data.js')),false);
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vc-catalog-'));
 try {
  const canonical=path.join(tmp,'src/features/training/data/training-catalog.json');fs.mkdirSync(path.dirname(canonical),{recursive:true});fs.writeFileSync(canonical,JSON.stringify(json));
  const output=path.join(tmp,'vc2076-training-catalog-data.js');
  assert.deepEqual(renderClassicAsset(tmp,'vc2076-training-catalog-data.js'),bytes);
  assert.equal(fs.existsSync(output),false);
  fs.writeFileSync(output,'stale');assert.deepEqual(renderClassicAsset(tmp,'vc2076-training-catalog-data.js'),bytes);
  assert.equal(fs.readFileSync(output,'utf8'),'stale');fs.unlinkSync(output);
  json.groups.defaults.pop();fs.writeFileSync(canonical,JSON.stringify(json));
  assert.throws(()=>renderClassicAsset(tmp,'vc2076-training-catalog-data.js'),/Invalid catalog group/);
  assert.equal(fs.existsSync(output),false);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
test('native classic lexical arrays are reused, with zero network calls and isolated snapshots',()=>execute(`
 import assert from 'node:assert/strict';
 import {runInThisContext} from 'node:vm';
 import {readFileSync} from 'node:fs';
 import {loadTrainingCatalog,loadTrainingGroup} from './src/features/training/catalog-loader.ts';
 const expected=JSON.parse(readFileSync('src/features/training/data/training-catalog.json','utf8')).groups;
 runInThisContext((await import('./scripts/build-classic-assets.mjs')).renderClassicAsset(process.cwd(),'vc2076-training-catalog-data.js').toString('utf8'));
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
 runInThisContext((await import('./scripts/build-classic-assets.mjs')).renderClassicAsset(process.cwd(),'vc2076-training-catalog-data.js').toString('utf8'));
 runInThisContext('defaults.pop()');
 let calls=0;globalThis.fetch=async()=>{calls++;if(calls===1)throw Error('offline');return {ok:true,json:async()=>payload};};
 await assert.rejects(loadTrainingCatalog(),/offline/);
 assert.deepEqual(await loadTrainingCatalog(),payload.groups);assert.equal(calls,2);
`));

test('Vite HTML preservation keeps exact synchronous script position and attributes',async()=>{
 const {preserveBuildOnlyScripts,restoreBuildOnlyScripts,CLASSIC_BUILD_SOURCES}=await import('../../scripts/build-classic-assets.mjs');
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),tag=html.match(/<script id="vc2076-training-catalog-data"[^>]*><\/script>/)[0];
 const protectedHtml=preserveBuildOnlyScripts(html);
 assert.notEqual(protectedHtml,html);assert.ok(!protectedHtml.includes(tag));
 const originals=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/([^"?]+)(?:\?[^"]*)?"[^>]*>\s*<\/script>/gi)].filter(m=>Object.hasOwn(CLASSIC_BUILD_SOURCES,m[1])).map(m=>m[0]);
 const preserved=[...protectedHtml.matchAll(/<!--vc2131-build-classic:([A-Za-z0-9+/=]+)-->/g)].map(m=>Buffer.from(m[1],'base64').toString('utf8'));
 assert.deepEqual(preserved,originals);
 assert.equal(preserved.length,Object.keys(CLASSIC_BUILD_SOURCES).length);
 assert.equal(restoreBuildOnlyScripts(protectedHtml),html);
 assert.ok(preserved.includes(tag));
});
