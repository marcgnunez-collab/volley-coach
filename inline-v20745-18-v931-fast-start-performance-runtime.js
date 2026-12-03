
(()=>{
'use strict';
const VERSION='9.3.1';
const samples=[];
let last={name:'',syncMs:0,paintMs:0,at:0};

function badge(ms){
  const b=document.getElementById('v931-perf-badge');if(!b)return;
  const n=Math.max(0,Math.round(Number(ms)||0));
  b.textContent=`⚡ ${n} ms`;
  b.className='v931-perf-badge '+(n<80?'good':n<180?'warn':'bad');
}
function record(name,syncMs,paintMs){
  last={name,syncMs:Math.round(syncMs*10)/10,paintMs:Math.round(paintMs*10)/10,at:Date.now()};
  samples.push(last);if(samples.length>40)samples.shift();
  badge(paintMs);
}
function wrap(name){
  const base=window[name];
  if(typeof base!=='function'||base.__v931perf)return;
  const wrapped=function(...args){
    const t0=performance.now();
    let out;
    try{out=base.apply(this,args)}
    finally{
      const sync=performance.now()-t0;
      requestAnimationFrame(()=>requestAnimationFrame(()=>record(name,sync,performance.now()-t0)));
    }
    return out;
  };
  wrapped.__v931perf=true;window[name]=wrapped;
}
['scoutAddCode','scoutAddManualAction','scoutAwardPoint','scoutUndoRally','scoutRotate','scoutRotateOpponent'].forEach(wrap);

window.VC_PERF_V931={
  version:VERSION,
  mark:(name,ms)=>{samples.push({name,syncMs:Number(ms)||0,paintMs:Number(ms)||0,at:Date.now()});if(samples.length>40)samples.shift()},
  last:()=>({...last}),
  report:()=>({
    version:VERSION,
    last:{...last},
    averagePaintMs:samples.length?Math.round(samples.reduce((a,x)=>a+(Number(x.paintMs)||0),0)/samples.length):0,
    slowest:samples.slice().sort((a,b)=>(b.paintMs||0)-(a.paintMs||0)).slice(0,8),
    journal:window.scoutV902PerformanceDiagnostics?.()||null,
    render:window.VC_SCOUT_RENDER_V92?.diagnostics?.()||null,
    unified:window.VC_V930_UNIFIED?.diagnostics?.()||null
  })
};

/* Warm the journal connection after first paint, not on the first scouting click. */
const warm=()=>{try{void window.scoutV931WarmJournal?.()}catch(_){}};
if('requestIdleCallback'in window)requestIdleCallback(warm,{timeout:1800});
else setTimeout(warm,900);
})();
