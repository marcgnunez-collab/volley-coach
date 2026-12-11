import {defaultFormulaProfile,readFormulaProfile,type FormulaProfile} from '../../../domain/dv-formula-profile';
export interface FormulaScope{team:string;season:string;}
export function formulaKey(scope:FormulaScope):string|null{
 const {team,season}=scope;if(!team.trim()||!season.trim()||team.length>160||season.length>100)return null;
 return 'vc.dv.formulas.1:'+JSON.stringify([team,season.trim()]);
}
export function loadFormulaProfile(storage:Pick<Storage,'getItem'>,scope:FormulaScope):{profile:FormulaProfile;status:'saved'|'default'|'invalid'|'unavailable'}{
 const key=formulaKey(scope);if(!key)return {profile:defaultFormulaProfile(),status:'unavailable'};
 try{const raw=storage.getItem(key);if(raw===null)return {profile:defaultFormulaProfile(),status:'default'};const p=readFormulaProfile(JSON.parse(raw));return p?{profile:p,status:'saved'}:{profile:defaultFormulaProfile(),status:'invalid'};}
 catch{return {profile:defaultFormulaProfile(),status:'unavailable'};}
}
export function saveFormulaProfile(storage:Pick<Storage,'setItem'>,scope:FormulaScope,value:unknown):boolean{
 const key=formulaKey(scope),p=readFormulaProfile(value);if(!key||!p)return false;
 try{storage.setItem(key,JSON.stringify(p));return true;}catch{return false;}
}
