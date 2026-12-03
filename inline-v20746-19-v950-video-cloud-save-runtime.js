
(()=>{
'use strict';
const VERSION='9.5.0';

function stripVaultMirror(){
  try{
    let changed=false;
    Object.values(equiposData||{}).forEach(team=>{
      if(team&&Object.prototype.hasOwnProperty.call(team,'scoutingSafeCloud')){
        delete team.scoutingSafeCloud;changed=true;
      }
    });
    return changed;
  }catch(_){return false}
}

/* Keep old IndexedDB Vault untouched, but remove its duplicated mirror from the
   active application state so JSON serialization/cloud payloads stay smaller. */
if(!localStorage.getItem('v950_vault_mirror_detached')){
  const changed=stripVaultMirror();
  localStorage.setItem('v950_vault_mirror_detached','1');
  if(changed){
    const save=()=>{try{guardarEstadoLocalSinCloud()}catch(_){}};
    if('requestIdleCallback'in window)requestIdleCallback(save,{timeout:2000});
    else setTimeout(save,1000);
  }
}

/* Cloud downloads from older versions may contain the retired mirror. Strip it
   after application. */
const applyCloudBase=window.aplicarEstadoCloud;
if(typeof applyCloudBase==='function'&&!applyCloudBase.__v950){
  const wrapped=function(state){
    const out=applyCloudBase.apply(this,arguments);
    stripVaultMirror();
    return out;
  };
  wrapped.__v950=true;window.aplicarEstadoCloud=wrapped;
}

async function forceSave(silent=false){
  try{
    if(typeof window.scoutV902Flush==='function')await window.scoutV902Flush();
    else if(typeof guardarEstadoLocalSinCloud==='function')guardarEstadoLocalSinCloud();
    try{clearTimeout(cloudSaveTimer);cloudSaveTimer=null}catch(_){}
    if(typeof subirNube==='function'&&typeof cloudUser!=='undefined'&&cloudUser){
      if(typeof window.v962ForceSync==='function')await window.v962ForceSync('force-save');
      else await subirNube(false);
      if(!silent){
        const b=document.getElementById('scout-save-badge');
        if(b)b.textContent='Guardado local + nube ✓';
      }
    }else if(!silent){
      const b=document.getElementById('scout-save-badge');
      if(b)b.textContent='Guardado local ✓ · nube no conectada';
    }
    return true;
  }catch(err){
    console.warn('V9.5 force save',err);
    return false;
  }
}
window.v950ForceSave=()=>forceSave(false);

window.v950OpenMatchVideo=function(){
  try{
    window.openWorkspace?.('scouting');
    setTimeout(async()=>{
      try{
        await window.v940Open?.('partido');
        window.v940MatchView?.('video');
      }catch(err){console.warn('V9.5 match video',err)}
    },0);
  }catch(err){console.warn('V9.5 video workspace',err)}
};

/* Manual Save and Finalize become explicit durable commits:
   local consolidation + immediate cloud upload. */
['scoutV6102SaveAndExit','scoutV6102FinalizeAndExit'].forEach(name=>{
  const base=window[name];
  if(typeof base!=='function'||base.__v950)return;
  const wrapped=async function(...args){
    const out=await base.apply(this,args);
    if(name==='scoutV6102SaveAndExit')window.scoutV6106DetachActive?.();
    await forceSave(true);
    if(name==='scoutV6102SaveAndExit')window.scoutV6106DetachActive?.();
    return out;
  };
  wrapped.__v950=true;window[name]=wrapped;
});
window.scoutFinishMatch=window.scoutV6102FinalizeAndExit;

/* V9.4 status text reflects the new model. */
const status=()=>{
  const el=document.getElementById('v940-context-save');if(!el)return;
  let cloud=false;
  try{cloud=!!cloudUser}catch(_){}
  el.textContent=cloud?'Nube auto ✓':'Local ✓';
};
setInterval(status,10000);setTimeout(status,0);

window.VC_V950_SAVE={
  version:VERSION,
  forceSave,
  stripVaultMirror,
  diagnostics:()=>({
    version:VERSION,
    cloudConnected:(()=>{try{return!!cloudUser}catch(_){return false}})(),
    online:navigator.onLine,
    vaultAutoDisabled:true,
    vaultMirrorInActiveState:Object.values(equiposData||{}).some(t=>t&&Object.prototype.hasOwnProperty.call(t,'scoutingSafeCloud')),
    journal:typeof window.scoutV902Flush==='function',
    matchVideo:!!document.getElementById('v802-youtube-url'),
    youtube:typeof window.v802LoadYouTube==='function',
    live:typeof window.openLiveDelay==='function'
  })
};
})();
