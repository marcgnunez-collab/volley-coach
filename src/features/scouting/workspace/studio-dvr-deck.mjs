/** VC1 21.26.0 · DVR deck of the VC1 Match Control prototype.
 * Presentation over the existing Live Delay engine (window.liveDelay*): it never
 * starts or stops the camera, recording or capture, and never writes match data.
 * The Directo/Delay choice only tells the native code stamp how far behind live
 * the scout is watching; it is a local preference, not part of a match. The
 * frozen scouting core is not edited: while a code is being submitted from the
 * bar in Delay mode, the recording clock it reads is shifted back by the delay.
 */
export const DVR_DELAYS=Object.freeze([3,5,10,15,20,30]);
export const SMART_TIMES=Object.freeze([0,-1.5,-2,-3,-4]);
const MARK_KEY='vc1.scout.mark-target.v1',SMART_KEY='vc1.scout.smart-time.v1';
export function fmtSeconds(value){const n=Number(value);return Number.isFinite(n)?n.toFixed(1)+'s':'—';}
/** Seconds behind live that a code marked now refers to. */
export function markOffset(target,diag){
 if(target!=='delay'||!diag?.running)return 0;
 const lag=Number(diag.actualDelay??diag.delaySeconds);
 return Number.isFinite(lag)&&lag>0?Math.min(lag,Number(diag.maxBufferSeconds)||lag):0;
}
/** Timeline fraction (0 oldest, 1 live) of a code stamped on the live recording clock. */
export function markerFraction(codeTime,nowTime,span){
 const t=Number(codeTime),now=Number(nowTime),s=Number(span);
 if(![t,now,s].every(Number.isFinite)||s<=0)return null;
 const ago=now-t;if(ago<0||ago>s)return null;
 return 1-ago/s;
}
export function createStudioDvrDeck(win,drawer){
 const d=win.document,$=id=>d.getElementById(id);
 const card=drawer.querySelector('.v112-video-card');
 const read=(key,fallback)=>{try{return win.localStorage.getItem(key)??fallback;}catch{return fallback;}};
 const write=(key,value)=>{try{win.localStorage.setItem(key,String(value));}catch{}};
 let target=read(MARK_KEY,'live')==='delay'?'delay':'live',smart=Number(read(SMART_KEY,'-2'));if(!SMART_TIMES.includes(smart))smart=-2;
 const diag=()=>{try{return win.liveDelayDiagnostics?.()||null;}catch{return null;}};
 const timeline=()=>{try{return win.liveDelayGetReviewTimeline?.()||{available:false};}catch{return {available:false};}};
 win.VC_SCOUT_MARK_TARGET=Object.freeze({get:()=>target,offset:()=>markOffset(target,diag()),smartTime:()=>smart});
 // Only the synchronous submission of a code sees the shifted clock.
 let marking=false;
 const markNow=()=>{if(target!=='delay')return;marking=true;win.setTimeout(()=>{marking=false;},0);};
 function installMarkClock(){
  const original=win.vcRecordingDiagnostics;if(typeof original!=='function'||original.vcMarkClock)return;
  const wrapped=function(...args){const r=original.apply(this,args);if(!marking||!r?.active)return r;const lag=markOffset(target,diag());return lag>0?{...r,elapsedMs:Math.max(0,Number(r.elapsedMs||0)-lag*1000)}:r;};
  wrapped.vcMarkClock=true;win.vcRecordingDiagnostics=wrapped;
 }
 d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target?.id==='v113-video-code')markNow();},true);
 d.addEventListener('submit',e=>{if(e.target?.contains?.($('v113-video-code')))markNow();},true);
 d.addEventListener('click',e=>{if(e.target?.closest?.('.v113-video-points'))markNow();},true);
 const make=(tag,cls,text='')=>{const el=d.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const button=(text,title,fn,cls='')=>{const b=make('button',cls,text);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',fn);return b;};
 const call=(name,...args)=>{const fn=win[name];if(typeof fn!=='function')return false;try{return fn(...args);}catch{return false;}};
 const goLive=()=>{call('liveDelaySetDelay',1);call('liveDelayReturn');};
 const deck=make('section','vc-dvr-deck');deck.id='vc-dvr-deck';deck.setAttribute('aria-label','Consola DVR y delay');deck.hidden=true;
 // V21.26.1 · two compact rows so the video keeps the space.
 // Row 1: delay presets, fine offset, Smart Time and buffer.
 const row1=make('div','vc-dvr-row'),presets=make('div','vc-dvr-group');presets.append(make('span','vc-dvr-label','DELAY'));
 presets.append(button('EN DIRECTO','Volver al directo (retraso mínimo del motor, 1 s)',goLive,'is-live'));
 for(const n of DVR_DELAYS)presets.append(button('-'+n+'s','Delay de '+n+' segundos',()=>{call('liveDelaySetDelay',n);call('liveDelayReturn');}));
 const buffer=make('span','vc-dvr-buffer');
 const offsetLabel=make('span','vc-dvr-offset'),slider=make('input');
 slider.type='range';slider.min='1';slider.max='45';slider.step='0.5';slider.value='1';slider.setAttribute('aria-label','Retraso fino');
 let sliding=false;slider.addEventListener('input',()=>{sliding=true;offsetLabel.textContent=fmtSeconds(slider.value);});
 slider.addEventListener('change',()=>{sliding=false;call('liveDelaySetDelay',Number(slider.value));call('liveDelayReturn');});
 const smartWrap=make('label','vc-dvr-smart'),smartSelect=make('select');smartSelect.setAttribute('aria-label','Smart Time');smartWrap.title='Smart Time: margen previo al saltar a un código';
 for(const n of SMART_TIMES){const o=make('option','',(n?n.toFixed(1):'0.0')+'s');o.value=String(n);smartSelect.append(o);}smartSelect.value=String(smart);
 smartSelect.addEventListener('change',()=>{smart=Number(smartSelect.value);write(SMART_KEY,smart);});
 smartWrap.append(make('span','','Smart'),smartSelect);
 const fine=make('div','vc-dvr-group vc-dvr-fine');fine.title='Offset: retraso fino';fine.append(offsetLabel,slider);
 row1.append(presets,fine,smartWrap,buffer);
 // Row 2: transport, timeline with code markers and speed.
 const line=make('div','vc-dvr-timeline'),fill=make('div','vc-dvr-fill'),markers=make('div','vc-dvr-markers'),head=make('div','vc-dvr-playhead');
 const hint=make('p','vc-dvr-hint','Inicia Live Delay (fuente DELAY) para usar el DVR');
 line.title='Clic para saltar dentro del búfer. La cámara y REC no se controlan desde aquí.';line.append(fill,markers,head,hint);
 line.addEventListener('click',e=>{if(e.target.closest('.vc-dvr-marker'))return;const r=line.getBoundingClientRect();if(r.width)call('liveDelaySeekFraction',(e.clientX-r.left)/r.width);});
 const row4=make('div','vc-dvr-row vc-dvr-transport'),transport=make('div','vc-dvr-group');
 const play=button('⏸','Pausar o reanudar la revisión',()=>call('liveDelayTogglePause'),'is-play');
 transport.append(button('-10s','Retroceder 10 s',()=>call('liveDelayJump',-10)),button('-5s','Retroceder 5 s',()=>call('liveDelayJump',-5)),button('-1f','Fotograma anterior',()=>call('liveDelayFrameStep',-1)),play,
  button('+1f','Fotograma siguiente',()=>call('liveDelayFrameStep',1)),button('+5s','Avanzar 5 s',()=>call('liveDelayJump',5)),button('+10s','Avanzar 10 s',()=>call('liveDelayJump',10)));
 const right=make('div','vc-dvr-group'),speed=make('select');speed.setAttribute('aria-label','Velocidad de revisión');
 for(const n of [.25,.5,1,1.5,2]){const o=make('option','',n.toFixed(n<1?2:1)+'x');o.value=String(n);speed.append(o);}speed.value='1';
 speed.addEventListener('change',()=>{if(call('liveDelaySetReviewSpeed',Number(speed.value))!==true)speed.value='1';});
 right.append(speed,button('● DIRECTO','Volver al directo (retraso mínimo)',goLive,'is-live'));row4.append(transport,line,right);
 deck.append(row1,row4);
 // Scouting bar: Directo / Delay mark target
 const mark=make('div','vc-mark-target');mark.setAttribute('role','group');mark.setAttribute('aria-label','Tiempo del código');
 const markLive=button('Directo','Marcar con el tiempo del directo',()=>setTarget('live')),markDelay=button('Delay','Marcar con el tiempo del vídeo retrasado',()=>setTarget('delay'));
 mark.append(markLive,markDelay);
 function setTarget(value){target=value==='delay'?'delay':'live';write(MARK_KEY,target);refresh();}
 let enabled=false,lastMarkers='';
 function codeMarkers(now,span){
  const m=win.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),set=win.VC_SCOUT_VIDEO_BRIDGE?.getCurrentSet?.(m),out=[];
  for(const list of [...(set?.rallies||[]).map(r=>r?.actions),m?.liveRally?.actions])for(const a of Array.isArray(list)?list:[]){
   if(!String(a?.videoSource||'').startsWith('recording:'))continue;const f=markerFraction(a.videoTime,now,span);if(f!=null)out.push({f,code:String(a.code||''),time:Number(a.videoTime)});
  }
  return out;
 }
 // refresh() runs four times a second: writing an equal value would restyle the whole studio.
 const put=(el,key,value)=>{if(el[key]!==value)el[key]=value;},attr=(el,name,value)=>{if(el.getAttribute(name)!==value)el.setAttribute(name,value);};
 function refresh(){
  attr(markLive,'aria-pressed',String(target==='live'));attr(markDelay,'aria-pressed',String(target==='delay'));
  if(!enabled)return;
  const g=diag(),t=timeline(),running=!!g?.running,available=running&&t.available;
  for(const b of deck.querySelectorAll('button,select,input'))if(b!==smartSelect)put(b,'disabled',!running);
  deck.toggleAttribute('data-running',running);put(hint,'hidden',running);
  const lag=Number(g?.actualDelay),max=Number(g?.maxBufferSeconds)||45;
  put(buffer,'textContent',`${fmtSeconds(g?.buffered||0)} / ${Math.round(max)}s · ${g?.actualCameraSettings?.frameRate?Math.round(g.actualCameraSettings.frameRate)+' FPS':'— FPS'}`);put(buffer,'title','Búfer DVR');
  put(markDelay,'textContent','Delay ('+(running&&Number.isFinite(lag)?'-'+lag.toFixed(1):'-0.0')+'s)');
  put(slider,'max',String(Math.max(2,Math.round(max))));if(!sliding){put(slider,'value',String(Math.max(1,Number(g?.delaySeconds)||1)));put(offsetLabel,'textContent',fmtSeconds(running&&Number.isFinite(lag)?lag:0));}
  const span=available?Math.max(.001,t.end-t.start):0;
  put(fill.style,'width',(available?100:0)+'%');put(head.style,'left',(available?((t.current-t.start)/span)*100:100)+'%');
  {const paused=available&&t.playing===false;put(play,'textContent',paused?'▶':'⏸');put(play,'title',paused?'Reproducir':'Pausar');attr(play,'aria-label',play.title);}
  const rate=String(t.speed||1);if([...speed.options].some(o=>o.value===rate))speed.value=rate;
  let rec=null;try{rec=win.vcRecordingDiagnostics?.();}catch{}
  const list=available&&rec?.active?codeMarkers(Number(rec.elapsedMs||0)/1000,span):[];
  const key=JSON.stringify(list);if(key!==lastMarkers){lastMarkers=key;markers.replaceChildren(...list.map(x=>{const b=make('button','vc-dvr-marker');b.type='button';b.style.left=(x.f*100)+'%';
   b.dataset.grade=/#/.test(x.code)?'point':/=/.test(x.code)?'error':'neutral';b.title=x.code+' · Smart Time '+smart+'s';b.setAttribute('aria-label','Ir a '+x.code);
   b.addEventListener('click',()=>{const f=Math.max(0,Math.min(1,x.f+smart/Math.max(span,.001)));call('liveDelaySeekFraction',f);});return b;}));}
 }
 function sync(on){
  enabled=!!on&&!!card;deck.hidden=!enabled;if(enabled)installMarkClock();
  if(enabled){
   const frame=card.querySelector('#v800-video-frame'),modal=$('live-delay-modal');
   const anchor=modal&&modal.parentElement===card?modal:frame;
   if(anchor&&deck.previousElementSibling!==anchor)anchor.after(deck);else if(!anchor&&deck.parentElement!==card)card.append(deck);
   const row=$('v113-video-code')?.closest('.v113-video-code-row');if(row&&mark.parentElement!==row)row.prepend(mark);
  }else mark.remove();
  refresh();
 }
 win.setInterval(()=>{if(enabled&&!d.hidden)refresh();},250);
 return {sync,refresh,deck,mark};
}
