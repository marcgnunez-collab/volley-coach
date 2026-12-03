/** Shared statistical arithmetic. Callers choose their own valid denominator,
 * and retain their existing integer / tenth rounding. No implicit imputation. */
export function wholePercent(n:number,d:number):number|null{return d?Math.round(n/d*100):null;}
export function tenthPercent(n:number,d:number):number|null{return d?Math.round(1000*n/d)/10:null;}
export function attackRate(kills:number,errors:number,blocked:number,attempts:number,precision:'whole'|'tenth'='whole'):number|null{
 return (precision==='tenth'?tenthPercent:wholePercent)(kills-errors-blocked,attempts);
}

/** Canonical grade predicates. Historical typed live/boxscore accept grades
 * through String(value), but classify successes by strict equality. Keep that
 * acceptance policy separate from the predicates to preserve old imports. */
const EVALUATIONS = new Set(['#','+','!','-','/','=']);
export function isRatedContact(value:unknown):boolean{return EVALUATIONS.has(String(value));}
export function isPerfect(value:unknown):boolean{return value==='#';}
export function isPositiveReception(value:unknown):boolean{return isPerfect(value)||value==='+';}
export function isDirectError(value:unknown):boolean{return value==='=';}
export function isBlockedAttack(value:unknown):boolean{return value==='/';}

export function summarizeReception(attempts:number,perfect:number,positive:number){
 return Object.freeze({attempts,perfect,positive,positivePct:wholePercent(positive,attempts),perfectPct:wholePercent(perfect,attempts)});
}
export function summarizeAttack(attempts:number,kills:number,errors:number,blocked:number){
 return Object.freeze({attempts,kills,errors,blocked,efficiencyPct:attackRate(kills,errors,blocked,attempts)});
}

export interface PhaseCounts {attempts:number;won:number;unknown:number;}
export interface PhaseTotals {sideOut:PhaseCounts;breakPoint:PhaseCounts;unknownServe:number;closed:number;}
export function emptyPhaseTotals():PhaseTotals{
 return {sideOut:{attempts:0,won:0,unknown:0},breakPoint:{attempts:0,won:0,unknown:0},unknownServe:0,closed:0};
}
/** Caller selects eligible rallies. Confirmed excludes unknown winners from
 * denominators; normalized preserves historic Data Engine coverage (closed
 * rallies with known serve even if winner is absent). Never infer a winner. */
export function recordPhase(totals:PhaseTotals,serving:unknown,winner:unknown,target:'ours'|'opponent',policy:'confirmed'|'normalized'='confirmed'):void{
 totals.closed++;
 const knownServe=policy==='confirmed'?(serving==='ours'||serving==='opponent'):!!serving;
 if(!knownServe){totals.unknownServe++;return;}
 const row=serving===target?totals.breakPoint:totals.sideOut;
 if(winner!=='ours'&&winner!=='opponent'){
  row.unknown++;
  if(policy==='confirmed')return;
 }
 row.attempts++;
 if(winner===target)row.won++;
}
