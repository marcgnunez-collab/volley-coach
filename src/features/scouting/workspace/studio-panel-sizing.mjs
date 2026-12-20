/** Session-only presentation settings. No match state, storage or media writes. */
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export const historyPresets=Object.freeze({compact:25,standard:31,wide:36});
export function panelDimensions(preference,availableHeight,maxWidth=42){
 const width=preference?.history, row=preference?.control;
 const h=Number.isFinite(availableHeight)?Math.max(480,availableHeight):580;
 return {
  history:Number.isFinite(width)?`${clamp(Math.round(width),25,maxWidth)}%`:null,
  control:Number.isFinite(row)?`${clamp(Math.round(row),170,Math.max(170,Math.min(300,Math.floor(h*.38))))}px`:null
 };
}
export function createStudioPanelSizing(win,{drawer,active,preset,fit,desktop=()=>false,desktopWidth=()=>35}){
 const d=win.document;let preference={history:null,control:null},viewport=null;
 // A modal can scroll the underlying page when focus moves. Restore the
 // opening viewport before fitting the native grid; never keep modal geometry.
 function restoreViewport(){if(!viewport)return;const {x,y}=viewport;viewport=null;button.focus?.({preventScroll:true});win.scrollTo?.({left:x,top:y,behavior:'instant'});fit();}
 const make=(tag,text='')=>{const el=d.createElement(tag);el.textContent=text;return el;};
 const button=make('button','Ajustar paneles');button.id='vc21719-adjust';button.type='button';button.setAttribute('aria-haspopup','dialog');
 const dialog=make('dialog');dialog.id='vc21719-panel-settings';dialog.setAttribute('aria-labelledby','vc21719-panel-title');
 const heading=make('h2','Distribución del scouting');heading.id='vc21719-panel-title';
 const description=make('p','Ajusta el espacio para los códigos y las alineaciones. El vídeo conserva el espacio restante. Los ajustes duran esta sesión.');
 function range(id,label,min,max,step){
  const row=make('label'),caption=make('span',label),input=make('input'),value=make('output');input.id=id;input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);value.setAttribute('for',id);row.append(caption,input,value);return {row,input,value};
 }
 const history=range('vc21719-history-width','Ancho de códigos',25,42,1),control=range('vc21719-control-height','Altura de alineaciones',170,300,5);
 const hint=make('p','');hint.setAttribute('role','status');
 const actions=make('div');actions.className='vc21719-panel-actions';const reset=make('button','Restablecer'),close=make('button','Listo');reset.type=close.type='button';actions.append(reset,close);dialog.append(heading,description,history.row,control.row,hint,actions);d.body.append(dialog);
 function update(height){
  const sizes=panelDimensions(preference,height,desktop()?65:42);
  for(const [key,value] of [['--vc21719-history',sizes.history],['--vc21719-control',sizes.control]]){
   if(value===null){if(drawer.style.getPropertyValue(key))drawer.style.removeProperty(key);}
   else if(drawer.style.getPropertyValue(key)!==value)drawer.style.setProperty(key,value);
  }
  if(dialog.open){
   history.value.textContent=`${history.input.value}%`;control.value.textContent=sizes.control??`${control.input.value} px`;
   hint.textContent=sizes.control&&parseInt(sizes.control)<Number(control.input.value)?'La altura se limita para conservar espacio para el vídeo.':'';
  }
 }
 function refresh(){history.input.max=desktop()?'65':'42';history.input.value=String(preference.history??(desktop()?desktopWidth():historyPresets[preset()]??31));const rect=d.getElementById('vc2171-match-control')?.getBoundingClientRect();control.input.value=String(preference.control??clamp(Math.round((rect?.height||220)/5)*5,170,300));fit();}
 button.addEventListener('click',()=>{if(!active()||dialog.open)return;viewport={x:win.scrollX||0,y:win.scrollY||0};dialog.showModal();refresh();});
 history.input.addEventListener('input',()=>{if(!active())return;preference.history=Number(history.input.value);fit();});
 control.input.addEventListener('input',()=>{if(!active())return;preference.control=Number(control.input.value);fit();});
 reset.addEventListener('click',()=>{preference={history:null,control:null};fit();refresh();});
 close.addEventListener('click',()=>{dialog.close();restoreViewport();});
 dialog.addEventListener('close',()=>{if(dialog.open)return;if(active())restoreViewport();else viewport=null;});
 dialog.addEventListener('keydown',e=>{e.stopPropagation();});
 return {button,update,clearWidth(){preference.history=null;},sync(on){button.hidden=!on;if(!on&&dialog.open){viewport=null;dialog.close();}}};
}
