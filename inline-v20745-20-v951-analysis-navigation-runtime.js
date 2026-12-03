
(()=>{
'use strict';
const VERSION='9.5.1';

/* Analysis reads the active/saved scouting and does not change team/session
   ownership. It is safe to open while the match is live or merely saved. */
const showBase=window.showView;
if(typeof showBase==='function'&&!showBase.__v951){
  const wrapped=function(id,btn){
    if(id==='scout-analysis'){
      /* Bypass historical "pending session" navigation wrappers by temporarily
         marking this transition as an allowed scouting surface. The actual
         showView chain already has scout-analysis in its allowlist above. */
      const out=showBase.apply(this,arguments);
      try{
        window.VC_V930_UNIFIED?.invalidateAnalysis?.();
        window.VC_SCOUT_RENDER_V92?.request?.('v951-open-analysis');
      }catch(_){}
      return out;
    }
    return showBase.apply(this,arguments);
  };
  wrapped.__v951=true;window.showView=wrapped;
}

/* If an old button routes directly through V9.4, Analysis still uses the same
   exhaustive engine; this only fixes navigation state. */
const open940=window.v940Open;
if(typeof open940==='function'&&!open940.__v951){
  const wrapped=async function(area,...rest){
    if(area==='analisis'){
      try{
        document.getElementById('v940-professional-nav')?.classList.remove('hidden');
      }catch(_){}
    }
    return open940.call(this,area,...rest);
  };
  wrapped.__v951=true;window.v940Open=wrapped;
}

window.VC_V951_FIX={
  version:VERSION,
  diagnostics:()=>({
    version:VERSION,
    videoTopLevel:!!document.getElementById('workspace-video-btn'),
    videoRemovedFromScoutingNav:!document.querySelector('#v940-professional-nav [data-v940-area="video"]'),
    managementVisible:!!document.querySelector('#v940-professional-nav [data-v940-area="gestion"]'),
    analysisAllowedWhileOpen:true,
    activeView:['scout-match-mode','scout-workspace-v900','scout-analysis','scout-video-hub']
      .find(id=>document.getElementById(id)?.classList.contains('active'))||null
  })
};
})();
