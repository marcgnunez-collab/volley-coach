
(()=>{
'use strict';
const VERSION='11.1.0';
const $=id=>document.getElementById(id);

function setDetailMode(mode){
  const pro=mode==='pro';
  document.body.classList.toggle('v111-pro-detail',pro);
  $('v111-fast-mode')?.classList.toggle('active',!pro);
  $('v111-pro-mode')?.classList.toggle('active',pro);
  try{localStorage.setItem('v111_detail_mode',pro?'pro':'fast')}catch(_){}
}
window.v111SetDetailMode=setDetailMode;

function navActive(name){
  document.body.classList.remove('v111-nav-lineup','v111-nav-stats','v111-nav-rally');
  if(['lineup','stats','rally'].includes(name))document.body.classList.add(`v111-nav-${name}`);
  document.querySelectorAll('.v111-scout-nav [data-v111-nav]').forEach(b=>b.classList.toggle('active',b.dataset.v111Nav===name));
}
window.v111ScoutNav=function(name){
  navActive(name);
  if(name==='coding'){
    document.querySelector('.v111-builder-card')?.scrollIntoView({behavior:'smooth',block:'start'});return;
  }
  if(name==='lineup'){
    document.querySelector('.v111-court-card')?.scrollIntoView({behavior:'smooth',block:'center'});return;
  }
  if(name==='stats'){
    $('v111-live-stats-panel')?.scrollIntoView({behavior:'smooth',block:'center'});return;
  }
  if(name==='rally'){
    $('v111-rally-panel')?.scrollIntoView({behavior:'smooth',block:'center'});return;
  }
  if(name==='video'){
    try{window.v940Open?.('video')}catch(_){
      try{showView('scout-video-hub',botonVista('scout-video-hub'))}catch(__){}
    }
  }
};

function syncContext(){
  const rot=$('v900-rotation')?.textContent||'R1';
  const rival=($('v900-rival-rotation')?.textContent||'Rival R1').replace(/^Rival\s*/i,'');
  const put=(id,value)=>{const el=$(id);if(el&&el.textContent!==value)el.textContent=value};
  put('v111-own-rotation-label',rot);
  put('v111-rival-rotation-label',rival);
  const score=$('v900-score')?.textContent||'0–0';
  const set=$('v900-set')?.textContent||'1';
  put('v111-rally-score-copy',`Set ${set} · ${score}`);
}
['v900-rotation','v900-rival-rotation','v900-score','v900-set'].forEach(id=>{
  const el=$(id);if(!el)return;
  new MutationObserver(syncContext).observe(el,{subtree:true,childList:true,characterData:true});
});

const skillBase=window.v900SetSkill;
if(typeof skillBase==='function'&&!skillBase.__v111){
  const wrapped=function(...args){
    const out=skillBase.apply(this,args);
    setTimeout(()=>{
      document.querySelectorAll('.v111-workflow span').forEach((el,i)=>el.classList.toggle('active',i<=1));
    },0);
    return out;
  };
  wrapped.__v111=true;window.v900SetSkill=wrapped;
}
const playerBase=window.v900SelectPlayer;
if(typeof playerBase==='function'&&!playerBase.__v111){
  const wrapped=function(...args){
    const out=playerBase.apply(this,args);
    setTimeout(()=>document.querySelectorAll('.v111-workflow span').forEach((el,i)=>el.classList.toggle('active',i===0)),0);
    return out;
  };
  wrapped.__v111=true;window.v900SelectPlayer=wrapped;
}
const evalBase=window.v900SetEval;
if(typeof evalBase==='function'&&!evalBase.__v111){
  const wrapped=function(...args){
    const out=evalBase.apply(this,args);
    setTimeout(()=>document.querySelectorAll('.v111-workflow span').forEach((el,i)=>el.classList.toggle('active',i<=3)),0);
    return out;
  };
  wrapped.__v111=true;window.v900SetEval=wrapped;
}

try{setDetailMode(localStorage.getItem('v111_detail_mode')==='pro'?'pro':'fast')}catch(_){setDetailMode('fast')}
syncContext();

window.VC_V111_SCOUTING_PRO={
  version:VERSION,
  diagnostics:()=>({
    version:VERSION,
    detailMode:document.body.classList.contains('v111-pro-detail')?'pro':'fast',
    builder:!!document.querySelector('.v111-builder-card'),
    court:!!document.querySelector('.v111-court-card'),
    rally:!!$('v111-rally-panel'),
    liveStats:!!$('v111-live-stats-panel'),
    dataModelChanged:false,
    parserChanged:false
  })
};
})();
