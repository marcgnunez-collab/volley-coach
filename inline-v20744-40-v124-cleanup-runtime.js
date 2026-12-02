
(()=>{
'use strict';
const VERSION='12.5.0';
/* Postpartido V8.2 is retired: every old route resolves to the current Analysis view. */
const showBase=window.showView;if(typeof showBase==='function'&&!showBase.__v124){const wrapped=function(id,btn){if(id==='scouting')id='scout-workspace-v900';if(id==='scout-postmatch')id='scout-analysis';const out=showBase.call(this,id,id==='scout-workspace-v900'?(window.botonVista?.(id)||btn):btn);return out};wrapped.__v124=true;window.showView=wrapped}
function boot(){document.body.classList.add('v124-clean');try{document.documentElement.classList.remove('v118-booting')}catch(_){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.VC_V124={version:VERSION,diagnostics:()=>({version:VERSION,legacyScoutingVisible:getComputedStyle(document.getElementById('scouting')).display!=='none',legacyModalStubs:document.querySelectorAll('.v124-legacy-modal-stub').length,postmatchExists:!!document.getElementById('scout-postmatch'),oldScoutingNavExists:!!document.getElementById('scouting-nav'),oldV930NavExists:!!document.getElementById('v930-unified-nav'),oldV940NavExists:!!document.getElementById('v940-professional-nav'),activeView:document.querySelector('.view.active')?.id||''})};
})();
