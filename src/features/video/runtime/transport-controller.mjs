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
  const delayTimeline=source==='delay'?root.liveDelayGetReviewTimeline?.():null,delay=!!delayTimeline?.available;
  return {source,d,recorded,delay,delayTimeline,available:recorded||delay,key:JSON.stringify([root.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??null,source,d.match,d.sourceKey,d.sourceEpoch,d.syncOffset])};
 }
 function nativeReview(p){if(!p.recorded||p.source!=='local')return null;const v=$('v780-player-video');return v?.readyState>=2&&v.videoWidth>0&&v.videoHeight>0?v:null;}
 function controls(p=playback()){
  const media=p.recorded?root.VC_VIDEO_REVIEW_API?.transportState?.():null;
  return {muted:typeof media?.muted==='boolean'?media.muted:null,rate:media?.rate??(p.delay?p.delayTimeline.speed??null:null),paused:media?.paused??(p.delay&&typeof p.delayTimeline.playing==='boolean'?!p.delayTimeline.playing:null),snapshot:!!nativeReview(p)};
 }
 function notice(message){const el=$('vc181-fullscreen-status');if(el)el.textContent=message;else feedback(message);}
 function setRate(rate,p=playback()){
  if(!p.available||![.5,.75,1,1.25,1.5,2].includes(rate))return false;
  if(p.recorded){const original=$('v780-speed');if(original){const option=Array.from(original.options).find(o=>Number(o.value)===rate);if(!option)return false;original.value=option.value;return invoke('v780SpeedChanged');}}
  return invoke('vcReviewProSpeed',rate);
 }
 let snapshotPending=false;
 async function snapshot(composite=null){
  const p=playback(),v=nativeReview(p);if(!v||snapshotPending|| (composite&&!composite.valid()))return false;
  snapshotPending=true;let canvas;
  try{
   canvas=root.document.createElement('canvas');canvas.width=v.videoWidth;canvas.height=v.videoHeight;
   const context=canvas.getContext('2d');if(!context)throw Error('Canvas no disponible');context.drawImage(v,0,0);if(composite)composite.paint(context,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('No se pudo codificar la imagen');
   const current=playback();if(current.key!==p.key||nativeReview(current)!==v||(composite&&!composite.valid())){notice('La fuente ha cambiado; captura cancelada.');return false;}
   const url=root.URL.createObjectURL(blob);try{const a=root.document.createElement('a');a.href=url;a.download='volley-coach-'+Math.floor(Number(p.d.currentTime)||0)+'s'+(composite?'-tactico':'')+'.png';root.document.body.append(a);try{a.click();}finally{a.remove();}}finally{root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);}
   notice('Descarga del fotograma PNG iniciada.');return true;
  }catch(_){notice('No se pudo guardar el fotograma de esta fuente.');return false;}
  finally{if(canvas){canvas.width=0;canvas.height=0;}snapshotPending=false;}
 }
 function perform(action){
  switch(action){
   case 'live':changeTab('directo');return;
   case 'source-delay':changeTab('delay');return;
   case 'file':$('v780-file')?.click();return;
   case 'youtube':if(state.context==='entrenamiento'){feedback('YouTube no es una fuente de grabación. Usa un archivo local o la cámara.');return}return invoke('v782OpenYouTubeDialog');
   case 'configure':openTechnical();if(state.tab==='delay')root.v117ReviewSetSource?.('delay');else root.v117ReviewSetSource?.('live');technical.scrollIntoView?.({block:'nearest'});return;
   case 'recordings':root.VC17_VIDEO_UNIFIED?.openLibrary?.();return;
   case 'snapshot':return snapshot();
   case 'audio':{const p=playback();if(!p.recorded||controls(p).muted===null)return false;const ok=root.VC_VIDEO_REVIEW_API?.toggleAudio?.()===true;if(!ok)notice('Audio no disponible en esta fuente.');refresh();return ok;}
   case 'slow':case 'fast':{
    const p=playback();if(!p.available)return false;const rate=controls(p).rate;
    const supported=p.source==='youtube'?root.VC_VIDEO_REVIEW_API?.playbackRates?.()||[]:[.5,.75,1,1.25,1.5,2];
    const sequence=(action==='slow'?[.75,.5,1]:[1.25,1.5,2,1]).filter(x=>supported.includes(x));
    if(!sequence.some(x=>x!==1)||!sequence.includes(1)){notice('Esta fuente no ofrece esta velocidad.');return false;}
    const next=sequence[(sequence.indexOf(rate)+1)%sequence.length],ok=setRate(next,p);if(ok)notice('Velocidad solicitada: '+next+'×');refresh();return ok;
   }
   case 'info':{const p=playback();if(!p.recorded)return false;const media=root.VC_VIDEO_REVIEW_API?.transportState?.();const size=media?.width&&media?.height?` · ${media.width} × ${media.height}`:'';const seconds=n=>n!=null&&Number.isFinite(Number(n))&&Number(n)>=0?Number(n).toFixed(1)+' s':'—';notice(`${p.d.sourceName||p.source}${size} · ${seconds(p.d.currentTime)} / ${seconds(p.d.duration)} · ${media?.rate??'—'}×`);return true;}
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
 return {mode,viewContext,changeTab,invoke,perform,activeSource,playback,controls,setRate,snapshot};
}

/* DV4 §9.1.4: one range, normal scale and a temporary ~60 s precision scale.
 * The review API remains the only media writer; scrubbing is a read-only preview. */
export function createVideoTimelineController({root,slider,clock,durationLabel,zoomLabel,rangeControls,playback,formatSeconds,refresh}){
 const doc=slider.ownerDocument,scale=1000,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 let key=null,zoom=null,drag=null,hold=null;
 const range=rangeControls,clipAPI=()=>root.VC_SCOUT_CLIPS_PRO;
 function paintRange(p,b){
  if(!range)return;
  const marks=clipAPI()?.readMarks?.(p.d),enabled=!!b&&!!marks?.available&&p.recorded;
  const canMark=enabled&&marks.canMark&&!drag;
  range.inButton.disabled=!canMark;range.outButton.disabled=!canMark||marks.in===null||b.time-marks.in<.15;
  range.clearButton.disabled=!enabled||(marks.in===null&&marks.out===null);
  const canUse=enabled&&marks.valid&&!drag;range.previewButton.disabled=!canUse;range.saveButton.disabled=!canUse;
  const f=t=>t==null?'—':`${formatSeconds(t)} (${t.toFixed(2)} s)`;
  const label=enabled?`IN ${f(marks.in)} · OUT ${f(marks.out)}${marks.valid?' · '+(marks.out-marks.in).toFixed(2)+' s':''}`:'Intervalo no disponible';
  if(range.label.textContent!==label)range.label.textContent=label;
  const w=b?windowFor(b.duration):null,visible=enabled&&marks.valid&&marks.out>w.start&&marks.in<w.end;
  range.band.hidden=!visible;
  if(visible){const left=fraction(marks.in,w)*100,width=(fraction(marks.out,w)-fraction(marks.in,w))*100;range.band.style.left=left+'%';range.band.style.width=width+'%';}
 }
 if(range){for(const [button,method] of [[range.inButton,'markIn'],[range.outButton,'markOut'],[range.clearButton,'clearMarks'],[range.previewButton,'previewManual'],[range.saveButton,'createManual']])button.addEventListener('click',()=>{if(button.disabled||drag)return;const p=playback(),b=bounds(p);if(!b||p.key!==key){sync(p);return;}const ok=clipAPI()?.[method]?.();range.status.textContent=method==='previewManual'||method==='createManual'?(ok===true?(method==='previewManual'?'Previsualización iniciada.':'Referencia de clip guardada.'):'No se pudo completar la operación. Revisa Clip Studio.'):'';sync(playback());});}

 function bounds(p){const duration=Number(p.d.duration),time=Number(p.d.currentTime);return p.recorded&&p.d.duration!=null&&p.d.currentTime!=null&&Number.isFinite(duration)&&duration>0&&Number.isFinite(time)?{duration,time:clamp(time,0,duration)}:null;}
 function windowFor(duration){return zoom||{start:0,end:duration};}
 function preciseWindow(duration,time,ratio=.5){const width=Math.min(duration,60),start=clamp(time-width*ratio,0,duration-width);return {start,end:start+width};}
 function fraction(t,w){return clamp((t-w.start)/Math.max(Number.EPSILON,w.end-w.start),0,1);}
 function target(value,w){return w.start+clamp(Number(value)/scale,0,1)*(w.end-w.start);}
 function clearHold(){if(hold!==null){root.clearTimeout(hold);hold=null;}}
 function clearDrag(){clearHold();const pointer=drag?.pointer;drag=null;slider.dataset.dragging='0';if(pointer!=null)try{if(slider.hasPointerCapture(pointer))slider.releasePointerCapture(pointer);}catch(_){} }
 function cancel(){clearDrag();zoom=null;sync(playback());}
 function publishWindow(w,b){
  const value=w?JSON.stringify([key,b.duration,w.start,w.end]):'';
  if((slider.dataset.markerWindow||'')===value)return;
  slider.dataset.markerWindow=value;slider.dispatchEvent(new root.Event('vc-video-timeline-window',{bubbles:true}));
 }
 function show(t,b){const w=windowFor(b.duration),fine=!!zoom;if(slider.dataset.precise!==String(fine))slider.dataset.precise=String(fine);
  const value=String(Math.round(scale*fraction(t,w)));if(slider.value!==value)slider.value=value;
  const time=formatSeconds(t),total=formatSeconds(b.duration);if(clock.textContent!==time)clock.textContent=time;if(durationLabel.textContent!==total)durationLabel.textContent=total;
  const label=fine?`${formatSeconds(w.start)} – ${formatSeconds(w.end)}`:'';if(zoomLabel.textContent!==label)zoomLabel.textContent=label;if(zoomLabel.hidden===fine)zoomLabel.hidden=!fine;
  publishWindow(zoom,b);
  const spoken=fine?`${t.toFixed(2)} s · ${label}`:`${time} / ${total}`;if(slider.getAttribute('aria-valuetext')!==spoken)slider.setAttribute('aria-valuetext',spoken);
 }
 function sync(p){const b=bounds(p);if(key!==p.key||!b){clearDrag();zoom=null;key=p.key;if(range)range.status.textContent='';}
  slider.disabled=!b;
  if(!b){slider.value='0';slider.dataset.precise='false';zoomLabel.hidden=true;zoomLabel.textContent='';clock.textContent='--:--';durationLabel.textContent='--:--';slider.removeAttribute('aria-valuetext');publishWindow(null,null);paintRange(p,null);return;}
  if(zoom&&(zoom.end>b.duration||(!drag&&(b.time<zoom.start||b.time>zoom.end))))zoom=null;
  if(drag&&drag.duration!==b.duration){clearDrag();zoom=null;}
  show(drag?drag.time:b.time,b);paintRange(p,b);
 }
 function commit(){const pending=drag,p=playback(),b=bounds(p);clearDrag();if(pending?.temporary)zoom=null;
  if(pending&&b&&pending.key===p.key&&pending.duration===b.duration)root.VC_VIDEO_REVIEW_API?.seek?.(clamp(pending.time,0,b.duration));
  refresh();
 }
 function pointerRatio(e){const rect=drag?.rect||slider.getBoundingClientRect(),inset=Math.min(6,rect.width/2);return clamp((e.clientX-rect.left-inset)/Math.max(1,rect.width-2*inset),0,1);}
 function preview(e,b){const ratio=pointerRatio(e);drag.time=target(ratio*scale,windowFor(b.duration));show(drag.time,b);}
 slider.addEventListener('pointerdown',e=>{
  const p=playback(),b=bounds(p);if(!b||slider.disabled||e.button!==0||e.isPrimary===false||drag?.pointer!=null)return;
  e.preventDefault();if(key!==p.key){sync(p);return;}slider.focus({preventScroll:true});clearDrag();
  drag={key:p.key,duration:b.duration,time:b.time,pointer:e.pointerId,x:e.clientX,y:e.clientY,rect:slider.getBoundingClientRect(),temporary:false};slider.dataset.dragging='1';
  try{slider.setPointerCapture(e.pointerId);}catch(_){}
  preview(e,b);paintRange(p,b);
  // Long press only while stationary. No interval/polling is introduced.
  if(!zoom&&b.duration>60)hold=root.setTimeout(()=>{hold=null;const now=playback(),current=bounds(now);if(!drag||now.key!==drag.key||!current||current.duration!==drag.duration||doc.hidden||!slider.isConnected||!slider.getClientRects().length){cancel();return;}
   zoom=preciseWindow(current.duration,drag.time,pointerRatio({clientX:drag.x}));drag.temporary=true;show(drag.time,current);paintRange(now,current);
  },450);
 });
 slider.addEventListener('pointermove',e=>{if(drag?.pointer!==e.pointerId)return;const p=playback(),b=bounds(p);if(!b||p.key!==drag.key||b.duration!==drag.duration){cancel();return;}
  if(Math.abs(e.clientX-drag.x)>4||Math.abs(e.clientY-drag.y)>4)clearHold();preview(e,b);
 });
 slider.addEventListener('pointerup',e=>{if(drag?.pointer!==e.pointerId)return;e.preventDefault();const p=playback(),b=bounds(p);if(!b||p.key!==drag.key||b.duration!==drag.duration){cancel();return;}
  // Chromium may coalesce pointermove events under load. The released position is authoritative.
  preview(e,b);commit();});
 slider.addEventListener('pointercancel',e=>{if(drag?.pointer===e.pointerId)cancel();});
 slider.addEventListener('lostpointercapture',e=>{
  if(drag?.pointer!==e.pointerId)return;
  const p=playback(),b=bounds(p);
  // Chromium may release capture while the native range is being repainted.
  // Recover once only, with a still-held primary button and unchanged source.
  if(e.isTrusted&&(e.buttons&1)&&!drag.recapture&&!doc.hidden&&doc.activeElement===slider&&slider.isConnected&&slider.getClientRects().length&&b&&p.key===drag.key&&b.duration===drag.duration){
   drag.recapture=true;
   try{slider.setPointerCapture(e.pointerId);if(slider.hasPointerCapture(e.pointerId))return;}catch(_){}
  }
  cancel();
 });
 // Keep the native range keyboard/assistive-technology path; no second slider.
 slider.addEventListener('input',()=>{if(drag?.pointer!=null)return;const p=playback(),b=bounds(p);if(!b||key!==p.key){cancel();return;}if(!drag)drag={key:p.key,duration:b.duration,time:b.time};if(drag.key!==p.key||drag.duration!==b.duration){cancel();return;}drag.time=target(slider.value,windowFor(b.duration));slider.dataset.dragging='1';show(drag.time,b);paintRange(p,b);});
 slider.addEventListener('change',()=>{if(drag?.pointer==null)commit();});
 slider.addEventListener('keydown',e=>{if(e.key==='Escape'&&(zoom||drag)){e.preventDefault();cancel();return;}if(e.key.toLowerCase()!=='z'||e.altKey||e.ctrlKey||e.metaKey||drag)return;
  const p=playback(),b=bounds(p);if(!b||b.duration<=60||key!==p.key)return;e.preventDefault();zoom=zoom?null:preciseWindow(b.duration,b.time);sync(p);
 });
 slider.addEventListener('blur',e=>{if(zoom&&!drag&&e.relatedTarget?.closest?.('#vc183-marker-rail'))return;cancel();});doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancel();});
 return {sync};
}

/* Tactical freeze-frame review. The montage owner validates and renders shapes;
 * this controller owns only a temporary gesture and an undoable draft. */
export function mountTacticalDrawing({root,studio,frame,transport,video,playback,pause,snapshot}){
 const doc=root.document,button=transport.querySelector('[data-vc181-action="draw"]'),tools=transport.querySelector('#vc181-draw-tools');
 const tool=tools.querySelector('select'),color=tools.querySelector('input'),status=tools.querySelector('[role=status]'),thickness=tools.querySelector('[data-draw-width]'),exportButton=tools.querySelector('[data-draw="export"]');
 const undo=tools.querySelector('[data-draw="undo"]'),redo=tools.querySelector('[data-draw="redo"]'),clear=tools.querySelector('[data-draw="clear"]');
 let session=null,exporting=false;
 function candidate(p=playback()){
  const api=root.VC_VIDEO_MONTAGE_19317;
  return p.recorded&&p.source==='local'&&p.d.sourceKey!=null&&studio.classList.contains('active')&&studio.contains(frame)&&frame.contains(video)&&video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0&&!video.seeking&&doc.pictureInPictureElement!==video&&video.getClientRects().length&&typeof api?.drawShapes==='function'&&typeof api.validateShape==='function'?api:null;
 }
 function valid(p=playback()){return session&&candidate(p)===session.api&&p.key===session.key&&video.paused&&Number.isFinite(video.currentTime)&&Math.abs(video.currentTime-session.time)<.001;}
 function close(){
  if(session){const s=session;session=null;s.resize?.disconnect();s.scope?.disconnect();s.canvas.remove();s.canvas.width=0;s.canvas.height=0;}
  tools.hidden=true;button.setAttribute('aria-pressed','false');
 }
 function geometry(s){
  const r=video.getBoundingClientRect(),f=frame.getBoundingClientRect(),scale=Math.min(r.width/video.videoWidth,r.height/video.videoHeight);
  if(!(scale>0))return false;
  const w=video.videoWidth*scale,h=video.videoHeight*scale;
  Object.assign(s.canvas.style,{left:`${r.left-f.left-frame.clientLeft+(r.width-w)/2}px`,top:`${r.top-f.top-frame.clientTop+(r.height-h)/2}px`,width:`${w}px`,height:`${h}px`});
  const dpr=Math.min(root.devicePixelRatio||1,2,2048/Math.max(w,h)),cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr));
  if(s.canvas.width!==cw)s.canvas.width=cw;if(s.canvas.height!==ch)s.canvas.height=ch;return true;
 }
 function paint(){
  if(!valid()){close();return;}
  const s=session;if(!geometry(s)){close();return;}
  const c=s.canvas,ctx=c.getContext('2d');if(!ctx){close();return;}
  ctx.clearRect(0,0,c.width,c.height);s.api.drawShapes(ctx,s.history[s.index],c.width,c.height);
  if(s.draft?.points.length>=2)s.api.drawShapes(ctx,[s.draft],c.width,c.height);
  undo.disabled=s.index===0;redo.disabled=s.index===s.history.length-1;clear.disabled=s.history[s.index].length===0;exportButton.disabled=exporting||clear.disabled||!!s.draft;
  status.textContent=`${s.history[s.index].length}/50 trazos · fotograma pausado`;
 }
 function refresh(p=playback()){
  if(session&&!valid(p))close();button.disabled=!candidate(p);
 }
 function toggle(){
  if(session){close();return true;}
  const p=playback(),api=candidate(p);if(!api)return false;
  if(!video.paused)pause();
  if(!video.paused||!Number.isFinite(video.currentTime)||candidate()!==api||playback().key!==p.key)return false;
  const canvas=doc.createElement('canvas');canvas.id='vc181-drawing-surface';canvas.setAttribute('aria-label','Dibujo táctico temporal sobre el fotograma');frame.append(canvas);
  const s=session={api,key:p.key,time:video.currentTime,canvas,history:[[]],index:0,draft:null,pointer:null};
  function point(e){const r=canvas.getBoundingClientRect();return {x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))};}
  function push(shapes){s.history=s.history.slice(0,s.index+1);s.history.push(shapes);if(s.history.length>51)s.history.shift();s.index=s.history.length-1;}
  function appendPoint(e){const q=point(e),points=s.draft.points;if(s.draft.kind==='pen'){if(points.length<150)points.push(q);else points[149]=q;}else points[1]=q;}
  canvas.addEventListener('pointerdown',e=>{
   if(!valid()){close();return;}if(e.button!==0||s.pointer!==null||s.history[s.index].length>=50)return;
   e.preventDefault();s.pointer=e.pointerId;s.draft={kind:tool.value,color:color.value,strokeScale:Number(thickness.value),points:[point(e)],text:''};canvas.setPointerCapture?.(e.pointerId);paint();
  });
  canvas.addEventListener('pointermove',e=>{if(s.pointer!==e.pointerId||!s.draft)return;if(!valid()){close();return;}e.preventDefault();appendPoint(e);paint();});
  canvas.addEventListener('pointerup',e=>{if(s.pointer!==e.pointerId||!s.draft)return;if(!valid()){close();return;}e.preventDefault();appendPoint(e);const shape=api.validateShape(s.draft);s.draft=null;s.pointer=null;if(shape)push([...s.history[s.index],shape]);paint();});
  const cancel=e=>{if(s.pointer===e.pointerId){s.draft=null;s.pointer=null;paint();}};canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);
  s.edit=action=>{if(!valid()){close();return;}s.draft=null;s.pointer=null;if(action==='undo'&&s.index>0)s.index--;else if(action==='redo'&&s.index<s.history.length-1)s.index++;else if(action==='clear'&&s.history[s.index].length)push([]);paint();};
  if(root.ResizeObserver){s.resize=new root.ResizeObserver(()=>{if(session===s)paint()});s.resize.observe(video);s.resize.observe(frame);}
  if(root.MutationObserver){s.scope=new root.MutationObserver(()=>{if(session===s)refresh()});s.scope.observe(studio,{attributes:true,attributeFilter:['class']});s.scope.observe(frame.parentElement,{childList:true});}
  tools.hidden=false;button.setAttribute('aria-pressed','true');paint();return !!session;
 }
 async function exportDrawing(){
  const s=session;if(exporting||!valid()||s.draft||!s.history[s.index].length)return false;
  const shapes=s.history[s.index],index=s.index;exporting=true;paint();
  try{return await snapshot({valid:()=>session===s&&valid()&&s.index===index&&s.history[index]===shapes&&!s.draft,paint:(ctx,w,h)=>s.api.drawShapes(ctx,shapes,w,h)});}
  finally{exporting=false;if(session)paint();}
 }
 tools.addEventListener('click',e=>{const action=e.target.closest?.('[data-draw]')?.dataset.draw;if(action==='close')close();else if(action==='export')void exportDrawing();else if(action)session?.edit(action);});
 for(const name of ['play','seeking','emptied','loadstart','enterpictureinpicture'])video.addEventListener(name,close);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close()});
 doc.addEventListener('keydown',e=>{if(session&&e.key==='Escape'){close();e.preventDefault();}});
 return {refresh,toggle,close};
}
