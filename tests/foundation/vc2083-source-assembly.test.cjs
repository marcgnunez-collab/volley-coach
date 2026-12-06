'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
test('17 ordered scouting sources reproduce the published closure exactly; production asset name stays stable',async()=>{
 const {assembleScouting,readScoutingParts,renderScoutingRuntime,CORE}=await import('../../scripts/assemble-legacy-scouting.mjs');
 const result=assembleScouting(root);assert.equal(result.parts,17);assert.equal(renderScoutingRuntime(root),read(CORE));assert.ok(readScoutingParts(root).includes("/* VC2141_WRITER:point */"));assert.ok(result.bytes>600000);
 assert.ok(read('index.html').includes(CORE));assert.ok(!read('scripts/legacy-root-inventory.json').includes(CORE));assert.ok(!fs.existsSync(path.join(root,CORE)));assert.ok(Object.hasOwn((await import('../../scripts/build-classic-assets.mjs')).CLASSIC_BUILD_SOURCES,CORE));
 assert.ok(!read('index.html').includes('legacy-src/'));assert.ok(!read('service-worker.js').includes('legacy-src/'));
 assert.match(JSON.parse(read('package.json')).scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('assemble-legacy-scouting.mjs'));
});
test('assembly gate detects duplicate outputs, unknown parts and missing fragments',async()=>{
 const {assembleScouting,CORE}=await import('../../scripts/assemble-legacy-scouting.mjs');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc2083-'));
 try{fs.cpSync(path.join(root,'legacy-src'),path.join(dir,'legacy-src'),{recursive:true});for(const name of ['scripts/scout-writer-routes.json',...new Set(require('../../scripts/scout-writer-routes.json').map(r=>r.source))]){fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true});fs.copyFileSync(path.join(root,name),path.join(dir,name));}fs.writeFileSync(path.join(dir,CORE),read(CORE));
 const m=JSON.parse(read('legacy-src/scouting/manifest.json')),p=path.join(dir,'legacy-src/scouting',m.parts.at(-1).file),old=fs.readFileSync(p,'utf8');
 assert.throws(()=>assembleScouting(dir),/Duplicate build-only/);fs.unlinkSync(path.join(dir,CORE));assert.equal(assembleScouting(dir).bytes,Buffer.byteLength(read(CORE)));
 fs.writeFileSync(p+'.extra','');assert.throws(()=>assembleScouting(dir),/Unregistered or missing/);fs.unlinkSync(p+'.extra');fs.unlinkSync(p);assert.throws(()=>assembleScouting(dir),/Unregistered or missing/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('canonical training and clip source has exactly 17 generated routes and no retired global adapters',async()=>{
 const {generateTrainingVideo,rewrite}=await import('../../scripts/generate-training-video-core.mjs');assert.equal(generateTrainingVideo(root),17);
 for(const name of ['src/training/session-runtime.ts','src/video/clip-read-runtime.ts','src/features/training/session-runtime.ts','src/features/video/clip-read-runtime.ts'])assert.ok(!fs.existsSync(path.join(root,name)));
 for(const name of ['002-core-training-v150-monolithic.js','026-v720-clip-studio-module.js','src/vc2055-entry.ts'])assert.doesNotMatch(read(name),/VC_TRAINING_SESSION_20761|VC_CLIP_READ_20761|installTrainingSessionBridge|installClipReadBridge/);
 const source=read('002-core-training-v150-monolithic.js');assert.throws(()=>rewrite(root,'002-core-training-v150-monolithic.js',source.replace('/* VC2083_GENERATED_fundamentosConMinutos_0_BEGIN */','/* damaged */')),/Missing generated boundary/);
});
