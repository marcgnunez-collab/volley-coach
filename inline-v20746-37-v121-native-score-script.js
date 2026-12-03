
(()=>{
'use strict';
const VERSION='12.1.0';
const $=id=>document.getElementById(id), arr=v=>Array.isArray(v)?v:[];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function active(){try{return window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||window.VC_SCOUT_CORE?.getActive?.()||null}catch(_){return null}}
function setOf(m=active()){try{return window.VC_SCOUT_CORE?.getSet?.(m)||(m?.sets||[]).find(s=>Number(s.number)===Number(m.currentSet))||null}catch(_){return null}}
function teamName(){try{return window.VC_SCOUT_VIDEO_BRIDGE?.teamName?.()||'Nuestro equipo'}catch(_){return'Nuestro equipo'}}
function setsScore(m){let us=0,opponent=0;arr(m?.sets).forEach(s=>{if(!s.finished)return;if(Number(s.scoreUs)>Number(s.scoreOpponent))us++;else if(Number(s.scoreOpponent)>Number(s.scoreUs))opponent++});return{us,opponent}}
function saveState(){try{if(typeof window.scoutSave==='function')window.scoutSave(false);else window.VC_SCOUT_VIDEO_BRIDGE?.save?.()}catch(e){console.warn('V12.1 save',e)}try{window.v900Render?.();window.v120RenderManagement?.()}catch(_){ }setTimeout(render,0)}
/* V20.5.58 · Observe the existing save call: never rewrite, retry or claim cloud delivery. */
const localSaveReceiptStats={attempts:0,completed:0,pending:0,failed:0,unverified:0,journalIssues:0,lastState:'unverified',lastOperation:'none',readbackChecks:0,readbackMatched:0,readbackDifferent:0,readbackMissing:0,readbackInvalid:0,readbackSkipped:0,lastReadback:'unverified'};
let localSaveReceiptShown=0;
function journalFailures(){try{return window.scoutV902PerformanceDiagnostics?.()?.journalFailures}catch(_){return undefined}}
/* Defer the heavy full-state read until idle; never block an accepted native point. */
function scheduleLocalReadback(sequence){
  const api=window.VC_LOCAL_READBACK_20559;
  if(api?.VERSION!=='20.5.59'||typeof api.capture!=='function'||typeof api.verify!=='function')return;
  const match=active();let teamId,snapshot;
  try{teamId=window.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.();snapshot=api.capture(match)}catch(_){return}
  if(!match||!snapshot||typeof teamId!=='string'){
    if(sequence===localSaveReceiptStats.attempts){
      localSaveReceiptStats.readbackSkipped++;localSaveReceiptStats.lastReadback='unverified';
      const label=$('v121-local-save-status');if(label){label.dataset.state='unverified';
        label.textContent='Lectura local no disponible para este partido · diario y nube sin confirmar';}
    }
    return;
  }
  localSaveReceiptStats.lastReadback='pending';
  const check=()=>{
    if(sequence!==localSaveReceiptStats.attempts||active()!==match)return;
    try{
      if(window.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()!==teamId||api.capture(match)!==snapshot)return;
      if(typeof window.localStorage?.getItem!=='function')return;
      const raw=window.localStorage.getItem('volleyCoachStateV43');
      const proof=api.verify({raw,snapshot,matchId:match.id,teamId,
        unpack:window.VC_STORAGE_QUOTA_1531?.unpack});
      if(sequence!==localSaveReceiptStats.attempts||active()!==match)return;
      const state=proof?.state;
      if(!['matched','different','missing','invalid','unverified','too-large'].includes(state))return;
      localSaveReceiptStats.readbackChecks++;
      localSaveReceiptStats.lastReadback=state;
      if(state==='matched')localSaveReceiptStats.readbackMatched++;
      else if(state==='different')localSaveReceiptStats.readbackDifferent++;
      else if(state==='missing')localSaveReceiptStats.readbackMissing++;
      else if(state==='invalid')localSaveReceiptStats.readbackInvalid++;
      else localSaveReceiptStats.readbackSkipped++;
      const label=$('v121-local-save-status');if(!label)return;
      const messages={matched:'Lectura local verificada: partido coincide',
        different:'La copia local no coincide · exporta JSON y revisa recuperación',
        missing:'No se encontró el partido en la copia local · exporta JSON',
        invalid:'La copia local no se pudo interpretar · exporta JSON',
        unverified:'Lectura local sin confirmar','too-large':'Lectura omitida para no ralentizar el scouting'};
      label.dataset.state=state==='matched'?'completed':
        ['different','missing','invalid'].includes(state)?'failed':'unverified';
      label.textContent=messages[state]+' · diario y nube sin confirmar';
      label.title='Comparación exacta del partido con el estado local leído en esta sesión. No confirma disco tras reinicio, IndexedDB ni entrega remota.';
    }catch(_){localSaveReceiptStats.lastReadback='unverified'}
  };
  if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(check,{timeout:350});
  else setTimeout(check,0);
}
function showLocalSaveReceipt(receipt,reason,sequence){
  if(receipt.local==='completed')localSaveReceiptStats.completed++;
  else if(receipt.local==='pending')localSaveReceiptStats.pending++;
  else if(receipt.local==='failed')localSaveReceiptStats.failed++;
  else localSaveReceiptStats.unverified++;
  if(receipt.journal==='issue-observed')localSaveReceiptStats.journalIssues++;
  if(sequence<localSaveReceiptShown)return;
  localSaveReceiptShown=sequence;
  localSaveReceiptStats.lastState=receipt.local;
  localSaveReceiptStats.lastOperation=reason;
  localSaveReceiptStats.lastReadback='unverified';
  const label=$('v121-local-save-status');if(!label)return;
  const messages={completed:'Guardado principal completado',pending:'Guardado principal en cola',
    failed:'Error en el guardado principal · exporta una copia JSON',
    unverified:'Guardado principal sin confirmar · revisa las copias'};
  label.dataset.state=receipt.local;
  label.textContent=messages[receipt.local]+' · diario y nube sin confirmar'+
    (receipt.journal==='issue-observed'?' · incidencia de diario detectada':'');
  label.title='Estado de la escritura principal de este comando, no una prueba de lectura posterior, diario IndexedDB ni recepción en otro dispositivo.';
}
async function protect(reason){
  const sequence=++localSaveReceiptStats.attempts,before=journalFailures();
  let path='unavailable',outcome,error=false;
  try{
    if(typeof window.scoutV902Flush==='function'){path='full-flush';outcome=await window.scoutV902Flush()}
    else if(typeof window.scoutV680Backup==='function'){path='legacy-backup';outcome=await window.scoutV680Backup(reason,false)}
  }catch(_){error=true;console.warn('V12.1 · Guardado local no confirmado')}
  const input={path,outcome,error,journalFailuresBefore:before,journalFailuresAfter:journalFailures()};
  let receipt;
  try{receipt=window.VC_LOCAL_SAVE_20558?.classify?.(input)}catch(_){/* The native writer is still authoritative. */}
  if(!receipt||!['completed','pending','failed','unverified'].includes(receipt.local))
    receipt={local:error?'failed':'unverified',journal:'not-confirmed',cloud:'not-confirmed',source:path};
  showLocalSaveReceipt(receipt,reason,sequence);
  if(receipt.local==='completed'&&path==='full-flush')scheduleLocalReadback(sequence);
  return receipt;
}
window.VC_LOCAL_SAVE_RECEIPT_DIAGNOSTICS_20558=()=>Object.freeze({...localSaveReceiptStats,version:'20.5.58',cloud:'not-confirmed'});
function ensureControl(){
  const host=$('v120-match-management');if(!host||$('v121-live-control'))return;
  const node=document.createElement('div');node.id='v121-live-control';node.className='v121-live-control';node.innerHTML=`
    <div class="v121-live-summary"><div class="v121-live-team"><span>NUESTRO EQUIPO</span><b id="v121-us-name">Equipo</b></div><div class="v121-live-score"><strong id="v121-score">0–0</strong><small id="v121-score-meta">SET 1 · 0–0 sets</small></div><div class="v121-live-team"><span>RIVAL</span><b id="v121-op-name">Rival</b></div></div>
    <div class="v121-rally-context"><div><span>RALLY</span><b id="v121-rally">1</b><small id="v121-actions">0 acciones</small></div><div><span>SAQUE / FASE</span><b id="v121-service">NUESTRO</b><small id="v121-phase">K2 · Break</small></div><div><span>ROTACIÓN</span><b id="v121-rotation">R1</b><small id="v121-op-rotation">Rival R1</small></div></div>
    <div class="v121-score-actions"><button class="ours" onclick="v121AwardPoint('ours')"><b>+1</b>PUNTO NUESTRO</button><button class="undo" onclick="v121UndoRally()"><b>↶</b>DESHACER</button><button class="opponent" onclick="v121AwardPoint('opponent')"><b>+1</b>PUNTO RIVAL</button><div class="tools"><button onclick="v121OpenRallyEditor()">Editar rallies</button><button onclick="v120OpenFinishSet()">Finalizar set</button><button class="primary" onclick="v121OpenNewSet()">+ Nuevo set</button></div><small class="v121-local-save-status" id="v121-local-save-status" data-state="unverified" role="status" aria-live="polite">Guardado local todavía sin comprobar</small></div>`;
  host.insertAdjacentElement('afterend',node);
}
function render(){
  ensureControl();const m=active(),s=setOf(m),box=$('v121-live-control');if(!box)return;box.style.display=m&&s?'grid':'none';if(!m||!s)return;
  const ss=setsScore(m),rallies=arr(s.rallies).length,actions=arr(m.liveRally?.actions).length;
  $('v121-us-name').textContent=teamName();$('v121-op-name').textContent=m.opponent||'Rival';$('v121-score').textContent=`${Number(s.scoreUs)||0}–${Number(s.scoreOpponent)||0}`;$('v121-score-meta').textContent=`SET ${s.number} · ${ss.us}–${ss.opponent} sets`;
  $('v121-rally').textContent=String(rallies+1);$('v121-actions').textContent=`${actions} ${actions===1?'acción':'acciones'}`;$('v121-service').textContent=m.servingTeam==='opponent'?'RIVAL':'NUESTRO';$('v121-phase').textContent=m.servingTeam==='opponent'?'K1 · Side-out':'K2 · Break Point';$('v121-rotation').textContent=`R${Number(m.rotationNo)||1}`;$('v121-op-rotation').textContent=`Rival R${Number(m.opponentRotationNo)||1}`;
}
window.v121AwardPoint=async function(winner){
  winner=winner==='opponent'?'opponent':'ours';const m=active(),s=setOf(m);if(!m||!s)return alert('No hay un set abierto.');if(m.status==='finished'||s.finished)return alert('El set está cerrado. Crea el siguiente set para continuar.');
  const before=`${Number(s.scoreUs)||0}-${Number(s.scoreOpponent)||0}`;try{const fn=window.scoutAwardPoint;if(typeof fn!=='function')throw new Error('Motor de puntos no disponible');const ok=fn(winner);if(ok===false){render();return false}await protect('v121-point');render();const box=$('v121-live-control');box?.classList.remove('v121-flash');void box?.offsetWidth;box?.classList.add('v121-flash');return true}catch(e){console.error('V12.1 point',e);alert(`No se ha podido registrar el punto desde ${before}. El estado anterior sigue protegido.`);return false}
};
window.v121UndoRally=async function(){const m=active(),s=setOf(m);if(!m||!s)return alert('No hay un scouting activo.');if(!arr(s.rallies).length)return alert('No hay rallies cerrados para deshacer.');if(!confirm('¿Deshacer el último rally cerrado y devolver sus acciones al rally actual?'))return false;try{await protect('v121-before-undo');const ok=window.scoutUndoRally?.();if(ok===false){render();return false}await protect('v121-after-undo');render();return true}catch(e){console.error('V12.1 undo',e);alert('No se ha podido deshacer el rally.');return false}};
window.v121OpenRallyEditor=function(){const m=active();if(!m)return alert('No hay un scouting activo.');try{const ok=window.v901OpenRallyEditor?.();if(ok===false)return false;const sub=$('v901-editor-subtitle');if(sub)sub.textContent=`${teamName()} vs ${m.opponent||'Rival'} · corrige acciones; marcador, ganador y rotaciones quedan protegidos.`;return true}catch(e){console.error(e);alert('No se ha podido abrir el editor profesional de rallies.');return false}};
window.v121OpenNewSet=function(){const m=active(),s=setOf(m);if(!m||!s)return alert('No hay un scouting activo.');if(m.status==='finished')return alert('El partido está finalizado. Edita el resultado final si necesitas corregirlo.');const next=Number(s.number)+1,score=setsScore(m);$('v121-new-set-title').textContent=`Preparar Set ${next}`;$('v121-set-serving').value=m.servingTeam==='opponent'?'opponent':'ours';$('v121-set-rotation').value=String(Number(m.rotationNo)||1);$('v121-set-op-rotation').value=String(Number(m.opponentRotationNo)||1);$('v121-set-summary').innerHTML=`<div><span>SET ACTUAL</span><b>S${s.number} · ${Number(s.scoreUs)||0}–${Number(s.scoreOpponent)||0}</b></div><div><span>SETS</span><b>${score.us}–${score.opponent}</b></div><div><span>RALLIES</span><b>${arr(s.rallies).length}</b></div><div><span>SIGUIENTE</span><b>Set ${next}</b></div>`;const notice=$('v121-set-notice');if(arr(m.liveRally?.actions).length){notice.innerHTML=`Hay <strong>${arr(m.liveRally.actions).length}</strong> acciones en el rally actual. Debes cerrar o corregir ese rally antes de cambiar de set.`;notice.style.borderLeftColor='#c75151'}else if(!s.finished){notice.innerHTML=`El Set ${s.number} todavía no está cerrado. Usa <strong>Finalizar set</strong> antes de crear el Set ${next}.`;notice.style.borderLeftColor='#d28a31'}else{notice.innerHTML=`Se conservarán todos los rallies, estadísticas, vídeo y eventos del Set ${s.number}. El Set ${next} empezará a <strong>0–0</strong>.`;notice.style.borderLeftColor='#315f84'}$('v121-new-set-modal')?.classList.add('open')};
window.v121CloseNewSet=()=> $('v121-new-set-modal')?.classList.remove('open');
window.v121StartNewSet=async function(){const m=active(),s=setOf(m);if(!m||!s)return;if(arr(m.liveRally?.actions).length)return alert('Cierra o corrige el rally actual antes de iniciar otro set.');if(!s.finished)return alert(`Finaliza primero el Set ${s.number}.`);const score=setsScore(m);if(score.us>=3||score.opponent>=3)return alert('El partido ya tiene un ganador por sets. Usa Resultado final para cerrarlo o corregirlo.');const nextNo=Number(s.number)+1;let next=arr(m.sets).find(x=>Number(x.number)===nextNo);if(!next){next=typeof scoutEmptySet==='function'?scoutEmptySet(nextNo):{number:nextNo,scoreUs:0,scoreOpponent:0,finished:false,winner:null,rallies:[],startedAt:new Date().toISOString(),endedAt:null};m.sets.push(next)}m.currentSet=nextNo;m.status='live';m.endedAt=null;m.servingTeam=$('v121-set-serving').value==='opponent'?'opponent':'ours';m.rotationNo=Math.min(6,Math.max(1,Number($('v121-set-rotation').value)||1));m.opponentRotationNo=Math.min(6,Math.max(1,Number($('v121-set-op-rotation').value)||1));if(m.manualFinalResult?.active)m.manualFinalResult={...m.manualFinalResult,active:false,clearedAt:new Date().toISOString()};try{scoutResetLiveRally?.(m)}catch(_){m.liveRally={id:Date.now(),actions:[],startedAt:new Date().toISOString(),startSnapshot:null}};try{scoutClockResume?.(m)}catch(_){ }saveState();await protect('v121-new-set');v121CloseNewSet();if($('v121-set-review-lineup')?.checked)setTimeout(()=>window.v119OpenLineup?.(),70);else setTimeout(()=>window.v900SetPhase?.('scout'),70);render();return true};
/* Route all historical user entry points to the professional V12.1 controls. */
window.v954OpenNewSet=window.v121OpenNewSet;
if(window.VC_SCOUT_CORE){window.VC_SCOUT_CORE.version=VERSION;window.VC_SCOUT_CORE.newSet=window.v121OpenNewSet;window.VC_SCOUT_CORE.openRallyEditor=window.v121OpenRallyEditor;window.VC_SCOUT_CORE.professionalPoint=window.v121AwardPoint;window.VC_SCOUT_CORE.professionalUndo=window.v121UndoRally}
try{const base=window.v900Render;if(typeof base==='function'&&!base.__v121){const wrapped=function(...args){const out=base.apply(this,args);render();return out};wrapped.__v121=true;window.v900Render=wrapped}}catch(_){ }
try{const base=window.scoutSave;if(typeof base==='function'&&!base.__v121){const wrapped=function(...args){const out=base.apply(this,args);setTimeout(render,0);return out};wrapped.__v121=true;window.scoutSave=wrapped}}catch(_){ }
document.addEventListener('DOMContentLoaded',()=>{document.body.classList.add('v121-native-score');ensureControl();render()});
window.VC_V121={version:VERSION,render,point:window.v121AwardPoint,undo:window.v121UndoRally,newSet:window.v121OpenNewSet,rallyEditor:window.v121OpenRallyEditor};
})();
