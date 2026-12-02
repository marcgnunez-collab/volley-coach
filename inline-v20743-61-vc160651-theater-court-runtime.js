
/* Only refreshes the already-present court when the existing theater is activated. */
(()=>{
 'use strict';
 if(window.VC_160651_THEATER_FIX)return;
 const drawer=document.getElementById('v112-video-drawer');
 if(!drawer)return;
 let scheduled=false,opened=0,sourceAnchor=null,sourceNode=null;
 function synchronizeSourcePanel(active){
   // V16.0.5.4 moved selectors by id, but this selector has only a CLASS.
   // Reparent the original node (not a copy) into the existing details panel.
   const settings=document.getElementById('vc54-video-settings');
   if(active){
     const source=drawer.querySelector('.v116-source-selector');
     if(!source||!settings||source.parentElement===settings)return;
     sourceNode=source;
     sourceAnchor=document.createComment('vc651-source-original-position');
     source.parentNode?.insertBefore(sourceAnchor,source);
     settings.appendChild(source);
   }else if(sourceNode&&sourceAnchor?.parentNode){
     sourceAnchor.parentNode.insertBefore(sourceNode,sourceAnchor);
     sourceAnchor.remove();sourceNode=null;sourceAnchor=null;
   }
 }
 function refresh(){
   if(scheduled)return;
   scheduled=true;
   requestAnimationFrame(()=>{
     scheduled=false;
     const open=drawer.classList.contains('vc1644-theater');
     synchronizeSourcePanel(open);
     if(!open)return;
     try{window.VC_16054_COCKPIT?.apply?.()}catch(_){ }
     try{window.v800RefreshTheaterCourt?.()}catch(e){console.warn('Theater: error pintando alineación',e)}
     opened++;
   });
 }
 new MutationObserver(refresh).observe(drawer,{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',()=>{if(drawer.classList.contains('vc1644-theater'))refresh()},{passive:true});
 if(drawer.classList.contains('vc1644-theater'))refresh();
 window.VC_160651_THEATER_FIX={version:'16.0.6.5.2',refresh,diagnostics:()=>({active:drawer.classList.contains('vc1644-theater'),repaints:opened,courtPlayers:document.querySelectorAll('#v800-court-own .v800-pos').length,courtInTheater:!!drawer.querySelector('#vc54-court-slot .v800-court-card')})};
})();
