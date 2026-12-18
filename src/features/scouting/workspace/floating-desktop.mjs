/** V21.25.0: native-node window manager. No match or media ownership.
 * All coordinates are CSS pixels relative to the existing scouting drawer.
 * Layout preferences are local to the browser, never part of a match.
 */
const KEY='vc1.scout.desktop.v1',HEADER=28;
const DEFS=Object.freeze({
 video:{selector:'.v112-video-card',title:'Vídeo · Live & Delay',min:[280,160]},
 scoreboard:{selector:'#vc2171-match-control',title:'Scouting Window',min:[280,150]},
 codes:{selector:'#vc212-code-history',title:'Codes List',min:[240,130]},
 scouting:{selector:'.v113-video-code-row',title:'Scouting Bar',min:[280,68]}
});
const IDS=Object.keys(DEFS);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const finite=(v,f)=>Number.isFinite(v)?v:f;
export function fitFloatingRect(rect,bounds,min=[240,100]){
 const W=Math.max(1,finite(bounds.w,1)),H=Math.max(1,finite(bounds.h,1));
 const w=clamp(finite(rect?.w,W),Math.min(min[0],W),W),h=clamp(finite(rect?.h,H),Math.min(min[1],H),H);
 return {x:Math.round(clamp(finite(rect?.x,0),0,W-w)),y:Math.round(clamp(finite(rect?.y,0),0,H-h)),w:Math.round(w),h:Math.round(h)};
}
export function defaultFloatingLayout(b){
 const W=b.w,H=b.h,g=6,right=clamp(Math.round(W*.35),280,Math.max(280,W-286)),left=W-right-g,mid=clamp(Math.round(H*.42),150,Math.max(150,H-136)),bottom=80;
 const specs={video:{x:0,y:0,w:left,h:H-bottom-g},scoreboard:{x:left+g,y:0,w:right,h:mid},codes:{x:left+g,y:mid+g,w:right,h:H-mid-g},scouting:{x:0,y:H-bottom,w:left,h:bottom}};
 return Object.fromEntries(IDS.map((id,i)=>[id,{rect:fitFloatingRect(specs[id],b,DEFS[id].min),mode:'open',dock:'float',max:false,z:i}]));
}
export function decodeFloatingLayout(raw,b){
 const defaults=defaultFloatingLayout(b);let parsed;
 try{parsed=JSON.parse(raw);}catch{return defaults;}
 if(!parsed||parsed.version!==1||!parsed.windows||typeof parsed.windows!=='object')return defaults;
 for(const id of IDS){
  const v=parsed.windows[id];if(!v||typeof v!=='object')continue;
  const r=v.rect;
  if(r&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))&&r.w>0&&r.h>0&&r.w<=10000&&r.h<=10000)defaults[id].rect={x:clamp(r.x,0,10000),y:clamp(r.y,0,10000),w:r.w,h:r.h};
  defaults[id].mode=['open','min','closed'].includes(v.mode)?v.mode:'open';
  defaults[id].dock=['float','left','right','bottom'].includes(v.dock)?v.dock:'float';
  defaults[id].max=v.max===true;
  defaults[id].z=clamp(finite(v.z,defaults[id].z),0,10000);
 }
 IDS.slice().sort((a,b)=>defaults[a].z-defaults[b].z).forEach((id,i)=>defaults[id].z=i);
 return defaults;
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
 const d=win.document,entries=new Map();let enabled=false,states=null,gesture=null;
 const make=(tag,label='')=>{const el=d.createElement(tag);el.textContent=label;return el;};
 function button(label,title,fn){const b=make('button',label);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',fn);return b;}
 const rail=make('nav');rail.id='vc25-window-rail';rail.setAttribute('aria-label','Ventanas del escritorio');rail.hidden=true;
 const status=make('span');status.setAttribute('role','status');
 const restoreButtons=new Map();
 for(const id of IDS){const b=button(DEFS[id].title,'Abrir '+DEFS[id].title,()=>{if(!states||!entries.has(id))return;states[id].mode='open';raise(id);render();save();});b.dataset.vc25Restore=id;rail.append(b);restoreButtons.set(id,b);}
 rail.append(button('Restablecer','Restablecer distribución',()=>{states=defaultFloatingLayout(bounds());render();save();}),status);drawer.append(rail);
 function bounds(){const dr=drawer.getBoundingClientRect(),tr=toolbar.getBoundingClientRect();return {w:Math.max(1,drawer.clientWidth-12),h:Math.max(1,drawer.clientHeight-Math.max(0,tr.bottom-dr.top)-62),left:6,top:Math.max(0,tr.bottom-dr.top)+6};}
 function save(){try{win.localStorage.setItem(KEY,JSON.stringify({version:1,windows:states}));status.textContent='';}catch{status.textContent='Preferencias no guardadas';}}
 function raise(id){if(!states)return;const sorted=IDS.filter(k=>k!==id).sort((a,b)=>states[a].z-states[b].z);[...sorted,id].forEach((k,i)=>states[k].z=i);}
 function prop(el,k,v){if(el.style.getPropertyValue(k)!==v)el.style.setProperty(k,v);}
 function geometry(el,r,z){for(const [k,v] of Object.entries({x:r.x,y:r.y,w:r.w,h:r.h,z}))prop(el,'--vc25-'+k,k==='z'?String(v):v+'px');}
 function clean(el){for(const k of ['x','y','w','h','z'])el.style.removeProperty('--vc25-'+k);el.removeAttribute('data-vc25-panel');el.removeAttribute('data-vc25-hidden');}
 function detach(id){const e=entries.get(id);if(!e)return;clean(e.node);if(e.inert===false)e.node.removeAttribute('inert');else e.node.setAttribute('inert','');e.node.removeEventListener('pointerdown',e.front,true);e.header.remove();e.resize.remove();entries.delete(id);}
 function setMode(id,mode){states[id].mode=mode;render();save();restoreButtons.get(id)?.focus({preventScroll:true});}
 function attach(id,node){
  const def=DEFS[id],header=make('div');header.className='vc25-window-header';header.dataset.vc25Header=id;header.tabIndex=0;
  header.setAttribute('aria-label',def.title+' · arrastrar o usar flechas');
  const name=make('strong',def.title),dock=make('select');dock.setAttribute('aria-label','Acoplar '+def.title);
  for(const [v,t] of [['float','Flotante'],['left','Izquierda'],['right','Derecha'],['bottom','Abajo']]){const o=make('option',t);o.value=v;dock.append(o);}
  dock.addEventListener('change',()=>{states[id].dock=dock.value;states[id].max=false;raise(id);render();save();});
  const max=button('□','Maximizar '+def.title,()=>{states[id].max=!states[id].max;raise(id);render();save();});
  header.append(name,dock,button('−','Minimizar '+def.title,()=>setMode(id,'min')),max,button('×','Cerrar '+def.title,()=>setMode(id,'closed')));
  const resize=make('div','');resize.className='vc25-window-resize';resize.dataset.vc25Resize=id;resize.setAttribute('aria-hidden','true');
  const front=()=>{if(enabled&&states[id].mode==='open'){const prev=states[id].z;raise(id);render();if(states[id].z!==prev)save();}};
  node.addEventListener('pointerdown',front,true);node.dataset.vc25Panel=id;
  entries.set(id,{node,header,resize,dock,max,front,inert:node.hasAttribute('inert')});
  drawer.append(header,resize);
  function start(e,kind){
   if(!enabled||gesture||e.button!==0||!e.isPrimary||e.target.closest?.('button,select,option')||states[id].max||kind==='resize'&&states[id].dock!=='float')return;
   const b=bounds(),s=states[id],r=floatingRect(s,b,def.min);gesture={id,kind,pointer:e.pointerId,x:e.clientX,y:e.clientY,r,moved:false,old:{...s,rect:{...s.rect}},handle:e.currentTarget};
   raise(id);gesture.handle.setPointerCapture(e.pointerId);e.preventDefault();render();
  }
  header.addEventListener('pointerdown',e=>start(e,'move'));resize.addEventListener('pointerdown',e=>start(e,'resize'));
  for(const el of [header,resize]){
   el.addEventListener('pointermove',e=>{if(gesture?.pointer!==e.pointerId||gesture.id!==id)return;const g=gesture,dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.moved){if(Math.hypot(dx,dy)<3)return;g.moved=true;states[id].dock='float';states[id].rect=g.r;}const b=bounds(),r=g.r;states[id].rect=fitFloatingRect(g.kind==='move'?{...r,x:r.x+dx,y:r.y+dy}:{...r,w:Math.min(b.w-r.x,r.w+dx),h:Math.min(b.h-r.y,r.h+dy)},b,def.min);render();});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>{if(gesture?.pointer!==e.pointerId||gesture.id!==id)return;const g=gesture;gesture=null;if(event==='pointercancel')states[id]=g.old;render();if(g.moved||states[id].z!==g.old.z)save();});
  }
  header.addEventListener('keydown',e=>{if(e.target!==header||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||states[id].max)return;e.preventDefault();e.stopPropagation();const b=bounds(),r=floatingRect(states[id],b,def.min);states[id].dock='float';states[id].rect=fitFloatingRect({...r,x:r.x+(e.key==='ArrowRight'?12:e.key==='ArrowLeft'?-12:0),y:r.y+(e.key==='ArrowDown'?12:e.key==='ArrowUp'?-12:0)},b,def.min);raise(id);render();save();});
 }
 function render(){
  if(!enabled||!states)return;const b=bounds();
  for(const id of IDS){
   const e=entries.get(id),s=states[id],btt=restoreButtons.get(id);btt.disabled=!e;btt.setAttribute('aria-pressed',String(!!e&&s.mode==='open'));if(!e)continue;
   const open=s.mode==='open',r=floatingRect(s,b,DEFS[id].min),x=b.left+r.x,y=b.top+r.y,z=40+s.z*3;
   e.header.hidden=!open;e.resize.hidden=!open||s.max||s.dock!=='float';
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
  const b=bounds(),on=!!wanted&&b.w>=600&&b.h>=310;
  if(on!==enabled){
   enabled=on;drawer.toggleAttribute('data-vc25-floating',on);rail.hidden=!on;
   if(on){if(!states){let raw=null;try{raw=win.localStorage.getItem(KEY);}catch{}states=decodeFloatingLayout(raw,b);}}
   else{if(gesture){states[gesture.id]=gesture.old;gesture=null;}for(const id of IDS)detach(id);}
  }
  if(on)refresh();
  return on;
 }
 return {sync,refresh};
}
