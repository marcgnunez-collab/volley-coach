import {serveSnapshot,afterRally,sameServeContext} from '../engine/automatic-serve.mjs';
/** Observe only local native point commands. No match writer or time stamping. */
export function installAutomaticServe(win,settingsStore){
 const d=win.document,$=id=>d.getElementById(id),original=win.scoutAwardPoint;
 if(typeof original!=='function'||original.__vc2178Serve)return false;
 let owned=null;
 const snapshot=()=>{const b=win.VC_SCOUT_VIDEO_BRIDGE,m=b?.getActive?.();return m?serveSnapshot(m,b?.getCurrentSet?.(m),b?.getPlayers?.(),b?.getTeamId?.()):null;};
 const visible=e=>!!e&&!!e.getClientRects().length&&!e.disabled&&!e.readOnly&&!e.closest('[inert]');
 const input=()=>{if(!$('scout-match-mode')?.classList.contains('active')||d.hidden||d.querySelector('dialog[open]'))return null;const video=$('v113-video-code'),normal=$('v800-code');return visible(video)?video:visible(normal)?normal:null;};
 const mode=s=>{if(!s)return 'off';const r=settingsStore.read(s.team);return r.error?'off':r.profile.automaticServe;};
 function clearStale(){if(!owned)return;const {field,value,state,mode:oldMode}=owned;if(field.value!==value){field.setCustomValidity('');owned=null;return;}if(!sameServeContext(state,snapshot())||mode(state)!==oldMode||field!==input()) {field.value='';field.setCustomValidity('');owned=null;}}
 function prepare(before,winner,selected,originalInput){
  clearStale();const after=snapshot(),field=input(),value=afterRally(before,after,winner,selected);
  if(!value||mode(after)!==selected||!field||field!==originalInput||field.value.trim())return;
  field.value=value;owned={field,value,state:after,mode:selected};
  field.dispatchEvent(new win.Event('input',{bubbles:true}));
 }
 function wrapped(winner,...args){
  let before=null,selected='off',field=null;try{clearStale();const team=win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.();selected=team?mode({team}):'off';if(selected!=='off'){before=snapshot();field=input();}}catch{/* optional UI must never block scoring */}
  const result=original.call(this,winner,...args);
  const done=ok=>{if(ok===false||selected==='off'||!field)return;try{prepare(before,winner,selected,field);}catch{/* no change to scoring result */}};
  if(result&&typeof result.then==='function')result.then(done,()=>{});else done(result);
  return result;
 }
 Object.defineProperty(wrapped,'__vc2178Serve',{value:true});win.scoutAwardPoint=wrapped;
 // The native handler may copy the field to a hidden input. Reject an untouched
 // generated fragment; a human must finish the serve before registering it.
 function guard(e,field){if(!owned||field!==owned.field)return;const previous=owned;clearStale();if(!owned||field.value===previous.value){e.preventDefault();e.stopImmediatePropagation();if(owned)field.setCustomValidity('Completa el código de saque antes de registrarlo.');field.reportValidity?.();}}
 d.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)guard(e,e.target);},true);
 d.addEventListener('click',e=>{const b=e.target?.closest?.('button');if(b?.id==='v857-add-code-btn')guard(e,$('v800-code'));else if(b?.matches('.v113-video-code-row button.primary'))guard(e,$('v113-video-code'));},true);
 d.addEventListener('input',e=>{if(e.target===owned?.field&&e.target.value!==owned.value){e.target.setCustomValidity('');owned=null;}},true);
 win.setInterval(()=>{try{clearStale();}catch{}},250);return true;
}
