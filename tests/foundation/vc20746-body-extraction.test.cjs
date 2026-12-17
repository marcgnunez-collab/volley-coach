'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const read=name=>fs.readFileSync(path.join(require('node:path').resolve(__dirname,'../..'),name),'utf8');
const manifest=JSON.parse(read('scripts/inline-runtime-manifest-20743.json'));
const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));const sw=read('service-worker.js');
test('all 29 remaining classic body scripts were extracted with the original content and order',()=>{
 const rows=manifest.scripts.filter(r=>r.release==='20.7.46');
 assert.deepEqual(rows.map(r=>r.order),[5,6,7,8,9,11,13,15,19,22,23,24,25,28,29,30,31,32,33,34,35,36,37,38,41,42,43,50,51]);
 for(const row of rows){
  const rev=row.id==='v119-autonomous-pro-script'?'&amp;rev=21.23.8':'';
  const tag=`<script id="${row.id}" src="./${row.path}?v=20.7.46${rev}"></script>`;
  assert.ok(html.indexOf(tag)>html.indexOf('</head>'),row.id);
  assert.ok(sw.includes(`'./${row.path}'`),row.path);
 }
 const r=spawnSync(process.execPath,['scripts/migrate-inline-runtime-20743.mjs','--verify'],{cwd:require('node:path').resolve(__dirname,'../..'),encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/60\/64 external scripts, 4 pending/);
});
test('only the four original critical head slots remain inline, without introducing blocking head requests',()=>{
 const rows=manifest.scripts.filter(r=>r.status==='pending');
 assert.deepEqual(rows.map(r=>r.id),['vc16060-performance-core','vc1602-modules-diagnostic','v118-first-paint-guard','vc59-startup-runtime']);
 for(const row of rows){const pos=html.indexOf(`<script id="${row.id}">`);assert.ok(pos>=0&&pos<html.indexOf('</head>'),row.id);}
 assert.equal(manifest.scripts.filter(r=>r.status==='extracted').length,60);
 const p=require('../../package.json'),lock=require('../../package-lock.json');
 assert.equal(lock.version,p.version);assert.equal(lock.packages[''].version,p.version);
 assert.ok(sw.includes(`const CACHE_NAME='volley-coach-v${p.version}';`));
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20746-catalog-recovery-parity.test.cjs'));
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20746-body-extraction.test.cjs'));
});
