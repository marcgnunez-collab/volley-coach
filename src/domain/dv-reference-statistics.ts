/** V21.3.1 · Auditable reference profile, not a claim of certified DV4 parity.
 * Data Volley Media handbook, release 4.2024.01, p.13, efficiency dialog.
 * The dialog and accompanying prose disagree for freeball; we use the visible
 * dialog as a named reference. Actual DV4 season tables can be different.
 */
import {tenthPercent} from './statistical-rates';

import {CONTACT_GRADES,tallySkillContacts,type GradeCounts} from './contact-statistics';
export const DV_GRADES=CONTACT_GRADES;
export type DVGrade=typeof DV_GRADES[number];
export type DVSkill='S'|'R'|'E'|'A'|'B'|'D'|'F'|'C';
export interface DVRule{readonly positive:string;readonly negative:string;}
export const DV_REFERENCE_PROFILE=Object.freeze({
 S:Object.freeze({positive:'#+!/',negative:''}),
 R:Object.freeze({positive:'#+',negative:''}),
 E:Object.freeze({positive:'#+',negative:'/='}),
 A:Object.freeze({positive:'#',negative:'/='}),
 B:Object.freeze({positive:'#+',negative:'/='}),
 D:Object.freeze({positive:'#+/',negative:''}),
 F:Object.freeze({positive:'#+',negative:'/='})
});
export function validDVRule(rule:DVRule):boolean{
 if(!rule||typeof rule.positive!=='string'||typeof rule.negative!=='string')return false;
 const codes=[...rule.positive,...rule.negative];
 return codes.length>0&&codes.every(c=>(DV_GRADES as readonly string[]).includes(c))&&new Set(codes).size===codes.length;
}
/** Shared signed counts for reference and custom formula tables. */
export function evaluateDVRuleCounts(counts:Readonly<GradeCounts>,rule:DVRule){
 if(!validDVRule(rule))throw new Error('Invalid DV reference rule');
 const sum=(symbols:string)=>[...symbols].reduce((n,c)=>n+counts[c as DVGrade],0);
 const positive=sum(rule.positive),negative=sum(rule.negative);
 return {positive,negative,numerator:positive-negative};
}
export interface DVReferenceSummary{
 readonly skill:DVSkill;readonly recorded:number;readonly rated:number;readonly missing:number;
 readonly counts:Readonly<Record<DVGrade,number>>;
 readonly rule:DVRule|null;readonly numerator:number|null;readonly positive:number|null;readonly negative:number|null;
 readonly referencePct:number|null;readonly perfectPct:number|null;
}
/** Only the requested skill, strictly recognized grades and a known team scope
 * selected by the caller. Missing evaluations are disclosed, not guessed.
 * Custom rules are validated; unsupported control contacts have no DV index. */
export function summarizeDVReference(rows:readonly {readonly skill:unknown;readonly evaluation:unknown}[]|null|undefined,skill:DVSkill,custom?:DVRule):DVReferenceSummary{
 const {counts,recorded,rated}=tallySkillContacts(rows,skill);
 if(skill==='C'&&custom)throw new Error('Control contacts have no DV reference rule');
 const defaultRule=skill==='C'?null:DV_REFERENCE_PROFILE[skill];
 const rule=custom??defaultRule;
 const signed=rule?evaluateDVRuleCounts(counts,rule):null;
 const positive=signed?.positive??null,negative=signed?.negative??null,numerator=signed?.numerator??null;
 return Object.freeze({skill,recorded,rated,missing:recorded-rated,counts:Object.freeze(counts),
  rule:rule?Object.freeze({...rule}):null,numerator,positive,negative,
  referencePct:numerator===null?null:tenthPercent(numerator,rated),perfectPct:tenthPercent(counts['#'],rated)});
}
