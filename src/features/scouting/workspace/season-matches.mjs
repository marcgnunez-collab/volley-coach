/** V21.26.1 · My Season: list of started and finished scoutings of the active team.
 * Read-only over the native match list. Opening a match uses the engine's own
 * activateMatch writer (VC_SCOUT_VIDEO_BRIDGE), New Match through window.scoutOpenNewMatch and
 * saving through window.v117ProSave. No new store or writer is introduced. */
import {openTeamDatabase} from './team-database-panel.mjs';
import {openSynthesisArchive} from '../../video/synthesis-archive.mjs';
import {exportDVW,dvwFileName} from '../engine/dvw-export.mjs';
import {teamCode} from '../engine/team-database.mjs';
import {createSeasonStore,seasonOfMatch,seasonRows,createSeason,renameSeason,deleteSeason,activateSeason} from '../engine/seasons.mjs';
const arr=v=>Array.isArray(v)?v:[];
// A finished match also counts a set that reached its target with two points of lead but was never closed
// (an earlier version, or a scouting finished before closing the set). A live match counts closed sets only.
function setTarget(no){const t=Number(globalThis.VC_SCOUT_SET_TARGET_21300?.(no));return Number.isInteger(t)&&t>=1&&t<=99?t:Number(no)===5?15:25;}
function setsWon(m){let us=0,op=0;const done=m?.status==='finished';for(const s of arr(m?.sets)){const a=Number(s?.scoreUs)||0,b=Number(s?.scoreOpponent)||0;
 if(!s?.finished&&!(done&&Math.max(a,b)>=setTarget(s?.number)&&Math.abs(a-b)>=2))continue;if(a>b)us++;else if(b>a)op++;}return {us,op};}
function currentSet(m){return arr(m?.sets).find(s=>Number(s?.number)===Number(m?.currentSet))||arr(m?.sets).at(-1)||null;}
function actions(m){return arr(m?.sets).reduce((n,s)=>n+arr(s?.rallies).reduce((x,r)=>x+arr(r?.actions).length,0),0)+arr(m?.liveRally?.actions).length;}
export function humanDate(value){const p=String(value||'').slice(0,10).split('-');return p.length===3&&p.every(Boolean)?`${p[2]}/${p[1]}/${p[0]}`:(value?String(value):'—');}
/** Rows for My Season: newest first, split into started and finished. */
export function seasonMatchGroups(matches,activeId){
 const rows=arr(matches).filter(m=>m&&m.id!=null).map(m=>{
  const s=currentSet(m),won=setsWon(m),finished=m.status==='finished';
  return {id:m.id,opponent:String(m.opponent||'Rival'),date:m.date||'',competition:String(m.competition||''),finished,
   active:activeId!=null&&String(activeId)===String(m.id),set:Number(m.currentSet)||Number(s?.number)||1,
   score:`${Number(s?.scoreUs)||0}–${Number(s?.scoreOpponent)||0}`,sets:`${won.us}–${won.op}`,actions:actions(m),
   historical:!!m.dvImport,
   canFinish:!finished&&activeId!=null&&String(activeId)===String(m.id)&&!!s?.finished&&won.us!==won.op,order:String(m.updatedAt||m.createdAt||m.date||'')};
 }).sort((a,b)=>b.order.localeCompare(a.order)||String(b.date).localeCompare(String(a.date)));
 return {started:rows.filter(r=>!r.finished),finished:rows.filter(r=>r.finished)};
}
export function createSeasonWindow(win,{onOpened}={}){
 const d=win.document,bridge=()=>win.VC_SCOUT_VIDEO_BRIDGE;
 const make=(tag,text='',cls='')=>{const el=d.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const btn=(text,fn,cls='')=>{const b=make('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;};
 const dialog=make('dialog','','vc-season-dialog');dialog.id='vc-season';dialog.setAttribute('aria-labelledby','vc-season-title');
 const head=make('header','','vc-season-title'),title=make('span','My Season');title.id='vc-season-title';
 const close=btn('×',()=>dialog.close(),'vc-season-x');close.setAttribute('aria-label','Cerrar');head.append(title,close);
 const body=make('div','','vc-season-body'),foot=make('footer','','vc-season-foot');
 const heading=make('h2','☰ My Season'),headline=make('p','','vc-season-headline'),notice=make('p','','vc-season-notice');notice.setAttribute('role','status');
 const actionsRow=make('div','','vc-season-row'),newMatch=btn('New Match',()=>{dialog.close();win.scoutOpenNewMatch?.();},'vc-season-new');actionsRow.append(newMatch);
 const list=make('div','','vc-season-list');
 // DV4 §2.3 (pp. 8–10): active season, New Season and Organise Season.
 const seasons=createSeasonStore(()=>win.localStorage),teamKey=()=>{try{return String(bridge()?.getTeamId?.()||'');}catch{return '';}};
 const seasonSelect=make('select','','vc-season-select');seasonSelect.id='vc21310-season';seasonSelect.setAttribute('aria-label','Temporada activa');
 seasonSelect.addEventListener('change',()=>{const st=seasons.read(teamKey());seasons.save(teamKey(),activateSeason(st,seasonSelect.value).state);render();});
 const seasonLabel=make('label','Temporada activa ','vc-season-active');seasonLabel.append(seasonSelect);
 actionsRow.append(seasonLabel,btn('Nueva temporada',()=>organise(true),'vc-season-newseason'),btn('Organizar temporadas',()=>organise(false),'vc-season-organise'),btn('Equipos',()=>openTeamDatabase(win),'vc-season-teams'),btn('Síntesis',()=>openSynthesisArchive(win),'vc-season-synthesis'),btn('Importar',()=>{if(typeof win.v152OpenExchange!=='function'){render('El centro de importación no está disponible.');return;}dialog.close();win.v152OpenExchange();const modal=d.getElementById('v152-exchange-modal');win.VC_COMPAT_AUDIT_19320?.mount?.(modal);modal?.querySelector('[data-vc19320-file]')?.click();},'vc-season-import'));
 // DV4 §9.4 (pp. 107–108): filter the list by phase or competition and by team.
 const filters={competition:'',team:''},filterRow=make('div','','vc-season-row vc-season-filters');
 const compSel=make('select','','vc-season-filter');compSel.setAttribute('aria-label','Filtrar por fase o competición');compSel.id='vc21340-filter-competition';
 const teamSel=make('select','','vc-season-filter');teamSel.setAttribute('aria-label','Filtrar por equipo');teamSel.id='vc21340-filter-team';
 compSel.addEventListener('change',()=>{filters.competition=compSel.value;render();});teamSel.addEventListener('change',()=>{filters.team=teamSel.value;render();});
 const fl=(t,sel)=>{const l=make('label',t+' ');l.append(sel);return l;};
 filterRow.append(fl('Fase o competición',compSel),fl('Equipo',teamSel));
 const fillFilter=(sel,values,current,all)=>{sel.replaceChildren(make('option',all),...values.map(v=>{const o=make('option',v);o.value=v;return o;}));sel.options[0].value='';sel.value=values.includes(current)?current:'';return sel.value;};
 win.VC_SEASONS_21310=Object.freeze({active:()=>seasons.read(teamKey()).active});
 function organise(startNew){
  const box=make('dialog','','vc-season-dialog vc-season-organiser');box.id='vc21310-organise';
  const h=make('header','','vc-season-title');h.append(make('span','Organizar temporadas'));
  const inner=make('div','','vc-season-body'),msg=make('p','','vc-season-notice');msg.setAttribute('role','status');
  const nameIn=make('input');nameIn.id='vc21310-new-name';nameIn.placeholder='2027/28';nameIn.setAttribute('aria-label','Nombre de la nueva temporada');
  const act=make('input');act.type='checkbox';act.id='vc21310-new-active';const actL=make('label',' Activarla');actL.prepend(act);
  const create=btn('Crear',()=>{const r=createSeason(seasons.read(teamKey()),nameIn.value,{activate:act.checked});if(r.error){msg.textContent=r.error;return;}seasons.save(teamKey(),r.state);nameIn.value='';msg.textContent='Temporada creada.';draw();render();});
  const form=make('div','','vc-season-row');form.append(make('b','Nueva temporada: '),nameIn,actL,create);
  const tableBox=make('div');
  function draw(){
   const st=seasons.read(teamKey()),rows=seasonRows(st,bridge()?.getMatches?.()||[]);
   const t=make('table'),hr=make('tr');for(const x of ['','Temporada','Scoutings',''])hr.append(make('th',x));t.append(hr);
   for(const r of rows){const tr=make('tr');if(r.active)tr.className='is-active';
    const cell=make('td');
    cell.append(btn('Activar',()=>{seasons.save(teamKey(),activateSeason(seasons.read(teamKey()),r.name).state);draw();render();}),
     btn('Renombrar',()=>{const to=win.prompt('Nuevo nombre de la temporada',r.name);if(to==null)return;const x=renameSeason(seasons.read(teamKey()),r.name,to,r.matches);if(x.error){msg.textContent=x.error;return;}seasons.save(teamKey(),x.state);draw();render();}),
     btn('Eliminar',()=>{if(!win.confirm(`¿Eliminar la temporada ${r.name}?`))return;const x=deleteSeason(seasons.read(teamKey()),r.name,r.matches);if(x.error){msg.textContent=x.error;return;}seasons.save(teamKey(),x.state);draw();render();}));
    tr.append(make('td',r.active?'●':''),make('td',r.name),make('td',String(r.matches)),cell);t.append(tr);}
   tableBox.replaceChildren(t);
  }
  const foot2=make('footer','','vc-season-foot');foot2.append(btn('Cerrar',()=>box.close(),'vc-season-close'));
  const style=make('style');style.textContent='#vc21310-organise{width:min(620px,94vw);padding:0;border:1px solid #777;border-radius:2px;background:#a7a9ac;color:#22272c;font:13px Arial,sans-serif;box-shadow:0 8px 26px #0007}#vc21310-organise::backdrop{background:#17202a58}#vc21310-organise .vc-season-title{height:30px;display:flex;align-items:center;justify-content:center;background:#131b25;color:#fff;font-weight:700}#vc21310-organise .vc-season-body{padding:14px 16px;background:linear-gradient(#a6a8ac,#c3c4c6)}#vc21310-organise .vc-season-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}#vc21310-organise input:not([type]){font:13px Arial,sans-serif;padding:4px 6px;border:1px solid #777;width:130px}#vc21310-organise button{font:600 12px Arial,sans-serif;border:1px solid #fff;border-radius:0;background:#6c7177;color:#fff;min-height:24px;padding:3px 11px;cursor:pointer;box-shadow:inset 0 0 0 1px #999;margin-left:4px}#vc21310-organise table{width:100%;border-collapse:collapse;background:#f4f4f4;border:1px solid #8a9099;font-size:12px;margin-top:10px}#vc21310-organise th{background:#6c7177;color:#fff;text-align:left;font-weight:600;padding:4px 6px}#vc21310-organise td{padding:3px 6px;border-top:1px solid #d4d6d9}#vc21310-organise td:last-child{text-align:right;white-space:nowrap}#vc21310-organise tr.is-active td{background:#fff3c4;font-weight:700}#vc21310-organise .vc-season-notice{min-height:16px;margin:8px 0 0;font-weight:700;color:#14532d}#vc21310-organise .vc-season-foot{display:flex;justify-content:flex-end;padding:10px 16px;border-top:1px solid #8a9099;background:#c3c4c6}';
  inner.append(form,msg,tableBox);box.append(style,h,inner,foot2);d.body.append(box);box.addEventListener('keydown',e=>e.stopPropagation());box.addEventListener('close',()=>box.remove());
  draw();box.showModal();if(startNew){act.checked=true;nameIn.focus();}
 }
 body.append(heading,headline,actionsRow,filterRow,notice,list);
 const closeFoot=btn('Cerrar',()=>dialog.close(),'vc-season-close');foot.append(closeFoot);
 dialog.append(head,body,foot);d.body.append(dialog);
 // Keep scouting shortcuts away from the list while it is open.
 dialog.addEventListener('keydown',e=>{e.stopPropagation();});
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 let busy=false;
 async function openMatch(id){
  if(busy)return;busy=true;notice.textContent='Abriendo scouting…';
  try{
   // Same steps as the native switcher: wait for any pending rally save, flush the
   // current match, then let the engine's own activateMatch writer select it.
   let release=()=>{};
   try{
    const prepare=win.MatchState?.commands?.prepareMatchSwitch;if(typeof prepare==='function')release=await prepare()||release;
    try{await win.scoutV902Flush?.();}catch{try{win.scoutSave?.(false);}catch{}}
    const opened=bridge()?.activateMatch?.(id);
    if(!opened){notice.textContent='No se ha podido abrir el scouting.';return;}
   }finally{try{release();}catch{}}
   try{win.MatchState?.sync?.('season-open');}catch{}try{bridge()?.render?.();}catch{}
   dialog.close();onOpened?.(id);
  }catch{notice.textContent='No se ha podido abrir el scouting.';}
  finally{busy=false;}
 }
 /** Reopen a finished scouting through the native scouting manager: it asks, keeps a protected
  * copy and only then unlocks the match. My Season stays open if the coach cancels. */
 async function reopenMatch(id){
  if(busy)return;busy=true;
  try{
   await win.VC_MANAGE_SCOUTS_1527?.open?.();
   const modal=d.getElementById('vc1527-modal'),native=[...modal?.querySelectorAll('[data-act="reopen"]')||[]].find(b=>b.dataset.id===String(id));
   if(!native){modal?.classList.remove('open');notice.textContent='No se ha podido reabrir el scouting.';return;}
   native.click();
   while(modal.classList.contains('open')&&native.disabled)await new Promise(r=>win.setTimeout(r,50));
   if(modal.classList.contains('open')){modal.classList.remove('open');return;}
   dialog.close();win.v11Navigate?.('scouting');
  }catch{notice.textContent='No se ha podido reabrir el scouting.';}
  finally{busy=false;}
 }
 /** Close the active scouting again through the engine's own finishing writer (it asks first). */
 async function finishMatch(id){
  if(busy)return;busy=true;
  try{await win.scoutFinishMatch?.();}catch{}finally{busy=false;}
  const m=(bridge()?.getMatches?.()||[]).find(x=>String(x?.id)===String(id));
  render(m?.status==='finished'?'Scouting finalizado ✓':'');
 }
 function table(caption,rows){
  const section=make('section','','vc-season-section');section.append(make('h3',`${caption} · ${rows.length}`));
  if(!rows.length){section.append(make('p',caption==='En curso'?'No hay scoutings empezados.':'No hay scoutings acabados.','vc-season-empty'));return section;}
  const t=make('table'),thead=make('thead'),hr=make('tr');
  for(const h of ['Fecha','Rival','Competición','Set','Sets','Acciones',''])hr.append(make('th',h));thead.append(hr);
  const tb=make('tbody');
  for(const r of rows){
   const tr=make('tr');if(r.active)tr.className='is-active';tr.dataset.matchId=String(r.id);
   const rival=make('td');rival.append(make('b',r.opponent));if(r.active)rival.append(make('small',' · abierto'));if(r.historical)rival.append(make('small',' · importado'));
   tr.append(make('td',humanDate(r.date)),rival,make('td',r.competition||'—'),make('td',r.finished?'—':`S${r.set} ${r.score}`),make('td',r.sets),make('td',String(r.actions)));
   // A finished match is never silently reopened by the engine: it is reviewed in Análisis.
   const cell=make('td'),label=r.active?'Volver':r.finished?'Análisis':'Abrir';
   const open=btn(label,()=>{if(r.active)dialog.close();else if(r.finished){dialog.close();win.v11Navigate?.('analysis');}else openMatch(r.id);},r.active?'':r.finished?'vc-season-review':'vc-season-open');
   open.setAttribute('aria-label',(r.active?'Volver al scouting ':r.finished?'Ver análisis de ':'Abrir scouting ')+r.opponent+' '+humanDate(r.date));if(r.finished)open.title='Partido acabado: se revisa en Análisis sin reabrirlo';cell.append(open);
   // DV4 §9.1.1 (p. 101): modify a finished scout. Imported matches are read only.
   if(r.finished&&!r.historical){const re=btn('Reabrir',()=>void reopenMatch(r.id),'vc-season-reopen');re.title='Reabrir para corregir; antes se guarda una copia';re.setAttribute('aria-label','Reabrir scouting de '+r.opponent+' '+humanDate(r.date));cell.append(' ',re);}
   if(r.canFinish){const fin=btn('Finalizar',()=>void finishMatch(r.id),'vc-season-finish');fin.setAttribute('aria-label','Finalizar scouting de '+r.opponent+' '+humanDate(r.date));cell.append(' ',fin);}
   // DV4 §9.1.2 (p. 101): export the scout as a DVW file.
   const dvw=btn('DVW',()=>exportMatch(r.id),'vc-season-dvw');dvw.title='Exportar scout (DVW)';dvw.setAttribute('aria-label','Exportar scout DVW de '+r.opponent+' '+humanDate(r.date));cell.append(' ',dvw);
   if(!r.active){const del=btn('Eliminar',()=>{const before=(bridge()?.getMatches?.()||[]).length;win.scoutDeleteSaved?.(r.id);if((bridge()?.getMatches?.()||[]).length<before)render('Scouting eliminado.');},'vc-season-delete');del.setAttribute('aria-label','Eliminar scouting de '+r.opponent+' '+humanDate(r.date));cell.append(' ',del);}tr.append(cell);tb.append(tr);
  }
  t.append(thead,tb);section.append(t);return section;
 }
 function exportMatch(id){
  const b=bridge(),m=(b?.getMatches?.()||[]).find(x=>String(x?.id)===String(id));if(!m){render('Partido no encontrado.');return;}
  try{
   const name=b?.teamName?.()||'Equipo',key=String(m.opponent||'').trim().toLowerCase();
   const rival=(b?.rivalTeams?.()||[]).find(t=>String(t.name||'').trim().toLowerCase()===key);
   const out=exportDVW(m,{teamName:name,teamCode:teamCode(name),players:b?.getPlayers?.()||[],opponentPlayers:rival?.players||[]});
   const a=d.createElement('a');a.download=dvwFileName(m);a.href='data:application/octet-stream;charset=utf-8,'+encodeURIComponent(out.text);d.body.append(a);a.click();a.remove();
   render(`Exportado ${a.download}.`+(out.warnings.length?' '+out.warnings.join(' '):''));
  }catch(e){render('No se ha podido exportar: '+(e?.message||e));}
 }
 function render(message=''){
  const b=bridge();let matches=[],activeId=null,team='';
  try{matches=b?.getMatches?.()||[];activeId=b?.getActive?.()?.id??null;team=b?.teamName?.()||'';}catch{}
  const st=seasons.read(teamKey()),rows=seasonRows(st,matches);
  seasonSelect.replaceChildren(...rows.map(r=>{const o=make('option',`${r.name} (${r.matches})`);o.value=r.name;return o;}));seasonSelect.value=st.active;
  title.textContent='My Season · '+st.active;
  matches=matches.filter(m=>seasonOfMatch(m)===st.active||(activeId!=null&&String(m?.id)===String(activeId)));
  const phaseOf=m=>[m?.competition||m?.scoutSheet?.competition||'',m?.scoutSheet?.phase||m?.phase||m?.scoutSheet?.kind||''].filter(Boolean).join(' · ');
  filters.competition=fillFilter(compSel,[...new Set(matches.map(phaseOf).filter(Boolean))].sort(),filters.competition,'Todas');
  filters.team=fillFilter(teamSel,[...new Set(matches.map(m=>String(m?.opponent||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')),filters.team,'Todos');
  matches=matches.filter(m=>(!filters.competition||phaseOf(m)===filters.competition)&&(!filters.team||String(m?.opponent||'').trim()===filters.team));
  const groups=seasonMatchGroups(matches,activeId),total=groups.started.length+groups.finished.length;
  headline.textContent=[team||'Equipo activo',total===1?'1 scouting':`${total} scoutings`].join(' · ');
  notice.textContent=message;
  if(!total){list.replaceChildren(make('p','No hay scoutings guardados. Pulsa New Match para iniciar la preparación.','vc-season-empty vc-season-blank'));}
  else list.replaceChildren(table('En curso',groups.started),table('Acabados',groups.finished));
  closeFoot.textContent=activeId!=null?'Volver al scouting':'Cerrar';
 }
 function open(message=''){render(message);if(!dialog.open)dialog.showModal();newMatch.focus({preventScroll:true});return true;}
 /** Save the active scouting with the existing save flow, then show the list. */
 async function saveAndOpen(){
  const b=bridge();if(!b?.getActive?.())return open('No hay un scouting activo para guardar.');
  let ok=false,failed=false;try{ok=typeof win.v117ProSave==='function'?await win.v117ProSave():(win.scoutSave?.(false),true);}catch{failed=true;}
  // v117ProSave returns false both for a pending cloud copy and for an error; its status line tells them apart.
  const state=d.getElementById('v117-pro-save-state')?.textContent||'';
  return open(ok!==false?'Scouting guardado ✓':failed||/ERROR/i.test(state)?'No se ha podido guardar. Revisa el estado de guardado.':'Scouting guardado en este dispositivo · nube pendiente');
 }
 return {open,saveAndOpen,render,dialog,isOpen:()=>dialog.open};
}
