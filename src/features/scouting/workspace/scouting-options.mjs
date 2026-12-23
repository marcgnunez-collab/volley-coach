import {regulationDefaults,validateRegulation,validateSync} from '../engine/scouting-settings.mjs';

import {dvOptionTabs} from './scouting-options-dv.mjs';
export {dvOptionTabs};
const titles=['Scouting predeterminado','Scouting general','Scouting avanzado','Reglamento','Seguridad del scouting','Sincronizar','Verificación de datos','Tablas'];
const css=`
#vc217-code-dialog {
 box-sizing:border-box;width:min(860px,96vw);max-width:96vw;max-height:94dvh;padding:0;
 background:#bbb;color:white;border:1px solid #999;font:14px/1.4 "Segoe UI",sans-serif;
 overflow:auto;box-shadow:0 12px 40px #0008;
}
#vc217-code-dialog::backdrop{background:#0007}
#vc217-code-dialog[open]{display:flex;flex-direction:column}
#vc217-code-dialog h2{margin:0;padding:7px;background:#090909;color:white;text-align:center;font-size:17px}
#vc217-code-dialog [role=tablist]{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;margin:9px 10px 0}
#vc217-code-dialog button{background:linear-gradient(#686868,#484848);color:white;border:1px solid #eee;border-radius:0;padding:7px 12px;margin:2px;white-space:normal;min-width:0;font:inherit;cursor:pointer}
#vc217-code-dialog button:disabled{opacity:.55}
#vc217-code-dialog button:hover{filter:brightness(1.16)}
#vc217-code-dialog :focus-visible{outline:3px solid #ffcf39;outline-offset:-3px}
#vc217-code-dialog [role=tab]{border:0;margin:0;padding:6px 3px;background:#505050}
#vc217-code-dialog [aria-selected=true]{background:#e2e2e2;color:#151515;font-weight:600}
#vc217-code-dialog [role=tabpanel]{margin:0 10px;background:linear-gradient(145deg,#454545,#717171);padding:16px;overflow:auto;height:min(500px,62dvh);min-height:145px;box-sizing:border-box;overflow-wrap:anywhere}
#vc217-code-dialog [hidden]{display:none!important}
#vc217-code-dialog fieldset{min-width:0;margin:0 0 10px;border:1px solid #aaa;padding:12px}
#vc217-code-dialog legend{color:#d7f4ff;padding:0 6px;font-weight:600}
#vc217-code-dialog :is(p,label,summary,th){color:inherit;font:inherit}
#vc217-code-dialog label:has(input[type=checkbox]){flex-direction:row-reverse!important;align-items:center;justify-content:flex-end;gap:8px}
#vc217-code-dialog .option:has(input[type=checkbox]){flex-direction:row!important;justify-content:space-between}
#vc217-code-dialog summary{cursor:pointer;padding:7px;background:#444}
#vc217-code-dialog details{margin-bottom:8px;overflow:auto}
#vc217-code-dialog .columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
#vc217-code-dialog .defaults{align-items:center;text-align:center}
#vc217-code-dialog .option{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:9px 0}
#vc217-code-dialog :is(input,select,textarea){background:white;color:#111;box-sizing:border-box;min-width:0;max-width:100%;border:1px solid #555;padding:4px;border-radius:0;font:inherit}
#vc217-code-dialog input[type=number]{width:5em;flex:none}
#vc217-code-dialog input[type=checkbox]{width:17px!important;height:17px;flex:none;vertical-align:middle}
#vc217-code-dialog table{border-collapse:collapse;width:auto;margin:auto;color:white}
#vc217-code-dialog th{background:transparent;text-align:right;padding:2px 6px}
#vc217-code-dialog td{background:white!important;color:#111;padding:0;border:1px solid #555}
#vc217-code-dialog td select{width:100%;border:0;padding:3px 6px;min-height:25px}
#vc217-code-dialog footer{display:flex;align-items:center;justify-content:flex-end;gap:4px;padding:7px 9px;color:#151515;flex-wrap:wrap}
#vc217-code-dialog footer p{margin:0;flex:1 1 270px;font-size:13px}
#vc217-code-dialog footer button{width:115px}
#vc217-code-dialog #vc2175-save{background:linear-gradient(#13861b,#006c09)}
@media(max-width:680px){
 #vc217-code-dialog [role=tablist]{grid-template-columns:repeat(2,minmax(0,1fr));font-size:13px}
 #vc217-code-dialog .columns{grid-template-columns:1fr}
 #vc217-code-dialog [role=tabpanel]{padding:7px}
 #vc217-code-dialog fieldset{padding:7px}
}
`;

export function optionsDialog(d,el,button,profile,dirty){
 d.removeAttribute('style');
 const tabs=el('div','',{role:'tablist','aria-label':'Opciones de scouting'});
 const panels=titles.map((title,i)=>{
  const id='vc21277-'+i;
  const tab=button(title,()=>activate(i));
  tab.id=id;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',id+'-panel');
  tabs.append(tab);
  return el('div','',{role:'tabpanel',id:id+'-panel','aria-labelledby':id,tabindex:'0'});
 });
 function activate(index){
  panels.forEach((p,i)=>{
   p.hidden=i!==index;
   const tab=tabs.children[i];tab.tabIndex=p.hidden?-1:0;tab.setAttribute('aria-selected',String(!p.hidden));
  });
  tabs.children[index].focus();
 }
 tabs.addEventListener('keydown',e=>{
  const i=Array.from(tabs.children).indexOf(e.target);
  const step=tabs.children[0].offsetTop===tabs.children[2].offsetTop?4:2;
  const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-step,ArrowDown:i+step,Home:0,End:7}[e.key];
  if(next!==undefined){e.preventDefault();e.stopPropagation();activate((next+8)%8);}
 });
 d.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();d.close();}};
 d.append(el('style',css),tabs,...panels);
 function group(title,...nodes){
  const box=el('fieldset');box.append(el('legend',title),...nodes);return box;
 }
 function columns(...nodes){
  const row=el('div','',{class:'columns'});row.append(...nodes);return row;
 }
 const inputs={};
 function option(section,key,title){
  const label=el('label',title,{class:'option'});
  const value=section==='sync'?profile.sync[key]:profile.regulation[section][key];
  const type=typeof value==='boolean'?'checkbox':'number';
  const input=key==='key'?el('select'):el('input','',{type,min:'0',max:section==='sync'?'60':'99',step:section==='sync'?'0.1':'1'});
  if(key==='key')for(let i=1;i<=12;i++)input.append(el('option','F'+i));
  input.id='vc21277-'+section+'-'+key;
  (inputs[section]??={})[key]=input;
  input.addEventListener('input',dirty);
  label.append(input);return label;
 }
 const refreshCaptions=[];
 function mode(section,title){
  const field=(k,t)=>option(section,k,t);
  const box=group(title,field('court','Jugadores en pista'),field('roster','Jugadores en plantilla'));
  if(section==='indoor')box.append(field('substitutions','Sustituciones por set'));
  const sets=field('sets','Sets'),points=field('points',''),decider=field('decider','');
  function captions(){
   const count=inputs[section].sets.valueAsNumber;
   points.firstChild.textContent=count>1?'Puntos en los primeros '+(count-1)+' sets':'Puntos en sets previos';
   decider.firstChild.textContent=count>0?'Puntos del '+count+'.º set':'Puntos del set decisivo';
  }
  points.prepend(' ');decider.prepend(' ');
  refreshCaptions.push(captions);
  inputs[section].sets.addEventListener('input',captions);
  box.append(sets,points,decider);
  if(section==='indoor')box.append(field('invert','Invertir pista automáticamente en el punto 8 del 5.º set'));
  return box;
 }
 panels[3].append(el('p','Pista: el número de sets, los puntos por set y del set decisivo cierran los sets y el partido; el límite de sustituciones avisa antes de registrar un cambio más. El resto se guarda como referencia del equipo.'),
  columns(mode('indoor','Sala'),mode('beach','Playa')),
  button('Valores predeterminados',()=>{load({regulation:regulationDefaults()});dirty();}));
 const sync=(k,t)=>option('sync',k,t);
 const alignment=group('Alineación de código',sync('key','Tecla de alineación'),sync('advance','Tras alinear, pasar al siguiente código'),
  el('p','En la secuencia de revisión, pulsa la tecla para vincular el fotograma y confirma en el editor. Algunos navegadores reservan F12.'));
 panels[5].append(columns(alignment,group('Smart Time',sync('enabled','Usar Smart Time'),sync('serveAttack','Saque → ataque (s)'),sync('attackGap','Entre ataques (s)'),sync('endGap','Último ataque o bloqueo → fin de rally (s)'),sync('custom','Otros ajustes'),sync('setGap','Recepción o defensa → colocación (s)'),el('p','Estimaciones para revisar el vídeo. No se guardan como marcas.'))));
 function update(){
  const s=inputs.sync;
  for(const key of ['serveAttack','attackGap','endGap','custom','setGap'])s[key].disabled=!s.enabled.checked;
  s.setGap.disabled ||= !s.custom.checked;
 }
 panels[5].addEventListener('change',update);
 function load(p){
  for(const [section,fields] of Object.entries(inputs)){
   const values=section==='sync'?p.sync:p.regulation[section];
   if(!values)continue;
   for(const [key,input] of Object.entries(fields))input[input.type==='checkbox'?'checked':'value']=values[key];
  }
  for(const refresh of refreshCaptions)refresh();
  update();
 }
 function read(section){
  return Object.fromEntries(Object.entries(inputs[section]).map(([k,f])=>[k,f.type==='checkbox'?f.checked:k==='key'?f.value:f.valueAsNumber]));
 }
 function collect(){
  const regulation=validateRegulation({indoor:read('indoor'),beach:read('beach')});
  if(!regulation){activate(3);return {error:'Usa enteros de 1 a 99, sets impares y plantilla suficiente. Se admiten 0 sustituciones.'};}
  const sync=validateSync(read('sync'));
  if(!sync){activate(5);return {error:'Usa de 0 a 60 s, con intervalos de ataque positivos y suficientes para la colocación.'};}
  return {regulation,sync};
 }
 load(profile);
 return {panels,group,columns,activate,load,collect,alignment,inputs};
}
