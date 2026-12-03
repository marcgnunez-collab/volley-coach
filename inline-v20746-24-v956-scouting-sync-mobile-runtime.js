
(()=>{
'use strict';
const VERSION='9.5.6';

function team(){
  try{guardarEquipoEnMemoria?.()}catch(_){}
  return equiposData?.[equipoActivo]||null;
}
function mergeTombs(list,id){
  const map=new Map();
  (Array.isArray(list)?list:[]).forEach(x=>{
    const n=Number(x?.id??x),at=Number(x?.at)||0;
    if(n)map.set(n,Math.max(map.get(n)||0,at));
  });
  const n=Number(id)||0;if(n)map.set(n,Date.now());
  return [...map.entries()].map(([id,at])=>({id,at})).sort((a,b)=>b.at-a.at).slice(0,500);
}

/* Delete on one device must not be resurrected by the other one. */
const deleteBase=window.scoutDeleteSaved;
if(typeof deleteBase==='function'&&!deleteBase.__v956){
  const wrapped=function(id){
    const before=window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()||[];
    const existed=before.some(m=>Number(m.id)===Number(id));
    const out=deleteBase.apply(this,arguments);
    const after=window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()||[];
    if(existed&&!after.some(m=>Number(m.id)===Number(id))){
      const t=team();
      if(t){
        t.v956DeletedScoutIds=mergeTombs(t.v956DeletedScoutIds,id);
        t.scoutingMatches=JSON.parse(JSON.stringify(after));
        if(Number(t.scoutingActiveId)===Number(id))t.scoutingActiveId=null;
      }
      try{guardarEstadoLocalSinCloud?.();programarSubidaCloud?.()}catch(_){}
    }
    return out;
  };
  wrapped.__v956=true;window.scoutDeleteSaved=wrapped;
}

/* V19.1.4: the legacy scouting button cannot run a second, unsafe pull/push. */
async function syncNow(){
  const status=document.getElementById('v956-scout-sync-status');
  const engine=window.VC_V962_CLOUD_EFFICIENT;
  if(typeof engine?.sync!=='function'){
    if(status)status.textContent='Nube no disponible · datos locales conservados';
    return false;
  }
  if(status)status.textContent='Sincronizando…';
  const ok=await engine.sync({reason:'v956-manual-scout',manual:false,allowWrite:true});
  const diag=engine.diagnostics?.()||{};
  if(status)status.textContent=diag.lastSyncError?'Error de sincronización · revisar nube':
    diag.dirty?'Cambios locales pendientes de confirmar':
    (window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()?.length||0)+' scoutings · nube comprobada';
  return !!ok;
}

window.v956SyncScoutingsNow=syncNow;

/* One repair pass after startup/login state has settled. This fixes the
   current "laptop has 2 / mobile has 1" state without deleting either copy. */
/* V9.5.7 uses one canonical scouting sync engine. Old V9.5.6 startup sync disabled. */

function countLabel(){
  const el=document.getElementById('v956-scout-sync-status');if(!el)return;
  const count=window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()?.length||0;
  if(!/Sincronizando|Error/.test(el.textContent||''))el.textContent=`${count} scouting${count===1?'':'s'}`;
}
setInterval(countLabel,15000);setTimeout(countLabel,0);

window.VC_V956_SCOUT_SYNC={
  version:VERSION,
  syncNow,
  diagnostics:()=>({
    version:VERSION,
    localCount:window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()?.length||0,
    teamCount:equiposData?.[equipoActivo]?.scoutingMatches?.length||0,
    deleted:equiposData?.[equipoActivo]?.v956DeletedScoutIds?.length||0,
    online:navigator.onLine,
    cloudConnected:(()=>{try{return!!cloudUser}catch(_){return false}})()
  })
};
})();
