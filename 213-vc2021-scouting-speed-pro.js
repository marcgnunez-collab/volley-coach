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
   const [key,label,type,zone,target='',notes='',color='',orientation='']=fields;
   const code=(key||'').toUpperCase(),hit=(type||'').toUpperCase(),side=target.toUpperCase();
   const error=message=>({error:`Línea ${i+1}: ${message}.`});
   if(fields.length<4||fields.length>8||! /^[A-Z][A-Z0-9]$/.test(code)||catalogReserved.test(code))return error('código de dos caracteres (letra inicial), no reservado');
   if(seen.has(code))return error('código duplicado '+code);
   if(!label||label.length>80||/[\u0000-\u001f]/.test(label))return error('descripción de 1–80 caracteres');
   if(hit.length!==1||!catalogTypes.includes(hit))return error('tipo H/M/Q/T/U/N/O');
   if(!/^[1-9]$/.test(zone)||! /^(?:[FCBPS])?$/.test(side))return error('zona 1–9 y objetivo opcional F/C/B/P/S');
   if(rows.length>=catalogLimit)return error('máximo '+catalogLimit+' combinaciones');
   if(notes.length>160||/[\u0000-\u001f]/.test(notes)||! /^(?:#[0-9a-f]{6})?$/i.test(color)||! /^(?:straight|left|right)?$/.test(orientation))return error('notas, color RGB u orientación no válidos');
   seen.add(code);rows.push({code,label,type:hit,zone,target:side,...(notes?{notes}:{}),...(color?{color:color.toLowerCase()}:{}),...(orientation?{orientation}:{})});
  }
  return {rows};
 }
 function formatCatalog(rows){return rows.map(r=>[r.code,r.label,r.type,r.zone,r.target,...(r.notes||r.color||r.orientation?[r.notes||'',r.color||'',r.orientation||'']:[])].join(';')).join('\n');}
 function catalogKey(match,side){
  const id=String(match?.id??'');if(!id||!['ours','opponent'].includes(side))return null;
  return 'vc231-attack-catalog:'+encodeURIComponent(id)+':'+side;
 }
 function readCatalog(match,side){
  const key=catalogKey(match,side);if(!key)return {error:'Selecciona un partido.'};
  try{const store=root?.localStorage;if(!store)return {error:'Almacenamiento local no disponible.'};const b=readTacticalBundle(store,match,side);if(b.error)return b;return parseCatalog(b.bundle?b.bundle.attacks:store.getItem(key)||'');}
  catch(_){return {error:'No se puede leer el catálogo local.'};}
 }
 function saveCatalog(match,side,raw){
  const key=catalogKey(match,side),parsed=parseCatalog(raw);if(parsed.error)return parsed;
  if(!key)return {error:'Selecciona un partido.'};
  try{const store=root?.localStorage;if(!store)throw Error('storage');const b=readTacticalBundle(store,match,side);if(b.error)return b;if(b.bundle)store.setItem(tacticalBundleKey(match,side),JSON.stringify({...b.bundle,attacks:formatCatalog(parsed.rows)}));else store.setItem(key,formatCatalog(parsed.rows));return parsed;}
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
 // Setter Call Manager: local definitions describe intended movement, never observed contacts.
 const callExample='K1;Primer tiempo delante;6>3;3;Q;!;Ejemplo editable\nK7;Separada hacia 4;6>7>4;3;Q;!;Ejemplo editable';
 function parseCalls(raw){
  const rows=[],seen=new Set();
  for(const [i,line] of text(raw).split(/\r?\n/).entries()){
   if(!line.trim())continue;
   const fields=line.split(';').map(x=>x.trim()),[key,label,path,zone='',type='',grade='',notes='',color='']=fields;
   const code=clean(key),error=msg=>({error:`Línea ${i+1}: ${msg}`});
   if(fields.length<3||fields.length>8||!/^K[A-Z0-9]$/.test(code)||seen.has(code))return error('Código K seguido de letra o número, único.');
   if(rows.length>=36||! /^(?:#[0-9a-f]{6})?$/i.test(color)||!label||label.length>80||notes.length>160||/[\u0000-\u001f]/.test(label+notes))return error('Descripción o notas no válidas.');
   if(!/^[1-9](?:>[1-9]){1,5}$/.test(path||'')||!/^([1-9][A-D]?)?$/.test(zone)||!/^([HMQTUNO])?$/.test(type)||!/^([#+!\-/=])?$/.test(grade))return error('Recorrido 1–9 (6>3), zona, tipo y valoración opcionales.');
   seen.add(code);rows.push({code,label,path,zone,type,grade,notes,...(color?{color:color.toLowerCase()}:{})});
  }
  return {rows};
 }
 // DV4 §2.3.4.6 (p. 18): the seven calls listed in the handbook window. Paths and set zone are nominal and editable.
 const callDefaults='K1;Primer tiempo delante;6>3;3;;;\nK2;Primer tiempo detrás;6>2;3;;;\nK7;Siete;6>4;3;;;\nKC;Rápida en 3;6>8>3;3;;;\nKM;Desplazada hacia 2;6>3>2;3;;;\nKP;Desplazada hacia 4;6>3>4;3;;;\nKE;Sin primer tiempo;6>8;3;;;';
 // DV4 §2.3.4.5–2.3.4.6 (pp. 16, 18): [Print] lists every definition. Escaped, no scripts.
 function printableCatalog(kind,rows,title){
  const cols=kind==='calls'?[['code','Código'],['label','Descripción'],['path','Recorrido del central'],['zone','Zona de colocación'],['type','Tipo'],['grade','Valoración'],['notes','Notas']]:[['code','Código'],['zone','Zona'],['type','Tipo'],['target','Objetivo'],['label','Descripción'],['notes','Notas']];
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>'+safeHtml(title)+'</title><style>body{font:12px system-ui,sans-serif;margin:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:3px 6px;text-align:left}th{background:#eee}</style></head><body><h1>'+safeHtml(title)+'</h1><p>'+rows.length+(kind==='calls'?' llamadas':' combinaciones')+'</p><table><thead><tr>'+cols.map(([,l])=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(([k])=>'<td>'+safeHtml(String(r[k]??''))+'</td>').join('')+'</tr>').join('')+'</tbody></table></body></html>';
 }
 function printCatalog(kind){
  const r=kind==='calls'?callDraft():catalogDraft(),say=kind==='calls'?callStatus:catalogStatus;
  if(r.error){say(r.error);return false;}if(!r.rows.length){say('No hay definiciones para imprimir.');return false;}
  const m=getMatch(),side=byId(kind==='calls'?'vc233-side':'vc231-side')?.value==='opponent'?'Rival':'Nuestro equipo';
  const title=(kind==='calls'?'Llamadas del colocador':'Combinaciones de ataque')+' · '+side+(m?.opponent?' · '+text(m.opponent):'');
  const frame=doc().createElement('iframe');frame.setAttribute('aria-hidden','true');frame.style.cssText='position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  frame.srcdoc=printableCatalog(kind,r.rows,title);
  frame.addEventListener('load',()=>{try{frame.contentWindow.focus();frame.contentWindow.print();}catch(_){say('No se ha podido abrir la impresión.');}setTimeout(()=>frame.remove(),60000);},{once:true});
  doc().body.append(frame);say('Lista preparada para imprimir.');return true;
 }
 function formatCalls(rows){return rows.map(r=>[r.code,r.label,r.path,r.zone,r.type,r.grade,r.notes,...(r.color?[r.color]:[])].join(';')).join('\n');}
 function callKey(m,side){return catalogKey(m,side)?.replace('vc231-attack-catalog:','vc233-setter-calls:')||null;}
 function readCalls(m,side){const key=callKey(m,side);if(!key)return {error:'Selecciona un partido.'};try{if(!root?.localStorage)throw Error();const b=readTacticalBundle(root.localStorage,m,side);if(b.error)return b;return parseCalls(b.bundle?b.bundle.calls:root.localStorage.getItem(key)||'');}catch(_){return {error:'No se puede leer el catálogo local de llamadas.'};}}
 function saveCalls(m,side,raw){const key=callKey(m,side),parsed=parseCalls(raw);if(parsed.error)return parsed;if(!key)return {error:'Selecciona un partido.'};try{const store=root.localStorage,b=readTacticalBundle(store,m,side);if(b.error)return b;if(b.bundle)store.setItem(tacticalBundleKey(m,side),JSON.stringify({...b.bundle,calls:formatCalls(parsed.rows)}));else store.setItem(key,formatCalls(parsed.rows));return parsed;}catch(_){return {error:'No se pudo guardar el catálogo.'};}}
 // Season tactical definitions are explicit local snapshots, not a match-data writer.
 const TACTICAL_PROFILES='vc-tactical-profiles:1';
 function tacticalBundleKey(m,side){return catalogKey(m,side)?.replace('vc231-attack-catalog:','vc-tactical-bundle:1:')||null;}
 function validateTacticalBundle(value){
  if(!value||value.schema!==1||typeof value.attacks!=='string'||typeof value.calls!=='string'||value.attacks.length>32000||value.calls.length>12000)return {error:'Perfil táctico inválido.'};
  const a=parseCatalog(value.attacks),c=parseCalls(value.calls);if(a.error||c.error)return {error:a.error||c.error};
  return {bundle:{schema:1,attacks:formatCatalog(a.rows),calls:formatCalls(c.rows)},attackCount:a.rows.length,callCount:c.rows.length};
 }
 function readTacticalBundle(store,m,side){try{const k=tacticalBundleKey(m,side);if(!k||!store)return {error:'Selecciona un partido.'};const raw=store.getItem(k);return raw==null?{bundle:null}:validateTacticalBundle(JSON.parse(raw));}catch(_){return {error:'No se puede leer el perfil del partido.'};}}
 function profileKey(team,season){team=text(team).trim();season=text(season).trim();if(!team||team.length>400||!season||season.length>80||/[\x00-\x1f]/.test(team+season))return null;return JSON.stringify([team,season]);}
 function readTacticalProfiles(store){try{const raw=store.getItem(TACTICAL_PROFILES);if(raw==null)return {profiles:[]};const list=JSON.parse(raw);if(!Array.isArray(list)||list.length>60)return {error:'Registro de perfiles inválido; no se ha sobrescrito.'};const profiles=[],seen=new Set();for(const item of list){const key=profileKey(item?.team,item?.season),v=validateTacticalBundle(item?.bundle);if(!key||seen.has(key)||v.error)return {error:'Registro de perfiles inválido; no se ha sobrescrito.'};seen.add(key);profiles.push({team:item.team,season:item.season,bundle:v.bundle});}return {profiles};}catch(_){return {error:'No se pueden leer los perfiles tácticos.'};}}
 function saveTacticalProfile(store,team,season,bundle){const key=profileKey(team,season),v=validateTacticalBundle(bundle);if(!key||v.error)return {error:v.error||'Indica equipo y temporada.'};const r=readTacticalProfiles(store);if(r.error)return r;const profiles=r.profiles.filter(p=>profileKey(p.team,p.season)!==key);if(profiles.length>=60)return {error:'Límite de 60 perfiles alcanzado.'};profiles.push({team:text(team).trim(),season:text(season).trim(),bundle:v.bundle});try{store.setItem(TACTICAL_PROFILES,JSON.stringify(profiles));return v;}catch(_){return {error:'No se ha podido guardar el perfil.'};}}
 function applyTacticalProfile(store,m,side,profile){const key=tacticalBundleKey(m,side),v=validateTacticalBundle(profile?.bundle);if(!key||v.error)return {error:v.error||'Selecciona un partido.'};if(m.status==='finished'||m.dvImport||m.liveRally?.actions?.length||m.sets?.some(set=>set.rallies?.length||set.finished||Number(set.scoreUs)>0||Number(set.scoreOpponent)>0))return {error:'Solo se pueden copiar perfiles a partidos sin acciones ni puntos registrados.'};try{store.setItem(key,JSON.stringify(v.bundle));return v;}catch(_){return {error:'No se ha aplicado el perfil.'};}}
 let profileMatch='',profileTeam='';
 function profileContext(){const m=getMatch(),side=byId('vc2135-side')?.value,team=text(root?.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??'').trim();if(!m||text(m.id)!==profileMatch||!team||team!==profileTeam)return null;const rival=text(m.opponentId??m.opponent??'').trim();if(!['ours','opponent'].includes(side)||side==='opponent'&&!rival)return null;return {m,side,team:JSON.stringify([team,side,side==='opponent'?rival:'']),label:side==='ours'?team+' / propio':team+' / rival: '+rival};}
 function profileStatus(msg){const n=byId('vc2135-status');if(n)n.textContent=msg;}
 function profileRefresh(){const ctx=profileContext(),r=readTacticalProfiles(root.localStorage),list=byId('vc2135-list');if(!ctx||r.error){list.innerHTML='';profileStatus(r.error||'Selecciona equipo activo y rival identificado.');return;}const selected=byId('vc2135-season')?.value||'';list.innerHTML=r.profiles.filter(p=>p.team===ctx.team).map(p=>{const v=validateTacticalBundle(p.bundle);return `<tr><td><button type="button" data-vc2021-command="profile-select" data-season="${safeHtml(p.season)}" aria-pressed="${p.season===selected}">${safeHtml(p.season)}</button></td><td>${v.attackCount}</td><td>${v.callCount}</td></tr>`;}).join('')||'<tr><td colspan="3">Sin perfiles guardados</td></tr>';byId('vc2135-team').textContent=ctx.label;}
 function profileOpen(){const m=getMatch();if(!m?.id)return false;profileMatch=text(m.id);profileTeam=text(root?.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??'').trim();if(!profileTeam)return false;byId('vc2135-side').value='ours';byId('vc2135-season').value='';profileStatus('Selecciona una temporada o escribe su nombre.');profileRefresh();byId('vc2135-manager').showModal();return true;}
 function profileAction(action){const ctx=profileContext(),season=byId('vc2135-season')?.value.trim();if(!ctx||!profileKey(ctx.team,season)){profileStatus('Selecciona equipo y temporada.');return;}const r=readTacticalProfiles(root.localStorage);if(r.error){profileStatus(r.error);return;}const old=r.profiles.find(p=>profileKey(p.team,p.season)===profileKey(ctx.team,season));let result;
  if(action==='save'){const a=readCatalog(ctx.m,ctx.side),c=readCalls(ctx.m,ctx.side);if(a.error||c.error){profileStatus(a.error||c.error);return;}if(old&&!root.confirm('¿Sustituir el perfil guardado de esta temporada?'))return;if(profileContext()?.team!==ctx.team)return;result=saveTacticalProfile(root.localStorage,ctx.team,season,{schema:1,attacks:formatCatalog(a.rows),calls:formatCalls(c.rows)});}
  else{if(!old){profileStatus('No existe este perfil.');return;}if(!root.confirm('¿Copiar ambos catálogos al partido sin acciones registradas?'))return;if(profileContext()?.team!==ctx.team)return;result=applyTacticalProfile(root.localStorage,ctx.m,ctx.side,old);}
  profileRefresh();profileStatus(result.error||`${action==='save'?'Perfil guardado':'Copia aplicada al partido'}: ${result.attackCount} combinaciones y ${result.callCount} llamadas. Las definiciones se guardan en este dispositivo.`);
 }
 function resolveCall(raw,m,ownNumber,rivalRole){
  const cmd=clean(raw).match(/^([*A]?)(K[A-Z0-9])([#+!\-/=])?([1-9][A-D]?)?$/);if(!cmd)return null;
  const [,prefix,key,grade,zone='']=cmd,last=m?.liveRally?.actions?.slice(-1)[0];
  const side=prefix==='A'?'opponent':prefix==='*'?'ours':last?.team;
  if(!['ours','opponent'].includes(side)||last?.team!==side||!['R','D','F'].includes(last.skill)||(last.evaluation==='='||last.evaluation==='/')||m?.status==='finished')return {error:'K aislada requiere una recepción, defensa o freeball previa del mismo equipo. Si ya hay E, edita esa acción.'};
  const positions=['p1','p2','p3','p4','p5','p6'],rivalNumber=p=>String(m.lineup?.opponent?.[p]||'').match(/^\s*#?\s*(\d{1,2})(?:\D|$)/)?.[1],role=p=>String(side==='opponent'?rivalRole?.(rivalNumber(p))||'':m.lineupRoles?.ours?.[p]||'').trim().toLowerCase();
  const setters=positions.filter(p=>/^(colocador(?:a)?|setter)$/.test(role(p))&&m.lineup?.[side]?.[p]);
  if(setters.length!==1)return {error:'No hay un único colocador identificado en pista. Introduce dorsal y E explícitos.'};
  const id=m.lineup[side][setters[0]],num=side==='ours'?ownNumber?.(id):String(id).match(/^\s*#?\s*(\d{1,2})(?:\D|$)/)?.[1];
  if(!/^\d{1,2}$/.test(String(num??''))||Number(num)<1)return {error:'No se conoce el dorsal del colocador. Introduce E explícita.'};
  const catalog=readCalls(m,side),row=catalog.rows?.find(x=>x.code===key),rating=grade||row?.grade;
  if(!rating)return {error:'Indica la valoración (ej. K1+) o configura un valor predeterminado para esa llamada.'};
  return {code:(side==='opponent'?'a':'*')+String(num).padStart(2,'0')+'E'+(row?.type||'~')+rating+key,zone,input:text(raw).trim(),row:row||null};
 }
 let callMatch='',callSide='ours',callDirty=false;
 function callStatus(msg){const n=byId('vc233-status');if(n)n.textContent=msg;}
 function callCurrent(){const m=getMatch();return text(m?.id)===callMatch&&callMatch?m:null;}
 // The table and graph edit the existing local call draft; they never change a rally.
 let callSelected='',callPath=[],callZone='',callFormDirty=false;
 const callFields=['code','label','type','grade','notes','color'];
 function editCallRows(rows,action,key,value){
  const next=rows.map(r=>({...r})),i=next.findIndex(r=>r.code===key);
  if(action==='apply'){
   if(!value||Object.values(value).some(v=>/[;\r\n]/.test(text(v))))return {error:'No se admiten separadores en los campos.'};
   if(key&&i<0)return {error:'La llamada seleccionada ya no existe.'};
   if(i>=0)next[i]={...value};else next.push({...value});
  }else if(i<0)return {error:'Selecciona una llamada.'};
  else if(action==='delete')next.splice(i,1);
  else if(action==='up'||action==='down'){const j=i+(action==='up'?-1:1);if(j>=0&&j<next.length)[next[i],next[j]]=[next[j],next[i]];}
  else return {error:'Operación desconocida.'};return parseCalls(formatCalls(next));
 }
 function callDraft(){return parseCalls(byId('vc233-rows')?.value||'');}
 function callPreview(){const node=byId('vc233-preview');if(!node)return;const layout=[4,3,2,7,8,9,5,6,1],xy=z=>{const i=layout.indexOf(Number(z));return [40+(i%3)*80,40+Math.floor(i/3)*56];};
  const color=/^#[0-9a-f]{6}$/i.test(byId('vc233-color')?.value||'')?byId('vc233-color').value:'#176dcc',points=callPath.map(z=>xy(z).join(',')).join(' '),position=callZone?xy(callZone[0]):null,q=callZone[1],offset={A:[0,0],B:[0,-26],C:[-37,-26],D:[-37,0]},area=q?offset[q]:[-37,-26];
  node.innerHTML=`<svg viewBox="0 0 240 180" role="img" aria-label="Recorrido previsto del central"><rect x="1" y="12" width="238" height="166" fill="#fff" stroke="#7890ab"/><path d="M1 12H239 M1 68H239 M1 124H239 M80 12V178 M160 12V178" stroke="#a9b9cb" fill="none"/><path d="M1 12H239" stroke="#17365d" stroke-width="3"/><text x="120" y="9" fill="#17365d" text-anchor="middle" font-size="9">RED</text>${layout.map(z=>{const [x,y]=xy(z);return `<text x="${x-32}" y="${y-15}" fill="#17365d" font-size="10">${z}</text>`;}).join('')}${position?`<rect x="${position[0]+area[0]}" y="${position[1]+area[1]}" width="${q?37:74}" height="${q?26:52}" fill="#e5edf7" stroke="#7890ab" stroke-dasharray="3 2"/>`:''}${points?`<polyline points="${points}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${callPath.map((z,i)=>{const [x,y]=xy(z);return `<circle cx="${x}" cy="${y}" r="8" fill="${color}"/><text x="${x}" y="${y+3}" fill="#fff" text-anchor="middle" font-size="9">${i+1}</text>`;}).join('')}`:''}</svg><div class="vc233-zone-buttons">${layout.map(z=>`<button type="button" data-vc2021-command="call-zone" data-zone="${z}" aria-label="Zona ${z}">${z}</button>`).join('')}</div>`;
  const status=byId('vc233-geometry-status');if(status)status.textContent='Recorrido: '+(callPath.join(' → ')||'—')+' · Zona de colocación: '+(callZone||'—');
  const zone=byId('vc233-set-zone');if(zone)zone.value=callZone;
 }
 function callList(){const r=callDraft(),node=byId('vc233-list');if(!node)return;if(r.error){node.innerHTML='';callStatus(r.error);return;}const count=byId('vc233-count');if(count)count.textContent=String(r.rows.length);node.innerHTML=r.rows.map(row=>`<tr><td><button type="button" data-vc2021-command="call-edit" data-code="${safeHtml(row.code)}" aria-pressed="${row.code===callSelected}">${safeHtml(row.code)}</button></td><td><span class="vc233-color-swatch" style="background:${row.color||'#176dcc'}"></span></td><td>${safeHtml(row.label)}</td></tr>`).join('');}
 function callForm(row){callSelected=row?.code||'';callPath=row?.path?row.path.split('>'):[];callZone=row?.zone||'';for(const k of callFields){const n=byId('vc233-'+k);if(n)n.value=row?.[k]||(k==='color'?'#176dcc':'');}callFormDirty=false;callPreview();callList();}
 function callSelect(code){if(callFormDirty&&!root.confirm('¿Descartar edición de la llamada?'))return;const r=callDraft();if(r.error){callStatus(r.error);return;}callForm(r.rows.find(x=>x.code===code));}
 function callEdit(action){const r=callDraft();if(r.error){callStatus(r.error);return;}if(action!=='apply'&&callFormDirty){callStatus('Aplica o descarta la edición primero.');return;}if(action==='delete'&&!root.confirm('¿Eliminar esta definición del borrador?'))return;const value={path:callPath.join('>'),zone:callZone};for(const k of callFields)value[k]=byId('vc233-'+k)?.value||'';value.code=clean(value.code);const next=editCallRows(r.rows,action,callSelected,value);if(next.error){callStatus(next.error);return;}byId('vc233-rows').value=formatCalls(next.rows);callDirty=true;callForm(next.rows.find(x=>x.code===(action==='apply'?value.code:callSelected)));callStatus('Borrador actualizado. Guarda para utilizarlo.');}
 function callLoad(){const r=readCalls(callCurrent(),callSide),n=byId('vc233-rows');if(!n)return;n.value=formatCalls(r.rows||[]);callDirty=false;callForm(r.rows?.[0]);callStatus(r.error||`${r.rows.length} llamadas guardadas en este dispositivo.`);}
 function callOpen(){const m=getMatch(),dialog=byId('vc233-manager');if(!m?.id||!dialog)return false;callMatch=text(m.id);callSide='ours';byId('vc233-side').value=callSide;callLoad();if(!dialog.open)dialog.showModal();return true;}
 function callClose(){if((callDirty||callFormDirty)&&!root.confirm('¿Cerrar sin guardar las llamadas?'))return false;byId('vc233-manager')?.close();return true;}
 function callSave(){if(callFormDirty){callStatus('Aplica o descarta la edición antes de guardar.');return false;}const r=saveCalls(callCurrent(),callSide,byId('vc233-rows')?.value);if(r.error){callStatus(r.error);return false;}callLoad();return true;}
 // A K call is a tactical declaration, not a phase or a new contact.
 function withSetterCall(raw,call){
  const key=clean(call);if(!/^K[A-Z0-9]$/.test(key))return null;
  const m=clean(raw).match(/^([*AR]?)(\d{1,2})E([HMQTUNO~]?)([#+!\-/=])(?:K[A-Z0-9])?$/);
  if(!m||Number(m[2])<1)return null;
  return (m[1]==='A'||m[1]==='R'?'a':m[1]||'*')+m[2].padStart(2,'0')+'E'+m[3]+m[4]+key;
 }
 function prepareSetterCall(){
  const target=selectedTarget(),input=target&&byId(target.input),call=byId('vc232-call')?.value;
  const code=!text(input?.value).trim()&&/^K[A-Z0-9]$/.test(call||'')?call:withSetterCall(input?.value,call);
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
   <div class="vc2021-head"><div><strong>RAPIDEZ DE SCOUTING</strong><small>Completar borrador · nunca registra automáticamente</small><small id="vc2021-draft-engine">Borrador clásico (respaldo)</small><small id="vc2021-register-guard">Precondiciones clásicas</small><small id="vc2021-preparation-engine">Preparación nativa</small><small id="vc2021-lexer-engine">Sintaxis nativa</small><small id="vc2021-extensions-engine">Extensiones nativas</small></div>
   <div class="vc2021-head-actions"><button type="button" data-vc2021-command="focus">Foco código</button><button type="button" data-vc2021-command="court">Ir a pista</button><button type="button" data-vc2021-command="macros">Atajos</button></div></div>
   <div class="vc2021-grid"><div class="vc2021-group" role="group" aria-label="Fundamentos rápidos"><span>FUNDAMENTO · <label for="vc229-hit-type">Tipo DV</label> <select id="vc229-hit-type" aria-label="Tipo de golpe Data Volley"><option value="">—</option><option value="H">H · Alto/flotante</option><option value="M">M · Medio/flotante salto</option><option value="Q">Q · Rápido/saque salto</option><option value="T">T · Tenso</option><option value="U">U · Super</option><option value="N">N · Fast</option><option value="O">O · Otro</option></select></span><div>${SKILLS.filter(([id])=>id!=='C').map(([id,label])=>`<button type="button" data-vc2021-skill="${id}" title="${safeHtml(label)} · Solo borrador">${id}</button>`).join('')}</div></div>
   <div class="vc2021-group" role="group" aria-label="Valoraciones rápidas"><span>VALORACIÓN</span><div>${EVALS.map(code=>`<button type="button" data-vc2021-rating="${code}" title="Valorar como ${code} · Solo borrador">${code}</button>`).join('')}</div></div></div>
   <dialog id="vc231-catalog" aria-labelledby="vc231-title"><div class="vc231-editor">
    <header><strong id="vc231-title">Combinaciones de ataque · Data Volley</strong><button type="button" data-vc2021-command="catalog-close" aria-label="Cerrar catálogo">Cerrar</button></header>
    <p>Catálogo local de este partido, independiente para cada equipo. Define códigos antes de utilizarlos.</p>
    <label>Equipo <select id="vc231-side"><option value="ours">Nuestro equipo</option><option value="opponent">Rival</option></select></label>
    <div class="vc231-layout"><section class="vc231-list"><div class="vc231-table"><table><thead><tr><th>Código</th><th>Zona</th><th>Tipo</th><th>Objetivo</th><th>Descripción <span id="vc231-count"></span></th></tr></thead><tbody id="vc231-list"></tbody></table></div><div class="vc231-actions"><button type="button" data-vc2021-command="catalog-new">Añadir</button><button type="button" data-vc2021-command="catalog-print">Imprimir</button><button type="button" data-vc2021-command="catalog-delete">Eliminar</button><button type="button" data-vc2021-command="catalog-up" aria-label="Subir combinación">↑</button><button type="button" data-vc2021-command="catalog-down" aria-label="Bajar combinación">↓</button></div></section>
    <section class="vc231-detail" aria-label="Editor de combinación"><h3>Combinaciones de ataque</h3><div class="vc231-fields"><label>Código<input id="vc231-code" maxlength="2" autocomplete="off"></label><label>Descripción<input id="vc231-label" maxlength="80"></label><label>Tipo de balón<select id="vc231-type">${['H','M','Q','T','U','N','O'].map((k,i)=>`<option value="${k}">${k} · ${['Alta','Media','Rápida','Tensa','Super','Especial N','Otro'][i]}</option>`).join('')}</select></label><label>Atacante objetivo<select id="vc231-target"><option value="">—</option>${[['F','Delantero'],['C','Central'],['B','Trasero'],['P','Pipe'],['S','Colocador']].map(([k,l])=>`<option value="${k}">${k} · ${l}</option>`).join('')}</select></label><label>Notas<input id="vc231-notes" maxlength="160"></label></div><div class="vc231-geometry"><label>Color del recorrido<input id="vc231-color" type="color" value="#176dcc"></label><label>Orientación<select id="vc231-orientation"><option value="straight">Recta</option><option value="left">Izquierda</option><option value="right">Derecha</option></select></label><div id="vc231-court" role="group" aria-label="Zona de origen"></div><p id="vc231-preview-note"></p></div><div class="vc231-actions"><button type="button" data-vc2021-command="catalog-apply">Aplicar a lista</button><button type="button" data-vc2021-command="catalog-revert">Descartar edición</button></div></section></div>
    <details><summary>Edición de texto compatible</summary><label for="vc231-rows">Código ; descripción ; tipo DV ; origen ; objetivo ; notas ; color ; orientación</label><textarea id="vc231-rows" rows="7" spellcheck="false" maxlength="32000" placeholder="X5;Tenso por 4;T;4;F"></textarea></details>
    <small>El recorrido es una definición prevista, no una trayectoria observada. Los cambios se guardan únicamente en este dispositivo.</small>
    <div class="vc231-actions"><button type="button" data-vc2021-command="catalog-example">Ejemplos editables</button><button type="button" data-vc2021-command="catalog-save">Guardar catálogo</button></div>
    <label for="vc231-pick">Combinación guardada</label><div class="vc231-actions"><select id="vc231-pick"></select><button type="button" data-vc2021-command="catalog-use">Preparar código</button></div>
    <small>Ej.: 12X5#5D · a12X1+ · añade la valoración y, opcionalmente, el destino. No registra hasta pulsar Añadir/Enter en la consola.</small>
    <p id="vc231-status" role="status" aria-live="polite"></p>
   </div></dialog>
   <dialog id="vc233-manager" aria-labelledby="vc233-title"><div class="vc233-editor">
    <header><strong id="vc233-title">Setter Call Manager · Data Volley</strong><button type="button" data-vc2021-command="call-close">Cerrar</button></header>
    <label>Equipo <select id="vc233-side"><option value="ours">Nuestro equipo</option><option value="opponent">Rival</option></select></label>
    <div class="vc233-layout"><section><div class="vc233-table"><table><thead><tr><th>Código</th><th>Color</th><th>Descripción <span id="vc233-count"></span></th></tr></thead><tbody id="vc233-list"></tbody></table></div><div class="vc233-actions"><button type="button" data-vc2021-command="call-new">Añadir</button><button type="button" data-vc2021-command="call-print">Imprimir</button><button type="button" data-vc2021-command="call-delete">Eliminar</button><button type="button" data-vc2021-command="call-up">↑</button><button type="button" data-vc2021-command="call-down">↓</button></div></section>
    <section><h3>Llamada del colocador</h3><div class="vc233-detail"><div class="vc233-fields"><label>Código<input id="vc233-code" maxlength="2" placeholder="K_"></label><label>Descripción<input id="vc233-label" maxlength="80"></label><label>Notas<textarea id="vc233-notes" rows="3" maxlength="160"></textarea></label><label>Tipo de balón<select id="vc233-type"><option value="">—</option>${[...'HMQTUNO'].map(k=>`<option>${k}</option>`).join('')}</select></label><label>Valoración por defecto<select id="vc233-grade"><option value="">—</option>${EVALS.map(k=>`<option>${k}</option>`).join('')}</select></label></div><div class="vc233-geometry"><label>Color del recorrido <input type="color" id="vc233-color" value="#176dcc"></label><label>Herramienta <select id="vc233-tool"><option value="path">Recorrido del central</option><option value="zone">Zona de colocación</option></select></label><div id="vc233-preview"></div><div class="vc233-actions"><button type="button" data-vc2021-command="call-undo-point">Deshacer punto</button><button type="button" data-vc2021-command="call-clear-path">Borrar recorrido</button></div><label>Zona prevista <select id="vc233-set-zone"><option value="">—</option>${Array.from({length:9},(_,i)=>[String(i+1),...[...'ABCD'].map(q=>(i+1)+q)]).flat().map(z=>`<option>${z}</option>`).join('')}</select></label><small id="vc233-geometry-status"></small></div></div><div class="vc233-actions"><button type="button" data-vc2021-command="call-apply">Aplicar a lista</button><button type="button" data-vc2021-command="call-revert">Descartar edición</button></div></section></div>
    <details><summary>Edición de texto compatible</summary><label for="vc233-rows">Código ; descripción ; recorrido ; zona prevista C ; tipo ; valoración por defecto ; notas ; color</label><textarea id="vc233-rows" rows="6" spellcheck="false" maxlength="12000" placeholder="K1;Primer tiempo delante;6>3;3;Q;!;Ejemplo"></textarea></details>
    <small>Las rutas del central y las zonas de colocación son previstas. Nunca se registran como observadas. Catálogo local por partido y equipo.</small>
    <div class="vc233-actions"><button type="button" data-vc2021-command="call-example">Cargar ejemplos</button><button type="button" data-vc2021-command="call-defaults">Valores predeterminados</button><button type="button" data-vc2021-command="call-save">Guardar llamadas</button></div><p id="vc233-status" role="status" aria-live="polite"></p>
   </div></dialog>
   <dialog id="vc2135-manager" aria-labelledby="vc2135-title"><div class="vc231-editor"><header><strong id="vc2135-title">Temporada · Perfiles tácticos</strong><button type="button" data-vc2021-command="profile-close">Cerrar</button></header><label>Equipo <select id="vc2135-side"><option value="ours">Nuestro equipo</option><option value="opponent">Rival</option></select></label><p id="vc2135-team"></p><label>Temporada <input id="vc2135-season" maxlength="80" placeholder="2026–27"></label><div class="vc231-table"><table><thead><tr><th>Temporada</th><th>Combinaciones</th><th>Llamadas K</th></tr></thead><tbody id="vc2135-list"></tbody></table></div><div class="vc231-actions"><button type="button" data-vc2021-command="profile-save">Guardar catálogos del partido</button><button type="button" data-vc2021-command="profile-apply">Copiar al partido activo</button></div><small>Copias independientes por equipo y temporada. Solo se aplican antes del primer punto o contacto. Guardado en este dispositivo.</small><p id="vc2135-status" role="status" aria-live="polite"></p></div></dialog>
   <div class="vc2021-bottom"><button type="button" data-vc2021-command="profile-open">Perfiles de temporada</button><button type="button" data-vc2021-command="call-open">Setter Call Manager</button><label for="vc232-call" title="Llamada táctica observada, no fase K1/K2">Llamada K</label><select id="vc232-call" aria-label="Llamada del colocador">${[...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(i=>`<option value="K${i}">K${i}</option>`).join('')}</select><button type="button" data-vc2021-command="setter-call">Aplicar K</button><button type="button" data-vc2021-command="catalog-open">Combinaciones DV</button><button type="button" data-vc2021-command="repeat">Repetir último código</button><button type="button" data-vc2021-command="undo">Deshacer borrador</button>
    <span id="vc2021-target">Código directo</span><code id="vc2021-preview">—</code></div>
   <details class="vc2021-sequence" id="vc2021-sequence-check"><summary>Comprobar secuencia de rally · experimental · solo lectura</summary>
    <div class="vc2021-sequence-row"><label for="vc2021-sequence-input">Códigos separados por espacios</label>
    <input id="vc2021-sequence-input" type="text" maxlength="512" autocomplete="off" spellcheck="false" placeholder="a12SM+ 4RM#6 10AH#45D">
    <button type="button" data-vc2021-command="sequence">Comprobar secuencia</button></div>
    <p id="vc2021-sequence-status" role="status" aria-live="polite">Usa a para rival y * opcional para propio. No registra acciones ni aplica puntos.</p>
   </details>
   <p id="vc2021-status" role="status" aria-live="polite">Compuestos DV: 5SQ1.3-5 · a3AQ.4# (bloqueo) · 7AH.12D# (defensa). Enter registra los dos contactos; punto manual.</p>
  </section>`;}
 // The visual editor edits the same validated local draft as the existing text editor.
 function editCatalogRows(rows,action,key,value){
  const next=rows.map(r=>({...r})),i=next.findIndex(r=>r.code===key);
  if(action==='apply'){
   if(!value||[value.code,value.label,value.type,value.zone,value.target,value.notes,value.color,value.orientation].some(x=>/[;\r\n]/.test(text(x))))return {error:'No se admiten separadores en los campos.'};
   if(key&&i<0)return {error:'La combinación seleccionada ya no existe.'};
   if(i>=0)next[i]={...value};else next.push({...value});
  }else if(i<0)return {error:'Selecciona una combinación.'};
  else if(action==='delete')next.splice(i,1);
  else if(action==='up'||action==='down'){const j=i+(action==='up'?-1:1);if(j>=0&&j<next.length)[next[i],next[j]]=[next[j],next[i]];}
  else return {error:'Operación desconocida.'};
  return parseCatalog(formatCatalog(next));
 }
 function catalogDraft(){return parseCatalog(byId('vc231-rows')?.value||'');}
 let catalogSelected='',catalogZone='',catalogFormDirty=false;
 const catalogFields=['code','label','type','target','notes','color','orientation'];
 function catalogPreview(){const court=byId('vc231-court');if(!court)return;const layout=[4,3,2,7,8,9,5,6,1],color=byId('vc231-color')?.value||'#176dcc',angle=byId('vc231-orientation')?.value||'straight';court.innerHTML='<div class="vc231-net">RED</div><div class="vc231-grid">'+layout.map(z=>`<button type="button" aria-pressed="${String(z)===catalogZone}" data-vc2021-command="catalog-zone" data-zone="${z}"><span>${z}</span>${String(z)===catalogZone?`<svg viewBox="0 0 42 36" aria-hidden="true"><path d="M21 32 L${angle==='left'?7:angle==='right'?35:21} 5" stroke="${/^#[0-9a-f]{6}$/i.test(color)?color:'#176dcc'}" stroke-width="3"/><path d="M${angle==='left'?7:angle==='right'?35:21} 5 l-4 9 m4 -9 l4 9" stroke="${/^#[0-9a-f]{6}$/i.test(color)?color:'#176dcc'}" stroke-width="2" fill="none"/></svg>`:''}</button>`).join('')+'</div>';const n=byId('vc231-preview-note');if(n)n.textContent=catalogZone?'Zona inicial: '+catalogZone:'Selecciona la zona inicial.';}
 function catalogForm(row){catalogSelected=row?.code||'';catalogZone=row?.zone||'';const defaults={code:'',label:'',type:'H',target:'',notes:'',color:'#176dcc',orientation:'straight'};for(const k of catalogFields){const n=byId('vc231-'+k);if(n)n.value=row?.[k]||defaults[k];}catalogFormDirty=false;catalogPreview();}
 function catalogList(key){const r=catalogDraft(),n=byId('vc231-list');if(!n)return;if(r.error){n.innerHTML='';catalogStatus(r.error);return;}const count=byId('vc231-count');if(count)count.textContent=String(r.rows.length);n.innerHTML=r.rows.map(row=>`<tr><td><button type="button" data-vc2021-command="catalog-edit" data-code="${safeHtml(row.code)}" aria-pressed="${row.code===key}">${safeHtml(row.code)}</button></td><td>${safeHtml(row.zone)}</td><td>${safeHtml(row.type)}</td><td>${safeHtml(row.target||'—')}</td><td>${safeHtml(row.label)}</td></tr>`).join('');}
 function catalogSelect(key){if(catalogFormDirty&&!root.confirm('¿Descartar la edición de esta combinación?'))return;const r=catalogDraft();if(r.error){catalogStatus(r.error);return;}catalogForm(r.rows.find(row=>row.code===key));catalogList(catalogSelected);}
 function catalogEdit(action){const r=catalogDraft();if(r.error){catalogStatus(r.error);return;}if(action!=='apply'&&catalogFormDirty){catalogStatus('Aplica o descarta la edición antes de cambiar la lista.');return;}if(action==='delete'&&!root.confirm('¿Eliminar esta definición del borrador? No modifica las acciones registradas.'))return;const value={zone:catalogZone};for(const k of catalogFields)value[k]=byId('vc231-'+k)?.value||'';value.code=clean(value.code);const next=editCatalogRows(r.rows,action,catalogSelected,value);if(next.error){catalogStatus(next.error);return;}byId('vc231-rows').value=formatCatalog(next.rows);catalogDirty=true;catalogForm(next.rows.find(row=>row.code===(action==='apply'?value.code:catalogSelected)));catalogList(catalogSelected);catalogStatus('Borrador actualizado. Pulsa Guardar catálogo para conservar los cambios.');}
 let catalogMatchId='',catalogSide='ours',catalogDirty=false;
 function catalogStatus(msg){const n=byId('vc231-status');if(n)n.textContent=msg;}
 function catalogCurrent(){const m=getMatch();return String(m?.id??'')===catalogMatchId&&catalogMatchId?m:null;}
 function catalogLoad(){
  const match=catalogCurrent(),result=readCatalog(match,catalogSide),rows=byId('vc231-rows'),pick=byId('vc231-pick');
  if(!rows||!pick)return false;
  rows.value=result.error?'':formatCatalog(result.rows);pick.replaceChildren();
  for(const row of result.rows||[]){const opt=doc().createElement('option');opt.value=row.code;opt.textContent=row.code+' · '+row.label;pick.append(opt);}
  catalogDirty=false;catalogForm(result.rows?.[0]);catalogList(catalogSelected);catalogStatus(result.error||`${result.rows.length} combinaciones guardadas.`);return !result.error;
 }
 function catalogOpen(){
  const dialog=byId('vc231-catalog'),match=getMatch();if(!dialog||!canDraft()||!match?.id)return false;
  catalogMatchId=String(match.id);catalogSide='ours';
  const target=selectedTarget(),head=parseHeadLegacy(target&&byId(target.input)?.value);
  if(head?.side==='A'||head?.side==='R'||(!head&&target&&contextFor(target).team==='opponent'))catalogSide='opponent';
  byId('vc231-side').value=catalogSide;catalogLoad();if(!dialog.open)dialog.showModal();return true;
 }
 function catalogSave(){
  if(catalogFormDirty){catalogStatus('Aplica o descarta la edición antes de guardar.');return false;}
  const result=saveCatalog(catalogCurrent(),catalogSide,byId('vc231-rows')?.value||'');
  if(result.error){catalogStatus(result.error);return false;}catalogLoad();catalogStatus('Catálogo guardado en este dispositivo.');return true;
 }
 function catalogClose(){if((catalogDirty||catalogFormDirty)&&!root.confirm('¿Cerrar sin guardar los cambios del catálogo?'))return false;byId('vc231-catalog')?.close();return true;}
 function catalogUse(){
  if(catalogDirty||catalogFormDirty){catalogStatus('Guarda o descarta los cambios antes de utilizar una combinación.');return false;}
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
  else if(button.dataset.vc2021Command==='profile-open')profileOpen();
  else if(button.dataset.vc2021Command==='profile-close')byId('vc2135-manager')?.close();
  else if(button.dataset.vc2021Command==='profile-select'){byId('vc2135-season').value=button.dataset.season;profileRefresh();}
  else if(button.dataset.vc2021Command==='profile-save')profileAction('save');
  else if(button.dataset.vc2021Command==='profile-apply')profileAction('apply');
  else if(button.dataset.vc2021Command==='call-open')callOpen();
  else if(button.dataset.vc2021Command==='call-close')callClose();
  else if(button.dataset.vc2021Command==='call-save')callSave();
  else if(button.dataset.vc2021Command==='call-new')callSelect('');
  else if(button.dataset.vc2021Command==='call-edit')callSelect(button.dataset.code);
  else if(button.dataset.vc2021Command==='call-revert')callForm(callDraft().rows?.find(x=>x.code===callSelected));
  else if(['call-apply','call-delete','call-up','call-down'].includes(button.dataset.vc2021Command))callEdit(button.dataset.vc2021Command.slice(5));
  else if(button.dataset.vc2021Command==='call-zone'){const z=button.dataset.zone;if(/^[1-9]$/.test(z)){if(byId('vc233-tool')?.value==='zone')callZone=z;else if(callPath.length<6)callPath.push(z);else{callStatus('Máximo de seis puntos en el recorrido.');return;}callFormDirty=true;callPreview();}}
  else if(button.dataset.vc2021Command==='call-undo-point'){callPath.pop();callFormDirty=true;callPreview();}
  else if(button.dataset.vc2021Command==='call-clear-path'){callPath=[];callFormDirty=true;callPreview();}
  else if(button.dataset.vc2021Command==='call-example'){const n=byId('vc233-rows');if(n&&(!n.value.trim()||root.confirm('¿Sustituir el borrador por ejemplos?'))){n.value=callExample;callDirty=true;callForm(callDraft().rows?.[0]);callStatus('Ejemplos editables. Guarda para utilizarlos.');}}
  else if(button.dataset.vc2021Command==='call-defaults'){const n=byId('vc233-rows');if(n&&(!n.value.trim()||root.confirm('¿Sustituir el borrador por las llamadas predeterminadas?'))){n.value=callDefaults;callDirty=true;callForm(callDraft().rows?.[0]);callStatus('Llamadas predeterminadas. Revisa recorridos y zona, y guarda para utilizarlas.');}}
  else if(button.dataset.vc2021Command==='call-print')printCatalog('calls');
  else if(button.dataset.vc2021Command==='catalog-print')printCatalog('attacks');
  else if(button.dataset.vc2021Command==='catalog-open')catalogOpen();
  else if(button.dataset.vc2021Command==='catalog-close')catalogClose();
  else if(button.dataset.vc2021Command==='catalog-save')catalogSave();
  else if(button.dataset.vc2021Command==='catalog-use')catalogUse();
  else if(button.dataset.vc2021Command==='catalog-edit')catalogSelect(button.dataset.code);
  else if(button.dataset.vc2021Command==='catalog-new')catalogSelect('');
  else if(button.dataset.vc2021Command==='catalog-zone'){if(/^[1-9]$/.test(button.dataset.zone)){catalogZone=button.dataset.zone;catalogFormDirty=true;catalogPreview();}}
  else if(button.dataset.vc2021Command==='catalog-revert'){catalogForm(catalogDraft().rows?.find(r=>r.code===catalogSelected));catalogList(catalogSelected);}
  else if(['catalog-apply','catalog-delete','catalog-up','catalog-down'].includes(button.dataset.vc2021Command))catalogEdit(button.dataset.vc2021Command.slice(8));
  else if(button.dataset.vc2021Command==='catalog-example'){
   const field=byId('vc231-rows');if(field&&(!field.value.trim()||root.confirm('¿Sustituir el borrador por ejemplos? El catálogo guardado no cambia hasta Guardar.'))){field.value=catalogExample;catalogDirty=true;catalogForm();catalogList('');catalogStatus('Ejemplos de referencia. Revisa y guarda para utilizarlos.');}
  }
 }
 function onInput(event){
  if(event.target?.id==='vc2135-side'){profileRefresh();return;}
  if(event.target?.id==='vc233-rows'){callDirty=true;callForm();return;}
  if(event.target?.id==='vc233-set-zone'){callZone=event.target.value;callFormDirty=true;callPreview();return;}
  if(callFields.some(k=>event.target?.id==='vc233-'+k)){callFormDirty=true;if(event.target.id==='vc233-color')callPreview();return;}
  if(event.target?.id==='vc233-side'){if((callDirty||callFormDirty)&&!root.confirm('¿Cambiar equipo sin guardar?')){event.target.value=callSide;return;}callSide=event.target.value;callLoad();return;}
  if(event.target?.id==='vc231-rows'){catalogDirty=true;catalogForm();catalogList('');return;}
  if(catalogFields.some(k=>event.target?.id==='vc231-'+k)){catalogFormDirty=true;if(['vc231-color','vc231-orientation'].includes(event.target.id))catalogPreview();return;}
  if(event.target?.id==='vc231-side'){
   if((catalogDirty||catalogFormDirty)&&!root.confirm('¿Cambiar equipo sin guardar los cambios?')){event.target.value=catalogSide;return;}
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
   byId('vc233-manager')?.addEventListener('cancel',event=>{event.preventDefault();callClose();});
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
   root.addEventListener?.('keydown',event=>{if(event.key==='Escape'&&byId('vc233-manager')?.open){event.preventDefault();event.stopPropagation();callClose();return;}if(event.key==='Escape'&&byId('vc231-catalog')?.open){event.preventDefault();event.stopPropagation();catalogClose();}},true);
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
 return {VERSION,validateTacticalBundle,readTacticalProfiles,saveTacticalProfile,applyTacticalProfile,readTacticalBundle,tacticalBundleKey,profileKey,SKILLS,EVALS,parseHead,applySkill,applyRating,cycleRating,recentCodes,markup,boot,refresh,changeSkill,changeRating,repeatCode,undoDraft,checkSequence,parseCatalog,formatCatalog,editCatalogRows,editCallRows,formatCalls,catalogKey,callKey,readCatalog,saveCatalog,expandCatalogCode,withSetterCall,parseCalls,readCalls,saveCalls,resolveCall,printableCatalog,callDefaults,diagnostics};
});
