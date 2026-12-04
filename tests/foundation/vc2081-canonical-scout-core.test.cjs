'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {readRuntimeSource}=require('../../test-audit/canonical-analysis-fixture.cjs');
const root=path.resolve(__dirname,'../..'),read=n=>readRuntimeSource(root,n);
const {restoreHistoricFallbacks}=require('../../test-audit/fixtures/scouting-core-before-lazy-reports.cjs');
test('all 20 synchronous routes are generated exactly from their canonical typed declarations',async()=>{
 const {CORE,routes,rewriteFallbacks}=await import('../../scripts/generate-scout-fallbacks.mjs');const current=read(CORE),r=rewriteFallbacks(root,current);
 assert.equal(routes.length,20);assert.equal(r.changes.length,20);assert.equal(r.output,current);
 assert.ok(r.changes.every(c=>c.before===c.after));
 assert.doesNotMatch(current,/VC_SCOUT_MATCH_STATE_20759|VC_SCOUT_RECORDS_20760|VC_SCOUT_MATCH_SUMMARY_20753|VC_SCOUT_ANALYTICS_20754/);
 // The old native writer and all other code remain byte-identical.
 assert.equal(crypto.createHash('sha256').update(restoreHistoricFallbacks(current)).digest('hex'),'28c86d9d2c269431d78b049d30d6351c60f7186287530848b5bfbf5950a84e78');
 const damaged=current.replace('/* VC2081_GENERATED_scoutEmptyLineup_BEGIN */','/* damaged */');
 assert.throws(()=>rewriteFallbacks(root,damaged),/Missing exact generated boundary/);
});
test('four retired bridges are absent from modern source and composition root; canonical TypeScript remains',()=>{
 for(const name of ['scout-match-state','scout-record-normalization','scout-match-summary','scout-analytics']){
  const owner=['scout-match-state','scout-record-normalization'].includes(name)?'match':'analytics';
  assert.ok(fs.existsSync(path.join(root,'src/features',owner,(name==='scout-analytics'?'scout-player-statistics':name)+'.ts')));
  assert.ok(!fs.existsSync(path.join(root,'src/features',owner,name+'-runtime.ts')));
  assert.ok(!fs.existsSync(path.join(root,'src/domain',name+'-runtime.ts')));
  assert.ok(!read('src/vc2055-entry.ts').includes(name+'-runtime'));
 }
 assert.match(JSON.parse(read('package.json')).scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-scout-fallbacks.mjs'));
});
