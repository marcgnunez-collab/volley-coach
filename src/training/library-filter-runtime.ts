/** V20.7.44 · Read-only, backwards-compatible training library filter bridge. */
import {filterTrainingLibrary,type TrainingLibraryFilter,type TrainingExerciseFilterRow}
 from './library-filter';
import {findSimilarExercises,auditSimilarExercises} from './library-similarity';
export interface TrainingFilterBridge {
 readonly VERSION:'20.7.44';readonly pureOnly:true;
 readonly filter:typeof filterTrainingLibrary;
 readonly findSimilar:typeof findSimilarExercises;
 readonly auditSimilar:typeof auditSimilarExercises;
 readonly diagnostics:()=>Readonly<{calls:number;matches:number;mismatches:number;errors:number}>;
 readonly verify:<T extends TrainingExerciseFilterRow>(native:readonly T[],candidate:readonly T[])=>boolean;
 readonly noteFailure:()=>void;
}
export type TrainingFilterWindow=Window&{
 VC_TRAINING_FILTER_20744?:Readonly<TrainingFilterBridge>;
};
const installed=new WeakMap<Window,Readonly<TrainingFilterBridge>>();
export function installTrainingFilterBridge(win:TrainingFilterWindow):Readonly<TrainingFilterBridge>{
 const old=installed.get(win);if(old)return old;
 let calls=0,matches=0,mismatches=0,errors=0;
 const api:Readonly<TrainingFilterBridge>=Object.freeze({
  VERSION:'20.7.44',pureOnly:true,
  filter:filterTrainingLibrary,findSimilar:findSimilarExercises,auditSimilar:auditSimilarExercises,
  verify:<T extends TrainingExerciseFilterRow>(native:readonly T[],candidate:readonly T[])=>{
   calls++;
   const same=candidate.length===native.length&&candidate.every((item,i)=>item===native[i]);
   if(same)matches++;else mismatches++;
   return same;
  },
  noteFailure:()=>{errors++;},
  diagnostics:()=>Object.freeze({calls,matches,mismatches,errors})
 });
 installed.set(win,api);
 if(!win.VC_TRAINING_FILTER_20744)win.VC_TRAINING_FILTER_20744=api;
 return api;
}
