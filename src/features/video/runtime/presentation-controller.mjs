/* Presentation and REC delegation: no new recorder or storage ownership. */
export function createVideoPresentationController({root,studio,controls,state,$,ctx,feedback,update,captureDiagnostics,recordDiagnostics}){
 function paint(){
  const d=captureDiagnostics(),r=recordDiagnostics(),running=!!d.running,starting=!!d.starting||state.busy;
  const on=studio.dataset.vc183View==='delay'?'delay':'live';
  controls.querySelectorAll('[data-vc183-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vc183View===on)));
  const put=(id,text)=>{const el=$(id);if(el&&el.textContent!==String(text))el.textContent=String(text)};
  put('vc183-capture-state',running?'En directo':starting?'Conectando…':'Sin iniciar');
  const span=Number(d.buffered)||0,delay=Number(d.delaySeconds)||10;
  put('vc183-buffer-state',running?`${Math.round(span)} s disponibles · −${delay} s`:'Sin búfer');
  put('vc183-status',state.screen==='biblioteca'?'Videoteca local':state.screen==='clips'?'Clips Studio':state.screen==='revision'?'Revisión de vídeo':running?'Cámara activa':starting?'Conectando cámara':'Cámara detenida');
  studio.dataset.vc183Capturing=String(running||r.active||r.stopping);
  $('vc183-start').disabled=running||starting||!!r.stopping;$('vc183-stop').disabled=!running&&!starting||r.active||r.stopping;
  const originalRecStart=$('vc-rec34-strip-start'),originalRecStop=$('vc-rec34-strip-stop');
  $('vc183-rec-start').disabled=!originalRecStart||originalRecStart.disabled;
  $('vc183-rec-stop').disabled=!originalRecStop||originalRecStop.disabled;
  $('vc183-add-marker').disabled=!r.active;
  put('vc183-rec-status',r.active?(r.paused?'REC en pausa':'● Grabando'):(r.stopping?'Guardando archivo…':'REC detenido'));
  $('vc183-start').textContent=starting?'Conectando…':'▶ Iniciar Live + Delay';
  const source=$('vc183-source-select');source.disabled=running||starting||!!r.stopping;
  if(!source.disabled){const original=$('live-delay-source')?.value||'local';if(source.value!==original)source.value=original}
  for(const b of controls.querySelectorAll('[data-vc183-seconds]'))b.setAttribute('aria-pressed',String(Number(b.dataset.vc183Seconds)===delay));
  state.updates++;
 }
 function recordingAction(id){
  if(id==='vc183-rec-start'){$('vc-rec34-strip-start')?.click();update();return true}
  if(id==='vc183-rec-stop'){$('vc-rec34-strip-stop')?.click();update();return true}
  if(id==='vc183-add-marker'){
   const label=ctx()==='entrenamiento'?'Ejercicio de entrenamiento':'Momento de partido';
   if(typeof root.vcRecordingAddMarker==='function')root.vcRecordingAddMarker(label);
   else feedback('El grabador no permite marcar el momento.',true);
   return true;
  }
  return false;
 }
 return {paint,recordingAction};
}
