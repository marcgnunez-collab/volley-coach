'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {readSource,requireFrozenSource}=require('../../test-audit/canonical-analysis-fixture.cjs');

const root=require('node:path').resolve(__dirname,'../..');
const read=name=>readSource(root,name);

test('V20.7.26 comparison API is available from the canonical bundled script in Node',()=>{
 const old=requireFrozenSource(root,'139-vc1656-comparisons.js');
 const canonical=require('../../test-audit/canonical-analysis-fixture.cjs').requireRuntimeSource(require('node:path').resolve(__dirname,'../..'),'138-vc1655-tactical-video.js');
 for(const name of ['metrics','buildPlayers','buildRivals','summarizeMatches']){
  assert.equal(typeof canonical[name],'function',name+' exposed by active bundle');
 }
 const own={rallies:9,won:5,k1n:6,k1w:4,k2n:3,k2w:1,
  attackN:7,attackK:3,attackE:2,attackB:1,recN:4,recPositive:2,
  serveN:5,serveAces:1,serveErrors:1,actions:15};
 assert.deepEqual(canonical.metrics(own),old.metrics(own));
 const entries=[{id:'m-1',date:'2026-11-30',opponent:'Rival de prueba',own,
  opp:{rallies:9,won:4,attackN:3,attackK:2},players:[]}];
 assert.deepEqual(canonical.buildRivals(entries),old.buildRivals(entries));
 const report=requireFrozenSource(root,'140-vc1657-professional-reports.js').make(entries,{kind:'match'});
 assert.equal(report.error,undefined,'report uses the bundled comparative engine without a retired file');
 assert.ok(report.sections?.length>0);
});

test('read-only analysis screens are captured from the canonical dashboard bundle',()=>{
 const original=requireFrozenSource(root,'192-vc19311-professional-analysis-screens.js');
 const bundled=require('../../test-audit/canonical-analysis-fixture.cjs').requireRuntimeSource(require('node:path').resolve(__dirname,'../..'),'193-vc19312-video-scoreboard.js');
 const canonical=bundled.VC_ANALYSIS_SCREENS_19311;
 assert.ok(canonical);
 assert.equal(typeof canonical.compileFormula,'function');
 assert.equal(Object.keys(bundled).includes('VC_ANALYSIS_SCREENS_19311'),false,
  'internal Node adapter is not part of the normal enumerable public API');
 const metrics={N:6,EVAL:5,POINT:3,ERROR:1,BLOCKED:1,POSITIVE:4,PLUS:1};
 for(const expression of ['100*(POINT-ERROR-BLOCKED)/EVAL','POINT+PLUS','N/0','(POINT-ERROR)*2']){
  assert.equal(canonical.compileFormula(expression)(metrics),
   original.compileFormula(expression)(metrics),expression+' maintains arithmetic parity');
 }
 for(const expression of ['PROCESS.EXIT()','POINT%ERROR','(POINT+PLUS']){
  assert.throws(()=>canonical.compileFormula(expression));
  assert.throws(()=>original.compileFormula(expression));
 }
});

test('worksheet formula from its original Node entry uses the bundled compiler',()=>{
 const ws=requireFrozenSource(root,'200-vc19318-worksheets-reports-pro.js');
 const cfg={...ws.defaultConfig(),group:'total',skill:'A',
  columns:['N','EVAL','FORMULA'],formula:'100*(POINT-ERROR-BLOCKED)/EVAL'};
 const projection={base:{contacts:[
  {team:'ours',skill:'A',evaluation:'#',set:1,player:'7',rallyKey:'r1',fields:{}},
  {team:'ours',skill:'A',evaluation:'=',set:1,player:'7',rallyKey:'r2',fields:{}}
 ],rallies:[{key:'r1',closed:true,serving:'ours',winner:'ours'},
  {key:'r2',closed:true,serving:'rival',winner:'rival'}]}};
 const data=ws.calc(projection,'ours',cfg);
 assert.equal(data.summary.FORMULA,0);
 assert.equal(data.coverage.contacts,2);
 assert.equal(data.rows[0].stats.FORMULA,0);
 assert.equal(ws.sanitizeConfig({...cfg,formula:'100*(POINT-ERROR-BLOCKED)/0'}).formula,
  '100*(POINT-ERROR-BLOCKED)/0');
});

test('retired originals are archived while no active JS uses their names outside comments',async()=>{
 const {createCleanupPreview}=await import('../../scripts/preview-retired-cleanup.mjs');
 const preview=createCleanupPreview(root);
 const sim=process.env.VC_RETIREMENT_SIMULATION==='1';
 const stage=require('../../scripts/retained-legacy-assets.json').retirementPhase==='STAGED_CLEAN_SOURCE';
 assert.ok((stage?[0,78]:(sim?[0]:[78])).includes(preview.summary.present));
 assert.equal(preview.summary.counts['static-clean'],preview.summary.present);
 assert.equal(preview.summary.counts['node-fallback'],0);
 assert.equal(preview.summary.counts['diagnostic-text'],0);
 assert.equal(preview.summary.readyToDeleteNow,false);
 assert.ok(!readSource(root,'140-vc1657-professional-reports.js').includes("require('../../139-vc1656-comparisons.js')"));
 assert.ok(!readSource(root,'200-vc19318-worksheets-reports-pro.js').includes("require('../../192-vc19311-professional-analysis-screens.js')"));
 assert.ok(!read('124-vc16155-analyst-studio.js').includes('Comprueba el archivo 135-vc1650-custom-worksheets.js'));
 assert.ok(!read('193-vc19312-video-scoreboard.js').includes('No se ha cargado el motor Analysis Engine Pro (184-vc1933-analysis-engine.js)'));
 assert.ok(read('138-vc1655-tactical-video.js').includes("if(typeof window==='undefined')return;"));
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),built=read('dist/index.html');
 for(const name of ['138-vc1655-tactical-video.js','193-vc19312-video-scoreboard.js',
  'vc2075-review-tools-unified.js']){
  assert.ok(html.includes(name),name+' stays loaded from its active bundle');
  assert.ok(built.includes(name),name+' remains in Vite publication');
 }
 assert.ok(html.includes('138-vc1655-tactical-video.js?v=16.5.5&amp;rev=20.7.26'));
 assert.ok(html.includes(`193-vc19312-video-scoreboard.js?v=19.3.14&amp;rev=${require('../../package.json').version}"`));
 assert.ok(html.includes('vc2075-review-tools-unified.js?v=20.7.5&amp;rev=20.7.26'));
 // V20.7.43 extracted the inline lazy loader without changing its behavior.
 // Verify the live HTML slot, the published page, and the original lazy target.
 const analystLoader='inline-v20743-63-vc16155-lazy-analyst-studio.js';
 const analystSlot=`id="vc16155-lazy-analyst-studio" src="./${analystLoader}?v=20.7.43"`;
 assert.ok(html.includes(analystSlot),'analysis lazy loader remains in its HTML slot');
 assert.ok(built.includes(analystLoader),'Vite publication retains the external analysis loader');
 const analystSource=read(analystLoader);
 assert.ok(analystSource.includes('124-vc16155-analyst-studio.js?v=18.9.0&rev=20.7.26'),
  'analysis loader still requests the exact historical script');
 assert.ok(analystSource.includes("if(!view.classList.contains('active'))return;"),
  'the heavyweight analysis script remains lazy');
 assert.ok(read('service-worker.js').includes("const CACHE_NAME='volley-coach-v"+require('../../package.json').version+"'"));
});
