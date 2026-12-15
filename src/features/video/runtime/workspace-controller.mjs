/* Video Studio controller. Receives its host and ports explicitly; no new media or storage owners. */
export function createVideoWorkspaceController({root,studio,menu,clipsHead,statsDrawer,state,$,ctx,feedback,validScreen,captureDiagnostics,recordDiagnostics,cameraView,attachStats,drawTimeline,update}){
 let navigationRevision=0;
 function setScreen(next){
  if(!validScreen(next))return false;
  const revision=++navigationRevision;
  state.screen=next;studio.dataset.vc183Screen=next;studio.dataset.vc183Training=String(ctx()==='entrenamiento');
  // The existing player, Live/Delay capture and recorder remain mounted.
  // Do not switch the legacy mode when the shared camera or REC is active:
  // that may change a source while the coach is still recording.
  const capture=captureDiagnostics(),recording=recordDiagnostics();
  const capturing=state.busy||!!capture.running||!!capture.starting||!!recording.active||!!recording.stopping;
  if(!capturing){
   if(next==='camara')root.VC_VIDEO_STUDIO_1810.setTab?.(studio.dataset.vc183View==='delay'?'delay':'directo');
   else if(next==='revision'||next==='biblioteca')root.VC_VIDEO_STUDIO_1810.setTab?.('revision');
   else if(ctx()!=='entrenamiento')root.VC_VIDEO_STUDIO_1810.setTab?.('clips');
  }
  for(const b of menu.querySelectorAll('[data-vc183-screen]')){
   const selected=b.dataset.vc183Screen===next;
   if(selected){b.setAttribute('aria-current','page');b.setAttribute('aria-pressed','true')}
   else{b.removeAttribute('aria-current');b.setAttribute('aria-pressed','false')}
  }
  const desc={
   camara:['LIVE Y DELAY CONECTADOS','Cámara + Delay','La misma captura alimenta la vista en directo, el búfer de Delay y la grabación local.'],
   revision:['REVISIÓN TÁCTICA','Revisión de vídeo','Abre una grabación y consulta las jugadas o los ejercicios asociados a su tiempo.'],
   clips:['CLIPS STUDIO','Edición y comparación','Guarda referencias IN/OUT y crea listas de jugadas sin tocar el vídeo original.'],
   biblioteca:['VIDEOTECA','Grabaciones locales','Recupera vídeos de partidos y entrenamientos en este dispositivo.']
  }[next];
  $('vc183-kicker').textContent=desc[0];$('vc183-heading').textContent=desc[1];$('vc183-description').textContent=desc[2];
  const ch=clipsHead.querySelector('h3');if(ch)ch.textContent=ctx()==='entrenamiento'?'Clips de entrenamiento · A/B':'Clips Studio · Partido';
  if(next==='revision'){attachStats();drawTimeline();}
  if(next==='biblioteca'){
   const info=$('vc17100-library-info');if(info)info.textContent='Consultando las grabaciones del dispositivo…';
   Promise.resolve().then(()=>root.VC17_VIDEO_UNIFIED?.openLibrary?.()).then(ok=>{
    if(ok===false&&state.screen==='biblioteca'&&revision===navigationRevision)feedback('No se ha podido leer la biblioteca local. Puedes abrir un archivo desde Revisión.',true);
   }).catch(err=>{if(state.screen==='biblioteca'&&revision===navigationRevision)feedback('No se pudo consultar la videoteca: '+String(err?.message||err),true);});
  }
  update();return true;
 }
 function extraAction(kind){
  if(kind==='stats'){
   setScreen('revision');attachStats();statsDrawer.open=true;
   statsDrawer.scrollIntoView?.({block:'start',behavior:'smooth'});return true;
  }
  if(kind==='return'){if(!captureDiagnostics().running){feedback('Inicia la cámara compartida para utilizar Delay.',true);return false}root.liveDelayReturn?.();return cameraView('delay')}
  if(kind==='configure'){if(typeof root.v117ReviewConfigureLive==='function')return root.v117ReviewConfigureLive();feedback('La configuración original no está disponible.',true);return false}
  if(kind==='recordings')return setScreen('biblioteca');
  if(kind==='refresh-library'){void root.VC17_VIDEO_UNIFIED?.openLibrary?.();return true}
  if(kind==='open-library-file'){setScreen('revision');return extraAction('file')}
  if(kind==='go-clips')return setScreen('clips');
  if(kind==='file'){const input=$('v780-file');if(!input){feedback('No está disponible el selector de vídeo.',true);return false}input.click();return true}
  if(kind==='youtube'){if(ctx()==='entrenamiento'){feedback('En entrenamientos utiliza un archivo local o una grabación propia.',true);return false}if(typeof root.v782OpenYouTubeDialog==='function'){root.v782OpenYouTubeDialog();return true}feedback('No está disponible YouTube en esta vista.',true);return false}
  if(kind==='filters'){const panel=$('vc181-filters');if(panel){panel.open=true;panel.scrollIntoView?.({block:'nearest'});return true}return false}
  if(kind==='sync'){const btn=$('vc1611-open');if(btn){btn.click();return true}const panel=$('vc181-filters');if(panel){panel.open=true;return true}return false}
  if(kind==='back-review')return setScreen('revision');
  if(kind==='export'){const el=$('vc-clip33-csv');if(el&&ctx()!=='entrenamiento'){el.click();return true}feedback('Para entrenamientos usa «Exportar JSON» en el editor de clips.',true);return false}
  return false;
 }
 return {setScreen,extraAction};
}

// Read-only projection of the native match selector. No copied match store,
// no media probing, and no work until the user opens the list.
export function videoMatchRows(matches, options, teamName){
 const counts=new Map(),byId=new Map();
 for(const m of Array.isArray(matches)?matches:[]){const id=String(m?.id??'');counts.set(id,(counts.get(id)||0)+1);byId.set(id,m)}
 return Array.from(options||[]).flatMap(option=>{
  const id=String(option.value??'');if(!id||counts.get(id)!==1)return [];
  const m=byId.get(id),v=m.video||{},d=m.dvImport||{};
  const own=String(d.ownTeam||teamName||'Equipo'),rival=String(m.opponent||'Rival');
  const finished=(Array.isArray(m.sets)?m.sets:[]).filter(s=>s?.finished&&['ours','opponent'].includes(s.winner));
  const a=finished.filter(s=>s.winner==='ours').length,b=finished.length-a;
  const offset=v.syncOffset,aligned=(typeof offset==='number'||typeof offset==='string'&&offset.trim()!=='')&&Number.isFinite(Number(offset));
  return [{id,date:String(m.date||''),own,rival,sets:finished.length?`${a} – ${b}`:'—',competition:String(m.competition||''),phase:String(m.phase||''),source:String(v.source||v.sourceKey||v.youtubeId||''),aligned}];
 });
}
export function createVideoMatchExplorer({root,slot,$,canSelect,teamScope}){
 const doc=root.document,make=(tag,copy='')=>{const el=doc.createElement(tag);el.textContent=copy;return el};
 const trigger=make('button','Partidos…');trigger.type='button';trigger.id='vc183-match-explorer';trigger.setAttribute('aria-haspopup','dialog');slot.append(trigger);
 const dialog=make('dialog');dialog.id='vc183-match-browser';dialog.setAttribute('aria-labelledby','vc183-match-browser-title');
 const title=make('h2','Abrir partido');title.id='vc183-match-browser-title';
 const catalogue=make('div');catalogue.className='vc183-match-catalogue';const filters=make('div');filters.className='vc183-match-filters';
 const field=(label)=>{const l=make('label',label),s=make('select');l.append(s);filters.append(l);return s};
 const competition=field('Competición / fase'),rival=field('Rival');
 const status=make('p');status.setAttribute('role','status');
 const wrap=make('div');wrap.className='vc183-match-table-wrap';const table=make('table'),head=make('thead'),tr=make('tr'),body=make('tbody');
 for(const label of ['Fecha','Equipo','Sets','Rival','Competición / fase','Vídeo registrado']){const th=make('th',label);th.scope='col';tr.append(th)}head.append(tr);table.append(head,body);wrap.append(table);
 const close=make('button','Cerrar');close.type='button';close.className='vc183-match-close';const list=make('div');list.className='vc183-match-results';list.append(status,wrap);catalogue.append(filters,list);dialog.append(title,catalogue,close);doc.body.append(dialog);
 let scope=null,rows=[];
 const native=()=>$('v780-match');
 const getRows=()=>{const bridge=root.VC_SCOUT_VIDEO_BRIDGE;return videoMatchRows(bridge?.getMatches?.(),native()?.options,bridge?.teamName?.())};
 const group=r=>[r.competition,r.phase].filter(Boolean).join(' · ');
 function fill(select,values){const all=make('option','Todos');all.value='';select.replaceChildren(all);for(const v of [...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b))){const o=make('option',v);o.value=v;select.append(o)}}
 function draw(){
  const visible=rows.filter(r=>(!competition.value||group(r)===competition.value)&&(!rival.value||r.rival===rival.value));body.replaceChildren();
  status.textContent=`${visible.length} de ${rows.length} partidos · referencia registrada no garantiza disponibilidad del archivo`;
  for(const r of visible){const line=make('tr');if(native()?.value===r.id)line.dataset.selected='true';const cell=make('td'),button=make('button',r.date||'Sin fecha');button.type='button';button.dataset.matchId=r.id;button.setAttribute('aria-label',`Abrir ${r.own} – ${r.rival}, ${r.date||'sin fecha'}`);cell.append(button);line.append(cell);for(const v of [r.own,r.sets,r.rival,group(r)||'—',r.source?`${r.source}${r.aligned?' · Alineado':''}`:'Sin referencia'])line.append(make('td',v));body.append(line)}
 }
 function release(){rows=[];scope=null;body.replaceChildren()}
 trigger.addEventListener('click',()=>{if(dialog.open||!canSelect())return;try{scope=teamScope();rows=getRows();fill(competition,rows.map(group));fill(rival,rows.map(r=>r.rival));draw();dialog.showModal()}catch(_){release()}});
 competition.addEventListener('change',draw);rival.addEventListener('change',draw);
 body.addEventListener('click',e=>{const id=e.target.closest?.('[data-match-id]')?.dataset.matchId,select=native();if(!id||!select||!dialog.open)return;
  if(!canSelect()||scope!==teamScope()||!getRows().some(r=>r.id===id)){status.textContent='La selección ha cambiado o hay una captura activa. Cierra y vuelve a abrir la lista.';return}
  if(select.value!==id){select.value=id;select.dispatchEvent(new root.Event('change',{bubbles:true}))}dialog.close();release();
 });
 close.addEventListener('click',()=>{dialog.close();release()});dialog.addEventListener('close',()=>{if(!dialog.open)release()});dialog.addEventListener('keydown',e=>e.stopPropagation());
 return {trigger,refresh(enabled){trigger.hidden=!enabled;trigger.disabled=enabled&&!canSelect();if(!enabled&&dialog.open){dialog.close();release()}}};
}
