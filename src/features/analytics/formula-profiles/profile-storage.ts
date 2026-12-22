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
// V21.27.4 · DV4 2.3.4 (pp. 15–16): the tables belong to the team, so one
// saved season profile can be marked as the one every shared analysis uses.
export function activeFormulaKey(team:string):string|null{
 if(typeof team!=='string'||!team.trim()||team.length>160)return null;
 return 'vc.dv.formulas.active.1:'+JSON.stringify([team]);
}
export function readActiveFormulaSeason(storage:Pick<Storage,'getItem'>,team:string):string|null{
 const key=activeFormulaKey(team);if(!key)return null;
 try{const raw=storage.getItem(key);return typeof raw==='string'&&raw.trim()&&raw.length<=100?raw.trim():null;}catch{return null;}
}
/** Marks a saved profile as active, or clears the choice with null. A profile that is not saved cannot be activated. */
export function setActiveFormulaSeason(storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>,team:string,season:string|null):boolean{
 const key=activeFormulaKey(team);if(!key)return false;
 try{
  if(season===null){storage.removeItem(key);return storage.getItem(key)===null;}
  const s=season.trim();if(loadFormulaProfile(storage,{team,season:s}).status!=='saved')return false;
  storage.setItem(key,s);return storage.getItem(key)===s;
 }catch{return false;}
}
/** Profile used by the shared analyses of a team: the active saved profile, otherwise the handbook defaults. */
export function resolveTeamFormulaProfile(storage:Pick<Storage,'getItem'>|null|undefined,team:unknown):{profile:FormulaProfile;season:string|null}{
 if(!storage||typeof team!=='string')return {profile:defaultFormulaProfile(),season:null};
 const season=readActiveFormulaSeason(storage,team);if(!season)return {profile:defaultFormulaProfile(),season:null};
 const r=loadFormulaProfile(storage,{team,season});return r.status==='saved'?{profile:r.profile,season}:{profile:defaultFormulaProfile(),season:null};
}
/** Exposes the current team's active profile to the read-only analysis bridge, which never reads storage itself. */
export function installTeamFormulaProvider(win:Window&{VC_TEAM_FORMULAS_21274?:{current:()=>FormulaProfile};VC_SCOUT_VIDEO_BRIDGE?:{getTeamId?:()=>unknown}}):void{
 if(win.VC_TEAM_FORMULAS_21274)return;
 win.VC_TEAM_FORMULAS_21274=Object.freeze({current:()=>{let storage:Storage|null=null;try{storage=win.localStorage;}catch{storage=null;}return resolveTeamFormulaProfile(storage,win.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()).profile;}});
}
