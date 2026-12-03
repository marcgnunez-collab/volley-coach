
(()=>{
'use strict';
const VERSION='9.1.0';
let activeSurface='';
let surfaceChangedAt=Date.now();

function surface(){
  const ids=['scout-match-mode','scout-workspace-v900','scout-analysis','scout-video-hub','scout-safe','scout-dashboard'];
  return ids.find(id=>document.getElementById(id)?.classList.contains('active'))||'';
}
function updateSurface(){
  const s=surface();
  if(s!==activeSurface){activeSurface=s;surfaceChangedAt=Date.now()}
  document.body.dataset.vcScoutSurface=s||'other';
  return s;
}
const showBase=window.showView;
if(typeof showBase==='function'&&!showBase.__v910){
  const wrapped=function(id,btn){
    const out=showBase.apply(this,arguments);
    activeSurface=id;surfaceChangedAt=Date.now();document.body.dataset.vcScoutSurface=id;
    return out;
  };
  wrapped.__v910=true;window.showView=wrapped;
}

/* The full analysis engine stays unchanged. These hooks only make sure
   pending saves are consolidated before an exhaustive read/export. */
function flush(){try{return window.scoutV902Flush?.()}catch(_){return null}}
const analysisBase=window.scoutRenderAnalysis;
if(typeof analysisBase==='function'&&!analysisBase.__v910){
  const wrapped=function(...args){
    const p=flush();
    if(p&&typeof p.then==='function')return p.then(()=>analysisBase.apply(this,args));
    return analysisBase.apply(this,args);
  };
  wrapped.__v910=true;window.scoutRenderAnalysis=wrapped;
}

/* Periodic UI status is intentionally cheap. */
setInterval(()=>{if(document.visibilityState==='visible')updateSurface()},10000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')updateSurface()});

window.VC_V910_CORE={
  version:VERSION,
  surface:()=>updateSurface(),
  exhaustiveAnalysis:true,
  dataModel:'scoutingMatches>sets>rallies>actions',
  diagnostics:()=>({
    version:VERSION,
    surface:updateSurface(),
    surfaceChangedAt,
    matchView:window.VC_V910_MATCH_VIEW?.get?.()||null,
    journal:typeof window.scoutV902JournalReadAll==='function',
    vault:typeof window.scoutV893CheckpointAll==='function',
    editor:typeof window.v901OpenRallyEditor==='function',
    exhaustiveAnalysis:typeof window.scoutRenderAnalysis==='function',
    matchMode:typeof window.v800Render==='function'
  })
};
updateSurface();
})();
