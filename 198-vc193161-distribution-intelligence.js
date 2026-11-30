/* V20.7.18 · Preserved professional-view sources, independent deferred IIFEs. */
/* VC20718_SOURCE_BEGIN:194-vc193131-scout-video-score-model.js */
/* Volley Coach 19.3.13.1 · Pure, read-only model for compact scouting video scoreboard.
 * It never guesses a historical score. No match, storage, network, or video mutations.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC_SCOUT_SCORE_MODEL_193131=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='19.3.13.1';
 const str=x=>String(x??'').trim();
 const number=v=>(v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null);
 const validScore=v=>{const n=number(v);return n!=null&&Number.isInteger(n)&&n>=0?n:null;};
 const validRotation=v=>{const n=number(v);return n!=null&&Number.isInteger(n)&&n>=1&&n<=6?n:null;};
 const shortName=(value,fallback)=>{
  const clean=str(value).replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
  if(!clean)return fallback;
  const words=clean.split(' ').filter(Boolean);
  return (words.length>=2?words[0].slice(0,1)+words[1].slice(0,1):words[0].slice(0,3)).toLocaleUpperCase('es-ES');
 };
 const setsWon=match=>{
  let ours=0,opponent=0;
  for(const set of Array.isArray(match?.sets)?match.sets:[]){
   if(!set?.finished)continue;
   if(set.winner==='ours')ours++;
   else if(set.winner==='opponent')opponent++;
  }
  return {ours,opponent};
 };
 const modeOf=media=>media?.videoMode==='delay'?'delay':media?.source==='youtube'?'youtube':media?.source==='local'?'local':'live';
 const formatTime=seconds=>{
  const sec=Math.max(0,Math.floor(Number(seconds)||0)),h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=sec%60;
  return h?`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
 };
 function sourceMatches(match,media){
  if(!match?.video)return false;
  const kind=modeOf(media),v=match.video;
  if(kind==='local'){
   const file=media?.localFile;
   if(!file||!str(v.source)||str(v.source)!==str(file.name))return false;
   if(number(v.fileSize)!=null && number(v.fileSize)!==Number(file.size))return false;
   return true;
  }
  if(kind==='youtube')return !!str(media?.youtubeId)&&str(v.youtubeId)===str(media.youtubeId);
  return false;
 }
 function live(match,currentSet,ourName){
  if(!match||!currentSet)return null;
  const ours=validScore(currentSet.scoreUs),opponent=validScore(currentSet.scoreOpponent);
  if(ours==null||opponent==null)return null;
  const set=number(match.currentSet)||number(currentSet.number)||1;
  const serving=match.servingTeam==='ours'||match.servingTeam==='opponent'?match.servingTeam:null;
  return {kind:'live',source:'DIRECTO',set,ours,opponent,serving,
   ownRotation:validRotation(match.rotationNo),rivalRotation:validRotation(match.opponentRotationNo),
   rally:(Array.isArray(currentSet.rallies)?currentSet.rallies.length:0)+1,
   sets:setsWon(match),ourName:shortName(ourName,'VC'),rivalName:shortName(match.opponent,'RIV')};
 }
 function history(match,media,api,seconds,ourName){
  if(!match||!api?.buildTimeline||!api?.atVideoTime||!sourceMatches(match,media))return null;
  if(number(match.video?.syncOffset)==null||number(seconds)==null)return null;
  // Only the same explicitly matched source + syncOffset may produce historical scores.
  const events=api.buildTimeline(match,null,null);
  const snapshot=api.atVideoTime(Number(seconds),events);
  if(!snapshot?.scores?.complete)return null;
  return {kind:'history',source:modeOf(media)==='local'?'ARCHIVO':'YOUTUBE',
   set:snapshot.set,ours:snapshot.scores.ours,opponent:snapshot.scores.opponent,
   serving:snapshot.serving,ownRotation:validRotation(snapshot.ownRotation),rivalRotation:validRotation(snapshot.rivalRotation),
   rally:snapshot.rally,sets:null,ourName:shortName(ourName,'VC'),rivalName:shortName(match.opponent,'RIV'),
   stage:snapshot.stage};
 }
 function presentation({match,currentSet,media,api,seconds,ourName}={}){
  if(!match)return {kind:'empty',reason:'Sin partido activo'};
  const mode=modeOf(media);
  if(mode==='live')return live(match,currentSet,ourName)||{kind:'unavailable',source:'DIRECTO',reason:'Marcador no registrado'};
  if(mode==='delay')return {kind:'unavailable',source:'DELAY',reason:'Marcador histórico no sincronizado'};
  const snapshot=history(match,media,api,seconds,ourName);
  return snapshot||{kind:'unavailable',source:mode==='local'?'ARCHIVO':'YOUTUBE',reason:'Sin marcador histórico verificado'};
 }
 return Object.freeze({VERSION,validScore,validRotation,shortName,setsWon,modeOf,sourceMatches,live,history,presentation,formatTime});
});

/* VC20718_SOURCE_END:194-vc193131-scout-video-score-model.js */

/* VC20718_SOURCE_BEGIN:195-vc19314-integrated-video-workspace.js */
/* Volley Coach V19.3.14 · Integrated Video & Scouting Workspace.
 * One physical Video Review player: its DOM is docked in Analysis and restored
 * when the user leaves. No clone, second media engine, match mutation or storage.
 */
(function(root,factory){
 'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC_INTEGRATED_VIDEO_19314=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='19.3.16';
 const arr=x=>Array.isArray(x)?x:[];
 const text=x=>String(x??'').trim();
 const esc=x=>text(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pct=(a,b)=>b?`${(100*a/b).toFixed(1).replace('.',',')} %`:'—';
 const number=x=>Number.isFinite(Number(x))?Number(x):0;
 const API={};
 function model(ctx,projection){
  const rallies=arr(projection?.base?.rallies),contacts=arr(projection?.base?.contacts).filter(c=>!ctx?.team||c.team===ctx.team);
  const attacks=contacts.filter(c=>c.skill==='A'),rated=attacks.filter(c=>c.evaluation),points=rated.filter(c=>c.evaluation==='#').length,
   errors=rated.filter(c=>c.evaluation==='='||c.evaluation==='/').length;
  const closed=rallies.filter(r=>r.closed),team=ctx?.team||'ours',receive=closed.filter(r=>r.serving&&r.serving!==team),serve=closed.filter(r=>r.serving===team);
  const k1=receive.filter(r=>r.winner===team).length,k2=serve.filter(r=>r.winner===team).length;
  return {rallies,contacts,attacks:attacks.length,points,errors,eff: rated.length?Math.round(1000*(points-errors)/rated.length)/10:null,
   k1:{made:k1,total:receive.length,rate:pct(k1,receive.length)},k2:{made:k2,total:serve.length,rate:pct(k2,serve.length)},
   marked:contacts.filter(c=>c.video).length};
 }
 function render(ctx,projection){
  const m=model(ctx,projection),rallies=m.rallies.slice(-150).reverse();
  const rows=m.contacts.slice(-250).reverse().map(c=>`<div class="vc19315-contact-wrap"><button type="button" class="vc19314-code-row" data-vc19314-contact="${esc(c.key)}" data-vc19314-text="${esc([c.code,c.player,c.skill,c.evaluation,c.set,c.rallyIndex].join(' ').toLocaleLowerCase('es-ES'))}" title="Localizar contacto y rally"><span>S${esc(c.set)} · ${esc(c.rallyIndex)}</span><strong>${esc(c.code||c.skill||'—')}</strong><span>${esc(c.player||'—')}</span><b>${esc(c.evaluation||'—')}</b><i class="${c.video?'has-time':''}">${c.video?'●':'○'}</i></button><button type="button" class="vc19315-edit-trigger" data-vc19315-edit-contact="${esc(c.key)}" title="Corregir contacto sin cambiar marcador">Editar</button></div>`).join('');
  const rallyRows=rallies.map(r=>`<button type="button" class="vc19310-rally vc19314-rally" data-vc19310-rally="${esc(r.key)}"><b>S${esc(r.set)} · #${esc(r.index)}</b><span>${esc(r.scoreBefore?.us??'—')}–${esc(r.scoreBefore?.opponent??'—')} → ${esc(r.scoreAfter?.us??'—')}–${esc(r.scoreAfter?.opponent??'—')}</span><small>${r.winner==='ours'?'Punto propio':r.winner==='opponent'?'Punto rival':'Abierto'} · ${r.contacts.length} contactos</small></button>`).join('');
  return `<section class="vc19314-workspace" aria-label="Vídeo y scouting integrados">
    <header class="vc19314-heading"><div><small>VIDEO ANALYSIS · INTEGRATED WORKSPACE V${VERSION}</small><h3>Vídeo + scouting + estadísticas</h3><p>Un único reproductor, las acciones codificadas y el análisis del partido en el mismo lugar.</p></div>
      <div class="vc19314-header-actions"><button type="button" data-vc19315-open="rally">Editar rally seleccionado</button><button type="button" data-vc19314-action="recording">Abrir grabación</button><button type="button" data-vc19314-action="file">Abrir archivo</button><button type="button" data-vc19314-action="live">LIVE</button><button type="button" data-vc19314-action="delay">DELAY</button><button type="button" data-vc19314-action="source">Video Review completo</button><button type="button" data-vc19312-toggle aria-pressed="true">Marcador · ON</button></div></header>
    <div class="vc19314-kpis"><div><span>Side-out · K1</span><strong>${m.k1.rate}</strong><small>${m.k1.made}/${m.k1.total} rallies</small></div><div><span>Break · K2</span><strong>${m.k2.rate}</strong><small>${m.k2.made}/${m.k2.total} rallies</small></div><div><span>Eficiencia ataque</span><strong>${m.eff==null?'—':m.eff.toLocaleString('es-ES',{maximumFractionDigits:1})+' %'}</strong><small>${m.attacks} ataques · ${m.points} #</small></div><div><span>Referencias de vídeo</span><strong>${m.marked}</strong><small>${m.contacts.length} contactos del filtro</small></div></div>
    <div class="vc19314-layout"><div class="vc19314-left"><section class="vc19314-player"><div class="vc19314-panelhead"><strong>REPRODUCTOR PROFESIONAL</strong><span id="vc19314-player-state">Preparando reproductor…</span></div><div id="vc19314-player-host" class="vc19314-player-host"><div class="vc19314-empty">El reproductor original de Video Review aparecerá aquí.</div></div><div id="vc19314-transport-host" class="vc19314-transport-host"></div><div class="vc19314-actions"><button type="button" data-vc19314-action="skip-back">−8 s</button><button type="button" data-vc19314-action="play">▶ / Pausa</button><button type="button" data-vc19314-action="skip-next">+5 s</button><button type="button" data-vc19314-action="fullscreen">Pantalla completa</button><button type="button" data-vc19314-action="selected">Reproducir rally</button></div><p class="vc19314-status" id="vc19314-status" role="status">Selecciona un rally o contacto. El marcador histórico solo aparece con un tiempo verificado.</p></section>
    <section class="vc19314-data"><div class="vc19314-panelhead"><strong>CÓDIGOS DEL SCOUTING</strong><span>${m.contacts.length} contactos · ${m.marked} con vídeo</span></div><label class="vc19314-code-search">Filtrar códigos<input type="search" data-vc19314-search placeholder="Código, jugador, fundamento…" autocomplete="off"></label><div class="vc19314-code-head"><span>Rally</span><span>Código</span><span>Jugador</span><span>Val.</span><span>Vídeo</span></div><div class="vc19314-code-list">${rows||'<p class="vc19314-no-data">No hay contactos en este filtro.</p>'}</div></section></div>
    <aside class="vc19314-right"><section class="vc19314-rallies"><div class="vc19314-panelhead"><strong>RALLIES</strong><span>${m.rallies.length} en el filtro</span></div><div class="vc19314-rally-list">${rallyRows||'<p class="vc19314-no-data">No hay rallies registrados.</p>'}</div></section><section class="vc19314-selection"><div class="vc19314-panelhead"><strong>JUGADA SELECCIONADA</strong></div><p data-vc19310-detail>Selecciona una jugada</p><div id="vc19314-selection-score" class="vc19314-selection-score">—</div><p id="vc19314-selection-note">Los tiempos del vídeo y el scouting deben coincidir.</p><div id="vc19316-chain-panel" aria-live="polite"></div></section><section id="vc19316-audit-panel" class="vc19316-audit" aria-label="Auditoría local del partido"></section></aside></div>
  </section>`;
 }
 const docks=new WeakMap();
 function park(win){
  const state=docks.get(win);if(!state)return false;
  for(const item of state.items.slice().reverse()){
   try{if(item.node&&item.placeholder?.parentNode){item.placeholder.replaceWith(item.node);}}catch(_){}
  }
  state.items=[];state.docked=false;
  return true;
 }
 function move(state,node,host){
  if(!node||!host||node===host||host.contains(node))return false;
  const placeholder=node.ownerDocument.createComment('vc19314-original-location');
  node.parentNode?.replaceChild(placeholder,node);
  host.appendChild(node);
  state.items.push({node,placeholder});return true;
 }
 function alignMatch(win,match){
  if(match?.id==null)return false;
  const select=win.document.getElementById('v780-match');
  if(!select)return false;
  if(![...select.options].some(o=>String(o.value)===String(match.id)))return false;
  if(String(select.value)!==String(match.id)){select.value=String(match.id);win.v780MatchChanged?.();}
  return true;
 }
 function attach(win,root,match){
  const doc=win?.document,frame=doc?.getElementById('v780-video-frame');
  if(!doc||!frame||!root)return false;
  const existing=docks.get(win)||{items:[],docked:false,matchId:null};
  // Never duplicate or replace the actual player when Analysis rerenders.
  if(existing.docked)park(win);
  if(!existing.initialized||String(existing.matchId??'')!==String(match?.id??'')){win.v780Open?.();existing.initialized=true;}
  const aligned=alignMatch(win,match);
  const host=root.querySelector('#vc19314-player-host'),transport=root.querySelector('#vc19314-transport-host');
  if(!host||!transport)return false;
  if(!move(existing,frame,host))return false;
  host.querySelector('.vc19314-empty')?.remove();
  move(existing,doc.getElementById('vc-review-pro-bar'),transport);
  existing.docked=true;existing.matchId=match?.id??null;docks.set(win,existing);
  const status=root.querySelector('#vc19314-player-state');
  if(status)status.textContent=aligned?'Video Review conectado · mismo partido':'Selecciona el partido también en Video Review';
  win.VC_VIDEO_SCORE_19312_STATE?.refresh?.();
  return true;
 }
 function findMatchRally(match,rally){return arr(match?.sets).find(s=>Number(s.number)===Number(rally?.set))?.rallies?.[rally?.provenance?.rallyIndex??rally?.index-1]||null;}
 function select(win,match,rally,{play=false}={}){
  if(!rally)return {ok:false,reason:'Sin rally seleccionado'};
  if(!alignMatch(win,match))return {ok:false,reason:'El scouting seleccionado no está disponible en Video Review'};
  if(rally.nativeId==null)return {ok:false,reason:'El rally no tiene un identificador de origen estable'};
  const key=`r:${rally.set}:${rally.nativeId}`;
  win.v780Select?.(key);
  const canPlay=!!win.VC_VIDEO_REVIEW_API?.loaded?.();
  if(play&&canPlay)win.v780PlayKey?.(key);
  const raw=findMatchRally(match,rally),before=win.VC_VIDEO_SCORE_19312?.snapshot?.(raw,rally.set,rally.index,'before');
  return {ok:true,key,played:play&&canPlay,hasSource:canPlay,before:before?.scores?.complete?before:null};
 }
 function selectContact(win,match,contact,{play=true}={}){
  if(!contact)return {ok:false,reason:'Contacto no encontrado'};
  if(!alignMatch(win,match))return {ok:false,reason:'El vídeo no corresponde al scouting seleccionado'};
  const rally=arr(match?.sets).find(s=>Number(s.number)===Number(contact.set))?.rallies?.[contact.source?.rallyIndex];
  if(!rally?.id||contact.nativeId==null)return {ok:false,reason:'El contacto no tiene referencia original estable'};
  const key=`a:${contact.set}:${rally.id}:${contact.nativeId}`;
  win.v780Select?.(key);
  const loaded=!!win.VC_VIDEO_REVIEW_API?.loaded?.();
  if(loaded&&play)win.v780PlayKey?.(key);
  return {ok:true,key,played:loaded&&play,hasSource:loaded,rallyKey:contact.rallyKey};
 }
 function selectionFeedback(root,rally,result){
  if(!root)return;
  const detail=root.querySelector('#vc19314-status'),score=root.querySelector('#vc19314-selection-score'),note=root.querySelector('#vc19314-selection-note');
  if(detail)detail.textContent=result.ok?(result.played?'Reproduciendo la jugada vinculada.':result.hasSource?'Jugada seleccionada.':'Jugada seleccionada. Carga o vincula su vídeo para reproducirla.'):(result.reason||'No se pudo localizar la jugada');
  if(score){const s=result.before;score.textContent=s?`SET ${s.set} · ${s.scores.ours}–${s.scores.opponent} · R${s.ownRotation??'—'}/R${s.rivalRotation??'—'}`:'Marcador de este rally no registrado';}
  if(note)note.textContent=result.played?'Video Review gestiona la reproducción y la sincronización del marcador.':'Nunca se muestra como histórico el marcador actual sin referencias de tiempo fiables.';
  const smart=typeof window!=='undefined'?window.VC_SMART_SCOUTING_19316:null;smart?.updateSelection?.(root,rally);
 }
 function filterCodes(root,value){const needle=text(value).toLocaleLowerCase('es-ES');let count=0;
  root.querySelectorAll('.vc19314-code-row').forEach(row=>{const visible=!needle||text(row.dataset.vc19314Text).includes(needle);const wrap=row.closest('.vc19315-contact-wrap')||row;wrap.hidden=!visible;if(visible)count++;});return count;
 }
 function handleClick(win,button,{ctx,projection,node,state,selectRally}={}){
  const action=button?.dataset?.vc19314Action,contactKey=button?.dataset?.vc19314Contact;
  if(action===undefined&&contactKey===undefined)return {handled:false};
  if(contactKey!==undefined){
   const c=arr(projection?.base?.contacts).find(x=>x.key===contactKey);
   if(c?.rallyKey)selectRally?.(c.rallyKey,{play:false});
   const result=selectContact(win,ctx?.match,c);
   node.querySelectorAll('.vc19314-code-row.is-selected').forEach(b=>b.classList.remove('is-selected'));button.classList.add('is-selected');
   selectionFeedback(node,arr(projection?.base?.rallies).find(x=>x.key===c?.rallyKey),result);
   return {handled:true};
  }
  switch(action){
   case 'recording':win.v780OpenRecordingPicker?.();break;
   case 'file':win.document.getElementById('v780-file')?.click();break;
   case 'live':win.v117ReviewSetSource?.('live');break;
   case 'delay':win.v117ReviewSetSource?.('delay');break;
   case 'source':park(win);win.v11Navigate?.('video');win.v780Open?.();win.VC_VIDEO_WORKSPACE?.openAnalysis?.();break;
   case 'skip-back':win.v780Jump?.(-8);break;
   case 'skip-next':win.v780Jump?.(5);break;
   case 'play':win.v780TogglePlay?.();break;
   case 'fullscreen':win.v780Fullscreen?.();break;
   case 'selected':{
    const r=arr(projection?.base?.rallies).find(x=>x.key===state?.selected),result=select(win,ctx?.match,r,{play:true});selectionFeedback(node,r,result);break;
   }
   default:return {handled:false};
  }return {handled:true};
 }
 return Object.freeze({VERSION,model,render,attach,park,alignMatch,select,selectContact,selectionFeedback,filterCodes,handleClick});
});

/* VC20718_SOURCE_END:195-vc19314-integrated-video-workspace.js */

/* VC20718_SOURCE_BEGIN:196-vc19315-scouting-editor-pro.js */
/* Volley Coach V19.3.15 · Scouting Editor Pro
 * Edits the ORIGINAL scouting actions; no parallel store, scoring, or sync engine.
 * The review-player time mark is source-specific and never rewrites scoutMs.
 */
(function(root,factory){
 'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root){root.VC_SCOUTING_EDITOR_19315=api;if(root.document)api.install(root);}
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='20.2.4',SKILLS={S:'Saque',R:'Recepción',E:'Colocación',A:'Ataque',B:'Bloqueo',D:'Defensa',F:'Freeball',C:'Control'};
 const EVALS=['#','+','!','-','/','='];
 const arr=x=>Array.isArray(x)?x:[];
 const str=x=>String(x??'').trim();
 const esc=x=>str(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const copy=x=>JSON.parse(JSON.stringify(x));
 const same=(a,b)=>String(a)===String(b);
 // The full source contact is used as the optimistic-concurrency fingerprint. This
 // includes fields introduced by other historical scouting modules, not just the
 // handful of advanced fields known to the editor when it was first written.
 const signature=actions=>JSON.stringify(arr(actions));
 function locate(match,ref){
  if(!match||!ref||!same(match.id,ref.matchId))return {error:'Partido distinto del seleccionado.'};
  const si=Number(ref.setIndex),ri=Number(ref.rallyIndex);
  if(!Number.isInteger(si)||si<0||!Number.isInteger(ri)||ri<0)return {error:'Referencia del rally incompleta.'};
  const set=arr(match.sets)[si],rally=arr(set?.rallies)[ri];
  if(!set||!rally||!same(set.number,ref.set)||!same(rally.id,ref.rallyId))return {error:'El rally se ha movido o sustituido. Vuelve a seleccionarlo.'};
  return {set,rally};
 }
 function reference(match,projectionRally){
  if(!match||!projectionRally||projectionRally.nativeId==null)return null;
  const p=projectionRally.provenance;
  const set=arr(match.sets)[p?.setIndex],rally=arr(set?.rallies)[p?.rallyIndex];
  if(!rally||!same(rally.id,projectionRally.nativeId)||!same(set?.number,projectionRally.set))return null;
  return {matchId:String(match.id),setIndex:p.setIndex,rallyIndex:p.rallyIndex,set:projectionRally.set,rallyId:String(rally.id)};
 }
 function parseCode(win,raw,old,match){
  const code=str(raw).toUpperCase().replace(/\s+/g,'');
  if(!code)return {error:'No puede guardarse una acción con código vacío.'};
  const parser=win?.VC_SCOUT_CORE?.parse||win?.v680ParseCode;
  if(typeof parser!=='function')return {error:'El parser de scouting no está disponible.'};
  try{const value=parser(code,match,old||null);if(value?.error||!value?.action)return {error:value?.error||'Código no reconocido.'};return {action:value.action};}
  catch(e){return {error:'Código inválido: '+String(e?.message||e)};}
 }
 // V20.2.4 extends the EXISTING protected rally editor. Encoded fields use
 // scoutBuildCode; receptionFormation, receptionPosition and setterPosition are
 // structured scouting metadata (not native .dvw tokens or inferred values).
 const advancedFields={
  S:['serveType','specialCode','customCode'],
  R:['skillSubtype','receivedServeType','receptionFormation','receptionPosition','specialCode','customCode'],
  E:['setTarget','setTempo','setterCall','dvSetType','skillSubtype','setterPosition','specialCode','customCode'],
  A:['attackCombo','attackTempo','attackDirection','attackCode','blockers','dvSetType','skillSubtype','specialCode','customCode'],
  B:['blockers','blockTargetNumber','skillSubtype','specialCode','customCode'],
  D:['skillSubtype','specialCode','customCode'],
  F:['specialCode','customCode'], C:['specialCode','customCode']
 };
 const allowed={
  setTarget:['','Z4','Z2','Z1','Z6','1T','31','BACK','PIPE','2T','OTR'],
  attackCombo:['','Z4','Z2','Z1','Z6','1T','31','BACK','PIPE','2T','OTR'],
  setTempo:['','Q','U','T','M','H','O'],attackTempo:['','Q','U','T','M','H','O'],
  attackDirection:['','LIN','DC','DL'],blockers:['','0','1','2','3'],
  dvSetType:['','F','C','B','P','S'],serveType:['','F','JF','JP','U'],
  receivedServeType:['','F','JF','JP','U'],
  receptionFormation:['','2','3','4'],receptionPosition:['','L','C','R'],
  setterPosition:['','1','2','3','4','5','6']
 };
 const subtypes={
  R:['','L','R','LOW','OH','MID'],
  E:['','1H','2H','BUMP','UND','OTH'],
  A:['','HSP','SSP','TIP'],
  B:['','AST','ATT','SOFT'],
  D:['','COV','AB','EMG','TIP','SOFT']
 };
 const captions={setTarget:'Destino colocación',setTempo:'Tempo colocación',setterCall:'Llamada del colocador',dvSetType:'Tipo de colocación/ataque',attackCombo:'Combinación de ataque',attackTempo:'Tempo de ataque',attackDirection:'Dirección del ataque',attackCode:'Código de ataque',blockers:'Nº de bloqueadores',blockTargetNumber:'Dorsal atacante bloqueado',skillSubtype:'Tipo de contacto',serveType:'Tipo de saque',receivedServeType:'Saque recibido',receptionFormation:'Receptores en formación',receptionPosition:'Posición receptor en formación',setterPosition:'Posición del colocador (1–6)',specialCode:'Código especial',customCode:'Código personalizado'};
 function fieldOptions(skill,key){return key==='skillSubtype'?(subtypes[skill]||['']):allowed[key]||null;}
 function applyAdvanced(win,action,patch){
  if(!patch||!Object.keys(patch).length)return {action};
  const permitted=advancedFields[action.skill]||[];
  const next={...action};
  for(const [key,raw] of Object.entries(patch)){
   if(!permitted.includes(key))return {error:'El campo '+key+' no corresponde al fundamento '+action.skill+'.'};
   const value=str(raw).toUpperCase(),choices=fieldOptions(action.skill,key);
   if(choices){if(!choices.includes(value))return {error:'Valor no válido para '+key+'.'};}
   else if(key==='blockTargetNumber'&&!/^\d{0,3}$/.test(value))return {error:'El dorsal de bloqueo admite 0 a 3 cifras.'};
   else if(key==='specialCode'&&!/^[A-Z0-9]{0,10}$/.test(value))return {error:'El código especial admite hasta 10 caracteres.'};
   else if(key==='customCode'&&!/^[A-Z0-9]{0,5}$/.test(value))return {error:'El código personalizado admite hasta 5 caracteres.'};
   else if(!choices&&key!=='blockTargetNumber'&&key!=='specialCode'&&key!=='customCode'&&!/^[A-Z0-9]{0,6}$/.test(value))return {error:'El campo '+key+' admite hasta 6 caracteres alfanuméricos.'};
   next[key]=value;
  }
  try{const build=win?.scoutBuildCode||win?.VC_SCOUT_CORE?.build;if(typeof build!=='function')return {error:'No está disponible el generador oficial de códigos.'};next.code=build(next);}
  catch(e){return {error:String(e?.message||e)}}
  return {action:next};
 }
 function validateDraft(win,match,original,draft){
  if(!Array.isArray(draft)||draft.length>300)return {error:'Número de acciones no permitido (máximo 300).'};
  const ids=new Set(),out=[];
  for(const [i,item] of draft.entries()){
   const old=item.originIndex==null?null:arr(original)[item.originIndex];
   if(item.originIndex!=null&&(!old||!same(item.originId,old.id)))return {error:'La identidad de la acción '+(i+1)+' ha cambiado.'};
   const changed=!old||str(item.code).toUpperCase()!==str(old.code).toUpperCase()||Object.keys(item.advanced||{}).length>0;
   let next;
   if(changed){const parsed=parseCode(win,item.code,old,match);if(parsed.error)return {error:'Acción '+(i+1)+': '+parsed.error};next={...(old||{}),...parsed.action};}
   else next={...old};
   const adv=applyAdvanced(win,next,item.advanced);if(adv.error)return {error:'Acción '+(i+1)+': '+adv.error};next=adv.action;
   // Never give a new action a fabricated scout clock or video reference.
   if(!old){next.id=item.newId;next.createdAt=item.createdAt;next.scoutMs=null;next.videoTime=null;next.videoTimestamp=null;next.videoAction=null;next.videoExactTime=null;next.videoExactSourceKey=null;}
   else{
    next.id=old.id;next.createdAt=old.createdAt;
    // Parser must not remap old video evidence or its original timestamp.
    for(const key of ['scoutMs','videoTime','videoTimestamp','videoAction','videoStart','videoEnd','videoSource','liveVideoTime','liveVideoSessionId','liveVideoLinkedAt','videoExactTime','videoExactSourceKey','videoExact','clipId','uid']){
     if(Object.prototype.hasOwnProperty.call(old,key))next[key]=old[key];else delete next[key];
    }
   }
   if(item.videoMark){next.videoExactTime=item.videoMark.time;next.videoExactSourceKey=item.videoMark.sourceKey;next.videoTimestamp=item.videoMark.time;next.videoExact=true;}
   if(ids.has(String(next.id)))return {error:'Identificadores de acción repetidos.'};ids.add(String(next.id));
   next.seq=i+1;out.push(next);
  }
  return {actions:out};
 }
 function draftFrom(actions){return arr(actions).map((a,i)=>({originIndex:i,originId:a.id,code:str(a.code),advanced:{},videoMark:null}));}
 function scoreGuard(before,after){
  for(const k of ['scoreBefore','scoreAfter','winner','servingBefore','rotationBefore','opponentRotationBefore','scoutStartMs','scoutEndMs','liveVideoSessionId','liveVideoStart','liveVideoEnd']){
   if(JSON.stringify(before[k])!==JSON.stringify(after[k]))return false;
  }return true;
 }
 function newActionId(draft,stamp){const used=new Set(arr(draft).map(d=>String(d.originId??d.newId)));let id=stamp;while(used.has(String(id)))id++;return id;}
 function stats(model,team){const contacts=arr(model?.contacts).filter(c=>!team||c.team===team);const attacks=contacts.filter(c=>c.skill==='A');const rated=attacks.filter(c=>c.evaluation);const k=rated.filter(c=>c.evaluation==='#').length,e=rated.filter(c=>['=','/'].includes(c.evaluation)).length;
  const closed=arr(model?.rallies).filter(r=>r.closed),k1=closed.filter(r=>r.serving&&r.serving!==team),k2=closed.filter(r=>r.serving===team);
  return {actions:contacts.length,attacks:attacks.length,kills:k,attackErrors:e,efficiency:rated.length?Math.round(1000*(k-e)/rated.length)/10:null,
   k1:{won:k1.filter(r=>r.winner===team).length,total:k1.length},k2:{won:k2.filter(r=>r.winner===team).length,total:k2.length}};
 }
 function calculate(win,match,team){return stats(win?.VC_DATA_ENGINE_1938?.normalize?.(match),team||'ours');}
 function exactMark(win,match){
  const review=win?.VC_VIDEO_REVIEW_API,diag=win?.v780Diagnostics?.();
  if(!review?.loaded?.()||!diag||!same(diag.match,match?.id)||!same(diag.fileMatchId,match?.id))return {error:'Carga en Video Review una grabación del mismo partido.'};
  const sourceKey=str(match?.video?.sourceKey),position=review.currentTime?.();
  if(!sourceKey||!Number.isFinite(position)||position<0)return {error:'No hay una fuente de vídeo identificada o tiempo válido.'};
  return {time:Math.round(position*1000)/1000,sourceKey};
 }
 function videoTime(action,match,legacy){
  const t=action?.videoExactTime,k=str(action?.videoExactSourceKey);
  return t!=null&&Number.isFinite(Number(t))&&Number(t)>=0&&k&&k===str(match?.video?.sourceKey)?Number(t):legacy;
 }
 let work=null,busy=false,winRef=null;
 const active=win=>win?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null;
 function getCurrent(){const m=active(winRef);if(!work||!m||!same(m.id,work.ref.matchId))return {error:'El partido activo ha cambiado. No se guardará.'};if(str(m.status)==='finished')return {error:'Reabre el scouting finalizado desde Gestión antes de editar.'};const found=locate(m,work.ref);if(found.error)return found;
  if(signature(found.rally.actions)!==work.initialSignature)return {error:'El rally cambió desde que se abrió el editor. Ciérralo y vuelve a abrirlo para evitar sobrescribir cambios.'};
  if(str(m.updatedAt||'')!==str(work.revision||''))return {error:'El partido ha cambiado mientras editabas. Reabre el rally y comprueba los datos antes de guardar.'};
  if(!scoreGuard(work.protectedRally,found.rally))return {error:'El marcador o el reloj del rally cambió. Reabre para no sobrescribirlo.'};return {...found,match:m};
 }
 function getModal(){return winRef?.document?.getElementById('vc19315-modal')}
 function note(value,error=false){const n=getModal()?.querySelector('[data-vc19315-note]');if(n){n.textContent=value;n.classList.toggle('is-error',error)}}
 function renderRows(){const modal=getModal();if(!modal||!work)return;const list=modal.querySelector('[data-vc19315-actions]');if(!list)return;
  list.innerHTML=work.draft.map((a,i)=>`<div class="vc19315-action${i===work.selected?' selected':''}" data-vc19315-index="${i}"><span class="vc19315-idx">${i+1}</span><input aria-label="Código de acción ${i+1}" data-vc19315-code="${i}" spellcheck="false" maxlength="100" value="${esc(a.code)}"><button type="button" data-vc19315-cmd="pick" data-index="${i}">Avanzado</button><button type="button" data-vc19315-cmd="up" data-index="${i}" title="Subir acción" ${i===0?'disabled':''}>↑</button><button type="button" data-vc19315-cmd="down" data-index="${i}" title="Bajar acción" ${i===work.draft.length-1?'disabled':''}>↓</button><button type="button" data-vc19315-cmd="delete" data-index="${i}" title="Quitar acción">×</button>${a.videoMark?'<small>Vídeo '+a.videoMark.time.toFixed(2)+' s</small>':''}</div>`).join('')||'<p>Este rally no tiene acciones. Añade un código si necesitas reconstruirlo.</p>';
  renderAdvanced();
 }
 const TABS={principal:'Principal',zonas:'Zonas',tactica:'Táctica',video:'Vídeo'};
 function renderAdvanced(){const panel=getModal()?.querySelector('[data-vc19315-advanced]');if(!panel||!work)return;
  const item=work.draft[work.selected];if(!item){panel.innerHTML='<span>Selecciona un contacto para editar los detalles técnicos.</span>';return;}
  const parsed=parseCode(winRef,item.code,arr(work.original)[item.originIndex]||null,active(winRef));
  if(parsed.error){panel.textContent='Corrige el código para activar los campos técnicos: '+parsed.error;return;}
  const action=parsed.action,skill=action.skill,fields=advancedFields[skill]||[];
  const tab=Object.hasOwn(TABS,work.activeTab)?work.activeTab:'principal';
  const nav=`<div class="vc2024-editor-nav" role="tablist" aria-label="Apartados del editor">${Object.entries(TABS).map(([key,label])=>`<button type="button" role="tab" data-vc19315-tab="${key}" aria-selected="${key===tab}" class="${key===tab?'is-active':''}">${label}</button>`).join('')}</div>`;
  const title=`<div class="vc19315-advanced-title"><strong>Contacto ${work.selected+1} · ${esc(SKILLS[skill]||skill)}</strong><span class="vc2024-draft-tag">BORRADOR · Sin guardar</span></div>`;
  let content='';
  if(tab==='principal'){
   content=`<p>Código editado: <code>${esc(item.code)}</code>. Cambia aquí la valoración y utiliza la lista de arriba para editar la secuencia.</p><div class="vc2024-grades" role="group" aria-label="Valoración rápida">${EVALS.map((g,i)=>`<button type="button" data-vc19316-grade="${esc(g)}" class="${g===action.evaluation?'is-current':''}" title="Alt + ${i+1}">${esc(g)}</button>`).join('')}</div><p>Las acciones solo se guardan al confirmar. El ganador del rally, la rotación y el marcador están protegidos.</p>`;
  } else if(tab==='zonas'){
   content=winRef?.VC_SMART_SCOUTING_19316?.editorPanel?.(work,action)||'<p>La pista del editor no está disponible. Puedes corregir las zonas en el código.</p>';
  } else if(tab==='tactica'){
   content=`<p>Campos del fundamento ${esc(SKILLS[skill]||skill)}. Deja «—» si no has observado el dato; no se infiere del vídeo.</p>`+
    (fields.length?`<div class="vc19315-fields">${fields.map(k=>{const current=item.advanced?.[k]??action[k]??'',opts=fieldOptions(skill,k);return `<label>${esc(captions[k]||k)}${opts?`<select data-vc19315-field="${esc(k)}">${opts.map(v=>`<option value="${esc(v)}"${v===String(current)?' selected':''}>${esc(v||'—')}</option>`).join('')}</select>`:`<input data-vc19315-field="${esc(k)}" maxlength="${k==='specialCode'?10:k==='blockTargetNumber'?3:k==='customCode'?5:6}" value="${esc(current)}" autocomplete="off">`}</label>`}).join('')}</div>`:'<p>Este fundamento no dispone de campos tácticos adicionales.</p>')+
    `<p class="vc2024-info">La formación, la posición del receptor y la posición del colocador se guardan como metadatos estructurados de Volley Coach; no forman parte de la cadena de código DVW ni implican compatibilidad nativa de exportación.</p>`;
  } else {
   const original=arr(work.original)[item.originIndex],t=item.videoMark?.time??original?.videoExactTime,source=item.videoMark?.sourceKey??original?.videoExactSourceKey;
   content=`<p>Se conserva el tiempo original del scouting. Para vincular un fotograma exacto necesitas tener abierto en Revisión un vídeo del mismo partido y una fuente identificada.</p><button type="button" data-vc19315-cmd="video">Vincular fotograma actual verificado</button><p><strong>Tiempo vinculado:</strong> ${t!=null?esc(Number(t).toFixed(3)+' s'):'Sin marca exacta'} · <strong>Fuente:</strong> ${esc(source||'No identificada')}</p>`;
  }
  panel.innerHTML=title+nav+`<div class="vc2024-editor-tabpanel" role="tabpanel">${content}</div>`;
 }
 function show(){const modal=getModal();if(!modal||!work)return;const m=active(winRef);modal.hidden=false;modal.setAttribute('aria-hidden','false');modal.querySelector('[data-vc19315-title]').textContent=`Scouting Editor Pro · Set ${work.ref.set} / Rally ${work.ref.rallyIndex+1}`;
  modal.querySelector('[data-vc19315-cmd="save"]')?.removeAttribute('disabled');
  const s=work.score,desc=[`Marcador ${s.before?.us??'—'}–${s.before?.opponent??'—'} → ${s.after?.us??'—'}–${s.after?.opponent??'—'}`,`Ganador: ${s.winner==='ours'?'nuestro':s.winner==='opponent'?'rival':'sin registrar'}`,`Rotación R${s.rotation??'—'}`];modal.querySelector('[data-vc19315-context]').textContent=desc.join(' · ')+' · puntuación bloqueada';
  renderRows();const data=calculate(winRef,m,work.team);modal.querySelector('[data-vc19315-stats]').textContent=`Ataques: ${data.attacks} · Kills: ${data.kills} · EFF: ${data.efficiency??'—'} % · K1: ${data.k1.won}/${data.k1.total} · K2: ${data.k2.won}/${data.k2.total}`;
  note('Edición local del rally original. Guarda para recalcular las estadísticas.');
 }
 function open(win,match,projectionRally,contactKey=null,team='ours'){
  winRef=win;const ref=reference(match,projectionRally);
  if(!ref)return {ok:false,error:'Este rally no tiene una referencia verificable para editar.'};
  if(!same(active(win)?.id,match.id))return {ok:false,error:'Activa este partido desde Gestión de scoutings antes de editarlo. No se modificará otro partido.'};
  if(str(match.status)==='finished')return {ok:false,error:'Reabre el scouting finalizado desde Gestión para poder editarlo.'};
  const found=locate(match,ref);if(found.error)return {ok:false,error:found.error};
  const original=copy(arr(found.rally.actions));let selected=0;
  if(contactKey){const c=projectionRally.contacts?.find(c=>c.key===contactKey);if(c){const ix=c.source.actionIndex;if(same(original[ix]?.id,c.nativeId))selected=ix;}}
  work={activeTab:'principal',ref,initialSignature:signature(found.rally.actions),protectedRally:copy(found.rally),original,draft:draftFrom(original),selected,team,score:{before:copy(found.rally.scoreBefore||{}),after:copy(found.rally.scoreAfter||{}),winner:found.rally.winner,rotation:found.rally.rotationBefore},revision:match.updatedAt||''};
  show();return {ok:true};
 }
 function openNative(win,match,setIndex,rallyIndex,actionIndex=0){
  const si=Number(setIndex),ri=Number(rallyIndex),ai=Number(actionIndex);
  if(![si,ri,ai].every(n=>Number.isInteger(n)&&n>=0))return {ok:false,error:'Referencia de contacto inválida.'};
  const set=arr(match?.sets)[si],rally=arr(set?.rallies)[ri],action=arr(rally?.actions)[ai];
  if(!set||!rally||!action||rally.id==null||action.id==null)return {ok:false,error:'No se encuentra el contacto en el scouting activo.'};
  const key='native-contact-'+ai;
  const projected={nativeId:rally.id,set:set.number,provenance:{setIndex:si,rallyIndex:ri},contacts:[{key,nativeId:action.id,source:{actionIndex:ai}}]};
  return open(win,match,projected,key,action.team==='opponent'?'opponent':'ours');
 }
 function close(){if(busy)return;const modal=getModal();if(modal){modal.hidden=true;modal.setAttribute('aria-hidden','true')}work=null;}
 async function commit(){if(busy||!work)return {ok:false,error:'No hay una edición disponible.'};const cur=getCurrent();if(cur.error)return {ok:false,error:cur.error};
  const validated=validateDraft(winRef,cur.match,work.original,work.draft);if(validated.error)return {ok:false,error:validated.error};
  const before=copy(cur.rally),pre=calculate(winRef,cur.match,work.team);busy=true;
  try{
   // Best-effort checkpoint BEFORE mutation, using the pre-existing recovery system.
   if(typeof winRef.scoutV680Backup==='function')await winRef.scoutV680Backup('before-v19315-edit',true);
   const again=getCurrent();if(again.error)return {ok:false,error:again.error};
   const time=new Date().toISOString();
   again.rally.actions=validated.actions;again.rally.editedAt=time;again.rally.editCount=(Number(again.rally.editCount)||0)+1;again.match.updatedAt=time;
   if(!scoreGuard(before,again.rally))throw Error('Se ha alterado información protegida del marcador.');
   try{const save=winRef.VC_SCOUT_VIDEO_BRIDGE?.save;if(typeof save!=='function')throw Error('Motor de guardado no disponible.');const result=await Promise.resolve(save.call(winRef.VC_SCOUT_VIDEO_BRIDGE));if(result===false)throw Error('El guardado devolvió un error.');}
   catch(err){again.rally.actions=before.actions;again.rally.editedAt=before.editedAt;again.rally.editCount=before.editCount;again.match.updatedAt=work.revision;throw err;}
   try{await winRef.scoutV902Flush?.()}catch(err){/* Local save already succeeded. Never report cloud upload success. */winRef.console?.warn?.('V19.3.15: flush pendiente',err)}
   const post=calculate(winRef,again.match,work.team);
   work=null;const modal=getModal();if(modal){modal.hidden=true;modal.setAttribute('aria-hidden','true')}
   try{winRef.v910InvalidateMatchCaches?.();winRef.v900Render?.();winRef.scoutRender?.();winRef.v780Render?.();winRef.VC_PRO_ANALYSIS_19310_STATE?.refresh?.();winRef.VC_VIDEO_SCORE_19312_STATE?.refresh?.();}catch(_){}
   const out={ok:true,before:pre,after:post,savedLocally:true};winRef.document?.dispatchEvent(new winRef.CustomEvent('vc19315:edited',{detail:{matchId:String(again.match.id),set:Number(again.set.number),rallyId:String(again.rally.id),before:pre,after:post}}));return out;
  }catch(e){return {ok:false,error:String(e?.message||e)}}finally{busy=false}
 }
 function onClick(event){const b=event.target.closest?.('[data-vc19315-cmd], [data-vc19315-tab], [data-vc19316-grade], [data-vc19316-zone], [data-vc19316-mode]');if(!b)return;const cmd=b.dataset.vc19315Cmd;event.preventDefault();
  if(cmd==='close'){close();return;}if(!work||busy)return;
  const smart=winRef?.VC_SMART_SCOUTING_19316?.editorAction?.({button:b,work,win:winRef,parseCode});
  if(smart?.handled){if(smart.changed)renderRows();if(smart.error)note(smart.error,true);else if(smart.changed)note('Cambio aplicado al borrador; confirma con Guardar.');return;}
  if(b.dataset.vc19315Tab!==undefined){const tab=b.dataset.vc19315Tab;if(Object.hasOwn(TABS,tab)){work.activeTab=tab;renderAdvanced();}return;}
  const i=Number(b.dataset.index);
  if(cmd==='pick'&&Number.isInteger(i)){work.selected=i;work.vc19316Mode=null;renderRows();return;}
  if(cmd==='delete'&&Number.isInteger(i)){work.draft.splice(i,1);work.selected=Math.max(0,Math.min(work.selected,work.draft.length-1));renderRows();return;}
  if((cmd==='up'||cmd==='down')&&Number.isInteger(i)){const to=i+(cmd==='up'?-1:1);if(to<0||to>=work.draft.length)return;const [x]=work.draft.splice(i,1);work.draft.splice(to,0,x);work.selected=to;renderRows();return;}
  if(cmd==='add'){const input=getModal().querySelector('[data-vc19315-new]'),code=str(input?.value);if(!code)return;const result=parseCode(winRef,code,null,active(winRef));if(result.error){note(result.error,true);return;}
   const id=newActionId(work.draft,Date.now()+Math.floor(Math.random()*1000));work.draft.push({originIndex:null,originId:null,newId:id,createdAt:new Date().toISOString(),code,advanced:{},videoMark:null});work.selected=work.draft.length-1;work.vc19316Mode=null;input.value='';renderRows();note('Acción añadida al borrador, sin marca de tiempo inventada.');return;}
  if(cmd==='video'){const d=getCurrent();if(d.error){note(d.error,true);return;}const mark=exactMark(winRef,d.match);if(mark.error){note(mark.error,true);return;}const item=work.draft[work.selected];if(!item)return;item.videoMark=mark;renderRows();note('Fotograma vinculado a '+mark.sourceKey+' · '+mark.time.toFixed(3)+' s. Guarda para aplicar.');return;}
  if(cmd==='save'){b.disabled=true;commit().then(out=>{if(!out.ok){note(out.error,true);b.disabled=false;}else{const s=winRef?.document?.querySelector('#vc19314-status');if(s)s.textContent=`Rally corregido. Ataque EFF: ${out.before.efficiency??'—'} % → ${out.after.efficiency??'—'} %. Estadísticas recalculadas desde el scouting.`;}}).catch(e=>{note(String(e),true);b.disabled=false});return;}
 }
 function install(win){winRef=win;const doc=win.document;if(doc.getElementById('vc19315-modal'))return;
  const node=doc.createElement('section');node.id='vc19315-modal';node.className='vc19315-modal';node.hidden=true;node.setAttribute('aria-hidden','true');node.setAttribute('role','dialog');node.setAttribute('aria-modal','true');node.setAttribute('aria-label','Scouting Editor Pro');
  node.innerHTML=`<div class="vc19315-dialog"><header><div><small>VOLLEY COACH · V${VERSION}</small><h2 data-vc19315-title>Scouting Editor Pro</h2><p data-vc19315-context></p></div><button type="button" data-vc19315-cmd="close" aria-label="Cerrar editor">×</button></header><div class="vc19315-body"><div class="vc19315-help">Corrige un código, reordena, elimina o añade contactos. Las puntuaciones y rotaciones permanecen bloqueadas.</div><div class="vc19315-actions" data-vc19315-actions></div><div class="vc19315-insert"><input data-vc19315-new maxlength="100" placeholder="Nuevo código de scouting"><button type="button" data-vc19315-cmd="add">Añadir</button></div><section class="vc19315-advanced" data-vc19315-advanced></section><p class="vc19315-stats" data-vc19315-stats></p><p class="vc19315-message" data-vc19315-note role="status"></p></div><footer><button type="button" data-vc19315-cmd="close">Cancelar</button><button type="button" class="primary" data-vc19315-cmd="save">Guardar y recalcular</button></footer></div>`;
  doc.body.append(node);node.addEventListener('click',onClick);node.addEventListener('input',e=>{const target=e.target,idx=target.dataset?.vc19315Code;if(idx!==undefined&&work?.draft[Number(idx)]){target.value=target.value.toUpperCase();work.draft[Number(idx)].code=target.value;return;}if(target.dataset?.vc19315Field!==undefined&&work?.draft[work.selected]){work.draft[work.selected].advanced[target.dataset.vc19315Field]=target.value.toUpperCase();}});
  node.addEventListener('change',e=>{const t=e.target;if(t.dataset?.vc19315Field!==undefined&&work?.draft[work.selected])work.draft[work.selected].advanced[t.dataset.vc19315Field]=t.value.toUpperCase();});
  node.addEventListener('click',e=>{if(e.target===node)close()});
  doc.addEventListener('keydown',e=>{if(getModal()?.hidden)return;
   const quick=winRef?.VC_SMART_SCOUTING_19316?.keyboard?.({event:e,work,win:winRef,parseCode});
   if(quick?.handled){e.preventDefault();if(quick.changed)renderRows();if(quick.error)note(quick.error,true);if(quick.focus){getModal()?.querySelector(`[data-vc19315-code="${work.selected}"]`)?.focus?.();}return;}
   if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();node.querySelector('[data-vc19315-cmd="save"]')?.click();}else if(e.key==='Enter'&&e.target?.matches?.('[data-vc19315-new]')){e.preventDefault();node.querySelector('[data-vc19315-cmd="add"]')?.click();}});
 }
 function handleAnalysisClick(win,button,{ctx,projection,node,state}={}){
  const contactKey=button?.dataset?.vc19315EditContact,command=button?.dataset?.vc19315Open;
  if(contactKey===undefined&&command===undefined)return {handled:false};
  const contact=arr(projection?.base?.contacts).find(c=>c.key===contactKey);
  const rally=contact?arr(projection?.base?.rallies).find(r=>r.key===contact.rallyKey):arr(projection?.base?.rallies).find(r=>r.key===state?.selected);
  const result=open(win,ctx?.match,rally,contact?.key,ctx?.team||'ours');
  if(!result.ok){const status=node?.querySelector('#vc19314-status');if(status)status.textContent=result.error;}
  return {handled:true};
 }
 return Object.freeze({VERSION,reference,locate,signature,parseCode,applyAdvanced,validateDraft,draftFrom,scoreGuard,stats,calculate,exactMark,videoTime,open,openNative,close,commit,install,handleAnalysisClick});
});

/* VC20718_SOURCE_END:196-vc19315-scouting-editor-pro.js */

/* VC20718_SOURCE_BEGIN:197-vc19316-smart-scouting.js */
/* Volley Coach V19.3.16 · Smart Scouting & Match Reliability.
 * Read-only evidence from canonical 1938 projection; editor helpers update
 * only V19.3.15's DRAFT. No second match store, rally writes or points.
 */
(function(root,factory){
 'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC_SMART_SCOUTING_19316=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='19.3.16',arr=x=>Array.isArray(x)?x:[],str=x=>String(x??'').trim();
 const esc=x=>str(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const SKILLS={S:'Saque',R:'Recepción',E:'Colocación',A:'Ataque',B:'Bloqueo',D:'Defensa',F:'Freeball',C:'Control'};
 const GRADES=['#','+','!','-','/','='];
 const ZONE_ORDER=[4,3,2,7,8,9,5,6,1];
 const SUBZONE_ORDER=['C','B','D','A']; // C top-left, B top-right, D bottom-left, A bottom-right
 const CODE=/^((?:R)?(?:\d+|P)(?:S|R|E|A|B|D|F|C))([#+!\-/=])((?:\.[1-9][A-D]?(?:>(?:[1-9][A-D]?|C[1-8]))?)?)(.*)$/;
 const ZONE=/^[1-9][A-D]$/;
 function codeParts(code){const m=str(code).toUpperCase().replace(/\s+/g,'').match(CODE);return m?{prefix:m[1],evaluation:m[2],location:m[3],suffix:m[4]}:null;}
 function changeEvaluation(code,grade){const p=codeParts(code);if(!p||!GRADES.includes(grade))return null;return p.prefix+grade+p.location+p.suffix;}
 function parseLocation(location){const m=str(location).match(/^\.([1-9][A-D]?)(?:>([1-9][A-D]?|C[1-8]))?$/);return m?{origin:m[1],destination:m[2]||''}:{origin:'',destination:''};}
 function changeZone(code,zone,mode,skill){
  const p=codeParts(code);if(!p||!ZONE.test(str(zone)))return {error:'Código o subzona no reconocidos.'};
  if(/>C[1-8]$/.test(p.location))return {error:'Esta acción usa destino por cono. Cambia primero al modo zonas en el editor original.'};
  if(p.suffix.includes('.'))return {error:'El código contiene una localización no reconocida; compruébala manualmente.'};
  const t=str(skill).toUpperCase(),loc=parseLocation(p.location);
  let origin=loc.origin,destination=loc.destination;
  if(t==='R'||t==='D'){origin=str(zone);destination='';}
  else if(t==='B'){origin=str(zone);destination='';}
  else if(mode==='origin'){origin=str(zone);}
  else if(mode==='destination'){destination=str(zone);if(!origin)return {error:'Marca primero una zona de origen.'};}
  else return {error:'Selecciona origen o destino.'};
  const codeOut=p.prefix+p.evaluation+'.'+origin+(destination?'>'+destination:'')+p.suffix;
  return {code:codeOut,origin,destination};
 }
 function selectMode(work,action){if(action?.skill==='R'||action?.skill==='D')return 'contacto';if(action?.skill==='B')return 'origen';return work?.vc19316Mode||'origen';}
 function editorPanel(work,action){
  const mode=selectMode(work,action),item=arr(work?.draft)[work?.selected],p=codeParts(item?.code),location=parseLocation(p?.location);
  const marks=action?.skill==='R'||action?.skill==='D'?'contacto':action?.skill==='B'?'origen':'origen / destino';
  return `<section class="vc19316-editor" aria-label="Herramientas rápidas de scouting"><div class="vc19316-panel-heading"><div><strong>V19.3.16 · Codificación rápida</strong><p>Evalúa sin reescribir el código · Alt + 1…6 · Alt + ↑/↓ para contactos</p></div><span>Modo ${esc(marks)}</span></div>
   <div class="vc19316-grades" aria-label="Valoración rápida">${GRADES.map((g,i)=>`<button type="button" data-vc19316-grade="${esc(g)}" title="Alt + ${i+1}" class="${action?.evaluation===g?'is-current':''}" aria-label="Valoración ${esc(g)}">${esc(g)}</button>`).join('')}</div>
   <div class="vc19316-board-heading"><strong>Pista interactiva · 9 zonas × 4 cuadrantes</strong><div><button type="button" data-vc19316-mode="origen" ${mode==='origen'?'aria-pressed="true"':''} ${action?.skill==='R'||action?.skill==='D'?'disabled':''}>Origen</button><button type="button" data-vc19316-mode="destino" ${mode==='destino'?'aria-pressed="true"':''} ${['R','D','B'].includes(action?.skill)?'disabled':''}>Destino</button></div></div>
   <div class="vc19316-court" role="group" aria-label="Subzonas de pista, orientación C B D A">${ZONE_ORDER.map(n=>`<div class="vc19316-zone" data-vc19316-zone-container="${n}">${SUBZONE_ORDER.map(q=>{const token=String(n)+q,active=location.origin===token||location.destination===token;return `<button type="button" data-vc19316-zone="${token}" class="${active?'is-marked':''}" title="Zona ${n}, cuadrante ${q}" aria-label="Zona ${n} cuadrante ${q}">${q}</button>`;}).join('')}<span>Z${n}</span></div>`).join('')}</div>
   <p class="vc19316-court-status">${mode==='contacto'?'Marca la zona de contacto.':mode==='origen'?'Marca el origen; después podrás elegir el destino.':'Marca el destino.'} Actual: ${esc(location.origin||'—')}${location.destination?' → '+esc(location.destination):''}. Cambios pendientes hasta pulsar Guardar.</p></section>`;
 }
 function editorAction({button,work,win,parseCode}){
  if(!button||!work)return {handled:false};
  const grade=button.dataset?.vc19316Grade,zone=button.dataset?.vc19316Zone,mode=button.dataset?.vc19316Mode;
  if(grade===undefined&&zone===undefined&&mode===undefined)return {handled:false};
  const item=arr(work.draft)[work.selected];if(!item)return {handled:true,error:'Selecciona un contacto.'};
  const old=arr(work.original)[item.originIndex]||null;
  const parsed=parseCode(win,item.code,old,win?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());
  if(parsed.error)return {handled:true,error:parsed.error};
  if(mode!==undefined){if(!['origen','destino'].includes(mode))return {handled:true,error:'Modo no reconocido.'};
   if(['R','D','B'].includes(parsed.action.skill)&&mode==='destino')return {handled:true,error:'Este fundamento no admite ese destino en la pista.'};
   work.vc19316Mode=mode;return {handled:true,changed:true};}
  let candidate;
  if(grade!==undefined){candidate=changeEvaluation(item.code,grade);if(!candidate)return {handled:true,error:'El código no tiene un prefijo compatible para valoración rápida.'};}
  else{
   const effective=selectMode(work,parsed.action);
   const output=changeZone(item.code,zone,effective==='destino'?'destination':'origin',parsed.action.skill);
   if(output.error)return {handled:true,error:output.error};candidate=output.code;
  }
  const valid=parseCode(win,candidate,old,win?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());
  if(valid.error)return {handled:true,error:'La pista no puede aplicar este código: '+valid.error};
  item.code=candidate;
  if(zone!==undefined)work.vc19316Mode=selectMode(work,parsed.action)==='origen'&&!['R','D','B'].includes(parsed.action.skill)?'destino':'origen';
  return {handled:true,changed:true,code:candidate};
 }
 function keyboard({event,work,win,parseCode}){
  if(!event?.altKey||event.ctrlKey||event.metaKey||!work)return {handled:false};
  if(event.key==='ArrowUp'||event.key==='ArrowDown'){
   const index=Math.min(arr(work.draft).length-1,Math.max(0,work.selected+(event.key==='ArrowUp'?-1:1)));
   if(index<0)return {handled:true};work.selected=index;work.vc19316Mode=null;return {handled:true,changed:true,focus:true};
  }
  const ix=Number(event.key)-1;
  if(!/^[1-6]$/.test(event.key))return {handled:false};
  return {...editorAction({button:{dataset:{vc19316Grade:GRADES[ix]}},work,win,parseCode}),focus:true};
 }
 const opposite=team=>team==='ours'?'opponent':team==='opponent'?'ours':null;
 function association(rally){
  const contacts=arr(rally?.contacts),links=[],warnings=[];
  if(!contacts.length)return {links,warnings};
  if(contacts.some(c=>!c.team))warnings.push('Hay contactos sin equipo: no se vinculan automáticamente.');
  for(let i=0;i<contacts.length;i++){
   const c=contacts[i];if(!c.team||!c.skill)continue;
   let target=null,type='';
   if(c.skill==='S'){
    for(let j=i+1;j<contacts.length;j++){const n=contacts[j];if(!n.team||!n.skill||n.skill==='S')break;if(n.skill==='R'){if(n.team===opposite(c.team))target=n;break;}if(n.team!==c.team&&n.skill!=='R')break;}
    type='S→R';
   }else if(c.skill==='R'||c.skill==='E'){
    const to=c.skill==='R'?'E':'A';type=c.skill+'→'+to;
    for(let j=i+1;j<contacts.length;j++){const n=contacts[j];if(!n.team||n.team!==c.team||n.skill===c.skill||n.skill==='S')break;
     if(n.skill===to){target=n;break;}if(c.skill==='R'&&n.skill==='A')break;
    }
   }else if(c.skill==='A'){
    type='A→B';for(let j=i+1;j<contacts.length;j++){const n=contacts[j];if(!n.team||n.skill==='S'||n.skill==='A')break;
     if(n.skill==='B'){if(n.team===opposite(c.team))target=n;break;}if(n.team!==c.team)break;
    }
   }
   if(target)links.push({type,from:c.key,to:target.key,fromCode:c.code,toCode:target.code,set:rally.set,rallyKey:rally.key,stable:!!(c.source?.stableId&&target.source?.stableId),verified:'orden de contactos'});
  }
  return {links,warnings};
 }
 function scoreValid(raw){
  if(!raw?.winner)return null;
  const before=raw.scoreBefore,after=raw.scoreAfter;
  if(!before||!after)return null;
  const values=[before.us,before.opponent,after.us,after.opponent];
  if(values.some(v=>!/^(0|[1-9]\d*)$/.test(str(v))))return null;
  const ours=Number(after.us)-Number(before.us),op=Number(after.opponent)-Number(before.opponent);
  return raw.winner==='ours'?(ours===1&&op===0):raw.winner==='opponent'?(ours===0&&op===1):null;
 }
 function auditMatch(match,engine){
  const projection=engine?.normalize?.(match);if(!projection)return {error:'Motor de datos no disponible.'};
  const issues=[...arr(projection.issues).map(e=>({type:e.type,message:e.message,set:e.set,key:e.key}))];
  let checkedScores=0;
  for(const set of arr(match?.sets))for(const [i,rally] of arr(set?.rallies).entries()){
   const validity=scoreValid(rally);
   if(validity!==null){checkedScores++;if(validity===false)issues.push({type:'score-discrepancy',set:set?.number,index:i+1,message:'El incremento de marcador no coincide con el ganador registrado.'});}
   const actions=arr(rally?.actions);
   for(let j=1;j<actions.length;j++){
    const before=actions[j-1]?.scoutMs,after=actions[j]?.scoutMs;
    if(before!=null&&after!=null&&Number.isFinite(Number(before))&&Number.isFinite(Number(after))&&Number(after)<Number(before))issues.push({type:'time-order',set:set?.number,index:i+1,message:'Marcas originales de scouting fuera de orden.'});
   }
  }
  return {rallies:projection.count.rallies,contacts:projection.count.contacts,checkedScores,issues,valid:issues.length===0};
 }
 function selectionHtml(rally){
  const result=association(rally);
  return `<div class="vc19316-selection"><h4>Smart Rally · relaciones por secuencia</h4>${result.links.length?`<div class="vc19316-links">${result.links.slice(0,15).map(l=>`<div><strong>${esc(l.type)}</strong><span>${esc(l.fromCode||'—')} → ${esc(l.toCode||'—')}</span>${!l.stable?'<small>ID incompleto</small>':''}</div>`).join('')}</div>`:'<p>No hay parejas de contactos comprobables en esta jugada.</p>'}${result.links.length>15?`<p>Mostrando 15 de ${result.links.length} relaciones.</p>`:''}${result.warnings.map(w=>`<p class="vc19316-warning">${esc(w)}</p>`).join('')}<p>Relaciones sugeridas por orden y equipo: no se inventan contactos, puntos ni resultados. Revisa los casos ambiguos en el editor.</p></div>`;
 }
 function updateSelection(root,rally){const node=root?.querySelector?.('#vc19316-chain-panel');if(node)node.innerHTML=selectionHtml(rally);}
 function syncReadiness(win,match){
  const bridge=win?.VC_SCOUT_VIDEO_BRIDGE,active=bridge?.getActive?.();
  return {storage:typeof bridge?.save==='function',flush:typeof win?.scoutV902Flush==='function',sameMatch:!!match&&!!active&&str(active.id)===str(match.id),
    cloudVerified:false,otherDeviceVerified:false};
 }
 function updateAudit(root,match,engine,win){const node=root?.querySelector?.('#vc19316-audit-panel');if(!node)return;
  const a=auditMatch(match,engine);if(a.error){node.textContent=a.error;return;}
  const readiness=win?syncReadiness(win,match):null;
  node.innerHTML=`<div class="vc19316-audit-head"><strong>Auditoría local de partido</strong><span>${a.issues.length?a.issues.length+' advertencias':'Sin incidencias detectadas'}</span></div><p>${a.rallies} rallies · ${a.contacts} contactos · ${a.checkedScores} tanteos comprobables</p>${readiness?`<p class="vc19316-readiness">Guardado local: ${readiness.storage?'motor disponible':'no disponible'} · Sincronización: ${readiness.flush?'función disponible':'función no disponible'} · Partido activo: ${readiness.sameMatch?'coincidente':'distinto o no seleccionado'}</p>`:''}<div class="vc19316-audit-issues">${a.issues.length?a.issues.slice(0,12).map(x=>`<p>Set ${esc(x.set||'—')} · ${esc(x.message)}</p>`).join(''):'<p>Las comprobaciones locales de esquema y tanteo no han detectado discrepancias.</p>'}${a.issues.length>12?`<p>Y ${a.issues.length-12} incidencias más.</p>`:''}</div><p class="vc19316-audit-note">Solo lectura. No verifica envío a nube, recepción en otro dispositivo ni la autenticidad del vídeo.</p>`;
 }
 return Object.freeze({VERSION,ZONE_ORDER,SUBZONE_ORDER,codeParts,changeEvaluation,changeZone,editorPanel,editorAction,keyboard,association,scoreValid,auditMatch,syncReadiness,selectionHtml,updateSelection,updateAudit});
});

/* VC20718_SOURCE_END:197-vc19316-smart-scouting.js */

/* VC20718_SOURCE_BEGIN:198-vc193161-distribution-intelligence.js */
/* Volley Coach V19.3.16.1 · Distribution Intelligence Pro
 * Data Volley-inspired functional workflows: Consecutive Distribution and Setter Calls.
 * The only source of truth is VC_DATA_ENGINE_1938 (read-only projection of the
 * original scouting). No guessed receptions, attacker positions, scores or paths.
 * Data Project / Data Volley trademarks and artwork are not reproduced.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.VC_DISTRIBUTION_193161=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='19.3.19.3',EVALS=new Set(['#','+','!','-','/','=']);
 const arr=x=>Array.isArray(x)?x:[];
 const val=x=>String(x??'').trim();
 const esc=x=>val(x).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const pct=(n,d)=>d?Math.round(n*1000/d)/10:null;
 const fmt=v=>v==null?'—':Number(v).toLocaleString('es-ES',{maximumFractionDigits:1})+' %';
 const unique=x=>[...new Set(x.map(val).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
 const safeZone=z=>z&&Number.isInteger(Number(z.zone))&&Number(z.zone)>=1&&Number(z.zone)<=6?Number(z.zone):null;
 const layout=[4,3,2,5,6,1];
 const DEFAULT={mode:'consecutive',phase:'all',sideout:'',set:'',setter:'',reception:'',attacker:'',tempo:'',combo:'',call:'',attackType:'',rotation:'',zone:'',group:'zone',callLayout:'both',matrixTab:'zones',summaryTab:'attacker',focus:null,flip:false,help:false,advanced:false};
 function ensureState(state){if(!state.vc193161)state.vc193161={...DEFAULT};return state.vc193161;}
 function chronology(a,b){return a.set-b.set||a.rallyIndex-b.rallyIndex||a.actionIndex-b.actionIndex;}
 function coverage(entries){return {
  total:entries.length,withAttack:entries.filter(x=>x.attack).length,
  withOrigin:entries.filter(x=>x.attack&&x.attackZone).length,
  withReception:entries.filter(x=>x.phase==='reception'&&x.receptionEval).length,
  withCall:entries.filter(x=>x.callCode).length,
  withoutCall:entries.filter(x=>!x.callCode).length,
  withSetter:entries.filter(x=>x.setter).length,
  withTime:entries.filter(x=>x.scoutMs!==null).length
 };}
 /* One E is linked to at most one next A by the canonical engine. To classify
    phase, inspect ONLY contacts after the preceding E/A in the same possession.
    A prior reception in the same rally is not necessarily a preceding reception. */
 function preceding(setter,possessions){
  const p=possessions.get(setter?.possessionKey);if(!p)return {phase:'unknown',reception:null};
  const index=p.contacts.findIndex(c=>c.key===setter.key);if(index<0)return {phase:'unknown',reception:null};
  const before=p.contacts.slice(0,index);let boundary=-1;
  for(let i=before.length-1;i>=0;i--)if(['E','A'].includes(before[i].skill)){boundary=i;break;}
  const relevant=before.slice(boundary+1);
  for(let i=relevant.length-1;i>=0;i--){
   if(relevant[i].skill==='R')return {phase:'reception',reception:relevant[i]};
   if(relevant[i].skill==='D')return {phase:'transition',reception:null};
  }
  return {phase:'unknown',reception:null};
 }
 function makeEntries(projection,team){
  const base=projection?.base;if(!base)return [];
  const rallies=new Map(arr(base.rallies).map(r=>[r.key,r]));
  const possessions=new Map(arr(base.possessions).map(p=>[p.key,p]));
  return arr(base.chains).filter(c=>c.team===team&&rallies.has(c.rallyKey)).map(c=>{
   const r=rallies.get(c.rallyKey),before=preceding(c.setter,possessions);
   // The shared model pairs E with the first A before the next E. Guard an
   // intervening new reception (R): it indicates a distinct attacking phase
   // and must not be presented as the immediate outcome of this set.
   const possession=possessions.get(c.possessionKey),contacts=arr(possession?.contacts);
   const si=contacts.findIndex(x=>x.key===c.setter?.key),ai=contacts.findIndex(x=>x.key===c.attack?.key);
   const interrupted=si>=0&&ai>si&&contacts.slice(si+1,ai).some(x=>x.skill==='R'||x.skill==='E');
   const attack=interrupted?null:(c.attack||null);
   const ownRotation=team==='ours'?r.ownRotation:r.rivalRotation;
   const start=safeZone(attack?.fields?.startZone),target=safeZone(c.setter?.fields?.setTarget);
   const evaluation=EVALS.has(attack?.evaluation)?attack.evaluation:'';
   return {key:c.key,rallyKey:c.rallyKey,set:r.set,rallyIndex:r.index,actionIndex:c.setter?.actionIndex??0,rotation:ownRotation,
    team,phase:before.phase,sideout:r.serving?(r.serving===team?'K2':'K1'):'',receptionEval:EVALS.has(before.reception?.evaluation)?before.reception.evaluation:'',
    receptionCode:before.reception?.code||'',receptionPlayer:before.reception?.player||'',
    setter:c.setter?.player||'',setterCode:c.setter?.code||'',setterTarget:target,tempo:val(c.tempo),
    callCode:val(c.setter?.fields?.setterCall).toUpperCase(),combo:val(c.combo),
    attackType:['F','C','B','P','S'].includes(val(attack?.fields?.dvSetType||c.setter?.fields?.dvSetType).toUpperCase())?val(attack?.fields?.dvSetType||c.setter?.fields?.dvSetType).toUpperCase():'',
    attack,attackCode:attack?.code||'',attacker:attack?.player||'',attackEval:evaluation,
    attackZone:start,attackQuadrant:attack?.fields?.startZone?.quadrant||'',
    scoutMs:Number.isFinite(c.setter?.scoutMs)?c.setter.scoutMs:null,
    scoreAfter:r.scoreAfter||null,serving:r.serving,winner:r.winner,stableRally:!!r.nativeId};
  }).sort(chronology);
 }
 function select(entries,filters={}){
  const f={...DEFAULT,...filters};
  return arr(entries).filter(e=>(!f.phase||f.phase==='all'||e.phase===f.phase)
   &&(!f.set||Number(e.set)===Number(f.set))&&(!f.sideout||e.sideout===f.sideout)
   &&(!f.setter||e.setter===f.setter)&&(!f.reception||e.receptionEval===f.reception)
   &&(!f.attacker||e.attacker===f.attacker)&&(!f.tempo||e.tempo===f.tempo)
   &&(!f.combo||e.combo===f.combo)&&(!f.call||e.callCode===f.call)&&(!f.attackType||e.attackType===f.attackType)
   &&(!f.rotation||(f.rotation==='unknown'?e.rotation==null:Number(e.rotation)===Number(f.rotation)))
   &&(!f.zone||(f.group==='setterTarget'?e.setterTarget:e.attackZone)===Number(f.zone)));
 }
 function metrics(list){
  const source=arr(list),attacks=source.filter(e=>e.attack),rated=attacks.filter(e=>EVALS.has(e.attackEval));
  const kills=rated.filter(e=>e.attackEval==='#').length,errors=rated.filter(e=>e.attackEval==='=').length,blocked=rated.filter(e=>e.attackEval==='/').length;
  return {n:source.length,attack:attacks.length,rated:rated.length,kills,errors,blocked,
   kill:pct(kills,rated.length),eff:pct(kills-errors-blocked,rated.length)};
 }
 function group(entries,fn){const map=new Map();for(const e of entries){const key=val(fn(e))||'Sin codificar';if(!map.has(key))map.set(key,[]);map.get(key).push(e);}
  return [...map].map(([key,list])=>({key,list,metrics:metrics(list)})).sort((a,b)=>b.list.length-a.list.length||a.key.localeCompare(b.key,'es',{numeric:true}));}
 function readScore(score,team){if(!score)return null;const a=score.us,b=score.opponent;if(![a,b].every(x=>Number.isInteger(Number(x))&&Number(x)>=0&&val(x)!==''))return null;
  return team==='ours'?`${a}–${b}`:`${b}–${a}`;}
 function options(values,current,label='Todos'){return `<option value="">${esc(label)}</option>`+values.map(x=>{const a=Array.isArray(x)?x:[x,x];return `<option value="${esc(a[0])}"${val(a[0])===val(current)?' selected':''}>${esc(a[1])}</option>`;}).join('');}
 function selectTag(name,key,values,f,label='Todos'){return `<label>${esc(name)}<select data-vc193161-filter="${esc(key)}">${options(values,f[key],label)}</select></label>`;}
 const phaseLabel=x=>x==='reception'?'Tras recepción':x==='transition'?'Transición tras defensa':'Fase no identificada';
 function dateShort(ms){if(ms==null)return '—';const sec=Math.floor(ms/1000);return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;}
 function itemHTML(e){const score=readScore(e.scoreAfter,e.team),attack=e.attack;
  return `<button type="button" data-vc19310-rally="${esc(e.rallyKey)}" class="vc193161-hit" title="Seleccionar el rally original; pulsa Abrir vídeo si tiene grabación" aria-label="Set ${e.set} rally ${e.rallyIndex} ataque ${esc(e.attackEval||'sin valoración')}">
   <span class="vc193161-hit-head"><b>S${e.set} · #${e.rallyIndex}</b><small>${esc(dateShort(e.scoutMs))}</small></span>
   <span class="vc193161-hit-meta">${esc(e.receptionEval?'R'+e.receptionEval:'R—')} · ${esc(e.setter||'E—')} → ${esc(e.attacker||'A—')}</span>
   <span class="vc193161-hit-bottom"><span>${esc(e.attackZone?'Z'+e.attackZone:'Z?')}${e.combo?' · '+esc(e.combo):''}</span><strong class="vc193161-grade">${esc(attack?(e.attackEval||'s/v'):'sin A')}</strong><small>${esc(score||'marcador —')}</small></span>
  </button>`;
 }
 function sequenceTable(entries,limit=180){
  const sorted=arr(entries).slice().sort(chronology),shown=sorted.slice(-limit).reverse();
  const rows=shown.map(e=>`<tr><td class="vc193161-nowrap"><b>S${e.set}</b> · #${e.rallyIndex}</td><td>${e.rotation?'P'+e.rotation:'—'}</td><td>${esc(e.sideout||'—')} · ${esc(e.phase==='reception'?'Recepción':e.phase==='transition'?'Transición':'—')}</td><td>${esc(e.receptionEval||'—')}</td><td>${esc(e.setter||'—')}</td><td>${esc(e.callCode||'—')}</td><td>${esc(e.setterTarget?'Z'+e.setterTarget:'—')}</td><td>${esc(e.tempo||'—')}</td><td>${esc(e.attacker||'—')}</td><td>${esc(e.attackZone?'Z'+e.attackZone:'—')}</td><td><b>${esc(e.attackEval||'—')}</b></td><td class="vc193161-nowrap">${esc(readScore(e.scoreAfter,e.team)||'—')}</td><td class="vc193161-rowactions"><button type="button" data-vc19310-rally="${esc(e.rallyKey)}">Rally</button><button type="button" data-vc193161-video-rally="${esc(e.rallyKey)}" title="Abrir el rally en Video Analysis; requiere vídeo asociado">Vídeo</button></td></tr>`).join('');
  return `<section class="vc193161-card vc193161-records"><div class="vc193161-section-title"><h4>Registro consecutivo · contacto a contacto</h4><span>${shown.length} de ${sorted.length} secuencias</span></div><div class="vc193161-table vc193161-record-scroll"><table><thead><tr><th>Set / rally</th><th>Rot.</th><th>Fase</th><th>R</th><th>Colocador</th><th>Llamada</th><th>Destino E</th><th>Tempo E</th><th>Atacante</th><th>Origen A</th><th>A eval.</th><th>Marcador</th><th>Revisar</th></tr></thead><tbody>${rows||'<tr><td colspan="13">No hay secuencias para este filtro.</td></tr>'}</tbody></table></div><p class="vc193161-hint">El marcador se muestra únicamente cuando está registrado. «Vídeo» abre el reproductor del rally y comprueba si hay una grabación vinculada.</p></section>`;
 }
 function rotationSummary(entries){
  return [1,2,3,4,5,6].map(rotation=>{const list=entries.filter(e=>e.rotation===rotation),m=metrics(list);
   return {rotation,...m,use:pct(m.n,entries.length),k1:list.filter(e=>e.sideout==='K1').length,k2:list.filter(e=>e.sideout==='K2').length};});
 }
 function rotationTable(entries){const rows=rotationSummary(entries).map(row=>`<tr><th>P${row.rotation}</th><td>${row.n}</td><td>${fmt(row.use)}</td><td>${row.k1}</td><td>${row.k2}</td><td>${row.attack}</td><td>${row.rated}</td><td>${row.kills}</td><td>${row.errors}</td><td>${row.blocked}</td><td>${fmt(row.kill)}</td><td>${fmt(row.eff)}</td></tr>`).join('');
  return `<section class="vc193161-card vc193161-rotation-table"><h4>Resumen por rotación</h4><div class="vc193161-table"><table><thead><tr><th>Rot.</th><th>E</th><th>Uso</th><th>K1</th><th>K2</th><th>A</th><th>A val.</th><th>#</th><th>=</th><th>/</th><th>Kill</th><th>EFF</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;}
 function callMatrix(entries,kind='zone'){
  const values=kind==='zone'?[4,3,2,5,6,1].map(z=>'Z'+z):unique(entries.map(e=>e.attacker)).slice(0,9);
  const known=entries.filter(e=>e.callCode),calls=unique(known.map(e=>e.callCode));
  const f=e=>kind==='zone'?(e.attackZone?'Z'+e.attackZone:''):e.attacker;
  const body=calls.map(call=>{const row=known.filter(e=>e.callCode===call),knownForRow=row.filter(e=>values.includes(f(e))),size=knownForRow.length;
   const cells=values.map(v=>{const items=knownForRow.filter(e=>f(e)===v),n=items.length;return `<td title="${n} acciones para ${esc(call)} → ${esc(v)}"><b>${n}</b><small>${fmt(pct(n,size))}</small></td>`;}).join('');
   return `<tr><th><button type="button" data-vc193161-call="${esc(call)}">${esc(call)}</button></th><td>${row.length}</td>${cells}</tr>`;
  }).join('');
  return `<section class="vc193161-card vc193161-callmatrix"><h4>${kind==='zone'?'Llamadas × zona de ataque':'Llamadas × atacante'}</h4><div class="vc193161-table"><table><thead><tr><th>Llamada K</th><th>E</th>${values.map(v=>`<th>${esc(v)}</th>`).join('')}</tr></thead><tbody>${body||`<tr><td colspan="${values.length+2}">No existen llamadas K codificadas.</td></tr>`}</tbody></table></div><p class="vc193161-hint">Cada celda muestra N y porcentaje de casos con ese ${kind==='zone'?'origen de ataque':'atacante'} identificado para la llamada. Los casos sin dato no se distribuyen artificialmente.</p></section>`;
 }
 function consecutive(entries,f){
  const series=[1,2,3,4,5,6].map(rotation=>({rotation,list:entries.filter(e=>e.rotation===rotation)}));
  const unidentified=entries.filter(e=>e.rotation==null);
  const sections=series.concat(unidentified.length?[{rotation:null,list:unidentified}]:[]).filter(row=>!f.rotation||(f.rotation==='unknown'?row.rotation===null:Number(row.rotation)===Number(f.rotation)));
  return `<section class="vc193161-seq"><header class="vc193161-band"><div><strong>DISTRIBUCIÓN CONSECUTIVA · PUNTO A PUNTO</strong><small>Orden real por set, rally y contacto · filas vinculadas al scouting</small></div><span>${entries.length} colocaciones</span></header>
   <div class="vc193161-seq-grid">${sections.map(({rotation,list})=>{const m=metrics(list);return `<article class="vc193161-rotation"><div class="vc193161-rotation-head"><button type="button" data-vc193161-rotation="${rotation||'unknown'}" aria-label="${rotation?'Filtrar rotación P'+rotation:'Mostrar rotaciones desconocidas'}"><strong>${rotation?'P'+rotation:'Rot. ?'}</strong></button><span><b>${m.n}</b> E · ${m.attack} A</span></div>
    <div class="vc193161-tiny"><span>Uso ${fmt(pct(m.n,entries.length))}</span><span>Kill ${fmt(m.kill)}</span><span>EFF ${fmt(m.eff)}</span><small>${m.rated} val.</small></div><div class="vc193161-scrollhits">${list.slice(-100).map(itemHTML).join('')||'<p class="vc193161-empty">Sin secuencias registradas.</p>'}</div>${list.length>100?`<p class="vc193161-hint">Últimas 100 de ${list.length}. Los totales usan todas las acciones.</p>`:''}</article>`;}).join('')}</div></section>${rotationTable(entries)}${sequenceTable(entries)}`;
 }
 function court(entries,filters={},small=false){
  const mode=filters.group==='setterTarget'?'setterTarget':'attackZone',good=entries.filter(e=>mode==='setterTarget'?e.setterTarget:e.attack&&e.attackZone),total=good.length;
  const current=filters.zone||'',max=Math.max(1,...layout.map(z=>good.filter(e=>(mode==='setterTarget'?e.setterTarget:e.attackZone)===z).length));
  const cells=layout.map(z=>{
   const list=good.filter(e=>(mode==='setterTarget'?e.setterTarget:e.attackZone)===z),m=metrics(list),n=list.length;
   return `<button type="button" class="vc193161-zone-tile ${String(current)===String(z)?'is-selected':''}" style="--heat:${(.08+n/max*.32).toFixed(3)}" data-vc193161-zone="${z}" aria-pressed="${String(current)===String(z)}" title="Zona ${z}: ${n} acciones, ${fmt(pct(n,total))} de las codificadas"><b>Z${z}</b><strong>${n||'—'}</strong><span>${fmt(pct(n,total))}</span><small>EFF ${fmt(m.eff)}</small></button>`;
  }).join('');
  return `<div class="vc193161-court ${small?'is-mini':''}" data-court="${esc(mode)}"><div class="vc193161-net">RED · ${mode==='setterTarget'?'DESTINO CODIFICADO DE E':'ORIGEN CODIFICADO DE A'}</div><div class="vc193161-court-board ${filters.flip?'is-flipped':''}"><div class="vc193161-zonegrid">${cells}</div></div><p class="vc193161-hint">${total} de ${entries.length} colocaciones con ${mode==='setterTarget'?'destino E':'origen A'} identificado · ${entries.length-total} sin ese dato. La pista es un mapa de frecuencias; no muestra trayectorias imaginadas.</p></div>`;
 }
 function breakdown(entries,kind,filters){const metric=kind==='zone'?e=>e.attack&&e.attackZone?'Z'+e.attackZone:'Sin origen A':kind==='setterTarget'?e=>e.setterTarget?'Z'+e.setterTarget:'Sin destino E':kind==='attacker'?e=>e.attacker||'Sin atacante':e=>e.combo||'Sin combinación';
  const groups=group(entries,metric);return `<div class="vc193161-table"><table><thead><tr><th>${kind==='attacker'?'Atacante':kind==='zone'?'Origen ataque':kind==='setterTarget'?'Destino colocación':'Combinación'}</th><th>E</th><th>Uso</th><th>A val.</th><th>Kill</th><th>EFF</th></tr></thead><tbody>${groups.map(g=>{let filter='';const z=g.key.match(/^Z([1-6])$/);if(z&&(kind==='zone'||kind==='setterTarget'))filter=`data-vc193161-zone="${z[1]}"`;else if(kind==='attacker'&&g.key!=='Sin atacante')filter=`data-vc193161-attacker="${esc(g.key)}"`;else if(kind==='combo'&&g.key!=='Sin combinación')filter=`data-vc193161-combo="${esc(g.key)}"`;
   return `<tr><td>${filter?`<button type="button" ${filter}>${esc(g.key)}</button>`:esc(g.key)}</td><td>${g.metrics.n}</td><td>${fmt(pct(g.metrics.n,entries.length))}</td><td>${g.metrics.rated}/${g.metrics.attack}</td><td>${fmt(g.metrics.kill)}</td><td>${fmt(g.metrics.eff)}</td></tr>`;}).join('')||'<tr><td colspan="6">Sin datos</td></tr>'}</tbody></table></div>`;}

 /* One compact secondary breakdown instead of two repeated tables underneath
    each distribution workspace. Existing row filters and source IDs remain. */
 function compactSummary(entries,filters){
  const variants=[['zone','Zonas de ataque'],['attacker','Atacantes'],['combo','Combinaciones']];
  const active=variants.some(x=>x[0]===filters.summaryTab)?filters.summaryTab:'attacker';
  return `<article class="vc193161-card vc193195-dist-summary"><div class="vc193161-section-title"><h4>Desglose de distribución</h4><span>Selecciona una fila para filtrar sus acciones</span></div><div class="vc193195-dist-tabs" role="group" aria-label="Tabla estadística complementaria">${variants.map(([k,label])=>`<button type="button" data-vc193195-summary-tab="${k}" aria-pressed="${active===k}">${label}</button>`).join('')}</div>${breakdown(entries,active,filters)}</article>`;
 }

 // Each displayed cross-table cell has precise, replayable evidence. Neither
 // team nor rally identity is inferred from the table dimensions.
 const MATRIX_TABS=[
  ['zones','Llamadas × zona de ataque'],['attackers','Llamadas × atacante'],
  ['tempo','Llamadas × tempo'],['combo','Llamadas × combinación'],
  ['setterRotation','Colocador × rotación'],['receptionZone','Recepción × ataque']
 ];
 const MATRIX_SPECS={
  zones:{row:e=>e.callCode,col:e=>e.attack&&e.attackZone?'Z'+e.attackZone:'',fixed:['Z4','Z3','Z2','Z5','Z6','Z1'],rowLabel:'Llamada K',colLabel:'origen de ataque'},
  attackers:{row:e=>e.callCode,col:e=>e.attacker,rowLabel:'Llamada K',colLabel:'atacante'},
  tempo:{row:e=>e.callCode,col:e=>e.tempo,rowLabel:'Llamada K',colLabel:'tempo de colocación'},
  combo:{row:e=>e.callCode,col:e=>e.combo,rowLabel:'Llamada K',colLabel:'combinación'},
  setterRotation:{row:e=>e.setter,col:e=>e.rotation?'P'+e.rotation:'',fixed:['P1','P6','P5','P4','P3','P2'],rowLabel:'Colocador',colLabel:'rotación'},
  receptionZone:{row:e=>e.phase==='reception'?e.receptionEval:'',col:e=>e.attack&&e.attackZone?'Z'+e.attackZone:'',fixed:['Z4','Z3','Z2','Z5','Z6','Z1'],rowLabel:'Recepción R',colLabel:'origen de ataque'}
 };
 function matrixModel(entries,kind){
  const spec=MATRIX_SPECS[kind]||MATRIX_SPECS.zones;
  const pairs=entries.filter(e=>val(spec.row(e))&&val(spec.col(e)));
  const rows=unique(pairs.map(spec.row)),cols=spec.fixed||unique(pairs.map(spec.col));
  const byRow=rows.map(key=>{
   const all=entries.filter(e=>val(spec.row(e))===key),known=all.filter(e=>val(spec.col(e)));
   return {key,all,known,cells:cols.map(column=>({column,list:known.filter(e=>val(spec.col(e))===column)}))};
  });
  return {kind,spec,pairs,rows:byRow,cols,uncoded:entries.length-pairs.length};
 }
 function focusEntries(entries,focus){
  if(!focus||typeof focus!=='object')return entries;
  const kind=val(focus.kind),spec=MATRIX_SPECS[kind];
  if(!spec)return entries;
  return entries.filter(e=>(!focus.row||val(spec.row(e))===focus.row)&&(!focus.col||val(spec.col(e))===focus.col));
 }
 function focusLabel(f){
  if(!f||!MATRIX_SPECS[f.kind])return '';
  return `${MATRIX_TABS.find(x=>x[0]===f.kind)?.[1]||'Tabla'} · ${f.row||'Todos'}${f.col?' → '+f.col:''}`;
 }
 function matrixTable(entries,kind,focus){
  const model=matrixModel(entries,kind),title=MATRIX_TABS.find(x=>x[0]===kind)?.[1]||'Tabla';
  const body=model.rows.map(row=>{
   const main=metrics(row.all);const known=row.known.length;
   const active=focus?.kind===kind&&focus.row===row.key&&!focus.col;
   const cells=model.cols.map(c=>{
    const item=row.cells.find(x=>x.column===c),n=item.list.length,m=metrics(item.list);
    const pressed=focus?.kind===kind&&focus.row===row.key&&focus.col===c;
    return `<td><button type="button" class="vc193193-matrix-value ${pressed?'is-active':''}" data-vc193161-matrix-kind="${esc(kind)}" data-vc193161-matrix-row="${esc(row.key)}" data-vc193161-matrix-col="${esc(c)}" aria-pressed="${pressed}" title="Ver ${n} secuencias verificables: ${esc(row.key)} / ${esc(c)}"><b>${n}</b><small>${fmt(pct(n,known))}</small></button></td>`;
   }).join('');
   return `<tr><th><button type="button" data-vc193161-matrix-kind="${esc(kind)}" data-vc193161-matrix-row="${esc(row.key)}" aria-pressed="${active}">${esc(row.key)}</button></th><td>${row.all.length}</td><td>${known}</td>${cells}<td>${fmt(pct(row.all.length,entries.length))}</td><td>${fmt(main.eff)}</td></tr>`;
  }).join('');
  const head=model.cols.map(v=>`<th>${esc(v)}</th>`).join('');
  return `<section class="vc193161-card vc193193-cross-table" aria-label="${esc(title)}"><div class="vc193161-section-title"><h4>${esc(title)}</h4><span>${model.pairs.length} parejas codificadas · ${model.uncoded} sin datos cruzados</span></div>
   <div class="vc193161-table"><table><thead><tr><th>${esc(model.spec.rowLabel)}</th><th>Sec.</th><th>Con ${esc(model.spec.colLabel)}</th>${head}<th>Uso</th><th>EFF A</th></tr></thead><tbody>${body||`<tr><td colspan="${model.cols.length+5}">No hay datos codificados para este cruce.</td></tr>`}</tbody></table></div>
   <p class="vc193161-hint">Celdas: número de secuencias y porcentaje respecto a las secuencias con ${esc(model.spec.colLabel)} en esa fila. Uso = porcentaje sobre el filtro general; EFF A = (# − = − /) / ataques evaluados. Pulsa cualquier celda para ver los rallies asociados.</p></section>`;
 }
 function matrixTabs(active){return `<div class="vc193193-matrix-tabs" role="tablist" aria-label="Desgloses de distribución">${MATRIX_TABS.map(([key,name])=>`<button type="button" role="tab" aria-selected="${active===key}" data-vc193161-matrix-tab="${key}" class="${active===key?'is-active':''}">${esc(name)}</button>`).join('')}</div>`;}

 const DV_TYPES=[['F','Delantero / Front'],['C','Central / Middle'],['B','Zaguero / Back'],['P','Pipe'],['S','Ataque del colocador']];
 function attackTypes(entries){const withType=entries.filter(e=>e.attackType),total=withType.length;
  return `<div class="vc193161-call-types"><h4>Opciones ofensivas explícitas (F / C / B / P / S)</h4><div class="vc193161-types">${DV_TYPES.map(([key,label])=>{const n=withType.filter(e=>e.attackType===key).length;return `<button type="button" data-vc193161-type="${key}" aria-label="${esc(label)}: ${n} acciones"><strong>${key}</strong><b>${n}</b><small>${fmt(pct(n,total))}</small></button>`;}).join('')}</div><p class="vc193161-hint">${total} ataques con tipo F/C/B/P/S codificado; ${entries.length-total} sin ese detalle. No se asigna un tipo basándose solo en la zona de ataque.</p></div>`;}
 function callsView(entries,filters){
  const calls=group(entries,e=>e.callCode||'Sin llamada'),known=entries.filter(e=>e.callCode),grouped=group(known,e=>e.callCode),showCombined=filters.callLayout==='both'||filters.callLayout==='combined',showIndividual=filters.callLayout==='both'||filters.callLayout==='perCall';
  return `<section class="vc193161-calls"><div class="vc193161-band"><div><strong>DISTRIBUCIÓN POR LLAMADAS DEL COLOCADOR</strong><small>Llamadas K registradas en la acción E · agrupadas por llamada, zona y atacante</small></div><span>${known.length}/${entries.length} con llamada</span></div>
   <div class="vc193161-call-main">${showCombined?`<article class="vc193161-card"><h4>Conjunto de llamadas codificadas</h4>${court(known,filters)}${attackTypes(known)}${breakdown(known,filters.group==='setterTarget'?'setterTarget':'zone',filters)}</article>`:''}<article class="vc193161-card"><h4>Llamadas registradas</h4><div class="vc193161-table"><table><thead><tr><th>Llamada</th><th>E</th><th>Uso</th><th>A</th><th>EFF</th></tr></thead><tbody>${calls.map(g=>`<tr><td>${g.key!=='Sin llamada'?`<button type="button" data-vc193161-call="${esc(g.key)}">${esc(g.key)}</button>`:esc(g.key)}</td><td>${g.metrics.n}</td><td>${fmt(pct(g.metrics.n,entries.length))}</td><td>${g.metrics.attack}</td><td>${fmt(g.metrics.eff)}</td></tr>`).join('')}</tbody></table></div><p class="vc193161-hint">Sin llamada no se asigna a K0 ni a un código predeterminado. Los movimientos de los centrales solo se pueden dibujar si se registran explícitamente.</p></article></div>
   ${showIndividual?`<details class="vc193193-optional-courts"><summary>Desplegar pistas individuales por llamada</summary><div class="vc193161-call-grids">${grouped.slice(0,24).map(g=>`<article class="vc193161-call-card"><div><button type="button" data-vc193161-call="${esc(g.key)}"><strong>${esc(g.key)}</strong></button><span>${g.metrics.n} · EFF ${fmt(g.metrics.eff)}</span></div>${court(g.list,filters,true)}</article>`).join('')||'<p class="vc193161-empty">No se han codificado llamadas del colocador. Añádelas desde Scouting Editor Pro.</p>'}</div></details>`:''}
   <section class="vc193193-matrix-section"><div class="vc193161-band"><div><strong>TABLAS CRUZADAS · DISTRIBUCIÓN REAL</strong><small>Llamadas, zonas, colocadores, rotaciones y recepción</small></div></div>${matrixTabs(filters.matrixTab)}${matrixTable(entries,filters.matrixTab,filters.focus)}</section>
   <p class="vc193161-hint">El catálogo de movimientos/recorridos del central de Data Volley no está contenido en estos contactos; no se crean dibujos ficticios. Selecciona una llamada o zona para acceder a sus rallies.</p></section>`;
 }
 function evidence(rallies){return `<aside class="vc19310-panel vc19310-evidence vc193161-evidence"><div class="vc19310-panelhead"><strong>RALLIES DE LA SELECCIÓN</strong><span>${rallies.length} jugadas</span></div><div class="vc19310-rallies">${rallies.slice(-80).reverse().map(r=>`<div class="vc193161-evidence-row"><button type="button" class="vc19310-rally" data-vc19310-rally="${esc(r.key)}"><b>S${r.set} · #${r.index}</b><span>${r.winner==='ours'?'Punto propio':r.winner==='opponent'?'Punto rival':'Sin resultado'}</span></button><button type="button" data-vc193161-video-rally="${esc(r.key)}" title="Abrir este rally en Video Analysis">Vídeo</button></div>`).join('')||'<p class="vc193161-hint">Ningún rally coincide con los filtros.</p>'}</div><div class="vc19310-video-box"><p data-vc19310-detail>Selecciona un rally para consultar sus acciones y el vídeo asociado.</p><button type="button" data-vc19310-command="play" disabled>Abrir rally en vídeo</button><button type="button" data-vc193161-action="video-workspace">Ir a Video Analysis</button></div></aside>`;}
 function guidance(){return `<details class="vc193161-guide"><summary>Guía rápida · ¿cómo funciona este análisis?</summary><ol><li>Selecciona un partido, equipo, set y fase en los filtros generales de Análisis; usa Más filtros para criterios adicionales.</li><li>En <b>Consecutiva</b>, compara P1–P6 y lee cada ataque en orden real. La letra R indica calidad de recepción previa solo cuando existe un contacto R comprobable.</li><li>Elige set, K1/K2, colocador, calidad R, tempo y rotación. Pulsa Rally para seleccionar la jugada original o Vídeo para abrirla directamente en Video Analysis si hay grabación.</li><li>En <b>Sobre bases</b>, examina códigos K explícitos, los ataques asociados y las seis matrices cruzadas. Pulsa una celda para filtrar solo sus rallies. Agrupa por origen del ataque, o por destino E si está codificado.</li><li>El botón Exportar secuencias CSV descarga los filtros generales y, si existe, la selección de celda. Las acciones sin campo de origen, llamada o valoración quedan identificadas como incompletas; los porcentajes usan denominadores visibles.</li><li>Para corregir un dato, entra en Scouting Editor Pro, guarda y vuelve a actualizar Análisis. No edites resultados desde esta vista.</li></ol><p>Manual extendido incluido: GUIA_DISTRIBUTION_INTELLIGENCE_V19.3.16.3.md.</p></details>`;}
 function filtersHtml(entries,f){const o=unique(entries.map(e=>e.setter)),a=unique(entries.map(e=>e.attacker)),tempo=unique(entries.map(e=>e.tempo)),combo=unique(entries.map(e=>e.combo)),calls=unique(entries.map(e=>e.callCode));
  const main=`${selectTag('Set','set',unique(entries.map(e=>e.set)).map(x=>[x,'Set '+x]),f)}${selectTag('Fase K1/K2','sideout',[['K1','K1 · recepción'],['K2','K2 · fase de saque']],f)}${selectTag('Rotación','rotation',[...[1,2,3,4,5,6].map(x=>[String(x),'P'+x]),['unknown','Rotación desconocida']],f)}${selectTag('Tipo de secuencia','phase',[['reception','Tras recepción'],['transition','Tras defensa (transición)'],['unknown','Sin fase identificable']],f,'Todas')}${selectTag('Colocador','setter',o,f)}${selectTag('Calidad recepción','reception',['#','+','!','-','/','='],f)}`;
  const extra=`${selectTag('Tempo E','tempo',tempo,f)}${selectTag('Atacante','attacker',a,f)}${selectTag('Combinación','combo',combo,f)}${selectTag('Llamada K','call',calls,f)}${selectTag('Tipo F/C/B/P/S','attackType',DV_TYPES,f)}`;
  return `<div class="vc193161-tabs" role="group" aria-label="Tipo de distribución">${[['consecutive','Distribución consecutiva'],['calls','Distribución sobre bases · Llamadas del colocador']].map(([k,t])=>`<button type="button" data-vc193161-mode="${k}" aria-pressed="${f.mode===k}" class="${f.mode===k?'is-current':''}">${t}</button>`).join('')}</div>
   <div class="vc193161-filter-wrap"><div class="vc193161-toolbar">${main}<button type="button" data-vc193161-action="clear">Limpiar filtros</button></div><details class="vc193161-advanced" ${f.advanced?'open':''}><summary>Más filtros · tempo, atacante, combinación, llamadas y tipo</summary><div class="vc193161-toolbar vc193161-toolbar-extra">${extra}</div></details></div>`;
 }
 function render({space,ctx,projection,state}){
  if(space!=='distribution')return null;
  const f=ensureState(state),all=makeEntries(projection,ctx.team),selected=select(all,f),drilled=focusEntries(selected,f.focus),cov=coverage(selected),stat=metrics(selected);
  const allByRally=new Map(arr(projection.base.rallies).map(r=>[r.key,r]));
  const keys=new Set(drilled.map(e=>e.rallyKey));const rallies=[...keys].map(k=>allByRally.get(k)).filter(Boolean);
  const config=`<div class="vc193161-options">${selectTag('Agrupar pista','group',[['zone','Origen del ataque'],['setterTarget','Destino de colocación']],f)}${f.mode==='calls'?selectTag('Vista de llamadas','callLayout',[['both','Conjunta + por llamada'],['combined','Pista conjunta'],['perCall','Pistas individuales']],f):''}<label class="vc193161-check"><input type="checkbox" data-vc193161-toggle="flip" ${f.flip?'checked':''}/> Girar pista 180°</label><button type="button" data-vc193161-action="export">Exportar secuencias CSV</button><button type="button" data-vc193161-action="guide">${f.help?'Ocultar':'Mostrar'} ayuda</button></div>`;
  const html=`<div class="vc193161-root vc193193-redesign"><div class="vc193161-head"><div><small>VOLLEY COACH PRO · V${VERSION}</small><h3>Distribución táctica del colocador</h3><p>Distribución consecutiva y sobre bases · datos vinculados a rallies reales</p></div><span class="vc193161-readonly">SOLO LECTURA · DATOS REALES</span></div>
   ${filtersHtml(all,f)}${config}${f.focus?`<div class="vc193193-focus"><span><b>Rallies de la celda:</b> ${esc(focusLabel(f.focus))} · ${drilled.length} secuencias</span><button type="button" data-vc193161-action="focus-clear">Mostrar todos</button></div>`:''}<div class="vc193161-metrics"><div><small>Colocaciones</small><strong>${stat.n}</strong><span>${all.length} antes del filtro local</span></div><div><small>Ataques relacionados</small><strong>${stat.attack}</strong><span>${cov.withOrigin} con origen A</span></div><div><small>Kill de ataque</small><strong>${fmt(stat.kill)}</strong><span>${stat.kills}/${stat.rated} evaluados</span></div><div><small>Eficiencia ofensiva</small><strong>${fmt(stat.eff)}</strong><span>(# − = − /) / ${stat.rated} evaluados</span></div><div><small>Llamadas explícitas</small><strong>${cov.withCall}</strong><span>${cov.withoutCall} sin codificar</span></div></div>
   <div class="vc193161-main"><div class="vc193161-content">${f.mode==='consecutive'?consecutive(selected,f):callsView(selected,f)}<div class="vc193161-bottom ${f.mode==='calls'?'is-call-details':''}">${f.mode==='consecutive'?`<article class="vc193161-card"><h4>${f.group==='setterTarget'?'Distribución por destino de E':'Distribución por origen real de A'}</h4>${court(selected,f)}${breakdown(selected,f.group==='setterTarget'?'setterTarget':'zone',f)}</article>`:''}${compactSummary(selected,f)}</div>${f.help?guidance():''}<p class="vc193161-disclaimer">No se atribuyen contactos a otro equipo ni se infieren trayectorias, llamada K, origen de ataque, calidad de recepción o marcador. El movimiento del central requiere un catálogo de recorridos codificados que no está en este archivo.</p></div>${evidence(rallies)}</div></div>`;
  return {html,rallies};
 }
 function csvEscape(x){let s=val(x);if(/^[\s\x00-\x1f]*[=+\-@]/.test(s)&&!/^[-+]?\d+(?:[.,]\d+)?$/.test(s.trim()))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
 function toCSV(entries){const head=['Set','Rally','Rotacion','Equipo','Fase K1/K2','Fase comprobada','Colocador','Codigo E','Llamada K','Destino E','Tempo','Recepcion','Codigo R','Atacante','Codigo A','Origen A','Combinacion','Tipo F/C/B/P/S','Valoracion A','Marca scouting ms','Resultado registrado'];
  const rows=entries.map(e=>[e.set,e.rallyIndex,e.rotation||'',e.team,e.sideout,e.phase,e.setter,e.setterCode,e.callCode,e.setterTarget?'Z'+e.setterTarget:'',e.tempo,e.receptionEval,e.receptionCode,e.attacker,e.attackCode,e.attackZone?'Z'+e.attackZone+(e.attackQuadrant||''):'',e.combo,e.attackType,e.attackEval,e.scoutMs??'',e.winner||'']);
  return '\ufeff'+[head,...rows].map(line=>line.map(csvEscape).join(';')).join('\r\n');}
 function exportCSV(win,data,filename){if(!win?.Blob||!win.URL?.createObjectURL)return false;const blob=new win.Blob([data],{type:'text/csv;charset=utf-8'}),url=win.URL.createObjectURL(blob),a=win.document.createElement('a');a.href=url;a.download=filename;win.document.body.appendChild(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),1500);return true;}
 function handleClick({button,state,ctx,projection,win,status}){
  const ds=button?.dataset||{},f=ensureState(state),summaryTab=ds.vc193195SummaryTab,mode=ds.vc193161Mode,videoRally=ds.vc193161VideoRally,cmd=ds.vc193161Action,zone=ds.vc193161Zone,rotation=ds.vc193161Rotation,call=ds.vc193161Call,attacker=ds.vc193161Attacker,combo=ds.vc193161Combo,attackType=ds.vc193161Type,matrixTab=ds.vc193161MatrixTab,matrixKind=ds.vc193161MatrixKind,matrixRow=ds.vc193161MatrixRow,matrixCol=ds.vc193161MatrixCol;
  if(![summaryTab,mode,cmd,zone,rotation,call,attacker,combo,attackType,videoRally,matrixTab,matrixKind].some(x=>x!==undefined))return {handled:false};
  if(summaryTab!==undefined){if(['zone','attacker','combo'].includes(summaryTab))f.summaryTab=summaryTab;return {handled:true,repaint:true};}
  if(videoRally!==undefined)return {handled:true,navigateVideo:videoRally};
  if(matrixTab!==undefined){if(MATRIX_SPECS[matrixTab]){f.matrixTab=matrixTab;f.focus=null;}return {handled:true,repaint:true};}
  if(matrixKind!==undefined){const next={kind:matrixKind,row:val(matrixRow),col:val(matrixCol)};f.focus=f.focus?.kind===next.kind&&f.focus?.row===next.row&&f.focus?.col===next.col?null:next;return {handled:true,repaint:true};}
  if(mode!==undefined){if(['consecutive','calls'].includes(mode))f.mode=mode;f.zone='';return {handled:true,repaint:true};}
  if(zone!==undefined){f.zone=f.zone===zone?'':zone;f.focus=null;return {handled:true,repaint:true};}
  if(rotation!==undefined){f.rotation=f.rotation===rotation?'':rotation;f.focus=null;return {handled:true,repaint:true};}
  if(call!==undefined){f.call=f.call===call?'':call;f.focus=null;return {handled:true,repaint:true};}
  if(attacker!==undefined){f.attacker=f.attacker===attacker?'':attacker;f.focus=null;return {handled:true,repaint:true};}
  if(combo!==undefined){f.combo=f.combo===combo?'':combo;f.focus=null;return {handled:true,repaint:true};}
  if(attackType!==undefined){f.attackType=f.attackType===attackType?'':attackType;f.focus=null;return {handled:true,repaint:true};}
  if(cmd==='clear'){Object.assign(f,{...DEFAULT,mode:f.mode});return {handled:true,repaint:true};}
  if(cmd==='focus-clear'){f.focus=null;return {handled:true,repaint:true};}
  if(cmd==='guide'){f.help=!f.help;return {handled:true,repaint:true};}
  if(cmd==='video-workspace'){win?.VC_PRO_ANALYSIS_19310_STATE?.show?.('video');return {handled:true};}
  if(cmd==='export'){
   const records=focusEntries(select(makeEntries(projection,ctx.team),f),f.focus),out=exportCSV(win,toCSV(records),'volley-coach-distribution-v19.3.19.3.csv');
   status?.(out?'Distribución exportada a CSV.':'No se pudo exportar el archivo CSV.');return {handled:true};
  }
  return {handled:false};
 }
 function handleChange({target,state}){const k=target?.dataset?.vc193161Filter,toggle=target?.dataset?.vc193161Toggle;
  if(k===undefined&&toggle===undefined)return false;const f=ensureState(state);
  if(k!==undefined&&Object.prototype.hasOwnProperty.call(DEFAULT,k)){
   f[k]=target.value;f.focus=null;
   if(k==='group')f.zone='';
  }else if(toggle==='flip')f.flip=!!target.checked;
  return true;
 }
 return Object.freeze({VERSION,DEFAULT,ensureState,preceding,makeEntries,select,metrics,group,coverage,readScore,consecutive,court,callsView,matrixModel,matrixTable,focusEntries,toCSV,render,handleClick,handleChange});
});

/* VC20718_SOURCE_END:198-vc193161-distribution-intelligence.js */
