/* Generated from src/features/scouting/workspace/install-scout-workspace.mjs. Do not edit. */
(function(root){
'use strict';
/* V20.9.5: independent workspace installer. Existing window/DOM adapters remain. */
function installScoutWorkspace({$85,SCOUT_POS,VC_POS_META,a85,esc85,scoutActive,scoutElapsed,scoutNow,scoutPlayer,scoutSave,scoutSet,scoutV6100FmtMs,scoutV690EnsureMatch,scoutV690RenderWorkflow,v850CurrentStageRate,v850ScoreContext,vcApplyAutoLibero,vcEnsureProMatch,vcHasRole,vcPlayerRole}) {


/* ==========================================================
   ADVANCED LINEUP CONTROL
   ========================================================== */
function v850PlayerLabel(id){
  const p=scoutPlayer?.(Number(id));return p?`${p.number!==''&&p.number!=null?'#'+p.number+' · ':''}${p.name||'Jugador'}`:'—';
}
function v850Role(id){try{return vcPlayerRole?.(Number(id))||''}catch(_){return ''}}
function v850LineupAudit(m){
  const issues=[],warnings=[],ok=[];
  if(!m)return {issues:['Sin partido activo'],warnings,ok,subs:[],base:[],live:[],bench:[]};
  try{vcEnsureProMatch?.(m)}catch(_){}
  const base=SCOUT_POS.map(pos=>({pos,id:Number(m.baseLineup?.ours?.[pos])||null,liveId:Number(m.lineup?.ours?.[pos])||null,role:String(m.lineupRoles?.ours?.[pos]||v850Role(m.baseLineup?.ours?.[pos]))}));
  const ids=base.map(x=>x.id).filter(Boolean),liveIds=base.map(x=>x.liveId).filter(Boolean);
  if(ids.length!==6)issues.push(`Hay ${ids.length}/6 jugadores rotacionales asignados.`);
  else ok.push('Seis rotacionales completos');
  if(new Set(ids).size!==ids.length)issues.push('Hay un jugador repetido en los seis rotacionales.');
  if(liveIds.length!==6)issues.push(`La pista actual contiene ${liveIds.length}/6 jugadores.`);
  if(new Set(liveIds).size!==liveIds.length)issues.push('Hay un jugador repetido en la pista actual.');
  const libId=Number(m.libero?.playerId)||null;
  if(libId&&ids.includes(libId))issues.push('El líbero aparece dentro de los seis rotacionales.');
  if(libId){
    const livePos=base.find(x=>x.liveId===libId)?.pos||'';
    if(livePos&&['p2','p3','p4'].includes(livePos))issues.push(`El líbero está en primera línea (${livePos.toUpperCase()}).`);
    else if(livePos)ok.push(`Líbero activo en ${livePos.toUpperCase()}`);
    else warnings.push('Líbero configurado pero actualmente fuera de pista.');
  }else warnings.push('No hay líbero configurado.');
  const setter=base.find(x=>String(x.role||'').toLowerCase().includes('coloc'));
  if(setter){
    const expected=Number(setter.pos.slice(1));
    if(Number(m.rotationNo)!==expected)warnings.push(`Rotación marcada R${m.rotationNo}, pero el colocador está en ${setter.pos.toUpperCase()} (esperable R${expected}).`);
    else ok.push(`Rotación R${m.rotationNo} coherente con el colocador`);
  }else warnings.push('No se identifica un colocador entre los seis rotacionales.');
  const set=scoutSet?.(m),start=m.workflow?.setLineups?.[String(m.currentSet)];
  if(!start)warnings.push(`No hay foto inicial guardada del Set ${m.currentSet}.`);
  else ok.push(`Foto inicial del Set ${m.currentSet} guardada`);
  const subs=a85(m.events).filter(e=>Number(e.setNumber)===Number(m.currentSet)&&e.team==='ours');
  const realSubs=subs.filter(e=>e.type==='substitution'),libEvents=subs.filter(e=>e.type==='libero'||e.type==='libero_auto');
  if(realSubs.length)ok.push(`${realSubs.length} cambio(s) registrado(s) en el set`);
  const roster=typeof jugadoresEquipo!=='undefined'?a85(jugadoresEquipo):[];
  const used=new Set(liveIds);
  const bench=roster.filter(p=>!used.has(Number(p.id))).map(p=>({id:Number(p.id),label:v850PlayerLabel(p.id),role:v850Role(p.id)}));
  return {issues,warnings,ok,subs,realSubs,libEvents,base,bench,start,set};
}
window.v850LineupAudit=v850LineupAudit;

function v850RenderLineupMini(m){
  const audit=v850LineupAudit(m),sum=$85('v850-lineup-summary'),box=$85('v850-lineup-mini');
  if(sum)sum.textContent=audit.issues.length?`${audit.issues.length} error(es) · revisar`:audit.warnings.length?`${audit.warnings.length} aviso(s) · estructura válida`:'Alineación coherente';
  if(box){
    const chips=[
      {t:audit.issues.length?`${audit.issues.length} errores`:'6/6 OK',c:audit.issues.length?'bad':''},
      {t:`R${m.rotationNo}`,c:audit.warnings.some(x=>x.includes('Rotación marcada'))?'warn':''},
      {t:m.libero?.playerId?(m.libero.activePosition?`LIB ${String(m.libero.activePosition).toUpperCase()}`:'LIB fuera'):'Sin LIB',c:!m.libero?.playerId?'warn':''},
      {t:`${audit.realSubs.length} cambios`,c:''},
      {t:audit.start?'Inicial ✓':'Inicial pendiente',c:audit.start?'':'warn'}
    ];
    box.innerHTML=chips.map(x=>`<span class="v850-lineup-chip ${x.c}">${esc85(x.t)}</span>`).join('');
  }
}
window.v850OpenLineupControl=function(){
  const m=scoutActive?.();if(!m){alert('No hay un scouting activo.');return}
  const a=v850LineupAudit(m),body=$85('v850-lineup-modal-body');if(!body)return;
  body.innerHTML=`
    <div class="v850-audit-head">
      <div><span>Rotación</span><b>R${m.rotationNo} · rival R${m.opponentRotationNo}</b></div>
      <div><span>Set</span><b>${m.currentSet}</b></div>
      <div><span>Cambios registrados</span><b>${a.realSubs.length}</b></div>
      <div><span>Líbero</span><b>${m.libero?.playerId?esc85(v850PlayerLabel(m.libero.playerId)):'No configurado'}</b></div>
    </div>
    <div class="v850-audit-grid">
      <section class="v850-audit-section"><h3>Seis rotacionales / pista actual</h3><div class="v850-six">
        ${a.base.map(x=>{
          const isLib=Number(x.liveId)&&Number(x.liveId)===Number(m.libero?.playerId)&&Number(x.liveId)!==Number(x.id);
          return `<div class="${isLib?'libero':''}"><span>${x.pos.toUpperCase()} · ${VC_POS_META?.[x.pos]?.zone||''}</span><b>${esc85(v850PlayerLabel(x.liveId||x.id))}</b><small>${isLib?'LIB por '+esc85(v850PlayerLabel(x.id)):esc85(x.role||v850Role(x.id))}</small></div>`;
        }).join('')}
      </div></section>
      <section class="v850-audit-section"><h3>Control</h3><div class="v850-audit-list">
        ${a.issues.map(x=>`<div class="v850-audit-item bad">✕ ${esc85(x)}</div>`).join('')}
        ${a.warnings.map(x=>`<div class="v850-audit-item warn">⚠ ${esc85(x)}</div>`).join('')}
        ${a.ok.map(x=>`<div class="v850-audit-item">✓ ${esc85(x)}</div>`).join('')}
      </div></section>
      <section class="v850-audit-section"><h3>Banquillo actual</h3><div class="v850-bench">${a.bench.length?a.bench.map(x=>`<span>${esc85(x.label)}${x.role?' · '+esc85(x.role):''}</span>`).join(''):'<span>Sin jugadores fuera de pista</span>'}</div></section>
      <section class="v850-audit-section"><h3>Cambios / líbero · Set ${m.currentSet}</h3><div class="v850-sub-history">
        ${a.subs.length?a.subs.slice().reverse().map(e=>`<div><time>${e.scoreUs}-${e.scoreOpponent} · ${String(e.position||'').toUpperCase()}</time><span>${e.type==='libero_auto'?'Líbero automático':e.type==='libero'?'Líbero':'Cambio'} · ${esc85(e.outLabel||'—')} → ${esc85(e.inLabel||'—')}</span></div>`).join(''):'<div><span>Sin cambios registrados.</span></div>'}
      </div></section>
    </div>`;
  $85('v850-lineup-modal')?.classList.remove('hidden');document.body.classList.add('v800-lock');
};
window.v850CloseLineupControl=function(){$85('v850-lineup-modal')?.classList.add('hidden');if(!document.fullscreenElement)document.body.classList.remove('v800-lock')};
window.v850SaveInitialSnapshot=function(){
  const m=scoutActive?.();if(!m)return;
  if(typeof scoutV690SaveSetInitial==='function'){scoutV690SaveSetInitial();v850OpenLineupControl();window.v800Render?.()}
};

/* Warn before silently rewriting the six after rallies have started. */
const v850SaveLineupBase=window.scoutSaveLineup;
window.scoutSaveLineup=function(){
  const m=scoutActive?.(),s=scoutSet?.(m);
  if(m&&s&&a85(s.rallies).length){
    const next=SCOUT_POS.map(p=>Number($85(`scout-own-${p}`)?.value)||null);
    const cur=SCOUT_POS.map(p=>Number(m.baseLineup?.ours?.[p])||null);
    const changed=next.some((x,i)=>Number(x)!==Number(cur[i]));
    if(changed&&!confirm(`El Set ${s.number} ya tiene ${s.rallies.length} rallies.\n\nCambiar P1–P6 desde “Alineación” reescribe la rotación actual sin registrar una sustitución. Para un cambio real usa “Cambio / Líbero”.\n\n¿Continuar solo como corrección de datos?`))return false;
  }
  const out=v850SaveLineupBase?.();
  setTimeout(()=>{const mm=scoutActive?.();if(mm){v850RenderLineupMini(mm);window.v800Render?.()}},20);
  return out;
};

/* ==========================================================
   VIDEO-LINKED NOTES
   ========================================================== */
function v850MediaStamp(){
  const bridge=window.VC_MATCH_MODE_MEDIA,d=typeof window.vcRecordingDiagnostics==='function'?window.vcRecordingDiagnostics():null;
  try{
    if(bridge?.isReview?.()&&bridge?.loaded?.()){
      const source=bridge.source?.()||'video';
      return {videoTime:Number(bridge.current?.())||0,videoSource:source==='youtube'?`youtube:${bridge.youtubeId?.()||''}`:`local:${bridge.localName?.()||''}`,videoExact:true,kind:source};
    }
  }catch(_){}
  if(d?.active){
    return {videoTime:Math.max(0,Number(d.elapsedMs||0)/1000),videoSource:`recording:${d.source||'live'}`,videoExact:true,kind:'recording'};
  }
  return {videoTime:null,videoSource:'scout-clock',videoExact:false,kind:'scout'};
}
function v850FmtTime(sec){
  if(sec==null||!Number.isFinite(Number(sec)))return 'sin tiempo exacto';
  sec=Math.max(0,Math.floor(Number(sec)));const m=Math.floor(sec/60),s=sec%60,h=Math.floor(m/60);
  return h?`${String(h).padStart(2,'0')}:${String(m%60).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
window.v850OpenVideoNote=function(){
  const m=scoutActive?.(),s=scoutSet?.(m);if(!m||!s){alert('No hay un scouting activo.');return}
  const stamp=v850MediaStamp(),ctx=v850ScoreContext(s.number,s.scoreUs,s.scoreOpponent);
  $85('v850-note-subject').value='';$85('v850-note-text').value='';
  $85('v850-note-time-copy').textContent=stamp.videoExact?`Se guardará en ${v850FmtTime(stamp.videoTime)} del vídeo actual.`:'No hay un vídeo/regrabación con tiempo exacto. Se guardará el reloj del scouting para sincronizarlo después.';
  $85('v850-note-link-status').textContent=stamp.videoExact?`Vinculación exacta · ${v850FmtTime(stamp.videoTime)}`:'Vinculación por reloj de scouting';
  $85('v850-note-context').innerHTML=`Set ${s.number} · <b>${s.scoreUs}-${s.scoreOpponent}</b> · R${m.rotationNo} vs R${m.opponentRotationNo} · ${m.servingTeam==='ours'?'K2 / saque':'K1 / recepción'} · ${esc85(ctx.label)}`;
  $85('v850-note-modal').dataset.stamp=JSON.stringify(stamp);
  $85('v850-note-modal')?.classList.remove('hidden');document.body.classList.add('v800-lock');setTimeout(()=>$85('v850-note-subject')?.focus(),20);
};
window.v850CloseVideoNote=function(){$85('v850-note-modal')?.classList.add('hidden');if(!document.fullscreenElement)document.body.classList.remove('v800-lock')};
window.v850SaveVideoNote=function(){
  const m=scoutV690EnsureMatch?.(),s=scoutSet?.(m);if(!m||!s)return;
  const subject=String($85('v850-note-subject')?.value||'').trim(),note=String($85('v850-note-text')?.value||'').trim();
  if(!subject&&!note){alert('Escribe un título o una nota.');return}
  let stamp={};try{stamp=JSON.parse($85('v850-note-modal')?.dataset?.stamp||'{}')}catch(_){}
  const ctx=v850ScoreContext(s.number,s.scoreUs,s.scoreOpponent),id=Date.now();
  m.workflow.events.push({
    id,uid:`evt_${id}`,type:'note',subject,note,noteCategory:String($85('v850-note-category')?.value||'Táctica'),
    setNumber:s.number,scoreUs:s.scoreUs,scoreOpponent:s.scoreOpponent,rotationNo:m.rotationNo,opponentRotationNo:m.opponentRotationNo,
    createdAt:scoutNow(),scoutMs:scoutElapsed(m),videoTime:stamp.videoTime==null?null:Number(stamp.videoTime),
    videoSource:String(stamp.videoSource||''),videoExact:!!stamp.videoExact,contextLabel:ctx.label
  });
  scoutSave(false);v850CloseVideoNote();window.v800Render?.();try{scoutV690RenderWorkflow?.()}catch(_){}
};
function v850VideoNotes(m){
  return a85(m?.workflow?.events).filter(e=>e.type==='note').slice(-5).reverse();
}
function v850RenderVideoNotes(m){
  const box=$85('v850-video-notes');if(!box)return;
  const notes=v850VideoNotes(m);
  box.innerHTML=notes.length?notes.map(e=>`<div class="v850-video-note"><time>${e.videoTime!=null?'▶ '+v850FmtTime(e.videoTime):'⏱ '+scoutV6100FmtMs?.(e.scoutMs||0)}</time><div><b>${esc85(e.noteCategory||'Nota')}${e.subject?' · '+esc85(e.subject):''}</b><small>${esc85(e.note||e.contextLabel||'')}</small></div><button class="ghost" onclick="v850PlayNote('${String(e.uid||e.id).replace(/'/g,"\\'")}')">Ver</button></div>`).join(''):'';
}
window.v850PlayNote=function(uid){
  const m=scoutActive?.(),e=a85(m?.workflow?.events).find(x=>String(x.uid||x.id)===String(uid));if(!m||!e)return;
  const bridge=window.VC_MATCH_MODE_MEDIA;
  if(e.videoTime!=null&&bridge?.isReview?.()&&bridge?.loaded?.()){
    try{bridge.seek?.(Math.max(0,Number(e.videoTime)-2));bridge.play?.();return}catch(_){}
  }
  const btn=typeof botonVista==='function'?botonVista('scout-video-hub'):document.querySelector('.tab-btn[data-view="scout-video-hub"]');
  showView?.('scout-video-hub',btn);
  setTimeout(()=>{
    try{
      const sel=$85('v780-match');if(sel){sel.value=String(m.id);window.v780MatchChanged?.()}
      setTimeout(()=>{const key=`e:${String(e.uid||e.id)}`;window.v780Select?.(key);window.v780PlayKey?.(key)},140);
    }catch(_){}
  },80);
};

/* Timestamp substitution/libero events when created from Match Mode. */
function v850StampNewEvents(m,before){
  const list=a85(m?.events);if(list.length<=before)return;
  const stamp=v850MediaStamp();
  list.slice(before).forEach(e=>{
    if(e.videoTime==null&&stamp.videoExact){e.videoTime=stamp.videoTime;e.videoSource=stamp.videoSource;e.videoExact=true}
  });
  scoutSave(false);
}
const v850SubBase=window.scoutApplySubstitution;
window.scoutApplySubstitution=function(...args){
  const m=scoutActive?.(),before=a85(m?.events).length,out=v850SubBase?.apply(this,args);
  const mm=scoutActive?.();if(mm){v850StampNewEvents(mm,before);setTimeout(()=>{v850RenderLineupMini(mm);window.v800Render?.()},20)}
  return out;
};

/* ==========================================================
   MATCH MODE EXTRA RENDER
   ========================================================== */
window.v850RenderMatchExtras=function(m,s){
  if(!m||!s)return;
  const {ctx,st}=v850CurrentStageRate(m,s),diff=Number(s.scoreUs||0)-Number(s.scoreOpponent||0);
  if($85('v850-context-stage'))$85('v850-context-stage').textContent=ctx.stageLabel.toUpperCase();
  if($85('v850-context-copy'))$85('v850-context-copy').textContent=`${s.scoreUs}-${s.scoreOpponent} · objetivo ${ctx.target}`;
  if($85('v850-context-diff'))$85('v850-context-diff').textContent=diff>0?`+${diff}`:String(diff);
  if($85('v850-context-close'))$85('v850-context-close').textContent=ctx.tied?'Empate':ctx.close?'Diferencia ≤2':diff>0?'Ventaja nuestra':'Ventaja rival';
  if($85('v850-context-phase'))$85('v850-context-phase').textContent=m.servingTeam==='ours'?'K2':'K1';
  if($85('v850-context-phase-copy'))$85('v850-context-phase-copy').textContent=m.servingTeam==='ours'?'Saque / Break Point':'Recepción / Side-out';
  if($85('v850-context-rate'))$85('v850-context-rate').textContent=st.n?`${st.winPct}%`:'—';
  if($85('v850-context-rate-copy'))$85('v850-context-rate-copy').textContent=st.n?`${st.won}/${st.n} rallies ganados en ${ctx.stageLabel.toLowerCase()}`:'Sin rallies en este tramo';
  const p=$85('v850-pressure-box');if(p)p.className=ctx.setPoint?'setpoint':ctx.pressure?'pressure':'';
  if($85('v850-context-pressure'))$85('v850-context-pressure').textContent=ctx.setPoint?(ctx.setPoint==='ours'?'SET POINT NUESTRO':'SET POINT RIVAL'):ctx.pressure?'ALTA':'NORMAL';
  if($85('v850-context-pressure-copy'))$85('v850-context-pressure-copy').textContent=ctx.setPoint?'El siguiente punto puede cerrar el set':ctx.pressure?'Final con marcador cerrado':'Sin punto de set';
  v850RenderLineupMini(m);v850RenderVideoNotes(m);
};

/* Stamp newly created libero-auto events and refresh after points. */
const v850PointBase=window.scoutAwardPoint;
window.scoutAwardPoint=function(...args){
  const m=scoutActive?.(),before=a85(m?.events).length,out=v850PointBase?.apply(this,args);
  const mm=scoutActive?.();if(mm){v850StampNewEvents(mm,before);setTimeout(()=>window.v800Render?.(),20)}
  return out;
};

/* Analysis hook */
const v850AnalysisBase=window.scoutRenderAnalysis;
window.scoutRenderAnalysis=function(){
  v850AnalysisBase?.();
  if(window.VC_PERF_TAB_ENABLED?.('context')!==false)scoutV850RenderContextAnalysis();
};

/* Enhance post-match note labels without changing its statistics. */
const v850PostRender=window.v820Render;
if(typeof v850PostRender==='function')window.v820Render=function(){
  const out=v850PostRender();
  const m=(window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()||[]).find(x=>Number(x.id)===Number($85('v820-match')?.value))||window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.();
  const box=$85('v820-events');
  if(m&&box){
    const ev=[...a85(m.workflow?.events),...a85(m.events)].sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
    box.innerHTML=ev.length?ev.map(e=>`<article class="v820-event-row"><time>S${e.setNumber||'—'} · ${e.scoreUs??0}-${e.scoreOpponent??0}${e.videoTime!=null?' · '+v850FmtTime(e.videoTime):''}</time><div><strong>${e.type==='note'?'Nota '+esc85(e.noteCategory||'táctica'):(typeof EVENT_LABELS!=='undefined'?(EVENT_LABELS[e.type]||e.type):e.type)}</strong><small>${esc85(e.subject||e.outLabel&&e.inLabel?`${e.outLabel||''} → ${e.inLabel||''}`:e.note||'')}</small></div><span></span></article>`).join(''):'<div class="match-empty">No hay eventos registrados.</div>';
  }
  return out;
};

/* Modal backdrop close */
['v850-lineup-modal','v850-note-modal'].forEach(id=>$85(id)?.addEventListener('click',e=>{if(e.target?.id===id){id==='v850-lineup-modal'?v850CloseLineupControl():v850CloseVideoNote()}}));

/* ===== INTEGRATED V8.5.1 CONTROL FIX (nested) ===== */

(()=>{
'use strict';
const VERSION='8.5.1';
const POS=['p1','p2','p3','p4','p5','p6'];
const $f=id=>document.getElementById(id);
const arr=v=>Array.isArray(v)?v:[];
const clone=v=>{try{return structuredClone(v)}catch(_){return JSON.parse(JSON.stringify(v??null))}};
const now=()=>new Date().toISOString();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function bridge(){return window.VC_SCOUT_VIDEO_BRIDGE||null}
function resolveMatch(){
  let m=null;
  try{if(typeof scoutActive==='function')m=scoutActive()}catch(_){}
  if(!m)try{m=bridge()?.getActive?.()||null}catch(_){}
  if(m)return m;

  // If Match Mode has a selected saved in-progress scouting, reactivate it.
  const selected=Number($f('v800-match-select')?.value)||0;
  if(selected){
    try{
      m=bridge()?.activateMatch?.(selected)||null;
      if(m)return m;
    }catch(_){}
  }

  // Last fallback: lineup modal may remember the match id.
  const modalId=Number($f('scout-lineup-modal')?.dataset?.matchId)||0;
  if(modalId){
    try{
      m=bridge()?.activateMatch?.(modalId)||null;
      if(m)return m;
    }catch(_){}
  }
  return null;
}
function setOf(m){
  if(!m)return null;
  try{if(typeof scoutSet==='function')return scoutSet(m)}catch(_){}
  return arr(m.sets).find(s=>Number(s.number)===Number(m.currentSet))||arr(m.sets)[0]||null;
}
function roster(){
  try{const r=bridge()?.getPlayers?.();if(Array.isArray(r))return r}catch(_){}
  try{if(typeof jugadoresEquipo!=='undefined'&&Array.isArray(jugadoresEquipo))return jugadoresEquipo}catch(_){}
  return [];
}
function player(id){
  const p=roster().find(x=>Number(x.id)===Number(id));
  return p?`${p.number!==''&&p.number!=null?'#'+p.number+' · ':''}${p.name||'Jugador'}`:'—';
}
function role(id){
  try{if(typeof vcPlayerRole==='function')return String(vcPlayerRole(Number(id))||'')}catch(_){}
  const p=roster().find(x=>Number(x.id)===Number(id));
  return String(p?.position||p?.role||'');
}
function hasRole(id,name){
  try{
    if(typeof vcHasRole==='function'){
      const p=typeof scoutPlayer==='function'?scoutPlayer(Number(id)):roster().find(x=>Number(x.id)===Number(id));
      return !!vcHasRole(p,name);
    }
  }catch(_){}
  return role(id).toLowerCase().includes(String(name).toLowerCase());
}
function ensureStructures(m){
  if(!m.baseLineup)m.baseLineup={ours:{},opponent:{}};
  if(!m.lineup)m.lineup={ours:{},opponent:{}};
  if(!m.lineupRoles)m.lineupRoles={ours:{},opponent:{}};
  if(!m.libero)m.libero={playerId:null,enabled:false,auto:true,centralIds:[],activeForId:null,activePosition:''};
  if(!m.workflow)m.workflow={setLineups:{},events:[]};
  if(!m.workflow.setLineups)m.workflow.setLineups={};
  if(!Array.isArray(m.workflow.events))m.workflow.events=[];
  if(!Array.isArray(m.events))m.events=[];
  POS.forEach(p=>{
    if(!(p in m.baseLineup.ours))m.baseLineup.ours[p]=null;
    if(!(p in m.baseLineup.opponent))m.baseLineup.opponent[p]='';
    if(!(p in m.lineup.ours))m.lineup.ours[p]=m.baseLineup.ours[p]||null;
    if(!(p in m.lineup.opponent))m.lineup.opponent[p]=m.baseLineup.opponent[p]||'';
    if(!(p in m.lineupRoles.ours))m.lineupRoles.ours[p]='';
    if(!(p in m.lineupRoles.opponent))m.lineupRoles.opponent[p]='';
  });
  try{if(typeof vcEnsureProMatch==='function')vcEnsureProMatch(m)}catch(_){}
  return m;
}
function persist(m){
  m.updatedAt=now();
  try{if(typeof scoutRefreshActionPlayers==='function')scoutRefreshActionPlayers()}catch(_){}
  try{if(typeof scoutSave==='function')scoutSave(false); else bridge()?.save?.()}catch(_){try{bridge()?.save?.()}catch(__){}}
  try{if(typeof scoutRender==='function')scoutRender()}catch(_){}
  try{if(typeof scoutV690RenderWorkflow==='function')scoutV690RenderWorkflow()}catch(_){}
  try{window.v800Render?.()}catch(_){}
}
function closeLineupModal(){
  const modal=$f('scout-lineup-modal');
  if(modal){modal.classList.remove('open');modal.removeAttribute('data-match-id')}
}

/* ------------------------------
   1) ROBUST LINEUP SAVE
   ------------------------------ */
window.v851SaveLineup=function(){
  const m=ensureStructures(resolveMatch());
  if(!m){alert('No encuentro el scouting activo. Abre el partido desde Modo Partido o Partidos guardados y vuelve a intentarlo.');return false}
  if(m.status==='finished'){alert('Este scouting está finalizado y no se puede modificar.');return false}

  const controls=POS.map(pos=>({pos,el:$f(`scout-own-${pos}`)}));
  if(controls.some(x=>!x.el)){
    alert('La ventana de alineación no está preparada. Ciérrala, vuelve a pulsar “Alineación” y prueba de nuevo.');
    return false;
  }
  const ids=controls.map(x=>Number(x.el.value)||null);
  const missing=POS.filter((_,i)=>!ids[i]);
  if(missing.length){
    alert(`Faltan jugadores en ${missing.map(x=>x.toUpperCase()).join(', ')}. Debes asignar exactamente seis rotacionales.`);
    return false;
  }
  if(new Set(ids).size!==6){alert('Hay un jugador repetido. Cada posición P1–P6 debe tener un jugador distinto.');return false}

  const libId=Number($f('scout-lineup-libero')?.value)||null;
  if(libId&&ids.includes(libId)){alert('El líbero no puede estar también dentro de los seis rotacionales.');return false}
  const badLib=ids.find(id=>hasRole(id,'Líbero'));
  if(badLib){alert(`${player(badLib)} está marcado como líbero y no puede formar parte de los seis rotacionales.`);return false}

  const s=setOf(m);
  if(s&&arr(s.rallies).length){
    const old=POS.map(p=>Number(m.baseLineup?.ours?.[p])||null);
    const changed=ids.some((id,i)=>id!==old[i]);
    if(changed&&!confirm(`El Set ${s.number} ya tiene ${arr(s.rallies).length} rallies.\n\nEsto modificará P1–P6 como corrección de datos. Para una sustitución real usa “Cambio / Líbero”.\n\n¿Guardar igualmente?`))return false;
  }

  POS.forEach((pos,i)=>{
    const id=ids[i];
    const rival=String($f(`scout-rival-${pos}`)?.value||'').trim();
    m.baseLineup.ours[pos]=id;
    m.baseLineup.opponent[pos]=rival;
    m.lineupRoles.ours[pos]=role(id);
    m.lineupRoles.opponent[pos]=String($f(`scout-rival-role-${pos}`)?.value||'');
  });
  m.rotationNo=Math.min(6,Math.max(1,Number($f('scout-lineup-rotation')?.value)||1));
  m.opponentRotationNo=Math.min(6,Math.max(1,Number($f('scout-lineup-rival-rotation')?.value)||1));

  m.libero.playerId=libId;
  m.libero.enabled=!!libId;
  m.libero.auto=$f('scout-lineup-libero-auto')?.checked!==false;
  m.libero.centralIds=ids.filter(id=>hasRole(id,'Central'));
  m.libero.activeForId=null;
  m.libero.activePosition='';

  // Live lineup starts from the six rotational players, then auto-libero may replace a central.
  m.lineup.ours=clone(m.baseLineup.ours);
  m.lineup.opponent=clone(m.baseLineup.opponent);
  try{if(typeof vcApplyAutoLibero==='function')vcApplyAutoLibero(m,false)}catch(_){}

  // Initial snapshot if the set has not started.
  if(s&&!arr(s.rallies).length&&!m.workflow.setLineups[String(m.currentSet)]){
    m.workflow.setLineups[String(m.currentSet)]={
      baseLineup:clone(m.baseLineup),lineup:clone(m.lineup),lineupRoles:clone(m.lineupRoles),
      libero:clone(m.libero),rotationNo:m.rotationNo,opponentRotationNo:m.opponentRotationNo,savedAt:now()
    };
  }

  persist(m);
  closeLineupModal();
  const badge=$f('scout-save-badge');
  if(badge)badge.textContent='Alineación guardada · sesión abierta';
  setTimeout(()=>{if(badge&&badge.textContent.startsWith('Alineación guardada'))badge.textContent='Sesión abierta · auto-protección'},2200);
  return true;
};
// Make every old “Guardar alineación” call use the fixed implementation.
window.scoutSaveLineup=window.v851SaveLineup;

/* ------------------------------
   2) ROBUST LINEUP CONTROL
   ------------------------------ */
function audit(m){
  m=ensureStructures(m);
  const issues=[],warnings=[],ok=[];
  const base=POS.map(pos=>({
    pos,
    id:Number(m.baseLineup.ours[pos])||null,
    liveId:Number(m.lineup.ours[pos])||null,
    role:String(m.lineupRoles.ours[pos]||role(m.baseLineup.ours[pos]))
  }));
  const baseIds=base.map(x=>x.id).filter(Boolean),liveIds=base.map(x=>x.liveId).filter(Boolean);
  if(baseIds.length!==6)issues.push(`Seis rotacionales incompletos: ${baseIds.length}/6.`);
  else ok.push('Seis rotacionales completos');
  if(new Set(baseIds).size!==baseIds.length)issues.push('Hay jugadores duplicados en P1–P6.');
  if(liveIds.length!==6)issues.push(`Pista actual incompleta: ${liveIds.length}/6.`);
  if(new Set(liveIds).size!==liveIds.length)issues.push('Hay jugadores duplicados en la pista actual.');

  const libId=Number(m.libero?.playerId)||null;
  if(libId&&baseIds.includes(libId))issues.push('El líbero aparece dentro de los seis rotacionales.');
  const libPos=base.find(x=>x.liveId===libId)?.pos||'';
  if(libId&&['p2','p3','p4'].includes(libPos))issues.push(`El líbero está en primera línea (${libPos.toUpperCase()}).`);
  else if(libId&&libPos)ok.push(`Líbero activo en ${libPos.toUpperCase()}`);
  else if(libId)warnings.push('Líbero configurado, actualmente fuera de pista.');
  else warnings.push('No hay líbero configurado.');

  const setter=base.find(x=>String(x.role).toLowerCase().includes('coloc'));
  if(setter){
    const expected=Number(setter.pos.slice(1));
    if(Number(m.rotationNo)!==expected)warnings.push(`Marcador R${m.rotationNo}; colocador en ${setter.pos.toUpperCase()} (referencia R${expected}).`);
    else ok.push(`R${m.rotationNo} coherente con la posición del colocador`);
  }else warnings.push('No se identifica un colocador en los seis rotacionales.');

  const s=setOf(m),snap=m.workflow?.setLineups?.[String(m.currentSet)];
  if(snap)ok.push(`Foto inicial del Set ${m.currentSet} guardada`);
  else warnings.push(`Falta foto inicial del Set ${m.currentSet}.`);

  const subs=arr(m.events).filter(e=>Number(e.setNumber)===Number(m.currentSet)&&e.team==='ours');
  const realSubs=subs.filter(e=>e.type==='substitution');
  if(realSubs.length)ok.push(`${realSubs.length} cambio(s) registrado(s) en el set`);

  const used=new Set(liveIds);
  const bench=roster().filter(p=>!used.has(Number(p.id)));
  return {issues,warnings,ok,base,subs,realSubs,bench,snap,s};
}
window.v851OpenLineupControl=function(){
  const m=resolveMatch();
  if(!m){alert('No hay un scouting activo. Abre un partido en Modo Partido y vuelve a intentarlo.');return false}
  const modal=$f('v850-lineup-modal'),body=$f('v850-lineup-modal-body');
  if(!modal||!body){alert('No encuentro la ventana de Control de alineación. Recarga la aplicación con Ctrl+F5.');return false}
  const a=audit(m);
  const posMeta=(pos)=>{
    try{if(typeof VC_POS_META!=='undefined')return VC_POS_META[pos]?.zone||''}catch(_){}
    return '';
  };
  body.innerHTML=`
    <div class="v850-audit-head">
      <div><span>Rotación</span><b>R${m.rotationNo||1} · rival R${m.opponentRotationNo||1}</b></div>
      <div><span>Set</span><b>${m.currentSet||1}</b></div>
      <div><span>Cambios</span><b>${a.realSubs.length}</b></div>
      <div><span>Líbero</span><b>${m.libero?.playerId?esc(player(m.libero.playerId)):'No configurado'}</b></div>
    </div>
    <div class="v850-audit-grid">
      <section class="v850-audit-section"><h3>Seis rotacionales / pista actual</h3><div class="v850-six">
        ${a.base.map(x=>{
          const isLib=Number(x.liveId)&&Number(x.liveId)===Number(m.libero?.playerId)&&Number(x.liveId)!==Number(x.id);
          return `<div class="${isLib?'libero':''}"><span>${x.pos.toUpperCase()}${posMeta(x.pos)?' · '+esc(posMeta(x.pos)):''}</span><b>${esc(player(x.liveId||x.id))}</b><small>${isLib?'LIB por '+esc(player(x.id)):esc(x.role||role(x.id))}</small></div>`;
        }).join('')}
      </div></section>
      <section class="v850-audit-section"><h3>Control</h3><div class="v850-audit-list">
        ${a.issues.map(x=>`<div class="v850-audit-item bad">✕ ${esc(x)}</div>`).join('')}
        ${a.warnings.map(x=>`<div class="v850-audit-item warn">⚠ ${esc(x)}</div>`).join('')}
        ${a.ok.map(x=>`<div class="v850-audit-item">✓ ${esc(x)}</div>`).join('')}
      </div></section>
      <section class="v850-audit-section"><h3>Banquillo actual</h3><div class="v850-bench">${a.bench.length?a.bench.map(p=>`<span>${esc(player(p.id))}${role(p.id)?' · '+esc(role(p.id)):''}</span>`).join(''):'<span>Sin jugadores fuera de pista.</span>'}</div></section>
      <section class="v850-audit-section"><h3>Cambios / Líbero · Set ${m.currentSet||1}</h3><div class="v850-sub-history">
        ${a.subs.length?a.subs.slice().reverse().map(e=>`<div><time>${e.scoreUs??0}-${e.scoreOpponent??0} · ${esc(String(e.position||'').toUpperCase())}</time><span>${e.type==='libero_auto'?'Líbero automático':e.type==='libero'?'Líbero':'Cambio'} · ${esc(e.outLabel||'—')} → ${esc(e.inLabel||'—')}</span></div>`).join(''):'<div><span>Sin cambios registrados.</span></div>'}
      </div></section>
    </div>`;
  const status=$f('v851-lineup-control-status');
  if(status)status.textContent=a.issues.length?`${a.issues.length} error(es) detectado(s).`:a.warnings.length?`${a.warnings.length} aviso(s); estructura utilizable.`:'Alineación coherente.';
  modal.classList.remove('hidden');
  document.body.classList.add('v800-lock');
  return true;
};
window.v851CloseLineupControl=function(){
  $f('v850-lineup-modal')?.classList.add('hidden');
  if(!document.fullscreenElement)document.body.classList.remove('v800-lock');
};
window.v851SaveInitialSnapshot=function(){
  const m=ensureStructures(resolveMatch()),s=setOf(m);
  if(!m||!s){alert('No hay un set activo.');return false}
  m.workflow.setLineups[String(m.currentSet)]={
    baseLineup:clone(m.baseLineup),lineup:clone(m.lineup),lineupRoles:clone(m.lineupRoles),
    libero:clone(m.libero),rotationNo:m.rotationNo,opponentRotationNo:m.opponentRotationNo,savedAt:now()
  };
  persist(m);
  window.v851OpenLineupControl();
  return true;
};
// Backward-compatible aliases.
window.v850OpenLineupControl=window.v851OpenLineupControl;
window.v850CloseLineupControl=window.v851CloseLineupControl;
window.v850SaveInitialSnapshot=window.v851SaveInitialSnapshot;

/* ------------------------------
   3) ROBUST VIDEO NOTE
   ------------------------------ */
function mediaStamp(){
  const media=window.VC_MATCH_MODE_MEDIA;
  try{
    if(media?.isReview?.()&&media?.loaded?.()){
      const source=String(media.source?.()||'video');
      return {
        videoTime:Number(media.current?.())||0,
        videoSource:source==='youtube'?`youtube:${media.youtubeId?.()||''}`:`local:${media.localName?.()||''}`,
        videoExact:true,kind:source
      };
    }
  }catch(_){}
  try{
    const d=typeof window.vcRecordingDiagnostics==='function'?window.vcRecordingDiagnostics():null;
    if(d?.active)return {videoTime:Math.max(0,Number(d.elapsedMs||0)/1000),videoSource:`recording:${d.source||'live'}`,videoExact:true,kind:'recording'};
  }catch(_){}
  return {videoTime:null,videoSource:'scout-clock',videoExact:false,kind:'scout'};
}
function fmt(sec){
  if(sec==null||!Number.isFinite(Number(sec)))return 'sin tiempo exacto';
  sec=Math.max(0,Math.floor(Number(sec)));const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=sec%60;
  return h?`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
function scoutMs(m){
  try{if(typeof scoutElapsed==='function')return Number(scoutElapsed(m))||0}catch(_){}
  const start=Date.parse(m?.clockStartedAt||m?.createdAt||'');
  return Number.isFinite(start)?Math.max(0,Date.now()-start):0;
}
window.v851OpenVideoNote=function(){
  const m=ensureStructures(resolveMatch()),s=setOf(m);
  if(!m||!s){alert('No hay un scouting activo. Abre el partido en Modo Partido y vuelve a intentarlo.');return false}
  const modal=$f('v850-note-modal');
  if(!modal){alert('No encuentro la ventana de Nota vídeo. Recarga con Ctrl+F5.');return false}
  const stamp=mediaStamp();
  const subject=$f('v850-note-subject'),text=$f('v850-note-text');
  if(subject)subject.value='';if(text)text.value='';
  const copy=$f('v850-note-time-copy');
  if(copy)copy.textContent=stamp.videoExact?`Se guardará en ${fmt(stamp.videoTime)} del vídeo/REC actual.`:'Se guardará con el reloj del scouting para sincronizarlo después.';
  const status=$f('v850-note-link-status');
  if(status)status.textContent=stamp.videoExact?`Vinculación exacta · ${fmt(stamp.videoTime)}`:'Vinculación por reloj del scouting';
  const ctx=$f('v850-note-context');
  if(ctx)ctx.innerHTML=`Set ${s.number||m.currentSet} · <b>${s.scoreUs||0}-${s.scoreOpponent||0}</b> · R${m.rotationNo||1} vs R${m.opponentRotationNo||1} · ${m.servingTeam==='ours'?'K2 / saque':'K1 / recepción'}`;
  modal.dataset.stamp=JSON.stringify(stamp);
  modal.classList.remove('hidden');document.body.classList.add('v800-lock');
  setTimeout(()=>subject?.focus(),20);
  return true;
};
window.v851CloseVideoNote=function(){
  $f('v850-note-modal')?.classList.add('hidden');
  if(!document.fullscreenElement)document.body.classList.remove('v800-lock');
};
window.v851SaveVideoNote=function(){
  const m=ensureStructures(resolveMatch()),s=setOf(m);
  if(!m||!s){alert('No hay un scouting activo.');return false}
  const subject=String($f('v850-note-subject')?.value||'').trim();
  const note=String($f('v850-note-text')?.value||'').trim();
  if(!subject&&!note){alert('Escribe un título o una nota.');return false}
  let stamp={};try{stamp=JSON.parse($f('v850-note-modal')?.dataset?.stamp||'{}')}catch(_){}
  const id=Date.now();
  m.workflow.events.push({
    id,uid:`evt_${id}`,type:'note',
    subject,note,noteCategory:String($f('v850-note-category')?.value||'Táctica'),
    setNumber:Number(s.number||m.currentSet)||1,
    scoreUs:Number(s.scoreUs)||0,scoreOpponent:Number(s.scoreOpponent)||0,
    rotationNo:Number(m.rotationNo)||1,opponentRotationNo:Number(m.opponentRotationNo)||1,
    createdAt:now(),scoutMs:scoutMs(m),
    videoTime:stamp.videoTime==null?null:Number(stamp.videoTime),
    videoSource:String(stamp.videoSource||''),
    videoExact:!!stamp.videoExact,
    contextLabel:''
  });
  persist(m);
  window.v851CloseVideoNote();
  return true;
};
window.v850OpenVideoNote=window.v851OpenVideoNote;
window.v850CloseVideoNote=window.v851CloseVideoNote;
window.v850SaveVideoNote=window.v851SaveVideoNote;

window.v851Diagnostics=()=>({
  version:VERSION,
  match:resolveMatch()?.id||null,
  saveLineup:typeof window.v851SaveLineup,
  lineupControl:typeof window.v851OpenLineupControl,
  videoNote:typeof window.v851OpenVideoNote,
  lineupModal:!!$f('scout-lineup-modal'),
  controlModal:!!$f('v850-lineup-modal'),
  noteModal:!!$f('v850-note-modal')
});
})();}
root.VC_SCOUT_WORKSPACE_INSTALL_2095=installScoutWorkspace;
})(window);
