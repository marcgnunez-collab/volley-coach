'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const audit=require('../../scripts/vc2052-architecture-audit.cjs');

test('architectural audit reports no missing assets and no duplicate script imports',()=>{
 const report=audit.scan();
 assert.deepEqual(report.assets.missingReferences,[]);
 assert.deepEqual(report.assets.duplicateScriptReferences,[]);
 const inlineManifest=require('../../scripts/inline-runtime-manifest-20743.json');
 assert.equal(inlineManifest.scripts.filter(x=>x.status==='pending').length,4);
 assert.ok(report.assets.embeddedScriptBlocks>=4,'remaining pending inline scripts are still present');
 assert.equal(inlineManifest.scripts.filter(x=>x.status==='extracted').length,60);
 // V20.7.37: el CSS salió de index.html; solo quedan los 2 estilos críticos de primer pintado.
 assert.ok(report.assets.embeddedStyleBlocks<=2);
 assert.ok(report.highestWrapperCandidates.some(x=>x.file.includes('scouting')));
});
test('pure ES module projection does not infer missing scores or mutate match',async()=>{
 const {projectMatch,verifyScoreTrace}=await import('../../vc2052-match-contract.mjs');
 const match={id:'m1',status:'finished',sets:[{rallies:[
  {winner:'ours',scoreBefore:{us:1,opponent:1},scoreAfter:{us:2,opponent:1},actions:[{skill:'A'}]},
  {winner:'opponent',actions:[{skill:'S'}]},
  {winner:'ours',scoreBefore:{us:2,opponent:2},scoreAfter:{us:4,opponent:2},actions:[]}
 ]}]};
 const before=JSON.stringify(match),result=projectMatch(match);
 assert.deepEqual(result.scoreTraces,{verified:1,inconsistent:1,unknown:1});
 assert.equal(result.rallies,3);assert.equal(result.actions,2);
 assert.equal(JSON.stringify(match),before);
 assert.equal(verifyScoreTrace({winner:'ours'}).state,'unknown');
 assert.equal(projectMatch(null).state,'unavailable');
});
