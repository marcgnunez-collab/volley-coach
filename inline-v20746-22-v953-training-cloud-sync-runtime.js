
(()=>{
'use strict';
const VERSION='9.5.3';
let pulling=false,pullPromise=null;
let lastRemoteSeen=localStorage.getItem('v953_remote_seen')||'';
let pollTimer=null;

const clone=v=>{try{return JSON.parse(JSON.stringify(v))}catch(_){return v}};
const tsv=v=>{const n=Date.parse(v||'');return Number.isFinite(n)?n:0};
function recordStamp(r){
  if(!r||typeof r!=='object')return 0;
  const vals=[
    r.updatedAt,r.guardadoPlanificacionEn,r.historialGuardadoEn,r.realizadoEn,
    r.updated_at,r.modifiedAt,r.lastModified,r.reopenedAt
  ].map(tsv);
  const numeric=[r.actualizadoEnSesion,r.creadoEn,r.id].map(Number).filter(n=>Number.isFinite(n)&&n>1e11);
  return Math.max(0,...vals,...numeric);
}
function tombstoneMap(list){
  const m=new Map();
  (Array.isArray(list)?list:[]).forEach(x=>{
    const id=Number(x?.id??x),at=Number(x?.at)||tsv(x?.updatedAt)||0;
    if(id)m.set(id,Math.max(m.get(id)||0,at));
  });
  return m;
}
function mergeTombstones(a,b){
  const m=new Map();
  [...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])].forEach(x=>{
    const id=Number(x?.id??x),at=Number(x?.at)||tsv(x?.updatedAt)||0;
    if(id)m.set(id,Math.max(m.get(id)||0,at));
  });
  return [...m.entries()].map(([id,at])=>({id,at})).sort((x,y)=>y.at-x.at);
}
function mergeRecords(local,remote,tombstones=[]){
  const deleted=tombstoneMap(tombstones),map=new Map();
  const add=(r,source)=>{
    if(!r||r.id==null)return;
    const id=Number(r.id),del=deleted.get(id)||0,stamp=recordStamp(r);
    if(del&&del>=stamp)return;
    const prev=map.get(id);
    if(!prev){map.set(id,clone(r));return}
    const ps=recordStamp(prev),use=stamp>ps||(stamp===ps&&source==='local');
    if(use)map.set(id,clone(r));
  };
  (Array.isArray(remote)?remote:[]).forEach(r=>add(r,'remote'));
  (Array.isArray(local)?local:[]).forEach(r=>add(r,'local'));
  return [...map.values()].sort((a,b)=>(Number(b.id)||0)-(Number(a.id)||0));
}
function scoutStamp956(m){
  if(!m||typeof m!=='object')return 0;
  const dates=[m.updatedAt,m.manualSavedAt,m.resultCompleteAt,m.endedAt,m.reopenedAt,m.createdAt,m.date];
  const parsed=dates.map(tsv);
  const id=Number(m.id)||0;
  return Math.max(0,...parsed,(id>1e11?id:0));
}
function scoutCounts956(m){
  const sets=Array.isArray(m?.sets)?m.sets:[];
  const rallies=sets.reduce((n,s)=>n+(Array.isArray(s?.rallies)?s.rallies.length:0),0);
  const actions=sets.reduce((n,s)=>n+(Array.isArray(s?.rallies)?s.rallies.reduce((a,r)=>a+(Array.isArray(r?.actions)?r.actions.length:0),0):0),0)
    +(Array.isArray(m?.liveRally?.actions)?m.liveRally.actions.length:0);
  const finishedSets=sets.filter(s=>s?.finished).length;
  const events=(Array.isArray(m?.events)?m.events.length:0)+(Array.isArray(m?.substitutions)?m.substitutions.length:0);
  return {sets:sets.length,rallies,actions,finishedSets,events};
}
function scoutRichness956(m){
  const c=scoutCounts956(m);
  return c.actions*100000+c.rallies*1000+c.finishedSets*100+c.sets*10+c.events;
}
function mergeScoutings956(local,remote,tombstones=[]){
  const deleted=tombstoneMap(tombstones),map=new Map();
  const add=(m,source)=>{
    if(!m||m.id==null)return;
    const id=Number(m.id);if(!id)return;
    const stamp=scoutStamp956(m),del=deleted.get(id)||0;
    if(del&&del>=stamp)return;
    const prev=map.get(id);
    if(!prev){map.set(id,clone(m));return}
    const richness=scoutRichness956(m),prevRichness=scoutRichness956(prev);
    const use=richness>prevRichness
      ||(richness===prevRichness&&stamp>scoutStamp956(prev))
      ||(richness===prevRichness&&stamp===scoutStamp956(prev)&&source==='local');
    if(use)map.set(id,clone(m));
  };
  (Array.isArray(remote)?remote:[]).forEach(m=>add(m,'remote'));
  (Array.isArray(local)?local:[]).forEach(m=>add(m,'local'));
  return [...map.values()].sort((a,b)=>scoutStamp956(b)-scoutStamp956(a));
}
function scoutSyncSignature956(list){
  return (Array.isArray(list)?list:[]).map(m=>{
    const c=scoutCounts956(m);
    return [Number(m?.id)||0,scoutStamp956(m),c.sets,c.rallies,c.actions,m?.status||''];
  }).sort((a,b)=>a[0]-b[0]);
}
function teamStamp(t){
  if(!t)return 0;
  return Math.max(tsv(t.trainingUpdatedAt),tsv(t.meta?.updatedAt),...((t.planificacion||[]).map(recordStamp)),...((t.historial||[]).map(recordStamp)));
}
function mergeTeam(local,remote){
  local=local&&typeof local==='object'?local:{};
  remote=remote&&typeof remote==='object'?remote:{};
  const out={...clone(remote),...clone(local)};

  out.v953DeletedPlanIds=mergeTombstones(local.v953DeletedPlanIds,remote.v953DeletedPlanIds);
  out.v953DeletedHistoryIds=mergeTombstones(local.v953DeletedHistoryIds,remote.v953DeletedHistoryIds);
  out.v956DeletedScoutIds=mergeTombstones(local.v956DeletedScoutIds,remote.v956DeletedScoutIds);
  out.planificacion=mergeRecords(local.planificacion,remote.planificacion,out.v953DeletedPlanIds);
  out.historial=mergeRecords(local.historial,remote.historial,out.v953DeletedHistoryIds);

  /* V9.5.6: scouting must be explicitly unioned here. The previous {...remote,...local}
     spread allowed a one-match mobile list to overwrite a two-match cloud list before
     the legacy scouting merge could see it. */
  out.scoutingMatches=mergeScoutings956(local.scoutingMatches,remote.scoutingMatches,out.v956DeletedScoutIds);
  const localActive=Number(local.scoutingActiveId)||0;
  out.scoutingActiveId=localActive&&out.scoutingMatches.some(m=>Number(m.id)===localActive&&m.status!=='finished')?localActive:null;

  /* Collections where IDs are stable and additions from either device must survive. */
  out.plantillas=mergeRecords(local.plantillas,remote.plantillas);
  out.jugadores=mergeRecords(local.jugadores,remote.jugadores);
  out.partidos=mergeRecords(local.partidos,remote.partidos);

  /* Current training is a single mutable workspace: newest device wins. */
  const ls=teamStamp(local),rs=teamStamp(remote);
  const newest=rs>ls?remote:local;
  out.sesionActual=clone(newest.sesionActual||[]);
  out.meta=clone(newest.meta||out.meta||{});
  out.trainingUpdatedAt=(rs>ls?remote.trainingUpdatedAt:local.trainingUpdatedAt)||new Date(Math.max(ls,rs,Date.now())).toISOString();

  /* Preserve module-specific fields from both sides. Local wins ties. */
  ['seasonPlan','teamGoals','scoutingGamePlans','scoutLineupTemplatesV690','scoutRivalProfilesV6100'].forEach(k=>{
    if(Array.isArray(local[k])||Array.isArray(remote[k]))out[k]=mergeRecords(local[k],remote[k]);
  });
  /* V15.2.6: team profile is a mutable object, not an array. The older merge
     always preferred the local object, so roles/liberos/lineups edited on
     another device could never arrive. Prefer the profile with the newest
     explicit updatedAt stamp; if only one exists, keep it. */
  if(local.teamProfileV136||remote.teamProfileV136){
    const lp=local.teamProfileV136||null,rp=remote.teamProfileV136||null,
      lt=Date.parse(lp?.updatedAt||0)||0,rt=Date.parse(rp?.updatedAt||0)||0;
    out.teamProfileV136=clone(!lp?rp:!rp?lp:(rt>lt?rp:lp));
  }
  if(local.seasonConfig||remote.seasonConfig){
    const lc=local.seasonConfig||null,rc=remote.seasonConfig||null,
      lt=Date.parse(lc?.updatedAt||0)||0,rt=Date.parse(rc?.updatedAt||0)||0;
    out.seasonConfig=clone(!lc?rc:!rc?lc:(rt>lt?rc:lc));
  }
  /* V19.1.7: todas las colecciones con IDs comparten las marcas de baja. */
  window.VC_V1917_UNIVERSAL?.mergeTeam?.(local,remote,out);
  return out;
}
function mergeRemoteState(remoteState){
  if(!remoteState||typeof remoteState!=='object')return remoteState;
  try{guardarEquipoEnMemoria?.()}catch(_){}
  const out=clone(remoteState);
  out.equiposData=out.equiposData&&typeof out.equiposData==='object'?out.equiposData:{};
  const localTeams=equiposData||{};
  const ids=new Set([...Object.keys(localTeams),...Object.keys(out.equiposData)]);
  ids.forEach(id=>out.equiposData[id]=mergeTeam(localTeams[id],out.equiposData[id]));
  return out;
}
function markDeleted(team,key,id){
  if(!team||!id)return;
  const arr=Array.isArray(team[key])?team[key]:[];
  const now=Date.now(),n=Number(id);
  team[key]=mergeTombstones(arr,[{id:n,at:now}]);
}
function currentTeamObject(teamId=equipoActivo){
  if(teamId===equipoActivo){
    try{guardarEquipoEnMemoria()}catch(_){}
  }
  return equiposData?.[teamId]||null;
}

/* Deletions need tombstones so another device cannot resurrect deleted plans/history. */
/* V17.0.3: only publish deletion tombstones AFTER the original deletion succeeded.
   The history editor asks for confirmation internally. Marking a tombstone before
   confirmation could silently delete a record on the other device even when
   the coach pressed Cancel. Keep the classical cloud writer unchanged. */
const deletePlanBase=window.eliminarPlan;
if(typeof deletePlanBase==='function'&&!deletePlanBase.__v953){
  const wrapped=function(id){
    const team=currentTeamObject();
    const existed=Array.isArray(team?.planificacion)&&team.planificacion.some(p=>Number(p?.id)===Number(id));
    const out=deletePlanBase.apply(this,arguments);
    const after=currentTeamObject();
    const removed=existed&&Array.isArray(after?.planificacion)&&!after.planificacion.some(p=>Number(p?.id)===Number(id));
    if(removed){
      markDeleted(after,'v953DeletedPlanIds',id);
      try{guardarEstadoLocalSinCloud();programarSubidaCloud()}catch(_){}
    }
    return out;
  };
  wrapped.__v953=true;window.eliminarPlan=wrapped;
}
const deleteHistoryBase=window.borrarEntrenamientoHistorialEquipo;
if(typeof deleteHistoryBase==='function'&&!deleteHistoryBase.__v953){
  const wrapped=function(teamId,id){
    const team=currentTeamObject(teamId);
    const existed=Array.isArray(team?.historial)&&team.historial.some(h=>Number(h?.id)===Number(id));
    const out=deleteHistoryBase.apply(this,arguments);
    const after=currentTeamObject(teamId);
    const removed=existed&&Array.isArray(after?.historial)&&!after.historial.some(h=>Number(h?.id)===Number(id));
    if(removed){
      markDeleted(after,'v953DeletedHistoryIds',id);
      try{guardarEstadoLocalSinCloud();programarSubidaCloud()}catch(_){}
    }
    return out;
  };
  wrapped.__v953=true;window.borrarEntrenamientoHistorialEquipo=wrapped;
}

/* Merge remote Training/Planning data before the normal cloud applier runs. */
const applyBase=window.aplicarEstadoCloud;
if(typeof applyBase==='function'&&!applyBase.__v953){
  const wrapped=function(state){
    // The CAS writer has already merged local/remote data with explicit
    // V19.1.5 choices. Merging again by timestamps here can silently undo
    // a coach's selection (especially partidos) before the integrity check.
    // Ordinary legacy calls still use the historical merge below.
    if(window.VC_SYNC_RECEIVING_CLOUD===true)return applyBase.call(this,state);
    const merged=mergeRemoteState(state);
    return applyBase.call(this,merged);
  };
  wrapped.__v953=true;window.aplicarEstadoCloud=wrapped;
}

/* V19.1.4: legacy download entry points must use the same protected CAS reader.
   A direct read + aplicarEstadoCloud used to bypass the V17.9 pre-apply snapshot,
   the pending-edit merge, and the V19.1 catastrophic-loss guard. */
async function pullRemote({force=false,render=true}={}){
  const engine=window.VC_V962_CLOUD_EFFICIENT;
  if(typeof engine?.sync!=='function'){
    console.warn('V19.1.4: lectura heredada cancelada; motor protegido no disponible.');
    return false; // Fail closed, never apply remote data without protection.
  }
  // The centralized engine does the safe merge and its own visible-view render.
  // `force` only means check now; it never bypasses the local safety snapshot.
  return !!(await engine.sync({reason:force?'v953-force-pull':'v953-pull',manual:false,allowWrite:false,pullOnly:true}));
}

/* Pull-before-push prevents a stale desktop from overwriting a new mobile training. */
const uploadBase=window.subirNube;
if(typeof uploadBase==='function'&&!uploadBase.__v953){
  const wrapped=async function(manual=false){
    const engine=window.VC_V962_CLOUD_EFFICIENT;
    if(typeof engine?.sync!=='function')return false;
    engine.markDirty('v953-legacy-upload');
    return engine.sync({reason:'v953-legacy-upload',manual:!!manual,allowWrite:true});
  };
  wrapped.__v953=true;window.subirNube=wrapped;
}

/* Manual download now means merge, not destructive replacement. */
window.v953SyncNow=async function(){
  const engine=window.VC_V962_CLOUD_EFFICIENT;
  if(typeof engine?.sync!=='function')return false;
  return engine.sync({reason:'v953-manual',manual:true,allowWrite:true});
};

/* V9.6.2: database polling is centralized in the Cloud Efficient engine.
   Keep the legacy function as a harmless compatibility no-op. */
function startPolling(){
  clearInterval(pollTimer);
  pollTimer=null;
}
startPolling();

/* Training/Planning buttons: normalize type and ensure the active view accepts clicks. */
function repairButtons(){
  ['entrenamiento','planificacion'].forEach(id=>{
    const root=document.getElementById(id);if(!root)return;
    root.style.pointerEvents='auto';
    root.querySelectorAll('button').forEach(b=>{if(!b.hasAttribute('type'))b.setAttribute('type','button')});
  });
}
repairButtons();
setTimeout(repairButtons,0);

window.VC_V953_TRAINING_SYNC={
  version:VERSION,
  mergeRecords,mergeTeam,mergeRemoteState,pullRemote,
  diagnostics:()=>({
    version:VERSION,
    remoteSeen:lastRemoteSeen,
    cloudConnected:(()=>{try{return!!cloudUser}catch(_){return false}})(),
    online:navigator.onLine,
    team:equipoActivo,
    plans:(equiposData?.[equipoActivo]?.planificacion||[]).length,
    history:(equiposData?.[equipoActivo]?.historial||[]).length,
    scoutings:(equiposData?.[equipoActivo]?.scoutingMatches||[]).length,
    pollingSeconds:null,
    navigationBlockedByScouting:false
  })
};
})();
