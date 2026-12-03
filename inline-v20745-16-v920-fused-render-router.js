
(()=>{
'use strict';
const VERSION='9.2.0';
const homeRender=window.scoutRenderHome;
const analysisRender=window.scoutRenderAnalysis;
const matchRender=window.v800Render;
const workspaceRender=window.v900Render;

let frame=0,fastFrame=0,rendering=false,lastSurface='',lastDuration=0,lastReason='',renderCount=0,fastCount=0;
const queuedReasons=new Set();

function activeSurface(){
  const ids=['scout-match-mode','scout-workspace-v900','scout-analysis','scout-dashboard','scout-video-hub','scout-safe','scout-plan','scout-matchup','scout-season','competicion'];
  return ids.find(id=>document.getElementById(id)?.classList.contains('active'))||'';
}
function prepare(){
  try{return window.VC_SCOUT_FAST_BRIDGE_V92?.prepare?.()||window.VC_SCOUT_CORE?.getActive?.()||null}
  catch(_){return window.VC_SCOUT_CORE?.getActive?.()||null}
}
function renderNow(reason='manual'){
  if(rendering)return;
  rendering=true;
  const t0=performance.now(),s=activeSurface();
  lastSurface=s;lastReason=reason;renderCount++;
  try{
    prepare();
    if(s==='scout-match-mode'){
      matchRender?.();
    }else if(s==='scout-workspace-v900'){
      workspaceRender?.();
    }else if(s==='scout-analysis'){
      analysisRender?.();
    }else if(s==='scout-dashboard'){
      homeRender?.();
    }else{
      /* Other scouting views own their render lifecycle; do not repaint hidden UI. */
    }
  }catch(err){
    console.error('V9.2 render router',err);
  }finally{
    lastDuration=Math.round((performance.now()-t0)*10)/10;
    rendering=false;
  }
}
function request(reason='mutation'){
  queuedReasons.add(reason);
  if(frame)return;
  frame=requestAnimationFrame(()=>{
    frame=0;
    const why=[...queuedReasons].join(',');queuedReasons.clear();
    renderNow(why||reason);
  });
}
function renderFastNow(reason='action'){
  const s=activeSurface();fastCount++;
  try{
    if(s==='scout-match-mode'){
      window.v910MatchModeFastRender?.();
    }else if(s==='scout-workspace-v900'){
      window.v900RenderFast?.();
    }
  }catch(err){console.warn('V9.2 fast render',err)}
}
function requestFast(reason='action'){
  if(fastFrame)return;
  fastFrame=requestAnimationFrame(()=>{fastFrame=0;renderFastNow(reason)});
}

/* V12.5: modern surfaces use one fused render path; classic rendering has been retired. */
window.scoutRender=function(){request('scoutRender');return window.VC_SCOUT_CORE?.getActive?.()||null};

/* Public diagnostic/manual hooks. */
window.VC_SCOUT_RENDER_V92={
  version:VERSION,
  request,
  requestFast,
  now:renderNow,
  surface:activeSurface,
  diagnostics:()=>({
    version:VERSION,
    surface:activeSurface(),
    lastSurface,lastReason,lastDurationMs:lastDuration,
    renderCount,fastCount,
    classicRenderRetired:true,
    journalMode:'full-on-critical + live-rally-delta-on-action'
  })
};

/* Navigation gets one consolidated render request after the view settles. */
const showBase=window.showView;
if(typeof showBase==='function'&&!showBase.__v920){
  const wrapped=function(id,btn){
    const out=showBase.apply(this,arguments);
    if(['scout-match-mode','scout-workspace-v900','scout-analysis','scout-dashboard'].includes(id)&&!window.VC_V930_UNIFIED?.ownsView?.(id)){
      request('navigation:'+id);
    }
    return out;
  };
  wrapped.__v920=true;window.showView=wrapped;
}
})();
