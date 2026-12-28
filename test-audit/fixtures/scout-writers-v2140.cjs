// Reverse only the eight explicit port adapters for frozen historic digests.
// A changed algorithm still changes the historical digest. No old writer is
// kept or published in parallel with the canonical implementation.
const assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'../..');
function restoreNativeWriters(source){
 source=require('./vc21530-cleanup.cjs').restoreCleanup('021-core-scouting-v150-monolithic.js',source);
 const {restoreDeferredScoutDialogs}=require('./deferred-dialog-historic.cjs');
 if(!source.includes('/* VC2141_WRITER_'))return restoreDeferredScoutDialogs(source);
 const {readWriterRoutes}=require('../../scripts/render-scout-writers.mjs');
 for(const r of readWriterRoutes(root)){
  assert.equal(source.split(r.embedded).length,2,'exact writer adapter '+r.id);
  source=source.replace(r.embedded,()=>r.body);
 }
 assert.ok(!source.includes('/* VC2141_WRITER_'),'unexpected writer adapter');return restoreDeferredScoutDialogs(source);
}
module.exports={restoreNativeWriters};
