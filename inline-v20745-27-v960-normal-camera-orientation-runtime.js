
(()=>{
'use strict';
const VERSION='9.6.0';
try{
  if(!localStorage.getItem('v960_orientation_migrated')){
    localStorage.setItem('volley_publisher_orientation','auto');
    localStorage.setItem('volley_remote_view_orientation','auto');
    localStorage.setItem('v960_orientation_migrated','1');
  }
}catch(_){}
window.VC_V960_CAMERA_ORIENTATION={
  version:VERSION,
  diagnostics:()=>({
    version:VERSION,
    publisherPreference:window.VC_REMOTE_CAMERA?.getPublisherOrientationPreference?.()||null,
    publisherOrientation:window.VC_REMOTE_CAMERA?.getPublisherOrientation?.()||null,
    recording:window.VC_REMOTE_CAMERA?.getLiveRecordingDiagnostics?.()||null,
    behavior:'AUTO sigue la orientación física del móvil. REC fija 16:9 o 9:16 al iniciar el archivo.'
  })
};
})();
