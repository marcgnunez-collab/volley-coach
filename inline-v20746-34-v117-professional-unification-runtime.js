
(()=>{
'use strict';
const VERSION='16.0.3.0.1-live-review-fix', $=id=>document.getElementById(id);
let reviewSource='local', reviewCapture=null, refreshTimer=null, reviewStarting=false, reviewModalReturn=null;
function setSaveState(text,kind='') {const el=$('v117-pro-save-state');if(!el)return;el.textContent=text;el.className='v117-save-state'+(kind?' '+kind:'')}
window.v117ProSave=async function(){
  const m=typeof scoutActive==='function'?scoutActive():null;
  if(!m){setSaveState('SIN PARTIDO ACTIVO','bad');return false}
  setSaveState('GUARDANDO TODO…','busy');
  try{
    try{if(typeof scoutSave==='function')scoutSave(false)}catch(_){ }
    let ok=true;
    if(typeof window.v950ForceSave==='function')ok=await window.v950ForceSave();
    else if(typeof window.scoutV902Flush==='function')ok=await window.scoutV902Flush();
    try{if(typeof window.scoutV893CheckpointAll==='function')await window.scoutV893CheckpointAll(false,'manual',true)}catch(err){console.warn('V11.7 checkpoint',err)}
    try{window.v800Render?.();window.v900Render?.();window.scoutRenderHome?.()}catch(_){ }
    setSaveState(ok===false?'LOCAL PROTEGIDO · NUBE PENDIENTE':'GUARDADO COMPLETO ✓',ok===false?'busy':'ok');
    return ok!==false;
  }catch(err){console.error('V11.7 pro save',err);setSaveState('ERROR DE GUARDADO','bad');return false}
};
window.v117FinalizeAndSave=async function(){
  const ok=await window.v117ProSave();
  if(!ok&&!confirm('No se ha podido confirmar el guardado en nube. ¿Finalizar igualmente con la copia local protegida?'))return;
  return window.scoutV6102FinalizeAndExit?.();
};
window.v117FocusProCode=function(){
  const input=$('v800-code');
  try{window.v112MatchTab?.('live')}catch(_){ }
  if(input){input.focus();input.select?.();return}
  window.v901OpenCodes?.();
};
window.v117OpenVideoReview=function(){
  try{showView('scout-video-hub',typeof botonVista==='function'?botonVista('scout-video-hub'):null)}catch(_){ }
  setTimeout(()=>{try{window.v780Render?.()}catch(_){ }},0);
};

function delayDiag(){try{return window.liveDelayDiagnostics?.()||{}}catch(_){return{}}}
function updateReviewLiveState(){
  const d=delayDiag(),box=document.querySelector('.v117-review-live-state'),copy=$('v117-review-live-copy');
  box?.classList.toggle('on',!!d.running);if(copy)copy.textContent=d.running?`Cámara activa · ${Math.round(Number(d.actualDelay??d.delaySeconds)||0)} s delay`:(d.starting||reviewStarting?'Conectando cámara…':'Cámara detenida');
  if(reviewSource==='delay'&&$('v117-review-delay-label'))$('v117-review-delay-label').textContent=`${Math.round(Number(d.delaySeconds)||30)} s`;
  const liveStart=$('v117-review-live-start'),liveStop=$('v117-review-live-stop'),sourceSelect=$('v117-review-live-source-select');
  const pending=!!d.starting||reviewStarting;
  liveStart?.classList.toggle('hidden',!!d.running);
  liveStop?.classList.toggle('hidden',!d.running&&!pending);
  if(liveStart){liveStart.disabled=pending;liveStart.textContent=pending?'Conectando…':'▶ Iniciar LIVE'}
  if(liveStop){liveStop.disabled=false;liveStop.textContent=d.running?'■ Detener cámara y delay':'Cancelar inicio'}
  if(sourceSelect){sourceSelect.disabled=!!d.running||pending;const selected=$('live-delay-source')?.value||'local';if(sourceSelect.value!==selected)sourceSelect.value=selected}
}
function cleanCapture(){try{reviewCapture?.getTracks?.().forEach(t=>t.stop())}catch(_){ }reviewCapture=null}
function setReviewStreamFrom(sourceEl,mode){
  const target=$('v117-review-stream');if(!target||!sourceEl)return false;
  try{
    if(mode==='live'&&sourceEl.srcObject){
      if(target.srcObject!==sourceEl.srcObject){cleanCapture();try{target.pause()}catch(_){ }target.srcObject=sourceEl.srcObject}
      target.play().catch(()=>{});return true
    }
    if(mode==='delay'&&reviewCapture&&target.srcObject===reviewCapture&&reviewCapture.getVideoTracks?.().some(t=>t.readyState==='live')){target.play().catch(()=>{});return true}
    cleanCapture();try{target.pause()}catch(_){ }target.srcObject=null;
    const cap=sourceEl.captureStream?.()||sourceEl.mozCaptureStream?.();
    if(cap){reviewCapture=cap;target.srcObject=cap;target.play().catch(()=>{});return true}
  }catch(err){console.warn('V11.7 review mirror',err)}
  return false;
}
function refreshReviewStream(){
  updateReviewLiveState();if(!['live','delay'].includes(reviewSource))return;
  const d=delayDiag(),empty=$('v780-video-empty'),target=$('v117-review-stream'),badge=$('v117-review-stream-badge');
  if(!d.running){if(target)target.classList.add('hidden');if(badge)badge.classList.add('hidden');if(empty){empty.classList.remove('hidden');empty.innerHTML=reviewSource==='live'?'<b>Cámara LIVE detenida</b><span>Selecciona una fuente y pulsa «Iniciar LIVE» encima del reproductor.</span>':'<b>Live Delay no está iniciado</b><span>Pulsa «Configurar / iniciar» para conectar cámara local o móvil.</span>'}return}
  const sourceEl=$(reviewSource==='delay'?'live-delay-delayed':'live-delay-live');
  const ok=setReviewStreamFrom(sourceEl,reviewSource);
  if(ok){target?.classList.remove('hidden');badge?.classList.remove('hidden');if(badge){badge.textContent=reviewSource==='delay'?`DELAY −${Math.round(Number(d.delaySeconds)||0)} s`:'LIVE';badge.classList.toggle('delay',reviewSource==='delay')}empty?.classList.add('hidden')}
  else if(empty){empty.classList.remove('hidden');empty.innerHTML='<b>Monitor activo</b><span>Este navegador no permite duplicar esta señal. Abre Live Delay para verla sin detener la captura.</span>'}
}
function setReviewMode(mode,interactive=true){
  reviewSource=mode;try{localStorage.setItem('volley_v117_review_source',mode)}catch(_){ }
  ['live','delay','youtube','local'].forEach(x=>$('v117-review-source-'+x)?.classList.toggle('active',x===mode));
  const label=$('v117-review-source-label'),copy=$('v117-review-source-copy'),tools=$('v117-review-delay-tools'),liveTools=$('v117-review-live-tools'),stream=$('v117-review-stream'),badge=$('v117-review-stream-badge'),player=$('v780-player-video'),yt=$('v782-youtube-wrap');
  const meta={live:['LIVE','Cámara en directo mientras analizas y codificas.'],delay:['DELAY','Revisión con retraso sin detener la captura.'],youtube:['YOUTUBE','Vídeo online con timeline, filtros y playlists.'],local:['ARCHIVO','Vídeo guardado para revisar, sincronizar y crear clips.']}[mode];
  if(label)label.textContent=meta[0];if(copy)copy.textContent=meta[1];tools?.classList.toggle('hidden',mode!=='delay');liveTools?.classList.toggle('hidden',mode!=='live');
  const streamMode=mode==='live'||mode==='delay';document.body.classList.toggle('v117-review-stream-mode',streamMode);
  if(streamMode){player?.classList.add('hidden');yt?.classList.add('hidden');refreshReviewStream();clearInterval(refreshTimer);refreshTimer=setInterval(refreshReviewStream,1500)}
  else{
    clearInterval(refreshTimer);refreshTimer=null;cleanCapture();stream?.classList.add('hidden');badge?.classList.add('hidden');
    if(mode==='local'){yt?.classList.add('hidden');player?.classList.remove('hidden');try{window.v780Render?.()}catch(_){ }if(!$('v780-player-video')?.src)$('v780-video-empty')?.classList.remove('hidden')}
    if(mode==='youtube'){player?.classList.add('hidden');if(interactive)window.v782OpenYouTubeDialog?.()}
  }
  updateReviewLiveState();
}
window.v117ReviewSetSource=mode=>setReviewMode(mode,true);
function reviewFeedback(message){const el=$('v117-review-live-feedback');if(el)el.textContent=message}
function reviewOpenSettings(returnTo){reviewModalReturn=returnTo||'live';$('v117-review-back-to-video')?.classList.remove('hidden');return window.openLiveDelay?.('scouting')}
window.v117ReviewChooseLiveSource=function(value){
  const d=delayDiag();if(d.running||d.starting||reviewStarting){updateReviewLiveState();return}
  const selected=value==='remote'?'remote':'local',source=$('live-delay-source');
  if(source){source.value=selected;try{window.vcRemoteSourceChanged?.(selected)}catch(err){console.warn('Video Review camera source',err)}}
  reviewFeedback(selected==='remote'?'Conecta el móvil mediante «Configurar / conectar móvil» antes de iniciar LIVE.':'Cámara local preparada. Pulsa «Iniciar LIVE» y acepta el permiso del navegador.');
  updateReviewLiveState();
};
window.v117ReviewConfigureLive=()=>reviewOpenSettings('live');
window.v117ReviewStartLive=async function(){
  const d=delayDiag();if(d.running){refreshReviewStream();return true}
  if(reviewStarting||d.starting)return false;
  const mode=$('v117-review-live-source-select')?.value==='remote'?'remote':'local';
  const source=$('live-delay-source');if(source&&source.value!==mode)window.v117ReviewChooseLiveSource(mode);
  if(mode==='remote'&&!window.VC_REMOTE_CAMERA?.getStream?.()?.getVideoTracks?.().some(t=>t.readyState==='live')){
    reviewFeedback('Móvil sin señal. Abriendo la configuración para conectar por QR.');
    await reviewOpenSettings('live');return false;
  }
  if(typeof window.startLiveDelay!=='function'){reviewFeedback('El módulo de vídeo todavía no está disponible. Recarga la aplicación.');return false}
  reviewStarting=true;reviewFeedback('Conectando cámara…');updateReviewLiveState();
  try{
    await window.startLiveDelay();
    const active=!!delayDiag().running;
    if(active){reviewFeedback('LIVE activo. Puedes revisar la señal y cambiar a Delay sin detener la cámara.');refreshReviewStream()}
    else{const error=$('live-delay-support')?.textContent?.trim();reviewFeedback(error||'No se pudo iniciar la cámara. Comprueba permisos y conexión.');refreshReviewStream()}
    return active;
  }catch(err){console.error('Video Review LIVE start',err);reviewFeedback('No se pudo iniciar LIVE: '+String(err?.message||err));return false}
  finally{reviewStarting=false;updateReviewLiveState()}
};
window.v117ReviewStopLive=function(){
  if(typeof window.stopLiveDelay==='function'){window.stopLiveDelay();reviewFeedback('Captura y búfer de Delay detenidos. Puedes iniciar LIVE nuevamente.');refreshReviewStream()}
};
window.v117ReviewBackToVideo=function(){
  const returnTo=reviewModalReturn||'live';reviewModalReturn=null;
  // Do NOT call closeLiveDelay(): that action intentionally stops the capture.
  $('live-delay-modal')?.classList.remove('open');$('v117-review-back-to-video')?.classList.add('hidden');
  try{window.v11Navigate?.('video')}catch(_){try{window.showView?.('scout-video-hub')}catch(__){}}
  setReviewMode(returnTo,false);
};
// If the user explicitly closes the setup dialog, preserve the established stop behavior
// and ensure that an unrelated future opening does not inherit the Review return button.
$('live-delay-modal')?.addEventListener('click',event=>{
  if(event.target?.id==='live-delay-modal'||event.target?.closest?.('button.modal-close')){
    reviewModalReturn=null;$('v117-review-back-to-video')?.classList.add('hidden');
  }
});
window.v117ReviewDelay=async function(sec){try{window.liveDelaySetDelay?.(sec)}catch(_){ }if($('v117-review-delay-label'))$('v117-review-delay-label').textContent=`${sec} s`;const d=delayDiag();if(!d.running)await reviewOpenSettings('delay');else refreshReviewStream()};
window.v117ReviewConfigureDelay=()=>reviewOpenSettings('delay');
window.v117ReviewReturnLive=function(){setReviewMode('live')};
window.v117ReviewReturnDelay=function(){try{window.liveDelayReturn?.()}catch(_){ }setReviewMode('delay')};
window.v117ReviewDelayJump=d=>{if(reviewSource!=='delay')setReviewMode('delay');window.liveDelayJump?.(d)};
window.v117ReviewDelayToggle=()=>window.liveDelayTogglePause?.();
window.v117ReviewFullscreen=function(){const f=$('v780-video-frame');if(!f)return;if(document.fullscreenElement)document.exitFullscreen?.();else f.requestFullscreen?.()};
window.v117ReviewOrientation=function(mode){const f=$('v780-video-frame');if(f)f.dataset.v117Orientation=mode||'horizontal';try{localStorage.setItem('volley_v117_review_orientation',mode||'horizontal')}catch(_){ }};

/* Keep the professional save status in sync with the real durability layer. */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){const m=typeof scoutActive==='function'?scoutActive():null;if(m)setSaveState('AUTOGUARDADO ACTIVO','')}});
setInterval(()=>{if(document.visibilityState==='visible'&&document.getElementById('scout-video-hub')?.classList.contains('active'))updateReviewLiveState()},2500);
setTimeout(()=>{
  let src='local',ori='horizontal';try{src=localStorage.getItem('volley_v117_review_source')||'local';ori=localStorage.getItem('volley_v117_review_orientation')||'horizontal'}catch(_){ }
  if($('v117-review-orientation'))$('v117-review-orientation').value=ori;window.v117ReviewOrientation(ori);setReviewMode(['live','delay','youtube','local'].includes(src)?src:'local',false);
},0);
window.VC_V117_PRO={version:VERSION,save:window.v117ProSave,reviewSource:()=>reviewSource,diagnostics:()=>({version:VERSION,reviewSource,liveDelay:delayDiag(),classicReturnButtons:[...document.querySelectorAll('#scout-match-mode button')].filter(b=>String(b.getAttribute('onclick')||'').includes("showView('scouting'")).length})};
})();
