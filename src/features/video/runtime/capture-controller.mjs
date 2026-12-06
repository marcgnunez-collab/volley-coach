/* Video Studio controller. Receives its host and ports explicitly; no new media or storage owners. */
export function createVideoCaptureController({root,studio,controls,state,$,clean,feedback,update}){
 function captureDiagnostics(){try{return root.liveDelayDiagnostics?.()||{}}catch(_){return{}}}
 function recordDiagnostics(){try{return root.vcRecordingDiagnostics?.()||{}}catch(_){return{}}}
 function cameraView(view){
  if(!['live','delay'].includes(view))return false;
  // Both tabs reuse the SAME stream and MediaSource buffer of LiveDelay V7.3.
  // Do not invoke stopLiveDelay, getUserMedia or any second recorder here.
  if(typeof root.v117ReviewSetSource!=='function'){feedback('El visor de Live/Delay no está cargado.',true);return false}
  root.v117ReviewSetSource(view);
  if(view==='delay'&&captureDiagnostics().running)root.liveDelayReturn?.();
  studio.dataset.vc183View=view;
  for(const b of controls.querySelectorAll('[data-vc183-view]'))b.setAttribute('aria-pressed',String(b.dataset.vc183View===view));
  update();return true;
 }
 async function startCamera(){
  if(state.busy)return false;
  const capture=captureDiagnostics();
  if(capture.running){update();return true}
  if(capture.starting||recordDiagnostics().stopping)return false;
  const origSource=$('v117-review-live-source-select'),chosen=$('vc183-source-select').value;
  if(origSource)origSource.value=chosen;
  if(typeof root.v117ReviewChooseLiveSource==='function')root.v117ReviewChooseLiveSource(chosen);
  if(typeof root.v117ReviewStartLive!=='function'){feedback('El motor de cámara no está disponible.',true);return false}
  state.busy=true;update();feedback('Conectando la cámara compartida…');
  try{
   const ok=await root.v117ReviewStartLive();
   if(!ok||!captureDiagnostics().running){feedback(clean($('v117-review-live-feedback')?.textContent)||'No se ha podido iniciar la cámara. Comprueba permisos y señal.',true);return false}
   cameraView(studio.dataset.vc183View==='delay'?'delay':'live');
   feedback('Captura activa. LIVE y DELAY utilizan la misma señal; puedes alternar sin reiniciar.');
   return true;
  }catch(err){feedback('Error al conectar: '+String(err?.message||err),true);return false}
  finally{state.busy=false;update()}
 }
 function stopCamera(){
  const recording=recordDiagnostics();
  if(recording.active||recording.stopping){feedback('Finaliza y guarda REC antes de detener la cámara.',true);return false}
  if(typeof root.v117ReviewStopLive!=='function'){feedback('El motor de cámara no está disponible.',true);return false}
  root.v117ReviewStopLive();feedback('Cámara y búfer detenidos. Las grabaciones ya guardadas permanecen disponibles.');update();return true;
 }
 function delaySeconds(seconds){
  const n=Number(seconds);if(![5,10,15,30].includes(n))return false;
  if(typeof root.liveDelaySetDelay!=='function'){feedback('El ajuste de Delay no está disponible.',true);return false}
  const ok=root.liveDelaySetDelay(n);if(ok===false){feedback('No se pudo modificar el retraso.',true);return false}
  if(state.screen==='camara')cameraView('delay');
  feedback('Retraso ajustado a '+n+' segundos sobre la misma captura.');update();return true;
 }
 return {captureDiagnostics,recordDiagnostics,cameraView,startCamera,stopCamera,delaySeconds};
}
