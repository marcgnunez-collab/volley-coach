/** Read-only Analysis by Skill / General Statistics projection.
 * All formula calculations use the shared domain profile; no match writes.
 */
import {CONTACT_GRADES,type GradeCounts} from '../../../domain/contact-statistics';
import {FORMULA_SKILLS,evaluateFormulaProfile,type FormulaProfile,type FormulaSkill} from '../../../domain/dv-formula-profile';
import type {Team,Rotation} from '../../../domain/model';
import type {NormalizedAnalysis} from '../analysis-normalizer';
export interface SkillStatisticsFilter {team:Team;set:number|null;rotation:Rotation|null;skill:FormulaSkill|null;}
export interface SkillStatisticsRow extends ReturnType<typeof evaluateFormulaProfile>{skill:FormulaSkill;gradePercentages:Record<keyof GradeCounts,number|null>;positivePct:number|null;negativePct:number|null;}
export const SKILL_LABELS:Record<FormulaSkill,string>={S:'Saque',R:'Recepción',A:'Ataque',B:'Bloqueo',D:'Defensa',E:'Colocación',F:'Free ball'};
export function calculateSkillStatistics(data:NormalizedAnalysis,filter:SkillStatisticsFilter,profile:FormulaProfile){
 if(!['ours','opponent'].includes(filter.team)||filter.set!==null&&(!Number.isInteger(filter.set)||filter.set<1)||filter.rotation!==null&&(!Number.isInteger(filter.rotation)||filter.rotation<1||filter.rotation>6)||filter.skill!==null&&!FORMULA_SKILLS.includes(filter.skill))throw Error('Filtro de fundamentos inválido');
 const rotation=(r:NormalizedAnalysis['rallies'][number])=>filter.team==='ours'?r.ownRotation:r.rivalRotation;
 const base=data.rallies.filter(r=>r.closed&&(filter.set===null||r.set===filter.set));
 const rallies=base.filter(r=>filter.rotation===null||rotation(r)===filter.rotation);
 const contacts=rallies.flatMap(r=>r.contacts);
 const teamContacts=contacts.filter(c=>c.team===filter.team);
 const skills=filter.skill===null?FORMULA_SKILLS:[filter.skill];
 const rows:SkillStatisticsRow[]=skills.map(skill=>{
  const result=evaluateFormulaProfile(teamContacts,skill,profile);
  const pct=(n:number)=>result.rated?100*n/result.rated:null;
  return {...result,skill,gradePercentages:Object.fromEntries(CONTACT_GRADES.map(g=>[g,pct(result.counts[g])])) as SkillStatisticsRow['gradePercentages'],positivePct:pct(result.positiveCount),negativePct:pct(result.negativeCount)};
 });
 return {rows,rallies:rallies.length,unknownRotationRallies:base.filter(r=>rotation(r)===null).length,unknownTeamContacts:contacts.filter(c=>c.team===null).length,otherSkillContacts:teamContacts.filter(c=>!FORMULA_SKILLS.some(s=>s===c.skill)).length,recorded:rows.reduce((n,r)=>n+r.recorded,0),rated:rows.reduce((n,r)=>n+r.rated,0),missing:rows.reduce((n,r)=>n+r.missing,0)};
}
