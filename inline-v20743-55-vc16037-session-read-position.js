
/* V16.0.3.7 · preserve reading position and expanded content across session redraws.
   This is presentation-only and does not change exercise order or training data. */
(()=>{
  'use strict';
  if(window.VC_TRAINING_STABILITY_16037)return;
  const active=()=>document.querySelector('#entrenamiento.view.active');
  const rail=()=>document.getElementById('lista-sesion');
  let restores=0,skipped=0;
  function snapshot(){
    const root=rail();if(!root||!active())return null;
    const stages=[...root.querySelectorAll('.training-stage .stage-notes[open]')].map(x=>x.closest('.training-stage')?.id).filter(Boolean);
    const exercises=[...root.querySelectorAll('.session-exercise-card[data-exercise-id] .session-exercise-details[open]')].map(x=>x.closest('.session-exercise-card')?.dataset.exerciseId).filter(Boolean);
    const focused=document.activeElement;
    const focusedStage=focused?.matches?.('.stage-notes textarea')?focused.closest('.training-stage')?.id:null;
    const focusStart=focusedStage?focused.selectionStart:null,focusEnd=focusedStage?focused.selectionEnd:null;
    // Preserve the visible exercise rather than an absolute page position (cards may change height).
    const candidates=[...root.querySelectorAll('.session-exercise-card[data-exercise-id]')];
    const anchor=focused?.closest?.('.session-exercise-card[data-exercise-id]')||candidates.find(x=>x.getBoundingClientRect().bottom>100&&x.getBoundingClientRect().top<innerHeight*0.85)||candidates[0];
    return {stages,exercises,focusedStage,focusStart,focusEnd,teamId:String(typeof equipoActivo==='undefined'?'':equipoActivo),anchorId:anchor?.dataset.exerciseId||'',anchorTop:anchor?.getBoundingClientRect().top??null,scrollY:window.scrollY};
  }
  function restore(s){
    if(!s||!active()||s.teamId!==String(typeof equipoActivo==='undefined'?'':equipoActivo))return;
    const root=rail();if(!root)return;
    for(const id of s.stages){const node=document.getElementById(id);if(node&&root.contains(node)){const d=node.querySelector('.stage-notes');if(d)d.open=true}}
    for(const id of s.exercises){const card=[...root.querySelectorAll('.session-exercise-card[data-exercise-id]')].find(x=>x.dataset.exerciseId===id);const d=card?.querySelector('.session-exercise-details');if(d)d.open=true}
    if(s.focusedStage){
      const textarea=document.getElementById(s.focusedStage)?.querySelector('.stage-notes textarea');
      if(textarea){try{textarea.focus({preventScroll:true});textarea.setSelectionRange(s.focusStart,s.focusEnd)}catch(_){}}
    }
    if(s.anchorId&&s.anchorTop!==null){
      const anchor=[...root.querySelectorAll('.session-exercise-card[data-exercise-id]')].find(x=>x.dataset.exerciseId===s.anchorId);
      if(anchor){
        const diff=anchor.getBoundingClientRect().top-s.anchorTop;
        if(Math.abs(diff)>2&&Math.abs(window.scrollY-s.scrollY)<Math.max(1200,innerHeight))window.scrollBy({top:diff,behavior:'instant'});
      }
    }
    restores++;
  }
  const original=window.renderizarSesion;
  if(typeof original!=='function'){return}
  const wrapped=function(...args){
    const s=snapshot();const out=original.apply(this,args);
    if(!s){skipped++;return out}
    // Existing V15.2.5 restoration uses requestAnimationFrame; restore after it.
    requestAnimationFrame(()=>requestAnimationFrame(()=>restore(s)));
    return out;
  };
  wrapped.__vc16037=true;wrapped.__base=original;window.renderizarSesion=wrapped;
  window.VC_TRAINING_STABILITY_16037={version:'16.0.3.7',diagnostics:()=>({restores,skipped})};
})();
