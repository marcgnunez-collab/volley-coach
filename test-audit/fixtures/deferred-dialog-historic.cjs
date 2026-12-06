// Reverse ONLY the exact first-use UI calls added in V20.18.0. All historical
// digests remain frozen; no scoring, training, sync or persistence edits allowed.
const assert=require('node:assert/strict');
function restoreDeferredScoutDialogs(source){
 for(const n of ['640','650']){
  const old=`window.scoutV${n}OpenDrill=function(kind,encoded){`;
  const active=old+`window.VC_LAZY_DIALOGS_20180?.mount('scout-v${n}-drill-modal');`;
  if(source.includes(active)){assert.equal(source.split(active).length,2);source=source.replace(active,old);}
 }
 return source;
}
function restoreDeferredTrainingDialogs(source){
 const old="function abrirModalPlantillas(modo='usar'){";
 const active=old+"window.VC_LAZY_DIALOGS_20180?.mount('templates-modal');";
 if(source.includes(active)){assert.equal(source.split(active).length,2);source=source.replace(active,old);}
 return source;
}
module.exports={restoreDeferredScoutDialogs,restoreDeferredTrainingDialogs};
