import {wholePercent as pct,summarizeAttack,isPerfect,isDirectError,isBlockedAttack,emptyPhaseTotals,recordPhase} from './statistical-rates';
import {asList,asRecord,type Team} from './model';

export interface AttackSummary{
 readonly attempts:number;readonly kills:number;readonly errors:number;
 readonly blocked:number;readonly efficiencyPct:number|null;
}
/** Mirrors the legacy formula (kills - direct errors - blocked) / attempts. */
export function attackEfficiency(actions:unknown):Readonly<AttackSummary>{
 const attacks=asList(actions).map(asRecord).filter((action):action is Record<string,unknown>=>!!action&&action.skill==='A');
 const kills=attacks.filter(a=>isPerfect(a.evaluation)).length;
 const errors=attacks.filter(a=>isDirectError(a.evaluation)).length;
 const blocked=attacks.filter(a=>isBlockedAttack(a.evaluation)).length;
 return summarizeAttack(attacks.length,kills,errors,blocked);
}

export interface PhaseRate{readonly attempts:number;readonly won:number;readonly percent:number|null;readonly unknown:number;}
export interface PhaseSummary{readonly sideOut:PhaseRate;readonly breakPoint:PhaseRate;}
export function sideOutBreakPoint(rallies:unknown,team:Team='ours'):Readonly<PhaseSummary>{
 const totals=emptyPhaseTotals();
 for(const item of asList(rallies)){
  const rally=asRecord(item);if(!rally)continue;
  recordPhase(totals,rally.servingBefore,rally.winner,team);
 }
 const rate=({attempts,won,unknown}:typeof totals.sideOut):Readonly<PhaseRate>=>
  Object.freeze({attempts,won,percent:pct(won,attempts),unknown});
 return Object.freeze({sideOut:rate(totals.sideOut),breakPoint:rate(totals.breakPoint)});
}
