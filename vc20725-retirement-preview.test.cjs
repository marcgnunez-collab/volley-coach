'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');

const root=__dirname;
const build=async()=>await import('./scripts/preview-retired-cleanup.mjs');

test('V20.7.25 classifies all 101 candidates without deleting or hiding a source',async()=>{
 const {createCleanupPreview}=await build();
 const preview=createCleanupPreview();
 assert.equal(preview.schema,'vc-retirement-preview/1');
 assert.equal(preview.files.length,101);
 assert.equal(preview.summary.present,78);
 assert.equal(preview.summary.absent,23);
 assert.deepEqual(preview.summary.counts,{
  'static-clean':78,'node-fallback':0,'diagnostic-text':0,
  'needs-review':0,'already-absent':23
 });
 assert.equal(preview.summary.readyToDeleteNow,false);
 assert.equal(preview.summary.version,require('./package.json').version);
 assert.equal(preview.summary.needsRealValidation.length,4);
});

test('V20.7.26 replaces the two Node-only fallbacks and two old UI diagnostics',async()=>{
 const {createCleanupPreview}=await build();
 const preview=createCleanupPreview();
 const where=status=>preview.files.filter(row=>row.status===status);
 assert.deepEqual(where('node-fallback'),[]);
 assert.deepEqual(where('diagnostic-text'),[]);
 for(const name of ['139-vc1656-comparisons.js','192-vc19311-professional-analysis-screens.js',
  '135-vc1650-custom-worksheets.js','184-vc1933-analysis-engine.js']){
  const row=preview.files.find(x=>x.name===name);
  assert.equal(row.status,'static-clean');
  assert.ok(row.observations.every(x=>x.kind==='provenance-comment'));
 }
 assert.equal(preview.files.find(row=>row.name==='182-vc1925-library-health.js').status,
  'static-clean','fully migrated video health remains unreferenced in live assets');
});

test('every still-present candidate has a verifiable original and is omitted by Vite',async()=>{
 const {createCleanupPreview}=await build();
 const preview=createCleanupPreview();
 for(const row of preview.files.filter(row=>row.status!=='already-absent')){
  const file=path.join(root,row.name);
  assert.ok(fs.existsSync(file),row.name+' remains in the source tree');
  assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),row.sha256);
  assert.equal(row.publishedByVite,false,row.name+' must not be in Vite');
  assert.ok(!fs.existsSync(path.join(root,'dist',row.name)),row.name+' omitted from publication');
  assert.ok(row.observations.every(hit=>hit.kind!=='active-reference'),
   row.name+' has no unexplained executable reference');
 }
 assert.equal(preview.files.filter(row=>row.replacementBundles?.length>0).length,77);
});

test('CLI JSON inventory is deterministic and reports no immediate delete permission',()=>{
 const run=()=>execFileSync(process.execPath,['scripts/preview-retired-cleanup.mjs','--json'],{
  cwd:root,encoding:'utf8'
 });
 const a=run(),b=run();
 assert.equal(a,b,'read-only inventory is stable across repeated checks');
 const parsed=JSON.parse(a);
 assert.equal(parsed.summary.readyToDeleteNow,false);
 assert.equal(parsed.files.length,101);
 assert.ok(fs.readFileSync(path.join(root,'service-worker.js'),'utf8')
  .includes('cleanup-preflight-20.7.25'));
});
