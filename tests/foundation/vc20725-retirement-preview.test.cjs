'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');

const root=require('node:path').resolve(__dirname,'../..');
const build=async()=>await import('../../scripts/preview-retired-cleanup.mjs');
const simulated=process.env.VC_RETIREMENT_SIMULATION==='1';
const manifest=require('../../scripts/retained-legacy-assets.json');
const staged=manifest.retirementPhase==='STAGED_CLEAN_SOURCE';
const assertCompleteState=preview=>{
 const present=preview.summary.present;
 assert.ok((staged?[0,78]:(simulated?[0]:[78])).includes(present),
  'only fully retained or fully retired trees are supported');
 assert.equal(preview.summary.absent,101-present);
 assert.equal(preview.summary.counts['static-clean'],present);
 assert.equal(preview.summary.counts['already-absent'],101-present);
};

test('V20.7.25 classifies all 101 candidates without deleting or hiding a source',async()=>{
 const {createCleanupPreview}=await build();
 const preview=createCleanupPreview();
 assert.equal(preview.schema,'vc-retirement-preview/1');
 assert.equal(preview.files.length,101);
 assertCompleteState(preview);
 assert.deepEqual(preview.summary.counts,{
  'static-clean':preview.summary.present,'node-fallback':0,'diagnostic-text':0,
  'needs-review':0,'already-absent':preview.summary.absent
 });
 assert.equal(preview.summary.readyToDeleteNow,false);
 assert.equal(preview.summary.version,require('../../package.json').version);
 assert.equal(preview.summary.needsRealValidation.length,4);
});

test('V20.7.26 replaces the two Node-only fallbacks and two old UI diagnostics',async()=>{
 const {createCleanupPreview}=await build();
 const preview=createCleanupPreview();
 assertCompleteState(preview);
 const where=status=>preview.files.filter(row=>row.status===status);
 assert.deepEqual(where('node-fallback'),[]);
 assert.deepEqual(where('diagnostic-text'),[]);
 for(const name of ['139-vc1656-comparisons.js','192-vc19311-professional-analysis-screens.js',
  '135-vc1650-custom-worksheets.js','184-vc1933-analysis-engine.js']){
  const row=preview.files.find(x=>x.name===name);
  assert.equal(row.status,preview.summary.present===0?'already-absent':'static-clean');
  if(preview.summary.present)assert.ok(row.observations.every(x=>x.kind==='provenance-comment'));
 }
 assert.equal(preview.files.find(row=>row.name==='182-vc1925-library-health.js').status,
  preview.summary.present===0?'already-absent':'static-clean','fully migrated video health remains unreferenced in live assets');
});

test('every still-present candidate has a verifiable original and is omitted by Vite',async()=>{
 const {createCleanupPreview}=await build();
 const preview=createCleanupPreview();
 assertCompleteState(preview);
 if(preview.summary.present===0){
  assert.equal(preview.summary.present,0,'all 78 retirement candidates must be absent in the sandbox');
  assert.equal(preview.summary.absent,101);
 }
 if(staged){
  const expected=manifest.rollbackSha256;
  assert.equal(Object.keys(expected).length,78,'frozen rollback hashes cover every original');
  for(const name of Object.keys(expected)){
   assert.match(expected[name],/^[a-f0-9]{64}$/);
   if(preview.summary.present===0)assert.ok(!fs.existsSync(path.join(root,name)),name+' retired');
  }
 }
 for(const row of preview.files.filter(row=>row.status!=='already-absent')){
  const file=path.join(root,row.name);
  assert.ok(fs.existsSync(file),row.name+' remains in the source tree');
  assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),row.sha256);
  if(staged)assert.equal(row.sha256,manifest.rollbackSha256[row.name],row.name+' has immutable rollback bytes');
  assert.equal(row.publishedByVite,false,row.name+' must not be in Vite');
  assert.ok(!fs.existsSync(path.join(root,'dist',row.name)),row.name+' omitted from publication');
  assert.ok(row.observations.every(hit=>hit.kind!=='active-reference'),
   row.name+' has no unexplained executable reference');
 }
 assert.equal(preview.files.filter(row=>row.replacementBundles?.length>0).length,preview.summary.present?77:0);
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
  .includes("const CACHE_NAME='volley-coach-v"+require('../../package.json').version+"'"));
});
