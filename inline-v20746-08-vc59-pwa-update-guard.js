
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
      // V21.27.1: lo pendiente de subir queda guardado en el dispositivo y se envía
      // al reabrir. Solo una grabación en marcha, o no poder guardar, exige preguntar.
      let risk='';
      try{window.scoutSave?.(false);if(window.guardarEstadoLocalSinCloud?.()===false)throw Error('guardado')}
      catch(_){risk='No se ha podido guardar en este dispositivo. Descarga una copia antes de actualizar. ¿Actualizar de todos modos?'}
      const rec=window.vcRecordingDiagnostics?.()||{},live=window.liveDelayDiagnostics?.()||{};
      if(rec.active||rec.running||rec.recording||rec.stopping||live.running||live.starting)risk='Hay una grabación o un vídeo en directo en marcha y actualizar lo cortará. ¿Actualizar de todos modos?';
      if(risk&&!window.confirm(risk))return;
      location.reload();
    });
    notice.append(msg,btn);document.body?.appendChild(notice);
  }
  // La versión que ejecuta esta pestaña, aunque ya exista otra publicada.
  const version=(document.getElementById('core-training-v150-monolithic')?.getAttribute('src')?.match(/[?&]rev=(\d+\.\d+\.\d+)/)||[])[1]||'';
  if(version)document.documentElement.dataset.vcVersion=version;
  const note=document.querySelector('.v962-cloud-note');
  if(note&&version)note.textContent+=' · Versión '+version;
  let installed=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(installed)announce();installed=true});
  window.addEventListener('load',async()=>{
    try{
      const r=await navigator.serviceWorker.register('./service-worker.js?v=20.1.2',{updateViaCache:'none'});
      // The browser checks SW versions on register; do not also HEAD-fetch index.html.
      // register() already performs the initial update check; skip duplicate request.
      // Tras una recarga forzada la pestaña no tiene controlador, pero la app ya estaba instalada.
      if(r.active)installed=true;
      // V21.27.1: una pestaña abierta busca versión nueva al volver a ella, al recuperar
      // la red y cada 5 minutos, con un minuto de separación como mínimo.
      const POLL=5*60*1000,GAP=60*1000;
      let last=Date.now();
      const check=()=>{
        if(notified||!navigator.onLine||document.visibilityState!=='visible'||Date.now()-last<GAP)return;
        last=Date.now();r.update().catch(()=>{});
      };
      setInterval(check,POLL);
      document.addEventListener('visibilitychange',check);
      window.addEventListener('focus',check);window.addEventListener('online',check);
    }catch(err){console.warn('Actualización PWA no disponible',err)}
  },{once:true});
})();
