/** DV4 Professional 4.03.13, 2.3.4.2/2.3.4.4. Device profile values,
 * independent of match data. Reference defaults reproduce the visible tables,
 * not a certified export from DV4. */
import {CONTACT_GRADES,tallySkillContacts,type ContactGrade,type GradeCounts} from './contact-statistics';
import {DV_REFERENCE_PROFILE,validDVRule,type DVRule} from './dv-reference-statistics';
export const FORMULA_SKILLS=['S','R','A','B','D','E','F'] as const;
export type FormulaSkill=typeof FORMULA_SKILLS[number];
export type IndexFormat='integer'|'decimal'|'percent';
export interface FormulaRule{efficiency:DVRule;weights:Record<ContactGrade,number>;factor:number;}
export interface FormulaProfile{schema:1;hideEfficiency:boolean;hideIndex:boolean;format:IndexFormat;rules:Record<FormulaSkill,FormulaRule>;}
const defaultWeights:Record<FormulaSkill,readonly number[]>={S:[10,7,0,4,8,0],R:[10,7,0,-1,-3,-3],A:[10,5,0,5,0,0],B:[10,0,0,0,0,0],D:[10,0,0,0,0,0],E:[10,7,0,0,0,0],F:[10,0,0,0,0,0]};
export function defaultFormulaProfile():FormulaProfile{
 const rules={} as FormulaProfile['rules'];for(const s of FORMULA_SKILLS)rules[s]={efficiency:{...DV_REFERENCE_PROFILE[s]},weights:Object.fromEntries(CONTACT_GRADES.map((g,i)=>[g,defaultWeights[s][i]])) as GradeCounts,factor:1};
 return {schema:1,hideEfficiency:false,hideIndex:false,format:'integer',rules};
}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
export function readFormulaProfile(value:unknown):FormulaProfile|null{
 if(!obj(value)||value.schema!==1||typeof value.hideEfficiency!=='boolean'||typeof value.hideIndex!=='boolean'||!['integer','decimal','percent'].includes(String(value.format))||!obj(value.rules)||Object.keys(value.rules).length!==FORMULA_SKILLS.length)return null;
 const result=defaultFormulaProfile();result.hideEfficiency=value.hideEfficiency;result.hideIndex=value.hideIndex;result.format=value.format as IndexFormat;
 for(const s of FORMULA_SKILLS){const r=value.rules[s];if(!obj(r)||!obj(r.efficiency)||!validDVRule(r.efficiency as unknown as DVRule)||!obj(r.weights)||Object.keys(r.weights).length!==6||typeof r.factor!=='number'||!Number.isFinite(r.factor)||r.factor<=0||r.factor>10000)return null;
  const weights={} as GradeCounts;for(const g of CONTACT_GRADES){const n=r.weights[g];if(typeof n!=='number'||!Number.isFinite(n)||n< -5||n>10)return null;weights[g]=n;}
  result.rules[s]={efficiency:{positive:r.efficiency.positive as string,negative:r.efficiency.negative as string},weights,factor:r.factor};
 }return result;
}
export function evaluateFormulaProfile(rows:readonly {skill?:unknown;evaluation?:unknown}[],skill:FormulaSkill,profile:FormulaProfile){
 const r=profile.rules[skill],t=tallySkillContacts(rows,skill),sum=(symbols:string)=>[...symbols].reduce((n,g)=>n+t.counts[g as ContactGrade],0);
 const positiveCount=sum(r.efficiency.positive),negativeCount=sum(r.efficiency.negative),numerator=positiveCount-negativeCount,weighted=CONTACT_GRADES.reduce((n,g)=>n+t.counts[g]*r.weights[g],0);
 // Do not impute unknown grades; disclose exclusions. All percentages are based on rated contacts.
 return {...t,missing:t.recorded-t.rated,positiveCount,negativeCount,numerator,weighted,efficiencyPct:t.rated?100*numerator/t.rated:null,index:t.rated?weighted/t.rated*r.factor:null};
}
export function formatFormulaIndex(value:number|null,format:IndexFormat):string{
 return value===null?'—':format==='integer'?String(Math.round(value)):value.toFixed(1)+(format==='percent'?'%':'');
}
