'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=require('node:path').resolve(__dirname,'../..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const manifest=JSON.parse(read('scripts/inline-runtime-manifest-20743.json'));
const version=require('../../package.json').version;
const migrated=manifest.scripts.filter(row=>row.release==='20.7.45');
test('ten approved inline scripts are now exact classic external sources in original execution slots',()=>{
 assert.equal(version,require('../../package-lock.json').version);
 assert.deepEqual(migrated.map(row=>row.order),[10,12,14,16,17,18,20,21,26,27]);
 assert.equal(manifest.scripts.length,64);
 assert.equal(manifest.scripts.filter(row=>row.status==='extracted').length,60);
 assert.equal(manifest.scripts.filter(row=>row.status==='pending').length,4);
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));const sw=read('service-worker.js');
 for(const row of migrated){
  assert.match(row.path,/^inline-v20745-\d\d-[\w-]+\.js$/);
  assert.ok(html.includes(`<script id="${row.id}" src="./${row.path}?v=20.7.45"></script>`),row.id);
  assert.ok(sw.includes(`'./${row.path}'`),row.path);
  const body=read(row.path);const original=row.id==='v841-code-cheat-module'?require('../../scripts/verify-dv229-ui.mjs').restoreDv229Inline(body):body;assert.equal(Buffer.byteLength(original),row.bytes,row.path);
 }
 assert.ok(sw.includes(`const CACHE_NAME='volley-coach-v${version}';`));
});
test('all 64 original script bodies and their parser ordering reconstruct byte-for-byte',()=>{
 const r=spawnSync(process.execPath,['scripts/migrate-inline-runtime-20743.mjs','--verify'],{cwd:root,encoding:'utf8'});
 assert.equal(r.status,0,r.stderr||r.stdout);
 assert.match(r.stdout,/60\/64 external scripts, 4 pending/);
});
test('release scripts and retained asset inventory versions are synchronized',()=>{
 const lock=require('../../package-lock.json');const retained=require('../../scripts/retained-legacy-assets.json');
 assert.equal(lock.version,version);assert.equal(lock.packages[''].version,version);
 assert.equal(retained.updatedIn,version);
 const scripts=require('../../package.json').scripts;
 for(const item of ['vc20745-inline-extraction.test.cjs','vc20745-training-primary.test.cjs'])
  assert.ok(require('../../scripts/foundation-suites.json').includes(item));
});
