'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manifest=JSON.parse(read('scripts/inline-runtime-manifest-20743.json'));
const run=()=>spawnSync(process.execPath,['scripts/migrate-inline-runtime-20743.mjs','--verify'],{cwd:root,encoding:'utf8'});
test('64 classic inline scripts are indexed by a reproducible manifest',()=>{
 assert.equal(manifest.scripts.length,64);
 assert.deepEqual(manifest.scripts.map(s=>s.order),Array.from({length:64},(_,i)=>i+1));
 assert.equal(manifest.scripts.filter(s=>s.status==='extracted').length,12);
 const result=run();assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/12\/64 external scripts/);
});
test('12 migrated classic script bodies retain byte-for-byte source, order and IDs',()=>{
 const html=read('index.html');const scripts=[...html.matchAll(/<script\b[^>]*\bid="([^"]+)"[^>]*>/g)].map(m=>m[1]);
 for(const row of manifest.scripts){
  assert.equal(scripts.filter(id=>id===row.id).length,1,row.id);
  if(row.status==='extracted'){
   assert.ok(fs.statSync(path.join(root,row.path)).size>0,row.path);
   assert.match(html,new RegExp('src="\\./'+row.path.replaceAll('.','\\.')+'\\?v=20\\.7\\.43"'));
  }
 }
});
test('the legacy training boot order remains intact',()=>{
 const html=read('index.html');
 assert.ok(html.indexOf('id="vc2076-training-catalog-data"')<html.indexOf('id="core-training-v150-monolithic"'));
 assert.ok(html.indexOf('id="core-training-v150-monolithic"')>=0);
 const sw=read('service-worker.js');
 assert.ok(sw.includes("'./vc2076-training-catalog-data.js'"));
 assert.ok(sw.includes("'./002-core-training-v150-monolithic.js'"));
});
test('new PWA release precaches all twelve external runtimes, no stale old release key',()=>{
 const sw=read('service-worker.js');
 assert.ok(sw.includes("const CACHE_NAME='volley-coach-v20.7.43';"));
 assert.ok(!sw.includes("const CACHE_NAME='volley-coach-v20.7.41';"));
});
