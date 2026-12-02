
(()=>{
'use strict';
if(window.VC_16051_WORKSPACE)return;
const $=id=>document.getElementById(id);
function matchVisible(){return !!$('scout-match-mode')?.classList.contains('active')}
function syncButtons(){
 const shell=$('v800-shell');if(!shell)return;
 const video=shell.classList.contains('v112-video-open');
 const a=$('vc51-video-mode'),b=$('vc51-live-mode'),focus=$('vc51-focus-mode');
 if(a){a.classList.toggle('vc51-selected',video);a.setAttribute('aria-pressed',String(video))}
 if(b){b.classList.toggle('vc51-selected',!video);b.setAttribute('aria-pressed',String(!video))}
 if(focus){const active=shell.classList.contains('vc51-focus');focus.classList.toggle('vc51-selected',active);focus.setAttribute('aria-pressed',String(active));focus.textContent=active?'Salir de concentración':'Concentración'}
}
window.vc51ToggleFocus=function(){const shell=$('v800-shell');if(!shell)return false;const on=shell.classList.toggle('vc51-focus');syncButtons();return on};
const shell=$('v800-shell');if(shell)new MutationObserver(syncButtons).observe(shell,{attributes:true,attributeFilter:['class']});
const view=$('scout-match-mode');if(view)new MutationObserver(syncButtons).observe(view,{attributes:true,attributeFilter:['class']});
// Explicit user shortcut only; no duplicate record, point or scoring handlers.
document.addEventListener('keydown',e=>{
 if(!matchVisible()||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||!e.altKey)return;
 if(e.code==='KeyV'){e.preventDefault();window.v112MatchTab?.('video')}
 if(e.code==='KeyD'){e.preventDefault();window.v112MatchTab?.('live')}
 if(e.code==='KeyF'){e.preventDefault();window.vc51ToggleFocus?.()}
},true);
syncButtons();
window.VC_16051_WORKSPACE={version:'16.0.5.1',diagnostics:()=>({video:!!$('v800-shell')?.classList.contains('v112-video-open'),focus:!!$('v800-shell')?.classList.contains('vc51-focus'),render:window.VC_16051_RENDER_DIAGNOSTICS?.()||null,videoBatch:window.VC_V113_MATCH_VIDEO?.diagnostics()?.vc51VideoBatch||null})};
})();

