import {readExtensionDraft,buildExtensionDraft,extensionOptions,quickContact} from '../engine/code-extensions.mjs';

const sessions=new WeakMap();

// The native editor remains the only owner of the draft. These attributes
// affect presentation only; closing a wizard never commits a contact.
export function setHistoricalInsertStep(modal,work,fullTitle){
 const quick=!!work.insertBefore&&!modal.hidden;
 modal.toggleAttribute('data-vc-history-quick',quick);
 const title=modal.querySelector('[data-vc19315-title]');
 if(title)title.textContent=quick?'Añadir código antes del contacto '+(work.selected+1):fullTitle;
 const insert=modal.querySelector('[data-vc19315-cmd="insert-before"]');
 if(insert)insert.textContent=quick?'Aceptar':'Insertar antes';
 return quick;
}

/** §4.5.2. Edits the active native input only. Identity checks and the only
 * commit path are still owned by the historical editor. */
export function mountHistoricalAssistant(win,modal,work){
 const d=win.document;
 const node=(tag,text='')=>{const el=d.createElement(tag);el.textContent=text;return el;};
 function button(name,action){
  const b=node('button',name);b.type='button';
  b.onclick=e=>{e.stopPropagation();action();};return b;
 }
 const current=modal.querySelector('.vc19315-action.selected input');
 const fresh=modal.querySelector('[data-vc19315-new]');
 const insert=fresh?.parentElement;if(!insert)return;
 let session=sessions.get(modal);
 if(session?.work!==work){
  session?.dismiss?.();
  if(!session){
   modal.addEventListener('keydown',e=>{
    if(!modal.hasAttribute('data-vc-history-quick')||modal.hidden||e.key==='Escape')return;
    // Do not allow the full editor's Alt+grades or Ctrl+Enter save shortcuts
    // to act on an invisible contact while this insert step is active.
    e.stopPropagation();
    if(e.key==='Enter'&&(e.target?.matches?.('[data-vc19315-new]')||e.ctrlKey||e.metaKey)){
     e.preventDefault();modal.querySelector('[data-vc19315-cmd="insert-before"]')?.click();
    }
   });
  }
  session={work,title:modal.querySelector('[data-vc19315-title]')?.textContent||'Scouting Editor Pro'};
  sessions.set(modal,session);
  // openNative sets insertBefore immediately AFTER the first native render.
  // Read that intent after the call finishes, before the next browser paint.
  const owner=session;
  Promise.resolve().then(()=>{
   if(sessions.get(modal)===owner&&!modal.hidden&&setHistoricalInsertStep(modal,work,owner.title)){
    const note=modal.querySelector('[data-vc19315-note]');
    if(note)note.textContent='Introduce el código o usa el asistente. Aceptar lo prepara; podrás revisar y guardar después.';
    fresh.focus();
   }
  });
 }
 setHistoricalInsertStep(modal,work,session.title);
 let launch=modal.querySelector('.vc-edit-wizards');
 if(!launch){launch=node('div');launch.className='vc-edit-wizards';insert.after(launch);}
 const item=work.draft[work.selected],old=work.original?.[item?.originIndex];
 const edit=button('Modificar con asistente',()=>open(current,old));edit.disabled=!current;
 launch.replaceChildren(button('Insertar con asistente',()=>open(fresh,null)),edit);
 function open(input,source){
  if(!input?.isConnected||modal.hidden||session.dismiss)return;
  const original=input.value,match=win.VC_SCOUT_VIDEO_BRIDGE.getActive(),saved=work.selected;
  const raw=source?.code===original&&source.dvInputCode?source.dvInputCode:original;
  const initial=quickContact(raw)?.base;
  const dialog=node('dialog');dialog.id='vc-history-wizard';dialog.setAttribute('aria-label',input===fresh?'Insertar código':'Modificar código');
  const head=node('header',dialog.getAttribute('aria-label')),body=node('div'),groups=node('div'),options=node('div'),foot=node('footer');
  const status=node('p'),classic=node('input'),controls={},lists={};let plain=!!original&&!initial,code='';
  classic.value=raw;classic.maxLength=100;classic.setAttribute('aria-label','Código en modo clásico');
  status.setAttribute('role','status');status.className='vc-wizard-preview';head.append(button('×',()=>dismiss()));
  body.className='vc-wizard-main';groups.className='vc-wizard-fields';options.className='vc-wizard-options';
  const base=initial||{head:'*  AH#',skill:'A',grade:'#'};
  function field(group,k,label,value,choices,max=1){
   const wrap=node('label',label),control=node(choices?'select':'input');controls[k]=control;
   if(choices)for(const choice of choices)control.append(new win.Option(choice||'–',choice));
   else control.maxLength=max;
   control.value=value||'';control.oninput=()=>{if(['skill','grade'].includes(k))populate();render();};
   wrap.append(control);group.append(wrap);
  }
  function section(title){const el=node('section');el.append(node('h3',title));groups.append(el);return el;}
  const main=section('Principal');
  field(main,'team','Eq.',base.head[0],['*','a']);field(main,'number','N.º',base.head.slice(1,3).trim(),null,2);
  field(main,'skill','Fund.',base.skill,'SREABDF');field(main,'type','Tipo',base.head[4],'HMQTUNO~');field(main,'grade','Val.',base.grade,'#+!-=/');
  const adv=section('Avanzado');
  for(const [k,t] of [['combo','Combo'],['target','Obj.'],['origin','Origen'],['dest','Destino'],['subzone','Subzona']])field(adv,k,t,base[k],null,k==='combo'?2:1);
  const extended=section('Extendido');
  for(const [k,t] of [['subtype','Golpe'],['players','Bloqueo'],['special','Especial']]){
   field(extended,k,t,base[k],['']);const list=node('select');list.size=7;list.setAttribute('aria-label',t);
   list.onchange=()=>{controls[k].value=list.value;render();};lists[k]=list;options.append(list);
  }
  field(section('Personalizado'),'custom','Texto',base.custom,null,5);
  function populate(first=false){
   const opts=extensionOptions(controls.skill.value,controls.grade.value);
   for(const [k,list] of Object.entries(lists)){
    const select=controls[k],v=first?base[k]:select.value;
    list.replaceChildren(new win.Option('Sin indicar',''));select.replaceChildren(new win.Option('–',''));
    for(const o of opts[k]){select.append(new win.Option(o.value,o.value));list.append(new win.Option(o.value+'  '+o.label,o.value));}
    select.disabled=list.disabled=!opts[k].length;
    select.value=list.value=opts[k].some(o=>o.value===v)?v:'';
   }
  }
  function compose(){
   const data=Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,c.value.toUpperCase()]));
   if(!/^[1-9]\d?$|^0[1-9]$/.test(data.number))return '';
   const head=controls.team.value+data.number.padStart(2,'0')+data.skill+data.type+data.grade;
   const candidate=buildExtensionDraft({...data,head},{});
   return readExtensionDraft(candidate)?candidate:'';
  }
  function valid(){
   return input.isConnected&&!modal.hidden&&input.value===original&&saved===work.selected&&
    match===win.VC_SCOUT_VIDEO_BRIDGE.getActive()&&work.draft[saved]===item;
  }
  function render(){
   groups.hidden=options.hidden=plain;classic.hidden=!plain;
   for(const [k,list] of Object.entries(lists))list.value=controls[k].value;
   mode.textContent=plain?'Modo asistente':'Modo clásico';
   code=plain?classic.value.trim():compose();
   const parsed=code&&win.VC_SCOUT_CORE?.parse?.(code,match,source);
   ok.disabled=!valid()||!parsed?.action||!!parsed.error;
   status.textContent=!valid()?'El borrador ha cambiado. Cierra y vuelve a abrir.':parsed?.error||code||'Revisa el dorsal y los campos del código.';
  }
  const mode=button('Modo clásico',()=>{
   if(!plain){classic.value=compose();plain=true;}
   else{
    const next=quickContact(classic.value.trim())?.base;
    if(!next){status.textContent='Introduce un código DV simple con tipo y valoración.';return;}
    Object.assign(base,next);
    const fields={...next,team:next.head[0],number:next.head.slice(1,3),type:next.head[4]};
    for(const [k,c] of Object.entries(controls))c.value=fields[k]||'';
    populate(true);plain=false;
   }
   render();
  });
  const ok=button('Aceptar',()=>{
   render();if(ok.disabled)return;
   const stageInsert=input===fresh&&work.insertBefore&&modal.hasAttribute('data-vc-history-quick');
   input.value=code;input.dispatchEvent(new win.Event('input',{bubbles:true}));dismiss();
   // A confirmed wizard replaces the Add step, using the same native draft
   // insertion command. Saving and recalculation remain a separate action.
   if(stageInsert&&!modal.hidden&&input.isConnected)modal.querySelector('[data-vc19315-cmd="insert-before"]')?.click();
  });
  const aside=node('aside');aside.append(node('h3','Rotación y dirección'));
  if(source||input===fresh&&work.insertBefore){
   const mini=node('div');mini.className='vc-small-court';
   const rally=match?.sets?.find(s=>+s.number===+work.ref?.set)?.rallies?.[work.ref?.rallyIndex];
   const roster=match?.scoutSheet?.rosters?.ours||win.VC_SCOUT_VIDEO_BRIDGE.getPlayers?.()||[];
   for(const side of ['ours','opponent'])for(const i of side==='ours'?[1,6,5,2,3,4]:[4,3,2,5,6,1]){
    const id=rally?.lineupBefore?.[side]?.['p'+i];
    const n=side==='ours'?roster.find(p=>String(p.id)===String(id))?.number:String(id).match(/^#?(\d{1,2})\b/)?.[1];
    mini.append(node('b',n||'·'));
   }
   if(source)win.VC_PRECISE_COURT_21718.trace(mini,source);
   aside.append(mini);
   if(source)aside.append(button('Editar en Zonas',()=>{
    if(!valid())return;
    if(code!==raw&&(!initial||code!==buildExtensionDraft(initial,{}))){status.textContent='Acepta el código antes de editar la trayectoria.';return;}
    dismiss();modal.querySelector('[data-vc19315-tab="zonas"]')?.click();
   }));
   else aside.append(button('Preparar y editar zonas',()=>{
    ok.click();
    if(!modal.hidden&&!work.insertBefore&&work.draft[work.selected]!==item)modal.querySelector('[data-vc19315-tab="zonas"]')?.click();
   }),node('p','Rotación del rally seleccionado. Las coordenadas se preparan en el editor nativo.'));
  }else aside.append(node('p','Confirma la inserción antes de editar coordenadas.'));
  classic.oninput=render;foot.append(mode,ok,button('Cancelar',()=>dismiss()));
  body.append(groups,classic,options,status,aside);dialog.append(head,body,foot);d.body.append(dialog);
  const previousInert=modal.hasAttribute('inert');
  const previousAria=modal.getAttribute('aria-hidden');
  let done=false,observer;
  function dismiss(){
   if(done)return;done=true;
   observer?.disconnect();
   if(dialog.open)dialog.close();
   dialog.remove();
   if(session.dismiss===dismiss){
    delete session.dismiss;
    modal.removeAttribute('data-vc-history-suspended');
    modal.toggleAttribute('inert',previousInert);
    if(modal.hidden)modal.setAttribute('aria-hidden','true');
    else if(previousAria===null)modal.removeAttribute('aria-hidden');
    else modal.setAttribute('aria-hidden',previousAria);
    if(!modal.hidden&&input.isConnected)input.focus();
   }
  }
  dialog.addEventListener('close',dismiss,{once:true});
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();ok.click();}};
  populate(true);render();
  try{dialog.showModal();}catch{dialog.remove();return;}
  session.dismiss=dismiss;
  modal.setAttribute('data-vc-history-suspended','');
  modal.setAttribute('inert','');
  modal.setAttribute('aria-hidden','true');
  observer=new win.MutationObserver(()=>{if(modal.hidden)dismiss();});
  observer.observe(modal,{attributes:true,attributeFilter:['hidden']});
  (plain?classic:controls.number).focus();
 }
}
