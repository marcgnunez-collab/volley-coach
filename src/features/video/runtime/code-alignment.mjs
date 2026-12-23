// The review queue owns contact identity and transport. Only the native editor writes marks.
export function installAlignment(win,preferences){
 const doc=win.document,$=id=>doc.getElementById(id);
 doc.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey||!/^F\d+$/.test(e.key))return;
  const panel=$('vc2177-review-sequence');
  if(!panel?.getClientRects().length||e.target?.closest?.('input,textarea,[contenteditable=true]'))return;
  if([...doc.querySelectorAll('dialog[open],[aria-modal="true"]')].some(node=>node.getClientRects().length))return;
  const sync=preferences();
  if(e.key!==sync.key)return;
  e.preventDefault();e.stopImmediatePropagation();
  const target=panel.alignmentTarget?.(),bridge=win.VC_SCOUT_VIDEO_BRIDGE;
  const match=bridge?.getActive?.(),team=bridge?.getTeamId?.(),editor=win.VC_SCOUTING_EDITOR_19315;
  const status=panel.querySelector('[role=status]');
  if(!target||!match){status.textContent='Abre de nuevo la secuencia para actualizar el contacto.';return;}
  const {si,ri,ai,actionId,rallyId}=target;
  const video=$('v780-player-video');
  if(win.v780Diagnostics?.().mediaType==='local'&&(video?.seeking||!(video?.readyState>=2))){
   status.textContent='Espera a que se cargue el fotograma.';return;
  }
  win.v780StopPlaylist?.();
  const mark=editor?.exactMark?.(win,match);
  if(!mark||mark.error){status.textContent=mark?.error||'Editor no disponible.';return;}
  const opened=editor.openNative(win,match,si,ri,ai);
  if(!opened.ok){status.textContent=opened.error;return;}
  const modal=$('vc19315-modal');
  modal.querySelector('[data-vc19315-tab="video"]')?.click();
  const link=modal.querySelector('[data-vc19315-cmd="video"]');
  if(!link||link.disabled)return;
  link.click();
  const observer=new win.MutationObserver(()=>{if(modal.hidden)cleanup();});
  function cleanup(){observer.disconnect();doc.removeEventListener('vc19315:edited',saved);}
  function saved({detail}){
   cleanup();
   const set=match.sets[si],action=set?.rallies[ri]?.actions[ai];
   if(bridge.getActive()!==match||bridge.getTeamId()!==team||detail.matchId!==String(match.id)||
    detail.set!==Number(set?.number)||detail.rallyId!==String(rallyId)||action?.id!==actionId||
    action.videoExactSourceKey!==mark.sourceKey||!Number.isFinite(action.videoExactTime))return;
   target.saved(sync.advance);
  }
  observer.observe(modal,{attributes:true,attributeFilter:['hidden']});
  doc.addEventListener('vc19315:edited',saved);
 },true);
}
