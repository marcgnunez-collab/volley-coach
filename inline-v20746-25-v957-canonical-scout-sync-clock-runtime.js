
(()=>{
'use strict';
const VERSION='9.5.7';
let syncPromise=null;
let lastCanonicalSignature='';

const clone=v=>{try{return JSON.parse(JSON.stringify(v))}catch(_){return v}};
const ts=v=>{const n=Date.parse(v||'');return Number.isFinite(n)?n:0};
function counts(m){
  const sets=Array.isArray(m?.sets)?m.sets:[];
  const rallies=sets.reduce((n,s)=>n+(Array.isArray(s?.rallies)?s.rallies.length:0),0);
  const actions=sets.reduce((n,s)=>n+(Array.isArray(s?.rallies)?s.rallies.reduce((a,r)=>a+(Array.isArray(r?.actions)?r.actions.length:0),0):0),0)
    +(Array.isArray(m?.liveRally?.actions)?m.liveRally.actions.length:0);
  return {sets:sets.length,rallies,actions,finishedSets:sets.filter(s=>s?.finished).length};
}
function stamp(m){
  return Math.max(
    ts(m?.syncModifiedAt),ts(m?.updatedAt),ts(m?.manualSavedAt),
    ts(m?.resultCompleteAt),ts(m?.endedAt),ts(m?.reopenedAt),
    ts(m?.createdAt),(Number(m?.id)>1e11?Number(m.id):0)
  );
}
function richness(m){
  const c=counts(m);
  return c.actions*1000000+c.rallies*10000+c.finishedSets*100+c.sets;
}
function tombMap(...lists){
  const map=new Map();
  lists.flat().filter(Boolean).forEach(x=>{
    const id=Number(x?.id??x),at=Number(x?.at)||ts(x?.updatedAt)||0;
    if(id)map.set(id,Math.max(map.get(id)||0,at));
  });
  return map;
}
function tombList(map){
  return [...map.entries()].map(([id,at])=>({id,at})).sort((a,b)=>b.at-a.at).slice(0,500);
}
function mergeScoutLists(lists,tombs){
  const deleted=tombMap(tombs),map=new Map();
  lists.forEach((list,listIndex)=>{
    (Array.isArray(list)?list:[]).forEach(m=>{
      const id=Number(m?.id)||0;if(!id)return;
      const del=deleted.get(id)||0;
      if(del&&del>=stamp(m))return;
      const prev=map.get(id);
      if(!prev){map.set(id,clone(m));return}
      const r=richness(m),pr=richness(prev),s=stamp(m),ps=stamp(prev);
      /* Data-loss prevention first, recency second. This fixes missing matches
         while still allowing a newer equally-complete copy to win. */
      if(r>pr||(r===pr&&s>ps)||(r===pr&&s===ps&&listIndex===0))map.set(id,clone(m));
    });
  });
  return [...map.values()].sort((a,b)=>stamp(b)-stamp(a));
}
function canonicalSignature(index){
  const out={};
  Object.keys(index||{}).sort().forEach(team=>{
    out[team]=(index[team]||[]).map(m=>{
      const c=counts(m);return [Number(m.id)||0,stamp(m),c.sets,c.rallies,c.actions,m.status||''];
    }).sort((a,b)=>a[0]-b[0]);
  });
  return JSON.stringify(out);
}
function currentLocalLists(teamId){
  const lists=[];
  if(teamId===String(equipoActivo||'')){
    try{lists.push(window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()||[])}catch(_){}
  }
  try{lists.push(equiposData?.[teamId]?.scoutingMatches||[])}catch(_){}
  return lists;
}
function collectCanonical(remoteState){
  try{guardarEquipoEnMemoria?.()}catch(_){}
  const remoteTeams=remoteState?.equiposData||{};
  const remoteIndex=remoteState?.scoutingSyncIndex||{};
  const ids=new Set([
    ...Object.keys(equiposData||{}),
    ...Object.keys(remoteTeams||{}),
    ...Object.keys(remoteIndex||{})
  ]);
  const index={},tombsByTeam={};
  ids.forEach(teamId=>{
    const lt=equiposData?.[teamId]||{},rt=remoteTeams?.[teamId]||{};
    const tombs=tombMap(lt.v956DeletedScoutIds||[],rt.v956DeletedScoutIds||[]);
    tombsByTeam[teamId]=tombList(tombs);
    index[teamId]=mergeScoutLists(
      [...currentLocalLists(teamId),rt.scoutingMatches||[],remoteIndex?.[teamId]||[]],
      tombsByTeam[teamId]
    );
  });
  return {index,tombsByTeam};
}
function installCanonical(canonical){
  const activeId=Number(window.VC_SCOUT_VIDEO_BRIDGE?.getActiveId?.())||null;
  Object.keys(canonical.index).forEach(teamId=>{
    if(!equiposData[teamId])equiposData[teamId]=estadoEquipoVacio(teamId);
    equiposData[teamId].scoutingMatches=clone(canonical.index[teamId]);
    equiposData[teamId].v956DeletedScoutIds=clone(canonical.tombsByTeam[teamId]||[]);
  });
  const own=canonical.index?.[equipoActivo]||[];
  try{window.VC_SCOUT_VIDEO_BRIDGE?.replaceMatches?.(own,activeId)}catch(_){}
  try{guardarEstadoLocalSinCloud?.()}catch(_){}
  try{window.scoutRenderHome?.()}catch(_){}
  try{window.scoutRender?.()}catch(_){}
  if(document.getElementById('scout-analysis')?.classList.contains('active')){
    try{window.scoutRenderAnalysis?.()}catch(_){}
  }
  return own.length;
}
async function readRemote(){
  if(typeof cloudClient==='undefined'||!cloudClient||typeof cloudUser==='undefined'||!cloudUser)return null;
  const {data,error}=await cloudClient.from('volley_state').select('state,updated_at').eq('user_id',cloudUser.id).maybeSingle();
  if(error)throw error;
  return data||null;
}
async function uploadCanonical(canonical,remoteState){
  /* V15.3.3: preserve canonical merge locally, then use the only protected
     cloud writer. Direct upsert here previously bypassed conflict control. */
  /* installCanonical was already executed by syncCanonical */
  const engine=window.VC_V962_CLOUD_EFFICIENT;
  if(!engine)throw Error('Motor de nube V15.3.3 no disponible');
  engine.markDirty('canonical-scoutings');
  const ok=await engine.sync({reason:'canonical-scoutings',allowWrite:true});
  if(!ok&&engine.diagnostics().dirty)throw Error('El archivo de scoutings está pendiente de confirmar en la nube');
  lastCanonicalSignature=canonicalSignature(canonical.index);
  localStorage.setItem('v957_scout_signature',lastCanonicalSignature);
}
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
/* Historical canonical implementation retained for audit only; no public entry point. */
async function legacySyncCanonicalDisabled({upload=true,quiet=false}={}){
  if(syncPromise)return syncPromise;
  syncPromise=(async()=>{
    const status=document.getElementById('v956-scout-sync-status');
    if(status&&!quiet)status.textContent='Sincronizando scoutings…';
    try{
      if(typeof cloudClient==='undefined'||!cloudClient||typeof cloudUser==='undefined'||!cloudUser){
        if(status&&!quiet)status.textContent='Nube no conectada';
        return false;
      }
      const remote=await readRemote();
      const safety=window.VC_SYNC_SAFETY_1631;
      const preview=safety?.prepare?.(estadoLocal?.(),remote?.state||{});
      if(preview?.conflicts?.length)throw Error('Hay conflictos de scouting. Revisa ambas copias en Sync Pro antes de continuar.');
      const canonical=collectCanonical(remote?.state||{});
      if(preview){canonical.index={...canonical.index,...safety.reconcile(preview)}};
      const before=lastCanonicalSignature||localStorage.getItem('v957_scout_signature')||'';
      const after=canonicalSignature(canonical.index);
      const count=installCanonical(canonical);
      if(upload&&after!==before)await uploadCanonical(canonical,remote?.state||{});
      else if(upload&&remote?.state){
        /* Compare against the RAW remote scouting archive, not a merge that also
           contains local data. Otherwise a remote list missing one match could
           look equal after collectCanonical() had already re-added the local one. */
        const rawRemoteIndex={};
        const remoteTeams=remote.state.equiposData||{};
        const remoteIdx=remote.state.scoutingSyncIndex||{};
        const ids=new Set([...Object.keys(remoteTeams),...Object.keys(remoteIdx)]);
        ids.forEach(teamId=>{
          rawRemoteIndex[teamId]=mergeScoutLists([remoteIdx?.[teamId]||[],remoteTeams?.[teamId]?.scoutingMatches||[]],remoteTeams?.[teamId]?.v956DeletedScoutIds||[]);
        });
        const remoteSig=canonicalSignature(rawRemoteIndex);
        if(remoteSig!==after||!remote.state.scoutingSyncIndex)await uploadCanonical(canonical,remote.state);
      }
      lastCanonicalSignature=after;
      localStorage.setItem('v957_scout_signature',after);
      if(status)status.textContent=`${count} scouting${count===1?'':'s'} · sincronizados ✓`;
      try{setCloudUI?.('online','Nube sincronizada')}catch(_){}
      return true;
    }catch(err){
      console.warn('V9.5.7 canonical scouting sync',err);
      if(status&&!quiet)status.textContent='Error al sincronizar scoutings';
      return false;
    }
  })();
  try{return await syncPromise}finally{syncPromise=null}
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
