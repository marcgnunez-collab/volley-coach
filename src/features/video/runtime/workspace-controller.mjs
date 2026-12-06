/* Video Studio controller. Receives its host and ports explicitly; no new media or storage owners. */
export function createVideoWorkspaceController({root,studio,menu,clipsHead,statsDrawer,state,$,ctx,feedback,validScreen,captureDiagnostics,recordDiagnostics,cameraView,attachStats,drawTimeline,update}){
 let navigationRevision=0;
 function setScreen(next){
  if(!validScreen(next))return false;
  const revision=++navigationRevision;
  state.screen=next;studio.dataset.vc183Screen=next;studio.dataset.vc183Training=String(ctx()==='entrenamiento');
  // The existing player, Live/Delay capture and recorder remain mounted.
  // Do not switch the legacy mode when the shared camera or REC is active:
  // that may change a source while the coach is still recording.
  const capture=captureDiagnostics(),recording=recordDiagnostics();
  const capturing=state.busy||!!capture.running||!!capture.starting||!!recording.active||!!recording.stopping;
  if(!capturing){
   if(next==='camara')root.VC_VIDEO_STUDIO_1810.setTab?.(studio.dataset.vc183View==='delay'?'delay':'directo');
   else if(next==='revision'||next==='biblioteca')root.VC_VIDEO_STUDIO_1810.setTab?.('revision');
   else if(ctx()!=='entrenamiento')root.VC_VIDEO_STUDIO_1810.setTab?.('clips');
  }
  for(const b of menu.querySelectorAll('[data-vc183-screen]')){
   const selected=b.dataset.vc183Screen===next;
   if(selected){b.setAttribute('aria-current','page');b.setAttribute('aria-pressed','true')}
   else{b.removeAttribute('aria-current');b.setAttribute('aria-pressed','false')}
  }
  const desc={
   camara:['LIVE Y DELAY CONECTADOS','Cámara + Delay','La misma captura alimenta la vista en directo, el búfer de Delay y la grabación local.'],
   revision:['REVISIÓN TÁCTICA','Revisión de vídeo','Abre una grabación y consulta las jugadas o los ejercicios asociados a su tiempo.'],
   clips:['CLIPS STUDIO','Edición y comparación','Guarda referencias IN/OUT y crea listas de jugadas sin tocar el vídeo original.'],
   biblioteca:['VIDEOTECA','Grabaciones locales','Recupera vídeos de partidos y entrenamientos en este dispositivo.']
  }[next];
  $('vc183-kicker').textContent=desc[0];$('vc183-heading').textContent=desc[1];$('vc183-description').textContent=desc[2];
  const ch=clipsHead.querySelector('h3');if(ch)ch.textContent=ctx()==='entrenamiento'?'Clips de entrenamiento · A/B':'Clips Studio · Partido';
  if(next==='revision'){attachStats();drawTimeline();}
  if(next==='biblioteca'){
   const info=$('vc17100-library-info');if(info)info.textContent='Consultando las grabaciones del dispositivo…';
   Promise.resolve().then(()=>root.VC17_VIDEO_UNIFIED?.openLibrary?.()).then(ok=>{
    if(ok===false&&state.screen==='biblioteca'&&revision===navigationRevision)feedback('No se ha podido leer la biblioteca local. Puedes abrir un archivo desde Revisión.',true);
   }).catch(err=>{if(state.screen==='biblioteca'&&revision===navigationRevision)feedback('No se pudo consultar la videoteca: '+String(err?.message||err),true);});
  }
  update();return true;
 }
 function extraAction(kind){
  if(kind==='stats'){
   setScreen('revision');attachStats();statsDrawer.open=true;
   statsDrawer.scrollIntoView?.({block:'start',behavior:'smooth'});return true;
  }
  if(kind==='return'){if(!captureDiagnostics().running){feedback('Inicia la cámara compartida para utilizar Delay.',true);return false}root.liveDelayReturn?.();return cameraView('delay')}
  if(kind==='configure'){if(typeof root.v117ReviewConfigureLive==='function')return root.v117ReviewConfigureLive();feedback('La configuración original no está disponible.',true);return false}
  if(kind==='recordings')return setScreen('biblioteca');
  if(kind==='refresh-library'){void root.VC17_VIDEO_UNIFIED?.openLibrary?.();return true}
  if(kind==='open-library-file'){setScreen('revision');return extraAction('file')}
  if(kind==='go-clips')return setScreen('clips');
  if(kind==='file'){const input=$('v780-file');if(!input){feedback('No está disponible el selector de vídeo.',true);return false}input.click();return true}
  if(kind==='youtube'){if(ctx()==='entrenamiento'){feedback('En entrenamientos utiliza un archivo local o una grabación propia.',true);return false}if(typeof root.v782OpenYouTubeDialog==='function'){root.v782OpenYouTubeDialog();return true}feedback('No está disponible YouTube en esta vista.',true);return false}
  if(kind==='filters'){const panel=$('vc181-filters');if(panel){panel.open=true;panel.scrollIntoView?.({block:'nearest'});return true}return false}
  if(kind==='sync'){const btn=$('vc1611-open');if(btn){btn.click();return true}const panel=$('vc181-filters');if(panel){panel.open=true;return true}return false}
  if(kind==='back-review')return setScreen('revision');
  if(kind==='export'){const el=$('vc-clip33-csv');if(el&&ctx()!=='entrenamiento'){el.click();return true}feedback('Para entrenamientos usa «Exportar JSON» en el editor de clips.',true);return false}
  return false;
 }
 return {setScreen,extraAction};
}
