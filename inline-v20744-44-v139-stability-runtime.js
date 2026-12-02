
(()=>{
'use strict';
const VERSION='14.0.0';
const ROUTES={scouting:'scout-workspace-v900','scout-safe':'v11-management','scout-postmatch':'scout-analysis'};
const $=id=>document.getElementById(id);
let released=false,observer=null,lastAudit=null;

function normalizeView(id){return ROUTES[id]||id}
function installRouteGuard(){
  const base=window.showView;
  if(typeof base!=='function'||base.__v139)return;
  const wrapped=function(id,btn){
    const target=normalizeView(id);
    const actualBtn=target!==id?(window.botonVista?.(target)||btn):btn;
    return base.call(this,target,actualBtn);
  };
  wrapped.__v139=true;window.showView=wrapped;
}
function hardenNode(root){
  const nodes=[];
  if(root?.nodeType===1&&root.matches?.('[onclick]:not(button):not(input):not(select):not(textarea):not(a):not(summary)'))nodes.push(root);
  root?.querySelectorAll?.('[onclick]:not(button):not(input):not(select):not(textarea):not(a):not(summary)').forEach(el=>nodes.push(el));
  nodes.forEach(el=>{
    if(!el.hasAttribute('role'))el.setAttribute('role','button');
    if(!el.hasAttribute('tabindex'))el.tabIndex=0;
  });
}
function installDynamicTouchGuard(){
  hardenNode(document.body);
  if(observer)return;
  observer=new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>hardenNode(n))));
  observer.observe(document.body,{childList:true,subtree:true});
}
function duplicateIds(){
  const seen=new Map(),dups=[];
  document.querySelectorAll('[id]').forEach(el=>{const id=el.id;if(!id)return;if(seen.has(id))dups.push(id);else seen.set(id,el)});
  return [...new Set(dups)];
}
function runAudit(){
  const activeViews=[...document.querySelectorAll('.view.active')].map(x=>x.id);
  const required={
    matchState:!!window.MatchState?.getActive,
    proWorkspace:!!$('scout-workspace-v900'),
    matchMode:!!$('scout-match-mode'),
    videoReview:!!$('scout-video-hub'),
    analysis:!!$('scout-analysis'),
    saveState:!!window.VC_SAVE_STATE,
    deviceSync:!!window.VC_DEVICE_SYNC,
    pdfOfficial:typeof window.scoutV753DownloadOfficialPdf==='function'||typeof window.scoutDownloadOfficialPdf==='function',
    parser:typeof window.scoutParseCode==='function'||typeof window.v900ParseCode==='function'||typeof window.scoutPushAction==='function'
  };
  const legacy=$('scouting');
  const legacyVisible=!!legacy&&legacy.classList.contains('active')&&getComputedStyle(legacy).display!=='none';
  const touch=window.VC_DEVICE_SYNC?.diagnostics?.().touchIssues||[];
  const dups=duplicateIds();
  lastAudit={version:VERSION,at:Date.now(),activeViews,required,missing:Object.entries(required).filter(([,v])=>!v).map(([k])=>k),duplicateIds:dups,legacyVisible,touchIssues:touch.slice(0,30),serviceWorker:'serviceWorker' in navigator,manifest:!!document.querySelector('link[rel="manifest"]')};
  if(lastAudit.missing.length||dups.length||legacyVisible)console.warn('V13.9 stability audit',lastAudit);
  return lastAudit;
}
function releaseBoot(){
  if(released)return;released=true;
  try{if($('scouting')?.classList.contains('active'))window.showView?.('scout-workspace-v900',window.botonVista?.('scout-workspace-v900'))}catch(_){}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    document.documentElement.classList.remove('v139-booting');
    runAudit();
  }));
}
function boot(){
  installRouteGuard();
  installDynamicTouchGuard();
  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target?.matches?.('[role="button"][onclick]')){e.preventDefault();e.target.click()}
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(runAudit,120)});
  window.addEventListener('pageshow',()=>setTimeout(runAudit,120));
  setTimeout(releaseBoot,0);
}
window.v139RunAudit=runAudit;
window.VC_STABILITY={version:VERSION,audit:runAudit,diagnostics:()=>lastAudit||runAudit(),releaseBoot};
try{if(window.MatchState){window.MatchState.version=VERSION;window.MatchState.schema='vc.match-state/13.9'}}catch(_){}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
setTimeout(releaseBoot,5000);
})();
