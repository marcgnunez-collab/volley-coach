import {QUALITY_PRESETS,presetById,planCapture,fmtClock,recordingName,pickMime,lastRallyReplays} from './capture-plan.mjs';

/** DV4 §3.1 (pp. 36–43) «Captura»: source, input, quality and destination folder;
 * Start recording (for a time) or Start programming (start and end time);
 * capture window with elapsed and total time, countdown, Start now and Stop;
 * replay of the delayed video and of the last 4 rallies (live delay module). */
const PREFS='vc21330.capture';
const css=`
#vc21330-capture{font:13px Arial,sans-serif;color:#eee;background:#4a4a4a;border:1px solid #111;border-radius:0;padding:0;width:min(760px,97vw);max-height:94dvh}
#vc21330-capture::backdrop{background:#0008}
#vc21330-capture>header{background:#000;color:#fff;font-weight:700;text-align:center;padding:8px;position:relative;font-size:15px}
#vc21330-capture>header button{position:absolute;right:6px;top:5px;width:24px;height:24px;border-radius:50%;background:#c00;color:#fff;border:1px solid #fff;font-weight:700;line-height:18px}
#vc21330-capture .body{padding:12px 14px;background:linear-gradient(#6a6a6a,#555);max-height:76dvh;overflow:auto}
#vc21330-capture fieldset{border:1px solid #8a8a8a;margin:0 0 10px;padding:8px 10px}
#vc21330-capture legend{color:#ddd;padding:0 4px}
#vc21330-capture .row{display:grid;grid-template-columns:150px 1fr;gap:6px 10px;align-items:center}
#vc21330-capture select,#vc21330-capture input[type=text]{font:12px Arial,sans-serif;background:#fff;color:#111;border:1px solid #333;padding:3px 5px}
#vc21330-capture .modes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#vc21330-capture button.dv{background:#7a7a7a;color:#fff;border:1px solid #ddd;padding:4px 12px;font:600 12px Arial,sans-serif;cursor:pointer}
#vc21330-capture button.go{background:#1f9a32;border-color:#c9f5cf}
#vc21330-capture button.stop{background:#b3131b;border-color:#f6c7c9}
#vc21330-capture .bar{height:12px;background:#9a9a9a;border:1px solid #222;position:relative;margin:6px 0}
#vc21330-capture .bar i{position:absolute;left:0;top:0;bottom:0;background:#2f6fd6}
#vc21330-capture .clock{font:700 20px ui-monospace,monospace;color:#9fd1ff}
#vc21330-capture .countdown{font:700 20px ui-monospace,monospace;color:#ff5a5a}
#vc21330-capture .rallies{display:flex;gap:6px;flex-wrap:wrap}
#vc21330-capture p.note{font-size:12px;color:#ddd;margin:6px 0}
#vc21330-capture .cfg{display:grid;grid-template-columns:1fr 240px;gap:10px}#vc21330-capture .preview{background:#111;border:1px solid #222;aspect-ratio:16/9;display:grid;place-items:center;color:#888;font-size:12px;overflow:hidden}#vc21330-capture .preview video{width:100%;height:100%;object-fit:contain}
#vc21330-rec-badge{position:fixed;right:8px;top:40%;z-index:2147483000;display:flex;gap:4px;background:#111;border:1px solid #c00;padding:4px;font:11px Arial,sans-serif;color:#fff}#vc21330-rec-badge button{background:#222;color:#fff;border:1px solid #555;padding:4px 6px;cursor:pointer;font:11px Arial,sans-serif;display:grid;justify-items:center}#vc21330-rec-badge b{color:#9fd1ff;font:700 11px ui-monospace,monospace}#vc21330-rec-badge i{color:#f33;font-style:normal;font-weight:700}
#vc21330-capture footer{display:flex;gap:8px;justify-content:flex-end;align-items:center;background:#3a3a3a;padding:8px 10px}
#vc21330-capture footer p{flex:1;margin:0;color:#cfe8cf}
`;
export function createCapture(win){
 const doc=win.document,nav=win.navigator,bridge=()=>win.VC_SCOUT_VIDEO_BRIDGE;
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);if(text)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const btn=(text,fn,cls='dv',attrs={})=>{const b=el('button',text,{type:'button',class:cls,...attrs});b.addEventListener('click',fn);return b;};
 const prefs=()=>{try{return JSON.parse(win.localStorage.getItem(PREFS)||'null')||{};}catch{return {};}};
 const savePrefs=p=>{try{win.localStorage.setItem(PREFS,JSON.stringify(p));}catch{}};
 const s={stream:null,recorder:null,chunks:[],plan:null,timer:0,folder:null,started:0,name:'',mime:''};
 let d,ui={};
 const status=t=>{if(ui.status)ui.status.textContent=t;};
 async function devices(){
  try{const list=await nav.mediaDevices?.enumerateDevices?.()||[];return {video:list.filter(x=>x.kind==='videoinput'),audio:list.filter(x=>x.kind==='audioinput')};}catch{return {video:[],audio:[]};}
 }
 async function fillDevices(){
  const {video,audio}=await devices(),p=prefs();
  ui.source.replaceChildren(...(video.length?video:[{deviceId:'',label:''}]).map((x,i)=>{const o=el('option',x.label||`Cámara ${i+1}`);o.value=x.deviceId;return o;}));
  ui.audio.replaceChildren(el('option','Sin audio',{value:'none'}),...audio.map((x,i)=>{const o=el('option',x.label||`Micrófono ${i+1}`);o.value=x.deviceId;return o;}));
  if(p.source&&[...ui.source.options].some(o=>o.value===p.source))ui.source.value=p.source;
  ui.audio.value=p.audio&&[...ui.audio.options].some(o=>o.value===p.audio)?p.audio:(audio[0]?.deviceId||'none');
 }
 function readForm(){return {source:ui.source.value,audio:ui.audio.value,quality:ui.quality.value,duration:ui.duration.value,start:ui.start.value,end:ui.end.value};}
 async function chooseFolder(){
  if(typeof win.showDirectoryPicker!=='function'){status('Este navegador no permite elegir carpeta: el vídeo se descargará al terminar.');return;}
  try{s.folder=await win.showDirectoryPicker({id:'vc-dvs-video',mode:'readwrite'});ui.folder.textContent=s.folder.name;status('Carpeta de destino elegida.');}catch{}
 }
 async function openStream(f){
  const q=presetById(f.quality);
  const video={width:{ideal:q.width},height:{ideal:q.height},frameRate:{ideal:q.fps}};if(f.source)video.deviceId={exact:f.source};
  return nav.mediaDevices.getUserMedia({video,audio:f.audio==='none'?false:(f.audio?{deviceId:{exact:f.audio}}:true)});
 }
 async function begin(){
  const f=s.form||readForm(),q=presetById(f.quality);
  for(const t of s.previewStream?.getTracks?.()||[])t.stop();s.previewStream=null;
  try{s.stream=await openStream(f);}catch(e){status('No se ha podido abrir la cámara: '+(e?.message||e));return false;}
  s.mime=pickMime(t=>win.MediaRecorder?.isTypeSupported?.(t));
  try{s.recorder=new win.MediaRecorder(s.stream,{...(s.mime?{mimeType:s.mime}:{}),videoBitsPerSecond:q.bitrate});}catch(e){stopTracks();status('No se puede grabar en este navegador: '+(e?.message||e));return false;}
  s.chunks=[];s.started=Date.now();s.name=recordingName(bridge()?.getActive?.(),new Date(),s.mime.includes('mp4')?'mp4':'webm');
  s.recorder.ondataavailable=e=>{if(e.data?.size)s.chunks.push(e.data);};
  s.recorder.onstop=()=>finish();
  s.recorder.start(5000);
  win.dispatchEvent(new win.CustomEvent('vc-capture',{detail:{state:'recording',startedAt:s.started,name:s.name}}));
  return true;
 }
 function stopTracks(){for(const t of s.stream?.getTracks?.()||[])t.stop();s.stream=null;}
 async function finish(){
  stopTracks();badge();const blob=new win.Blob(s.chunks,{type:s.mime||'video/webm'});s.chunks=[];s.recorder=null;
  win.dispatchEvent(new win.CustomEvent('vc-capture',{detail:{state:'stopped',name:s.name,bytes:blob.size}}));
  if(!blob.size){status('La grabación está vacía.');draw();return;}
  if(s.folder){try{const fh=await s.folder.getFileHandle(s.name,{create:true}),w=await fh.createWritable();await w.write(blob);await w.close();status(`Guardado ${s.name} en ${s.folder.name}.`);draw();return;}catch(e){status('No se ha podido escribir en la carpeta, se descarga el archivo.');}}
  const url=win.URL.createObjectURL(blob),a=el('a','',{href:url,download:s.name});doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),60000);
  status(`Descargado ${s.name}.`);draw();
 }
 function stop(ask=true){
  if(ask&&!win.confirm('¿Detener la captura?'))return;
  win.clearInterval(s.timer);s.timer=0;s.plan=null;badge();
  if(s.recorder&&s.recorder.state!=='inactive')s.recorder.stop();else{stopTracks();draw();}
 }
 function tick(){
  const now=Date.now(),p=s.plan;if(!p)return;
  if(!s.recorder&&now>=p.startAt){begin().then(ok=>{if(!ok){s.plan=null;win.clearInterval(s.timer);s.timer=0;}draw();});p.startAt=Infinity;}
  if(s.recorder&&now>=p.stopAt){stop(false);return;}
  paintClock();
 }
 function badge(){
  let b=doc.getElementById('vc21330-rec-badge');const busy=!!(s.plan||s.recorder);
  if(!busy){b?.remove();return;}
  if(!b){b=el('div','',{id:'vc21330-rec-badge',role:'group','aria-label':'Captura en curso'});const c=el('button','',{type:'button','aria-label':'Abrir la captura'});c.append(el('b','00:00:00'),el('i','REC'),el('span','Captura'));c.addEventListener('click',open);const r=el('button','',{type:'button','aria-label':'Repetición'});r.append(el('span','▶'),el('span','Repetición'));r.addEventListener('click',()=>{const p=prefs();if(p.replayLast){const last=lastRallyReplays(bridge()?.getActive?.(),{count:1,delay:Number(win.liveDelayDiagnostics?.()?.delaySeconds)||6,buffer:Number(win.liveDelayDiagnostics?.()?.maxBufferSeconds)||120})[0];if(last?.available){win.liveDelayReplay?.(last.seconds);return;}}win.openLiveDelay?.();});b.append(c,r);doc.body.append(b);}
  const t=b.querySelector('b'),i=b.querySelector('i');if(s.recorder){t.textContent=fmtClock(Date.now()-s.started);i.textContent='REC';}else{t.textContent=s.plan&&s.plan.startAt!==Infinity?'−'+fmtClock(s.plan.startAt-Date.now()):'…';i.textContent='PROG';}
 }
 function paintClock(){
  badge();
  const p=s.plan;if(!ui.clock||!p)return;const now=Date.now();
  if(!s.recorder){ui.countdown.textContent=p.startAt===Infinity?'…':fmtClock(p.startAt-now);ui.clock.textContent='00:00:00';ui.bar.style.width='0%';return;}
  const total=p.stopAt-s.started,el2=now-s.started;ui.countdown.textContent='';ui.clock.textContent=fmtClock(el2);ui.total.textContent=fmtClock(total);ui.bar.style.width=Math.min(100,el2/total*100).toFixed(1)+'%';
 }
 function startPlan(mode){
  const f=readForm();savePrefs(f);s.form=f;const p=planCapture({mode,duration:f.duration,start:f.start,end:f.end});
  if(p.error){status(p.error);return;}
  s.plan=p;win.clearInterval(s.timer);s.timer=win.setInterval(tick,500);draw();tick();
  status(mode==='program'?'Programación activa: la grabación empezará a la hora indicada.':'Grabando.');
 }
 function replayBox(){
  const box=el('fieldset');box.append(el('legend','Repetición'));
  const diag=()=>{try{return win.liveDelayDiagnostics?.()||{};}catch{return {};}};
  const g=diag(),running=!!g.running;
  const delay=el('select','',{'aria-label':'Retardo de la repetición'});for(const n of [3,6,10,15,20,30])delay.append(el('option',n+' s',{value:String(n)}));delay.value=String([3,6,10,15,20,30].includes(g.delaySeconds)?g.delaySeconds:6);
  delay.addEventListener('change',()=>win.liveDelaySetDelay?.(Number(delay.value)));
  const top=el('div','',{class:'rallies'});
  top.append(btn(running?'Ver repetición':'Abrir repetición',()=>{win.openLiveDelay?.();},'dv',{id:'vc21330-replay'}),el('span','Retardo: '),delay,btn('Volver al directo',()=>win.liveDelayReturn?.()));
  const rallies=el('div','',{class:'rallies'});
  const list=lastRallyReplays(bridge()?.getActive?.(),{delay:Number(g.delaySeconds)||6,buffer:Number(g.maxBufferSeconds)||120});
  if(!list.length)rallies.append(el('span','Aún no hay rallies cerrados.'));
  for(const r of list){const b=btn(`Rally −${r.index} · set ${r.set}`,()=>{if(win.liveDelayReplay?.(r.seconds)===undefined&&!running)status('Abre primero la repetición.');},'dv');b.disabled=!running||!r.available;b.title=r.available?'Volver a ver este rally':'Este rally ya no está en el búfer de la repetición';rallies.append(b);}
  box.append(top,el('p','Últimos 4 rallies:',{class:'note'}),rallies,el('p','La repetición usa la cámara del vídeo diferido y guarda los últimos minutos según su búfer.',{class:'note'}));
  return box;
 }
 function draw(){
  if(!d)return;
  const busy=!!(s.plan||s.recorder);
  const body=el('div','',{class:'body'});
  const cfg=el('fieldset');cfg.append(el('legend','Captura y streaming · Configuración'));
  const row=el('div','',{class:'row'});
  ui.source=el('select','',{'aria-label':'Fuente de vídeo'});ui.audio=el('select','',{'aria-label':'Fuente de audio'});
  ui.quality=el('select','',{'aria-label':'Calidad'});for(const q of QUALITY_PRESETS)ui.quality.append(el('option',q.label,{value:q.id}));ui.quality.value=prefs().quality||'hd';
  ui.folder=el('span',s.folder?.name||'Descargas del navegador');
  const folderBox=el('div');folderBox.append(ui.folder,' ',btn('Examinar…',chooseFolder));
  row.append(el('span','Fuente de vídeo'),ui.source,el('span','Fuente de audio'),ui.audio,el('span','Entrada / calidad'),ui.quality,el('span','Carpeta de destino'),folderBox);
  ui.preview=el('div','',{class:'preview'});if(s.stream){const v=el('video');v.muted=true;v.autoplay=true;v.playsInline=true;v.srcObject=s.stream;ui.preview.append(v);v.play?.().catch?.(()=>{});}else ui.preview.append(el('span','Vista previa'));
  const prev=btn('Vista previa',async()=>{if(s.stream)return;try{const t=await openStream(readForm());ui.preview.replaceChildren();const v=el('video');v.muted=true;v.autoplay=true;v.srcObject=t;ui.preview.append(v);s.previewStream=t;}catch(e){status('No se ha podido abrir la cámara: '+(e?.message||e));}});
  const opts=el('div');const o=prefs();
  const chk=(key,title,dis)=>{const i=el('input','',{type:'checkbox'});i.checked=!!o[key];if(dis)i.disabled=true;i.addEventListener('change',()=>{const p2=prefs();p2[key]=i.checked;savePrefs(p2);});const l=el('label');l.style.cssText='display:flex;gap:6px;align-items:center';l.append(i,el('span',title));return l;};
  opts.append(chk('replayLast','Repetir el último rally (botón Repetición)'),chk('deinterlace','Desentrelazado (lo hace el navegador)',true),chk('streamDuring','Transmitir streaming durante la captura',true));
  const left=el('div');left.append(row,opts);const right=el('div');right.append(ui.preview,prev);const grid=el('div','',{class:'cfg'});grid.append(left,right);
  cfg.append(grid,el('p','Sirven cámaras USB, webcams y capturadoras HDMI que el equipo reconoce como cámara (por ejemplo, las de tipo «plug and play»). Las cámaras IP por RTSP no se pueden abrir desde un navegador. «Transmitir durante la captura» se hace desde Vídeo · Streaming.',{class:'note'}));
  for(const x of [ui.source,ui.audio,ui.quality])x.disabled=busy;
  const p=prefs();
  ui.duration=el('input','',{type:'text',value:p.duration||'03:00','aria-label':'Tiempo de grabación hh:mm',size:'6'});
  ui.start=el('input','',{type:'text',value:p.start||'','aria-label':'Hora de inicio HH:MM',placeholder:'20:30',size:'6'});
  ui.end=el('input','',{type:'text',value:p.end||'','aria-label':'Hora de fin HH:MM',placeholder:'22:30',size:'6'});
  const rec=el('fieldset');rec.append(el('legend','1 · Iniciar grabación'),el('span','Tiempo de grabación (hh:mm) '),ui.duration,el('br'),btn('Iniciar grabación',()=>startPlan('record'),'dv go',{id:'vc21330-record'}));
  const prog=el('fieldset');prog.append(el('legend','2 · Iniciar programación'),el('span','Inicio '),ui.start,el('span',' Fin '),ui.end,el('br'),btn('Iniciar programación',()=>startPlan('program'),'dv go',{id:'vc21330-program'}));
  for(const x of [...rec.querySelectorAll('input,button'),...prog.querySelectorAll('input,button')])x.disabled=busy;
  const modes=el('div','',{class:'modes'});modes.append(rec,prog);
  const live=el('fieldset');live.append(el('legend','Captura'));
  ui.clock=el('span','00:00:00',{class:'clock'});ui.total=el('span',s.plan&&s.recorder?fmtClock(s.plan.stopAt-s.started):'00:00:00');ui.countdown=el('span','',{class:'countdown'});
  const bar=el('div','',{class:'bar'});ui.bar=el('i');bar.append(ui.bar);
  const info=el('div');info.append(ui.clock,el('span',' / '),ui.total,' ',ui.countdown);
  const act=el('div','',{class:'rallies'});
  if(s.plan&&!s.recorder)act.append(btn('Empezar ahora',()=>{if(s.plan){s.plan.startAt=Date.now();tick();}},'dv go',{id:'vc21330-now'}));
  act.append(btn('■ Detener',()=>stop(true),'dv stop',{id:'vc21330-stop',...(busy?{}:{disabled:''})}));
  live.append(el('p',busy?(s.recorder?`Grabando ${s.name}`:'Esperando la hora de inicio'):'Sin captura en curso.',{class:'note'}),info,bar,act);
  body.append(cfg,modes,live,replayBox());
  const head=el('header'),x=el('button','×',{type:'button','aria-label':'Cerrar'});x.addEventListener('click',()=>d.close());head.append(el('span','Captura',{id:'vc21330-title'}),x);
  const foot=el('footer');ui.status=el('p','',{'aria-live':'polite'});foot.append(ui.status,btn('Cerrar',()=>d.close()));
  d.replaceChildren(el('style',css),head,body,foot);
  fillDevices();paintClock();
 }
 function open(){
  d=doc.getElementById('vc21330-capture');if(!d){d=el('dialog','',{id:'vc21330-capture','aria-labelledby':'vc21330-title'});doc.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());d.addEventListener('close',()=>{for(const t of s.previewStream?.getTracks?.()||[])t.stop();s.previewStream=null;});}
  draw();if(!d.open)d.showModal();return d;
 }
 return {open,stop:()=>stop(false),state:()=>({recording:!!s.recorder,programmed:!!(s.plan&&!s.recorder),name:s.name})};
}
