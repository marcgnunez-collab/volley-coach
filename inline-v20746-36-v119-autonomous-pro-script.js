
(()=>{
'use strict';
const VERSION='11.9.0', POS=['p1','p2','p3','p4','p5','p6'];
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
function active(){try{return window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null}catch(_){return null}}
function teamName(){try{return window.VC_SCOUT_VIDEO_BRIDGE?.teamName?.()||'Equipo'}catch(_){return'Equipo'}}
function players(){try{return window.VC_SCOUT_VIDEO_BRIDGE?.getPlayers?.()||[]}catch(_){return[]}}
function playerLabel(p){return `${p?.number!==''&&p?.number!=null?'#'+p.number+' · ':''}${p?.name||'Jugador'}`}
function liveMatches(){try{return (window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()||[]).filter(Boolean)}catch(_){return[]}}
function renderPicker(){
  const sel=$('v119-match-picker');if(!sel)return;const m=active(),list=liveMatches();
  sel.innerHTML=list.length?list.slice().sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||''))).map(x=>`<option value="${Number(x.id)}">${x.status==='finished'?'✓ ':''}${esc(x.date||'')} · ${esc(x.opponent||'Rival')} · S${Number(x.currentSet)||1}${x.status==='finished'?' · FINALIZADO':''}${Number(x.id)===Number(m?.id)?' · ACTIVO':''}</option>`).join(''):'<option value="">Sin scouting activo</option>';
  if(m)sel.value=String(m.id);
}
function updateSaveState(text='Auto · protegido'){const el=$('v119-save-state');if(el)el.textContent=text}
window.v119RefreshPro=function(){renderPicker();try{window.v900Render?.()}catch(_){}}
window.v119SwitchMatch=function(id){
  id=Number(id)||0;if(!id)return;const cur=active();if(Number(cur?.id)===id)return;
  try{const m=window.VC_SCOUT_VIDEO_BRIDGE?.activateMatch?.(id);if(!m)throw new Error('No se ha podido abrir ese scouting');window.showView?.('scout-workspace-v900',window.botonVista?.('scout-workspace-v900'));renderPicker();window.v900Open?.();updateSaveState('Partido cargado ✓')}catch(err){alert(String(err?.message||err))}
};
window.v119SaveAll=async function(withCloud=true){
  if(!active())return alert('No hay un scouting activo.');updateSaveState('Guardando…');
  try{
    if(typeof window.scoutV902Flush==='function')await window.scoutV902Flush();
    else window.VC_SCOUT_VIDEO_BRIDGE?.save?.();
    try{if(typeof window.scoutV680Backup==='function')await window.scoutV680Backup('v119-manual',false)}catch(_){}
    if(withCloud){try{await window.v957SyncScoutingsNow?.()}catch(err){console.warn('V11.9 cloud sync',err)}}
    updateSaveState(withCloud?'Local + nube ✓':'Local ✓');
    try{window.v900Render?.()}catch(_){}
    return true;
  }catch(err){console.error('V11.9 save',err);updateSaveState('Protegido · revisar nube');alert('El scouting se mantiene protegido localmente, pero el guardado completo ha tenido una incidencia.');return false}
};
window.v119OpenNewMatch=function(){
  const modal=$('v119-new-match-modal');if(!modal)return;
  $('v119-new-date').value=typeof fechaLocalISO==='function'?fechaLocalISO():new Date().toISOString().slice(0,10);$('v119-new-opponent').value='';$('v119-new-competition').value='';$('v119-new-serving').value='ours';$('v119-new-rotation').value='1';
  const linked=$('v119-new-linked');if(linked){let list=[];try{list=(window.VC_SCOUT_VIDEO_BRIDGE?.getPlannedMatches?.()||[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))}catch(_){}linked.innerHTML='<option value="">Sin vincular</option>'+list.map(p=>`<option value="${Number(p.id)||''}">${esc((p.date||'')+' · '+(p.opponent||'Rival')+(p.competition?' · '+p.competition:''))}</option>`).join('')}
  modal.vcNew?.();
  modal.classList.add('open');setTimeout(()=>$('v119-new-opponent')?.focus(),30);
};
window.v119CloseNewMatch=()=>$('v119-new-match-modal')?.classList.remove('open');
window.v119CreateMatch=function(){
  const opponent=String($('v119-new-opponent')?.value||'').trim();
  if(!opponent)return alert('Escribe el rival.');
  try{
    const engine=window.VC_SCOUT_VIDEO_BRIDGE;
    if(typeof engine?.createProMatch!=='function')throw new Error('El motor de scouting no está cargado.');
    const sheet=$('v119-new-match-modal');
    if(sheet?.vcBeforeCreate&&!sheet.vcBeforeCreate())return;
    const m=engine.createProMatch({
      linkedMatchId:Number($('v119-new-linked')?.value)||null,
      date:$('v119-new-date')?.value||'',opponent,
      competition:String($('v119-new-competition')?.value||'').trim(),
      servingTeam:$('v119-new-serving')?.value==='opponent'?'opponent':'ours',
      rotationNo:Number($('v119-new-rotation')?.value)||1
    });
    v119CloseNewMatch();
    window.showView?.('scout-workspace-v900',window.botonVista?.('scout-workspace-v900'));
    window.v900SetPhase?.('prepare');renderPicker();
    if(sheet?.vcCreated)sheet.vcCreated(m);else setTimeout(()=>window.v119OpenLineup?.(),40);
    return m;
  }catch(err){console.error('V16.0.2.4 create match',err);alert('No se ha podido crear el scouting: '+String(err?.message||err))}
};
function roleFor(id){try{return vcPlayerRole?.(id)||''}catch(_){const p=players().find(x=>Number(x.id)===Number(id));return p?.role||p?.position||''}}
window.v119RefreshCentrals=function(preserve=true){
  const m=active(),box=$('v119-centrals-options');if(!box||!m)return;
  const existing=preserve?[...box.querySelectorAll('input:checked')].map(el=>Number(el.value)):[];
  const known=new Set(existing.length?existing:(m.libero?.centralIds||[]).map(Number));
  const rows=POS.map(pos=>{const id=Number($(`v119-own-${pos}`)?.value)||0;return {pos,id,p:players().find(x=>Number(x.id)===id)}}).filter(x=>x.id);
  const detected=rows.filter(x=>/central/i.test([x.p?.position,x.p?.role,...(Array.isArray(x.p?.positions)?x.p.positions:[])].join(' '))).map(x=>x.id);
  const chosen=known.size?known:new Set(detected);
  box.innerHTML=rows.length?rows.map(x=>`<label style="display:flex;align-items:center;gap:4px;font-size:10px"><input type="checkbox" value="${x.id}" ${chosen.has(x.id)?'checked':''}> ${esc(playerLabel(x.p))} · ${x.pos.toUpperCase()}</label>`).join(''):'<span>Asigna los seis jugadores primero.</span>';
  window.v16027FillCentralOptions?.(rows);
};
/* V16.0.2.7: modalidades separadas de dos líberos. Solo UI de alineación. */
window.v16027RefreshLiberoMode=function(){
  const mode=document.getElementById('v16027-libero-mode')?.value||'single';
  for(const [id,show] of [['v16027-dual-fields',mode!=='single'],['v16027-central-fields',mode==='central'],['v16027-phase-help',mode==='phase'],['v119-libero-centrals',mode!=='central']]){
    const x=document.getElementById(id);if(x)x.hidden=!show;
  }
};
window.v16027FillCentralOptions=function(rows){
  for(const [key,id] of [['v16027-central-1','first'],['v16027-central-2','second']]){
    const el=document.getElementById(key);if(!el)return;
    const selected=el.value;
    const m=window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.();
    const defaultId=Number(m?.libero?.centralAssignments?.[id])||0;
    const marked=new Set([...document.querySelectorAll('#v119-centrals-options input:checked')].map(x=>Number(x.value)));
    const centers=rows.slice().sort((a,b)=>Number(/central/i.test([b.p?.position,b.p?.role,...(Array.isArray(b.p?.positions)?b.p.positions:[])].join(' ')))-Number(/central/i.test([a.p?.position,a.p?.role,...(Array.isArray(a.p?.positions)?a.p.positions:[])].join(' '))));

    el.innerHTML='<option value="">— Seleccionar central —</option>'+centers.map(x=>`<option value="${x.id}">${esc(playerLabel(x.p))} · ${x.pos.toUpperCase()}</option>`).join('');
    if(centers.some(x=>String(x.id)===selected))el.value=selected;
    else if(centers.some(x=>Number(x.id)===defaultId))el.value=String(defaultId);
  }
};
window.v16027FillLiberoOptions=function(m,pl){
  const mode=document.getElementById('v16027-libero-mode'),other=document.getElementById('v16027-second-libero');if(!mode||!other)return;
  mode.value=['central','phase'].includes(m?.libero?.mode)?m.libero.mode:'single';
  const six=new Set(['p1','p2','p3','p4','p5','p6'].map(p=>Number(m.baseLineup?.ours?.[p])||0));
  const primary=Number(m.libero?.playerId)||0,secondary=Number(m.libero?.secondPlayerId)||0;
  const profile=new Set((window.VC_TEAM_PROFILE?.get?.()?.liberoIds||[]).map(Number));
  const possible=pl.filter(p=>!six.has(Number(p.id))&&(profile.has(Number(p.id))||[primary,secondary].includes(Number(p.id))||/l[ií]bero|\blib\b/i.test([p.role,p.position,...(Array.isArray(p.positions)?p.positions:[])].join(' '))));
  const fallback=pl.filter(p=>!six.has(Number(p.id))).sort((a,b)=>Number(possible.some(p=>Number(p.id)===Number(b.id)))-Number(possible.some(p=>Number(p.id)===Number(a.id))));
  const old=document.getElementById('v119-lineup-libero');
  if(old){old.innerHTML='<option value="">Sin líbero</option>'+fallback.map(p=>`<option value="${Number(p.id)}">${esc(playerLabel(p))}</option>`).join('');old.value=String(primary||'');}
  other.innerHTML='<option value="">— Seleccionar segundo líbero —</option>'+fallback.map(p=>`<option value="${Number(p.id)}">${esc(playerLabel(p))}</option>`).join('');other.value=String(secondary||'');
};
window.v16027Validate=function(ids,primaryId){
  const mode=document.getElementById('v16027-libero-mode')?.value||'single';
  const second=Number(document.getElementById('v16027-second-libero')?.value)||null;
  const a=Number(document.getElementById('v16027-central-1')?.value)||null,b=Number(document.getElementById('v16027-central-2')?.value)||null;
  if(mode!=='single'){
    if(!primaryId||!second||primaryId===second||ids.includes(second)){
      alert('Para usar dos líberos, selecciona dos jugadores distintos que no estén en P1–P6.');return null;
    }
    if(mode==='central'&&(!a||!b||a===b||!ids.includes(a)||!ids.includes(b))){
      alert('En modo por central debes elegir dos centrales diferentes de los seis rotacionales.');return null;
    }
  }
  return {mode,secondLiberoId:second,firstCentralId:a,secondCentralId:b};
};
// VC21305: the original form is the only source of lineup draft fields.
let lineupContext=null;
function lineupSignature(m){return JSON.stringify([m.currentSet,m.status,m.rotationNo,m.opponentRotationNo,m.servingTeam,m.baseLineup,m.lineup,m.lineupRoles,m.libero,m.sets?.find(s=>Number(s.number)===Number(m.currentSet)),m.liveRally,players().map(p=>[p.id,p.number,p.name,p.role,p.position,p.positions])]);}
function lineupCurrent(){const m=active(),bridge=window.VC_SCOUT_VIDEO_BRIDGE;return !!(lineupContext&&m===lineupContext.match&&bridge?.getTeamId?.()===lineupContext.team&&lineupSignature(m)===lineupContext.signature);}
function mountLineupWorkspace(m,pl){
 const modal=$('v119-lineup-modal'),own=$('v119-lineup-own'),grid=own.closest('.v119-lineup-grid');
 modal.dataset.vcLineupMode='court';
 for(const id of ['vc21305-lineup-tools','vc21305-lineup-roster'])$(id)?.remove();
 const make=(tag,text='',attrs={})=>{const n=document.createElement(tag);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const tools=make('div','',{id:'vc21305-lineup-tools'}),mode=make('button','Modo clásico',{id:'vc21305-lineup-mode',type:'button','aria-pressed':'false'}),help=make('span','Selecciona un jugador para ocupar la primera posición libre (P1–P6). Alt + ← / →: cambiar de posición.');
 mode.addEventListener('click',()=>{const classic=modal.dataset.vcLineupMode!=='classic';modal.dataset.vcLineupMode=classic?'classic':'court';mode.textContent=classic?'Modo pista':'Modo clásico';mode.setAttribute('aria-pressed',String(classic));});tools.append(mode,help);grid.before(tools);
 const roster=make('section','',{id:'vc21305-lineup-roster','aria-label':'Plantilla propia'}),heading=make('h3','Plantilla propia · asignación rápida'),rows=make('div','',{class:'vc-lineup-roster-list'}),feedback=make('p','',{role:'status'});roster.append(heading,rows,feedback);grid.before(roster);
 const inputs=POS.map(pos=>$('v119-own-'+pos));
 const isLib=p=>/l[ií]bero|\blib\b/i.test([p.role,p.position,...(Array.isArray(p.positions)?p.positions:[])].join(' '))||(window.VC_TEAM_PROFILE?.get?.()?.liberoIds||[]).map(Number).includes(Number(p.id));
 function refresh(){const chosen=inputs.map(e=>e.value),lib=$('v119-lineup-libero')?.value,second=$('v16027-libero-mode')?.value!=='single'?$('v16027-second-libero')?.value:'';for(const b of rows.children){const p=pl.find(p=>String(p.id)===b.dataset.vcLineupPlayer),pos=chosen.indexOf(b.dataset.vcLineupPlayer);if(!p)continue;const reserved=isLib(p)||String(p.id)===lib||String(p.id)===second;b.disabled=reserved||pos>=0||chosen.every(Boolean);b.querySelector('small').textContent=pos>=0?'P'+(pos+1):reserved?'L':'—';b.setAttribute('aria-pressed',String(pos>=0));}inputs.forEach(e=>{const cell=e.closest('.v119-lineup-cell'),label=cell.querySelector('small');if(label)label.textContent=roleFor(e.value)||'';cell.dataset.vcSetter=String(/colocador|setter/i.test(roleFor(e.value)));});feedback.textContent=chosen.filter(Boolean).length+'/6 posiciones propias asignadas. Los líberos se eligen en el apartado inferior.';}
 for(const p of pl){const b=make('button','',{type:'button','data-vc-lineup-player':String(p.id)});b.append(make('strong',playerLabel(p)),make('small','—'));b.addEventListener('click',()=>{if(!lineupCurrent()){feedback.textContent='El contexto ha cambiado. Cierra y abre de nuevo.';return;}if(b.disabled)return;const next=inputs.find(e=>!e.value);if(!next)return;next.value=String(p.id);next.dispatchEvent(new Event('change',{bubbles:true}));});rows.append(b);}
 for(const [side,prefix] of [[own,'v119-own-'],[$('v119-lineup-rival'),'v119-rival-']])side.onkeydown=e=>{if(!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;const fields=POS.map(pos=>$(prefix+pos)),i=fields.indexOf(e.target);if(i<0)return;e.preventDefault();e.stopPropagation();fields[(i+(e.key==='ArrowRight'?1:5))%6].focus();};
 modal.onchange=refresh;refresh();
}
window.v119OpenLineup=function(){
  const m=active();if(!m)return alert('Crea primero un scouting.');
  try{window.VC_SCOUT_VIDEO_BRIDGE?.prepareProMatch?.(m)}catch(_){}
  const own=$('v119-lineup-own'),rival=$('v119-lineup-rival'),pl=players(),base=m.baseLineup||m.lineup||{};
  $('v119-lineup-own-name').textContent=teamName();$('v119-lineup-rival-name').textContent=m.opponent||'Rival';
  if(own)own.innerHTML=POS.map(pos=>`<div class="v119-lineup-cell" data-pos="${pos}"><strong>${pos.toUpperCase()}</strong><label><span>Jugador</span><select id="v119-own-${pos}" onchange="v119RefreshCentrals()"><option value="">— Sin asignar —</option>${pl.map(p=>`<option value="${Number(p.id)}" ${Number(base?.ours?.[pos])===Number(p.id)?'selected':''}>${esc(playerLabel(p))}</option>`).join('')}</select></label><small style="font-size:6.5px;color:#84939c">${esc(roleFor(base?.ours?.[pos])||'')}</small></div>`).join('');
  const roles=['','Colocador','Receptor','Central','Opuesto','Líbero','Universal'];
  if(rival)rival.innerHTML=POS.map(pos=>`<div class="v119-lineup-cell" data-pos="${pos}"><strong>${pos.toUpperCase()}</strong><label><span>Jugador rival</span><input id="v119-rival-${pos}" value="${esc(base?.opponent?.[pos]||m.lineup?.opponent?.[pos]||'')}" placeholder="#7 · Nombre"></label><label><span>Rol</span><select id="v119-rival-role-${pos}">${roles.map(r=>`<option value="${esc(r)}" ${String(m.lineupRoles?.opponent?.[pos]||'')===r?'selected':''}>${esc(r||'— Rol —')}</option>`).join('')}</select></label></div>`).join('');
  $('v119-lineup-rotation').value=String(m.rotationNo||1);$('v119-lineup-rival-rotation').value=String(m.opponentRotationNo||1);
  const lib=$('v119-lineup-libero');if(lib){const pLibs=window.VC_TEAM_PROFILE?.get?.()?.liberoIds||[];
    const configured=new Set(pLibs.map(Number));
    const six=new Set(POS.map(pos=>Number(base?.ours?.[pos])||0));
    const savedLib=Number(m.libero?.playerId)||0;
    const candidates=pl.filter(p=>configured.has(Number(p.id))||Number(p.id)===savedLib||/l[ií]bero|\blib\b/i.test([p.role,p.position,...(Array.isArray(p.positions)?p.positions:[])].join(' ')));
    const selectable=candidates.length?candidates:pl.filter(p=>!six.has(Number(p.id)));
    lib.innerHTML='<option value="">Sin líbero automático</option>'+selectable.map(p=>`<option value="${Number(p.id)}" ${savedLib===Number(p.id)?'selected':''}>${esc(playerLabel(p))}${candidates.length?'':' · marcar como líbero'}</option>`).join('');
    if(!savedLib&&selectable.length===1)lib.value=String(selectable[0].id);}
  $('v119-lineup-libero-auto').checked=m.libero?.auto!==false;
  window.v16027FillLiberoOptions?.(m,pl);
  window.v119RefreshCentrals?.(false);
  window.v16027RefreshLiberoMode?.(true);
  const s=(m.sets||[]).find(x=>Number(x.number)===Number(m.currentSet));$('v119-lineup-info').innerHTML=`<span class="ok">Set ${Number(m.currentSet)||1}</span><span>${Number(s?.scoreUs)||0}–${Number(s?.scoreOpponent)||0}</span><span>R${Number(m.rotationNo)||1} vs R${Number(m.opponentRotationNo)||1}</span><span>${m.servingTeam==='ours'?'Saque nuestro':'Saque rival'}</span>`;
  lineupContext={match:m,team:window.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.(),signature:lineupSignature(m)};
  mountLineupWorkspace(m,pl);
  $('v119-lineup-modal')?.vcCourt?.(m,pl);
  $('v119-lineup-modal')?.classList.add('open');
};
window.v119CloseLineup=()=>{lineupContext=null;$('v119-lineup-modal')?.classList.remove('open');};
window.v119SaveLineup=function(){
  const m=active();if(!m)return alert('No hay un scouting activo.');
  if(!lineupCurrent())return alert('El equipo o contexto del partido ha cambiado. Vuelve a abrir la alineación.');
  if((m.liveRally?.actions||[]).length&&!confirm('Hay acciones en el rally actual. ¿Quieres cambiar la alineación igualmente?'))return;
  if(!lineupCurrent())return alert('El contexto del partido ha cambiado. Vuelve a abrir la alineación.');
  if($('v119-lineup-modal')?.vcCheck&&!$('v119-lineup-modal').vcCheck())return;
  const ids=POS.map(pos=>Number($(`v119-own-${pos}`)?.value)||null);
  if(ids.filter(Boolean).length!==6)return alert('Debes asignar exactamente seis jugadores rotacionales.');
  if(new Set(ids).size!==6)return alert('Un mismo jugador no puede ocupar dos posiciones.');
  const libId=Number($('v119-lineup-libero')?.value)||null;
  if(libId&&ids.includes(libId))return alert('El líbero no puede estar también entre los seis jugadores rotacionales.');
  const dual=window.v16027Validate?.(ids,libId);if(!dual)return;
  const ours={},opponent={},opponentRoles={};
  POS.forEach((pos,i)=>{
    ours[pos]=ids[i];
    opponent[pos]=String($(`v119-rival-${pos}`)?.value||'').trim();
    opponentRoles[pos]=String($(`v119-rival-role-${pos}`)?.value||'');
  });
  try{
    const engine=window.VC_SCOUT_VIDEO_BRIDGE;
    if(typeof engine?.saveProLineup!=='function')throw new Error('El motor de alineaciones no está disponible.');
    engine.saveProLineup({ours,opponent,opponentRoles,
      liberoId:libId,liberoAuto:$('v119-lineup-libero-auto')?.checked!==false,
      liberoMode:dual.mode,secondLiberoId:dual.secondLiberoId,firstCentralId:dual.firstCentralId,secondCentralId:dual.secondCentralId,
      centralIds:[...document.querySelectorAll('#v119-centrals-options input:checked')].map(el=>Number(el.value)),
      rotationNo:Number($('v119-lineup-rotation')?.value)||1,
      opponentRotationNo:Number($('v119-lineup-rival-rotation')?.value)||1,
      servingTeam:$('vc21305-lineup-serve')?.disabled?m.servingTeam:($('vc21305-lineup-serve')?.value||m.servingTeam)
    });
    v119CloseLineup();
    try{window.v900Render?.();window.v800Render?.()}catch(_){}
    updateSaveState('Alineación guardada ✓');
    return true;
  }catch(err){console.error('V16.0.2.4 save lineup',err);alert('No se ha podido guardar la alineación: '+String(err?.message||err));return false}
};

/* Public user-facing entry points now open professional UI, not legacy forms. */
window.scoutOpenNewMatch=window.v119OpenNewMatch;
window.scoutOpenLineup=window.v119OpenLineup;

/* Keep picker/status in sync after the shared engine mutates state. */
try{const base=window.v900Render;if(typeof base==='function'&&!base.__v119){const wrapped=function(...args){const out=base.apply(this,args);renderPicker();return out};wrapped.__v119=true;window.v900Render=wrapped}}catch(_){}
try{const base=window.scoutAwardPoint;if(typeof base==='function'&&!base.__v119){const wrapped=function(...args){const out=base.apply(this,args);updateSaveState('Auto · protegido');setTimeout(renderPicker,0);return out};wrapped.__v119=true;window.scoutAwardPoint=wrapped}}catch(_){}
try{const base=window.scoutUndoRally;if(typeof base==='function'&&!base.__v119){const wrapped=function(...args){const out=base.apply(this,args);updateSaveState('Cambios protegidos');setTimeout(renderPicker,0);return out};wrapped.__v119=true;window.scoutUndoRally=wrapped}}catch(_){}

document.addEventListener('DOMContentLoaded',()=>{renderPicker();document.body.classList.add('v119-autonomous-pro')});
window.VC_V119={version:VERSION,refresh:renderPicker,active,save:window.v119SaveAll,openNew:window.v119OpenNewMatch,openLineup:window.v119OpenLineup};
})();
