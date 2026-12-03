
(()=>{
'use strict';
const VERSION='9.5.2';

function ts(v){const n=Date.parse(v||'');return Number.isFinite(n)?n:0}
function activeById(){
  try{
    const id=Number(typeof scoutingActiveId!=='undefined'?scoutingActiveId:0)||0;
    if(!id)return null;
    return (scoutingMatches||[]).find(m=>Number(m.id)===id)||null;
  }catch(_){return null}
}
function detach(){
  try{
    if(typeof window.scoutV6106DetachActive==='function')window.scoutV6106DetachActive();
    else{
      scoutingActiveId=null;
      if(equiposData?.[equipoActivo])equiposData[equipoActivo].scoutingActiveId=null;
      try{localStorage.removeItem('volleyScoutPinnedV6106:'+String(equipoActivo||'equipo'))}catch(_){}
    }
    return true;
  }catch(err){console.warn('V9.5.2 detach',err);return false}
}
function migrateStuckSavedSession(){
  const m=activeById();if(!m||m.status==='finished'||!m.manualSavedAt)return false;
  /* A genuinely reopened saved scouting has reopenedAt newer than manualSavedAt.
     The V9.5.1 bug had an active id/pin but no real reopen after Save. */
  const saved=ts(m.manualSavedAt),reopened=ts(m.reopenedAt);
  if(saved && (!reopened || saved>=reopened)){
    detach();
    try{
      if(equiposData?.[equipoActivo]){
        equiposData[equipoActivo].scoutingMatches=(scoutingMatches||[]).map(x=>JSON.parse(JSON.stringify(x)));
        equiposData[equipoActivo].scoutingActiveId=null;
      }
      if(typeof guardarEstadoLocalSinCloud==='function')guardarEstadoLocalSinCloud();
    }catch(_){}
    return true;
  }
  return false;
}

/* Repair a session that V9.5.1 may have resurrected after pressing Guardar. */
setTimeout(()=>migrateStuckSavedSession(),0);

/* Last-line guard: once Save finishes, Training is immediately accessible.
   We do not mark the match as finished; it remains saved/editable in the archive. */
const saveBase=window.scoutV6102SaveAndExit;
if(typeof saveBase==='function'&&!saveBase.__v952){
  const wrapped=async function(...args){
    const out=await saveBase.apply(this,args);
    detach();
    try{
      if(typeof window.scoutV902Flush==='function')await window.scoutV902Flush();
    }catch(_){}
    detach();
    return out;
  };
  wrapped.__v952=true;window.scoutV6102SaveAndExit=wrapped;
}

/* Pending-session check must remain side-effect free even if an older wrapper
   overwrites it in an unusual cached load order. */
window.scoutV6103HasPendingSession=function(){
  try{
    const id=Number(scoutingActiveId)||0;
    if(!id)return false;
    const m=(scoutingMatches||[]).find(x=>Number(x.id)===id)||null;
    return !!(m&&m.status!=='finished');
  }catch(_){return false}
};

window.VC_V952_SESSION_FIX={
  version:VERSION,
  detach,
  migrateStuckSavedSession,
  diagnostics:()=>({
    version:VERSION,
    activeId:(()=>{try{return Number(scoutingActiveId)||null}catch(_){return null}})(),
    teamActiveId:(()=>{try{return Number(equiposData?.[equipoActivo]?.scoutingActiveId)||null}catch(_){return null}})(),
    pending:window.scoutV6103HasPendingSession?.()||false,
    pinned:(()=>{try{return localStorage.getItem('volleyScoutPinnedV6106:'+String(equipoActivo||'equipo'))||null}catch(_){return null}})()
  })
};
})();
