/* Volley Coach V20.2.3 · Professional Scouting Workspace
 * Presentation and navigation adapter ONLY. Reuses original video/code/court,
 * scoring, match and synchronization systems. No match writes or cloned controls.
 */
(function(root,factory){
 'use strict';
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root){
  if(root.VC_PRO_SCOUTING_WORKSPACE_2023)return;
  root.VC_PRO_SCOUTING_WORKSPACE_2023=api;
  if(root.document?.readyState==='loading')root.document.addEventListener('DOMContentLoaded',api.boot,{once:true});
  else api.boot();
 }
})(typeof window!=='undefined'?window:null,function(root){
 'use strict';
 const VERSION='21.2.24';
 // V21.2.15: one workspace, grouped by the five jobs performed during a match.
 const MENUS=[
  {name:'Partido',items:[['setup','Preparación del partido'],['control','Control profesional del partido'],['open','Abrir o reabrir scouting'],['new','Nuevo scouting'],['save','Guardar ahora'],['lineup','Alineación'],['changes','Sustituciones y líberos'],['rotation','Control de rotación'],['event','Añadir evento / tiempo muerto'],['newset','Nuevo set'],['finishset','Finalizar set'],['result','Resultado final'],['backup','Copia JSON'],['recovery','Recuperación de datos']]},
  {name:'Scouting',items:[['home','Scouting con vídeo'],['focus','Enfocar código rápido'],['direct','Código sin vídeo'],['visual','Codificación visual'],['court','Pista interactiva'],['list','Lista profesional de códigos'],['codes','Editor de códigos Pro'],['cheatsheet','Chuleta de códigos'],['macros','Macros Alt+1–8'],['keyboard','Teclado y mandos DV'],['profiles','Perfiles tácticos']]},
  {name:'Revisión',items:[['verify','Verificación de rallies (VER)'],['reviewmode','Revisión del partido'],['history','Historial de contactos'],['advanced','Editor avanzado de contactos'],['rallyedit','Editor de rallies'],['review','Revisión de vídeo'],['videosync','Sincronización profesional'],['note','Nota de vídeo']]},
  {name:'Estadísticas',items:[['statsmode','Datos del partido activo'],['intelligence','Inteligencia táctica (ventana)'],['analysis','Análisis completo']]},
  {name:'Paneles',items:[['desktop','Composiciones del escritorio'],['showvideo','Ventana de vídeo'],['showscore','Control del partido'],['showbar','Barra de scouting'],['fullscreen','Pantalla completa / flotantes'],['source','Cámara / archivo / Delay'],['delay','Configurar Delay'],['balanced','Vídeo y código equilibrados'],['bigvideo','Vídeo más grande'],['bigcode','Código más grande'],['closeall','Cerrar ventanas auxiliares']]}
 ];
 const STUDIO_MODES=Object.freeze({direct:'directo',visual:'visual',reviewmode:'revisar',statsmode:'analizar'});
 const ACTIONS=Object.fromEntries(MENUS.flatMap(m=>m.items));
 const ALLOWED_WINDOWS=['history','intelligence'];
 let mounted=false,initializedFor='',clock=null,activeMenu='',lastHistory='',winZ=15020;
 const windows=new Map(),historyKeys=new WeakMap();
 const doc=()=>root?.document;
 const byId=id=>doc()?.getElementById(id)||null;
 const text=v=>String(v??'').trim();
 const escapeHtml=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const visible=()=>!!byId('scout-match-mode')?.classList?.contains('active');
 const live=()=>!!byId('v800-live')&&!byId('v800-live').classList.contains('hidden');
 function match(){try{return root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null}catch(_){return null}}
 function markup(){
  return `<nav id="vc2023-menubar" class="vc2023-menubar" aria-label="Grupos de trabajo de Scouting Studio">
   <span class="vc2023-brand">VC <small>SCOUTING STUDIO</small></span>
   <div class="vc2023-menulist" role="menubar">${MENUS.map((m,i)=>`<div class="vc2023-menu"><button type="button" id="vc2023-menu-${i}" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-vc2023-menu="${i}">${m.name}<span aria-hidden="true">⌄</span></button><div class="vc2023-dropdown" role="menu" aria-labelledby="vc2023-menu-${i}" hidden>${m.items.map(([id,label])=>`<button type="button" role="menuitem" data-vc2023-action="${id}">${escapeHtml(label)}</button>`).join('')}</div></div>`).join('')}</div>
   <button type="button" class="vc2023-return" data-vc2023-action="home" title="Restaurar vídeo, código y pista">◩ Principal</button>
   <span class="vc2023-readonly">V${VERSION}</span></nav>
   <div id="vc2023-status" class="vc2023-status" role="status" aria-live="polite" hidden></div>
   <div id="vc2023-windows" aria-label="Ventanas auxiliares del scouting"></div>`;
 }
 function status(message){const el=byId('vc2023-status');if(!el)return;el.textContent=message;el.hidden=false;}
 function menu(index){const bar=byId('vc2023-menubar');if(!bar)return;
  const next=String(index)===activeMenu?'':String(index);
  activeMenu=next;
  bar.querySelectorAll('[data-vc2023-menu]').forEach(b=>{const selected=b.dataset.vc2023Menu===next;b.setAttribute('aria-expanded',String(selected));b.parentElement?.querySelector('.vc2023-dropdown')?.toggleAttribute('hidden',!selected)});
 }
 function closeMenu(){activeMenu='';byId('vc2023-menubar')?.querySelectorAll('[data-vc2023-menu]').forEach(b=>{b.setAttribute('aria-expanded','false');b.parentElement?.querySelector('.vc2023-dropdown')?.setAttribute('hidden','');});}
 function safeFunction(name,...args){const fn=root?.[name];if(typeof fn!=='function'){status(`Herramienta no disponible: ${name}.`);return false;}
  try{return fn(...args)!==false}catch(_){status(`No se pudo abrir esta herramienta. Comprueba que el scouting esté cargado.`);return false;}}
 function layout(choice){const api=root?.VC_MATCH_WORKSPACE_193196;
  if(typeof api?.setLayout!=='function'){status('El selector de distribución todavía no está disponible.');return false}
  const value={balanced:'balanced',bigvideo:'video',bigcode:'coding'}[choice];return !!api.setLayout(value);
 }
 function ensureHome(){if(!visible()||!live()||typeof root?.vc52SetMode!=='function')return false;
  if(byId('v800-shell')?.dataset?.vc52Mode!=='video'){
   try{if(root.vc52SetMode('video')===false)return false}catch(_){status('No se ha podido activar el modo Vídeo + código.');return false}
  }
  return true;
 }
 function focusCode(){if(!ensureHome())return false;const el=byId('v113-video-code');if(!el)return false;try{el.focus({preventScroll:true})}catch(_){el.focus()}return true}
 function court(){if(!ensureHome())return false;const node=byId('vc1613-board');if(!node)return false;
  try{node.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(_){};
  const button=node.querySelector('[data-zone]');if(button){try{button.focus({preventScroll:true})}catch(_){button.focus()}}return true;
 }
 function collectHistory(m,limit=80){const entries=[];
  if(!m)return entries;
  const sets=Array.isArray(m.sets)?m.sets:[];
  const pending=Array.isArray(m.liveRally?.actions)?m.liveRally.actions:[];
  // The current, unfinished rally has no point or fabricated score.
  for(let i=pending.length-1;i>=0&&entries.length<limit;i--){const a=pending[i];entries.push({set:'—',rally:'Actual',ordinal:i+1,editable:false,code:text(a?.code||a?.raw),skill:text(a?.skill),number:text(a?.number),winner:'Pendiente'});}
  for(let si=sets.length-1;si>=0&&entries.length<limit;si--){
   const set=sets[si],rallies=Array.isArray(set?.rallies)?set.rallies:[];
   for(let ri=rallies.length-1;ri>=0&&entries.length<limit;ri--){
    const r=rallies[ri],actions=Array.isArray(r?.actions)?r.actions:[];
    for(let i=actions.length-1;i>=0&&entries.length<limit;i--){const a=actions[i];entries.push({set:text(set?.number)||'—',rally:String(ri+1),ordinal:i+1,setIndex:si,rallyIndex:ri,actionIndex:i,editable:true,code:text(a?.code||a?.raw),skill:text(a?.skill),number:text(a?.number),winner:r?.winner==='ours'?'Propio':r?.winner==='opponent'?'Rival':'—'});}
   }
  }
  return entries;
 }
 // Only open an editor for the exact closed rally shown in the history. Indexes
 // alone are unsafe after undo, correction, replacement or a synced match switch.
 function historyFingerprint(m,si,ri,ai){
  if(!text(m?.id)||![si,ri,ai].every(n=>Number.isSafeInteger(n)&&n>=0))return null;
  const set=m.sets?.[si],r=set?.rallies?.[ri];
  if(!r?.actions?.[ai])return null;
  try{return JSON.stringify([text(m.id),set.number??null,si,ri,ai,r]);}catch(_){return null;}
 }
 function renderHistory(force=false){const body=byId('vc2023-history-body');if(!body||!windows.has('history'))return false;
  const m=match();const rows=collectHistory(m),keys=rows.map(r=>r.editable?historyFingerprint(m,r.setIndex,r.rallyIndex,r.actionIndex):null),signature=JSON.stringify([text(m?.id),rows,keys]);if(!force&&lastHistory===signature)return true;lastHistory=signature;
  body.replaceChildren();const summary=doc().createElement('p');summary.className='vc2023-window-note';summary.textContent=`${rows.length} últimos contactos (máximo 80). Consulta y modifica los códigos con el editor original.`;body.appendChild(summary);
  if(!rows.length){const empty=doc().createElement('p');empty.textContent='No hay contactos registrados en este scouting.';body.appendChild(empty);return true;}
  const wrap=doc().createElement('div');wrap.className='vc2023-table-wrap';const table=doc().createElement('table');
  const head=doc().createElement('thead');const header=doc().createElement('tr');for(const title of ['Set','Rally','Nº','Código','Jugador','Resultado','Editar']){const cell=doc().createElement('th');cell.textContent=title;header.appendChild(cell);}head.appendChild(header);table.appendChild(head);
  const tbody=doc().createElement('tbody');for(const [i,r] of rows.entries()){const tr=doc().createElement('tr');for(const value of [r.set,r.rally,r.ordinal,r.code||r.skill||'—',r.number||'—',r.winner]){const td=doc().createElement('td');td.textContent=String(value);tr.appendChild(td);}const edit=doc().createElement('td');if(r.editable&&keys[i]){const button=doc().createElement('button');button.type='button';button.textContent='Editar';button.setAttribute('aria-label',`Editar set ${r.set}, rally ${r.rally}, contacto ${r.ordinal}`);button.dataset.vc2023Edit=`${r.setIndex}:${r.rallyIndex}:${r.actionIndex}`;historyKeys.set(button,keys[i]);edit.appendChild(button);}else edit.textContent=r.editable?'No verificable':'En curso';tr.appendChild(edit);tbody.appendChild(tr)}table.appendChild(tbody);wrap.appendChild(table);body.appendChild(wrap);return true;
 }
 function makeWindow(type){if(!ALLOWED_WINDOWS.includes(type)||!doc())return null;
  let node=byId(`vc2023-window-${type}`);if(node)return node;
  node=doc().createElement('section');node.id=`vc2023-window-${type}`;node.className='vc2023-window';node.dataset.type=type;node.setAttribute('role','dialog');node.setAttribute('aria-modal','false');node.setAttribute('aria-label',type==='history'?'Historial de contactos':'Inteligencia táctica');
  const heading=doc().createElement('header');heading.className='vc2023-window-head';heading.innerHTML=`<strong>${type==='history'?'Historial de contactos':'Inteligencia táctica'}</strong><div><button type="button" data-vc2023-minimize="${type}" title="Minimizar">−</button><button type="button" data-vc2023-close="${type}" title="Cerrar">×</button></div>`;
  const body=doc().createElement('div');body.className='vc2023-window-body';
  if(type==='history'){
   body.id='vc2023-history-body';
   const toolbar=doc().createElement('div');toolbar.className='vc2023-window-tools';toolbar.innerHTML='<button type="button" data-vc2023-action="rallyedit">Editar rallies en herramienta original</button><button type="button" data-vc2023-action="advanced">Editor avanzado del último rally</button><button type="button" data-vc2023-action="codes">Códigos Pro</button>';
   node.append(heading,toolbar,body);
  } else {body.id='vc2023-intelligence-body';node.append(heading,body);}
  byId('vc2023-windows')?.append(node);
  // Drag only via the dedicated header. No reparenting of live players or inputs.
  heading.addEventListener('pointerdown',event=>{
   if(event.button!==0||event.target.closest('button')||root?.innerWidth<850)return;
   const box=node.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top;
   const move=e=>{node.style.left=Math.max(8,Math.min(root.innerWidth-node.offsetWidth-8,e.clientX-x))+'px';node.style.top=Math.max(8,Math.min(root.innerHeight-55,e.clientY-y))+'px';node.style.right='auto'};
   const stop=()=>{root.removeEventListener('pointermove',move);root.removeEventListener('pointerup',stop)};
   root.addEventListener('pointermove',move);root.addEventListener('pointerup',stop,{once:true});
  });
  return node;
 }
 function openWindow(type){if(!visible()||!ALLOWED_WINDOWS.includes(type))return false;
  const windowNode=makeWindow(type);if(!windowNode)return false;windowNode.hidden=false;windowNode.classList.remove('vc2023-minimized');windowNode.style.zIndex=String(++winZ);windows.set(type,windowNode);
  if(type==='history')renderHistory(true);
  else{
   const original=byId('vc2022-intelligence'),holder=byId('vc2023-intelligence-body');
   if(original&&holder&&original.parentElement!==holder)holder.appendChild(original);
   try{root?.VC_MATCH_INTELLIGENCE_2022?.render?.()}catch(_){}
  }
  return true;
 }
 function closeWindow(type){const node=byId(`vc2023-window-${type}`);if(!node)return false;node.hidden=true;windows.delete(type);return true;}
 function closeAll(){for(const type of ALLOWED_WINDOWS)closeWindow(type);return true;}
 function openAdvanced(si,ri,ai){
  const m=match(),editor=root?.VC_SCOUTING_EDITOR_19315;
  if(!m||!editor?.openNative){status('Editor avanzado no disponible o sin scouting activo.');return false;}
  const result=editor.openNative(root,m,si,ri,ai);
  if(!result?.ok){status(result?.error||'No se pudo abrir el contacto.');return false;}
  return true;
 }
 function openLatestAdvanced(){
  const m=match(),sets=Array.isArray(m?.sets)?m.sets:[];
  for(let si=sets.length-1;si>=0;si--){const rallies=Array.isArray(sets[si]?.rallies)?sets[si].rallies:[];
   for(let ri=rallies.length-1;ri>=0;ri--){const actions=Array.isArray(rallies[ri]?.actions)?rallies[ri].actions:[];
    if(actions.length)return openAdvanced(si,ri,actions.length-1);
   }
  }
  status('No hay contactos en rallies finalizados. Registra primero un rally o edita el borrador con el código rápido.');return false;
 }
 // VC216: read-only match preparation. Never starts a clock, awards a point,
 // rewrites an alignment or treats a planned tactical route as an observation.
 const SETUP_POS=['p4','p3','p2','p5','p6','p1'];
 function setupSnapshot(m,players=[],catalogs={},video=''){
  const roster=Array.isArray(players)?players:[], own=m?.baseLineup?.ours||m?.lineup?.ours||{}, rival=m?.baseLineup?.opponent||m?.lineup?.opponent||{};
  const ownRows=SETUP_POS.map(pos=>{const id=text(own[pos]),p=id?roster.find(x=>text(x?.id)===id):null;return {pos,id,number:text(p?.number),name:text(p?.name),role:text(m?.lineupRoles?.ours?.[pos]),known:!!p};});
  const rivalRows=SETUP_POS.map(pos=>{const label=text(rival[pos]),num=label.match(/^#?\s*(\d{1,2})(?:\D|$)/)?.[1]||'';return {pos,id:label,number:num,name:label,role:text(m?.lineupRoles?.opponent?.[pos])};});
  const numberOk=n=>/^\d{1,2}$/.test(n)&&Number(n)>0;
  const unique=arr=>new Set(arr).size===arr.length;
  const ownReady=ownRows.every(r=>r.id&&r.known)&&unique(ownRows.map(r=>r.id));
  const ownNumbers=ownReady&&ownRows.every(r=>numberOk(r.number))&&unique(ownRows.map(r=>Number(r.number)));
  const rivalReady=rivalRows.every(r=>numberOk(r.number))&&unique(rivalRows.map(r=>Number(r.number)));
  const rotationOk=n=>Number.isInteger(Number(n))&&Number(n)>=1&&Number(n)<=6;
  const rotations=rotationOk(m?.rotationNo)&&rotationOk(m?.opponentRotationNo);
  const setter=r=>/^(colocador(?:a)?|setter)$/i.test(r.role);
  const libero=m?.libero||{},libIds=[libero.playerId,libero.secondPlayerId].map(text).filter(Boolean);
  const liberoLabel=libIds.map(id=>{const p=roster.find(x=>text(x?.id)===id);return p?('#'+text(p.number)+' '+text(p.name)).trim():'Jugador no identificado';}).join(' / ');
  const openActions=Array.isArray(m?.liveRally?.actions)?m.liveRally.actions.length:0;
  const hasRallies=(Array.isArray(m?.sets)&&m.sets.some(s=>Array.isArray(s?.rallies)&&s.rallies.length>0))||openActions>0;
  const checks=[
   {label:'Alineación propia',ok:ownReady,detail:ownReady?'Seis jugadores rotacionales identificados':'Completa seis jugadores distintos de la plantilla.'},
   {label:'Dorsales propios',ok:ownNumbers,detail:ownNumbers?'Seis dorsales únicos':'Revisa dorsales ausentes, repetidos o fuera de 1–99.'},
   {label:'Alineación rival',ok:rivalReady,detail:rivalReady?'Seis dorsales distintos':'Completa los dorsales rivales si están disponibles.'},
   {label:'Rotaciones',ok:rotations,detail:rotations?`R${m.rotationNo} · Rival R${m.opponentRotationNo}`:'Revisa las rotaciones iniciales.'},
   {label:'Colocadores propios',ok:ownRows.some(r=>r.known&&setter(r)),detail:ownRows.filter(r=>r.known&&setter(r)).map(r=>r.pos.toUpperCase()).join(', ')||'Sin rol de colocador en la alineación.'},
   {label:'Colocadores rivales (declarados)',ok:rivalRows.some(r=>r.number&&setter(r)),detail:(rivalRows.filter(r=>r.number&&setter(r)).map(r=>r.pos.toUpperCase()).join(', ')||'Sin rol declarado')+' · verificar en plantilla rival.'},
   {label:'Líberos propios',ok:libIds.length>0&&unique(libIds)&&libIds.every(id=>roster.some(p=>text(p?.id)===id)&&!ownRows.some(r=>r.id===id)),detail:liberoLabel||'Sin líbero configurado (opcional).'},
   ...[['ours','Propio'],['opponent','Rival']].flatMap(([side,label])=>[['attacks','Combinaciones'],['calls','Llamadas K']].map(([key,title])=>{const result=catalogs[side]?.[key],count=Array.isArray(result?.rows)?result.rows.length:0;return {label:title+' · '+label,ok:!result?.error&&count>0,detail:result?.error||(!result?'Catálogo no disponible':count+' definiciones locales')};})),
   {label:'Fuente de vídeo',ok:false,detail:video?video+' · comprobar imagen y sincronía':'Sin confirmar · opcional si scoutas sin vídeo.'}
  ];
  return {id:text(m?.id),opponent:text(m?.opponent),date:text(m?.date),competition:text(m?.competition),serving:m?.servingTeam==='ours'?'Propio':m?.servingTeam==='opponent'?'Rival':'Sin confirmar',ownRows,rivalRows,checks,openActions,hasRallies,finished:m?.status==='finished',ready:!!m?.id&&ownReady&&rotations&&m?.status!=='finished'};
 }
 function setupCourt(rows,side){return `<section class="vc216-court-card"><h3>${side==='ours'?'Nuestro equipo':'Equipo rival'}</h3><div class="vc216-net">RED</div><div class="vc216-court">${rows.map(r=>`<div><small>${r.pos.toUpperCase()}</small><b>${escapeHtml(r.number?'#'+r.number:'—')}</b><span>${escapeHtml(r.name||'Sin asignar')}</span><small>${escapeHtml(r.role||'Rol sin confirmar')}</small></div>`).join('')}</div></section>`;}
 function setupMarkup(s){const button=(id,label,disabled=false)=>`<button type="button" data-vc216-action="${id}"${disabled?' disabled':''}>${label}</button>`;
  if(!s.id)return `<header><h2>Preparación del partido</h2>${button('close','Cerrar')}</header><p>Crea o abre un scouting para configurar el encuentro.</p><div class="vc216-actions">${button('new','Nuevo scouting')}${button('open','Abrir scouting')}</div>`;
  return `<header><div><small>MATCH SETUP PROFESSIONAL</small><h2>${escapeHtml(s.opponent||'Partido activo')}</h2><p>${escapeHtml([s.date,s.competition,'Saque: '+s.serving].filter(Boolean).join(' · '))}</p></div>${button('close','Cerrar')}</header>
  ${s.hasRallies?'<p class="vc216-warning">Partido iniciado. Los cambios se realizan mediante los editores originales; no se reinicia el marcador ni la alineación.</p>':''}
  <div class="vc216-courts">${setupCourt(s.ownRows,'ours')}${setupCourt(s.rivalRows,'opponent')}</div>
  <div class="vc216-actions">${button('lineup','Alineaciones y líberos',s.finished)}${button('rival','Plantilla rival')}${button('rotation','Rotaciones',s.finished)}</div>
  <h3>Preparación táctica y técnica</h3><div class="vc216-checks">${s.checks.map(c=>`<div><b class="${c.ok?'vc216-ok':'vc216-pending'}">${c.ok?'✓':'·'} ${escapeHtml(c.label)}</b><small>${escapeHtml(c.detail)}</small></div>`).join('')}</div>
  <div class="vc216-actions">${button('attacks','Combinaciones DV',s.finished)}${button('calls','Setter Call Manager',s.finished)}${button('profiles','Perfiles tácticos')}${button('source','Fuente de vídeo',s.finished)}${button('delay','Configurar Delay',s.finished)}${button('save','Guardar ahora')}${button('backup','Copia JSON')}${button('refresh','Actualizar comprobaciones')}</div>
  <p>La lista es orientativa. Los catálogos se guardan en este dispositivo; la fuente seleccionada no confirma que la cámara funcione ni que exista copia en la nube.</p>
  <footer>${button('direct','Scouting sin vídeo',!s.ready)}${button('start',s.hasRallies?'Volver al scouting':'Ir a Scouting Studio',!s.ready)}</footer>`;
 }
 function currentSetup(){const m=match(),bridge=root?.VC_SCOUT_VIDEO_BRIDGE,speed=root?.VC_SCOUT_SPEED_2021;let players=[];try{players=bridge?.getPlayers?.()||[]}catch(_){}const catalogs={};for(const side of ['ours','opponent']){catalogs[side]={};if(m)for(const [key,fn] of [['attacks','readCatalog'],['calls','readCalls']])try{catalogs[side][key]=speed?.[fn]?.(m,side)}catch(_){catalogs[side][key]={error:'No se pudo leer el catálogo.'}}}
  return setupSnapshot(m,players,catalogs,text(byId('v116-source-label')?.textContent));}
 let setupMatchId='';
 function openSetup(){if(!visible()||!doc()?.body)return false;let d=byId('vc216-setup');if(!d){d=doc().createElement('dialog');d.id='vc216-setup';d.setAttribute('aria-label','Preparación del partido');doc().body.appendChild(d);d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();d.close();}});d.addEventListener('click',e=>{const action=e.target.closest?.('[data-vc216-action]')?.dataset.vc216Action;if(action)setupAction(action);});}
  const s=currentSetup();setupMatchId=s.id;d.innerHTML=setupMarkup(s);if(!d.open)d.showModal();return true;}
 function setupAction(action){const d=byId('vc216-setup');if(!d?.open)return false;if(action==='close'){d.close();return true;}if(action==='refresh')return openSetup();
  const s=currentSetup();if(s.id!==setupMatchId){openSetup();return false;}if(['start','direct'].includes(action)&&!s.ready)return false;
  if(!['new','open','start','direct','lineup','rival','rotation','attacks','calls','profiles','source','delay','save','backup'].includes(action))return false;
  if(!s.id&&!['new','open'].includes(action))return false;if(s.finished&&['lineup','rotation','attacks','calls','source','delay'].includes(action))return false;
  d.close();if(action==='start')return focusCode();if(action==='direct')return runAction('direct');if(action==='rival')return safeFunction('scoutV6100OpenRivalProfile');
  if(action==='attacks'||action==='calls'){if(!ensureHome())return false;const command=action==='attacks'?'catalog-open':'call-open',control=byId('vc2021-dock')?.querySelector(`[data-vc2021-command="${command}"]`);if(!control||control.disabled){status('Editor táctico no disponible todavía.');return false;}control.click();return true;}
  return runAction(action);
 }
 function mountSetupEntry(){for(const [id,bar] of [['vc216-entry',byId('v800-shell')?.querySelector('.v800-top-actions')],['vc216-empty-entry',byId('v800-empty')?.querySelector('div')]]){if(!bar||byId(id))continue;const b=doc().createElement('button');b.id=id;b.type='button';b.className='ghost';b.dataset.vc2023Action='setup';b.textContent='Preparar partido';bar.prepend(b);}}
 // VC218: live match projection, not a second alignment or scoring writer.
 function controlSnapshot(m,players=[]){
  const arr=x=>Array.isArray(x)?x:[],roster=arr(players),lib=m?.libero||{};
  const set=arr(m?.sets).find(s=>text(s?.number)===text(m?.currentSet));
  const rows=side=>SETUP_POS.map(pos=>{
   const base=text(m?.baseLineup?.[side]?.[pos]),actual=text(m?.lineup?.[side]?.[pos]);
   const id=actual||base,p=side==='ours'&&id?roster.find(x=>text(x?.id)===id):null;
   const isLib=side==='ours'&&!!id&&[lib.playerId,lib.secondPlayerId,lib.activePlayerId].map(text).includes(id);
   return {pos,base,id,number:side==='ours'?text(p?.number):id.match(/^#?\s*(\d{1,2})(?:\D|$)/)?.[1]||'',name:side==='ours'?text(p?.name):id,
    role:isLib?'Líbero':side==='ours'&&id===base?text(m?.lineupRoles?.ours?.[pos]):'',isLib,observed:!!actual};
  });
  const ours=rows('ours'),opponent=rows('opponent'),occupied=new Set(ours.flatMap(r=>[r.base,r.id]).filter(Boolean)),libIds=new Set([lib.playerId,lib.secondPlayerId,lib.activePlayerId].map(text).filter(Boolean));
  const bench=roster.filter(p=>text(p?.id)&&!occupied.has(text(p.id))).map(p=>({id:text(p.id),number:text(p.number),name:text(p.name),libero:libIds.has(text(p.id))||/l[ií]bero|\blib\b/i.test([p.role,p.position,...arr(p.positions)].join(" "))}));
  const events=arr(m?.events).filter(e=>text(e?.setNumber)===text(set?.number)&&['substitution','libero','libero_auto'].includes(e?.type));
  const counts=Object.fromEntries(['ours','opponent'].map(side=>[side,events.filter(e=>e.team===side&&e.type==='substitution').length]));
  const pending=arr(m?.liveRally?.actions).length;
  const warnings=[];
  for(const [side,list] of [['Propio',ours],['Rival',opponent]]){
   const nums=list.map(r=>r.number).filter(Boolean).map(Number);
   if(nums.length!==6||nums.some(n=>!Number.isInteger(n)||n<1||n>99)||new Set(nums).size!==6)warnings.push(side+': revisa los seis dorsales efectivos.');
   if(list.some(r=>!r.observed))warnings.push(side+': alguna posición no tiene alineación efectiva confirmada.');
  }
  if(lib.activePosition&&!ours.some(r=>r.pos===lib.activePosition&&r.isLib))warnings.push('Revisa la posición registrada del líbero activo.');
  if(pending)warnings.push('Rally en curso: cierra el rally antes de registrar un cambio desde este panel.');
  const closed=m?.status==='finished'||!!set?.finished||!!m?.dvImport;
  const rotation=n=>/^[1-6]$/.test(text(n))?text(n):'—';
  return {id:text(m?.id),set:text(set?.number),score:set?`${set.scoreUs??'—'} – ${set.scoreOpponent??'—'}`:'—',ours,opponent,bench,counts,pending,closed,rotation:rotation(m?.rotationNo),opponentRotation:rotation(m?.opponentRotationNo),serving:m?.servingTeam==='ours'?'Propio':m?.servingTeam==='opponent'?'Rival':'Sin confirmar',liberoPosition:text(lib.activePosition),autoLibero:lib.auto===true,events:events.slice(-12).reverse().map(e=>({team:e.team==='ours'?'Propio':e.team==='opponent'?'Rival':'—',type:e.type==='substitution'?'Cambio':e.type==='libero_auto'?'Líbero auto':'Líbero',pos:text(e.position).toUpperCase(),out:text(e.outLabel),in:text(e.inLabel),score:`${e.scoreUs??'—'}–${e.scoreOpponent??'—'}`})),warnings,canChange:!!m?.id&&!!set&&!closed&&!pending};
 }
 function controlMarkup(s){const esc=escapeHtml,button=(action,label,enabled=true)=>`<button type="button" data-vc218-action="${action}"${enabled?'':' disabled'}>${label}</button>`;
  if(!s.id)return `<header><h2>Control profesional del partido</h2>${button('close','Cerrar')}</header><p>Abre un scouting para consultar la alineación.</p>`;
  const court=(rows,side,rotation,count)=>`<section class="vc218-team"><h3>${side==='ours'?'Nuestro equipo':'Equipo rival'} · R${esc(rotation)}</h3><p>${count} sustituciones registradas en este set</p><div class="vc218-net">RED</div><div class="vc218-court">${rows.map(r=>`<button type="button" data-vc218-action="${side}:${r.pos}"${s.canChange&&r.id&&r.number&&r.id===r.base&&r.observed&&!r.isLib?'':' disabled'}${r.isLib?' class="vc218-libero"':''}><small>${esc(r.pos.toUpperCase())}</small><b>${esc(r.number?'#'+r.number:'—')}</b><span>${esc(r.name||'Sin confirmar')}</span><small>${esc(r.role||(!r.observed?'Base sin confirmar':'Rol sin confirmar'))}</small></button>`).join('')}</div></section>`;
  return `<header><div><h2>Control profesional del partido</h2><p>Set ${esc(s.set||'—')} · ${esc(s.score)} · Saque: ${esc(s.serving)}${s.closed?' · Set/partido cerrado':''}</p></div>${button('close','Cerrar')}</header>
  <div class="vc218-courts">${court(s.ours,'ours',s.rotation,s.counts.ours)}${court(s.opponent,'opponent',s.opponentRotation,s.counts.opponent)}</div>
  <p>Selecciona una posición para abrir el cambio en el editor original. La alineación efectiva puede diferir de la base por el líbero.</p>
  <div class="vc218-actions">${button('libero','Gestionar líbero',s.canChange)}${button('rotation','Control de rotación',s.canChange)}${button('lineup','Alineación',s.canChange)}${button('refresh','Actualizar')}</div>
  <p>Líbero: ${esc(s.liberoPosition.toUpperCase()||'Sin posición activa')} · Automático: ${s.autoLibero?'Sí':'No'}</p>
  <h3>Banquillo propio / disponibles en plantilla</h3><div class="vc218-bench">${s.bench.map(p=>`<span>${esc(p.number?'#'+p.number:'—')} ${esc(p.name)}${p.libero?' · Líbero':''}</span>`).join('')||'<span>Sin jugadores adicionales identificados.</span>'}</div>
  ${s.warnings.map(w=>`<p class="vc218-warning">${esc(w)}</p>`).join('')}
  <h3>Últimos cambios del set</h3><div class="vc218-log">${s.events.map(e=>`<div><small>${esc(e.score)} · ${esc(e.team)} · ${esc(e.pos)}</small><b>${esc(e.type)} · ${esc(e.out||'—')} → ${esc(e.in||'—')}</b></div>`).join('')||'<p>No hay cambios registrados en este set.</p>'}</div><footer>${button('close','Volver al scouting')}</footer>`;
 }
 function currentControl(){let players=[];try{players=root?.VC_SCOUT_VIDEO_BRIDGE?.getPlayers?.()||[]}catch(_){}return controlSnapshot(match(),players);}
 let controlShown=null;
 function openControl(){if(!visible()||!doc()?.body)return false;let d=byId('vc218-control');if(!d){d=doc().createElement('dialog');d.id='vc218-control';d.setAttribute('aria-label','Control profesional del partido');doc().body.appendChild(d);d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();d.close();}});d.addEventListener('click',e=>{const action=e.target.closest?.('[data-vc218-action]')?.dataset.vc218Action;if(action)controlAction(action);});}controlShown=currentControl();d.innerHTML=controlMarkup(controlShown);if(!d.open)d.showModal();return true;}
 function canOpenChange(before,now,side,pos){if(!before||!now.canChange||before.id!==now.id||before.set!==now.set||before.score!==now.score||before.rotation!==now.rotation||before.opponentRotation!==now.opponentRotation||before.serving!==now.serving)return false;const a=before[side]?.find(r=>r.pos===pos),b=now[side]?.find(r=>r.pos===pos);return !!a?.id&&a.id===b?.id&&a.base===b.base&&b.id===b.base&&!!b.number&&b.observed&&!b.isLib;}
 function controlAction(action){const d=byId('vc218-control');if(!d?.open)return false;if(action==='close'){d.close();return true;}if(action==='refresh')return openControl();const s=currentControl();
  if(!controlShown||!s.canChange||controlShown.id!==s.id||controlShown.set!==s.set||controlShown.score!==s.score||controlShown.rotation!==s.rotation||controlShown.opponentRotation!==s.opponentRotation||controlShown.serving!==s.serving){openControl();return false;}
  if(action==='libero'||action==='rotation'||action==='lineup'){d.close();return action==='libero'?safeFunction('v120OpenChanges','lib'):runAction(action);}
  const [side,pos]=action.split(':');if(!['ours','opponent'].includes(side)||!SETUP_POS.includes(pos)||!canOpenChange(controlShown,s,side,pos)){openControl();return false;}
  if(!byId('v120-change-team')||!byId('v120-change-position')||typeof root?.v120RefreshChangeForm!=='function')return false;
  d.close();if(!safeFunction('v120OpenChanges','sub'))return false;
  if(!byId('v120-changes-modal')?.classList.contains('open'))return false;
  byId('v120-change-team').value=side;byId('v120-change-position').value=pos;return safeFunction('v120RefreshChangeForm');
 }
 // VC219: explicit draft completion and a separate command window. All
 // sports writes remain in the native, user-confirmed editors.
 const KEYBOARD_KEY='vc219-keyboard-v1',KEYBOARD_SKILLS='SREABDF',KEYBOARD_TYPES='HMQTUNO',KEYBOARD_GRADES='#+!-/=';
 const KEYBOARD_COMMANDS=Object.freeze({
  NOTES:'Notas del partido',LIST:'Jugadores propios',ALIST:'Jugadores rivales',LINEUP:'Alineación inicial',
  INV:'Intercambiar campos',ROT:'Girar la pista',UPDATE:'Actualizar estadísticas',VER:'Verificar códigos y rallies (solo lectura)',
  REPORT:'Informe del partido o de un set · REPORT2',STOP:'Pausar o reanudar el reloj',END:'Guardar y salir del scouting',
  P:'Colocador propio · P5',AP:'Colocador rival · aP5',S:'Primer saque propio',AS:'Primer saque rival',
  T:'Tiempo muerto propio',AT:'Tiempo muerto rival',C:'Cambio propio · C6.7',AC:'Cambio rival · aC6.7'
 });
 const commandName=key=>key.replace(/^A/,'a');
 function normalizeKeyboard(raw){const rules={};for(const skill of KEYBOARD_SKILLS){const row=raw?.rules?.[skill];const type=text(row?.type),grade=text(row?.grade);rules[skill]={type:type.length===1&&KEYBOARD_TYPES.includes(type)?type:'',grade:grade.length===1&&KEYBOARD_GRADES.includes(grade)?grade:''};}return {shortcut:raw?.shortcut==='alt-v'?'alt-v':'ctrl-space',rules};}
 function readKeyboard(){try{return normalizeKeyboard(JSON.parse(root?.localStorage?.getItem(KEYBOARD_KEY)||'null'));}catch(_){return normalizeKeyboard();}}
 function completeDraft(raw,preferences){const m=String(raw??'').match(/^([aA*]?)(\d{1,2})([SREABDF])([HMQTUNO])?$/i);if(!m||Number(m[2])<1)return null;const skill=m[3].toUpperCase(),row=normalizeKeyboard(preferences).rules[skill];if(!row.grade)return null;return (m[1].toLowerCase())+m[2]+skill+(m[4]?.toUpperCase()||row.type)+row.grade;}
 function parseMatchCommand(raw){
  const q=text(raw).toUpperCase(),side=q.startsWith('A')?'opponent':'ours';
  const simple={NOTES:'notes',LINEUP:'lineup',INV:'invert',ROT:'rotate',UPDATE:'update',VER:'verify',STOP:'clock',END:'exit'};
  if(q==='FORM')return {kind:'lineup'};
  if(Object.hasOwn(simple,q))return {kind:simple[q]};
  if(/^A?LIST$/.test(q))return {kind:'control',side};
  if(/^A?[TS]$/.test(q))return {kind:q.endsWith('S')?'serve':'timeout',side};
  if(/^REPORT[1-5]?$/.test(q))return {kind:'report',set:Number(q.slice(6))||null};
  const setter=q.match(/^A?P(\d{1,2})$/);
  if(setter&&+setter[1])return {kind:'setter',side,number:+setter[1]};
  const change=q.match(/^A?C(\d{1,2})\.(\d{1,2})$/);
  if(change&&+change[1]&&+change[2]&&+change[1]!==+change[2])return {kind:'sub',side,out:+change[1],incoming:+change[2]};
  // V21.52.0 · DV4 p. 73: a double substitution is two pairs separated by a space, «C6.7 3.2».
  const double=q.match(/^A?C(\d{1,2})\.(\d{1,2}) (\d{1,2})\.(\d{1,2})$/);
  if(double){const n=double.slice(1).map(Number);if(n.every(Boolean)&&new Set(n).size===4)return {kind:'sub',side,out:n[0],incoming:n[1],then:{out:n[2],incoming:n[3]}};}
  return null;
 }
 function substitutionTarget(snapshot,command){if(!snapshot?.canChange||command?.kind!=='sub'||!['ours','opponent'].includes(command.side))return null;const list=snapshot[command.side]||[],matches=list.filter(r=>Number(r.number)===command.out);if(matches.length!==1||list.some(r=>Number(r.number)===command.incoming))return null;const out=matches[0];if(!out.id||!out.observed||out.isLib||out.base!==out.id)return null;let incomingId='';if(command.side==='ours'){const candidates=(snapshot.bench||[]).filter(p=>Number(p.number)===command.incoming&&!p.libero);if(candidates.length!==1)return null;incomingId=candidates[0].id;if(!incomingId)return null;}return {side:command.side,pos:out.pos,incomingId,incoming:command.incoming};}
 function commandOptions(raw){
  const q=text(raw).toUpperCase();
  return Object.entries(KEYBOARD_COMMANDS).filter(([key])=>key.startsWith(q)||
   (q.startsWith(key)&&/^(A?[CP]|REPORT)$/.test(key)&&/^\d/.test(q.slice(key.length))));
 }
 function returnChange(raw,s){
  const m=text(raw).match(/^(a?)C(\d{1,2})\.$/i);
  if(!m||!s?.canChange)return '';
  const side=m[1]?'opponent':'ours',out=Number(m[2]),own=side==='ours';
  const row=s[side].find(r=>+r.number===out);
  if(!row||!out)return '';
  const dorsal=value=>Number(text(value).match(/^#?\s*(\d{1,2})(?:\D|$)/)?.[1]);
  const events=(s.changes||[]).filter(e=>e.team===side);
  const involves=(e,r)=>own?[e.inPlayerId,e.outPlayerId].map(text).includes(r.id):[e.inLabel,e.outLabel].map(dorsal).includes(+r.number);
  const pair=events.filter(e=>involves(e,row));
  if(pair.length!==1)return '';
  const e=pair[0];
  if(own?text(e.inPlayerId)!==row.id:dorsal(e.inLabel)!==out)return '';
  const back=own?s.bench.find(p=>p.id===text(e.outPlayerId)):{number:dorsal(e.outLabel)};
  if(!back||!Number(back.number)||events.some(other=>other!==e&&involves(other,back)))return '';
  const suggestion=(own?'':'a')+'C'+m[2]+'.'+Number(back.number);
  return substitutionTarget(s,parseMatchCommand(suggestion))?suggestion:'';
 }
 function commandPreview(raw,s){
  const c=parseMatchCommand(raw),q=text(raw).toUpperCase();
  if(!c){
   if(/^A?C\d+\.\d+\s/.test(q))return {error:'Cambio doble: C6.7 3.2 (cuatro dorsales distintos).'};
   const options=commandOptions(q);
   return {error:options.length===1?options[0][1]:'Elige un comando o revisa el formato.'};
  }
  const team=c.side==='ours'?'propio':'rival',plan=label=>({command:c,label});
  if(c.kind==='control')return plan('Consultar jugadores '+(c.side==='ours'?'propios':'rivales'));
  if(c.kind==='report'){
   if(c.set&&!s?.sets?.includes(c.set))return {error:'El set solicitado no existe.'};
   return plan(c.set?'Informe del set '+c.set:'Informe del partido completo');
  }
  if(['verify','rotate','invert','update'].includes(c.kind))return plan(KEYBOARD_COMMANDS[q]);
  if(c.kind==='clock'&&s?.id&&!s.closed&&!s.imported)return plan(s.running?'Pausar reloj de scouting':'Reanudar reloj de scouting');
  if(!s?.canChange||s.imported)return {error:'Necesitas un set activo sin rally abierto.'};
  if(c.kind==='setter'){
   const candidates=s[c.side].filter(r=>Number(r.number)===c.number);
   const r=candidates[0];
   if(candidates.length!==1||!r.observed||!r.id||r.isLib||r.base!==r.id)return {error:'Comprueba el dorsal del colocador en pista.'};
   return {...plan('Colocador '+team+' · #'+c.number+' en '+r.pos.toUpperCase()),target:r};
  }
  if(c.kind==='serve'&&!s.initial)return {error:'Solo puedes asignar el saque antes del primer rally del set.'};
  if(c.kind==='lineup')return plan('Alineación inicial');
  if(c.kind==='timeout')return plan('Preparar tiempo muerto '+team);
  if(c.kind!=='sub')return plan(KEYBOARD_COMMANDS[q]);
  const target=substitutionTarget(s,c);
  const second=c.then?substitutionTarget(s,{kind:'sub',side:c.side,...c.then}):null;
  if(!target||c.then&&(!second||second.pos===target.pos))return {error:'Revisa los dorsales, el líbero y el banquillo.'};
  const pair=(x,t)=>'Sale #'+x.out+' y entra #'+x.incoming+' ('+t.pos.toUpperCase()+')';
  return {command:c,target,...(second?{second}:{}),label:(second?'Cambio doble ':'Cambio ')+team+' · '+pair(c,target)+(second?' · '+pair(c.then,second):'')};
 }
 function keyboardMessage(message){const node=byId('vc219-message');if(node)node.textContent=message;else status(message);}
 let keyboardPreviewKey='',keyboardMatch=null;
 function commandSnapshot(){
  const m=match(),s=currentControl(),bridge=root.VC_SCOUT_VIDEO_BRIDGE;
  const set=m?.sets?.find(x=>text(x.number)===s.set);
  return {...s,club:bridge?.getTeamId?.(),imported:!!m?.dvImport,running:bridge?.clockRunning?.(m),
   initial:!!set&&!set.rallies?.length&&!Number(set.scoreUs)&&!Number(set.scoreOpponent),
   sets:(m?.sets||[]).map(x=>Number(x.number)),rallies:set?.rallies?.length,
   changes:(m?.events||[]).filter(e=>e.type==='substitution'&&text(e.setNumber)===s.set)};
 }
 function commandContextKey(s){return JSON.stringify(s);}
 function initialPositions(m,side,players){
  const starts=(m.sets||[]).map(set=>[set.number,m.workflow?.setLineups?.[String(set.number)]?.baseLineup?.[side]]);
  const rows=new Map();
  if(side==='ours')for(const p of players)rows.set(text(p.id),{name:[p.number?'#'+p.number:'',p.name].filter(Boolean).join(' '),sets:[]});
  for(const [i,[,lineup]] of starts.entries()){
   for(const pos of SETUP_POS){
    const id=text(lineup?.[pos]);if(!id)continue;
    if(!rows.has(id))rows.set(id,{name:side==='ours'?'Jugador sin ficha':id,sets:[]});
    const sets=rows.get(id).sets;
    sets[i]=sets[i]?'?':pos.toUpperCase();
   }
  }
  const esc=escapeHtml;
  if(!rows.size)return '<p>Sin alineaciones iniciales registradas.</p>';
  return '<table><caption>Posición inicial por set</caption><thead><tr><th>Jugador</th>'+
   starts.map(([n])=>'<th>Set '+esc(n)+'</th>').join('')+'</tr></thead><tbody>'+
   [...rows.values()].map(row=>'<tr><th scope="row">'+esc(row.name)+'</th>'+starts.map((_,i)=>'<td>'+(row.sets[i]||'—')+'</td>').join('')+'</tr>').join('')+
   '</tbody></table>';
 }
 function executeMatchCommand(raw){
  const snapshot=commandSnapshot(),m=match(),d=byId('vc219-keyboard'),bridge=root.VC_SCOUT_VIDEO_BRIDGE;
  if(!d?.open||!visible()||!live()||!m||m!==keyboardMatch||keyboardPreviewKey!==commandContextKey(snapshot)){
   keyboardMessage('El partido ha cambiado. Cierra y vuelve a abrir la ventana.');return false;
  }
  const plan=commandPreview(raw,snapshot);
  if(plan.error){keyboardMessage(plan.error);return false;}
  const c=plan.command,kind=c.kind;
  if(kind==='exit'&&!root.confirm('¿Guardar y salir del scouting sin finalizar el partido?'))return false;
  if(kind==='setter'||kind==='serve'){
   try{
    if(!bridge.saveProLineup({command:{...c,matchId:snapshot.id,setNumber:snapshot.set,pos:plan.target?.pos,player:plan.target?.id}}))throw Error();
   }catch(_){keyboardMessage('No se pudo confirmar la alineación. Revisa el partido.');return false;}
   d.close();bridge.render?.();return true;
  }
  if(kind==='clock'){
   if(!bridge[snapshot.running?'pauseClock':'resumeClock']?.(m)){keyboardMessage('Reloj no disponible.');return false;}
   d.close();status(snapshot.running?'Reloj en pausa · STOP para reanudar':'Reloj reanudado');return true;
  }
  d.close();
  if(kind==='notes'&&byId('v119-new-match-modal')?.vcNotes)return byId('v119-new-match-modal').vcNotes(m);
  if(kind==='control'&&byId('v119-new-match-modal')?.vcRoster)return byId('v119-new-match-modal').vcRoster(m,c.side);
  if(kind==='exit')return safeFunction('scoutV6102SaveAndExit');
  if(kind==='report'){
   if(!safeFunction('scoutOpenMatchReport',m.id))return false;
   const report=byId('vc21170-match-report');
   if(!report?.open||report.dataset.reportMatch!==snapshot.id)return false;
   if(c.set){
    const radio=report.querySelector('[name="vc21170-scope"][value="sets"]');
    const boxes=[...report.querySelectorAll('[data-report-set]')];
    if(!radio||boxes.filter(b=>Number(b.dataset.reportSet)===c.set).length!==1){report.close();status('Set no disponible.');return false;}
    for(const box of boxes)box.checked=Number(box.dataset.reportSet)===c.set;
    radio.checked=true;radio.dispatchEvent(new root.Event('change',{bubbles:true}));
   }
   return true;
  }
  if(['control','lineup','verify'].includes(kind)){
   if(!runAction(kind))return false;
   if(kind==='control'){
    const selected=byId('vc218-control')?.querySelector('[data-vc218-action^="'+c.side+':"]')?.closest('section');
    if(selected){
     const history=doc().createElement('div');history.className='vc219-starts';
     history.innerHTML=initialPositions(m,c.side,m.dvImport?.nativeRoster||bridge.getPlayers?.()||[]);
     selected.append(history);selected.tabIndex=-1;selected.focus();selected.scrollIntoView({block:'nearest'});
    }
   }
   return true;
  }
  if(kind==='update'){bridge.render?.();refresh();return true;}
  if(['timeout','notes','invert','rotate'].includes(kind)){
   if(ensureHome()&&byId('vc2171-dual-court')?.dispatchEvent(new root.CustomEvent('vc:match-command',{cancelable:true,detail:{...c,id:snapshot.id}}))===false)return true;
   status('El panel de partido no está disponible.');return false;
  }
  if(kind!=='sub')return false;
  // V21.52.0 · DV4 p. 73: Enter in the command window records the substitution (the preview
  // above already showed it). Each change goes through the native form and its writer.
  const events=()=>(match()?.events||[]).filter(e=>e?.type==='substitution').length;
  const record=target=>{if(!safeFunction('v120OpenChanges','sub')||!byId('v120-changes-modal')?.classList.contains('open'))return false;const team=byId('v120-change-team'),position=byId('v120-change-position');if(!team||!position)return false;team.value=target.side;position.value=target.pos;if(!safeFunction('v120RefreshChangeForm'))return false;
   if(target.side==='ours'){const sel=byId('v120-change-in');if(!sel||![...sel.options].some(o=>o.value===target.incomingId))return false;sel.value=target.incomingId;sel.dispatchEvent(new root.Event('change',{bubbles:true}));}else{const input=byId('v120-change-rival-in');if(!input)return false;input.value='#'+target.incoming;input.dispatchEvent(new root.Event('input',{bubbles:true}));}
   const before=events();safeFunction('v120SaveChange');return events()===before+1;};
  const targets=[plan.target,plan.second].filter(Boolean);let done=0;
  for(const target of targets){if(!record(target))break;done++;}
  if(done===targets.length){safeFunction('v120CloseChanges');status(plan.label+' · registrado');bridge.render?.();return true;}
  status(done?'Solo se ha registrado el primer cambio. Revisa el segundo en la ventana de cambios.':'No se pudo registrar el cambio. Revísalo en la ventana de cambios.');
  return false;
 }
 function keyboardMarkup(p){const opts=(values,selected)=>['',...values].map(v=>`<option value="${escapeHtml(v)}"${v===selected?' selected':''}>${escapeHtml(v||'Sin valor')}</option>`).join('');return `<header><h2 id="vc219-title">Comandos de partido</h2><span id="vc219-context"></span></header>
  <form id="vc219-command-form">
   <div class="vc219-box"><input id="vc219-command" aria-label="Comando de partido" role="combobox" aria-controls="vc219-suggestions" aria-expanded="false" aria-autocomplete="both" autocomplete="off" spellcheck="false" placeholder="LIST, VER, C6.7…"><button type="button" data-vc219="list" aria-label="Mostrar comandos">⌄</button></div>
   <div id="vc219-suggestions" role="listbox" aria-label="Comandos disponibles" hidden></div>
   <p id="vc219-preview" aria-live="polite"></p>
   <div class="vc219-actions"><button type="submit">Aceptar</button><button type="button" data-vc219="close">Cancelar</button></div>
  </form>
  <p id="vc219-message" role="status"></p>
  <details><summary>Preferencias de teclado</summary><p>Completa un borrador con el atajo elegido. Enter conserva su función de registro.</p><label>Atajo de completar<select id="vc219-shortcut"><option value="ctrl-space"${p.shortcut==='ctrl-space'?' selected':''}>Ctrl + Espacio</option><option value="alt-v"${p.shortcut==='alt-v'?' selected':''}>Alt + Mayús + V</option></select></label><div class="vc219-rules"><b>Fundamento</b><b>Tipo</b><b>Valoración</b>${[...KEYBOARD_SKILLS].map(skill=>`<label for="vc219-type-${skill}">${skill}</label><select aria-label="Tipo ${skill}" id="vc219-type-${skill}">${opts(KEYBOARD_TYPES,p.rules[skill].type)}</select><select aria-label="Valoración ${skill}" id="vc219-grade-${skill}">${opts(KEYBOARD_GRADES,p.rules[skill].grade)}</select>`).join('')}</div><div class="vc219-actions"><button type="button" data-vc219="save">Guardar preferencias</button><button type="button" data-vc219="macros">Macros Alt+1–8</button><button type="button" data-vc219="reset">Restaurar sin valores</button></div><p>Ctrl + Mayús + Espacio abre este panel desde la consola. Escape conserva la salida de pantalla completa fuera del panel.</p></details>`;}
 function renderCommandSuggestions(expand=false,complete=false){
  const field=byId('vc219-command'),host=byId('vc219-suggestions'),preview=byId('vc219-preview');
  const raw=field.value,q=text(raw).toUpperCase(),s=commandSnapshot(),choices=commandOptions(raw);
  keyboardMessage('');
  if(complete&&q&&field.selectionStart===raw.length&&field.selectionEnd===raw.length){
   const key=choices[0]?.[0],back=returnChange(raw,s);
   const full=back||(key?.startsWith(q)&&!Object.hasOwn(KEYBOARD_COMMANDS,q)?commandName(key):'');
   if(full&&full.toUpperCase().startsWith(raw.toUpperCase())){
    field.value=full;field.setSelectionRange(raw.length,full.length);
   }
  }
  const opts=expand?commandOptions(''):choices;
  host.innerHTML=opts.map(([key,label],i)=>'<button type="button" tabindex="-1" role="option" aria-selected="false" id="vc219-option-'+i+'" data-vc219-suggestion="'+commandName(key)+'"><b>'+commandName(key)+'</b><span>'+escapeHtml(label)+'</span></button>').join('');
  host.hidden=!expand||!opts.length;field.setAttribute('aria-expanded',String(!host.hidden));
  field.removeAttribute('aria-activedescendant');
  const plan=commandPreview(field.value,s);
  preview.textContent=field.value?(plan.error||plan.label):'Escribe un comando o abre la lista con ↓';
  const context=byId('vc219-context');
  context.textContent='Set '+s.set+' · '+s.score;
  if(expand)highlightCommand(Math.max(0,opts.findIndex(([key])=>key===q)));
 }
 function highlightCommand(index){
  const host=byId('vc219-suggestions'),items=[...host.children];
  if(!items.length)return;
  const item=items[(index+items.length)%items.length];
  for(const node of items)node.setAttribute('aria-selected',String(node===item));
  byId('vc219-command').setAttribute('aria-activedescendant',item.id);
  item.scrollIntoView({block:'nearest'});
 }
 function chooseCommand(option){
  const field=byId('vc219-command');
  field.value=option.dataset.vc219Suggestion;renderCommandSuggestions();field.focus();
 }
 function openKeyboard(){
  if(!visible()||!live()||!doc()?.body||!match())return false;
  let d=byId('vc219-keyboard');
  if(!d){
   d=doc().createElement('dialog');d.id='vc219-keyboard';
   d.setAttribute('aria-labelledby','vc219-title');doc().body.appendChild(d);
   d.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.isComposing)return;
    const host=byId('vc219-suggestions'),field=byId('vc219-command');
    if(e.key==='Escape'){
     e.preventDefault();
     if(!host.hidden){renderCommandSuggestions();field.focus();}else d.close();
     return;
    }
    if(e.target!==field||e.ctrlKey||e.metaKey)return;
    if(['ArrowDown','ArrowUp'].includes(e.key)){
     e.preventDefault();
     if(host.hidden){renderCommandSuggestions(true);if(e.key==='ArrowUp')highlightCommand(-1);}
     else highlightCommand([...host.children].findIndex(x=>x.getAttribute('aria-selected')==='true')+(e.key==='ArrowDown'?1:-1));
    }else if(e.key==='Enter'&&(e.repeat||!host.hidden)){
     e.preventDefault();
     const option=host.querySelector('[aria-selected=true]');
     if(!e.repeat&&option)chooseCommand(option);
    }else if(e.key==='Tab'&&!host.hidden)renderCommandSuggestions();
   });
   d.addEventListener('input',e=>{
    if(e.target.id==='vc219-command'&&!e.isComposing)renderCommandSuggestions(false,e.inputType==='insertText');
   });
   d.addEventListener('submit',e=>{
    e.preventDefault();
    if(e.target.id==='vc219-command-form')executeMatchCommand(byId('vc219-command').value);
   });
   d.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-vc219],[data-vc219-suggestion]');if(!b)return;
    if(b.dataset.vc219Suggestion!==undefined){chooseCommand(b);return;}
    const action=b.dataset.vc219;
    if(action==='list'){byId('vc219-command').focus();renderCommandSuggestions(byId('vc219-suggestions').hidden);return;}
    if(action==='close'){d.close();return;}
    if(action==='macros'){d.close();runAction('macros');return;}
    if(action==='save'||action==='reset'){
     const rules={};for(const skill of KEYBOARD_SKILLS)rules[skill]={type:byId('vc219-type-'+skill).value,grade:byId('vc219-grade-'+skill).value};
     try{
      if(!root.localStorage)throw Error();
      if(action==='reset')root.localStorage.removeItem(KEYBOARD_KEY);
      else root.localStorage.setItem(KEYBOARD_KEY,JSON.stringify(normalizeKeyboard({rules,shortcut:byId('vc219-shortcut').value})));
      const previous=byId('vc219-command').value;
      d.innerHTML=keyboardMarkup(readKeyboard());byId('vc219-command').value=previous;
      renderCommandSuggestions();keyboardMessage('Preferencias locales guardadas.');
     }catch(_){keyboardMessage('No se pudieron guardar las preferencias.');}
    }
   });
  }
  keyboardMatch=match();keyboardPreviewKey=commandContextKey(commandSnapshot());
  d.innerHTML=keyboardMarkup(readKeyboard());renderCommandSuggestions();
  if(!d.open)d.showModal();
  byId('vc219-command').focus();return true;
 }
 function keyboardKey(e){if(!visible()||!live()||e.defaultPrevented||e.isComposing||e.repeat||e.metaKey||doc()?.querySelector('dialog[open],.v120-modal.open,.v119-modal.open,#vc19315-modal:not([hidden])'))return;
  if(e.key==='Escape'&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!doc().fullscreenElement&&e.target?.closest?.('.vc212-code-filters,#vc2171-match-control')){
   byId('v113-video-code')?.focus();e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(e.ctrlKey&&!e.altKey&&!e.shiftKey&&e.code==='KeyV'&&(['v800-code','v113-video-code'].includes(e.target?.id)||e.target?.closest?.('#vc212-code-list'))){if(openAudit()){e.preventDefault();e.stopImmediatePropagation();}return;}
  if(!['v800-code','v113-video-code'].includes(e.target?.id))return;
  if(e.key==='Escape'&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!doc().fullscreenElement&&activeMenu===''&&openKeyboard()){
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  const p=readKeyboard(),space=e.code==='Space'||e.key===' ';if(e.ctrlKey&&e.shiftKey&&!e.altKey&&space){e.preventDefault();e.stopImmediatePropagation();openKeyboard();return;}const complete=p.shortcut==='alt-v'?e.altKey&&e.shiftKey&&!e.ctrlKey&&e.code==='KeyV':e.ctrlKey&&!e.altKey&&!e.shiftKey&&space;if(!complete)return;e.preventDefault();e.stopImmediatePropagation();const input=e.target,next=completeDraft(input.value,p);if(!next){status('Sin valor predeterminado o borrador no compatible. No se modificó el código.');return;}input.value=next;input.dispatchEvent(new root.Event('input',{bubbles:true}));input.setSelectionRange?.(input.value.length,input.value.length);status('Borrador completado. Revisa y pulsa Enter para registrar.');}
 // VC220: a read-only audit of recorded observations, never a point writer.
 const auditArray=v=>Array.isArray(v)?v:[];
 const auditSide=v=>v==='ours'||v==='opponent';
 const auditOther=v=>v==='ours'?'opponent':'ours';
 const auditNumber=v=>/^\d+$/.test(text(v))&&Number(v)>0?Number(v):null;
 const auditScore=v=>v&&['us','opponent'].every(k=>/^\d+$/.test(text(v[k]))&&Number.isSafeInteger(Number(v[k])))?[Number(v.us),Number(v.opponent)]:null;
 const auditRotation=v=>/^[1-6]$/.test(text(v))?Number(v):null;
 const auditNextRotation=n=>n===1?6:n-1;
 const auditGrades=new Set(['#','+','!','-','/','=']);
 const auditPairs={R:{'#':'-','+':'!','!':'+','-':'+','/':'/','=':'#'},B:{'#':'/','+':'-','!':'!','-':'+','=':'#'},D:{'#':'-','-':'+','=':'#'}};
 function auditTerminal(a){if(!auditSide(a?.team))return null;const k=a.skill+a.evaluation;if(['S#','A#','B#'].includes(k))return a.team;if(['S=','R=','A=','A/'].includes(k))return auditOther(a.team);return null;}
 function rallyAudit(m,mode='partial',rules=null){
  const complement=(skill,grade)=>rules?rules.complement(skill,grade):auditPairs[skill]?.[grade];
  const issues=[],sets=auditArray(m?.sets);let rallies=0,contacts=0,openContacts=0;
  const full=mode==='both';
  const add=(level,kind,message,si,ri,ai=null,action=null)=>issues.push({level,kind,message,si,ri,ai,set:text(sets[si]?.number)||'—',rally:ri===-1?'En curso':String(ri+1),code:text(action?.dvCode||action?.code||action?.raw)});
  function inspect(r,si,ri,closed){const actions=auditArray(r?.actions),flag=(level,kind,message,i=null)=>add(level,kind,message,si,ri,i,actions[i]);contacts+=actions.length;if(!closed)openContacts=actions.length;
   if(closed){const before=auditScore(r?.scoreBefore),after=auditScore(r?.scoreAfter);if(!before||!after)flag('warning','score','Falta un marcador histórico verificable.');else{const du=after[0]-before[0],dr=after[1]-before[1];if(!((du===1&&dr===0)||(du===0&&dr===1)))flag('error','score','El rally no suma exactamente un punto.');else if(auditSide(r.winner)&&r.winner!==(du===1?'ours':'opponent'))flag('error','score','Ganador y aumento del marcador no coinciden.');}if(!auditSide(r?.winner))flag('error','score','Ganador del rally no identificado.');}
   for(const [key,label] of [['rotationBefore','propia'],['opponentRotationBefore','rival']]){if(text(r?.[key])&&!auditRotation(r[key]))flag('error','rotation','Rotación '+label+' fuera de 1–6.');}
   if(!actions.length){if(closed&&full)flag('warning','sequence','Rally sin contactos registrados; puede tratarse de una sanción o una jugada omitida.');return;}
   let serveCount=0,previous=null,terminal=null;
   for(let i=0;i<actions.length;i++){const a=actions[i]||{},side=a.team,k=a.skill,g=a.evaluation;
    if(!auditSide(side)||!['S','R','E','A','B','D','F','C'].includes(k)||!auditGrades.has(g)){flag('error','code','Equipo, fundamento o valoración no reconocidos.',i);previous=null;continue;}
    for(const key of ['startZone','endZone'])if(text(a[key])&&!/^[1-9][A-D]?$/i.test(text(a[key])))flag('warning','zone','Zona '+(key==='startZone'?'de origen':'de destino')+' no reconocida; comprueba el registro.',i);
    if(k==='S'){serveCount++;if(serveCount>1)flag('warning','sequence','Más de un saque registrado en el mismo rally.',i);if(auditSide(r.servingBefore)&&side!==r.servingBefore)flag('warning','sequence','El sacador no coincide con el equipo al saque registrado.',i);if(i>0&&serveCount===1)flag('warning','sequence','Saque después de otros contactos del rally.',i);}
    if(k==='R'&&auditSide(r.servingBefore)&&side===r.servingBefore)flag('warning','sequence','Recepción atribuida al equipo que estaba al saque.',i);
    const slots=SETUP_POS.map(p=>text(r?.lineupBefore?.[side]?.[p]));
    if(side==='ours'&&text(a.playerId)&&slots.every(Boolean)&&new Set(slots).size===6&&!slots.includes(text(a.playerId)))flag('warning','lineup','El jugador propio no figura en la alineación efectiva histórica.',i);
    if(side==='opponent'){const nums=slots.map(x=>auditNumber(x.match(/^#?\s*(\d{1,2})(?:\D|$)/)?.[1]));const n=auditNumber(a.playerNumberSnapshot);if(n!==null&&nums.every(x=>x!==null)&&new Set(nums).size===6&&!nums.includes(n))flag('warning','lineup','Dorsal rival no encontrado en la alineación efectiva histórica.',i);}
    if(rules)for(const issue of rules.contactIssues(r,a,previous))flag('warning',issue.kind,issue.message,i);
    if(previous){if(previous.skill==='S'&&k==='R'){if(previous.team===side)flag('warning','sequence','Saque y recepción del mismo equipo.',i);else if(complement('R',g)&&complement('R',g)!==previous.evaluation)flag('warning','linked','Valoraciones de saque y recepción no coinciden con la tabla de correlaciones aplicada.',i);}
     if(previous.skill==='A'&&['B','D'].includes(k)&&previous.team!==side&&complement(k,g)&&complement(k,g)!==previous.evaluation)flag('warning','linked','Valoraciones de ataque y '+(k==='B'?'bloqueo':'defensa')+' no coinciden con la tabla de correlaciones aplicada; verifica si son contactos relacionados.',i);
     const n=auditNumber(a.playerNumberSnapshot),pn=auditNumber(previous.playerNumberSnapshot);if(side===previous.team&&n!==null&&n===pn&&k!=='B'&&previous.skill!=='B')flag('warning','sequence','Posible doble contacto: comprueba la jugada en vídeo.',i);
    }
    if(full&&previous?.skill==='S'&&previous.evaluation!=='='&&k!=='R')flag('warning','sequence','Tras el saque no consta una recepción inmediata; revisa si se omitió el contacto.',i);
    const t=typeof rules?.terminal==='function'?rules.terminal(a):auditTerminal(a);if(t){if(terminal&&terminal.side!==t)flag('warning','result','Hay acciones terminales que atribuyen el punto a equipos distintos.',i);terminal={side:t,index:i};}
    previous=a;
   }
   if(full&&actions[0]?.skill!=='S')flag('warning','sequence','El primer contacto registrado no es un saque.',0);
   if(closed&&terminal&&auditSide(r.winner)&&terminal.side!==r.winner)flag('warning','result','La acción terminal registrada apunta al otro equipo; verifica el punto.',terminal.index);
  }
  sets.forEach((s,si)=>{const rs=auditArray(s?.rallies);let prev=null;rs.forEach((r,ri)=>{rallies++;inspect(r||{},si,ri,true);if(prev&&r){const a=auditScore(prev.scoreAfter),b=auditScore(r.scoreBefore);if(a&&b&&(a[0]!==b[0]||a[1]!==b[1]))add('warning','score','El marcador no enlaza con el rally anterior; revisa correcciones o eventos.',si,ri);if(auditSide(prev.winner)&&auditSide(r.servingBefore)&&prev.winner!==r.servingBefore)add('warning','rotation','El saque siguiente no coincide con el ganador anterior.',si,ri);if(auditSide(prev.winner)&&auditSide(prev.servingBefore)){for(const [side,key] of [['ours','rotationBefore'],['opponent','opponentRotationBefore']]){const n=auditRotation(prev[key]),next=auditRotation(r[key]);if(n&&next&&next!==(prev.winner===side&&prev.servingBefore!==side?auditNextRotation(n):n))add('warning','rotation','La rotación '+(side==='ours'?'propia':'rival')+' no sigue la secuencia registrada; comprueba posibles correcciones manuales.',si,ri);}}}prev=r;});const total=auditScore({us:s?.scoreUs,opponent:s?.scoreOpponent}),last=auditScore(prev?.scoreAfter);if(total&&last&&(total[0]!==last[0]||total[1]!==last[1]))add('warning','score','Marcador del set distinto al último rally registrado.',si,rs.length-1);});
  if(auditArray(m?.liveRally?.actions).length){const si=sets.findIndex(s=>text(s?.number)===text(m.currentSet));const snap=m.liveRally.startSnapshot||{};inspect({...snap,servingBefore:snap.servingBefore||m.servingTeam,actions:m.liveRally.actions},si,-1,false);}
  // V21.27.8: DV4 p. 32 check boxes switch whole families of checks off.
  const kept=typeof rules?.accept==='function'?issues.filter(x=>rules.accept(x)):issues;
  return {id:text(m?.id),profileUnavailable:!!rules&&!rules.profileAvailable,mode:full?'both':'partial',rallies,contacts,openContacts,issues:kept,errors:kept.filter(x=>x.level==='error').length,warnings:kept.filter(x=>x.level==='warning').length};
 }
 function auditFingerprint(m,row){const r=m?.sets?.[row.si]?.rallies?.[row.ri];return r&&row.ai!==null&&r.actions?.[row.ai]?JSON.stringify([text(m.id),r]):null;}
 // V21.23.9: sequential verification. The existing editor owns all writes.
 function auditGradeProposal(m,row,rules){
  if(row?.kind!=='linked'||row.ri<0||!Number.isInteger(row.ai)||row.ai<1||!rules?.profileAvailable)return null;
  const r=m?.sets?.[row.si]?.rallies?.[row.ri],a=r?.actions?.[row.ai],prev=r?.actions?.[row.ai-1];
  if(a?.skill!=='R'||prev?.skill!=='S'||!auditSide(a.team)||!auditSide(prev.team)||a.team===prev.team||!auditGrades.has(prev.evaluation)||!auditGrades.has(a.evaluation)||a.evaluation==='='||prev.evaluation==='#'||prev.evaluation==='=')return null;
  if(rules.complement('R',a.evaluation)===prev.evaluation||!rules.complement('R',a.evaluation))return null;
  const grades=[...auditGrades].filter(g=>g!=='='&&rules.complement('R',g)===prev.evaluation);
  if(grades.length!==1||a.id==null||r.id==null||m.status==='finished'||r.actions.filter(x=>String(x.id)===String(a.id)).length!==1)return null;
  const code=text(a.code),raw=text(a.dvInputCode||a.code),pattern=/^((?:[aR*])?(?:\d+|P)R[HMQTUNO~]?)([#+!\-/=])(.*)$/i;
  const c=code.match(pattern),d=raw.match(pattern);
  if(!c||!d||c[2]!==a.evaluation||d[2]!==a.evaluation)return null;
  return {before:raw,after:d[1]+grades[0]+d[3],native:c[1]+grades[0]+c[3],grade:grades[0]};
 }
 let auditReport=null,auditKeys=[],auditIndex=0,auditMode='partial',auditOwner=null,auditTeam=null,auditConfirm=false,auditRules=null;
 function auditStep(report,index,step){const n=report?.issues?.length||0;return Math.max(0,Math.min(n,index+step));}
 function auditMarkup(report,filter='all',index=0,proposal=null,confirm=false){
  const esc=escapeHtml,items=report.issues.map((x,i)=>({...x,i})).filter(x=>filter==='all'||x.level===filter||x.kind===filter),row=items[index],n=items.length;
  return '<header><h2>'+ (confirm?'Mensaje de control':'Verificación de datos')+'</h2><button type="button" aria-label="Cerrar" data-vc220="close">×</button></header>'+
   (confirm&&row&&proposal?'<div class="vc220-body"><p><b>'+esc(row.message)+'</b></p><p>¿Quieres preparar la corrección sugerida?</p><p class="vc220-code">'+esc(proposal.before)+' → '+esc(proposal.after)+'</p><p>Se abrirá el editor original para guardar y recalcular.</p><div class="vc220-confirm"><button type="button" data-vc220="yes">Sí</button><button type="button" data-vc220="no">No</button></div></div>':
   '<div class="vc220-body"><div class="vc220-position">'+(row?(index+1)+' / '+n:n+' incidencias · comprobación finalizada')+'</div>'+
   (row?'<article class="vc220-'+row.level+'"><small>'+ (row.level==='error'?'ERROR':'REVISAR')+' · Set '+esc(row.set)+' · Rally '+esc(row.rally)+(row.ai===null?'':' · Contacto '+(row.ai+1))+'</small><b>'+esc(row.message)+'</b><span class="vc220-code">'+esc(row.code)+'</span></article>':'<p>'+(!report.id?'No hay partido activo.':n?'Fin de la comprobación.':report.contacts||report.rallies?'No hay incidencias detectadas.':'Todavía no hay contactos para verificar.')+'</p>')+
   '<div class="vc220-keys"><button type="button" data-vc220="next" '+(!row?'disabled':'')+'>Av Pág = Continuar</button><button type="button" data-vc220="restart">Re Pág = Reiniciar</button><button type="button" data-vc220="close">Esc = Finalizar comprobación</button></div><label class="vc220-mode"><input type="checkbox" id="vc220-both" '+(report.mode==='both'?'checked':'')+'> Comprobar scouting de ambos equipos</label>'+
   (row&&row.ri>=0&&row.ai!==null?'<button type="button" data-vc220-edit="'+row.i+'">Editar código</button>':'')+(proposal&&row?'<button type="button" data-vc220="suggest">Corrección sugerida</button>':'')+
   (report.profileUnavailable?'<p>Perfil de correlaciones no disponible: no se comprueban valoraciones relacionadas.</p>':'')+'<small>'+report.errors+' errores · '+report.warnings+' avisos · '+report.contacts+' contactos. Los avisos no modifican el partido.</small></div>')+
   '<p id="vc220-status" role="status" aria-live="polite"></p>';
 }
 function auditCurrent(){const m=match();return m&&m===auditOwner&&root.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()===auditTeam&&visible();}
 function showAudit(){const d=byId('vc220-audit');if(!d||!auditReport)return false;
  const row=auditReport.issues[auditIndex],proposal=auditCurrent()&&row&&auditKeys[auditIndex]===auditFingerprint(match(),row)?auditGradeProposal(match(),row,auditRules):null;
  d.innerHTML=auditMarkup(auditReport,'all',auditIndex,proposal,auditConfirm&&!!proposal);
  if(row&&auditCurrent()&&row.ai!==null&&auditKeys[auditIndex]&&auditKeys[auditIndex]===auditFingerprint(match(),row))doc().dispatchEvent(new root.CustomEvent('vc:verification-contact',{detail:{matchId:auditReport.id,si:row.si,ri:row.ri,ai:row.ai}}));
  d.focus({preventScroll:true});return true;
 }
 function renderAudit(){const m=match();auditOwner=m;auditTeam=root.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.();auditRules=root.VC_COMPOUND_PROFILE_2174?.verification?.(m)||null;auditReport=rallyAudit(m,auditMode,auditRules);auditKeys=auditReport.issues.map(row=>auditFingerprint(m,row));auditIndex=0;auditConfirm=false;return showAudit();}
 function auditEdit(d,correct=false){const row=auditReport?.issues[auditIndex],m=match();if(!auditCurrent()||!row||!auditKeys[auditIndex]||auditKeys[auditIndex]!==auditFingerprint(m,row)){renderAudit();byId('vc220-status').textContent='El contexto ha cambiado. Revisa la comprobación actualizada.';return;}
  const proposal=correct?auditGradeProposal(m,row,root.VC_COMPOUND_PROFILE_2174?.verification?.(m)||null):null;
  if(correct&&(!proposal||!auditConfirm)){auditConfirm=false;showAudit();byId('vc220-status').textContent='La sugerencia ya no es verificable.';return;}
  d.close();if(!openAdvanced(row.si,row.ri,row.ai)){d.showModal();showAudit();byId('vc220-status').textContent='No se pudo abrir el editor original.';return;}
  if(proposal){const result=root.VC_SCOUTING_EDITOR_19315?.stageVerificationGrade?.(proposal.native);if(!result?.ok){const note=byId('vc19315-modal')?.querySelector('[data-vc19315-note]');if(note)note.textContent=result?.error||'No se pudo preparar la corrección.';}}
 }
 function openAudit(){if(!visible()||!doc()?.body)return false;let d=byId('vc220-audit');if(!d){d=doc().createElement('dialog');d.id='vc220-audit';d.tabIndex=-1;d.setAttribute('aria-label','Verificación de datos');doc().body.appendChild(d);
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.isComposing)return;if(e.key==='Escape'){e.preventDefault();if(auditConfirm){auditConfirm=false;showAudit();}else d.close();}else if(!auditConfirm&&['PageUp','PageDown'].includes(e.key)){e.preventDefault();if(e.key==='PageUp')renderAudit();else{auditIndex=auditStep(auditReport,auditIndex,1);showAudit();}}});
  d.addEventListener('change',e=>{if(e.target.id==='vc220-both'){auditMode=e.target.checked?'both':'partial';renderAudit();}});
  d.addEventListener('click',e=>{const b=e.target.closest?.('[data-vc220],[data-vc220-edit]');if(!b)return;const cmd=b.dataset.vc220;if(cmd==='close'){d.close();return;}if(cmd==='restart'){renderAudit();return;}if(cmd==='next'){auditIndex=auditStep(auditReport,auditIndex,1);showAudit();return;}if(cmd==='suggest'){auditConfirm=true;showAudit();return;}if(cmd==='no'){auditConfirm=false;showAudit();return;}if(cmd==='yes'){auditEdit(d,true);return;}if(b.dataset.vc220Edit!==undefined&&Number(b.dataset.vc220Edit)===auditIndex)auditEdit(d);});
  }if(!d.open)d.showModal();renderAudit();return true;}
 // V21.2.21: source-bound review panel. Canonical review and editor own all writes.
 function syncNumber(value){return value==null||value===''||typeof value==='boolean'?null:Number.isFinite(Number(value))?Number(value):null;}
 function syncContext(m,d,mediaIdentity,stream=false){
  const id=text(m?.id),source=text(m?.video?.sourceKey),duration=syncNumber(d?.duration);
  if(stream||!id||!source||!d?.videoLoaded||text(d.match)!==id||text(d.fileMatchId)!==id||duration===null||duration<=0||!mediaIdentity)return null;
  if(d.mediaType==='youtube'){if(source!=='youtube:'+text(d.youtubeId))return null;}
  else if(d.mediaType==='local'){if(d.recording!=null?source!=='recording:'+text(d.recording):!source.startsWith('file:'))return null;}
  else return null;
  return {id,source,duration,recording:d.recording!=null,token:JSON.stringify([id,source,mediaIdentity,duration,m.updatedAt??null,m.video.syncOffset??null])};
 }
 function syncRows(m){const out=[];for(const [si,s] of auditArray(m?.sets).entries())for(const [ri,r] of auditArray(s?.rallies).entries()){
  if(s?.number==null||r?.id==null)continue;const actions=auditArray(r.actions);
  for(const [ai,a] of actions.entries()){if(a?.id==null)continue;const ms=syncNumber(a.scoutMs);out.push({key:`a:${s.number}:${r.id}:${a.id}`,rallyKey:`r:${s.number}:${r.id}`,si,ri,ai,set:s.number,rally:ri+1,code:text(a.dvInputCode||a.code||a.raw),ms:ms!==null&&ms>=0?ms:null,signature:JSON.stringify([r.id,a])});}
 }const counts=new Map();for(const r of out)counts.set(r.key,(counts.get(r.key)||0)+1);return out.filter(r=>counts.get(r.key)===1);}
 function syncCapture(ctx,row,time){const t=syncNumber(time);if(!ctx||!row||row.ms===null||t===null||t<0||t>ctx.duration)return null;return {token:ctx.token,key:row.key,signature:row.signature,ms:row.ms,time:t};}
 function syncProposal(ctx,rows,first,second){
  if(!ctx||ctx.recording)return {error:'El ajuste global de REC se mantiene en el asistente nativo (respeta las pausas de grabación).'};
  if(!first||!second||first.key===second.key)return {error:'Marca dos contactos distintos.'};
  for(const mark of [first,second]){const r=rows.find(x=>x.key===mark.key);if(mark.token!==ctx.token||!r||r.signature!==mark.signature||r.ms!==mark.ms||!Number.isFinite(mark.time)||mark.time<0||mark.time>ctx.duration)return {error:'La fuente o los contactos han cambiado. Captura de nuevo.'};}
  const span=(second.ms-first.ms)/1000;if(Math.abs(span)<10)return {error:'Selecciona dos contactos separados al menos 10 segundos en el reloj de scouting.'};
  const offset=first.time-first.ms/1000,errorSec=second.time-(second.ms/1000+offset);
  return {offset,errorSec,span:Math.abs(span),ok:Math.abs(errorSec)<=1.5};
 }
 function syncView(){const m=match(),d=root?.v780Diagnostics?.()||{},v=byId('v780-player-video');const identity=d.mediaType==='youtube'?text(d.youtubeId):text(v?.currentSrc||v?.src);const ctx=syncContext(m,d,identity,!!doc()?.body?.classList.contains('v117-review-stream-mode'));return {m,d,ctx,rows:syncRows(m),api:root?.VC_VIDEO_REVIEW_API};}
 let syncMarks=[null,null],syncToken=null;
 function syncMessage(message){const el=byId('vc221-message');if(el)el.textContent=message;}
 function renderSync(reset=false){const select=byId('vc221-contact');if(!select)return;const {ctx,rows,d}=syncView();const selected=select.value,q=text(byId('vc221-search')?.value).toUpperCase();
  if(reset||syncToken!==ctx?.token){syncMarks=[null,null];syncToken=ctx?.token??null;}
  const visibleRows=rows.filter(r=>!q||`${r.code} S${r.set} R${r.rally}`.toUpperCase().includes(q)).slice(0,200);
  select.replaceChildren(new root.Option('Selecciona un contacto',''));for(const r of visibleRows)select.add(new root.Option(`S${r.set} · Rally ${r.rally} · ${r.code||'Contacto '+(r.ai+1)}`,r.key));if(visibleRows.some(r=>r.key===selected))select.value=selected;
  byId('vc221-source').textContent=ctx?`${ctx.source} · ${ctx.duration.toFixed(1)} s · Desfase actual ${syncNumber(d.syncOffset)?.toFixed(3)??'sin sincronizar'}`:'Selecciona y carga el vídeo del scouting activo (archivo, REC o YouTube).';
  renderSyncStatus();
 }
 function renderSyncStatus(){const {ctx,rows}=syncView(),p=syncProposal(ctx,rows,...syncMarks);const a=byId('vc221-marks');if(!a)return;
  a.textContent=syncMarks.map((x,i)=>`Referencia ${i+1}: ${x?x.time.toFixed(3)+' s':'—'}`).join(' · ');
  byId('vc221-proposal').textContent=p.error||`Desfase propuesto ${p.offset.toFixed(3)} s · Residuo ${p.errorSec.toFixed(3)} s · ${p.ok?'Compatible con ajuste constante':'Posible corte/desfase variable: ajuste global bloqueado'}`;
  byId('vc221-apply').disabled=!p.ok;
 }
 function syncAction(cmd){const {m,d,ctx,rows,api}=syncView(),key=byId('vc221-contact')?.value,row=rows.find(r=>r.key===key);
  if(cmd==='refresh'){renderSync(true);syncMessage('Lista actualizada; referencias descartadas.');return;}
  if(cmd==='close'){byId('vc221-panel').hidden=true;return;}
  if(cmd==='guided'){root?.VC_VIDEO_SYNC_ASSISTANT?.open?.();return;}
  if(!ctx||!api?.loaded?.()){renderSyncStatus();syncMessage('Carga el vídeo del partido activo.');return;}
  if(cmd==='apply'){const p=syncProposal(ctx,rows,...syncMarks);if(!p.ok){renderSyncStatus();syncMessage(p.error||'Las referencias no admiten un desfase constante.');return;}
   if(!root.confirm?.(`¿Aplicar un desfase global de ${p.offset.toFixed(3)} s a este vídeo? Las marcas exactas ya guardadas tienen prioridad.`))return;
   const fresh=syncView();if(fresh.ctx?.token!==ctx.token||!syncProposal(fresh.ctx,fresh.rows,...syncMarks).ok){syncMessage('El contexto ha cambiado.');return;}
   const result=root.v780SyncFromAnchor?.({key:syncMarks[0].key,videoTime:syncMarks[0].time});renderSync(true);syncMessage(result?.ok?'Sincronización guardada mediante el reproductor original.':result?.error||'No se pudo guardar.');return;
  }
  if(cmd.startsWith('jump:')){const t=syncNumber(d.currentTime),delta=Number(cmd.slice(5));if(t!==null&&[-1,-.1,.1,1].includes(delta)){root.v780StopPlaylist?.();root.v780Jump?.(Math.max(0,Math.min(ctx.duration,t+delta))-t);}return;}
  if(!row){syncMessage('Selecciona un contacto registrado.');return;}
  if(cmd==='first'||cmd==='second'){const player=byId('v780-player-video');if(d.mediaType==='local'&&(player?.seeking||Number(player?.readyState)<2)){syncMessage('Espera a que el fotograma esté cargado antes de capturar.');return;}root.v780StopPlaylist?.();const fresh=syncView(),current=fresh.rows.find(x=>x.key===row.key);if(fresh.ctx?.token!==ctx.token||current?.signature!==row.signature){syncMessage('El contacto o la fuente ha cambiado.');return;}const cap=syncCapture(fresh.ctx,current,fresh.d.currentTime);if(!cap){syncMessage('No hay tiempo de scouting o vídeo válido para esta referencia.');return;}syncMarks[cmd==='first'?0:1]=cap;renderSyncStatus();syncMessage('Referencia capturada. No se ha modificado el partido.');return;}
  if(cmd==='contact'||cmd==='rally'){const target=cmd==='contact'?row.key:row.rallyKey,range=api.rangeForKey?.(target),center=syncNumber(range?.center);if(center===null||center<0||center>ctx.duration){syncMessage('No existe una marca de vídeo válida. Sincroniza primero o vincula el fotograma.');return;}const start=syncNumber(range.start),end=syncNumber(range.end);const pre=cmd==='rally'&&start!==null?Math.max(0,center-start):8,post=cmd==='rally'&&end!==null?Math.max(0,Math.min(ctx.duration,end)-center):Math.min(5,ctx.duration-center);api.openAt?.(center,target,{pre,post});return;}
  if(cmd==='exact'){const player=byId('v780-player-video');if(d.mediaType==='local'&&(player?.seeking||Number(player?.readyState)<2)){syncMessage('Espera a que el fotograma esté cargado.');return;}root.v780StopPlaylist?.();const fresh=syncView(),current=fresh.rows.find(x=>x.key===row.key);if(fresh.ctx?.token!==ctx.token||current?.signature!==row.signature){syncMessage('El contacto o vídeo ha cambiado.');return;}const result=root.VC_SCOUTING_EDITOR_19315?.openNative?.(root,fresh.m,row.si,row.ri,row.ai);if(!result?.ok){syncMessage(result?.error||'Editor no disponible.');return;}byId('vc19315-modal')?.querySelector('[data-vc19315-tab="video"]')?.click();}
 }
 function mountSync(){const hub=byId('scout-video-hub'),host=hub?.querySelector('.v780-video-panel'),tools=hub?.querySelector('.v780-sync-actions');if(!host||!tools)return false;
  if(!byId('vc221-open')){const b=doc().createElement('button');b.id='vc221-open';b.type='button';b.className='ghost';b.textContent='Sincronización Pro';b.onclick=()=>openSync(false);tools.append(b);}
  if(!byId('vc221-panel')){const p=doc().createElement('section');p.id='vc221-panel';p.className='vc221-panel';p.hidden=true;p.innerHTML='<header class="vc1611-head"><div><h3>Video Synchronization Professional</h3><p>Dos referencias del mismo vídeo · ajuste global o fotograma por contacto</p></div><button type="button" data-vc221="close">Cerrar</button></header><p id="vc221-source"></p><label class="vc1611-field">Buscar contacto (máx. 200 resultados)<input type="search" id="vc221-search" placeholder="Código, set o rally"></label><label class="vc1611-field">Contacto<select id="vc221-contact"></select></label><div class="v780-sync-actions"><button type="button" data-vc221="contact">Ver contacto</button><button type="button" data-vc221="rally">Ver rally</button><button type="button" data-vc221="exact">Editar marca exacta</button><button type="button" data-vc221="jump:-1">−1 s</button><button type="button" data-vc221="jump:-0.1">−0,1 s</button><button type="button" data-vc221="jump:0.1">+0,1 s</button><button type="button" data-vc221="jump:1">+1 s</button></div><p>Pausa en una acción reconocible, selecciona su código y captura la referencia. Repite con otra acción separada al menos 10 s.</p><div class="v780-sync-actions"><button type="button" data-vc221="first">Capturar referencia 1</button><button type="button" data-vc221="second">Capturar referencia 2</button><button type="button" data-vc221="refresh">Actualizar / limpiar</button></div><p id="vc221-marks"></p><p id="vc221-proposal" role="status"></p><div class="v780-sync-actions"><button type="button" id="vc221-apply" data-vc221="apply" disabled>Guardar desfase global</button><button type="button" data-vc221="guided">Asistente nativo / REC</button></div><p id="vc221-message" role="status" aria-live="polite"></p>';host.append(p);p.addEventListener('click',e=>{const b=e.target.closest?.('[data-vc221]');if(b)syncAction(b.dataset.vc221);});p.addEventListener('input',e=>{if(e.target.id==='vc221-search')renderSync();});byId('v780-match')?.addEventListener('change',()=>{if(!p.hidden)renderSync(true);});const v=byId('v780-player-video');for(const ev of ['loadedmetadata','emptied'])v?.addEventListener(ev,()=>{if(!p.hidden)renderSync(true);});}
  return true;
 }
 function openSync(navigate=true){if(navigate){if(!safeFunction('v117OpenVideoReview'))return false;root?.VC_VIDEO_WORKSPACES_1830?.setScreen?.('revision');}if(!mountSync()){status('Reproductor de revisión no disponible.');return false;}const p=byId('vc221-panel');p.hidden=false;renderSync(true);p.scrollIntoView?.({block:'nearest'});return true;}
 // VC222: portable tactical presets. No match, score, action or video writes.
 const PROFILE_KEY='vc222-tactical-profiles-v1',PROFILE_SCHEMA='vc-tactical-profile/1',PROFILE_LIMIT=50;
 function profileEligible(m){return !!text(m?.id)&&m.status!=='finished'&&Array.isArray(m.sets)&&m.sets.length<=1&&m.sets.every(s=>Array.isArray(s.rallies)&&s.rallies.length===0&&Number(s.scoreUs??0)===0&&Number(s.scoreOpponent??0)===0)&&Array.isArray(m.liveRally?.actions)&&m.liveRally.actions.length===0;}
 function validateProfile(raw,speed){
  const name=text(raw?.name);if(raw?.schema!==PROFILE_SCHEMA||typeof raw.name!=='string'||!name||name.length>80||/[\u0000-\u001f]/.test(name)||typeof raw.attacks!=='string'||typeof raw.calls!=='string'||raw.attacks.length>16000||raw.calls.length>5000)return {error:'Perfil no válido o versión no compatible.'};
  if(typeof speed?.parseCatalog!=='function'||typeof speed?.parseCalls!=='function'||typeof speed?.formatCatalog!=='function'||typeof speed?.formatCalls!=='function')return {error:'Intérprete táctico no disponible.'};
  const a=speed.parseCatalog(raw.attacks),c=speed.parseCalls(raw.calls);if(a.error||c.error)return {error:a.error||c.error};
  let keyboard=null;if(raw.keyboard!==null){const k=raw.keyboard;if(!k||!['ctrl-space','alt-v'].includes(k.shortcut)||!k.rules||Object.keys(k.rules).some(x=>!KEYBOARD_SKILLS.includes(x)||x.length!==1))return {error:'Preferencias de teclado inválidas.'};for(const skill of KEYBOARD_SKILLS){const r=k.rules[skill];if(!r||typeof r.type!=='string'||typeof r.grade!=='string'||r.type.length>1||r.grade.length>1||!KEYBOARD_TYPES.includes(r.type)||!KEYBOARD_GRADES.includes(r.grade))return {error:'Preferencias inválidas para '+skill};}keyboard=normalizeKeyboard(k);}
  return {profile:{schema:PROFILE_SCHEMA,name,attacks:speed.formatCatalog(a.rows),calls:speed.formatCalls(c.rows),keyboard},counts:[a.rows.length,c.rows.length]};
 }
 function profileSnapshot(name,m,side,speed,keyboard){if(!m?.id||!['ours','opponent'].includes(side)||!speed?.readCatalog||!speed?.readCalls)return {error:'Selecciona un partido y equipo.'};const a=speed.readCatalog(m,side),c=speed.readCalls(m,side);if(a.error||c.error)return {error:a.error||c.error};return validateProfile({schema:PROFILE_SCHEMA,name,attacks:speed.formatCatalog(a.rows),calls:speed.formatCalls(c.rows),keyboard},speed);}
 function loadProfiles(store,speed){try{if(!store)throw Error();const raw=JSON.parse(store.getItem(PROFILE_KEY)||'[]');if(!Array.isArray(raw)||raw.length>PROFILE_LIMIT)throw Error();const profiles=[],names=new Set();for(const p of raw){const v=validateProfile(p,speed);if(v.error||names.has(v.profile.name.toLowerCase()))throw Error();names.add(v.profile.name.toLowerCase());profiles.push(v.profile);}return {profiles};}catch(_){return {error:'No se pudo leer la biblioteca local. No se sobrescribirá.'};}}
 function saveProfile(store,speed,raw,replace=false){const v=validateProfile(raw,speed);if(v.error)return v;const list=loadProfiles(store,speed);if(list.error)return list;const i=list.profiles.findIndex(p=>p.name.toLowerCase()===v.profile.name.toLowerCase());if(i>=0&&!replace)return {error:'Ya existe un perfil con ese nombre.',duplicate:true};if(i<0&&list.profiles.length>=PROFILE_LIMIT)return {error:'Máximo 50 perfiles.'};if(i<0)list.profiles.push(v.profile);else list.profiles[i]=v.profile;try{store.setItem(PROFILE_KEY,JSON.stringify(list.profiles));return v;}catch(_){return {error:'No se pudo guardar el perfil.'};}}
 function applyProfile(store,speed,m,side,raw,useKeyboard=false){const v=validateProfile(raw,speed);if(v.error)return v;if(!profileEligible(m)||!['ours','opponent'].includes(side))return {error:'Aplica catálogos antes del primer rally, en un partido activo sin puntos.'};if(useKeyboard&&!v.profile.keyboard)return {error:'Este perfil no contiene preferencias de teclado.'};
  // Use the canonical key and serialization helpers, with a rollback of the exact prior values on failure.
  const a=speed.catalogKey?.(m,side),c=speed.callKey?.(m,side);if(!a||!c||!store)return {error:'Almacenamiento táctico no disponible.'};const writes=[[a,v.profile.attacks],[c,v.profile.calls]];if(useKeyboard)writes.push([KEYBOARD_KEY,JSON.stringify(v.profile.keyboard)]);let before;
  try{before=writes.map(([key])=>[key,store.getItem(key)]);}catch(_){return {error:'No se pudo leer la configuración anterior.'};}
  const done=[];try{for(const [key,value] of writes){store.setItem(key,value);done.push(key);}return v;}catch(_){let restored=true;for(const [key,old] of before.filter(([key])=>done.includes(key)).reverse())try{if(old===null)store.removeItem(key);else store.setItem(key,old);}catch(_){restored=false;}return {error:restored?'No se pudo aplicar. Configuración anterior restaurada.':'Error de almacenamiento: revisa ambos catálogos antes de scoutar.',restored};}
 }
 function profilesMarkup(list,m){const opts=list.profiles||[];return `<header><div><h2>Perfiles tácticos</h2><p>Biblioteca reutilizable · ${escapeHtml(text(m?.opponent)||'Sin partido activo')}</p></div><button type="button" data-vc222="close">Cerrar</button></header><p>Guarda las combinaciones y llamadas de un equipo. El teclado es opcional y afecta a todo este dispositivo.</p><label>Equipo de origen / destino<select id="vc222-side"><option value="ours">Nuestro equipo</option><option value="opponent">Rival</option></select></label><label>Nombre del perfil<input id="vc222-name" maxlength="80" placeholder="Ej. Cadete masculino · sistema ofensivo"></label><label><input id="vc222-keyboard" type="checkbox"> Incluir / aplicar preferencias de teclado</label><div class="vc222-actions"><button type="button" data-vc222="save">Guardar configuración actual</button></div><hr><label>Perfiles guardados<select id="vc222-pick"><option value="">Seleccionar perfil</option>${opts.map((p,i)=>`<option value="${i}">${escapeHtml(p.name)}</option>`).join('')}</select></label><p id="vc222-summary"></p><div class="vc222-actions"><button type="button" data-vc222="apply"${!profileEligible(m)?' disabled':''}>Aplicar al equipo seleccionado</button><button type="button" data-vc222="export">Exportar JSON</button><button type="button" data-vc222="delete">Eliminar perfil</button></div>${profileEligible(m)?'':'<p>Aplicación bloqueada: selecciona un partido sin puntos ni contactos.</p>'}<label>Intercambio de perfiles (JSON)<textarea id="vc222-json" rows="6" maxlength="50000" spellcheck="false" placeholder="Pega aquí un perfil exportado"></textarea></label><button type="button" data-vc222="import">Importar perfil JSON</button><p id="vc222-message" role="status" aria-live="polite">${escapeHtml(list.error||'Los perfiles no incluyen datos de partido ni vídeo.')}</p>`;}
 let profileMatchId='',profileList=[];
 function profileStorage(){try{return root?.localStorage||null;}catch(_){return null;}}
 function profileMessage(msg){const n=byId('vc222-message');if(n)n.textContent=msg;}
 function openProfiles(){if(!visible()||!doc()?.body)return false;let d=byId('vc222-profiles');if(!d){d=doc().createElement('dialog');d.id='vc222-profiles';d.setAttribute('aria-label','Perfiles tácticos');doc().body.appendChild(d);d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();d.close();}});d.addEventListener('click',e=>{const action=e.target.closest?.('[data-vc222]')?.dataset.vc222;if(action)profileAction(action);});d.addEventListener('change',e=>{if(e.target.id==='vc222-pick'){const p=selectedProfile();byId('vc222-summary').textContent=p?`${p.attacks.split('\n').filter(Boolean).length} combinaciones · ${p.calls.split('\n').filter(Boolean).length} llamadas · ${p.keyboard?'con teclado':'sin teclado'}`:'';}});}
  const m=match(),list=loadProfiles(profileStorage(),root.VC_SCOUT_SPEED_2021);profileMatchId=text(m?.id);profileList=list.profiles||[];d.innerHTML=profilesMarkup(list,m);if(!d.open)d.showModal();return true;}
 function selectedProfile(){const index=byId('vc222-pick')?.value;return index!==''&&/^\d+$/.test(index||'')?profileList[Number(index)]:null;}
 function profileAction(action){const d=byId('vc222-profiles');if(!d?.open)return false;if(action==='close'){d.close();return true;}const speed=root.VC_SCOUT_SPEED_2021,store=profileStorage(),m=match(),side=byId('vc222-side').value,useKeyboard=byId('vc222-keyboard').checked,p=selectedProfile();
  if(action==='export'){if(!p){profileMessage('Selecciona un perfil.');return false;}byId('vc222-json').value=JSON.stringify(p,null,2);byId('vc222-json').select();profileMessage('JSON preparado. Copia el texto para compartirlo.');return true;}
  if(action==='delete'){if(!p||!root.confirm('¿Eliminar el perfil '+p.name+' de la biblioteca?'))return false;const list=loadProfiles(store,speed);if(list.error){profileMessage(list.error);return false;}if(!list.profiles.some(x=>JSON.stringify(x)===JSON.stringify(p))){openProfiles();profileMessage('La biblioteca ha cambiado. Selecciona de nuevo.');return false;}try{store.setItem(PROFILE_KEY,JSON.stringify(list.profiles.filter(x=>x.name!==p.name)));openProfiles();profileMessage('Perfil eliminado. Los partidos no cambian.');return true;}catch(_){profileMessage('No se pudo eliminar.');return false;}}
  if(action==='apply'){if(!p||text(m?.id)!==profileMatchId||!profileEligible(m)){profileMessage('Selecciona un perfil y un partido aún sin contactos.');return false;}if(!root.confirm('¿Sustituir los catálogos de '+(side==='ours'?'nuestro equipo':'rival')+' por '+p.name+'?'+(useKeyboard?' También se reemplaza el teclado de todo el dispositivo.':'')))return false;if(match()!==m){profileMessage('El partido ha cambiado. Abre de nuevo el gestor.');return false;}const fresh=loadProfiles(store,speed);if(fresh.error||!fresh.profiles.some(x=>JSON.stringify(x)===JSON.stringify(p))){profileMessage('La biblioteca ha cambiado. Vuelve a abrir el gestor.');return false;}const v=applyProfile(store,speed,m,side,p,useKeyboard);profileMessage(v.error||'Perfil aplicado. Los datos deportivos no han cambiado.');return !v.error;}
  let v;if(action==='save'){if(text(m?.id)!==profileMatchId){profileMessage('El partido ha cambiado.');return false;}v=profileSnapshot(byId('vc222-name').value,m,side,speed,useKeyboard?readKeyboard():null);}else if(action==='import'){try{v=validateProfile(JSON.parse(byId('vc222-json').value),speed);}catch(_){v={error:'JSON no válido.'};}}else return false;if(v.error){profileMessage(v.error);return false;}let saved=saveProfile(store,speed,v.profile);if(saved.duplicate&&root.confirm('¿Sustituir el perfil guardado '+v.profile.name+'?'))saved=saveProfile(store,speed,v.profile,true);if(saved.error){profileMessage(saved.error);return false;}openProfiles();profileMessage('Perfil guardado en la biblioteca local.');return true;
 }
 function requestDesktop(id){const drawer=byId('v112-video-drawer');return typeof root?.CustomEvent==='function'&&typeof drawer?.dispatchEvent==='function'&&!drawer.dispatchEvent(new root.CustomEvent('vc:desktop-command',{detail:id,cancelable:true}));}
 function runAction(id){if(!Object.hasOwn(ACTIONS,id))return false;
  if(!visible())return false;
  if(id==='setup')return openSetup();
  if(id==='control')return openControl();
  if(id==='keyboard')return openKeyboard();
  if(id==='profiles')return openProfiles();
  if(id==='verify')return openAudit();
  if(id==='videosync')return openSync();
  if(id==='home')return ensureHome();
  if(Object.hasOwn(STUDIO_MODES,id)){
   if(!live()||typeof root?.vc52SetMode!=='function')return false;
   try{return root.vc52SetMode(STUDIO_MODES[id])!==false}catch(_){status('No se pudo cambiar de vista.');return false;}
  }
  if(id==='fullscreen'){
   if(!ensureHome())return false;
   const control=byId('vc212-full');if(!control){status('Pantalla completa no disponible todavía.');return false;}
   control.click();return true;
  }
  if(id==='focus'){if(ensureHome())requestDesktop(id);return focusCode();}
  if(id==='court')return court();
  if(id==='list'){if(!ensureHome())return false;requestDesktop(id);return !!root?.VC_DV_LAYOUT_20241?.focusCodeList?.();}
  if(id==='history'||id==='intelligence')return openWindow(id);
  if(id==='advanced')return openLatestAdvanced();
  if(id==='closeall')return closeAll();
  if(['desktop','showvideo','showscore','showbar'].includes(id)){if(!ensureHome())return false;const handled=requestDesktop(id);if(!handled)status('El escritorio flotante necesita una pantalla más grande.');return handled;}
  if(['balanced','bigvideo','bigcode'].includes(id))return ensureHome()&&(requestDesktop(id)||layout(id));
  if(id==='source'){if(!ensureHome())return false;requestDesktop(id);const details=byId('vc54-video-settings');if(!details)return false;details.open=true;details.scrollIntoView?.({block:'nearest'});return true;}
  if(id==='macros'){if(!ensureHome())return false;const config=byId('vc1645-video')?.querySelector('.vc1645-config-toggle');if(!config)return false;config.click();return true;}
  if(id==='delay'&&ensureHome())requestDesktop(id);
  const functions={open:'v122OpenMatchSwitcher',new:'scoutOpenNewMatch',save:'v117ProSave',backup:'scoutV680DownloadBackup',recovery:'scoutV892OpenRecoveryCenter',lineup:'scoutOpenLineup',changes:'v120OpenChanges',rotation:'v851OpenLineupControl',event:'v120OpenEvent',newset:'v121OpenNewSet',finishset:'v120OpenFinishSet',result:'v120OpenFinalResult',rallyedit:'v857OpenRallyEditor',codes:'v901OpenCodes',cheatsheet:'v841OpenCheatSheet',delay:'v116OpenDelay',review:'v117OpenVideoReview',note:'v851OpenVideoNote',analysis:'v1000GoAnalysis'};
  return functions[id]?safeFunction(functions[id]):false;
 }
 function onClick(event){const nav=byId('vc2023-menubar');const button=event.target.closest?.('[data-vc2023-menu],[data-vc2023-action],[data-vc2023-edit],[data-vc2023-close],[data-vc2023-minimize]');
  if(!button){if(nav&&!nav.contains(event.target))closeMenu();return;}
  if(button.dataset.vc2023Edit!==undefined){
   if(!visible()||!windows.has('history'))return;
   const nums=button.dataset.vc2023Edit.split(':').map(Number),key=historyKeys.get(button);
   if(nums.length!==3||!key||key!==historyFingerprint(match(),...nums)){renderHistory(true);status('El historial ha cambiado. Selecciona de nuevo el contacto.');return;}
   openAdvanced(...nums);return;
  }
  if(button.dataset.vc2023Menu!==undefined){menu(button.dataset.vc2023Menu);return;}
  if(button.dataset.vc2023Close){closeWindow(button.dataset.vc2023Close);return;}
  if(button.dataset.vc2023Minimize){byId(`vc2023-window-${button.dataset.vc2023Minimize}`)?.classList.toggle('vc2023-minimized');return;}
  if(button.dataset.vc2023Action){closeMenu();runAction(button.dataset.vc2023Action);}
 }
 function onKey(e){
  const button=e.target.closest?.('[data-vc2023-menu]'),item=e.target.closest?.('.vc2023-dropdown [data-vc2023-action]');
  if(e.key==='Escape'){if(activeMenu!==''&&item){const trigger=byId('vc2023-menu-'+activeMenu);closeMenu();trigger?.focus();}else closeMenu();return;}
  if(button&&['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();if(activeMenu!==button.dataset.vc2023Menu)menu(button.dataset.vc2023Menu);
   const items=button.parentElement?.querySelectorAll('[data-vc2023-action]');if(items?.length)items[e.key==='ArrowUp'?items.length-1:0].focus();return;
  }
  if(item&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   const items=Array.from(item.parentElement?.querySelectorAll('[data-vc2023-action]')||[]),i=items.indexOf(item);if(i<0)return;
   e.preventDefault();items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
  }
 }
 function layoutComponents(){if(!visible())return;
  const panel=byId('v113-video-code-panel'),dock=byId('vc2021-dock');
  if(panel&&dock&&dock.parentElement!==panel){const entry=panel.querySelector('.v113-video-code-entry');if(entry)entry.insertAdjacentElement('afterend',dock);else panel.append(dock);}
  const view=byId('scout-match-mode');if(panel&&byId('vc1613-board')&&view&&!view.classList.contains('vc2023-ready'))view.classList.add('vc2023-ready');
 }
 function refresh(){if(!mounted||!visible())return false;
  const m=match();if(m&&live()&&typeof root?.vc52SetMode==='function'){
   const key=text(m.id)||'active-object';
   if(initializedFor!==key){if(ensureHome())initializedFor=key;}
  }
  layoutComponents();
  if(windows.has('history'))renderHistory();
  if(windows.has('intelligence'))try{root?.VC_MATCH_INTELLIGENCE_2022?.render?.()}catch(_){}
  return true;
 }
 function boot(){const score=byId('v800-live')?.querySelector('.v800-scoreboard'),shell=byId('v800-shell');if(!score||!shell)return false;
  if(!byId('vc2023-menubar')){
   const tmp=doc().createElement('div');tmp.innerHTML=markup();const nodes=Array.from(tmp.children);
   score.after(...nodes);
  }
  mountSetupEntry();
  mountSync();
  if(!mounted){mounted=true;doc().addEventListener('click',onClick);doc().addEventListener('keydown',onKey);doc().addEventListener('keydown',keyboardKey,true);
   if(root?.MutationObserver){const observer=new root.MutationObserver(refresh);const v=byId('scout-match-mode');if(v)observer.observe(v,{attributes:true,attributeFilter:['class']});observer.observe(shell,{attributes:true,attributeFilter:['data-vc52-mode']});}
   if(typeof root?.setInterval==='function')clock=root.setInterval(()=>{if(visible()&&!doc().hidden)refresh()},2500);
   doc().addEventListener?.('visibilitychange',()=>{if(!doc().hidden)refresh()});
  }
  refresh();return true;
 }
 function diagnostics(){return {version:VERSION,mounted,active:visible(),mode:byId('v800-shell')?.dataset?.vc52Mode||null,windows:[...windows.keys()],menu:activeMenu,video:!!byId('v800-live-video'),code:!!byId('v113-video-code'),zoneBoard:!!byId('vc1613-board'),score:!!byId('v800-score-us'),deviceCount:!!byId('vc52-peer-count'),timer:!!clock};}
 return {VERSION,MENUS,ALLOWED_WINDOWS,collectHistory,historyFingerprint,setupSnapshot,setupMarkup,controlSnapshot,controlMarkup,canOpenChange,normalizeKeyboard,completeDraft,parseMatchCommand,substitutionTarget,commandPreview,commandOptions,returnChange,initialPositions,keyboardMarkup,rallyAudit,auditMarkup,auditFingerprint,auditStep,auditGradeProposal,syncContext,syncRows,syncCapture,syncProposal,profileEligible,validateProfile,profileSnapshot,loadProfiles,saveProfile,applyProfile,profilesMarkup,markup,boot,refresh,openWindow,closeWindow,closeAll,runAction,ensureHome,diagnostics};
});
