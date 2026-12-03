
/* V16.0.5.9 · Updates are offered, not forced during active scouting/recording. */
(()=>{
  'use strict';
  if(!('serviceWorker' in navigator))return;
  let notified=false;
  function announce(){
    if(notified)return;notified=true;
    const notice=document.createElement('div');
    notice.id='vc59-new-version-notice';
    notice.setAttribute('role','status');
    notice.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;max-width:390px;z-index:2147483000;background:#102c4b;color:#fff;border-radius:12px;padding:13px 15px;box-shadow:0 10px 32px #08213b55;display:flex;gap:10px;align-items:center;justify-content:space-between;font:600 13px/1.35 system-ui,sans-serif';
    const msg=document.createElement('span');msg.textContent='Hay una actualización disponible. Aplícala cuando termines de guardar o grabar.';
    const btn=document.createElement('button');btn.textContent='Actualizar';btn.style.cssText='background:#fff;color:#123c63;border:0;border-radius:7px;padding:9px 12px;font-weight:750;cursor:pointer';
    btn.addEventListener('click',()=>{
      const c=window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{};
      if(c.dirty||c.syncing||c.lastSyncError){
        const ok=window.confirm('Hay cambios locales pendientes, una sincronización en curso o un error de nube. Actualizar ahora puede interrumpir el trabajo. Guarda una copia JSON y comprueba que no haya grabaciones activas antes de continuar. ¿Actualizar de todos modos?');
        if(!ok)return;
      }
      try{window.scoutSave?.(false)}catch(_){}
      location.reload();
    });
    notice.append(msg,btn);document.body?.appendChild(notice);
  }
  const hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)announce()});
  window.addEventListener('load',async()=>{
    try{
      const r=await navigator.serviceWorker.register('./service-worker.js?v=20.1.2',{updateViaCache:'none'});
      // The browser checks SW versions on register; do not also HEAD-fetch index.html.
      // register() already performs the initial update check; skip duplicate request.
      const POLL=6*60*60*1000;
      setInterval(()=>{if(navigator.onLine&&document.visibilityState==='visible')r.update().catch(()=>{})},POLL);
    }catch(err){console.warn('Actualización PWA no disponible',err)}
  },{once:true});
})();
