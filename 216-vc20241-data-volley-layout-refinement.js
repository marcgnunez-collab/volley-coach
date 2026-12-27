/* Volley Coach V20.2.4.1 — Data Volley Layout Refinement
 * Pure UI shell adapter. Does not create a score, rally, video stream, or scouting record.
 * Reuses #v11-sidebar, #v11-main, #v11-topbar, #v112-video-drawer,
 * #v113-video-code-panel, #vc1613-board and the native scoreboard.
 */
(function(root, make){
 'use strict';
 const api=make(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(!root?.document)return;
 if(root.VC_DV_LAYOUT_20241)return;
 root.VC_DV_LAYOUT_20241=api;
 if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',api.boot,{once:true});
 else api.boot();
})(typeof window!=='undefined'?window:null,function(root){
 'use strict';
 const VERSION='21.3.4';
 const KEY='vc20241.suggestedWorkspace';
 const defaults=Object.freeze({leftHidden:true,globalLeftHidden:false,right:'full',sourceOpen:false,elite:false,panelWidth:380});
 const safeWidth=x=>[320,380,460].includes(x)?x:380;
 const safeRight=x=>['full','compact','hidden'].includes(x)?x:'full';
 function normalize(settings){const s=settings&&typeof settings==='object'?settings:{};
  return {leftHidden:typeof s.leftHidden==='boolean'?s.leftHidden:defaults.leftHidden,
   globalLeftHidden:typeof s.globalLeftHidden==='boolean'?s.globalLeftHidden:defaults.globalLeftHidden,
   right:safeRight(s.right),sourceOpen:typeof s.sourceOpen==='boolean'?s.sourceOpen:defaults.sourceOpen,
   elite:s.elite===true,panelWidth:safeWidth(s.panelWidth)};
 }
 let studioHistorySignature='', settings=normalize(),booted=false,observer=null,menuObserver=null,sidebarObserver=null,timelineSignature=null;
 const doc=()=>root?.document;
 const byId=id=>doc()?.getElementById(id)||null;
 const active=()=>!!byId('scout-match-mode')?.classList.contains('active');
 const desktop=()=>!!root?.matchMedia?.('(min-width:861px)')?.matches;
 const leftHidden=()=>active()?settings.leftHidden:settings.globalLeftHidden;
 function read(){try{const raw=root?.localStorage?.getItem(KEY);return normalize(raw?JSON.parse(raw):null)}catch(_){return normalize()}}
 function persist(){try{root?.localStorage?.setItem(KEY,JSON.stringify(settings))}catch(_){} }
 function sync(){const d=doc(),body=d?.body;if(!body)return false;
  const enabled=active(),wide=desktop(),left=wide&&leftHidden();
  body.classList.toggle('vc20241-workspace',enabled);
  body.classList.toggle('vc20241-left-hidden',left);
  for(const mode of ['full','compact','hidden'])body.classList.toggle('vc20241-right-'+mode,enabled&&settings.right===mode);
  body.classList.toggle('vc20241-source-open',enabled&&settings.sourceOpen);
  body.classList.toggle('vc210-elite',enabled&&settings.elite);
  syncStudio();
  byId('scout-match-mode')?.style?.setProperty('--vc-elite-panel-width',settings.panelWidth+'px');
  d.querySelectorAll('[data-vc20241-elite]').forEach(button=>{
   button.textContent=settings.elite?'Vista clásica':'Vista Elite';
   button.setAttribute('aria-pressed',String(settings.elite));
  });
  d.querySelectorAll('[data-vc20241-width]').forEach(select=>{
   select.value=String(settings.panelWidth);select.disabled=!settings.elite||settings.right==='hidden';
  });
  d.querySelectorAll('[data-vc20241-preset]').forEach(button=>button.setAttribute('aria-pressed',String(settings.elite&&button.dataset.vc20241Preset===settings.right)));
  const side=byId('v11-sidebar'),overlay=byId('v11-sidebar-overlay');
  if(wide&&side?.classList.contains('open')){
   side.classList.remove('open');overlay?.classList.remove('open');
  }
  const mobileOpen=!!side?.classList.contains('open');
  const toggle=d.querySelector('#v11-topbar .v11-menu-toggle');
  if(toggle){
   toggle.setAttribute('aria-controls','v11-sidebar');
   toggle.setAttribute('aria-expanded',String(wide?!left:mobileOpen));
   toggle.setAttribute('aria-label',wide?(left?'Mostrar navegación principal':'Ocultar navegación principal'):(mobileOpen?'Cerrar navegación principal':'Abrir navegación principal'));
   toggle.title=wide?(left?'Mostrar menú principal':'Ocultar menú principal'):(mobileOpen?'Cerrar menú principal':'Abrir menú principal');
  }
  const hide=byId('vc20241-hide-nav');if(hide){hide.title='Ocultar barra izquierda';hide.setAttribute('aria-label','Ocultar barra lateral izquierda');}
  const panel=byId('v113-video-code-panel');
  if(panel){if(enabled&&settings.right==='hidden'&&!byId('v112-video-drawer')?.classList.contains('vc1644-theater')){
    if(panel.contains(d.activeElement))d.querySelector('#vc20241-right-toggle')?.focus?.();
    panel.setAttribute('aria-hidden','true');panel.setAttribute('inert','');
   }else{panel.removeAttribute('aria-hidden');panel.removeAttribute('inert');}}
  const rightLabels={full:'Panel: completo',compact:'Panel: compacto',hidden:'Mostrar código y pista'};
  d.querySelectorAll('[data-vc20241-right]').forEach(button=>{
   button.textContent=rightLabels[settings.right];
   button.title=settings.right==='hidden'?'Volver a mostrar el código rápido y la pista':`Cambiar panel derecho (${settings.right==='full'?'compacto':'oculto'})`;
   button.setAttribute('aria-label',button.title);
  });
  d.querySelectorAll('[data-vc20241-source]').forEach(button=>{
   button.textContent=settings.sourceOpen?'Ocultar fuentes':'Fuente / cámara';
   button.setAttribute('aria-expanded',String(settings.sourceOpen));
  });
  d.querySelectorAll('[data-vc20241-max]').forEach(button=>{
   button.textContent=settings.right==='hidden'?'Restaurar scouting':'Vídeo máximo';
   button.setAttribute('aria-pressed',String(settings.right==='hidden'));
  });
  return enabled;
 }
 function setLeftHidden(value){if(active())settings.leftHidden=!!value;else settings.globalLeftHidden=!!value;
  persist();sync();return leftHidden();}
 function setRight(value){settings.right=safeRight(value);persist();sync();return settings.right;}
 function cycleRight(){return setRight({full:'compact',compact:'hidden',hidden:'full'}[settings.right]);}
 function toggleMax(){return setRight(settings.right==='hidden'?'full':'hidden');}
 function setElite(value){settings.elite=value===true;persist();sync();return settings.elite;}
 function setPanelWidth(value){settings.panelWidth=safeWidth(value);persist();sync();return settings.panelWidth;}
 function setPreset(value){
  if(!['full','compact','hidden'].includes(value)||!active())return false;
  settings.elite=true;settings.right=value;if(value==='compact')settings.panelWidth=320;if(value==='full')settings.panelWidth=460;persist();sync();return true;
 }
 // Read-only, chronological closed rallies. No fabricated time or score.
 function projectTimeline(match){
  const sets=Array.isArray(match?.sets)?match.sets:[];
  return sets.filter(s=>s&&typeof s==='object').map(s=>{
   const number=Number(s.number),rallies=Array.isArray(s.rallies)?s.rallies:[];
   return {number:Number.isInteger(number)&&number>0?number:null,total:rallies.length,
    marks:rallies.slice(-100).map((r,i)=>({index:Math.max(0,rallies.length-100)+i+1,winner:r?.winner==='ours'?'ours':r?.winner==='opponent'?'opponent':'unknown'}))};
  });
 }
 function renderTimeline(match){
  const host=byId('vc211-rally-timeline-items');
  renderStudioHistory(match);
  if(!host||!active()||!settings.elite||byId('v800-shell')?.dataset?.vc52Mode!=='video'||doc()?.hidden)return false;
  const groups=projectTimeline(match),signature=JSON.stringify([match?.id??null,groups]);
  if(timelineSignature===signature&&host.dataset.signature===signature)return true;
  timelineSignature=signature;host.dataset.signature=signature;host.replaceChildren();
  const d=doc();
  if(!groups.some(g=>g.total)){const empty=d.createElement('span');empty.className='vc211-timeline-empty';empty.textContent='Todavía no hay rallies cerrados.';host.append(empty);return true;}
  for(const g of groups){
   const group=d.createElement('div');group.className='vc211-timeline-set';
   const label=d.createElement('span');label.textContent=`Set ${g.number??'—'} · ${g.total}`;group.append(label);
   const strip=d.createElement('div');strip.className='vc211-timeline-strip';strip.setAttribute('role','img');
   const ours=g.marks.filter(m=>m.winner==='ours').length,op=g.marks.filter(m=>m.winner==='opponent').length;
   strip.setAttribute('aria-label',`Últimos ${g.marks.length} rallies: ${ours} propios, ${op} rivales, ${g.marks.length-ours-op} sin resultado`);
   for(const m of g.marks){const mark=d.createElement('span');mark.className='vc211-mark vc211-mark-'+m.winner;mark.title=`Rally ${m.index}: ${m.winner==='ours'?'Punto propio':m.winner==='opponent'?'Punto rival':'Sin resultado'}`;strip.append(mark);}
   group.append(strip);host.append(group);
  }
  return true;
 }
 function focusCode(){if(!active()||(!settings.elite&&!studioActive()))return false;if(settings.right==='hidden')setRight('full');const input=byId('v113-video-code');if(!input)return false;if(byId('v112-video-drawer')?.hasAttribute('data-vc223-float'))changeFloating('code','show');if(input.closest?.('[data-vc25-hidden]'))doc().querySelector('[data-vc25-restore=scouting]')?.click();input.focus?.();return true;}
 function setSourceOpen(value){settings.sourceOpen=!!value;persist();sync();return settings.sourceOpen;}
 // The studio owns layout only. Native input, court, score and media remain in place.
 function studioActive(){return active()&&byId('v800-shell')?.dataset?.vc52Mode==='video'&&!byId('v800-live')?.classList.contains('hidden');}
 function clampPanel(x,y,w,h,W,H){return {x:Math.max(0,Math.min(x,Math.max(0,W-w))),y:Math.max(0,Math.min(y,Math.max(0,H-h)))}}
 // Fullscreen panels share the existing draft but have independent layout state.
 const FLOAT_KEY='vc223.fullscreenPanels';
 const floatNames=['code','court','score','players','history'];
 const floatLabels={code:'Consola',court:'Zonas',score:'Marcador',players:'Jugadores',history:'Historial'};
 const floatDefaults=()=>({code:{x:null,y:null,width:350,hidden:false,min:false},court:{x:null,y:null,width:310,hidden:false,min:false},score:{x:null,y:null,width:270,hidden:false,min:false},players:{x:null,y:null,width:260,hidden:false,min:false},history:{x:null,y:null,width:300,hidden:true,min:false}});
 function normalizeFloating(raw){const result=floatDefaults();for(const name of floatNames){const v=raw?.[name];if(!v)continue;const out=result[name];for(const k of ['x','y'])if(Number.isFinite(v[k]))out[k]=Math.max(0,v[k]);if(Number.isFinite(v.width))out.width=Math.max(240,Math.min(560,v.width));out.hidden=v.hidden===true;out.min=v.min===true;if(v.locked===true)out.locked=true;if(Number.isFinite(v.opacity))out.opacity=Math.max(.65,Math.min(1,v.opacity));}return result;}
 // Independent local display profiles. Only normalized panel geometry is persisted.
 const FLOAT_PROFILES_KEY='vc2147.scoutingLayouts';
 // One gesture at a time across the existing fullscreen panels.
 let activeFloatingGesture=null;
 function cancelFloatingGesture(){activeFloatingGesture?.();}
 const profileSlots=['1','2','3'];
 function normalizeLayoutSlots(raw){const result={};for(const slot of profileSlots){const v=raw?.[slot];if(v&&typeof v==='object'&&!Array.isArray(v)&&floatNames.every(name=>v[name]&&typeof v[name]==='object'))result[slot]=normalizeFloating(v);}return result;}
 function buildFloatingPreset(name){const v=floatDefaults();if(name==='coding'){v.players.hidden=true;v.history.hidden=true;v.court.width=290;v.score.width=240;}else if(name==='review'){v.court.hidden=true;v.players.hidden=true;v.history.hidden=false;v.history.width=410;v.score.width=240;}else if(name!=='standard')return null;return v;}
 // Backward-compatible named profiles: the original slot still contains panel geometry.
 function profileName(value){
  const name=typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/g,' '):'';
  if(!name||name.length>48||/[\u0000-\u001f\u007f]/.test(name))throw Error('Nombre de perfil no válido (1–48 caracteres).');
  return name;
 }
 function readWorkspaceProfiles(store){
  if(typeof store?.getItem!=='function')throw Error('Almacenamiento local no disponible.');
  const raw=store.getItem(FLOAT_PROFILES_KEY);if(raw===null)return {};
  const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Perfiles no válidos.');
  const slots=normalizeLayoutSlots(data),out={};
  for(const slot of Object.keys(data)){
   if(!Object.hasOwn(slots,slot)||floatNames.some(name=>Array.isArray(data[slot][name])))throw Error('Perfil guardado no válido.');
   out[slot]={name:Object.hasOwn(data[slot],'name')?profileName(data[slot].name):'Perfil '+slot,layout:slots[slot]};
  }
  return out;
 }
 function persistWorkspaceProfiles(store,profiles){
  if(typeof store?.setItem!=='function')throw Error('Almacenamiento local no disponible.');
  const data={};for(const slot of profileSlots)if(profiles[slot])data[slot]={...profiles[slot].layout,name:profiles[slot].name};
  store.setItem(FLOAT_PROFILES_KEY,JSON.stringify(data));
 }
 function writeWorkspaceProfile(store,slot,name,layout){
  if(!profileSlots.includes(slot))throw Error('Selecciona un perfil personal.');
  const profiles=readWorkspaceProfiles(store),label=profileName(name),key=label.toLocaleLowerCase('es');
  if(Object.entries(profiles).some(([id,p])=>id!==slot&&p.name.toLocaleLowerCase('es')===key))throw Error('Ya existe un perfil con ese nombre.');
  if(!normalizeLayoutSlots({[slot]:layout})[slot]||floatNames.some(n=>Array.isArray(layout[n])))throw Error('Distribución no válida.');
  profiles[slot]={name:label,layout:normalizeFloating(layout)};persistWorkspaceProfiles(store,profiles);return profiles[slot];
 }
 function deleteWorkspaceProfile(store,slot){
  if(!profileSlots.includes(slot))throw Error('Selecciona un perfil personal.');
  const profiles=readWorkspaceProfiles(store);if(!profiles[slot])return false;
  delete profiles[slot];persistWorkspaceProfiles(store,profiles);return true;
 }
 function mountLayoutProfiles(tools,drawer){const d=doc(),group=d.createElement('span');group.id='vc2147-profiles';group.setAttribute('role','group');group.setAttribute('aria-label','Perfiles de ventanas VC1');
  group.innerHTML='<select aria-label="Distribución de ventanas"><option value="standard">Completa</option><option value="coding">Codificación</option><option value="review">Revisión</option><option value="1">Perfil 1 · vacío</option><option value="2">Perfil 2 · vacío</option><option value="3">Perfil 3 · vacío</option></select><input type="text" maxlength="48" aria-label="Nombre del perfil" placeholder="Nombre del perfil" hidden><button type="button" data-vc2147-load>Aplicar</button><button type="button" data-vc2147-save>Guardar</button><button type="button" data-vc2147-rename>Renombrar</button><button type="button" data-vc2147-delete>Eliminar</button><span role="status" aria-live="polite"></span>';
  const select=group.querySelector('select'),input=group.querySelector('input'),load=group.querySelector('[data-vc2147-load]'),save=group.querySelector('[data-vc2147-save]'),rename=group.querySelector('[data-vc2147-rename]'),remove=group.querySelector('[data-vc2147-delete]'),status=group.querySelector('[role=status]');
  const store=()=>root.localStorage,enabled=()=>drawer.hasAttribute('data-vc223-float');
  const read=()=>readWorkspaceProfiles(store());
  function refresh(message=''){
   const slot=select.value,personal=profileSlots.includes(slot);input.hidden=save.hidden=rename.hidden=remove.hidden=!personal;
   try{const profiles=read(),p=profiles[slot];for(const option of select.options)if(profileSlots.includes(option.value))option.textContent=profiles[option.value]?.name??('Perfil '+option.value+' · vacío');
    input.value=personal?(p?.name??'Perfil '+slot):'';load.disabled=personal&&!p;save.disabled=!personal;rename.disabled=!personal||!p;remove.disabled=!personal||!p;status.textContent=message||(personal?(p?'Guardado en este dispositivo.':'Perfil vacío.'): 'Distribución predefinida.');
   }catch(_){input.value='';load.disabled=personal;save.disabled=rename.disabled=remove.disabled=true;status.textContent='No se pueden leer los perfiles. No se modificarán.';}
  }
  function change(action){try{action();}catch(err){status.textContent=String(err?.message||err);}}
  input.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')e.preventDefault();});
  select.addEventListener('change',()=>refresh());refresh();
  load.addEventListener('click',()=>{if(!enabled())return;change(()=>{const next=buildFloatingPreset(select.value)??read()[select.value]?.layout;if(!next){refresh('Perfil vacío.');return;}cancelFloatingGesture();videoOnlySnapshot=null;floating=normalizeFloating(next);front='score';updateVideoOnlyButton();placeStudioPanel();saveFloating();refresh('Distribución aplicada.');});});
  save.addEventListener('click',()=>{if(!enabled()||!profileSlots.includes(select.value))return;change(()=>{const slot=select.value,p=read()[slot];if(p&&!root.confirm('¿Sustituir el perfil de ventanas seleccionado?'))return;cancelFloatingGesture();writeWorkspaceProfile(store(),slot,input.value,videoOnlySnapshot??floating);refresh('Perfil guardado en este dispositivo.');});});
  rename.addEventListener('click',()=>{if(!enabled())return;change(()=>{const slot=select.value,p=read()[slot];if(!p){refresh('Perfil vacío.');return;}writeWorkspaceProfile(store(),slot,input.value,p.layout);refresh('Nombre actualizado.');});});
  remove.addEventListener('click',()=>{if(!enabled())return;change(()=>{const slot=select.value;if(!profileSlots.includes(slot)||!read()[slot]||!root.confirm('¿Eliminar este perfil? No cambia la disposición actual.'))return;deleteWorkspaceProfile(store(),slot);refresh('Perfil eliminado.');});});
  tools.append(group);
 }
 let floating=floatDefaults(),floatingLoaded=false,front='score',videoOnlySnapshot=null,scoreAnchor=null,historyAnchor=null,builderAnchor=null;
 function readFloating(){if(floatingLoaded)return;floatingLoaded=true;try{floating=normalizeFloating(JSON.parse(root.localStorage.getItem(FLOAT_KEY)||'null'));}catch(_){} }
 function saveFloating(){try{root.localStorage.setItem(FLOAT_KEY,JSON.stringify(videoOnlySnapshot??floating));}catch(_){} }
 function floatPanel(name){return byId(name==='code'?'v113-video-code-panel':'vc223-'+name+'-panel');}
 function placeStudioPanel(){const drawer=byId('v112-video-drawer');if(!drawer?.hasAttribute('data-vc223-float'))return;
  const W=drawer.clientWidth,H=drawer.clientHeight,d=drawer.getBoundingClientRect();
  const consolePanel=floatPanel('code');
  consolePanel?.toggleAttribute('data-vc223-hidden',floating.code.hidden);
  consolePanel?.removeAttribute('data-vc223-min');
  const reserve=floating.code.hidden?0:Math.min(consolePanel?.offsetHeight??0,Math.floor(H*.46))+4;
  const reserved=reserve+'px';if(drawer.style.getPropertyValue('--vc226-reserve')!==reserved)drawer.style.setProperty('--vc226-reserve',reserved);
  const frame=byId('v800-video-frame')?.getBoundingClientRect();
  const top=Math.max(0,Math.min(frame?frame.top-d.top+4:40,H-40));
  const bottom=Math.max(top+40,Math.min(frame?frame.bottom-d.top-4:H-reserve-8,H-reserve-4));
  drawer.style.setProperty('--vc223-top',top+'px');drawer.style.setProperty('--vc223-max-height',Math.max(40,bottom-top)+'px');
  for(const name of floatNames){const panel=floatPanel(name),v=floating[name];if(!panel)continue;
   if(name==='code'){const toggle=byId('vc223-toggle-code');if(toggle){const label=v.hidden?'Consola +':'Consola';if(toggle.textContent!==label)toggle.textContent=label;toggle.setAttribute('aria-pressed',String(!v.hidden));toggle.title=v.hidden?'Mostrar consola (Alt+K)':'Ocultar consola';}continue;}
   panel.style.setProperty('--vc223-width',Math.min(v.width,Math.max(0,W-16))+'px');panel.toggleAttribute('data-vc223-hidden',v.hidden);panel.toggleAttribute('data-vc223-min',v.min);panel.style.setProperty('--vc223-z',front===name?'42':'41');panel.style.setProperty('--vc223-opacity',String(v.opacity??1));panel.toggleAttribute('data-vc223-locked',v.locked===true);const lock=panel.querySelector('[data-vc223-lock]');if(lock)lock.setAttribute('aria-pressed',String(v.locked===true));
   const w=panel.offsetWidth,h=panel.offsetHeight,defaultX=['court','history'].includes(name)?W-w-12:12,defaultY=['players','history'].includes(name)?bottom-h-8:top+8;
   const p=clampPanel(v.x??defaultX,(v.y??defaultY)-top,w,h,W,Math.max(0,bottom-top));panel.style.setProperty('--vc223-x',p.x+'px');panel.style.setProperty('--vc223-y',p.y+top+'px');
   const toggle=byId('vc223-toggle-'+name),min=panel.querySelector('[data-vc223-minimize]');if(toggle){const label=floatLabels[name];const copy=label+(v.hidden?' +':'');toggle.title=(v.hidden?'Mostrar ':'Ocultar ')+label.toLowerCase();if(toggle.textContent!==copy)toggle.textContent=copy;toggle.setAttribute('aria-pressed',String(!v.hidden));}if(min){const copy=v.min?'＋':'−';if(min.textContent!==copy)min.textContent=copy;min.setAttribute('aria-expanded',String(!v.min));}
  }
 }
 function changeFloating(name,action){if(!floatNames.includes(name))return;cancelFloatingGesture();if(videoOnlySnapshot){floating=videoOnlySnapshot;videoOnlySnapshot=null;updateVideoOnlyButton();}const v=floating[name];if(action==='toggle')v.hidden=!v.hidden;else if(action==='hide')v.hidden=true;else if(action==='show'){v.hidden=false;v.min=false;}else if(action==='min')v.min=!v.min;else if(action==='lock')v.locked=!v.locked;else if(action==='opacity')v.opacity=v.opacity===.75?1:.75;else if(action==='reset')floating[name]=floatDefaults()[name];else return;if(name!=='code')front=name;placeStudioPanel();saveFloating();}
 function updateVideoOnlyButton(){const b=byId('vc226-video-only');if(b){const label=videoOnlySnapshot?'Volver a scouting':'Solo vídeo';if(b.textContent!==label)b.textContent=label;b.setAttribute('aria-pressed',String(!!videoOnlySnapshot));}}
 function syncFloating(theater){const drawer=byId('v112-video-drawer'),court=byId('vc223-court-panel');if(!drawer||!court)return;
  const changed=drawer.hasAttribute('data-vc223-float')!==theater;
  if(!theater)cancelFloatingGesture();
  drawer.toggleAttribute('data-vc223-float',theater);drawer.toggleAttribute('data-vc226-console',theater);if(theater){readFloating();}else{drawer.style.removeProperty('--vc226-reserve');if(videoOnlySnapshot){floating=videoOnlySnapshot;videoOnlySnapshot=null;updateVideoOnlyButton();}}
  // The zone board owns its mount. Reuse its original node on every transition.
  const board=byId('vc1613-board'),host=byId('vc223-court-body');
  if(changed||(theater&&board&&board.parentElement!==host))root?.VC_1613_ZONE_BOARD?.ensureUI?.();
  const score=drawer.querySelector('.v113-video-score'),scoreHost=byId('vc223-score-current');
  if(theater&&score&&scoreHost&&score.parentElement!==scoreHost){scoreAnchor=doc().createComment('vc223-score-anchor');score.parentNode.insertBefore(scoreAnchor,score);scoreHost.append(score);}
  if(!theater&&score&&scoreAnchor?.parentNode){scoreAnchor.parentNode.insertBefore(score,scoreAnchor);scoreAnchor.remove();scoreAnchor=null;}
  const history=byId('vc212-code-history'),historyHost=byId('vc223-history-body');
  if(theater&&history&&historyHost&&history.parentElement!==historyHost){historyAnchor=doc().createComment('vc223-history-anchor');history.before(historyAnchor);historyHost.append(history);}
  if(!theater&&history&&historyAnchor?.parentNode){historyAnchor.before(history);historyAnchor.remove();historyAnchor=null;}
  const builder=drawer.querySelector('.v113-video-builder'),quick=byId('vc225-quickbar');
  if(theater&&builder&&quick&&builder.parentElement!==quick){builderAnchor=doc().createComment('vc225-builder-anchor');builder.before(builderAnchor);quick.append(builder);}
  if(!theater&&builder&&builderAnchor?.parentNode){builderAnchor.before(builder);builderAnchor.remove();builderAnchor=null;}
  if(theater)placeStudioPanel();else for(const name of floatNames){const panel=floatPanel(name);panel?.removeAttribute('data-vc223-hidden');panel?.removeAttribute('data-vc223-min');}
 }
 function bindFloating(name,bar){const panel=floatPanel(name),drawer=byId('v112-video-drawer');let drag=null;
  const enabled=()=>drawer.hasAttribute('data-vc223-float')&&!floating[name].locked&&!floating[name].hidden;
  const position=()=>{const p=panel.getBoundingClientRect(),d=drawer.getBoundingClientRect();return {x:Math.max(0,p.left-d.left),y:Math.max(0,p.top-d.top),width:p.width};};
  const rememberPosition=v=>{const p=position();v.x=p.x;v.y=p.y;};
  const current=g=>floating===g.layout&&floating[name]===g.state;
  const finish=(commit)=>{const g=drag;if(!g)return;drag=null;activeFloatingGesture=null;panel.removeAttribute('data-vc223-dragging');
   if(!current(g))return;
   if(!commit||!enabled()){Object.assign(g.state,g.before);placeStudioPanel();return;}
   if(!g.moved)return;
   rememberPosition(g.state);placeStudioPanel();
   if(['x','y','width'].some(k=>g.state[k]!==g.before[k]))saveFloating();
  };
  const start=(e,resize=false)=>{if(activeFloatingGesture||drag||!enabled()||e.button!==0||(!resize&&e.target.closest('button')))return;
   const p=position(),v=floating[name];front=name;
   drag={id:e.pointerId,target:e.currentTarget,x:e.clientX,y:e.clientY,left:p.x,top:p.y,width:p.width,resize,layout:floating,state:v,before:{x:v.x,y:v.y,width:v.width},moved:false};
   try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){finish(false);return;}
   activeFloatingGesture=()=>finish(false);panel.setAttribute('data-vc223-dragging','');e.preventDefault();placeStudioPanel();
  };
  const owns=e=>drag?.id===e.pointerId&&drag.target===e.currentTarget;
  const move=e=>{if(!owns(e))return;if(!current(drag)||!enabled()){finish(false);return;}
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&!dx&&(drag.resize||!dy))return;drag.moved=true;
   const v=drag.state;if(drag.resize)v.width=Math.max(240,Math.min(560,drag.width+dx));else{v.x=drag.left+dx;v.y=drag.top+dy;}placeStudioPanel();
  };
  const end=e=>{if(!owns(e))return;if(e.type==='pointerup'){move(e);finish(true);}else finish(false);};
  const resize=bar.querySelector('[data-vc223-resize]');for(const el of [bar,resize]){el.addEventListener('pointermove',move);for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,end);}bar.addEventListener('pointerdown',e=>start(e));resize.addEventListener('pointerdown',e=>{e.stopPropagation();start(e,true);});
  const arrows=(e,resizing)=>{if(!drawer.hasAttribute('data-vc223-float')||!['ArrowLeft','ArrowRight',...(!resizing?['ArrowUp','ArrowDown']:[])].includes(e.key))return;
   e.preventDefault();e.stopPropagation();if(activeFloatingGesture||drag||!enabled())return;
   const p=position(),v=floating[name],step=e.shiftKey?48:16,before={x:v.x,y:v.y,width:v.width};front=name;
   if(resizing)v.width=Math.max(240,Math.min(560,v.width+(e.key==='ArrowRight'?step:-step)));
   else{v.x=p.x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0);v.y=p.y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0);}
   placeStudioPanel();rememberPosition(v);placeStudioPanel();if(['x','y','width'].some(k=>v[k]!==before[k]))saveFloating();
  };
  resize.addEventListener('keydown',e=>arrows(e,true));bar.addEventListener('keydown',e=>{if(e.target===bar)arrows(e,false);});
  bar.addEventListener('click',e=>{if(e.target.closest('[data-vc223-minimize]'))changeFloating(name,'min');else if(e.target.closest('[data-vc223-lock]'))changeFloating(name,'lock');else if(e.target.closest('[data-vc223-opacity]'))changeFloating(name,'opacity');else if(e.target.closest('[data-vc223-reset]'))changeFloating(name,'reset');else if(e.target.closest('[data-vc223-hide]')){changeFloating(name,'hide');byId('vc223-toggle-'+name)?.focus();}});
  panel.addEventListener('pointerdown',()=>{front=name;placeStudioPanel();},{passive:true});
 }
 function installFloating(panel,drawer,bar){const d=doc(),makeBar=(el,title)=>{el.className='vc223-float-bar';el.tabIndex=0;el.setAttribute('aria-label',title+' · arrastra o usa flechas; Mayús para desplazamiento rápido');el.innerHTML='<strong>'+title+'</strong><button type="button" data-vc223-minimize aria-label="Minimizar o ampliar">−</button><button type="button" data-vc223-lock aria-label="Bloquear posición" aria-pressed="false">L</button><button type="button" data-vc223-opacity aria-label="Alternar transparencia">◐</button><button type="button" data-vc223-reset aria-label="Restablecer posición">↺</button><button type="button" data-vc223-hide aria-label="Ocultar">×</button><button type="button" data-vc223-resize title="Arrastra o usa las flechas; Mayús para ajuste rápido" aria-label="Cambiar anchura">↔</button>';};
  makeBar(bar,'Scouting Pro');const court=d.createElement('section');court.id='vc223-court-panel';court.setAttribute('aria-label','Pista interactiva flotante');const courtBar=d.createElement('div');makeBar(courtBar,'Pista interactiva');const body=d.createElement('div');body.id='vc223-court-body';court.append(courtBar,body);drawer.append(court);
  for(const name of ['score','players','history']){const el=d.createElement('section');el.id='vc223-'+name+'-panel';const header=d.createElement('div');makeBar(header,floatLabels[name]);const content=d.createElement('div');content.id=name==='score'?'vc223-score-current':'vc223-'+name+'-body';el.append(header,content);drawer.append(el);bindFloating(name,header);}
  const tools=d.createElement('div');tools.id='vc223-float-tools';for(const name of floatNames){const b=d.createElement('button');b.type='button';b.id='vc223-toggle-'+name;b.setAttribute('aria-controls',floatPanel(name).id);b.setAttribute('aria-label','Mostrar u ocultar '+floatLabels[name].toLowerCase());b.addEventListener('click',()=>changeFloating(name,'toggle'));tools.append(b);}const head=drawer.querySelector('.v112-video-card>.v800-card-head');const reset=d.createElement('button');reset.type='button';reset.textContent='Restaurar';reset.title='Restaurar la distribución original';reset.addEventListener('click',()=>{cancelFloatingGesture();videoOnlySnapshot=null;floating=floatDefaults();updateVideoOnlyButton();placeStudioPanel();saveFloating();});tools.append(reset);const clean=d.createElement('button');clean.type='button';clean.id='vc226-video-only';clean.textContent='Solo vídeo';clean.setAttribute('aria-pressed','false');clean.addEventListener('click',()=>{cancelFloatingGesture();if(videoOnlySnapshot){floating=videoOnlySnapshot;videoOnlySnapshot=null;}else{videoOnlySnapshot=normalizeFloating(floating);for(const name of floatNames)floating[name].hidden=name!=='score';}updateVideoOnlyButton();placeStudioPanel();});tools.append(clean);mountLayoutProfiles(tools,drawer);head?.append(tools);
  const entry=panel.querySelector('.v113-video-code-entry');const quick=d.createElement('div');quick.id='vc225-quickbar';entry?.prepend(quick);
  const commands=d.createElement('div');commands.id='vc226-console-tools';commands.setAttribute('role','group');commands.setAttribute('aria-label','Comandos de scouting');
  commands.innerHTML='<strong>SCOUTING</strong><button type="button" data-vc226-command="focus" title="Alt+K">Código · Alt+K</button><button type="button" data-vc226-command="court" title="Alt+Shift+Z">Pista</button><button type="button" data-vc226-command="history" title="Alt+Shift+H">Historial</button><button type="button" data-vc226-command="sequence" aria-controls="vc2021-sequence-check">Revisar rally</button><button type="button" data-vc226-command="help" title="Abrir la chuleta original">Ayuda</button>';
  panel.prepend(commands);
  commands.addEventListener('click',e=>{const action=e.target.closest('[data-vc226-command]')?.dataset.vc226Command;if(action==='focus')focusCode();else if(action==='court'||action==='history')changeFloating(action,'toggle');else if(action==='sequence'){const check=byId('vc2021-sequence-check');if(check){check.open=!check.open;if(check.open)byId('vc2021-sequence-input')?.focus();}}else if(action==='help')panel.querySelector('.v113-video-code-label button')?.click();});
  bindFloating('court',courtBar);root.addEventListener?.('resize',placeStudioPanel);if(root.ResizeObserver){const o=new root.ResizeObserver(placeStudioPanel);for(const name of floatNames){const el=floatPanel(name);if(el)o.observe(el);}const frame=byId('v800-video-frame');if(frame)o.observe(frame);}
 }
 function syncStudio(){const drawer=byId('v112-video-drawer');if(!drawer)return;const popup=byId('vc21304-code-menu');if(popup?.matches(':popover-open')&&!studioActive())popup.hidePopover();
  const on=studioActive();if(!on)courtUI?.close();
  const theater=on&&drawer.classList.contains('vc1644-theater');
  const native=on&&!theater;drawer.toggleAttribute('data-studio-native',native);
  doc().body.classList.toggle('vc222-native',native);
  if(native){const controls=byId('vc20241-workspace-controls');if(controls)for(const id of ['vc222-more','vc222-code-tools']){const tool=byId(id);if(tool&&tool.parentElement!==controls)controls.append(tool);}
   const assistant=byId('vc2043-assistant');if(assistant&&!assistant.dataset.vc222Seen){assistant.open=false;assistant.dataset.vc222Seen='1';}renderStudioHistory(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()??studioMatch);}const full=byId('vc212-full');if(full){full.textContent=theater?'Salir · Esc':'Pantalla completa';full.setAttribute('aria-pressed',String(theater));}
  doc().body.classList.toggle('vc212-studio',on);syncFloating(theater);if(theater)renderStudioHistory(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());
  if(!native){doc().body.classList.remove('vc222-tools');const more=byId('vc222-more');if(more)more.setAttribute('aria-expanded','false');}
  if(!theater){const panel=byId('v113-video-code-panel');if(panel&&settings.right==='hidden'&&on){panel.setAttribute('inert','');panel.setAttribute('aria-hidden','true');}}
  const panel=byId('v113-video-code-panel');if(theater&&panel){panel.removeAttribute('inert');panel.removeAttribute('aria-hidden');placeStudioPanel();}
 }
 // Read-only projection of registered actions. Never infer a team, score or code.
 function projectStudioCodes(match,scope='current',team='all',query='',skill='all',grade='all'){
  const rows=[],sets=Array.isArray(match?.sets)?match.sets:[],current=Number(match?.currentSet)||null;
  const text=v=>typeof v==='string'||typeof v==='number'?String(v):'';
  function add(actions,set,rally,winner,context){if(!Array.isArray(actions))return;actions.forEach((a,i)=>{
   if(!a||typeof a!=='object')return;
   const team=a.team==='ours'||a.team==='opponent'?a.team:'unknown';const rotation=team==='ours'?a.rotation??context?.rotationBefore:team==='opponent'?a.opponentRotation??context?.opponentRotationBefore:null;const time=[a.videoExactTime,a.videoTime].find(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0);const dvTime=typeof a.dvVideoTime==='number'&&Number.isFinite(a.dvVideoTime)&&a.dvVideoTime>=0?a.dvVideoTime:null;
   rows.push({set,rally,ordinal:i+1,rotation:/^[1-6]$/.test(String(rotation))?Number(rotation):null,videoTime:time??null,dvVideoTime:dvTime,code:text(a.dvInputCode)||text(a.code)||text(a.raw),team:a.team==='ours'||a.team==='opponent'?a.team:'unknown',number:text(a.playerNumberSnapshot??a.number),skill:text(a.skill),evaluation:text(a.evaluation),start:text(a.startZone),end:text(a.endZone),contact:text(a.contactZone),winner,actionId:text(a.id),revision:JSON.stringify(a)});
  });}
  for(const set of sets){const n=Number(set?.number)||null;if(scope==='current'&&n!==current||scope!=='all'&&scope!=='current'&&n!==Number(scope))continue;
   (Array.isArray(set?.rallies)?set.rallies:[]).forEach((r,i)=>add(r?.actions,n,i+1,r?.winner==='ours'||r?.winner==='opponent'?r.winner:'unknown',r));
  }
  if(scope==='all'||scope==='current'||Number(scope)===current)add(match?.liveRally?.actions,current,null,'pending',match?.liveRally?.startSnapshot);
  const q=String(query??'').trim().toUpperCase();return rows.filter(r=>(team==='all'||r.team===team)&&(skill==='all'||r.skill===skill)&&(grade==='all'||r.evaluation===grade)&&(!q||[r.code,r.number,r.skill,r.evaluation,r.start,r.end,r.contact].some(x=>x.toUpperCase().includes(q))));
 }
 // V21.2.14: open the existing protected editor, never write from the list.
 function studioCodeRef(match,row){
  if(!match||!row||row.rally===null||match.id==null)return null;
  const sets=Array.isArray(match.sets)?match.sets:[],matches=sets.map((s,i)=>[s,i]).filter(([s])=>Number(s?.number)===row.set);
  if(matches.length!==1)return null;
  const [set,si]=matches[0],ri=row.rally-1,ai=row.ordinal-1,r=set.rallies?.[ri],a=r?.actions?.[ai];
  if(!r||!a||r.id==null||a.id==null||String(a.dvInputCode||a.code||a.raw||'')!==row.code||JSON.stringify(a)!==row.revision)return null;
  return {matchId:match.id,si,ri,ai,rallyId:r.id,actionId:a.id,fingerprint:JSON.stringify(a)};
 }
 function openStudioCode(ref,intent){
  const m=root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),r=m?.sets?.[ref?.si]?.rallies?.[ref?.ri],a=r?.actions?.[ref?.ai];
  if(!ref||!m||m.id!==ref.matchId||r?.id!==ref.rallyId||a?.id!==ref.actionId||JSON.stringify(a)!==ref.fingerprint)return {ok:false,error:'El contacto ha cambiado o pertenece a otro partido. Actualiza la lista.'};
  const editor=root?.VC_SCOUTING_EDITOR_19315;if(!editor?.openNative)return {ok:false,error:'Editor profesional no disponible.'};
  const result=editor.openNative(root,m,ref.si,ref.ri,ref.ai,intent);
  if(result?.ok&&intent==='zones')byId('vc19315-modal')?.querySelector('[data-vc19315-tab="zonas"]')?.click();
  return result;
 }
 // Read-only source-bound review. The native player owns seeking/playback.
 function reviewSource(m){
  const diag=root?.v780Diagnostics?.(),api=root?.VC_VIDEO_REVIEW_API,v=byId('v780-player-video');
  const identity=diag?.mediaType==='youtube'?diag.youtubeId:v?.currentSrc||v?.src;
  if(!api?.loaded?.()||typeof api.openAt!=='function')return null;
  const ctx=root?.VC_PRO_SCOUTING_WORKSPACE_2023?.syncContext?.(m,diag,identity,!!doc()?.body?.classList.contains('v117-review-stream-mode'));
  if(!ctx)return null;
  return {token:JSON.stringify([root?.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()??null,ctx.token]),duration:ctx.duration,api};
 }
 function reviewRef(m,ref,counts){
  const s=m?.sets?.[ref?.si],r=s?.rallies?.[ref?.ri],a=r?.actions?.[ref?.ai];
  if(!ref||!m||m.id!==ref.matchId||r?.id!==ref.rallyId||a?.id!==ref.actionId||JSON.stringify(a)!==ref.fingerprint||s.number==null)return null;
  const key=`a:${s.number}:${r.id}:${a.id}`;
  // Native range lookup uses the key; ambiguous historic IDs cannot seek safely.
  if(counts)return counts.get(key)===1?{key,code:String(a.dvInputCode||a.code||a.raw||'Contacto')}:null;
  let count=0;for(const set of m.sets||[])if(String(set.number)===String(s.number))for(const rally of set.rallies||[])if(String(rally.id)===String(r.id))for(const action of rally.actions||[])if(String(action.id)===String(a.id))count++;
  if(String(m.currentSet)===String(s.number)&&String(m.liveRally?.id)===String(r.id))for(const action of m.liveRally?.actions||[])if(String(action.id)===String(a.id))count++;
  return count===1?{key,code:String(a.dvInputCode||a.code||a.raw||'Contacto')}:null;
 }
 function reviewWindow(center,duration,pre=8,post=5){
  if(![center,duration,pre,post].every(Number.isFinite)||duration<=0||center<0||center>duration||pre<0||post<0||pre>30||post>30)return null;
  const start=Math.max(0,center-pre),end=Math.min(duration,center+post);return end>start?{pre:center-start,post:end-center,start,end}:null;
 }
 function studioVideo(ref,options={}){
  const m=root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),contact=reviewRef(m,ref),source=reviewSource(m);
  if(!contact)return {ok:false,error:'El contacto ha cambiado o su identificador es ambiguo. Actualiza la lista.'};
  if(!source||options.token&&source.token!==options.token)return {ok:false,error:'Carga y vincula el vídeo de este partido en Video Review. Si has cambiado de fuente, vuelve a seleccionar el contacto.'};
  const range=source.api.rangeForKey?.(contact.key),clip=reviewWindow(range?.center,source.duration,options.pre??8,options.post??5);
  if(!clip)return {ok:false,error:'Contacto sin sincronización válida para este vídeo.'};
  if(options.navigate!==false){if(typeof root.v117OpenVideoReview!=='function')return {ok:false,error:'Reproductor de revisión no disponible.'};if(byId('v112-video-drawer')?.hasAttribute('data-vc223-float'))root?.VC_SCOUT_VIDEO_UX_1644?.setTheater?.(false);root.v117OpenVideoReview();}
  const now=reviewSource(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());
  if(!now||now.token!==source.token||!reviewRef(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),ref))return {ok:false,error:'El partido o vídeo ha cambiado. Repite la selección.'};
  // A manual contact review supersedes any previous automatic playlist.
  root.v780StopPlaylist?.();
  const finalSource=reviewSource(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());
  if(!finalSource||finalSource.token!==source.token||!reviewRef(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),ref))return {ok:false,error:'La fuente ha cambiado antes de reproducir.'};
  const finalRange=finalSource.api.rangeForKey?.(contact.key),finalClip=reviewWindow(finalRange?.center,finalSource.duration,options.pre??8,options.post??5);
  if(!finalClip)return {ok:false,error:'La referencia temporal ya no es válida.'};
  return finalSource.api.openAt(finalRange.center,contact.key,{pre:finalClip.pre,post:finalClip.post})?{ok:true}:{ok:false,error:'No se pudo abrir el vídeo.'};
 }
 function reviewSequence(m,rows,source){
  // Project native timeline once, instead of rebuilding it for every contact.
  const api=source?.api,timeline=typeof api?.timeline==='function'&&typeof api?.rangeForRow==='function'?api.timeline():null;
  const counts=new Map(),nativeRows=new Map();
  if(Array.isArray(timeline))for(const r of timeline)if(r?.type==='action'){counts.set(r.key,(counts.get(r.key)||0)+1);nativeRows.set(r.key,r);}
  return rows.map(r=>studioCodeRef(m,r)).filter(ref=>{const c=ref&&reviewRef(m,ref,Array.isArray(timeline)?counts:null);if(!c)return false;if(!source)return true;const range=Array.isArray(timeline)?api.rangeForRow(nativeRows.get(c.key)):api.rangeForKey?.(c.key);return !!reviewWindow(range?.center,source.duration);});
 }
 let reviewQueue=null,reviewUi=null;
 function queueFeedback(message){if(reviewUi)reviewUi.status.textContent=message;}
 function reviewStep(delta){
  if(!reviewQueue)return false;
  const m=root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),source=reviewSource(m),q=reviewQueue;
  if(!source||source.token!==q.token){queueFeedback('La fuente o el partido ha cambiado. Abre otra secuencia desde scouting.');return false;}
  const i=q.index+delta;if(i<0||i>=q.refs.length)return false;
  const result=studioVideo(q.refs[i],{token:q.token,navigate:false,pre:Number(reviewUi.pre.value),post:Number(reviewUi.post.value)});
  if(!result.ok){queueFeedback(result.error);return false;}
  q.index=i;updateReviewQueue();return true;
 }
 function updateReviewQueue(){if(!reviewUi||!reviewQueue)return;const q=reviewQueue,ref=q.refs[q.index],m=root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.();reviewUi.prev.disabled=q.index===0;reviewUi.next.disabled=q.index===q.refs.length-1;reviewUi.status.textContent=`${q.index+1}/${q.refs.length} · ${reviewRef(m,ref)?.code||'Contacto modificado'}${q.omitted?` · ${q.omitted} sin referencia reproducible`: ''}`;}
 function mountReviewQueue(){
  const host=byId('vc-review-pro-bar');if(!host)return false;if(reviewUi&&host.contains(reviewUi.panel))return true;
  const d=doc(),make=(tag,copy)=>{const e=d.createElement(tag);e.textContent=copy;return e;},panel=make('div','');panel.id='vc2177-review-sequence';panel.setAttribute('role','group');panel.setAttribute('aria-label','Secuencia de contactos de scouting');
  panel.alignmentTarget=()=>{
   const q=reviewQueue,m=root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.(),ref=q?.refs[q.index];
   if(!ref||reviewSource(m)?.token!==q.token||!reviewRef(m,ref))return null;
   const updatedAt=m.updatedAt;
   return {...ref,saved:advance=>{
    if(reviewQueue!==q||q.refs[q.index]!==ref||reviewSource({...m,updatedAt})?.token!==q.token)return;
    const source=reviewSource(m),a=m.sets[ref.si]?.rallies[ref.ri]?.actions[ref.ai];
    const fresh={...ref,fingerprint:JSON.stringify(a)};
    if(!source||!reviewRef(m,fresh))return;
    q.refs[q.index]=fresh;q.token=source.token;
    if(!advance||!reviewStep(1))updateReviewQueue();
   }};
  };
  const button=(copy,fn)=>{const b=make('button',copy);b.type='button';b.addEventListener('click',fn);return b;};
  const status=make('span','');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const select=(name,def)=>{const label=make('label',name+' '),s=make('select','');s.setAttribute('aria-label',name);for(const n of [0,2,5,8,10,15,20,30]){const o=make('option',n+' s');o.value=String(n);s.append(o);}s.value=String(def);label.append(s);panel.append(label);return s;};
  const prev=button('← Anterior',()=>reviewStep(-1)),again=button('Repetir',()=>reviewStep(0)),next=button('Siguiente →',()=>reviewStep(1));panel.append(make('strong','Secuencia scouting'),prev,again,next);const pre=select('Antes',8),post=select('Después',5);panel.append(button('Cerrar secuencia',()=>{panel.hidden=true;reviewQueue=null;}),status);host.append(panel);reviewUi={panel,prev,next,pre,post,status};return true;
 }
 function startReviewSequence(m,rows,ref){
  const source=reviewSource(m),refs=reviewSequence(m,rows,source),index=refs.findIndex(x=>JSON.stringify(x)===JSON.stringify(ref));
  if(!source||index<0)return studioVideo(ref);
  const result=studioVideo(ref,{token:source.token});if(!result.ok)return result;
  if(mountReviewQueue()){reviewQueue={token:source.token,refs,index,omitted:rows.length-refs.length};reviewUi.panel.hidden=false;reviewUi.pre.value='8';reviewUi.post.value='5';updateReviewQueue();}
  return result;
 }
 function nextCodeIndex(index,length,key,page=10){if(!length)return -1;if(index<0)return key==='Home'?0:length-1;const i=index;return Math.max(0,Math.min(length-1,({ArrowUp:i-1,ArrowDown:i+1,PageUp:i-page,PageDown:i+page,Home:0,End:length-1})[key]??i));}
 function focusCodeList(search=false){if(!studioActive())return false;const drawer=byId('v112-video-drawer'),host=byId('vc212-code-history');if(!host||!drawer)return false;
  if(host.hasAttribute('data-vc25-hidden'))drawer.querySelector('[data-vc25-restore=codes]')?.click();if(drawer.hasAttribute('data-vc223-float'))changeFloating('history','show');else{if(settings.right==='hidden')setRight('full');byId('vc212-court-tabs')?.querySelector('[data-studio-court=codes]')?.click();}
  renderStudioHistory(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());const list=byId('vc212-code-list');if(!search&&list){const rows=[...list.querySelectorAll('.vc212-code-row')];const row=rows.find(x=>x.getAttribute('aria-pressed')==='true')||rows.at(-1);if(row){row.click();row.focus({preventScroll:true});row.scrollIntoView({block:'nearest'});return true;}}if(search&&byId('vc-code-filters'))byId('vc-code-filters').open=true;const target=search?byId('vc212-code-search'):list;target?.focus();return !!target;
 }
 let studioMatch=null,studioSelected=null,studioMatchKey=null;
 const plainFilter=(team,query,skill,grade)=>team==='all'&&!String(query).trim()&&skill==='all'&&grade==='all';
 function renderStudioHistory(match){const host=byId('vc212-code-history');if(!host||!studioActive())return false;
  const sameMatch=studioMatch===match;studioMatch=match;if(!byId('v112-video-drawer')?.hasAttribute('data-studio-native')&&!byId('v112-video-drawer')?.hasAttribute('data-vc223-float')&&byId('v112-video-drawer')?.dataset.studioCourt!=='codes')return false;const teamId=root?.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.(),key=JSON.stringify([teamId??null,match?.id??null,match?.currentSet??null]);
  if(studioMatchKey!==key){studioSelected=null;studioMatchKey=key;}
  const list=byId('vc212-code-list'),detail=byId('vc212-code-detail');if(!list||!detail)return false;
  const scopeEl=byId('vc212-code-scope'),setNumbers=[...new Set((Array.isArray(match?.sets)?match.sets:[]).map(s=>Number(s?.number)).filter(n=>Number.isInteger(n)&&n>0))];
  const setKey=JSON.stringify(setNumbers);if(scopeEl.dataset.sets!==setKey){const old=scopeEl.value;scopeEl.replaceChildren(...[['current','Set actual'],['all','Partido'],...setNumbers.map(n=>[String(n),'Set '+n])].map(([value,label])=>{const o=doc().createElement('option');o.value=value;o.textContent=label;return o;}));scopeEl.value=[...scopeEl.options].some(o=>o.value===old)?old:'current';scopeEl.dataset.sets=setKey;}
  const scope=scopeEl.value,team=byId('vc212-code-team').value,query=byId('vc212-code-search').value,skill=byId('vc217-skill').value,grade=byId('vc217-grade').value;
  const entry=byId('v113-video-code'),canAdd=!!match&&!!entry&&!entry.disabled&&!byId('v112-video-drawer')?.hasAttribute('data-vc-start-pending');
  const rows=projectStudioCodes(match,scope,team,query,skill,grade),signature=JSON.stringify([key,scope,team,query,skill,grade,canAdd,rows,match?.liveRally?.startSnapshot,match?.workflow?.setLineups,match?.sets?.map(s=>s.rallies?.map(r=>[r.scoreAfter,r.servingBefore,r.lineupBefore,r.rotationBefore,r.opponentRotationBefore]))]);
  if(sameMatch&&studioHistorySignature===signature)return true;studioHistorySignature=signature;
  const d=doc(),make=(tag,copy)=>{const el=d.createElement(tag);el.textContent=copy;return el;};
  const rowKey=r=>JSON.stringify([r.set,r.rally,r.ordinal,r.actionId,r.code,r.team]);
  if(!rows.some(r=>rowKey(r)===studioSelected))studioSelected=null;
  const selected=()=>rows.find(r=>rowKey(r)===studioSelected);
  const edit=byId('vc214-edit-contact'),insert=byId('vc-code-insert'),video=byId('vc217-video-contact'),actions=byId('vc21304-menu-open'),add=byId('vc-code-add'),reset=byId('vc-code-reset');
  const menu=make('div','');menu.id='vc21304-code-menu';menu.setAttribute('popover','auto');menu.setAttribute('role','menu');menu.setAttribute('aria-label','Acciones del contacto VC1');
  const menuTitle=make('strong','');menuTitle.setAttribute('role','presentation');menu.append(menuTitle);
  const closeMenu=()=>{if(menu.matches(':popover-open'))menu.hidePopover();};
  const valid=()=>studioActive()&&list.isConnected&&studioHistorySignature===signature&&root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()===match&&root?.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()===teamId;
  const selectedLine=()=>list.querySelector('.vc212-code-row[aria-pressed="true"]');
  if(add){add.disabled=!canAdd;add.onclick=()=>{if(valid()&&!entry.disabled&&!byId('v112-video-drawer')?.hasAttribute('data-vc-start-pending'))focusCode();};}
  if(reset){reset.disabled=scope==='current'&&team==='all'&&!query&&skill==='all'&&grade==='all';reset.onclick=()=>{
   if(!valid())return;
   for(const [id,value] of [['vc212-code-scope','current'],['vc212-code-team','all'],['vc212-code-search',''],['vc217-skill','all'],['vc217-grade','all']])byId(id).value=value;
   renderStudioHistory(match);if(byId('vc-code-filters'))byId('vc-code-filters').open=true;byId('vc212-code-search').focus();
  };}
  function openSelected(ref,intent){closeMenu();const result=valid()?openStudioCode(ref,intent):{error:'El partido o equipo ha cambiado. Actualiza la lista.'};if(!result?.ok)detail.textContent=result?.error||'No se puede editar el contacto.';}
  function playSelected(ref){closeMenu();const result=valid()?startReviewSequence(match,rows,ref):{error:'El partido o equipo ha cambiado. Actualiza la lista.'};if(!result.ok)detail.textContent=result.error;}
  const menuButtons=[];
  for(const [id,label,shortcut,fn] of [['edit','Modificar contacto','Enter',()=>openSelected(studioCodeRef(match,selected()))],['insert','Insertar antes del contacto','Insert',()=>openSelected(studioCodeRef(match,selected()),'insert')],['delete','Eliminar en editor','Supr',()=>openSelected(studioCodeRef(match,selected()),'delete')],['video','Revisar en vídeo','',()=>playSelected(studioCodeRef(match,selected()))]]){
   const b=make('button','');b.type='button';b.dataset.vcCodeAction=id;b.setAttribute('role','menuitem');b.tabIndex=-1;b.append(make('span',label),make('kbd',shortcut));b.addEventListener('click',fn);menuButtons.push(b);menu.append(b);
  }
  function openMenu(line,x,y){if(!line||typeof menu.showPopover!=='function'||!valid())return false;closeMenu();line.click();menu.showPopover();const r=menu.getBoundingClientRect();menu.style.left=Math.max(4,Math.min(x,root.innerWidth-r.width-4))+'px';menu.style.top=Math.max(4,Math.min(y,root.innerHeight-r.height-4))+'px';(menuButtons.find(b=>!b.disabled)||menu).focus();return true;}
  menu.tabIndex=-1;menu.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'||e.key==='Tab'){if(e.key==='Escape')e.preventDefault();closeMenu();selectedLine()?.focus();}else if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();const enabled=menuButtons.filter(b=>!b.disabled),i=enabled.indexOf(d.activeElement);if(enabled.length)enabled[e.key==='Home'?0:e.key==='End'?enabled.length-1:(i+(e.key==='ArrowDown'?1:-1)+enabled.length)%enabled.length]?.focus();}});
  const context=r=>r.rally===null?{...match.liveRally?.startSnapshot,actions:match.liveRally?.actions}:match.sets.find(s=>Number(s.number)===r.set)?.rallies?.[r.rally-1];
  const roster=match?.dvImport?.nativeRoster||match?.scoutSheet?.rosters?.ours||root.VC_SCOUT_VIDEO_BRIDGE?.getPlayers?.()||[];
  const shirt=(slots,side,n)=>{const id=slots?.[side]?.['p'+n];if(!id)return '';
   return side==='ours'?roster.find(p=>String(p.id)===String(id))?.number||'':String(id).match(/^#?(\d{1,2})\b/)?.[1]||'';};
  const zone=(v)=>/^[1-6]$/.test(String(v))?String(v):'–';
  const rotationPanel=byId('vc-code-rotation');
  function showRotation(r){
   if(!rotationPanel||rotationPanel.hidden)return;
   rotationPanel.replaceChildren();if(!r){rotationPanel.textContent='Selecciona un contacto.';return;}
   const rally=context(r),a=rally?.actions?.[r.ordinal-1];
   const court=make('div','');court.className='vc-small-court';
   for(const side of ['ours','opponent'])for(const n of side==='ours'?[1,6,5,2,3,4]:[4,3,2,5,6,1]){
    const cell=make('b',shirt(rally?.lineupBefore,side,n)||'·');cell.title='P'+n;court.append(cell);
   }
   const editPath=make('button','Editar trayectoria');editPath.type='button';editPath.disabled=!studioCodeRef(match,r);
   editPath.onclick=()=>{openSelected(studioCodeRef(match,r),'zones');};
   const label=make('div',r.code+' · '+(r.start||r.contact||'—')+(r.end?' → '+r.end:''));label.append(editPath);
   rotationPanel.append(court,label);root.VC_PRECISE_COURT_21718?.trace?.(court,a);
  }
  const toggleCourt=byId('vc-code-court');
  if(toggleCourt)toggleCourt.onclick=()=>{rotationPanel.hidden=!rotationPanel.hidden;toggleCourt.setAttribute('aria-pressed',String(!rotationPanel.hidden));showRotation(selected());};
  function updateDetail(){const r=selected(),ref=studioCodeRef(match,r);showRotation(r);detail.textContent=r?`Dorsal ${r.number||'—'} · ${r.team==='ours'?'Propio':r.team==='opponent'?'Rival':'Equipo no registrado'} · ${r.skill||'—'} ${r.evaluation||''} · Origen ${r.start||'—'} / Destino ${r.end||'—'}${r.contact?' · Contacto '+r.contact:''}${r.dvVideoTime!=null&&r.videoTime==null?' · Tiempo DVW sin vincular':''}`:'Selecciona un contacto para consultar sus datos.';if(r?.rally===null)detail.textContent+=' · Rally abierto: usa el scouting activo para modificarlo.';menuTitle.textContent=r?.code||'Sin código';for(const b of menuButtons)b.disabled=!ref;if(edit){edit.disabled=!ref;edit.onclick=()=>openSelected(ref);}if(insert){insert.disabled=!ref;insert.onclick=()=>openSelected(ref,'insert');}if(video){video.disabled=!ref;video.onclick=()=>playSelected(ref);}if(actions){actions.disabled=!r||typeof menu.showPopover!=='function';actions.onclick=()=>{const line=selectedLine(),pos=line?.getBoundingClientRect();if(pos)openMenu(line,pos.left,pos.bottom);};}}
  const totalRows=plainFilter(team,query,skill,grade)?rows.length:projectStudioCodes(match,scope,'all','','all','all').length;
  byId('vc212-code-count').textContent=`${rows.length} / ${totalRows} líneas · ${scope==='all'?'Partido':'Set '+(scope==='current'?(match?.currentSet??'—'):scope)}`;
  const fragment=d.createDocumentFragment();let group=null;
  const columns=make('div','');columns.className='vc2173-code-columns';for(const [name,title] of [['Código','Código registrado'],['PS','Punto en saque (P) o side-out (S)'],['RD','Ataque después de recepción (R) o defensa (D)'],['S','Número de set'],['*Z','Rotación propia (P1–6)'],['AZ','Rotación rival (R1–6)'],['TIMECODE','Tiempo de vídeo'],['F','Fuente del tiempo: ● vinculado · * DVW sin vínculo'],['TIME','Tiempo de scouting']]){const cell=make('span',name);cell.title=title;columns.append(cell);}fragment.append(columns);
  const fmtTime=t=>{if(t==null)return '—';const sec=Math.floor(t);return (sec>=3600?Math.floor(sec/3600)+':':'')+String(Math.floor(sec/60)%60).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');};
  const plain=team==='all'&&!query.trim()&&skill==='all'&&grade==='all';
  const automatic=code=>{const el=make('div',code);el.className='vc-code-auto';fragment.append(el);};
  function opening(n){
   if(!plain)return;
   const start=match?.workflow?.setLineups?.[n];if(!start)return;
   for(const side of ['ours','opponent']){
    const prefix=side==='ours'?'*':'a',z=zone(side==='ours'?start.rotationNo:start.opponentRotationNo);
    const number=shirt(start.baseLineup,side,z);
    if(z!=='–'&&number){automatic(prefix+'P'+String(number).padStart(2,'0')+'>LUp');automatic(prefix+'z'+z+'>LUp');}
   }
  }
  if(!rows.length)for(const n of setNumbers)if(scope==='all'||n===Number(scope==='current'?match.currentSet:scope))opening(n);
  let lastSet=null;
  for(const r of rows){
   if(lastSet!==r.set){opening(r.set);lastSet=r.set;}
   const next=JSON.stringify([r.set,r.rally]),rally=context(r),a=rally?.actions?.[r.ordinal-1]||{};
   if(next!==group){group=next;const heading=make('div','');heading.className='vc212-code-group';heading.dataset.winner=r.winner;
    heading.append(make('span',`Set ${r.set??'—'} · ${r.rally===null?'Rally en curso':'Rally '+r.rally}`));
    const score=rally?.scoreAfter,known=Number.isInteger(score?.us)&&Number.isInteger(score?.opponent);
    const result=r.winner==='pending'?'En curso':r.winner==='ours'?'Punto propio':r.winner==='opponent'?'Punto rival':'Sin resultado';
    heading.append(make('strong',(known?score.us+' – '+score.opponent+' · ':'')+result));fragment.append(heading);}
   const line=make('button','');line.type='button';line.className='vc212-code-row';line.dataset.team=r.team;line.dataset.auditSet=String(r.set);line.dataset.auditRally=String(r.rally);line.dataset.auditContact=String(r.ordinal);line.setAttribute('aria-pressed',String(rowKey(r)===studioSelected));
   const attack=r.skill==='A'&&r.team!=='unknown',serve=rally?.servingBefore;
   const point=attack&&r.evaluation==='#'&&r.winner===r.team&&['ours','opponent'].includes(serve)?(serve===r.team?'p':'s'):'';
   const source=attack?rally?.actions?.slice(0,r.ordinal-1).reverse().find(x=>['R','D','A','S','F'].includes(x?.skill)):null;
   const rd=source?.team===r.team&&['R','D'].includes(source.skill)?source.skill.toLowerCase():'';
   const cells=[point.toUpperCase(),rd.toUpperCase(),r.set??'—',zone(a.rotation??rally?.rotationBefore),zone(a.opponentRotation??rally?.opponentRotationBefore),fmtTime(r.videoTime??r.dvVideoTime),r.videoTime!=null?'●':r.dvVideoTime!=null?'*':'',Number.isFinite(a.scoutMs)?fmtTime(a.scoutMs/1000):'—'];
   line.append(make('code',r.code||'Sin código'),...cells.map(v=>make('span',v)));
   line.dataset.grade=r.evaluation;line.setAttribute('aria-label',`${r.code||'Sin código'} · ${r.team==='ours'?'Propio':r.team==='opponent'?'Rival':'Sin equipo'}`);
   line.addEventListener('click',()=>{studioSelected=rowKey(r);closeMenu();list.querySelectorAll('.vc212-code-row').forEach(b=>b.setAttribute('aria-pressed',String(b===line)));updateDetail();});line.setAttribute('aria-haspopup','menu');line.addEventListener('contextmenu',e=>{if(openMenu(line,e.clientX,e.clientY))e.preventDefault();});const ref=studioCodeRef(match,r);if(ref){line.title='Doble clic para editar el contacto';line.addEventListener('dblclick',e=>{e.preventDefault();openSelected(ref);});}fragment.append(line);
   const score=rally?.scoreAfter;
   if(plain&&r.rally&&r.ordinal===rally?.actions?.length&&['ours','opponent'].includes(r.winner)&&Number.isInteger(score?.us)&&Number.isInteger(score?.opponent))
    automatic((r.winner==='ours'?'*':'a')+'p'+String(score.us).padStart(2,'0')+':'+String(score.opponent).padStart(2,'0'));
   // DV4 p. 75: a closed set ends with its **Nset code.
   const closed=plain&&r.rally&&r.ordinal===rally?.actions?.length?(match?.sets||[]).find(x=>Number(x?.number)===Number(r.set)):null;
   if(closed?.finished&&closed.rallies?.at?.(-1)===rally)automatic('**'+closed.number+'set');
  }
  if(!rows.length)fragment.append(make('p','No hay contactos para estos filtros.'));fragment.append(menu);
  // DV4 p. 65: the list follows the last code. A list drawn while hidden (My Season open, another view)
  // has no height yet, so it keeps following and scrolls down as soon as it is shown.
  const laidOut=list.clientHeight>0,matchKey=String(match?.id??'');if(list.dataset.vcFollowMatch!==matchKey){list.dataset.vcFollowMatch=matchKey;list.dataset.vcFollow='1';}
  const wasBottom=laidOut?list.scrollHeight-list.scrollTop-list.clientHeight<24:list.dataset.vcFollow!=='0',hadFocus=list.contains(d.activeElement);list.replaceChildren(fragment);if(wasBottom)list.scrollTop=list.scrollHeight;
  if(!list.vcFollowWatch){list.vcFollowWatch=true;list.addEventListener('scroll',()=>{if(list.clientHeight>0)list.dataset.vcFollow=list.scrollHeight-list.scrollTop-list.clientHeight<24?'1':'0';},{passive:true});
   if(typeof root.ResizeObserver==='function')new root.ResizeObserver(()=>{if(list.clientHeight>0&&list.dataset.vcFollow!=='0')list.scrollTop=list.scrollHeight;}).observe(list);}
  updateDetail();
  const buttons=()=>[...list.querySelectorAll('.vc212-code-row')];
  list.onkeydown=e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;const b=buttons();const focused=b.indexOf(e.target.closest?.('.vc212-code-row')),index=focused>=0?focused:b.findIndex(x=>x.getAttribute('aria-pressed')==='true');if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu();focusCode();return;}if(!b.length)return;if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){const line=b[index]||b.at(-1),r=line.getBoundingClientRect();if(openMenu(line,r.left,r.bottom)){e.preventDefault();e.stopPropagation();}return;}if(e.key==='Insert'){e.preventDefault();e.stopPropagation();if(index>=0){b[index].click();openSelected(studioCodeRef(match,selected()),'insert');}return;}if(e.key==='Delete'){e.preventDefault();e.stopPropagation();if(index>=0){b[index].click();openSelected(studioCodeRef(match,selected()),'delete');}return;}
   if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();const next=b[nextCodeIndex(index,b.length,e.key,Math.max(1,Math.floor(list.clientHeight/30)))];next.click();next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'});}
   else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(index<0){b.at(-1).click();b.at(-1).focus();}else{b[index].click();edit?.click();}}
  };if(hadFocus){(buttons().find(x=>x.getAttribute('aria-pressed')==='true')||list).focus({preventScroll:true});}return true;
 }
 // V21.3.4: perspective-correct floor grid. No media or match writes.
 const courtZones=[4,3,2,7,8,9,5,6,1];
 const corners=[[0,0],[1,0],[1,1],[0,1]];
 function courtTransform(from,to){
  if(!Array.isArray(from)||!Array.isArray(to)||from.length!==4||to.length!==4||![...from,...to].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return null;
  const a=[];for(let i=0;i<4;i++){const [x,y]=from[i],[u,v]=to[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}
  for(let c=0;c<8;c++){let k=c;for(let j=c+1;j<8;j++)if(Math.abs(a[j][c])>Math.abs(a[k][c]))k=j;if(Math.abs(a[k][c])<1e-10)return null;[a[c],a[k]]=[a[k],a[c]];const q=a[c][c];for(let j=c;j<=8;j++)a[c][j]/=q;for(let i=0;i<8;i++)if(i!==c){const f=a[i][c];for(let j=c;j<=8;j++)a[i][j]-=f*a[c][j];}}
  return a.map(r=>r[8]);
 }
 function projectCourt(h,p){if(!h||!p)return null;const [x,y]=p,d=h[6]*x+h[7]*y+1;if(!Number.isFinite(d)||Math.abs(d)<1e-9)return null;const r=[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];return r.every(Number.isFinite)?r:null;}
 function calibrateCourt(points){
  if(!Array.isArray(points)||points.length!==4||!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))return null;
  const cross=points.map((a,i)=>{const b=points[(i+1)%4],c=points[(i+2)%4];return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);});
  if(!(cross.every(v=>v>1e-5)||cross.every(v=>v< -1e-5)))return null;
  const area=Math.abs(points.reduce((sum,p,i)=>sum+p[0]*points[(i+1)%4][1]-p[1]*points[(i+1)%4][0],0))/2;if(area<.002)return null;
  const forward=courtTransform(corners,points),inverse=courtTransform(points,corners);if(!forward||!inverse||corners.some(p=>1+forward[6]*p[0]+forward[7]*p[1]<=1e-8))return null;
  return {points:points.map(p=>p.slice()),forward,inverse};
 }
 function courtToken(p,subzones=true){if(!Array.isArray(p)||p.length!==2||!p.every(x=>Number.isFinite(x)&&x>=-1e-7&&x<=1+1e-7))return null;const x=Math.max(0,Math.min(1-1e-10,p[0]))*3,y=Math.max(0,Math.min(1-1e-10,p[1]))*3,c=Math.floor(x),r=Math.floor(y);return {zone:courtZones[r*3+c],sub:subzones?['C','B','D','A'][(y-r>=.5?2:0)+(x-c>=.5?1:0)]:''};}
 function locateCourt(calibrations,p,subzones=true){const hits=[];for(const [side,c] of Object.entries(calibrations||{})){const token=courtToken(projectCourt(c?.inverse,p),subzones);if(token)hits.push({...token,side});}return hits.length===1?hits[0]:null;}
 function videoImageRect(box,w,h,fit='contain',position='50% 50%'){
  if(!box||![box.left,box.top,box.width,box.height,w,h].every(Number.isFinite)||Math.min(box.width,box.height,w,h)<=0||!['contain','cover','fill'].includes(fit)||!['50% 50%','center center','center'].includes(position))return null;
  const scale=fit==='cover'?Math.max(box.width/w,box.height/h):Math.min(box.width/w,box.height/h),width=fit==='fill'?box.width:w*scale,height=fit==='fill'?box.height:h*scale;
  return {left:box.left+(box.width-width)/2,top:box.top+(box.height-height)/2,width,height};
 }
 const svgNS='http://www.w3.org/2000/svg';
 let courtUI=null;
 function installVideoCourt(){
  const frame=byId('v800-video-frame'),head=byId('v112-video-drawer')?.querySelector('.v112-video-card>.v800-card-head');if(!frame||!head||courtUI||!doc()?.createElementNS)return;
  const d=doc(),make=(tag,attrs={})=>{const el=d.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
  const toggle=make('button',{type:'button',id:'vc2134-court-toggle','aria-pressed':'false'});toggle.textContent='Pista sobre vídeo';head.append(toggle);
  const controls=make('div',{id:'vc2134-court-controls',hidden:'',role:'group','aria-label':'Calibración de pista sobre vídeo'});
  controls.innerHTML='<div class="vc2134-row"><strong>Pista calibrada</strong><button type="button" data-court-action="close">Cerrar</button><button type="button" data-court-action="calibrate">Calibrar mitad</button><select aria-label="Mitad de pista" data-court-side><option value="near">Mitad cercana</option><option value="far">Mitad lejana</option></select><button type="button" data-court-action="clear">Borrar mitad</button><button type="button" data-court-action="undo">Deshacer punto</button><button type="button" data-court-action="cancel">Cancelar</button></div><div class="vc2134-row"><button type="button" data-court-action="view">Ver rejilla</button><button type="button" data-court-action="hide">Ocultar rejilla</button><button type="button" data-court-action="code">Codificar</button><select aria-label="Tipo de zona" data-court-mode><option value="origin">Origen</option><option value="destination" selected>Destino / contacto</option></select><label><input type="checkbox" data-court-sub checked> Subzonas</label></div><div class="vc2134-status" role="status" aria-live="polite"></div>';
  const layer=d.createElementNS(svgNS,'svg');layer.id='vc2134-court-layer';layer.setAttribute('viewBox','0 0 1000 1000');layer.setAttribute('preserveAspectRatio','none');layer.setAttribute('aria-hidden','true');layer.style.display='none';frame.append(layer);head.append(controls);
  let enabled=false,mode='view',pending=[],calibrations={},side='near',source=null,rect=null,signature='',timer=null,selected=null,message='';
  const status=controls.querySelector('.vc2134-status'),selector=controls.querySelector('[data-court-side]'),sub=controls.querySelector('[data-court-sub]');
  function updateStatus(text){if(status.textContent!==text)status.textContent=text;}
  function svg(tag,attrs){const n=d.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);layer.append(n);return n;}
  function line(a,b,cls){if(!a||!b)return;svg('line',{x1:a[0]*1000,y1:a[1]*1000,x2:b[0]*1000,y2:b[1]*1000,class:cls});}
  function point(p,cls){svg('circle',{cx:p[0]*1000,cy:p[1]*1000,r:9,class:cls});}
  function draw(){layer.replaceChildren();for(const [key,c] of Object.entries(calibrations)){const p=(x,y)=>projectCourt(c.forward,[x,y]);const steps=sub.checked?6:3;for(let i=0;i<=steps;i++){const z=i/steps,cls=i===0?'vc2134-net':i===steps||i%(steps/3)===0?'vc2134-major':'vc2134-minor';line(p(z,0),p(z,1),i===0?'vc2134-major':cls);line(p(0,z),p(1,z),cls);}
    for(let i=0;i<9;i++){const q=p((i%3+.5)/3,(Math.floor(i/3)+.5)/3);if(!q)continue;const t=svg('text',{x:q[0]*1000,y:q[1]*1000,class:'vc2134-label'});t.textContent=String(courtZones[i]);if(sub.checked)for(let j=0;j<4;j++){const v=p((i%3+(j%2?.75:.25))/3,(Math.floor(i/3)+(j>=2?.75:.25))/3);if(v){const letter=svg('text',{x:v[0]*1000,y:v[1]*1000,class:'vc2134-sublabel'});letter.textContent=['C','B','D','A'][j];}}}
    if(selected?.side===key){const i=courtZones.indexOf(selected.zone),x=i%3/3,y=Math.floor(i/3)/3,small=!!selected.sub,dx=small&&['B','A'].includes(selected.sub)?1/6:0,dy=small&&['D','A'].includes(selected.sub)?1/6:0,s=small?1/6:1/3;const poly=[[x+dx,y+dy],[x+dx+s,y+dy],[x+dx+s,y+dy+s],[x+dx,y+dy+s]].map(v=>p(...v)).filter(Boolean);if(poly.length===4)svg('polygon',{points:poly.map(q=>q.map(v=>v*1000).join(',')).join(' '),class:'vc2134-picked'});}}
   pending.forEach(p=>point(p,'vc2134-anchor'));for(let i=1;i<pending.length;i++)line(pending[i-1],pending[i],'vc2134-net');
  }
  function current(){if(!studioActive())return null;const yt=byId('v802-youtube-wrap');if(yt&&!yt.classList.contains('hidden')&&yt.getClientRects().length)return null;
   const match=root.VC_SCOUT_VIDEO_BRIDGE?.getActive?.();if(match?.id==null||String(match.id).trim()==='')return null;
   const videos=['v800-live-video','v802-local-video'].map(byId).filter(v=>v&&!v.classList.contains('hidden')&&v.getClientRects().length&&root.getComputedStyle(v).visibility==='visible');if(videos.length!==1)return null;const video=videos[0];if(!video.videoWidth||!video.videoHeight||video.readyState<2||!(video.srcObject||video.currentSrc))return null;
   const cs=root.getComputedStyle(video),b=video.getBoundingClientRect();if(cs.visibility!=='visible'||cs.transform!=='none'||[cs.paddingTop,cs.paddingRight,cs.paddingBottom,cs.paddingLeft,cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth].some(v=>parseFloat(v)>0))return null;
   const image=videoImageRect(b,video.videoWidth,video.videoHeight,cs.objectFit,cs.objectPosition);if(!image)return null;
   return {video,media:video.srcObject||video.currentSrc,tracks:video.srcObject?.getVideoTracks?.().map(t=>t.id).join(',')||'',w:video.videoWidth,h:video.videoHeight,match:String(match.id),image,box:b};
  }
  function resetCalibration(){calibrations={};pending=[];selected=null;mode='view';message='';signature='';}
  function refresh(){if(!enabled)return false;const next=current();if(!next){if(source){resetCalibration();source=null;}rect=null;layer.style.display='none';controls.querySelector('[data-court-action=code]').disabled=true;updateStatus('Necesitas un partido y vídeo HTML5 visible. YouTube no está disponible en esta fase.');return false;}
   if(!source||['video','media','tracks','w','h','match'].some(k=>source[k]!==next[k])){resetCalibration();source=next;message='Fuente nueva. Calibra la pista de nuevo.';}
   rect=next.image;const b=frame.getBoundingClientRect();Object.assign(layer.style,{display:mode==='hide'?'none':'block',left:(rect.left-b.left-frame.clientLeft)+'px',top:(rect.top-b.top-frame.clientTop)+'px',width:rect.width+'px',height:rect.height+'px',clipPath:`inset(${Math.max(0,next.box.top-rect.top)}px ${Math.max(0,rect.left+rect.width-next.box.right)}px ${Math.max(0,rect.top+rect.height-next.box.bottom)}px ${Math.max(0,next.box.left-rect.left)}px)`,pointerEvents:['code','calibrate'].includes(mode)?'auto':'none'});
   const key=JSON.stringify([calibrations,pending,selected,sub.checked]);if(key!==signature){signature=key;draw();}
   for(const a of ['view','hide','code'])controls.querySelector(`[data-court-action="${a}"]`).setAttribute('aria-pressed',String(mode===a));
   controls.querySelector('[data-court-action="code"]').disabled=!Object.keys(calibrations).length;controls.querySelector('[data-court-action="undo"]').disabled=mode!=='calibrate'||!pending.length;controls.querySelector('[data-court-action="cancel"]').disabled=mode!=='calibrate';
   const instructions=['Esquina izquierda junto a la red','Esquina derecha junto a la red','Esquina derecha del fondo','Esquina izquierda del fondo'];updateStatus(mode==='calibrate'?`${side==='near'?'Cercana':'Lejana'} · ${pending.length+1}/4: ${instructions[pending.length]}. Izquierda/derecha desde el fondo de esa mitad mirando a la red.`:message||`${Object.keys(calibrations).length}/2 mitades calibradas. ${mode==='code'?'Pulsa una zona para editar solo el borrador.':mode==='hide'?'Rejilla oculta; calibración conservada.':'Rejilla visible; controles de vídeo libres.'}`);return true;
  }
  function setEnabled(on){if(enabled===on)return;enabled=on;controls.hidden=!on;toggle.setAttribute('aria-pressed',String(on));if(on){refresh();if(!timer)timer=root.setInterval(refresh,200);}else{root.clearInterval(timer);timer=null;layer.style.display='none';resetCalibration();source=null;rect=null;}}
  toggle.addEventListener('click',()=>setEnabled(!enabled));
  controls.addEventListener('click',e=>{const a=e.target.closest('[data-court-action]')?.dataset.courtAction;if(!a)return;if(a==='close'){setEnabled(false);return;}if(!refresh())return;message='';if(a==='calibrate'){side=selector.value;mode='calibrate';pending=[];selected=null;}else if(a==='clear'){delete calibrations[selector.value];pending=[];selected=null;mode='view';}else if(a==='undo'&&mode==='calibrate')pending.pop();else if(a==='cancel'){pending=[];mode='view';}else if(a==='view'||a==='hide'){pending=[];mode=a;}else if(a==='code'&&Object.keys(calibrations).length){pending=[];mode='code';}refresh();});
  controls.addEventListener('change',()=>{selected=null;signature='';refresh();});
  layer.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!refresh()||!['calibrate','code'].includes(mode)||!rect)return;const p=[(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height];if(!p.every(v=>v>=0&&v<=1))return;
   if(mode==='calibrate'){pending.push(p);if(pending.length===4){const c=calibrateCourt(pending);if(c){calibrations[side]=c;message='Mitad calibrada. Comprueba visualmente la red y los límites.';}else message='Cuatro puntos inválidos. Repite la calibración en el orden indicado.';pending=[];mode='view';}}
   else if(mode==='code'){const hit=locateCourt(calibrations,p,sub.checked),input=byId('v113-video-code'),board=root.VC_1613_ZONE_BOARD,match=root.VC_SCOUT_VIDEO_BRIDGE?.getActive?.();if(!hit){message='Fuera de la pista calibrada o zona ambigua.';}
    else if(!input?.getClientRects().length||input.closest('[inert]')||input.disabled||input.readOnly||!input.value.trim()||!board?.setMode||!board?.applyToken||match?.status==='finished'||String(match?.id)!==source.match||d.querySelector('dialog[open],#vc19315-modal:not([hidden])'))message='Abre la consola y escribe un código antes de marcar la zona.';
    else{const before=input.value,locationMode=controls.querySelector('[data-court-mode]').value;board.setMode(locationMode);root.dispatchEvent(new root.CustomEvent('vc1752:zone-mode-manual',{detail:{mode:locationMode}}));const ok=board.applyToken(String(hit.zone),hit.sub);selected=hit;message=ok&&input.value!==before?`Zona ${hit.zone}${hit.sub} aplicada al borrador. Confirma con Enter.`:`Zona ${hit.zone}${hit.sub} seleccionada; borrador sin cambios. Revisa su sintaxis.`;}}
   refresh();});
  courtUI={refresh,close:()=>setEnabled(false)};
 }
 function installStudio(){const panel=byId('v113-video-code-panel'),drawer=byId('v112-video-drawer');if(!panel||!drawer||byId('vc212-drag'))return;
  const full=doc().createElement('button');full.type='button';full.id='vc212-full';full.textContent='Pantalla completa';full.addEventListener('click',()=>root?.VC_SCOUT_VIDEO_UX_1644?.setTheater?.(!drawer.classList.contains('vc1644-theater')));drawer.querySelector('.v112-video-card .v800-card-head')?.append(full);
  const bar=doc().createElement('div');bar.id='vc212-drag';
  panel.prepend(bar);
  const tabs=doc().createElement('div');tabs.id='vc212-court-tabs';tabs.innerHTML='<button type="button" data-studio-court="zones" aria-pressed="true">Zonas</button><button type="button" data-studio-court="players" aria-pressed="false">Jugadores</button><button type="button" data-studio-court="codes" aria-pressed="false">Códigos</button>';
  panel.querySelector('.v113-video-code-entry')?.after(tabs);
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Vista de pista');
  byId('v113-video-code')?.setAttribute('aria-label','Código rápido de scouting');
  const history=doc().createElement('section');history.id='vc212-code-history';history.setAttribute('aria-label','Lista de contactos registrados');history.innerHTML='<header><strong>Lista de códigos</strong><small id="vc212-code-count" aria-live="polite"></small></header><details id="vc-code-filters"><summary>Filtros de códigos</summary><div class="vc212-code-filters"><button type="button" id="vc-code-reset">Limpiar filtros</button><input id="vc212-code-search" type="search" placeholder="Buscar código o dorsal" aria-label="Buscar código o dorsal"><select id="vc212-code-scope" aria-label="Ámbito"><option value="current">Set actual</option><option value="all">Partido</option></select><select id="vc212-code-team" aria-label="Equipo"><option value="all">Ambos</option><option value="ours">Propio</option><option value="opponent">Rival</option><option value="unknown">Sin equipo</option></select><select id="vc217-skill" aria-label="Fundamento"><option value="all">Fundamento</option><option>S</option><option>R</option><option>E</option><option>A</option><option>B</option><option>D</option><option>F</option></select><select id="vc217-grade" aria-label="Valoración"><option value="all">Valoración</option><option>#</option><option>+</option><option>!</option><option>-</option><option>/</option><option>=</option></select></div></details><div id="vc212-code-list" tabindex="0" aria-label="Contactos por rally"></div><div id="vc-code-rotation" hidden></div><p id="vc212-code-detail" aria-live="polite"></p><div class="vc-code-actions" role="toolbar" aria-label="Herramientas de la lista de códigos"><button type="button" id="vc-code-update" title="Actualizar la lista">Update</button><button type="button" data-vc2023-action="verify" title="Verificar los códigos">Verify</button><button type="button" id="vc-code-find" title="Buscar en la lista (Ctrl+R)">Search</button><button type="button" id="vc-code-court" aria-pressed="false" title="Mostrar la pista del contacto">Pista</button><button type="button" id="vc-code-info" aria-pressed="true" title="Mostrar u ocultar columnas">Info</button><span class="vc-code-spacer"></span><button type="button" id="vc-code-add" title="Abrir la barra de scouting para registrar un código">+ Add</button><button type="button" id="vc-code-insert" disabled title="Insertar antes del contacto seleccionado">Insert</button><button type="button" id="vc214-edit-contact" disabled title="Modificar el contacto seleccionado">Edit</button><button type="button" data-vc2023-action="rallyedit" title="Editar el rally">Rally</button><button type="button" id="vc217-video-contact" disabled title="Ver el contacto en vídeo" aria-label="Ver vídeo">▶</button><button type="button" id="vc21304-menu-open" disabled title="Más acciones" aria-label="Más acciones">⋯</button></div><small class="vc217-keyhint">↑ ↓ Navegar · Enter modificar · Insert insertar · Esc scouting</small>';panel.append(history);
  doc().addEventListener('vc:verification-contact',e=>{const x=e.detail,m=root.VC_SCOUT_VIDEO_BRIDGE?.getActive?.();if(!m||String(m.id)!==x?.matchId||x.ri<0||!m.sets?.[x.si]?.rallies?.[x.ri]?.actions?.[x.ai])return;const set=m.sets[x.si].number;for(const [id,value] of [['vc212-code-scope','all'],['vc212-code-team','all'],['vc212-code-search',''],['vc217-skill','all'],['vc217-grade','all']]){const el=byId(id);if(el)el.value=value;}renderStudioHistory(m);const row=[...history.querySelectorAll('.vc212-code-row')].find(b=>b.dataset.auditSet===String(set)&&b.dataset.auditRally===String(x.ri+1)&&b.dataset.auditContact===String(x.ai+1));if(row){row.click();row.scrollIntoView({block:'nearest'});}});
  byId('vc-code-update').onclick=()=>{studioHistorySignature=null;root.VC_SCOUT_VIDEO_BRIDGE?.render?.();renderStudioHistory(root.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());};
  byId('vc-code-info').onclick=()=>byId('vc-code-info').setAttribute('aria-pressed',String(!history.toggleAttribute('data-simple')));
  byId('vc-code-find').onclick=()=>focusCodeList(true);
  history.addEventListener('input',e=>{if(e.target.id==='vc212-code-search')renderStudioHistory(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());});
  history.addEventListener('change',e=>{if(e.target.matches('select'))renderStudioHistory(root?.VC_SCOUT_VIDEO_BRIDGE?.getActive?.());});
  doc().addEventListener('keydown',e=>{if(!studioActive()||e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||doc().querySelector('dialog[open],#vc19315-modal:not([hidden])'))return;
   const fromCode=e.target===byId('v113-video-code'),inside=history.contains(e.target);if(!fromCode&&!inside)return;
   if(e.ctrlKey&&e.key.toLowerCase()==='r'){if(focusCodeList(true)){e.preventDefault();e.stopPropagation();}}
   else if(!e.ctrlKey&&fromCode&&e.key==='PageUp'){if(focusCodeList()){e.preventDefault();e.stopPropagation();}}
  },true);
  drawer.dataset.studioCourt='zones';
  const more=doc().createElement('button');more.type='button';more.id='vc222-more';more.textContent='Herramientas';more.setAttribute('aria-expanded','false');
  more.addEventListener('click',()=>{const show=doc().body.classList.toggle('vc222-tools');more.setAttribute('aria-expanded',String(show));});
  drawer.querySelector('.v112-video-card .v800-card-head')?.append(more);
  const fast=doc().createElement('button');fast.type='button';fast.id='vc222-code-tools';fast.textContent='Atajos y registro';fast.setAttribute('aria-expanded','false');fast.addEventListener('click',()=>{const show=drawer.classList.toggle('vc222-code-tools-open');fast.setAttribute('aria-expanded',String(show));});panel.append(fast);
  installFloating(panel,drawer,bar);
  tabs.addEventListener('click',e=>{const b=e.target.closest('[data-studio-court]');if(!b)return;drawer.dataset.studioCourt=b.dataset.studioCourt;tabs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(b.dataset.studioCourt==='codes')renderStudioHistory(studioMatch);});
  if(root.MutationObserver){const o=new root.MutationObserver(syncStudio);o.observe(drawer,{attributes:true,attributeFilter:['class']});const shell=byId('v800-shell');if(shell)o.observe(shell,{attributes:true,attributeFilter:['data-vc52-mode']});const live=byId('v800-live');if(live)o.observe(live,{attributes:true,attributeFilter:['class']});}
  // Restore the compact code panel before the original focus shortcuts run.
  doc().addEventListener('click',e=>{if(drawer.hasAttribute('data-vc223-float')&&e.target.closest('#vc1644-focus-code,#vc1752-focus'))changeFloating('code','show');},true);
  doc().addEventListener('keydown',e=>{if(!drawer.hasAttribute('data-vc223-float')||!e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.repeat)return;
   if(e.code==='KeyK'&&!e.shiftKey){e.preventDefault();changeFloating('code','show');byId('v113-video-code')?.focus();}
   else if(e.shiftKey&&['KeyZ','KeyH','KeyJ','KeyC'].includes(e.code)){e.preventDefault();changeFloating({KeyZ:'court',KeyH:'history',KeyJ:'players',KeyC:'score'}[e.code],'toggle');}},true);
 }
 function inject(){const d=doc();if(!d)return false;
  const brand=d.querySelector('#v11-sidebar .vc17-brand')||d.querySelector('#v11-sidebar .v11-brand');
  if(brand&&!byId('vc20241-hide-nav')){
   const b=d.createElement('button');b.type='button';b.id='vc20241-hide-nav';b.className='vc20241-hide-nav';
   b.textContent='❮';b.title='Ocultar barra izquierda';b.setAttribute('aria-label','Ocultar barra lateral izquierda');brand.append(b);
  }
  const menu=byId('vc2023-menubar');
  if(menu&&!byId('vc20241-workspace-controls')){
   const c=d.createElement('div');c.id='vc20241-workspace-controls';c.className='vc20241-workspace-controls';
   c.innerHTML='<button id="vc20241-right-toggle" type="button" data-vc20241-right aria-label="Cambiar panel derecho">Panel: completo</button><button type="button" data-vc20241-max aria-label="Alternar vídeo máximo">Vídeo máximo</button>';
   const restore=menu.querySelector('.vc2023-return');menu.insertBefore(c,restore||null);
  }
  const card=d.querySelector('#v112-video-drawer>.v112-video-card');
  if(card&&!byId('vc20241-video-tools')){
   const c=d.createElement('div');c.id='vc20241-video-tools';c.className='vc20241-video-tools';
   c.innerHTML='<span>REPRODUCTOR · CÓDIGO SOBRE VÍDEO</span><div><button type="button" data-vc20241-source aria-expanded="false">Fuente / cámara</button><button type="button" data-vc20241-max>Vídeo máximo</button><button type="button" data-vc20241-elite aria-pressed="false">Vista Elite</button><label class="vc210-width-label">Panel <select data-vc20241-width aria-label="Ancho del panel de scouting"><option value="320">320 px</option><option value="380">380 px</option><option value="460">460 px</option></select></label></div><div class="vc211-presets" role="group" aria-label="Distribución del espacio de trabajo"><button type="button" data-vc20241-preset="hidden" aria-pressed="false">Vídeo</button><button type="button" data-vc20241-preset="compact" aria-pressed="false">Híbrido</button><button type="button" data-vc20241-preset="full" aria-pressed="false">Scouting</button><button type="button" data-vc20241-focus>Ir al código</button></div>';
   card.querySelector('.v116-source-selector')?.before(c);
  }
  if(card&&!byId('vc211-rally-timeline')){
   const timeline=d.createElement('section');timeline.id='vc211-rally-timeline';timeline.setAttribute('aria-label','Secuencia de rallies cerrados');
   timeline.innerHTML='<header><strong>Rallies del partido</strong><span class="vc211-legend">■ Propio <span>■ Rival</span></span><button type="button" data-vc20241-review>Revisión de rallies</button></header><div id="vc211-rally-timeline-items" class="vc211-timeline-items"><span>Sin rallies cargados.</span></div>';
   card.append(timeline);
  }
  installStudio();installVideoCourt();sync();return !!(menu&&card&&brand);
 }
 function onClick(e){const action=e.target?.closest?.('[data-vc2023-action]')?.dataset?.vc2023Action;
  if(studioActive()&&(action==='focus'||action==='court'||action==='macros')){if(settings.right==='hidden')setRight('full');if(action==='court')byId('vc212-court-tabs')?.querySelector('[data-studio-court=zones]')?.click();if(action==='macros'&&!byId('v112-video-drawer')?.classList.contains('vc222-code-tools-open'))byId('vc222-code-tools')?.click();}
  const el=e.target?.closest?.('[data-vc20241-right],[data-vc20241-max],[data-vc20241-source],[data-vc20241-elite],[data-vc20241-preset],[data-vc20241-focus],[data-vc20241-review],#vc20241-hide-nav,#v11-topbar .v11-menu-toggle');
  if(!el)return;
  if(el.matches('#v11-topbar .v11-menu-toggle')){
   if(!desktop())return; // Preserve native overlay navigation on phones/tablets.
   e.preventDefault();e.stopImmediatePropagation();setLeftHidden(!leftHidden());return;
  }
  if(el.id==='vc20241-hide-nav'&&desktop()){e.preventDefault();e.stopImmediatePropagation();setLeftHidden(true);dFocusMenu();return;}
  if(!active())return;
  if(el.hasAttribute('data-vc20241-preset')){e.preventDefault();e.stopImmediatePropagation();setPreset(el.dataset.vc20241Preset);return;}
  if(el.hasAttribute('data-vc20241-focus')){e.preventDefault();e.stopImmediatePropagation();focusCode();return;}
  if(el.hasAttribute('data-vc20241-review')){e.preventDefault();e.stopImmediatePropagation();root?.VC_RALLY_REVIEW_2025?.start?.();return;}
  if(el.hasAttribute('data-vc20241-elite')){e.preventDefault();e.stopImmediatePropagation();setElite(!settings.elite);return;}
  if(el.hasAttribute('data-vc20241-right')){e.preventDefault();e.stopImmediatePropagation();cycleRight();return;}
  if(el.hasAttribute('data-vc20241-max')){e.preventDefault();e.stopImmediatePropagation();toggleMax();return;}
  if(el.hasAttribute('data-vc20241-source')){e.preventDefault();e.stopImmediatePropagation();setSourceOpen(!settings.sourceOpen);}
 }
 function onChange(e){if(active()&&e.target?.matches?.('[data-vc20241-width]'))setPanelWidth(Number(e.target.value));}
 function dFocusMenu(){doc()?.querySelector('#v11-topbar .v11-menu-toggle')?.focus?.()}
 function onKey(e){if((!e.altKey||!e.shiftKey)||e.ctrlKey||e.metaKey)return;
  if(e.code==='KeyM'&&desktop()){e.preventDefault();setLeftHidden(!leftHidden())}
  if(e.code==='KeyP'&&active()){e.preventDefault();cycleRight()}
 }
 function boot(){if(!doc())return false;settings=read();inject();
  if(!booted){booted=true;
   // Capture is needed because the original hamburger uses an inline handler.
   doc().addEventListener('click',onClick,true);doc().addEventListener('keydown',onKey);doc().addEventListener('change',onChange);
   const view=byId('scout-match-mode');
   if(view&&root.MutationObserver){observer=new root.MutationObserver(()=>{inject();sync()});observer.observe(view,{attributes:true,attributeFilter:['class']});}
   if(root.MutationObserver&&byId('v800-live')){
    menuObserver=new root.MutationObserver(()=>{if(!byId('vc20241-workspace-controls')||!byId('vc20241-video-tools'))inject()});
    menuObserver.observe(byId('v800-live'),{childList:true,subtree:false});
   }
   if(root.MutationObserver&&byId('v11-sidebar')){
    sidebarObserver=new root.MutationObserver(sync);
    sidebarObserver.observe(byId('v11-sidebar'),{attributes:true,attributeFilter:['class']});
   }
   root?.matchMedia?.('(min-width:861px)')?.addEventListener?.('change',sync);
  }
  return true;
 }
 function diagnostics(){return {version:VERSION,active:active(),desktop:desktop(),leftHidden:desktop()&&leftHidden(),settings:{...settings},mounted:!!byId('vc20241-workspace-controls'),hasVideo:!!byId('v800-video-frame'),hasCode:!!byId('v113-video-code'),hasCourt:!!byId('vc1613-board'),hasOriginalScore:!!byId('v800-score-us'),changesScouting:false,changesSync:false}}
 return {VERSION,normalize,boot,inject,sync,setLeftHidden,setRight,cycleRight,toggleMax,setSourceOpen,setElite,setPanelWidth,setPreset,projectTimeline,projectStudioCodes,studioCodeRef,openStudioCode,studioVideo,reviewRef,reviewWindow,reviewSequence,startReviewSequence,nextCodeIndex,focusCodeList,renderTimeline,focusCode,clampPanel,normalizeFloating,normalizeLayoutSlots,buildFloatingPreset,readWorkspaceProfiles,writeWorkspaceProfile,deleteWorkspaceProfile,calibrateCourt,projectCourt,courtToken,locateCourt,videoImageRect,diagnostics};
});
