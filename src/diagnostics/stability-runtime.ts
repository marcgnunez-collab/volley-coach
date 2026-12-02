/** Vite-owned stability diagnostic, with the old window API as an adapter only.
 * The business calculation lives in stability-core.ts; the controller only mounts UI.
 */
import {summarizeStability,type StabilityInput,type StabilitySummary} from './stability-core';

type StabilityHost=Window&{
 estadoLocal?:unknown;
 guardarEstadoLocalSinCloud?:unknown;
 VC_V962_CLOUD_EFFICIENT?:{sync?:unknown};
 VC_SCOUT_VIDEO_BRIDGE?:{getMatches?:unknown};
 VC_MODULE_LOAD_ERRORS?:unknown[];
 VC_PERFORMANCE_CORE?:{diagnostics?:()=>{
  ui?:{domNodes?:number};longTasks?:{count?:number};
  navigation?:{loadMs?:number;workspaceVisibleMs?:number};
 }};
 VC_STABILITY_1661?:StabilityApi;
};
export interface StabilityReport extends StabilitySummary {
 readonly online:boolean;
 readonly performance:{
  readonly domNodes:number|null;
  readonly longTasks:number|null;
  readonly loadMs:number|null;
  readonly workspaceVisibleMs:number|null;
 };
}
export interface StabilityApi {
 readonly version:'16.6.1';
 readonly summarize:typeof summarizeStability;
 readonly inspect:(win:Window)=>StabilityReport;
 readonly mount:(win:Window)=>void;
}

export function inspectStability(win:Window):StabilityReport {
 const host=win as StabilityHost, doc=win.document;
 const ids=new Set<string>();let duplicates=0;
 for(const node of Array.from(doc.querySelectorAll('[id]'))){
  const id=node.id;
  if(ids.has(id))duplicates++;else ids.add(id);
 }
 const metrics=host.VC_PERFORMANCE_CORE?.diagnostics?.()||null;
 const input:StabilityInput={
  storageReady:typeof host.estadoLocal==='function'&&typeof host.guardarEstadoLocalSinCloud==='function',
  classicSyncAvailable:typeof host.VC_V962_CLOUD_EFFICIENT?.sync==='function',
  scoutingReady:typeof host.VC_SCOUT_VIDEO_BRIDGE?.getMatches==='function',
  videoPlayers:doc.querySelectorAll('#v780-player-video').length,
  videoFrames:doc.querySelectorAll('#v780-video-frame').length,
  duplicates,missingModules:(host.VC_MODULE_LOAD_ERRORS||[]).length,
  activeViews:doc.querySelectorAll('.view.active').length
 };
 return {...summarizeStability(input),online:win.navigator?.onLine!==false,performance:{
  domNodes:metrics?.ui?.domNodes??null,
  longTasks:metrics?.longTasks?.count??null,
  loadMs:metrics?.navigation?.loadMs??null,
  workspaceVisibleMs:metrics?.navigation?.workspaceVisibleMs??null
 }};
}

export function mountStability(win:Window):void {
 const doc=win.document;
 function setup():boolean {
  const panel=doc.getElementById('vc60-diagnostics');
  if(!panel||doc.getElementById('vc1661-check'))return false;
  const actions=panel.querySelector('.vc60-actions');
  if(!actions)return false;
  const button=doc.createElement('button');button.id='vc1661-check';
  button.type='button';button.textContent='Comprobar estabilidad';
  button.setAttribute('aria-controls','vc1661-results');
  const results=doc.createElement('section');results.id='vc1661-results';results.hidden=true;
  results.setAttribute('aria-live','polite');
  const style=doc.createElement('style');style.id='vc1661-style';
  style.textContent=`#vc60-diagnostics #vc1661-results[hidden]{display:none!important}
#vc60-diagnostics #vc1661-results{margin:12px 0;border:1px solid #d7e5ed;border-radius:10px;padding:12px;background:#f9fbfd;color:#244763}
#vc60-diagnostics .vc1661-list{display:grid;gap:6px;margin:8px 0}
#vc60-diagnostics .vc1661-item{display:grid;grid-template-columns:20px 1fr;gap:3px 7px;padding:7px;border:1px solid #e1ebf0;background:#fff;border-radius:8px;font-size:11px}
#vc60-diagnostics .vc1661-item small{grid-column:2;color:#627d91;line-height:1.45}
#vc60-diagnostics .vc1661-item[data-level="warn"]{border-color:#e5cfb2}
#vc60-diagnostics .vc1661-item[data-level="info"]{border-color:#c7ddec}
#vc60-diagnostics #vc1661-results h4{color:#16496a;margin:0;font-size:14px}
#vc60-diagnostics #vc1661-results p{font-size:11px;line-height:1.5;color:#5c788c;margin:8px 0 0}`;
  doc.head.append(style);actions.prepend(button);
  const stats=panel.querySelector('#vc60-stat-grid');
  if(stats)stats.after(results);else panel.append(results);
  button.addEventListener('click',()=>{
   try{
    const report=inspectStability(win);
    const head=doc.createElement('h4');
    head.textContent=`Comprobación de estabilidad · ${report.warnings} avisos prioritarios`;
    const list=doc.createElement('div');list.className='vc1661-list';
    for(const c of report.checks){
     const item=doc.createElement('div');item.className='vc1661-item';item.dataset.level=c.level;
     const icon=doc.createElement('span');icon.textContent=c.ok?'✓':c.level==='warn'?'!':'·';
     const strong=doc.createElement('strong');strong.textContent=c.label;
     const note=doc.createElement('small');note.textContent=c.detail;
     item.append(icon,strong,note);list.append(item);
    }
    const foot=doc.createElement('p');
    foot.textContent='Diagnóstico local de solo lectura: no verifica la sincronización efectiva entre PC y móvil, ni modifica datos.';
    results.replaceChildren(head,list,foot);results.hidden=false;
   }catch(e){results.hidden=false;results.textContent='La comprobación no está disponible: '+String(e instanceof Error?e.message:e);}
  });
  return true;
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
}

const api:Object=Object.freeze({version:'16.6.1',summarize:summarizeStability,inspect:inspectStability,mount:mountStability});
/** Idempotent adapter for existing callers; Vite's output owns this API. */
export function installStabilityDiagnostics(win:Window):StabilityApi {
 const host=win as StabilityHost;
 if(host.VC_STABILITY_1661)return host.VC_STABILITY_1661;
 host.VC_STABILITY_1661=api as StabilityApi;
 mountStability(win);
 return host.VC_STABILITY_1661;
}
