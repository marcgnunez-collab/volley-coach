/* Volley Coach V20.2.1 · Scouting Speed Pro, with V20.5.32 typed draft bridge.
 * An input-only enhancement to the existing code entry fields and court.
 * Never submits actions, changes points, saves matches or writes to cloud.
 */
(function(root,factory){
 'use strict';
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root){
  if(root.VC_SCOUT_SPEED_2021)return;
  root.VC_SCOUT_SPEED_2021=api;
  if(root.document?.readyState==='loading')root.document.addEventListener('DOMContentLoaded',api.boot,{once:true});
  else api.boot();
 }
})(typeof window!=='undefined'?window:null,function(root){
 'use strict';
 const VERSION='20.2.1';
 const SKILLS=Object.freeze([['S','Saque'],['R','Recepción'],['E','Colocación'],['A','Ataque'],['B','Bloqueo'],['D','Defensa'],['F','Freeball'],['C','Control']]);
 const EVALS=Object.freeze(['#','+','!','-','/','=']);
 const INPUTS=Object.freeze([{input:'v800-code',team:'v800-code-team',number:'v800-code-number',keyboard:'vc1645-direct'},
  {input:'v113-video-code',team:'v113-video-team-select',number:'v113-video-number',keyboard:'vc1645-video'}]);
 const CODE=/^([RA*]?)(\d{1,3})([SREABDFC])?([HMQTUNO~])?([#+!\-/=])?(.*)$/;
 const VALID_START=/^[.:~^@|*%&?$]/;
 const doc=()=>root?.document;
 const byId=id=>doc()?.getElementById(id)||null;
 const text=x=>String(x??'');
 const clean=x=>text(x).trim().toUpperCase().replace(/\s+/g,'');
 const safeHtml=x=>text(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let mounted=false,observer=null,revision=null,codeInputId='',recentIndex=-1,updates=0;
 const draftBridgeStats={accepted:0,classic:0,differences:0,errors:0};
 const stats={skillEdits:0,ratingEdits:0,repeats:0,undos:0,uppercases:0};
 function draftBridge(){
  const api=root?.VC_SCOUT_DRAFT_20532;
  return api?.VERSION==='20.5.32'&&api?.inputOnly===true?api:null;
 }
 // Always compare against the proven V20.2.1 result before using a typed value.
 // If Vite is absent, incomplete or disagrees, the classic input stays intact.
 function typedOrClassic(method,args,legacy){
  const result=legacy(),api=draftBridge();
  if(!api||typeof api[method]!=='function'){draftBridgeStats.classic++;return result;}
  try{
   const candidate=api[method](...args);
   if(JSON.stringify(candidate)===JSON.stringify(result)){
    draftBridgeStats.accepted++;return candidate;
   }
   draftBridgeStats.differences++;
  }catch(_){draftBridgeStats.errors++;}
  draftBridgeStats.classic++;return result;
 }
 function parseHeadLegacy(raw){
  const code=clean(raw),m=code.match(CODE);
  if(!m)return null;
  // Never rewrite unknown/malformed text following the recognized header.
  if(m[6]&&!VALID_START.test(m[6])&&!(m[5]&&(m[4]||/[A*]/.test(m[1])||/^[1-9]/.test(m[6]))))return null;
  return {code,side:m[1],number:m[2],skill:m[3],rating:m[5],tail:m[6],...(m[4]?{hitType:m[4]}:{})};
 }
 function contextPrefixLegacy(context){
  const number=text(context?.number||'').trim();
  if(!/^\d{1,3}$/.test(number))return null;
  if(context?.team!=='ours'&&context?.team!=='opponent')return null;
  return (context.team==='opponent'&&number.length<=2?'A':context.team==='opponent'?'R':'')+number;
 }
 function applySkillLegacy(raw,skill,context){
  if(!SKILLS.some(x=>x[0]===skill))return null;
  const code=clean(raw);
  if(!code){const prefix=contextPrefixLegacy(context);return prefix?prefix+skill:null;}
  const head=parseHeadLegacy(code);if(!head)return null;
  return head.side+head.number+skill+(head.skill===skill?head.hitType||'':'')+(head.rating||'')+head.tail;
 }
 function applyRatingLegacy(raw,rating){
  if(!EVALS.includes(rating))return null;
  const head=parseHeadLegacy(raw);if(!head||!head.skill)return null;
  return head.side+head.number+head.skill+(head.hitType||'')+rating+head.tail;
 }
 function cycleRatingLegacy(raw,step=1){
  const head=parseHeadLegacy(raw);if(!head||!head.skill)return null;
  const i=EVALS.indexOf(head.rating);
  const next=EVALS[(i+(step>0?1:EVALS.length-1)+EVALS.length)%EVALS.length];
  return applyRatingLegacy(raw,next);
 }
 function recentCodesLegacy(match,limit=8){
  if(!match)return [];
  const result=[];
  const collect=list=>{
   for(let i=(Array.isArray(list)?list.length:0)-1;i>=0&&result.length<limit;i--){
    const code=clean(list[i]?.code);
    if(code.length<=140&&parseHeadLegacy(code)?.skill&&!result.includes(code))result.push(code);
   }
  };
  collect(match.liveRally?.actions);
  const sets=Array.isArray(match.sets)?match.sets:[];
  for(let si=sets.length-1;si>=0&&result.length<limit;si--){
   const rallies=Array.isArray(sets[si]?.rallies)?sets[si].rallies:[];
   for(let ri=rallies.length-1;ri>=0&&result.length<limit;ri--)collect(rallies[ri]?.actions);
  }
  return result;
 }
 function parseHead(raw){return typedOrClassic('parseHead',[raw],()=>parseHeadLegacy(raw));}
 function applySkill(raw,skill,context){return typedOrClassic('applySkill',[raw,skill,context],()=>applySkillLegacy(raw,skill,context));}
 function applyRating(raw,rating){return typedOrClassic('applyRating',[raw,rating],()=>applyRatingLegacy(raw,rating));}
 function cycleRating(raw,step=1){return typedOrClassic('cycleRating',[raw,step],()=>cycleRatingLegacy(raw,step));}
 function recentCodes(match,limit=8){return typedOrClassic('recentCodes',[match,limit],()=>recentCodesLegacy(match,limit));}
 function getMatch(){try{return root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||root?.VC_SCOUT_REPORT_BRIDGE?.getActive?.()||null}catch(_){return null}}
 // V21.2.11 · Match-local Data Volley attack vocabulary. The native parser
 // remains the only authority for actions; this catalog only expands shorthand.
 const catalogTypes='HMQTUNO',catalogLimit=100;
 const catalogReserved=/^[SREABDFC][HMQTUNO]$/;
 const catalogPattern=/^([*A]?)(\d{1,2})([A-Z][A-Z0-9])([#+!\-/=])([1-9][A-D]?)?$/;
 const catalogExample='X5;Tenso por 4;T;4;F\nX1;Primer tiempo;Q;3;C\nVP;Pipe alto;H;8;P';
 function parseCatalog(raw){
  const rows=[],seen=new Set();
  for(const [i,line] of String(raw??'').split(/\r?\n/).entries()){
   if(!line.trim())continue;
   const fields=line.split(';').map(s=>s.trim());
   const [key,label,type,zone,target='']=fields;
   const code=(key||'').toUpperCase(),hit=(type||'').toUpperCase(),side=target.toUpperCase();
   const error=message=>({error:`Línea ${i+1}: ${message}.`});
   if(fields.length<4||fields.length>5||! /^[A-Z][A-Z0-9]$/.test(code)||catalogReserved.test(code))return error('código de dos caracteres (letra inicial), no reservado');
   if(seen.has(code))return error('código duplicado '+code);
   if(!label||label.length>80||/[\u0000-\u001f]/.test(label))return error('descripción de 1–80 caracteres');
   if(hit.length!==1||!catalogTypes.includes(hit))return error('tipo H/M/Q/T/U/N/O');
   if(!/^[1-9]$/.test(zone)||! /^(?:[FCBPS])?$/.test(side))return error('zona 1–9 y objetivo opcional F/C/B/P/S');
   if(rows.length>=catalogLimit)return error('máximo '+catalogLimit+' combinaciones');
   seen.add(code);rows.push({code,label,type:hit,zone,target:side});
  }
  return {rows};
 }
 function formatCatalog(rows){return rows.map(r=>[r.code,r.label,r.type,r.zone,r.target].join(';')).join('\n');}
 function catalogKey(match,side){
  const id=String(match?.id??'');if(!id||!['ours','opponent'].includes(side))return null;
  return 'vc231-attack-catalog:'+encodeURIComponent(id)+':'+side;
 }
 function readCatalog(match,side){
  const key=catalogKey(match,side);if(!key)return {error:'Selecciona un partido.'};
  try{const store=root?.localStorage;if(!store)return {error:'Almacenamiento local no disponible.'};return parseCatalog(store.getItem(key)||'');}
  catch(_){return {error:'No se puede leer el catálogo local.'};}
 }
 function saveCatalog(match,side,raw){
  const key=catalogKey(match,side),parsed=parseCatalog(raw);if(parsed.error)return parsed;
  if(!key)return {error:'Selecciona un partido.'};
  try{const store=root?.localStorage;if(!store)throw Error('storage');store.setItem(key,formatCatalog(parsed.rows));return parsed;}
  catch(_){return {error:'No se ha podido guardar el catálogo local.'};}
 }
 function expandCatalogCode(raw,match){
  const m=clean(raw).match(catalogPattern);if(!m||catalogReserved.test(m[3]))return null;
  const [,prefix,number,key,grade,dest='']=m;
  if(Number(number)<1)return {error:'Dorsal inválido en combinación.'};
  const side=prefix==='A'?'opponent':'ours',catalog=readCatalog(match,side);
  if(catalog.error)return catalog;
  const row=catalog.rows.find(r=>r.code===key);
  if(!row)return {error:`Combinación ${key} no definida para ${side==='ours'?'nuestro equipo':'el rival'}. Abre Combinaciones DV.`};
  return {code:(prefix==='A'?'a':'*')+number.padStart(2,'0')+'A'+row.type+grade+row.code+row.zone+dest,
   input:(prefix==='A'?'a':prefix)+number+key+grade+dest,row:{...row}};
 }
 // A K call is a tactical declaration, not a phase or a new contact.
 function withSetterCall(raw,call){
  const key=clean(call);if(!/^K[0-9]$/.test(key))return null;
  const m=clean(raw).match(/^([*AR]?)(\d{1,2})E([HMQTUNO~]?)([#+!\-/=])(?:K[0-9])?$/);
  if(!m||Number(m[2])<1)return null;
  return (m[1]==='A'||m[1]==='R'?'a':m[1]||'*')+m[2].padStart(2,'0')+'E'+m[3]+m[4]+key;
 }
 function prepareSetterCall(){
  const target=selectedTarget(),input=target&&byId(target.input),call=byId('vc232-call')?.value;
  const code=withSetterCall(input?.value,call);
  if(!code){notify('Escribe primero una colocación E con dorsal y valoración (ej. 3EQ+). Si tiene campos avanzados, edítalos sin sobrescribirlos.','warning');return false;}
  return setDraft(target,code,'Llamada '+call);
 }
 function active(){return !!byId('scout-match-mode')?.classList?.contains('active')}
 function isFinished(){return getMatch()?.status==='finished'}
 function focusedTarget(){return INPUTS.find(t=>byId(t.input)===doc()?.activeElement)||null}
 function mode(){return text(byId('v800-shell')?.dataset?.vc52Mode)}
 function visibleField(node){
  if(!node||!node.isConnected||node.disabled||node.readOnly)return false;
  return typeof node.getClientRects==='function'?!!node.getClientRects().length:true;
 }
 function selectedTarget(){
  const focused=focusedTarget();if(focused&&visibleField(byId(focused.input)))return focused;
  const first=mode()==='video'?INPUTS[1]:INPUTS[0],second=mode()==='video'?INPUTS[0]:INPUTS[1];
  return visibleField(byId(first.input))?first:visibleField(byId(second.input))?second:null;
 }
 function contextFor(target){return {team:byId(target.team)?.value,number:byId(target.number)?.value}}
 function canDraft(){return active()&&!!getMatch()&&!isFinished()}
 function notify(message,kind='info'){
  const node=byId('vc2021-status');if(!node)return;
  node.textContent=message;node.dataset.kind=kind;
 }
 function setDraft(target,value,reason){
  if(!target||!canDraft()){notify('Selecciona un partido activo antes de editar un borrador.','warning');return false;}
  const input=byId(target.input);if(!visibleField(input))return false;
  if(value==null){notify('Falta el dorsal o el código todavía no tiene un formato reconocido.','warning');return false;}
  const before=text(input.value);if(before===value){notify('El borrador ya tiene ese valor.');return true;}
  revision={matchId:text(getMatch()?.id),input:target.input,before,after:value};
  input.value=value;
  try{input.focus({preventScroll:true});input.setSelectionRange(value.length,value.length)}catch(_){input.focus?.()}
  input.dispatchEvent(new root.Event('input',{bubbles:true}));
  notify(`${reason} · ${value}. Pulsa Añadir o Enter para registrar.`, 'success');
  refresh();return true;
 }
 function changeSkill(skill){const target=selectedTarget();if(!target)return false;
  const input=byId(target.input);const changed=setDraft(target,applySkill(input?.value,skill,contextFor(target)),'Fundamento '+skill);
  if(changed)stats.skillEdits++;return changed;
 }
 function changeRating(rating){const target=selectedTarget();if(!target)return false;
  const raw=byId(target.input)?.value,short=clean(raw).match(/^([*A]?\d{1,2}[A-Z][A-Z0-9])(?:[#+!\-/=]([1-9][A-D]?)?)?$/);
  const candidate=short?short[1]+rating+(short[2]||''):null;
  const expansion=candidate&&EVALS.includes(rating)?expandCatalogCode(candidate,getMatch()):null;
  const changed=setDraft(target,expansion?.code?candidate:applyRating(raw,rating),'Valoración '+rating);
  if(changed)stats.ratingEdits++;return changed;
 }
 function repeatCode(index=0){const target=selectedTarget();if(!target||!canDraft())return false;
  const codes=recentCodes(getMatch());const code=codes[index];
  if(!code){notify('No hay un código anterior válido en este partido.','warning');return false;}
  const changed=setDraft(target,code,'Código anterior recuperado');
  if(changed){recentIndex=index;stats.repeats++;}return changed;
 }
 function undoDraft(){const target=selectedTarget();const input=target&&byId(target.input);
  if(!canDraft()||!revision||!input||revision.input!==target.input||revision.matchId!==text(getMatch()?.id)||input.value!==revision.after){
   notify('No es posible deshacer: el borrador ha cambiado o pertenece a otro partido.','warning');return false;
  }
  const before=revision.before;revision=null;input.value=before;
  input.dispatchEvent(new root.Event('input',{bubbles:true}));
  try{input.focus({preventScroll:true});input.setSelectionRange(before.length,before.length)}catch(_){input.focus?.()}
  stats.undos++;notify('Última edición del borrador deshecha. No se ha cambiado el scouting.','success');refresh();return true;
 }
 function focusCode(){const target=selectedTarget();const input=target&&byId(target.input);
  if(!input){notify('Abre Código directo o Vídeo + scouting para escribir.','warning');return false;}
  try{input.focus({preventScroll:true})}catch(_){input.focus()}
  return true;
 }
 function focusCourt(){const board=byId('vc1613-board');const key=board?.querySelector?.('[data-zone]');
  if(!visibleField(board)||!key){notify('Abre la pista interactiva para elegir una zona.','warning');return false;}
  try{key.focus({preventScroll:true})}catch(_){key.focus()}
  return true;
 }
 function openMacroConfig(){const target=selectedTarget(),config=target&&byId(target.keyboard)?.querySelector?.('.vc1645-config-toggle');
  if(!config){notify('Abre el panel de código para configurar Alt+1–8.','warning');return false;}
  config.click();return true;
 }
 function markup(){return `<section id="vc2021-dock" class="vc2021-dock" aria-label="Scouting Speed Pro">
   <div class="vc2021-head"><div><strong>SCOUTING SPEED PRO</strong><small>Completar borrador · nunca registra automáticamente</small><small id="vc2021-draft-engine">Borrador clásico (respaldo)</small><small id="vc2021-register-guard">Precondiciones clásicas</small><small id="vc2021-preparation-engine">Preparación nativa</small><small id="vc2021-lexer-engine">Sintaxis nativa</small><small id="vc2021-extensions-engine">Extensiones nativas</small></div>
   <div class="vc2021-head-actions"><button type="button" data-vc2021-command="focus">Foco código</button><button type="button" data-vc2021-command="court">Ir a pista</button><button type="button" data-vc2021-command="macros">Atajos</button></div></div>
   <div class="vc2021-grid"><div class="vc2021-group" role="group" aria-label="Fundamentos rápidos"><span>FUNDAMENTO · <label for="vc229-hit-type">Tipo DV</label> <select id="vc229-hit-type" aria-label="Tipo de golpe Data Volley"><option value="">—</option><option value="H">H · Alto/flotante</option><option value="M">M · Medio/flotante salto</option><option value="Q">Q · Rápido/saque salto</option><option value="T">T · Tenso</option><option value="U">U · Super</option><option value="N">N · Fast</option><option value="O">O · Otro</option></select></span><div>${SKILLS.filter(([id])=>id!=='C').map(([id,label])=>`<button type="button" data-vc2021-skill="${id}" title="${safeHtml(label)} · Solo borrador">${id}</button>`).join('')}</div></div>
   <div class="vc2021-group" role="group" aria-label="Valoraciones rápidas"><span>VALORACIÓN</span><div>${EVALS.map(code=>`<button type="button" data-vc2021-rating="${code}" title="Valorar como ${code} · Solo borrador">${code}</button>`).join('')}</div></div></div>
   <dialog id="vc231-catalog" aria-labelledby="vc231-title"><div class="vc231-editor">
    <header><strong id="vc231-title">Combinaciones de ataque · Data Volley</strong><button type="button" data-vc2021-command="catalog-close" aria-label="Cerrar catálogo">Cerrar</button></header>
    <p>Catálogo local de este partido, independiente para cada equipo. Define códigos antes de utilizarlos.</p>
    <label>Equipo <select id="vc231-side"><option value="ours">Nuestro equipo</option><option value="opponent">Rival</option></select></label>
    <label for="vc231-rows">Código ; descripción ; tipo DV ; origen ; objetivo opcional</label>
    <textarea id="vc231-rows" rows="7" spellcheck="false" maxlength="12000" placeholder="X5;Tenso por 4;T;4;F"></textarea>
    <small>Tipos H/M/Q/T/U/N/O · origen 1–9 · objetivo F delantero, C centro, B atrás, P pipe, S colocador. Los nombres son configurables.</small>
    <div class="vc231-actions"><button type="button" data-vc2021-command="catalog-example">Ejemplos editables</button><button type="button" data-vc2021-command="catalog-save">Guardar catálogo</button></div>
    <label for="vc231-pick">Combinación guardada</label><div class="vc231-actions"><select id="vc231-pick"></select><button type="button" data-vc2021-command="catalog-use">Preparar código</button></div>
    <small>Ej.: 12X5#5D · a12X1+ · añade la valoración y, opcionalmente, el destino. No registra hasta pulsar Añadir/Enter en la consola.</small>
    <p id="vc231-status" role="status" aria-live="polite"></p>
   </div></dialog>
   <div class="vc2021-bottom"><label for="vc232-call" title="Llamada táctica observada, no fase K1/K2">Llamada K</label><select id="vc232-call" aria-label="Llamada del colocador">${Array.from({length:10},(_,i)=>`<option value="K${i}">K${i}</option>`).join('')}</select><button type="button" data-vc2021-command="setter-call">Aplicar K</button><button type="button" data-vc2021-command="catalog-open">Combinaciones DV</button><button type="button" data-vc2021-command="repeat">Repetir último código</button><button type="button" data-vc2021-command="undo">Deshacer borrador</button>
    <span id="vc2021-target">Código directo</span><code id="vc2021-preview">—</code></div>
   <details class="vc2021-sequence" id="vc2021-sequence-check"><summary>Comprobar secuencia de rally · experimental · solo lectura</summary>
    <div class="vc2021-sequence-row"><label for="vc2021-sequence-input">Códigos separados por espacios</label>
    <input id="vc2021-sequence-input" type="text" maxlength="512" autocomplete="off" spellcheck="false" placeholder="a12SM+ 4RM#6 10AH#45D">
    <button type="button" data-vc2021-command="sequence">Comprobar secuencia</button></div>
    <p id="vc2021-sequence-status" role="status" aria-live="polite">Usa a para rival y * opcional para propio. No registra acciones ni aplica puntos.</p>
   </details>
   <p id="vc2021-status" role="status" aria-live="polite">Compuestos DV: 5SQ1.3-5 · a3AQ.4# (bloqueo) · 7AH.12D# (defensa). Enter registra los dos contactos; punto manual.</p>
  </section>`;}
 let catalogMatchId='',catalogSide='ours',catalogDirty=false;
 function catalogStatus(msg){const n=byId('vc231-status');if(n)n.textContent=msg;}
 function catalogCurrent(){const m=getMatch();return String(m?.id??'')===catalogMatchId&&catalogMatchId?m:null;}
 function catalogLoad(){
  const match=catalogCurrent(),result=readCatalog(match,catalogSide),rows=byId('vc231-rows'),pick=byId('vc231-pick');
  if(!rows||!pick)return false;
  rows.value=result.error?'':formatCatalog(result.rows);pick.replaceChildren();
  for(const row of result.rows||[]){const opt=doc().createElement('option');opt.value=row.code;opt.textContent=row.code+' · '+row.label;pick.append(opt);}
  catalogDirty=false;catalogStatus(result.error||`${result.rows.length} combinaciones guardadas.`);return !result.error;
 }
 function catalogOpen(){
  const dialog=byId('vc231-catalog'),match=getMatch();if(!dialog||!canDraft()||!match?.id)return false;
  catalogMatchId=String(match.id);catalogSide='ours';
  const target=selectedTarget(),head=parseHeadLegacy(target&&byId(target.input)?.value);
  if(head?.side==='A'||head?.side==='R'||(!head&&target&&contextFor(target).team==='opponent'))catalogSide='opponent';
  byId('vc231-side').value=catalogSide;catalogLoad();if(!dialog.open)dialog.showModal();return true;
 }
 function catalogSave(){
  const result=saveCatalog(catalogCurrent(),catalogSide,byId('vc231-rows')?.value||'');
  if(result.error){catalogStatus(result.error);return false;}catalogLoad();catalogStatus('Catálogo guardado en este dispositivo.');return true;
 }
 function catalogClose(){if(catalogDirty&&!root.confirm('¿Cerrar sin guardar los cambios del catálogo?'))return false;byId('vc231-catalog')?.close();return true;}
 function catalogUse(){
  if(catalogDirty){catalogStatus('Guarda o descarta los cambios antes de utilizar una combinación.');return false;}
  const match=catalogCurrent(),target=selectedTarget(),input=target&&byId(target.input),result=readCatalog(match,catalogSide);
  const row=result.rows?.find(r=>r.code===byId('vc231-pick')?.value);
  if(!row||!input){catalogStatus(result.error||'Selecciona una combinación y abre un campo de código.');return false;}
  const val=clean(input.value),head=val.match(/^([*AR]?)(\d{1,2})(?:A[HMQTUNO~]?([#+!\-/=])?)?$/);
  const sameSide=head&&((head[1]==='A'||head[1]==='R')===(catalogSide==='opponent'));
  if(val&&(!head||!sameSide)){catalogStatus('El borrador contiene otros datos. Termínalo o límpialo antes.');return false;}
  const context=contextFor(target),number=head?.[2]||(context.team===catalogSide?context.number:'');
  if(!/^\d{1,2}$/.test(number||'')||Number(number)<1){catalogStatus('Selecciona el dorsal de este equipo en la consola.');return false;}
  byId('vc231-catalog').close();return setDraft(target,(catalogSide==='opponent'?'a':'')+number+row.code+(head?.[3]||''),'Combinación '+row.code);
 }
 function checkSequence(){
  const field=byId('vc2021-sequence-input'),status=byId('vc2021-sequence-status');
  if(!field||!status)return false;
  const inspect=draftBridge()?.inspectSequence;
  if(typeof inspect!=='function'){
   status.dataset.state='unavailable';
   status.textContent='El comprobador TypeScript no está disponible. No se ha modificado ningún dato.';
   return false;
  }
  try{
   const result=inspect(field.value);
   if(!result||!['empty','ready','review','invalid'].includes(result.status)||!result.counts||!Array.isArray(result.issues))throw Error('invalid-result');
   status.dataset.state=result.status;
   const summary=result.status==='empty'?'Secuencia vacía.':
    `${result.counts.contacts} contactos · ${result.counts.warnings} avisos · ${result.counts.errors} errores.`;
   status.textContent=summary+' '+result.advice+' '+result.issues.map(item=>item.reason).join(' ');
   return true;
  }catch(_){
   status.dataset.state='unavailable';
   status.textContent='No se ha podido comprobar la secuencia. El scouting original sigue disponible.';
   return false;
  }
 }
 function refresh(){
  if(!mounted||!active())return false;
  const target=selectedTarget(),input=target&&byId(target.input),ready=!!target&&canDraft();
  const dock=byId('vc2021-dock');if(!dock)return false;
  if(target?.input!==codeInputId){codeInputId=target?.input||'';revision=null;recentIndex=-1;}
  dock.dataset.editable=String(ready);
  dock.querySelectorAll?.('[data-vc2021-skill],[data-vc2021-rating],[data-vc2021-command="repeat"],[data-vc2021-command="undo"]').forEach(b=>{
   if(b.dataset.vc2021Command==='undo')b.disabled=!ready||!revision||revision.input!==target?.input||revision.matchId!==text(getMatch()?.id)||revision.after!==input?.value;
   else b.disabled=!ready;
  });
  const val=clean(input?.value);const typeSelect=byId('vc229-hit-type'),head=parseHeadLegacy(val);if(typeSelect){typeSelect.disabled=!ready||!head?.skill||head.side==='R'||head.skill==='C'||head.number.length>2;typeSelect.value=head?.hitType||'';for(const opt of typeSelect.options||[])opt.disabled=!!opt.value&&['S','R'].includes(head?.skill)&&!['H','M','Q'].includes(opt.value);}
  const label=target?.input==='v113-video-code'?'Vídeo + código':'Código directo';
  const preview=byId('vc2021-preview'),at=byId('vc2021-target');
  const engine=byId('vc2021-draft-engine'),typed=!!draftBridge();
  dock.dataset.vc20532Draft=typed?'typescript':'classic';
  if(engine)engine.textContent=typed?'Borrador TypeScript (comprobación de equivalencia)':'Borrador clásico (respaldo)';
  const guard=byId('vc2021-register-guard'),typedGuard=root?.VC_SCOUT_REG_GUARD_20535;
  const hasTypedGuard=typedGuard?.VERSION==='20.5.35'&&typedGuard?.preconditionsOnly===true;
  dock.dataset.vc20535Guard=hasTypedGuard?'typescript':'classic';
  if(guard)guard.textContent=hasTypedGuard?'Precondiciones TypeScript · registro nativo':'Precondiciones clásicas · registro nativo';
  const preparation=byId('vc2021-preparation-engine'),preparationApi=root?.VC_SCOUT_PREPARE_20536;
  const typedPreparation=preparationApi?.VERSION==='20.5.36'&&preparationApi?.nativeOnly===true;
  dock.dataset.vc20536Preparation=typedPreparation?'typescript':'classic';
  const playerResolver=root?.VC_SCOUT_PLAYER_RESOLVER_20540;
  const typedPlayer=playerResolver?.VERSION==='20.5.40'&&playerResolver?.pureOnly===true;
  dock.dataset.vc20540PlayerResolver=typedPlayer?'typescript':'classic';
  const builder=root?.VC_SCOUT_ACTION_BUILDER_20541;
  const typedBuilder=builder?.VERSION==='20.5.41'&&builder?.pureOnly===true;
  dock.dataset.vc20541ActionBuilder=typedBuilder?'typescript':'classic';
  const registerApi=root?.VC_SCOUT_REGISTRATION_20544;
  const typedRegistration=registerApi?.VERSION==='20.5.44'&&registerApi?.pureOnly===true;
  dock.dataset.vc20544Registration=typedRegistration?'typescript':'classic';
  const baseNormalizeApi=root?.VC_SCOUT_ACTION_NORMALIZER_20546;
  const typedBaseNormalize=baseNormalizeApi?.VERSION==='20.5.46'&&baseNormalizeApi?.pureOnly===true;
  dock.dataset.vc20546Normalize=typedBaseNormalize?'typescript':'classic';
  const tacticalApi=root?.VC_SCOUT_TACTICAL_FIELDS_20547;
  const typedTactical=tacticalApi?.VERSION==='20.5.47'&&tacticalApi?.pureOnly===true;
  dock.dataset.vc20547Tactical=typedTactical?'typescript':'classic';
  const advancedApi=root?.VC_SCOUT_ADVANCED_FIELDS_20548;
  const typedAdvanced=advancedApi?.VERSION==='20.5.48'&&advancedApi?.pureOnly===true;
  dock.dataset.vc20548Advanced=typedAdvanced?'typescript':'classic';
  const identityApi=root?.VC_SCOUT_IDENTITY_FIELDS_20549;
  const typedIdentity=identityApi?.VERSION==='20.5.49'&&identityApi?.pureOnly===true;
  dock.dataset.vc20549Identity=typedIdentity?'typescript':'classic';
  const matchVideoApi=root?.VC_SCOUT_MATCH_VIDEO_20550;
  const typedMatchVideo=matchVideoApi?.VERSION==='20.5.50'&&matchVideoApi?.pureOnly===true;
  dock.dataset.vc20550MatchVideo=typedMatchVideo?'typescript':'classic';
  const videoOverlayApi=root?.VC_SCOUT_VIDEO_OVERLAY_20551;
  const typedVideoOverlay=videoOverlayApi?.VERSION==='20.5.51'&&videoOverlayApi?.pureOnly===true;
  dock.dataset.vc20551VideoOverlay=typedVideoOverlay?'typescript':'classic';
  const manualResultApi=root?.VC_SCOUT_MANUAL_RESULT_20552;
  const typedManualResult=manualResultApi?.VERSION==='20.5.52'&&manualResultApi?.pureOnly===true;
  dock.dataset.vc20552ManualResult=typedManualResult?'typescript':'classic';
  const rallyVideoApi=root?.VC_SCOUT_RALLY_VIDEO_20553;
  const typedRallyVideo=rallyVideoApi?.VERSION==='20.5.53'&&rallyVideoApi?.pureOnly===true;
  dock.dataset.vc20553RallyVideo=typedRallyVideo?'typescript':'classic';
  const matchFinalizeApi=root?.VC_SCOUT_MATCH_FINALIZATION_20554;
  const typedMatchFinalize=matchFinalizeApi?.VERSION==='20.5.54'&&matchFinalizeApi?.pureOnly===true;
  dock.dataset.vc20554MatchFinalize=typedMatchFinalize?'typescript':'classic';
  if(preparation)preparation.textContent=typedPreparation
   ?(typedRegistration&&typedBaseNormalize&&typedTactical&&typedAdvanced&&typedIdentity&&typedMatchVideo&&typedVideoOverlay&&typedManualResult&&typedRallyVideo&&typedMatchFinalize?'Registro y estado final del partido · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize&&typedTactical&&typedAdvanced&&typedIdentity&&typedMatchVideo&&typedVideoOverlay&&typedManualResult&&typedRallyVideo?'Registro, tiempos de rally y vídeo · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize&&typedTactical&&typedAdvanced&&typedIdentity&&typedMatchVideo&&typedVideoOverlay&&typedManualResult?'Registro, vídeo y cierre manual · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize&&typedTactical&&typedAdvanced&&typedIdentity&&typedMatchVideo&&typedVideoOverlay?'Registro y vídeo avanzado · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize&&typedTactical&&typedAdvanced&&typedIdentity&&typedMatchVideo?'Registro y vídeo de partido · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize&&typedTactical&&typedAdvanced&&typedIdentity?'Registro, identidad y vídeo · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize&&typedTactical&&typedAdvanced?'Registro y códigos avanzados · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize&&typedTactical?'Registro, recepción y bloqueo · TypeScript · escritura nativa':
     typedRegistration&&typedBaseNormalize?'Registro y normalización · TypeScript · escritura nativa':
     typedRegistration?'Preparación de registro unificada · TypeScript · escritura nativa':
     typedBuilder?'Construcción y jugadores TypeScript · escritura nativa':
     typedPlayer?'Preparación y dorsal TypeScript · escritura nativa':'Preparación TypeScript · parser y escritura nativos')
   :'Preparación nativa (respaldo)';
  const lexer=byId('vc2021-lexer-engine'),lexerApi=root?.VC_SCOUT_LEXER_20537;
  const typedLexer=lexerApi?.VERSION==='20.5.37'&&lexerApi?.syntaxOnly===true;
  const formatApi=root?.VC_SCOUT_CODE_FORMAT_20542;
  const typedFormat=formatApi?.VERSION==='20.5.42'&&formatApi?.pureOnly===true;
  dock.dataset.vc20537Lexer=typedLexer?'typescript':'classic';
  dock.dataset.vc20542Format=typedFormat?'typescript':'classic';
  if(lexer)lexer.textContent=typedLexer
   ?(typedFormat?'Sintaxis, contacto y código TypeScript':'Sintaxis TypeScript · jugadores y escritura nativos')
   :'Sintaxis nativa (respaldo)';
  const extensions=byId('vc2021-extensions-engine'),extensionApi=root?.VC_SCOUT_EXTENSIONS_20538;
  const typedExtensions=extensionApi?.VERSION==='20.5.38'&&extensionApi?.grammarOnly===true;
  const builderApi=root?.VC_SCOUT_CODE_BUILDER_20543;
  const typedBuilderExtensions=builderApi?.VERSION==='20.5.43'&&builderApi?.pureOnly===true;
  dock.dataset.vc20543CodeBuilder=typedBuilderExtensions?'typescript':'classic';
  const metadataApi=root?.VC_SCOUT_ACTION_METADATA_20545;
  const typedMetadata=metadataApi?.VERSION==='20.5.45'&&metadataApi?.pureOnly===true;
  dock.dataset.vc20545ActionMetadata=typedMetadata?'typescript':'classic';
  dock.dataset.vc20538Extensions=typedExtensions?'typescript':'classic';
  const canonicalApi=root?.VC_SCOUT_CANONICAL_20539;
  const hasCanonical=canonicalApi?.VERSION==='20.5.39'&&canonicalApi?.extensionWrappers===1;
  dock.dataset.vc20539Canonical=hasCanonical?'consolidated':'historical';
  if(extensions)extensions.textContent=typedBuilderExtensions&&hasCanonical
   ?(typedMetadata?'Parser, códigos y metadatos · TypeScript':
     'Parser único y generador de códigos único · TypeScript')
   :hasCanonical
    ?(typedExtensions?'Parser de extensiones único · TypeScript':'Parser único · extensiones nativas')
    :(typedExtensions?'Subzonas, conos y modificadores TypeScript':'Extensiones nativas (respaldo)');
  const expansion=val?expandCatalogCode(val,getMatch()):null,display=expansion?.code?val+' → '+expansion.code:(val||'—');
  if(preview&&preview.textContent!==display)preview.textContent=display;
  if(at&&at.textContent!==label)at.textContent=label;
  updates++;return true;
 }
 function click(event){const button=event.target?.closest?.('[data-vc2021-skill],[data-vc2021-rating],[data-vc2021-command]');
  if(!button||!byId('vc2021-dock')?.contains(button)||button.disabled)return;
  if(button.dataset.vc2021Skill)changeSkill(button.dataset.vc2021Skill);
  else if(button.dataset.vc2021Rating)changeRating(button.dataset.vc2021Rating);
  else if(button.dataset.vc2021Command==='focus')focusCode();
  else if(button.dataset.vc2021Command==='court')focusCourt();
  else if(button.dataset.vc2021Command==='macros')openMacroConfig();
  else if(button.dataset.vc2021Command==='repeat')repeatCode();
  else if(button.dataset.vc2021Command==='undo')undoDraft();
  else if(button.dataset.vc2021Command==='sequence')checkSequence();
  else if(button.dataset.vc2021Command==='setter-call')prepareSetterCall();
  else if(button.dataset.vc2021Command==='catalog-open')catalogOpen();
  else if(button.dataset.vc2021Command==='catalog-close')catalogClose();
  else if(button.dataset.vc2021Command==='catalog-save')catalogSave();
  else if(button.dataset.vc2021Command==='catalog-use')catalogUse();
  else if(button.dataset.vc2021Command==='catalog-example'){
   const field=byId('vc231-rows');if(field&&(!field.value.trim()||root.confirm('¿Sustituir el borrador por ejemplos? El catálogo guardado no cambia hasta Guardar.'))){field.value=catalogExample;catalogDirty=true;catalogStatus('Ejemplos de referencia. Revisa y guarda para utilizarlos.');}
  }
 }
 function onInput(event){
  if(event.target?.id==='vc231-rows'){catalogDirty=true;return;}
  if(event.target?.id==='vc231-side'){
   if(catalogDirty&&!root.confirm('¿Cambiar equipo sin guardar los cambios?')){event.target.value=catalogSide;return;}
   catalogSide=event.target.value;catalogLoad();return;
  }
  if(event.target?.id==='vc229-hit-type'){
   const target=selectedTarget(),head=parseHeadLegacy(target&&byId(target.input)?.value),type=event.target.value;
   if(head?.skill&&head.side!=='R'&&head.skill!=='C'&&head.number.length<=2&&/^[HMQTUNO]?$/.test(type)&&(!['S','R'].includes(head.skill)||!type||['H','M','Q'].includes(type))){
    // Do not strip a type from compact advanced notation; keep the explicit empty slot.
    const next=(head.side||'')+head.number+head.skill+(type||'~')+(head.rating||'')+head.tail;
    setDraft(target,next,'Tipo DV '+(type||'sin especificar'));
   }
   return;
  }
  if(event.target?.id==='vc2021-sequence-input'){
   const status=byId('vc2021-sequence-status');
   if(status){status.dataset.state='empty';status.textContent='Secuencia modificada. Pulsa Comprobar secuencia para revisar.';}
   return;
  }
  if(!INPUTS.some(t=>t.input===event.target?.id)||!active())return;
  const input=event.target;
  if(!event.isComposing&&text(input.value)!==text(input.value).toUpperCase()){
   const start=input.selectionStart,end=input.selectionEnd;
   input.value=text(input.value).toUpperCase();
   try{if(start!=null&&end!=null)input.setSelectionRange(start,end)}catch(_){}
   stats.uppercases++;
  }
  if(revision&&revision.input===input.id&&revision.after!==input.value)revision=null;
  refresh();
 }
 function editingOtherField(element){
  return !!element?.closest?.('input:not(#v800-code):not(#v113-video-code),textarea,select,[contenteditable="true"],dialog,[role="dialog"]');
 }
 function onKey(event){
  if(!active()||event.defaultPrevented||event.repeat||event.isComposing||event.ctrlKey||event.metaKey||!event.altKey)return;
  const target=focusedTarget();if(!target||editingOtherField(event.target))return;
  if(event.code==='ArrowUp'){
   const count=recentCodes(getMatch()).length;if(!count||!canDraft())return;
   const next=(recentIndex+1)%count;if(repeatCode(next)){event.preventDefault();event.stopPropagation();}
  }else if(event.code==='Period'){
   const next=cycleRating(byId(target.input)?.value, event.shiftKey?-1:1);
   if(next&&setDraft(target,next,'Valoración rápida')){event.preventDefault();event.stopPropagation();stats.ratingEdits++;}
  }else if(event.code==='Backspace'&&event.shiftKey){
   if(undoDraft()){event.preventDefault();event.stopPropagation();}
  }
 }
 function boot(){
  const matchbar=byId('vc2020-matchbar');if(!matchbar||!byId('scout-match-mode'))return false;
  let dock=byId('vc2021-dock');
  if(!dock){const wrapper=doc().createElement('div');wrapper.innerHTML=markup();dock=wrapper.firstElementChild;
   const bottom=matchbar.querySelector('.vc2020-secondary');
   if(bottom)matchbar.insertBefore(dock,bottom);else matchbar.append(dock);
   dock.addEventListener('click',click);
   byId('vc231-catalog')?.addEventListener('cancel',event=>{event.preventDefault();catalogClose();});
   dock.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&event.target?.id==='vc2021-sequence-input'){
     event.preventDefault();event.stopPropagation();checkSequence();
    }
   });
  }
  if(!mounted){
   mounted=true;
   doc().addEventListener('input',onInput,true);
   doc().addEventListener('keydown',onKey,true);
   // Escape closes the catalog first, before the document-level theater shortcut.
   root.addEventListener?.('keydown',event=>{if(event.key==='Escape'&&byId('vc231-catalog')?.open){event.preventDefault();event.stopPropagation();catalogClose();}},true);
   for(const id of ['v800-code','v113-video-code'])byId(id)?.addEventListener('focus',refresh);
   doc().addEventListener('vc:matchstatechange',refresh);
   root.addEventListener?.('vc:matchstatechange',refresh);
   if(root.MutationObserver){
    observer=new root.MutationObserver(refresh);
    const shell=byId('v800-shell'),view=byId('scout-match-mode');
    if(shell)observer.observe(shell,{attributes:true,attributeFilter:['data-vc52-mode']});
    if(view)observer.observe(view,{attributes:true,attributeFilter:['class']});
   }
  }
  refresh();return true;
 }
 function diagnostics(){return {version:VERSION,mounted,target:codeInputId,updates,stats:{...stats},draftEngine:draftBridge()?'typescript':'classic',draftBridge:{...draftBridgeStats},legacyKeyboardPresent:!!byId('vc1645-video'),originalCourtPresent:!!byId('vc1613-board')}}
 return {VERSION,SKILLS,EVALS,parseHead,applySkill,applyRating,cycleRating,recentCodes,markup,boot,refresh,changeSkill,changeRating,repeatCode,undoDraft,checkSequence,parseCatalog,readCatalog,saveCatalog,expandCatalogCode,withSetterCall,diagnostics};
});
