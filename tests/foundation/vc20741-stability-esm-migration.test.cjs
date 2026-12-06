'use strict';
/** Behavioral parity and Vite-only retirement for the first self-contained
 * classic utility migrated to real TypeScript modules. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const root=require('node:path').resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function loadTsFile(filename,load){
 const source=read(filename);
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const module={exports:{}};
 const request=name=>{
  if(name==='./stability-core')return load;
  throw Error('Unexpected dependency '+name);
 };
 vm.runInNewContext(`(function(require,module,exports){\n${js}\n})`,{},{filename:filename+'.compiled'})(request,module,module.exports);
 return module.exports;
}
function legacy(){
 const doc={readyState:'complete',getElementById:()=>null};
 const window={document:doc};
 vm.runInNewContext(read('142-vc1661-runtime-stability.js'),{window});
 return window.VC_STABILITY_1661;
}
const cases=[
 {},
 {storageReady:true,classicSyncAvailable:true,scoutingReady:true,videoPlayers:1,
 videoFrames:1,duplicates:0,missingModules:0,activeViews:1},
 {storageReady:false,classicSyncAvailable:false,scoutingReady:false,videoPlayers:2,
 videoFrames:1,duplicates:3,missingModules:5,activeViews:2},
 {storageReady:1,classicSyncAvailable:'yes',scoutingReady:[],videoPlayers:0,
 videoFrames:0,duplicates:0,missingModules:1,activeViews:1}
];
const normalize=v=>JSON.parse(JSON.stringify(v));
test('Stability summary preserves legacy diagnostics for healthy and degraded states',()=>{
 const core=loadTsFile('src/diagnostics/stability-core.ts');
 const old=legacy();
 for(const c of cases){
  assert.deepEqual(normalize(core.summarizeStability(c)),normalize(old.summarize(c)));
 }
 assert.equal(core.summarizeStability({}).checks.length,7);
});
test('Modern runtime exposes the original read-only API and is idempotent',()=>{
 const core=loadTsFile('src/diagnostics/stability-core.ts');
 const typed=loadTsFile('src/diagnostics/stability-runtime.ts',core);
 const doc={readyState:'complete',getElementById:()=>null};
 const win={document:doc};
 const result=typed.installStabilityDiagnostics(win);
 assert.equal(win.VC_STABILITY_1661,result);
 assert.equal(result.version,'16.6.1');
 assert.equal(result.summarize,core.summarizeStability);
 assert.equal(result.inspect,typed.inspectStability);
 assert.equal(typed.installStabilityDiagnostics(win),result);
});
test('DOM inspection matches legacy output without writing into the application',()=>{
 const core=loadTsFile('src/diagnostics/stability-core.ts');
 const typed=loadTsFile('src/diagnostics/stability-runtime.ts',core);
 const doc={
  readyState:'complete',getElementById:()=>null,
  querySelectorAll:selector=>({
   '[id]':[{id:'a'},{id:'b'},{id:'a'}],
   '#v780-player-video':[{}], '#v780-video-frame':[{}],
   '.view.active':[{}]
  }[selector]||[])
 };
 const fake=()=>({document:doc,navigator:{onLine:false},
  estadoLocal:()=>({}),guardarEstadoLocalSinCloud:()=>{},
  VC_V962_CLOUD_EFFICIENT:{sync:()=>{}},
  VC_SCOUT_VIDEO_BRIDGE:{getMatches:()=>[]},
  VC_MODULE_LOAD_ERRORS:['missing'],
  VC_PERFORMANCE_CORE:{diagnostics:()=>({ui:{domNodes:12},navigation:{loadMs:7}})}
 });
 const sandbox={window:fake()};
 vm.runInNewContext(read('142-vc1661-runtime-stability.js'),sandbox);
 const prev=normalize(sandbox.window.VC_STABILITY_1661.inspect(sandbox.window));
 const next=normalize(typed.inspectStability(fake()));
 assert.deepEqual(next,prev);
});
test('Classic fallback stays in source; Vite compiles the replacement only once',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),config=read('vite.config.mjs');
 assert.match(html,/<script id="vc1661-runtime-stability" src="\.\/142-vc1661-runtime-stability\.js\?v=16\.6\.1" data-vc-module="true" defer><\/script>/);
 assert.match(config,/removeMigratedClassicForVite\(\)/);
 assert.match(config,/excludedFromPublication\(entry\.name,retired\)/);
 assert.match(read('scripts/publication-policy.mjs'),/VITE_REPLACED_CLASSIC\.has\(name\)/);
 assert.match(read('src/vc2055-entry.ts'),/installStabilityDiagnostics\(window\)/);
 assert.match(read('src/diagnostics/stability-runtime.ts'),/from '\.\/stability-core'/);
 assert.match(read('src/diagnostics/stability-core.ts'),/export function summarizeStability/);
 const dist=path.join(root,'dist');
 if(fs.existsSync(path.join(dist,'index.html'))){
  assert.doesNotMatch(read('dist/index.html'),/id="vc1661-runtime-stability"/);
  assert.ok(!fs.existsSync(path.join(dist,'142-vc1661-runtime-stability.js')),
   'Vite must not publish the replaced legacy diagnostic');
  // Vite deliberately replaces the standalone domain .mjs with hashed assets.
  // Check the emitted code, not a legacy filename that the build must omit.
  assert.equal(fs.existsSync(path.join(dist,'vc2055-domain-core.mjs')),false,
   'Vite must not duplicate the standalone domain ESM in dist');
  const assetsDir=path.join(dist,'assets');
  assert.ok(fs.existsSync(assetsDir),'Vite must emit optimized JavaScript into dist/assets');
  const compiled=fs.readdirSync(assetsDir).filter(name=>name.endsWith('.js'))
   .map(name=>read(path.join('dist/assets',name)));
  const stabilityCopies=compiled.filter(code=>code.includes('Comprobar estabilidad'));
  assert.equal(stabilityCopies.length,1,
   'The stability diagnostic must exist in exactly one optimized Vite JS asset');
 }
});
test('No scouting, saving, CAS, video or cloud modules are changed by the extraction',()=>{
 assert.doesNotMatch(read('src/diagnostics/stability-core.ts'),/\b(localStorage|indexedDB|Supabase|fetch|save|guardarEstado|scoutSave)\s*\(/);
 assert.doesNotMatch(read('src/diagnostics/stability-runtime.ts'),/\b(localStorage|indexedDB|Supabase|fetch|scoutSave)\s*\(/);
});
