'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=require('node:path').resolve(__dirname,'../..');
const read=path=>fs.readFileSync(require('node:path').join(root,path),'utf8');
test('The new typed catalog stays read-only and the old training startup remains authoritative',()=>{
 const runtime=read('src/features/training/catalog-runtime.ts');
 const entry=read('src/vc2055-entry.ts');
 const loader=read('src/features/training/catalog-loader.ts');
 assert.ok(runtime.includes('readOnly:true'));
 assert.ok(runtime.includes('win.document.addEventListener(\'click\''));
 assert.ok(runtime.includes('warmTrainingCatalog().then('));
 assert.ok(entry.includes("from './features/training/catalog-runtime'"));
 assert.ok(entry.includes(' installTrainingCatalogBridge(window);'));
 assert.ok(loader.includes('fetch(new URL(CATALOG_FILE, base))'));
 assert.ok(require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')).includes('id="vc2076-training-catalog-data"'));
});
test('JSON catalog is cached only after usage, while unrelated JSON and Supabase are not intercepted',()=>{
 const sw=read('service-worker.js');
 assert.ok(sw.includes('/\\/vc20742-training-catalog\\.json$/i.test(u.pathname)'));
 assert.ok(sw.includes('if(url.origin!==self.location.origin||isCloudOrApi(url))return;'));
 assert.ok(!sw.includes("SHELL.push('./vc20742-training-catalog.json'"));
});
test('The catalog JSON matches seven frozen groups and 846 records',()=>{
 const result=spawnSync(process.execPath,['scripts/verify-training-catalog-json.mjs'],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 assert.match(result.stdout,/7 groups, 846 records/);
});
