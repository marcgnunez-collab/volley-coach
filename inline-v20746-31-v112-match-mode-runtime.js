
(()=>{
'use strict';
const VERSION='11.2.0';
const $=id=>document.getElementById(id);
function activeTab(name){
  document.querySelectorAll('.v112-match-commandbar [data-v112-tab]').forEach(b=>b.classList.toggle('active',b.dataset.v112Tab===name));
  document.body.classList.remove('v112-focus-lineup','v112-focus-rally','v112-focus-stats','v112-focus-set');
  if(['lineup','rally','stats','set'].includes(name))document.body.classList.add(`v112-focus-${name}`);
}
window.v112ToggleVideo=function(force){
  const shell=$('v800-shell');if(!shell)return;
  const open=typeof force==='boolean'?force:!shell.classList.contains('v112-video-open');
  shell.classList.toggle('v112-video-open',open);
  if(open){activeTab('video');setTimeout(()=>$('v112-video-drawer')?.scrollIntoView({behavior:'smooth',block:'start'}),30)}
  else activeTab('live');
};
window.v112MatchTab=function(name){
  if(name==='video'){activeTab('video');v112ToggleVideo(true);return}
  $('v800-shell')?.classList.remove('v112-video-open');
  activeTab(name);
  if(name==='live'){document.querySelector('.v112-control-card')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(name==='lineup'){document.querySelector('.v112-court-card')?.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(name==='rally'){document.querySelector('.v112-live-rally-box')?.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(name==='stats'){document.querySelector('.v112-kpi-card')?.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(name==='set'){document.querySelector('.v112-set-card')?.scrollIntoView({behavior:'smooth',block:'center'});return}
};

/* Preserve old callers: translate the historical match-view selector into V11.2 surfaces. */
const oldView=window.v910SetMatchView;
if(typeof oldView==='function'&&!oldView.__v112){
 const wrapped=function(mode){
   let out;try{out=oldView.apply(this,arguments)}catch(_){}
   if(mode==='video')setTimeout(()=>v112ToggleVideo(true),0);
   else if(mode==='directo')setTimeout(()=>v112ToggleVideo(false),0);
   else if(mode==='lectura')setTimeout(()=>{activeTab('stats');document.querySelector('.v112-kpi-card')?.scrollIntoView({behavior:'smooth',block:'center'})},0);
   return out;
 };
 wrapped.__v112=true;window.v910SetMatchView=wrapped;
}
window.v940MatchView=function(mode){
  if(mode==='video')return v112ToggleVideo(true);
  if(mode==='directo')return v112ToggleVideo(false);
  try{return window.v910SetMatchView?.(mode)}catch(_){}
};

/* The old V10 button remains in DOM but Match Mode no longer depends on it. */
const intel=$('v1000-intelligence-btn');if(intel)intel.style.display='none';
activeTab('live');
window.VC_V112_MATCH_MODE={version:VERSION,diagnostics:()=>({version:VERSION,videoOpen:$('v800-shell')?.classList.contains('v112-video-open')||false,dataModelChanged:false,scoreEngineChanged:false,videoPipelineChanged:false})};
})();
