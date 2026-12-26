
/* V15.3.2 · Diagnostico de solo lectura, sin nuevos motores ni sincronizacion. */
window.vc1532ShowCloudDiagnostic=function(){
  var v=window.VC_V962_CLOUD_EFFICIENT?.diagnostics?.()||{};
  var r=window.VC_DEVICE_SYNC?.diagnostics?.()||{};
  var account=!!v.connected;
  var lines=[
    'Volley Coach · diagnostico de nube · versión '+(document.documentElement.dataset.vcVersion||'desconocida'),
    'Sesión activa: '+(account?'sí':'no'),
    'Realtime: '+String(r.realtimeState||'no disponible'),
    'Pendientes: '+(v.dirty?'sí':'no'),
    'Enviando: '+(v.syncing?'sí':'no'),
    'Errores consecutivos: '+Number(v.failureCount||0),
    'Conflictos de versión detectados: '+Number(v.conflictCount||0),
    'Revisión local / última confirmada: '+Number(v.localRevision||0)+' / '+Number(v.lastConfirmedRevision??-1),
    'Último error: '+String(v.lastSyncError||'ninguno'),
    'Última lectura: '+(v.lastReadAt?new Date(v.lastReadAt).toLocaleString('es-ES'):'ninguna'),
    'Última escritura: '+(v.lastWriteAt?new Date(v.lastWriteAt).toLocaleString('es-ES'):'ninguna'),
    'Envío a la nube: '+String(window.VC_CLOUD_CHANGES?.report?.()||'copia completa'),
    'Modo almacenamiento: '+String(window.VC_STORAGE_QUOTA_1531?.getMode?.()||'sin datos'),
    'Espacio en este dispositivo: '+String(window.VC_LOCAL_SPACE?.report?.()||'sin datos'),
    'Conectividad navegador: '+(navigator.onLine?'online':'offline')
  ];
  var report=lines.join('\n');
  var area=document.getElementById('vc1532-cloud-report');
  if(!area){
    var modal=document.createElement('div');modal.id='vc1532-cloud-report';
    modal.style.cssText='position:fixed;inset:0;background:#0a1c2de8;z-index:2147483000;display:grid;place-items:center;padding:16px';
    modal.innerHTML='<div style="background:#fff;border-radius:12px;padding:16px;width:min(620px,96vw);max-height:90vh;overflow:auto;color:#17324d;font-family:Arial"><h3>Diagnóstico de sincronización</h3><p>Solo lectura. No borra datos ni cambia la nube.</p><pre id="vc1532-cloud-text" style="white-space:pre-wrap;word-break:break-word;background:#edf3f7;padding:12px;border-radius:7px"></pre><button type="button" id="vc1532-cloud-copy">Copiar información</button> <button type="button" id="vc1532-cloud-close">Cerrar</button></div>';
    document.body.append(modal);area=modal;
    document.getElementById('vc1532-cloud-close').onclick=()=>area.remove();
    area.addEventListener('click',e=>{if(e.target===area)area.remove()});
    document.getElementById('vc1532-cloud-copy').onclick=()=>{
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(document.getElementById('vc1532-cloud-text').textContent).catch(()=>{});
      else window.prompt('Copia este diagnóstico:',document.getElementById('vc1532-cloud-text').textContent)
    };
  }
  document.getElementById('vc1532-cloud-text').textContent=report;
};
