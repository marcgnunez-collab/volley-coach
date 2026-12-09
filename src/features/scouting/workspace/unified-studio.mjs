/** Single native scouting surface. Presentation only: keep video, input, court,
 * history and all existing registration/save handlers mounted and unchanged. */
export function studioLayout(value){return ['dv4','complete','video','court','codes'].includes(value)?value:'dv4';}
export function installUnifiedStudio(win){
 const d=win.document,$=id=>d.getElementById(id),view=$('scout-match-mode'),drawer=$('v112-video-drawer');
 if(!view||!drawer||drawer.dataset.vc2171Installed)return false;
 drawer.dataset.vc2171Installed='true';
 let layout='dv4',width='standard',scheduled=false,fullRequested=false,zonesOpen=false,changingLayout=false;
 const anchors=new Map();
 const active=()=>view.classList.contains('active')&&drawer.hasAttribute('data-studio-native')&&!drawer.classList.contains('vc1644-theater');
 const make=(tag,text,id)=>{const el=d.createElement(tag);el.textContent=text;if(id)el.id=id;return el;};
 const btn=(text,id,fn)=>{const el=make('button',text,id);el.type='button';el.addEventListener('click',fn);return el;};
 const bar=make('div','','vc2171-toolbar');bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Scouting Studio · espacio de trabajo');
 const sources=make('div','','vc2171-sources'),layouts=make('div','','vc2171-layouts');
 const title=make('strong','SCOUTING STUDIO');
 const open=btn('Abrir','vc2171-open',()=>win.v122OpenMatchSwitcher?.()),create=btn('Nuevo','vc2171-new',()=>win.scoutOpenNewMatch?.());sources.append(title,open,create);
 const sourceDetails=()=>{const settings=$('vc54-video-settings');if(settings){settings.open=true;settings.querySelector('summary')?.focus();}else win.VC_DV_LAYOUT_20241?.setSourceOpen?.(true);};
 const file=btn('Archivo','vc2171-file',()=>{const input=$('v802-local-file');if(input)input.click();else sourceDetails();});
 const camera=btn('Cámara / fuentes','vc2171-camera',sourceDetails);
 const variants=[['dv4','Scouting DV4'],['complete','Vídeo + scout'],['video','Vídeo'],['court','Pista'],['codes','Códigos']];
 const nativeZoneTab=()=>$('vc212-court-tabs')?.querySelector('button[data-studio-court="zones"]');
 function setLayout(next){
  zonesOpen=false;layout=studioLayout(next);
  // Selecting a preset may reset the legacy tab, but must never open the
  // on-demand DV4 zone overlay. Explicit legacy court shortcuts still work.
  if(['dv4','court','complete'].includes(layout)&&drawer.dataset.studioCourt==='codes'){
   changingLayout=true;try{nativeZoneTab()?.click();}finally{changingLayout=false;}
  }
  win.VC_DV_LAYOUT_20241?.setRight?.('full');sync();
 }
 for(const [key,label] of variants){const b=btn(label,'vc2171-layout-'+key,()=>setLayout(key));b.dataset.layout=key;layouts.append(b);}
 const label=make('label','Paneles '),select=make('select','','vc2171-width');select.setAttribute('aria-label','Ancho de paneles laterales');
 for(const [key,copy] of [['compact','Estrechos'],['standard','Normales'],['wide','Anchos']]){const o=make('option',copy);o.value=key;select.append(o);}select.value=width;select.addEventListener('change',()=>{width=select.value;sync();});label.append(select);layouts.append(label);
 const full=btn('Pantalla completa','vc2171-full',()=>{void toggleFull();});layouts.append(full);
 const status=make('span','','vc2171-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 bar.append(sources,layouts,status);drawer.prepend(bar);
 // The DV4 match window is a read-only projection of the native match state.
 // All mutations continue through the existing match-management commands.
 const control=make('section','','vc2171-match-control');control.setAttribute('aria-label','Control de partido · disposición DV4');
 const controlHead=make('div','','vc2171-match-head'),rosterGrid=make('div','','vc2171-roster-grid'),commandRail=make('div','','vc2171-match-commands');
 const ownList=make('div','','vc2171-roster-own'),court=make('div','','vc2171-dual-court'),rivalList=make('div','','vc2171-roster-rival');
 rosterGrid.append(ownList,court,rivalList);control.append(controlHead,commandRail,rosterGrid);bar.after(control);
 const api=()=>win.VC_PRO_SCOUTING_WORKSPACE_2023;
 const run=action=>api()?.runAction?.(action);
 for(const [caption,action] of [['Alineación','lineup'],['Cambios / líberos','changes'],['Rotaciones','rotation'],['Tiempos / eventos','event'],['Control completo','control']]){const b=btn(caption,'vc2171-cmd-'+action,()=>run(action));commandRail.append(b);}
 const zoneToggle=btn('Zonas','vc2172-zones',()=>setZones(!zonesOpen));commandRail.append(zoneToggle);
 function setZones(open){zonesOpen=!!open; if(zonesOpen)nativeZoneTab()?.click();sync();}
 function fit(){if(!active()||layout!=='dv4')return;const top=Math.max(0,drawer.getBoundingClientRect().top);const height=Math.max(480,Math.floor((win.innerHeight||768)-top-8));const controlRect=control.getBoundingClientRect(),rosterRect=rosterGrid.getBoundingClientRect();const inset=Math.max(0,Math.round(rosterRect.top-controlRect.top));const margin=inset+'px';if(drawer.style.getPropertyValue('--vc2172-zone-top')!==margin)drawer.style.setProperty('--vc2172-zone-top',margin);const value=height+'px';if(drawer.style.getPropertyValue('--vc2172-height')!==value)drawer.style.setProperty('--vc2172-height',value);}
 win.addEventListener('resize',fit);win.addEventListener('scroll',fit,{passive:true});
 let lastControl='';
 function renderControl(){
  if(!active()||!['dv4','complete'].includes(layout))return;
  try{
   const bridge=win.VC_SCOUT_VIDEO_BRIDGE,m=bridge?.getActive?.(),historical=m?.dvImport;
   const players=historical?.nativeRoster||bridge?.getPlayers?.()||[],snap=api()?.controlSnapshot?.(m,players);
   if(!snap)return;
   const ownName=historical?.ownTeam||bridge?.teamName?.()||'Nuestro equipo',rivalName=m?.opponent||'Rival';
   const ownRoster=players.map(p=>({number:String(p.number??''),name:String(p.name??''),id:String(p.id??'')}));
   const otherSide=historical?.ownSide==='home'?'away':'home';
   const rivalRoster=historical?.players?.filter(p=>p.side===otherSide).map(p=>({number:String(p.number??''),name:[p.name,p.surname].filter(Boolean).join(' ')}))||snap.opponent.filter(p=>p.id).map(p=>({number:p.number,name:p.name===p.number?'':p.name}));
   const read=id=>$(id)?.textContent?.trim()||'—';const setCounts=[read('v800-sets-us'),read('v800-sets-op')],clock=read('v800-clock');
   const payload=JSON.stringify([setCounts,snap.id,snap.set,snap.score,snap.serving,snap.rotation,snap.opponentRotation,snap.ours,snap.opponent,snap.closed,snap.canChange,ownName,rivalName,ownRoster,rivalRoster]);
   if(payload===lastControl){const clockEl=controlHead.querySelector('.vc2171-set small');if(clockEl&&clockEl.textContent!==clock)clockEl.textContent=clock;return;}lastControl=payload;
   const team=(name,side,rotation,score,sets)=>{const h=make('div','','');h.className='vc2171-team-head '+side;h.append(make('strong',name),make('b',score),make('small',`${sets} · P${rotation} · ${snap.serving==='Sin confirmar'?'Saque sin confirmar':snap.serving===(side==='own'?'Propio':'Rival')?'Saque':'Recepción'}`));return h;};
   const parts=snap.score.split(' – '),home=team(ownName,'own',snap.rotation,parts[0]||'—',setCounts[0]),away=team(rivalName,'rival',snap.opponentRotation,parts[1]||'—',setCounts[1]);
   const set=make('div',`SET ${snap.set||'—'}`);set.append(make('small',clock));set.className='vc2171-set';controlHead.replaceChildren(home,set,away);drawer.toggleAttribute('data-vc2171-control-ready',!!snap.id);
   const roster=(host,list,rows,title)=>{host.replaceChildren(make('strong',title));const ul=make('ul','');for(const p of list){const li=make('li',''),position=rows.find(r=>p.id?String(r.id)===p.id:p.number&&r.number===p.number);if(position)li.dataset.onCourt='true';const number=make('b',p.number||'—');li.append(number,make('span',p.name||'—'));if(position)li.append(make('small',position.isLib?'L':position.pos.toUpperCase()));ul.append(li);}if(!list.length)ul.append(make('li','Sin jugadores identificados'));host.append(ul);};
   roster(ownList,ownRoster,snap.ours,'PLANTILLA PROPIA');roster(rivalList,rivalRoster,snap.opponent,historical?'PLANTILLA RIVAL':'RIVAL EN PISTA');
   const half=(rows,side,order,rotation)=>{const h=make('div','');h.className='vc2171-half '+side;for(const pos of order){const r=rows.find(p=>p.pos===pos),cell=make('div','');cell.className='vc2171-player';cell.dataset.setter=String(pos==='p'+rotation);cell.dataset.libero=String(!!r?.isLib);cell.title=`${pos.toUpperCase()} · ${r?.name||'Sin asignar'}`;cell.append(make('b',r?.number||'—'),make('small',pos.toUpperCase()));h.append(cell);}return h;};
   court.replaceChildren(half(snap.ours,'own',['p1','p6','p5','p2','p3','p4'],snap.rotation),make('div','RED'),half(snap.opponent,'rival',['p4','p3','p2','p5','p6','p1'],snap.opponentRotation));court.children[1].className='vc2171-net';
   for(const b of commandRail.querySelectorAll('button'))if(b!==zoneToggle)b.disabled=!snap.id||((snap.closed||!snap.canChange)&&!b.id.endsWith('-control'));
  }catch(_){drawer.removeAttribute('data-vc2171-control-ready');lastControl='';controlHead.replaceChildren(make('span','Control de partido no disponible'));ownList.replaceChildren();rivalList.replaceChildren();court.replaceChildren();for(const b of commandRail.querySelectorAll('button'))b.disabled=true;}
 }
 // A single periodic read keeps the projection aligned with native score and rotation.
 // No save, scoring, camera or synchronization calls are made here.
 win.setInterval(()=>{if(!d.hidden){fit();renderControl();}},750);

 function mountActions(){
  // Reuse the actual V21.7.0 controls, rather than duplicate their handlers.
  for(const id of ['vc217-dvw','vc217-youtube','vc217-video-codes']){const el=$(id);if(el&&el.parentElement!==sources){const anchor=d.createComment('vc2171-'+id);el.before(anchor);anchors.set(el,anchor);sources.append(el);}}
  for(const el of [file,camera])if(el.parentElement!==sources)sources.append(el);
 }
 function restoreActions(){for(const [el,anchor] of anchors){if(anchor.parentNode){anchor.replaceWith(el);}else el.remove();}anchors.clear();}
 function sync(){const on=active();d.body.classList.toggle('vc2171-unified',on);bar.hidden=!on;
  if(!on){restoreActions();drawer.removeAttribute('data-vc2172-zones');return;}
  drawer.dataset.vc2171Layout=layout;drawer.dataset.vc2171Width=width;
  drawer.toggleAttribute('data-vc2172-zones',layout==='dv4'&&zonesOpen);const zoneLabel=zonesOpen?'Alineaciones':'Zonas';if(zoneToggle.textContent!==zoneLabel)zoneToggle.textContent=zoneLabel;zoneToggle.setAttribute('aria-pressed',String(zonesOpen));fit();
  for(const b of layouts.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',String(b.dataset.layout===layout));
  const isFull=!!d.fullscreenElement,fullLabel=isFull?'Salir · Esc':'Pantalla completa';if(full.textContent!==fullLabel)full.textContent=fullLabel;full.setAttribute('aria-pressed',String(isFull));
  mountActions();renderControl();fit();
 }
 async function toggleFull(){
  if(d.fullscreenElement){try{await d.exitFullscreen();}catch(_){status.textContent='No se pudo salir de pantalla completa.';}return;}
  if(!active())return;
  try{if(!d.documentElement.requestFullscreen)throw Error('fullscreen');await d.documentElement.requestFullscreen();fullRequested=true;status.textContent='';view.scrollIntoView({block:'start'});}
  catch(_){status.textContent='Pantalla completa no disponible. Usa F11 en el navegador.';}
  sync();
 }
 // Intercept the older theater launchers at window capture, before document
 // delegates. Browser fullscreen contains the entire document, including dialogs.
 win.addEventListener('click',e=>{if(!active())return;const b=e.target?.closest?.('button');if(!b)return;
  if(layout==='dv4'&&!changingLayout&&b.matches('#vc212-court-tabs button[data-studio-court=zones]')&&!zonesOpen){zonesOpen=true;sync();}
  if(b.matches('#vc212-full,#vc1644-theater-btn,[data-vc2023-action="fullscreen"],button[onclick="v800ToggleFullscreen()"]')){e.preventDefault();e.stopImmediatePropagation();void toggleFull();}
  else if(b.matches('[data-vc20241-max]')){e.preventDefault();e.stopImmediatePropagation();setLayout(layout==='video'?'dv4':'video');}
 },true);
 d.addEventListener('fullscreenchange',()=>{if(!d.fullscreenElement)fullRequested=false;sync();});
 // Native mode/active state changes are owned by the original runtime. Do not
 // rebuild the player or steal focus from the live code input.
 const observer=new win.MutationObserver(()=>{if(scheduled)return;scheduled=true;win.requestAnimationFrame(()=>{scheduled=false;if(!active()&&fullRequested&&d.fullscreenElement){fullRequested=false;void d.exitFullscreen().catch(()=>{});}if(active()&&d.body.classList.contains('vc20241-right-hidden'))win.VC_DV_LAYOUT_20241?.setRight?.('full');sync();});});
 observer.observe(view,{attributes:true,attributeFilter:['class']});observer.observe(drawer,{attributes:true,attributeFilter:['class','data-studio-native'],childList:true,subtree:false});
 observer.observe($('v800-live')||view,{childList:true,subtree:true});
 if(active()&&d.body.classList.contains('vc20241-right-hidden'))win.VC_DV_LAYOUT_20241?.setRight?.('full');
 if(win.ResizeObserver){const ro=new win.ResizeObserver(fit);ro.observe(bar);}
 sync();return true;
}
