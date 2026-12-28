
(()=>{
'use strict';
const VERSION='9.5.7';
let syncPromise=null;
let lastCanonicalSignature='';

async function syncCanonical({upload=true,quiet=false}={}){
  // V19.1.4: do not install the canonical remote archive before an
  // IndexedDB snapshot. The protected CAS engine uses mergeTeam/mergeScoutings956.
  const engine=window.VC_V962_CLOUD_EFFICIENT;
  const status=document.getElementById('v956-scout-sync-status');
  if(typeof engine?.sync!=='function'){
    if(status&&!quiet)status.textContent='Nube no disponible · datos locales conservados';
    return false;
  }
  const ok=await engine.sync({reason:'v957-canonical',manual:false,allowWrite:!!upload,pullOnly:!upload});
  const diag=engine.diagnostics?.()||{};
  if(status&&!quiet)status.textContent=diag.lastSyncError?'Error de sincronización · revisar nube':
    diag.dirty?'Cambios locales pendientes de confirmar':'Nube comprobada';
  return !!ok;
}
window.v957SyncScoutingsNow=()=>syncCanonical({upload:true,quiet:false});
window.v956SyncScoutingsNow=window.v957SyncScoutingsNow;

/* V9.6.2: automatic Supabase traffic is centralized below.
   V9.5.7 canonical merge functions remain available for compatibility/manual recovery. */

/* ---- Clock lifecycle: only count while an editing surface of that scouting is open. ---- */
const editingViews=new Set(['scout-match-mode','scout-workspace-v900']);
function activeView(){
  return [...editingViews].find(id=>document.getElementById(id)?.classList.contains('active'))||null;
}
function pauseClock(){
  try{return window.VC_SCOUT_VIDEO_BRIDGE?.pauseClock?.()}catch(_){return false}
}
function resumeClock(){
  if(document.visibilityState!=='visible'||!activeView())return false;
  try{return window.VC_SCOUT_VIDEO_BRIDGE?.resumeClock?.()}catch(_){return false}
}
const showBase=window.showView;
if(typeof showBase==='function'&&!showBase.__v957clock){
  const wrapped=function(id,btn){
    if(!editingViews.has(id))pauseClock();
    const out=showBase.apply(this,arguments);
    if(editingViews.has(id))setTimeout(resumeClock,0);
    return out;
  };
  wrapped.__v957clock=true;window.showView=wrapped;
}
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden')pauseClock();
  else if(activeView())resumeClock();
});
window.addEventListener('pagehide',pauseClock);

/* When selecting another match inside Modo Partido, the bridge itself pauses the
   previous one and resumes the selected one. */
setTimeout(()=>{if(activeView())resumeClock();else pauseClock()},0);

window.VC_V957_SYNC_CLOCK={
  version:VERSION,
  sync:window.v957SyncScoutingsNow,
  diagnostics:()=>({
    version:VERSION,
    cloudConnected:(()=>{try{return!!cloudUser}catch(_){return false}})(),
    online:navigator.onLine,
    syncing:!!syncPromise,
    localCount:window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()?.length||0,
    teamCount:equiposData?.[equipoActivo]?.scoutingMatches?.length||0,
    canonicalSignature:lastCanonicalSignature||localStorage.getItem('v957_scout_signature')||'',
    activeView:activeView(),
    activeId:window.VC_SCOUT_VIDEO_BRIDGE?.getActiveId?.()||null,
    elapsedMs:window.VC_SCOUT_VIDEO_BRIDGE?.elapsedMs?.()||0,
    clockCountsOnlyInEditingView:true
  })
};
})();
