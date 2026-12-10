import {suggestSubstitution} from '../engine/substitution-suggestions.mjs';
/** Attach a draft-only suggestion to the existing native substitution form. */
export function installSubstitutionSuggestions(win,settingsStore){
 const d=win.document,$=id=>d.getElementById(id),modal=$('v120-changes-modal'),pane=$('v120-change-pane-sub'),warning=$('v120-change-warning');
 if(!modal||!pane||!warning||$('vc21714-sub-suggestion'))return false;
 const button=d.createElement('button');button.id='vc21714-sub-suggestion';button.type='button';button.className='ghost';button.hidden=true;button.style.display='none';warning.after(button);
 let session=null,owned=null;
 function snapshot(){
  const bridge=win.VC_SCOUT_VIDEO_BRIDGE,match=bridge?.getActive?.(),team=bridge?.getTeamId?.();if(!team||!match)return null;const set=bridge.getCurrentSet?.(match);if(!set)return null;
  return {bridge,match,team,set,key:JSON.stringify([team,match.id,set.number,set.scoreUs,set.scoreOpponent,set.finished,match.status,match.rotationNo,match.opponentRotationNo,match.baseLineup,match.events,match.libero,match.liveRally?.actions])};
 }
 function get(allowFilled=false){
  const state=snapshot();if(!state||!modal.classList.contains('open')||pane.classList.contains('hidden')||!session||session.match!==state.match||session.key!==state.key)return null;
  const {bridge,match,team,set}=state;
  const saved=settingsStore.read(team);if(saved.error||!saved.profile.automaticSubstitution)return null;
  const side=$('v120-change-team')?.value,pos=$('v120-change-position')?.value;
  const suggestion=suggestSubstitution(match,set,side,pos,bridge.getPlayers?.()||[],win.VC_TEAM_PROFILE?.get?.()?.liberoIds||[]);if(!suggestion)return null;
  const input=$(side==='ours'?'v120-change-in':'v120-change-rival-in');if(!input||input.disabled||input.readOnly||(!allowFilled&&input.value))return null;
  if(side==='ours'&&![...input.options].some(o=>o.value===suggestion.value&&!o.disabled))return null;
  const context=JSON.stringify([state.key,saved.token,suggestion]);
  return {match,input,suggestion,context};
 }
 let shown=null;
 function clearStale(){if(!owned)return false;const now=get(true),old=owned;if(old.input.value!==old.suggestion.value){owned=null;return false;}if(!now||now.input!==old.input||now.context!==old.context){old.input.value='';owned=null;return true;}return false;}
 function refresh(){if(!modal.classList.contains('open')){session=null;owned=null;}else if(!session)session=snapshot();clearStale();const next=get();shown=next;const text=next?(next.suggestion.source==='return'?'Sugerir regreso':'Sugerir cambio de set '+next.suggestion.sourceSet)+' · '+(next.suggestion.side==='ours'?([...next.input.options].find(o=>o.value===next.suggestion.value)?.textContent||'Jugador'):next.suggestion.value):'';if(button.textContent!==text)button.textContent=text;button.hidden=!next;button.style.display=next?'':'none';}
 button.addEventListener('click',()=>{const before=shown,now=get();if(!before||!now||before.match!==now.match||before.input!==now.input||before.context!==now.context){refresh();return;}now.input.value=now.suggestion.value;owned=now;now.input.dispatchEvent(new win.Event('input',{bubbles:true}));refresh();});
 // Native form refreshes also run when opened from a court click or command.
 // Observe only the original controls; do not observe our own UI mutations.
 const observer=new win.MutationObserver(refresh);observer.observe(modal,{attributes:true,attributeFilter:['class']});observer.observe(pane,{attributes:true,attributeFilter:['class']});
 for(const id of ['v120-change-in','v120-change-out','v120-change-warning']){const el=$(id);if(el)observer.observe(el,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});}
 modal.addEventListener('click',e=>{if(e.target?.closest?.('#v120-register-change')&&clearStale()){e.preventDefault();e.stopImmediatePropagation();refresh();}},true);
 modal.addEventListener('change',refresh);modal.addEventListener('input',refresh);
 // Recheck on changes in match state even if the native form remains open.
 win.setInterval(()=>{if(modal.classList.contains('open'))refresh();},750);
 refresh();return true;
}
