/** §4.7. Move the actual scoring controls with the original input. */
export function createScoutingBar(win,drawer){
 const doc=win.document,input=doc.getElementById('v113-video-code');
 const row=input?.closest('.v113-video-code-row'),points=drawer.querySelector('.v113-video-points');
 if(!row||!points)return ()=>{};
 const home=doc.createComment('point-controls'),undo=points.querySelector('.undo');
 points.before(home);
 const key='vc1.scouting-bar.1';
 let enabled=false,managed=false,top=false,free=false,drag=null,position=null,suppress=false;
 try{const saved=JSON.parse(win.localStorage.getItem(key));top=saved?.top===true;free=saved?.free===true;}catch{}
 function persist(){try{win.localStorage.setItem(key,JSON.stringify({top,free}));}catch{}}
 function tool(name,fn){
  const button=doc.createElement('button');button.type='button';button.className='vc-bar-'+name;
  button.addEventListener('click',fn);button.hidden=true;return button;
 }
 function label(b,t){b.title=t;b.setAttribute('aria-label',t);}
 function focus(){input.focus({preventScroll:true});}
 function place(x,y){
  const rect=row.getBoundingClientRect();
  const bound=(v,max)=>Math.max(4,Math.min(v,max-4));
  const left=bound(x,win.innerWidth-rect.width),up=bound(y,win.innerHeight-rect.height);
  row.style.setProperty('--vc-bar-x',left+'px');row.style.setProperty('--vc-bar-y',up+'px');
  position={left,up};
 }
 function layout(){
  drawer.toggleAttribute('data-vc-bar',enabled);
  drawer.toggleAttribute('data-vc-bar-top',enabled&&!managed&&top&&!free);
  row.toggleAttribute('data-vc-floating',enabled&&!managed&&free);
  move.hidden=detach.hidden=!enabled||managed;
  move.textContent=top?'▾':'▴';
  label(move,free?'Arrastrar barra o cambiar de borde':top?'Bajar barra':'Subir barra');
  label(detach,free?'Acoplar barra':'Desacoplar barra');
  detach.setAttribute('aria-pressed',String(free));
  if(enabled&&!managed&&free)place(position?.left??drawer.getBoundingClientRect().left+6,position?.up??(top?55:win.innerHeight-64));
 }
 const move=tool('move',()=>{
  if(suppress){suppress=false;return;}
  top=!top;position=null;layout();persist();focus();
 });
 const detach=tool('detach',()=>{
  const r=row.getBoundingClientRect();free=!free;position=free?{left:r.left,up:r.top}:null;
  drag=null;layout();persist();focus();
 });
 row.prepend(move);row.append(detach);
 move.addEventListener('pointerdown',e=>{
  suppress=false;if(!free||drag||e.button!==0||!e.isPrimary)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,...position};move.setPointerCapture(e.pointerId);
 });
 move.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!suppress&&Math.hypot(dx,dy)<4)return;
  suppress=true;place(drag.left+dx,drag.up+dy);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])move.addEventListener(event,e=>{
  if(drag?.id!==e.pointerId)return;
  if(event==='pointercancel')place(drag.left,drag.up);
  drag=null;win.setTimeout(()=>{suppress=false;},0);
 });
 move.addEventListener('keydown',e=>{
  if(!free||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  place(position.left+(e.key==='ArrowRight'?12:e.key==='ArrowLeft'?-12:0),position.up+(e.key==='ArrowDown'?12:e.key==='ArrowUp'?-12:0));
 });
 win.addEventListener('resize',()=>{if(enabled&&!managed&&free)place(position.left,position.up);});
 // DV4 p.63: undo an unconfirmed token before undoing a scored rally.
 undo?.addEventListener('click',e=>{
  if(!enabled||!input.value.trim())return;
  e.preventDefault();e.stopImmediatePropagation();
  input.value=input.value.trimEnd().replace(/\S+$/,'').trimEnd();
  input.dispatchEvent(new win.Event('input',{bubbles:true}));focus();
 },true);
 for(const [side,title] of [['ours','Punto propio'],['rival','Punto rival'],['undo','Deshacer último código o rally']]){
  const b=points.querySelector('.'+side);if(b)label(b,title);
 }
 return (active,flip=false,windowManaged=false)=>{
  const changed=managed!==windowManaged;managed=windowManaged;
  if(active!==enabled){
   enabled=active;drag=null;
   if(active){row.append(points);input.setAttribute('enterkeyhint','enter');}
   else{home.after(points);input.removeAttribute('enterkeyhint');}
   layout();
  }else if(changed){drag=null;layout();}
  if(active)row.toggleAttribute('data-vc-swapped',flip);
 };
}
