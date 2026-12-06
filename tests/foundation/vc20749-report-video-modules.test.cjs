'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const plain=x=>JSON.parse(JSON.stringify(x));
const reportName='011-v5115-pdf-rosters-script.js',timelineName='179-vc1923-video-timeline-model.js';
const sourceReport=read(reportName),sourceTimeline=read(timelineName);
const reportModule=()=>import('../../src/features/reports/match-report-layout.mjs');
const timelineModule=()=>import('../../src/features/video/timeline-core.mjs');
const generator=()=>import('../../scripts/generate-report-video-adapters.mjs');

test('canonical ESM sources reproduce the complete synchronous clock and report block without modifying historical code',async()=>{
 const {generateAdapters,renderClassicTimeline,renderReportBlock}=await generator();
 assert.ok(generateAdapters(require('node:path').resolve(__dirname,'../..')).reportBytes>43000);
 assert.equal(renderClassicTimeline(read('src/features/video/timeline-core.mjs')),sourceTimeline);
 assert.ok(sourceReport.includes(renderReportBlock(read('src/features/reports/match-report-layout.mjs'))));
});
test('Vite transformation removes only the duplicated report layout, refuses drift and retains other synchronous PDF/analysis code',async()=>{
 const {stripReportLayout,renderReportBlock}=await generator();const module=read('src/features/reports/match-report-layout.mjs');
 const block=renderReportBlock(module),published=stripReportLayout(sourceReport,module);
 assert.equal(published,sourceReport.replace(block,'/* VC20749_REPORT_LAYOUT_COMPILED_ESM */'));
 assert.ok(sourceReport.includes('window.VC_SCOUT_REPORT_LAYOUT_2078='));
 assert.ok(!published.includes('window.VC_SCOUT_REPORT_LAYOUT_2078='));
 assert.ok(!published.includes('function v757OfficialHTML('));
 new vm.Script(published,{filename:reportName});
 assert.throws(()=>stripReportLayout(sourceReport.replace('function v757Gp(n)','function v757Gp(edited)'),module),/differs/);
 assert.throws(()=>stripReportLayout(sourceReport+block,module),/Duplicated/);
 assert.ok(read('vite.config.mjs').includes('stripReportLayout(await readFile'));
 assert.ok(read('src/vc2055-entry.ts').includes('installMatchReportLoader(window)'));
});
test('modern report loader publishes the original frozen API only on demand and preserves the classic implementation',async()=>{
 const {installMatchReportLoader}=await import('../../src/features/reports/report-runtime.ts');
 const {reportLayout,createReportHelpers}=await reportModule();
 const modern={document:{baseURI:'https://example.test/volley/'}},urls=[];
 const loader=installMatchReportLoader(modern,async url=>{urls.push(url);return {reportLayout};});
 assert.equal(modern.VC_SCOUT_REPORT_LAYOUT_2078,undefined);assert.equal(urls.length,0);
 const first=loader.load(),second=loader.load();assert.equal(first,second);
 assert.equal(await first,reportLayout);assert.equal(modern.VC_SCOUT_REPORT_LAYOUT_2078,reportLayout);
 assert.deepEqual(urls,['https://example.test/volley/vc20750-report-layout.mjs']);
 assert.equal(installMatchReportLoader(modern),loader);assert.equal(await loader.load(),reportLayout);assert.equal(urls.length,1);
 assert.ok(Object.isFrozen(reportLayout));assert.equal(typeof createReportHelpers,'function');
 const classic={window:{}};vm.runInNewContext(sourceReport.slice(0,sourceReport.indexOf('/* VC2078_SCOUT_REPORT_LAYOUT_END */')),classic);
 const api=classic.window.VC_SCOUT_REPORT_LAYOUT_2078;
 assert.equal(await installMatchReportLoader(classic.window,()=>{throw Error('must not fetch')}).load(),api);
 assert.deepEqual(Object.keys(reportLayout),Object.keys(api));
});
test('video clock maps actual recording, pauses and correction exactly as the production classic script',async()=>{
 const typed=await timelineModule(),legacy=vm.runInNewContext(sourceTimeline+'\nVC_VIDEO_TIMELINE_1923');
 const base=Date.parse('2026-01-01T10:00:00Z');const match={id:'M',clockStartedAt:base};
 const rec={startedAt:base+2000,endedAt:base+18000,completed:true,durationMs:12000,match:{id:'M'},pauseWindows:[{startAt:base+5000,endAt:base+7000},{startAt:base+10000,endAt:base+12000}]};
 for(const r of [rec,{...rec,match:{id:'other'}},{...rec,completed:false,endedAt:null},{...rec,pauseWindows:[...rec.pauseWindows,{startAt:base+6000,endAt:base+8500}]},null]){
  const before=JSON.stringify(r);for(let t=-1000;t<=21000;t+=125){for(const correction of [-1,0,1.5]){
   assert.equal(typed.mediaTime(match,t,r,correction),legacy.mediaTime(match,t,r,correction));
   assert.equal(typed.scoutMsAtMediaTime(match,t/1000,r,correction),legacy.scoutMsAtMediaTime(match,t/1000,r,correction));
  }}assert.equal(JSON.stringify(r),before);
 }
 assert.equal(typed.mediaTime(match,1000,rec),null);assert.equal(typed.mediaTime(match,6000,rec),null);
 assert.equal(typed.mediaTime(match,8000,rec),4);assert.equal(typed.scoutMsAtMediaTime(match,4,rec),8000);
 assert.equal(typed.mediaTime(match,19000,rec),null);
 assert.equal(typed.wallAtScoutMs(match,''),null);
});
test('canonical video model identifies only orphaned scout-linked clips, including live actions, without mutating the match',async()=>{
 const typed=await timelineModule(),legacy=vm.runInNewContext(sourceTimeline+'\nVC_VIDEO_TIMELINE_1923');
 const m={currentSet:2,sets:[{number:1,rallies:[{id:7,actions:[{id:3}]}]}],liveRally:{id:8,actions:[{id:4}]},video:{clips:[{id:1,scoutingLinked:true,sourceKey:'r:1:7'},{id:2,scoutingLinked:true,sourceKey:'a:1:7:3'},{id:3,scoutingLinked:true,sourceKey:'a:2:8:4'},{id:4,scoutingLinked:true,sourceKey:'a:1:7:9'},{id:5,scoutingLinked:false,sourceKey:'r:3:8'},{id:6,scoutingLinked:true,sourceKey:'external:1'}]}};
 const before=JSON.stringify(m);assert.deepEqual([...typed.liveKeys(m)],[...legacy.liveKeys(m)]);
 assert.deepEqual(plain(typed.staleClips(m)),plain(legacy.staleClips(m)));
 assert.deepEqual(typed.staleClips(m).map(x=>x.id),[4]);assert.equal(JSON.stringify(m),before);
});
