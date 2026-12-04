/** V20.7.43 · Read-only bridge for gradual training catalog adoption.
 * Does not replace the synchronous legacy catalog, session recovery or writers.
 * The catalog is prepared only when Training is opened, or
 * when a typed consumer explicitly invokes loadCatalog()/loadGroup().
 * The loader reuses the already-loaded native catalog when available.
 */
import {loadTrainingCatalog,loadTrainingGroup,warmTrainingCatalog,TRAINING_GROUP_COUNTS,
 type TrainingCatalog,type TrainingGroup} from './catalog-loader';

export type TrainingCatalogBridge={
 readonly version:'20.7.43';
 readonly readOnly:true;
 readonly groupCounts:typeof TRAINING_GROUP_COUNTS;
 readonly loadCatalog:()=>Promise<TrainingCatalog>;
 readonly loadGroup:(name:TrainingGroup)=>Promise<Record<string,unknown>[]>;
 readonly ready:()=>boolean;
};
export type TrainingCatalogWindow=Window&{
 VC_TRAINING_CATALOG_20743?:Readonly<TrainingCatalogBridge>;
};
const installed=new WeakMap<Window,Readonly<TrainingCatalogBridge>>();
const TRAINING_ENTRIES='[data-v11-nav="training"], .v11-module-training';
export function installTrainingCatalogBridge(win:TrainingCatalogWindow):Readonly<TrainingCatalogBridge>{
 const prior=installed.get(win);if(prior)return prior;
 let ready=false;
 const loadCatalog=()=>loadTrainingCatalog().then(catalog=>{ready=true;return catalog;});
 const bridge:Readonly<TrainingCatalogBridge>=Object.freeze({
  version:'20.7.43',readOnly:true,groupCounts:TRAINING_GROUP_COUNTS,
  loadCatalog,
  loadGroup:async(name:TrainingGroup)=>{const group=await loadTrainingGroup(name);ready=true;return group;},
  ready:()=>ready
 });
 installed.set(win,bridge);
 if(!win.VC_TRAINING_CATALOG_20743)win.VC_TRAINING_CATALOG_20743=bridge;
 // Passive warm-up of the typed catalog: a failure never blocks the old UI.
 // Do not fetch on page load or touch the saved training plan.
 win.document.addEventListener('click',event=>{
  const target=event.target as (Element|null);
  if(!target||typeof target.closest!=='function'||!target.closest(TRAINING_ENTRIES))return;
  void warmTrainingCatalog().then(()=>{ready=true;}).catch(()=>{ /* The synchronous fallback remains authoritative. */ });
 },{capture:true});
 return bridge;
}
