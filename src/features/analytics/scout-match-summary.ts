/* V20.7.53 · Read-only scouting summary, independent of the UI and storage.
 * Preserve native coverage: known serving team counts even with unknown winner;
 * opponent rotation defaults to 1 only when the stored value is falsy.
 * All rallies and actions returned are the original references, not copies.
 */
import {wholePercent,isPerfect,isPositiveReception,isDirectError} from '../../domain/statistical-rates';

export interface SummaryAction {team?:unknown;skill?:unknown;evaluation?:unknown;}
export interface SummaryRally {servingBefore?:unknown;winner?:unknown;rotationBefore?:unknown;opponentRotationBefore?:unknown;actions?:unknown;}
interface SkillCounts {total:number;positive:number;perfect:number;error:number;}
interface RotationCounts {no:number;sideTotal:number;sideWon:number;breakTotal:number;breakWon:number;total:number;won:number;}
const emptySkill=():SkillCounts=>({total:0,positive:0,perfect:0,error:0});
const emptyRotations=():RotationCounts[]=>Array.from({length:6},(_,i)=>({no:i+1,sideTotal:0,sideWon:0,breakTotal:0,breakWon:0,total:0,won:0}));
function recordRotation(rows:RotationCounts[],rotation:unknown,side:boolean,won:boolean){
 // Deliberately strict: legacy did not coerce numeric strings.
 if(typeof rotation!=='number'||!Number.isInteger(rotation)||rotation<1||rotation>6)return;
 const row=rows[rotation-1];row.total++;if(won)row.won++;
 if(side){row.sideTotal++;if(won)row.sideWon++;}
 else{row.breakTotal++;if(won)row.breakWon++;}
}
export function summarizeScoutMatch<R extends SummaryRally>(rallies:readonly R[],skillKeys:readonly string[]){
 const rotations=emptyRotations(),opponentRotations=emptyRotations();
 const skills:Record<string,SkillCounts>={};
 for(const skill of skillKeys)skills[skill]=emptySkill();
 let sideTotal=0,sideWon=0,breakTotal=0,breakWon=0;
 const actions:SummaryAction[]=[];
 for(let ri=0;ri<rallies.length;ri++){
  if(!(ri in rallies))continue;
  const r=rallies[ri],serve=r.servingBefore;
  if(serve==='ours'||serve==='opponent'){
   const side=serve==='opponent',won=r.winner==='ours';
   if(side){sideTotal++;if(won)sideWon++;}else{breakTotal++;if(won)breakWon++;}
   recordRotation(rotations,r.rotationBefore,side,won);
   recordRotation(opponentRotations,r.opponentRotationBefore||1,!side,r.winner==='opponent');
  }
  if(!Array.isArray(r.actions))continue;
  for(let ai=0;ai<r.actions.length;ai++){
   if(!(ai in r.actions))continue;
   const a:SummaryAction=r.actions[ai];actions.push(a);
   if(a.team!=='ours')continue;
   const key=String(a.skill);
   // Match the native object shape, but reject prototype collisions so the
   // bridge can fall back rather than mutate an inherited property.
   if(!Object.prototype.hasOwnProperty.call(skills,key)&&key in skills)throw Error('Invalid skill key');
   const x=skills[key]||(skills[key]=emptySkill());
   x.total++;if(isPerfect(a.evaluation))x.perfect++;
   if(isPositiveReception(a.evaluation))x.positive++;
   if(isDirectError(a.evaluation))x.error++;
  }
 }
 return {rallies,actions,sideTotal,sideWon,breakTotal,breakWon,sidePct:wholePercent(sideWon,sideTotal),breakPct:wholePercent(breakWon,breakTotal),rotations,opponentRotations,skills};
}
