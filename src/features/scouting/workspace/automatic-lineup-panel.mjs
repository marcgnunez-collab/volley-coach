import {reconstructLineup} from '../engine/automatic-lineup.mjs';
import {createServeObservations} from '../engine/serve-observations.mjs';
/** Read-only assistant scoped to the current match and set. */
export function openAutomaticLineup(win,{dialog,el,button,field}){
 const b=win.VC_SCOUT_VIDEO_BRIDGE,m=b?.getActive?.(),s=b?.getCurrentSet?.(m),teamId=b?.getTeamId?.();
 if(!m||!s||!teamId)return false;
 const d=dialog('vc21710-lineup','Reconstrucción de alineación por sacadores');
 const signature=()=>JSON.stringify([m.currentSet,m.servingTeam,m.rotationNo,m.opponentRotationNo,m.status,s,m.events,m.workflow?.events,m.liveRally]);
 const start=signature(),same=()=>b.getTeamId()===teamId&&b.getActive()===m&&b.getCurrentSet(m)===s&&signature()===start;
 const side=el('select');for(const [v,t] of [['ours','Equipo propio'],['opponent','Rival']])side.append(el('option',t,{value:v}));side.value='opponent';
 const manual={ours:Object.create(null),opponent:Object.create(null)},body=el('div'),status=el('p','',{'aria-live':'polite'});
 function draw(){body.replaceChildren();if(!same()){status.textContent='El partido ha cambiado. Cierra y vuelve a abrir para actualizar.';return;}
  // Dorsals answered after each side-out (ask mode) fill the empty turns.
  const asked=createServeObservations(()=>win.localStorage);for(const t of reconstructLineup(m,s,side.value,manual[side.value]).turns){if(!Object.hasOwn(manual[side.value],t.key)){const v=asked.get(m.id,s.number,side.value,t.offset);if(v)manual[side.value][t.key]=v;}}
  const r=reconstructLineup(m,s,side.value,manual[side.value]);status.textContent=r.errors.length?r.errors.join(' · '):`${r.known}/6 posiciones iniciales identificadas. ${r.initial?'Propuesta completa, pendiente de confirmación humana.':'Faltan sacadores observados.'}`;
  for(const t of r.turns){const line=el('div');line.append(el('span',`Turno ${t.offset+1} · ${t.score} · P${t.position} inicial`));if(t.source==='scouting')line.append(el('p',`Dorsal ${t.number} · registrado`));else{const input=el('input','',{type:'text',inputmode:'numeric',maxlength:'2',autocomplete:'off','data-turn':t.key});input.value=manual[side.value][t.key]??'';const selected=side.value;input.addEventListener('input',()=>{if(!same())return;manual[selected][t.key]=input.value.trim();status.textContent='Observación pendiente. Pulsa Recalcular propuesta.';});line.append(field('Dorsal observado (manual)',input));}body.append(line);}
  if(r.partial){const table=el('table');const head=el('tr');for(const v of ['Posición','Inicial','Actual'])head.append(el('th',v));table.append(head);for(let i=0;i<6;i++){const row=el('tr');for(const v of ['P'+(i+1),r.partial[i]??'—',r.current?.[i]??'—'])row.append(el('td',String(v)));table.append(row);}body.append(table);}
 }
 side.addEventListener('change',draw);d.replaceChildren(el('h2','Reconstrucción por orden de saque'),el('p',`Set ${s.number} · Lee los saques registrados y los cambios de servicio. Completa únicamente dorsales observados. Las observaciones manuales solo duran mientras esta ventana está abierta. No guarda datos, no cambia rotaciones ni corrige rallies históricos.`),field('Equipo',side),status,body,button('Recalcular propuesta',draw,'primary'),button('Cerrar',()=>d.close()));draw();if(!d.open)d.showModal();return true;
}
