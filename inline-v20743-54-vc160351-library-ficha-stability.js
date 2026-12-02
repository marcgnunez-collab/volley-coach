
/* Volley Coach V16.0.3.5.1 · Mantener la ficha de biblioteca abierta durante los
   redibujados de filtros, nube y equipo. Solo UI; no cambia datos ni sincronización. */
(()=>{
  'use strict';
  if(window.VC_LIBRARY_FICHA_STABILITY)return;
  const VERSION='16.0.3.5.1';
  const root=document.getElementById('contenedor-principal');
  if(!root)return;
  const expanded=new Set();
  const isPanel=id=>/^(?:detalles-|stats-ex-)\d+$/.test(String(id||''));
  function remember(id){
    const key=String(id);
    for(const prefix of ['detalles-','stats-ex-']){
      const panel=document.getElementById(prefix+key);
      if(!panel)continue;
      if(panel.classList.contains('open'))expanded.add(panel.id);
      else expanded.delete(panel.id);
    }
  }
  function restore(){
    // Cuando se vacía el listado por un filtro, no reabrir fichas antiguas.
    if(!root.querySelector('.library-pro-row')){
      expanded.clear();
      return;
    }
    for(const id of [...expanded]){
      if(!isPanel(id)){expanded.delete(id);continue}
      const panel=document.getElementById(id);
      if(panel&&root.contains(panel))panel.classList.add('open');
    }
  }
  // Capturar el estado justo después del botón, antes de cualquier refresco asíncrono.
  for(const name of ['toggleInfo','toggleExerciseStats']){
    const original=window[name];
    if(typeof original!=='function')continue;
    window[name]=function(id,...args){
      const result=original.call(this,id,...args);
      remember(id);
      return result;
    };
  }
  // Cubre también redibujados originados por sincronización que no pasan por renderizar().
  const observer=new MutationObserver(restore);
  observer.observe(root,{childList:true});
  window.addEventListener('vc:teamchange',()=>expanded.clear());
  window.VC_LIBRARY_FICHA_STABILITY={
    version:VERSION,
    diagnostics:()=>({version:VERSION,openPanels:[...expanded],listCount:root.querySelectorAll('.library-pro-row').length})
  };
})();
