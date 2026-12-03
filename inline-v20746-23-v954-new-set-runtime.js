
(()=>{
'use strict';
const VERSION='9.5.4';
let openAfterFinish=false;

function active(){
  try{return window.VC_SCOUT_FAST_BRIDGE_V92?.getActive?.()||window.VC_SCOUT_CORE?.getActive?.()||null}catch(_){return null}
}
function currentSet(m){
  return (m?.sets||[]).find(s=>Number(s.number)===Number(m?.currentSet))||null;
}
function setsScore(m){
  try{return window.scoutSetsScore?.(m)||{us:0,opponent:0}}catch(_){
    return (m?.sets||[]).reduce((a,s)=>{
      if(s?.finished&&s.winner==='ours')a.us++;
      if(s?.finished&&s.winner==='opponent')a.opponent++;
      return a;
    },{us:0,opponent:0});
  }
}
function openModal(){
  const m=active(),s=currentSet(m);
  if(!m||!s){alert('No hay un scouting activo.');return false}
  if(m.status==='finished'){
    alert('El partido está finalizado. Reabre el scouting si necesitas añadir otro set.');
    return false;
  }
  if(!s.finished){
    alert(`El Set ${s.number} todavía está en juego. Primero debes finalizarlo.`);
    openAfterFinish=true;
    window.scoutV861OpenFinishSet?.();
    return false;
  }

  const next=Number(s.number||m.currentSet||1)+1;
  const score=setsScore(m);
  const title=document.getElementById('scout-v954-new-set-title');
  const summary=document.getElementById('scout-v954-new-set-summary');
  const serving=document.getElementById('scout-v954-serving');
  const rot=document.getElementById('scout-v954-rotation');
  const oppRot=document.getElementById('scout-v954-opponent-rotation');

  if(title)title.textContent=`Preparar Set ${next}`;
  if(summary)summary.innerHTML=`<strong>Set ${s.number} cerrado · ${Number(s.scoreUs)||0}-${Number(s.scoreOpponent)||0}</strong><span>Resultado del partido: ${score.us}-${score.opponent} sets · el siguiente comenzará 0-0.</span>`;
  if(serving)serving.value=m.servingTeam==='opponent'?'opponent':'ours';
  if(rot)rot.value=String(Math.min(6,Math.max(1,Number(m.rotationNo)||1)));
  if(oppRot)oppRot.value=String(Math.min(6,Math.max(1,Number(m.opponentRotationNo)||1)));

  document.getElementById('scout-v954-new-set-modal')?.classList.add('open');
  return true;
}
window.v954OpenNewSet=function(){
  openAfterFinish=false;
  return openModal();
};
window.v954CloseNewSet=function(){
  document.getElementById('scout-v954-new-set-modal')?.classList.remove('open');
  openAfterFinish=false;
};

window.v954StartNewSet=async function(){
  const m=active(),s=currentSet(m);
  if(!m||!s){alert('No hay un scouting activo.');return}
  if(!s.finished){
    window.v954CloseNewSet();
    alert('Primero debes finalizar el set actual.');
    window.scoutV861OpenFinishSet?.();
    return;
  }
  if(m.status==='finished'){
    alert('El partido está finalizado.');
    return;
  }

  const serving=document.getElementById('scout-v954-serving')?.value==='opponent'?'opponent':'ours';
  const rotation=Math.min(6,Math.max(1,Number(document.getElementById('scout-v954-rotation')?.value)||1));
  const opponentRotation=Math.min(6,Math.max(1,Number(document.getElementById('scout-v954-opponent-rotation')?.value)||1));
  const previousSet=Number(m.currentSet)||Number(s.number)||1;

  window.v954CloseNewSet();
  window.scoutNextSet?.(serving);

  const next=active();
  if(!next||Number(next.currentSet)<=previousSet){
    alert('No se ha podido iniciar el siguiente set. Comprueba que el set actual esté finalizado.');
    return;
  }

  next.rotationNo=rotation;
  next.opponentRotationNo=opponentRotation;
  next.updatedAt=new Date().toISOString();

  /* scoutNextSet already creates/saves the new set. Flush once more so the
     selected starting rotations are durable before lineup configuration. */
  try{await window.scoutV902Flush?.()}catch(_){}
  try{window.VC_SCOUT_RENDER_V92?.request?.('v954-new-set')}catch(_){}
  try{window.v800Render?.()}catch(_){}

  /* scoutNextSet also opens the lineup. Re-open after rotations are applied
     so its selectors definitely reflect the selected start rotation. */
  setTimeout(()=>{try{window.scoutOpenLineup?.()}catch(_){}},80);
};

/* If Nuevo set was pressed while the current set was still live, closing it
   successfully continues directly into the new-set configuration dialog. */
const finishBase=window.scoutV861FinishSet;
if(typeof finishBase==='function'&&!finishBase.__v954){
  const wrapped=function(...args){
    const before=active(),beforeNo=Number(before?.currentSet)||0;
    const out=finishBase.apply(this,args);
    setTimeout(()=>{
      const m=active(),s=currentSet(m);
      if(openAfterFinish&&m&&Number(m.currentSet)===beforeNo&&s?.finished){
        openAfterFinish=false;
        openModal();
      }
    },30);
    return out;
  };
  wrapped.__v954=true;
  window.scoutV861FinishSet=wrapped;
}

/* Make the button state self-explanatory without disabling it: pressing it
   on a live set leads to Finalizar set first. */
function updateButton(){
  const m=active(),s=currentSet(m);
  const labels=[
    document.getElementById('v954-new-set-btn'),
    document.getElementById('scout-v954-new-set-btn')
  ].filter(Boolean);
  labels.forEach(b=>{
    if(!m||m.status==='finished'){
      b.textContent='＋ Nuevo set';
      b.title='No disponible con el partido finalizado';
    }else if(s?.finished){
      b.textContent=`＋ Iniciar Set ${Number(s.number||m.currentSet||1)+1}`;
      b.title='Preparar saque, rotaciones y alineación del siguiente set';
    }else{
      b.textContent='＋ Nuevo set';
      b.title='Finaliza primero el set actual y después prepara el siguiente';
    }
  });
}
setInterval(updateButton,5000);
setTimeout(updateButton,0);

window.VC_V954_NEW_SET={
  version:VERSION,
  open:window.v954OpenNewSet,
  start:window.v954StartNewSet,
  diagnostics:()=>({
    version:VERSION,
    activeMatchId:active()?.id||null,
    currentSet:active()?.currentSet||null,
    currentSetFinished:!!currentSet(active())?.finished,
    modalOpen:document.getElementById('scout-v954-new-set-modal')?.classList.contains('open')||false,
    openAfterFinish
  })
};
})();
