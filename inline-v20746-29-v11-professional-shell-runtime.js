
(()=>{
'use strict';
const VERSION='11.0.0';
const $=id=>document.getElementById(id);
const VIEW_META={
  dashboard:['home','INICIO / CENTRO DE CONTROL','Centro de control'],
  entrenamiento:['training','ENTRENAMIENTO / SESIÓN','Entrenamiento'],
  planificacion:['planning','ENTRENAMIENTO / PLANIFICACIÓN','Planificación'],
  ejercicios:['training','ENTRENAMIENTO / BIBLIOTECA','Biblioteca de ejercicios'],
  jugadores:['players','ENTRENAMIENTO / PLANTILLA','Jugadores'],
  historial:['training','ENTRENAMIENTO / HISTORIAL','Historial'],
  estadisticas:['training','ENTRENAMIENTO / ESTADÍSTICAS','Estadísticas de entrenamiento'],
  'scout-dashboard':['scout-home','SCOUTING / CENTRO','Centro de scouting'],
  'scout-workspace-v900':['scouting','SCOUTING / CODIFICACIÓN','Scouting Pro'],
  'scout-match-mode':['match','SCOUTING / PARTIDO','Modo Partido'],
  'scout-analysis':['analysis','SCOUTING / ANÁLISIS','Análisis y estadísticas'],
  'scout-video-hub':['video','VÍDEO / REVIEW','Vídeo Review'],
  'v11-reports':['reports','SCOUTING / INFORMES','Informes'],
  'v11-management':['management','CLUB / GESTIÓN','Gestión'],
  competicion:['management','CLUB / PARTIDOS','Partidos'],
  'scout-plan':['management','CLUB / PLAN DE PARTIDO','Plan de partido'],
  'scout-matchup':['management','CLUB / MATCH-UP','Match-up'],
  'scout-safe':['management','CLUB / SEGURIDAD','Recuperación y seguridad'],
  'scout-season':['management','CLUB / TEMPORADA','Temporada'],
};

function setNavActive(key){
  document.querySelectorAll('[data-v11-nav]').forEach(b=>{const selected=b.dataset.v11Nav===key;if(b.classList.contains('active')!==selected)b.classList.toggle('active',selected)});
}
function updatePage(id){
  const meta=VIEW_META[id]||['home','VOLLEY COACH','Volley Coach'];
  setNavActive(meta[0]);
  const crumb=$('v11-breadcrumb'),title=$('v11-page-title');
  if(crumb&&crumb.textContent!==meta[1])crumb.textContent=meta[1];
  if(title&&title.textContent!==meta[2])title.textContent=meta[2];
  if(window.innerWidth<=860)v11ToggleSidebar(false);
  moveProfessionalNav(id);
}
function moveProfessionalNav(id){
  const nav=$('v940-professional-nav'),slot=$('v11-context-slot');
  if(!nav||!slot)return;
  const scouting=['scout-dashboard','scout-match-mode','scout-workspace-v900','scout-analysis','scout-video-hub','scout-safe','scout-plan','scout-matchup','scout-season','competicion'].includes(id);
  if(nav.parentElement!==slot)slot.appendChild(nav);
  nav.classList.toggle('hidden',!scouting);
}
function view(id){
  try{return window.showView?.(id,window.botonVista?.(id)||null)}catch(err){console.warn('V11 navigation',id,err)}
}
window.v11Navigate=function(target){
  const map={
    home:'dashboard',training:'entrenamiento',planning:'planificacion',players:'jugadores',
    'scout-home':'scout-dashboard',scouting:'scout-workspace-v900',match:'scout-match-mode',video:'scout-video-hub',
    analysis:'scout-analysis',reports:'v11-reports',management:'v11-management'
  };
  const id=map[target]||'dashboard';
  if(['scout-dashboard','scout-workspace-v900','scout-match-mode','scout-analysis'].includes(id)){
    try{window.openWorkspace?.('scouting')}catch(_){}
  }else if(id==='scout-video-hub'){
    try{window.openWorkspace?.('video')}catch(_){}
  }else if(!id.startsWith('v11-')){
    try{window.openWorkspace?.('training')}catch(_){}
  }
  view(id);updatePage(id);
  if(id==='dashboard')setTimeout(v11RefreshHome,40);
};
window.v11QuickTraining=function(){
  v11Navigate('training');
  setTimeout(()=>{try{window.nuevaSesionVacia?.()}catch(_){}},80);
};
window.v11QuickScouting=function(){
  try{window.scoutOpenNewMatch?.()}catch(_){v11Navigate('scouting')}
};
window.v11ToggleSidebar=function(force){
  const side=$('v11-sidebar'),overlay=$('v11-sidebar-overlay');if(!side)return;
  const open=typeof force==='boolean'?force:!side.classList.contains('open');
  side.classList.toggle('open',open);overlay?.classList.toggle('open',open);
};
window.v11SetTeam=function(id){
  if(!id||String(id)===String(equipoActivo)){v11RefreshShell();return true}
  const buttons=['infantil','cadete'].map(x=>$('v11-team-'+x)).filter(Boolean);
  buttons.forEach(b=>b.disabled=true);
  try{
    window.cambiarEquipo?.(id);
    if(String(equipoActivo)!==String(id))throw new Error('El equipo activo no se ha actualizado.');
    v11RefreshShell();
    try{window.MatchState?.touch?.('team:changed',{teamId:id})}catch(_){}
    return true;
  }catch(err){
    console.error('V15.2.1 team switch',id,err);
    alert('No se ha podido cambiar de equipo. Tus datos no se han eliminado.');
    return false;
  }finally{
    setTimeout(()=>{buttons.forEach(b=>b.disabled=false);v11RefreshShell()},80);
  }
};
function cleanMirror(node){
  if(!node)return '';
  const text=String(node.innerText||node.textContent||'').replace(/\s+/g,' ').trim();
  return text.slice(0,320);
}
function copyMirror(sourceId,targetId,fallback){
  const target=$(targetId);if(!target)return;
  const text=cleanMirror($(sourceId));
  const next=text||fallback;if(target.textContent!==next)target.textContent=next;
}
function v16036SetText(id,value){const el=$(id);if(el){const next=String(value);if(el.textContent!==next)el.textContent=next}}
window.v11RefreshHome=function(){
  copyMirror('dash-next-plan','v11-home-next-training','Sin planificación inmediata.');
  copyMirror('dash-next-match','v11-home-next-match','Sin partido próximo.');
  copyMirror('dash-last-session','v11-home-last-training','Sin actividad reciente.');
  v16036SetText('v11-home-session-count',$('dash-current-count')?.textContent||'0');
  v16036SetText('v11-home-session-time',$('dash-current-time')?.textContent||'0 min preparados');
  v16036SetText('v11-home-team',$('team-active-name')?.textContent||'—');
  const matches=window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()||[];
  const active=window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.();
  v16036SetText('v11-home-scout-status',active?`vs ${active.opponent||'Rival'}`:'Sin partido');
  v16036SetText('v11-home-scout-detail',`${matches.length} scouting${matches.length===1?'':'s'} guardado${matches.length===1?'':'s'}`);
  const cloudText=$('cloud-label')?.textContent||'Nube';
  v16036SetText('v11-home-cloud',cloudText);
};
window.v11RefreshShell=function(){
  const name=$('team-active-name')?.textContent||'Equipo';
  v16036SetText('v11-team-name',name);
  for(const [target,source] of [['v11-team-infantil','team-btn-infantil'],['v11-team-cadete','team-btn-cadete']]){const el=$(target);if(el){const selected=!!$(source)?.classList.contains('active');if(el.classList.contains('active')!==selected)el.classList.toggle('active',selected)}}
  const cloud=$('cloud-label')?.textContent||'Nube';
  v16036SetText('v11-cloud-label',cloud);
  const online=$('cloud-dot')?.classList.contains('online')||String(cloud).toLowerCase().includes('conect');
  const dot=$('v11-cloud-dot');if(dot&&dot.classList.contains('online')!==!!online)dot.classList.toggle('online',!!online);
  v11RefreshHome();
};

const showBase=window.showView;
if(typeof showBase==='function'&&!showBase.__v11){
  const wrapped=function(id,btn){
    const out=showBase.apply(this,arguments);
    updatePage(id);
    if(id==='dashboard')setTimeout(v11RefreshHome,50);
    return out;
  };
  wrapped.__v11=true;window.showView=wrapped;
}
const teamBase=window.cambiarEquipo;
if(typeof teamBase==='function'&&!teamBase.__v11){
  const wrapped=function(...args){
    const out=teamBase.apply(this,args);
    setTimeout(v11RefreshShell,50);return out;
  };
  wrapped.__v11=true;window.cambiarEquipo=wrapped;
}
const dashboardBase=window.renderDashboard;
if(typeof dashboardBase==='function'&&!dashboardBase.__v11){
  const wrapped=function(...args){
    const out=dashboardBase.apply(this,args);
    setTimeout(v11RefreshHome,30);return out;
  };
  wrapped.__v11=true;window.renderDashboard=wrapped;
}

['cloud-label','cloud-dot','team-active-name'].forEach(id=>{
  const el=$(id);if(!el)return;
  new MutationObserver(()=>v11RefreshShell()).observe(el,{subtree:true,childList:true,characterData:true,attributes:true});
});

setTimeout(()=>{
  moveProfessionalNav(document.querySelector('.view.active')?.id||'dashboard');
  updatePage(document.querySelector('.view.active')?.id||'dashboard');
  v11RefreshShell();
},0);

window.VC_V11_SHELL={
  version:VERSION,
  navigate:window.v11Navigate,
  refresh:v11RefreshShell,
  diagnostics:()=>({
    version:VERSION,
    sidebar:!!$('v11-sidebar'),
    topbar:!!$('v11-topbar'),
    home:!!document.querySelector('.v11-home'),
    reports:!!$('v11-reports'),
    management:!!$('v11-management'),
    dataModelChanged:false,
    legacyNavigationPreserved:true,
    intelligenceV10Primary:false
  })
};
})();
