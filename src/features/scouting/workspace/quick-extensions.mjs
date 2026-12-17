import {applyQuickFields,extensionOptions,selectedContact} from '../engine/code-extensions.mjs';

export function installQuickExtensions(win,openAssistant){
 const doc=win.document,ids=['v113-video-code','v800-code'];
 const menu=doc.createElement('div');menu.id='vc-quick-extensions';
 menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Extensiones rápidas');
 menu.hidden=true;doc.body.append(menu);
 let state=null,buttons=[],index=0;
 const build=(tag,label)=>{const el=doc.createElement(tag);el.textContent=label;return el;};
 function close(restore=true){
  if(!state)return;
  const {input,from,to}=state;
  menu.hidden=true;state=null;buttons=[];
  input.setAttribute('aria-expanded','false');
  if(restore){input.focus({preventScroll:true});input.setSelectionRange(from,to);}
 }
 function locate(){
  if(!state)return;
  const {input,selected}=state,r=input.getBoundingClientRect();
  if(!r.width||!r.height){close(false);return;}
  const car=selected.start*parseFloat(win.getComputedStyle(input).fontSize)*.62-input.scrollLeft;
  menu.style.left=Math.max(4,Math.min(r.left+Math.max(0,car),win.innerWidth-menu.offsetWidth-5))+'px';
  const below=win.innerHeight-r.bottom,above=r.top;
  menu.style.maxHeight=Math.max(60,Math.max(below,above)-10)+'px';
  menu.style.top=(below>=menu.offsetHeight+6||below>above?r.bottom+3:Math.max(4,above-menu.offsetHeight-3))+'px';
 }
 function signature(m,set){
  return JSON.stringify([m.currentSet,set.scoreUs,set.scoreOpponent,m.servingTeam,m.rotationNo,m.opponentRotationNo,m.lineup,m.liveRally?.actions?.length]);
 }
 function current(){
  const {bridge,m,set,team,rally,before,input,raw}=state;
  return bridge.getActive()===m&&bridge.getTeamId()===team&&bridge.getCurrentSet(m)===set&&!set.finished&&!m.dvImport&&m.status==='live'&&
   m.liveRally===rally&&signature(m,set)===before&&input.value===raw&&input.isConnected;
 }
 function focusItem(n){
  index=(n+buttons.length)%buttons.length;
  buttons[index].focus({preventScroll:true});
  buttons[index].scrollIntoView({block:'nearest'});
 }
 function update(){
  const {patch,selected,preview}=state;
  for(const node of buttons)node.setAttribute('aria-pressed',String(patch[node.dataset.field]===node.dataset.key));
  preview.textContent=['subtype','players','special'].map(k=>patch[k]||'·').join('');
  state.apply.disabled=!buttons.some(b=>patch[b.dataset.field]!==selected.base[b.dataset.field]);
 }
 function choose(node){
  const k=node.dataset.field,v=node.dataset.key;
  state.patch[k]=state.patch[k]===v?'':v;
  update();
  const next=buttons.findIndex((b,i)=>i>buttons.indexOf(node)&&b.dataset.field!==k);
  if(next>=0)focusItem(next);
  else if(!state.apply.disabled)apply();
 }
 function apply(){
  if(!state||state.apply.disabled)return;
  const {selected,patch,input,raw,m,error}=state;
  if(!current()){error.textContent='El partido o el código ha cambiado. Cierra y vuelve a abrir.';return;}
  const next=applyQuickFields(raw,selected,patch);
  const a=next&&win.VC_SCOUT_CORE?.parse?.(next.code,m,null)?.action;
  if(!a||a.skill!==selected.base.skill||a.evaluation!==selected.base.grade||
    (a.dvInputPlayers||'')!==patch.players||(a.dvInputSubtype||'')!==patch.subtype){
   error.textContent='El motor no reconoce esta extensión.';return;
  }
  close(false);input.value=next.value;input.focus({preventScroll:true});
  input.setSelectionRange(next.caret,next.caret);
  input.dispatchEvent(new win.Event('input',{bubbles:true}));
 }
 function open(input){
  const bridge=win.VC_SCOUT_VIDEO_BRIDGE,m=bridge?.getActive?.(),team=bridge?.getTeamId?.(),set=m&&bridge.getCurrentSet(m);
  if(!m||m.dvImport||m.status!=='live'||!team||!set||set.finished||!m.liveRally)return false;
  const raw=input.value,from=input.selectionStart,to=input.selectionEnd;
  const selected=selectedContact(raw,from);
  if(!selected||to>selected.end)return false;
  const base=selected.base,options=extensionOptions(base.skill,base.grade);
  if(!Object.values(options).some(list=>list.length))return false;
  close(false);menu.replaceChildren();
  const head=build('div',''),preview=build('b',''),cancel=build('button','Esc · Cerrar');
  cancel.type='button';cancel.onclick=()=>close();head.append(preview,cancel);menu.append(head);
  const error=build('p','');error.setAttribute('role','status');
  const applyButton=build('button','Aplicar · Intro');applyButton.type='button';applyButton.onclick=apply;
  state={bridge,m,team,set,rally:m.liveRally,before:signature(m,set),raw,from,to,input,selected,preview,error,apply:applyButton,
   patch:{subtype:base.subtype,players:base.players,special:base.special}};
  for(const [field,items] of Object.entries(options)){
   if(!items.length)continue;
   const group=build('div','');group.className='vc-quick-group';menu.append(group);
   for(const {value,label} of items){
    const option=build('button','');option.type='button';
    option.append(build('kbd',value),build('span',label));option.dataset.field=field;option.dataset.key=value;
    option.onclick=()=>choose(option);group.append(option);buttons.push(option);
   }
  }
  menu.append(error,applyButton);update();
  input.setAttribute('aria-expanded','true');menu.hidden=false;menu.scrollTop=0;locate();focusItem(0);return true;
 }
 function paint(input){
  const parts=[];
  for(const m of input.value.matchAll(/\S+/g)){
   const selected=selectedContact(m[0],0);
   if(!selected)continue;
   const {base,head}=selected;
   if(!base.subtype&&!base.players&&!base.special)continue;
   const offset=m.index+(head?head.length:base.head.length-3+m[0].match(/^[*a]?\d{1,2}/i)[0].length+6);
   const at=n=>'calc('+n+'ch - '+input.scrollLeft+'px)';
   parts.push('#10243d '+at(offset),'#c60923 '+at(offset)+' '+at(Math.min(offset+3,m.index+m[0].length)),'#10243d '+at(Math.min(offset+3,m.index+m[0].length)));
  }
  input.toggleAttribute('data-vc-coloured',!!parts.length);
  if(parts.length)input.style.setProperty('--vc-ink','linear-gradient(to right,#10243d,'+parts.join(',')+',#10243d)');
  else input.style.removeProperty('--vc-ink');
 }
 for(const id of ids){
  const input=doc.getElementById(id);if(!input)continue;
  input.setAttribute('aria-haspopup','dialog');input.setAttribute('aria-controls',menu.id);
  input.addEventListener('contextmenu',e=>{if(open(input))e.preventDefault();});
  for(const type of ['input','scroll','focus'])input.addEventListener(type,()=>paint(input));
 }
 doc.addEventListener('pointerdown',e=>{if(state&&!menu.contains(e.target))close(false);},true);
 win.addEventListener('resize',locate);
 doc.addEventListener('scroll',e=>{if(state&&!menu.contains(e.target))locate();},true);
 win.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(!state){
   if(ids.includes(e.target?.id)&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.ctrlKey&&(e.code==='Space'||e.key===' ')){
    if(open(e.target)){e.preventDefault();e.stopImmediatePropagation();}
   }
   return;
  }
  if(!menu.contains(e.target)){close(false);return;}
  if(e.key==='Tab'){close();return;}
  e.preventDefault();e.stopImmediatePropagation();
  if(e.key==='Escape'){close();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){focusItem(index+(e.key==='ArrowDown'?1:-1));return;}
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Enter'){if(state.apply.disabled&&buttons.includes(e.target))choose(e.target);else apply();return;}
  if(e.key===' '){e.target.click();return;}
  const item=buttons.find(b=>b.dataset.key===e.key.toUpperCase());
  if(item)choose(item);
 },true);
 return input=>{if(!open(input))openAssistant(input.id);};
}
