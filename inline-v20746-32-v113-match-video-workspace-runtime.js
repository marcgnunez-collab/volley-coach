
(()=>{
'use strict';
const VERSION='11.3.0';
const $=id=>document.getElementById(id);
function matchVisible(){return !!$('scout-match-mode')?.classList.contains('active')}
function syncFocus(){document.body.classList.toggle('v113-match-focus',matchVisible())}
const vc51VideoStats={requested:0,batched:0,copied:0};
let vc51VideoPending=false;
function copyText(from,to){const a=$(from),b=$(to);if(a&&b&&b.textContent!==a.textContent){b.textContent=a.textContent;vc51VideoStats.copied++}}
function vc51QueueVideoPanel(){
  vc51VideoStats.requested++;
  if(vc51VideoPending||!$('v800-shell')?.classList.contains('v112-video-open'))return;
  vc51VideoPending=true;
  requestAnimationFrame(()=>{vc51VideoPending=false;vc51VideoStats.batched++;syncVideoPanel()});
}
function syncVideoPanel(){
  copyText('v800-team-name','v113-video-team');copyText('v800-opponent','v113-video-opponent');
  copyText('v800-score-us','v113-video-score-us');copyText('v800-score-op','v113-video-score-op');
  copyText('v800-set-label','v113-video-set');copyText('v800-service-copy','v113-video-service');
  copyText('v855-live-rally-title','v113-video-rally-title');
  const source=$('v855-live-actions'),target=$('v113-video-rally-actions');if(source&&target&&target.innerHTML!==source.innerHTML){target.innerHTML=source.innerHTML;vc51VideoStats.copied++}
  const status=$('v852-code-status'),out=$('v113-video-code-status');if(status&&out){out.textContent=status.textContent;out.className='v113-video-code-status '+(status.classList.contains('bad')?'bad':status.classList.contains('warn')?'warn':status.classList.contains('ok')?'ok':'')}
}
function observe(){
  ['v800-team-name','v800-opponent','v800-score-us','v800-score-op','v800-set-label','v800-service-copy','v855-live-rally-title','v855-live-actions','v852-code-status'].forEach(id=>{
    const el=$(id);if(el)new MutationObserver(vc51QueueVideoPanel).observe(el,{subtree:true,childList:true,characterData:true});
  });
}
window.v113VideoAddCode=function(){
  const src=$('v113-video-code'),dst=$('v800-code');if(!src||!dst)return false;
  const raw=String(src.value||'').trim();
  if(!raw){src.focus();const st=$('v113-video-state');if(st){st.textContent='FALTA CÓDIGO';st.className='v113-video-state warn'}return false}
  dst.value=raw;
  const ok=window.v857AddCode?.()!==false;
  if(ok){src.value='';const st=$('v113-video-state');if(st){st.textContent='GUARDADO';st.className='v113-video-state'}setTimeout(()=>{if(st)st.textContent='LISTO'},900)}
  else{const st=$('v113-video-state');if(st){st.textContent='REVISAR';st.className='v113-video-state bad'}}
  syncVideoPanel();src.focus();return ok;
};
window.v113VideoPreset=function(suffix){
  const n=String($('v113-video-number')?.value||'').trim();if(!n){$('v113-video-number')?.focus();return false}
  const prefix=$('v113-video-team-select')?.value==='opponent'?'R':'';
  if($('v113-video-code'))$('v113-video-code').value=`${prefix}${n}${suffix}`;
  return window.v113VideoAddCode();
};
const previousToggle=window.v112ToggleVideo;
window.v112ToggleVideo=function(force){
  let out;try{out=previousToggle?.call(this,force)}catch(_){}
  const shell=$('v800-shell');const open=!!shell?.classList.contains('v112-video-open');
  if(open){syncVideoPanel();setTimeout(()=>{$('v113-video-code')?.focus({preventScroll:true});$('v112-video-drawer')?.scrollIntoView({behavior:'smooth',block:'start'})},60)}
  return out;
};
const previousShow=window.showView;
if(typeof previousShow==='function'&&!previousShow.__v113){
  const wrapped=function(){const out=previousShow.apply(this,arguments);setTimeout(()=>{syncFocus();syncVideoPanel()},0);return out};
  wrapped.__v113=true;window.showView=wrapped;
}
observe();syncFocus();syncVideoPanel();
window.VC_V113_MATCH_VIDEO={version:VERSION,diagnostics:()=>({version:VERSION,matchFocus:document.body.classList.contains('v113-match-focus'),videoOpen:$('v800-shell')?.classList.contains('v112-video-open')||false,sharedScoreEngine:true,sharedCodeEngine:true,vc51VideoBatch:{...vc51VideoStats}})};
})();
