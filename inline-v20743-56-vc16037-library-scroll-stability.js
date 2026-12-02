
/* Preserve the visible library exercise during the list rebuild used by cloud/filter refreshes.
   The existing V16.0.3.5.1 patch still owns which fichas remain expanded. */
(()=>{
  'use strict';
  if(window.VC_LIBRARY_SCROLL_16037)return;
  const list=()=>document.getElementById('contenedor-principal');
  const isVisible=()=>!!document.querySelector('#ejercicios.view.active');
  let restored=0;
  const previous=window.renderizar;
  if(typeof previous!=='function')return;
  function capture(){
    if(!isVisible())return null;
    const cards=[...list()?.querySelectorAll('.library-pro-row[data-exercise-id]')||[]];
    const anchor=cards.find(c=>c.getBoundingClientRect().bottom>100&&c.getBoundingClientRect().top<innerHeight*0.80);
    if(!anchor)return null;
    return {id:anchor.dataset.exerciseId,top:anchor.getBoundingClientRect().top,scroll:window.scrollY,count:cards.length,first:cards[0]?.dataset.exerciseId,last:cards[cards.length-1]?.dataset.exerciseId};
  }
  function restore(s){
    if(!s||!isVisible())return;
    const cards=[...list()?.querySelectorAll('.library-pro-row[data-exercise-id]')||[]];
    if(cards.length!==s.count||cards[0]?.dataset.exerciseId!==s.first||cards[cards.length-1]?.dataset.exerciseId!==s.last)return;
    const card=cards.find(x=>x.dataset.exerciseId===s.id);
    if(!card)return;
    const delta=card.getBoundingClientRect().top-s.top;
    if(Math.abs(delta)>2&&Math.abs(scrollY-s.scroll)<Math.max(1200,innerHeight))scrollBy({top:delta,behavior:'instant'});
    restored++;
  }
  window.renderizar=function(...args){
    const anchor=capture(),result=previous.apply(this,args);
    if(anchor)requestAnimationFrame(()=>requestAnimationFrame(()=>restore(anchor)));
    return result;
  };
  window.VC_LIBRARY_SCROLL_16037={version:'16.0.3.7',diagnostics:()=>({restored})};
})();
