import {actionDetails} from './action-details';
import {lastHits} from './last-hits';
import {defaultFormulaProfile,readFormulaProfile,evaluateFormulaProfile,formatFormulaIndex,type FormulaSkill} from '../../domain/dv-formula-profile';
import {summarizeDVReference,type DVSkill,type DVRule,type DVReferenceSummary} from '../../domain/dv-reference-statistics';
/* V20.5.25 · Read-only bridge for Data Engine filtering, evaluation and coverage.
 * Instrumentation contains numbers only; it never keeps native scouting data.
 */
import {filterAnalysis,evaluateAnalysisContacts,calculateWorksheetMetrics,calculateAnalysisPoints,
 inspectAnalysisCoverage,reconcileAnalysisPoints,projectRotationMatchup,type AnalysisEngineFilters,
 type FilteredAnalysis,type EvaluationSummary,type PointsSummary,
 type CoverageSummary,type PointsReconciliation} from './analysis-operations';
import {createAnalysisRotationSelector,createScoreContextMatcher,type NormalizedAnalysis,type NormalizedContact,type NormalizedRally,type AnalysisRotationBasis} from './analysis-normalizer';

type Operation='filter'|'evaluate'|'points'|'coverage'|'reconcile';
export interface AnalysisOperationDiagnostics{
 readonly readOnly:true;readonly operations:number;readonly filters:number;
 readonly evaluations:number;readonly points:number;readonly coverage:number;
 readonly reconciliations:number;readonly failures:number;readonly slowOperations:number;
 readonly lastMs:number;readonly averageMs:number;readonly maxMs:number;
 readonly budgetMs:16;
}
export interface AnalysisOperationsBridge{
 readonly VERSION:'20.5.25';readonly readOnly:true;
 readonly filter:(data:NormalizedAnalysis,filters?:AnalysisEngineFilters)=>FilteredAnalysis;
 readonly evaluate:(contacts:readonly NormalizedContact[]|null|undefined,skill?:string)=>EvaluationSummary;
 readonly worksheetMetrics:typeof calculateWorksheetMetrics;
 readonly points:(rallies:readonly NormalizedRally[]|null|undefined,teamId:unknown)=>PointsSummary|null;
 readonly matchupRows:typeof projectRotationMatchup;
 readonly rotationSelector:typeof createAnalysisRotationSelector;
 readonly scoreContextMatcher:typeof createScoreContextMatcher;
 readonly coverage:(data:NormalizedAnalysis)=>CoverageSummary;
 readonly reconcile:(data:Pick<NormalizedAnalysis,'rallies'>,previous:unknown,teamId:unknown)=>PointsReconciliation|null;
 readonly reference:(contacts:readonly NormalizedContact[],skill:DVSkill,rule?:DVRule)=>DVReferenceSummary;
 readonly lastHits:typeof lastHits;
 readonly actionDetails:typeof actionDetails;
 readonly referenceIndex:(contacts:readonly NormalizedContact[],skill:FormulaSkill)=>string;
 readonly referenceFlags:()=>{readonly hideIndex:boolean;readonly hideEfficiency:boolean};
 readonly diagnostics:()=>Readonly<AnalysisOperationDiagnostics>;
}
export type AnalysisOperationsWindow=Window&{
 VC_ANALYSIS_OPERATIONS_20525?:Readonly<AnalysisOperationsBridge>;
 VC_TEAM_FORMULAS_21274?:{current?:()=>unknown};
};
const bridges=new WeakMap<Window,Readonly<AnalysisOperationsBridge>>();

export function installAnalysisOperationsBridge(win:AnalysisOperationsWindow):Readonly<AnalysisOperationsBridge>{
 const existing=bridges.get(win);if(existing)return existing;
 let operations=0,filters=0,evaluations=0,points=0,coverage=0,reconciliations=0;
 let failures=0,slowOperations=0,lastMs=0,averageMs=0,maxMs=0;
 const clock=()=>{
  try{const n=win.performance?.now?.();return Number.isFinite(n)?n!:Date.now();}
  catch(_){return Date.now();}
 };
 const measure=<T>(kind:Operation,operation:()=>T):T=>{
  const start=clock();
  try{return operation();}
  catch(error){failures++;throw error;}
  finally{
   const elapsed=clock()-start;
   lastMs=Number.isFinite(elapsed)&&elapsed>=0?Math.round(elapsed*100)/100:0;
   operations++;averageMs+=(lastMs-averageMs)/operations;
   maxMs=Math.max(maxMs,lastMs);if(lastMs>16)slowOperations++;
   if(kind==='filter')filters++;
   else if(kind==='evaluate')evaluations++;
   else if(kind==='points')points++;
   else if(kind==='coverage')coverage++;
   else reconciliations++;
  }
 };
 // V21.27.4: the active team profile comes from the formula feature on each call,
 // so a change applies without reloading. Anything invalid uses the handbook defaults.
 const indexProfile=()=>{try{return readFormulaProfile(win.VC_TEAM_FORMULAS_21274?.current?.())??defaultFormulaProfile();}catch{return defaultFormulaProfile();}};
 const bridge:Readonly<AnalysisOperationsBridge>=Object.freeze({
  VERSION:'20.5.25',readOnly:true,
  filter:(data:NormalizedAnalysis,filters:AnalysisEngineFilters={})=>measure('filter',()=>filterAnalysis(data,filters)),
  evaluate:(contacts:readonly NormalizedContact[]|null|undefined,skill='A')=>
   measure('evaluate',()=>evaluateAnalysisContacts(contacts,skill)),
  worksheetMetrics:calculateWorksheetMetrics,
  points:(rallies:readonly NormalizedRally[]|null|undefined,teamId:unknown)=>
   measure('points',()=>calculateAnalysisPoints(rallies,teamId)),
  rotationSelector:createAnalysisRotationSelector,
  scoreContextMatcher:createScoreContextMatcher,
  matchupRows:(matches:readonly unknown[],set:number|null,basis:AnalysisRotationBasis)=>measure('points',()=>projectRotationMatchup(matches,set,basis)),
  coverage:(data:NormalizedAnalysis)=>measure('coverage',()=>inspectAnalysisCoverage(data)),
  reconcile:(data:Pick<NormalizedAnalysis,'rallies'>,previous:unknown,teamId:unknown)=>
   measure('reconcile',()=>reconcileAnalysisPoints(data,previous,teamId)),
  // Without an explicit rule, every view uses the team's active efficiency table (handbook values by default).
  reference:(contacts:readonly NormalizedContact[],skill:DVSkill,rule?:DVRule)=>summarizeDVReference(contacts,skill,rule??(skill==='C'?undefined:indexProfile().rules[skill].efficiency)),
  lastHits:(...[model,contacts,match,team,formulas]:Parameters<typeof lastHits>)=>lastHits(model,contacts,match,team,formulas??indexProfile()),
  actionDetails,
  referenceFlags:()=>{const p=indexProfile();return Object.freeze({hideIndex:p.hideIndex,hideEfficiency:p.hideEfficiency});},
  referenceIndex:(contacts:readonly NormalizedContact[],skill:FormulaSkill)=>{const p=indexProfile();return formatFormulaIndex(evaluateFormulaProfile(contacts,skill,p).index,p.format);},
  diagnostics:()=>Object.freeze({readOnly:true as const,operations,filters,evaluations,points,
   coverage,reconciliations,failures,slowOperations,lastMs,
   averageMs:Math.round(averageMs*100)/100,maxMs,budgetMs:16 as const})
 });
 bridges.set(win,bridge);win.VC_ANALYSIS_OPERATIONS_20525=bridge;
 return bridge;
}
