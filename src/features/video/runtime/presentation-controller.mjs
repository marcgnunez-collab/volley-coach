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

/* V21.4.7: reuse the existing visible native video, never clone a stream. */
export function selectPictureInPictureVideo(videos,isVisible){
 const available=Array.from(videos).filter(v=>isVisible(v)&&v.readyState>=2&&v.videoWidth>0&&!v.disablePictureInPicture&&typeof v.requestPictureInPicture==='function');
 return available.length===1?available[0]:null;
}
export function normalizeVideoLayout(value){return ['balanced','video','stack','focus'].includes(value)?value:'balanced';}
export function mountTechnicalVideoLayout({root,studio,panel}){
 if(!panel)return null;
 const doc=root.document,key='vc2147.videoLayout',bar=doc.createElement('div');bar.id='vc2147-video-tools';bar.setAttribute('role','group');bar.setAttribute('aria-label','Distribución del vídeo');
 bar.innerHTML='<label>Distribución <select aria-label="Distribución del reproductor"><option value="balanced">Equilibrada</option><option value="video">Priorizar vídeo</option><option value="stack">Vídeo ancho completo</option><option value="focus">Solo vídeo</option></select></label><button type="button" data-vc2147-pip aria-label="Vídeo en ventana flotante"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="14" rx="1"/><path d="M8 21h8M12 18v3M12 14l5-5m-4 0h4v4"/></svg></button><span role="status" aria-live="polite"></span>';
 const select=bar.querySelector('select'),button=bar.querySelector('button'),status=bar.querySelector('[role=status]');
 const sizing=doc.createElement('label');sizing.className='vc-video-panel-size';sizing.innerHTML='Ancho controles <input type="range" min="26" max="42" step="1" value="30" aria-label="Ancho del panel de controles"><output>30%</output>';bar.insertBefore(sizing,status);
 const range=sizing.querySelector('input'),sizeOutput=sizing.querySelector('output');
 function setPanelWidth(value){const n=Math.min(42,Math.max(26,Math.round(Number(value)||30)));range.value=String(n);sizeOutput.textContent=n+'%';studio.style.setProperty('--vc-video-side-width',n+'%');}
 function syncSizing(){const mode=studio.dataset.vc2147Layout,enabled=studio.dataset.vc183Screen==='camara'&&['balanced','video'].includes(mode);sizing.hidden=!enabled;range.disabled=!enabled;}
 range.addEventListener('input',()=>{if(!range.disabled)setPanelWidth(range.value);});
 let saved='balanced';try{saved=normalizeVideoLayout(root.localStorage.getItem(key));}catch(_){}
 select.value=saved;studio.dataset.vc2147Layout=saved;setPanelWidth(saved==='video'?26:30);syncSizing();
 select.addEventListener('change',()=>{const layout=normalizeVideoLayout(select.value);studio.dataset.vc2147Layout=layout;setPanelWidth(layout==='video'?26:30);syncSizing();try{root.localStorage.setItem(key,layout);}catch(_){status.textContent='No se pudo guardar la preferencia.';}});
 // Select the native element for the active source, not a loaded but inactive file.
 const videos=()=>{const source=['live','delay','local','youtube'].find(key=>doc.getElementById('v117-review-source-'+key)?.classList.contains('active'))||'local';
  const id=source==='local'?'v780-player-video':source==='live'||source==='delay'?'v117-review-stream':null;
  const video=id&&doc.getElementById(id);return video&&panel.contains(video)?[video]:[];};
 const visible=v=>{if(!v.isConnected||!v.getClientRects().length)return false;const style=root.getComputedStyle(v);if(style.visibility==='hidden'||style.display==='none')return false;for(let el=v;el&&el!==studio;el=el.parentElement){if(el.hidden||el.classList.contains('hidden')||root.getComputedStyle(el).opacity==='0')return false;}return true;};
 let pending=false,staleAttempt=null;
 const candidate=()=>selectPictureInPictureVideo(videos(),visible);
 function refresh(){select.disabled=studio.dataset.vc183Screen!=='camara';syncSizing();const current=doc.pictureInPictureElement,owned=!!current&&panel.contains(current);
  button.title=owned?'Cerrar vídeo flotante':'Vídeo en ventana flotante (monitor externo)';button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(owned));button.disabled=pending||(!owned&&(!doc.pictureInPictureEnabled||!!current||!candidate()));
  // Never leave an old source playing in a floating window after source selection changes.
  if(!owned||videos().includes(current))staleAttempt=null;
  if(!pending&&owned&&!videos().includes(current)&&staleAttempt!==current){staleAttempt=current;pending=true;button.disabled=true;Promise.resolve().then(()=>doc.pictureInPictureElement===current&&doc.exitPictureInPicture()).catch(()=>{status.textContent='Cierra la ventana flotante anterior antes de cambiar de vídeo.';}).finally(()=>{pending=false;refresh();});}
 }
 button.addEventListener('click',async()=>{if(pending)return;pending=true;refresh();try{const current=doc.pictureInPictureElement;if(current&&panel.contains(current)){await doc.exitPictureInPicture();status.textContent='Ventana flotante cerrada.';}else{const video=candidate();if(!doc.pictureInPictureEnabled||current||!video){status.textContent='Abre un único vídeo compatible y vuelve a intentarlo.';return;}await video.requestPictureInPicture();if(doc.pictureInPictureElement===video&&!videos().includes(video)){await doc.exitPictureInPicture();status.textContent='La fuente cambió durante la apertura.';}else status.textContent='Vídeo flotante abierto. Puedes moverlo a otra pantalla si tu sistema lo permite.';}}catch(_){status.textContent='El navegador no ha permitido abrir o cerrar la ventana flotante.';}finally{pending=false;refresh();}});
 // The picture goes first; how it is laid out comes after the player.
 const player=panel.querySelector('.vc181-transport');if(player)player.after(bar);else panel.prepend(bar);
 // Reuse the existing PiP button in the main transport, first as in DV4.
 const row=panel.querySelector('.vc181-control-row');if(row)row.prepend(button);
 for(const event of ['loadeddata','emptied','enterpictureinpicture','leavepictureinpicture'])panel.addEventListener(event,refresh,true);
 refresh();return {refresh};
}
