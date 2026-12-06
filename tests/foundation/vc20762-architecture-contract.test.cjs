'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=require('node:path').resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
const load=()=>import('../../src/app/startup-plan.ts');
test('startup groups execute once, preserve order and expose immutable per-step results',async()=>{
 const {runStartupGroup}=await load(),host={},events=[];
 runStartupGroup(host,'first',[['a',()=>events.push('a')],['b',()=>events.push('b')]]);
 runStartupGroup(host,'second',[['c',()=>events.push('c')]]);
 runStartupGroup(host,'optional',[['legacy-fallback',()=>false]]);
 assert.deepEqual(events,['a','b','c']);const d=host.VC_STARTUP_PLAN_20762.diagnostics();
 assert.ok(Object.isFrozen(d)&&d.every(Object.isFrozen));assert.deepEqual(d.map(x=>[x.group,x.step,x.status]),[['first','a','ready'],['first','b','ready'],['second','c','ready'],['optional','legacy-fallback','not-installed']]);
 assert.throws(()=>runStartupGroup(host,'first',[['d',()=>events.push('d')]]),/duplicate/);
 assert.throws(()=>runStartupGroup(host,'third',[['d',()=>events.push('d')],['a',()=>{}]]),/duplicate/);assert.deepEqual(events,['a','b','c']);
});
test('startup failure stops later callbacks, reports exact stage, does not retry or swallow error',async()=>{
 const {runStartupGroup}=await load(),host={},events=[],failure=Error('broken bridge');
 assert.throws(()=>runStartupGroup(host,'critical',[['first',()=>events.push('first')],['broken',()=>{throw failure;}],['later',()=>events.push('later')]]),e=>e===failure);
 assert.throws(()=>runStartupGroup(host,'retry',[['later',()=>events.push('later')]]),/failed/);
 assert.deepEqual(events,['first']);assert.deepEqual(host.VC_STARTUP_PLAN_20762.diagnostics().at(-1),{group:'critical',step:'broken',status:'failed',error:'broken bridge'});
});
test('coordinator runs all original operations in ten contiguous groups without duplicates',()=>{
 const entry=read('src/vc2055-entry.ts'),tail=entry.slice(entry.indexOf("if(typeof window!=='undefined'&&window.document){"));
 const steps=[...tail.matchAll(/\['(\w+)',\(\)=>\{ return (\w+)\(window\);\}\]/g)].map(m=>{assert.equal(m[1],m[2]);return m[1]});
 const groups=[...tail.matchAll(/runStartupGroup\(window,'([^']+)'/g)].map(m=>m[1]);
 assert.equal(steps.length,68);assert.equal(new Set(steps).size,68);assert.ok(!steps.includes('installScoutMatchState')&&!steps.includes('installScoutRecordNormalization')&&!steps.includes('installScoutMatchSummary')&&!steps.includes('installScoutAnalytics')&&!steps.includes('installTrainingSessionBridge')&&!steps.includes('installClipReadBridge'));assert.ok(!steps.includes('installScoutRegistrationLane')&&!steps.includes('installScoutDirectActionLane'));assert.ok(!steps.includes('installRallyCommandLane')&&!steps.includes('installLiveRallyController')&&!steps.includes('installNativeScoreRules'));assert.equal(groups.length,10);assert.equal(new Set(groups).size,10);
 assert.equal(steps[0],'installStabilityDiagnostics');assert.equal(steps[1],'installMatchReportLoader');assert.equal(steps[48],'mountVideoLibraryHealth');assert.equal(steps[49],'mountObservablePanel');assert.equal(steps.at(-1),'mountRuntimeHealthPanel');
 assert.equal((tail.match(/bootstrap\.start\(\)/g)||[]).length,1);
});
test('source graph resolves every local dependency; missing files are reported at the exact importer',async()=>{
 const {auditArchitecture}=await import('../../scripts/audit-architecture.mjs'),r=auditArchitecture(root);
 assert.deepEqual(r.errors,[]);assert.ok(r.modules>=173);assert.ok(r.edges>=410);assert.deepEqual(r.cycles,[]);assert.deepEqual(r.external,[]);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-graph-'));
 try{fs.mkdirSync(path.join(dir,'src'));fs.copyFileSync(path.join(root,'tsconfig.json'),path.join(dir,'tsconfig.json'));fs.writeFileSync(path.join(dir,'src/vc2055-entry.ts'),"import './missing-runtime';\n");const bad=auditArchitecture(dir);assert.deepEqual(bad.errors,['src/vc2055-entry.ts: unresolved ./missing-runtime']);}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
async function fixture(){
 const {STATIC_EXT,excludedFromPublication,COMPILED_ESM,CANONICAL_ASSET_SOURCES}=await import('../../scripts/publication-policy.mjs');
 const {REPORT_FILE,stripReportLayout}=await import('../../scripts/generate-report-video-adapters.mjs');
 const retired=new Set(require('../../scripts/retained-legacy-assets.json').groups.flatMap(g=>g.files));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-publication-'));const write=(n,v)=>fs.writeFileSync(path.join(dir,n),v);
 for(const e of fs.readdirSync(root,{withFileTypes:true}))if(e.isFile()&&STATIC_EXT.test(e.name)&&!excludedFromPublication(e.name,retired)){
  if(e.name===REPORT_FILE)write(e.name,stripReportLayout(read(e.name),read('src/features/reports/match-report-layout.mjs')));
  else fs.copyFileSync(path.join(root,e.name),path.join(dir,e.name));
 }
 const {readPublishedCanonicalAsset}=await import('../../scripts/compact-stylesheet.mjs');
 for(const name of Object.keys(CANONICAL_ASSET_SOURCES))write(name,readPublishedCanonicalAsset(root,name));
 const {CLASSIC_BUILD_SOURCES,renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');
 for(const name of Object.keys(CLASSIC_BUILD_SOURCES))write(name,renderClassicAsset(root,name));
 fs.mkdirSync(path.join(dir,'assets'));write('assets/index-fixture.js','export {};');
 let html=read('index.html');for(const name of [...COMPILED_ESM,'142-vc1661-runtime-stability.js'])html=html.replace(new RegExp('<script\\b[^>]*src="\\./'+name.replaceAll('.','\\.')+'[^"\\n]*"[^>]*><\\/script>','g'),'');
 const {deferDialogs,externalizeDialogMarkup}=await import('../../scripts/defer-dialogs.mjs');
 const deferred=externalizeDialogMarkup(deferDialogs(html));for(const [name,source] of deferred.assets)write(name,source);
 write('index.html',deferred.html.replace('</head>','<script type="module" src="./assets/index-fixture.js"></script></head>'));
 let sw=read('service-worker.js');for(const name of COMPILED_ESM)sw=sw.replace(`'./${name}',`,'');
 write('service-worker.js',sw.replace('/* VC2054_VITE_PRECACHE_INSERTION */','SHELL.push("./assets/index-fixture.js");\nSHELL.push('+[...deferred.assets.keys()].map(n=>JSON.stringify('./'+n)).join(',')+');'));
 return dir;
}
test('publication contract checks all root bytes, references, cache and rejects missing clip, corruption and leaked build config',async()=>{
 const {auditPublishedAssets}=await import('../../scripts/audit-publication.mjs');const dir=await fixture();
 try{
  const good=auditPublishedAssets(root,dir);assert.deepEqual(good.errors,[]);assert.ok(good.rootFiles>190);assert.equal(good.generatedFiles,4);
  const deferred=fs.readdirSync(path.join(dir,'assets')).find(n=>n.startsWith('vc-dialogs-'));
  const lazyFile=path.join(dir,'assets',deferred),lazyBytes=fs.readFileSync(lazyFile);
  fs.unlinkSync(lazyFile);assert.ok(auditPublishedAssets(root,dir).errors.includes('Missing deferred dialog module: assets/'+deferred));
  fs.writeFileSync(lazyFile,'export default {};');assert.ok(auditPublishedAssets(root,dir).errors.includes('Deferred dialog module bytes differ: assets/'+deferred));
  fs.writeFileSync(lazyFile,lazyBytes);assert.deepEqual(auditPublishedAssets(root,dir).errors,[]);
  const entry=path.join(dir,'assets/index-fixture.js');fs.writeFileSync(entry,'import "./missing-chunk.js";');
  assert.ok(auditPublishedAssets(root,dir).errors.includes('assets/index-fixture.js: unresolved local asset ./assets/missing-chunk.js'));
  fs.writeFileSync(entry,'export {};');
  const classic='vc2076-training-catalog-data.js',classicFile=path.join(dir,classic),classicBytes=fs.readFileSync(classicFile);
  fs.unlinkSync(classicFile);assert.ok(auditPublishedAssets(root,dir).errors.includes('Missing published asset: '+classic));
  const css='vc20241-data-volley-layout-refinement.css',cssFile=path.join(dir,css),cssBytes=fs.readFileSync(cssFile);
  fs.writeFileSync(classicFile,'damaged');fs.appendFileSync(cssFile,'\nbody{color:red}');
  const corrupted=auditPublishedAssets(root,dir).errors;
  assert.ok(corrupted.includes('Published bytes differ: '+classic));assert.ok(corrupted.includes('Published bytes differ: '+css));
  fs.writeFileSync(cssFile,cssBytes);fs.writeFileSync(classicFile,classicBytes);assert.deepEqual(auditPublishedAssets(root,dir).errors,[]);
  const workspace='166-vc1860-training-planner.js',workspaceFile=path.join(dir,workspace),workspaceBytes=fs.readFileSync(workspaceFile);
  fs.unlinkSync(workspaceFile);assert.ok(auditPublishedAssets(root,dir).errors.includes('Missing published asset: '+workspace));
  fs.writeFileSync(workspaceFile,'damaged');assert.ok(auditPublishedAssets(root,dir).errors.includes('Published bytes differ: '+workspace));
  fs.writeFileSync(workspaceFile,workspaceBytes);assert.deepEqual(auditPublishedAssets(root,dir).errors,[]);
  const clip='026-v720-clip-studio-module.js';fs.unlinkSync(path.join(dir,clip));assert.ok(auditPublishedAssets(root,dir).errors.some(e=>e==='Missing published asset: '+clip));
  fs.writeFileSync(path.join(dir,clip),'damaged');assert.ok(auditPublishedAssets(root,dir).errors.includes('Published bytes differ: '+clip));
  fs.writeFileSync(path.join(dir,clip),require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,clip));fs.writeFileSync(path.join(dir,'vite.config.mjs'),'leak');assert.ok(auditPublishedAssets(root,dir).errors.includes('Unexpected published asset: vite.config.mjs'));
  fs.unlinkSync(path.join(dir,'vite.config.mjs'));const sw=path.join(dir,'service-worker.js');fs.writeFileSync(sw,fs.readFileSync(sw,'utf8').replace('SHELL.push("./assets/index-fixture.js");',''));
  assert.ok(auditPublishedAssets(root,dir).errors.includes('Generated asset not precached: assets/index-fixture.js'));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('shared read-only port preserves native fallback ownership and per-host identity',async()=>{
 const {exposeReadOnlyPort,memoReadOnlyPort}=await import('../../src/shared/read-only-port.ts');
 const api=Object.freeze({VERSION:'new',pureOnly:true}),legacy={VERSION:'old'},a={},b={port:legacy};
 assert.equal(exposeReadOnlyPort(a,'port',api),api);assert.equal(a.port,api);
 assert.equal(exposeReadOnlyPort(b,'port',api),api);assert.equal(b.port,legacy);
 let calls=0;const cache=new WeakMap(),factory=()=>{calls++;return Object.freeze({id:calls})};
 const c={},d={port:legacy};const first=memoReadOnlyPort(cache,c,'port',factory);assert.equal(c.port,first);assert.equal(memoReadOnlyPort(cache,c,'port',factory),first);
 const second=memoReadOnlyPort(cache,d,'port',factory);assert.notEqual(first,second);assert.equal(d.port,legacy);assert.equal(calls,2);
});
