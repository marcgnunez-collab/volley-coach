'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'../..'),read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,name);
test('102 feature-owned sources rebuild 23 legacy assets; reject unregistered files and drift',async()=>{
 const {assembleWorkspaces,BUILD_ONLY_WORKSPACES}=await import('../../scripts/assemble-workspace-sources.mjs');
 const m=JSON.parse(read('legacy-src/workspaces/manifest.json'));
 assert.deepEqual(assembleWorkspaces(root),{bundles:23,parts:102,bytes:m.bundles.reduce((n,b)=>n+Buffer.byteLength(read(b.output)),0)});
 assert.equal(new Set(m.bundles.flatMap(b=>b.parts.map(p=>p.file.split('/')[0]))).size,13);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc20102-'));
 try{
  fs.mkdirSync(path.join(dir,'legacy-src'));fs.cpSync(path.join(root,'legacy-src/workspaces'),path.join(dir,'legacy-src/workspaces'),{recursive:true});
  fs.mkdirSync(path.join(dir,'src/features/video'),{recursive:true});fs.cpSync(path.join(root,'src/features/video/runtime'),path.join(dir,'src/features/video/runtime'),{recursive:true});
  fs.mkdirSync(path.join(dir,'src/features/analytics'),{recursive:true});
  for(const name of ['free-search-code.ts','free-search-wizard.ts','analysis-query.ts'])fs.copyFileSync(path.join(root,'src/features/analytics',name),path.join(dir,'src/features/analytics',name));
  for(const b of m.bundles)if(!BUILD_ONLY_WORKSPACES.includes(b.output))fs.copyFileSync(path.join(root,b.output),path.join(dir,b.output));
  const duplicate=path.join(dir,BUILD_ONLY_WORKSPACES[0]);fs.writeFileSync(duplicate,read(BUILD_ONLY_WORKSPACES[0]));assert.throws(()=>assembleWorkspaces(dir),/Duplicate build-only workspace/);fs.unlinkSync(duplicate);
  assert.equal(assembleWorkspaces(dir).bundles,23);
  assert.ok(m.bundles.every(b=>!fs.existsSync(path.join(dir,b.output))));
  const extra=path.join(dir,'legacy-src/workspaces/extra.js.part');fs.writeFileSync(extra,'');assert.throws(()=>assembleWorkspaces(dir),/Unregistered or missing/);fs.unlinkSync(extra);
  const orphan=path.join(dir,'999-orphan.js');fs.writeFileSync(orphan,'/* VC20711_SOURCE_BEGIN:v999-example */\n');assert.throws(()=>assembleWorkspaces(dir),/Unregistered marked bundle/);fs.unlinkSync(orphan);
  const body=path.join(dir,'legacy-src/workspaces',m.bundles[0].parts[0].file);fs.unlinkSync(body);assert.throws(()=>assembleWorkspaces(dir));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('training model exports exactly the calculations actually used by the legacy workflow',async()=>{
 const m=await import('../../src/features/training/workflow-model.mjs'),api=require('../../test-audit/canonical-analysis-fixture.cjs').requireRuntimeSource(root,'226-vc2040-training-pro-workflow.js');
 const raw={goal:'  Recepción  ',playerGoals:{1:' Leer el saque ',bad:'ignore'},exerciseStatus:{2:{status:'Hecho',notes:' bien '},3:{status:'Parcial'}},evaluation:{result:'Sí'}};
 assert.deepEqual(m.normalizePro(raw),api.normalizePro(raw));
 assert.deepEqual(m.normalizePro(raw),{goal:'Recepción',success:'',playerGoals:{1:'Leer el saque'},exerciseStatus:{2:{status:'Hecho',notes:'bien'},3:{status:'Parcial',notes:''}},evaluation:{result:'Sí',review:'',next:''}});
 for(const field of ['goal','success','player-goal','exercise-status','exercise-note','result','review','next','unknown'])assert.deepEqual(m.updatePro(raw,field,' Parcial ',2),api.updatePro(raw,field,' Parcial ',2));
 assert.equal(raw.goal,'  Recepción  ');assert.equal(m.safeVideo('javascript:alert(1)'),'');
 const attendance=[{status:'Presente'},{status:'Parcial'},{status:'Sin registrar'}],exercises=[{id:2},{id:3},{id:4}];
 const expected={present:1,partial:1,confirmed:2,roster:3,finished:1,partialExercises:1,totalExercises:3,missingExercises:1};
 assert.deepEqual(m.report(exercises,attendance,raw),expected);assert.deepEqual(api.report(exercises,attendance,raw),expected);
 const h={id:5,trainingPro:raw,ejercicios:exercises,attendanceStatus:attendance};assert.deepEqual(m.summarizeHistory([h,h]),{sessions:1,reviewed:1,fullyCompleted:1,attendanceConfirmed:2});
 assert.deepEqual(m.summarizeHistory([h,h]),api.summarizeHistory([h,h]));
});
test('unchanged refresh retains live draft; changed markup and context reset replace it',async()=>{
 const {createOwnedMarkupRenderer}=await import('../../src/features/training/ui/render-owned-markup.mjs');
 const a=createOwnedMarkupRenderer(),b=createOwnedMarkupRenderer();let writes=0,html='',draft='';
 const node={get innerHTML(){return html},set innerHTML(value){html=value;draft='';writes++;}};
 assert.equal(a.write(node,'<input value="a">'),true);draft='typing';
 for(let i=0;i<100;i++)assert.equal(a.write(node,'<input value="a">'),false);
 assert.equal(writes,1);assert.equal(draft,'typing');assert.equal(a.write(node,'<input value="b">'),true);assert.equal(writes,2);
 a.reset();assert.equal(a.write(node,'<input value="b">'),true);assert.equal(writes,3);assert.equal(b.write(node,'<input value="b">'),true);assert.equal(a.write(null,'x'),false);
});
test('workflow generator is wired into prebuild, cache revision and scoped invalidation',async()=>{
 const {generateTrainingWorkflow}=await import('../../scripts/generate-training-workflow.mjs');assert.ok(generateTrainingWorkflow(root).bytes>0);
 const pkg=JSON.parse(read('package.json')),ui=read('legacy-src/training-workflow/runtime.js.part');
 assert.match(pkg.scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('assemble-workspace-sources.mjs'));assert.match(pkg.scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-training-workflow.mjs'));
 assert.match(read('index.html'),/226-vc2040-training-pro-workflow\.js\?v=20\.4\.0&amp;rev=20\.10\.2/);
 assert.match(ui,/if\(data\.team!==lastTeam\).*currentMarkup\.reset/);assert.match(ui,/if\(data\.meta!==currentMeta\).*currentMarkup\.reset/);
 assert.match(ui,/if\(record!==lastHistoryRecord\).*historyMarkup\.reset/);assert.match(ui,/currentMarkup\.reset\(\);renderCurrent\(\)/);assert.match(ui,/historyMarkup\.reset\(\);renderHistory\(\)/);
 for(const file of ['index.html','service-worker.js'])assert.doesNotMatch(read(file),/legacy-src\/workspaces/);
});

// V21.54.0 withdrew four technical/obsolete segments. Put those exact bytes back
// before checking the frozen hashes; any other edit still fails them.
const retiredSegments=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync(path.join(root,'test-audit/fixtures/vc21540-retired-segments.json.gz'))).toString('utf8'));
function restoreRetired(name,source){
 for(const row of retiredSegments[name]||[]){assert.equal(source.split(row.active).length,2,'Unexpected change next to a retired segment: '+name);source=source.replace(row.active,()=>row.original);}
 return source;
}
// Frozen migration baseline from the V20.13.1 tracked outputs. Update a hash
// only after an intentional change to the corresponding canonical source.
test('V20.14.0 emits 23 byte-exact workspace assets without tracked duplicates',async()=>{
 const {BUILD_ONLY_WORKSPACES}=await import('../../scripts/assemble-workspace-sources.mjs');
 const {CLASSIC_BUILD_SOURCES,renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');
 const {createHash}=require('node:crypto');
 const expected={
  "153-vc1780-cross-analysis.js": "8e9a44eb686ec5541b60a69ec6033c7d938ad6f1acb56e0dd6aff3e7434ff350",
  "166-vc1860-training-planner.js": "99eec4c3c9c844d8333880ab7313709d0f63a6e067995fd47a45cd7d5c76dca2",
  "134-vc1644-training-planning.js": "6ddcaa9015d7d91a730d8355160a30c992748ad604a97b2f7fbed9d16d893263",
  "181-vc1924-clip-studio-workbench.js": "c66df676f1c5cc0c1ab7c572af2df9ec49ae874badfd14834dcc449363d140ac",
  "030-v752-native-pdf-fix.js": "3a802ef03bc812aeef71d60f7ebe86a70661d5d1be75ab92b3b1cbd1d25a5bc4",
  "102-vc1601-analysis-performance.js": "af707d006e235695b43df36ed769112df1d4d6fa08321d1f60f3a9bbaf272c12",
  "147-vc1730-analysis-workspace.js": "816b62e1daab53766bf04a357b1c6d04241b9479e5737c221eb4817756e85a56",
  "099-vc158-bench-runtime.js": "e474289763862de16a80c7791f89b9c428164fa3b856fdc233cc07c5c8bbf19e",
  "168-vc1881-setter-pro.js": "8b6b16a011641fbc4f118d99779f5c32478af0d2ef408ac16df112abe25c3b43",
  // V21.2.2: native grid makes the code panel display:contents; the zone
  // board now tests the actual input rectangle and V21.2.3 mounts it in the fullscreen host.
  "132-vc1642-video-studio-pro.js": "16085c68131011ddd9c66a0567cd10878fad54024dbf18cca793373e7258685d",
  "vc2074-club-workspace-unified.js": "e5ce7d3fdf74ce0f6488a30669903739bc04ce874bcfab53233235728ceafd3b",
  "vc2075-analysis-ui-unified.js": "e1c8aefdb8a1bd6d5d79213350f87c2dc171ff2887018a722a556ff81d151be6",
  "vc2072-tactical-intelligence-unified.js": "b35457ba6349d0d9385dd7d0d081a7fc3c469fcd976486361df92ea4a6eb3ad1",
  "198-vc193161-distribution-intelligence.js": "d06a356165a4fc29e49d74fb14ec8fd9947574c5bac501053e44cf7dd17e968a",
  "193-vc19312-video-scoreboard.js": "8b39418e472805d46f8995d2b2ca34ca025a2100269d795220c01fb336c5a968",
  "inline-v5117-v51113-postmatch-stats.js": "27539a1b3b759ed45ec593a01fa0f5f9cf154f4fff84975272142a1b1c4086e4",
  "138-vc1655-tactical-video.js": "337b4f99c773e9e467b8a488bd0ac4c0349e7d78084483858cabe6b4b6020028",
  "026-v720-clip-studio-module.js": "83f0cb252f8fa0af86b58df1ba5d0f7b1b495fc2d204b1ffe9371205f30bfde4",
  "028-v740-live-scout-video-module.js": "75e457f6a6b177d22104d9621c5dbaa7622e344598eba554000212de451e6d4a",
  "162-vc1830-video-workspaces.js": "02f0de64571a68c756c3e66f0c648bd848715ffff9cc0a465bcb40687af7ea29",
  "vc2075-review-tools-unified.js": "2d440d38342af69496e12de122a8edee01d4447f1a99232351c3e5782c69081c",
  "vc2073-diagnostics-unified.js": "5572c0d34e7bf7bfc5b5fe8384fa803de5fead5ab6e8256c7c45a4206d14f0b9",
  "vc20722-sync-bridge-unified.js": "254a9632e0de637578b460b66e18e6d72d8c2b1375ce00362f2f785125c7d3a3"
};
 assert.deepEqual([...BUILD_ONLY_WORKSPACES].sort(),Object.keys(expected).sort());
 const html=read('index.html'),sw=read('service-worker.js');
 for(const name of BUILD_ONLY_WORKSPACES){
  assert.ok(Object.hasOwn(CLASSIC_BUILD_SOURCES,name));
  assert.ok(!fs.existsSync(path.join(root,name)),name+' must not be stored in Git');
  const bytes=renderClassicAsset(root,name);
  let historical=require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(name,restoreRetired(name,bytes.toString('utf8')));
  const project=require('../../test-audit/fixtures/dv229-historical.cjs').workspace;
  for(const segment of name==='132-vc1642-video-studio-pro.js'?['118-vc1611-video-sync-assistant.js','119-vc1612-video-analytics.js','120-vc1613-zone-board.js','131-vc1641-code-assistant.js']:name==='099-vc158-bench-runtime.js'?['097-vc156-historical-pro-runtime.js']:name==='vc2073-diagnostics-unified.js'?['231-vc2051-scouting-expert.js']:name==='198-vc193161-distribution-intelligence.js'?['195-vc19314-integrated-video-workspace.js',name]:name==='vc2075-analysis-ui-unified.js'?['206-vc193195-professional-tactical-tables.js','191-vc19310-professional-analysis-architecture.js']:name==='vc2075-review-tools-unified.js'?['199-vc19317-video-montage-pro.js','200-vc19318-worksheets-reports-pro.js']:[]){
   const begin='SOURCE_BEGIN:'+segment+' */\n',end='\n/*';const a=historical.indexOf(begin)+begin.length;const b=historical.indexOf(end+' VC'+(name.startsWith('132')?'20714':name.startsWith('198')||name.startsWith('099')?'20718':['vc2075-analysis-ui-unified.js','vc2075-review-tools-unified.js'].includes(name)?'2075':'2073')+'_SOURCE_END:'+segment+' */',a);
   assert.ok(a>=begin.length&&b>a);historical=historical.slice(0,a)+project(segment,historical.slice(a,b))+historical.slice(b);
  }
  if(['147-vc1730-analysis-workspace.js','166-vc1860-training-planner.js'].includes(name))for(const segment of name==='147-vc1730-analysis-workspace.js'?['143-vc1700-professional-workspace.js','170-vc1900-unified-workflow.js','145-vc1710-training-workspace.js']:['164-vc1850-home-dashboard.js','165-vc1851-match-center-pro.js']){
   const a=historical.indexOf('SOURCE_BEGIN:'+segment+' */\n')+('SOURCE_BEGIN:'+segment+' */\n').length;
   const b=historical.indexOf('\n/* '+(name==='147-vc1730-analysis-workspace.js'?'VC20716':'VC20717')+'_SOURCE_END:'+segment+' */',a);assert.ok(b>a);
   historical=historical.slice(0,a)+project(segment,historical.slice(a,b))+historical.slice(b);
  }
  if(name==='193-vc19312-video-scoreboard.js')for(const segment of ['189-vc1938-professional-data-engine.js','190-vc1939-rally-search-pro.js',name]){
   const begin='VC20717_SOURCE_BEGIN:'+segment+' */\n',a=historical.indexOf(begin)+begin.length,b=historical.indexOf('\n/* VC20717_SOURCE_END:'+segment+' */',a);assert.ok(a>=begin.length&&b>a);historical=historical.slice(0,a)+project(segment,historical.slice(a,b))+historical.slice(b);
  }
  if(name==='162-vc1830-video-workspaces.js'){
   // Reverse the approved timeline change in its own bundled component before
   // reconstructing the original presentation and checking the frozen digest.
   const segment='160-vc1810-video-studio-layout.js';
   const begin='/* VC20715_SOURCE_BEGIN:'+segment+' */\n';
   const a=historical.indexOf(begin)+begin.length;
   const b=historical.indexOf('\n/* VC20715_SOURCE_END:'+segment+' */',a);
   assert.ok(a>=begin.length&&b>a,'complete video timeline component');
   historical=historical.slice(0,a)+project(segment,historical.slice(a,b))+historical.slice(b);
   historical=require('../../test-audit/fixtures/dv229-historical.cjs').videoPresentation(historical);
  }
  if(name==='198-vc193161-distribution-intelligence.js')historical=require('../../test-audit/fixtures/dv229-historical.cjs').linkedEdit(historical);
  if(name==='vc20722-sync-bridge-unified.js'){
   // V21.21.20 intentionally excludes team navigation from dirty events.
   // Verify the exact current bundle AND reconstruct the frozen migration bytes.
   assert.equal(createHash('sha256').update(historical).digest('hex'),
    'd18674fbe6515389cbeaf2f619f47ed484ceb4e71d6f2b0c7a0c5d50e31212fc',name+' current canonical parity');
   const segment='083-v138-realtime-mobile-runtime.js';
   const begin='/* VC20722_SOURCE_BEGIN:'+segment+' */\n';
   const a=historical.indexOf(begin)+begin.length;
   const b=historical.indexOf('\n/* VC20722_SOURCE_END:'+segment+' */',a);
   assert.ok(a>=begin.length&&b>a,'complete realtime component');
   // V21.27.0: revierte solo los cambios aprobados del canal en vivo.
   const body=require('../../test-audit/fixtures/vc2127-realtime-channel.json')[segment].reduce((source,row)=>{
    assert.equal(source.split(row.active).length,2,'one approved realtime channel change');
    return source.replace(row.active,()=>row.original);
   },historical.slice(a,b));
   const guard="d?.reason!=='team:changed'&&";
   assert.equal(body.split(guard).length,2,'one approved navigation guard');
   historical=historical.slice(0,a)+body.replace(guard,'')+historical.slice(b);
  }
  assert.equal(createHash('sha256').update(historical).digest('hex'),expected[name],name+' migration parity');
  assert.equal([...html.matchAll(/<script\b[^>]*\bsrc="\.\/([^"?]+)(?:\?[^"]*)?"[^>]*><\/script>/gi)].filter(m=>m[1]===name).length,1,name+' loaded once');
  assert.ok(sw.includes("'./"+name+"'"),name+' remains precached');
 }
 assert.throws(()=>renderClassicAsset(root,'../unknown.js'),/Unknown build-only classic asset/);
});
