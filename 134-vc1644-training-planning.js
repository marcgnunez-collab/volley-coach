/* VC20719_SOURCE_BEGIN:133-vc1643-training-pro.js */
/* Volley Coach V16.4.3 · Training Pro 3.0
   Session preparation workspace. Reads the existing session/catalog without altering
   their persistence or PDF formats. Adds exercises only through añadirASesion(). */
(()=>{
'use strict';
if(window.VC_TRAINING_PRO_1643)return;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=v=>Array.isArray(v)?v:[];
const stages=[['activacion','Activación'],['tecnica','Técnica'],['especifico','Específico'],['aplicado','Juego aplicado'],['juego','Juego real']];
const aliases={controles:'tecnica',analiticos:'tecnica',especificos:'especifico',desarrollo:'aplicado',reducidos:'aplicado'};
const validStages=new Set(stages.map(([k])=>k));
function skills(e){
 const raw=Array.isArray(e?.fundamentos)?e.fundamentos:Array.isArray(e?.fundamento)?e.fundamento:typeof e?.fundamento==='string'?[e.fundamento]:[];
 return [...new Set(raw.map(x=>String(x||'').trim()).filter(Boolean))];
}
function minutes(e){const n=Number(e?.tiempo);return Number.isFinite(n)&&n>0?n:0}
function naturalStage(e){
 if(e?.fase==='Calentamiento')return 'activacion';
 if(e?.tipo==='Analítico'||skills(e).includes('Control'))return 'tecnica';
 if(e?.tipo==='Puesta en juego'||e?.tipo==='Juego reducido')return 'aplicado';
 if(e?.tipo==='Juego')return 'juego';
 return 'especifico';
}
function readModel(raw){
 const ids=arr(raw?.ids),catalog=arr(raw?.catalog),meta=raw?.meta&&typeof raw.meta==='object'?raw.meta:{};
 const byId=new Map(catalog.filter(e=>e&&e.id!=null).map(e=>[String(e.id),e]));
 const exercises=[],missingIds=[];
 for(const id of ids){const e=byId.get(String(id));if(e)exercises.push({...e,sessionStage:String(meta.seccionesEjercicios?.[String(id)]||'')});else missingIds.push(String(id))}
 const rows=stages.map(([id,label])=>({id,label,exercises:[],minutes:0}));
 const stageMap=new Map(rows.map(r=>[r.id,r]));
 const skillMinutes=new Map(),materialSet=new Set(),intensityMinutes=new Map();
 let total=0,unclassified=0,zeroTime=0,missingSkills=0;
 for(const e of exercises){
  const t=minutes(e),fs=skills(e),override=aliases[e.sessionStage]||e.sessionStage;
  const stage=validStages.has(override)?override:naturalStage(e);
  const group=stageMap.get(stage);group.exercises.push(e);group.minutes+=t;
  total+=t;
  if(!t)zeroTime++;
  if(!fs.length){missingSkills++;unclassified+=t}else for(const f of fs)skillMinutes.set(f,(skillMinutes.get(f)||0)+t/fs.length);
  if(String(e.material||'').trim())for(const token of String(e.material).split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean))materialSet.add(token);
  const intensity=String(e.intensidad||'Sin indicar');intensityMinutes.set(intensity,(intensityMinutes.get(intensity)||0)+t);
 }
 const target=Number(meta.duracionObjetivo),goal=Number.isFinite(target)&&target>0?target:0;
 const attended=Number(meta.jugadores),numberAttending=Number.isFinite(attended)&&attended>0?attended:0;
 const rosterIds=arr(meta.playerIds).filter(v=>v!==''&&v!=null);
 const checks=[
  {id:'objective',label:'Objetivo principal definido',ok:!!String(meta.objetivo||'').trim()},
  {id:'duration',label:'Duración objetivo indicada',ok:goal>0},
  {id:'exercises',label:'Hay ejercicios en la sesión',ok:exercises.length>0},
  {id:'times',label:'Todos los ejercicios tienen duración',ok:exercises.length>0&&zeroTime===0},
  {id:'skills',label:'Todos los ejercicios tienen fundamentos',ok:exercises.length>0&&missingSkills===0},
  {id:'roster',label:'Participantes indicados',ok:rosterIds.length>0||numberAttending>0}
 ];
 const focus=[...skillMinutes].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'es'));
 const planned=arr(raw?.planned),done=arr(raw?.done);
 return {team:String(raw?.team||meta.equipo||'Equipo'),date:String(meta.fecha||''),goal,total,delta:goal?total-goal:null,
  count:exercises.length,objective:String(meta.objetivo||''),rosterCount:rosterIds.length||numberAttending,
  planCount:planned.length,historyCount:done.length,stages:rows,exercises,missingIds,zeroTime,missingSkills,
  focus,unclassified,materials:[...materialSet].sort((a,b)=>a.localeCompare(b,'es')),
  intensities:[...intensityMinutes].sort((a,b)=>b[1]-a[1]),checks,ready:checks.filter(x=>x.ok).length,catalog};
}
function takeSnapshot(){
 // The core training script declares these in the global classic-script scope.
 // Read them directly: never clone, reassign or persist their values.
 if(typeof sesionActual==='undefined'||typeof baseDeDatos==='undefined'||typeof meta==='undefined')return null;
 return readModel({ids:sesionActual,catalog:baseDeDatos,meta,team:typeof EQUIPOS!=='undefined'?EQUIPOS[equipoActivo]?.nombre:'',
  planned:typeof planificacion!=='undefined'?planificacion:[],done:typeof historial!=='undefined'?historial:[]});
}
let root=null,observer=null,renderQueued=false,lastSnapshot=null;
function formatMin(n){return Number(n).toLocaleString('es-ES',{maximumFractionDigits:1})}
function metric(label,value,sub){return `<div class="vc1643-metric"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(sub)}</small></div>`}
function renderSummary(){
 if(!root)return;
 const model=takeSnapshot();if(!model){$('vc1643-status').textContent='El núcleo de entrenamiento todavía no está disponible.';return}
 lastSnapshot=model;
 const durationText=model.goal?`${formatMin(model.total)} / ${formatMin(model.goal)} min`:`${formatMin(model.total)} min`;
 const deltaText=model.delta==null?'Define duración objetivo':model.delta>0?`${formatMin(model.delta)} min por encima del objetivo`:model.delta<0?`${formatMin(-model.delta)} min pendientes hasta el objetivo`:'Duración prevista alcanzada';
 $('vc1643-summary').innerHTML=`${metric('Tiempo previsto',durationText,deltaText)}${metric('Ejercicios',model.count,`${model.stages.filter(s=>s.exercises.length).length} fases con trabajo`)}${metric('Fundamentos',model.focus.length,model.missingSkills?`${model.missingSkills} sin clasificar`:'Cobertura completa')}${metric('Preparación',`${model.ready}/${model.checks.length}`,model.ready===model.checks.length?'Campos básicos completos':'Revisa las indicaciones')}`;
 $('vc1643-context').textContent=`${model.team} · ${model.date||'Sin fecha'} · ${model.rosterCount?model.rosterCount+' participantes indicados':'Participantes pendientes'}`;
 const phaseMax=Math.max(1,model.total);
 $('vc1643-phases').innerHTML=model.stages.map(s=>`<button type="button" class="vc1643-phase" data-action="phase" data-id="${s.id}" ${s.exercises.length?'':'disabled'}><span><b>${esc(s.label)}</b><small>${s.exercises.length} ej. · ${formatMin(s.minutes)} min</small></span><span class="vc1643-track"><i style="width:${Math.max(0,Math.min(100,s.minutes/phaseMax*100))}%"></i></span></button>`).join('');
 const max=Math.max(1,...model.focus.map(x=>x[1]));
 $('vc1643-focus').innerHTML=model.focus.length?model.focus.map(([name,mins])=>`<div class="vc1643-focusrow"><span>${esc(name)}</span><span class="vc1643-track"><i style="width:${Math.min(100,mins/max*100)}%"></i></span><strong>${formatMin(mins)} min</strong></div>`).join(''):'<p class="vc1643-muted">Añade ejercicios con fundamentos para calcular su distribución.</p>';
 const missing=model.checks.filter(c=>!c.ok);
 $('vc1643-checks').innerHTML=missing.length?missing.map(c=>`<button class="vc1643-task" type="button" data-action="task" data-id="${esc(c.id)}"><span class="vc1643-taskmark">!</span><span>${esc(c.label)}</span><b>Revisar</b></button>`).join(''):'<p class="vc1643-ok">Los seis campos básicos de preparación están completados.</p>';
 if(model.missingIds.length) $('vc1643-checks').insertAdjacentHTML('beforeend',`<p class="vc1643-alert">${model.missingIds.length} ejercicios no encontrados en la biblioteca. Revisa los datos antes de finalizar.</p>`);
 $('vc1643-materials').innerHTML=model.materials.length?model.materials.map(m=>`<span>${esc(m)}</span>`).join(''):'<span>Sin material indicado en los ejercicios</span>';
 $('vc1643-status').textContent='Lectura de la sesión actual · sin modificar los datos guardados';
 renderLibrary();
}
function renderLibrary(){
 if(!root)return;
 const model=lastSnapshot;if(!model)return;
 const q=String($('vc1643-search')?.value||'').toLocaleLowerCase('es-ES').trim();
 const present=new Set(model.exercises.map(e=>String(e.id)));
 const pool=model.catalog.filter(e=>e&&e.id!=null&&!present.has(String(e.id)));
 let matches=pool;
 if(q)matches=pool.filter(e=>[e.nombre,e.objetivo,e.descripcion,...skills(e)].join(' ').toLocaleLowerCase('es-ES').includes(q));
 else matches=[...pool].sort((a,b)=>Number(!!b.favorito)-Number(!!a.favorito)||String(a.nombre||'').localeCompare(String(b.nombre||''),'es'));
 const shown=matches.slice(0,6);
 $('vc1643-results').innerHTML=shown.map(e=>`<div class="vc1643-libraryrow"><div><b>${esc(e.nombre||'Ejercicio')}</b><small>${formatMin(minutes(e))} min · ${esc(skills(e).join(' + ')||'Sin fundamento')} ${e.favorito?'· Favorito':''}</small></div><button type="button" data-action="add" data-id="${esc(String(e.id))}" aria-label="Añadir ${esc(e.nombre||'ejercicio')} a la sesión">Añadir</button></div>`).join('')||`<p class="vc1643-muted">${q?'No hay coincidencias en la biblioteca.':'Todos los ejercicios disponibles están en la sesión.'}</p>`;
 $('vc1643-match-count').textContent=`${matches.length} disponibles`;
}
function activate(action,id){
 switch(action){
  case 'phase':{const target=$('stage-'+id);if(target)target.scrollIntoView({behavior:'smooth',block:'start'});break}
  case 'task':{
   const targetMap={objective:'sesion-objetivo',duration:'sesion-duracion-objetivo',roster:'session-roster-summary',exercises:'vc1643-search',times:'lista-sesion',skills:'lista-sesion'};
   const el=$(targetMap[id]);if(el){if(id==='roster'){const r=el.closest('details');if(r)r.open=true}el.scrollIntoView({behavior:'smooth',block:'center'});if(['objective','duration','exercises'].includes(id))el.focus?.()}break;
  }
  case 'add':{
   const model=lastSnapshot,match=model?.catalog.find(e=>String(e.id)===String(id));
   if(!match||model.exercises.some(e=>String(e.id)===String(id)))return;
   if(typeof añadirASesion==='function')añadirASesion(match.id);scheduleRefresh();break;
  }
  case 'library':if(typeof abrirBibliotecaNormal==='function')abrirBibliotecaNormal(typeof botonVista==='function'?botonVista('ejercicios'):null);break;
  case 'plan':if(typeof guardarSesionEnPlanificacion==='function')guardarSesionEnPlanificacion(false);break;
  case 'pdf':{
   const existing=document.querySelector('#entrenamiento .session-action-primary button.primary');if(existing)existing.click();break;
  }
  case 'template':if(typeof abrirModalPlantillas==='function')abrirModalPlantillas('usar');break;
 }
}
function scheduleRefresh(){
 if(renderQueued)return;renderQueued=true;
 const raf=typeof requestAnimationFrame==='function'?requestAnimationFrame:fn=>Promise.resolve().then(fn);
 raf(()=>{renderQueued=false;try{renderSummary()}catch(err){console.warn('Training Pro 3.0',err);if($('vc1643-status'))$('vc1643-status').textContent='No se ha podido actualizar el panel; la sesión original sigue disponible.'}});
}
function mount(){
 if(root)return true;
 const view=$('entrenamiento'),before=view?.querySelector('.session-workspace');if(!view||!before)return false;
 const style=document.createElement('style');style.id='vc1643-training-style';style.textContent=CSS;document.head.appendChild(style);
 root=document.createElement('section');root.id='vc1643-training-pro';root.className='vc1643-shell';
 root.innerHTML=`<div class="vc1643-hero"><div><span>TRAINING PRO · V16.4.3</span><h3>Preparación de la sesión</h3><p id="vc1643-context">Cargando datos del equipo…</p></div><div class="vc1643-actions"><button type="button" data-action="library">Biblioteca</button><button type="button" data-action="template">Plantillas</button><button type="button" data-action="plan">Guardar planificación</button><button type="button" class="vc1643-primary" data-action="pdf">PDF original</button></div></div>
 <div class="vc1643-content"><div id="vc1643-summary" class="vc1643-metrics"></div><div class="vc1643-grid"><div class="vc1643-card"><div class="vc1643-cardhead"><h4>Fases del entrenamiento</h4><small>Selecciona una fase para ir a sus ejercicios</small></div><div id="vc1643-phases" class="vc1643-phases"></div></div><div class="vc1643-card"><div class="vc1643-cardhead"><h4>Distribución por fundamento</h4><small>Minutos equivalentes repartidos entre los fundamentos de cada ejercicio</small></div><div id="vc1643-focus" class="vc1643-focus"></div></div></div>
 <div class="vc1643-grid vc1643-bottom"><div class="vc1643-card"><div class="vc1643-cardhead"><h4>Preparación y material</h4><small>Puntos pendientes antes de iniciar la sesión</small></div><div id="vc1643-checks" class="vc1643-checks"></div><div class="vc1643-material-title">Material previsto</div><div id="vc1643-materials" class="vc1643-materials"></div></div><div class="vc1643-card"><div class="vc1643-cardhead"><h4>Añadir desde la biblioteca</h4><small>Utiliza el botón de añadir original, sin duplicar ejercicios</small></div><div class="vc1643-search"><input type="search" id="vc1643-search" placeholder="Buscar por nombre o fundamento…" aria-label="Buscar ejercicios en la biblioteca"><span id="vc1643-match-count"></span></div><div id="vc1643-results" class="vc1643-results"></div></div></div><p id="vc1643-status" class="vc1643-status"></p></div>`;
 before.parentNode.insertBefore(root,before);
 root.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&root.contains(b))activate(b.dataset.action,b.dataset.id||'')});
 $('vc1643-search').addEventListener('input',renderLibrary);
 const list=$('lista-sesion');if(list&&typeof MutationObserver!=='undefined'){
  observer=new MutationObserver(scheduleRefresh);observer.observe(list,{childList:true,subtree:false});
 }
 const teamLabel=$('team-active-name');if(teamLabel&&typeof MutationObserver!=='undefined'){
  new MutationObserver(scheduleRefresh).observe(teamLabel,{childList:true,subtree:true,characterData:true});
 }
 view.addEventListener('input',e=>{if(!root.contains(e.target))scheduleRefresh()});
 view.addEventListener('change',e=>{if(!root.contains(e.target))scheduleRefresh()});
 scheduleRefresh();return true;
}
const CSS=`
#vc1643-training-pro,#vc1643-training-pro *{box-sizing:border-box}
#vc1643-training-pro{margin:14px 0 20px;font:500 12px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#1d3a54;border:1px solid #d5e3ed;border-radius:16px;overflow:hidden;background:#f5f9fc;box-shadow:0 5px 20px rgba(16,46,71,.06)}
#vc1643-training-pro .vc1643-hero{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:13px;padding:18px 20px;background:linear-gradient(115deg,#102e49,#1f5f86);color:#fff}
#vc1643-training-pro .vc1643-hero span{display:block;color:#98d4f4;font-weight:900;letter-spacing:.1em;font-size:10px}
#vc1643-training-pro .vc1643-hero h3{margin:2px 0!important;font:850 19px/1.25 system-ui!important;color:#fff!important}
#vc1643-training-pro .vc1643-hero p{margin:3px 0 0;color:#d5e6f1;font-size:11px}
#vc1643-training-pro .vc1643-actions{display:flex;flex-wrap:wrap;gap:6px}
#vc1643-training-pro button{font:750 11px system-ui;min-height:34px;border-radius:8px;cursor:pointer}
#vc1643-training-pro button:focus-visible,#vc1643-training-pro input:focus-visible{outline:3px solid #78bdf0;outline-offset:2px}
#vc1643-training-pro .vc1643-actions button{border:1px solid #7097b0;background:#244f70;color:#fff;padding:8px 11px}
#vc1643-training-pro .vc1643-actions .vc1643-primary{background:#fff;color:#164a71;border-color:#fff}
#vc1643-training-pro .vc1643-content{padding:15px;display:grid;gap:13px}
#vc1643-training-pro .vc1643-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
#vc1643-training-pro .vc1643-metric{display:grid;gap:3px;min-width:0;background:#fff;border:1px solid #dce7ee;border-radius:10px;padding:12px}
#vc1643-training-pro .vc1643-metric>span{font-size:10px;color:#60809a;font-weight:800;text-transform:uppercase}
#vc1643-training-pro .vc1643-metric>strong{font-size:21px;color:#123c5a;line-height:1.2;font-variant-numeric:tabular-nums}
#vc1643-training-pro .vc1643-metric>small{font-size:10px;color:#6a879b;line-height:1.4}
#vc1643-training-pro .vc1643-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#vc1643-training-pro .vc1643-card{min-width:0;background:#fff;border:1px solid #dbe7ef;border-radius:12px;padding:15px}
#vc1643-training-pro .vc1643-cardhead{margin-bottom:12px}
#vc1643-training-pro .vc1643-card h4{margin:0 0 3px!important;color:#173c59!important;font:850 14px system-ui!important}
#vc1643-training-pro .vc1643-cardhead small{font-size:10px;color:#738b9e}
#vc1643-training-pro .vc1643-phases,#vc1643-training-pro .vc1643-focus{display:grid;gap:8px}
#vc1643-training-pro .vc1643-phase{border:1px solid #e1eaf1;background:#f9fcff;display:grid;grid-template-columns:minmax(120px,1fr) minmax(60px,1.1fr);gap:10px;text-align:left;align-items:center;padding:8px 10px;color:#264e69}
#vc1643-training-pro .vc1643-phase:disabled{opacity:.5;cursor:default}
#vc1643-training-pro .vc1643-phase span:first-child{display:grid;gap:1px}
#vc1643-training-pro .vc1643-phase b{font-size:11px}
#vc1643-training-pro .vc1643-phase small{font-size:10px;color:#738ea0}
#vc1643-training-pro .vc1643-track{display:block;height:8px;border-radius:8px;overflow:hidden;background:#e3eef5}
#vc1643-training-pro .vc1643-track i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#347ca7,#175780)}
#vc1643-training-pro .vc1643-focusrow{display:grid;grid-template-columns:minmax(84px,1fr) minmax(60px,1.4fr) 55px;gap:8px;align-items:center;font-size:11px}
#vc1643-training-pro .vc1643-focusrow>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#vc1643-training-pro .vc1643-focusrow strong{text-align:right;font-variant-numeric:tabular-nums;font-size:10px}
#vc1643-training-pro .vc1643-task{display:flex;align-items:center;gap:9px;width:100%;text-align:left;background:#fffaf1;border:1px solid #f0dfbd;color:#745529;padding:9px}
#vc1643-training-pro .vc1643-taskmark{display:grid;place-items:center;border-radius:50%;background:#edc778;color:#56401d;width:17px;height:17px;flex:none;font-weight:900}
#vc1643-training-pro .vc1643-task span:nth-child(2){flex:1}
#vc1643-training-pro .vc1643-task b{font-size:10px}
#vc1643-training-pro .vc1643-checks{display:grid;gap:6px}
#vc1643-training-pro .vc1643-ok{padding:10px;color:#236953;background:#eaf7f1;border-radius:8px;margin:0}
#vc1643-training-pro .vc1643-alert{padding:9px;border-left:3px solid #b76f42;background:#fff5ee;color:#8c562c;margin:0}
#vc1643-training-pro .vc1643-material-title{font-size:10px;color:#648198;font-weight:800;text-transform:uppercase;margin:13px 0 6px}
#vc1643-training-pro .vc1643-materials{display:flex;flex-wrap:wrap;gap:5px}
#vc1643-training-pro .vc1643-materials span{font-size:10px;background:#eef5fb;border:1px solid #d6e6f1;border-radius:6px;padding:5px 7px;color:#38627d}
#vc1643-training-pro .vc1643-search{display:flex;gap:8px;align-items:center;margin-bottom:8px}
#vc1643-training-pro .vc1643-search input{flex:1;min-width:0;font:500 12px system-ui;border:1px solid #cbdde9;border-radius:8px;height:37px;padding:8px 10px;background:#fff}
#vc1643-training-pro .vc1643-search span{white-space:nowrap;font-size:10px;color:#67869c}
#vc1643-training-pro .vc1643-results{display:grid;gap:5px;max-height:340px;overflow:auto}
#vc1643-training-pro .vc1643-libraryrow{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid #e5edf3;border-radius:8px;padding:9px 10px;background:#fbfdff}
#vc1643-training-pro .vc1643-libraryrow>div{min-width:0}
#vc1643-training-pro .vc1643-libraryrow b{display:block;font-size:11px;color:#29485f}
#vc1643-training-pro .vc1643-libraryrow small{display:block;font-size:10px;color:#74899b}
#vc1643-training-pro .vc1643-libraryrow button{border:1px solid #bfd9ec;background:#e8f4fc;color:#1d608c;padding:7px 10px;flex:none}
#vc1643-training-pro .vc1643-muted{font-size:11px;color:#728ca1;margin:0}
#vc1643-training-pro .vc1643-status{font-size:10px;color:#7690a4;margin:0}
@media(max-width:1050px){#vc1643-training-pro .vc1643-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}#vc1643-training-pro .vc1643-grid{grid-template-columns:1fr}}
@media(max-width:560px){#vc1643-training-pro .vc1643-content{padding:10px}#vc1643-training-pro .vc1643-hero{padding:16px 12px}#vc1643-training-pro .vc1643-actions{width:100%}#vc1643-training-pro .vc1643-actions button{flex:1}#vc1643-training-pro .vc1643-metric>strong{font-size:17px}#vc1643-training-pro .vc1643-phase{grid-template-columns:1fr 1fr}}
`;
window.VC_TRAINING_PRO_1643={version:'16.4.3',mount,refresh:scheduleRefresh,compute:readModel,snapshot:takeSnapshot};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

/* VC20719_SOURCE_END:133-vc1643-training-pro.js */

/* VC20719_SOURCE_BEGIN:134-vc1644-training-planning.js */
/* Volley Coach V16.4.4 · Training & Planning Integration
   Read-only cross-checks of the existing training / planning / attendance models.
   All writes delegate to the ORIGINAL app actions. This module does not persist data. */
(()=>{
'use strict';
if(window.VC_TRAINING_PLANNING_1644)return;
const $=id=>document.getElementById(id), arr=v=>Array.isArray(v)?v:[];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=v=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:0};
const norm=v=>String(v??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
const fs=e=>[...new Set((Array.isArray(e?.fundamentos)?e.fundamentos:Array.isArray(e?.fundamento)?e.fundamento:typeof e?.fundamento==='string'?[e.fundamento]:[]).map(v=>String(v||'').trim()).filter(Boolean))];
const fmt=v=>Number(v).toLocaleString('es-ES',{maximumFractionDigits:1});
const dateOnly=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?String(v):'';
const dayBack=(today,days)=>{const date=new Date(today+'T12:00:00');if(Number.isNaN(date.getTime()))return '';date.setDate(date.getDate()-days+1);return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')};
function analyzePDF(exercises){
 const bySkill=new Map();let total=0,unclassified=0,missing=0,zero=0,multiple=0;
 const rows=arr(exercises).map(e=>{
  const minutes=number(e?.tiempo),list=fs(e);total+=minutes;
  if(!minutes)zero++;
  if(!list.length){missing++;unclassified+=minutes}else{
   if(list.length>1)multiple++;
   for(const name of list)bySkill.set(name,(bySkill.get(name)||0)+minutes/list.length);
  }
  return {id:String(e?.id??''),name:String(e?.nombre||'Ejercicio'),minutes,skills:list,alloc:list.length?minutes/list.length:0};
 });
 return {rows,total,unclassified,missing,zero,multiple,bySkill:[...bySkill].sort((a,b)=>b[1]-a[1])};
}
function analyzePlans({plans=[],meta={},exerciseIds=[],today='',limit=5}={}){
 const list=arr(plans).filter(p=>p&&p.id!=null);
 const linkId=String(meta?.planificacionId??'').trim();
 const linked=linkId?list.find(p=>String(p.id)===linkId)||null:null;
 const broken=!!linkId&&!linked;
 const now=String(today||'');
 const future=list.filter(p=>!p.realizado).sort((a,b)=>String(a.fecha||'').localeCompare(String(b.fecha||''))||String(a.id).localeCompare(String(b.id)));
 const pendingHistory=future.filter(p=>p.historialId&&!p.realizado);
 const upcoming=future.filter(p=>!now||String(p.fecha||'')>=now).slice(0,limit);
 let changed=false;
 if(linked){
  const a=arr(exerciseIds).map(String).join('|');
  const b=arr(linked.ejercicios).map(e=>String(e?.id??e)).join('|');
  changed=a!==b||String(meta.objetivo||'').trim()!==String(linked.objetivo||'').trim()||String(meta.fecha||'')!==String(linked.fecha||'');
 }
 return {linked,broken,changed,upcoming,pendingHistory,planningCount:list.length,completed:list.filter(p=>p.realizado).length};
}
function analyzePlayerLoad({players=[],history=[],days=28,today=''}={}){
 const end=dateOnly(today),start=end?dayBack(end,Math.max(1,Math.min(365,Math.floor(Number(days)||28)))):'';
 const seen=new Set();
 const sessions=arr(history).filter(h=>{
  if(!h||!dateOnly(h.fecha))return false;
  if(start&&(h.fecha<start||h.fecha>end))return false;
  const key=h.id!=null?String(h.id):null;
  if(key&&seen.has(key))return false;
  if(key)seen.add(key);
  return true;
 });
 const rows=arr(players).filter(p=>p?.id!=null&&String(p.id)!=='').map(p=>{
  const id=String(p.id),name=String(p.name||p.nombre||`Jugador ${id}`),needle=norm(name);
  let present=0,partial=0,unverified=0,minutes=0;
  for(const h of sessions){
   const a=arr(h.attendanceStatus).filter(r=>String(r?.id)===id);
   if(a.length!==1){if(arr(h.playerIds).some(x=>String(x)===id)||a.length>1)unverified++;continue}
   const entry=a[0];
   // Same ID is not enough when different players may reuse it between seasons.
   if(!entry.name||!needle||norm(entry.name)!==needle){unverified++;continue}
   if(entry.status==='Presente'){
    present++;
    const duration=number(h.duracion)||arr(h.ejercicios).reduce((sum,e)=>sum+number(e?.tiempo),0);
    minutes+=duration;
   }else if(entry.status==='Parcial'){partial++}
  }
  return {id,name,present,partial,unverified,minutes};
 });
 return {days:Math.floor(Number(days)||28),from:start,to:end,sessions:sessions.length,rows};
}
function liveSnapshot(){
 // Global classic-script variables of the existing core. Access only, never reassign.
 if(typeof planificacion==='undefined'||typeof historial==='undefined'||typeof meta==='undefined'||typeof jugadoresEquipo==='undefined')return null;
 const session=window.VC_TRAINING_PRO_1643?.snapshot?.();
 if(!session)return null;
 const today=new Date(),iso=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 return {session,plans:arr(planificacion),history:arr(historial),meta,players:arr(jugadoresEquipo),today:iso};
}
let root=null,observer=null,queued=false,days=28,selectedPlayer='',showPdf=false;
function planTitle(p){return `${esc(p?.fecha||'Sin fecha')} · ${esc(p?.objetivo||'Sin objetivo')}`}
function statusLabel(p){return p?.realizado?'Realizado':p?.historialId?'En historial · pendiente de confirmar':'Pendiente'}
function render(){
 if(!root)return;
 const raw=liveSnapshot();if(!raw){const status=$('vc1644-status');if(status)status.textContent='Los datos de entrenamiento todavía no están disponibles.';return}
 const {session,plans,history,meta,players,today}=raw;
 const plan=analyzePlans({plans,meta,exerciseIds:session.exercises.map(e=>e.id),today});
 const pdf=analyzePDF(session.exercises),load=analyzePlayerLoad({players,history,days,today});
 const link=plan.linked?`<strong>${planTitle(plan.linked)}</strong><span class="vc1644-chip">${esc(statusLabel(plan.linked))}</span>${plan.changed?'<p class="vc1644-warn">La sesión abierta tiene cambios respecto al plan guardado. Usa «Guardar planificación» para actualizarlos.</p>':''}`:
  plan.broken?'<p class="vc1644-warn">El identificador de planificación de esta sesión no existe en el equipo activo. No se enlaza automáticamente con otra sesión.</p>':'<p>Esta sesión todavía no está vinculada a un registro de Planificación.</p>';
 $('vc1644-link').innerHTML=link;
 $('vc1644-plans').innerHTML=plan.upcoming.length?plan.upcoming.map(p=>`<div class="vc1644-plan"><div><strong>${planTitle(p)}</strong><small>${arr(p.ejercicios).length} ejercicios · ${fmt(number(p.duracion)||arr(p.ejercicios).reduce((s,e)=>s+number(e?.tiempo),0))} min</small></div><button type="button" data-action="open" data-id="${esc(p.id)}">Abrir</button></div>`).join(''):'<p class="vc1644-muted">No hay próximas sesiones pendientes.</p>';
 $('vc1644-pending').innerHTML=plan.pendingHistory.length?`<p class="vc1644-warn">${plan.pendingHistory.length} sesión(es) están en Historial pero aún no se han marcado como realizadas en Planificación.</p>`:'';
 $('vc1644-pdf-status').innerHTML=`<b>${pdf.rows.length} ejercicios</b> · ${pdf.multiple} con varios fundamentos · ${fmt(pdf.total)} min previstos${pdf.missing||pdf.zero?`<p class="vc1644-warn">${pdf.missing} ejercicios sin fundamentos · ${pdf.zero} sin minutos</p>`:''}`;
 const table=$('vc1644-pdf-table');table.hidden=!showPdf;
 if(showPdf)table.innerHTML=`<div class="vc1644-scroll"><table><thead><tr><th>Ejercicio</th><th>Fundamentos incluidos</th><th>Minutos</th></tr></thead><tbody>${pdf.rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${r.skills.map(esc).join(' + ')||'Sin registrar'}</td><td>${fmt(r.minutes)}</td></tr>`).join('')}</tbody></table></div><small>La vista previa muestra los fundamentos completos que el generador PDF recibe de cada ejercicio. No sustituye la revisión del PDF descargado.</small>`;
 $('vc1644-pdf-toggle').textContent=showPdf?'Ocultar comprobación':'Comprobar contenido PDF';
 const chooser=$('vc1644-player'),ids=load.rows.map(r=>r.id);
 if(!ids.includes(selectedPlayer))selectedPlayer=ids[0]||'';
 chooser.innerHTML=load.rows.map(r=>`<option value="${esc(r.id)}" ${r.id===selectedPlayer?'selected':''}>${esc(r.name)}</option>`).join('');
 chooser.disabled=!load.rows.length;
 $('vc1644-days').value=String(days);
 const row=load.rows.find(r=>r.id===selectedPlayer);
 $('vc1644-load').innerHTML=row?`<div class="vc1644-stats"><div><span>Asistencias completas</span><strong>${row.present}</strong></div><div><span>Minutos de sesiones asistidas</span><strong>${fmt(row.minutes)}</strong></div><div><span>Asistencias parciales</span><strong>${row.partial}</strong></div><div><span>Registros sin verificar</span><strong>${row.unverified}</strong></div></div>`:'<p class="vc1644-muted">Añade jugadores a la plantilla y registra su asistencia para consultar el seguimiento.</p>';
 $('vc1644-status').textContent=`${load.sessions} sesiones de Historial entre ${load.from||'—'} y ${load.to||'—'} · ${plan.planningCount} sesiones planificadas.`;
}
function refresh(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;try{render()}catch(err){console.error('Training Planning Pro',err);if($('vc1644-status'))$('vc1644-status').textContent='No se pudo actualizar el panel. El entrenamiento original sigue disponible.'}})}
function activate(action,id){
 if(action==='refresh'){refresh();return}
 if(action==='pdf'){showPdf=!showPdf;refresh();return}
 if(action==='planning'){
  if(typeof showView==='function')showView('planificacion',typeof botonVista==='function'?botonVista('planificacion'):null);
  return;
 }
 if(action==='save'){
  if(typeof guardarSesionEnPlanificacion==='function'){
   const result=guardarSesionEnPlanificacion(false);
   if(result)refresh();
  }
  return;
 }
 if(action==='open'){
  const raw=liveSnapshot(),plan=raw?.plans.find(p=>String(p.id)===String(id));
  if(!plan)return;
  if(raw.session.count>0||String(raw.meta.objetivo||'').trim()){
   if(!confirm('Abrir esta sesión sustituirá la sesión de trabajo actual. Antes guarda los cambios en Planificación o descarga una copia. ¿Continuar?'))return;
  }
  if(typeof usarPlan==='function'){usarPlan(Number(id));refresh()}
 }
}
function mount(){
 if(root)return true;
 const panel=$('vc1643-training-pro'),target=panel?.querySelector('.vc1643-content');if(!target||!window.VC_TRAINING_PRO_1643)return false;
 const style=document.createElement('style');style.id='vc1644-style';style.textContent=CSS;document.head.appendChild(style);
 root=document.createElement('section');root.id='vc1644-training-planning';root.innerHTML=`<div class="vc1644-head"><div><span>TRAINING + PLANNING · V16.4.4</span><h4>Planificación y seguimiento</h4><p>Consulta la sesión, comprueba el PDF y revisa la asistencia registrada.</p></div><button type="button" data-action="refresh">Actualizar</button></div><div class="vc1644-body"><div class="vc1644-grid"><article class="vc1644-card"><div class="vc1644-title"><h5>Vínculo con planificación</h5><button type="button" data-action="planning">Ver calendario</button></div><div id="vc1644-link"></div><div class="vc1644-actions"><button type="button" data-action="save">Guardar planificación</button></div><div id="vc1644-pending"></div><h6>Próximas sesiones</h6><div id="vc1644-plans"></div></article><article class="vc1644-card"><div class="vc1644-title"><h5>Control del PDF</h5><button type="button" id="vc1644-pdf-toggle" data-action="pdf">Comprobar contenido PDF</button></div><p id="vc1644-pdf-status"></p><div id="vc1644-pdf-table" hidden></div><p class="vc1644-muted">Utiliza «PDF original» del panel de preparación para generar el documento. Aquí solo se revisan los fundamentos incluidos.</p></article></div><article class="vc1644-card vc1644-load"><div class="vc1644-title"><div><h5>Seguimiento individual</h5><p>Minutos de sesiones con asistencia «Presente», no carga física medida.</p></div><div class="vc1644-selectors"><label>Periodo<select id="vc1644-days"><option value="7">7 días</option><option value="28">28 días</option><option value="56">56 días</option></select></label><label>Jugador<select id="vc1644-player"></select></label></div></div><div id="vc1644-load"></div><p class="vc1644-muted">Las asistencias parciales no suman minutos: se desconoce su duración. Los registros antiguos sin nombre o con una identidad distinta se muestran como no verificados.</p></article><p id="vc1644-status" class="vc1644-status"></p></div>`;
 const first=target.querySelector('.vc1643-grid');if(first)target.insertBefore(root,first);else target.appendChild(root);
 root.addEventListener('click',e=>{const btn=e.target.closest('button[data-action]');if(btn&&root.contains(btn))activate(btn.dataset.action,btn.dataset.id||'')});
 $('vc1644-days').addEventListener('change',e=>{days=Number(e.target.value)||28;refresh()});
 $('vc1644-player').addEventListener('change',e=>{selectedPlayer=e.target.value;refresh()});
 // Training Pro already observes changes to the original session; observe its
 // summary so this panel refreshes without wrapping core functions or storage.
 const summary=$('vc1643-summary');if(summary&&typeof MutationObserver!=='undefined'){
  observer=new MutationObserver(refresh);observer.observe(summary,{childList:true});
 }
 const view=$('entrenamiento');if(view&&typeof MutationObserver!=='undefined'){
  new MutationObserver(()=>{if(view.classList.contains('active'))refresh()}).observe(view,{attributes:true,attributeFilter:['class']});
 }
 refresh();return true;
}
const CSS=`
#vc1644-training-planning,#vc1644-training-planning *{box-sizing:border-box}
#vc1644-training-planning{border:1px solid #d5e2eb;border-radius:14px;background:#f5f9fc;overflow:hidden;color:#24455e;font:500 12px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;min-width:0}
#vc1644-training-planning .vc1644-head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 16px;background:#eaf3f9;border-bottom:1px solid #d8e6ef}
#vc1644-training-planning .vc1644-head span{font-size:9px;letter-spacing:.12em;font-weight:900;color:#467e9e}
#vc1644-training-planning .vc1644-head h4{font:850 17px system-ui!important;color:#153e5c!important;margin:2px 0!important}
#vc1644-training-planning .vc1644-head p{margin:0;font-size:11px;color:#6b869a}
#vc1644-training-planning button{cursor:pointer;min-height:31px!important;border:1px solid #c5dce9!important;border-radius:8px!important;padding:7px 11px!important;color:#1c5f88!important;background:#fff!important;font:800 10px system-ui!important;white-space:normal!important}
#vc1644-training-planning button:focus-visible,#vc1644-training-planning select:focus-visible{outline:3px solid #8ac2e8;outline-offset:2px}
#vc1644-training-planning .vc1644-body{padding:13px;display:grid;gap:12px;min-width:0}
#vc1644-training-planning .vc1644-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#vc1644-training-planning .vc1644-card{min-width:0;border:1px solid #dce7ef;background:#fff;border-radius:11px;padding:13px;display:grid;align-content:start;gap:9px}
#vc1644-training-planning .vc1644-title{display:flex;justify-content:space-between;gap:9px;align-items:start;flex-wrap:wrap}
#vc1644-training-planning h5{color:#174562!important;font:850 13px system-ui!important;margin:1px 0 4px!important}
#vc1644-training-planning h6{color:#607f97!important;font:800 10px system-ui!important;margin:9px 0 0!important}
#vc1644-training-planning p{margin:0;line-height:1.5}
#vc1644-training-planning #vc1644-link{display:grid;gap:6px}
#vc1644-training-planning .vc1644-chip{width:max-content;color:#24694f;border-radius:5px;background:#eaf7f0;padding:4px 7px;font-size:10px;font-weight:800}
#vc1644-training-planning .vc1644-plan{display:flex;justify-content:space-between;gap:10px;align-items:center;border-top:1px solid #edf2f6;padding:8px 0}
#vc1644-training-planning .vc1644-plan>div{min-width:0;display:grid;gap:3px}
#vc1644-training-planning .vc1644-plan strong{font-size:11px;font-weight:750}
#vc1644-training-planning .vc1644-plan small{font-size:10px;color:#8198a8}
#vc1644-training-planning .vc1644-warn{padding:9px;border-radius:7px;background:#fff5e6;color:#805c2e;border:1px solid #f1dfc0;font-size:11px}
#vc1644-training-planning .vc1644-muted{font-size:10px;color:#70899e}
#vc1644-training-planning .vc1644-actions{display:flex;gap:8px}
#vc1644-training-planning .vc1644-scroll{max-width:100%;overflow:auto;border:1px solid #e1eaf1;border-radius:8px}
#vc1644-training-planning table{border-collapse:collapse;min-width:330px;width:100%;font-size:11px}
#vc1644-training-planning th,#vc1644-training-planning td{padding:8px 9px;text-align:left;border-bottom:1px solid #e9eff4}
#vc1644-training-planning th{background:#f0f6fa;color:#3d6782}
#vc1644-training-planning .vc1644-load .vc1644-title p{font-size:10px;color:#718b9e}
#vc1644-training-planning .vc1644-selectors{display:flex;gap:8px;flex-wrap:wrap}
#vc1644-training-planning label{display:grid;gap:4px;color:#68869b;font-size:10px;font-weight:800}
#vc1644-training-planning select{min-height:34px!important;min-width:130px;max-width:230px;border:1px solid #cbdce8!important;background:#fff!important;border-radius:7px;padding:6px 7px;color:#24506e;font:700 11px system-ui!important}
#vc1644-training-planning .vc1644-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
#vc1644-training-planning .vc1644-stats>div{display:grid;gap:4px;background:#f5faff;border:1px solid #dfebf3;border-radius:9px;padding:9px;min-width:0}
#vc1644-training-planning .vc1644-stats span{font-size:10px;color:#67839a;font-weight:700}
#vc1644-training-planning .vc1644-stats strong{font-size:20px;color:#154b73;font-variant-numeric:tabular-nums}
#vc1644-training-planning .vc1644-status{color:#8197a7;font-size:10px}
@media(max-width:950px){#vc1644-training-planning .vc1644-grid{grid-template-columns:1fr}#vc1644-training-planning .vc1644-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){#vc1644-training-planning .vc1644-head{padding:12px}#vc1644-training-planning .vc1644-body{padding:9px}#vc1644-training-planning .vc1644-selectors{width:100%}#vc1644-training-planning .vc1644-selectors label{flex:1}#vc1644-training-planning select{min-width:0;max-width:100%;width:100%}}
`;
window.VC_TRAINING_PLANNING_1644={version:'16.4.4',mount,refresh,analyzePDF,analyzePlans,analyzePlayerLoad};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

/* VC20719_SOURCE_END:134-vc1644-training-planning.js */
