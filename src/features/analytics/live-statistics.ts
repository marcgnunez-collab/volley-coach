import {emptyContactTally,recordContactGrade,mergeContactTallies,attackCounts,receptionCounts,type ContactTally} from '../../domain/contact-statistics';
import {wholePercent as pct,summarizeReception,summarizeAttack,emptyPhaseTotals,recordPhase} from '../../domain/statistical-rates';
/* V20.5.10 · Bounded and read-only live statistical projections.
 * Confirmed phase rates use closed rallies; provisional reception/attack may
 * include the current unfinished rally and are always labelled as such.
 */
import {asList,asRecord} from '../../domain/model';

const MAX_RALLIES=3000,MAX_ACTIONS=25000;
export interface LiveRate{
 readonly attempts:number;
 readonly successes:number;
 readonly percent:number|null;
}
export interface LiveReception{
 readonly attempts:number;
 readonly perfect:number;
 readonly positive:number;
 readonly positivePct:number|null;
 readonly perfectPct:number|null;
}
export interface LiveAttack{
 readonly attempts:number;
 readonly kills:number;
 readonly errors:number;
 readonly blocked:number;
 readonly efficiencyPct:number|null;
}
export interface LiveSetStatistics{
 readonly available:boolean;
 readonly set:number|null;
 readonly completeRallies:number;
 readonly examinedRallies:number;
 readonly examinedActions:number;
 readonly truncated:boolean;
 readonly sideOut:Readonly<LiveRate>;
 readonly breakPoint:Readonly<LiveRate>;
 readonly reception:Readonly<LiveReception>;
 readonly attack:Readonly<LiveAttack>;
 readonly provisional:Readonly<{
  readonly actions:number;
  readonly receptions:number;
  readonly attacks:number;
  readonly reception:Readonly<LiveReception>;
  readonly attack:Readonly<LiveAttack>;
 }>;
}

type MutableContacts={R:ContactTally;A:ContactTally};
const zeroContacts=():MutableContacts=>({R:emptyContactTally(),A:emptyContactTally()});
const addContact=(counter:MutableContacts,raw:unknown)=>{
 const action=asRecord(raw);
 if(action?.team==='ours'&&(action.skill==='R'||action.skill==='A'))recordContactGrade(counter[action.skill],action.evaluation,'coercible');
};
const reception=(v:MutableContacts):Readonly<LiveReception>=>{const x=receptionCounts(v.R);return summarizeReception(x.attempts,x.perfect,x.positive);};
const attack=(v:MutableContacts):Readonly<LiveAttack>=>{const x=attackCounts(v.A);return summarizeAttack(x.attempts,x.kills,x.errors,x.blocked);};
const rate=(attempts:number,successes:number):Readonly<LiveRate>=>Object.freeze({attempts,successes,percent:pct(successes,attempts)});

/** Works on canonical facts only; no native parser, match writer or global state. */
export function inspectLiveSetStatistics(match:unknown):Readonly<LiveSetStatistics>{
 const m=asRecord(match),setNumber=Number.isSafeInteger(m?.currentSet)&&Number(m?.currentSet)>0?Number(m?.currentSet):null;
 const set=asRecord(asList(m?.sets).find(item=>setNumber!==null&&asRecord(item)?.number===setNumber));
 const rallies=asList(set?.rallies),confirmed=zeroContacts(),pending=zeroContacts();
 const phases=emptyPhaseTotals();
 let examinedRallies=0,examinedActions=0,truncated=false;
 if(set)for(const item of rallies){
  if(examinedRallies>=MAX_RALLIES){truncated=true;break;}
  const rally=asRecord(item);examinedRallies++;
  if(!rally)continue;
  recordPhase(phases,rally.servingBefore,rally.winner,'ours');
  for(const action of asList(rally.actions)){
   if(examinedActions>=MAX_ACTIONS){truncated=true;break;}
   examinedActions++;addContact(confirmed,action);
  }
  if(truncated)break;
 }
 // A rally in progress is never used to infer Side-Out or Break Point.
 const liveActions=asList(asRecord(m?.liveRally)?.actions);
 for(const action of liveActions.slice(0,MAX_ACTIONS))addContact(pending,action);
 if(liveActions.length>MAX_ACTIONS)truncated=true;
 const preview:MutableContacts={R:mergeContactTallies(confirmed.R,pending.R),A:mergeContactTallies(confirmed.A,pending.A)};
 return Object.freeze({
  available:!!set,set:set?setNumber:null,completeRallies:rallies.length,examinedRallies,examinedActions,truncated,
  sideOut:rate(phases.sideOut.attempts,phases.sideOut.won),breakPoint:rate(phases.breakPoint.attempts,phases.breakPoint.won),
  reception:reception(confirmed),attack:attack(confirmed),
  provisional:Object.freeze({actions:liveActions.length,receptions:pending.R.rated,attacks:pending.A.rated,
   reception:reception(preview),attack:attack(preview)})
 });
}
