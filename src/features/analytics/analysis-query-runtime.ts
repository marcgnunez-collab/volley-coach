/* V20.5.23 · Compatibility bridge with read-only query timings.
 * Does not observe or write the match, cloud, IndexedDB or scouting editor.
 */
import {queryRallies,type SearchData,type SearchFilters,type SearchResult} from './analysis-query';

export interface AnalysisQueryDiagnostics{
 readonly readOnly:true;
 readonly queries:number;
 readonly failures:number;
 readonly slowQueries:number;
 readonly lastMs:number;
 readonly averageMs:number;
 readonly maxMs:number;
 readonly budgetMs:16;
}
export interface AnalysisQueryBridge{
 readonly VERSION:'20.5.23';
 readonly readOnly:true;
 query:(data:SearchData|null|undefined,filters?:SearchFilters)=>SearchResult;
 diagnostics:()=>Readonly<AnalysisQueryDiagnostics>;
}
type AnalysisQueryWindow=Window&{
 VC_ANALYSIS_QUERY_20523?:Readonly<AnalysisQueryBridge>;
};
const bridges=new WeakMap<Window,Readonly<AnalysisQueryBridge>>();

/** Install before page initialization so the historic UI can delegate on first use. */
export function installAnalysisQueryBridge(win:AnalysisQueryWindow):Readonly<AnalysisQueryBridge>{
 const existing=bridges.get(win);if(existing)return existing;
 let queries=0,failures=0,slowQueries=0,lastMs=0,averageMs=0,maxMs=0;
 const clock=()=>{
  try{const n=win.performance?.now?.();return Number.isFinite(n)?n!:Date.now();}
  catch(_){return Date.now();}
 };
 const api:Readonly<AnalysisQueryBridge>=Object.freeze({
  VERSION:'20.5.23',readOnly:true,
  query(data:SearchData|null|undefined,filters:SearchFilters={}){
   const start=clock();
   try{return queryRallies(data,filters);}
   catch(error){failures++;throw error;}
   finally{
    const elapsed=clock()-start;
    lastMs=Number.isFinite(elapsed)&&elapsed>=0?Math.round(elapsed*100)/100:0;
    queries++;averageMs+=((lastMs-averageMs)/queries);
    maxMs=Math.max(maxMs,lastMs);if(lastMs>16)slowQueries++;
   }
  },
  diagnostics:()=>Object.freeze({readOnly:true as const,queries,failures,slowQueries,
   lastMs,averageMs:Math.round(averageMs*100)/100,maxMs,budgetMs:16 as const})
 });
 bridges.set(win,api);win.VC_ANALYSIS_QUERY_20523=api;return api;
}
