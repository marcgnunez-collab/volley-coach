// Reverse ONLY the exact first-use UI calls added in V20.18.0. All historical
// digests remain frozen; no scoring, training, sync or persistence edits allowed.
const assert=require('node:assert/strict');
function restoreDeferredScoutDialogs(source){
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
 // V21.21.18: reverse the exact approved training draft/plan changes only.
 // Other byte changes remain visible to the original SHA-256 guards.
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
