/* V20.7.22 · Eight identical, ordered classic sync/read-only scripts.
 * Original sources remain on disk for rollback; native CAS remains unchanged. */
/* VC20722_SOURCE_BEGIN:218-vc2030-confirmed-realtime.js */
/* Volley Coach V20.3.0 — confirmed Realtime protocol.
 * This module contains protocol rules only: no data writes, no blind merges,
 * no database migration. Durable CAS in v962 remains the only cloud writer.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC2030_SYNC_PROTOCOL=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='20.3.0',MAX_RECEIPTS=40;
 const str=v=>String(v??'').trim();
 const stampMs=stamp=>{
  const value=str(stamp);
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value))return NaN;
  const parsed=Date.parse(value);
  return Number.isFinite(parsed)?parsed:NaN;
 };
 function createCommit({deviceId,userId,stamp,revision=0,reason='',commitId='',createdAt=Date.now()}={}){
  if(!str(deviceId)||!str(userId)||!Number.isFinite(stampMs(stamp)))return null;
  if(!/^[a-zA-Z0-9_-]{8,128}$/.test(str(commitId)))return null;
  return {version:VERSION,deviceId:str(deviceId),userId:str(userId),stamp:str(stamp),
   revision:Math.max(0,Math.trunc(Number(revision)||0)),reason:str(reason).slice(0,50),
   commitId:str(commitId),createdAt:Number(createdAt)||Date.now()};
 }
 function validRemoteCommit(p,{accountId='',selfDeviceId=''}={}){
  if(!p||p.version!==VERSION||!str(accountId)||str(p.userId)!==str(accountId))return false;
  if(!str(p.deviceId)||str(p.deviceId)===str(selfDeviceId))return false;
  return !!createCommit(p);
 }
 function canAcknowledge(commit,cloud={},accountId='',selfDeviceId=''){
  if(!validRemoteCommit(commit,{accountId,selfDeviceId}))return false;
  if(!cloud.connected||str(cloud.lastAppliedAccountId)!==str(accountId)||
    cloud.dirty||cloud.syncing||cloud.lastSyncError||cloud.blockedReason)return false;
  const applied=stampMs(cloud.lastAppliedRemoteStamp),requested=stampMs(commit.stamp);
  // Confirm the exact CAS version. A later version could have involved a
  // manual conflict choice, so its greater timestamp is NOT proof that the
  // original commit's data survived.
  return Number.isFinite(applied)&&Number.isFinite(requested)&&
    applied===requested&&str(cloud.lastAppliedRemoteStamp)===str(commit.stamp);
 }
 function createReceipt(commit,{accountId='',deviceId='',cloud={}}={}){
  if(!canAcknowledge(commit,cloud,accountId,deviceId))return null;
  return {version:VERSION,userId:str(accountId),commitId:str(commit.commitId),
   targetDeviceId:str(commit.deviceId),receivedBy:str(deviceId),
   appliedStamp:str(cloud.lastAppliedRemoteStamp),receivedAt:Date.now()};
 }
 function validateReceipt(receipt,{accountId='',deviceId='',commit=null}={}){
  if(!receipt||receipt.version!==VERSION||str(receipt.userId)!==str(accountId)||
    str(receipt.targetDeviceId)!==str(deviceId)||!commit||
    str(commit.userId)!==str(accountId)||
    str(receipt.commitId)!==str(commit.commitId)||
    !str(receipt.receivedBy)||str(receipt.receivedBy)===str(deviceId))return false;
  const applied=stampMs(receipt.appliedStamp),expected=stampMs(commit.stamp);
  return Number.isFinite(applied)&&Number.isFinite(expected)&&
    applied===expected&&str(receipt.appliedStamp)===str(commit.stamp);
 }
 function onlinePeers(peers,selfId){
  const seen=new Map();
  for(const p of Array.isArray(peers)?peers:[]){
   const key=str(p?.deviceId);
   if(!key||key===str(selfId))continue;
   seen.set(key,{deviceId:key,name:str(p.name)||'Otro dispositivo',type:str(p.type),view:str(p.view)});
  }
  return [...seen.values()];
 }
 function rememberBounded(map,key,value,limit=MAX_RECEIPTS){
  if(!key)return map;
  if(map.has(key))map.delete(key);
  map.set(key,value);
  while(map.size>limit)map.delete(map.keys().next().value);
  return map;
 }
 return Object.freeze({VERSION,MAX_RECEIPTS,createCommit,validRemoteCommit,canAcknowledge,
  createReceipt,validateReceipt,onlinePeers,rememberBounded});
});

/* VC20722_SOURCE_END:218-vc2030-confirmed-realtime.js */
/* VC20722_SOURCE_BEGIN:083-v138-realtime-mobile-runtime.js */

(()=>{
'use strict';
const VERSION='20.3.0',DEVICE_KEY='vc_v138_device_id',DEVICE_NAME_KEY='vc_v138_device_name',POLL_ACTIVE_MS=18000,POLL_IDLE_MS=30000,FAST_EVENT='match_patch';
const protocol=window.VC2030_SYNC_PROTOCOL;
const $=id=>document.getElementById(id),now=()=>Date.now(),clone=v=>{try{return structuredClone(v)}catch(_){try{return JSON.parse(JSON.stringify(v))}catch(__){return v}}};
const isMobile=()=>/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;
function makeId(){try{return crypto.randomUUID()}catch(_){return 'dev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10)}}
const deviceId=localStorage.getItem(DEVICE_KEY)||makeId();localStorage.setItem(DEVICE_KEY,deviceId);const defaultName=isMobile()?'Móvil':'Portátil / PC',deviceName=localStorage.getItem(DEVICE_NAME_KEY)||defaultName;localStorage.setItem(DEVICE_NAME_KEY,deviceName);
let seq=Number(localStorage.getItem('vc_v138_device_seq'))||0,lastChangedAt=Number(localStorage.getItem('vc_v138_device_changed'))||0,channel=null,channelUser='',rtState='offline',lastRemoteAt=0,lastRemoteDevice='',lastRemoteName='',lastPullAt=0,pollTimer=null,remoteSyncTimer=null,fastTimer=null,fastApplying=false,localPersistTimer=null,knownDevices={};
try{knownDevices=JSON.parse(localStorage.getItem('vc_v138_known_devices')||'{}')||{}}catch(_){knownDevices={}}
function active(){try{return window.MatchState?.getActive?.()||window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null}catch(_){return null}}
function currentSet(m=active()){try{return window.MatchState?.getSet?.(m)||window.VC_SCOUT_VIDEO_BRIDGE?.getCurrentSet?.(m)||null}catch(_){return null}}
function cloudConnected(){try{return !!cloudClient&&!!cloudUser}catch(_){return false}}
function persistKnown(){try{localStorage.setItem('vc_v138_known_devices',JSON.stringify(knownDevices))}catch(_){}}
function touchMeta(reason='change'){seq++;lastChangedAt=now();try{localStorage.setItem('vc_v138_device_seq',String(seq));localStorage.setItem('vc_v138_device_changed',String(lastChangedAt))}catch(_){};knownDevices[deviceId]={id:deviceId,name:deviceName,type:isMobile()?'mobile':'desktop',lastSeen:lastChangedAt,seq,reason};persistKnown();render();return seq}
function ingestMeta(meta){if(!meta||typeof meta!=='object')return;const devices=meta.devices&&typeof meta.devices==='object'?meta.devices:{};Object.entries(devices).forEach(([id,d])=>{const prev=knownDevices[id]||{};if(Number(d?.lastSeen||0)>=Number(prev.lastSeen||0))knownDevices[id]={...prev,...d,id}});if(meta.deviceId){const prev=knownDevices[meta.deviceId]||{};knownDevices[meta.deviceId]={...prev,id:meta.deviceId,name:meta.deviceName||prev.name||'Otro dispositivo',type:meta.deviceType||prev.type||'',lastSeen:Number(meta.changedAt)||Number(prev.lastSeen)||0,seq:Number(meta.seq)||Number(prev.seq)||0}}persistKnown()}
function buildMeta(base={}){const devices={...(base.devices||{}),...knownDevices};devices[deviceId]={id:deviceId,name:deviceName,type:isMobile()?'mobile':'desktop',lastSeen:lastChangedAt||now(),seq,activeMatchId:Number(active()?.id)||null};return{version:VERSION,deviceId,deviceName,deviceType:isMobile()?'mobile':'desktop',seq,changedAt:lastChangedAt||0,activeMatchId:Number(active()?.id)||null,devices}}
function installStateMeta(){const base=window.estadoLocal;if(typeof base==='function'&&!base.__v138){const wrapped=function(){const st=base.apply(this,arguments)||{};st.v138SyncMeta=buildMeta(st.v138SyncMeta||{});return st};wrapped.__v138=true;window.estadoLocal=wrapped;try{estadoLocal=wrapped}catch(_){}}const apply=window.aplicarEstadoCloud;if(typeof apply==='function'&&!apply.__v138){const wrapped=function(state){try{ingestMeta(state?.v138SyncMeta)}catch(_){}const out=apply.apply(this,arguments);setTimeout(render,0);return out};wrapped.__v138=true;window.aplicarEstadoCloud=wrapped;try{aplicarEstadoCloud=wrapped}catch(_){}}}
function ensureUI(){if($('v138-device-strip'))return true;const save=$('v137-save-strip'),shell=document.querySelector('#scout-workspace-v900 .v900-shell');if(!save&&!shell)return false;const n=document.createElement('div');n.id='v138-device-strip';n.className='v138-device-strip';n.innerHTML=`<div class="v138-device-cell" id="v138-this-cell"><span>Este dispositivo</span><b id="v138-this-main">${deviceName}</b><small id="v138-this-sub">${isMobile()?'móvil':'portátil / PC'} · ${deviceId.slice(0,8)}</small></div><div class="v138-device-cell" id="v138-live-cell"><span>Sincronización en vivo</span><b id="v138-live-main" class="v138-mobile-sync-badge">Preparando…</b><small id="v138-live-sub">Broadcast inmediato + nube segura</small></div><div class="v138-device-cell" id="v138-peer-cell"><span>Otro dispositivo</span><b id="v138-peer-main">—</b><small id="v138-peer-sub">abre la app con la misma cuenta</small></div><div class="v138-device-cell" id="v138-remote-cell"><span>Último cambio remoto</span><b id="v138-remote-main">—</b><small id="v138-remote-sub">sin cambios recibidos</small></div>`;if(save)save.insertAdjacentElement('afterend',n);else shell.prepend(n);return true}
function age(t){if(!t)return'—';const s=Math.max(0,Math.round((now()-Number(t))/1000));return s<2?'ahora':s<60?`hace ${s} s`:s<3600?`hace ${Math.floor(s/60)} min`:new Date(Number(t)).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}
function setCell(prefix,state,main,sub){const c=$(`v138-${prefix}-cell`),b=$(`v138-${prefix}-main`),s=$(`v138-${prefix}-sub`);if(c)c.dataset.state=state||'';if(b)b.textContent=main;if(s)s.textContent=sub||''}
function livePeers(){return rtState==='SUBSCRIBED'&&protocol?protocol.onlinePeers(presencePeers,deviceId):[]}
function render(){if(!ensureUI())return;const others=livePeers(),p=others[0];setCell('this','ok',deviceName,`${isMobile()?'Móvil':'Portátil / PC'} · ${deviceId.slice(0,8)}`);if(!cloudConnected())setCell('live','pending','Nube no conectada','inicia sesión en ambos dispositivos');else if(rtState==='SUBSCRIBED')setCell('live','ok','Canal Realtime ✓','Los cambios se anuncian solo tras confirmar su guardado');else if(rtState==='CHANNEL_ERROR'||rtState==='TIMED_OUT'||rtState==='CLOSED')setCell('live','pending','Reconectando…','los datos locales siguen protegidos');else setCell('live','pending','Conectando…','preparando canal Realtime');if(p)setCell('peer','ok',others.length+' en línea',`${p.name} · ${p.type==='mobile'?'móvil':'PC'}`);else setCell('peer','','0 en línea',rtState==='SUBSCRIBED'?'No hay otros dispositivos presentes':'Presencia todavía no verificada');if(lastRemoteAt)setCell('remote','ok',age(lastRemoteAt),`${lastRemoteName||lastRemoteDevice||'otro dispositivo'} · dato leído de la nube`);else setCell('remote','','—','sin lecturas remotas confirmadas en esta sesión')}
function scheduleLocalPersist(){clearTimeout(localPersistTimer);localPersistTimer=setTimeout(()=>{try{guardarEstadoLocalSinCloud?.()}catch(_){}},1400)}
function findLocalMatch(teamId,matchId){const t=equiposData?.[teamId],list=Array.isArray(t?.scoutingMatches)?t.scoutingMatches:[];return list.find(m=>Number(m?.id)===Number(matchId))||null}
function applyPatchToMatch(m,p){if(!m||!p)return false;const reserved=new Set(['set','setIndex','setSummaries','updatedAt','remoteUpdatedAt']);Object.keys(p).forEach(k=>{if(!reserved.has(k)&&p[k]!==undefined)m[k]=clone(p[k])});if(p.set){m.sets=Array.isArray(m.sets)?m.sets:[];const idx=Math.max(0,Number(p.setIndex)||0);m.sets[idx]=clone(p.set)}if(Array.isArray(p.setSummaries)){m.sets=Array.isArray(m.sets)?m.sets:[];p.setSummaries.forEach((s,i)=>{if(!s)return;if(!m.sets[i])m.sets[i]={};['scoreUs','scoreOpponent','finished','winner','number','setNo'].forEach(k=>{if(s[k]!==undefined)m.sets[i][k]=clone(s[k])})})}return true}
function refreshFastUi(){try{window.MatchState?.sync?.('remote-fast')}catch(_){};try{window.v900RenderFast?.();window.VC_V121?.render?.();window.VC_V123?.render?.();window.v119RefreshPro?.()}catch(_){};if(document.getElementById('scout-match-mode')?.classList.contains('active'))try{window.v800Render?.()}catch(_){} }
function localCloudDirty(){try{return window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.().dirty===true||localStorage.getItem('v1523_cloud_dirty')==='1'}catch(_){return localStorage.getItem('v1523_cloud_dirty')==='1'}}
const lastFastSequence=new Map();let protectedLocalChanges=0,staleFastMessages=0;
function applyFastPatch(payload){
 if(!payload||payload.deviceId===deviceId)return false;
 const teamId=String(payload.teamId||'');
 if(!teamId||typeof equiposData==='undefined')return false;
 // V16.0.4.0: never apply a transient broadcast over local unconfirmed changes.
 // The version-checked Supabase merge is the safe fallback, also while offline.
 const orderKey=String(payload.deviceId||'')+'|'+teamId+'|'+String(payload.matchId||payload.match?.id||'');
 const incomingSeq=Number(payload.seq)||0;
 if(incomingSeq>0 && lastFastSequence.has(orderKey)&&incomingSeq<=lastFastSequence.get(orderKey)){
   staleFastMessages++;
   return false;
 }
 if(localCloudDirty()){
   // Remember the sequence too: a delayed duplicate must not replay after cloud reconciliation.
   if(incomingSeq>0)lastFastSequence.set(orderKey,incomingSeq);
   protectedLocalChanges++;
   clearTimeout(remoteSyncTimer);
   remoteSyncTimer=setTimeout(()=>void syncRemote('protected-local-edits'),350);
   return false;
 }
 fastApplying=true;try{if(!equiposData[teamId]&&typeof estadoEquipoVacio==='function')equiposData[teamId]=estadoEquipoVacio(teamId);const team=equiposData[teamId];let target=findLocalMatch(teamId,payload.matchId||payload.match?.id);if(payload.mode==='full'&&payload.match){const local=Array.isArray(team.scoutingMatches)?team.scoutingMatches:[];if(!localCloudDirty()){team.scoutingMatches=[...local.filter(m=>Number(m?.id)!==Number(payload.match.id)),clone(payload.match)]}else{team.scoutingMatches=typeof fusionarScoutingsSeguros==='function'?fusionarScoutingsSeguros(local,[payload.match]):local}target=findLocalMatch(teamId,payload.match.id)}else if(target&&payload.patch)applyPatchToMatch(target,payload.patch);else{setTimeout(()=>syncRemote('missing-fast'),60);return false}if(teamId===String(equipoActivo)){try{scoutingMatches=typeof scoutClone==='function'?scoutClone(team.scoutingMatches):clone(team.scoutingMatches)}catch(_){};if(Number(scoutingActiveId)===Number(target?.id))refreshFastUi()}if(incomingSeq>0)lastFastSequence.set(orderKey,incomingSeq);scheduleLocalPersist();lastRemoteAt=now();lastRemoteDevice=String(payload.deviceId||'');lastRemoteName=String(payload.deviceName||'Otro dispositivo');knownDevices[lastRemoteDevice]={...(knownDevices[lastRemoteDevice]||{}),id:lastRemoteDevice,name:lastRemoteName,type:payload.deviceType||'',lastSeen:lastRemoteAt,seq:Number(payload.seq)||0};persistKnown();render();clearTimeout(remoteSyncTimer);remoteSyncTimer=setTimeout(()=>void syncRemote('fast-followup'),1700);return true}finally{fastApplying=false}}
function onFast(message){
 // V20.3.0: a legacy client may broadcast a match BEFORE its database write.
 // Never render that tentative score or store it locally. The CAS-backed read
 // below is the only accepted path for data coming from another device.
 const p=message?.payload||message;
 if(!p||String(p.deviceId||'')===deviceId)return;
 staleFastMessages++;
 clearTimeout(remoteSyncTimer);
 remoteSyncTimer=setTimeout(()=>void syncRemote('legacy-fast-unconfirmed'),700);
}
function buildFastPayload(reason){const m=active();if(!m)return null;const s=currentSet(m),setIndex=Math.max(0,(Number(m.currentSet)||1)-1),why=String(reason||'');const full=/reconnect|selected|new|create|boot|result|final|rally:edit|rally-edit|undo|restore|import/i.test(why)||!s;const base={version:VERSION,deviceId,deviceName,deviceType:isMobile()?'mobile':'desktop',seq,changedAt:now(),teamId:String(equipoActivo||''),matchId:Number(m.id)||0,mode:full?'full':'patch'};if(full){base.match=clone(m);return base}const top=clone(m);delete top.sets;delete top.updatedAt;base.patch={...top,remoteUpdatedAt:m.updatedAt,setIndex,set:clone(s),setSummaries:(Array.isArray(m.sets)?m.sets:[]).map(x=>x?{number:x.number,setNo:x.setNo,scoreUs:x.scoreUs,scoreOpponent:x.scoreOpponent,finished:x.finished,winner:x.winner}:null)};return base}
function queueFast(reason='matchstate'){
 // Deprecated intentionally. Fast speculative patches caused phantom scores
 // when a CAS write was delayed, rejected, or a training conflict was pending.
 // The regular MatchState listener below still schedules the durable writer.
 void reason;return false;
}
async function syncRemote(reason='fallback'){
 if(!cloudConnected())return false;
 if(remoteSyncTimer){clearTimeout(remoteSyncTimer);remoteSyncTimer=null}
 try{
  const engine=window.VC_V962_CLOUD_EFFICIENT;
  if(typeof engine?.sync!=='function'||typeof engine?.diagnostics!=='function')return false;
  const before=String(engine?.diagnostics?.().lastAppliedRemoteStamp||'');
  lastPullAt=now();await engine.sync({reason:`v138-${reason}`,manual:false,allowWrite:false,pullOnly:true});
  const after=engine?.diagnostics?.()||{};
  if(after.lastAppliedRemoteStamp&&String(after.lastAppliedRemoteStamp)!==before&&!after.lastSyncError){
   lastRemoteAt=now();lastRemoteDevice='nube';lastRemoteName='Supabase (CAS confirmado)';
  }
  render();return !after.lastSyncError&&!after.blockedReason;
 }catch(err){console.warn('V20.3.0 guarded cloud pull',err);return false}
}
function onRemote(payload){try{
 const meta=payload?.new?.state?.v138SyncMeta||null;ingestMeta(meta);
 const confirmedStamp=String(payload?.new?.updated_at||'');
 const evidence=window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{};
 // v138SyncMeta can name a device that touched the workspace much earlier.
 // Do not mistake that stale ID for proof that this row was written by us:
 // otherwise updates from other devices would be silently ignored.
 if(confirmedStamp&&!evidence.dirty&&
   (confirmedStamp===String(evidence.lastAppliedRemoteStamp||'')||confirmedStamp===String(evidence.lastConfirmedWriteStamp||'')))return;
 clearTimeout(remoteSyncTimer);
 const recentFast=meta?.deviceId&&meta.deviceId===lastRemoteDevice&&now()-lastRemoteAt<6000;
 remoteSyncTimer=setTimeout(()=>void syncRemote(recentFast?'db-complete-after-fast':'db-change'),recentFast?700:250);
}catch(err){console.warn('V20.3.3 postgres event',err)}}
let presencePeers=[];
function syncPresence(){
  try{
    const state=channel?.presenceState?.()||{};
    const seen=new Map();
    Object.values(state).forEach(values=>(Array.isArray(values)?values:[]).forEach(p=>{
      const k=String(p.deviceId||p.presence_ref||'');if(k)seen.set(k,{deviceId:k,name:String(p.name||'Entrenador'),type:String(p.type||''),teamId:String(p.teamId||''),view:String(p.view||'')});
    }));
    presencePeers=[...seen.values()];
  }catch(err){console.warn('VC Presence',err);presencePeers=[]}
  render();try{window.VC_V154_COLLAB?.render?.()}catch(_){}
}
async function trackPresence(){
  if(!channel||rtState!=='SUBSCRIBED')return;
  try{await channel.track({deviceId,name:deviceName,type:isMobile()?'mobile':'desktop',teamId:String(equipoActivo||''),view:document.querySelector('.view.active')?.id||'',joinedAt:new Date().toISOString()})}
  catch(err){console.warn('VC Presence track',err)}
}
function disconnectRealtime(){if(channel&&cloudClient){try{cloudClient.removeChannel(channel)}catch(_){try{channel.unsubscribe?.()}catch(__){}}}channel=null;channelUser='';rtState='disconnected';presencePeers=[];render();syncPresence()}
/* V20.3.0: only CAS-acknowledged rows trigger peer updates. Broadcast is a
   notification, never a database write or proof of a peer read. */
const WORKSPACE_EVENT='workspace_changed',RECEIPT_EVENT='workspace_received';
let lastWorkspaceSignal=0;
const localCommits=new Map(),receivedCommits=new Map(),acknowledgedBy=new Map();
let lastLocalCommitId='',lastPeerReceiptAt=0,lastPeerReceiptName='';
let handshakeAccount='';
function guardHandshakeAccount(uid){
 if(handshakeAccount===uid)return;
 localCommits.clear();receivedCommits.clear();acknowledgedBy.clear();
 lastLocalCommitId='';lastPeerReceiptAt=0;lastPeerReceiptName='';handshakeAccount=uid;
}
async function notifyWorkspaceChanged({stamp='',revision=0,reason='change'}={}){
 if(!channel||rtState!=='SUBSCRIBED'||!cloudConnected()||channelUser!==String(cloudUser.id))return false;
 try{
   const commit=protocol?.createCommit?.({deviceId,userId:String(cloudUser.id),stamp,
     revision,reason,commitId:makeId()});
   if(!commit)return false;
   protocol.rememberBounded(localCommits,commit.commitId,commit);
   lastLocalCommitId=commit.commitId;
   const result=await channel.send({type:'broadcast',event:WORKSPACE_EVENT,payload:commit});
   render();
   return result==='ok';
 }catch(e){console.warn('V19.1.7 realtime wakeup',e);return false;}
}
async function confirmRemoteReceipt(commit){
 if(!cloudConnected()||rtState!=='SUBSCRIBED'||!channel||channelUser!==String(cloudUser.id))return false;
 if(receivedCommits.has(commit.commitId))return true;
 const d=window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{};
 const receipt=protocol?.createReceipt?.(commit,{accountId:String(cloudUser.id),deviceId,cloud:d});
 if(!receipt)return false;
 try{
  const sent=await channel.send({type:'broadcast',event:RECEIPT_EVENT,payload:receipt});
  if(sent==='ok'){protocol.rememberBounded(receivedCommits,commit.commitId,Date.now());return true;}
 }catch(e){console.warn('V20.3.0 receipt send',e)}
 return false;
}
function onWorkspaceChanged(message){
 const p=message?.payload||message||{};
 if(!cloudConnected()||String(p.userId)!==String(cloudUser.id)||String(p.deviceId)===deviceId)return;
 const confirmed=protocol?.validRemoteCommit?.(p,{accountId:String(cloudUser.id),selfDeviceId:deviceId})===true;
 const current=now();if(current-lastWorkspaceSignal<120&&!confirmed)return;lastWorkspaceSignal=current;
 clearTimeout(remoteSyncTimer);
 remoteSyncTimer=setTimeout(async()=>{
  await syncRemote('workspace-changed');
  if(confirmed)await confirmRemoteReceipt(p);
 },140);
}
function onWorkspaceReceived(message){
 const p=message?.payload||message||{};
 if(!cloudConnected()||!lastLocalCommitId)return;
 const commit=localCommits.get(String(p.commitId||''));
 if(!protocol?.validateReceipt?.(p,{accountId:String(cloudUser.id),deviceId,commit}))return;
 const peers=acknowledgedBy.get(commit.commitId)||new Set();peers.add(String(p.receivedBy));
 protocol.rememberBounded(acknowledgedBy,commit.commitId,peers);
 if(commit.commitId===lastLocalCommitId){lastPeerReceiptAt=now();lastPeerReceiptName=String(p.receivedBy).slice(0,8)}
 render();try{window.dispatchEvent(new CustomEvent('vc2030:receipt'))}catch(_){}
}
function onBenchNote(message){try{window.VC_V158_BENCH?.receiveNote?.(message?.payload||message)}catch(err){console.warn('VC bench message',err)}}
async function sendBenchNote(payload){
 if(!channel||rtState!=='SUBSCRIBED'||!cloudConnected())return {ok:false,reason:'Realtime no conectado'};
 if(!payload||payload.userId!==String(cloudUser?.id||'')||String(payload.teamId||'')!==String(equipoActivo||''))return {ok:false,reason:'Cuenta o equipo no coinciden'};
 try{const result=await channel.send({type:'broadcast',event:'bench_note',payload});return {ok:result==='ok',reason:result==='ok'?'':String(result||'sin confirmación del canal')}}catch(error){return {ok:false,reason:String(error?.message||error)}}
}
function connectRealtime(){if(!cloudConnected()){disconnectRealtime();return false}const uid=String(cloudUser?.id||'');if(!uid)return false;guardHandshakeAccount(uid);if(channel&&channelUser===uid&&(rtState==='SUBSCRIBED'||rtState==='SUBSCRIBING'||rtState==='connecting'))return true;disconnectRealtime();channelUser=uid;rtState='connecting';render();try{channel=cloudClient.channel(`vc-matchstate-${uid}`,{config:{broadcast:{self:false},presence:{key:deviceId}}}).on('broadcast',{event:FAST_EVENT},onFast).on('broadcast',{event:WORKSPACE_EVENT},onWorkspaceChanged).on('broadcast',{event:RECEIPT_EVENT},onWorkspaceReceived).on('broadcast',{event:'bench_note'},onBenchNote).on('postgres_changes',{event:'*',schema:'public',table:'volley_state',filter:`user_id=eq.${uid}`},onRemote).on('presence',{event:'sync'},syncPresence).subscribe(status=>{rtState=String(status||'');render();if(rtState==='SUBSCRIBED')void trackPresence();if(rtState==='CHANNEL_ERROR'||rtState==='TIMED_OUT'||rtState==='CLOSED')setTimeout(()=>{if(document.visibilityState==='visible'&&cloudConnected())connectRealtime()},1800)});return true}catch(err){console.warn('V20.3.0 realtime',err);rtState='CHANNEL_ERROR';render();setTimeout(()=>{if(document.visibilityState==='visible'&&cloudConnected())connectRealtime()},2200);return false}}
function poll(){clearTimeout(pollTimer);const delay=active()?POLL_ACTIVE_MS:POLL_IDLE_MS;pollTimer=setTimeout(async()=>{if(document.visibilityState==='visible'&&cloudConnected()&&now()-lastPullAt>=delay)await syncRemote('safety');poll()},delay)}
function hardenTouch(){if(!isMobile())return;document.documentElement.classList.add('v138-touch');document.querySelectorAll('[onclick]:not(button):not(input):not(select):not(textarea):not(a):not(summary)').forEach(el=>{if(!el.hasAttribute('role'))el.setAttribute('role','button');if(!el.hasAttribute('tabindex'))el.tabIndex=0})}
async function resumeSync(reason='resume'){try{if((typeof cloudClient==='undefined'||!cloudClient||typeof cloudUser==='undefined'||!cloudUser)&&typeof window.actualizarEstadoCloud==='function')await window.actualizarEstadoCloud()}catch(_){}connectRealtime();setTimeout(()=>syncRemote(reason),300);render()}
function boot(){installStateMeta();ensureUI();hardenTouch();touchMeta('device-start');try{window.MatchState?.subscribe?.(d=>{render();if(!fastApplying&&window.VC_SYNC_RECEIVING_CLOUD!==true)window.VC_V962_CLOUD_EFFICIENT?.markDirty?.('matchstate')})}catch(_){};
 // Record the origin of every persistent local edit before the next CAS upload.
 // This metadata is diagnostic only; the CAS timestamp remains authoritative.
 let seenRevision=0;
 window.addEventListener('vc200:sync-state',()=>{
  const d=window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{};
  if(d.dirty&&Number(d.localRevision)>seenRevision&&window.VC_SYNC_RECEIVING_CLOUD!==true){
   seenRevision=Number(d.localRevision);touchMeta('local-edit');
  }
 });
 window.addEventListener('online',()=>resumeSync('online'));window.addEventListener('focus',()=>resumeSync('focus'));window.addEventListener('pageshow',()=>resumeSync('pageshow'));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resumeSync('visible')});setInterval(()=>{if(document.visibilityState==='visible'&&(!channel||rtState!=='SUBSCRIBED'))connectRealtime()},30000);setTimeout(()=>resumeSync('startup'),250);poll();render()}
window.v138SyncNow=()=>syncRemote('manual');window.VC_DEVICE_SYNC={version:VERSION,deviceId,deviceName,sendBenchNote,notifyWorkspaceChanged,connect:connectRealtime,refreshPresence:trackPresence,sync:syncRemote,broadcast:queueFast,render,diagnostics:()=>({protectedLocalChanges,staleFastMessages,version:VERSION,deviceId,deviceName,realtimeState:rtState,cloudConnected:cloudConnected(),lastRemoteAt,lastRemoteDevice,lastRemoteName,lastPullAt,activeMatchId:Number(active()?.id)||null,knownDevices:Object.values(knownDevices),fallbackPollingMs:active()?POLL_ACTIVE_MS:POLL_IDLE_MS,fastBroadcast:false,confirmedBroadcast:true,compactPatches:false,durableCompletion:true,allTopLevelMatchFields:true,presencePeers:presencePeers.slice(),liveOtherDeviceCount:livePeers().length,lastLocalCommitId,receiptCount:acknowledgedBy.get(lastLocalCommitId)?.size||0,lastPeerReceiptAt,lastPeerReceiptName})};try{if(window.MatchState){window.MatchState.version=VERSION;window.MatchState.schema='vc.match-state/20.3.0'}}catch(_){}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* VC20722_SOURCE_END:083-v138-realtime-mobile-runtime.js */
/* VC20722_SOURCE_BEGIN:219-vc2030-sync-status.js */
/* Volley Coach V20.3.0 — independent evidence for cloud write and peer read.
 * Presentation only; never modifies scouting data or resolves a conflict.
 */
(()=>{
 'use strict';
 const VERSION='20.3.0',doc=document,$=id=>doc.getElementById(id);
 let lastMessage='';
 const cloud=()=>window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{};
 const device=()=>window.VC_DEVICE_SYNC?.diagnostics?.()||{};
 function fmt(ms){return ms?new Date(ms).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—'}
 function ensure(){
  const base=$('vc16040-sync-modal')?.querySelector('.vc16040-card');if(!base)return null;
  if($('vc2030-sync-evidence'))return $('vc2030-sync-evidence');
  const el=doc.createElement('section');el.id='vc2030-sync-evidence';
  el.setAttribute('aria-label','Confirmaciones entre dispositivos');
  el.innerHTML=`<div class="vc2030-header"><span>V20.3.0 · SINCRONIZACIÓN VERIFICABLE</span><strong>Quién ha confirmado cada paso</strong></div>
  <div class="vc2030-grid"><div><small>Guardado en Supabase</small><b id="vc2030-saved">—</b></div>
  <div><small>Otros dispositivos en línea</small><b id="vc2030-peers">—</b></div>
  <div><small>Recepción por otro dispositivo</small><b id="vc2030-received">—</b></div></div>
  <p id="vc2030-explanation" role="status">Comprobando…</p>
  <p class="vc2030-note">Una conexión Realtime no demuestra que la nube haya guardado los cambios. Una confirmación de recepción indica que otro dispositivo aplicó una versión de nube, no que alguien revisó su contenido.</p>`;
  const style=doc.createElement('style');style.id='vc2030-sync-style';style.textContent=`
  #vc2030-sync-evidence{border:1px solid #cbdeed;border-radius:12px;background:#f5faff;padding:14px;margin:12px 0;color:#244860}
  #vc2030-sync-evidence .vc2030-header{display:flex;flex-direction:column;gap:3px;margin-bottom:10px}
  #vc2030-sync-evidence .vc2030-header span{font-size:9px;color:#39769e;font-weight:900;letter-spacing:.11em}
  #vc2030-sync-evidence .vc2030-header strong{font-size:15px}
  #vc2030-sync-evidence .vc2030-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  #vc2030-sync-evidence .vc2030-grid>div{padding:10px;border-radius:9px;background:#fff;border:1px solid #d6e7f3;min-width:0}
  #vc2030-sync-evidence .vc2030-grid small{display:block;font-size:10px;line-height:1.3;color:#648197;margin-bottom:6px}
  #vc2030-sync-evidence .vc2030-grid b{font-size:12px;overflow-wrap:anywhere}
  #vc2030-sync-evidence p{font-size:11px;line-height:1.45;margin:9px 0 0}
  #vc2030-sync-evidence .vc2030-note{color:#6c8494;font-size:10px}
  @media(max-width:620px){#vc2030-sync-evidence .vc2030-grid{grid-template-columns:1fr}}`;
  doc.head.appendChild(style);
  const anchor=$('vc200-sync-reliability')||base.querySelector('.vc16040-note');
  if(anchor?.parentElement===base)anchor.insertAdjacentElement('afterend',el);else base.appendChild(el);
  return el;
 }
 function render(){
  if(!ensure())return;
  const c=cloud(),d=device();
  const put=(id,value)=>{const el=$(id);if(el)el.textContent=String(value)};
  const connected=!!c.connected,online=d.realtimeState==='SUBSCRIBED';
  put('vc2030-saved',!connected?'Sin sesión':c.dirty||c.syncing?'Cambios pendientes':c.lastSyncError?'No confirmado':c.lastConfirmedWriteStamp?'Confirmado '+fmt(c.lastWriteAt):'Sin subida confirmada');
  put('vc2030-peers',online?String(Number(d.liveOtherDeviceCount)||0):'Sin presencia');
  const n=connected?Number(d.receiptCount)||0:0;
  put('vc2030-received',n?`${n} dispositivo${n===1?'':'s'} · ${fmt(d.lastPeerReceiptAt)}`:'Sin confirmación de lectura');
  lastMessage=!connected?'Inicia sesión en ambos dispositivos.':c.blockedReason?'Sincronización protegida: revisa el conflicto pendiente.':c.dirty?'Los cambios siguen protegidos localmente; aún no están confirmados por el servidor.':c.lastSyncError?'No se pudo confirmar esta sincronización.':n?'Otro dispositivo ha confirmado que aplicó la versión publicada.':'El servidor puede haber confirmado el guardado, pero todavía no consta confirmación de otro dispositivo.';
  put('vc2030-explanation',lastMessage);
 }
 function boot(){render();window.addEventListener('vc200:sync-state',render);window.addEventListener('vc2030:receipt',render);doc.addEventListener('click',e=>{if(e.target?.closest?.('#vc16040-sync-modal,#vc154-presence-button'))setTimeout(render,20)},true);window.setInterval(()=>{if($('vc16040-sync-modal')&&!$('vc16040-sync-modal').hidden)render()},3500)}
 window.VC2030_SYNC_STATUS={version:VERSION,render,diagnostics:()=>({version:VERSION,message:lastMessage})};
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* VC20722_SOURCE_END:219-vc2030-sync-status.js */
/* VC20722_SOURCE_BEGIN:220-vc2031-entity-commands.js */
/* Volley Coach V20.3.1 — idempotent entity command contract + durable outbox core.
 * PURE MODULE: it never touches the legacy cloud writer or sport records.
 * Server writes require an explicit pilot action and a deployed RPC migration.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC2031_ENTITY_COMMANDS=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='20.3.1',MAX_DOCUMENT_BYTES=8*1024*1024;
 const TYPES=Object.freeze({planificacion:'training_plan',historial:'training_session',scoutingMatches:'scouting_match'});
 const text=v=>String(v??'').trim(),obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 const clone=v=>JSON.parse(JSON.stringify(v));
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const error=(code,message)=>Object.assign(new Error(message),{code});
 function identity(value,label){
  const s=text(value);
  if(!s||s.length>160||s==='__proto__'||s==='prototype'||s==='constructor'||/[\u0000-\u001f]/.test(s))
   throw error('VC2031_INVALID_ID',label+' inválido o inestable. No se migrará automáticamente.');
  if(label==='ID de registro'&&s.startsWith('index:'))throw error('VC2031_UNSTABLE_ID','Registro sin ID persistente; no se puede migrar con seguridad.');
  return s;
 }
 function entityType(legacy){
  if(!Object.prototype.hasOwnProperty.call(TYPES,legacy))throw error('VC2031_INVALID_TYPE','Tipo de registro fuera del piloto.');
  return TYPES[legacy];
 }
 function recordFrom(state,{team,type,id}={}){
  const teamKey=identity(team,'Equipo'),entityId=identity(id,'ID de registro'),kind=entityType(type);
  if(!obj(state?.equiposData)||!obj(state.equiposData[teamKey]))
   throw error('VC2031_MISSING_TEAM','El equipo no existe en la copia local.');
  const records=state.equiposData[teamKey][type];
  if(!Array.isArray(records))throw error('VC2031_INVALID_DATA','La colección no es una lista.');
  const candidates=records.filter(record=>obj(record)&&text(record.id)===entityId);
  if(candidates.length!==1)throw error('VC2031_AMBIGUOUS_RECORD',
   candidates.length?'ID repetido. No se enviará ninguno.':'Registro no encontrado.');
  return {teamKey,entityType:kind,entityId,document:clone(candidates[0])};
 }
 function byteLength(s){
  if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(s).length;
  if(typeof Buffer!=='undefined')return Buffer.byteLength(s,'utf8');
  // Fail closed on unsupported environments.
  throw error('VC2031_NO_ENCODING','No hay codificador para verificar el tamaño del registro.');
 }
 function makeCommand({accountId,teamKey,entityType:kind,entityId,expectedRevision=0,
   operation='put',document=null,commandId,createdAt=Date.now()}={}){
  const account=text(accountId);
  if(!uuid.test(account)||!uuid.test(text(commandId)))throw error('VC2031_INVALID_ID','Cuenta o comando sin UUID válido.');
  const team=identity(teamKey,'Equipo'),id=identity(entityId,'ID de registro');
  if(!Object.values(TYPES).includes(kind))throw error('VC2031_INVALID_TYPE','Tipo no admitido.');
  if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)
   throw error('VC2031_REVISION','La revisión debe ser un entero no negativo.');
  if(!['put','delete'].includes(operation))throw error('VC2031_OPERATION','Operación no admitida.');
  if(operation==='put'&&!obj(document))throw error('VC2031_DOCUMENT','Se requiere un registro JSON.');
  const copied=operation==='put'?clone(document):null;
  if(copied&&byteLength(JSON.stringify(copied))>MAX_DOCUMENT_BYTES)
   throw error('VC2031_CAPACITY','Registro superior a 8 MiB: conserva el JSON y revisa el tamaño.');
  if(copied&&text(copied.id)!==id)throw error('VC2031_ID_MISMATCH','El contenido no coincide con el ID original.');
  return {schema:'vc2031-command',version:VERSION,accountId:account,commandId:text(commandId),
   teamKey:team,entityType:kind,entityId:id,expectedRevision,operation,
   document:copied,createdAt:Number(createdAt)||Date.now()};
 }
 function commandParams(command){
  return {p_command_id:command.commandId,p_team_key:command.teamKey,
   p_entity_type:command.entityType,p_entity_id:command.entityId,
   p_expected_revision:command.expectedRevision,p_operation:command.operation,
   p_document:command.document};
 }
 function verifyStatus(command,result){
  if(!obj(result)||text(result.commandId)!==command.commandId)return false;
  return result.ok===true&&result.status==='applied'&&
   Number.isSafeInteger(result.revision)&&result.revision===command.expectedRevision+1;
 }
 function makeMemoryStore(){
  const data=new Map();return {async get(key){return data.has(key)?clone(data.get(key)):null},
   async put(row){data.set(row.key,clone(row))},async list(){return [...data.values()].map(clone)}};
 }
 function createOutbox({store,transport,now=()=>Date.now()}={}){
  if(!store||!['get','put','list'].every(k=>typeof store[k]==='function')||
     !transport||!['accountId','apply','status'].every(k=>typeof transport[k]==='function'))
   throw error('VC2031_SETUP','Faltan componentes del diario de operaciones.');
  const inflight=new Map();
  const key=c=>c.accountId+':'+c.commandId;
  async function stage(command){
   const c=makeCommand(command),k=key(c);
   const old=await store.get(k);
   if(old){
    // A command ID is immutable even before it reaches Supabase.
    if(JSON.stringify(old.command)!==JSON.stringify(c))
     throw error('VC2031_DUPLICATE_ID','Un ID de comando ya pertenece a otra solicitud local.');
    return clone(old);
   }
   const row={key:k,accountId:c.accountId,command:c,status:'pending',
    attempts:0,createdAt:now(),lastAttemptAt:null,ack:null,lastErrorCode:null};
   await store.put(row);return clone(row);
  }
  async function send({accountId,commandId}={}){
   const acct=text(accountId),id=text(commandId);
   if(!uuid.test(acct)||!uuid.test(id))throw error('VC2031_INVALID_ID','Cuenta o comando inválido.');
   const k=acct+':'+id;
   if(inflight.has(k))return inflight.get(k);
   const work=(async()=>{
    let row=await store.get(k);
    if(!row)return {status:'missing'};
    if(row.status==='acknowledged'||row.status==='conflict')return {status:row.status,ack:row.ack};
    if(text(transport.accountId())!==acct)return {status:'blocked',reason:'account-mismatch'};
    // Retry the SAME commandId after timeouts. No client-side regenerated ID.
    row.attempts++;row.lastAttemptAt=now();await store.put(row);
    let response;
    try{response=await transport.apply(commandParams(row.command));}
    catch(_){return {status:'pending',reason:'network',attempts:row.attempts};}
    if(response?.ok===false&&response?.status==='conflict'&&
       text(response.commandId)===id&&Number.isSafeInteger(response.currentRevision)){
      row.status='conflict';row.ack={currentRevision:response.currentRevision};
      await store.put(row);return {status:'conflict',currentRevision:response.currentRevision};
    }
    if(!verifyStatus(row.command,response))return {status:'pending',reason:'invalid-apply-response'};
    // An RPC response alone is not a durable receipt. Read back the command
    // result from the immutable server command ledger before acknowledging.
    let proof;
    try{proof=await transport.status(id);}
    catch(_){return {status:'pending',reason:'status-unavailable'};}
    if(proof?.found!==true||!verifyStatus(row.command,proof))
     return {status:'pending',reason:'status-unconfirmed'};
    row.status='acknowledged';row.ack={revision:proof.revision,confirmedAt:now()};
    await store.put(row);return {status:'acknowledged',revision:proof.revision};
   })();
   inflight.set(k,work);
   try{return await work}finally{inflight.delete(k)}
  }
  async function reconcile({accountId,commandId}={}){
   const acct=text(accountId),id=text(commandId);
   if(!uuid.test(acct)||!uuid.test(id))throw error('VC2031_INVALID_ID','Cuenta o comando inválido.');
   const row=await store.get(acct+':'+id);
   if(!row)return {status:'missing'};
   if(row.status!=='pending')return {status:row.status,ack:row.ack};
   if(text(transport.accountId())!==acct)return {status:'blocked',reason:'account-mismatch'};
   let proof;
   try{proof=await transport.status(id)}catch(_){return {status:'pending',reason:'status-unavailable'}}
   if(!proof?.found)return {status:'pending',reason:'command-not-found'};
   if(verifyStatus(row.command,proof)){
    row.status='acknowledged';row.ack={revision:proof.revision,confirmedAt:now()};
    await store.put(row);return {status:'acknowledged',revision:proof.revision};
   }
   if(proof.ok===false&&proof.status==='conflict'&&text(proof.commandId)===id&&
      Number.isSafeInteger(proof.currentRevision)){
    row.status='conflict';row.ack={currentRevision:proof.currentRevision};
    await store.put(row);return {status:'conflict',currentRevision:proof.currentRevision};
   }
   return {status:'pending',reason:'invalid-proof'};
  }
  async function inspect(accountId){
   const acct=text(accountId),all=await store.list(),same=all.filter(x=>x.accountId===acct);
   return {version:VERSION,pending:same.filter(x=>x.status==='pending').length,
    conflicts:same.filter(x=>x.status==='conflict').length,
    acknowledged:same.filter(x=>x.status==='acknowledged').length,
    otherAccountPending:all.some(x=>x.accountId!==acct&&x.status==='pending')};
  }
  async function pending(accountId){return (await store.list()).filter(x=>x.accountId===text(accountId)&&x.status==='pending').sort((a,b)=>a.createdAt-b.createdAt).map(clone)}
  return {version:VERSION,stage,send,reconcile,inspect,pending};
 }
 function manifest(state){
  if(!obj(state?.equiposData))throw error('VC2031_INVALID_DATA','Falta equiposData.');
  const teams=[],issues=[];
  for(const [teamKey,team] of Object.entries(state.equiposData)){
   if(!obj(team)){issues.push({teamKey,issue:'invalid-team'});continue;}
   const counts={};
   for(const kind of Object.keys(TYPES)){
    const items=Array.isArray(team[kind])?team[kind]:[],seen=new Set();let stable=0;
    for(const item of items){const id=text(item?.id);
     try{identity(id,'ID de registro')}catch(_){issues.push({teamKey,type:kind,issue:'missing-or-unstable-id'});continue;}
     if(seen.has(id)){issues.push({teamKey,type:kind,issue:'duplicate-id'});continue;}
     seen.add(id);stable++;
    }
    counts[kind]={total:items.length,stable};
   }
   teams.push({teamKey,counts});
  }
  return {version:VERSION,readOnly:true,teams,issues};
 }
 return Object.freeze({VERSION,TYPES,MAX_DOCUMENT_BYTES,recordFrom,makeCommand,commandParams,
  verifyStatus,makeMemoryStore,createOutbox,manifest});
});

/* VC20722_SOURCE_END:220-vc2031-entity-commands.js */
/* VC20722_SOURCE_BEGIN:221-vc2031-operation-pilot.js */
/* Volley Coach V20.3.1 — guarded, opt-in entity-command pilot.
 * Deliberately isolated from the legacy CAS writer and its automatic sync.
 * Running the SQL is a separate administrator action; no live migration here.
 */
(()=>{
 'use strict';
 const VERSION='20.3.1',core=window.VC2031_ENTITY_COMMANDS,doc=document;
 const $=id=>doc.getElementById(id);
 let available=false,lastCapability='No comprobado',busy=false,outbox=null;
 const text=v=>String(v??'');
 const account=()=>{try{return text(cloudUser?.id||'')}catch(_){return ''}};
 const client=()=>{try{return cloudClient||null}catch(_){return null}};
 const cloud=()=>window.VC_V962_CLOUD_EFFICIENT;
 const snapshot=()=>{try{return {equiposData}}catch(_){return null}};
 const unique=()=>{if(!window.crypto?.randomUUID)throw Error('Este navegador no permite generar identificadores criptográficos.');return crypto.randomUUID()};
 function report(message,kind='info'){
  const el=$('vc2031-pilot-message');if(!el)return;
  el.textContent=message;el.dataset.kind=kind;
 }
 async function rpc(name,args){
  const c=client();if(!c||!account())throw Error('Inicia sesión en tu cuenta de Supabase.');
  const {data,error}=await c.rpc(name,args||{});
  if(error)throw Error(error.message||String(error));
  if(!data||typeof data!=='object')throw Error('Respuesta de servidor sin comprobación JSON.');
  return data;
 }
 function openDB(){
  return new Promise((resolve,reject)=>{
   if(!window.indexedDB)return reject(Error('IndexedDB no disponible. No se guardará ninguna operación.'));
   const request=indexedDB.open('vc2031-pilot-command-outbox',1);
   request.onupgradeneeded=()=>{
    const db=request.result;if(!db.objectStoreNames.contains('commands'))db.createObjectStore('commands',{keyPath:'key'});
   };
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error||Error('No se ha podido abrir IndexedDB.'));
  });
 }
 async function transact(mode,runner){
  const db=await openDB();
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction('commands',mode),store=tx.objectStore('commands');
    let payload;
    tx.oncomplete=()=>resolve(payload);
    tx.onerror=()=>reject(tx.error||Error('Error de IndexedDB.'));
    tx.onabort=()=>reject(tx.error||Error('Escritura local cancelada.'));
    const req=runner(store);
    req.onsuccess=()=>{payload=req.result};
    req.onerror=()=>reject(req.error||Error('Error de lectura en IndexedDB.'));
   });
  }finally{db.close()}
 }
 const store={
  get:key=>transact('readonly',s=>s.get(key)),
  put:row=>transact('readwrite',s=>s.put(row)),
  list:()=>transact('readonly',s=>s.getAll())
 };
 const transport={accountId:account,
  apply:p=>rpc('vc2031_apply_entity_command',p),
  status:commandId=>rpc('vc2031_command_status',{p_command_id:commandId})};
 const engine=()=>outbox||(outbox=core.createOutbox({store,transport}));
 async function capabilities(){
  available=false;
  try{
   const data=await rpc('vc2031_capabilities');
   if(data.version!==VERSION||data.status!=='ready'||data.scope!=='owner-only'||data.idempotent!==true)
    throw Error('El servidor no cumple el contrato de seguridad V20.3.1.');
   await store.list(); // Proof that the durable command journal works BEFORE any write.
   available=true;lastCapability='Esquema piloto disponible · operaciones manuales';
  }catch(err){lastCapability='Piloto no instalado/no disponible: '+text(err.message).slice(0,200)}
  const target=$('vc2031-capability');if(target)target.textContent=lastCapability;
  report(available?'Comprobación correcta. Ningún dato se ha migrado.':lastCapability,available?'ok':'warning');
  await refresh();return {ready:available,description:lastCapability};
 }
 function options(){
  const sel=$('vc2031-plan-select');if(!sel)return;
  const previous=sel.value;
  const plans=[];
  for(const [teamKey,team] of Object.entries(snapshot()?.equiposData||{})){
   for(const record of Array.isArray(team?.planificacion)?team.planificacion:[]){
    if(record?.id===undefined||record?.id===null)continue;
    const id=text(record.id),label=text(record.nombre||record.titulo||record.title||'Entrenamiento');
    try{core.recordFrom(snapshot(),{team:teamKey,type:'planificacion',id})}
    catch(_){continue} // Duplicate or invalid IDs are never proposed for writing.
    plans.push({teamKey,id,label});
   }
  }
  sel.replaceChildren();
  const placeholder=doc.createElement('option');placeholder.value='';placeholder.textContent='Selecciona un entrenamiento…';sel.append(placeholder);
  for(const p of plans){const option=doc.createElement('option');
   option.value=JSON.stringify([p.teamKey,p.id]);
   option.textContent=`${p.teamKey} · ${p.label} · ${p.id}`.slice(0,210);sel.append(option);
  }
  if([...sel.options].some(x=>x.value===previous))sel.value=previous;
 }
 function selection(){
  const raw=$('vc2031-plan-select')?.value||'';
  if(!raw)throw Error('Elige primero un entrenamiento con ID estable.');
  const [team,id]=JSON.parse(raw);
  return core.recordFrom(snapshot(),{team,type:'planificacion',id});
 }
 async function stageRecord({team,id}={}){
  if(!available)throw Error('Comprueba primero el esquema SQL del piloto.');
  const user=account(),c=cloud(),diag=c?.diagnostics?.()||{};
  if(!user||!client())throw Error('Conecta Supabase antes de preparar una copia.');
  if(diag.dirty||diag.syncing||diag.blockedReason||diag.pendingAccountMismatch||diag.lastSyncError)
   throw Error('La sincronización principal tiene cambios pendientes o protegidos. No se permite preparar la copia.');
  const picked=core.recordFrom(snapshot(),{team,type:'planificacion',id});
  const duplicate=(await engine().pending(user)).find(row=>row.command.teamKey===picked.teamKey&&
   row.command.entityType===picked.entityType&&row.command.entityId===picked.entityId);
  if(duplicate)return duplicate;
  if(typeof c?.compareCurrentRecord!=='function')throw Error('El comparador de nube no está disponible.');
  const proof=await c.compareCurrentRecord({team:picked.teamKey,type:'planificacion',id:picked.entityId});
  if(proof.dirty||proof.lastSyncError||!proof.identical)
   throw Error('El entrenamiento no es idéntico en este dispositivo y en la nube principal. Sin copia piloto.');
  const after=core.recordFrom(snapshot(),{team,type:'planificacion',id});
  if(JSON.stringify(after)!==JSON.stringify(picked)||account()!==user)
   throw Error('El entrenamiento o la sesión cambiaron durante la comparación. Inténtalo otra vez.');
  const command=core.makeCommand({...picked,accountId:user,expectedRevision:0,operation:'put',commandId:unique()});
  // If IndexedDB write is unavailable, stop without calling any cloud mutation.
  const row=await engine().stage(command);
  report('Copia preparada y guardada en IndexedDB con ID '+row.command.commandId+'. No enviada a Supabase.','ok');
  await refresh();return row;
 }
 async function stage(){const picked=selection();return stageRecord({team:picked.teamKey,id:picked.entityId})}
 async function send(commandId){
  if(!available)throw Error('El servidor piloto no está comprobado.');
  const user=account();if(!user)throw Error('Falta sesión autenticada.');
  const row=await store.get(user+':'+commandId);
  if(!row||row.status!=='pending')throw Error('El comando ya no está pendiente en este dispositivo.');
  const diag=cloud()?.diagnostics?.()||{};
  if(diag.dirty||diag.syncing||diag.blockedReason||diag.pendingAccountMismatch||diag.lastSyncError)
   throw Error('La nube principal tiene operaciones sin confirmar. Se conserva el comando local.');
  const current=core.recordFrom(snapshot(),{team:row.command.teamKey,type:'planificacion',id:row.command.entityId});
  if(JSON.stringify(current.document)!==JSON.stringify(row.command.document))
   throw Error('El entrenamiento cambió desde que se preparó. No se enviará una copia antigua.');
  const comparison=await cloud()?.compareCurrentRecord?.({team:row.command.teamKey,type:'planificacion',id:row.command.entityId});
  if(!comparison?.identical||comparison.dirty||comparison.lastSyncError||account()!==user)
   throw Error('La nube principal ya no confirma la misma versión. Se conserva el comando local sin enviarlo.');
  const result=await engine().send({accountId:user,commandId});
  report(result.status==='acknowledged'?'Comando confirmado por el servidor (revisión '+result.revision+'). La sincronización principal no se ha modificado.':
   result.status==='conflict'?'Conflicto de revisión: el servidor ya tiene otra versión. No se sobrescribió.':
   'Comando pendiente o no confirmado. Se conserva en IndexedDB para reintentar con el mismo ID.',
   result.status==='acknowledged'?'ok':'warning');
  await refresh();return result;
 }
 async function reconcile(commandId){
  const result=await engine().reconcile({accountId:account(),commandId});
  report(result.status==='acknowledged'?'El servidor confirma que esta operación ya se aplicó. Diario local actualizado.':
   result.status==='conflict'?'Conflicto confirmado por el servidor. Sin sobrescritura.':
   'El servidor todavía no confirma esta operación. La copia local permanece pendiente.',
   result.status==='acknowledged'?'ok':'warning');
  await refresh();return result;
 }
 async function refresh(){
  options();
  const el=$('vc2031-outbox'),btn=$('vc2031-stage');if(!el)return;
  if(btn)btn.disabled=!available||busy;
  const rows=await engine().pending(account()).catch(()=>[]);
  el.replaceChildren();
  if(!rows.length){el.textContent='Sin operaciones piloto pendientes en este dispositivo.';return;}
  for(const row of rows){
   const item=doc.createElement('div');item.className='vc2031-item';
   const note=doc.createElement('span');note.textContent=`${row.command.teamKey} · ${row.command.entityId} · ${row.command.commandId.slice(0,8)} · intentos ${row.attempts}`;
   const button=doc.createElement('button');button.type='button';button.textContent='Confirmar envío / Reintentar';
   const check=doc.createElement('button');check.type='button';check.textContent='Comprobar servidor';
   button.disabled=!available||busy;
   check.disabled=!available||busy;
   check.addEventListener('click',()=>action(()=>reconcile(row.command.commandId)));
   button.addEventListener('click',()=>{
    if(!confirm('V20.3.1 PILOTO: se escribirá UNA COPIA INDEPENDIENTE de este entrenamiento en las nuevas tablas. No modifica el entrenamiento normal ni activa la migración. ¿Continuar?'))return;
    action(()=>send(row.command.commandId));
   });
   item.append(note,check,button);el.append(item);
  }
 }
 async function action(work){
  if(busy)return;busy=true;
  try{await work()}catch(err){report(text(err?.message||err),'error')}
  finally{busy=false;try{await refresh()}catch(_){}}
 }
 function ensure(){
  const base=$('vc16040-sync-modal')?.querySelector('.vc16040-card');if(!base)return false;
  if($('vc2031-pilot'))return true;
  const section=doc.createElement('section');section.id='vc2031-pilot';
  section.innerHTML=`<div class="vc2031-heading"><small>V20.3.1 · OPERACIONES POR REGISTRO</small><strong>Piloto aislado y seguro</strong></div>
  <p>La sincronización normal continúa siendo la principal. Este piloto no migra ni sobrescribe automáticamente entrenamientos, scouting o vídeos.</p>
  <div class="vc2031-actions"><button type="button" id="vc2031-check">Comprobar esquema SQL</button><button type="button" id="vc2031-inventory">Inventario local (solo lectura)</button></div>
  <p id="vc2031-capability">Piloto sin activar · esquema no comprobado</p>
  <label for="vc2031-plan-select">Primer ensayo: una copia separada de un entrenamiento</label>
  <select id="vc2031-plan-select"><option value="">Selecciona un entrenamiento…</option></select>
  <div class="vc2031-actions"><button type="button" id="vc2031-stage" disabled>Preparar copia local, sin enviar</button></div>
  <p id="vc2031-pilot-message" role="status">Ejecuta el SQL piloto manualmente solo tras guardar un respaldo. La comprobación no escribe datos.</p>
  <h4>Operaciones preparadas (confirmación individual)</h4><div id="vc2031-outbox">Sin operaciones piloto pendientes.</div>
  <p class="vc2031-warning">No es aún la edición colaborativa final. Para activar la transición hará falta probar dos dispositivos, permisos por club y compatibilidad de registros. No ejecutes el SQL sin copia de seguridad.</p>`;
  const style=doc.createElement('style');style.id='vc2031-style';style.textContent=`
  #vc2031-pilot{border:1px solid #c5d9e8;border-radius:12px;padding:15px;background:#f5faff;margin:12px 0;font:12px/1.5 system-ui,sans-serif;color:#23465e}
  #vc2031-pilot .vc2031-heading{display:grid;gap:3px}#vc2031-pilot .vc2031-heading small{font-size:10px;color:#3a7598;font-weight:800;letter-spacing:.08em}
  #vc2031-pilot .vc2031-heading strong{font-size:16px}#vc2031-pilot p{margin:9px 0;font-size:11px}
  #vc2031-pilot label{display:block;font-weight:700;margin:12px 0 5px}
  #vc2031-pilot select{width:100%;border:1px solid #abc8dc;border-radius:8px;padding:9px;background:#fff;color:#23465e}
  #vc2031-pilot .vc2031-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  #vc2031-pilot button{background:#fff;border:1px solid #95b8d1;color:#255a7d;padding:9px 12px}
  #vc2031-pilot #vc2031-capability{padding:8px;background:#fff;border:1px solid #d5e4ee;border-radius:7px}
  #vc2031-pilot #vc2031-pilot-message[data-kind="error"]{color:#9a3d30;font-weight:750}
  #vc2031-pilot #vc2031-pilot-message[data-kind="ok"]{color:#247354;font-weight:750}
  #vc2031-pilot #vc2031-pilot-message[data-kind="warning"]{color:#996323}
  #vc2031-pilot h4{font-size:12px;margin:14px 0 5px}
  #vc2031-pilot .vc2031-item{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff;border:1px solid #d6e5ef;padding:9px;border-radius:8px;margin-bottom:6px;overflow-wrap:anywhere}
  #vc2031-pilot .vc2031-item span{min-width:0}#vc2031-pilot .vc2031-warning{color:#755c4c;font-size:10px}
  @media(max-width:620px){#vc2031-pilot .vc2031-item{display:grid}}`;
  doc.head.append(style);
  const anchor=$('vc2030-sync-evidence');if(anchor?.parentElement===base)anchor.insertAdjacentElement('afterend',section);else base.append(section);
  $('vc2031-check').addEventListener('click',()=>action(capabilities));
  $('vc2031-inventory').addEventListener('click',()=>action(async()=>{
   const data=core.manifest(snapshot());
   const count=data.teams.reduce((a,t)=>a+Object.values(t.counts).reduce((b,c)=>b+c.total,0),0);
   report(`Inventario local: ${data.teams.length} equipos, ${count} registros; ${data.issues.length} incidencias de ID. Nada enviado.`,data.issues.length?'warning':'ok');
  }));
  $('vc2031-stage').addEventListener('click',()=>action(stage));
  refresh().catch(err=>report(err.message,'error'));
  return true;
 }
 function boot(){
  if(!core){console.warn('V20.3.1: módulo de comandos ausente. Piloto desactivado.');return}
  ensure();
  const observer=new MutationObserver(()=>{if(!$('vc2031-pilot'))ensure()});
  observer.observe(doc.body,{childList:true,subtree:true});
  window.addEventListener('vc200:sync-state',()=>{if($('vc2031-pilot'))refresh().catch(()=>{})});
  doc.addEventListener('click',event=>{if(event.target?.closest?.('#vc16040-sync-modal'))setTimeout(()=>refresh().catch(()=>{}),80)},true);
 }
 window.VC2031_PILOT={version:VERSION,capabilities,manifest:()=>core.manifest(snapshot()),
  status:async()=>({ready:available,description:lastCapability,...await engine().inspect(account())}),
  stage,stageRecord,send,reconcile,refresh};
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* VC20722_SOURCE_END:221-vc2031-operation-pilot.js */
/* VC20722_SOURCE_BEGIN:222-vc2032-migration-planner.js */
/* Volley Coach V20.3.2 — READ-ONLY, deterministic three-way migration planner.
 * The legacy cloud copy remains canonical. Never overwrites either copy.
 */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC2032_MIGRATION_PLANNER=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='20.3.2',KINDS=Object.freeze({planificacion:'training_plan',historial:'training_session',scoutingMatches:'scouting_match'});
 const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const clone=x=>JSON.parse(JSON.stringify(x));
 const id=x=>String(x??'').trim();
 function normalizedJSON(value){
  const plain=clone(value);
  function sorted(x){
   if(Array.isArray(x))return x.map(sorted);
   if(isObject(x)){const result={};for(const k of Object.keys(x).sort())result[k]=sorted(x[k]);return result}
   return x;
  }
  return JSON.stringify(sorted(plain));
 }
 function index(items,label){
  const rows=new Map(),issues=[];
  if(!Array.isArray(items)){issues.push({source:label,issue:'not-an-array'});return {rows,issues}}
  for(const item of items){
   if(!isObject(item)){issues.push({source:label,issue:'invalid-object'});continue}
   const key=id(item.id);
   if(!key||key.startsWith('index:')||key.length>160||['__proto__','prototype','constructor'].includes(key)||/[\u0000-\u001f]/.test(key)){
    issues.push({source:label,issue:'missing-or-unstable-id'});continue;
   }
   if(rows.has(key)){issues.push({source:label,issue:'duplicate-id',id:key});continue}
   rows.set(key,item);
  }
  return {rows,issues};
 }
 function compare({localState,legacyCloudState,serverRecords=[],teamKey,type='planificacion'}={}){
  if(!Object.prototype.hasOwnProperty.call(KINDS,type))throw Error('Tipo no permitido para la migración.');
  const team=id(teamKey);
  if(!team||team.length>160)throw Error('Equipo inválido.');
  if(!isObject(localState?.equiposData)||!isObject(legacyCloudState?.equiposData))throw Error('Falta estado local o nube principal.');
  const local=index(localState.equiposData[team]?.[type]||[],'dispositivo');
  const cloud=index(legacyCloudState.equiposData[team]?.[type]||[],'nube-principal');
  if(!Array.isArray(serverRecords))throw Error('La lectura de entidades no es una lista completa.');
  const pilotRows=new Map(),issues=[...local.issues,...cloud.issues];
  for(const row of serverRecords){
   if(!isObject(row)||id(row.entity_id)===''||row.team_key!==team||row.entity_type!==KINDS[type]||
      !Number.isSafeInteger(row.revision)||row.revision<1){
    issues.push({source:'nube-entidades',issue:'invalid-server-record'});continue;
   }
   const key=id(row.entity_id);
   if(pilotRows.has(key)){issues.push({source:'nube-entidades',issue:'duplicate-id',id:key});continue}
   pilotRows.set(key,row);
  }
  const all=[...new Set([...local.rows.keys(),...cloud.rows.keys(),...pilotRows.keys()])].sort();
  const entries=[];const totals={ready:0,confirmed:0,legacyConflict:0,pilotConflict:0,orphanPilot:0};
  for(const key of all){
   const a=local.rows.get(key),b=cloud.rows.get(key),c=pilotRows.get(key);
   let status;
   if(!a||!b)status=c&&!a&&!b?'orphanPilot':'legacyConflict';
   else if(normalizedJSON(a)!==normalizedJSON(b))status='legacyConflict';
   else if(!c)status='ready';
   else if(c.deleted===true||!isObject(c.document)||normalizedJSON(a)!==normalizedJSON(c.document))status='pilotConflict';
   else status='confirmed';
   totals[status]++;
   entries.push({id:key,status,serverRevision:c?.revision||0});
  }
  return {version:VERSION,teamKey:team,type,readOnly:true,complete:true,
   issues,blocked:issues.length>0,totals,entries,
   readyIds:issues.length?[]:entries.filter(e=>e.status==='ready').map(e=>e.id)};
 }
 return Object.freeze({VERSION,KINDS,normalizedJSON,compare});
});

/* VC20722_SOURCE_END:222-vc2032-migration-planner.js */
/* VC20722_SOURCE_BEGIN:223-vc2032-controlled-migration.js */
/* Volley Coach V20.3.2 — conservative migration & authenticated read-only entity observer.
 * No shadow writes, no mutation of legacy equiposData, no automatic cutover.
 */
(()=>{
 'use strict';
 const VERSION='20.3.2',doc=document,$=id=>doc.getElementById(id),planner=window.VC2032_MIGRATION_PLANNER;
 const LIMIT=10,PAGE=100,MAX=500;
 let last=null,lastMirror=[],lastReadAt=0,busy=false,channel=null,channelClient=null,subscribedAccount='',channelState='No iniciado',pendingRefresh=null;
 const account=()=>{try{return String(cloudUser?.id||'')}catch(_){return ''}};
 const client=()=>{try{return cloudClient||null}catch(_){return null}};
 const cloud=()=>window.VC_V962_CLOUD_EFFICIENT;
 const pilot=()=>window.VC2031_PILOT;
 const snapshot=()=>{try{return {equiposData}}catch(_){return null}};
 function message(value,kind='info'){
  const el=$('vc2032-message');if(el){el.textContent=String(value);el.dataset.kind=kind}
 }
 function activeTeam(){return $('vc2032-team')?.value||''}
 const versionSignature=rows=>JSON.stringify(rows.map(row=>[row.entity_id,row.revision,row.deleted,row.updated_at]));
 function validAccount(){
  const id=account();if(!id||!client()||!cloud()?.diagnostics?.().connected)throw Error('Conecta tu cuenta en Supabase.');
  return id;
 }
 async function readEntities(team){
  const owner=validAccount(),db=client(),rows=[];
  // Ordered pages prevent Supabase's default result cap from silently skipping rows.
  for(let offset=0;offset<=MAX;offset+=PAGE){
   const {data,error}=await db.from('vc2031_entities')
    .select('owner_id,team_key,entity_type,entity_id,revision,document,deleted,updated_at')
    .eq('owner_id',owner).eq('team_key',team).eq('entity_type','training_plan')
    .order('entity_id',{ascending:true}).range(offset,offset+PAGE-1);
   if(error)throw Error('No se pueden leer las entidades (¿está instalado el SQL V20.3.1?): '+error.message);
   if(!Array.isArray(data))throw Error('Respuesta de entidad incompleta.');
   if(account()!==owner)throw Error('La cuenta cambió durante la descarga.');
   if(rows.length+data.length>MAX)throw Error('Se supera el límite de lectura segura. No se migrará ningún registro.');
   for(const row of data){if(row.owner_id!==owner)throw Error('Lectura de otra cuenta bloqueada.');rows.push(row)}
   if(data.length<PAGE)return rows;
  }
  throw Error('Límite de páginas excedido. No se migrará.');
 }
 function teams(){
  const select=$('vc2032-team');if(!select)return;
  const previous=select.value;select.replaceChildren();
  const first=doc.createElement('option');first.value='';first.textContent='Selecciona un equipo…';select.append(first);
  for(const team of Object.keys(snapshot()?.equiposData||{}).sort()){
   const option=doc.createElement('option');option.value=team;option.textContent=team;select.append(option);
  }
  if([...select.options].some(o=>o.value===previous))select.value=previous;
 }
 function render(){
  if(!$('vc2032-panel'))return;
  teams();
  const result=last?.result,info=$('vc2032-summary');
  if(info)info.textContent=result&&last.team===activeTeam()?
   `Nube actual y dispositivo comparados · listos ${result.totals.ready} · comprobados ${result.totals.confirmed} · conflictos ${result.totals.legacyConflict+result.totals.pilotConflict} · solo en piloto ${result.totals.orphanPilot} · incidencias ID ${result.issues.length}`:
   'Pendiente de comparar las tres copias. No se modifican registros.';
  const count=$('vc2032-count');if(count)count.textContent=`${lastMirror.length} entidades leídas · ${lastReadAt?new Date(lastReadAt).toLocaleTimeString('es-ES'):'—'}`;
  const rt=$('vc2032-realtime');if(rt)rt.textContent=`Lectura entre dispositivos: ${channelState}. Consulta de respaldo cada 25 s mientras este panel esté abierto.`;
  const mirrorList=$('vc2032-mirror');if(mirrorList){mirrorList.replaceChildren();
   if(!lastMirror.length)mirrorList.textContent='Todavía no hay registros para este equipo en las nuevas tablas.';
   for(const row of [...lastMirror].sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||''))).slice(0,10)){
    const item=doc.createElement('li');item.textContent=`${row.entity_id} · revisión ${row.revision} · ${row.deleted?'eliminación registrada':'guardado'}`;
    mirrorList.append(item);
   }
  }
  const button=$('vc2032-stage');if(button)button.disabled=busy||!result||last.team!==activeTeam()||result.blocked||!result.readyIds.length;
  const list=$('vc2032-issues');if(list){list.replaceChildren();
   const bad=result?.entries.filter(e=>e.status!=='ready'&&e.status!=='confirmed')||[];
   if(!bad.length)list.textContent='Sin diferencias para revisar en la última comparación.';
   for(const item of bad.slice(0,25)){
    const el=doc.createElement('li');el.textContent=`ID ${item.id} · ${item.status} · revisión piloto ${item.serverRevision}`;list.append(el);
   }
   if(bad.length>25){const extra=doc.createElement('li');extra.textContent=`…y ${bad.length-25} diferencias adicionales`;list.append(extra)}
  }
 }
 async function preview(){
  const owner=validAccount(),team=activeTeam(),diag=cloud()?.diagnostics?.()||{};
  if(!team)throw Error('Selecciona un equipo para comparar.');
  if(diag.dirty||diag.syncing||diag.blockedReason||diag.pendingAccountMismatch||diag.lastSyncError)
   throw Error('La nube principal tiene cambios pendientes o conflictos. Termina de sincronizar primero.');
  const remote=await cloud().readOnlyRemoteSnapshot();
  if(!remote?.state?.equiposData)throw Error('No se ha podido leer la nube original completa.');
  const mirror=await readEntities(team);
  const currentDiag=cloud()?.diagnostics?.()||{};
  if(account()!==owner||currentDiag.dirty||currentDiag.syncing||currentDiag.blockedReason||currentDiag.lastSyncError)
   throw Error('El estado cambió durante la comparación. No se preparará ninguna operación.');
  if(activeTeam()!==team)throw Error('Se cambió de equipo durante la comparación. Repite la lectura.');
  const result=planner.compare({localState:snapshot(),legacyCloudState:remote.state,
   serverRecords:mirror,teamKey:team,type:'planificacion'});
  last={owner,team,result,cloudStamp:remote.stamp,readAt:Date.now()};
  lastMirror=mirror;lastReadAt=Date.now();render();
  message(result.blocked?'Identificadores duplicados o inválidos. No se puede preparar la migración.':
   `Comparación terminada: ${result.totals.ready} listos, ${result.totals.confirmed} ya confirmados. No se ha escrito nada.`,
   result.blocked?'warning':'ok');
  return result;
 }
 async function checkMirror(){
  const team=activeTeam();if(!team)return;
  const owner=account(),rows=await readEntities(team),oldSignature=versionSignature(lastMirror);
  if(account()!==owner||activeTeam()!==team)throw Error('La sesión o el equipo cambiaron durante la lectura.');
  lastMirror=rows;lastReadAt=Date.now();
  if(last&&last.team===team&&oldSignature!==versionSignature(rows))last=null;
  render();return rows;
 }
 async function stageBatch(){
  const owner=validAccount();
  if(!last||last.owner!==owner||last.team!==activeTeam()||last.result.blocked||!last.result.readyIds.length)
   throw Error('Falta una comparación válida y sin incidencias.');
  const fresh=await preview();
  if(fresh.blocked||!fresh.readyIds.length){message('Ya no hay registros aptos. Sin cambios.','warning');return}
  const selected=fresh.readyIds.slice(0,LIMIT);
  const team=activeTeam();
  if(!confirm(`Preparar hasta ${selected.length} COPIAS LOCALES para el piloto V20.3.2? Se guardarán en IndexedDB, sin enviar ni sobrescribir datos. El envío posterior requiere confirmación individual.`))return;
  const svc=pilot();if(typeof svc?.stageRecord!=='function')throw Error('El piloto V20.3.1 no está disponible.');
  const capability=await svc.capabilities();if(!capability.ready)throw Error('El SQL piloto no está disponible. No se ha preparado nada.');
  let prepared=0;const errors=[];
  for(const id of selected){
   if(account()!==owner)throw Error('Cuenta cambiada durante la preparación. Los comandos ya guardados siguen protegidos.');
   if(activeTeam()!==team)throw Error('El equipo cambió durante la preparación. Operación detenida.');
   try{await svc.stageRecord({team,id});prepared++}
   catch(err){errors.push(`${id}: ${String(err?.message||err)}`);break}
  }
  message(`${prepared} copias preparadas en el diario local; 0 enviadas automáticamente. ${errors.length?errors[0]:'Usa la sección V20.3.1 para confirmar cada envío.'}`,
   errors.length?'warning':'ok');
  return {prepared,errors};
 }
 async function run(work){
  if(busy)return;busy=true;render();
  try{await work()}catch(err){message(String(err?.message||err),'error')}
  finally{busy=false;render()}
 }
 function scheduleMirror(){
  if(pendingRefresh)clearTimeout(pendingRefresh);
  if(last&&last.team===activeTeam())last=null;render();
  pendingRefresh=setTimeout(()=>{pendingRefresh=null;
   if(doc.visibilityState==='visible'&&$('vc2032-panel')&&activeTeam()&&account())run(checkMirror);
  },350);
 }
 function connect(){
  const owner=account(),db=client();
  if(owner===subscribedAccount&&channel)return;
  if(channel){try{channelClient?.removeChannel?.(channel)}catch(_){}channel=null;channelClient=null}
  subscribedAccount=owner;last=null;lastMirror=[];
  if(!owner||!db?.channel){channelState='Sin sesión';render();return}
  try{
   channelClient=db;channel=db.channel('vc2032-entities-'+owner.slice(0,8)+'-'+Math.random().toString(36).slice(2,7))
    .on('postgres_changes',{event:'*',schema:'public',table:'vc2031_entities',filter:'owner_id=eq.'+owner},
     ()=>{if(account()===owner)scheduleMirror()})
    .subscribe(status=>{channelState=status==='SUBSCRIBED'?'Canal conectado (RLS)':status;
     render()});
  }catch(err){channelState='Solo consulta periódica';console.warn('V20.3.2 read observer',err)}
 }
 function ensure(){
  const base=$('vc16040-sync-modal')?.querySelector('.vc16040-card');if(!base)return false;
  if($('vc2032-panel'))return true;
  const section=doc.createElement('section');section.id='vc2032-panel';
  section.innerHTML=`<div class="vc2032-head"><small>V20.3.2 · MIGRACIÓN CONTROLADA</small><strong>Comparar las 3 copias de tus entrenamientos</strong></div>
  <p>La nube actual sigue siendo la fuente principal. La nueva tabla solo almacena copias independientes confirmadas; no sustituye todavía la edición simultánea de la aplicación.</p>
  <label for="vc2032-team">Equipo</label><select id="vc2032-team"><option value="">Selecciona un equipo…</option></select>
  <div class="vc2032-buttons"><button id="vc2032-preview" type="button">Comparar dispositivo, nube y entidades</button><button id="vc2032-refresh" type="button">Consultar entidades en nube</button></div>
  <p id="vc2032-summary">Pendiente de comparar las tres copias. No se modifican registros.</p>
  <p id="vc2032-count">Sin lectura del servidor.</p><p id="vc2032-realtime">Preparando observador…</p>
  <h4>Últimas entidades confirmadas en el servidor</h4><ul id="vc2032-mirror"><li>Sin lectura todavía.</li></ul>
  <div class="vc2032-buttons"><button id="vc2032-stage" type="button" disabled>Preparar hasta 10 copias pendientes</button></div>
  <p id="vc2032-message" role="status">Solo se preparan entrenamientos idénticos en ambos sistemas originales y aún ausentes en el piloto.</p>
  <h4>Registros que necesitan revisión</h4><ul id="vc2032-issues"><li>Realiza una comparación.</li></ul>
  <p class="vc2032-note">La suscripción Realtime actualiza esta vista mediante una nueva lectura del servidor; nunca copia datos directamente a tu entrenamiento ni cambia el marcador.</p>`;
  const css=doc.createElement('style');css.id='vc2032-style';css.textContent=`
  #vc2032-panel{background:#f7f9fd;border:1px solid #bbd3e4;border-radius:12px;padding:15px;margin:12px 0;color:#23465e;font:12px/1.5 system-ui,sans-serif}
  #vc2032-panel .vc2032-head{display:grid;gap:3px}#vc2032-panel .vc2032-head small{color:#397a9c;font-weight:800;font-size:10px;letter-spacing:.08em}
  #vc2032-panel .vc2032-head strong{font-size:16px}#vc2032-panel p{font-size:11px;line-height:1.5;margin:8px 0}
  #vc2032-panel label{display:block;font-weight:700;margin:8px 0 4px}#vc2032-panel select{width:100%;border:1px solid #bdd2e0;border-radius:8px;background:#fff;color:#23465e;padding:9px}
  #vc2032-panel .vc2032-buttons{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}#vc2032-panel button{background:#fff;color:#235875;border:1px solid #a2c0d5;padding:10px}
  #vc2032-panel button:disabled{opacity:.5}#vc2032-panel #vc2032-summary{background:#fff;border:1px solid #dbe7ef;padding:9px;border-radius:7px}
  #vc2032-panel #vc2032-message[data-kind="error"]{color:#a34334;font-weight:700}#vc2032-panel #vc2032-message[data-kind="warning"]{color:#996328;font-weight:700}
  #vc2032-panel #vc2032-message[data-kind="ok"]{color:#277453;font-weight:700}#vc2032-panel h4{font-size:12px;margin:12px 0 5px}
  #vc2032-panel ul{margin:6px 0;padding-left:20px;max-height:190px;overflow:auto}#vc2032-panel li{font-size:11px;margin:4px 0;overflow-wrap:anywhere}
  #vc2032-panel .vc2032-note{font-size:10px;color:#6b8596}`;
  doc.head.append(css);
  const anchor=$('vc2031-pilot');if(anchor?.parentElement===base)anchor.insertAdjacentElement('afterend',section);else base.append(section);
  $('vc2032-preview').addEventListener('click',()=>run(preview));
  $('vc2032-refresh').addEventListener('click',()=>run(checkMirror));
  $('vc2032-stage').addEventListener('click',()=>run(stageBatch));
  $('vc2032-team').addEventListener('change',()=>{last=null;lastMirror=[];render()});
  render();return true;
 }
 function boot(){
  if(!planner){console.warn('V20.3.2 planner missing; migration disabled.');return}
  ensure();new MutationObserver(()=>{if(!$('vc2032-panel'))ensure()}).observe(doc.body,{subtree:true,childList:true});
  connect();window.setInterval(()=>{connect();
   const parent=$('vc16040-sync-modal');
   if(parent&&!parent.hidden&&activeTeam()&&!busy&&account())run(checkMirror);
  },25000);
  window.addEventListener('online',()=>{connect();if(activeTeam())scheduleMirror()});
  doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible'&&activeTeam())scheduleMirror()});
  window.addEventListener('vc200:sync-state',render);
 }
 window.VC2032_CONTROLLED_MIGRATION={version:VERSION,preview,readEntities,
  diagnostics:()=>({version:VERSION,observerState:channelState,readAt:lastReadAt,
   rows:lastMirror.length,comparisonReady:!!last,automaticLegacyWrite:false,automaticPilotWrite:false})};
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* VC20722_SOURCE_END:223-vc2032-controlled-migration.js */
/* VC20722_SOURCE_BEGIN:224-vc20321-competition-sync-diagnostics.js */
/* Volley Coach V20.3.2.1 · Diagnóstico de partidos y resultados.
 * Compara en modo lectura el estado del dispositivo con la nube CAS.
 * No modifica marcadores, equipos, IndexedDB ni Supabase.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api.pure;
 if(root&&root.document){root.VC20321_COMPETITION_SYNC=api;api.install(root)}
})(typeof globalThis!=='undefined'?globalThis:null,function(){
 'use strict';
 const VERSION='20.3.2.1',TYPES=['VC2031_ENTITY_COMMANDS','VC2031_PILOT','VC2032_MIGRATION_PLANNER','VC2032_CONTROLLED_MIGRATION'];
 const list=value=>Array.isArray(value)?value:[];
 const object=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const key=rec=>rec?.id===null||rec?.id===undefined||String(rec.id)===''?null:String(rec.id);
 function stable(value){
  if(Array.isArray(value))return '['+value.map(stable).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';
  return JSON.stringify(value);
 }
 function score(record){return stable([record.status??'',record.setsFor??'',record.setsAgainst??'',record.setDetail??''])}
 function compare(localState,remoteState){
  const lhs=object(localState?.equiposData),rhs=object(remoteState?.equiposData),teams=[];
  const totals={local:0,cloud:0,identical:0,localOnly:0,cloudOnly:0,resultsDifferent:0,detailsDifferent:0,invalidIds:0};
  for(const team of [...new Set([...Object.keys(lhs),...Object.keys(rhs)])].sort()){
   const local=list(lhs[team]?.partidos),cloud=list(rhs[team]?.partidos),lm=new Map(),rm=new Map(),issues=[];
   for(const [side,records,map] of [['dispositivo',local,lm],['nube',cloud,rm]]){
    records.forEach((record,i)=>{
     const id=key(record);
     if(id===null||map.has(id)){totals.invalidIds++;issues.push({id:id??`posición ${i+1}`,kind:'ID vacío o duplicado',side});return}
     map.set(id,record);
    });
   }
   const count={team,local:local.length,cloud:cloud.length,localOnly:0,cloudOnly:0,resultsDifferent:0,detailsDifferent:0,identical:0,issues};
   totals.local+=local.length;totals.cloud+=cloud.length;
   for(const id of new Set([...lm.keys(),...rm.keys()])){
    const a=lm.get(id),b=rm.get(id),label=String(a?.opponent||b?.opponent||id).slice(0,80);
    if(!b){count.localOnly++;totals.localOnly++;issues.push({id,label,kind:'Solo en este dispositivo'});continue}
    if(!a){count.cloudOnly++;totals.cloudOnly++;issues.push({id,label,kind:'Solo en la nube'});continue}
    if(score(a)!==score(b)){
     count.resultsDifferent++;totals.resultsDifferent++;
     issues.push({id,label,kind:'Resultado o estado distinto',local:`${a.status||'—'} ${a.setsFor??'—'}–${a.setsAgainst??'—'}`,cloud:`${b.status||'—'} ${b.setsFor??'—'}–${b.setsAgainst??'—'}`});
    }else if(stable(a)!==stable(b)){
     count.detailsDifferent++;totals.detailsDifferent++;issues.push({id,label,kind:'Otros campos distintos'});
    }else{count.identical++;totals.identical++}
   }
   teams.push(count);
  }
  return {totals,teams,consistent:totals.invalidIds===0&&totals.localOnly===0&&totals.cloudOnly===0&&totals.resultsDifferent===0&&totals.detailsDifferent===0};
 }
 const pure={VERSION,compare,score,stable};
 function install(win){
  const doc=win.document,$=id=>doc.getElementById(id);
  let busy=false,last=null;
  function current(){
   try{
    const data=typeof equiposData==='object'?equiposData:{};
    const active=typeof equipoActivo==='string'?equipoActivo:'';
    if(active&&Array.isArray(partidosEquipo))return {equiposData:{...data,[active]:{...data[active],partidos:partidosEquipo}}};
    return {equiposData:data};
   }catch(_){return null}
  }
  function missingModules(){return TYPES.filter(name=>!win[name])}
  function setText(id,value){const el=$(id);if(el)el.textContent=value}
  function showInstallStatus(){
   const missing=missingModules(),el=$('vc20321-modules');if(!el)return;
   const message=missing.length?
    'AVISO: Migración controlada no disponible. Comprueba que están publicados los archivos 220, 221, 222 y 223 junto con este index.html. Módulos pendientes: '+missing.join(', '):
    'Migración controlada V20.3.2 instalada. Aparece en este mismo panel, debajo del piloto V20.3.1; solo prepara entrenamientos, no altera partidos.';
   if(el.textContent!==message)el.textContent=message;
   const kind=missing.length?'warning':'ok';if(el.dataset.kind!==kind)el.dataset.kind=kind;
  }
  function render(result){
   const box=$('vc20321-result');if(!box)return;
   if(!result){box.textContent='Pulsa «Comparar partidos y resultados» para hacer una lectura autenticada. No se escribirán datos.';return}
   box.replaceChildren();
   const t=result.totals,header=doc.createElement('p');
   header.textContent=`Dispositivo: ${t.local} partidos · Nube: ${t.cloud} · Coinciden: ${t.identical} · Solo local: ${t.localOnly} · Solo nube: ${t.cloudOnly} · Resultados diferentes: ${t.resultsDifferent} · Otros campos: ${t.detailsDifferent}`;
   header.style.fontWeight='700';box.append(header);
   if(t.invalidIds){const warning=doc.createElement('p');warning.textContent=`Atención: ${t.invalidIds} IDs de partido vacíos o duplicados. No uses una sustitución masiva.`;box.append(warning)}
   const msg=doc.createElement('p');msg.textContent=result.consistent?'Las dos copias coinciden en esta comparación. Para confirmar la propagación, comprueba también desde el otro dispositivo.':'Hay diferencias reales entre las dos copias. Mantén ambas, revisa los conflictos y evita sobrescribirlas.';
   box.append(msg);
   for(const team of result.teams){
    if(!team.issues.length)continue;
    const details=doc.createElement('details'),title=doc.createElement('summary');
    title.textContent=`${team.team}: ${team.issues.length} diferencias`;details.append(title);
    const ul=doc.createElement('ul');
    for(const issue of team.issues.slice(0,40)){
     const li=doc.createElement('li');li.textContent=`${issue.label||issue.id} · ${issue.kind}${issue.local?` · Local: ${issue.local} · Nube: ${issue.cloud}`:''}`;ul.append(li);
    }
    if(team.issues.length>40){const li=doc.createElement('li');li.textContent=`Y ${team.issues.length-40} diferencias adicionales`;ul.append(li)}
    details.append(ul);box.append(details);
   }
  }
  async function verify(){
   if(busy)return null;
   const cloud=win.VC_V962_CLOUD_EFFICIENT,diag=cloud?.diagnostics?.()||{},account=cloud?.getAccountId?.();
   if(!diag.connected||!account||typeof cloud?.readOnlyRemoteSnapshot!=='function')throw Error('Inicia sesión en la nube con esta misma cuenta en ambos dispositivos.');
   if(diag.dirty||diag.syncing||diag.blockedReason||diag.pendingAccountMismatch||diag.lastSyncError){
    throw Error('Hay cambios sin confirmar o un conflicto activo. Antes de comparar, revisa el estado de sincronización; no se sobrescribirán partidos.');
   }
   const first=current();if(!first)throw Error('No se puede leer la competición local.');
   busy=true;const button=$('vc20321-verify');if(button)button.disabled=true;
   try{
    const remote=await cloud.readOnlyRemoteSnapshot(),after=cloud.diagnostics?.()||{};
    if(!remote?.state?.equiposData)throw Error('La nube no devolvió datos válidos.');
    if(cloud.getAccountId?.()!==account||after.dirty||after.syncing||after.blockedReason||after.pendingAccountMismatch||after.lastSyncError){
     throw Error('El estado de sincronización cambió durante la lectura. Repite la comprobación.');
    }
    const second=current();if(stable(first)!==stable(second))throw Error('Los partidos locales cambiaron durante la lectura. Repite la comparación.');
    last={readAt:new Date().toISOString(),...compare(second,remote.state)};
    render(last);setText('vc20321-message','Lectura finalizada: ninguna copia ha sido modificada.');return last;
   }finally{busy=false;if(button)button.disabled=false}
  }
  function ensure(){
   const base=$('vc16040-sync-modal')?.querySelector('.vc16040-card');if(!base)return false;
   if($('vc20321-panel')){showInstallStatus();return true}
   const section=doc.createElement('section');section.id='vc20321-panel';section.innerHTML=`
    <strong>V20.3.2.1 · Partido y resultados: diagnóstico de sincronización</strong>
    <p>Compara cada partido y su marcador contra la nube. Solo lectura; nunca reemplaza versiones.</p>
    <div id="vc20321-modules" role="status"></div>
    <button id="vc20321-verify" type="button">Comparar partidos y resultados</button>
    <p id="vc20321-message" role="status"></p><div id="vc20321-result"></div>`;
   const style=doc.createElement('style');style.id='vc20321-style';style.textContent=`
    #vc20321-panel{background:#eef8ff;border:1px solid #96bfda;color:#163d57;border-radius:12px;padding:15px;margin:12px 0;font:12px/1.5 system-ui,sans-serif}
    #vc20321-panel strong{font-size:15px}#vc20321-panel p{margin:9px 0;font-size:12px}#vc20321-panel button{border:1px solid #84aecb;background:#fff;color:#175777;padding:10px 12px;border-radius:8px}
    #vc20321-panel button:disabled{opacity:.55}#vc20321-modules{padding:8px;background:#f1fff6;border-radius:8px;margin:9px 0}
    #vc20321-modules[data-kind=warning]{background:#fff1e6;color:#84401e;font-weight:700}#vc20321-result{overflow-wrap:anywhere}
    #vc20321-result summary{cursor:pointer;font-weight:700}#vc20321-result details{padding:7px 0;border-top:1px solid #cce0ef}
    #vc20321-result ul{max-height:220px;overflow:auto;padding-left:20px}`;
   doc.head.append(style);base.append(section);
   $('vc20321-verify').addEventListener('click',async()=>{
    setText('vc20321-message','Consultando la nube sin modificar datos…');
    try{await verify()}catch(err){setText('vc20321-message',String(err?.message||err))}
   });
   showInstallStatus();render(last);return true;
  }
  function boot(){
   ensure();const observer=new MutationObserver(()=>{if(!$('vc20321-panel'))ensure();else showInstallStatus()});
   observer.observe(doc.body,{childList:true,subtree:true});
   win.addEventListener('vc200:sync-state',showInstallStatus);
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
  return {version:VERSION,compare,verify,diagnostics:()=>({version:VERSION,readAt:last?.readAt||null,consistent:last?.consistent??null,missingModules:missingModules()})};
 }
 return {pure,install};
});

/* VC20722_SOURCE_END:224-vc20321-competition-sync-diagnostics.js */
