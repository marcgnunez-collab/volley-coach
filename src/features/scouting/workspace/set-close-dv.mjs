// DV4 §4.10 (p. 75) «Closing a set»: when the last point of a set is assigned, ask before closing it.
// No (or Esc) cancels that End Rally; Yes asks the set duration in minutes, kept on the set.
// The writer that closes the set is unchanged: this only confirms it or undoes it through the canonical undo.

/** Minutes between the set's first and last rally, or null when the times are unknown. */
export function setMinutes(set){
 const start=Date.parse(set?.startedAt||set?.rallies?.[0]?.startedAt||''),end=Date.parse(set?.endedAt||set?.rallies?.at?.(-1)?.endedAt||'');
 return Number.isFinite(start)&&Number.isFinite(end)&&end>=start?Math.max(1,Math.round((end-start)/60000)):null;
}

/** A whole number of minutes from 1 to 240, or null. */
export function parseMinutes(value){
 const n=Number(String(value??'').trim());
 return Number.isInteger(n)&&n>=1&&n<=240?n:null;
}

export function installSetClose(win){
 const d=win.document;
 let asking=false;
 function dialog(){
  let box=d.getElementById('vc-dv-set-close');if(box)return box;
  box=d.createElement('dialog');box.id='vc-dv-set-close';box.className='vc-dv-set-close';box.setAttribute('aria-labelledby','vc-dv-set-close-title');
  const style=d.createElement('style');style.textContent=`#vc-dv-set-close{padding:0;border:1px solid #777;background:#c9c9c9;color:#111;font:15px/1.4 "Segoe UI",sans-serif;width:min(420px,92vw);box-shadow:0 12px 40px #0008}
#vc-dv-set-close::backdrop{background:#0006}
#vc-dv-set-close h2{margin:0;padding:8px;background:#0b0b0b;color:#fff;font-size:16px;text-align:center}
#vc-dv-set-close p{margin:16px 18px}
#vc-dv-set-close label{display:flex;align-items:center;gap:10px;margin:0 18px 14px}
#vc-dv-set-close input{width:6em;padding:6px;font:inherit;border:1px solid #555}
#vc-dv-set-close footer{display:flex;justify-content:flex-end;gap:6px;padding:10px;background:#b3b3b3}
#vc-dv-set-close button{min-width:96px;min-height:40px;font:inherit;border:1px solid #444;background:linear-gradient(#6a6a6a,#4a4a4a);color:#fff;cursor:pointer}
#vc-dv-set-close button[data-answer=yes],#vc-dv-set-close button[data-answer=minutes]{background:linear-gradient(#13861b,#006c09)}
#vc-dv-set-close :focus-visible{outline:3px solid #ffcf39;outline-offset:1px}`;
  box.append(style);d.body.append(box);return box;
 }
 const button=(text,answer)=>{const b=d.createElement('button');b.type='button';b.textContent=text;b.dataset.answer=answer;return b;};
 function ask(set){
  const box=dialog(),title=d.createElement('h2'),text=d.createElement('p'),footer=d.createElement('footer');
  title.id='vc-dv-set-close-title';title.textContent='Fin del set '+set.number;
  text.textContent=`Set ${set.number} · ${set.scoreUs}–${set.scoreOpponent}. ¿Confirmas el final del set? Con «No» se anula el último fin de rally.`;
  const yes=button('Sí','yes'),no=button('No','no');footer.append(yes,no);
  box.replaceChildren(box.querySelector('style'),title,text,footer);
  return new Promise(resolve=>{
   const done=v=>{box.onkeydown=null;box.oncancel=null;resolve(v);};
   yes.onclick=()=>done(true);no.onclick=()=>done(false);
   box.oncancel=e=>{e.preventDefault();done(false);};
   if(!box.open)box.showModal();yes.focus();
  });
 }
 function askMinutes(set){
  const box=dialog(),text=d.createElement('p'),label=d.createElement('label'),input=d.createElement('input'),footer=d.createElement('footer'),title=box.querySelector('h2');
  text.textContent='Duración total del set en minutos.';
  input.id='vc-dv-set-minutes';input.type='number';input.min='1';input.max='240';input.step='1';input.inputMode='numeric';
  const guess=setMinutes(set);if(guess)input.value=String(guess);
  label.append(d.createTextNode('Minutos'),input);
  const ok=button('Aceptar','minutes'),skip=button('Sin anotar','skip');footer.append(ok,skip);
  box.replaceChildren(box.querySelector('style'),title,text,label,footer);
  return new Promise(resolve=>{
   const done=v=>{box.oncancel=null;box.close();resolve(v);};
   ok.onclick=()=>{const n=parseMinutes(input.value);if(n===null){input.setCustomValidity('Escribe un número entero de minutos (1–240).');input.reportValidity();return;}done(n);};
   skip.onclick=()=>done(null);
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok.click();}};
   input.oninput=()=>input.setCustomValidity('');
   box.oncancel=e=>{e.preventDefault();done(null);};
   input.focus();input.select();
  });
 }
 async function confirmClose(m,set,undo){
  if(asking)return;asking=true;
  try{
   const yes=await ask(set);
   if(!yes){dialog().close();win.v1000CloseSetSummary?.();await undo();return;}
   const minutes=await askMinutes(set);
   if(minutes!==null&&win.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()===m){set.durationMinutes=minutes;m.updatedAt=new Date().toISOString();win.scoutSave?.();}
  }finally{asking=false;}
 }
 function wrap(){
  const base=win.v121AwardPoint,undo=win.v121UndoRally;
  if(typeof base!=='function'||typeof undo!=='function')return false;
  if(base.__vcDvSetClose)return true;
  const wrapped=async function(...args){
   const bridge=win.VC_SCOUT_VIDEO_BRIDGE,m=bridge?.getActive?.(),set=m&&bridge.getCurrentSet?.(m),was=!!set?.finished;
   const out=await base.apply(this,args);
   // The point is already written: callers are not kept waiting for the coach's answer.
   if(set&&!was&&set.finished&&bridge.getActive?.()===m)void confirmClose(m,set,()=>win.v121UndoRally?.());
   return out;
  };
  wrapped.__vcDvSetClose=true;win.v121AwardPoint=wrapped;win.v121Point=wrapped;
  return true;
 }
 if(!wrap()){let tries=0;const timer=win.setInterval(()=>{if(wrap()||++tries>100)win.clearInterval(timer);},100);}
 return {wrap};
}
