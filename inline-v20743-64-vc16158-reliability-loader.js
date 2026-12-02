
/* V16.1.5.8 · Load diagnostics only on a user click; no extra startup work. */
(()=>{
 'use strict';
 let pending=null;
 window.vc16158OpenAudit=function(){
   const api=window.VC_DATA_RELIABILITY_16158;
   if(api)return api.open();
   if(pending)return pending;
   pending=new Promise(resolve=>{
     const script=document.createElement('script');
     script.src='./125-vc16158-data-reliability.js?v=16.1.5.8';
     script.async=true;
     script.onload=()=>{pending=null;resolve(window.VC_DATA_RELIABILITY_16158?.open?.()||false)};
     script.onerror=()=>{pending=null;alert('No se ha podido cargar la auditoría. Comprueba que el archivo 125 está publicado.');resolve(false)};
     document.head.appendChild(script);
   });
   return pending;
 };
})();
