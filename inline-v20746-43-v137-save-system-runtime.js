
(()=>{
'use strict';
const VERSION='13.7.0', SNAPSHOT_INTERVAL=60000, CHECK_INTERVAL=3000;
const $=id=>document.getElementById(id);
let lastMutationAt=0,lastLocalAt=Number(localStorage.getItem('v137_last_local_at'))||0,lastSnapshotAt=Number(localStorage.getItem('v137_last_snapshot_at'))||0,lastSnapshotSignature=localStorage.getItem('v137_last_snapshot_sig')||'',lastError='',saveCount=0,toastTimer=null,snapshotBusy=false;
const now=()=>Date.now();
const time=t=>t?new Date(Number(t)).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—';
const age=t=>{if(!t)return'pendiente';const s=Math.max(0,Math.round((now()-Number(t))/1000));return s<5?'ahora':s<60?`hace ${s} s`:s<3600?`hace ${Math.floor(s/60)} min`:`${time(t)}`};
function active(){try{return window.MatchState?.getActive?.()||window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null}catch(_){return null}}
function signature(m=active()){if(!m)return'';let actions=0,rallies=0;try{(m.sets||[]).forEach(s=>{rallies+=(s.rallies||[]).length;(s.rallies||[]).forEach(r=>actions+=(r.actions||[]).length)});actions+=(m.liveRally?.actions||[]).length}catch(_){}return [m.id,m.updatedAt,m.currentSet,rallies,actions,m.status].join('|')}
function cloudDiag(){try{return window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{}}catch(_){return{}}}
function localDiag(){try{return window.scoutV902PerformanceDiagnostics?.()||{}}catch(_){return{}}}
function ensureUI(){
  if($('v137-save-strip'))return true;
  const shell=document.querySelector('#scout-workspace-v900 .v900-shell');if(!shell)return false;
  const node=document.createElement('div');node.id='v137-save-strip';node.className='v137-save-strip';node.innerHTML=`
    <div class="v137-save-cell" id="v137-local-cell"><span>Guardado local</span><b id="v137-local-main">Preparando…</b><small id="v137-local-sub">journal + estado completo</small></div>
    <div class="v137-save-cell" id="v137-snapshot-cell"><span>Recuperación</span><b id="v137-snapshot-main">Checkpoint pendiente</b><small id="v137-snapshot-sub">copia actual + anterior</small></div>
    <div class="v137-save-cell" id="v137-cloud-cell"><span>Nube</span><b id="v137-cloud-main">Comprobando…</b><small id="v137-cloud-sub">cola segura</small></div>
    <div class="v137-save-cell" id="v137-sync-cell"><span>Última sincronización</span><b id="v137-sync-main">—</b><small id="v137-sync-sub">móvil / PC / nube</small></div>
    <div class="v137-save-actions"><button type="button" class="primary wide" onclick="v137SaveNow()">✓ Guardar ahora</button><button type="button" class="ghost" onclick="v137SyncNow()">↕ Sincronizar</button><button type="button" class="ghost" onclick="v137OpenRecovery()">↶ Recuperación</button><button type="button" class="ghost" onclick="vc1532ShowCloudDiagnostic()">Diagnóstico nube</button></div>`;
  const anchor=$('v123-scout-switchbar')||shell.querySelector('.v900-topbar')||shell.firstElementChild;if(anchor)anchor.insertAdjacentElement('afterend',node);else shell.prepend(node);
  if(!$('v137-save-toast')){const t=document.createElement('div');t.id='v137-save-toast';t.className='v137-save-toast';document.body.appendChild(t)}
  return true;
}
function cell(id,state,main,sub){
 const c=$(id+'-cell'),b=$(id+'-main'),s=$(id+'-sub');
 const nextState=state||'',nextMain=String(main),nextSub=String(sub||'');
 if(c&&c.dataset.state!==nextState)c.dataset.state=nextState;
 if(b&&b.textContent!==nextMain)b.textContent=nextMain;
 if(s&&s.textContent!==nextSub)s.textContent=nextSub;
}
function toast(title,copy='',error=false){ensureUI();const el=$('v137-save-toast');if(!el)return;el.className='v137-save-toast'+(error?' error':'');el.innerHTML=`<b>${String(title||'')}</b><span>${String(copy||'')}</span>`;requestAnimationFrame(()=>el.classList.add('show'));clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function render(){
  if(!ensureUI())return;const m=active(),ld=localDiag(),cd=cloudDiag();
  if(!m){cell('v137-local','', 'Sin scouting activo','El resto de la app usa su guardado habitual');cell('v137-snapshot','', '—','Crea o abre un scouting');cell('v137-cloud',cd.connected?'ok':'pending',cd.connected?'Nube conectada':'Nube no conectada',cd.connected?'Sin partido activo · sincronización disponible':'Inicia sesión para sincronizar');cell('v137-sync','',cd.lastWriteAt?time(cd.lastWriteAt):'—',cd.lastWriteAt?age(cd.lastWriteAt):'Sin sincronización');return}
  const mutationPending=lastMutationAt&&(!ld.lastFullAt||Number(ld.lastFullAt)<lastMutationAt), pending=!!ld.commitPending||!!ld.commitBusy||mutationPending;
  if(lastError)cell('v137-local','error','Revisar guardado',lastError);
  else if(pending)cell('v137-local','pending','Protegido · consolidando','journal inmediato · estado completo pendiente');
  else cell('v137-local','ok','Guardado local ✓',lastLocalAt||ld.lastFullAt?`${age(Math.max(lastLocalAt,Number(ld.lastFullAt)||0))}`:'journal activo');
  cell('v137-snapshot',lastSnapshotAt?'ok':'pending',lastSnapshotAt?'Checkpoint ✓':'Checkpoint pendiente',lastSnapshotAt?`${age(lastSnapshotAt)} · actual + anterior`:'se crea automáticamente');
  let cloudState='',cloudMain='',cloudSub='';
  if(!cd.connected){cloudState='';cloudMain='Nube no conectada';cloudSub='guardado local sigue activo'}
  else if(cd.lastSyncError){cloudState='error';cloudMain='Nube pendiente · error';cloudSub=String(cd.lastSyncError).slice(0,160)}
  else if(cd.syncing){cloudState='pending';cloudMain='Sincronizando…';cloudSub='fusionando cambios seguros'}
  else if(cd.dirty){cloudState='pending';cloudMain='Cambios pendientes';cloudSub='cola automática activa'}
  else{cloudState='ok';cloudMain='Nube sincronizada ✓';cloudSub=cd.lastWriteAt?age(cd.lastWriteAt):'sin cambios pendientes'}
  cell('v137-cloud',cloudState,cloudMain,cloudSub);
  const syncAt=Number(cd.lastWriteAt)||Number(localStorage.getItem('v962_last_write_at'))||Date.parse(localStorage.getItem('volleyCloudLastSync')||'')||0;
  cell('v137-sync',syncAt?'ok':'',syncAt?time(syncAt):'—',syncAt?age(syncAt):(cd.connected?'Esperando primera sincronización':'Sin sesión de nube'));
  const header=$('save-indicator');if(header){const value=lastError?'⚠ Guardado local: revisar':pending?'◌ Protegido · guardando…':cd.connected&&cd.dirty?'✓ Local · nube pendiente':cd.connected?'✓ Local + nube':'✓ Guardado local';if(header.textContent!==value)header.textContent=value;}
  const pro=$('v119-save-state');if(pro){const value=lastError?'Revisar guardado':pending?'Consolidando…':cd.connected&&cd.dirty?'Local ✓ · nube pendiente':cd.connected?'Local + nube ✓':'Local ✓';if(pro.textContent!==value)pro.textContent=value;}
  const cockpit=$('v132-save-copy');if(cockpit){const value=lastError?'Guardado ⚠':pending?'Guardando…':cd.connected&&cd.dirty?'Local ✓':cd.connected?'Local + nube ✓':'Local ✓';if(cockpit.textContent!==value)cockpit.textContent=value;}
}
function noteMutation(){lastMutationAt=now();lastError='';saveCount++;render()}
async function periodicSnapshot(force=false,reason='v137-periodic'){
  const m=active();if(!m||snapshotBusy||m.status==='finished'&&!force)return false;const sig=signature(m);if(!force&&sig===lastSnapshotSignature)return false;if(!force&&lastSnapshotAt&&now()-lastSnapshotAt<SNAPSHOT_INTERVAL)return false;
  snapshotBusy=true;try{const ok=await window.scoutV680Backup?.(reason,false);if(ok!==false){lastSnapshotAt=now();lastSnapshotSignature=sig;localStorage.setItem('v137_last_snapshot_at',String(lastSnapshotAt));localStorage.setItem('v137_last_snapshot_sig',lastSnapshotSignature);render();return true}return false}catch(err){console.warn('V13.7 snapshot',err);return false}finally{snapshotBusy=false}
}
async function saveNow(){
  const m=active();if(!m)return alert('No hay un scouting activo.');lastError='';noteMutation();toast('Guardando…','Protegiendo local, checkpoint y nube cuando esté disponible.');
  try{
    if(typeof window.scoutV902Flush==='function')await window.scoutV902Flush();else window.scoutSave?.(false);
    lastLocalAt=now();localStorage.setItem('v137_last_local_at',String(lastLocalAt));
    await periodicSnapshot(true,'v137-manual');
    if(cloudDiag().connected){try{await window.v962ForceSync?.('v137-manual')}catch(err){console.warn('V13.7 manual cloud',err)}}
    render();const cd=cloudDiag();toast('Guardado confirmado ✓',cd.connected&&!cd.dirty?'Local + nube sincronizados':'Copia local y recuperación protegidas');return true;
  }catch(err){lastError=String(err?.message||'Error al consolidar el estado local');console.error('V13.7 save now',err);render();toast('Incidencia de guardado',lastError,true);return false}
}
async function syncNow(){try{toast('Sincronizando…','Fusionando cambios con la nube.');const ok=await window.v962ForceSync?.('v137-button');render();const d=cloudDiag();if(ok===false&&d.connected===false){toast('Nube no conectada','Inicia sesión en la misma cuenta en ambos dispositivos.',true);return false}toast(d.lastSyncError?'Error de nube':d.dirty?'Sincronización pendiente':'Nube al día ✓',d.lastSyncError?String(d.lastSyncError):d.dirty?'Los datos locales están protegidos y se reintentará la nube.':'No hay cambios pendientes.',!!d.lastSyncError);return ok}catch(err){toast('Error de sincronización',String(err?.message||err),true);return false}}
function openRecovery(){try{window.scoutV892OpenRecoveryCenter?.()}catch(err){console.error(err)}}
function installHooks(){
  const baseSave=window.scoutSave;if(typeof baseSave==='function'&&!baseSave.__v137){const wrapped=function(...args){noteMutation();try{return baseSave.apply(this,args)}catch(err){lastError=String(err?.message||err);render();throw err}};wrapped.__v137=true;window.scoutSave=wrapped;try{scoutSave=wrapped}catch(_){} }
  const baseFlush=window.scoutV902Flush;if(typeof baseFlush==='function'&&!baseFlush.__v137){const wrapped=async function(...args){try{const out=await baseFlush.apply(this,args);lastLocalAt=now();localStorage.setItem('v137_last_local_at',String(lastLocalAt));lastError='';render();return out}catch(err){lastError=String(err?.message||err);render();throw err}};wrapped.__v137=true;window.scoutV902Flush=wrapped}
  const baseBackup=window.scoutV680Backup;if(typeof baseBackup==='function'&&!baseBackup.__v137){const wrapped=async function(...args){const out=await baseBackup.apply(this,args);if(out!==false){lastSnapshotAt=now();lastSnapshotSignature=signature();localStorage.setItem('v137_last_snapshot_at',String(lastSnapshotAt));localStorage.setItem('v137_last_snapshot_sig',lastSnapshotSignature);render()}return out};wrapped.__v137=true;window.scoutV680Backup=wrapped}
  const baseAll=window.v119SaveAll;if(typeof baseAll==='function'&&!baseAll.__v137){const wrapped=async function(...args){noteMutation();const out=await baseAll.apply(this,args);if(out!==false){lastLocalAt=now();localStorage.setItem('v137_last_local_at',String(lastLocalAt));lastError=''}render();return out};wrapped.__v137=true;window.v119SaveAll=wrapped;if(window.VC_V119)window.VC_V119.save=wrapped}
}
function verifyLocal(){const d=localDiag();if(d.lastFullAt&&Number(d.lastFullAt)>lastLocalAt){lastLocalAt=Number(d.lastFullAt);localStorage.setItem('v137_last_local_at',String(lastLocalAt));lastError=''}if(lastMutationAt&&now()-lastMutationAt>6000&&!d.commitPending&&!d.commitBusy&&(!d.lastFullAt||Number(d.lastFullAt)<lastMutationAt)&&!lastError)lastError='El estado completo no se ha consolidado todavía';render()}
function boot(){installHooks();ensureUI();try{window.MatchState?.subscribe?.(()=>{render();setTimeout(()=>periodicSnapshot(false,'v137-state'),1200)})}catch(_){};window.addEventListener('online',()=>{render();setTimeout(()=>syncNow(),900)});window.addEventListener('offline',render);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){try{window.scoutV902Flush?.()}catch(_){} }else render()});setInterval(verifyLocal,CHECK_INTERVAL);setInterval(()=>periodicSnapshot(false,'v137-heartbeat'),SNAPSHOT_INTERVAL);setTimeout(()=>{render();periodicSnapshot(false,'v137-startup')},500)}
window.v137SaveNow=saveNow;window.v137SyncNow=syncNow;window.v137OpenRecovery=openRecovery;
window.VC_SAVE_STATE={version:VERSION,render,saveNow,syncNow,snapshot:periodicSnapshot,diagnostics:()=>({version:VERSION,activeMatchId:Number(active()?.id)||null,lastMutationAt,lastLocalAt,lastSnapshotAt,lastError,saveCount,local:localDiag(),cloud:cloudDiag(),snapshotIntervalSeconds:SNAPSHOT_INTERVAL/1000,journalImmediate:true,offlineQueue:true})};
try{if(window.MatchState){window.MatchState.version=VERSION;window.MatchState.schema='vc.match-state/13.7'}}catch(_){}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
