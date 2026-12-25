// V21.40.0 · DV4 §9.5 (pp. 109–116): one analysis workspace replaces the stacked analysis
// screens. Red analysis menu, parameter window, code filter and advanced filter windows,
// save / organise analyses with shortcuts, result windows with ☰ menu and click-to-rally.
// Reads saved matches through VC_SCOUT_VIDEO_BRIDGE; never writes match data.
import {pointAnalysis,combinationAnalysis,generalStatistics,zoneChart,directionChart,stepRotation,ZONE_ITEMS,DEFAULT_ZONE_ITEMS,HIT_KINDS} from './chart-engine.mjs';
import {generalTable,zoneView,directionView,pointTable,combinationTable,VIEW_CSS} from './chart-views.mjs';
import {worksheetWindow,WORKSHEET_CSS} from './worksheet-view.mjs';
import {createWorksheetStore} from './worksheet-engine.mjs';
import {consecutiveDistribution,setterCallDistribution,chartData,lastHits,actionDetails,DEFAULT_CALLS,CHART_DETAILS} from './distribution-engine.mjs';
const CHART_DETAIL_LABEL=Object.fromEntries(CHART_DETAILS);
import {consecutiveView,setterCallView,lastHitsView,actionDetailsView,chartSVG,DISTRIBUTION_CSS} from './distribution-views.mjs';
import {freeSearch,advancedSearch,statisticsSearch,rotationsSearch,createMontageStore,newAnalysis,timelineSegments,defaultClip} from './rallies-engine.mjs';
import {searchView,statisticsView,rotationsView,clipDialog,montageWindow,partsCode,RALLIES_CSS} from './rallies-views.mjs';
import {reportDialog,sequenceWindow,compositionWindow,textDialog,createSequenceStore,createPrintCompositionStore,PRINT_CSS} from './print-workspace.mjs';
import {chartParamsDialog,chartOptionsDialog,setterSettingsDialog,simpleFilterDialog,createCompositionStore} from './distribution-workspace.mjs';
import {SKILLS,SKILL_LABEL,BALL_TYPES,KINDS,FILTER_RULES,DEVIATIONS,MAX_CODE_FILTERS,GRADES,defaultParams,collectContacts,
 buildTable,analysisLabel,tableToXLS,createSavedAnalyses,parsePattern,patternText,compileFormula} from './analysis-engine.mjs';

// Menu of DV4 p. 109. «ready» entries are rebuilt here; the rest open their current screen until rebuilt.
export const MENU=Object.freeze([
 {id:'player',label:'Análisis por jugador',ready:true},{id:'skill',label:'Análisis por fundamento',ready:true},
 {id:'rotation',label:'Análisis por rotación',ready:true},{id:'general',label:'Estadísticas generales',ready:true},
 {id:'zone',label:'Zone Chart',ready:true},{id:'directions',label:'Directions Chart',ready:true},
 {id:'points',label:'Análisis de puntos',ready:true},{id:'combination',label:'Análisis de combinaciones',ready:true},
 {id:'worksheet',label:'Worksheet',ready:true,sheet:true},{id:'consecutive',label:'Distribución consecutiva',ready:true},
 {id:'setter',label:'Distribución de llamadas',ready:true},{id:'chart',label:'Chart Analysis',ready:true},
 {id:'composition',label:'Composición de pantalla',ready:true,composition:true},{id:'lastHits',label:'Last Hits',ready:true,direct:true,single:true},
 {id:'actionDetails',label:'Action details',ready:true,direct:true,single:true},
 {id:'montage',label:'Montaje',ready:true,group:'Jugadas',montage:true,direct:true},{id:'freeSearch',label:'Búsqueda libre',ready:true,direct:true},
 {id:'searchStats',label:'Búsqueda por estadística',ready:true,direct:true},{id:'searchRotations',label:'Búsqueda por rotación',ready:true,direct:true},
 {id:'search',label:'Búsqueda avanzada',ready:true},
 {id:'report',label:'Informe del partido',ready:true,group:'Impresiones',print:'match',single:true},{id:'p2',label:'FIVB P2',ready:true,print:'p2',single:true},{id:'playByPlay',label:'Play by Play',ready:true,print:'play',single:true},
 {id:'printSequence',label:'Secuencia de impresión',ready:true,direct:true},{id:'printComposition',label:'Composición de impresión',ready:true,direct:true}
]);
const CSS=`
#vc21400-dv{display:grid;grid-template-columns:250px 1fr;gap:14px;align-items:start;color:#1b1b1b;font:13px/1.35 system-ui,Segoe UI,sans-serif}
#vc21400-dv button,dialog.vc21400-d button,.vc21400-win button,.vc21400-menu button{text-transform:none;letter-spacing:normal;font-family:inherit;box-shadow:none;min-height:0}
dialog.vc21400-d input[type=radio],dialog.vc21400-d input[type=checkbox]{width:auto!important;height:auto;display:inline-block!important;margin:0 5px 0 0;vertical-align:middle;accent-color:#3d63c9}
dialog.vc21400-d label{display:inline-flex;align-items:center;gap:2px;color:inherit;font-size:13px;text-transform:none;letter-spacing:normal;margin:0}
dialog.vc21400-d select,dialog.vc21400-d input[type=text],dialog.vc21400-d input[type=number]{width:auto;min-height:0;font-size:13px}
dialog.vc21400-d h1,dialog.vc21400-d p{color:inherit}
#vc21400-dv .m{background:linear-gradient(#b8403f,#8f2524);border-radius:4px;padding:6px 0;box-shadow:0 2px 8px #0004;position:sticky;top:8px}
#vc21400-dv .m h3{margin:2px 12px 6px;color:#fff;font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.8}
#vc21400-dv .m .it{position:relative}
#vc21400-dv .m button.e{display:flex;justify-content:center;width:100%;background:none;border:0;border-bottom:1px solid #ffffff22;color:#fff;padding:7px 26px;font-size:14px;cursor:pointer;text-align:center}
#vc21400-dv .m button.e:hover,#vc21400-dv .m .it.open>button.e{background:#ffffff26}
#vc21400-dv .m button.e i{position:absolute;right:10px;font-style:normal;opacity:.8}
#vc21400-dv .m button.e[disabled]{opacity:.45;cursor:default}
#vc21400-dv .sub{display:none;background:#c75553;border-top:1px solid #0002}
#vc21400-dv .it.open>.sub{display:block}
#vc21400-dv .sub button{display:block;width:100%;background:none;border:0;color:#fff;text-align:left;padding:5px 18px;font-size:13px;cursor:pointer}
#vc21400-dv .sub button:hover{background:#ffffff2e}#vc21400-dv .sub b{display:block;color:#ffe6e6;padding:4px 12px 0;font-size:11px;font-weight:600}
#vc21400-dv .tools{display:flex;gap:6px;flex-wrap:wrap;margin:8px 10px 2px}#vc21400-dv .tools button{flex:1;background:#ffffff22;border:1px solid #ffffff44;color:#fff;border-radius:3px;padding:5px;font-size:12px;cursor:pointer}
#vc21400-dv .area{display:flex;flex-direction:column;gap:14px;min-width:0}
#vc21400-dv .ctx{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#3c3c3c;color:#eee;padding:8px 12px;border-radius:4px}
#vc21400-dv .ctx select{background:#555;color:#fff;border:1px solid #777;border-radius:3px;padding:4px}
#vc21400-dv .ctx small{opacity:.75}
#vc21400-dv .empty{background:#4a4a4a;color:#ddd;border-radius:4px;padding:28px;text-align:center}
.vc21400-win{background:#6b6b6b;border:1px solid #2b2b2b;border-radius:4px;box-shadow:0 3px 12px #0005;overflow:hidden;min-width:0}
.vc21400-win>header{display:flex;align-items:center;background:#262626!important;color:#fff!important;padding:6px 10px;font-weight:600;font-size:15px}
.vc21400-win>header span{flex:1;text-align:center}
.vc21400-win>header{padding:5px 10px!important;min-height:0!important;border:0!important}
.vc21400-win>header button{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border-radius:50%!important;border:2px solid #ddd;background:none;color:#fff;font:700 16px/1 system-ui;margin-left:6px;cursor:pointer}
.vc21400-win>header button.x{background:#d33;border-color:#fff}
.vc21400-win .lab{display:flex;align-items:center;gap:10px;background:#515151;color:#fff;padding:5px 10px}
.vc21400-win .lab button.h{background:none;border:0;color:#fff;font-size:18px;cursor:pointer;padding:0 4px}
.vc21400-win .lab button.l{background:none;border:0;color:#fff;cursor:pointer;text-align:left;flex:1;font-size:13px}
.vc21400-win .lab small{color:#bbb}
.vc21400-win .body{background:#f0f0f0;max-height:62vh;overflow:auto}
.vc21400-win.min .body{display:none}.vc21400-win.max .body{max-height:none}
.vc21400-t{border-collapse:collapse;width:100%;font-size:12px;font-variant-numeric:tabular-nums}
.vc21400-t th{position:sticky;top:0;background:#8287c6;color:#fff;font-weight:600;padding:3px 4px;text-align:right;white-space:nowrap}
.vc21400-t th.k{text-align:left}
.vc21400-t td{padding:2px 4px;text-align:right;border-right:1px solid #fff;white-space:nowrap;cursor:pointer}
.vc21400-t td.k{background:#d0d0d0;text-align:left;cursor:default;font-weight:500}
.vc21400-t td.k2{background:#dadada;text-align:left;cursor:default}
.vc21400-t tr.g td{border-top:2px solid #9a9a9a}
.vc21400-t td.z{color:#888}.vc21400-t td:not(.k):not(.k2):hover{background:#ffef7a}
.vc21400-t td.ind{border-left:3px solid #b8403f}
.vc21400-t td.pct{color:#555;font-size:11px}
.vc21400-search{border-top:3px solid #262626}
.vc21400-search table{width:100%;border-collapse:collapse;font:12px ui-monospace,Consolas,monospace}
.vc21400-search td{padding:2px 6px;border-bottom:1px solid #ddd}.vc21400-search tr:hover td{background:#ffef7a}
.vc21400-search .code{color:#1d2f9c;font-weight:600}.vc21400-search .sc{color:#b8403f}
.vc21400-search footer{display:flex;gap:8px;justify-content:space-between;align-items:center;background:#515151;color:#fff;padding:5px 10px}
.vc21400-search footer button{background:#2f7d32;color:#fff;border:0;border-radius:3px;padding:4px 10px;cursor:pointer}
dialog.vc21400-d{padding:0;border:1px solid #222;border-radius:4px;background:#5b5b5b;color:#eee;box-shadow:0 10px 40px #000a;max-width:min(980px,96vw);font:13px/1.35 system-ui,Segoe UI,sans-serif}
dialog.vc21400-d::backdrop{background:#0006}
dialog.vc21400-d>header{background:#1f1f1f!important;color:#fff!important;display:block!important;text-align:center;font-weight:600;font-size:15px;padding:7px 12px}
dialog.vc21400-d .cols{display:grid;grid-template-columns:230px 1fr;gap:12px;padding:12px}
dialog.vc21400-d .left{background:#d6d6d6;color:#222;border-radius:3px;padding:8px}
dialog.vc21400-d .p{margin:0 0 8px}dialog.vc21400-d .p>summary{list-style:none;cursor:pointer}
dialog.vc21400-d .p>summary::-webkit-details-marker{display:none}
dialog.vc21400-d .p small{display:block;color:#3d63c9;font-size:12px}
dialog.vc21400-d .p b{display:block;padding-left:4px}dialog.vc21400-d .p b:before{content:'▾ ';font-size:10px}
dialog.vc21400-d .p .opts{background:#efefef;border:1px solid #999;padding:6px;margin:4px 0;max-height:220px;overflow:auto;color:#222}
dialog.vc21400-d .p .opts label{display:flex;padding:1px 0}
dialog.vc21400-d .p.off{opacity:.45;pointer-events:none}
dialog.vc21400-d .right{display:flex;flex-direction:column;gap:10px}
dialog.vc21400-d .row{display:flex;gap:10px;flex-wrap:wrap}
dialog.vc21400-d .box{background:#d6d6d6;color:#222;border-radius:3px;padding:8px;min-width:140px}
dialog.vc21400-d .box>small{display:block;color:#3d63c9;font-size:12px;margin-bottom:2px}
dialog.vc21400-d .box.off{opacity:.45;pointer-events:none}
dialog.vc21400-d select,dialog.vc21400-d input[type=text],dialog.vc21400-d input[type=number]{background:#fff;color:#111;border:1px solid #888;border-radius:2px;padding:3px}
dialog.vc21400-d .fl{background:#fff;color:#111;border:1px solid #888;min-height:96px;max-height:180px;overflow:auto}
dialog.vc21400-d .fl table{width:100%;border-collapse:collapse;font:12px ui-monospace,Consolas,monospace}
dialog.vc21400-d .fl th{background:#8287c6;color:#fff;font-weight:600;padding:2px 4px;text-align:left}
dialog.vc21400-d .fl td{padding:2px 4px}dialog.vc21400-d .fl tr.sel td{background:#c7d3ff}
dialog.vc21400-d .btns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
dialog.vc21400-d button{background:#e3e3e3;color:#111;border:1px solid #888;border-radius:3px;padding:5px 12px;cursor:pointer}
dialog.vc21400-d button.go{background:#2e9b3a;color:#fff;border-color:#1f6d28;min-width:110px}
dialog.vc21400-d button.sv{background:#8a2ea0;color:#fff;border-color:#5e1f6d;min-width:110px}
dialog.vc21400-d footer{display:flex;gap:8px;justify-content:center;padding:10px;background:#4a4a4a}
dialog.vc21400-d .err{color:#ffd0d0;padding:0 12px 8px}
dialog.vc21400-d .grid8{display:grid;grid-template-columns:repeat(8,auto);gap:4px;align-items:end}
dialog.vc21400-d .grid8 label{display:flex;flex-direction:column;font-size:11px;color:#3d63c9}
dialog.vc21400-d .grid8 input{width:38px}
dialog.vc21400-d .rules{background:#fff;color:#111;border:1px solid #888;min-width:240px}
dialog.vc21400-d .rules label{display:flex;padding:2px 6px}
.vc21400-menu{position:fixed;z-index:2147483000;background:#b8403f;border:1px solid #6b1a1a;border-radius:3px;box-shadow:0 4px 14px #0007;padding:4px 0;min-width:180px}
.vc21400-menu button{display:flex;gap:10px;width:100%;background:none;border:0;color:#fff;padding:6px 14px;text-align:left;cursor:pointer;font-size:13px}
.vc21400-menu button:hover{background:#ffffff2e}.vc21400-menu kbd{margin-left:auto;opacity:.75;font:11px system-ui}
.vc21400-export .vc19317-shell{max-height:none}
@media print{body.vc21400-print *{visibility:hidden}body.vc21400-print .vc21400-print-me,body.vc21400-print .vc21400-print-me *{visibility:visible}body.vc21400-print .vc21400-print-me{position:absolute;left:0;top:0;width:100%}.vc21400-print-me .body{max-height:none!important;overflow:visible!important}}
`;
const el=(doc,tag,attrs={},...kids)=>{const n=doc.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v===undefined||v===null||v===false)continue;if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v);}for(const k of kids)if(k!==null&&k!==undefined&&k!==false)n.append(k);return n;};
const fmt=(v,d=0)=>v===null||v===undefined||!Number.isFinite(v)?'':d?v.toFixed(d):String(Math.round(v));
const pct=v=>v===null||v===undefined?'':Math.round(v)+'%';

export function installDVAnalysis(win){
 const doc=win.document;if(!doc?.body||win.VC_DV_ANALYSIS_21400)return win.VC_DV_ANALYSIS_21400||null;
 const bridge=()=>win.VC_SCOUT_VIDEO_BRIDGE;
 const teamId=()=>{try{return String(bridge()?.getTeamId?.()||'default');}catch{return 'default';}};
 const saved=()=>createSavedAnalyses(win.localStorage,teamId());
 const st={matchIds:null,windows:[]};
 const matches=()=>{try{return (bridge()?.getMatches?.()||[]).filter(m=>Array.isArray(m?.sets));}catch{return [];}};
 const chosen=()=>{const all=matches();if(st.matchIds===null){const a=bridge()?.getActive?.();const first=a&&all.find(m=>m.id===a.id)||all.slice().sort((x,y)=>String(y.date||'').localeCompare(String(x.date||'')))[0];return first?[first]:[];}return all.filter(m=>st.matchIds.includes(String(m.id)));};
 const profile=()=>{try{return win.VC_TEAM_FORMULAS_21274?.current?.()||null;}catch{return null;}};
 const teamName=t=>t==='ours'?(bridge()?.teamName?.()||'Equipo'):(chosen().length===1?chosen()[0].opponent||'Rival':'Rivales');

 function ensureStyle(){if(!doc.getElementById('vc21400-style'))doc.head.append(el(doc,'style',{id:'vc21400-style',text:CSS+VIEW_CSS+WORKSHEET_CSS+DISTRIBUTION_CSS+RALLIES_CSS+PRINT_CSS}));}
 const generalOptions=()=>{try{return JSON.parse(win.localStorage.getItem('vc21320.general-options')||'{}')?.analysis||{};}catch{return {};}};
 let root=null;
 function mount(){
  const view=doc.getElementById('scout-analysis');if(!view)return false;ensureStyle();
  if(!root||!root.isConnected){root=el(doc,'section',{id:'vc21400-dv','aria-label':'Análisis'});view.prepend(root);}
  ownView(view);
  render();return true;
 }
 function closeMenus(){doc.querySelectorAll('.vc21400-menu').forEach(n=>n.remove());root?.querySelectorAll('.it.open').forEach(n=>n.classList.remove('open'));}
 function render(){
  if(!root)return;root.replaceChildren();
  const menu=el(doc,'nav',{class:'m','aria-label':'Menú de análisis'},el(doc,'h3',{text:'Análisis'}));
  const all=saved().list(),single=chosen().length===1;
  for(const it of MENU){
   const box=el(doc,'div',{class:'it'}),extra=[];
   const b=el(doc,'button',{type:'button',class:'e','data-vc21400-menu':it.id,disabled:it.single&&!single?true:null,title:it.single&&!single?'Solo con un partido abierto':null},it.label,it.ready?el(doc,'i',{text:'▸'}):null);
   if(it.group)menu.append(el(doc,'h3',{text:it.group,style:'margin-top:12px'}));
   if(it.print){b.addEventListener('click',()=>{closeMenus();const m=chosen()[0];if(m)reportDialog(part4(),it.print,m,sets=>openPrintCenter(it.print,m,sets));});box.append(b);}
   else if(it.id==='printSequence'){b.addEventListener('click',()=>{closeMenus();openSequence();});box.append(b);}
   else if(it.id==='printComposition'){b.addEventListener('click',()=>{closeMenus();openPrintComposition();});box.append(b);
    // p. 23 «Print composition»: saved compositions print directly as «Imprimir análisis 1», «2»…
    if(generalOptions().printComposition!==false)createPrintCompositionStore(win.localStorage,teamId()).list().forEach((c,i)=>{const d=el(doc,'button',{type:'button',class:'e','data-vc21460-print':String(i+1),title:c.name},'Imprimir análisis '+(i+1),el(doc,'i',{text:'🖨'}));d.addEventListener('click',()=>{closeMenus();printSavedComposition(c);});extra.push(el(doc,'div',{class:'it'},d));});}
   else if(it.montage){b.addEventListener('click',()=>{closeMenus();openMontage();});box.append(b);}
   else if(it.id==='freeSearch'){b.addEventListener('click',()=>{closeMenus();openResult(freeParams());});box.append(b);}
   else if(it.direct){b.addEventListener('click',()=>{closeMenus();openResult(defaultParams(it.id));});box.append(b);}
   else if(it.composition){
    b.addEventListener('click',()=>{const open=box.classList.contains('open');closeMenus();if(!open)box.classList.add('open');});
    const sub=el(doc,'div',{class:'sub'},el(doc,'button',{type:'button','data-vc21403-compose':'save',onclick:()=>{closeMenus();saveComposition();}},'Guardar la composición actual…'));
    for(const c of compositions().list()){const cb=el(doc,'button',{type:'button','data-vc21403-composition':c.id,title:'Clic: abrir · botón derecho: más opciones',onclick:()=>{closeMenus();openComposition(c);}},c.name+' ('+c.windows.length+')');
     cb.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();compositionMenu(c,e);});sub.append(cb);}
    box.append(b,sub);
   }
   else if(it.ready){
    b.addEventListener('click',()=>{const open=box.classList.contains('open');closeMenus();if(!open)box.classList.add('open');});
    const sub=el(doc,'div',{class:'sub'},el(doc,'button',{type:'button','data-vc21400-new':it.id,onclick:()=>{closeMenus();if(it.sheet)openWorksheet();else openParams(it.id);}},'Nuevo…'));
    if(it.sheet)for(const x of sheets().list())sub.append(el(doc,'button',{type:'button','data-vc21400-sheet':x.id,onclick:()=>{closeMenus();openWorksheet(x);}},x.sheet.name));
    const mine=all.filter(a=>a.kind===it.id),folders=[...new Set(mine.map(a=>a.folder))].sort();
    for(const f of folders){if(f)sub.append(el(doc,'b',{text:'📁 '+f}));for(const a of mine.filter(x=>x.folder===f))sub.append(el(doc,'button',{type:'button','data-vc21400-saved':a.id,onclick:()=>{closeMenus();runSaved(a);}},a.name+(a.shortcut?'  ['+a.shortcut+']':'')));}
    box.append(b,sub);
   }else{b.disabled=true;box.append(b);}
   menu.append(box,...extra);
  }
  menu.append(el(doc,'div',{class:'tools'},el(doc,'button',{type:'button','data-vc21400-organise':'1',onclick:openOrganise},'Organizar análisis'),el(doc,'button',{type:'button','data-vc21460-closeall':'1',title:'Alt+T',onclick:closeAll},'Cerrar todos los análisis'),el(doc,'button',{type:'button',onclick:openTables},'Tablas Ind / Eff')));
  const area=el(doc,'div',{class:'area'});
  area.append(context());
  if(!st.windows.length)area.append(el(doc,'div',{class:'empty'},'Elige un análisis en el menú. Se abrirá la ventana de parámetros; pulsa «Procesar» para ver la tabla. Haz clic en una celda para ver sus acciones.'));
  for(const w of st.windows)area.append(w.node);
  root.append(menu,area);
 }
 function context(){
  const all=matches().slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const ids=chosen().map(m=>String(m.id));
  const sel=el(doc,'select',{'aria-label':'Partidos del análisis',id:'vc21400-matches',multiple:all.length>1?true:null,size:all.length>1?Math.min(4,all.length):null});
  for(const m of all)sel.append(el(doc,'option',{value:String(m.id),selected:ids.includes(String(m.id))?true:null},`${String(m.date||'').slice(0,10)} · ${m.opponent||'Rival'}`));
  sel.addEventListener('change',()=>{st.matchIds=[...sel.selectedOptions].map(o=>o.value);refreshWindows();render();});
  const n=chosen().length;
  return el(doc,'div',{class:'ctx'},el(doc,'b',{text:'Partidos'}),sel,el(doc,'small',{text:n>1?`Análisis histórico de ${n} partidos (Ctrl o Mayús para elegir varios).`:n?'Un partido. Ctrl o Mayús para añadir más (análisis histórico).':'No hay partidos guardados.'}));
 }
 // The analysis view belongs only to this workspace (DV4 §9): the screens of earlier versions are
 // removed from the page when an old module tries to mount them. The Ind/Eff tables stay, closed,
 // because «Tablas Ind / Eff» shows them in a window.
 const KEEP=new Set(['vc21400-dv','vc2181-formulas']);let removed=0,owner=null;
 function prune(view){for(const n of [...view.children]){if(KEEP.has(n.id)){if(n.id==='vc2181-formulas'&&n.parentNode===view)n.hidden=true;continue;}if(n.tagName==='DIALOG')continue;n.remove();removed++;}}
 function ownView(view){prune(view);if(owner||typeof win.MutationObserver!=='function')return;owner=new win.MutationObserver(()=>prune(view));owner.observe(view,{childList:true});
  // Leaving Analysis gives the Video Studio player back.
  new win.MutationObserver(()=>{if(!view.classList.contains('active'))st.windows.filter(w=>w.params.kind==='exportVideo').forEach(w=>w.close());}).observe(view,{attributes:true,attributeFilter:['class']});}
 function openTables(){
  const f=doc.getElementById('vc2181-formulas');if(!f){win.alert?.('Las tablas están en Scouting → Códigos Pro+ → Tablas.');return;}
  const d=dialog('Tablas: índice (Ind) y eficiencia (Eff)');const host=el(doc,'div',{style:'padding:12px;background:#f3f3f3;color:#111;max-height:70vh;overflow:auto'});
  const place=el(doc,'span');f.before(place);host.append(f);f.open=true;
  d.append(host,el(doc,'footer',{},el(doc,'button',{type:'button',class:'go',onclick:()=>{d.close();}},'Cerrar')));
  d.addEventListener('close',()=>{place.replaceWith(f);d.remove();refreshWindows();},{once:true});d.showModal();
 }
 function dialog(title,id){doc.getElementById(id||'')?.remove();const d=el(doc,'dialog',{class:'vc21400-d',id:id||null},el(doc,'header',{text:title}));doc.body.append(d);return d;}

 // ── Parameter window (DV4 pp. 109–111).
 function openParams(kind,initial,savedItem,onProcess){
  if(kind==='chart')return chartParamsDialog(part4(),initial,savedItem);
  if(kind==='search'&&initial?.mode==='free')return openResult(initial,savedItem);
  if(['lastHits','actionDetails','searchStats','searchRotations'].includes(kind))return simpleFilterDialog(part4(),{...defaultParams(kind),...initial,kind},q=>openResult(q,savedItem));
  const p=JSON.parse(JSON.stringify(initial||defaultParams(kind)));p.kind=kind;
  const d=dialog(KINDS[kind].title+' - '+(savedItem?.name||'Sin título'),'vc21400-params');
  const contacts=collectContacts(chosen());
  const numbers=t=>{const m=new Map();for(const c of contacts)if(c.team===t&&c.number!==null&&!m.has(c.number))m.set(c.number,c.name);return [...m].sort((a,b)=>a[0]-b[0]);};
  const left=el(doc,'div',{class:'left'}),right=el(doc,'div',{class:'right'});
  const summaries=[];const param=(name,label,summaryText,opts)=>{const det=el(doc,'details',{class:'p','data-vc21400-param':name});const b=el(doc,'b');const up=()=>{b.textContent=summaryText();};summaries.push(up);det.append(el(doc,'summary',{},el(doc,'small',{text:label}),b),opts);det.addEventListener('change',()=>{up();sync();});return det;};
  const radio=(group,value,label,checked)=>el(doc,'label',{},el(doc,'input',{type:'radio',name:'vc21400-'+group,value,checked:checked?true:null}),' '+label);
  const check=(group,value,label,checked)=>el(doc,'label',{},el(doc,'input',{type:'checkbox','data-g':group,value,checked:checked?true:null}),' '+label);
  const val=g=>d.querySelector(`input[name="vc21400-${g}"]:checked`)?.value;
  const list=g=>[...d.querySelectorAll(`input[data-g="${g}"]:checked`)].map(i=>i.value);
  // 1 Team
  const team=param('team','Equipo',()=>teamName(val('team')||p.team),el(doc,'div',{class:'opts'},radio('team','ours',teamName('ours'),p.team==='ours'),radio('team','opponent',teamName('opponent'),p.team==='opponent')));
  // 2 Player
  const playersBox=el(doc,'div',{class:'opts'});
  const fillPlayers=()=>{const t=val('team')||p.team;playersBox.replaceChildren(radio('players','team','Equipo',p.players==='team'),radio('players','detail','Detalle de todos',p.players==='detail'),radio('players','list','Elegir jugadores:',p.players==='list'));for(const [n,name] of numbers(t))playersBox.append(check('player',String(n),n+' '+name,p.playerList.map(Number).includes(n)));};
  fillPlayers();
  const players=param('players','Jugador',()=>{const v=val('players');return v==='team'?'Equipo':v==='detail'?'Detalle de jugadores':'Jugador '+(list('player').join(',')||'—');},playersBox);
  // 3 Skill
  const skillBox=el(doc,'div',{class:'opts'},radio('skills','all','Detalle de todos',p.skills==='all'),radio('skills','list','Elegir:',p.skills==='list'));
  for(const s of SKILLS)skillBox.append(check('skill',s.id,s.label,p.skillList.includes(s.id)));
  const skills=param('skills','Fundamento',()=>val('skills')==='all'?'Detalle de fundamento':list('skill').map(s=>SKILL_LABEL[s]).join(', ')||'—',skillBox);
  // 4 Rotation
  const rotBox=el(doc,'div',{class:'opts'},radio('rotations','ignore','Ignorar',p.rotations==='ignore'),radio('rotations','detail','Detalle de rotaciones',p.rotations==='detail'),radio('rotations','list','Elegir:',p.rotations==='list'));
  for(const r of [1,6,5,4,3,2])rotBox.append(check('rotation',String(r),'P'+r+' (colocador en '+r+')',p.rotationList.map(Number).includes(r)));
  const rots=param('rotations','Rotación',()=>{const v=val('rotations');return v==='ignore'?'Ignorar':v==='detail'?'Detalle de rotaciones':'P'+(list('rotation').join(', P')||'—');},rotBox);
  // 5 Set
  const setBox=el(doc,'div',{class:'opts'},radio('sets','ignore','Ignorar',p.sets==='ignore'),radio('sets','detail','Detalle de sets',p.sets==='detail'),radio('sets','won','Sets ganados',p.sets==='won'),radio('sets','lost','Sets perdidos',p.sets==='lost'),radio('sets','list','Elegir:',p.sets==='list'));
  for(const s of [1,2,3,4,5])setBox.append(check('set',String(s),'Set '+s,p.setList.map(Number).includes(s)));
  const sets=param('sets','Set',()=>{const v=val('sets');return {ignore:'Ignorar',detail:'Detalle de sets',won:'Sets ganados',lost:'Sets perdidos'}[v]||'Set '+(list('set').join(',')||'—');},setBox);
  // 6 Phase
  const phase=param('phase','Fase de juego',()=>({ignore:'Ignorar',BP:'Break point',SO:'Side out'}[val('phase')]),el(doc,'div',{class:'opts'},radio('phase','ignore','Ignorar',p.phase==='ignore'),radio('phase','BP','Break point',p.phase==='BP'),radio('phase','SO','Side out',p.phase==='SO')));
  left.append(team,players,skills,rots,sets,phase);
  // 7–9 Ball type, attack row / position, only first transition
  const ballSel=el(doc,'select',{'aria-label':'Tipo de balón'},el(doc,'option',{value:'ignore'},'Ignorar'),...BALL_TYPES.map(([k,l])=>el(doc,'option',{value:k,selected:p.ballType===k?true:null},k+' · '+l)));
  const rowSel=el(doc,'select',{'aria-label':'Zona de ataque'},el(doc,'option',{value:'ignore'},'Ignorar'),el(doc,'option',{value:'front',selected:p.attackRow==='front'?true:null},'Primera línea'),el(doc,'option',{value:'back',selected:p.attackRow==='back'?true:null},'Zaguero'));
  const posSel=el(doc,'select',{'aria-label':'Posición del jugador'},el(doc,'option',{value:'ignore'},'Ignorar'),...[1,2,3,4,5,6,7,8,9].map(z=>el(doc,'option',{value:String(z),selected:String(p.position)===String(z)?true:null},'Zona '+z)));
  const first=el(doc,'input',{type:'checkbox',checked:p.firstTransition?true:null});
  const boxBall=el(doc,'div',{class:'box'},el(doc,'small',{text:'Tipo de balón'}),ballSel);
  const boxRow=el(doc,'div',{class:'box'},el(doc,'small',{text:'Zona de ataque · solo ataque'}),rowSel);
  const boxPos=el(doc,'div',{class:'box'},el(doc,'small',{text:'Posición · recepción, defensa, free ball, colocación'}),posSel);
  const boxFirst=el(doc,'div',{class:'box'},el(doc,'small',{text:'Solo transición'}),el(doc,'label',{},first,' Solo primera transición'));
  right.append(el(doc,'div',{class:'row'},boxBall,boxRow,boxPos,boxFirst));
  // 10 Code filter rules
  const filters=(p.codeFilters||[]).map(f=>({...f}));let selected=-1;
  const fl=el(doc,'div',{class:'fl'});
  const mode=el(doc,'div',{},radio('mode','OR','Cumple al menos una regla (OR)',p.filterMode==='OR'),radio('mode','AND','Cumple todas las reglas (AND)',p.filterMode==='AND'),radio('mode','custom','Fórmula:',p.filterMode==='custom'));
  const formula=el(doc,'input',{type:'text',value:p.formula||'',placeholder:'(A or B) and C','aria-label':'Fórmula de los filtros'});
  const drawFilters=()=>{const t=el(doc,'table',{},el(doc,'tr',{},...['','T','Nº','Fu','Ti','±','Cmb','ZI','ZF','Regla'].map(h=>el(doc,'th',{text:h}))));
   filters.forEach((f,i)=>{const q=parsePattern(f.pattern)||{};const tr=el(doc,'tr',{class:i===selected?'sel':null,onclick:()=>{selected=i;drawFilters();},ondblclick:()=>editFilter(i)},el(doc,'td',{text:String.fromCharCode(65+i)}),...[q.team,q.number??'',q.skill,q.type,q.evaluation,q.combo,q.start,q.end].map(v=>el(doc,'td',{text:String(v??'')})),el(doc,'td',{text:FILTER_RULES.find(r=>r[0]===f.rule)?.[1]||f.rule}));t.append(tr);});
   if(!filters.length)t.append(el(doc,'tr',{},el(doc,'td',{colspan:'10',text:'Sin reglas. Añade hasta '+MAX_CODE_FILTERS+'.'})));fl.replaceChildren(t);};
  const editFilter=i=>openCodeFilter(filters[i],v=>{if(i===undefined||i<0)filters.push(v);else filters[i]=v;drawFilters();},val('team')||p.team);
  const codeBox=el(doc,'div',{class:'box'},el(doc,'small',{text:'Filtro de códigos'}),fl,
   el(doc,'div',{class:'btns',style:'margin-top:6px'},
    el(doc,'button',{type:'button','data-vc21400-filter':'add',onclick:()=>{if(filters.length>=MAX_CODE_FILTERS){err.textContent='Máximo '+MAX_CODE_FILTERS+' reglas.';return;}editFilter(-1);}},'Añadir'),
    el(doc,'button',{type:'button',onclick:()=>{if(selected>=0)editFilter(selected);}},'Modificar'),
    el(doc,'button',{type:'button',onclick:()=>{if(selected>=0){filters.splice(selected,1);selected=-1;drawFilters();}}},'Borrar')),
   el(doc,'div',{style:'margin-top:6px'},el(doc,'small',{text:'Resultado del filtro'}),mode,formula));
  drawFilters();right.append(codeBox);
  const advanced={...defaultParams().advanced,...p.advanced};
  const advLabel=el(doc,'span');const showAdv=()=>{advLabel.textContent=[advanced.part?`Puntos ${advanced.from}–${advanced.to}`:'',advanced.deviation!=='none'?'Desviación '+advanced.deviation:'',advanced.setterZone?'Colocador rival en '+advanced.setterZone:'',advanced.onCourt.length?'En pista: '+advanced.onCourt.join(','):''].filter(Boolean).join(' · ')||'Sin filtro avanzado';};showAdv();
  right.append(el(doc,'div',{class:'box'},el(doc,'small',{text:'Filtro avanzado'}),el(doc,'button',{type:'button','data-vc21400-advanced':'1',onclick:()=>openAdvanced(advanced,val('team')||p.team,numbers,()=>showAdv())},'Filtro avanzado >>'),' ',advLabel));
  // Zone Chart «Elementos a ver» (p. 118) and Directions Chart options (p. 120).
  const zone={items:[...(p.zone?.items||DEFAULT_ZONE_ITEMS)],mode:p.zone?.mode||(generalOptions().attackFromZone?'target':'classic')};
  const dir={singleCourt:p.dir?.singleCourt??true,combos:[...(p.dir?.combos||[])],calls:[...(p.dir?.calls||[])]};
  if(kind==='zone'){const lab=el(doc,'span');const show=()=>{lab.textContent=zone.items.map(it=>ZONE_ITEMS.find(x=>x[0]===it)?.[1]).join(' · ');};show();
   const modes=el(doc,'div',{},radio('zmode','classic','Zona clásica (zona desde la que se golpea)',zone.mode==='classic'),radio('zmode','target','Atacante objetivo (posición del atacante; colocador aparte)',zone.mode==='target'));
   modes.addEventListener('change',()=>{zone.mode=val('zmode');});
   right.append(el(doc,'div',{class:'box'},el(doc,'small',{text:'Zone Chart'}),el(doc,'button',{type:'button','data-vc21400-items':'1',onclick:()=>openItems(zone,show,val('skills')==='all'?'Todos':list('skill').map(x=>SKILL_LABEL[x]).join(', '))},'Elementos a ver >>'),' ',lab,modes));}
  if(kind==='directions'){const combos=new Set(),calls=new Set();for(const c of contacts){if(c.skill==='A'){if(c.combo)combos.add(c.combo);else if(c.start)combos.add('Z'+c.start);}if(c.skill==='E'&&c.combo)calls.add(c.combo);}
   const multi=(label,items,chosen)=>{const sel=el(doc,'select',{multiple:true,size:String(Math.min(5,Math.max(2,items.length))),'aria-label':label},...[...items].sort().map(x=>el(doc,'option',{value:x,selected:chosen.includes(x)?true:null},x)));return sel;};
   const single=el(doc,'input',{type:'checkbox',checked:dir.singleCourt?true:null});single.addEventListener('change',()=>{dir.singleCourt=single.checked;});
   const cs=multi('Filtro de combinaciones',combos,dir.combos),ks=multi('Filtro de llamadas',calls,dir.calls);
   cs.addEventListener('change',()=>{dir.combos=[...cs.selectedOptions].map(o=>o.value);});ks.addEventListener('change',()=>{dir.calls=[...ks.selectedOptions].map(o=>o.value);});
   right.append(el(doc,'div',{class:'row'},el(doc,'div',{class:'box'},el(doc,'small',{text:'Pista'}),el(doc,'label',{},single,' Una sola pista')),
    el(doc,'div',{class:'box'},el(doc,'small',{text:'Filtro de combinaciones o zona de inicio (ninguna = todas)'}),cs),el(doc,'div',{class:'box'},el(doc,'small',{text:'Filtro de llamadas (ninguna = todas)'}),ks)));}
  const sc={mode:p.sc?.mode||'both',calls:[...(p.sc?.calls||[])]};
  if(kind==='setter'){const calls=[...new Set(contacts.filter(c=>c.skill==='E'&&c.combo).map(c=>c.combo))].sort();
   const mode=el(doc,'select',{'aria-label':'Pistas de las llamadas'},...[['sum','Suma de llamadas (una pista)'],['detail','Detalle de llamadas (una pista por llamada)'],['both','Suma y detalle de llamadas']].map(([v,l])=>el(doc,'option',{value:v,selected:sc.mode===v?true:null},l)));
   const ks=el(doc,'select',{multiple:true,size:String(Math.min(6,Math.max(2,calls.length))),'aria-label':'Llamadas'},...calls.map(c=>el(doc,'option',{value:c,selected:sc.calls.includes(c)?true:null},(c+' '+(describeCall(c)||'')).trim())));
   mode.addEventListener('change',()=>{sc.mode=mode.value;});ks.addEventListener('change',()=>{sc.calls=[...ks.selectedOptions].map(o=>o.value);});
   left.append(el(doc,'div',{class:'box'},el(doc,'small',{text:'Pistas'}),mode),el(doc,'div',{class:'box'},el(doc,'small',{text:'Llamadas (ninguna = todas)'}),calls.length?ks:el(doc,'span',{text:'No hay llamadas anotadas.'})));
   skills.classList.add('off');}
  if(kind==='consecutive'){/* Only the attack skill (p. 130): after reception or transition. */
   skillBox.querySelectorAll('input[data-g="skill"]').forEach(i=>{if(!['AR','AT'].includes(i.value))i.closest('label').remove();});skillBox.querySelector('input[value="all"]')?.closest('label')?.remove();}
  const askBox=el(doc,'input',{type:'checkbox',checked:p.ask?true:null});
  if(kind==='search'&&onProcess)left.append(el(doc,'div',{class:'box'},el(doc,'small',{text:'Jugador'}),el(doc,'label',{},askBox,' ? Preguntar al procesar')));
  if(kind==='general')skills.classList.add('off');
  const err=el(doc,'div',{class:'err',role:'alert'});
  const read=()=>({kind,team:val('team')||'ours',players:val('players')||'team',playerList:list('player').map(Number),skills:val('skills')||'all',skillList:list('skill'),
   rotations:val('rotations')||'ignore',rotationList:list('rotation').map(Number),sets:val('sets')||'ignore',setList:list('set').map(Number),phase:val('phase')||'ignore',
   ballType:ballSel.value,attackRow:rowSel.value,position:posSel.value,firstTransition:first.checked,codeFilters:filters.map(f=>({...f})),filterMode:val('mode')||'OR',formula:formula.value.trim(),advanced:{...advanced,onCourt:[...advanced.onCourt]},zone:{...zone,items:[...zone.items]},dir:{...dir,combos:[...dir.combos],calls:[...dir.calls]},sc:{...sc,calls:[...sc.calls]},...(kind==='search'?{mode:'advanced',ask:askBox.checked,filters:{...(p.filters||{})},clip:{...defaultClip(),...(p.clip||{})}}:{})});
  const validate=q=>{if(q.players==='list'&&!q.playerList.length)return 'Elige al menos un jugador.';if(q.skills==='list'&&!q.skillList.length)return 'Elige al menos un fundamento.';if(q.rotations==='list'&&!q.rotationList.length)return 'Elige al menos una rotación.';if(q.sets==='list'&&!q.setList.length)return 'Elige al menos un set.';if(q.filterMode==='custom'&&q.codeFilters.length){try{compileFormula(q.formula,q.codeFilters.length);}catch(e){return e.message;}}if(!chosen().length)return 'No hay partidos guardados para analizar.';if(q.kind==='combination'&&q.players!=='team'&&(q.rotations!=='ignore'||q.sets==='detail'))return 'Con «Detalle de todos los jugadores» no se puede pedir el detalle de rotaciones o de sets. Cámbialo para continuar.';return '';};
  const sync=()=>{const sk=val('skills')==='all'?SKILLS.map(s=>s.id):list('skill');
   boxRow.classList.toggle('off',!sk.some(s=>['A','AR','AT'].includes(s)));boxPos.classList.toggle('off',!sk.some(s=>['R','D','F','E'].includes(s)));boxFirst.classList.toggle('off',!sk.includes('AT')&&val('skills')!=='all');
   formula.disabled=val('mode')!=='custom';};
  team.addEventListener('change',()=>{p.team=val('team');p.playerList=[];fillPlayers();});
  d.addEventListener('change',()=>{summaries.forEach(f=>f());sync();});
  d.append(el(doc,'div',{class:'cols'},left,right),err,el(doc,'footer',{},
   el(doc,'button',{type:'button',class:'go','data-vc21400-process':'1',onclick:()=>{const q=read(),e=validate(q);if(e){err.textContent=e;return;}d.close();if(onProcess)onProcess(q);else openResult(q,savedItem);}},'Procesar'),
   el(doc,'button',{type:'button',class:'sv',onclick:()=>{const q=read(),e=validate(q);if(e){err.textContent=e;return;}openSave(q,savedItem,item=>{d.close();openResult(q,item);});}},'Guardar'),
   el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  summaries.forEach(f=>f());sync();
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
 }
 // «Elementos a ver» (DV4 p. 118): four values per zone.
 function openItems(zone,done,skillText){
  const d=dialog('Elementos a ver','vc21400-items');
  const sel=i=>{const x=el(doc,'select',{'aria-label':'Valor '+(i+1)},...ZONE_ITEMS.map(([k,l])=>el(doc,'option',{value:k,selected:zone.items[i]===k?true:null},l)));return x;};
  const sels=[0,1,2,3].map(sel);
  d.append(el(doc,'div',{class:'right',style:'padding:14px;min-width:420px;text-align:center'},el(doc,'p',{style:'margin:0',text:'Elige los valores del fundamento según las opciones:'}),el(doc,'b',{text:skillText}),
   el(doc,'div',{class:'box',style:'display:grid;grid-template-columns:1fr 1fr;gap:10px'},...sels),el(doc,'div',{class:'btns'},el(doc,'button',{type:'button',onclick:()=>{DEFAULT_ZONE_ITEMS.forEach((k,i)=>{sels[i].value=k;});}},'Predeterminado'))),
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21400-items-ok':'1',onclick:()=>{zone.items=sels.map(x=>x.value);done();d.close();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 // Code filter window (DV4 p. 110).
 function openCodeFilter(current,done,team){
  const d=dialog('Filtro de código','vc21400-codefilter');const q=parsePattern(current?.pattern||'')||parsePattern('');
  const f=(k,l,v,size=3)=>el(doc,'label',{},l,el(doc,'input',{type:'text',name:k,value:v??'',maxlength:String(size),'aria-label':l}));
  const fields=el(doc,'div',{class:'grid8'},f('team','T (* / a)',q.team,1),f('number','Nº',q.number??'',2),f('skill','Fu',q.skill,1),f('type','Ti',q.type,1),f('evaluation','±',q.evaluation,1),f('combo','Cmb',q.combo,2),f('start','ZI',q.start,1),f('end','ZF',q.end,1));
  const typed=el(doc,'input',{type:'text',placeholder:'o escribe el código: *14A#X6','aria-label':'Código del filtro',value:current?patternText(q):''});
  typed.addEventListener('input',()=>{const v=parsePattern(typed.value);if(!v)return;for(const [k,x] of Object.entries(v))fields.querySelector(`[name="${k}"]`).value=x??'';});
  const roster=el(doc,'div',{class:'rules',style:'max-height:160px;overflow:auto'});
  const contacts=collectContacts(chosen()),seen=new Map();for(const c of contacts)if(c.number!==null){const k=(c.team===team?'*':'a')+c.number;if(!seen.has(k))seen.set(k,c.name);}
  for(const [k,name] of [...seen].sort())roster.append(el(doc,'label',{style:'cursor:pointer',onclick:()=>{fields.querySelector('[name=team]').value=k[0];fields.querySelector('[name=number]').value=k.slice(1);}},`${k[0]} ${k.slice(1).padStart(2,'0')} - ${name}`));
  const rules=el(doc,'div',{class:'rules'},el(doc,'small',{style:'display:block;background:#1f3fd1;color:#fff;padding:3px 6px',text:'Elige la regla del filtro'}),...FILTER_RULES.map(([v,l])=>el(doc,'label',{},el(doc,'input',{type:'radio',name:'vc21400-rule',value:v,checked:(current?.rule||'previous')===v?true:null}),' Fu '+l)));
  const err=el(doc,'div',{class:'err',role:'alert'});
  d.append(el(doc,'div',{class:'cols',style:'grid-template-columns:1fr 260px'},el(doc,'div',{class:'right'},el(doc,'div',{class:'box'},el(doc,'small',{text:'Principal'}),fields,typed),el(doc,'div',{class:'box'},el(doc,'small',{text:'Jugadores (* = equipo analizado, a = el otro)'}),roster)),rules),err,
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21400-filter-ok':'1',onclick:()=>{const o={};fields.querySelectorAll('input').forEach(i=>o[i.name]=i.value.trim());o.team=o.team.toLowerCase();for(const k of ['skill','type','combo'])o[k]=o[k].toUpperCase();
    if(o.team&&!/^[*a]$/.test(o.team)){err.textContent='T es * (equipo analizado) o a (el otro).';return;}
    if(o.number&&!/^\d{1,2}$/.test(o.number)){err.textContent='El dorsal es un número.';return;}
    if(o.skill&&!/^[SREABDF]$/.test(o.skill)){err.textContent='Fundamento: S, R, E, A, B, D o F.';return;}
    if(o.evaluation&&!GRADES.includes(o.evaluation)){err.textContent='Valoración: # + ! - / =';return;}
    if(!Object.values(o).some(Boolean)){err.textContent='Escribe al menos un campo del código.';return;}
    done({rule:d.querySelector('input[name="vc21400-rule"]:checked')?.value||'previous',pattern:o});d.close();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 // Advanced filter (DV4 pp. 111–112).
 function openAdvanced(adv,team,numbers,done){
  const d=dialog('Filtro avanzado','vc21400-advanced');
  const part=el(doc,'input',{type:'checkbox',checked:adv.part?true:null}),from=el(doc,'input',{type:'number',min:'0',max:'99',value:String(adv.from),'aria-label':'Punto inicial'}),to=el(doc,'input',{type:'number',min:'0',max:'99',value:String(adv.to),'aria-label':'Punto final'});
  const dev=el(doc,'select',{'aria-label':'Desviación del marcador'},...DEVIATIONS.map(v=>el(doc,'option',{value:v,selected:adv.deviation===v?true:null},{none:'Ninguna',tied:'Empate',both:'Ambos ≥ punto inicial'}[v]||v)));
  const rotOn=el(doc,'input',{type:'checkbox',checked:adv.setterZone?true:null}),zone=el(doc,'select',{'aria-label':'Zona del colocador rival'},...[1,2,3,4,5,6].map(z=>el(doc,'option',{value:String(z),selected:Number(adv.setterZone)===z?true:null},'Colocador rival en zona '+z)));
  const courtOn=el(doc,'input',{type:'checkbox',checked:adv.onCourt.length?true:null});
  const nums=numbers(team);const pick=()=>el(doc,'select',{'aria-label':'Jugador en pista'},el(doc,'option',{value:''},'Todos'),...nums.map(([n,name])=>el(doc,'option',{value:String(n)},n+' '+name)));
  const sels=Array.from({length:6},(_,i)=>{const s=pick();s.value=String(adv.onCourt[i]??'');return s;});
  d.append(el(doc,'div',{class:'right',style:'padding:12px;min-width:420px'},
   el(doc,'div',{class:'box'},el(doc,'small',{text:'Marcador'}),el(doc,'label',{},part,' Analizar solo una parte del set'),el(doc,'div',{class:'row',style:'margin-top:4px'},el(doc,'label',{},'Punto inicial ',from),el(doc,'label',{},'Punto final ',to)),el(doc,'div',{style:'margin-top:4px'},el(doc,'label',{},'Desviación del marcador ',dev)),el(doc,'p',{style:'margin:4px 0 0;font-size:12px;color:#444',text:'Punto referido a los dos equipos. En el 5.º set, desde 16 se restan 10 puntos.'})),
   el(doc,'div',{class:'box'},el(doc,'small',{text:'Rotación (equipo rival)'}),el(doc,'label',{},rotOn,' Solo los rallies con el colocador rival en la zona elegida'),zone),
   el(doc,'div',{class:'box'},el(doc,'small',{text:'Jugadores en pista'}),el(doc,'label',{},courtOn,' Solo los rallies con estos jugadores en pista'),el(doc,'div',{class:'row'},...sels))),
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21400-advanced-ok':'1',onclick:()=>{adv.part=part.checked;adv.from=Number(from.value)||0;adv.to=Number(to.value)||99;adv.deviation=dev.value;adv.setterZone=rotOn.checked?Number(zone.value):0;adv.onCourt=courtOn.checked?sels.map(s=>s.value).filter(Boolean).map(Number):[];done();d.close();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 // Save analysis (DV4 p. 113).
 function openSave(params,current,done,asNew=false){
  const store=saved(),kind=params.kind,list=store.list().filter(a=>a.kind===kind);
  const d=dialog('Guardar análisis - '+KINDS[kind].title,'vc21400-save');
  const name=el(doc,'input',{type:'text',value:asNew?'':current?.name||'','aria-label':'Nombre del análisis',placeholder:'Nombre'});
  const folders=[...new Set(list.map(a=>a.folder).filter(Boolean))];
  const folder=el(doc,'select',{'aria-label':'Carpeta'},el(doc,'option',{value:''},'(sin carpeta)'),...folders.map(f=>el(doc,'option',{value:f,selected:current?.folder===f?true:null},f)));
  let shortcut=asNew?'':current?.shortcut||'';const sc=el(doc,'button',{type:'button','aria-label':'Atajo de teclado'},shortcut||'atajo');
  sc.addEventListener('click',()=>{sc.textContent='Pulsa una tecla…';const h=e=>{e.preventDefault();e.stopPropagation();if(e.key==='Escape'||e.key==='Backspace'){shortcut='';sc.textContent='atajo';}else{shortcut=keyName(e);sc.textContent=shortcut;}doc.removeEventListener('keydown',h,true);};doc.addEventListener('keydown',h,true);});
  const err=el(doc,'div',{class:'err',role:'alert'});
  d.append(el(doc,'div',{class:'right',style:'padding:12px;min-width:440px'},el(doc,'p',{style:'margin:0;text-align:center',text:'Se creará un enlace en el menú de análisis.'}),
   el(doc,'div',{class:'row'},el(doc,'label',{},'Nombre ',name)),
   el(doc,'div',{class:'row'},el(doc,'label',{},'Carpeta ',folder),el(doc,'button',{type:'button',class:'sv',onclick:()=>{const f=win.prompt?.('Nombre de la carpeta nueva');if(f&&f.trim()){folder.append(el(doc,'option',{value:f.trim(),selected:true},f.trim()));folder.value=f.trim();}}},'Nueva')),
   el(doc,'div',{class:'row'},sc),
   el(doc,'div',{class:'fl'},...(list.length?list.map(a=>el(doc,'div',{style:'padding:2px 6px',text:(a.folder?a.folder+' / ':'')+a.name+(a.shortcut?'  ['+a.shortcut+']':'')})):[el(doc,'div',{style:'padding:2px 6px;color:#666',text:'Aún no hay análisis guardados de este tipo.'})]))),err,
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21400-save-ok':'1',onclick:()=>{const r=store.save({id:asNew?undefined:current?.id,kind,name:name.value,folder:folder.value,shortcut,params});if(r.error){err.textContent=r.error;return;}d.close();render();done?.(r.item);}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();name.focus();
 }
 // Organise analyses: rename, move to folder, delete.
 function openOrganise(){
  const d=dialog('Organizar análisis','vc21400-organise');const body=el(doc,'div',{class:'right',style:'padding:12px;min-width:520px'});
  const draw=()=>{const list=saved().list();body.replaceChildren();if(!list.length){body.append(el(doc,'p',{text:'Aún no hay análisis guardados. Guarda uno desde la ventana de parámetros.'}));return;}
   for(const k of Object.keys(KINDS)){const mine=list.filter(a=>a.kind===k);if(!mine.length)continue;const box=el(doc,'div',{class:'box'},el(doc,'small',{text:KINDS[k].title}));
    for(const a of mine)box.append(el(doc,'div',{class:'row',style:'align-items:center;margin:3px 0'},el(doc,'span',{style:'flex:1',text:(a.folder?a.folder+' / ':'')+a.name+(a.shortcut?'  ['+a.shortcut+']':'')}),
     el(doc,'button',{type:'button',onclick:()=>{const n=win.prompt?.('Nombre',a.name);if(n===null||n===undefined)return;const f=win.prompt?.('Carpeta (vacío = sin carpeta)',a.folder);saved().rename(a.id,n,f??a.folder);draw();render();}},'Renombrar'),
     el(doc,'button',{type:'button',onclick:()=>{if(win.confirm?.('¿Borrar «'+a.name+'»?')){saved().remove(a.id);draw();render();}}},'Borrar')));
    body.append(box);}};
  draw();d.append(body,el(doc,'footer',{},el(doc,'button',{type:'button',class:'go',onclick:()=>d.close()},'Cerrar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 const keyName=e=>[e.ctrlKey?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey?'Mayús':'',e.key.length===1?e.key.toUpperCase():e.key].filter(Boolean).join('+');
 function runSaved(a){openResult(a.params,a);}
 // ── Result window (DV4 pp. 113–116).
 function openResult(params,item){
  const w={params,item,node:el(doc,'article',{class:'vc21400-win','data-vc21400-result':params.kind})};
  st.windows.unshift(w);if(st.windows.length>6)st.windows.pop();
  paintResult(w);render();w.node.scrollIntoView?.({block:'start'});return w;
 }
 function refreshWindows(){for(const w of st.windows){if(w.ws)w.ws.refresh();else paintResult(w);}}
 const sheets=()=>createWorksheetStore(win.localStorage,teamId());
 function openWorksheet(item){
  const w={params:{kind:'worksheet'},item:null};
  w.ws=worksheetWindow({doc,win,el,sheet:item?.sheet,id:item?.id,store:sheets(),dialog,print:printNode,message:m=>win.alert?.(m),onSaved:render,
   context:()=>({contacts:collectContacts(chosen()),matches:chosen(),teamName:teamName('ours'),profile:profile()}),
   onClose:()=>{st.windows=st.windows.filter(x=>x!==w);render();},openRallies:(list,label)=>openRallies(w,{playerLabel:'Celda '+label},list,'Worksheet')});
  w.node=w.ws.node;st.windows.unshift(w);if(st.windows.length>6)st.windows.pop();render();w.node.scrollIntoView?.({block:'start'});return w;
 }
 function paintResult(w){
  const contacts=collectContacts(chosen());let table;
  const chart=['general','zone','directions','points','combination','consecutive','setter','chart','lastHits','actionDetails','search','searchStats','searchRotations'].includes(w.params.kind);
  try{table=chart?{rows:[],order:[]}:buildTable(contacts,withOptions(w.params,contacts),profile());}catch(e){table={rows:[],order:KINDS[w.params.kind].order,error:e.message};}
  w.table=table;const n=w.node;n.replaceChildren();
  const title=KINDS[w.params.kind].title+' - '+(w.item?.name||'Sin título');
  const close=()=>{st.windows=st.windows.filter(x=>x!==w);render();};
  n.append(el(doc,'header',{},el(doc,'span',{text:title}),el(doc,'button',{type:'button','aria-label':'Minimizar',onclick:()=>{n.classList.toggle('min');n.classList.remove('max');}},'−'),el(doc,'button',{type:'button','aria-label':'Maximizar',onclick:()=>{n.classList.toggle('max');n.classList.remove('min');}},'+'),el(doc,'button',{type:'button',class:'x','aria-label':'Cerrar',onclick:close},'×')));
  const ham=el(doc,'button',{type:'button',class:'h','aria-label':'Menú del análisis','data-vc21400-ham':'1'},'☰');
  ham.addEventListener('click',e=>{e.stopPropagation();openMenu(w,ham);});n.addEventListener('contextmenu',e=>{e.preventDefault();openMenu(w,{getBoundingClientRect:()=>({left:e.clientX,bottom:e.clientY})});});
  n.append(el(doc,'div',{class:'lab'},ham,el(doc,'button',{type:'button',class:'l',title:'Modificar los parámetros',onclick:()=>openParams(w.params.kind,w.params,w.item)},windowLabel(w.params)),el(doc,'small',{text:w.item?.shortcut||'atajo'})));
  const body=el(doc,'div',{class:'body'});n.append(body);
  if(chart){
   const pick=(row,label,list)=>openRallies(w,{playerLabel:row.label||label},list||row.contacts,label);
   try{
    if(w.params.kind==='general'){w.opts=w.opts||{rounding:true,average:true};w.data=generalStatistics(contacts,w.params,profile());body.append(generalTable(doc,w.data,w.opts,pick));}
    else if(w.params.kind==='points'){w.data=pointAnalysis(contacts,w.params);body.append(pointTable(doc,w.data,{ours:teamName('ours'),opponent:teamName('opponent')},(list,label)=>pick({label},label,list)));}
    else if(w.params.kind==='combination'){w.data=combinationAnalysis(contacts,withOptions(w.params,contacts),profile());if(w.data.error)body.append(el(doc,'p',{style:'padding:12px',role:'alert',text:w.data.error}));else body.append(combinationTable(doc,w.data,describeCombo(w.params.team),(list,label)=>pick({label},label,list)));}
    else if(w.params.kind==='search'){const q=w.params,f=q.filters||{};const fl={sets:f.set?[f.set]:[],rotations:f.rotation?[f.rotation]:[],opponentRotations:f.opponentRotation?[f.opponentRotation]:[]};
     let r;if(q.mode==='free')r=freeSearch(contacts,partsCode(q.parts||{}),fl);else if(q.mode==='keys'){const keys=new Set(q.keys||[]);r=freeSearch(contacts.filter(c=>keys.has(String(c.matchId)+'|'+`a:${c.set}:${c.rally.id}:${c.action.id}`)),'',fl);}else{r={rows:advancedSearch(contacts,q).rows}; r=freeSearch(r.rows.map(x=>x.contact),'',fl);}
     w.rows=r.rows||[];w.idx=w.idx||0;
     body.append(searchView(doc,w.rows,{index:w.idx,clip:q.clip,filters:f,mode:q.mode,parts:q.parts,error:r.error},{select:i=>{w.idx=Math.max(0,Math.min(i,w.rows.length-1));paintResult(w);},play:rows=>playRows(rows),edit:row=>editCode(row),
      clip:()=>clipDialog(part4(),q.clip,c=>{w.params={...w.params,clip:c};paintResult(w);}),toMontage:()=>searchToMontage(w),filter:(k,v)=>{w.params={...w.params,filters:{...f,[k]:v}};w.idx=0;paintResult(w);},code:parts=>{w.params={...w.params,parts};w.idx=0;paintResult(w);}}));
     setTimeout(()=>w.node.querySelector('.codes')?.focus?.(),0);}
    else if(w.params.kind==='searchStats'){const q=w.params;w.data=statisticsSearch(contacts,q.team,{sets:q.set?[q.set]:[],rotations:q.rotation?[q.rotation]:[]});body.append(statisticsView(doc,w.data,{pick:(list,label)=>openKeysSearch(list.map(c=>({matchId:String(c.matchId),key:`a:${c.set}:${c.rally.id}:${c.action.id}`})),label)}));}
    else if(w.params.kind==='searchRotations'){const q=w.params;w.data=rotationsSearch(contacts,q.team,{sets:q.set?[q.set]:[]});body.append(rotationsView(doc,w.data,{rows:(rows,label)=>openKeysSearch(rows,label)}));}
    else if(w.params.kind==='consecutive'){w.data=consecutiveDistribution(contacts,withOptions(w.params,contacts),describeCombo(w.params.team));body.append(consecutiveView(doc,w.data,{colors:effColors()},(list,label)=>pick({label},label,list)));}
    else if(w.params.kind==='setter'){w.opts=w.opts||{flip:false,movement:true,lineUp:true};w.data=setterCallDistribution(contacts,withOptions(w.params,contacts),{calls:w.params.sc?.calls||[]});body.append(setterCallView(doc,w.data,{...w.opts,mode:w.params.sc?.mode||'both'},describeCall,(list,label)=>pick({label},label,list),callPath));}
    else if(w.params.kind==='chart'){w.data=chartData({contacts,matches:chosen(),teamName:teamName(w.params.team),profile:profile()},{...w.params.chart,team:w.params.team});
     const errs=w.data.series.flatMap(x=>x.values.map(v=>v.error).filter(Boolean));
     body.append(el(doc,'div',{class:'vc21403-chart'},chartSVG(doc,w.data,{...w.params.chart.options,type:w.params.chart.type},(list,label)=>pick({label},label,list))));if(errs.length)body.append(el(doc,'p',{style:'padding:4px 12px;color:#b00',role:'alert',text:'Función con error: '+errs[0]}));}
    else if(w.params.kind==='lastHits'){w.data=lastHits(contacts,w.params.team,profile());body.append(lastHitsView(doc,w.data,{colors:effColors()},(list,label)=>pick({label},label,list)));}
    else if(w.params.kind==='actionDetails'){w.data=actionDetails(chosen(),contacts,w.params);body.append(actionDetailsView(doc,w.data,(list,label)=>pick({label},label,list)));}
    else if(w.params.kind==='zone'){w.data=zoneChart(contacts,w.params,{items:w.params.zone?.items,mode:w.params.zone?.mode||(generalOptions().attackFromZone?'target':'classic'),profile:profile()});body.append(zoneView(doc,w.data,(c,label)=>pick({label},label,c.contacts)));}
    else{w.opts=w.opts||{color:generalOptions().symbols==='groups'?'groups':'grades',directions:true,symbols:true,ignoreNoEnd:true,kind:'all'};w.data=directionChart(contacts,withOptions(w.params,contacts),{...w.params.dir,kind:w.opts.kind,ignoreNoEnd:w.opts.ignoreNoEnd,profile:profile()});body.append(directionView(doc,w.data,{...w.opts,backDirection:generalOptions().backDirection!==false},(c,label)=>pick({label},label,c.contacts)));}
   }catch(e){body.append(el(doc,'p',{style:'padding:12px',text:e.message}));}
   if(w.search)body.append(w.search);
   return;
  }
  if(table.error){body.append(el(doc,'p',{style:'padding:12px',text:table.error}));return;}
  if(!table.rows.length){body.append(el(doc,'p',{style:'padding:12px',text:'Ninguna acción cumple los parámetros elegidos.'}));return;}
  const prof=profile(),showInd=!prof?.hideIndex,showEff=!prof?.hideEfficiency,setCol=w.params.sets==='detail';
  const cols=table.order.filter(o=>o!=='rotation'||w.params.rotations!=='ignore'||w.params.kind==='rotation');
  const keys=cols.map(o=>({player:'Jugador',skill:'Fundamento',rotation:'Rotación'}[o]));if(setCol)keys.push('Set');
  const head=el(doc,'tr',{},...keys.map(k=>el(doc,'th',{class:'k',text:k})),showInd?el(doc,'th',{text:'Ind',title:'Índice según los pesos de la tabla'}):null,showEff?el(doc,'th',{text:'Eff%',title:'Eficiencia según la tabla'}):null,el(doc,'th',{text:'Tot'}),
   ...['=','/','-','!','+','#'].flatMap(g=>{const both=['=','/','#'].includes(g);return [el(doc,'th',{text:g}),el(doc,'th',{text:'%'}),...(both?[el(doc,'th',{text:'BP',title:'En break point'}),el(doc,'th',{text:'pS',title:'En side out'})]:[])];}));
  const t=el(doc,'table',{class:'vc21400-t'},el(doc,'thead',{},head));const tb=el(doc,'tbody');let prev=null;
  for(const r of table.rows){
   const first=r[table.order[0]];const tr=el(doc,'tr',{class:prev!==null&&first!==prev?'g':null});
   cols.forEach((o,i)=>{const v=o==='player'?r.playerLabel:o==='skill'?r.skillLabel:r.rotation?'P'+r.rotation:'';tr.append(el(doc,'td',{class:i===0?'k':'k2',text:i===0&&first===prev?'':v}));});
   if(setCol)tr.append(el(doc,'td',{class:'k2',text:r.set}));
   prev=first;
   const cell=(text,list,cls,label)=>el(doc,'td',{class:cls||(text===''||text==='.'?'z':null),text:text===''?'.':text,'data-vc21400-cell':label||'',onclick:()=>openRallies(w,r,list,label)});
   if(showInd)tr.append(cell(fmt(r.ind),r.contacts,'ind','Ind'));
   if(showEff)tr.append(cell(r.eff===null?'':Math.round(r.eff)+'%',r.contacts,'pct','Eff'));
   tr.append(cell(String(r.tot),r.contacts,null,'Tot'));
   for(const g of ['=','/','-','!','+','#']){const both=['=','/','#'].includes(g);const of=r.contacts.filter(c=>c.evaluation===g);
    tr.append(cell(of.length?String(of.length):'',of,null,g),cell(of.length?pct(r.pct[g]):'',of,'pct',g+'%'));
    if(both)tr.append(cell(r.bp[g]?String(r.bp[g]):'',of.filter(c=>c.phase==='BP'),null,g+' BP'),cell(r.ps[g]?String(r.ps[g]):'',of.filter(c=>c.phase==='SO'),null,g+' pS'));}
   tb.append(tr);
  }
  t.append(tb);body.append(t);
  if(w.search)body.append(w.search);
 }
 function openMenu(w,anchor){
  closeMenus();const r=anchor.getBoundingClientRect();
  const m=el(doc,'div',{class:'vc21400-menu',role:'menu',style:`left:${Math.round(r.left)}px;top:${Math.round(r.bottom+2)}px`});
  const item=(label,fn,kbd)=>el(doc,'button',{type:'button',role:'menuitem',onclick:()=>{m.remove();fn();}},label,kbd?el(doc,'kbd',{text:kbd}):null);
  m.append(item('Modificar',()=>openParams(w.params.kind,w.params,w.item)),item('Imprimir',()=>printWindow(w),'Ctrl+P'),
   ...(w.params.kind==='search'&&w.params.mode!=='keys'?[item(w.params.mode==='free'?'Cambiar a búsqueda avanzada':'Cambiar a búsqueda libre',()=>{if(w.params.mode==='free')openParams('search',{...defaultParams('search'),clip:w.params.clip});else openResult(freeParams());}),item('Añadir al montaje',()=>searchToMontage(w))]:[]),
   item('Guardar',()=>openSave(w.params,w.item,it=>{w.item=it;paintResult(w);},false)),item('Guardar como',()=>openSave(w.params,w.item,it=>{w.item=it;paintResult(w);},true)),
   ...(['zone','directions','consecutive','setter','chart'].includes(w.params.kind)?[item('Guardar imagen en el archivo…',()=>saveImage(w))]:['lastHits','actionDetails'].includes(w.params.kind)?[]:[item('Exportar…',()=>exportWindow(w))]),
   ...(stepRotation(w.params,1)?[item('Rotación −',()=>rotate(w,-1),'RePág'),item('Rotación +',()=>rotate(w,1),'AvPág'),item('Rotación − (todos los análisis)',()=>rotateAll(-1),'Ctrl+RePág'),item('Rotación + (todos los análisis)',()=>rotateAll(1),'Ctrl+AvPág')]:[]),
   w.params.kind==='chart'?item('Opciones del gráfico…',()=>chartOptionsDialog(part4(),w,w.data,(type,options)=>{w.params={...w.params,chart:{...w.params.chart,type,options}};paintResult(w);})):
   item('Ajustes',()=>w.params.kind==='general'?openGeneralSettings(w):w.params.kind==='directions'?openDirSettings(w):w.params.kind==='setter'?setterSettingsDialog(part4(),w,()=>paintResult(w)):openTables()),
   ...(w.params.kind==='directions'?[item('Cambiar tipo de ataque: '+kindLabel(w.opts?.kind),()=>cycleKind(w),'Alt+Retroceso')]:[]));
  doc.body.append(m);setTimeout(()=>doc.addEventListener('click',()=>m.remove(),{once:true}),0);
 }
 const kindLabel=k=>k==='all'||!k?'todos':HIT_KINDS.find(x=>x[0]===k)?.[1];
 function cycleKind(w){const order=['all','H','P','T'];w.opts.kind=order[(order.indexOf(w.opts.kind||'all')+1)%4];paintResult(w);}
 function rotate(w,d){const q=stepRotation(w.params,d);if(q){w.params=q;paintResult(w);}}
 function rotateAll(d){for(const w of st.windows)rotate(w,d);}
 function openGeneralSettings(w){
  const d=dialog('Ajustes','vc21400-gsettings');const o=w.opts;const hist=!!w.data?.historical;
  const ck=(k,l,on=true)=>{const i=el(doc,'input',{type:'checkbox',checked:o[k]?true:null,disabled:on?null:true});i.addEventListener('change',()=>{o[k]=i.checked;});return el(doc,'label',{style:'display:flex;padding:3px 0'},i,' '+l);};
  d.append(el(doc,'div',{class:'box',style:'margin:12px;min-width:280px;background:#b8403f;color:#fff'},ck('rounding','Redondear valores'),ck('average','Mostrar la media',hist),ck('sd','Mostrar la desviación típica',hist),ck('min','Mostrar el mínimo',hist),ck('max','Mostrar el máximo',hist),ck('empty','Mostrar columnas vacías')),
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go',onclick:()=>{d.close();paintResult(w);}},'Ok')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 function openDirSettings(w){
  const d=dialog('Ajustes del Directions Chart','vc21400-dsettings');const o=w.opts;
  const ck=(k,l)=>{const i=el(doc,'input',{type:'checkbox',checked:o[k]?true:null});i.addEventListener('change',()=>{o[k]=i.checked;});return el(doc,'label',{style:'display:flex;padding:3px 0'},i,' '+l);};
  const color=el(doc,'select',{'aria-label':'Color'},...[['grades','Un color por valoración'],['groups','Por grupos (positivo, continúa, negativo)'],['black','Negro']].map(([v,l])=>el(doc,'option',{value:v,selected:o.color===v?true:null},l)));
  const kind=el(doc,'select',{'aria-label':'Tipo de ataque'},el(doc,'option',{value:'all'},'Todos'),...HIT_KINDS.map(([k,l])=>el(doc,'option',{value:k,selected:o.kind===k?true:null},k+' · '+l)));
  const min=el(doc,'input',{type:'number',min:'0',max:'100',value:String(o.coneMin||0),'aria-label':'Ocultar conos por debajo de %'});
  d.append(el(doc,'div',{class:'box',style:'margin:12px;min-width:340px'},
   el(doc,'div',{class:'row'},el(doc,'button',{type:'button',onclick:()=>{o.rotate=((o.rotate||0)+90)%360;paintResult(w);}},'Girar pista 90°'),el(doc,'button',{type:'button',onclick:()=>{o.invert=!o.invert;paintResult(w);}},'Invertir pista')),
   el(doc,'label',{style:'display:flex;padding:3px 0'},'Color ',color),ck('directions','Mostrar direcciones'),ck('symbols','Mostrar el símbolo'),ck('ignoreNoEnd','Ignorar direcciones sin zona final'),ck('cones','Mostrar conos'),el(doc,'label',{style:'display:flex;padding:3px 0'},'Ocultar conos con menos del ',min,' %'),el(doc,'label',{style:'display:flex;padding:3px 0'},'Ataques ',kind)),
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21400-dsettings-ok':'1',onclick:()=>{o.color=color.value;o.kind=kind.value;o.coneMin=Number(min.value)||0;d.close();paintResult(w);}},'Ok')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 // «Guardar imagen» (pp. 119, 122): SVG file of the chart, ready for a print composition.
 function saveImage(w){
  const body=w.node.querySelector('.body');if(!body)return;const r=body.getBoundingClientRect();
  const clone=body.cloneNode(true);clone.querySelector('[data-vc21400-search]')?.remove();
  const html=new win.XMLSerializer().serializeToString(clone);const width=Math.ceil(r.width)||900,height=Math.ceil(body.scrollHeight)||600;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${(CSS+VIEW_CSS).replace(/</g,'')}</style>${html}</div></foreignObject></svg>`;
  const a=el(doc,'a',{href:win.URL.createObjectURL(new win.Blob([svg],{type:'image/svg+xml'})),download:KINDS[w.params.kind].title.replace(/\s+/g,'_')+'.svg'});doc.body.append(a);a.click();a.remove();
 }
 const windowLabel=p=>{const t=p.team==='all'?'Los dos equipos':teamName(p.team);
  if(p.kind==='chart')return [t,CHART_DETAIL_LABEL[p.chart?.detail]||'Equipo',p.chart?.selections?.length+' selecciones'].join(' | ');
  if(p.kind==='lastHits'||p.kind==='searchRotations')return t+(p.set?' | Set '+p.set:'');
  if(p.kind==='searchStats')return [t,p.set?'Set '+p.set:'',p.rotation?'P'+p.rotation:''].filter(Boolean).join(' | ');
  if(p.kind==='search')return p.mode==='free'?'Búsqueda libre: '+(partsCode(p.parts||{})||'todos los códigos'):p.mode==='keys'?(p.label||'Selección'):analysisLabel(p,teamName(p.team))+(p.ask?' | ? jugador':'');if(p.kind==='actionDetails')return [t,p.rotation?'P'+p.rotation:'Todas las rotaciones',p.set?'Set '+p.set:'Todos los sets'].join(' | ');
  if(p.kind==='consecutive')return [t,(p.skillList||['AR']).map(x=>x==='AT'?'Ataque en transición':'Ataque tras recepción').join(', '),p.rotations==='detail'?'Detalle rotación':p.rotations==='list'?'Rot. '+p.rotationList.join(','):''].filter(Boolean).join(' | ');
  if(p.kind==='setter')return [t,{sum:'Suma de llamadas',detail:'Detalle de llamadas',both:'Suma y detalle'}[p.sc?.mode||'both'],p.rotations==='detail'?'Detalle rotación':''].filter(Boolean).join(' | ');
  return analysisLabel(p,teamName(p.team));};
 // ── Printings (DV4 §9.7): the report window, then the print centre with the chosen report and sets.
 async function openPrintCenter(kind,m,sets){
  if(typeof win.scoutOpenMatchReport!=='function'){win.alert?.('El centro de impresión no está disponible. Recarga Volley Coach.');return false;}
  await win.scoutOpenMatchReport(m.id);const d=doc.getElementById('vc21170-match-report');if(!d)return false;
  const k=d.querySelector('[data-report-kind]');if(k){k.value=kind;k.dispatchEvent(new win.Event('change',{bubbles:true}));}
  if(sets?.length){const r=d.querySelector('input[name="vc21170-scope"][value="sets"]');if(r){r.checked=true;r.dispatchEvent(new win.Event('change',{bubbles:true}));}
   d.querySelectorAll('input[data-report-set]').forEach(i=>{i.disabled=false;i.checked=sets.includes(Number(i.dataset.reportSet));i.dispatchEvent(new win.Event('change',{bubbles:true}));});}
  return true;
 }
 const printable=a=>a&&KINDS[a.kind]&&a.kind!=='worksheet'&&a.params;
 function renderBody(it){const a=it.savedId?saved().list().find(x=>x.id===it.savedId):{params:it.params};if(!printable(a)&&!it.params)return null;
  const w={params:a.params,item:a.id?a:null,node:el(doc,'article',{class:'vc21400-win'})};try{paintResult(w);}catch{return null;}
  const b=w.node.querySelector('.body');b?.querySelector('[data-vc21400-search]')?.remove();return b;}
 const pickSavedPrintable=done=>{const all=saved().list().filter(printable);chooseFrom('Añadir análisis guardado',all.map(a=>[a.id,KINDS[a.kind].title+' · '+a.name]),id=>done(all.find(a=>a.id===id)));};
 function printSequence(seq){
  const box=el(doc,'section',{class:'vc21400-win'});const list=saved().list();
  for(const it of seq.items){const a=list.find(x=>x.id===it.id);if(!printable(a))continue;const b=renderBody({savedId:a.id});if(!b)continue;
   box.append(el(doc,'section',{style:'page-break-after:always;break-after:page'},el(doc,'h3',{style:'font:700 14px system-ui;margin:8px 0',text:KINDS[a.kind].title+' - '+a.name}),b));}
  if(!box.childNodes.length){win.alert?.('La secuencia no tiene análisis guardados que imprimir.');return;}
  root.append(box);printNode(box);setTimeout(()=>box.remove(),1600);
 }
 function openSequence(){const w={params:{kind:'printSequence'},item:null};
  w.ws=sequenceWindow({doc,win,el,dialog,store:createSequenceStore(win.localStorage,teamId()),saved:()=>saved().list(),kindTitle:k=>KINDS[k]?.title||k,pickSaved:pickSavedPrintable,printSequence,close:()=>{st.windows=st.windows.filter(x=>x!==w);render();}});
  w.node=w.ws.node;st.windows.unshift(w);if(st.windows.length>6)st.windows.pop();render();w.node.scrollIntoView?.({block:'start'});return w;}
 function printSavedComposition(c){const w=openPrintComposition();w.ws.load(c);const page=w.node.querySelector('[data-vc21405-page]');setTimeout(()=>{if(page)printNode(page);},60);return w;}
 function openPrintComposition(){const w={params:{kind:'printComposition'},item:null};
  w.ws=compositionWindow({doc,win,el,dialog,store:createPrintCompositionStore(win.localStorage,teamId()),renderBody,pickSaved:pickSavedPrintable,print:node=>printNode(node),textDialog:(t,done)=>textDialog(part4(),t,done),
   newAnalysis:done=>chooseFrom('Tipo de análisis',['player','skill','rotation','general','zone','directions','points','combination','consecutive','setter'].map(k=>[k,KINDS[k].title]),k=>openParams(k,undefined,null,done)),
   close:()=>{st.windows=st.windows.filter(x=>x!==w);render();}});
  w.node=w.ws.node;st.windows.unshift(w);if(st.windows.length>6)st.windows.pop();render();w.node.scrollIntoView?.({block:'start'});return w;}
 // ── Rallies (DV4 §9.6): searches, montage and timeline.
 const freeParams=()=>({kind:'search',mode:'free',parts:{t:'*'},filters:{},clip:defaultClip()});
 function openKeysSearch(rows,label){openResult({kind:'search',mode:'keys',label,keys:rows.map(r=>r.matchId+'|'+r.key),filters:{},clip:defaultClip()});}
 function playRows(rows){const byMatch=new Map();for(const r of rows){if(!byMatch.has(r.matchId))byMatch.set(r.matchId,[]);byMatch.get(r.matchId).push(r.key);}
  const [mid,keys]=[...byMatch][0]||[];if(!mid){win.alert?.('No hay códigos para ver.');return;}
  if(typeof win.VC_VIDEO_ANALYTICS_1612?.openKeys==='function')win.VC_VIDEO_ANALYTICS_1612.openKeys(mid,keys);else win.alert?.('El vídeo no está disponible para estas acciones.');}
 const montages=()=>createMontageStore(win.localStorage,teamId());
 function chooseFrom(title,items,done){const d=dialog(title,'vc21404-choose');const list=el(doc,'select',{size:String(Math.min(12,Math.max(4,items.length))),'aria-label':title,style:'min-width:320px'},...items.map(([v,l])=>el(doc,'option',{value:v},l)));
  d.append(el(doc,'div',{class:'box',style:'margin:12px'},items.length?list:el(doc,'p',{text:'No hay elementos.'})),el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21404-choose-ok':'1',onclick:()=>{if(list.value){d.close();done(list.value);}}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}
 function searchToMontage(w){const q=w.params;const items=montages().list().map(m=>[m.id,m.name]);
  const add=id=>{const st2=montages();const m=st2.get(id);if(!m)return;m.analyses.push(q.mode==='free'?newAnalysis('free',{name:partsCode(q.parts||{})||'Todos los códigos',code:partsCode(q.parts||{}),clip:q.clip}):q.mode==='keys'?newAnalysis('free',{name:q.label||'Selección',code:''}):newAnalysis('advanced',{name:w.item?.name||'Búsqueda avanzada',params:q,ask:q.ask,clip:q.clip}));st2.save(m);openMontage(id);};
  if(!items.length){const n=win.prompt?.('Aún no hay montajes. Nombre del nuevo montaje');if(n){const r=montages().create(n);if(r.item)add(r.item.id);}return;}chooseFrom('Añadir al montaje',items,add);}
 let montageWin=null;
 function openMontage(id){
  if(montageWin&&st.windows.includes(montageWin)){if(id)montageWin.ws.open(id);render();montageWin.node.scrollIntoView?.({block:'start'});return montageWin;}
  const w={params:{kind:'montage'},item:null};
  w.ws=montageWindow({doc,win,el,dialog,store:montages(),contacts:()=>collectContacts(chosen()),saved:()=>saved().list(),close:()=>{st.windows=st.windows.filter(x=>x!==w);montageWin=null;render();},
   advanced:(done,initial)=>openParams('search',initial||{...defaultParams('search'),mode:'advanced'},null,done),
   pickSaved:done=>{const all=saved().list().filter(a=>['player','skill','rotation','search'].includes(a.kind)&&a.params?.mode!=='free');chooseFrom('Añadir análisis guardado',all.map(a=>[a.id,KINDS[a.kind].title+' · '+a.name]),id=>done(all.find(a=>a.id===id)));},
   askPlayer:(a,done)=>{const side=a.params?.team==='opponent'?'opponent':'ours';const m=new Map();for(const c of collectContacts(chosen()))if(c.team===side&&c.number!==null&&!m.has(c.number))m.set(c.number,c.name);chooseFrom('¿Jugador? · '+a.name,[...m].sort((x,y)=>x[0]-y[0]).map(([n,nm])=>[String(n),n+' '+nm]),v=>done(Number(v)));},
   play:items=>playRows(items),exportVideo:(m,items)=>exportMontage(m,items),share:m=>{const a=el(doc,'a',{download:('Montaje_'+m.name).replace(/[^\wáéíóúñ-]+/gi,'_')+'.json',href:'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({format:'vc-montage',version:1,montage:m}))});doc.body.append(a);a.click();a.remove();},
   importMontage:done=>{const i=el(doc,'input',{type:'file',accept:'.json,application/json'});i.addEventListener('change',async()=>{try{const v=JSON.parse(await i.files[0].text());const src=v?.format==='vc-montage'?v.montage:null;if(!src||!Array.isArray(src.analyses))throw Error();const s2=montages();const r=s2.create(src.name);if(r.item){r.item.analyses=src.analyses.slice(0,40);r.item.timeline=src.timeline||{};s2.save(r.item);}done();}catch{win.alert?.('El archivo no es un montaje válido.');}});i.click();}});
  w.node=w.ws.node;st.windows.unshift(w);if(st.windows.length>6)st.windows.pop();montageWin=w;if(id)w.ws.open(id);render();w.node.scrollIntoView?.({block:'start'});return w;
 }
 // Export (pp. 146–148): the timeline becomes a synthesis of the match whose video is loaded and synchronised,
 // then the video exporter opens (formats, synthesis archive).
 // Video exporter (p. 148): formats, annotations, WebM/MP4, in a window of this workspace.
 function openExporter(match,planId){
  const mon=win.VC_VIDEO_MONTAGE_19317,eng=win.VC_DATA_ENGINE_1938,iv=win.VC_INTEGRATED_VIDEO_19314;
  if(!mon?.render||!mon?.mount){win.alert?.('El exportador de vídeo no está disponible. Recarga Volley Coach.');return null;}
  let projection=null;try{const model=eng?.normalize?.(match);projection=model?{model,base:eng.filter(model,{team:'ours'})}:null;}catch{projection=null;}
  if(!projection){win.alert?.('No se ha podido preparar el partido para exportar.');return null;}
  st.windows.filter(w=>w.params.kind==='exportVideo').forEach(w=>w.close?.());
  const w={params:{kind:'exportVideo'},item:null};
  const close=()=>{try{mon.unmount?.(win);iv?.park?.(win);}catch{}st.windows=st.windows.filter(x=>x!==w);render();};w.close=close;
  const body=el(doc,'div',{class:'body vc21400-export'});body.innerHTML=mon.render().html;
  body.addEventListener('click',e=>{const b=e.target.closest?.('[data-vc19317-act]');if(b&&body.contains(b)){e.preventDefault();if(b.dataset.vc19317Act==='video'){close();win.v11Navigate?.('video');return;}mon.click?.(win,b);}});
  const onInput=e=>{const t=e.target;if(t?.dataset?.vc19317Input!==undefined)mon.change?.(win,t);};body.addEventListener('input',onInput);body.addEventListener('change',onInput);
  w.node=el(doc,'article',{class:'vc21400-win','data-vc21400-result':'exportVideo'},el(doc,'header',{},el(doc,'span',{text:'Exportar vídeo - '+(match.opponent||'Partido')}),el(doc,'button',{type:'button',class:'x','aria-label':'Cerrar',onclick:close},'×')),body);
  st.windows.unshift(w);if(st.windows.length>6)st.windows.pop();render();
  try{iv?.attach?.(win,w.node,match);if(planId){const ms=mon.getState?.(win);if(ms){ms.id=planId;ms.segmentIndex=0;}}mon.mount(win,body.querySelector('.vc19317-shell'),{match,team:'ours'},projection);}catch(e){console.warn('Exportar vídeo',e);}
  w.node.scrollIntoView?.({block:'start'});return w;
 }
 async function exportMontage(m,items){
  const api=win.VC_VIDEO_REVIEW_API,diag=win.v780Diagnostics?.()||{},mon=win.VC_VIDEO_MONTAGE_19317,b=bridge();
  const match=(b?.getMatches?.()||[]).find(x=>String(x.id)===String(diag.match));
  if(!match||!api?.loaded?.()||!api?.syncContext?.()||!(diag.duration>0)||!match.video?.sourceKey){win.alert?.('Para exportar, abre en Video Studio el partido con su vídeo cargado y sincronizado.');return false;}
  const byKey=new Map();for(const row of api.timeline?.()||[])if(row?.type==='action')byKey.set(row.key,row);
  const rangeOf=k=>{const row=byKey.get(k);if(!row)return null;try{const r=api.rangeForRow(row);return r&&Number.isFinite(r.start)&&Number.isFinite(r.end)?{start:r.start,end:Math.min(r.end,diag.duration)}:null;}catch{return null;}};
  const {segments,skipped}=timelineSegments(items,match.id,rangeOf,match.video.sourceKey);
  if(!segments.length){win.alert?.('Ningún código del montaje tiene vídeo en este partido.');return false;}
  const now=new Date().toISOString();const plan=mon?.validateMontage?.({id:'vc21440-'+Date.now().toString(36),name:m.name,createdAt:now,updatedAt:now,segments});
  if(!plan?.segments?.length){win.alert?.('No se ha podido preparar el montaje.');return false;}
  const old=match.videoMontages,hadUpd=Object.hasOwn(match,'updatedAt'),prev=match.updatedAt;
  try{match.videoMontages=[...(Array.isArray(old)?old:[]),plan];match.updatedAt=now;const r=b.save?.();if(r===false)throw Error();if(r?.then)await r;}
  catch{if(old===undefined)delete match.videoMontages;else match.videoMontages=old;if(hadUpd)match.updatedAt=prev;else delete match.updatedAt;win.alert?.('No se ha podido guardar la síntesis.');return false;}
  win.alert?.(`Síntesis «${m.name}» creada con ${plan.segments.length} clips${skipped?` (${skipped} códigos sin vídeo en este partido)`:''}. Ahora se abre el exportador de vídeo.`);
  openExporter(match,plan.id);return true;
 }
 const part4=()=>({doc,win,el,dialog,teamName,openResult,openSave});
 const effColors=()=>generalOptions().symbols==='groups'?'group':'each';
 // DV4 p. 23 Analysis options applied when an analysis is calculated (they are not stored in it).
 const ROLE_RANK=[/^(5|s|col|pal|set)/i,/^(3|o|opu|opp)/i,/^(2|r|rec|sch|out|ala)/i,/^(4|c|cen|mid)/i,/^(1|l|líb|lib)/i];
 const roleRank=r=>{const v=String(r??'').trim();if(!v)return 9;const i=ROLE_RANK.findIndex(x=>x.test(v));return i<0?8:i;};
 function rosterOf(team){
  const out=new Map();const ms=chosen();
  for(const m of ms){const imp=m.dvImport;const side=team==='ours'?imp?.ownSide:(imp?.ownSide==='home'?'away':'home');
   for(const pl of imp?.players||[])if(pl.side===side&&Number.isFinite(Number(pl.number))&&!out.has(Number(pl.number)))out.set(Number(pl.number),{role:pl.role,name:[pl.surname,pl.name].filter(Boolean).join(' ')});}
  if(team==='ours')try{for(const pl of bridge()?.getPlayers?.()||[]){const n=Number(pl.number??pl.dorsal);if(Number.isFinite(n)&&!out.has(n))out.set(n,{role:pl.role??pl.posicion??pl.position,name:pl.name||pl.nombre||''});}}catch{}
  return out;
 }
 function playerOrder(team,contacts){
  const order=generalOptions().listOrder;if(order!=='role'&&order!=='name')return null;
  const ros=rosterOf(team),nums=new Map();for(const c of contacts||[])if(c.team===team&&c.number!==null&&!nums.has(c.number))nums.set(c.number,c.name||'');
  for(const [n,x] of ros)if(!nums.has(n))nums.set(n,x.name);
  const name=n=>String(ros.get(n)?.name||nums.get(n)||'');
  return [...nums.keys()].sort((a,b)=>order==='role'?roleRank(ros.get(a)?.role)-roleRank(ros.get(b)?.role)||a-b:name(a).localeCompare(name(b),'es')||a-b).map(String);
 }
 const withOptions=(params,contacts)=>{const o=generalOptions();return {...params,attackFromZone:!!o.attackFromZone,byCount:!!o.combinationsByCount,playerOrder:playerOrder(params.team||'ours',contacts)};};
 // Setter calls of the team (DV4 p. 18 handbook): description and the middle blocker's path, e.g. 6>3>2.
 const callRow=c=>{let rows=[];try{rows=win.VC_SCOUT_SPEED_2021?.readCalls?.(chosen()[0],'ours')?.rows||[];}catch{}const r=rows.find(x=>String(x.code||'').toUpperCase()===c);if(r)return r;const d=DEFAULT_CALLS[c];return d?{code:c,label:d[0],path:d[1]}:null;};
 const describeCall=c=>callRow(c)?.label||'';
 const callPath=c=>String(callRow(c)?.path||'').split('>').filter(Boolean);
 // ── Screen Composition (p. 137).
 const compositions=()=>createCompositionStore(win.localStorage,teamId());
 const layout=()=>st.windows.slice().reverse().map(w=>w.ws?{kind:'worksheet',sheet:w.ws.id?.()||null,size:sizeOf(w)}:{kind:w.params.kind,params:w.params,item:w.item?.id||null,opts:w.opts||null,size:sizeOf(w)}).filter(x=>x.kind!=='worksheet'||x.sheet);
 const sizeOf=w=>w.node.classList.contains('min')?'min':w.node.classList.contains('max')?'max':'';
 function saveComposition(existing){
  const d=dialog('Composición de pantalla','vc21403-compose');const name=el(doc,'input',{type:'text',value:existing?.name||'','aria-label':'Nombre de la composición de análisis',placeholder:'Nombre'});const err=el(doc,'div',{class:'err',role:'alert'});
  const n=layout().length;
  d.append(el(doc,'div',{class:'box',style:'margin:12px;min-width:320px'},el(doc,'p',{style:'margin:0 0 6px',text:n?`Se guardan los ${n} análisis abiertos, en este orden y tamaño.`:'Abre antes los análisis que quieras guardar juntos.'}),name),err,
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21403-compose-ok':'1',onclick:()=>{const r=compositions().save(name.value,layout(),existing?.id);if(r.error){err.textContent=r.error;return;}d.close();render();}},'Guardar'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();name.focus?.();
 }
 function openComposition(c){
  st.windows=[];const items=saved().list(),ws=sheets().list();
  for(const x of c.windows){let w;
   if(x.kind==='worksheet'){const s=ws.find(y=>y.id===x.sheet);if(!s)continue;w=openWorksheet(s);}
   else{w=openResult(x.params,items.find(a=>a.id===x.item)||null);if(x.opts){w.opts=x.opts;paintResult(w);}}
   if(x.size)w.node.classList.add(x.size);}
  render();
 }
 function compositionMenu(c,e){
  closeMenus();const m=el(doc,'div',{class:'vc21400-menu',role:'menu',style:`left:${Math.round(e.clientX)}px;top:${Math.round(e.clientY)}px`});
  const item=(label,fn)=>el(doc,'button',{type:'button',role:'menuitem',onclick:()=>{m.remove();fn();}},label);
  m.append(item('Abrir',()=>openComposition(c)),item('Actualizar con la pantalla actual',()=>{compositions().save(c.name,layout(),c.id);render();}),
   item('Renombrar',()=>{const n=win.prompt?.('Nombre',c.name);if(n){compositions().rename(c.id,n);render();}}),item('Borrar',()=>{if(win.confirm?.('¿Borrar «'+c.name+'»?')){compositions().remove(c.id);render();}}));
  doc.body.append(m);setTimeout(()=>doc.addEventListener('click',()=>m.remove(),{once:true}),0);
 }
 const describeCombo=team=>{let rows=[];try{const m=chosen()[0];rows=win.VC_SCOUT_SPEED_2021?.readCatalog?.(m,team)?.rows||[];}catch{}const map=new Map(rows.map(r=>[String(r.code||r.id||'').toUpperCase(),r.description||r.name||r.label||'']));return c=>map.get(c)||'';};
 // p. 20 «Analysis – Logo»: the logo of the General options is printed on the analyses.
 function printLogo(node){let logo='';try{logo=JSON.parse(win.localStorage.getItem('vc21320.general-options')||'{}')?.report?.logo||'';}catch{}
  if(!/^data:image\/(png|jpeg|webp);base64,/.test(logo))return ()=>{};const img=el(doc,'img',{src:logo,alt:'Logo','data-vc21460-logo':'1',style:'float:right;max-height:56px;max-width:150px;margin:4px'});node.prepend(img);return ()=>img.remove();}
 function printNode(node){doc.body.classList.add('vc21400-print');node.classList.add('vc21400-print-me');const unlogo=printLogo(node);const end=()=>{unlogo();doc.body.classList.remove('vc21400-print');node.classList.remove('vc21400-print-me');};win.addEventListener('afterprint',end,{once:true});try{win.print();}finally{setTimeout(end,1500);}}
 function printWindow(w){doc.body.classList.add('vc21400-print');w.node.classList.add('vc21400-print-me');const unlogo=printLogo(w.node.querySelector('.body')||w.node);const end=()=>{unlogo();doc.body.classList.remove('vc21400-print');w.node.classList.remove('vc21400-print-me');};win.addEventListener('afterprint',end,{once:true});try{win.print();}finally{setTimeout(end,1500);}}
 function exportWindow(w){
  const title=KINDS[w.params.kind].title+' - '+(w.item?.name||'Sin título');const html=tableToXLS(title+' · '+analysisLabel(w.params,teamName(w.params.team)),w.table);
  const blob=new win.Blob(['\ufeff'+html],{type:'application/vnd.ms-excel'});const a=el(doc,'a',{href:win.URL.createObjectURL(blob),download:title.replace(/[^\wáéíóúñ -]+/gi,'_')+'.xls'});doc.body.append(a);a.click();a.remove();setTimeout(()=>win.URL.revokeObjectURL(a.href),4000);
 }
 // Click to rally (DV4 p. 116): actions of the cell, with video when the match has it.
 // p. 140: double click or Enter on a code modifies it; the change is saved in the scout. It uses the
 // Scouting code editor, which only edits the scouting that is open (a finished one is reopened in Scouting).
 function editCode(row){
  const b=bridge(),c=row?.contact,ed=win.VC_SCOUTING_EDITOR_19315;if(!b||!c)return false;
  if(typeof ed?.openNative!=='function'){win.alert?.('El editor de códigos no está disponible. Recarga Volley Coach.');return false;}
  const match=(b.getMatches?.()||[]).find(m=>String(m.id)===String(row.matchId));
  if(!match||String(b.getActiveId?.()??'')!==String(row.matchId)){win.alert?.('Para modificar este código, abre el partido en Scouting (My Season → abrir scouting). Un partido finalizado hay que reabrirlo allí.');return false;}
  const si=(match.sets||[]).findIndex(s=>Number(s.number)===Number(c.set)),ri=(match.sets?.[si]?.rallies||[]).findIndex(r=>r.id===c.rally.id),ai=(c.rally.actions||[]).indexOf(c.action);
  const r=ed.openNative(win,match,si,ri,Math.max(0,ai));
  if(!r?.ok){win.alert?.(r?.error||'No se ha podido abrir el código.');return false;}
  const modal=doc.getElementById('vc19315-modal');
  if(modal&&typeof win.MutationObserver==='function'){const o=new win.MutationObserver(()=>{if(modal.hidden){o.disconnect();refreshWindows();}});o.observe(modal,{attributes:true,attributeFilter:['hidden']});}
  return true;
 }
 // p. 162 «Close all analysis».
 function closeAll(){for(const w of [...st.windows])w.close?.();st.windows=[];render();}
 function openRallies(w,row,list,label){
  if(generalOptions().clickToRally===false)return null; // p. 23 «Click to Rally» off
  const box=el(doc,'section',{class:'vc21400-search','data-vc21400-search':'1'});
  const head=el(doc,'div',{class:'lab'},el(doc,'span',{style:'flex:1',text:`Búsqueda - ${[row.playerLabel,row.skillLabel,row.rotation?'P'+row.rotation:''].filter(Boolean).join(' · ')} · ${label}`}),el(doc,'small',{text:list.length+' acciones'}),el(doc,'button',{type:'button',class:'h','aria-label':'Cerrar búsqueda',onclick:()=>{w.search=null;box.remove();}},'×'));
  const t=el(doc,'table');
  for(const c of list.slice(0,500)){const s=c.rally.scoreBefore||{};
   t.append(el(doc,'tr',{},el(doc,'td',{class:'code',text:(c.team===w.params.team?'*':'a')+String(c.number??'').padStart(2,'0')+(c.action.dvInputCode?String(c.action.dvInputCode).slice(3):c.skill+c.type+c.evaluation+(c.combo||'')+c.start+c.end)}),
    el(doc,'td',{text:'Set '+c.set}),el(doc,'td',{class:'sc',text:`${s.us??0}:${s.opponent??0}`}),el(doc,'td',{text:'P'+(c.rotation??'?')}),el(doc,'td',{text:c.phase==='BP'?'break':c.phase==='SO'?'side out':''}),el(doc,'td',{text:String(c.match.opponent||'')})));}
  const play=el(doc,'button',{type:'button','data-vc21400-video':'1',onclick:()=>{const byMatch=new Map();for(const c of list){const k=String(c.matchId);if(!byMatch.has(k))byMatch.set(k,[]);byMatch.get(k).push(`a:${c.set}:${c.rally.id}:${c.action.id}`);}const [mid,keys]=[...byMatch][0]||[];if(mid&&typeof win.VC_VIDEO_ANALYTICS_1612?.openKeys==='function')win.VC_VIDEO_ANALYTICS_1612.openKeys(mid,keys);else win.alert?.('El vídeo no está disponible para estas acciones.');}},'▶ Ver en vídeo');
  box.append(head,el(doc,'div',{style:'max-height:260px;overflow:auto;background:#fff'},t),el(doc,'footer',{},el(doc,'span',{text:list.length>500?'Se muestran 500 de '+list.length+'.':''}),play));
  w.search=box;w.node.querySelector('[data-vc21400-search]')?.remove();w.node.querySelector('.body')?.append(box);box.scrollIntoView?.({block:'nearest'});
 }
 // Shortcut keys for saved analyses (DV4 p. 113), only on the analysis screen and outside fields.
 doc.addEventListener('keydown',e=>{
  if(!root?.isConnected||root.hidden||!doc.getElementById('scout-analysis')?.classList.contains('active'))return;
  if(doc.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')||e.target?.isContentEditable)return;
  if(e.altKey&&!e.ctrlKey&&(e.key==='t'||e.key==='T')){e.preventDefault();closeAll();return;}
  const top=st.windows[0];
  if(top&&(e.key==='PageUp'||e.key==='PageDown')&&stepRotation(top.params,1)){e.preventDefault();if(e.ctrlKey)rotateAll(e.key==='PageUp'?-1:1);else rotate(top,e.key==='PageUp'?-1:1);return;}
  if(top&&e.altKey&&e.key==='Backspace'&&top.params.kind==='directions'){e.preventDefault();cycleKind(top);return;}
  if(e.ctrlKey&&e.key==='Delete'){st.frozen=!st.frozen;return;}
  const a=saved().byShortcut(keyName(e));if(a){e.preventDefault();runSaved(a);}
 });
 // Mount when the analysis view is shown.
 const tryMount=()=>{if(doc.getElementById('scout-analysis'))mount();};
 const nav=win.v11Navigate;
 if(typeof nav==='function'&&!nav.__vc21400){const wrapped=function(...a){const r=nav.apply(this,a);if(a[0]==='analysis')setTimeout(tryMount,0);return r;};wrapped.__vc21400=true;win.v11Navigate=wrapped;}
 win.addEventListener?.('vc:matchstatechange',()=>{if(!root?.isConnected)return;
  if(generalOptions().currentRotation&&!st.frozen){const m=bridge()?.getActive?.();if(m)for(const w of st.windows)if(stepRotation(w.params,1)){const r=Number(w.params.team==='ours'?m.rotationNo:m.opponentRotationNo);if(r>=1&&r<=6)w.params={...w.params,rotationList:[r]};}}
  refreshWindows();});
 tryMount();
 const view=doc.getElementById('scout-analysis');let wasActive=false;
 if(view&&win.MutationObserver)new win.MutationObserver(()=>{const on=view.classList.contains('active');if(on&&!wasActive)mount();wasActive=on;}).observe(view,{attributes:true,attributeFilter:['class']});
 const api={MENU,openWorksheet,mount,render,openParams,openResult,openExporter,editCode,closeAll,openSave,openOrganise,runSaved,removedLegacy:()=>removed,windows:()=>st.windows.map(w=>({kind:w.params.kind,rows:w.table?.rows?.length||0,name:w.item?.name||null})),setMatches:ids=>{st.matchIds=ids===null?null:ids.map(String);refreshWindows();render();}};
 win.VC_DV_ANALYSIS_21400=Object.freeze(api);return api;
}
