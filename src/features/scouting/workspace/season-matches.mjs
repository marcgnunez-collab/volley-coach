/** V21.26.1 · My Season: list of started and finished scoutings of the active team.
 * Read-only over the native match list. Opening a match uses the engine's own
 * activateMatch writer (VC_SCOUT_VIDEO_BRIDGE), New Match through window.scoutOpenNewMatch and
 * saving through window.v117ProSave. No new store or writer is introduced. */
const arr=v=>Array.isArray(v)?v:[];
function setsWon(m){let us=0,op=0;for(const s of arr(m?.sets)){if(!s?.finished)continue;const a=Number(s.scoreUs)||0,b=Number(s.scoreOpponent)||0;if(a>b)us++;else if(b>a)op++;}return {us,op};}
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
   historical:!!m.dvImport,order:String(m.updatedAt||m.createdAt||m.date||'')};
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
 const list=make('div','','vc-season-list');body.append(heading,headline,actionsRow,notice,list);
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
   open.setAttribute('aria-label',(r.active?'Volver al scouting ':r.finished?'Ver análisis de ':'Abrir scouting ')+r.opponent+' '+humanDate(r.date));if(r.finished)open.title='Partido acabado: se revisa en Análisis sin reabrirlo';cell.append(open);tr.append(cell);tb.append(tr);
  }
  t.append(thead,tb);section.append(t);return section;
 }
 function render(message=''){
  const b=bridge();let matches=[],activeId=null,team='';
  try{matches=b?.getMatches?.()||[];activeId=b?.getActive?.()?.id??null;team=b?.teamName?.()||'';}catch{}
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
