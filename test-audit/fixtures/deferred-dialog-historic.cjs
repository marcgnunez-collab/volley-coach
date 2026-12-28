// Reverse ONLY the exact first-use UI calls added in V20.18.0. All historical
// digests remain frozen; no scoring, training, sync or persistence edits allowed.
const assert=require('node:assert/strict');
function restoreDeferredScoutDialogs(source){
 source=require('./vc21530-cleanup.cjs').restoreCleanup('021-core-scouting-v150-monolithic.js',source);
 // V21.30.0: the regulation-driven set target and match completion (DV4 p. 30)
 // are reversed by exact approved text before any frozen historical digest.
 for(const row of require('./vc21300-regulation-history.json'))if(source.includes(row.active)){
  assert.equal(source.split(row.active).length,2,'Exact regulation change');
  source=source.replace(row.active,()=>row.original);
 }
 // V21.25.2: preserve the verified V21.25.1 historical hashes. Reverse only
 // exact approved gate/lineup expressions, never refresh a failing digest.
 for(const row of require('./vc21252-start-gate-history.json'))if(source.includes(row.active)){
  assert.equal(source.split(row.active).length,2,'Exact Starting Players change');
  source=source.replace(row.active,()=>row.original);
 }
 const portStart=source.indexOf('  // §4.3. Explicit database action.');
 if(portStart>=0){
  const end=source.indexOf('  clockRunning:',portStart);
  assert.equal(require('node:crypto').createHash('sha256').update(source.slice(portStart,end)).digest('hex'),'a0ce3aff66cb6af74346c95cd35e967ddc6a9a1df076234084e52baf76a7cfc0');
  source=source.slice(0,portStart)+source.slice(end);
 }
 const sequence="    // §4.7. Pass the original registration and timestamp ports, including compound handling.\n    const result=window.VC_COMPOUND_PROFILE_2174?.registerSequence?.(raw,m,v857RegisterRaw,v857StampVideo)??v857RegisterRaw(raw,m);";
 if(source.includes(sequence)){assert.equal(source.split(sequence).length,2);source=source.replace(sequence,"    const result=v857RegisterRaw(raw,m);");}
 // Reverse only the pinned §4.6 addition after checking the exact native adapter.
 const clock='  clockRunning:(m=scoutActive())=>scoutClockRuntime.has(Number(m?.id)),\n';
 if(source.includes(clock)){
  assert.equal(source.split(clock).length,2);
  const start=source.indexOf('    // §4.6. A single rotational correction');
  const end=source.indexOf('    const ids=SCOUT_POS.map',start);
  assert.ok(start>0&&end>start);
  assert.equal(require('node:crypto').createHash('sha256').update(source.slice(start,end)).digest('hex'),'2bc0a0b5de50228293e6ed9cebfbb15c91c0026c547757e92341f1b36ad93414');
  source=(source.slice(0,start)+source.slice(end)).replace(clock,'');
 }
 // Reverse only the exact approved report-only changes before native-writer digests.
 if(source.includes('/* V21.17.0 — one official report markup'))for(const row of require('./vc21170-scout-report-history.json')){assert.equal(source.split(row.active).length,2,'Exact approved Match Report change');source=source.replace(row.active,()=>row.original);}
 source=require("./dv229-historical.cjs").core(source);
 for(const n of ['640','650']){
  const old=`window.scoutV${n}OpenDrill=function(kind,encoded){`;
  const active=old+`window.VC_LAZY_DIALOGS_20180?.mount('scout-v${n}-drill-modal');`;
  const ctx=n==='640'?"()=>JSON.stringify([equipoActivo,scoutV640Match()?.id,scoutV640Filters()])":"()=>JSON.stringify([equipoActivo,scoutV650Matches().map(m=>m.id),scoutV650Filters()])";
  const deferred=active+`if(window.VC_LAZY_DIALOGS_20180?.defer('scout-v${n}-drill-modal',()=>window.scoutV${n}OpenDrill(kind,encoded),${ctx}))return;`;
  if(source.includes(deferred)){assert.equal(source.split(deferred).length,2);source=source.replace(deferred,old);}
  else if(source.includes(active)){assert.equal(source.split(active).length,2);source=source.replace(active,old);}
 }
 return source;
}
function restoreDeferredTrainingDialogs(source){
 source=require('./vc21530-cleanup.cjs').restoreCleanup('002-core-training-v150-monolithic.js',source);
 // V21.21.18: reverse the exact approved training draft/plan changes only.
 // Other byte changes remain visible to the original SHA-256 guards.
 if(source.includes('VC2149_MARK'))for(const row of require('./vc21490-local-storage.json')){
  assert.equal(source.split(row.active).length,2,'Unexpected change in the V21.49.0 storage codec');source=source.replace(row.active,()=>row.original);
 }
 if(source.includes('No timestamp-only edit.'))for(const row of require('./vc212118-training-save-history.json')){
  assert.equal(source.split(row.active).length,2,'Exact approved training save change');
  source=source.replace(row.active,()=>row.original);
 }
 const old="function abrirModalPlantillas(modo='usar'){";
 const active=old+"window.VC_LAZY_DIALOGS_20180?.mount('templates-modal');";
 const deferred=active+"if(window.VC_LAZY_DIALOGS_20180?.defer('templates-modal',()=>abrirModalPlantillas(modo),()=>equipoActivo))return;";
 if(source.includes(deferred)){assert.equal(source.split(deferred).length,2);source=source.replace(deferred,old);}
 else if(source.includes(active)){assert.equal(source.split(active).length,2);source=source.replace(active,old);}
 return source;
}
module.exports={restoreDeferredScoutDialogs,restoreDeferredTrainingDialogs};
