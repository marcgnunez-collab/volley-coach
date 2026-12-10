import {courtHalves,subzones,trajectoryCode,trajectoryDraft,sameDraftContext} from '../engine/court-trajectory.mjs';
/** A temporary mode inside the existing zone board. Only changes the visible draft. */
export function createTrajectoryPanel(win,{current,active}){
 const d=win.document,$=id=>d.getElementById(id);let host=null,board=null,start=null,origin=null,dest=null,sub='',feedback='';
 const make=(tag,text)=>{const e=d.createElement(tag);e.textContent=text;return e;};
 const button=(text,fn)=>{const e=make('button',text);e.type='button';// The parent legacy zone board delegates clicks. Keep trajectory actions isolated.
  e.addEventListener('click',event=>{event.stopPropagation();fn();});return e;};
 function context(){const {m,snap}=current(),input=$('v113-video-code');if(!active()||d.querySelector('dialog[open],#vc19315-modal:not([hidden])')||!m||m.dvImport||!snap?.id||snap.closed||!input?.getClientRects().length||input.disabled||input.readOnly||input.closest('[inert]'))return null;
 return {team:String(win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??''),id:snap.id,set:snap.set,score:snap.score,rotation:snap.rotation,opponentRotation:snap.opponentRotation,serving:snap.serving,draft:input.value,rally:String(m.liveRally?.id??''),contacts:JSON.stringify(m.liveRally?.actions??[]),lineup:JSON.stringify([snap.ours,snap.opponent])};}
 function reset(){start=context();origin=null;dest=null;sub='';feedback='';render();}
 function valid(){return sameDraftContext(start,context());}
 function pick(team,zone){if(!valid()){feedback='El partido o borrador ha cambiado. Pulsa Reiniciar.';render();return;}const code=trajectoryCode(start.draft);if(!code)return;
  if(team===code.team){origin={team,zone};dest=null;sub='';}else if(origin){dest={team,zone};sub='';}render();}
 function apply(){const next=valid()?trajectoryDraft(start.draft,origin,dest,sub):null;if(!next){feedback='Revisa el borrador y la trayectoria; no se ha cambiado nada.';render();return false;}
  const input=$('v113-video-code');input.value=next;input.dispatchEvent(new win.Event('input',{bubbles:true}));close();input.focus({preventScroll:true});return true;}
 function render(){if(!host||host.hidden)return;const code=trajectoryCode(start?.draft),title=make('strong','TRAYECTORIA · DOS CAMPOS'),help=make('span',feedback||(!code?'Escribe primero un código simple S/A con tipo y valoración (ej. 7AH# o a12SQ+), y pulsa Reiniciar.':!origin?'Selecciona el origen en el campo del jugador.':!dest?'Selecciona el destino en el campo contrario.':'Elige subzona de destino si procede. A/D fondo; B/C red, mirando desde ese campo.'));
  const court=make('div','');court.className='vc2176-halves';
  for(const [team,zones] of Object.entries(courtHalves)){const half=make('div','');half.className='vc2176-half '+team;half.append(make('strong',team==='ours'?'PROPIO → RED':'RED ← RIVAL'));const grid=make('div','');grid.className='vc2176-grid';for(const zone of zones){const b=button(String(zone),()=>pick(team,zone));b.dataset.vc2176Team=team;b.dataset.vc2176Zone=String(zone);b.setAttribute('aria-label',`${team==='ours'?'Propio':'Rival'} · Zona ${zone}`);const selected=origin?.team===team&&origin.zone===zone?'origin':dest?.team===team&&dest.zone===zone?'destination':'';b.dataset.selected=selected;b.setAttribute('aria-pressed',String(!!selected));b.disabled=!code||(!origin&&team!==code.team);grid.append(b);}half.append(grid);court.append(half);}
  const controls=make('div','');controls.className='vc2176-controls';const label=make('label','Destino: '),select=make('select','');select.setAttribute('aria-label','Subzona de destino desde el fondo mirando a la red');for(const s of ['',...subzones]){const opt=make('option',({C:'C · arriba izq.',B:'B · arriba der.',D:'D · abajo izq.',A:'A · abajo der.'})[s]||'Zona completa');opt.value=s;select.append(opt);}select.value=sub;select.disabled=!dest;select.addEventListener('change',()=>{sub=select.value;render();});label.append(select);const preview=trajectoryDraft(start?.draft,origin,dest,sub);const confirm=button('Aplicar al código',apply);confirm.disabled=!preview||!valid();controls.append(label,make('code',preview||'—'),confirm,button('Reiniciar',reset),button('Cerrar',close));host.replaceChildren(title,help,court,controls);
 }
 function close(){if(board)board.removeAttribute('data-vc2176-trajectory');if(host)host.hidden=true;start=null;origin=null;dest=null;sub='';}
 function open(){const el=$('vc1613-board');if(!el)return false;if(board!==el){close();board=el;host=make('section','');host.id='vc2176-trajectory';host.setAttribute('aria-label','Trayectoria entre dos campos');board.append(host);}board.setAttribute('data-vc2176-trajectory','');host.hidden=false;reset();return true;}
 return {open,close,isOpen:()=>!!host&&!host.hidden};
}
