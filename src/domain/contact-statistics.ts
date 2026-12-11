/** Canonical contact counts. Denominator policies are explicit to preserve
 * historical consumers until equivalence with DV4 is independently verified. */
export const CONTACT_GRADES=['#','+','!','-','/','='] as const;
export type ContactGrade=typeof CONTACT_GRADES[number];
export type GradeCounts=Record<ContactGrade,number>;
export type CountPolicy='strict'|'truthy'|'coercible'|'recorded';
export interface ContactTally {recorded:number;rated:number;counts:GradeCounts;}
export function emptyContactTally():ContactTally{
 return {recorded:0,rated:0,counts:{'#':0,'+':0,'!':0,'-':0,'/':0,'=':0}};
}
export function recordContactGrade(tally:ContactTally,grade:unknown,policy:CountPolicy='strict'):void{
 tally.recorded++;
 const recognized=typeof grade==='string'&&(CONTACT_GRADES as readonly string[]).includes(grade);
 const accepted=policy==='recorded'||(policy==='truthy'?!!grade:policy==='coercible'?(CONTACT_GRADES as readonly string[]).includes(String(grade)):recognized);
 if(accepted)tally.rated++;
 // A coercible value is accepted by historical consumers but is not a
 // recognized symbol; never classify it as a success or error.
 if(recognized)tally.counts[grade as ContactGrade]++;
}
export function tallySkillContacts(rows:readonly {readonly skill?:unknown;readonly evaluation?:unknown}[]|null|undefined,skill:unknown,policy:CountPolicy='strict'):ContactTally{
 const tally=emptyContactTally();
 for(const row of rows||[])if(row&&row.skill===skill)recordContactGrade(tally,row.evaluation,policy);
 return tally;
}
export function mergeContactTallies(a:ContactTally,b:ContactTally):ContactTally{
 const result=emptyContactTally();result.recorded=a.recorded+b.recorded;result.rated=a.rated+b.rated;
 for(const g of CONTACT_GRADES)result.counts[g]=a.counts[g]+b.counts[g];return result;
}
export function attackCounts(tally:ContactTally){
 return {attempts:tally.rated,kills:tally.counts['#'],errors:tally.counts['='],blocked:tally.counts['/']};
}
export function receptionCounts(tally:ContactTally){
 return {attempts:tally.rated,perfect:tally.counts['#'],positive:tally.counts['#']+tally.counts['+']};
}
