
(()=>{
'use strict';
const VERSION='14.0.0',$=id=>document.getElementById(id);

function openPlanning(){
  try{window.openWorkspace?.('training')}catch(_){}
  try{window.showView?.('planificacion',window.botonVista?.('planificacion')||null)}catch(err){console.error('V14 planning route',err)}
  try{window.renderPlanificacion?.()}catch(err){console.warn('V14 planning render',err)}
  try{window.v11RefreshShell?.()}catch(_){}
  const view=$('planificacion');
  if(view){view.classList.add('active');view.removeAttribute('hidden');view.style.removeProperty('display')}
  try{window.scrollTo({top:0,behavior:'smooth'})}catch(_){}
}
window.v140OpenPlanning=openPlanning;

function ensurePlanningAccess(){
  const nav=document.querySelector('[data-v11-nav="planning"]');
  if(nav){nav.hidden=false;nav.removeAttribute('aria-hidden');nav.onclick=()=>openPlanning()}
  const actions=document.querySelector('#v11-topbar .v11-topbar-actions');
  if(actions&&!$('v140-planning-quick')){
    const b=document.createElement('button');b.id='v140-planning-quick';b.type='button';b.className='v11-quick ghost';b.textContent='▦ Planificación';b.addEventListener('click',openPlanning);actions.insertBefore(b,actions.firstChild)
  }
}

function ensureToolsSheet(){
  if($('v140-tools-sheet'))return;
  const sheet=document.createElement('div');sheet.id='v140-tools-sheet';sheet.className='v140-tools-sheet';sheet.setAttribute('aria-hidden','true');
  sheet.innerHTML=`<div class="v140-tools-card" role="dialog" aria-modal="true" aria-labelledby="v140-tools-title"><div class="v140-tools-head"><div><span>ANÁLISIS · HERRAMIENTAS</span><h3 id="v140-tools-title">Más herramientas</h3></div><button type="button" class="v140-tools-close" aria-label="Cerrar">×</button></div><div class="v140-tools-list"><button type="button" data-tool="audit"><span>✓</span><div><b>Auditoría estadística</b><small>Valida G-P, K1/K2, recepción, ataque y cobertura.</small></div></button><button type="button" data-tool="sync"><span>↕</span><div><b>Sincronizar scoutings</b><small>Fuerza lectura y sincronización del partido activo.</small></div></button><button type="button" data-tool="codes"><span>⌘</span><div><b>Referencia de códigos</b><small>Abre el chuletario DataVolley y códigos rápidos.</small></div></button><button type="button" data-tool="stats"><span>▥</span><div><b>CSV estadístico</b><small>Exporta la tabla estadística calculada.</small></div></button><button type="button" data-tool="actions"><span>≡</span><div><b>CSV de acciones</b><small>Exporta todas las acciones registradas.</small></div></button><button type="button" data-tool="json"><span>{ }</span><div><b>Copia JSON</b><small>Genera una copia completa y recuperable del scouting.</small></div></button></div></div>`;
  const close=()=>{sheet.classList.remove('open');sheet.setAttribute('aria-hidden','true')};
  sheet.querySelector('.v140-tools-close')?.addEventListener('click',close);
  sheet.addEventListener('click',e=>{if(e.target===sheet)close()});
  sheet.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  const actions={audit:()=>window.v134OpenStatAudit?.(),sync:()=>window.v957SyncScoutingsNow?.(),codes:()=>window.scoutOpenCodeReference?.(),stats:()=>window.scoutExportStatsCSV?.(),actions:()=>window.scoutExportCSV?.(),json:()=>window.scoutExportJSON?.()};
  sheet.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{close();const fn=actions[b.dataset.tool];if(typeof fn==='function')fn();else alert('Esta herramienta no está disponible en este partido.')}));
  document.body.appendChild(sheet)
}
function openTools(){ensureToolsSheet();const s=$('v140-tools-sheet');s?.classList.add('open');s?.setAttribute('aria-hidden','false');s?.querySelector('.v140-tools-close')?.focus()}
window.v140OpenTools=openTools;

function ensureMoreToolsButton(){
  const toolbar=document.querySelector('#scout-analysis .scout-analysis-toolbar');if(!toolbar)return;
  const inherited=toolbar.querySelector('.v135-tools');if(inherited)inherited.style.display='none';
  if(toolbar.querySelector('#v140-more-tools-btn'))return;
  const b=document.createElement('button');b.id='v140-more-tools-btn';b.type='button';b.className='ghost v135-toolbar-btn v140-more-tools-btn';b.textContent='Más herramientas ▾';b.addEventListener('click',openTools);toolbar.appendChild(b)
}

function cleanLegacySurface(){
  // Remove only obsolete navigation nodes. Data adapters/stubs are deliberately preserved.
  ['scouting-nav','v930-unified-nav','v940-professional-nav','scout-live-exit-fab','scout-live-session-fab'].forEach(id=>{const el=$(id);if(el){try{el.remove()}catch(_){}}});
  document.querySelectorAll('.workspace-toolbar').forEach(el=>{try{el.remove()}catch(_){}});
  document.body.classList.add('v140-clean-core')
}

function fixMatchCommandbar(){
  const bar=document.querySelector('#scout-match-mode .v112-match-commandbar');if(!bar)return;
  if(bar.style.getPropertyValue('position')!=='relative'||bar.style.getPropertyPriority('position')!=='important')bar.style.setProperty('position','relative','important');
  if(bar.style.getPropertyValue('top')!=='auto'||bar.style.getPropertyPriority('top')!=='important')bar.style.setProperty('top','auto','important');
}

function afterNavigation(){ensurePlanningAccess();ensureMoreToolsButton();fixMatchCommandbar()}
const baseNavigate=window.v11Navigate;if(typeof baseNavigate==='function'&&!baseNavigate.__v140){const w=function(target){if(target==='planning')return openPlanning();const out=baseNavigate.apply(this,arguments);setTimeout(afterNavigation,0);return out};w.__v140=true;window.v11Navigate=w}
const baseShow=window.showView;if(typeof baseShow==='function'&&!baseShow.__v140){const w=function(id,btn){const out=baseShow.apply(this,arguments);if(id==='planificacion'){setTimeout(()=>{try{window.renderPlanificacion?.()}catch(_){};const v=$('planificacion');if(v){v.classList.add('active');v.removeAttribute('hidden')}},0)}setTimeout(afterNavigation,0);return out};w.__v140=true;window.showView=w}

const v16036Observe={callbacks:0,ignored:0,updates:0};
function boot(){ensurePlanningAccess();ensureToolsSheet();ensureMoreToolsButton();fixMatchCommandbar();cleanLegacySurface();
  let queued=false;
  const relevant='[data-v11-nav="planning"],#v11-topbar,.v11-topbar-actions,#v140-planning-quick,#scout-analysis,.scout-analysis-toolbar,#v140-more-tools-btn,#scout-match-mode,.v112-match-commandbar';
  const isRelevantNode=node=>node?.nodeType===1&&(node.matches?.(relevant)||!!node.querySelector?.(relevant));
  const obs=new MutationObserver(records=>{
    v16036Observe.callbacks++;
    // Only dynamic replacements of the three UI areas require another binding.
    // Other modules may redraw tables, video frames, exercises or status labels.
    if(!records.some(r=>r.target?.matches?.('.v11-topbar-actions,.scout-analysis-toolbar,.v112-match-commandbar')||
       [...r.addedNodes].some(isRelevantNode)||[...r.removedNodes].some(isRelevantNode))){v16036Observe.ignored++;return;}
    if(queued)return;queued=true;
    requestAnimationFrame(()=>{queued=false;v16036Observe.updates++;ensurePlanningAccess();ensureMoreToolsButton();fixMatchCommandbar()});
  });
  obs.observe(document.body,{childList:true,subtree:true});
  setTimeout(afterNavigation,250);setTimeout(afterNavigation,1200)
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.VC_V140={version:VERSION,openPlanning,openTools,diagnostics:()=>({version:VERSION,planningVisible:!!document.querySelector('[data-v11-nav="planning"]')?.offsetParent,planningViewExists:!!$('planificacion'),toolsButton:!!$('v140-more-tools-btn'),toolsSheet:!!$('v140-tools-sheet'),performance:{...v16036Observe},matchCommandbarSticky:getComputedStyle(document.querySelector('#scout-match-mode .v112-match-commandbar')||document.body).position==='sticky',legacyNavigationNodes:['scouting-nav','v930-unified-nav','v940-professional-nav'].filter(id=>!!$(id))})};
})();
