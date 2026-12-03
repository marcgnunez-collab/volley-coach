
/* Volley Coach V15.2.8 · Gestión de scoutings (sin cambios en motor nube V15.2.6).
   Se integra en el HTML estable, sin instalar otros motores de sincronización. */
(()=>{
'use strict';
if(window.VC_MANAGE_SCOUTS_1527)return;
const byId=id=>document.getElementById(id),list=v=>Array.isArray(v)?v:[],copy=v=>JSON.parse(JSON.stringify(v));
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>new Date().toISOString();
let teamId='',busy=false,localArchived=[];
function activeTeams(){return typeof equiposData==='object'&&equiposData?equiposData:{}}
function team(){return activeTeams()[teamId]||{}}
function tombed(id){return list(team().v956DeletedScoutIds).some(x=>Number(x?.id??x)===Number(id))}
function currentMatch(id){return list(team().scoutingMatches).find(m=>Number(m?.id)===Number(id))||null}
function getUser(){try{return cloudUser?.id||'local'}catch(_){return 'local'}}
function mark(reason){
 try{window.VC_V962_CLOUD_EFFICIENT?.markDirty?.('management:'+reason)}catch(err){console.warn('Cloud sync scheduling',err)}
}
async function backup(teamId,m,reason){
 // Durable and independent of the current app localStorage quota.
 const key=[getUser(),teamId,String(m.id),Date.now(),reason].join(':');
 await new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(Error('IndexedDB no disponible'));return}
  const req=indexedDB.open('VolleyCoachScoutManagementV1527',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('copies'))req.result.createObjectStore('copies',{keyPath:'key'})};
  req.onerror=()=>reject(req.error||Error('No se pudo abrir la copia protegida'));
  req.onsuccess=()=>{const db=req.result;try{
   const tx=db.transaction('copies','readwrite');
   tx.objectStore('copies').put({key,user:getUser(),team:teamId,id:Number(m.id),match:copy(m),reason,savedAt:now()});
   tx.oncomplete=()=>{db.close();resolve()};
   tx.onerror=()=>{db.close();reject(tx.error||Error('Copia fallida'))};
   tx.onabort=()=>{db.close();reject(tx.error||Error('Copia interrumpida'))};
  }catch(e){db.close();reject(e)}};
 });
}
async function archived(){
 return new Promise(resolve=>{
  if(!window.indexedDB){resolve([]);return}
  const req=indexedDB.open('VolleyCoachScoutManagementV1527',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('copies'))req.result.createObjectStore('copies',{keyPath:'key'})};
  req.onerror=()=>resolve([]);
  req.onsuccess=()=>{const db=req.result;try{
   const tx=db.transaction('copies','readonly'),query=tx.objectStore('copies').getAll();
   query.onsuccess=()=>{const rows=list(query.result).filter(x=>x.user===getUser());db.close();resolve(rows)};
   query.onerror=()=>{db.close();resolve([])};
  }catch(_){db.close();resolve([])}};
 });
}
async function save(teamId,reason){
 if(typeof guardarEstadoLocalSinCloud!=='function')throw Error('Guardado local no disponible');
 guardarEstadoLocalSinCloud();
 mark(reason);
 try{window.MatchState?.sync?.('management:'+reason)}catch(_){}
}
function ensure(){
 const grid=document.querySelector('#v11-management .v11-management-grid');
 if(!grid)return false;
 if(!byId('vc1527-open')){
  const btn=document.createElement('button');btn.id='vc1527-open';btn.type='button';
  btn.innerHTML='<span>▤</span><div><b>Scoutings</b><small>Reabrir, eliminar y recuperar partidos</small></div><strong>→</strong>';
  btn.onclick=()=>void open();grid.append(btn);
 }
 if(byId('vc1527-modal'))return true;
 const css=document.createElement('style');css.textContent=`
 #vc1527-modal{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;background:#061b2eaa;padding:12px}
 #vc1527-modal.open{display:flex}#vc1527-pane{width:min(1050px,99vw);max-height:90vh;background:#fff;color:#173049;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #0005;font:13px Arial}
 #vc1527-head,#vc1527-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 17px;border-bottom:1px solid #dce4eb}
 #vc1527-head{justify-content:space-between}#vc1527-head h3{margin:0;font:800 19px Arial}#vc1527-body{overflow:auto;padding:16px}
 .vc1527-row{border:1px solid #dce4eb;border-radius:9px;padding:12px;margin-bottom:9px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
 .vc1527-row small{display:block;color:#667d8d;margin-top:5px}.vc1527-buttons{display:flex;gap:6px;flex-wrap:wrap}
 .vc1527-buttons button,#vc1527-bar button{font-size:12px!important;padding:9px!important;text-transform:none!important}
 .vc1527-note{background:#f3f7fa;padding:10px;border-radius:8px;margin:10px 0;line-height:1.5}
 @media(max-width:650px){#vc1527-pane{max-height:95vh}.vc1527-row{display:block}.vc1527-buttons{margin-top:10px}}
 `;document.head.append(css);
 const modal=document.createElement('div');modal.id='vc1527-modal';modal.innerHTML=`
 <section id="vc1527-pane" role="dialog" aria-modal="true" aria-label="Gestión de scoutings">
 <header id="vc1527-head"><h3>Gestión de scoutings</h3><button class="ghost" id="vc1527-close">Cerrar</button></header>
 <div id="vc1527-bar"><label>Equipo <select id="vc1527-team"></select></label><button class="ghost" id="vc1527-refresh">Actualizar</button><button class="ghost" id="vc1527-export">Exportar datos</button><small id="vc1527-sync-status"></small></div>
 <div id="vc1527-body"></div></section>`;
 document.body.append(modal);
 byId('vc1527-close').onclick=close;
 modal.addEventListener('click',e=>{if(e.target===modal)close()});
 byId('vc1527-team').onchange=e=>{teamId=e.target.value;void refresh()};
 byId('vc1527-refresh').onclick=()=>void refresh();
 byId('vc1527-export').onclick=()=>{
  try{const state=estadoLocal(),blob=new Blob([JSON.stringify({exportedAt:now(),version:'15.2.7',state},null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='VolleyCoach_respaldo_'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
  catch(e){alert('Error al exportar: '+String(e?.message||e))}
 };
 byId('vc1527-body').addEventListener('click',handleClick);
 return true;
}
function allRows(){
 const t=team(),rows=new Map();
 list(t.scoutingMatches).forEach(m=>{if(m?.id!=null&&!tombed(m.id))rows.set(String(m.id),{match:m,kind:'current'})});
 list(t.scoutingRecycleBin).forEach(x=>{const m=x?.match;if(m?.id!=null&&!rows.has(String(m.id)))rows.set(String(m.id),{match:m,kind:'recycle'})});
 localArchived.filter(x=>x.team===teamId).forEach(x=>{const m=x?.match;if(m?.id!=null&&!rows.has(String(m.id)))rows.set(String(m.id),{match:m,kind:'backup'})});
 return [...rows.values()].sort((a,b)=>String(b.match.updatedAt||b.match.date||'').localeCompare(String(a.match.updatedAt||a.match.date||'')));
}
function paint(){
 const host=byId('vc1527-body');if(!host)return;
 const rows=allRows(),d=window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{};
 byId('vc1527-sync-status').textContent=d.lastSyncError?('Error nube: '+String(d.lastSyncError).slice(0,160)):d.connected?(d.dirty?'Cambios pendientes: pulsa Nube y comprueba la cuenta':'Nube conectada · verifica la última subida'):'Solo guardado local · entra en la nube con tu cuenta';
 host.innerHTML=`<div class="vc1527-note">Puedes consultar y reabrir partidos finalizados. Antes de eliminar uno se guarda una copia protegida. Recuperar crea un nuevo scouting; el borrado original no se deshace. Los cambios se guardan localmente y se envían mediante la sincronización habitual.</div>
 ${rows.map(x=>{const m=x.match,id=String(m.id),current=x.kind==='current';const desc=current?(m.status==='finished'?'Finalizado':'Guardado / en curso'):'Copia recuperable';return `<article class="vc1527-row"><div><b>${safe(m.date||'Sin fecha')} · ${safe(m.opponent||'Rival')}</b><small>${safe(teamId)} · ID ${safe(id)} · ${desc} · ${list(m.sets).length} sets</small></div><div class="vc1527-buttons">${current?`<button class="ghost" data-act="view" data-id="${safe(id)}">Abrir</button>${m.status==='finished'?`<button class="primary" data-act="reopen" data-id="${safe(id)}">Reabrir</button>`:''}<button class="danger" data-act="delete" data-id="${safe(id)}">Eliminar</button>`:`<button class="primary" data-act="restore" data-id="${safe(id)}">Recuperar copia</button>`}</div></article>`}).join('')||'<p>No hay scoutings en este equipo.</p>'}`;
}
async function refresh(){localArchived=await archived();paint()}
function close(){byId('vc1527-modal')?.classList.remove('open')}
async function open(){if(!ensure())return;const teams=Object.keys(activeTeams()).filter(k=>!!(typeof EQUIPOS==='undefined'||EQUIPOS[k]));const keys=teams.length?teams:Object.keys(typeof EQUIPOS==='undefined'?{}:EQUIPOS);
 teamId=keys.includes(String(equipoActivo))?String(equipoActivo):keys[0]||'';
 const sel=byId('vc1527-team');sel.innerHTML=keys.map(k=>`<option value="${safe(k)}">${safe(typeof EQUIPOS==='undefined'?k:EQUIPOS[k]?.nombre||k)}</option>`).join('');sel.value=teamId;
 byId('vc1527-modal').classList.add('open');await refresh();
}
async function selectTeam(){
 if(teamId===String(equipoActivo))return;
 if(typeof cambiarEquipo!=='function')throw Error('No se puede cambiar de equipo');
 cambiarEquipo(teamId);
 if(String(equipoActivo)!==teamId)throw Error('No se ha cambiado al equipo del scouting');
}
async function viewMatch(id){
 await selectTeam();close();
 if(!window.MatchState?.select)throw Error('El selector de scoutings no está disponible');
 await window.MatchState.select(id,{saveCurrent:true,openWorkspace:true});
}
async function mutate(id,action,match){
 if(action==='view'){await viewMatch(id);return}
 if(action==='delete'){
  if(!confirm('¿Eliminar este scouting? Guardaremos una copia protegida y se sincronizará la eliminación con los otros dispositivos.'))return;
  await window.scoutV902Flush?.();
  const m=currentMatch(id);if(!m)throw Error('No se encuentra el scouting activo');
  await backup(teamId,m,'before-delete');
  const t=team(),before=copy(t);
  try{
   const archive=copy(m);
   t.scoutingRecycleBin=list(t.scoutingRecycleBin).filter(x=>Number(x?.match?.id)!==id);
   t.scoutingRecycleBin.push({match:archive,archivedAt:now()});
   const listTomb=list(t.v956DeletedScoutIds).filter(x=>Number(x?.id??x)!==id);
   // Permanent tombstone for this ID. Recovery uses a new ID.
   listTomb.push({id,at:Number.MAX_SAFE_INTEGER});t.v956DeletedScoutIds=listTomb;
   t.scoutingMatches=list(t.scoutingMatches).filter(x=>Number(x?.id)!==id);
   if(Number(t.scoutingActiveId)===id)t.scoutingActiveId=null;
   if(teamId===String(equipoActivo))window.VC_SCOUT_VIDEO_BRIDGE?.replaceMatches?.(t.scoutingMatches,t.scoutingActiveId);
   await save(teamId,'delete');
  }catch(e){activeTeams()[teamId]=before;if(teamId===String(equipoActivo))window.VC_SCOUT_VIDEO_BRIDGE?.replaceMatches?.(before.scoutingMatches,before.scoutingActiveId);throw e}
 }else if(action==='reopen'){
  if(!confirm('¿Reabrir este scouting finalizado para editarlo? Se conservarán sus rallies y sets.'))return;
  await selectTeam();
  const m=currentMatch(id);if(!m)throw Error('Scouting no encontrado');
  await backup(teamId,m,'before-reopen');
  const t=team(),before=copy(m);
  try{
   m.status='live';m.endedAt=null;m.reopenedAt=now();m.updatedAt=now();
   const live=window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()?.find(x=>Number(x.id)===id);
   if(live&&live!==m){live.status='live';live.endedAt=null;live.reopenedAt=m.reopenedAt;live.updatedAt=m.updatedAt}
   await window.MatchState?.select?.(id,{saveCurrent:true,openWorkspace:true});
   await save(teamId,'reopen');
   window.showView?.('scout-workspace-v900',window.botonVista?.('scout-workspace-v900')||null);
   try{window.VC_V123?.render?.();window.v119RefreshPro?.()}catch(_){}
   close();
  }catch(e){Object.assign(m,before);throw e}
 }else if(action==='restore'){
  if(!confirm('¿Recuperar esta copia como un scouting NUEVO? El original eliminado se conservará en el archivo.'))return;
  await backup(teamId,match,'before-restore');
  const t=team(),before=copy(t);
  try{
   const restored=copy(match),used=new Set([...list(t.scoutingMatches),...list(t.v956DeletedScoutIds)].map(x=>Number(x?.match?.id??x?.id??x)));
   let next=Date.now();while(used.has(next))next++;
   restored.restoredFromId=Number(restored.id);restored.id=next;restored.restoredAt=now();restored.updatedAt=now();
   t.scoutingMatches=[...list(t.scoutingMatches),restored];
   if(teamId===String(equipoActivo))window.VC_SCOUT_VIDEO_BRIDGE?.replaceMatches?.(t.scoutingMatches,t.scoutingActiveId);
   await save(teamId,'restore');
  }catch(e){activeTeams()[teamId]=before;if(teamId===String(equipoActivo))window.VC_SCOUT_VIDEO_BRIDGE?.replaceMatches?.(before.scoutingMatches,before.scoutingActiveId);throw e}
 }
}
async function handleClick(e){
 const btn=e.target.closest('button[data-act]');if(!btn||busy)return;
 const id=Number(btn.dataset.id),action=btn.dataset.act,row=allRows().find(x=>Number(x.match.id)===id);
 if(!row)return;busy=true;btn.disabled=true;
 try{await mutate(id,action,row.match);if(action!=='view'&&action!=='reopen')await refresh()}
 catch(err){alert('No se ha completado la operación: '+String(err?.message||err));console.warn('VC1527 Gestion',err)}
 finally{busy=false;btn.disabled=false}
}
async function importCSVMatches(targetTeam,matches){
 if(!Array.isArray(matches)||!matches.length||matches.length>40)throw Error('Cantidad de scoutings no válida');
 targetTeam=String(targetTeam||'');
 const t=activeTeams()[targetTeam];if(!t)throw Error('Equipo de destino no encontrado');
 // Conservar las copias de partida en IndexedDB antes de aplicar ningún cambio.
 for(const m of matches){
  if(!m||!Array.isArray(m.sets)||!m.sets.length||!m.sets.some(s=>list(s.rallies).some(r=>list(r.actions).length)))throw Error('Hay un scouting vacío o sin acciones');
  await backup(targetTeam,m,'csv-original-before-import');
 }
 const old=copy(t.scoutingMatches||[]),oldActive=t.scoutingActiveId;
 const ids=new Set([...list(t.scoutingMatches),...list(t.v956DeletedScoutIds)].map(x=>Number(x?.match?.id??x?.id??x)));
 const prepared=[];
 for(const raw of matches){
  const m=copy(raw);
  let id=Date.now()+Math.floor(Math.random()*1e7);
  while(ids.has(id))id++;
  ids.add(id);
  m.id=id;
  m.status='finished'; // CSV no incluye todo el estado del juego; abrir en modo lectura.
  m.updatedAt=now();
  // El normalizador principal construye la estructura que consumen las estadísticas.
  prepared.push(typeof scoutNormalizeMatch==='function'?scoutNormalizeMatch(m):m);
 }
 try{
  t.scoutingMatches=[...old,...prepared];
  if(String(equipoActivo)===targetTeam)window.VC_SCOUT_VIDEO_BRIDGE?.replaceMatches?.(t.scoutingMatches,oldActive);
  if(typeof guardarEstadoLocalSinCloud!=='function')throw Error('Guardado local no disponible');
  guardarEstadoLocalSinCloud();
  mark('csv-import');
  try{window.MatchState?.sync?.('management:csv-import')}catch(_){}
  return prepared.length;
 }catch(err){
  t.scoutingMatches=old;t.scoutingActiveId=oldActive;
  if(String(equipoActivo)===targetTeam)window.VC_SCOUT_VIDEO_BRIDGE?.replaceMatches?.(old,oldActive);
  throw err;
 }
}
window.VC_MANAGE_SCOUTS_1527={version:'15.2.8',open,refresh,importCSVMatches,diagnostics:()=>({teams:Object.keys(activeTeams()).length,active:String(equipoActivo),connected:!!window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.().connected})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ensure,{once:true});else ensure();
})();

