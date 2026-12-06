'use strict';
const {assertReleaseAtLeast}=require('../../test-audit/release-version-assert.cjs');
const scoutingCoreBeforeLazyReports=require('../../test-audit/fixtures/scouting-core-before-lazy-reports.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const ts=require('typescript');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const core=read('021-core-scouting-v150-monolithic.js');
const pdf=read('011-v5115-pdf-rosters-script.js');
const html=read('index.html'),sw=read('service-worker.js');
const namePattern=/\/\* VC20718_CORE_WRAP_BEGIN:(scoutV(?:630|61010)\w+) \*\//g;
const names=[...core.matchAll(namePattern)].map(m=>m[1]);
const bridgeEnd='/* VC20718_SCOUT_PRESENTATION_END */';
const bridgeSource=pdf.slice(0,pdf.indexOf(bridgeEnd)+bridgeEnd.length);
function embedded(name){
 const first='/* VC20718_FN_BEGIN:'+name+' */\n';
 const last='\n/* VC20718_FN_END:'+name+' */';
 const a=pdf.indexOf(first),b=pdf.indexOf(last,a+first.length);
 assert.ok(a>=0&&b>a,'migrated function present: '+name);
 return pdf.slice(a+first.length,b);
}
function original(name){
 const source=embedded(name);
 const prefix=source.match(/^function (scoutV\w+)\(([^)]*)\)\{const \{([^}]*)\}=ctx;\n/);
 assert.ok(prefix&&prefix[1]===name,'dependency injection of '+name);
 assert.ok(prefix[2]==='ctx'||prefix[2].endsWith(',ctx'),'context is last argument');
 return {source:'function '+name+'('+(prefix[2]==='ctx'?'':prefix[2].slice(0,-4))+'){'+source.slice(prefix[0].length),
         deps:prefix[3].split(',').filter(Boolean)};
}
function api(){
 const window={};
 vm.runInNewContext(bridgeSource,{window,partidosEquipo:[],esc:value=>String(value??'')},{filename:'scout-presentation.js'});
 return window.VC_SCOUT_PRESENTATION_20718;
}
test('all 56 migrated functions preserve their exact original bodies and reconstruct the frozen main core',()=>{
 assert.equal(names.length,56);
 assert.equal(new Set(names).size,56);
 assert.equal(names.filter(n=>n.startsWith('scoutV630')).length,19);
 assert.equal(names.filter(n=>n.startsWith('scoutV61010')).length,37);
 const replacement=/\/\* VC20718_CORE_WRAP_BEGIN:(scoutV(?:630|61010)\w+) \*\/\n[\s\S]*?\n\/\* VC20718_CORE_WRAP_END:\1 \*\//g;
 const native=scoutingCoreBeforeLazyReports(core);
 const restored=native.replace(replacement,(_,name)=>original(name).source);
 assert.equal(sha(restored),'fdef436c36dd70322e25359925712df6221993bcbebe9b98dd0a2df8fbaec2bf',
  'rejoining all 56 old functions recreates the exact V20.7.17 scoring and storage core');
 for(const name of names){
  const {source,deps}=original(name);
  new vm.Script('('+source+')',{filename:name+'-legacy.js'});
  assert.ok(!core.includes(source),'original function no longer occupies monolith '+name);
  assert.match(core,new RegExp('function '+name+'\\([^\\n]*VC_SCOUT_PRESENTATION_20718\\.functions\\.'+name+'\\('));
  assert.equal(new Set(deps).size,deps.length,name+' unique explicit dependencies');
 }
 assert.ok(Buffer.byteLength(native)<644000,'historical core retains its 16KB reduction');
 const beforeSummary=scoutingCoreBeforeLazyReports.stripSummaryAdapter(core);
 assert.ok(Buffer.byteLength(beforeSummary)-Buffer.byteLength(native)<1024,'lazy report integration stays below 1 KiB');
 assert.ok(Buffer.byteLength(scoutingCoreBeforeLazyReports.stripAnalyticsAdapters(core))-Buffer.byteLength(beforeSummary)<512,'read-only summary adapter stays below 512 bytes');
});
test('new bridge exports all 56 functions without altering existing report exports',()=>{
 const bridge=api();
 assert.equal(bridge.VERSION,'20.7.18');
 assert.equal(bridge.presentationOnly,true);
 assert.deepEqual(Object.keys(bridge.functions).sort(),names.slice().sort());
 assert.equal(Object.isFrozen(bridge.functions),true);
 assert.match(pdf,/VC20713_ANALYSIS_QUERY_END/);
 assert.match(pdf,/VC20712_ANALYSIS_VIEW_LAYOUT_BEGIN/);
});
test('representative stat formulas return exactly the same values as the old code',()=>{
 const bridge=api();
 const cases={
  scoutV630PhaseForAction:[{servingBefore:'opponent'},'ours'],
  scoutV630RotationForAction:[{rotation:2,opponentRotation:5},'opponent'],
  scoutV630MetricLabel:['A_KILL'],
  scoutV630MetricActions:[[{skill:'A',evaluation:'#'},{skill:'A',evaluation:'-'},{skill:'S',evaluation:'#'}],'A_KILL'],
  scoutV61010Pct:[3,7],
  scoutV61010Gp:['attack'],
  scoutV61010TerminalLoss:[{skill:'A',evaluation:'='}],
  scoutV61010OfficialName:[{label:'#11 · Jugadora'},false],
  scoutV61010SetDuration:[{startedAt:'2024-01-01T00:00:00Z',endedAt:'2024-01-01T00:01:00Z'}],
  scoutV61010LinkedMatch:[{sets:[]}]
 };
 const mocks={
  partidosEquipo:[],
  esc:value=>String(value??''),
  SCOUT_SKILLS:{S:'Saque',R:'Recepción',A:'Ataque',B:'Bloqueo',E:'Colocación',D:'Defensa'},
  scoutArr:value=>Array.isArray(value)?value:[],
  scoutV6109Skill:(st,key)=>st?.skills?.[key]||{total:0,perfect:0,error:0,blocked:0,positive:0},
  scoutV6109InitialPos:()=>1,
  scoutV6109Phase:()=>({}),
  scoutV630FilteredActions:()=>[],
  scoutV630Link:(v)=>String(v),
  scoutV630Filters:()=>({set:0,rotation:0,phase:''})
 };
 for(const [name,args] of Object.entries(cases)){
  const {source,deps}=original(name);
  const legacy=vm.runInNewContext('('+source+')',mocks);
  const context=Object.fromEntries(deps.map(dep=>[dep,mocks[dep]||bridge.functions[dep]||(()=>[])]));
  const a=JSON.parse(JSON.stringify(legacy(...structuredClone(args))));
  const b=JSON.parse(JSON.stringify(bridge.functions[name](...structuredClone(args),context)));
  assert.deepEqual(b,a,'legacy parity for '+name);
 }
});
test('PDF and Scouting load refreshed before the original state writers without another request',()=>{
 assert.ok(html.includes('011-v5115-pdf-rosters-script.js?v=16.0.2.1&amp;rev='+require('../../package.json').version));
 assert.ok(html.includes('021-core-scouting-v150-monolithic.js?v=20.7.0&amp;rev='+require('../../package.json').version));
 assert.ok(html.indexOf('id="v5115-pdf-rosters-script"')<html.indexOf('id="core-scouting-v150-monolithic"'));
 assert.match(sw,/scout-presentation-core-20\.7\.18/);
 assertReleaseAtLeast(require('../../package.json').version,'20.7.18');
});
test('native point, undo and storage ownership remain in core and offline references resolve',async()=>{
 for(const marker of ['window.scoutAwardPoint=','window.scoutUndoRally=','window.scoutSaveLineup=','const V902_JOURNAL_DB=','window.VC_SCOUT_VIDEO_BRIDGE='])
  assert.ok(core.includes(marker),'native writer unchanged: '+marker);
 const {auditRuntimeAssets}=await import('../../scripts/audit-runtime-assets.mjs');
 const result=auditRuntimeAssets(require('node:path').resolve(__dirname,'../..'));
 assert.deepEqual(result.errors,[]);
 assert.ok(result.retainedCandidates>=82);
 const manifest=JSON.parse(read('scripts/retained-legacy-assets.json'));
 assert.equal(manifest.updatedIn,require('../../package.json').version);
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20718-scout-presentation-extraction.test.cjs'));
});
