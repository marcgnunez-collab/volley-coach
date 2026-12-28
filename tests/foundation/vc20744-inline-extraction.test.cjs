'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=require('node:path').resolve(__dirname,'../..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const manifest=JSON.parse(read('scripts/inline-runtime-manifest-20743.json'));
const newRows=manifest.scripts.filter(x=>x.release==='20.7.44');
test('nine classic inline scripts move out without losing a single source byte or changing order',()=>{
 assert.equal(manifest.scripts.length,64);
 assert.equal(newRows.length,9);
 assert.equal(manifest.scripts.filter(x=>x.status==='pending').length,4);
 assert.equal(manifest.scripts.filter(x=>x.status==='extracted').length,60);
 const result=spawnSync(process.execPath,['scripts/migrate-inline-runtime-20743.mjs','--verify'],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 assert.match(result.stdout,/60\/64 external scripts, 4 pending/);
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 const sw=read('service-worker.js');
 assert.ok(sw.includes(`const CACHE_NAME='volley-coach-v${require('../../package.json').version}';`));
 for(const row of newRows){
  const tag=`<script id="${row.id}" src="./${row.path}?v=20.7.44"></script>`;
  assert.ok(html.includes(tag),row.id);
  assert.ok(sw.includes(`'./${row.path}'`),row.path);
  // V21.27.1: descuenta solo el cambio aprobado del diagnóstico de nube.
  const delta=require('../../test-audit/fixtures/vc21271-update-notice.json').filter(x=>x.id===row.id).reduce((n,x)=>n+Buffer.byteLength(x.active)-Buffer.byteLength(x.original),0);
  assert.equal(Buffer.byteLength(require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(row.path,read(row.path)))-delta,row.bytes,row.path);
 }
});
test('manifest version, package versions and PWA release stay aligned',()=>{
 const p=require('../../package.json');
 const lock=require('../../package-lock.json');
 const retired=require('../../scripts/retained-legacy-assets.json');
 assert.equal(p.version,lock.version);
 assert.equal(p.version,lock.packages[''].version);
 assert.equal(p.version,retired.updatedIn);
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20744-inline-extraction.test.cjs'));
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20744-training-filter-migration.test.cjs'));
});
