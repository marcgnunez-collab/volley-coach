import {readExtensionDraft,buildExtensionDraft,extensionOptions} from '../engine/code-extensions.mjs';
/** The native parser validates the resulting draft; no writer or registration port. */
export function openCodeExtensions(win,{input,dialog,el,button,field}){
 const bridge=win.VC_SCOUT_VIDEO_BRIDGE,match=bridge?.getActive?.(),team=bridge?.getTeamId?.(),set=bridge?.getCurrentSet?.(match),rally=match?.liveRally;
 if(!input||!match||!set||set.finished||match.dvImport||match.status==='finished'||!rally||!team)return false;
 const original=input.value,base=readExtensionDraft(original),d=dialog('vc21711-extensions','VC1 · Asistente de códigos');
 const header=el('header','',{class:'vc-code-assistant-title'});header.append(el('h2','VC1 · ASISTENTE DE CÓDIGOS'),el('kbd','Ctrl + Espacio'));
 d.replaceChildren(header);
 d.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&e.target?.tagName!=='BUTTON'&&!e.isComposing)e.preventDefault();};
 const status=el('p','',{'aria-live':'polite',id:'vc21711-extension-status'});
 const cancel=button('Cancelar',()=>{d.close();input.focus();});
 if(!base){const body=el('div','',{class:'vc-code-assistant-body'});body.append(el('p','Introduce un código DV simple completo (ej. 7AH# o a12RQ+15B). Los códigos compuestos, X y abreviaturas de catálogo no se modifican aquí.'),cancel);d.append(body);if(!d.open)d.showModal();return true;}
 const count=rally.actions?.length,score=JSON.stringify([set.scoreUs,set.scoreOpponent,match.rotationNo,match.opponentRotationNo,match.lineup]);
 const current=()=>bridge.getActive()===match&&bridge.getTeamId()===team&&bridge.getCurrentSet(match)===set&&!set.finished&&match.status!=='finished'&&match.liveRally===rally&&rally.actions?.length===count&&JSON.stringify([set.scoreUs,set.scoreOpponent,match.rotationNo,match.opponentRotationNo,match.lineup])===score&&input===win.document.getElementById(input.id)&&input.value===original&&!input.disabled&&!input.readOnly;
 const options=extensionOptions(base.skill,base.grade),controls={},slots={};
 const body=el('div','',{class:'vc-code-assistant-body'});body.append(el('p','Código original: '+original+' · Editar únicamente el borrador',{class:'vc-code-original'}));
 const groups=el('div','',{class:'vc-code-groups'});
 function group(key,title,fields){const g=el('section','',{'data-vc-code-group':key});g.append(el('h3',title));const row=el('div','',{class:'vc-code-slots'});for(const [k,label,value] of fields){const cell=el('div','',{class:'vc-code-slot'});cell.append(el('span',label,{class:'vc-code-slot-label'}));const s=el('span',value,{'data-vc-code-slot':k});slots[k]=s;cell.append(s);row.append(cell);}g.append(row);groups.append(g);return row;}
 group('principal','PRINCIPAL',[['side','Eq.',base.head[0]],['number','Nº',base.head.slice(1,3)],['skill','Fund.',base.skill],['type','Tipo',base.head[4]],['grade','Eval.',base.grade]]);
 group('advanced','AVANZADO',[['combo','Comb.',base.combo||'~~'],['target','Obj.',base.target||'~'],['origin','Orig.',base.origin||'~'],['dest','Dest.',base.dest||'~'],['subzone','Subz.',base.subzone||'~']]);
 group('extended','EXTENDIDO',[['subtype','Golpe',base.subtype||'~'],['players','Jug.',base.players||'~'],['special','Esp.',base.special||'~']]);
 const customRow=group('custom','PERSONALIZADO',[]),custom=el('input','',{id:'vc21711-custom',type:'text',maxlength:'5',autocomplete:'off','aria-label':'Caracteres personalizados (hasta 5 letras o números)'});custom.value=base.custom;controls.custom=custom;customRow.append(field('Texto',custom));body.append(groups);
 const lists=el('div','',{class:'vc-code-options'});
 for(const [k,label] of [['subtype','Tipo de golpe'],['players','Jugadores implicados'],['special','Código especial']]){
  const section=el('section','');section.append(el('h3',label));const s=el('select','',{id:'vc21711-'+k,size:'7','aria-label':label});s.append(el('option','—  Sin especificar',{value:''}));for(const o of options[k])s.append(el('option',o.value+'  '+o.label,{value:o.value}));s.value=base[k];s.disabled=!options[k].length;controls[k]=s;section.append(s);lists.append(section);
 }
 body.append(lists,status);d.append(body);
 let next=null;
 function render(){next=null;apply.disabled=true;const values=Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value]));for(const k of ['subtype','players','special'])slots[k].textContent=values[k]||'~';if(!current()){status.textContent='El contexto o borrador ha cambiado. Cierra y vuelve a abrir.';return;}values.custom=values.custom.toUpperCase();const code=buildExtensionDraft(base,values);if(!code){status.textContent='Extensión no válida.';return;}
  try{const parsed=win.v680ParseCode?.(code,match,null);if(!parsed?.action||parsed.error){status.textContent=parsed?.error||'Parser no disponible.';return;}if(parsed.action.skill!==base.skill||parsed.action.evaluation!==base.grade){status.textContent='El parser no conserva el fundamento y la valoración.';return;}}catch{status.textContent='No se pudo validar con el parser nativo.';return;}
  next=code;status.textContent='Borrador: '+code;apply.disabled=false;
 }
 const apply=button('Aplicar al borrador',()=>{render();if(!next)return;input.value=next;input.dispatchEvent(new win.Event('input',{bubbles:true}));d.close();input.focus();},'primary');apply.id='vc21711-apply';
 for(const control of Object.values(controls)){control.addEventListener('change',render);control.addEventListener('input',render);}
 const footer=el('footer','',{class:'vc-code-assistant-footer'});footer.append(el('span','No adjudica puntos ni registra contactos.'),cancel,apply);d.append(footer);render();if(!d.open)d.showModal();return true;
}
