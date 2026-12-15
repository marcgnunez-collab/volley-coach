/* Source selection, transport and context commands; existing engines remain authoritative. */
export function createVideoTransportController({root,studio,state,$,technical,filterDetails,feedback,refresh,validContext,validTab}){
 function recordingActive(){
  try{const r=root.vcRecordingDiagnostics?.()||{},c=root.liveDelayDiagnostics?.()||{};return !!(r.active||r.stopping||c.starting)}catch(_){return true}
 }
 function mode(mode){if(typeof root.VC_VIDEO_STUDIO_1642?.setMode==='function')return root.VC_VIDEO_STUDIO_1642.setMode(mode)!==false;return false}
 function currentKind(){return state.context==='entrenamiento'?'training':'matches'}
 function viewContext(next){
  if(!validContext(next))return false;
  if(recordingActive()&&currentKind()!==(next==='entrenamiento'?'training':'matches')){
   feedback('Finaliza y guarda la grabación o espera a que se conecte la cámara antes de cambiar entre partido y entrenamiento.',true);return false;
  }
  state.context=next;
  root.VC17_VIDEO_UNIFIED?.setContext?.(next==='entrenamiento'?'training':'matches');
  if(next==='analisis')changeTab('revision');
  else if(state.tab==='clips'&&next==='entrenamiento')changeTab('revision');
  else if(next==='partido'&&state.tab==='clips')changeTab('directo');
  else if(next==='entrenamiento')changeTab('delay');
  else changeTab(state.tab);
  refresh();return true;
 }
 function changeTab(next){
  if(!validTab(next))return false;
  if(next==='clips'&&state.context==='entrenamiento'){
   // Training clips have their own editor; do not invoke the match-scoped Clip Studio.
   mode('capture');
  }else mode(next==='revision'?'review':next==='clips'?'clips':'capture');
  if(next==='directo'&&state.context!=='analisis')root.v117ReviewSetSource?.('live');
  if(next==='delay')root.v117ReviewSetSource?.('delay');
  state.tab=next;studio.dataset.vc181Tab=next;
  refresh();return true;
 }
 function openTechnical(){technical.open=true;return technical;}
 function invoke(name,...args){const fn=root[name];if(typeof fn!=='function'){feedback('El motor original no ofrece '+name+'.',true);return false}try{return fn(...args)!==false}catch(err){feedback('No se pudo completar la operación: '+String(err?.message||err),true);return false}}
 function playback(){
  const source=activeSource(),d=root.v780Diagnostics?.({includeRows:false})||{};
  const recorded=(source==='local'||source==='youtube')&&d.mediaType===source&&!!d.videoLoaded;
  const delay=source==='delay'&&!!root.liveDelayGetReviewTimeline?.()?.available;
  return {source,d,recorded,delay,available:recorded||delay,key:JSON.stringify([source,d.match,d.sourceKey,d.sourceEpoch])};
 }
 function perform(action){
  switch(action){
   case 'live':changeTab('directo');return;
   case 'source-delay':changeTab('delay');return;
   case 'file':$('v780-file')?.click();return;
   case 'youtube':if(state.context==='entrenamiento'){feedback('YouTube no es una fuente de grabación. Usa un archivo local o la cámara.');return}return invoke('v782OpenYouTubeDialog');
   case 'configure':openTechnical();if(state.tab==='delay')root.v117ReviewSetSource?.('delay');else root.v117ReviewSetSource?.('live');technical.scrollIntoView?.({block:'nearest'});return;
   case 'recordings':root.VC17_VIDEO_UNIFIED?.openLibrary?.();return;
   case 'back':{const p=playback();return p.recorded?invoke('v780Jump',-2):p.delay?invoke('vcReviewProSkip',-2):false;}
   case 'next':{const p=playback();return p.recorded?invoke('v780Jump',2):p.delay?invoke('vcReviewProSkip',2):false;}
   case 'play':{const p=playback();return p.recorded?invoke('v780TogglePlay'):p.delay?invoke('vcReviewProToggle'):false;}
   case 'clip':if(state.context==='entrenamiento')return perform('compare');if(state.tab!=='clips')changeTab('clips');$('vc-clip33-selected')?.click();return;
   case 'fullscreen':{
    const status=$('vc181-fullscreen-status');if(status)status.textContent='';
    const fn=root.v780Fullscreen;if(typeof fn!=='function')return false;
    return Promise.resolve(fn()).then(ok=>{if(ok===false&&status)status.textContent='Pantalla completa no disponible.';return ok!==false;}).catch(()=>{if(status)status.textContent='El navegador no ha permitido pantalla completa.';return false;});
   }
   case 'scouting':{const ok=root.VC17_WORKSPACE?.route?.('scout-match-mode','matches');if(!ok)feedback('No se pudo abrir el modo de scouting.',true);return}
   case 'record-start':{const b=$('vc-rec34-strip-start');if(!b||b.disabled){feedback('Conecta una fuente LIVE y comprueba los permisos de cámara antes de grabar.',true);openTechnical();return}b.click();return}
   case 'record-stop':{const b=$('vc-rec34-strip-stop');if(!b||b.disabled){feedback('No hay una grabación activa que finalizar.',true);return}b.click();return}
   case 'marker':return root.VC17_VIDEO_UNIFIED?.getKind?.()==='training'?invoke('vcRecordingAddMarker','Entrenamiento'):invoke('vcRecordingAddMarker','Momento de partido');
   case 'compare':{const p=$('vc17110-panel');if(!p){feedback('El editor de entrenamiento no está disponible.',true);return}changeTab('clips');p.scrollIntoView?.({block:'start',behavior:'smooth'});return}
   case 'filters':filterDetails.open=true;filterDetails.scrollIntoView?.({block:'nearest'});return;
   case 'selected':return invoke('v780PlaySelected');
   case 'playlist':return invoke('v780PlayVisible');
   case 'clips':changeTab('clips');return;
  }
 }
 function activeSource(){return ['live','delay','local','youtube'].find(x=>$('v117-review-source-'+x)?.classList.contains('active'))||'local'}
 return {mode,viewContext,changeTab,invoke,perform,activeSource,playback};
}
