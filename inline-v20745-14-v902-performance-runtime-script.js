
(()=>{
'use strict';
const VERSION='9.0.2';

/* Integrity used to traverse the whole match on every render.
   Keep the exact original checker, but throttle it instead of deleting it. */
const fullIntegrity=window.scoutV680UpdateStatus;
let lastIntegrity=0,integrityTimer=null;
if(typeof fullIntegrity==='function'){
  window.scoutV680UpdateStatus=function(force=false){
    const now=Date.now();
    const net=document.getElementById('scout-v680-network'),
      local=document.getElementById('scout-v680-local'),
      backup=document.getElementById('scout-v680-backup');
    if(net){
      const cloud=typeof cloudUser!=='undefined'&&cloudUser;
      net.textContent=navigator.onLine?(cloud?'Online · nube disponible':'Online · local'):'Offline · local';
      net.className='scout-v680-chip '+(navigator.onLine?'ok':'warn');
    }
    if(local){local.textContent='Local protegido';local.className='scout-v680-chip ok'}
    if(backup&&window.VC_V902_PERFORMANCE?.lastJournalAt){
      backup.textContent='Journal inmediato ✓';backup.className='scout-v680-chip ok';
    }
    if(force||now-lastIntegrity>3500){
      lastIntegrity=now;
      clearTimeout(integrityTimer);integrityTimer=null;
      return fullIntegrity();
    }
    clearTimeout(integrityTimer);
    integrityTimer=setTimeout(()=>{lastIntegrity=Date.now();try{fullIntegrity()}catch(_){}},900);
  };
}

/* Cloud autosave remains exhaustive, but waits longer during rapid scouting input.
   Manual cloud upload/download functions are unchanged. */
if(typeof programarSubidaCloud==='function'){
  const cloudScheduleBase=programarSubidaCloud;
  let v902CloudTimer=null;
  programarSubidaCloud=function(){
    let active=false;
    try{active=!!window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()}catch(_){}
    if(!active)return cloudScheduleBase();
    if(typeof cloudApplying!=='undefined'&&cloudApplying)return;
    if(typeof cloudUser==='undefined'||!cloudUser)return;
    clearTimeout(v902CloudTimer);
    v902CloudTimer=setTimeout(()=>{
      const send=()=>{try{void subirNube(false)}catch(_){}};
      if('requestIdleCallback'in window)requestIdleCallback(send,{timeout:900});
      else send();
    },1400);
  };
}

/* Force pending local commit before analysis/PDF/export paths.
   The analytical calculations themselves are untouched. */
function flush(){try{return window.scoutV902Flush?.()}catch(_){return null}}
['scoutV752ExportAnalysisPDF','scoutV757ExportAnalysisPDF','scoutV752ExportOfficialPDF','scoutV757ExportOfficialPDF','scoutExportCSV','scoutExportJSON'].forEach(name=>{
  const base=window[name];if(typeof base!=='function'||base.__v902wrapped)return;
  const wrapped=function(...args){
    const p=flush();
    if(p&&typeof p.then==='function')return p.then(()=>base.apply(this,args));
    return base.apply(this,args);
  };
  wrapped.__v902wrapped=true;window[name]=wrapped;
});

const showBase=window.showView;
if(typeof showBase==='function'){
  window.showView=function(id,btn){
    if(id==='scout-analysis'||id==='scout-safe')try{void flush()}catch(_){}
    const out=showBase.apply(this,arguments);
    if(id==='scout-analysis'&&!window.VC_V930_UNIFIED)setTimeout(()=>{try{window.VC_SCOUT_RENDER_V92?.request?.('open-analysis')||window.scoutRenderAnalysis?.()}catch(_){}},0);
    return out;
  };
}

let lastJournalAt=0;
const jr=window.scoutV902JournalReadAll;
if(typeof jr==='function'){
  const old=window.scoutV902JournalReadAll;
  window.scoutV902JournalReadAll=async function(){const out=await old();return out};
}
window.VC_V902_PERFORMANCE={
  version:VERSION,
  get lastJournalAt(){return lastJournalAt},
  exhaustiveAnalysis:true,
  diagnostics:()=>({
    version:VERSION,
    exhaustiveAnalysis:true,
    journal:typeof window.scoutV902JournalReadAll==='function',
    flush:typeof window.scoutV902Flush==='function',
    workspaceFastRender:typeof window.v900RenderFast==='function',
    integrityThrottled:typeof fullIntegrity==='function'
  })
};
})();
