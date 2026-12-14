'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const ts=require('typescript');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
// Exercise the actual TypeScript source without depending on a stale domain bundle.
const compiled=new Map();
function loadTS(name){
 const filename=path.resolve(require('node:path').resolve(__dirname,'../..'),name);if(compiled.has(filename))return compiled.get(filename).exports;
 const module={exports:{}};compiled.set(filename,module);
 const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const requireLocal=specifier=>{
  assert.ok(specifier.startsWith('.'),'only local pure source dependencies');
  return loadTS(path.resolve(path.dirname(filename),specifier+'.ts'));
 };
 try{new Function('module','exports','require',source)(module,module.exports,requireLocal);}
 catch(error){compiled.delete(filename);throw error;}
 return module.exports;
}
const layout=()=>import('../../src/features/reports/match-report-layout.mjs');
const loader=()=>import('../../src/features/reports/report-runtime.ts');

test('standalone report resource is exact, not eagerly imported, and included once in offline shell',async()=>{
 assert.equal(fs.existsSync(path.resolve(__dirname,'../../vc20750-report-layout.mjs')),false);
 assert.match(read('src/features/reports/report-runtime.ts'),/import type \{reportLayout\}/);
 assert.ok(!read('index.html').includes('vc20750-report-layout.mjs'));
 const sandbox={self:{addEventListener(){}},URL};vm.runInNewContext(read('service-worker.js')+'\nglobalThis.shell=SHELL;',sandbox);
 assert.equal(sandbox.shell.filter(item=>item==='./vc20750-report-layout.mjs').length,1);
 const {generateAdapters}=await import('../../scripts/generate-report-video-adapters.mjs');
 assert.ok(generateAdapters(require('node:path').resolve(__dirname,'../..')).reportBytes>43000);
});
test('failed report request is not cached as success; retry uses a new URL and reuses the loaded result',async()=>{
 const {installMatchReportLoader}=await loader();const {reportLayout}=await layout();
 const win={document:{baseURI:'https://example.test/volley/index.html?club=1'}},urls=[];
 const api=installMatchReportLoader(win,async url=>{urls.push(url);if(urls.length===1)throw Error('offline');if(urls.length===2)return {reportLayout:{VERSION:'wrong'}};return {reportLayout};});
 await assert.rejects(api.load(),/offline/);assert.equal(win.VC_SCOUT_REPORT_LAYOUT_2078,undefined);
 await assert.rejects(api.load(),/incompatible/);assert.equal(win.VC_SCOUT_REPORT_LAYOUT_2078,undefined);
 assert.equal(await api.load(),reportLayout);assert.equal(await api.load(),reportLayout);
 assert.deepEqual(urls,['https://example.test/volley/vc20750-report-layout.mjs','https://example.test/volley/vc20750-report-layout.mjs?retry=1','https://example.test/volley/vc20750-report-layout.mjs?retry=2']);
});
test('default importer resolves the actual standalone module when a PDF is requested',async()=>{
 const {installMatchReportLoader}=await loader();
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'vc-report-'));
 try{
  const {LAZY_SOURCES}=await import('../../scripts/publication-policy.mjs');
  const name='vc20750-report-layout.mjs';fs.writeFileSync(path.join(dir,name),read(LAZY_SOURCES[name]));
  const win={document:{baseURI:require('node:url').pathToFileURL(path.join(dir,'index.html')).href}};
  const api=installMatchReportLoader(win);assert.equal(win.VC_SCOUT_REPORT_LAYOUT_2078,undefined);
  assert.equal(await api.load(),(await import(require('node:url').pathToFileURL(path.join(dir,name)).href)).reportLayout);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('report loader leaves a compatible classic API alone, including during an in-flight import',async()=>{
 const {installMatchReportLoader}=await loader();const {reportLayout}=await layout();
 const classic={...reportLayout};let requests=0,resolve;
 const win={document:{baseURI:'https://example.test/'}};
 const api=installMatchReportLoader(win,()=>{requests++;return new Promise(done=>{resolve=done;});});
 const pending=api.load();await Promise.resolve();win.VC_SCOUT_REPORT_LAYOUT_2078=classic;
 resolve({reportLayout});assert.equal(await pending,classic);assert.equal(await api.load(),classic);assert.equal(requests,1);
});
function pdfHarness({fail=false,classic=false}={}){
 const core=read('021-core-scouting-v150-monolithic.js');
 const start=core.indexOf('async function v20750EnsureReportLayout()'),end=core.indexOf('async function v757Canvas(',start);
 const begin=core.indexOf('window.scoutV757ExportOfficialPDF=async function(id)'),finish=core.indexOf('window.scoutV757PDFDirectDiagnostics=',begin);
 assert.ok(start>=0&&end>start&&begin>=0&&finish>begin);
 const trace=[],match={id:7,date:'2026-01-01',opponent:'Rival'};
 const api={VERSION:'20.7.8',pureOnly:true,officialHTML(){},proPages(){}};
 class PDF{internal={pageSize:{getWidth:()=>210,getHeight:()=>297}};addImage(){trace.push('image');}addPage(){trace.push('page');}}
 const window={html2canvas(){},jspdf:{jsPDF:PDF},VC_REPORT_LOADER_20750:{VERSION:'20.7.50',async load(){trace.push('load');if(fail)throw Error('network');await Promise.resolve();window.VC_SCOUT_REPORT_LAYOUT_2078=api;return api;}}};
 if(classic)window.VC_SCOUT_REPORT_LAYOUT_2078=api;
 const assertReady=()=>assert.equal(window.VC_SCOUT_REPORT_LAYOUT_2078,api);
 // The official handler delegates physical output to the report workspace.
 // This harness isolates lazy loading; the real page planner and PDF contract
 // are exercised independently by vc21174-report-output.test.cjs.
 window.VC_PRINT_WORKSPACE_21173={
  async prepare(markup,split){assertReady();assert.equal(markup,'sheet');assert.equal(typeof split,'function');trace.push('prepare');return {orientation:'portrait',pages:[markup]};},
  selection(value,count){assert.equal(value,'');assert.equal(count,1);return [0];},
  async savePDF(plan,indices,quality,canvas,download,filename){assertReady();assert.deepEqual(Array.from(indices),[0]);assert.equal(quality,2);await canvas(plan.pages[0]);download({},filename);}
 };
 const sandbox={window,console:{error(){}},alert:()=>trace.push('alert'),scoutExportMatch:()=>match,scoutExportNotice:on=>trace.push(on?'busy':'idle'),
  v757OfficialHTML:()=>{assertReady();trace.push('official');return 'sheet';},v757ProPages:()=>{assertReady();trace.push('analysis');return ['one','two'];},
  v757Canvas:async html=>{trace.push(html);return {width:1180,height:840,toDataURL:()=>''};},scoutSafeFilename:s=>s,
  v757DownloadJsPDF:()=>trace.push('download'),scoutV757LegacyPDF:async()=>trace.push('fallback')};
 vm.runInNewContext(core.slice(start,end)+'\n'+core.slice(begin,finish),sandbox);
 return {window,trace};
}
test('both actual PDF handlers await the report module before rendering; legacy reports still bypass the loader',async()=>{
 for(const [name,render] of [['scoutV757ExportOfficialPDF','official'],['scoutV757ExportAnalysisPDF','analysis']]){
  const {window,trace}=pdfHarness();assert.equal(await window[name](7),false);
  assert.ok(trace.indexOf('load')>=0&&trace.indexOf('load')<trace.indexOf(render));assert.ok(trace.includes('download'));assert.equal(trace.at(-1),'idle');
  const legacy=pdfHarness({classic:true});await legacy.window[name](7);assert.ok(!legacy.trace.includes('load'));assert.ok(legacy.trace.includes('download'));
 }
});
test('a report module failure follows the existing PDF fallback and resets busy status, never renders undefined layout',async()=>{
 for(const name of ['scoutV757ExportOfficialPDF','scoutV757ExportAnalysisPDF']){
  const {window,trace}=pdfHarness({fail:true});assert.equal(await window[name](7),false);
  assert.deepEqual(trace,['busy','load','fallback','alert','idle']);
 }
});

test('canonical rates reproduce exact prior arithmetic over empty, negative and positive count combinations',()=>{
 const {wholePercent,tenthPercent,attackRate}=loadTS('src/domain/statistical-rates.ts');
 for(let d=0;d<=300;d++)for(let n=-d;n<=d;n++){
  assert.equal(wholePercent(n,d),d?Math.round(n/d*100):null);
  assert.equal(tenthPercent(n,d),d?Math.round(1000*n/d)/10:null);
 }
 assert.equal(attackRate(3,1,1,6),17);assert.equal(attackRate(3,1,1,6,'tenth'),16.7);
 assert.equal(attackRate(0,1,1,2),-100);assert.equal(attackRate(0,0,0,0),null);
});
test('live set, player, domain and tactical query use the shared efficiency and preserve data coverage policies',()=>{
 const {attackEfficiency,sideOutBreakPoint}=loadTS('src/domain/statistics.ts');
 const {inspectLiveSetStatistics}=loadTS('src/features/analytics/live-statistics.ts');
 const {inspectPlayerBoxscore}=loadTS('src/features/players/player-boxscore.ts');
 const {evaluateAnalysisContacts,calculateAnalysisPoints}=loadTS('src/features/analytics/analysis-operations.ts');
 const make=(skill,evaluation)=>({team:'ours',skill,evaluation,playerId:101,playerNumberSnapshot:8});
 const actions=[...['#','#','#','=','/','+'].map(v=>make('A',v)),...['#','+','-'].map(v=>make('R',v))];
 const rallies=[{winner:'ours',servingBefore:'opponent',rotationBefore:1,actions},
  {winner:'opponent',servingBefore:'opponent',rotationBefore:1,actions:[]},
  {winner:'ours',servingBefore:'ours',rotationBefore:2,actions:[]}];
 const m={currentSet:1,sets:[{number:1,rallies}],liveRally:{actions:[make('A','=')]}};
 const before=JSON.stringify(m),live=inspectLiveSetStatistics(m),box=inspectPlayerBoxscore(m,{team:'ours',scope:'current',rotation:null});
 assert.equal(attackEfficiency(actions).efficiencyPct,17);assert.equal(live.attack.efficiencyPct,17);assert.equal(box.players[0].attack.efficiencyPct,17);
 assert.equal(box.rotations[0].attack.efficiencyPct,17);assert.equal(evaluateAnalysisContacts(actions).efficiency,16.7);
 assert.equal(live.reception.positivePct,67);assert.equal(box.players[0].receive.positivePct,67);
 assert.equal(live.provisional.attack.efficiencyPct,0);assert.equal(live.sideOut.percent,50);assert.equal(sideOutBreakPoint(rallies).sideOut.percent,50);
 assert.equal(calculateAnalysisPoints(rallies.map(r=>({...r,closed:true,serving:r.servingBefore})), 'ours').k1.pct,50);
 assert.equal(JSON.stringify(m),before);
 actions.push(make('A',null));
 assert.equal(attackEfficiency(actions).efficiencyPct,14,'domain legacy counts all attack attempts');
 assert.equal(inspectLiveSetStatistics(m).attack.efficiencyPct,17,'live excludes unrated attacks');
 assert.equal(inspectPlayerBoxscore(m,{team:'ours',scope:'current',rotation:null}).players[0].attack.efficiencyPct,17);
 const tactical=evaluateAnalysisContacts(actions);assert.equal(tactical.missing,1);assert.equal(tactical.efficiency,16.7,'tactical rates only rated contacts');
});
