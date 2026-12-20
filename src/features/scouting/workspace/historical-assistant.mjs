import {readExtensionDraft,buildExtensionDraft,extensionOptions,quickContact} from '../engine/code-extensions.mjs';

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
 let launch=modal.querySelector('.vc-edit-wizards');
 if(!launch){launch=node('div');launch.className='vc-edit-wizards';insert.after(launch);}
 const item=work.draft[work.selected],old=work.original?.[item?.originIndex];
 const edit=button('Modificar con asistente',()=>open(current,old));edit.disabled=!current;
 launch.replaceChildren(button('Insertar con asistente',()=>open(fresh,null)),edit);
 function open(input,source){
  const original=input.value,match=win.VC_SCOUT_VIDEO_BRIDGE.getActive(),saved=work.selected;
  const raw=source?.code===original&&source.dvInputCode?source.dvInputCode:original;
  const initial=quickContact(raw)?.base;
  const dialog=node('dialog');dialog.id='vc-history-wizard';dialog.setAttribute('aria-label',input===fresh?'Insertar código':'Modificar código');
  const head=node('header',dialog.getAttribute('aria-label')),body=node('div'),groups=node('div'),options=node('div'),foot=node('footer');
  const status=node('p'),classic=node('input'),controls={},lists={};let plain=!!original&&!initial,code='';
  classic.value=raw;classic.maxLength=100;classic.setAttribute('aria-label','Código en modo clásico');
  status.setAttribute('role','status');status.className='vc-wizard-preview';head.append(button('×',()=>dialog.close()));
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
   input.value=code;input.dispatchEvent(new win.Event('input',{bubbles:true}));dialog.close();input.focus();
  });
  const aside=node('aside');aside.append(node('h3','Rotación y dirección'));
  if(source){
   const mini=node('div');mini.className='vc-small-court';
   const rally=match.sets.find(s=>+s.number===+work.ref.set)?.rallies?.[work.ref.rallyIndex];
   const roster=match.scoutSheet?.rosters?.ours||win.VC_SCOUT_VIDEO_BRIDGE.getPlayers();
   for(const side of ['ours','opponent'])for(const i of side==='ours'?[1,6,5,2,3,4]:[4,3,2,5,6,1]){
    const id=rally?.lineupBefore?.[side]?.['p'+i];
    const n=side==='ours'?roster.find(p=>String(p.id)===String(id))?.number:String(id).match(/^#?(\d{1,2})\b/)?.[1];
    mini.append(node('b',n||'·'));
   }
   win.VC_PRECISE_COURT_21718.trace(mini,source);
   aside.append(mini,button('Editar en Zonas',()=>{
    if(!valid())return;
    if(code!==raw&&(!initial||code!==buildExtensionDraft(initial,{}))){status.textContent='Acepta el código antes de editar la trayectoria.';return;}
    dialog.close();modal.querySelector('[data-vc19315-tab="zonas"]')?.click();
   }));
  }else aside.append(node('p','Confirma la inserción antes de editar coordenadas.'));
  classic.oninput=render;foot.append(mode,ok,button('Cancelar',()=>dialog.close()));
  body.append(groups,classic,options,status,aside);dialog.append(head,body,foot);d.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();ok.click();}};
  populate(true);render();dialog.showModal();(plain?classic:controls.number).focus();
 }
}
