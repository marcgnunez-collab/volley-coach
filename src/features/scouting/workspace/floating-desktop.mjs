/** V21.25.6: native-node window manager. No match or media ownership.
 * All coordinates are CSS pixels relative to the existing scouting drawer.
 * Layout preferences are local to the browser, never part of a match.
 */
const KEY='vc1.scout.desktop.v1',LIBRARY_KEY='vc1.scout.compositions.v1',HEADER=30;
export const FLOATING_PRESETS=Object.freeze([['match','Match Control'],['video','Vídeo prioritario'],['balanced','Equilibrado'],['scout','Scouting sin vídeo'],['codes','Edición de códigos'],['only-video','Solo vídeo'],['dv4','Data Volley 4']].map(Object.freeze));
const DEFS=Object.freeze({
 video:{selector:'.v112-video-card',title:'Vídeo · Live & Delay',min:[280,160]},
 scoreboard:{selector:'#vc2171-match-control',title:'Control del partido',min:[280,150]},
 codes:{selector:'#vc212-code-history',title:'Lista de códigos',min:[240,130]},
 scouting:{selector:'.v113-video-code-row',title:'Barra de scouting',min:[280,68]}
});
const IDS=Object.keys(DEFS);
// A blocked/quota-exhausted localStorage must not discard the current layout.
// Session fallback survives a reload in this tab, not closing the browser.
const fallbackKey=key=>'vc1.desktop.session.'+key;
export function readDesktopPreference(win,key){
 try{const fallback=win.sessionStorage.getItem(fallbackKey(key));if(fallback!==null)return {raw:fallback,scope:'session'};}catch{}
 try{return {raw:win.localStorage.getItem(key),scope:'local'};}catch{return {raw:null,scope:'memory'};}
}
export function writeDesktopPreference(win,key,value){
 try{
  win.localStorage.setItem(key,value);
  try{win.sessionStorage.removeItem(fallbackKey(key));}catch{}
  return 'local';
 }catch{
  try{win.sessionStorage.setItem(fallbackKey(key),value);return 'session';}catch{return 'memory';}
 }
}
// Isolated preferences database: never store a match, video, token or cloud journal.
export function desktopPreferenceBackend(win){
 let opening;
 const connect=()=>opening??=new Promise((resolve,reject)=>{
  let request,done=false;
  const finish=(error,db)=>{if(done){db?.close();return;}done=true;win.clearTimeout(timer);error?reject(error):resolve(db);};
  const timer=win.setTimeout(()=>finish(Error('Desktop database unavailable')),2500);
  try{
   request=win.indexedDB.open('vc1-desktop-preferences-v1',1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('preferences'))request.result.createObjectStore('preferences');};
   request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null;};finish(null,db);};
   request.onerror=request.onblocked=()=>finish(Error('Desktop database blocked'));
  }catch(error){finish(error);}
 }).catch(error=>{opening=null;throw error;});
 async function transaction(key,value){
  const db=await connect();
  return new Promise((resolve,reject)=>{
   let tx,req,result;const timer=win.setTimeout(()=>{try{tx?.abort();}catch{}reject(Error('Desktop transaction timeout'));},2500);
   const fail=()=>{win.clearTimeout(timer);reject(Error('Desktop transaction failed'));};
   try{
    tx=db.transaction('preferences',value===undefined?'readonly':'readwrite');
    const store=tx.objectStore('preferences');
    req=value===undefined?store.get(key):store.put(value,key);
    req.onsuccess=()=>{result=req.result;};
    tx.oncomplete=()=>{win.clearTimeout(timer);resolve(result);};
    tx.onerror=tx.onabort=fail;
   }catch{fail();}
  });
 }
 return {get:key=>transaction(key),put:(key,value)=>transaction(key,value)};
}
export function createDesktopPreferenceStore(win,backend=desktopPreferenceBackend(win)){
 const versions=new Map();let stamp=0;
 const newKey=key=>key+'.v258';
 function record(raw){try{const r=typeof raw==='string'?JSON.parse(raw):raw;return r?.version===1&&Number.isFinite(r.stamp)&&typeof r.raw==='string'?r:null;}catch{return null;}}
 function initial(key){
  const current=readDesktopPreference(win,newKey(key)),entry=record(current.raw);
  if(entry)return {...current,...entry};
  const old=readDesktopPreference(win,key);return {...old,stamp:0};
 }
 async function load(key){
  const base=initial(key),revision=versions.get(key)||0;
  let stored;try{stored=record(await backend.get(key));}catch{return base;}
  if((versions.get(key)||0)!==revision)return initial(key);
  if(stored&&stored.stamp>=base.stamp){stamp=Math.max(stamp,stored.stamp);return {...stored,scope:'indexeddb'};}
  if(base.raw!==null){
   const migration={version:1,stamp:base.stamp||Date.now(),raw:base.raw};
   stamp=Math.max(stamp,migration.stamp);
   try{await backend.put(key,migration);return {...migration,scope:'indexeddb'};}catch{}
  }
  return base;
 }
 function save(key,raw){
  versions.set(key,(versions.get(key)||0)+1);
  stamp=Math.max(stamp+1,Date.now(),initial(key).stamp+1);
  const entry={version:1,stamp,raw};
  const fallback=writeDesktopPreference(win,newKey(key),JSON.stringify(entry));
  return Promise.resolve().then(()=>backend.put(key,entry)).then(()=> 'indexeddb',()=>fallback);
 }
 return {initial,load,save};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const finite=(v,f)=>Number.isFinite(v)?v:f;
export function fitFloatingRect(rect,bounds,min=[240,100]){
 const W=Math.max(1,finite(bounds.w,1)),H=Math.max(1,finite(bounds.h,1));
 const w=clamp(finite(rect?.w,W),Math.min(min[0],W),W),h=clamp(finite(rect?.h,H),Math.min(min[1],H),H);
 return {x:Math.round(clamp(finite(rect?.x,0),0,W-w)),y:Math.round(clamp(finite(rect?.y,0),0,H-h)),w:Math.round(w),h:Math.round(h)};
}
export function defaultFloatingLayout(b,preset='match'){
 const W=Math.max(1,b.w),H=Math.max(1,b.h),g=8;
 const fraction=(preset==='balanced'||preset==='scout') ? .5 : preset==='codes' ? .56 : preset==='match' ? .48 : preset==='video' ? .35 : .47;
 const right=clamp(Math.round(W*fraction),280,Math.max(280,W-280-g)),left=W-right-g;
 const mid=clamp(Math.round((H-g)*(preset==='match'?.46:.57)),150,Math.max(150,H-130-g)),bottom=74;
 const specs={video:{x:0,y:0,w:left,h:H-bottom-g},scoreboard:{x:left+g,y:0,w:right,h:mid},codes:{x:left+g,y:mid+g,w:right,h:H-mid-g},scouting:{x:0,y:H-bottom,w:left,h:bottom}};
 if(preset==='scout'){specs.scoreboard={...specs.video};specs.codes={x:left+g,y:0,w:right,h:H};}
 if(preset==='only-video')specs.video={x:0,y:0,w:W,h:H};
 // DV4 pp. 62–65: the scouting window (court between both rosters) on the left with the bar under it,
 // the code list as a tall column on the right; the video lives in its own window.
 if(preset==='dv4'){const list=clamp(Math.round(W*.36),280,Math.max(280,W-280-g)),main=W-list-g;
  specs.scoreboard={x:0,y:0,w:main,h:H-bottom-g};specs.scouting={x:0,y:H-bottom,w:main,h:bottom};specs.codes={x:main+g,y:0,w:list,h:H};}
 return Object.fromEntries(IDS.map((id,i)=>[id,{rect:fitFloatingRect(specs[id],b,DEFS[id].min),mode:(preset==='scout'||preset==='dv4')&&id==='video'||preset==='only-video'&&id!=='video'?'closed':'open',dock:'float',max:false,z:i}]));
}
// Version 2 uses relative coordinates; version 1 (pixel coordinates) remains readable.
export function encodeFloatingLayout(states,b){
 const w=Math.max(1,b.w),h=Math.max(1,b.h);
 return {version:2,windows:Object.fromEntries(IDS.map(id=>{const s=states[id],r=fitFloatingRect(s.rect,b,DEFS[id].min);return [id,{...s,rect:{x:r.x/w,y:r.y/h,w:r.w/w,h:r.h/h}}];}))};
}
export function decodeFloatingLayout(raw,b){
 const defaults=defaultFloatingLayout(b);let parsed;
 try{parsed=typeof raw==='string'?JSON.parse(raw):raw;}catch{return defaults;}
 if(!parsed||![1,2].includes(parsed.version)||!parsed.windows||typeof parsed.windows!=='object')return defaults;
 for(const id of IDS){
  const v=parsed.windows[id];if(!v||typeof v!=='object')continue;
  const r=v.rect,relative=parsed.version===2,limit=relative?1:10000;
  if(r&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))&&r.w>0&&r.h>0&&r.w<=limit&&r.h<=limit){
   const pixel={x:clamp(r.x,0,limit)*(relative?b.w:1),y:clamp(r.y,0,limit)*(relative?b.h:1),w:r.w*(relative?b.w:1),h:r.h*(relative?b.h:1)};
   defaults[id].rect=fitFloatingRect(pixel,b,DEFS[id].min);
  }
  defaults[id].mode=['open','min','closed'].includes(v.mode)?v.mode:'open';
  defaults[id].dock=['float','left','right','bottom'].includes(v.dock)?v.dock:'float';
  defaults[id].max=v.max===true;
  defaults[id].z=clamp(finite(v.z,defaults[id].z),0,10000);
 }
 IDS.slice().sort((a,b)=>defaults[a].z-defaults[b].z).forEach((id,i)=>defaults[id].z=i);
 return defaults;
}
export function compositionName(value){return typeof value==='string'?value.trim().slice(0,48):'';}
export function readFloatingCompositions(raw){
 try{const values=JSON.parse(raw);if(!Array.isArray(values))return [];const seen=new Set(),result=[];
  for(const entry of values){const name=compositionName(entry?.name),layout=entry?.layout;if(!name||seen.has(name)||layout?.version!==2||!layout.windows||typeof layout.windows!=='object')continue;seen.add(name);result.push({name,layout});if(result.length===20)break;}
  return result;
 }catch{return [];}
}
// Maximizing is a temporary single-window view, not a closure of other panels.
export function visibleFloatingWindows(states){
 const open=IDS.filter(id=>states[id].mode==='open');
 const maximized=open.filter(id=>states[id].max).sort((a,b)=>states[b].z-states[a].z)[0];
 return maximized?[maximized]:open;
}
export function floatingRect(state,bounds,min){
 const {w,h}=bounds;
 if(state.max)return fitFloatingRect({x:0,y:0,w,h},bounds,min);
 if(state.dock==='left')return fitFloatingRect({x:0,y:0,w:w*.45,h},bounds,min);
 if(state.dock==='right')return fitFloatingRect({x:w*.55,y:0,w:w*.45,h},bounds,min);
 if(state.dock==='bottom')return fitFloatingRect({x:0,y:h*.62,w,h:h*.38},bounds,min);
 return fitFloatingRect(state.rect,bounds,min);
}
export function createFloatingDesktop(win,{drawer,toolbar}){
 const d=win.document,entries=new Map(),preferences=createDesktopPreferenceStore(win);
 let enabled=false,states=null,gesture=null,stateBounds=null,compositions=[],layoutEpoch=0,compositionEpoch=0;
 const compositionsReady=preferences.load(LIBRARY_KEY).then(({raw})=>{compositions=readFloatingCompositions(raw);});
 const make=(tag,label='')=>{const el=d.createElement(tag);el.textContent=label;return el;};
 function button(label,title,fn){const b=make('button',label);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',fn);return b;}
 const rail=make('nav');rail.id='vc25-window-rail';rail.setAttribute('aria-label','Ventanas del escritorio');rail.hidden=true;
 const status=make('span');status.setAttribute('role','status');
 const restoreButtons=new Map();
 for(const id of IDS){const b=button(DEFS[id].title,'Abrir '+DEFS[id].title,()=>{if(!states||!entries.has(id))return;openWindow(id);});b.dataset.vc25Restore=id;rail.append(b);restoreButtons.set(id,b);}
 const openCompositions=button('Composiciones','Guardar o cargar composiciones',showCompositions);
 const matchControl=button('Match Control','Aplicar distribución Match Control (conserva las composiciones guardadas)',()=>applyPreset('match'));
 matchControl.id='vc25-match-preset';
 rail.append(matchControl,openCompositions,status);drawer.append(rail);
 const dialog=make('dialog');dialog.id='vc25-compositions';dialog.setAttribute('aria-label','Composiciones del escritorio');
 const heading=make('header');heading.append(make('strong','Composiciones del escritorio'),button('×','Cerrar composiciones',()=>dialog.close()));
 const preset=make('select');preset.setAttribute('aria-label','Composición predefinida');
 for(const [id,title] of FLOATING_PRESETS){const o=make('option',title);o.value=id;preset.append(o);}
 const presetRow=make('div');presetRow.append(preset,button('Aplicar','Aplicar composición predefinida',()=>{applyPreset(preset.value);dialog.close();}));
 const name=make('input');name.type='text';name.maxLength=48;name.placeholder='Nombre de la composición';name.setAttribute('aria-label','Nombre de la composición');
 const saved=make('select');saved.setAttribute('aria-label','Composiciones guardadas');
 const message=make('p');message.setAttribute('role','status');
 const saveRow=make('div');saveRow.append(name,button('Guardar / actualizar','Guardar composición con este nombre',()=>{
  const n=compositionName(name.value);if(!n){message.textContent='Escribe un nombre.';return;}
  if(compositions.length>=20&&!compositions.some(c=>c.name===n)){message.textContent='Máximo de 20 composiciones. Elimina una primero.';return;}
  const entry={name:n,layout:encodeFloatingLayout(states,stateBounds||bounds())};
  compositions=[...compositions.filter(c=>c.name!==n),entry];refreshCompositions(n);persistCompositions('Composición guardada.','Guardada');
 }));
 const savedRow=make('div');savedRow.append(saved,button('Abrir','Abrir composición guardada',()=>{const item=compositions.find(c=>c.name===saved.value);if(item){replaceLayout(decodeFloatingLayout(item.layout,bounds()));dialog.close();}}),button('Eliminar','Eliminar composición seleccionada',()=>{
  if(!saved.value)return;compositions=compositions.filter(c=>c.name!==saved.value);refreshCompositions();persistCompositions('Composición eliminada.','Eliminada');
 }));
 saved.addEventListener('change',()=>{name.value=saved.value;});
 dialog.append(heading,make('h3','Predeterminadas'),presetRow,make('h3','Mis composiciones'),saveRow,savedRow,message);d.body.append(dialog);
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 function showCompositions(){if(!enabled)return false;void compositionsReady.then(()=>{if(!enabled||dialog.open)return;refreshCompositions();dialog.showModal();});return true;}
 function refreshCompositions(selected=saved.value){saved.replaceChildren();if(!compositions.length){const empty=make('option','Sin composiciones guardadas');empty.value='';saved.append(empty);}
  for(const c of compositions){const o=make('option',c.name);o.value=c.name;saved.append(o);}if(compositions.some(c=>c.name===selected))saved.value=selected;
 }
 function persistCompositions(success,verb){
  const epoch=++compositionEpoch;message.textContent='Guardando…';
  void preferences.save(LIBRARY_KEY,JSON.stringify(compositions)).then(scope=>{
   if(epoch!==compositionEpoch)return;
   message.textContent=scope==='local'||scope==='indexeddb'?success:scope==='session'?verb+' en esta pestaña; no es permanente.':verb+' solo en memoria.';
  });
 }
 function replaceLayout(next){cancelGesture();states=next;stateBounds=bounds();render();save();}
 function applyPreset(id){if(!enabled||!FLOATING_PRESETS.some(([key])=>key===id))return false;replaceLayout(defaultFloatingLayout(bounds(),id));return true;}
 function openWindow(id){if(!enabled||!states||!entries.has(id))return false;for(const other of IDS)if(other!==id)states[other].max=false;states[id].mode='open';raise(id);render();save();return true;}
 function maximize(id){if(!enabled||!states||!entries.has(id))return false;for(const other of IDS)if(other!==id)states[other].max=false;states[id].max=states[id].mode==='open'?!states[id].max:true;states[id].mode='open';raise(id);render();save();return true;}
 function cancelGesture(){if(!gesture)return;const g=gesture;gesture=null;states[g.id]=g.old;try{if(g.handle.hasPointerCapture(g.pointer))g.handle.releasePointerCapture(g.pointer);}catch{}}

 function bounds(){const dr=drawer.getBoundingClientRect(),tr=toolbar.getBoundingClientRect();return {w:Math.max(1,drawer.clientWidth-12),h:Math.max(1,drawer.clientHeight-Math.max(0,tr.bottom-dr.top)-62),left:6,top:Math.max(0,tr.bottom-dr.top)+6};}
 function showScope(scope){status.textContent=scope==='indexeddb'||scope==='local'?'Diseño guardado en este dispositivo':scope==='session'?'Diseño guardado en esta pestaña':'Diseño no guardado: almacenamiento bloqueado';}
 function save(){
  const epoch=++layoutEpoch;status.textContent='Guardando diseño…';
  void preferences.save(KEY,JSON.stringify(encodeFloatingLayout(states,stateBounds||bounds()))).then(scope=>{if(epoch===layoutEpoch)showScope(scope);});
 }
 function restoreLayout(b){
  const epoch=layoutEpoch,{raw,scope}=preferences.initial(KEY);
  states=decodeFloatingLayout(raw,b);stateBounds=b;
  status.textContent=raw===null?'':'Recuperando diseño…';
  void preferences.load(KEY).then(result=>{
   if(epoch!==layoutEpoch)return;
   const target=enabled?bounds():stateBounds;
   if(result.raw!==null){cancelGesture();states=decodeFloatingLayout(result.raw,target);stateBounds=target;showScope(result.scope);if(enabled)render();}
   else status.textContent='';
  });
 }
 function raise(id){if(!states)return;const sorted=IDS.filter(k=>k!==id).sort((a,b)=>states[a].z-states[b].z);[...sorted,id].forEach((k,i)=>states[k].z=i);}
 function prop(el,k,v){if(el.style.getPropertyValue(k)!==v)el.style.setProperty(k,v);}
 function geometry(el,r,z){for(const [k,v] of Object.entries({x:r.x,y:r.y,w:r.w,h:r.h,z}))prop(el,'--vc25-'+k,k==='z'?String(v):v+'px');}
 function clean(el){for(const k of ['x','y','w','h','z'])el.style.removeProperty('--vc25-'+k);el.removeAttribute('data-vc25-panel');el.removeAttribute('data-vc25-hidden');}
 function detach(id){const e=entries.get(id);if(!e)return;clean(e.node);if(e.inert===false)e.node.removeAttribute('inert');else e.node.setAttribute('inert','');e.node.removeEventListener('pointerdown',e.front,true);e.header.remove();e.resize.remove();entries.delete(id);}
 function setMode(id,mode){states[id].mode=mode;render();save();restoreButtons.get(id)?.focus({preventScroll:true});}
 function attach(id,node){
  const def=DEFS[id],header=make('div');header.className='vc25-window-header';header.dataset.vc25Header=id;header.tabIndex=0;
  header.setAttribute('aria-label',def.title+' · flechas para mover, Mayús y flechas para redimensionar');
  const name=make('strong',def.title),dock=make('select');dock.setAttribute('aria-label','Acoplar '+def.title);
  for(const [v,t] of [['float','Flotante'],['left','Izquierda'],['right','Derecha'],['bottom','Abajo']]){const o=make('option',t);o.value=v;dock.append(o);}
  dock.addEventListener('change',()=>{states[id].dock=dock.value;states[id].max=false;raise(id);render();save();});
  const max=button('□','Maximizar '+def.title,()=>maximize(id));
  header.addEventListener('dblclick',e=>{if(!e.target.closest?.('button,select'))maximize(id);});
  header.append(name,dock,button('−','Minimizar '+def.title,()=>setMode(id,'min')),max,button('×','Cerrar '+def.title,()=>setMode(id,'closed')));
  const resize=make('div','');resize.className='vc25-window-resize';resize.dataset.vc25Resize=id;resize.setAttribute('aria-hidden','true');
  const front=()=>{if(enabled&&states[id].mode==='open'){const prev=states[id].z;raise(id);render();if(states[id].z!==prev)save();}};
  node.addEventListener('pointerdown',front,true);node.dataset.vc25Panel=id;
  entries.set(id,{node,header,resize,dock,max,front,inert:node.hasAttribute('inert')});
  drawer.append(header,resize);
  function start(e,kind){
   if(!enabled||gesture||e.button!==0||!e.isPrimary||e.target.closest?.('button,select,option')||states[id].max||kind==='resize'&&states[id].dock!=='float')return;
   layoutEpoch++;const b=bounds(),s=states[id],r=floatingRect(s,b,def.min);gesture={id,kind,pointer:e.pointerId,x:e.clientX,y:e.clientY,r,moved:false,old:{...s,rect:{...s.rect}},handle:e.currentTarget};
   raise(id);gesture.handle.setPointerCapture(e.pointerId);e.preventDefault();render();
  }
  header.addEventListener('pointerdown',e=>start(e,'move'));resize.addEventListener('pointerdown',e=>start(e,'resize'));
  for(const el of [header,resize]){
   el.addEventListener('pointermove',e=>{if(gesture?.pointer!==e.pointerId||gesture.id!==id)return;const g=gesture,dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.moved){if(Math.hypot(dx,dy)<3)return;g.moved=true;states[id].dock='float';states[id].rect=g.r;}const b=bounds(),r=g.r;states[id].rect=fitFloatingRect(g.kind==='move'?{...r,x:r.x+dx,y:r.y+dy}:{...r,w:Math.min(b.w-r.x,r.w+dx),h:Math.min(b.h-r.y,r.h+dy)},b,def.min);render();});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>{if(gesture?.pointer!==e.pointerId||gesture.id!==id)return;const g=gesture;gesture=null;if(event!=='pointerup')states[id]=g.old;render();if(event==='pointerup')save();else if(status.textContent==='Recuperando diseño…')status.textContent='';});
  }
  header.addEventListener('keydown',e=>{if(e.target!==header||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||states[id].max)return;e.preventDefault();e.stopPropagation();const b=bounds(),r=floatingRect(states[id],b,def.min);states[id].dock='float';const dx=e.key==='ArrowRight'?12:e.key==='ArrowLeft'?-12:0,dy=e.key==='ArrowDown'?12:e.key==='ArrowUp'?-12:0;states[id].rect=fitFloatingRect(e.shiftKey?{...r,w:Math.min(b.w-r.x,r.w+dx),h:Math.min(b.h-r.y,r.h+dy)}:{...r,x:r.x+dx,y:r.y+dy},b,def.min);raise(id);render();save();});
 }
 function render(){
  if(!enabled||!states)return;const b=bounds();
  if(stateBounds&&(stateBounds.w!==b.w||stateBounds.h!==b.h)){cancelGesture();states=decodeFloatingLayout(encodeFloatingLayout(states,stateBounds),b);}
  stateBounds=b;
  const visible=visibleFloatingWindows(states),foreground=visible.slice().sort((a,b)=>states[b].z-states[a].z)[0];
  for(const id of IDS){
   const e=entries.get(id),s=states[id],btt=restoreButtons.get(id),open=visible.includes(id);btt.disabled=!e;btt.setAttribute('aria-pressed',String(!!e&&open));btt.dataset.windowState=s.mode==='open'&&!open?'covered':s.mode;if(!e)continue;
   const r=floatingRect(s,b,DEFS[id].min),x=b.left+r.x,y=b.top+r.y,z=40+s.z*3;
   e.header.hidden=!open;e.header.toggleAttribute('data-vc25-active',id===foreground);e.resize.hidden=!open||s.max||s.dock!=='float';
   e.node.toggleAttribute('data-vc25-hidden',!open);e.node.toggleAttribute('inert',!open||e.inert);
   geometry(e.header,{x,y,w:r.w,h:HEADER},z+1);
   geometry(e.node,{x,y:y+HEADER,w:r.w,h:Math.max(1,r.h-HEADER)},z);
   geometry(e.resize,{x:x+r.w-14,y:y+r.h-14,w:14,h:14},z+2);
   const maxLabel=(s.max?'Restaurar ':'Maximizar ')+DEFS[id].title;
   e.dock.value=s.dock;e.max.textContent=s.max?'❐':'□';e.max.title=maxLabel;e.max.setAttribute('aria-label',maxLabel);e.max.setAttribute('aria-pressed',String(s.max));
  }
 }
 function refresh(){
  if(!enabled)return;
  for(const id of IDS){const node=drawer.querySelector(DEFS[id].selector),old=entries.get(id);if(old&&old.node!==node)detach(id);if(node&&!entries.has(id))attach(id,node);}
  render();
 }
 function sync(wanted){
  const b=bounds(),on=!!wanted&&win.innerWidth>=761&&b.w>=600&&b.h>=310;
  if(on!==enabled){
   enabled=on;drawer.toggleAttribute('data-vc25-floating',on);rail.hidden=!on;
   if(on){if(!states)restoreLayout(b);}
   else{cancelGesture();if(dialog.open)dialog.close();for(const id of IDS)detach(id);}
  }
  if(on)refresh();
  return on;
 }
 return {sync,refresh,open:openWindow,maximize,applyPreset,showCompositions,isEnabled:()=>enabled};
}
