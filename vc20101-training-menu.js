/* Generated from src/features/training/ui/install-exercise-menu.mjs. Do not edit. */
(function(root){
'use strict';
/** Exercise menu owns only DOM events and viewport geometry. No club data. */
const installations=new WeakMap();
function installExerciseMenu(host){
  if(installations.has(host))return installations.get(host);
  const doc=host.document;
  const openMenus=()=>doc.querySelectorAll('.exercise-menu[open]');
  let pending=false,hasOpenMenu=openMenus().length>0;
  function position(details){
    if(!details || !details.open)return;
    const boton=details.querySelector(':scope > summary');
    const menu=details.querySelector('.exercise-menu-pop');
    if(!boton || !menu)return;
    const margen=10, separacion=6;
    menu.style.visibility='hidden';
    menu.style.left='0px';
    menu.style.top='0px';
    const r=boton.getBoundingClientRect();
    const ancho=menu.offsetWidth, alto=menu.offsetHeight;
    let left=r.right-ancho;
    left=Math.max(margen,Math.min(left,host.innerWidth-ancho-margen));
    let top=r.bottom+separacion;
    if(top+alto>host.innerHeight-margen){
      const arriba=r.top-alto-separacion;
      top=arriba>=margen?arriba:Math.max(margen,host.innerHeight-alto-margen);
    }
    menu.style.left=Math.round(left)+'px';
    menu.style.top=Math.round(top)+'px';
    menu.style.visibility='visible';
  }
  function reposition(){
    const menus=openMenus();hasOpenMenu=menus.length>0;menus.forEach(position);
  }
  // Coalesce resize, scroll and toggle bursts into at most one frame.
  function schedule(){
    if(pending||!hasOpenMenu)return;
    pending=true;
    host.requestAnimationFrame(()=>{pending=false;reposition();});
  }
  doc.addEventListener('toggle',event=>{
    const details=event.target;
    if(!(details instanceof host.HTMLDetailsElement)||!details.classList.contains('exercise-menu'))return;
    if(details.open){
      openMenus().forEach(other=>{if(other!==details)other.removeAttribute('open');});
      hasOpenMenu=true;schedule();
    }else hasOpenMenu=openMenus().length>0;
  },true);
  host.addEventListener('resize',schedule);
  host.addEventListener('scroll',schedule,true);
  doc.addEventListener('pointerdown',event=>{
    const menus=openMenus();
    menus.forEach(details=>{if(!details.contains(event.target))details.removeAttribute('open');});
    hasOpenMenu=Array.from(menus).some(details=>details.open);
  },true);
  const api=Object.freeze({position,reposition});
  installations.set(host,api);
  return api;
}
root.VC_TRAINING_MENU_INSTALL_20101=installExerciseMenu;
})(window);
