import {observedSetDuration,observedPartials} from './match-control-summary.mjs';
import {installLineupCourt} from './starting-court.mjs';
import {createMatchColorStage} from './match-setup-colors.mjs';
import {validateMatchRoster} from './match-setup-validation.mjs';
const numberOf=s=>String(s||'').match(/^#?\s*(\d{1,2})(?:\D|$)/)?.[1];
const roles=['Receptor','Colocador','Central','Opuesto','Líbero','Universal'];
const copy=v=>JSON.parse(JSON.stringify(v));
const nameOf=p=>[p.first,p.surname].filter(Boolean).join(' ')||p.name||'';
/** Volleyball season label for a date: from July it is the season that starts that year. */
export function seasonLabel(date=new Date()){const y=date.getFullYear(),start=date.getMonth()>=6?y:y-1;return start+'/'+String((start+1)%100).padStart(2,'0');}
/** VC1 prototype steps: 01 Match notes › 02 Players list › 03 Scouting. */
export const SETUP_STEPS=Object.freeze(['01 · Match notes','02 · Players list','03 · Scouting']);
function record(p){
 return {id:p.id,number:String(p.number??''),first:p.first??p.name??'',surname:p.surname||'',nickname:p.nickname||'',code:p.code||'',
  role:p.role||p.position||'',captain:!!p.captain,foreign:!!p.foreign};
}
export function installMatchSheets(win){
 const d=win.document,$=id=>d.getElementById(id),modal=$('v119-new-match-modal');
 if(!modal||modal.vcNew)return;
 const bridge=()=>win.VC_SCOUT_VIDEO_BRIDGE;
 const make=(tag,t='',cls='')=>{const el=d.createElement(tag);el.className=cls;el.textContent=t;return el;};
 function button(t,click,cls=''){const b=make('button',t,cls);b.type='button';b.onclick=click;return b;}
 function field(label,key,type='text',options=[]){
  const cell=make('label'),input=make(type==='select'?'select':type==='textarea'?'textarea':'input');
  if(input.tagName==='INPUT')input.type=type;
  for(const item of options)input.append(new win.Option(item,item));
  input.dataset.sheet=key;input.autocomplete='off';cell.append(make('span',label),input);return cell;
 }
 const get=(host,key)=>host.querySelector('[data-sheet="'+key+'"]');
 const read=host=>Object.fromEntries([...host.querySelectorAll('[data-sheet]')].map(e=>[e.dataset.sheet,e.type==='checkbox'?e.checked:e.value.trim()]));
 function fill(host,data){for(const e of host.querySelectorAll('[data-sheet]')){
  const v=data[e.dataset.sheet];if(e.type==='checkbox')e.checked=!!v;else e.value=v??'';
 }}
 const guard=m=>JSON.stringify([bridge().getTeamId(),m.id,m.status,m.currentSet,m.sets?.map(s=>[s.number,s.finished,s.scoreUs,s.scoreOpponent,s.rallies?.length]),m.liveRally?.actions?.length,m.baseLineup,m.scoutSheet]);
 const stale=()=>win.alert('El equipo o el partido ha cambiado. Vuelve a abrir la ventana.');
 const wrap=modal.querySelector('.v119-modal-body'),footer=modal.querySelector('.v119-modal-foot');
 const crumbs=index=>{const nav=make('nav','','vc-setup-steps');nav.setAttribute('aria-label','Pasos del nuevo partido');
  SETUP_STEPS.forEach((t,i)=>{if(i)nav.append(make('span','›','vc-setup-sep'));const step=make('span',t,i===index?'is-current':'');if(i===index)step.setAttribute('aria-current','step');nav.append(step);});return nav;};
 // V21.26.2: grouped boxes with a title, as in the VC1 prototype.
 const box=(cls,legend)=>{const f=make('fieldset','',cls);f.append(make('legend',legend));return f;};
 const grid=make('div','','vc-notes-grid'),teams=make('div','','vc-sheet-teams');
 const info=box('vc-sheet-info','Información del partido'),where=box('vc-sheet-venue','Instalación y oficiales'),score=box('vc-sheet-scores','Resultado');
 const comments=field('Comentarios','comments','textarea');comments.hidden=true;
 const native=name=>$('v119-new-'+name).closest('label');
 const when=box('vc-sheet-date','Fecha y temporada');
 when.append(native('date'),field('Hora','time','time'),field('Temporada','season'));
 info.append(native('competition'),field('N.º partido','matchNo'),field('Fase','phase'),field('Jornada','day'),
   field('Tipo','kind','select',['Liga','Copa','Torneo','Amistoso','Entrenamiento']),field('Reglamento','rules','select',['Indoor Rally point','Pista · rally point','Playa','Otro']));
 const linked=make('div','','vc-sheet-link');linked.append(native('linked'),native('serving'),native('rotation'));
 for(const title of ['','Equipo','Entrenador','Asistente','Camiseta'])teams.append(make('b',title));
 let editing=null,signature='',owner='',activeAtOpen=null,rosterMatch=null,side='ours',working=null,selection=new Set(),dirty=false;
 const own=field('Local','home');get(own,'home').readOnly=true;
 const contextValid=()=>bridge().getTeamId()===owner&&(editing?
  bridge().getActive()===editing&&guard(editing)===signature:
  (bridge().getActive()?.id??null)===activeAtOpen);
 const colors=createMatchColorStage(win,{modal,make,button,field,get,contextValid,stale,
  names:()=>({ours:get(own,'home').value,opponent:$('v119-new-opponent').value.trim()}),
  create:()=>win.v119CreateMatch()});
 function choose(which){
  const db=make('dialog','','vc-sheet-dialog vc-team-db');const ours=which==='ours';
  const names=ours?[bridge().teamName()]:[...new Set([...(bridge().getMatches()||[]).map(m=>m.opponent),
   ...(bridge().getPlannedMatches?.()||[]).map(m=>m.opponent),...(bridge().rivalTeams?.()||[]).map(t=>t.name)].filter(Boolean))];
  db.append(make('h2',ours?'Equipo activo':'Base de equipos'));
  if(!ours)db.append(button('Entrenamiento (Practice)',()=>{$('v119-new-opponent').value='Entrenamiento';const kind=get(info,'kind');if(kind){kind.value='Entrenamiento';kind.dispatchEvent(new win.Event('change',{bubbles:true}));}db.close();})); // DV4 p. 76 «Practice»
   for(const name of names)db.append(button(name,()=>{(ours?get(own,'home'):$('v119-new-opponent')).value=name;db.close();}));
  if(!names.length)db.append(make('p','Puedes introducir el nombre del rival directamente en la ficha.'));
  db.append(button('Cerrar',()=>db.close()));db.onclose=()=>db.remove();d.body.append(db);db.showModal();
 }
 for(const s of ['ours','opponent']){
  const pick=button('…',()=>choose(s));pick.title='Seleccionar equipo';pick.setAttribute('aria-label',pick.title);
  const shirt=button('',e=>colors.pickSide(s,e.currentTarget),'vc-shirt-button');shirt.title='Camiseta · '+(s==='ours'?'Local':'Visitante');shirt.setAttribute('aria-label',shirt.title);shirt.append(colors.preview(s));
  teams.append(pick,s==='ours'?own:native('opponent'),field('Entrenador',s+'Coach'),field('Asistente',s+'Assistant'),shirt);
 }
 for(const [label,key,type] of [['Árbitros','officials'],['Espectadores','crowd','number'],['Recaudación','receipts'],['Hora final','end','time'],['Ciudad','city'],['Pabellón','hall'],['Scoutman','scout']])where.append(field(label,key,type));
 const manual=field('Editar manualmente','manual','checkbox'),total=make('strong','Resultado: —','vc-sheet-total');
 const scoreHead=make('div','','vc-sheet-score-head');scoreHead.append(total,manual);
 const marks=make('div','','vc-sheet-marks');
 score.append(scoreHead,marks,make('small','Parciales y resultado se actualizan con el motor de partido. El acta manual no modifica los puntos del scouting.'));
 function results(m){
  marks.replaceChildren();
  for(const title of ['Set','Tie-break','8','16','21','Final','Min.'])marks.append(make('b',title));
  const techs=[];
  for(let n=1;n<=5;n++){
   marks.append(make('span',n,'vc-set-no'));
   marks.append(field('tb '+n,'tb'+n,'checkbox'));
   // The stored partial stays one text ("8–5 / 16–12 / 21–18"); three cells edit it.
   const partial=field('partial '+n,'partial'+n,'text');partial.hidden=true;
   const cells=[0,1,2].map(i=>{const c=make('input','','vc-tech');c.type='text';c.autocomplete='off';c.placeholder='–';c.setAttribute('aria-label','Set '+n+' parcial '+[8,16,21][i]);
    c.addEventListener('input',()=>{get(partial,'partial'+n).value=cells.map(x=>x.value.trim()).filter(Boolean).join(' / ');});return c;});
   techs.push({n,partial,cells});
   marks.append(...cells,field('result '+n,'result'+n,'text'),field('duration '+n,'duration'+n,'number'),partial);
  }
  const mirror=()=>{for(const {n,partial,cells} of techs){const parts=String(get(partial,'partial'+n).value||'').split('/').map(x=>x.trim());cells.forEach((c,i)=>{c.value=parts[i]||'';c.disabled=!get(manual,'manual').checked;});}
   let us=0,op=0;for(let n=1;n<=5;n++){const v=String(get(marks,'result'+n)?.value||'').match(/^(\d+)\s*[–-]\s*(\d+)$/);if(v&&+v[1]!==+v[2]){if(+v[1]>+v[2])us++;else op++;}}
   total.textContent='Resultado: '+(us||op?us+'–'+op:'—');};
  marks.addEventListener('input',mirror);
  const auto=()=>{for(const inp of marks.querySelectorAll('input[data-sheet]')){
   inp.disabled=!get(manual,'manual').checked;if(!inp.disabled)continue;
   const n=Number(inp.dataset.sheet.at(-1)),set=m?.sets?.find(s=>+s.number===n);
   if(inp.type==='checkbox')inp.checked=n===5;
   else if(inp.dataset.sheet.startsWith('result'))inp.value=set?set.scoreUs+'–'+set.scoreOpponent:'';
   else if(inp.dataset.sheet.startsWith('duration'))inp.value=observedSetDuration(set)??'';
   else if(inp.dataset.sheet.startsWith('partial'))inp.value=observedPartials(set).map(s=>s.us+'–'+s.opponent).join(' / ');
   else inp.value='';
  }mirror();};
  get(manual,'manual').onchange=auto;
  return auto;
 }
 grid.append(when,info,teams,where,score,linked,comments);wrap.replaceChildren(crumbs(0),grid);
 modal.classList.add('vc-sheet');
 modal.querySelector('h2').textContent='Match notes';
 const ok=footer.querySelector('.primary');ok.textContent='OK';
 const cancel=[...footer.querySelectorAll('button:not(.primary)')].find(b=>/cancelar/i.test(b.textContent));if(cancel){cancel.textContent='Cancel';cancel.classList.add('vc-cancel');footer.append(ok,cancel);}
 const editColors=button('Colores',()=>{if(valid())colors.edit();},'vc-notes-colors');
 editColors.hidden=true;footer.prepend(editColors);
 footer.prepend(button('Comments',()=>{comments.hidden=!comments.hidden;if(!comments.hidden)get(comments,'comments').focus();},'vc-comments'));
 function prepare(m){
  editing=m;owner=bridge().getTeamId();signature=m?guard(m):'';activeAtOpen=bridge().getActive()?.id??null;
  editColors.hidden=!m;
  const auto=results(m);
  fill(grid,{kind:'Liga',rules:'Indoor Rally point',season:win.VC_SEASONS_21310?.active?.()||seasonLabel(),...m?.scoutSheet,home:bridge().teamName()});
  auto();comments.hidden=true;linked.hidden=!!m;
  if(m){$('v119-new-opponent').value=m.opponent;$('v119-new-date').value=m.date||'';$('v119-new-competition').value=m.competition||'';}
  colors.reset(m?.scoutSheet);
 }
 function valid(){if(!contextValid()){stale();return false;}
  for(const item of grid.querySelectorAll('input'))if(!item.reportValidity())return false;
  return true;
 }
 modal.vcNew=()=>prepare(null);modal.vcBeforeCreate=()=>!editing&&valid()&&colors.beforeCreate();
 modal.vcNotes=m=>{if(!m||m.dvImport||m.status==='finished')return false;prepare(m);modal.classList.add('open');return true;};
 function saveSheet(m){
  const patch={...read(grid),...colors.values()};
  m.scoutSheet={...m.scoutSheet,...patch};
  m.date=$('v119-new-date').value||m.date;m.competition=$('v119-new-competition').value.trim();m.opponent=$('v119-new-opponent').value.trim();
  bridge().save();bridge().render();
 }
 ok.addEventListener('click',e=>{
  if(!editing)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(bridge().getActive()!==editing||guard(editing)!==signature)return stale();
  if(!valid()||!$('v119-new-opponent').value.trim())return;
  saveSheet(editing);win.v119CloseNewMatch();
 },true);
 modal.vcCreated=m=>{if(m!==bridge().getActive())return stale();saveSheet(m);openRoster(m,'ours',true);};

 const roster=make('dialog','','vc-sheet-dialog vc-roster');roster.id='vc-match-roster';d.body.append(roster);
 const heading=make('h2','Players list'),teamName=make('h3'),table=make('table'),list=make('div','','vc-roster-list');
 const form=make('div','','vc-roster-fields'),note=make('p','','vc-sheet-message');
 note.setAttribute('role','status');
 const column=make('div','','vc-roster-main'),pane=make('div','','vc-roster-body'),foot=make('footer'),tools=make('div','','vc-roster-tools');
 const count=make('strong','','vc-roster-count'),hint=make('p','La lista debe incluir solo los jugadores convocados. L = Líbero, C = Capitán.','vc-roster-hint');
 const fields=[['Dorsal','number'],['Code','code'],['Apellidos','surname'],['Nombre','first'],['Nickname','nickname'],['Posición','role','select',['',...roles]],['Extranjero','foreign','checkbox'],['Capitán','captain','checkbox']];
 const current=()=>rosterMatch===bridge().getActive()&&guard(rosterMatch)===signature;
 const rowKey=p=>side==='ours'?String(p.id):String(+p.number);
 function draw(){
  const m=rosterMatch,ours=side==='ours',rows=working[side];teamName.textContent=ours?bridge().teamName():m.opponent;
  teamName.style.background=m.scoutSheet?.[side+'Color']||(ours?'#11137d':'#cc1720');
  table.replaceChildren();const tr=table.insertRow();
  for(const key of ['','N.','Id','Code','Name','S1','S2','S3','S4','S5'])tr.append(make('th',key));
  rows.forEach((p,i)=>{
   const row=table.insertRow();row.tabIndex=0;row.setAttribute('aria-selected',String(selection.has(i)));
   const lib=/l[ií]bero/i.test(p.role);row.dataset.libero=String(lib);
   // VC1 prototype: ▸ marks the selection, Id shows L (líbero) or C (capitán).
   for(const t of [selection.has(i)?'▸':'',p.number,lib?'L':p.captain?'C':'',p.code||'—',nameOf(p)])row.insertCell().textContent=t;
   row.cells[1].className='vc-roster-no';row.cells[2].className='vc-roster-id';
   for(let j=1;j<=5;j++){
    const lineup=m.workflow?.setLineups?.[j]?.baseLineup?.[side]||{};
    const pos=Object.keys(lineup).find(k=>String(ours?lineup[k]:numberOf(lineup[k]))===rowKey(p));
    const sub=m.events?.some(e=>e.type==='substitution'&&+e.setNumber===j&&e.team===side&&String(ours?e.inPlayerId:numberOf(e.inLabel))===rowKey(p));
    row.insertCell().textContent=pos?pos.slice(1):sub?'*':'';
   }
   function pick(e){if(!e.ctrlKey&&!e.metaKey)selection.clear();if(selection.has(i))selection.delete(i);else selection.add(i);draw();}
   row.onclick=pick;row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e);}};
  });
  const selected=selection.size===1?rows[[...selection][0]]:null;
  fill(form,selected||{});count.textContent=String(rows.length);count.title=rows.length+' jugadores · '+selection.size+' seleccionados';note.textContent=rows.length+' jugadores · '+selection.size+' seleccionados';
  for(const b of foot.querySelectorAll('[data-side]'))b.setAttribute('aria-pressed',String(b.dataset.side===side));
 }
 function apply(){
  if(!current()){stale();return false;}
  const values=read(form),rows=working[side],index=[...selection][0],old=rows[index];
  if(selection.size>1||!/^\d{1,2}$/.test(values.number)||+values.number<1||!nameOf(values)){note.textContent='Indica nombre y dorsal del 1 al 99.';return false;}
  if(rows.some((p,i)=>i!==index&&+p.number===+values.number)){note.textContent='Dorsal duplicado.';return false;}
  if(old&&+old.number!==+values.number){note.textContent='Cambia el dorsal en la base de jugadores antes del partido.';return false;}
  if(!old&&side==='ours'){
   const same=bridge().getPlayers().filter(p=>+p.number===+values.number);
   if(same.length>1){note.textContent='Dorsal ambiguo en el equipo.';return false;}
   if(same.length===1){rows.push(record(same[0]));selection=new Set([rows.length-1]);dirty=true;draw();return true;}
  }
  const next={...old,...values,number:String(+values.number)};
  if(old)rows[index]=next;else{rows.push(next);selection=new Set([rows.length-1]);}
  dirty=true;draw();return true;
 }
 function update(){
  if(!current())return stale();
  if(rosterMatch.sets.some(s=>s.rallies?.length)||rosterMatch.liveRally?.actions?.length){note.textContent='Actualiza la base de datos antes del primer rally.';return;}
  if(!win.confirm('¿Actualizar los jugadores de esta plantilla en la base del equipo? Se conservarán los no convocados.'))return;
  if(!current())return stale();
  const result=bridge().syncRoster?.(side,working[side].map(p=>({...p,name:nameOf(p)})));
  if(!result){note.textContent='No se pudo actualizar. Revisa los dorsales y el equipo.';return;}
  working[side]=result.map(record);selection.clear();dirty=true;draw();note.textContent='Base actualizada. Acepta para guardar la convocatoria.';
 }
 const selectedBox=make('fieldset','','vc-roster-selected');selectedBox.append(make('legend','Jugador seleccionado'));
 for(const args of fields)selectedBox.append(field(...args));selectedBox.append(button('Apply',apply,'vc-yes'));
 form.append(button('Add to database',update,'vc-roster-db'),selectedBox);
 tools.append(button('Add',()=>{selection.clear();draw();get(form,'number').focus();}),button('Not on roster',()=>{
  const base=Object.values(rosterMatch.baseLineup?.[side]||{});
  if([...selection].some(i=>base.some(id=>String(side==='ours'?id:numberOf(id))===rowKey(working[side][i])))){note.textContent='Retira primero al jugador de la pista.';return;}
  working[side]=working[side].filter((_,i)=>!selection.has(i));selection.clear();dirty=true;draw();
 }));
 foot.append(make('span','Selected Team','vc-roster-team-label'));
 for(const [key,title] of [['ours','Home team'],['opponent','Visiting team']]){
  const b=button(title,()=>{side=key;selection.clear();draw();});b.dataset.side=key;foot.append(b);
 }
 function finish(){
  if(!current())return stale();
  if(working.ours.some(p=>!p.id)){note.textContent='Actualiza la base de datos para poder registrar jugadores propios nuevos.';return;}
  if(roster.dataset.start==='true'){
   const error=validateMatchRoster(working,bridge().getPlayers());
   if(error){note.textContent=error;return;}
  }
  if(dirty||!rosterMatch.scoutSheet?.rosters){
   rosterMatch.scoutSheet={...rosterMatch.scoutSheet,rosters:copy(working)};
   bridge().save();bridge().render();
  }
  roster.close();if(roster.dataset.start==='true'){win.v11Navigate?.('match');win.vc52SetMode?.('video');}
 }
 foot.append(button('OK',finish,'vc-yes'),button('Cancel',()=>roster.close(),'vc-cancel'));
 tools.append(count);
 list.append(table);column.append(teamName,list,tools,hint,note);pane.append(column,form);roster.append(heading,crumbs(1),pane,foot);
 function openRoster(m,which='ours',start=false){
  if(!m||m.dvImport||m.status==='finished')return false;
  const away=bridge().rivalTeams?.().find(t=>t.name===m.opponent)?.players||[];
  const seen=new Set(away.map(p=>+p.number));
  const others=Object.values(m.baseLineup?.opponent||{}).filter(x=>numberOf(x)&&!seen.has(+numberOf(x))).map(x=>({number:numberOf(x),name:String(x).replace(/^#?\d+\s*[·-]?\s*/,'')}));
  working=copy(m.scoutSheet?.rosters||{ours:bridge().getPlayers().map(record),opponent:[...away,...others].map(record)});
  roster.dataset.start=String(start);rosterMatch=m;signature=guard(m);selection.clear();dirty=false;side=which;
  draw();roster.showModal();return true;
 }
 modal.vcRoster=openRoster;
 installLineupCourt(win,{make,button,nameOf,numberOf});
}
