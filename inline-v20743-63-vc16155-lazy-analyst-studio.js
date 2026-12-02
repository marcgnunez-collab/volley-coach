
/* V18.8.1 — safety-first lazy loader: never block the homepage if Analysis Pro is unavailable. */
(()=>{
 'use strict';
 const start=()=>{
  const view=document.getElementById('scout-analysis');
  if(!view)return;
  let loading=false,failed=false;
  function open(){
   if(!view.classList.contains('active'))return;
   if(window.VC_ANALYST_STUDIO_16155){window.VC_ANALYST_STUDIO_16155.open?.();return}
   if(loading||failed)return;
   loading=true;
   const script=document.createElement('script');
   script.id='vc16155-analyst-studio-script';
   script.src='./124-vc16155-analyst-studio.js?v=18.9.0&rev=20.7.26';
   script.async=true;
   script.onload=()=>{loading=false;try{if(view.classList.contains('active'))window.VC_ANALYST_STUDIO_16155?.open?.()}catch(e){console.error('Analyst Studio initialization',e)}};
   script.onerror=()=>{loading=false;failed=true;console.warn('Analyst Studio unavailable; legacy analysis remains active.')};
   document.head.appendChild(script);
  }
  new MutationObserver(open).observe(view,{attributes:true,attributeFilter:['class']});
  open();
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
