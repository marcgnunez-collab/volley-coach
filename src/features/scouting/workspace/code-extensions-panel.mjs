import {readExtensionDraft,buildExtensionDraft,extensionOptions} from '../engine/code-extensions.mjs';
/** The native parser validates the resulting draft; no writer or registration port. */
export function openCodeExtensions(win,{input,dialog,el,button,field}){
 const bridge=win.VC_SCOUT_VIDEO_BRIDGE,match=bridge?.getActive?.(),team=bridge?.getTeamId?.(),set=bridge?.getCurrentSet?.(match),rally=match?.liveRally;
 if(!input||!match||!set||set.finished||match.dvImport||match.status==='finished'||!rally||!team)return false;
 const original=input.value,base=readExtensionDraft(original),d=dialog('vc21711-extensions','Extensiones del código DV4');
 d.replaceChildren(el('h2','Extensiones del código DV4'));
 const status=el('p','',{'aria-live':'polite',id:'vc21711-extension-status'});
 if(!base){d.append(el('p','Introduce un código DV simple completo (ej. 7AH# o a12RQ+15B). Los códigos compuestos, X y abreviaturas de catálogo no se modifican aquí.'),button('Cerrar',()=>d.close()));if(!d.open)d.showModal();return true;}
 const count=rally.actions?.length,score=JSON.stringify([set.scoreUs,set.scoreOpponent,match.rotationNo,match.opponentRotationNo,match.lineup]);
 const current=()=>bridge.getActive()===match&&bridge.getTeamId()===team&&bridge.getCurrentSet(match)===set&&!set.finished&&match.status!=='finished'&&match.liveRally===rally&&rally.actions?.length===count&&JSON.stringify([set.scoreUs,set.scoreOpponent,match.rotationNo,match.opponentRotationNo,match.lineup])===score&&input===win.document.getElementById(input.id)&&input.value===original&&!input.disabled&&!input.readOnly;
 const options=extensionOptions(base.skill,base.grade),controls={};
 d.append(el('p',`Código original: ${original}`));
 for(const [k,label] of [['subtype','Tipo de golpe'],['players','Jugadores implicados'],['special','Código especial']]){
  const s=el('select','',{id:'vc21711-'+k});s.append(el('option','Sin especificar',{value:''}));for(const o of options[k])s.append(el('option',o.value+' · '+o.label,{value:o.value}));s.value=base[k];s.disabled=!options[k].length;controls[k]=s;d.append(field(label,s));
 }
 const custom=el('input','',{id:'vc21711-custom',type:'text',maxlength:'5',autocomplete:'off'});custom.value=base.custom;controls.custom=custom;d.append(field('Caracteres personalizados (hasta 5 letras o números)',custom));
 let next=null;
 function render(){next=null;apply.disabled=true;if(!current()){status.textContent='El contexto o borrador ha cambiado. Cierra y vuelve a abrir.';return;}const values=Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value]));values.custom=values.custom.toUpperCase();const code=buildExtensionDraft(base,values);if(!code){status.textContent='Extensión no válida.';return;}
  try{const parsed=win.v680ParseCode?.(code,match,null);if(!parsed?.action||parsed.error){status.textContent=parsed?.error||'Parser no disponible.';return;}if(parsed.action.skill!==base.skill||parsed.action.evaluation!==base.grade){status.textContent='El parser no conserva el fundamento y la valoración.';return;}}catch{status.textContent='No se pudo validar con el parser nativo.';return;}
  next=code;status.textContent='Borrador: '+code;apply.disabled=false;
 }
 const apply=button('Aplicar al borrador',()=>{render();if(!next)return;input.value=next;input.dispatchEvent(new win.Event('input',{bubbles:true}));d.close();input.focus();},'primary');apply.id='vc21711-apply';
 for(const control of Object.values(controls)){control.addEventListener('change',render);control.addEventListener('input',render);}
 d.onkeydown=preventEnter;function preventEnter(e){if(e.key==='Enter'&&e.target?.tagName==='INPUT'){e.preventDefault();e.stopPropagation();}} // Never register from the dialog.
 d.append(status,apply,button('Cancelar',()=>d.close()));render();if(!d.open)d.showModal();return true;
}
