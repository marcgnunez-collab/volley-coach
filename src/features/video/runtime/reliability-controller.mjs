/* UI-only commands for the existing recording/recovery ports. */
export function createVideoReliabilityController({root,doc,state,feedback,refresh,getRec,getDelay,version,isDisposed}){
 const pending=new Set();
 const notify=(...args)=>{if(!isDisposed())return feedback(...args)};
 async function execute(name){
  const rec=getRec(),del=getDelay();
  if(name==='pause'){
    if(!rec.active||rec.stopping)return notify('No hay una grabación que se pueda pausar.','warn');
    if(typeof root.vcRecordingTogglePause!=='function')return notify('El control original de REC no está disponible.','error');
    root.vcRecordingTogglePause();notify('Se ha enviado la orden al grabador. Verifica su nuevo estado.');refresh();return;
  }
  if(name==='delay'){
    if(!del.running||typeof root.liveDelayReturn!=='function')return notify('El Delay no está activo. Inicia la cámara primero.','warn');
    root.liveDelayReturn();notify('Vuelta a la reproducción diferida solicitada.');refresh();return;
  }
  if(name==='recovery'){
    if(typeof root.vcRecordingRecover!=='function')return notify('El recuperador de grabaciones no está disponible.','error');
    await root.vcRecordingRecover();notify('Se ha abierto la recuperación local. No borres sesiones sin exportarlas.');return;
  }
  if(name==='settings'){
    if(typeof root.openLiveDelay!=='function')return notify('No se puede abrir la configuración de vídeo.','error');
    root.openLiveDelay();notify('Comprueba fuente, calidad, modo de guardado y permisos de cámara.');return;
  }
  if(name==='persist'){
    const storageApi=root.navigator?.storage;
    if(typeof storageApi?.persist!=='function')return notify('Este navegador no permite solicitar almacenamiento persistente. Exporta los vídeos después de cada sesión.','warn');
    try{const accepted=await storageApi.persist();notify(accepted?'Almacenamiento persistente concedido; sigue siendo necesario exportar los vídeos.':'El navegador no ha concedido almacenamiento persistente. Exporta los vídeos a un archivo.',accepted?'info':'warn')}
    catch(err){if(!isDisposed())state.lastError=String(err);notify('No se pudo solicitar persistencia: '+String(err?.message||err),'error')}
    return;
  }
  if(name==='export'){
    const data={version:version,capturedAt:new Date().toISOString(),recording:getRec(),delay:getDelay(),storage:state.storage?{usage:state.storage.usage??null,quota:state.storage.quota??null}:null,scope:'Diagnóstico local; no confirma sincronización en la nube'};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});
    const url=root.URL.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download='Volley_Coach_V18.2_diagnostico_video.json';a.hidden=true;doc.body.append(a);a.click();a.remove();root.setTimeout(()=>root.URL.revokeObjectURL(url),3000);
    notify('Informe de vídeo preparado. Puede incluir detalles del dispositivo o del partido.');return;
  }
 }
 async function action(name){
  if(isDisposed()||pending.has(name))return false;
  pending.add(name);
  try{return await execute(name)}
  catch(err){if(!isDisposed()){state.lastError=String(err);notify('Error: '+String(err?.message||err),'error')}return false}
  finally{pending.delete(name)}
 }
 return {action};
}
