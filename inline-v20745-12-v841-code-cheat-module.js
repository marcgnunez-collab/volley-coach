
(()=>{
'use strict';
let v841Category='all';
function norm841(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
window.v841OpenCheatSheet=function(){
  const m=document.getElementById('v841-cheat-modal');if(!m)return;
  m.classList.remove('hidden');document.body.classList.add('v800-lock');
  setTimeout(()=>document.getElementById('v841-cheat-search')?.focus(),20);
  v841FilterCheatSheet(document.getElementById('v841-cheat-search')?.value||'');
};
window.v841CloseCheatSheet=function(){
  document.getElementById('v841-cheat-modal')?.classList.add('hidden');
  if(!document.fullscreenElement)document.body.classList.remove('v800-lock');
  setTimeout(()=>document.getElementById('v800-code')?.focus(),20);
};
window.v841CheatTab=function(cat,btn){
  v841Category=String(cat||'all');
  document.querySelectorAll('.v841-cheat-tabs button').forEach(x=>x.classList.toggle('active',x===btn));
  v841FilterCheatSheet(document.getElementById('v841-cheat-search')?.value||'');
};
window.v841FilterCheatSheet=function(q){
  q=norm841(q);let shown=0,total=0;
  document.querySelectorAll('.v841-cheat-section').forEach(sec=>{
    total++;
    const cat=sec.dataset.cat||'',txt=norm841((sec.dataset.search||'')+' '+sec.textContent);
    const okCat=v841Category==='all'||cat===v841Category;
    const okQ=!q||txt.includes(q);
    const show=okCat&&okQ;sec.classList.toggle('hidden',!show);if(show)shown++;
  });
  const c=document.getElementById('v841-cheat-count');
  if(c)c.textContent=q||v841Category!=='all'?`${shown} sección(es) encontradas.`:'Mostrando toda la chuleta.';
};
window.v841UseCode=function(code){
  const input=['v113-video-code','v800-code','scout-code-input'].map(id=>document.getElementById(id)).find(el=>el&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  if(input){input.value=String(code||'');input.dispatchEvent(new Event('input',{bubbles:true}));v841CloseCheatSheet();setTimeout(()=>{input.focus();input.select()},30)}
};
document.getElementById('v841-cheat-modal')?.addEventListener('click',e=>{if(e.target?.id==='v841-cheat-modal')v841CloseCheatSheet()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.getElementById('v841-cheat-modal')?.classList.contains('hidden')){e.preventDefault();v841CloseCheatSheet()}
  if(e.key==='?'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName||'')&&document.querySelector('#scout-match-mode.active')){e.preventDefault();v841OpenCheatSheet()}
});
})();
