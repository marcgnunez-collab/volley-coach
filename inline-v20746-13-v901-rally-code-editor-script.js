
(()=>{
'use strict';
const VERSION='9.0.1';
let ctx={setNo:null,rallyId:null,live:false,actions:[],original:[]};

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
function bridge(){return window.VC_SCOUT_VIDEO_BRIDGE||null}
function core(){return window.VC_SCOUT_CORE||null}
function match(){try{return bridge()?.getActive?.()||core()?.getActive?.()||null}catch(_){return null}}
function setOf(m,no){return (m?.sets||[]).find(s=>Number(s.number)===Number(no))||null}
function rallyOf(m,setNo,id){return setOf(m,setNo)?.rallies?.find(r=>Number(r.id)===Number(id))||null}
function codeOf(a){return String(a?.code||'').trim()}
function detail(a){return [a?.team==='opponent'?'Rival':'Nuestro',a?.playerNumberSnapshot?`#${a.playerNumberSnapshot}`:'',a?.skill||'',a?.evaluation||'',a?.skillSubtype||'',a?.attackCode||a?.setterCall||'',a?.attackTempo||a?.setTempo||''].filter(Boolean).join(' · ')}

async function checkpoint(reason='rally-edit-v901'){
  try{
    if(typeof window.scoutV902Flush==='function')await window.scoutV902Flush();
    else if(typeof window.scoutV680Backup==='function')await window.scoutV680Backup(reason,true);
  }catch(err){console.warn('V9.5 editor save',err)}
}
function saveEngine(){
  try{
    if(bridge()?.save){bridge().save();return true}
    if(typeof window.scoutSave==='function'){window.scoutSave();return true}
  }catch(err){console.error('V9.0.1 save',err)}
  return false;
}
function parse(raw,oldAction=null){
  raw=String(raw||'').trim().toUpperCase().replace(/\s+/g,'');
  if(!raw)return{error:'Código vacío.'};
  try{
    const c=core();
    if(c?.parse)return c.parse(raw,match(),oldAction);
    if(typeof window.v680ParseCode==='function')return window.v680ParseCode(raw,match(),oldAction);
  }catch(err){return{error:String(err?.message||err)}}
  return{error:'El parser actual no está disponible.'};
}
function populateSets(){
  const m=match(),sel=$('v901-set-select');if(!sel||!m)return;
  sel.innerHTML=(m.sets||[]).map(s=>`<option value="${Number(s.number)}">Set ${Number(s.number)} · ${Number(s.scoreUs)||0}–${Number(s.scoreOpponent)||0} · ${(s.rallies||[]).length} rallies</option>`).join('');
  if(ctx.setNo&&setOf(m,ctx.setNo))sel.value=String(ctx.setNo);else{ctx.setNo=Number(m.currentSet)||Number(m.sets?.[0]?.number)||1;sel.value=String(ctx.setNo)}
}
function populateRallies(){
  const m=match(),s=setOf(m,ctx.setNo),sel=$('v901-rally-select');if(!sel||!s)return;
  sel.innerHTML=(s.rallies||[]).slice().reverse().map(r=>`<option value="${Number(r.id)}">${Number(r.scoreAfter?.us)||0}–${Number(r.scoreAfter?.opponent)||0} · R${Number(r.rotationBefore)||1} · ${(r.actions||[]).length} acciones</option>`).join('');
  if(!s.rallies?.length){sel.innerHTML='<option value="">Sin rallies cerrados</option>';ctx.rallyId=null;return}
  if(ctx.rallyId&&rallyOf(m,ctx.setNo,ctx.rallyId))sel.value=String(ctx.rallyId);
  else{ctx.rallyId=Number(s.rallies[s.rallies.length-1].id);sel.value=String(ctx.rallyId)}
}
function loadSelection(){
  const m=match();if(!m)return;
  let source=null,info='';
  if(ctx.live){
    source=m.liveRally;ctx.setNo=Number(m.currentSet)||1;ctx.rallyId=null;
    info=`<b>Rally actual · Set ${ctx.setNo}</b> · ${(source?.actions||[]).length} acciones. Todavía no tiene punto asignado.`;
  }else{
    const r=rallyOf(m,ctx.setNo,ctx.rallyId);
    source=r;
    if(r)info=`<b>Set ${ctx.setNo} · ${Number(r.scoreAfter?.us)||0}–${Number(r.scoreAfter?.opponent)||0}</b> · R${Number(r.rotationBefore)||1} · ${r.winner==='ours'?'Punto nuestro':'Punto rival'} · marcador/ganador/rotaciones bloqueados.`;
  }
  ctx.actions=clone(source?.actions||[]);ctx.original=clone(source?.actions||[]);
  const inf=$('v901-editor-info');if(inf)inf.innerHTML=info||'<b>No hay rally seleccionado.</b>';
  renderActions();validateAll(false);
}
function renderActions(){
  const box=$('v901-editor-actions');if(!box)return;
  box.innerHTML=ctx.actions.length?ctx.actions.map((a,i)=>`<div class="v901-action" id="v901-row-${i}">
    <span>${i+1}</span>
    <input id="v901-code-${i}" value="${esc(codeOf(a))}" spellcheck="false" oninput="v901ValidateAction(${i})"
      onkeydown="if(event.key==='Enter'){event.preventDefault();v901ValidateAction(${i});}">
    <small>${esc(detail(a)||'Acción')}</small>
    <button class="danger" onclick="v901RemoveAction(${i})">Eliminar</button>
  </div>`).join(''):'<div class="match-empty">Este rally no tiene acciones. Puedes añadir una con el campo inferior.</div>';
}
function validateOne(i,show=true){
  const input=$(`v901-code-${i}`),row=$(`v901-row-${i}`),raw=input?.value||'',old=ctx.actions[i],res=parse(raw,old);
  row?.classList.toggle('invalid',!!res?.error);
  if(show){
    const v=$('v901-validation');
    if(v){v.className='v901-validation '+(res?.error?'bad':'ok');v.textContent=res?.error?`Acción ${i+1}: ${res.error}`:`Acción ${i+1} válida · ${res.action?.code||raw}`;}
  }
  return res;
}
function validateAll(show=true){
  const parsed=[];
  for(let i=0;i<ctx.actions.length;i++){
    const res=validateOne(i,false);
    if(res?.error){
      const v=$('v901-validation');if(show&&v){v.className='v901-validation bad';v.textContent=`Acción ${i+1}: ${res.error}`;}
      return{error:res.error,index:i};
    }
    parsed.push(res.action);
  }
  const v=$('v901-validation');if(show&&v){v.className='v901-validation ok';v.textContent=`Todo correcto · ${parsed.length} acciones listas para guardar.`}
  return{actions:parsed};
}

window.v901OpenRallyEditor=function(){
  const m=match();if(!m){alert('No hay un scouting activo.');return false}
  ctx={setNo:Number(m.currentSet)||1,rallyId:null,live:false,actions:[],original:[]};
  $('v901-rally-editor-modal')?.classList.remove('hidden');
  document.body.classList.add('v800-lock');
  populateSets();populateRallies();loadSelection();
  return true;
};
window.v901CloseRallyEditor=function(){
  $('v901-rally-editor-modal')?.classList.add('hidden');
  if(!document.fullscreenElement)document.body.classList.remove('v800-lock');
};
window.v901EditorSetChanged=function(){
  ctx.live=false;ctx.setNo=Number($('v901-set-select')?.value)||ctx.setNo;ctx.rallyId=null;populateRallies();loadSelection();
};
window.v901EditorRallyChanged=function(){
  ctx.live=false;ctx.rallyId=Number($('v901-rally-select')?.value)||null;loadSelection();
};
window.v901SelectLiveRally=function(){
  const m=match();if(!m)return;ctx.live=true;ctx.setNo=Number(m.currentSet)||1;ctx.rallyId=null;
  if($('v901-set-select'))$('v901-set-select').value=String(ctx.setNo);
  loadSelection();
};
window.v901ReloadEditor=function(){loadSelection()};
window.v901ValidateAction=function(i){return validateOne(Number(i),true)};
window.v901RemoveAction=function(i){
  i=Number(i);if(i<0||i>=ctx.actions.length)return;
  ctx.actions.splice(i,1);renderActions();validateAll(false);
};
window.v901AddCode=function(){
  const input=$('v901-new-code'),raw=String(input?.value||'').trim();if(!raw)return;
  const res=parse(raw,null);
  const v=$('v901-validation');
  if(res?.error){if(v){v.className='v901-validation bad';v.textContent='Nuevo código: '+res.error}input?.focus();return}
  const a=res.action;a.id=a.id||Date.now()+Math.floor(Math.random()*1000);a.createdAt=a.createdAt||new Date().toISOString();
  ctx.actions.push(a);if(input)input.value='';renderActions();validateAll(true);setTimeout(()=>$('v901-new-code')?.focus(),20);
};
window.v901SaveRallyEditor=async function(){
  const m=match();if(!m)return alert('No hay scouting activo.');
  const checked=validateAll(true);if(checked.error){$(`v901-code-${checked.index}`)?.focus();return}
  await checkpoint('before-rally-edit-v901');

  if(ctx.live){
    if(!m.liveRally)return alert('No existe el rally actual.');
    m.liveRally.actions=checked.actions.map((a,i)=>({...a,seq:i+1}));
  }else{
    const r=rallyOf(m,ctx.setNo,ctx.rallyId);if(!r)return alert('No encuentro el rally seleccionado.');
    /* CRITICAL: only action array changes. Score, winner, serve and rotations are untouched. */
    r.actions=checked.actions.map((a,i)=>({...a,seq:i+1}));
    r.editedAt=new Date().toISOString();r.editCount=(Number(r.editCount)||0)+1;
  }

  if(!saveEngine())return alert('No se pudo guardar la corrección.');
  await checkpoint('after-rally-edit-v901');
  try{window.v910InvalidateMatchCaches?.();if(document.getElementById('scout-match-mode')?.classList.contains('active'))window.v800Render?.()}catch(_){}
  try{window.v900Render?.()}catch(_){}
  try{window.scoutRender?.()}catch(_){}
  loadSelection();
  const v=$('v901-validation');if(v){v.className='v901-validation ok';v.textContent='✓ Corrección guardada. Marcador, ganador y rotaciones no se han modificado.'}
};
window.v901EditorCheckpoint=async function(){
  await checkpoint('manual-editor-v901');
  const v=$('v901-validation');if(v){v.className='v901-validation ok';v.textContent='✓ Estado protegido antes de continuar.'}
};

/* Stable code-reference entry point. No dependency on old wrapper chains. */
const oldCodeOpen=window.scoutOpenCodeReference;
window.v901OpenCodes=function(source=''){
  const modal=$('scout-code-reference-modal');
  if(modal){
    modal.classList.add('open','v901-code-modal-fix');
    modal.style.zIndex='140000';
    return true;
  }
  if(typeof window.v841OpenCheatSheet==='function'){window.v841OpenCheatSheet();return true}
  try{oldCodeOpen?.();return true}catch(err){console.error(err)}
  alert('No se ha podido abrir la referencia de códigos.');
  return false;
};
/* Make all legacy "Códigos/Chuleta" buttons benefit from the stable opener too. */
window.scoutOpenCodeReference=function(){return window.v901OpenCodes('legacy')};

/* Route historical rally-editor buttons through the current editor. */
window.v857OpenRallyEditor=window.v901OpenRallyEditor;
window.v853OpenRallyEditor=window.v901OpenRallyEditor;

/* Keep the old modal reachable only as an emergency diagnostic fallback. */
window.v901OpenLegacyRallyEditor=function(){
  const m=match();if(!m)return false;
  const setNo=Number(m.currentSet)||1;
  if(typeof window.scoutV680OpenSetEditor==='function'){window.scoutV680OpenSetEditor(setNo);return true}
  return false;
};

document.getElementById('v901-rally-editor-modal')?.addEventListener('click',e=>{
  if(e.target?.id==='v901-rally-editor-modal')window.v901CloseRallyEditor();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('v901-rally-editor-modal')?.classList.contains('hidden')){e.preventDefault();window.v901CloseRallyEditor()}
});

window.VC_V901_EDITOR={
  version:VERSION,
  diagnostics:()=>({
    active:!!match(),
    parser:typeof core()?.parse,
    save:typeof bridge()?.save,
    vault:typeof window.scoutV893CheckpointAll,
    modal:!!$('v901-rally-editor-modal'),
    codeModal:!!$('scout-code-reference-modal')
  })
};
})();
