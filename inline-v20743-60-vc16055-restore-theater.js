
/* V16.0.5.5: restore original 16.0.4.4 theater button in the V16.0.5.4 cockpit.
   Reparents only existing button nodes: video element and coding state never move. */
(()=>{
 'use strict';
 if(window.VC_16055_DESIGN)return;
 const $=id=>document.getElementById(id);
 let mounted=false;
 function restoreControls(){
   const card=$('v112-video-drawer')?.querySelector('.v112-video-card');
   const head=card?.querySelector('.v800-card-head');
   const theater=$('vc1644-theater-btn');
   if(!head||!theater)return false;
   let holder=$('vc55-video-controls');
   if(!holder){holder=document.createElement('div');holder.id='vc55-video-controls';holder.className='vc55-video-controls';head.appendChild(holder)}
   const focus=$('vc1644-focus-code');
   if(focus&&focus.parentElement!==holder)holder.appendChild(focus);
   if(theater.parentElement!==holder)holder.appendChild(theater);
   theater.title='Ampliar el vídeo sin salir del modo codificación (Esc para cerrar)';
   mounted=true;return true;
 }
 function boot(){
   if(restoreControls())return;
   let attempts=0;
   const retry=()=>{if(restoreControls())return;if(++attempts<10)requestAnimationFrame(retry)};
   requestAnimationFrame(retry);
 }
 window.VC_16055_DESIGN={version:'16.0.5.5',restoreControls,diagnostics:()=>({mounted,videoButtonVisible:!!$('vc55-video-controls')?.contains($('vc1644-theater-btn')),theater:!!$('v112-video-drawer')?.classList.contains('vc1644-theater')})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

