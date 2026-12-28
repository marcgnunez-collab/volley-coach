import {installDv4View} from './dv4-view.mjs';
import {matchManagementAvailability} from './match-control-summary.mjs';
import {matchStartGate} from './match-start-gate.mjs';
import {createFloatingDesktop} from './floating-desktop.mjs';
import {DESKTOP_LAYOUTS,DESKTOP_MODE_KEY,preferredDesktopLayout,resolveDesktopLayout,desktopSplit} from './desktop-layout.mjs';
import {createScoutingBar} from './scouting-bar.mjs';
import {createStudioPanelSizing} from './studio-panel-sizing.mjs';
import {createStudioVideoConsole} from './studio-video-console.mjs';
import {createStudioDvrDeck} from './studio-dvr-deck.mjs';
import {createTrajectoryPanel} from './trajectory-panel.mjs';
import {createSeasonWindow} from './season-matches.mjs';
/** Single native scouting surface. Presentation only: keep video, input, court,
 * history and all existing registration/save handlers mounted and unchanged. */
/** False when a mutation rewrote the same text or the same attribute value. */
export function realChange(record){
 if(record.type==='attributes')return record.target.getAttribute(record.attributeName)!==record.oldValue;
 const added=[...record.addedNodes],removed=[...record.removedNodes],text=list=>list.map(n=>n.textContent).join('');
 return [...added,...removed].some(n=>n.nodeType===1)||text(added)!==text(removed);
}
export function studioLayout(value){return ['dv4','complete','video','court','codes'].includes(value)?value:'dv4';}
/** A court click is a request to prepare a native change, never a write. */
export function courtChangeKind(before,now,side,pos,canOpenChange){
 if(!before||!now?.canChange||!['ours','opponent'].includes(side)||!/^p[1-6]$/.test(pos))return null;
 if(['id','set','score','rotation','opponentRotation','serving'].some(k=>before[k]!==now[k]))return null;
 const a=before[side]?.find(r=>r.pos===pos),b=now[side]?.find(r=>r.pos===pos);
 if(!a?.id||a.id!==b?.id||a.base!==b.base||!b.observed||!b.number)return null;
 if(side==='ours'&&a.isLib&&b.isLib)return 'lib';
 return canOpenChange?.(before,now,side,pos)?'sub':null;
}
export function matchEventRows(match){
 const labels={substitution:'Sustitución',libero:'Líbero',libero_auto:'Líbero automático',timeout_ours:'Tiempo propio',timeout_opponent:'Tiempo rival',challenge_ours:'Challenge propio',challenge_opponent:'Challenge rival',card:'Sanción',injury:'Lesión',interruption:'Interrupción',note:'Nota'};
 const rows=[],seen=new Set();
 for(const source of [match?.events,match?.workflow?.events])for(const e of Array.isArray(source)?source:[]){
  if(!e||!Object.hasOwn(labels,e.type))continue;
  const key=e.uid?String(e.uid):null;if(key&&seen.has(key))continue;if(key)seen.add(key);
  const time=Date.parse(e.createdAt??''),side=e.team==='ours'?'Propio':e.team==='opponent'?'Rival':'';
  rows.push({type:e.type,label:e.type==='note'&&e.action==='setter'?'Colocador':labels[e.type],side,set:e.setNumber??null,score:e.scoreUs!=null&&e.scoreOpponent!=null?`${e.scoreUs}–${e.scoreOpponent}`:'—',detail:e.type==='substitution'||e.type.startsWith('libero')?[e.outLabel,e.inLabel].filter(Boolean).join(' → '):[e.subject,e.note].filter(Boolean).join(' · '),time:Number.isFinite(time)?time:null,sourceLine:Number.isFinite(e.dvSourceLine)?e.dvSourceLine:null});
 }
 return rows.sort((a,b)=>(b.time??-Infinity)-(a.time??-Infinity)||(b.sourceLine??0)-(a.sourceLine??0));
}
export function installUnifiedStudio(win){
 const d=win.document,$=id=>d.getElementById(id),view=$('scout-match-mode'),drawer=$('v112-video-drawer');
 if(!view||!drawer||drawer.dataset.vc2171Installed)return false;
 drawer.dataset.vc2171Installed='true';
 let selectedLayout='floating';try{selectedLayout=preferredDesktopLayout(win.localStorage);}catch{}
 let layout=studioLayout(resolveDesktopLayout(selectedLayout).native),width='standard',scheduled=false,fullRequested=false,zonesOpen=false,changingLayout=false,videoFocus=false;
 const anchors=new Map();
 const active=()=>view.classList.contains('active')&&drawer.hasAttribute('data-studio-native')&&!drawer.classList.contains('vc1644-theater');
 const make=(tag,text,id)=>{const el=d.createElement(tag);el.textContent=text;if(id)el.id=id;return el;};
 const btn=(text,id,fn)=>{const el=make('button',text,id);el.type='button';el.addEventListener('click',fn);return el;};
 const bar=make('div','','vc2171-toolbar');bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Scouting Studio · espacio de trabajo');
 const sources=make('div','','vc2171-sources'),layouts=make('div','','vc2171-layouts');
 const sourceMenu=make('details','','vc21207-source-menu'),sourceSummary=make('summary','Partido y fuentes','vc21207-source-summary');sourceMenu.append(sourceSummary,sources);
 // V21.26.1 · My Season lists started and finished scoutings; opening one returns to this studio.
 const season=createSeasonWindow(win,{onOpened:()=>{win.setTimeout(()=>{if(!view.classList.contains('active'))win.VC17_WORKSPACE?.route?.('scout-match-mode','matches');},60);}});
 win.VC_SEASON_MATCHES=Object.freeze({open:()=>season.open(),saveAndOpen:()=>season.saveAndOpen()});
 const seasonButton=btn('My Season','vc-season-open-menu',()=>{sourceMenu.open=false;season.open();});
 const open=btn('Abrir','vc2171-open',()=>win.v122OpenMatchSwitcher?.()),create=btn('Nuevo','vc2171-new',()=>win.scoutOpenNewMatch?.());sources.append(seasonButton,open,create);
 const sourceDetails=()=>{if(floating.isEnabled())floating.open('video');const settings=$('vc54-video-settings');if(settings){settings.open=true;settings.querySelector('summary')?.focus();}else win.VC_DV_LAYOUT_20241?.setSourceOpen?.(true);};
 const file=btn('Archivo','vc2171-file',()=>{if(floating.isEnabled())floating.open('video');const input=$('v802-local-file');if(input)input.click();else sourceDetails();});
 const camera=btn('Cámara / fuentes','vc2171-camera',sourceDetails);
 const variants=DESKTOP_LAYOUTS;
 const nativeZoneTab=()=>$('vc212-court-tabs')?.querySelector('button[data-studio-court="zones"]');
 function setLayout(next,remember=true){
  zonesOpen=false;videoFocus=false;const resolved=resolveDesktopLayout(next);selectedLayout=resolved.selected;layout=studioLayout(resolved.native);if(remember)try{win.localStorage.setItem(DESKTOP_MODE_KEY,selectedLayout);}catch{}if(selectedLayout!=='desktop'&&['balanced','scout'].includes(width))width='standard';
  // Selecting a preset may reset the legacy tab, but must never open the
  // on-demand DV4 zone overlay. Explicit legacy court shortcuts still work.
  if(['dv4','court','complete'].includes(layout)&&drawer.dataset.studioCourt==='codes'){
   changingLayout=true;try{nativeZoneTab()?.click();}finally{changingLayout=false;}
  }
  win.VC_DV_LAYOUT_20241?.setRight?.('full');sync();
 }
 for(const [key,label] of variants){const b=btn(label,'vc2171-layout-'+key,()=>setLayout(key));b.dataset.layout=key;layouts.append(b);}
 const layoutSelect=make('select','','vc2173-layout-select');layoutSelect.setAttribute('aria-label','Distribución del scouting');for(const [key,caption] of variants){const option=make('option',caption);option.value=key;layoutSelect.append(option);}layoutSelect.value=layout;layoutSelect.addEventListener('change',()=>setLayout(layoutSelect.value));layouts.prepend(layoutSelect);
 const label=make('label','Paneles '),select=make('select','','vc2171-width');select.setAttribute('aria-label','Ancho de paneles laterales');
 for(const [key,copy] of [['compact','70/30'],['standard','65/35'],['wide','58/42'],['balanced','50/50'],['scout','35/65']]){const o=make('option',copy);o.value=key;select.append(o);}select.value=width;select.addEventListener('change',()=>{width=select.value;panelSizing.clearWidth();sync();});label.append(select);layouts.append(label);
 const focusVideo=btn('Ampliar vídeo','vc2173-video-focus',()=>{if(layout!=='dv4')return;if(floating.isEnabled()){floating.maximize('video');return;}videoFocus=!videoFocus;if(videoFocus)zonesOpen=false;sync();});layouts.append(focusVideo);
 const panelSizing=createStudioPanelSizing(win,{drawer,active:()=>active()&&layout==='dv4'&&selectedLayout!=='floating'&&!videoFocus&&!zonesOpen,preset:()=>width,desktop:()=>selectedLayout==='desktop',desktopWidth:()=>desktopSplit(width),fit});layouts.append(panelSizing.button);
 const full=btn('Pantalla completa','vc2171-full',()=>{void toggleFull();});layouts.append(full);
 sourceMenu.addEventListener('keydown',e=>{if(e.key==='Escape'&&sourceMenu.open){e.preventDefault();e.stopPropagation();sourceMenu.open=false;sourceSummary.focus({preventScroll:true});}});
 const status=make('span','','vc2171-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const title=make('strong','VC1 · Partido','vc25-studio-title'),scoreSummary=make('span','','vc25-studio-score');bar.append(title,scoreSummary,sourceMenu,layouts,status);drawer.prepend(bar);
 // The DV4 match window is a read-only projection of the native match state.
 // All mutations continue through the existing match-management commands.
 const control=make('section','','vc2171-match-control');control.setAttribute('aria-label','Control de partido · disposición VC1');
 const controlHead=make('div','','vc2171-match-head'),rosterGrid=make('div','','vc2171-roster-grid'),commandRail=make('div','','vc2171-match-commands');
 // V21.26.0: team tools above and rotation tools below the court, as in the VC1 Match Control prototype.
 const teamRow=make('div','','vc-team-row'),rotationRow=make('div','','vc-rotation-row');
 const ownList=make('div','','vc2171-roster-own'),court=make('div','','vc2171-dual-court'),rivalList=make('div','','vc2171-roster-rival');
 rosterGrid.append(ownList,court,rivalList);control.append(controlHead,teamRow,rosterGrid,rotationRow,commandRail);bar.after(control);
 const barLayout=createScoutingBar(win,drawer);
 const floating=createFloatingDesktop(win,{drawer,toolbar:bar});
 // VC1 21.26.0 · prototype top bar: capture status, compact score and composition presets.
 const live=make('span','','vc-hdr-status'),liveDot=make('span',''),liveText=make('span','LIVE');liveDot.className='dot';live.append(liveDot,liveText);
 const dvrText=make('small','DVR: —','vc-hdr-dvr'),liveGroup=make('span','','vc-hdr-live');liveGroup.append(live,dvrText);
 const hdrScore=make('span','','vc-hdr-score'),serveOwn=btn('',null,()=>serveFromBar('ours')),serveRival=btn('',null,()=>serveFromBar('opponent'));
 for(const [b,t] of [[serveOwn,'Saque local'],[serveRival,'Saque visitante']]){b.className='serve-dot';b.title=t;b.setAttribute('aria-label',t);}
 const hdrOwn=make('span','','');hdrOwn.className='hdr-team';const hdrRival=make('span','');hdrRival.className='hdr-team';
 const hdrOwnPts=make('b','0'),hdrRivalPts=make('b','0'),hdrSet=make('small','S1');hdrOwnPts.className=hdrRivalPts.className='hdr-pts';hdrSet.className='hdr-set';
 hdrScore.append(serveOwn,hdrOwn,hdrOwnPts,hdrSet,hdrRivalPts,hdrRival,serveRival);hdrScore.hidden=true;
 const presetGroup=make('div','','vc-hdr-presets');presetGroup.setAttribute('role','group');presetGroup.setAttribute('aria-label','Distribución del escritorio');
 for(const [key,caption,title] of [['match','Match Control','Composición Match Control'],['balanced','50/50','Equilibrado'],['video','Vídeo 65/35','Vídeo prioritario'],['scout','Scout 35/65','Scouting sin vídeo'],['only-video','Solo Vídeo','Solo vídeo']]){
  const b=btn(caption,null,()=>{if(selectedLayout!=='floating')setLayout('floating');if(zonesOpen||videoFocus){zonesOpen=false;videoFocus=false;sync();}if(floating.applyPreset(key)){for(const x of presetGroup.children)x.setAttribute('aria-pressed',String(x===b));}});
  b.dataset.preset=key;b.title=title;b.setAttribute('aria-pressed','false');presetGroup.append(b);
 }
 win.VC_DV4_VIEW_21510=installDv4View(win,{drawer,presetGroup,floating,ensureFloating:()=>{if(selectedLayout!=='floating')setLayout('floating');if(zonesOpen||videoFocus){zonesOpen=false;videoFocus=false;sync();}}});
 const saveScouting=btn('Guardar scouting','vc-save-scouting',()=>{void season.saveAndOpen();});saveScouting.title='Guardar el scouting y ver la lista de la temporada';
 const dvrOptions=btn('Opciones DVR','vc-hdr-dvr-options',()=>{$('v802-live-delay-btn')?.click();});dvrOptions.title='Abrir Live Delay: cámara, búfer y calidad';
 title.after(liveGroup,hdrScore);layouts.prepend(presetGroup);layouts.append(dvrOptions,saveScouting);
 function serveFromBar(side){const now=current();if(!now.snap?.canChange||now.m?.dvImport)return;quickCommand(side==='ours'?'S':'aS');}
 function refreshHeader(){
  let g=null;try{g=win.liveDelayDiagnostics?.();}catch{}
  let rec=null;try{rec=win.vcRecordingDiagnostics?.();}catch{}
  const running=!!g?.running,lag=Number(g?.actualDelay),mode=g?.mode;
  const state=!running?'idle':mode==='paused'?'paused':mode==='review'?'review':'delay';
  live.dataset.state=state;live.toggleAttribute('data-rec',!!rec?.active);
  liveText.textContent=rec?.active?'REC':state==='idle'?'LIVE':state==='paused'?'PAUSA':state==='review'?'REVISIÓN':'DELAY'+(Number.isFinite(lag)?' -'+lag.toFixed(1)+'s':'');
  dvrText.textContent=running?`DVR: ${(Number(g.buffered)||0).toFixed(1)}s / ${Math.round(Number(g.maxBufferSeconds)||0)}s · ${g.actualCameraSettings?.frameRate?Math.round(g.actualCameraSettings.frameRate)+' FPS':'— FPS'}`:'DVR: sin cámara';
 }
 // Native menu commands and the taskbar use the same window manager.
 drawer.addEventListener('vc:desktop-command',e=>{
  if(!active())return;
  const name=e.detail,explicit=['desktop','showvideo','showscore','showbar'].includes(name);
  if(explicit&&selectedLayout!=='floating')setLayout('floating');
  if(explicit&&(zonesOpen||videoFocus)){zonesOpen=false;videoFocus=false;sync();}
  if(!floating.isEnabled())return;
  let handled=false;
  if(name==='desktop')handled=floating.showCompositions();
  if(Object.hasOwn({showvideo:1,showscore:1,showbar:1,list:1,focus:1,source:1,delay:1},name)){
   const id={showvideo:'video',showscore:'scoreboard',showbar:'scouting',list:'codes',focus:'scouting',source:'video',delay:'video'}[name];handled=floating.open(id);
   // Source, Delay and code focus still run their existing native actions.
   if(['focus','source','delay','list'].includes(name))handled=false;
  }
  if(['balanced','bigvideo','bigcode'].includes(name))handled=floating.applyPreset({balanced:'balanced',bigvideo:'video',bigcode:'codes'}[name]);
  if(handled)e.preventDefault();
 });
 const videoConsole=createStudioVideoConsole(win,drawer);
 const dvrDeck=createStudioDvrDeck(win,drawer);
 const api=()=>win.VC_PRO_SCOUTING_WORKSPACE_2023;
 const run=action=>api()?.runAction?.(action);
 const current=()=>{const bridge=win.VC_SCOUT_VIDEO_BRIDGE,m=bridge?.getActive?.();return {m,snap:api()?.controlSnapshot?.(m,m?.dvImport?.nativeRoster||bridge?.getPlayers?.()||[])};};
 function openPlayer(before,side,pos){
  const {m,snap}=current(),kind=m?.dvImport?null:courtChangeKind(before,snap,side,pos,api()?.canOpenChange);
  if(!kind){status.textContent='La alineación ha cambiado o no admite cambios ahora. Revisa el partido.';renderControl();return false;}
  if(kind==='lib'){if(typeof win.v120OpenChanges!=='function')return false;win.v120OpenChanges('lib');return armGuard('v120-changes-modal',snap);}
  if(!run('control'))return false;
  const action=$('vc218-control')?.querySelector(`[data-vc218-action="${side}:${pos}"]`);
  if(!action||action.disabled)return false;action.click();return armGuard('v120-changes-modal',snap);
 }
 function prepareTimeout(side,before){const {m,snap}=current();if(m?.dvImport||!snap?.canChange||!before||['id','set','score','rotation','opponentRotation','serving'].some(k=>before[k]!==snap[k])){status.textContent='El contexto ha cambiado o hay un rally abierto.';return false;}
  if(!run('event'))return false;const b=$('v120-event-types')?.querySelector(`[data-type="timeout_${side}"]`);if(!$('v120-event-modal')?.classList.contains('open')||!b)return false;b.click();return armGuard('v120-event-modal',snap);}
 let shownSnapshot=null,quickGuard=null;
 // Keep the new shortcut confirmation tied to the match/lineup that was shown.
 const snapshotKey=s=>s?JSON.stringify([win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.(),s.id,s.set,s.score,s.rotation,s.opponentRotation,s.serving,s.canChange,s.ours,s.opponent,s.counts]):'';
 function armGuard(modalId,snap){const modal=$(modalId);if(!modal?.classList.contains('open'))return false;/* The native substitution session refreshes after each confirmed change. */if(modalId==='v120-changes-modal'){quickGuard=null;return true;}quickGuard={modalId,key:snapshotKey(snap)};return true;}
 function guardQuickWrite(e){if(!quickGuard)return;const modal=$(quickGuard.modalId);if(!modal?.classList.contains('open')){quickGuard=null;return;}
  const target=e.target?.closest?.('button,input');if(!target||!modal.contains(target))return;
  const isWrite=e.type==='change'?target.id==='v120-libero-auto':target.matches('#v120-register-change,button[onclick="v120SaveEvent()"],button[onclick="v120LiberoEnter()"],button[onclick="v120LiberoExit()"]');if(!isWrite)return;
  const {m,snap}=current();if(!m?.dvImport&&snap?.canChange&&snapshotKey(snap)===quickGuard.key)return;
  e.preventDefault();e.stopImmediatePropagation();const context=$(quickGuard.modalId==='v120-event-modal'?'v120-event-context':'v120-change-context');if(context)context.textContent='El contexto ha cambiado. Cierra y vuelve a abrir el control antes de guardar.';
 }
 win.addEventListener('click',guardQuickWrite,true);win.addEventListener('change',guardQuickWrite,true);
 const guardObserver=new win.MutationObserver(()=>{if(quickGuard&&!$(quickGuard.modalId)?.classList.contains('open'))quickGuard=null;});
 for(const id of ['v120-changes-modal','v120-event-modal']){const el=$(id);if(el)guardObserver.observe(el,{attributes:true,attributeFilter:['class']});}
 const eventLog=make('dialog','','vc2173-event-log');eventLog.setAttribute('aria-label','Historial de eventos del partido');d.body.append(eventLog);
 eventLog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();eventLog.close();}});
 function showEvents(){const {m,snap}=current();if(!m||!snap?.id)return;
  const head=make('header',''),close=btn('Cerrar','vc2173-close-events',()=>eventLog.close());head.append(make('strong','Eventos del partido'),close);
  const log=make('div','');log.className='vc2173-events-list';const rows=matchEventRows(m);
  for(const row of rows){const line=make('div','');line.append(make('small',`Set ${row.set??'—'} · ${row.score}`),make('strong',`${row.label}${row.side&&row.type!=='timeout_ours'&&row.type!=='timeout_opponent'?' · '+row.side:''}`),make('span',row.detail||'—'));log.append(line);}
  if(!rows.length)log.append(make('p','No hay eventos registrados.'));
  eventLog.replaceChildren(head,log);if(!eventLog.open)eventLog.showModal();
 }

 for(const [caption,action] of [['Alineación','lineup'],['Cambios / líberos','changes'],['Rotaciones','rotation'],['Tiempos / eventos','event'],['Control completo','control']]){const b=btn(caption,'vc2171-cmd-'+action,()=>run(action));commandRail.append(b);}
  let managementIndex=0;for(const [caption,action] of [['Cerrar set','finishset'],['Siguiente set','newset'],['Resultado','result']]){const b=btn(caption,'vc25-cmd-'+action,()=>{const {m}=current(),set=win.VC_SCOUT_VIDEO_BRIDGE?.getCurrentSet?.(m),ready=matchStartGate(m,set).ready;if(matchManagementAvailability(m,set,ready)[action])run(action);});b.dataset.vc25Management=action;commandRail.insertBefore(b,commandRail.children[managementIndex++]||null);}
 const trajectory=createTrajectoryPanel(win,{current,active:()=>active()&&layout==='dv4'&&zonesOpen});
 const zoneToggle=btn('Zonas','vc2172-zones',()=>setZones(!zonesOpen));commandRail.append(zoneToggle);
 const trajectoryButton=btn('Trayectoria','vc2176-open',()=>{if(layout!=='dv4')return;if(trajectory.isOpen()){trajectory.close();return;}setZones(true);if(!trajectory.open())status.textContent='Selector de zonas no disponible. Reintenta.';});commandRail.append(trajectoryButton);
 const timeoutOwn=btn('T propio','vc2173-timeout-own',()=>prepareTimeout('ours',shownSnapshot)),timeoutRival=btn('T rival','vc2173-timeout-rival',()=>prepareTimeout('opponent',shownSnapshot)),eventsButton=btn('Historial','vc2173-events',showEvents);commandRail.append(timeoutOwn,timeoutRival,eventsButton);
 function quickCommand(code){
  if(!run('keyboard'))return;
  const input=$('vc219-command');if(!input)return;
  input.value=code;input.dispatchEvent(new win.Event('input',{bubbles:true}));
  if(!/P$/.test(code))input.form.requestSubmit();
 }
 const sideTools=make('div','','vc-match-rail');control.prepend(sideTools);
 for(const [caption,title,action] of [['Ficha','Ficha del partido','NOTES'],['Jugadores','Lista de jugadores','LIST'],['Line Up','Alineación','LINEUP'],['Comandos','Ventana de comandos','keyboard'],
  ['Informe','Informe del partido','REPORT'],['Guardar','Guardar','save'],['Invertir','Intercambiar campos','INV'],['Salir','Guardar y ver My Season','END']]){
  // V21.26.1: Salir saves and shows My Season inside the studio instead of leaving for Partidos.
  const tool=btn(caption,null,()=>action==='END'?void season.saveAndOpen():action==='save'||action==='keyboard'?run(action):quickCommand(action));
  tool.title=title;tool.setAttribute('aria-label',title);tool.dataset.matchTool=action;sideTools.append(tool);
 }
 // Prototype bar commands: extensions and command window beside the code input.
 const codeRow=$('v113-video-code')?.closest('.v113-video-code-row');
 if(codeRow){
  const ext=btn('Ext','vc-bar-ext',()=>{$('vc21711-video-extensions')?.click();}),cmd=btn('Cmd','vc-bar-cmd',()=>{run('keyboard');});
  ext.title='Código extendido';cmd.title='Ventana de comandos';const tools=make('span','','vc-bar-commands');tools.append(ext,cmd);codeRow.append(tools);
 }
 let showZones=true,showTrajectory=true;
 // Last native contact with both zones; read-only, never edited from the court.
 function lastTrajectory(m){
  const set=win.VC_SCOUT_VIDEO_BRIDGE?.getCurrentSet?.(m),pools=[m?.liveRally?.actions,...[...(set?.rallies||[])].reverse().map(r=>r?.actions)];
  for(const list of pools){const a=[...(Array.isArray(list)?list:[])].reverse().find(x=>['S','R','A','D'].includes(x?.skill)&&/^[1-9]$/.test(String(x.startZone||''))&&/^[1-9]$/.test(String(x.endZone||''))&&['ours','opponent'].includes(x.team));if(a)return a;}
  return null;
 }
 function drawTrajectory(m){
  court.querySelector('.vc-court-arrow')?.remove();if(!showTrajectory)return;
  const a=lastTrajectory(m);if(!a)return;
  const other=a.team==='ours'?'opponent':'ours',received=['R','D'].includes(a.skill);
  const from=received?other:a.team,to=received?a.team:other,box=court.getBoundingClientRect();if(!box.width)return;
  const mids={7:[5,4],8:[6,3],9:[1,2]};
  const point=(side,z)=>{const cells=(mids[z]||[z]).map(k=>court.querySelector(`.vc2171-player[data-side="${side}"][data-position="p${k}"]`)?.getBoundingClientRect()).filter(Boolean);if(!cells.length)return null;
   return [cells.reduce((t,r)=>t+r.left+r.width/2,0)/cells.length-box.left,cells.reduce((t,r)=>t+r.top+r.height/2,0)/cells.length-box.top];};
  const p1=point(from,Number(a.startZone)),p2=point(to,Number(a.endZone));if(!p1||!p2)return;
  const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg');svg.setAttribute('class','vc-court-arrow');svg.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);svg.setAttribute('aria-hidden','true');
  const node=(tag,attrs)=>{const el=d.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
  const defs=node('defs',{}),marker=node('marker',{id:'vc-court-arrow-head',markerWidth:'7',markerHeight:'7',refX:'6',refY:'3',orient:'auto'});
  marker.append(node('path',{d:'M0 0L6 3L0 6Z',fill:'#e64b50'}));defs.append(marker);
  svg.append(defs,node('path',{d:`M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`,stroke:'#e64b50','stroke-width':'3',fill:'none','marker-end':'url(#vc-court-arrow-head)'}));
  svg.dataset.code=String(a.code||'');court.append(svg);
 }
 function teamTools(side,snap,startReady=true){
  const own=side==='ours',prefix=own?'':'a',top=make('div',''),bottom=make('div','');
  top.className=bottom.className='vc-team-tools';top.dataset.side=bottom.dataset.side=side;
  const sub=btn('C'+(snap.counts?.[side]??0)+' +',null,()=>{
   const now=current();if(!now.snap?.canChange||now.m.dvImport||snapshotKey(now.snap)!==snapshotKey(snap))return;
   if(!run('changes'))return;
   $('v120-change-team').value=side;win.v120RefreshChangeForm();armGuard('v120-changes-modal',snap);
  });
  const setter=btn('P / L',null,()=>quickCommand(prefix+'P'));
  const serving=snap.serving===(own?'Propio':'Rival'),serve=btn('Saque',null,()=>quickCommand(prefix+'S'));serve.setAttribute('aria-pressed',String(serving));
  const left=btn('↺',null,()=>rotate(-1)),right=btn('Rot ↻',null,()=>rotate(1));
  function rotate(dir){
   const now=current();
   if(now.snap?.canChange&&!now.m.dvImport&&snapshotKey(now.snap)===snapshotKey(snap)){
    if(own)win.scoutRotate?.(dir);else win.scoutRotateOpponent?.(dir);
    renderControl();
   }
  }
  const time=own?timeoutOwn:timeoutRival;
  for(const [b,t] of [[sub,'Sustituciones'],[time,'Tiempo muerto'],[serve,'Asignar primer saque'],[setter,'Definir colocador'],[left,'Rotar hacia atrás'],[right,'Rotar hacia delante']]){
   b.title=t+(own?' · Local':' · Visitante');b.setAttribute('aria-label',b.title);b.disabled=!snap.canChange||!startReady;
  }
  top.append(sub,time,serve);bottom.append(right,left,setter);
  return {top,bottom};
 }
 function setZones(open){trajectory.close();zonesOpen=!!open;if(zonesOpen)videoFocus=false; if(zonesOpen)nativeZoneTab()?.click();sync();}
 function fit(){if(!active()||layout!=='dv4'){floating.sync(false);return;}const top=Math.max(0,drawer.getBoundingClientRect().top);const floatingMode=selectedLayout==='floating'&&!zonesOpen&&!videoFocus&&!drawer.classList.contains('vc222-code-tools-open');const height=Math.max(floatingMode?420:480,Math.floor((win.innerHeight||768)-top-12));panelSizing.update(height);const controlRect=control.getBoundingClientRect(),rosterRect=rosterGrid.getBoundingClientRect();const inset=Math.max(0,Math.round(rosterRect.top-controlRect.top));const margin=inset+'px';if(drawer.style.getPropertyValue('--vc2172-zone-top')!==margin)drawer.style.setProperty('--vc2172-zone-top',margin);const value=height+'px';if(drawer.style.getPropertyValue('--vc2172-height')!==value)drawer.style.setProperty('--vc2172-height',value);floating.sync(floatingMode);}
 // V21.26.1: entering the scouting studio from another screen starts on My Season.
 // A newly created or just selected match (a different active id) goes straight to scouting.
 let wasActive=view.classList.contains('active'),leftWith;
 const activeId=()=>{try{return win.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()?.id??null;}catch{return null;}};
 new win.MutationObserver(()=>{const now=view.classList.contains('active');
  if(!now&&wasActive)leftWith=activeId();
  if(now&&!wasActive){const id=activeId();if(id==null||leftWith===undefined||id===leftWith)win.setTimeout(()=>{if(view.classList.contains('active')&&!season.isOpen()&&!d.querySelector('dialog[open],.open[role=dialog],#v119-new-match-modal.open,#v119-lineup-modal.open'))season.open();},150);}
  wasActive=now;}).observe(view,{attributes:true,attributeFilter:['class']});
 win.addEventListener('resize',fit);win.addEventListener('scroll',fit,{passive:true});
 let lastControl='',courtMatch='',inverted=false,horizontal=false;
 // Keep the command window and the point/lineup buttons on the same live projection.
 court.addEventListener('vc:match-command',e=>{
  if(!active())return;
  const {m,snap}=current(),{kind,side,id}=e.detail;
  if(!m||!snap?.id||snap.id!==id)return;
  if(kind==='timeout'){
   // V21.52.0 · DV4 p. 73: T / aT record the time-out on Enter, through the native event writer.
   if(!prepareTimeout(side,snap))return;
   const type='timeout_'+side,count=()=>matchEventRows(current().m).filter(x=>x.type===type).length,before=count();
   try{win.v120SaveEvent?.();}catch{}
   if(count()!==before+1)return void e.preventDefault(); // the native window stays open to finish by hand
   if($('v120-event-modal')?.classList.contains('open'))win.v120CloseEvent?.();
   status.textContent=(side==='ours'?'Tiempo muerto propio':'Tiempo muerto rival')+' registrado';
   renderControl();e.preventDefault();return;
  }
  if(kind==='notes'){
   if(!m.dvImport&&snap.canChange&&run('event')&&armGuard('v120-event-modal',snap)){
    $('v120-event-types')?.querySelector('[data-type="note"]')?.click();
    $('v120-event-note')?.focus();e.preventDefault();
   }
   return;
  }
  if(!['invert','rotate','update'].includes(kind))return;
  if(kind!=='update'&&(layout!=='dv4'||zonesOpen||videoFocus))setLayout('dv4',false);
  renderControl();
  if(kind==='invert')inverted=!inverted;
  if(kind==='rotate')horizontal=!horizontal;
  lastControl='';renderControl();e.preventDefault();
 });

 function clearControl(){
  barLayout(false);shownSnapshot=null;lastControl='';hdrScore.hidden=true;if(scoreSummary.textContent)scoreSummary.textContent='';if(drawer.dataset.vcStartReason===status.textContent)status.textContent='';drawer.removeAttribute('data-vc2171-control-ready');drawer.removeAttribute('data-vc-start-pending');drawer.removeAttribute('data-vc-start-reason');$('v113-video-code')?.removeAttribute('aria-disabled');
  if(controlHead.dataset.unavailable!=='true'){controlHead.dataset.unavailable='true';controlHead.replaceChildren(make('span','Sin partido disponible'));ownList.replaceChildren();rivalList.replaceChildren();court.replaceChildren();}
  for(const b of commandRail.querySelectorAll('button'))b.disabled=true;
 }
 function renderControl(){
  if(!active()||!['dv4','complete'].includes(layout))return;
  try{
   const bridge=win.VC_SCOUT_VIDEO_BRIDGE,m=bridge?.getActive?.(),historical=m?.dvImport;
   const players=historical?.nativeRoster||bridge?.getPlayers?.()||[],snap=api()?.controlSnapshot?.(m,players);
   if(!m||!snap?.id){clearControl();return;}delete controlHead.dataset.unavailable;shownSnapshot=snap;
   const ownName=historical?.ownTeam||bridge?.teamName?.()||'Nuestro equipo',rivalName=m?.opponent||'Rival';
   {const [a,b]=snap.score.split(' – ');hdrOwn.textContent=String(ownName).slice(0,3).toUpperCase();hdrRival.textContent=String(rivalName).slice(0,3).toUpperCase();hdrOwn.title=ownName;hdrRival.title=rivalName;hdrOwnPts.textContent=a||'0';hdrRivalPts.textContent=b||'0';hdrSet.textContent='S'+(snap.set||'—');
    serveOwn.setAttribute('aria-pressed',String(snap.serving==='Propio'));serveRival.setAttribute('aria-pressed',String(snap.serving==='Rival'));serveOwn.disabled=serveRival.disabled=!snap.canChange||!!historical;hdrScore.hidden=false;}
   const scoreText=ownName+' '+snap.score+' '+rivalName+' · Set '+snap.set;if(scoreSummary.textContent!==scoreText)scoreSummary.textContent=scoreText;
   const sheet=m.scoutSheet,summary=list=>list?.map(p=>({...p,name:[p.first,p.surname].filter(Boolean).join(' ')}));
   const ownRoster=summary(sheet?.rosters?.ours)||players.map(p=>({number:String(p.number??''),name:String(p.name??''),id:String(p.id??'')}));
   const otherSide=historical?.ownSide==='home'?'away':'home';
   const rivalRoster=summary(sheet?.rosters?.opponent)||historical?.players?.filter(p=>p.side===otherSide).map(p=>({number:String(p.number??''),name:[p.name,p.surname].filter(Boolean).join(' ')}))||snap.opponent.filter(p=>p.id).map(p=>({number:p.number,name:p.name===p.number?'':p.name}));
   const read=id=>$(id)?.textContent?.trim()||'—';const setCounts=[read('v800-sets-us'),read('v800-sets-op')],clock=read('v800-clock');
   const timeouts=matchEventRows(m).filter(e=>String(e.set)===snap.set);const ownTimeouts=timeouts.filter(e=>e.type==='timeout_ours').length,rivalTimeouts=timeouts.filter(e=>e.type==='timeout_opponent').length;
   const identity=JSON.stringify([bridge?.getTeamId?.(),snap.id]);
   if(identity!==courtMatch){inverted=false;horizontal=false;courtMatch=identity;}
   const flip=inverted!==(Number(snap.set)%2===0),start=historical?{ready:true,reason:''}:matchStartGate(m,bridge?.getCurrentSet?.(m));
   court.dataset.vcLeft=flip?'opponent':'ours'; // DV4 p. 33: «lft/rgt» keys follow the court on screen.
   const priorReason=drawer.dataset.vcStartReason;
   drawer.toggleAttribute('data-vc-start-pending',!start.ready);drawer.dataset.vcStartReason=start.reason||'';
   const draft=$('v113-video-code');if(draft)draft.setAttribute('aria-disabled',String(!start.ready));
   barLayout(layout==='dv4',flip,floating.isEnabled());
   const trajectoryKey=showTrajectory?JSON.stringify((({code,startZone,endZone,team})=>[code,startZone,endZone,team])(lastTrajectory(m)||{})):'';
   const payload=JSON.stringify([showZones,showTrajectory,trajectoryKey,sheet?.oursColor,sheet?.opponentColor,snap.counts,horizontal,flip,ownTimeouts,rivalTimeouts,setCounts,snap.id,snap.set,snap.score,snap.serving,snap.rotation,snap.opponentRotation,snap.ours,snap.opponent,snap.closed,snap.canChange,snap.pending,m.status,m.resultComplete,start.ready,start.reason,ownName,rivalName,ownRoster,rivalRoster]);
   if(payload===lastControl){const clockEl=controlHead.querySelector('.vc2171-set small:last-child');if(clockEl&&clockEl.textContent!==clock)clockEl.textContent=clock;return;}lastControl=payload;
   const team=(name,side,rotation,score,sets)=>{const h=make('div','','');h.className='vc2171-team-head '+side;const label=make('strong',name),meta=make('small',`${sets} · P${rotation} · T ${side==='own'?ownTimeouts:rivalTimeouts} · ${snap.serving==='Sin confirmar'?'Saque sin confirmar':snap.serving===(side==='own'?'Propio':'Rival')?'Saque':'Recepción'}`);label.title=name+' · '+meta.textContent;meta.title=meta.textContent;h.dataset.serving=String(snap.serving===(side==='own'?'Propio':'Rival'));h.append(label,meta);return h;};
   const parts=snap.score.split(' – '),home=team(ownName,'own',snap.rotation,parts[0]||'—',setCounts[0]),away=team(rivalName,'rival',snap.opponentRotation,parts[1]||'—',setCounts[1]);
   drawer.style.setProperty('--vc-home',sheet?.oursColor||'#0d137d');
   drawer.style.setProperty('--vc-away',sheet?.opponentColor||'#d4111c');
   const set=make('div','');set.className='vc2171-set';const points=make('div','');points.className='vc-score-points';const pts=flip?[parts[1]||'—',parts[0]||'—']:[parts[0]||'—',parts[1]||'—'];points.append(make('b',pts[0]),make('span',':'),make('b',pts[1]));points.children[0].className=flip?'rival':'own';points.children[2].className=flip?'own':'rival';
   set.append(points,make('small',`SET ${snap.set||'—'} · ${flip?setCounts[1]+'–'+setCounts[0]:setCounts[0]+'–'+setCounts[1]}`),make('small',clock));controlHead.replaceChildren(...(flip?[away,set,home]:[home,set,away]));
   rosterGrid.replaceChildren(...(flip?[rivalList,court,ownList]:[ownList,court,rivalList]));
   rosterGrid.toggleAttribute('data-horizontal',horizontal);drawer.toggleAttribute('data-vc2171-control-ready',!!snap.id);
   const roster=(host,list,rows,title,rotation)=>{const scroll=host.querySelector('ul')?.scrollTop||0;const heading=make('strong',title);heading.className='vc-roster-title';host.replaceChildren(heading);const ul=make('ul','');for(const p of list){const li=make('li',''),position=rows.find(r=>host===ownList&&p.id?String(r.id)===String(p.id):p.number&&String(r.number)===String(p.number));if(position)li.dataset.onCourt='true';
    const libero=position?.isLib||/l[ií]bero/i.test(p.role)||host===ownList&&m.libero?.playerId&&String(m.libero.playerId)===String(p.id);
    if(libero)li.dataset.libero='true';const shirt=String(p.number||'—'),number=make('b',/^\d$/.test(shirt)?'0'+shirt:shirt);
    const name=make('span',p.name||'—');name.title=p.name||'—';li.append(number,name);
    const setter=position&&!position.isLib&&position.pos==='p'+rotation;if(setter)li.dataset.setter='true';
    const role=libero?'L':position?setter?'P':position.pos.replace(/^p/i,''):'';const tag=make('small',role);if(position)tag.title=position.isLib?'Líbero en pista':position.pos.toUpperCase();li.append(tag);ul.append(li);}if(!list.length)ul.append(make('li','Sin jugadores identificados'));host.append(ul);ul.scrollTop=scroll;};
   roster(ownList,ownRoster,snap.ours,'PLANTILLA PROPIA',snap.rotation);roster(rivalList,rivalRoster,snap.opponent,historical?'PLANTILLA RIVAL':'RIVAL EN PISTA',snap.opponentRotation);
   const ownTools=teamTools('ours',snap,start.ready),rivalTools=teamTools('opponent',snap,start.ready);
   const orient=btn('↻ '+(horizontal?'Horizontal':'Vertical'),'vc-court-orient',()=>{horizontal=!horizontal;lastControl='';renderControl();});orient.title='Girar pista';
   const center=make('div','');center.className='vc-court-tools';center.append(orient);
   const checks=make('div','');checks.className='vc-court-tools';
   for(const [key,caption,title] of [['zones','Z','Mostrar zonas'],['trajectory','↗','Mostrar la trayectoria del último contacto']]){const label=make('label',''),box=make('input','');box.type='checkbox';box.checked=key==='zones'?showZones:showTrajectory;box.dataset.courtOption=key;box.title=title;box.setAttribute('aria-label',title);
    box.addEventListener('change',()=>{if(key==='zones')showZones=box.checked;else showTrajectory=box.checked;lastControl='';renderControl();});label.append(box,make('span',caption));checks.append(label);}
   rivalTools.top.classList.add('end');rivalTools.bottom.classList.add('end');ownTools.top.classList.toggle('end',flip);ownTools.bottom.classList.toggle('end',flip);if(flip){rivalTools.top.classList.remove('end');rivalTools.bottom.classList.remove('end');}
   for(const g of [ownTools.top,ownTools.bottom,rivalTools.top,rivalTools.bottom])if(g.classList.contains('end'))g.prepend(...[...g.children].reverse());
   teamRow.replaceChildren(...(flip?[rivalTools.top,center,ownTools.top]:[ownTools.top,center,rivalTools.top]));
   rotationRow.replaceChildren(...(flip?[rivalTools.bottom,checks,ownTools.bottom]:[ownTools.bottom,checks,rivalTools.bottom]));
   rosterGrid.toggleAttribute('data-hide-zones',!showZones);
   const half=(rows,side,order,rotation)=>{const h=make('div','');h.className='vc2171-half '+side;for(const pos of order){const r=rows.find(p=>p.pos===pos),team=side==='own'?'ours':'opponent',cell=btn('',null,()=>openPlayer(snap,team,pos));cell.className='vc2171-player';cell.dataset.side=team;cell.dataset.position=pos;cell.disabled=!start.ready||!!historical||!courtChangeKind(snap,snap,team,pos,api()?.canOpenChange);cell.setAttribute('aria-label',`${r?.number||'Sin jugador'} · ${pos.toUpperCase()} · ${r?.isLib?'Gestionar líbero':'Preparar sustitución'}`);cell.dataset.serving=String(pos==='p1'&&snap.serving===(team==='ours'?'Propio':'Rival'));
   cell.dataset.setter=String(pos==='p'+rotation);cell.dataset.libero=String(!!r?.isLib);cell.title=`${pos.toUpperCase()} · ${r?.name||'Sin asignar'}`;cell.append(make('b',r?.number||'—'),make('small',pos.toUpperCase()));h.append(cell);}return h;};
   const first=horizontal?['p5','p4','p6','p3','p1','p2']:['p1','p6','p5','p2','p3','p4'];
   const draw=(away,order)=>away?half(snap.opponent,'rival',order,snap.opponentRotation):half(snap.ours,'own',order,snap.rotation);
   court.replaceChildren(draw(flip,first),make('div','RED'),draw(!flip,[...first].reverse()));
   court.children[1].className='vc2171-net';win.requestAnimationFrame(()=>drawTrajectory(m));
   if(!historical&&!snap.closed&&(!start.ready||!snap.ours.some(r=>r.id)&&snap.canChange)){
    const openStart=btn('▦   Starting Players','vc-start-lineup',()=>run('lineup'));openStart.title=start.reason;court.replaceChildren(openStart);
    if(!start.ready)status.textContent=start.reason;
   }else if(priorReason&&status.textContent===priorReason)status.textContent='';
   const availability=matchManagementAvailability(m,bridge?.getCurrentSet?.(m),start.ready);
   for(const b of commandRail.querySelectorAll('button')){
    if(b.dataset.vc25Management){b.disabled=!availability[b.dataset.vc25Management];continue;}
    if(!start.ready&&b.id!=='vc2171-cmd-lineup'&&b!==eventsButton){b.disabled=true;continue;}
    if(b===trajectoryButton)b.disabled=!snap.id||snap.closed||!!historical;else if(b===zoneToggle)b.disabled=false;else b.disabled=!snap.id||((snap.closed||!snap.canChange||!!historical)&&b!==eventsButton&&!b.id.endsWith('-control'));
   }
   timeoutOwn.textContent='T'+ownTimeouts+' +';timeoutRival.textContent='T'+rivalTimeouts+' +';
  }catch(_){clearControl();}
 }
 // A single periodic read keeps the projection aligned with native score and rotation.
 // No save, scoring, camera or synchronization calls are made here.
 win.setInterval(()=>{if(!d.hidden){fit();renderControl();videoConsole.sync(active()&&['desktop','floating'].includes(selectedLayout));dvrDeck.sync(active()&&layout==='dv4'&&selectedLayout==='floating');refreshHeader();}},750);

 function mountActions(){
  // Reuse the actual V21.7.0 controls, rather than duplicate their handlers.
  for(const id of ['vc217-dvw','vc217-youtube','vc217-video-codes']){const el=$(id);if(el&&el.parentElement!==sources){const anchor=d.createComment('vc2171-'+id);el.before(anchor);anchors.set(el,anchor);sources.append(el);}}
  for(const el of [file,camera])if(el.parentElement!==sources)sources.append(el);
 }
 function restoreActions(){for(const [el,anchor] of anchors){if(anchor.parentNode){anchor.replaceWith(el);}else el.remove();}anchors.clear();}
 function sync(){const on=active();videoConsole.sync(on&&['desktop','floating'].includes(selectedLayout));dvrDeck.sync(on&&layout==='dv4'&&selectedLayout==='floating');if(!on||selectedLayout!=='floating'||zonesOpen||videoFocus)floating.sync(false);d.body.classList.toggle('vc2171-unified',on);bar.hidden=!on;panelSizing.sync(on&&layout==='dv4'&&selectedLayout!=='floating'&&!videoFocus&&!zonesOpen);
  if(!on||layout!=='dv4')barLayout(false);
  if(!on){floating.sync(false);sourceMenu.open=false;trajectory.close();restoreActions();drawer.removeAttribute('data-vc2172-zones');drawer.removeAttribute('data-vc2173-focus');drawer.removeAttribute('data-vc124-desktop');drawer.style.removeProperty('--vc124-scout-width');return;}
  if(layout!=='dv4'||!zonesOpen)trajectory.close();trajectoryButton.hidden=layout!=='dv4';
  drawer.dataset.vc2171Layout=layout;drawer.dataset.vc2171Width=width;layoutSelect.value=selectedLayout;select.value=width;for(const opt of select.options){const extra=['balanced','scout'].includes(opt.value);opt.disabled=extra&&selectedLayout!=='desktop';const title=(selectedLayout==='desktop'?{compact:'70/30',standard:'65/35',wide:'58/42',balanced:'50/50',scout:'35/65'}:{compact:'Estrechos',standard:'Normales',wide:'Anchos'})[opt.value];if(title&&opt.textContent!==title)opt.textContent=title;}label.hidden=selectedLayout==='floating';drawer.toggleAttribute('data-vc124-desktop',selectedLayout==='desktop');if(selectedLayout==='desktop'){const split=desktopSplit(width)+'%';if(drawer.style.getPropertyValue('--vc124-scout-width')!==split)drawer.style.setProperty('--vc124-scout-width',split);}else drawer.style.removeProperty('--vc124-scout-width');
  drawer.toggleAttribute('data-vc2172-zones',layout==='dv4'&&zonesOpen);drawer.toggleAttribute('data-vc2173-focus',layout==='dv4'&&videoFocus);focusVideo.hidden=layout!=='dv4';focusVideo.setAttribute('aria-pressed',String(videoFocus));const focusLabel=videoFocus?'Restaurar pista':'Ampliar vídeo';if(focusVideo.textContent!==focusLabel)focusVideo.textContent=focusLabel;const zoneLabel=zonesOpen?'Alineaciones':'Zonas';if(zoneToggle.textContent!==zoneLabel)zoneToggle.textContent=zoneLabel;zoneToggle.setAttribute('aria-pressed',String(zonesOpen));fit();
  for(const b of layouts.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',String(b.dataset.layout===selectedLayout));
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
  if(layout==='dv4'&&!changingLayout&&b.matches('#vc212-court-tabs button[data-studio-court=zones]')&&!zonesOpen){zonesOpen=true;videoFocus=false;sync();}
  if(b.matches('#vc212-full,#vc1644-theater-btn,[data-vc2023-action="fullscreen"],button[onclick="v800ToggleFullscreen()"]')){e.preventDefault();e.stopImmediatePropagation();void toggleFull();}
  else if(b.matches('[data-vc20241-max]')){e.preventDefault();e.stopImmediatePropagation();setLayout(layout==='video'?'dv4':'video',false);}
 },true);
 d.addEventListener('fullscreenchange',()=>{if(!d.fullscreenElement)fullRequested=false;sync();});
 // Native mode/active state changes are owned by the original runtime. Do not
 // rebuild the player or steal focus from the live code input.
 // sync() writes inside the observed area: only a real difference may schedule it again.
 const observer=new win.MutationObserver(records=>{if(scheduled||!records.some(realChange))return;scheduled=true;win.requestAnimationFrame(()=>{scheduled=false;if(!active()&&fullRequested&&d.fullscreenElement){fullRequested=false;void d.exitFullscreen().catch(()=>{});}if(active()&&d.body.classList.contains('vc20241-right-hidden'))win.VC_DV_LAYOUT_20241?.setRight?.('full');sync();});});
 observer.observe(view,{attributes:true,attributeOldValue:true,attributeFilter:['class']});observer.observe(drawer,{attributes:true,attributeOldValue:true,attributeFilter:['class','data-studio-native'],childList:true,subtree:false});
 observer.observe($('v800-live')||view,{childList:true,subtree:true});
 if(active()&&d.body.classList.contains('vc20241-right-hidden'))win.VC_DV_LAYOUT_20241?.setRight?.('full');
 if(win.ResizeObserver){const ro=new win.ResizeObserver(fit);ro.observe(bar);}
 sync();return true;
}
