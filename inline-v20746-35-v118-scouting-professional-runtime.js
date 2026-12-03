
(()=>{
'use strict';
const VERSION='11.8.0',$=id=>document.getElementById(id);
const PROFESSIONAL=new Set(['scout-dashboard','scout-match-mode','scout-workspace-v900','scout-analysis','scout-video-hub','v11-reports','v11-management','competicion','scout-plan','scout-matchup','scout-season']);
function remember(id){try{if(PROFESSIONAL.has(id))localStorage.setItem('v118_last_professional_view',id)}catch(_){}}
function normalizeTarget(id){return id==='scouting'?'scout-workspace-v900':id}
function updateBody(id){const scout=['scout-dashboard','scout-match-mode','scout-workspace-v900','scout-analysis','competicion','scout-plan','scout-matchup','scout-season','v11-reports','v11-management'].includes(id);document.body.classList.toggle('v118-professional-scouting',scout)}

/* Hard stop to visible Classic mode: its DOM/functions remain only as an internal compatibility engine. */
const showBase=window.showView;
if(typeof showBase==='function'&&!showBase.__v118){
  const wrapped=function(id,btn){id=normalizeTarget(id);const actualBtn=id==='scout-workspace-v900'?(window.botonVista?.(id)||btn):btn;const out=showBase.call(this,id,actualBtn);remember(id);updateBody(id);return out};
  wrapped.__v118=true;window.showView=wrapped;
}
const routeBase=window.v930Open;
if(typeof routeBase==='function'&&!routeBase.__v118){
  const wrapped=function(route,...rest){if(route==='clasico')route='directo';return routeBase.call(this,route,...rest)};wrapped.__v118=true;window.v930Open=wrapped;
}
/* Old helpers that used to jump to Classic now land in Scouting Pro. */
window.scoutV690FocusCode=function(){window.showView?.('scout-workspace-v900',window.botonVista?.('scout-workspace-v900'));try{window.v900SetInputMode?.('code')}catch(_){ }setTimeout(()=>{$('v900-code-input')?.focus();$('v900-code-input')?.select?.()},0)};

/* Dashboard render keeps all current data but its actions are professional. */
const homeBase=window.scoutRenderHome;
if(typeof homeBase==='function'&&!homeBase.__v118){
  const wrapped=function(){const out=homeBase.apply(this,arguments);const active=$('scout-home-active'),match=typeof scoutActive==='function'?scoutActive():null;const latest=(typeof scoutingMatches!=='undefined'&&Array.isArray(scoutingMatches)&&scoutingMatches.length)?scoutingMatches.slice().sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')))[0]:null;if(active){const b=active.querySelector('button');if(b){b.textContent=match?'Continuar Pro':'Abrir Pro';b.classList.add('primary')}}const save=$('v118-home-save');if(save){save.disabled=!match;save.title=match?'Guardar scouting activo':'No hay scouting activo'}const acts=$('v118-active-actions');if(acts)acts.classList.toggle('no-live',!match&&!!latest);return out};wrapped.__v118=true;window.scoutRenderHome=wrapped;
}

/* Scouting sidebar now has a true center and a separate coding workspace. */
const navBase=window.v11Navigate;
if(typeof navBase==='function'&&!navBase.__v118){
  const wrapped=function(target){
    if(target==='scout-home'){try{window.openWorkspace?.('scouting')}catch(_){ }window.showView?.('scout-dashboard',window.botonVista?.('scout-dashboard'));return}
    return navBase.call(this,target);
  };wrapped.__v118=true;window.v11Navigate=wrapped;
}

/* Stable first paint: restore one professional destination, then reveal. */
function chooseInitial(){
  let workspace='training',last='';try{workspace=localStorage.getItem('volley_workspace_v610')||'training';last=localStorage.getItem('v118_last_professional_view')||''}catch(_){ }
  if(workspace==='video')return 'scout-video-hub';
  if(workspace==='scouting'){
    if(['scout-dashboard','scout-match-mode','scout-workspace-v900','scout-analysis'].includes(last))return last;
    return 'scout-dashboard';
  }
  return 'dashboard';
}
function reveal(){
  const target=chooseInitial();
  try{window.showView?.(target,window.botonVista?.(target)||null)}catch(err){console.warn('V11.8 initial route',err)}
  try{if(target==='scout-dashboard')window.scoutRenderHome?.();if(target==='scout-workspace-v900')window.v900Open?.();if(target==='scout-match-mode')window.v800Open?.()}catch(_){ }
  updateBody(target);
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('v118-booting')));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',reveal,{once:true});else reveal();
setTimeout(()=>document.documentElement.classList.remove('v118-booting'),1800);

/* Remove legacy links left by old templates without deleting compatibility code. */
setTimeout(()=>{
  document.querySelectorAll('button').forEach(b=>{const oc=String(b.getAttribute('onclick')||'');if(oc.includes("v930Open('clasico')")){b.remove()}});
  try{window.scoutRenderHome?.()}catch(_){ }
},0);
window.VC_V118_PRO={version:VERSION,diagnostics:()=>({version:VERSION,classicVisible:!!$('scouting')&&getComputedStyle($('scouting')).display!=='none',last:localStorage.getItem('v118_last_professional_view')||'',workspace:localStorage.getItem('volley_workspace_v610')||''})};
})();
