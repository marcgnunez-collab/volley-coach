/** DV4 §9.1.4 (p. 102) video shortcuts, for the visible match video:
 * Space play/pause, «-» 2 s back, «+» 2 s forward (not while typing in a box);
 * Shift+F9 play/pause, Shift+F10 2 s back, Shift+F11 2 s forward, Shift+R slow motion,
 * Shift+F fast forward (speed from Opciones generales → Vídeo de jugador). */
export function shortcutFor(e,{editing=false}={}){
 if(!e||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return null;
 if(e.shiftKey){
  if(e.key==='F9')return 'toggle';if(e.key==='F10')return 'back';if(e.key==='F11')return 'forward';
  if(!editing&&(e.code==='KeyR'))return 'slow';if(!editing&&e.code==='KeyF')return 'fast';
 }
 if(editing)return null;
 if(e.code==='Space'&&!e.shiftKey)return 'toggle';
 if((e.key==='-'||e.code==='NumpadSubtract')&&!e.shiftKey)return 'back';
 if(e.key==='+'||e.code==='NumpadAdd')return 'forward';
 return null;
}
export function pickVideo(list){
 let best=null,area=0;
 for(const v of list){
  if(!v||v.srcObject||!(Number(v.duration)>0))continue;
  const r=v.getBoundingClientRect?.();const a=r?Math.max(0,r.width)*Math.max(0,r.height):0;
  if(a>area){area=a;best=v;}
 }
 return best;
}
export function applyShortcut(v,action,fastRate=2){
 if(!v)return false;
 const seek=d=>{v.currentTime=Math.max(0,Math.min(Number(v.duration)||0,(Number(v.currentTime)||0)+d));};
 if(action==='toggle'){if(v.paused)v.play?.()?.catch?.(()=>{});else v.pause();}
 else if(action==='back')seek(-2);
 else if(action==='forward')seek(2);
 else if(action==='slow')v.playbackRate=v.playbackRate===0.5?1:0.5;
 else if(action==='fast')v.playbackRate=v.playbackRate===fastRate?1:fastRate;
 else return false;
 return true;
}
export function installVideoShortcuts(win){
 if(win.VC_VIDEO_SHORTCUTS_21350)return win.VC_VIDEO_SHORTCUTS_21350;
 const doc=win.document;
 const rate=()=>{try{const n=Number(JSON.parse(win.localStorage.getItem('vc21320.general-options')||'null')?.video?.fastForward);return [2,3,4].includes(n)?n:2;}catch{return 2;}};
 const onKey=e=>{
  if(e.defaultPrevented)return;
  // The classic video modal has its own Space and arrow keys.
  if(doc.getElementById('scout-v700-video-modal')?.classList.contains('open')&&(e.code==='Space'))return;
  const t=e.target,editing=!!(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||'')));
  if(!editing&&t&&/^(BUTTON|A)$/.test(t.tagName||'')&&e.code==='Space')return;
  const action=shortcutFor(e,{editing});if(!action)return;
  const v=pickVideo([...doc.querySelectorAll('video')].filter(x=>x.offsetParent!==null||x.getClientRects?.().length));
  if(!v)return;
  if(applyShortcut(v,action,rate())){e.preventDefault();e.stopImmediatePropagation();}
 };
 doc.addEventListener('keydown',onKey);
 return (win.VC_VIDEO_SHORTCUTS_21350=Object.freeze({uninstall:()=>doc.removeEventListener('keydown',onKey)}));
}
