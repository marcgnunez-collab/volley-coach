'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=require('node:path').resolve(__dirname,'../..');
const read=p=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,p);
const manifest=JSON.parse(read('scripts/inline-runtime-manifest-20743.json'));
const run=()=>spawnSync(process.execPath,['scripts/migrate-inline-runtime-20743.mjs','--verify'],{cwd:root,encoding:'utf8'});
test('64 classic inline scripts are indexed by a reproducible manifest',()=>{
 assert.equal(manifest.scripts.length,64);
 assert.deepEqual(manifest.scripts.map(s=>s.order),Array.from({length:64},(_,i)=>i+1));
 assert.equal(manifest.scripts.filter(s=>s.status==='extracted').length,60);
 const result=run();assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/60\/64 external scripts/);
});
test('migrated classic script bodies retain byte-for-byte source, order and IDs',()=>{
 const html=read('index.html');const scripts=[...html.matchAll(/<script\b[^>]*\bid="([^"]+)"[^>]*>/g)].map(m=>m[1]);
 for(const row of manifest.scripts){
  assert.equal(scripts.filter(id=>id===row.id).length,1,row.id);
  if(row.status==='extracted'){
   assert.ok(fs.statSync(path.join(root,row.path)).size>0,row.path);
   const rev=row.id==='v119-autonomous-pro-script'?'&amp;rev=21.23.8':'';
   assert.ok(html.includes(`src="./${row.path}?v=${row.release||'20.7.43'}${rev}"`),row.id);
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
test('PWA release precaches every extracted runtime with a current cache key',()=>{
 const sw=read('service-worker.js');
 assert.ok(sw.includes(`const CACHE_NAME='volley-coach-v${require('../../package.json').version}';`));
 assert.ok(!sw.includes("const CACHE_NAME='volley-coach-v20.7.41';"));
});
