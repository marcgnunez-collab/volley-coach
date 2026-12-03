
(()=>{
'use strict';
const VERSION='9.5.8';

/* V9.6.0: no se fuerza horizontal desde el ordenador.
   La orientación sigue físicamente al móvil en modo Automático. */
try{
  const saved=localStorage.getItem('volley_remote_view_orientation');
  if(!saved)localStorage.setItem('volley_remote_view_orientation','auto');
}catch(_){}

window.VC_V958_VIDEO_PIPELINE={
  version:VERSION,
  diagnostics:()=>({
    version:VERSION,
    remoteConnected:window.VC_REMOTE_CAMERA?.isConnected?.()||false,
    liveRecording:window.VC_REMOTE_CAMERA?.getLiveRecordingDiagnostics?.()||null,
    recording:window.vcRecordingDiagnostics?.()||null,
    delay:window.liveDelayDiagnostics?.()||null,
    rule:'MOBILE ORIENTATION -> RAW LIVE -> REC | RAW LIVE -> Delay buffer | Delay never -> REC'
  })
};
})();
