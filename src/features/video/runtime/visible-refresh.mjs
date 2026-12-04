/* One visibility-aware clock per Video Studio DOM node. Only presentation jobs
 * may register here; capture, recorder, WebRTC and storage writers never do. */
export function registerVideoRefresh(root,studio,task,period){
 const key=Symbol.for('volley-coach.video-ui-clock.v1');
 const doc=root.document;
 if(!root.MutationObserver||!doc?.addEventListener||!root.setTimeout||!root.clearTimeout){
  const timer=root.setInterval?.(()=>{if(!doc?.hidden&&studio.classList.contains('active'))task();},period);
  return ()=>{if(timer!=null)root.clearInterval?.(timer);};
 }
 let clock=studio[key];
 if(!clock){
  const jobs=new Set();let timer=null,active=false,closed=false;
  const now=()=>root.Date?.now?.()??Date.now();
  const visible=()=>!doc.hidden&&studio.classList.contains('active');
  const cancel=()=>{if(timer!==null){root.clearTimeout(timer);timer=null;}};
  function arm(){
   cancel();if(closed||!active)return;
   let due=Infinity;for(const job of jobs)if(!job.running)due=Math.min(due,job.due);
   if(Number.isFinite(due))timer=root.setTimeout(tick,Math.max(0,due-now()));
  }
  function tick(){
   timer=null;if(closed)return;if(!visible()){sync();return;}
   const time=now();
   for(const job of [...jobs]){
    if(!jobs.has(job)||job.running||job.due>time||!visible())continue;
    job.due=time+job.period;job.running=true;
    const finish=()=>{job.running=false;arm();};
    const fail=()=>{root.console?.warn?.('Video Studio UI refresh failed');finish();};
    try{const result=job.task();if(result&&typeof result.then==='function')Promise.resolve(result).then(finish,fail);else job.running=false;}
    catch(_){fail();}
   }
   arm();
  }
  function sync(){
   const next=visible();if(next===active||closed)return;active=next;
   if(next){const time=now();for(const job of jobs)job.due=time;}
   arm();
  }
  const observer=new root.MutationObserver(sync);observer.observe(studio,{attributes:true,attributeFilter:['class']});
  doc.addEventListener('visibilitychange',sync);active=visible();
  clock={add(task,period){
   const job={task,period,due:now()+period,running:false};jobs.add(job);arm();
   return ()=>{if(!jobs.delete(job))return;if(jobs.size){arm();return;}
    closed=true;cancel();observer.disconnect();doc.removeEventListener('visibilitychange',sync);delete studio[key];};
  }};
  Object.defineProperty(studio,key,{value:clock,configurable:true});
 }
 return clock.add(task,period);
}
