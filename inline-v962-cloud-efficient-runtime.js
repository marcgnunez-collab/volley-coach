(()=>{
'use strict';
/* Volley Coach V15.3.3: compare-and-set persistence, local revision journal,
   bounded conflict retries. Broadcast from V15.2.6 is unchanged. */
const VERSION='16.5.4-legacy-restore';
const PASSIVE_INTERVAL_MS=18000,VISIBLE_MIN_GAP_MS=6000;
// V20.3.3: near-real-time bounded batches. Rapid scouting keystrokes still
// coalesce, while each confirmed rally/score propagates within a short window.
const QUIET_SCOUT_MS=150,QUIET_NORMAL_MS=400,MIN_BATCH_MS=150;
// V21.27: sin canal en vivo se consulta solo el sello de versión, unos pocos bytes.
const NO_REALTIME_INTERVAL_MS=5000,READ_TIMEOUT_MS=45000,WRITE_TIMEOUT_MS=90000,SELF_HEAL_MS=8000,PROTECTION_RETRY_MS=30000;
const MAX_DIRTY_SCOUT_MS=300,MAX_DIRTY_NORMAL_MS=1200;
const DIRTY_KEY='v1523_cloud_dirty',REMOTE_STAMP_KEY='v1523_remote_stamp',DIRTY_ACCOUNT_KEY='v1914_dirty_account';
const MAX_CONFLICT_RETRIES=5;
let dirty=localStorage.getItem(DIRTY_KEY)==='1';
let dirtyAccount=localStorage.getItem(DIRTY_ACCOUNT_KEY)||'';
let localRevision=0,dirtySince=dirty?Date.now():0,dirtyTimer=null,syncPromise=null;
let lastReadAt=Number(localStorage.getItem('v962_last_read_at'))||0;
/* V20.1.2: delivery evidence is metadata only, not proof of peer acknowledgement. */
let lastObservedRemoteStamp='',lastAppliedRemoteStamp='',lastAppliedAccountId='',lastConfirmedWriteStamp='',lastReadErrorAt=0;
// V21.21.19: session-only account-scoped evidence; never persist identifiers in reports.
let lastObservedAccountId='',lastConfirmedWriteAccountId='',lastLocalVersionAccountId='',lastReadSucceeded=false;
let lastWriteAt=Number(localStorage.getItem('v962_last_write_at'))||0;
let lastRemoteStamp=localStorage.getItem(REMOTE_STAMP_KEY)||'';
let reads=Number(sessionStorage.getItem('v962_reads'))||0,writes=Number(sessionStorage.getItem('v962_writes'))||0,skippedWrites=Number(sessionStorage.getItem('v962_skipped_writes'))||0;
let failureCount=0,lastSyncError='',conflictCount=0,lastConfirmedRevision=-1,lastWriteConflict=null;
// Session-only exact content of a successful cloud read or acknowledged CAS.
// Do not persist a second copy, expose its content, or use it for conflict resolution.
let switchBaseline=null,unchangedTeamSwitches=0;
let lastProtectedRemoteStamp='',lastProtectedLocalRevision=-1,lastProtectedAccountId='';
/* V20.1: error backoff and manual-review states. This does NOT replace the CAS writer. */
let pullAgain='',autoMergedClashes=0,lastAutoMergeAt=0;
let retryAt=0,consecutiveFailures=0,blockedReason='',blockedCategory='',lastErrorCode='',lastFailureAt=0;
function emitSyncState(){try{window.dispatchEvent(new CustomEvent('vc200:sync-state'))}catch(_){}}
function errorPolicy(err){
 // Journal errors must remain fail-closed even if the V20.1.0 policy script
 // has not finished loading (or was omitted from a partial deployment).
 if(/^(VC201[12]_|VC1915_INTEGRITY)/.test(String(err?.code||'')))return {retry:false,manualRequired:true,category:'protection',delayMs:null};
 const policy=window.VC_SYNC_200_POLICY?.retryPolicy;
 if(typeof policy==='function')return policy({failures:consecutiveFailures,code:err?.code||err?.status||'',message:err?.message||String(err)});
 return {retry:true,manualRequired:false,category:'transient',delayMs:Math.min(120000,2000*2**Math.min(6,Math.max(0,consecutiveFailures-1)))};
}
function explicitSync(reason){return /manual|resolv|recovery|protected-recovery/i.test(String(reason||''));}
function resolvingConflict(reason){return /resolv/i.test(String(reason||''));}
// Un fallo del almacén local o una sesión caducada suelen resolverse solos (iOS los
// provoca al suspender la app): se avisa, pero se sigue intentando sin intervención.
// V21.27.2: con la fusión automática ninguna protección queda parada para siempre.
function selfHealing(){return blockedCategory==='permission'||/^VC2011_/.test(lastErrorCode)||!!window.VC_SYNC_MERGE&&blockedCategory!=='account';}
function held(){return !!blockedReason&&!selfHealing();}
function resetRetry(){retryAt=0;consecutiveFailures=0;blockedReason='';blockedCategory='';lastErrorCode='';}

function persistCounters(){try{sessionStorage.setItem('v962_reads',String(reads));sessionStorage.setItem('v962_writes',String(writes));sessionStorage.setItem('v962_skipped_writes',String(skippedWrites))}catch(_){}}
function connected(){try{return !!cloudClient&&!!cloudUser}catch(_){return false}}
function activeScouting(){try{return !!window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()}catch(_){return false}}
function localState(){return typeof estadoLocal==='function'?estadoLocal():null}
let lastStatus=null;
function setStatus(text,kind='online'){
  lastStatus={text,kind,account:connected()?String(cloudUser.id):''};
  try{setCloudUI?.(kind,text)}catch(_){}
}
// V21.27.1: al volver a la pestaña se muestra el último resultado real, no solo «Conectado».
function restoreStatus(){
  if(!lastStatus||!connected()||lastStatus.account!==String(cloudUser.id))return false;
  try{setCloudUI?.(lastStatus.kind,lastStatus.text)}catch(_){return false}
  return true;
}
// Con la fusión automática ya no hay conflictos que resolver a mano.
function blockedStatus(){
  if(!window.VC_SYNC_MERGE)return 'Revisión necesaria · abre Nube para resolver conflictos';
  if(blockedCategory==='permission')return 'Sesión de nube caducada · vuelve a entrar en tu cuenta';
  if(blockedCategory==='account')return 'Otra cuenta en este dispositivo · entra con la tuya';
  return selfHealing()?'Nube en espera · se reintenta sola':'Nube en pausa · abre Diagnóstico nube para ver el motivo';
}
function setDirty(v){
  dirty=!!v;
  try{
    if(dirty){
      localStorage.setItem(DIRTY_KEY,'1');
      // Keep offline pending edits tied to the last authenticated identity.
      if(!dirtyAccount&&connected()){
        dirtyAccount=String(cloudUser.id);
        localStorage.setItem(DIRTY_ACCOUNT_KEY,dirtyAccount);
      }
    }else{
      localStorage.removeItem(DIRTY_KEY);
      localStorage.removeItem(DIRTY_ACCOUNT_KEY);
      dirtyAccount='';
      dirtySince=0;
    }
  }catch(_){}
}
function assertAccount(expected){
  if(!connected()||String(cloudUser.id)!==String(expected))
    throw Error('Ha cambiado la cuenta de nube durante la sincronización. No se han aplicado cambios externos.');
  if(dirty&&dirtyAccount&&dirtyAccount!==String(expected))
    throw Error('Hay cambios pendientes de otra cuenta en este navegador. Descarga una copia JSON antes de cambiar de cuenta; se ha bloqueado la sincronización.');
}
function markDirty(reason='change'){
 if(typeof cloudApplying!=='undefined'&&cloudApplying)return false;
 localRevision++;if(!dirty)dirtySince=Date.now();setDirty(true);
 // Coalesced offline checkpoint. The full pre-upload checkpoint below is mandatory.
 try{window.VC_SYNC_2011_JOURNAL?.noteDirty?.({accountId:dirtyAccount||(connected()?String(cloudUser.id):''),revision:localRevision,getState:localState,isStillDirty:()=>dirty});}catch(err){console.warn('V20.1.1 journal scheduling',err)}
 scheduleDirty(reason);emitSyncState();return true;
}
// Omit the volatile envelope timestamp and device presence telemetry. Preserve array order,
// nested timestamps, deleted IDs, configuration and all other payload fields.
function teamSwitchContent(state){
 if(!state||typeof state!=='object'||!state.equiposData)throw Error('Missing club state');
 const {updatedAt,v138SyncMeta,...content}=state;
 return JSON.stringify(content,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)
   ?Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])):value);
}
function rememberSwitchBaseline(state,account,stamp){
 switchBaseline=null;
 if(!stamp)return;
 try{switchBaseline={account,stamp,content:teamSwitchContent(state)}}catch(_){/* comparison unavailable: retain normal save */}
}
function skipUnchangedTeamSwitch(){
 // A dirty or in-flight revision must still advance if navigation flushes data.
 // No account, no reference, no network or uncertain comparison: never skip.
 if(!dirty&&!syncPromise&&!blockedReason&&!lastSyncError&&navigator.onLine!==false&&connected()&&
    switchBaseline?.account===String(cloudUser.id)&&switchBaseline.stamp===lastRemoteStamp){
   try{
     if(teamSwitchContent(localState())===switchBaseline.content){unchangedTeamSwitches++;return true;}
   }catch(_){/* fall through to the existing protected scheduler */}
 }
 return false;
}
function scheduleDirty(reason='change'){
 if(!dirty||!connected()||held()||(dirtyAccount&&dirtyAccount!==String(cloudUser.id)))return;
 clearTimeout(dirtyTimer);
 const scout=activeScouting(),quiet=scout?QUIET_SCOUT_MS:QUIET_NORMAL_MS,max=scout?MAX_DIRTY_SCOUT_MS:MAX_DIRTY_NORMAL_MS;
 const elapsed=Math.max(0,Date.now()-dirtySince);
 const normalDelay=Math.max(MIN_BATCH_MS,Math.min(quiet,Math.max(MIN_BATCH_MS,max-elapsed)));
 // The same retry deadline governs the autosave timer and passive poller.
 const delay=Math.max(normalDelay,Math.max(0,retryAt-Date.now()));
 dirtyTimer=setTimeout(()=>void sync({reason:`dirty:${reason}`,allowWrite:true}),delay);
}
// iOS puede congelar una petición al suspender la app: sin límite, el motor se
// quedaría esperándola para siempre. CAS hace inofensiva una respuesta tardía.
function bounded(request,ms){
  let timer;
  const limit=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('La nube no responde. Se reintentará.')),ms);});
  return Promise.race([request,limit]).finally(()=>clearTimeout(timer));
}
async function readRemote(expectedUserId,columns='state,updated_at'){
  assertAccount(expectedUserId);
  let response;
  try{response=await bounded(cloudClient.from('volley_state').select(columns).eq('user_id',expectedUserId).maybeSingle(),READ_TIMEOUT_MS);assertAccount(expectedUserId);
    if(!response||!Object.prototype.hasOwnProperty.call(response,'error')||!Object.prototype.hasOwnProperty.call(response,'data')){
      const malformed=new Error('Respuesta remota incompleta; se cancela la lectura para proteger el estado local.');
      malformed.code='VC2012_READ_INVALID';throw malformed;
    }
    if(response.error)throw response.error;
  }catch(err){switchBaseline=null;lastReadSucceeded=false;lastReadErrorAt=Date.now();throw err;}
  return noteRead(response?.data||null,expectedUserId,columns);
}
// V21.50: solo lo que ha cambiado desde la versión común. Sin esa opción, null.
async function readChanges(expectedUserId,base){
  let data=null;
  try{data=await window.VC_CLOUD_CHANGES?.pull({client:cloudClient,base,limit:x=>bounded(x,READ_TIMEOUT_MS)});assertAccount(expectedUserId);}
  catch(err){switchBaseline=null;lastReadSucceeded=false;lastReadErrorAt=Date.now();throw err;}
  return data?noteRead(data,expectedUserId):null;
}
function noteRead(data,expectedUserId,columns=''){
  reads++;persistCounters();lastReadAt=Date.now();
  lastObservedRemoteStamp=String(data?.updated_at||'');
  lastObservedAccountId=String(expectedUserId);lastReadSucceeded=columns==='updated_at'?!!data:!!data?.state;
  if(switchBaseline&&(switchBaseline.account!==lastObservedAccountId||switchBaseline.stamp!==lastObservedRemoteStamp||!lastReadSucceeded))switchBaseline=null;
  try{localStorage.setItem('v962_last_read_at',String(lastReadAt))}catch(_){}
  return data;
 }
function nextStamp(previous){const prev=Date.parse(previous||'')||0;return new Date(Math.max(Date.now(),prev+1)).toISOString()}
async function writeRemote(state,remote,expectedUserId,base=null){
  assertAccount(expectedUserId);
  const updatedAt=nextStamp(remote?.updated_at),payload={state,updated_at:updatedAt};
  let response;
  const partial=base&&remote?.updated_at===base.stamp?await window.VC_CLOUD_CHANGES?.push({client:cloudClient,base,state,stamp:updatedAt,limit:x=>bounded(x,WRITE_TIMEOUT_MS)}):null;
  if(partial){
    response={data:partial.conflict?null:{updated_at:partial.stamp}};
  }else if(remote?.updated_at){
    /* PostgreSQL performs the condition and UPDATE atomically. If another device
       wrote after our SELECT, the row does not match and we must merge/retry. */
    response=await bounded(cloudClient.from('volley_state').update(payload).eq('user_id',expectedUserId).eq('updated_at',remote.updated_at).select('updated_at').maybeSingle(),WRITE_TIMEOUT_MS);
  }else if(remote){
    /* Legacy rows without a timestamp need their own conditional update. */
    response=await cloudClient.from('volley_state').update(payload).eq('user_id',expectedUserId).is('updated_at',null).select('updated_at').maybeSingle();
  }else{
    response=await cloudClient.from('volley_state').insert({user_id:expectedUserId,...payload}).select('updated_at').maybeSingle();
  }
  assertAccount(expectedUserId);
  writes++;persistCounters();
  if(response?.error){
    if(!remote&&String(response.error.code)==='23505')return {conflict:true};
    throw response.error;
  }
  if(!response?.data?.updated_at)return {conflict:true};
  const confirmed=String(response.data.updated_at);
  lastWriteAt=Date.now();lastRemoteStamp=confirmed;lastConfirmedWriteStamp=confirmed;lastConfirmedWriteAccountId=String(expectedUserId);lastLocalVersionAccountId=String(expectedUserId);
  try{localStorage.setItem('volleyCloudLastSync',confirmed);localStorage.setItem('v962_last_write_at',String(lastWriteAt));localStorage.setItem(REMOTE_STAMP_KEY,confirmed)}catch(_){}
  return {conflict:false,stamp:confirmed};
}
/* V21.27 · Recibir una versión de la nube. Los cambios de este dispositivo se
   combinan con los del otro respecto a la última versión común; si ambos han
   cambiado el mismo dato se guardan las dos versiones antes de continuar. */
// Con el espacio local lleno se sigue recibiendo: la nube y el diario guardan los datos.
function withoutSpace(fn){const space=window.VC_LOCAL_SPACE;return space?.tolerate?space.tolerate(fn):fn();}
/* V21.27.2 · Si la sesión anterior no pudo guardar en el dispositivo, lo último
   que se editó solo está en el diario. Se recupera antes de hablar con la nube. */
let draftCheckedFor='';
async function recoverDraft(merger,journal,account){
  if(draftCheckedFor===account)return;
  const entries=typeof journal.takePrevious==='function'?await journal.takePrevious(account):[];assertAccount(account);
  const base=await merger.base.load(account);assertAccount(account);
  draftCheckedFor=account;
  // V21.56: tras un apagón el disco puede ser anterior a la última versión común.
  const newer=merger.base.takeNewer?.(account)||null;
  const raw=entries.length||newer?window.VC_V179_SYNC_SAFETY?.takeBootState?.():null;
  const saved=raw?window.vc1531ReadState(raw):null,savedAt=newer?newer.at:Date.parse(saved?.bibliotecaUpdatedAt||''),teams=s=>({equiposData:s?.equiposData});
  if(!savedAt)return;
  const drafts=entries.filter(x=>x.createdAt>savedAt).map(x=>JSON.parse(x.stateJson)).filter(x=>!merger.sameContent(teams(x),teams(newer?newer.state:saved)));
  if(!drafts.length&&!newer)return;
  // Antes de tocar nada quedan en «Copias protegidas»: lo editado sigue siendo recuperable.
  const before=localState();
  for(const draft of drafts)await window.VC_V179_SYNC_SAFETY.backupConflict({localState:draft,remoteState:before});
  assertAccount(account);
  const wasReceiving=window.VC_SYNC_RECEIVING_CLOUD===true;
  window.VC_SYNC_RECEIVING_CLOUD=true;
  try{
    const now=localState(),start=newer?merger.mergeStates(saved&&{local:saved,remote:saved},now,newer.state).state:now;
    const state=drafts.reduce((current,draft)=>merger.mergeStates(base,draft,current).state,start);
    withoutSpace(()=>window.aplicarEstadoCloud(state));
  }finally{window.VC_SYNC_RECEIVING_CLOUD=wasReceiving;}
  if(!dirty)dirtySince=Date.now();setDirty(true);
}
async function receiveRemote(merger,base,remote,account,reason){
  if(typeof window.aplicarEstadoCloud!=='function'){
    const missing=new Error('No está disponible el aplicador de estado remoto. No se ha confirmado la recepción.');missing.code='VC2012_APPLY_MISSING';throw missing;
  }
  const stamp=String(remote.updated_at||'');
  let incoming,combined;
  for(let attempt=0;;attempt++){
    const revision=localRevision,local=localState();
    const risk=window.VC_V191_RELIABILITY?.assessRemote?.(local,remote.state)||{losses:[]};
    window.VC_V191_RELIABILITY?.noteRemoteRisk?.(risk);
    combined=dirty||!base||risk.losses.length>0||!merger.sameContent(local,base.local);
    const result=combined?merger.mergeStates(base,local,remote.state):{state:merger.keepDeviceView(JSON.parse(JSON.stringify(remote.state)),local),clashes:[]};
    incoming=result.state;
    if(!result.clashes.length||attempt>2)break;
    await window.VC_V179_SYNC_SAFETY.backupConflict({localState:local,remoteState:remote.state,remoteStamp:stamp});
    assertAccount(account);
    // Entre la copia y la aplicación no hay esperas: ninguna edición puede perderse.
    if(localRevision===revision){autoMergedClashes+=result.clashes.length;lastAutoMergeAt=Date.now();break;}
  }
  // El aplicador puede normalizar el objeto recibido: se conserva lo combinado.
  const merged=combined?JSON.parse(JSON.stringify(incoming)):null;
  const wasReceiving=window.VC_SYNC_RECEIVING_CLOUD===true;
  let stored=false;
  window.VC_SYNC_RECEIVING_CLOUD=true;
  try{
    withoutSpace(()=>window.aplicarEstadoCloud(incoming));
    // Guardar ya: si iOS cierra la app, no debe quedar un estado antiguo marcado como al día.
    try{window.guardarEquipoEnMemoria?.();window.guardarEstadoLocalSinCloud?.();stored=true;}catch(err){console.warn('V21.27 guardado local tras recibir',err);}
  }catch(cause){const applyError=new Error('Falló la aplicación del estado remoto; se conserva la versión local. Motivo: '+String(cause?.message||cause).slice(0,160));applyError.code='VC2012_APPLY_FAILED';throw applyError;}
  finally{window.VC_SYNC_RECEIVING_CLOUD=wasReceiving;}
  lastRemoteStamp=stamp;lastAppliedRemoteStamp=stamp;lastAppliedAccountId=account;lastLocalVersionAccountId=account;
  try{if(stored)localStorage.setItem(REMOTE_STAMP_KEY,stamp)}catch(_){}
  const after=localState();
  merger.base.set(account,stamp,remote.state,merged?merger.commonLocal(merged,after,remote.state):after);
  if(combined&&!merger.sameContent(after,remote.state)){if(!dirty)dirtySince=Date.now();setDirty(true);}
  try{window.VC2033_LIVE_SYNC?.remoteApplied?.({stamp,reason})}catch(err){console.warn('V20.3.3 view update',err)}
}
async function automaticCycle({merger,journal,account,reason,manual,allowWrite,pullOnly,announcedStamp}){
  let remoteApplied=false;
  // Aviso de otro dispositivo (o eco de nuestra propia subida) con su versión exacta.
  const announced=Date.parse(announcedStamp||'')||0;
  for(let attempt=0;attempt<MAX_CONFLICT_RETRIES;attempt++){
    let base=await merger.base.load(account);
    assertAccount(account);
    if(announced&&base&&!dirty&&announced<=Date.parse(base.stamp))return {remoteApplied,confirmed:false};
    let remote=null,exists=!!base;
    const direct=attempt===0&&dirty&&base&&allowWrite&&!pullOnly&&!manual;
    if(!direct){
      // Con una versión común basta con preguntar si la nube ha cambiado.
      const light=base&&!announced&&attempt===0?await readRemote(account,'updated_at'):null;
      if(!light||String(light.updated_at||'')!==base.stamp)remote=base&&await readChanges(account,base)||await readRemote(account);
      exists=!!(light||remote?.state);
      if(remote?.state&&(!base||String(remote.updated_at||'')!==base.stamp)){
        await receiveRemote(merger,base,remote,account,reason);
        base=merger.base.get(account);remoteApplied=true;
      }
    }
    if(!allowWrite||pullOnly||(!dirty&&exists)){
      if(!dirty&&remoteApplied)rememberSwitchBaseline(remote.state,account,String(remote.updated_at||''));
      skippedWrites++;return {remoteApplied,confirmed:false};
    }
    const revision=localRevision,state=localState();
    if(!state){const missing=new Error('No hay estado local para crear una copia durable; subida cancelada.');missing.code='VC2011_JOURNAL';throw missing;}
    if(exists&&base&&merger.sameContent(state,base.remote)){
      setDirty(false);await journal.settle(account);
      skippedWrites++;return {remoteApplied,confirmed:false};
    }
    const staged=await journal.prepare({accountId:account,revision,state});
    assertAccount(account);
    const result=await writeRemote(state,exists?{updated_at:base?.stamp||null}:null,account,base);
    assertAccount(account);
    if(result.conflict){conflictCount++;lastWriteConflict=Date.now();continue;}
    merger.base.set(account,result.stamp,state,state);
    await journal.acknowledge({accountId:account,id:staged.id,settled:localRevision===revision});
    assertAccount(account);
    lastConfirmedRevision=revision;
    try{window.VC_DEVICE_SYNC?.notifyWorkspaceChanged?.({stamp:result.stamp,revision,reason});}catch(_){}
    if(localRevision===revision){setDirty(false);rememberSwitchBaseline(state,account,result.stamp)}
    return {remoteApplied,confirmed:true};
  }
  throw Error('Cambios simultáneos: no se ha confirmado esta subida. Se volverá a intentar.');
}
function renderVisible(){const id=document.querySelector('.view.active')?.id||'';try{if(id==='dashboard')renderDashboard?.();else if(id==='entrenamiento'){renderizarSesion?.();cargarMeta?.()}else if(id==='ejercicios')filtrarEjercicios?.();else if(id==='planificacion')renderPlanificacion?.();else if(id==='historial')renderHistorial?.();else if(id==='estadisticas')renderStats?.();else if(id==='competicion'){renderCompetition?.();renderDashboardCompetition?.()}else if(id==='jugadores'){renderPlayers?.();renderDashboardPlayers?.()}else if(id==='scout-workspace-v900'){window.v900RenderFast?.();window.VC_V121?.render?.();window.VC_V123?.render?.();window.v119RefreshPro?.()}else if(id==='scout-match-mode'){window.v800Render?.()}else if(id==='scout-analysis'){window.scoutRenderAnalysis?.()}else if(id==='scout-season'){window.VC_V151?.render?.()}}catch(err){console.warn('V15.3.3 render',err)}}
async function sync({reason='auto',manual=false,allowWrite=true,pullOnly=false,bypassBackoff=false,announcedStamp=''}={}){
  if(syncPromise){
    // An explicit conflict resolution must never borrow the result of an
    // unrelated background PULL. Wait for that transaction, then begin a new
    // write-capable CAS transaction using the saved manual decision.
    if(explicitSync(reason)&&allowWrite&&!pullOnly){
      const inFlight=syncPromise;
      try{await inFlight;}catch(_){}
      if(syncPromise)return false; // A new operation took the slot; retry safely.
      return sync({reason,manual,allowWrite,pullOnly,bypassBackoff:true});
    }
    // La nube ha cambiado mientras había otra operación en marcha: volver a mirar al terminar.
    if(pullOnly&&announcedStamp)pullAgain=announcedStamp;
    return syncPromise;
  }
  if(!connected()){if(manual)alert('La nube no está conectada. Los datos siguen guardados en este dispositivo.');return false}
  if(navigator.onLine===false){setStatus('Sin Internet · datos locales conservados','offline');emitSyncState();return false;}
  // Automatic attempts cannot hammer the API or override conflicts needing review.
  if(!manual&&!bypassBackoff&&!explicitSync(reason)&&(held()||retryAt>Date.now())){
    if(dirty&&!held())scheduleDirty('retry-wait');
    emitSyncState();return false;
  }
  clearTimeout(dirtyTimer);dirtyTimer=null;
  emitSyncState();
  syncPromise=(async()=>{
    const expectedUserId=String(cloudUser?.id||'');
    if(manual)setStatus('Sincronizando…','syncing');
    let requiresReview=false;
    try{
      const journal=window.VC_SYNC_2011_JOURNAL;
      if(!journal||typeof journal.prepare!=='function'||typeof journal.acknowledge!=='function'||typeof journal.guardCleanPull!=='function'){
        const unavailable=new Error('No se ha cargado el diario durable V20.1.1. Se bloquea el acceso a la nube para proteger las ediciones.');unavailable.code='VC2011_JOURNAL';throw unavailable;
      }
      // A crash after a cloud ACK but before clearing the old marker must NOT
      // trigger a clean pull that can erase a locally stored checkpoint.
      const merger=window.VC_SYNC_MERGE;
      try{await journal.guardCleanPull(expectedUserId,dirty);}
      catch(err){
        // Una copia sin indicador de edición no es un conflicto: se comprueba contra
        // la nube como un cambio pendiente más, sin detener la sincronización.
        if(!merger||err?.code!=='VC2011_ORPHAN')throw err;
        dirtySince=Date.now();setDirty(true);
      }
      let remoteApplied=false,mustWrite=false,wasConflict=false,confirmed=false;
      try{await window.VC_MATCH_RECOVERY?.done;}catch(err){console.warn('V21.56 diario del partido',err);}
      assertAccount(expectedUserId);
      if(merger)try{await recoverDraft(merger,journal,expectedUserId);}catch(err){assertAccount(expectedUserId);console.warn('V21.27.2 borradores del diario',err);}
      if(merger)({remoteApplied,confirmed}=await automaticCycle({merger,journal,account:expectedUserId,reason,manual,allowWrite,pullOnly,announcedStamp}));
      else for(let attempt=0;attempt<MAX_CONFLICT_RETRIES;attempt++){
        let conflictPlan=null;
        assertAccount(expectedUserId);
        const remote=await readRemote(expectedUserId),stamp=String(remote?.updated_at||'');
        if(remote?.state&&(manual||resolvingConflict(reason)||stamp!==lastRemoteStamp||wasConflict)){
          /* Existing merger retains matches and training records; the writer
             checks the exact row version to avoid stale full-state overwrites. */
          // V17.9: no mezclar un estado remoto distinto con cambios locales
          // pendientes sin confirmar antes una copia recuperable en IndexedDB.
          // Si falla la copia, se cancela esta sincronización (fail-closed).
          const protectedRevision=localRevision;
          const localBefore=localState();
          const reliability=window.VC_V191_RELIABILITY;
          // La auditoría compara IDs de planes, entrenamientos, jugadores y scoutings.
          // Un borrado masivo remoto sin una edición local pendiente queda en pausa
          // para revisión: no se debe reemplazar en silencio el historial del equipo.
          const risk=reliability?.assessRemote?.(localBefore,remote.state)||{losses:[],catastrophic:false,requiresSnapshot:false};
          reliability?.noteRemoteRisk?.(risk);
          if(dirty||risk.requiresSnapshot){
            const safety=window.VC_V179_SYNC_SAFETY;
            if(typeof safety?.beforeRemoteApply!=='function')throw Error('Protección V17.9 no cargada. Sin aplicar cambios remotos.');
            // No llenar el historial IndexedDB con la misma copia en cada
            // sondeo pasivo si un cambio remoto peligroso queda bloqueado.
            if(expectedUserId!==lastProtectedAccountId||stamp!==lastProtectedRemoteStamp||protectedRevision!==lastProtectedLocalRevision){
              await safety.beforeRemoteApply({localState:localBefore,remoteStamp:stamp,localRevision:protectedRevision});
              assertAccount(expectedUserId);
              lastProtectedRemoteStamp=stamp;lastProtectedLocalRevision=protectedRevision;lastProtectedAccountId=expectedUserId;
            }
            if(localRevision!==protectedRevision)throw Error('Hay cambios locales nuevos durante la copia. Se reintentará sin aplicar el estado remoto.');
          }
          if(!dirty&&risk.catastrophic&&!window.VC_V1917_UNIVERSAL?.authorizedMassDelete?.(localBefore,remote.state,risk)){
            throw Error('V19.1: La nube no contiene varios registros locales de entrenamientos o scoutings. Descarga una copia JSON y revisa el diagnóstico en Gestión antes de aceptar cambios externos. No se han aplicado.');
          }
          // V19.1.5: comprobación de ediciones concurrentes por registro.
          // Sin una base común, dos versiones distintas del mismo ID requieren
          // elección explícita: ninguna marca temporal decide silenciosamente.
          const conflictGuard=window.VC_V1915_RELIABILITY;
          if(dirty&&(typeof conflictGuard?.prepare!=='function'||typeof conflictGuard?.mergeGuarded!=='function'))
            throw Error('V19.1.5: módulo de conflictos no disponible. Sin sincronizar cambios locales para evitar sobrescrituras.');
          conflictPlan=dirty&&conflictGuard.prepare(localBefore,remote.state,stamp);
          const deleteConflicts=dirty?(conflictPlan?.deletionConflicts||[]):[];
          if(deleteConflicts.length){
            const example=deleteConflicts[0];
            const blocked=new Error(`V19.3.11.2: ${deleteConflicts.length} conflicto(s) entre edición y eliminación (${example.team}/${example.type}). Abre Conexión nube para comparar las versiones y resolver con copias de seguridad.`);
            blocked.code='VC1917_DELETE_CONFLICT';throw blocked;
          }
          if(conflictPlan?.conflicts?.length){
            const blocked=new Error('V19.1.5: '+conflictPlan.conflicts.length+' registros tienen cambios incompatibles. Revisa Conflictos y restauración JSON en Gestión.');
            blocked.code='VC1915_CONFLICT';throw blocked;
          }
          // Nunca reemplazar cambios locales pendientes por una versión remota antigua.
          const incoming=dirty&&conflictPlan&&conflictGuard?.mergeGuarded
            ?conflictGuard.mergeGuarded(localBefore,remote.state,conflictPlan)
            :dirty&&reliability?.mergePending?reliability.mergePending(localBefore,remote.state):remote.state;
          // Validate the prepared payload BEFORE touching the device. A
          // regression in another merger must never destroy the selected
          // version locally and only then discover the mismatch.
          for(const operation of conflictPlan?.operations||[]){
            if(!operation.manualDecision)continue;
            const chosen=findSyncedRecord(incoming,operation.team,operation.type,operation.id);
            const hash=window.VC_V1915_RELIABILITY?.pure?.semanticDigest;
            if(!chosen||typeof hash!=='function'||hash(chosen)!==operation.manualDecision.expectedSemantic){
              const integrity=new Error('La versión elegida de '+operation.team+'/'+operation.type+' (ID '+operation.id+') no coincide con el lote preparado. No se ha modificado este dispositivo ni se ha subido nada.');
              integrity.code='VC1915_INTEGRITY';throw integrity;
            }
          }
          // Never claim delivery when the actual state-application bridge is missing.
          if(typeof window.aplicarEstadoCloud!=='function'){
            const missing=new Error('No está disponible el aplicador de estado remoto. No se ha confirmado la recepción.');
            missing.code='VC2012_APPLY_MISSING';throw missing;
          }
          assertAccount(expectedUserId);
          const wasReceiving=window.VC_SYNC_RECEIVING_CLOUD===true;
          window.VC_SYNC_RECEIVING_CLOUD=true;
          try{window.aplicarEstadoCloud(incoming);}
          catch(cause){const applyError=new Error('Falló la aplicación del estado remoto; se conserva la versión local.');applyError.code='VC2012_APPLY_FAILED';throw applyError;}
          finally{window.VC_SYNC_RECEIVING_CLOUD=wasReceiving;}
          remoteApplied=true;lastRemoteStamp=stamp;lastAppliedRemoteStamp=stamp;lastAppliedAccountId=expectedUserId;lastLocalVersionAccountId=expectedUserId;
          try{if(stamp)localStorage.setItem(REMOTE_STAMP_KEY,stamp)}catch(_){}
          // Notify the universal view bus only after a successful, authenticated
          // CAS read and state application. Never broadcast tentative data.
          try{window.VC2033_LIVE_SYNC?.remoteApplied?.({stamp,reason})}catch(err){console.warn('V20.3.3 view update',err)}
        }
        mustWrite=allowWrite&&!pullOnly&&(dirty||!remote?.state||wasConflict);
        if(!mustWrite){
          if(!dirty)rememberSwitchBaseline(remote?.state,expectedUserId,stamp);
          skippedWrites++;break;
        }
        const snapshotRevision=localRevision;
        const state=localState();
        if(!state){const missing=new Error('No hay estado local para crear una copia durable; subida cancelada.');missing.code='VC2011_JOURNAL';throw missing;}
        // Never upload a record that was silently altered by the receiving
        // normalizer after an explicit human choice. Keep both backups and
        // require a review instead of overwriting the selected cloud copy.
        for(const operation of conflictPlan?.operations||[]){
          if(!operation.manualDecision)continue;
          const actual=findSyncedRecord(state,operation.team,operation.type,operation.id);
          const hash=window.VC_V1915_RELIABILITY?.pure?.semanticDigest;
          if(!actual||typeof hash!=='function'||hash(actual)!==operation.manualDecision.expectedSemantic){
            const integrity=new Error('La versión elegida de '+operation.team+'/'+operation.type+' (ID '+operation.id+') cambió al aplicarse localmente. Se ha bloqueado la subida para conservar ambas copias. Revisa los campos de ese registro antes de continuar.');
            integrity.code='VC1915_INTEGRITY';throw integrity;
          }
        }
        assertAccount(expectedUserId);
        // This IndexedDB transaction must complete BEFORE any CAS write.
        // If storage is unavailable, fail closed and keep the local dirty flag.
        const staged=await journal.prepare({accountId:expectedUserId,revision:snapshotRevision,state});
        assertAccount(expectedUserId);
        const result=await writeRemote(state,remote,expectedUserId);
        assertAccount(expectedUserId);
        if(result.conflict){
          conflictCount++;lastWriteConflict=Date.now();wasConflict=true;
          if(!dirty)dirtySince=Date.now();setDirty(true);
          continue;
        }
        // The cloud already acknowledged its CAS timestamp. Remove only
        // the staged batch (and strictly older local snapshots) after the
        // local confirmation transaction has committed.
        await journal.acknowledge({accountId:expectedUserId,id:staged.id});
        assertAccount(expectedUserId);
        confirmed=true;lastConfirmedRevision=snapshotRevision;
        try{window.VC_DEVICE_SYNC?.notifyWorkspaceChanged?.({stamp:result.stamp,revision:snapshotRevision,reason});}catch(_){}
        /* A user can edit while the HTTP request is in flight. Never clear
           the dirty flag unless the exact revision sent was acknowledged. */
        if(localRevision===snapshotRevision){setDirty(false);rememberSwitchBaseline(state,expectedUserId,result.stamp)}
        else{if(!dirty)dirtySince=Date.now();setDirty(true)}
        break;
      }
      if(mustWrite&&!confirmed){if(!dirty)dirtySince=Date.now();setDirty(true);throw Error('Cambios simultáneos: no se ha confirmado esta subida. Se volverá a intentar.')}
      // La versión base se almacena solo después de aplicar un pull limpio
      // o confirmar una subida CAS y quedar sin ediciones pendientes.
      if(merger)window.VC_V1915_RELIABILITY?.retireManualReview?.();
      else if(!dirty&&(remoteApplied||confirmed)){
        try{window.VC_V1915_RELIABILITY?.captureBaseline?.(localState());}
        catch(manifestError){console.warn('V19.1.5: no se ha guardado el manifiesto de versiones; próxima edición concurrente necesitará revisión.',manifestError)}
      }
      persistCounters();failureCount=0;lastSyncError='';resetRetry();emitSyncState();if(!merger||remoteApplied)renderVisible();
      const status=document.getElementById('v956-scout-sync-status'),scoutCount=window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()?.length||0;
      if(status)status.textContent=`${scoutCount} scouting${scoutCount===1?'':'s'} · ${dirty?'cambios pendientes':'sincronizados ✓'}`;
      setStatus(dirty?'Nube pendiente · cambios locales protegidos':(confirmed?'Nube sincronizada':remoteApplied?'Cambios recibidos ✓':'Nube al día'),dirty?'syncing':'online');
      const indicator=document.getElementById('save-indicator');
      if(indicator)indicator.textContent=dirty?'◷ Guardado local · nube pendiente':confirmed?'✓ Confirmado por la nube':'✓ Guardado · nube al día';
      if(manual)alert(dirty?'Se han recibido cambios, pero quedan modificaciones por subir.':confirmed?'Datos fusionados y confirmados por la nube.':remoteApplied?'Cambios recibidos de la nube.':'Nube comprobada. No había cambios pendientes.');
      return remoteApplied||confirmed;
    }catch(err){
      switchBaseline=null;
      failureCount++;consecutiveFailures++;lastFailureAt=Date.now();
      lastSyncError=String(err?.message||err||'Error de sincronización');lastErrorCode=String(err?.code||err?.status||'').slice(0,32);
      const policy=errorPolicy(err);
      requiresReview=policy.manualRequired===true;
      if(requiresReview){blockedReason=lastSyncError;blockedCategory=policy.category;retryAt=selfHealing()?Date.now()+(blockedCategory==='permission'||/^VC2011_/.test(lastErrorCode)?SELF_HEAL_MS:PROTECTION_RETRY_MS):0;}
      else{blockedReason='';blockedCategory='';retryAt=Date.now()+policy.delayMs;}
      console.warn('V20.1 cloud sync',reason,err);
      if(manual){setStatus('Error de sincronización','error');alert(`${lastSyncError}\n\nLos datos locales siguen protegidos.`)}
      else setStatus(requiresReview?blockedStatus():'Nube pendiente · reintento protegido','error');
      emitSyncState();return false;
    }finally{
      syncPromise=null;
      if(dirty&&connected()&&!held())scheduleDirty('revision-pending');
      // El aviso se conserva hasta que no quede nada por enviar; si ya se recibió, no cuesta nada.
      const again=dirty?'':pullAgain;
      if(again){pullAgain='';if(connected())setTimeout(()=>void sync({reason:'missed-signal',allowWrite:false,pullOnly:true,announcedStamp:again}),0);}
      emitSyncState();
    }
  })();return syncPromise;
}
async function forceSync(reason='manual'){return sync({reason,manual:reason==='manual'||reason==='button',allowWrite:true,bypassBackoff:true})}
function findSyncedRecord(state,team,type,id){
 const entries=state?.equiposData?.[team]?.[type];
 return Array.isArray(entries)?entries.find(row=>String(row?.id)===String(id)):undefined;
}
async function readOnlyRemoteSnapshot(){
 if(!connected())throw Error('La cuenta de nube no está autenticada.');
 if(syncPromise){try{await syncPromise;}catch(_){}}
 const remote=await readRemote(String(cloudUser.id));
 if(!remote?.state?.equiposData)throw Error('La nube no ha devuelto un estado completo para la copia.');
 return {state:remote.state,stamp:String(remote.updated_at||'')};
}
async function verifyRecord({team,type,id,expectedSemantic}={}){
 if(!connected())throw Error('No hay sesión de nube autenticada para verificar esta resolución.');
 if(!team||!type||id===undefined||!expectedSemantic)throw Error('Falta la identidad del registro elegido.');
 const hash=window.VC_V1915_RELIABILITY?.pure?.semanticDigest;
 if(typeof hash!=='function')throw Error('No está disponible la verificación semántica de registros.');
 // Verification is an authenticated read-back, never a timestamp assumption.
 if(syncPromise){try{await syncPromise;}catch(_){}}
 const account=String(cloudUser.id),remote=await readRemote(account);
 const localRecord=findSyncedRecord(localState(),team,type,id);
 const remoteRecord=findSyncedRecord(remote?.state,team,type,id);
 const localMatches=!!localRecord&&hash(localRecord)===expectedSemantic;
 const remoteMatches=!!remoteRecord&&hash(remoteRecord)===expectedSemantic;
 return {confirmed:localMatches&&remoteMatches&&!dirty&&!lastSyncError,
   localMatches,remoteMatches,dirty:!!dirty,remoteStamp:String(remote?.updated_at||''),
   lastSyncError:lastSyncError||null};
}
async function compareCurrentRecord({team,type,id}={}){
 if(!connected())throw Error('Conecta la misma cuenta para comparar los registros.');
 if(!team||!type||id===undefined)throw Error('Falta identificar el registro a comparar.');
 const reliability=window.VC_V1915_RELIABILITY?.pure;
 if(typeof reliability?.semanticDigest!=='function')throw Error('El comparador seguro de registros no está disponible.');
 if(syncPromise){try{await syncPromise;}catch(_){}}
 const cloud=await readRemote(String(cloudUser.id));
 const lhs=findSyncedRecord(localState(),team,type,id);
 const rhs=findSyncedRecord(cloud?.state,team,type,id);
 const same=!!lhs&&!!rhs&&reliability.semanticDigest(lhs)===reliability.semanticDigest(rhs);
 const normalize=window.VC_TRAINING_SYNC_NORMALIZE_RECORD;
 const equivalentAfterNormalization=!!lhs&&!!rhs&&['planificacion','historial'].includes(type)&&
   typeof normalize==='function'&&
   reliability.semanticDigest(normalize(lhs,type))===reliability.semanticDigest(normalize(rhs,type));
 const selected=rhs||lhs||{};
 return {identical:same,equivalentAfterNormalization,localPresent:!!lhs,remotePresent:!!rhs,
   changedFields:typeof reliability.conflictFields==='function'?reliability.conflictFields(lhs,rhs):[],
   dirty:!!dirty,lastSyncError:lastSyncError||null,
   summary:{ejercicios:Array.isArray(selected.ejercicios)?selected.ejercicios.length:null,
     jugadores:Array.isArray(selected.playerIds)?selected.playerIds.length:
       (Number.isFinite(Number(selected.jugadores))?Number(selected.jugadores):null),
     duracion:Number.isFinite(Number(selected.duracion))?Number(selected.duracion):null}};
}
function visibilitySync(){if(!connected())return;
  // Al bloquear el móvil o cambiar de app, enviar ya lo pendiente.
  if(document.visibilityState!=='visible'){if(dirty&&window.VC_SYNC_MERGE)void sync({reason:'leaving',allowWrite:true});return}
  if(dirty)void sync({reason:'visible-dirty',allowWrite:true});else if(Date.now()-lastReadAt>=(window.VC_SYNC_MERGE?500:VISIBLE_MIN_GAP_MS))void sync({reason:'visible',allowWrite:false,pullOnly:true})}
function onOnline(){if(!connected())return;if(!blockedReason)retryAt=0;if(dirty)void sync({reason:'online',allowWrite:true,bypassBackoff:!blockedReason});else void sync({reason:'online-pull',allowWrite:false,pullOnly:true,bypassBackoff:!blockedReason});emitSyncState()}
const efficientSchedule=function(){return markDirty('autosave')};window.programarSubidaCloud=efficientSchedule;try{programarSubidaCloud=efficientSchedule}catch(_){}
const efficientUpload=function(manual=false){if(manual){markDirty('manual-upload');return sync({reason:'manual-upload',manual:true,allowWrite:true})}markDirty('legacy-upload');return Promise.resolve(true)};window.subirNube=efficientUpload;try{subirNube=efficientUpload}catch(_){}
const efficientDownload=function(manual=false){return sync({reason:'manual-download',manual:!!manual,allowWrite:false,pullOnly:true})};window.bajarNube=efficientDownload;try{bajarNube=efficientDownload}catch(_){}
const accountState=typeof actualizarEstadoCloud==='function'?actualizarEstadoCloud:null;
if(accountState)try{actualizarEstadoCloud=async function(){const out=await accountState.apply(this,arguments);restoreStatus();return out}}catch(_){}
window.v962ForceSync=forceSync;window.v962CloudOnline=onOnline;window.v953SyncNow=()=>sync({reason:'manual',manual:true,allowWrite:true});window.v956SyncScoutingsNow=()=>sync({reason:'manual-scout',manual:true,allowWrite:true});window.v957SyncScoutingsNow=window.v956SyncScoutingsNow;
setInterval(()=>{if(document.visibilityState==='visible'&&connected()){if(dirty)void sync({reason:'passive-dirty',allowWrite:true});else if(Date.now()-lastReadAt>=PASSIVE_INTERVAL_MS)void sync({reason:'passive',allowWrite:false,pullOnly:true})}},PASSIVE_INTERVAL_MS);
// Respaldo mientras el canal en vivo no está disponible.
setInterval(()=>{if(window.VC_SYNC_MERGE&&!dirty&&document.visibilityState==='visible'&&connected()&&Date.now()-lastReadAt>=NO_REALTIME_INTERVAL_MS&&window.VC_DEVICE_SYNC?.diagnostics?.().realtimeState!=='SUBSCRIBED')void sync({reason:'no-realtime',allowWrite:false,pullOnly:true})},NO_REALTIME_INTERVAL_MS);
document.addEventListener('visibilitychange',visibilitySync);
setTimeout(()=>{if(connected()){if(dirty)void sync({reason:'startup-dirty',allowWrite:true});else void sync({reason:'startup',allowWrite:false,pullOnly:true})}},1200);
function deviceEvidence(){
 const account=connected()?String(cloudUser.id):'';
 const observed=account&&lastObservedAccountId===account?lastObservedRemoteStamp:'';
 const applied=account&&lastAppliedAccountId===account?lastAppliedRemoteStamp:'';
 const written=account&&lastConfirmedWriteAccountId===account?lastConfirmedWriteStamp:'';
 return {lastObservedRemoteStamp:observed,lastAppliedRemoteStamp:applied,
  lastAppliedAccountId:applied?account:'',lastConfirmedWriteStamp:written,
  validationReady:!!(account&&lastLocalVersionAccountId===account&&navigator.onLine!==false&&!dirty&&!syncPromise&&!blockedReason&&!lastSyncError&&lastReadSucceeded&&observed&&observed===lastRemoteStamp&&(observed===applied||observed===written))};
}
window.VC_V962_CLOUD_EFFICIENT={version:VERSION,markDirty,skipUnchangedTeamSwitch,sync,forceSync,verifyRecord,compareCurrentRecord,readOnlyRemoteSnapshot,getAccountId:()=>connected()?String(cloudUser.id):'',diagnostics:()=>({version:VERSION,connected:connected(),dirty,dirtySince:dirtySince||null,localRevision,lastConfirmedRevision,...deviceEvidence(),lastReadErrorAt:lastReadErrorAt||null,conflictCount,lastWriteConflict,syncing:!!syncPromise,lastReadAt:lastReadAt||null,lastWriteAt:lastWriteAt||null,readsThisSession:reads,writesThisSession:writes,skippedWritesThisSession:skippedWrites,unchangedTeamSwitches,autoMergedClashes,lastAutoMergeAt:lastAutoMergeAt||null,passiveIntervalSeconds:PASSIVE_INTERVAL_MS/1000,scoutingQuietSeconds:QUIET_SCOUT_MS/1000,scoutingMaxBatchSeconds:MAX_DIRTY_SCOUT_MS/1000,failureCount,lastSyncError:lastSyncError||null,pendingAccountMismatch:!!(dirty&&dirtyAccount&&connected()&&dirtyAccount!==String(cloudUser.id)),retryAt:retryAt||null,consecutiveFailures,blockedReason,blockedCategory,lastErrorCode,lastFailureAt:lastFailureAt||null,protectionAvailable:!!window.VC_V179_SYNC_SAFETY?.beforeRemoteApply,durableJournalLoaded:!!window.VC_SYNC_2011_JOURNAL,fastRealtime:false,confirmedRealtime:true,compareAndSet:true})};
})();
