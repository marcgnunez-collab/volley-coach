
(()=>{
'use strict';
const VIDEO_VIEWS=new Set(['scout-video-hub']);
const SCOUT_VIEWS=new Set(['scout-dashboard','scout-workspace-v900','scout-match-mode','scouting','competicion','scout-season','scout-analysis','scout-plan','scout-matchup','v11-reports']);
const savedWorkspace=localStorage.getItem('volley_workspace_v610');
let currentWorkspace=['training','scouting','video'].includes(savedWorkspace)?savedWorkspace:'training';
function applyWorkspace(mode){
  currentWorkspace=['training','scouting','video'].includes(mode)?mode:'training';
  localStorage.setItem('volley_workspace_v610',currentWorkspace);
  document.getElementById('training-nav')?.classList.toggle('hidden',currentWorkspace!=='training');
  document.getElementById('scouting-nav')?.classList.toggle('hidden',currentWorkspace!=='scouting');
  document.getElementById('video-nav')?.classList.toggle('hidden',currentWorkspace!=='video');
  document.getElementById('workspace-training-btn')?.classList.toggle('active',currentWorkspace==='training');
  document.getElementById('workspace-scouting-btn')?.classList.toggle('active',currentWorkspace==='scouting');
  document.getElementById('workspace-video-btn')?.classList.toggle('active',currentWorkspace==='video');
  document.body.classList.toggle('workspace-scouting',currentWorkspace==='scouting');
  document.body.classList.toggle('workspace-video',currentWorkspace==='video');
}
window.openWorkspace=function(mode){
  /* V9.5.3: workspaces are independent. A live/saved scouting is protected by
     Journal/local/cloud and no longer blocks Training or Planning navigation. */
  applyWorkspace(mode);
  const target=mode==='scouting'?'scout-dashboard':mode==='video'?'scout-video-hub':'dashboard';
  showView(target,botonVista(target));
};
window.botonVista=function(id){return document.querySelector(`.tab-btn[data-view="${id}"]`)||null};
const prevShow=window.showView;
window.showView=function(id,btn){
  /* V9.5.3: never redirect a Training/Planning button because a scouting exists. */
  const mode=VIDEO_VIEWS.has(id)?'video':SCOUT_VIEWS.has(id)?'scouting':'training';
  applyWorkspace(mode);
  const out=prevShow(id,btn||botonVista(id));
  if(window.VC_V930_UNIFIED?.afterView){window.VC_V930_UNIFIED.afterView(id)}
  else{
    if(id==='scout-dashboard'&&typeof window.scoutRenderHome==='function')window.scoutRenderHome();
    if(id==='scout-match-mode'&&typeof window.v800Open==='function')window.v800Open();
    if(id==='scout-video-hub'&&typeof window.v780Open==='function')window.v780Open();
    if(id==='scout-season'&&typeof window.v790Open==='function')window.v790Open();
    if(id==='scout-analysis'&&typeof window.scoutRenderAnalysis==='function')window.scoutRenderAnalysis();
    if(id==='scout-plan'&&typeof window.scoutV660Render==='function')window.scoutV660Render();
    if(id==='scout-matchup'&&typeof window.scoutV670Render==='function')window.scoutV670Render();
  }
  return out
};
/* V11.8: solo restaurar el área. La primera vista la decide el router profesional antes de revelar la interfaz. */
applyWorkspace(currentWorkspace);
})();
