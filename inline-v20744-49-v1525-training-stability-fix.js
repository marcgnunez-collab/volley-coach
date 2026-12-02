
(()=>{
'use strict';
const VERSION='15.2.5';
const openExerciseDetails=new Set();
function exerciseIdFromCard(card){return String(card?.dataset?.exerciseId||'').trim()}
function captureOpenExerciseDetails(){
  document.querySelectorAll('.session-exercise-card[data-exercise-id] .session-exercise-details[open]').forEach(d=>{
    const id=exerciseIdFromCard(d.closest('.session-exercise-card'));if(id)openExerciseDetails.add(id);
  });
}
function restoreOpenExerciseDetails(){
  document.querySelectorAll('.session-exercise-card[data-exercise-id]').forEach(card=>{
    const id=exerciseIdFromCard(card),details=card.querySelector('.session-exercise-details');
    if(details&&id&&openExerciseDetails.has(id))details.open=true;
  });
}
try{
  const previousCard=tarjetaSesionCompactaHTML;
  if(typeof previousCard==='function'&&!previousCard.__v1525){
    const wrappedCard=function(e,...args){
      let out=previousCard.call(this,e,...args);const id=e?.id;
      if(id!=null&&!/data-exercise-id=/.test(out))out=out.replace('<div class="session-exercise-card"',`<div class="session-exercise-card" data-exercise-id="${String(id)}"`);
      return out;
    };
    wrappedCard.__v1525=true;wrappedCard.__base=previousCard;tarjetaSesionCompactaHTML=wrappedCard;
  }
}catch(err){console.warn('V15.2.5 card persistence wrapper',err)}
try{
  const previousRender=renderizarSesion;
  if(typeof previousRender==='function'&&!previousRender.__v1525){
    const wrappedRender=function(...args){captureOpenExerciseDetails();const out=previousRender.apply(this,args);requestAnimationFrame(restoreOpenExerciseDetails);return out};
    wrappedRender.__v1525=true;wrappedRender.__base=previousRender;renderizarSesion=wrappedRender;
  }
}catch(err){console.warn('V15.2.5 session persistence wrapper',err)}
document.addEventListener('click',event=>{
  const summary=event.target?.closest?.('.session-exercise-details > summary');if(!summary)return;
  const details=summary.parentElement,card=details?.closest('.session-exercise-card'),id=exerciseIdFromCard(card);if(!id)return;
  setTimeout(()=>{if(details.open)openExerciseDetails.add(id);else openExerciseDetails.delete(id)},0);
},true);
requestAnimationFrame(()=>{try{if(document.querySelector('.session-exercise-card')&&!document.querySelector('.session-exercise-card[data-exercise-id]'))renderizarSesion()}catch(_){}});
window.VC_V1525_TRAINING_FIX={version:VERSION,openExerciseDetails};
})();
