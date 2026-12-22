
/* V16.0.6.5.2: move the EXISTING court container inside the video card only while theater is active.
   No cloned pitch, video source, rally, listeners, or match state. */
(()=>{
 'use strict';
 if(window.VC_160652_THEATER_PRO)return;
 const $=id=>document.getElementById(id);
 let anchor=null,inserted=false,scheduled=false,wasTheater=false,courtVisible=true,changes=0;
 const drawer=$('v112-video-drawer');if(!drawer)return;
 const isTheater=()=>drawer.classList.contains('vc1644-theater');
 function button(){
   let b=$('vc1652-mini-court-button');if(b)return b;
   const head=drawer.querySelector('.v112-video-card .v800-card-head');if(!head)return null;
   const controls=$('vc55-video-controls')||head;
   b=document.createElement('button');b.id='vc1652-mini-court-button';b.type='button';
   b.setAttribute('aria-label','Mostrar u ocultar mini pista');
   b.addEventListener('click',()=>{
     courtVisible=!courtVisible;
     drawer.classList.toggle('vc1652-court-hidden',!courtVisible);
     b.setAttribute('aria-pressed',String(courtVisible));
     b.textContent=courtVisible?'Ocultar pista':'Mostrar pista';
     if(courtVisible){try{window.v800RefreshTheaterCourt?.()}catch(_){}}
   });
   controls.insertBefore(b,controls.firstChild);
   return b;
 }
 function sync(){
   scheduled=false;
   const card=drawer.querySelector('.v112-video-card'),slot=$('vc54-court-slot');
   const active=isTheater()&&!!card&&!!slot;
   if(active){
     if(!inserted){
       anchor=document.createComment('vc1652:original-court-slot');
       slot.parentNode?.insertBefore(anchor,slot);
       inserted=true;
     }
     const host=$('vc223-players-body')||card;
     if(slot.parentElement!==host){host.appendChild(slot);changes++}
     if(!wasTheater){
       courtVisible=window.matchMedia?.('(min-width: 701px)').matches??true;
       drawer.classList.toggle('vc1652-court-hidden',!courtVisible);
       wasTheater=true;
     }
     const b=button();if(b){b.textContent=courtVisible?'Ocultar pista':'Mostrar pista';b.setAttribute('aria-pressed',String(courtVisible));}
     try{window.v800RefreshTheaterCourt?.()}catch(_){ }
   }else{
     if(inserted&&anchor?.parentNode&&slot&&slot.parentElement!==anchor.parentNode){
       anchor.parentNode.insertBefore(slot,anchor.nextSibling);changes++;
     }
     if(!isTheater()){wasTheater=false;/* V21.27.0: quitar una clase ausente también avisa al observador y repetía este ciclo sin fin. */if(drawer.classList.contains('vc1652-court-hidden'))drawer.classList.remove('vc1652-court-hidden')}
   }
 }
 function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(sync)}
 new MutationObserver(schedule).observe(drawer,{attributes:true,attributeFilter:['class']});
 const view=$('scout-match-mode');if(view)new MutationObserver(schedule).observe(view,{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',()=>{if(isTheater())schedule()},{passive:true});
 schedule();
 window.VC_160652_THEATER_PRO={version:'16.0.6.5.2',refresh:schedule,diagnostics:()=>({active:isTheater(),courtParent:$('vc54-court-slot')?.parentElement?.className||null,visible:!drawer.classList.contains('vc1652-court-hidden'),changes})};
})();

