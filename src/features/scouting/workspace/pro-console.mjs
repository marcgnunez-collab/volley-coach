import {optionsDialog,dvOptionTabs} from './scouting-options.mjs';
import {installAlignment} from '../../video/runtime/code-alignment.mjs';
import {installQuickExtensions} from './quick-extensions.mjs';
import {installKeyboardRemap} from './keyboard-remap-panel.mjs';
import {openTeamDatabase} from './team-database-panel.mjs';
import {openGeneralOptions,openWebWindow} from './general-options-panel.mjs';
import {createCapture} from '../../video/capture-panel.mjs';
import {openConvert} from '../../video/convert-panel.mjs';
import {openStreaming} from '../../video/streaming-panel.mjs';
import {installVideoShortcuts} from '../../video/video-shortcuts.mjs';
import {openSynthesisArchive} from '../../video/synthesis-archive.mjs';
import {openGuide} from './app-guide.mjs';
import {sideOutTurn,lineupUnknown,createServeObservations} from '../engine/serve-observations.mjs';
import {openCodeSyntax} from './code-syntax-panel.mjs';
import {registerSequence} from '../engine/scout-sequence.mjs';
import {installMatchSheets} from './match-sheets.mjs';
import {mountSmartTime} from '../../video/runtime/smart-time-panel.mjs';
import {verificationRules} from '../engine/rally-verification.mjs';
import {installSubstitutionSuggestions} from './substitution-suggestion-controller.mjs';
import {linkedGradeMap,preserveServeTypeEdit,linkedTypeProposal,replaceServeType} from '../engine/linked-code-edit.mjs';
import {normalizeConfiguredDraft,editCursorIndex} from '../engine/code-normalization.mjs';
import {openCodeExtensions} from './code-extensions-panel.mjs';
import {openAutomaticLineup} from './automatic-lineup-panel.mjs';
import {prepareAutomaticSet,registerAutomaticSet} from '../engine/automatic-set.mjs';
import {installAutomaticServe} from './automatic-serve-controller.mjs';
import {compoundGrades,allowedComplement,compoundDefaults,compoundPairs,firstGradeOrder,compoundByFirstGrade} from '../engine/compound-profile.mjs';
import {EFFECT_SKILLS,effectSymbols,withEffectSymbols,pointEffectsDefaults} from '../engine/point-effects.mjs';
import {createScoutingSettings,createSharedScoutingSettings,settingsDefaults,validateSettings} from '../engine/scouting-settings.mjs';
import {SKILLS,GRADES,typesFor,previewDraft} from '../engine/pro-draft.mjs';
import {youtubeVideoId} from '../../video/runtime/youtube-link.mjs';
import {nextAutoVerify,createExitRelease} from './live-checks.mjs';
/** Vite workspace extension. Delegates all writes and media lifecycle to the existing runtime. */
export function installProConsole(win){
 const doc=win.document,$=id=>doc.getElementById(id);
 if(!doc?.body)return false;
 let shorthandEnabled=false,shorthandTeam=null;
 const names={S:'Saque',R:'Recepción',A:'Ataque',B:'Bloqueo',D:'Defensa',E:'Colocación',F:'Balón libre'};
 const match=()=>win.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null;
 const teamId=()=>win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??null;
 const settingsStore=createScoutingSettings(()=>win.localStorage,createSharedScoutingSettings(win));
 win.VC_COMPOUND_PROFILE_2174=Object.freeze({
  // DV4 §2.3.4.1 (p. 15): win/lose/intermediate groups for direction chart colours. Read-only snapshot.
  effectTable:()=>{const t=teamId();const saved=t===null||t===undefined||t===''?null:settingsStore.read(t);return structuredClone(saved&&!saved.error?saved.profile.pointEffects:pointEffectsDefaults());},
  registerSequence:(raw,m,register,stamp)=>registerSequence(raw,m,{
   bridge:win.VC_SCOUT_VIDEO_BRIDGE,core:win.VC_SCOUT_CORE,register,stamp,
   normalize:token=>{
    const saved=settingsStore.read(teamId());
    return saved.error?{error:saved.error}:normalizeConfiguredDraft(token,saved.profile.draft,saved.profile.normalization,shorthandActive());
   }
  }),
  resolve:(m,related,grade)=>{if(m!==match()||!teamId())return undefined;const saved=settingsStore.read(teamId());return saved.error?null:saved.profile.compound[related]?.[grade];},prepareSet:(raw,m,set,parse,rivalRole)=>{if(m!==match()||!teamId())return null;const saved=settingsStore.read(teamId());return prepareAutomaticSet(raw,m,set,{enabled:!saved.error&&saved.profile.automaticSet,players:win.VC_SCOUT_VIDEO_BRIDGE?.getPlayers?.()||[],parse,rivalRole});},registerSet:registerAutomaticSet,autoModify:(m,relation)=>{if(m!==match()||!teamId())return false;const saved=settingsStore.read(teamId());const a=saved.error?null:saved.profile.normalization.compoundAuto;const k={'A → B':'AB','A → D':'AD','S → R':'SR'}[relation];return !!(a?.enabled&&k&&a[k]);},linkedGrades:(m,skill)=>{if(m!==match()||!teamId())return null;const saved=settingsStore.read(teamId());return saved.error?null:linkedGradeMap(saved.profile.compound,skill);},verification:(m)=>{if(m!==match()||!teamId())return verificationRules(null);const saved=settingsStore.read(teamId());const speed=win.VC_SCOUT_SPEED_2021;return verificationRules(saved.error?null:saved.profile.compound,saved.error?undefined:saved.profile.pointEffects,saved.error?undefined:saved.profile.verification,{combinations:side=>{const c=speed?.readCatalog?.(m,side);return c&&!c.error?c.rows:null;},liberos:[m?.libero?.playerId,m?.libero?.secondPlayerId].filter(Boolean)});},preserveServeTypeEdit,linkedTypeProposal,replaceServeType});
 // DV4 §2.5.1 (p. 27): codes are always completed with the default skill, type and grade.
 // The coach can turn it off for this session in Opciones de scouting.
 const shorthandActive=()=>shorthandTeam===teamId()?shorthandEnabled:true;
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const button=(text,action,cls='ghost')=>{const b=el('button',text,{type:'button',class:cls});b.addEventListener('click',action);return b;};
 const notice=msg=>win.alert(msg);
 function openImport(){
  if(typeof win.v152OpenExchange!=='function'){notice('El centro de importación todavía no está disponible.');return;}
  win.v152OpenExchange();const modal=$('v152-exchange-modal');win.VC_COMPAT_AUDIT_19320?.mount?.(modal);
  const input=modal?.querySelector('[data-vc19320-file]');
  if(!input){notice('No se encuentra el selector DVW. Utiliza el centro de intercambio.');return;}
  input.click();
 }
 function dialog(id,title){
  let d=$(id);if(d)return d;
  d=el('dialog','',{id,'aria-label':title});d.style.cssText='color:#eaf3ff;background:#102b42;border:1px solid #52718d;border-radius:10px;padding:18px;width:min(560px,92vw);max-height:85dvh;overflow:auto;box-shadow:0 12px 40px #0007';
  const h=el('h2',title);h.style.cssText='font-size:19px;color:inherit;margin:0 0 12px';d.append(h);doc.body.append(d);return d;
 }
 function field(label,control){const l=el('label',label);l.style.cssText='display:flex;flex-direction:column;gap:4px;margin:6px 0;color:inherit';control.style.cssText='color:#14243c;background:#fff;border:1px solid #52718d;padding:7px;border-radius:5px;width:100%;min-width:0';l.append(control);return l;}
 function select(values,selected){const s=el('select');for(const v of values){const o=el('option',names[v]||v,{value:v});s.append(o);}s.value=selected;return s;}
 function openYoutube(){
  const current=match();if(!current){notice('Abre o crea un scouting primero.');return;}
  if(typeof win.v802LoadYouTube!=='function'||!$('v802-youtube-url')){notice('El reproductor de YouTube aún no está disponible.');return;}
  const d=dialog('vc217-youtube-dialog','Abrir vídeo de YouTube');d.replaceChildren(el('h2','Abrir vídeo de YouTube'));
  const input=el('input','',{type:'text',placeholder:'https://www.youtube.com/watch?v=…',autocomplete:'off'});input.value=current.matchModeMedia?.youtubeUrl||'';
  const status=el('p','Se reproducirá dentro de Scouting. El vídeo debe permitir la reproducción insertada.',{'aria-live':'polite'});
  const load=()=>{const id=youtubeVideoId(input.value);if(!id){status.textContent='Introduce un enlace de vídeo válido de YouTube, no una lista de reproducción.';return;}if(match()!==current){status.textContent='El scouting ha cambiado. Cierra y vuelve a abrir el selector.';return;}
   $('v802-youtube-url').value='https://www.youtube.com/watch?v='+id;d.close();void win.v802LoadYouTube();};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();load();}});
  d.append(field('Enlace o ID del vídeo',input),status,button('Cargar vídeo',load,'primary'),button('Cancelar',()=>d.close()));if(!d.open)d.showModal();input.focus();
 }
 function extensions(target){if(!openCodeExtensions(win,{input:$(target),dialog,el,button,field}))notice('Abre un set activo y un código de scouting.');}
 function openCodes(target){
  const current=match(),currentTeam=teamId(),destination=$(target);if(!current||!destination){notice('Abre un scouting activo.');return;}
  let saved=settingsStore.read(currentTeam),config=structuredClone(saved.profile.draft),profile=structuredClone(saved.profile.compound),effects=structuredClone(saved.profile.pointEffects),effectsInvalid=new Set();
  const d=dialog('vc217-code-dialog','Opciones de scouting');d.replaceChildren(el('h2','Opciones de scouting'));
  const sameContext=()=>match()===current&&teamId()===currentTeam;
  const dialogAccount=win.VC_V962_CLOUD_EFFICIENT?.getAccountId?.()||'';
  const storeStatus=el('p',saved.error||(saved.shared?'Perfil compartido de este equipo. El estado de entrega se consulta en Nube.':'Preferencias locales de este equipo. Puedes compartir el perfil al guardar.'),{'aria-live':'polite'});
  storeStatus.id='vc2175-settings-status';
  const share=el('input','',{id:'vc2175-share-profile',type:'checkbox'});share.checked=!!saved.shared;share.disabled=!!saved.shared;
  const shareLabel=el('label',' Compartir perfil de este equipo en Nube');shareLabel.prepend(share);
  share.addEventListener('change',()=>{storeStatus.textContent=share.checked?'Al guardar, este perfil pasará a ser el compartido. Las preferencias de dispositivo seguirán siendo locales.':'Perfil local; no se enviará a Nube.';});
  const raw=el('input','',{type:'text',autocomplete:'off',placeholder:'7# · a5SQ# · 5SQ1.3-5'});raw.id='vc2175-preview-code';raw.value=destination.value;
  const hint=el('p','Ajusta los valores predeterminados y las correlaciones del equipo. No se registra ningún contacto ni punto hasta pulsar Añadir en el scouting.');
  const fast=el('input','',{type:'checkbox'});fast.checked=shorthandActive();const fastLabel=el('label',' Completar los códigos cortos con estos valores (por ejemplo «7» → 07AH+). Desmarcar vale solo para esta sesión');fastLabel.prepend(fast);fast.addEventListener('change',()=>{storeStatus.textContent='Pulsa Aceptar para confirmar las preferencias.';});
  const autoServe=el('select','',{id:'vc2178-auto-serve'});for(const [v,t] of [['off','No'],['number','Solo dorsal'],['serve','Dorsal + S']])autoServe.append(el('option',t,{value:v}));autoServe.value=saved.profile.automaticServe;autoServe.addEventListener('change',dirty);
  const autoSet=el('select','',{id:'vc21781-auto-set'});for(const [v,t] of [['off','No'],['x','Sí · ataque con X']])autoSet.append(el('option',t,{value:v}));autoSet.value=saved.profile.automaticSet?'x':'off';autoSet.addEventListener('change',dirty);
  const autoSub=el('input','',{id:'vc21714-auto-sub',type:'checkbox'});autoSub.checked=saved.profile.automaticSubstitution;autoSub.addEventListener('change',dirty);
  const serveOrigin=el('input','',{id:'vc21712-serve-origin',type:'checkbox'}),twoHands=el('input','',{id:'vc21712-two-hands',type:'checkbox'});
  const cursor=el('select','',{id:'vc21712-cursor'});for(const [v,t] of [['native','Sin cambiar'],['end','Final del código'],['effect','Antes del efecto']])cursor.append(el('option',t,{value:v}));
  let general=null;
  function readRules(){return {serveOrigin:serveOrigin.checked,twoHands:twoHands.checked,editCursor:cursor.value,blockInfo:general?.blockInfo()||saved.profile.normalization.blockInfo||'none',attackCones:general?.attackCones?.()||saved.profile.normalization.attackCones||{left:false,right:false,center:false},compoundAuto:general?.compoundAuto?.()||saved.profile.normalization.compoundAuto||{enabled:false,AB:true,AD:true,SR:true}};}
  function loadRules(p){serveOrigin.checked=p.serveOrigin;twoHands.checked=p.twoHands;cursor.value=p.editCursor;}
  loadRules(saved.profile.normalization);
  for(const n of [serveOrigin,twoHands,cursor])n.addEventListener('change',()=>{dirty();render();});
  const skill=select(SKILLS,config.skill);skill.id='vc2175-default-skill';skill.addEventListener('change',()=>{config.skill=skill.value;dirty();render();});
  const ui=optionsDialog(d,el,button,saved.profile,dirty);
  const {panels,group,columns}=ui;
  const settings=el('table'),header=el('tr');
  header.append(el('th','Fundamento'),el('th','Tipo'),el('th','Resultado'));settings.append(header);
  for(const s of SKILLS){
   const row=el('tr'),type=select(typesFor('A'),config.bySkill[s].type),grade=select(GRADES,config.bySkill[s].grade);
   for(const o of type.options)o.disabled=!typesFor(s).includes(o.value);
   row.append(el('th','['+s+'] '+names[s],{scope:'row'}));
   for(const control of [type,grade]){
    control.setAttribute('aria-label',(control===type?'Tipo de ':'Resultado de ')+names[s]);
    const cell=el('td');cell.append(control);row.append(cell);
   }
   type.id='vc2175-type-'+s;grade.id='vc2175-grade-'+s;type.addEventListener('change',()=>{config.bySkill[s].type=type.value;dirty();render();});grade.addEventListener('change',()=>{config.bySkill[s].grade=grade.value;dirty();render();});settings.append(row);}
  const result=el('div','',{'aria-live':'polite'});result.id='vc2175-preview-result';result.style.cssText='margin:10px 0;padding:10px;background:#081b2c;border-radius:6px;white-space:pre-wrap;overflow-wrap:anywhere';
  let latest=null;
  function render(){if(match()!==current||teamId()!==currentTeam){latest=null;result.textContent='El partido ha cambiado. Cierra y vuelve a abrir la consola.';use.disabled=true;return;}
   if(saved.error){latest=null;result.textContent=saved.error;use.disabled=true;return;}
   if(!raw.value.trim()){latest=null;result.textContent='Introduce un código.';use.disabled=true;return;}
   const liveSettings=settingsStore.read(currentTeam);if(!saved.error&&(liveSettings.error||liveSettings.token!==saved.token)){latest=null;result.textContent='El perfil ha cambiado. Cierra y vuelve a abrir los ajustes.';use.disabled=true;return;}
   if(JSON.stringify(profile)!==JSON.stringify(saved.profile.compound)){latest=null;result.textContent='Guarda las correlaciones para previsualizar con las reglas activas.';use.disabled=true;return;}
   const set=win.VC_SCOUT_VIDEO_BRIDGE?.getCurrentSet?.(current);
   latest=previewDraft(raw.value,config,{normalize:(r,c)=>normalizeConfiguredDraft(r,c,readRules()),match:current,set,parse:win.v680ParseCode,compound:(code,m)=>win.VC_SCOUT_CORE?.previewAutomaticSet?.(code,m)||win.VC_SCOUT_CORE?.previewCompoundActions?.(code,m),validate:win.scoutV680ValidateAction});
   result.textContent=latest.error?latest.error:[`Código: ${latest.code}`,latest.added.length?'Valores añadidos: '+latest.added.join(', '):'',...latest.actions.map(a=>[a.code, a.team==='opponent'?'Rival':'Local',names[a.skill]||a.skill,a.evaluation,a.origin||a.destination?`${a.origin||'—'} → ${a.destination||'—'}`:'',...a.warnings].filter(Boolean).join(' · '))].filter(Boolean).join('\n');use.disabled=!!latest.error;}
  const use=button('Pasar a la entrada de scouting',()=>{render();if(!latest||latest.error||destination!==$(target))return;destination.value=latest.code;destination.dispatchEvent(new win.Event('input',{bubbles:true}));d.close();destination.focus();},'primary');
  raw.addEventListener('input',render);raw.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();use.click();}});
  const correlation=el('details');correlation.append(el('summary','Correlaciones de códigos compuestos'));
  correlation.append(el('p','Define la evaluación inferida del saque o ataque a partir del segundo contacto. Los resultados terminales quedan protegidos. «Separar» exige registrar los dos contactos por separado.'));
  const form=el('div');
  function dirty(){storeStatus.textContent='Cambios sin guardar.';}
  function drawProfile(){form.replaceChildren();for(const [related,label] of [['R','Saque → recepción'],['B','Ataque → bloqueo'],['D','Ataque → defensa']]){
   const group=el('fieldset');group.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:6px 0';group.append(el('legend',label));
   for(const grade of compoundGrades){const allowed=allowedComplement(related,grade),control=el('select','',{'data-vc2175-related':related,'data-vc2175-grade':grade});const values=allowed.length?allowed:[profile[related][grade]];
    for(const value of values)control.append(el('option',value??'Separar',{value:value??'off'}));control.value=profile[related][grade]??'off';control.disabled=!allowed.length;
    control.addEventListener('change',()=>{profile[related][grade]=control.value==='off'?null:control.value;drawFirstView();dirty();render();});group.append(field(grade+' →',control));}
   form.append(group);
  }drawFirstView();}
  // DV4 §2.3.4.3 (p. 16): read-only view by the grade of the first contact.
  const firstView=el('table');firstView.id='vc21275-compound-view';firstView.style.cssText='border-collapse:collapse;margin:6px 0;font-family:monospace;text-align:center';
  function drawFirstView(){const view=compoundByFirstGrade(profile);firstView.replaceChildren();if(!view)return;
   const head=el('tr');for(const [,,a,b] of compoundPairs)head.append(el('th',a),el('th',b));firstView.append(head);
   for(const g of firstGradeOrder){const tr=el('tr');for(const [related] of compoundPairs){const cell=el('td',view[related][g]);cell.dataset.vc21275Related=related;cell.dataset.vc21275Grade=g;cell.style.cssText='border:1px solid #8888;padding:2px 10px;min-width:2.5em;background:#fff2';tr.append(el('th',g),cell);}firstView.append(tr);}}
  drawProfile();
  correlation.append(form,el('p','Vista por valoración del primer contacto, como en la tabla del manual. Cada casilla muestra las valoraciones del segundo contacto que la deducen.'),firstView,button('Valores predeterminados',()=>{if(!sameContext())return;profile=compoundDefaults();drawProfile();dirty();render();}));
  // DV4 2.3.4.1 (p. 15) «Points or Side Out»: losing and winning symbols per skill.
  const pointTable=el('details');pointTable.id='vc21273-point-effects';pointTable.append(el('summary','Efectos de los puntos'));
  pointTable.append(el('p','Valoraciones que hacen perder o ganar el punto al equipo que toca el balón. VER las usa para comprobar que el punto está bien asignado; no cambian marcadores ni contactos.'));
  const effectsGrid=el('div');effectsGrid.style.cssText='display:grid;grid-template-columns:auto minmax(64px,110px) minmax(64px,110px);gap:4px 8px;align-items:center;margin:6px 0';
  const effectsStatus=el('p','',{'aria-live':'polite'});
  function drawEffects(){effectsGrid.replaceChildren(el('span',''),el('b','Pierde el punto'),el('b','Gana el punto'));effectsInvalid.clear();effectsStatus.textContent='';
   for(const s of EFFECT_SKILLS){const inputs=['lose','win'].map(v=>{const input=el('input','',{type:'text',maxlength:'6',autocomplete:'off',spellcheck:'false',id:`vc21273-effect-${s}-${v}`,'aria-label':`${names[s]} · ${v==='lose'?'pierde':'gana'} el punto`});input.value=effectSymbols(effects,s,v);input.style.fontFamily='monospace';return input;});
    const apply=()=>{const next=withEffectSymbols(effects,s,inputs[0].value,inputs[1].value);for(const input of inputs)input.setAttribute('aria-invalid',next?'false':'true');
     if(next){effects=next;effectsInvalid.delete(s);}else effectsInvalid.add(s);
     effectsStatus.textContent=effectsInvalid.size?'Usa solo # + ! - / =, sin repetir un símbolo ni ponerlo en las dos columnas.':'';dirty();};
    for(const input of inputs)input.addEventListener('input',apply);
    const label=el('label',names[s]);label.htmlFor=inputs[0].id;label.style.textAlign='right';effectsGrid.append(label,...inputs);}
  }
  drawEffects();
  pointTable.append(effectsGrid,effectsStatus,button('Valores predeterminados',()=>{if(!sameContext())return;effects=pointEffectsDefaults();drawEffects();dirty();}));
  function saveSettings(){
   if(!sameContext()){storeStatus.textContent='El partido o equipo ha cambiado. Cierra y vuelve a abrir.';return;}
   if(saved.error){storeStatus.textContent=saved.error;return;}
   if(effectsInvalid.size){storeStatus.textContent='Corrige la tabla de efectos de los puntos antes de guardar.';ui.activate(7);pointTable.open=true;return;}
   if((share.checked||saved.shared)&&(win.VC_V962_CLOUD_EFFICIENT?.getAccountId?.()||'')!==dialogAccount){storeStatus.textContent='La cuenta de Nube ha cambiado. Cierra y vuelve a abrir.';return;}
   const extra=ui.collect();if(extra.error){storeStatus.textContent=extra.error;return;}
   const next=settingsStore.save(currentTeam,{...extra,schema:saved.profile.schema,draft:config,compound:profile,automaticServe:autoServe.value,automaticSet:autoSet.value==='x',automaticSubstitution:autoSub.checked,normalization:readRules(),pointEffects:effects,advanced:advanced.read(),verification:verification.read()},saved.token,{share:share.checked});
   if(next.error){storeStatus.textContent=next.error;return;}
   saved=next;share.checked=!!saved.shared;share.disabled=!!saved.shared;shorthandEnabled=fast.checked;shorthandTeam=currentTeam;storeStatus.textContent=saved.shared?(saved.unchanged?'Perfil compartido sin cambios. Consulta Nube para verificar la entrega.':'Perfil compartido guardado localmente · envío pendiente de confirmación en Nube.'):'Preferencias guardadas y aplicadas a este equipo en este dispositivo.';render();d.close();
  }
  const saveButton=button('Aceptar',saveSettings,'primary');saveButton.id='vc2175-save';
  function loadDraft(fresh){ui.load(fresh);advanced.load(fresh);verification.load(fresh);config=structuredClone(fresh.draft);profile=structuredClone(fresh.compound);effects=structuredClone(fresh.pointEffects);drawEffects();autoServe.value=fresh.automaticServe;autoSet.value=fresh.automaticSet?'x':'off';autoSub.checked=fresh.automaticSubstitution;loadRules(fresh.normalization);general.load(fresh);skill.value=config.skill;for(const s of SKILLS){$('vc2175-type-'+s).value=config.bySkill[s].type;$('vc2175-grade-'+s).value=config.bySkill[s].grade;}drawProfile();dirty();render();}
  const reset=button('Restaurar valores originales (borrador)',()=>{if(!sameContext())return;fast.checked=false;loadDraft(settingsDefaults());});
  const transfer=el('details');transfer.append(el('summary','Intercambiar perfil de codificación (JSON)'));
  const portable=el('textarea','',{rows:'5',maxlength:'20000',spellcheck:'false',id:'vc2175-profile-json'});
  transfer.append(el('p','Reglamento, sincronización, valores predeterminados, correlaciones, efectos de los puntos y automatismos de saque, colocación y sustitución. No incluye partidos, jugadores, datos de vídeo ni credenciales.'),field('Perfil JSON',portable),button('Mostrar perfil guardado',()=>{if(!sameContext()||saved.error)return;portable.value=JSON.stringify(saved.profile,null,2);portable.select();}),button('Cargar JSON como borrador',()=>{if(!sameContext())return;try{if(portable.value.length>20000)throw Error();const v=validateSettings(JSON.parse(portable.value));if(!v)throw Error();loadDraft(v);storeStatus.textContent='Perfil válido cargado como borrador. Pulsa Aceptar.';}catch{storeStatus.textContent='JSON inválido o incompatible. No se ha aplicado ningún cambio.';}}));
  const tools=group('Herramientas profesionales'),verify=group('Comprobación de rallies'),backup=group('Copia de seguridad');
  tools.append(button('Extensiones del código (Ctrl+Espacio)',()=>{if(!sameContext())return;d.close();extensions(target);}));
  tools.append(button('Sintaxis del código',()=>{if(!sameContext())return;d.close();openCodeSyntax(win,{target});}));
  tools.append(button('Reasignación del teclado',()=>{if(!sameContext())return;d.close();keyboardRemap.open();}));
  tools.append(button('Base de equipos',()=>{if(!sameContext())return;d.close();openTeamDatabase(win);}));
  tools.append(button('Opciones generales',()=>{if(!sameContext())return;d.close();openGeneralOptions(win);}));
  tools.append(button('Internet · Ventana web',()=>{if(!sameContext())return;d.close();openWebWindow(win);}));
  const capture=win.VC_CAPTURE_21330||(win.VC_CAPTURE_21330=createCapture(win));
  tools.append(button('Vídeo · Captura',()=>{if(!sameContext())return;d.close();capture.open();}),button('Vídeo · Streaming',()=>{if(!sameContext())return;d.close();openStreaming(win);}),button('Vídeo · Convertir',()=>{if(!sameContext())return;d.close();openConvert(win);}));
  tools.append(button('Archivo de síntesis',()=>{if(!sameContext())return;d.close();openSynthesisArchive(win);}));
  tools.append(button('Manual de la app',()=>{if(!sameContext())return;d.close();openGuide(win);}));
  tools.append(button('Reconstruir alineación por sacadores',()=>{if(!sameContext())return;d.close();openAutomaticLineup(win,{dialog,el,button,field});}));
  for(const [caption,action] of [['Teclado y mandos DV','keyboard'],['Macros','macros'],['Perfiles tácticos · combinaciones y llamadas','profiles'],['Verificación de rallies','verify'],['Sincronización de vídeo','videosync'],['Preparación del partido','setup'],['Descargar copia JSON','backup']])({verify,videosync:ui.alignment,backup}[action]||tools).append(button(caption,()=>{if(!sameContext()){storeStatus.textContent='El contexto ha cambiado.';return;}d.close();if(!win.VC_PRO_SCOUTING_WORKSPACE_2023?.runAction?.(action))notice('Herramienta no disponible en este contexto.');}));
  for(const [caption,command] of [['Combinaciones de ataque','catalog-open'],['Llamadas del colocador','call-open']])tools.append(button(caption,()=>{if(!sameContext()){storeStatus.textContent='El contexto ha cambiado.';return;}d.close();const api=win.VC_PRO_SCOUTING_WORKSPACE_2023;const ready=api?.ensureHome?.();const target=$('vc2021-dock')?.querySelector(`[data-vc2021-command="${command}"]`);if(!ready||!target||target.disabled){notice('Editor táctico no disponible en este contexto.');return;}target.click();}));
  const defaults=columns(field('Fundamento predeterminado',skill),settings);defaults.classList.add('defaults');
  panels[0].append(group('Valores predeterminados',hint,defaults,el('p','Tipos de balón · H alta · M media · Q rápida · T tensa · U súper · N veloz · O otro. Saque y recepción admiten H, M y Q.')));
  // DV4 pp. 28, 29 and 32: frames, option buttons and check boxes as in the handbook windows.
  const dv=dvOptionTabs({el,group,columns,dirty,profile:saved.profile});d.querySelector('style').append(dv.css);
  general=dv.general({serveOrigin,twoHands,cursor,autoServe,autoSet,autoSub});
  general.node.firstElementChild.append(group('Abreviaturas',fastLabel));panels[1].append(general.node,general.hidden);
  const rebuildLineup=button('Reconstruir alineación ahora',()=>{if(!sameContext())return;d.close();openAutomaticLineup(win,{dialog,el,button,field});});
  const advanced=dv.advanced({syncKey:ui.inputs.sync.key,rebuild:rebuildLineup});
  const verification=dv.verification();
  panels[2].append(advanced.node);
  panels[2].append(columns(tools,group('Perfil de equipo',shareLabel,transfer,reset)));
  panels[4].append(backup);
  backup.insertBefore(el('p','El navegador no puede escribir automáticamente en una memoria USB al cerrar cada rally. Descarga la copia y guárdala en la unidad que elijas.'),backup.lastChild);
  panels[6].append(columns(verification.node,verify),group('Vista previa del código',field('Código',raw),result,use));
  pointTable.open=true;panels[7].append(pointTable,correlation);
  const footer=el('footer');footer.append(storeStatus,saveButton,button('Cancelar',()=>d.close()));d.append(footer);
  render();if(!d.open)d.showModal();ui.activate(0);
 }
 function add(host,id,label,fn){if(!host||$(id))return;const b=button(label,fn);b.id=id;host.append(b);}
 // DV4 p. 32 «Apply automatic data verification»: after each closed rally the same
 // checks as VER run on that rally only. A notice offers the review; nothing is edited.
 let autoVerifyKey='',autoVerifyTimer=0;
 function automaticVerification(){
  const m=match(),api=win.VC_PRO_SCOUTING_WORKSPACE_2023;if(!m||!teamId()||typeof api?.rallyAudit!=='function')return;
  const rules=win.VC_COMPOUND_PROFILE_2174?.verification?.(m);if(!rules?.automatic)return;
  const sets=Array.isArray(m.sets)?m.sets:[],si=sets.length-1,rallies=Array.isArray(sets[si]?.rallies)?sets[si].rallies:[],ri=rallies.length-1;
  const step=nextAutoVerify(autoVerifyKey,m,Date.now());autoVerifyKey=step.key;if(!step.check)return; // opening a match does not re-check history
  const issues=api.rallyAudit(m,'partial',rules).issues.filter(x=>x.si===si&&x.ri===ri);
  let note=$('vc21278-auto-verify');
  if(!issues.length){note?.remove();return;}
  if(!note){note=el('div','',{id:'vc21278-auto-verify',role:'status'});note.style.cssText='position:fixed;right:12px;bottom:12px;z-index:30;max-width:360px;background:#5a3b00;color:#fff;border:1px solid #f0b400;border-radius:8px;padding:8px 10px;font-size:13px;box-shadow:0 6px 20px #0006';doc.body.append(note);}
  note.replaceChildren(el('b',`Verificación automática · rally ${ri+1}: ${issues.length} ${issues.length===1?'aviso':'avisos'}`),el('p',issues[0].message),button('Revisar',()=>{note.remove();api.runAction?.('verify');}),button('Cerrar',()=>note.remove()));
 }
 doc.addEventListener('vc:matchstatechange',()=>{win.clearTimeout(autoVerifyTimer);autoVerifyTimer=win.setTimeout(automaticVerification,150);});
 // DV4 p. 29 «Automatic line up · ask»: after a side-out, ask the dorsal of the new server
 // when that team's lineup is unknown. The answer feeds «Reconstruir alineación».
 const serveObs=createServeObservations(()=>win.localStorage);let askKey=null,askTimer=0;
 function askServer(){
  const m=match(),t=teamId();if(!m||!t)return;
  const adv=settingsStore.read(t).profile?.advanced;if(!adv?.autoLineup||adv.lineupMode!=='ask')return;
  const sets=Array.isArray(m.sets)?m.sets:[],set=sets.find(x=>Number(x?.number)===Number(m.currentSet))||sets.at(-1),turn=sideOutTurn(set);
  const k=turn?`${m.id}:${turn.set}:${turn.team}:${turn.offset}`:`${m.id}:none`;
  if(askKey===null||!askKey.startsWith(m.id+':')){askKey=k;return;} // opening a match does not ask about history
  if(!turn||k===askKey)return;askKey=k;
  if(!lineupUnknown(set.rallies.at(-1),turn.team)||serveObs.get(m.id,turn.set,turn.team,turn.offset))return;
  let box=$('vc21380-ask-server');box?.remove();
  box=el('form','',{id:'vc21380-ask-server',role:'dialog','aria-label':'Dorsal del sacador'});
  box.style.cssText='position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:40;background:#1d2733;color:#fff;border:1px solid #f0b400;border-radius:8px;padding:10px 12px;display:flex;gap:8px;align-items:center;font:13px Arial,sans-serif;box-shadow:0 6px 20px #0008';
  const input=el('input','',{type:'text',inputmode:'numeric',maxlength:'2',autocomplete:'off','aria-label':'Dorsal'});input.style.cssText='width:48px;font:700 16px Arial;text-align:center';
  const close=()=>{box.remove();(doc.getElementById('v800-code')||doc.getElementById('v113-video-code'))?.focus?.();};
  box.append(el('span',`Side-out · saca ${turn.team==='ours'?'tu equipo':'el rival'} (turno ${turn.offset+1}). Dorsal del sacador:`),input,button('OK',()=>box.requestSubmit()),button('Omitir',close));
  box.addEventListener('submit',e=>{e.preventDefault();if(input.value&&!serveObs.set(m.id,turn.set,turn.team,turn.offset,input.value)){input.select();return;}close();});
  box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}});
  doc.body.append(box);input.focus();
 }
 doc.addEventListener('vc:matchstatechange',()=>{win.clearTimeout(askTimer);askTimer=win.setTimeout(askServer,180);});
 function mount(){
  guardSubstitutionLimit();guardCloseScouting();exitRelease();
  mountSmartTime(win,syncPreferences);
  add(doc.querySelector('#vc52-presence-bar .vc52-scout-actions'),'vc217-dvw','Importar DVW',openImport);
  add(doc.querySelector('#v800-empty > div'),'vc217-dvw-empty','Importar DVW',openImport);
  add(doc.querySelector('.v123-switch-actions'),'vc217-dvw-workspace','Importar DVW',openImport);
  // Source selector had no ID despite the existing cockpit relocation targeting that ID.
  const selector=doc.querySelector('#v112-video-drawer .v116-source-selector');if(selector&&!selector.id)selector.id='v116-source-selector';
  const tools=doc.querySelector('#v112-video-drawer .v800-video-actions');
  add(tools,'vc217-youtube','YouTube',openYoutube);
  add(tools,'vc21711-video-extensions','Extensiones',()=>extensions('v113-video-code'));
  add(tools,'vc21290-video-syntax','Sintaxis',()=>openCodeSyntax(win,{target:'v113-video-code'}));
  add(tools,'vc217-video-codes','Códigos Pro+',()=>openCodes('v113-video-code'));
  add(doc.querySelector('#scout-match-mode .v112-code-label'),'vc21711-direct-extensions','Extensiones',()=>extensions('v800-code'));
  add(doc.querySelector('#scout-match-mode .v112-code-label'),'vc21290-direct-syntax','Sintaxis',()=>openCodeSyntax(win,{target:'v800-code'}));
  add(doc.querySelector('#scout-match-mode .v112-code-label'),'vc217-direct-codes','Códigos Pro+',()=>openCodes('v800-code'));
 }
 installMatchSheets(win);
 installQuickExtensions(win,extensions);
 const keyboardRemap=installKeyboardRemap(win,{syncKey:()=>syncPreferences()?.key||'F12',notice});
 installVideoShortcuts(win);
 const syncPreferences=()=>settingsStore.read(teamId()).profile.sync;
 // DV4 p. 30 «Regulation» (indoor): read by the native set/match closure and the substitution form.
 const indoorRegulation=()=>{const t=teamId();if(!t)return null;const r=settingsStore.read(t);return r.error?null:r.profile.regulation?.indoor||null;};
 win.VC_SCOUT_REGULATION_21300=indoorRegulation;
 win.VC_SCOUT_SET_TARGET_21300=n=>{const r=indoorRegulation();return r?(Number(n)===r.sets?r.decider:r.points):null;};
 win.VC_SCOUT_SETS_TO_WIN_21300=()=>{const r=indoorRegulation();return r?Math.ceil(r.sets/2):null;};
 function guardSubstitutionLimit(){
  const save=win.v120SaveChange;if(typeof save!=='function'||save.vc21300)return;
  const guarded=function(...args){
   const m=match(),rule=indoorRegulation(),team=$('v120-change-team')?.value;
   if(m&&rule&&['ours','opponent'].includes(team)){
    const set=Number(m.currentSet),done=(Array.isArray(m.events)?m.events:[]).filter(e=>e?.type==='substitution'&&e.team===team&&Number(e.setNumber)===set).length;
    if(done>=rule.substitutions&&!win.confirm(`${team==='ours'?'Tu equipo':'El rival'} ya ha hecho ${done} sustituciones en este set y el reglamento permite ${rule.substitutions}. ¿Registrar el cambio igualmente?`))return;
   }
   return save.apply(this,args);
  };
  guarded.vc21300=true;win.v120SaveChange=guarded;
 }
 // DV4 p. 76 «Close Scouting»: before closing, the program checks the codes and offers the first error.
 function guardCloseScouting(){
  const exit=win.scoutV6102SaveAndExit;if(typeof exit!=='function'||exit.vc21300)return;
  const guarded=function(...args){
   const m=match(),api=win.VC_PRO_SCOUTING_WORKSPACE_2023;
   if(m&&typeof api?.rallyAudit==='function'){
    const report=api.rallyAudit(m,'partial',win.VC_COMPOUND_PROFILE_2174?.verification?.(m)||null);
    if(report.errors>0&&win.confirm(`La verificación ha encontrado ${report.errors} ${report.errors===1?'error':'errores'} en los códigos. ¿Quieres revisarlos antes de cerrar?`)){api.runAction?.('verify');return false;}
   }
   const id=m?.id;
   return Promise.resolve(exit.apply(this,args)).then(out=>{if(id!=null&&!match())exitRelease()?.released(id);return out;});
  };
  guarded.vc21300=true;win.scoutV6102SaveAndExit=guarded;
 }
 // V21.52.0: after «Guardar y salir» the studio re-entry (v800Open) must not resume the saved match.
 let release=null;
 function exitRelease(){
  const bridge=win.VC_SCOUT_VIDEO_BRIDGE;if(!bridge||typeof bridge.activateMatch!=='function')return null;
  if(!release||release.bridge!==bridge){release=createExitRelease(bridge);release.bridge=bridge;}
  const open=win.v800Open;
  if(typeof open==='function'&&!open.vc21520){const wrapped=function(...a){return release.automatic(()=>open.apply(this,a));};wrapped.vc21520=true;win.v800Open=wrapped;}
  return release;
 }
 installAlignment(win,syncPreferences);
 installAutomaticServe(win,settingsStore);
 installSubstitutionSuggestions(win,settingsStore);
 // Opt-in normalization happens before the existing handler, never submits itself.
 function expandBeforeNative(input,e){
  if(!input||!input.value.trim()||e.isComposing||/\s/.test(input.value.trim()))return;
  const m=match();if(!m||m.dvImport||m.status==='finished'||win.VC_SCOUT_VIDEO_BRIDGE?.getCurrentSet?.(m)?.finished)return;
  const saved=settingsStore.read(teamId());
  const result=normalizeConfiguredDraft(input.value,saved.profile.draft,saved.profile.normalization,shorthandActive());
  if(saved.error&&!result.passThrough&&(result.error||result.added.length)){e.preventDefault();e.stopImmediatePropagation();notice(saved.error);return;}
  if(result.error){e.preventDefault();e.stopImmediatePropagation();notice(result.error);return;}
  if(result.passThrough)return;
  if(result.added.length){
   const check=win.v680ParseCode?.(result.code,m,null);if(!check?.action||check.error){e.preventDefault();e.stopImmediatePropagation();notice(check?.error||'No se pudo validar la normalización.');return;}
   input.value=result.code;
  }
 }
 doc.addEventListener('focusin',e=>{const input=e.target;if(!/^scout-v680-edit-code-\d+$/.test(input?.id||'')||!match())return;const saved=settingsStore.read(teamId());if(saved.error)return;const pos=editCursorIndex(input.value,saved.profile.normalization.editCursor);if(pos!==null)input.setSelectionRange?.(pos,pos);});
 // DV4 p. 29 «Extended»: the analyst picks how the extensions menu opens, or turns it off.
 const extensionPrefs=()=>settingsStore.read(teamId()).profile.advanced||{extensions:true,extensionKey:'ctrlspace',extensionOther:'F2'};
 const codeTarget=e=>['v800-code','v113-video-code'].includes(e.target?.id);
 doc.addEventListener('keydown',e=>{if(!codeTarget(e)||e.altKey||e.metaKey||e.isComposing)return;const p=extensionPrefs();if(!p.extensions)return;
  const hit=p.extensionKey==='ctrlspace'?e.ctrlKey&&!e.shiftKey&&(e.code==='Space'||e.key===' '):p.extensionKey==='other'&&!e.ctrlKey&&!e.shiftKey&&e.key===p.extensionOther;
  if(hit){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)extensions(e.target.id);}},true);
 doc.addEventListener('contextmenu',e=>{if(!codeTarget(e))return;const p=extensionPrefs();if(p.extensions&&p.extensionKey==='popup'){e.preventDefault();extensions(e.target.id);}},true);
 doc.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&['v800-code','v113-video-code'].includes(e.target?.id))expandBeforeNative(e.target,e);},true);
 doc.addEventListener('click',e=>{const b=e.target?.closest?.('button');if(!b)return;
  if(b.id==='v857-add-code-btn')expandBeforeNative($('v800-code'),e);
  else if(b.matches('.v113-video-code-row button.primary'))expandBeforeNative($('v113-video-code'),e);},true);
 mount();let pending=false;const observer=new win.MutationObserver(()=>{if(pending)return;pending=true;win.requestAnimationFrame(()=>{pending=false;mount();});});for(const id of ['scout-match-mode','scout-workspace-v900','scout-video-hub']){const view=$(id);if(view)observer.observe(view,{childList:true,subtree:true});}return true;
}
