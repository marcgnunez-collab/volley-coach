/* V20.7.55 — canonical read-only projections for closed-rally queries.
 * Preserve legacy selection rules, ordering and the exact native object references.
 * No cache: editing a rally is visible on the next query. No DOM or storage. */
import type {TacticalAction,TacticalRally,TacticalMatch} from './scout-tactical-sequences';
type Action=TacticalAction;
type Rally=TacticalRally<Action>;
type Match=TacticalMatch<Action,Rally>;
type MaybeMatch=Match|null|undefined;
type Label=(action:Action)=>string;
type Key=(action:Action|null)=>string;
type Filter={team?:unknown;set?:unknown;rotation?:unknown;phase?:unknown;reception?:unknown;player?:unknown};
type ContextRow={set:number;rotation:number;phase:'K1'|'K2';receptionEval:unknown};
type BaseRow={set:number;rally:number;phase:'K1'|'K2';rotation:number;rallyData:Rally};
type AttackRow=BaseRow&{action:Action;receptionEval:unknown;setter:Action|null;setterLabel:string;target:unknown;win:boolean};
type DistributionRow=BaseRow&{receptionEval:unknown;setter:Action;setterKey:string;setterLabel:string;attack:Action|null;recipientKey:string;recipientLabel:string;target:unknown;win:boolean};
const arr=<T>(v:readonly T[]|undefined|null):readonly T[]=>Array.isArray(v)?v:[];
function* closedRallies(m:MaybeMatch,team:unknown){
 for(const set of arr(m?.sets)){
  const rallies=arr(set.rallies);
  for(let i=0;i<rallies.length;i++){
   const r=rallies[i],acts=arr(r.actions).filter(a=>a.team===team);
   const row:BaseRow={set:Number(set.number)||1,rally:i+1,phase:r.servingBefore===team?'K2':'K1',rotation:team==='ours'?Number(r.rotationBefore)||1:Number(r.opponentRotationBefore)||1,rallyData:r};
   yield {r,acts,row,firstReception:acts.find(a=>a.skill==='R')||null};
  }
 }
}
function contextMatches(x:ContextRow,f:Filter,includeSet=true){
 return (!includeSet||!f.set||x.set===f.set)&&(!f.rotation||x.rotation===f.rotation)&&(!f.phase||x.phase===f.phase)&&(!f.reception||x.receptionEval===f.reception);
}
export function scoutV640ActionRowsByRally(m:MaybeMatch,team:unknown,_ctx:unknown){
 const out:(BaseRow&{action:Action;receptionEval:unknown;actionIndex:number})[]=[];for(const {acts,row,firstReception} of closedRallies(m,team)){
  acts.forEach((action,actionIndex)=>out.push({action,set:row.set,rally:row.rally,phase:row.phase,rotation:row.rotation,receptionEval:firstReception?.evaluation||'',rallyData:row.rallyData,actionIndex}));
 }return out;
}
export function scoutV640DistributionEvents(m:MaybeMatch,team:unknown,ctx:{scoutActionPlayerLabel:Label;scoutV640Key:Key}):DistributionRow[]{
 const out:DistributionRow[]=[];
 for(const {r,acts,row,firstReception} of closedRallies(m,team)){
  // Match each set to the first later attack before the next set; O(n) per rally.
  const nextAttack=new Map<number,Action|null>();let attack:Action|null=null;
  for(let i=acts.length-1;i>=0;i--){const a=acts[i];if(a.skill==='A')attack=a;else if(a.skill==='E'){nextAttack.set(i,attack);attack=null;}}
  let reception:Action|null=null;
  for(let i=0;i<acts.length;i++){
   const setter=acts[i];if(setter.skill==='R'){reception=setter;continue;}if(setter.skill==='A'){reception=null;continue;}if(setter.skill!=='E')continue;
   const a=nextAttack.get(i)??null,rec=reception||firstReception;reception=null;
   const target=setter.setTarget||a?.attackCombo||'',recipientKey=ctx.scoutV640Key(a),recipientLabel=a?ctx.scoutActionPlayerLabel(a):'Sin ataque asociado';
   out.push({set:row.set,rally:row.rally,phase:row.phase,rotation:row.rotation,receptionEval:rec?.evaluation||'',setter,setterKey:ctx.scoutV640Key(setter),setterLabel:ctx.scoutActionPlayerLabel(setter),attack:a,recipientKey,recipientLabel,target,win:r.winner===team,rallyData:r});
  }
 }return out;
}
function* attacks(m:MaybeMatch,team:unknown,label:Label,accept:(a:Action)=>boolean){
 for(const {r,acts,row,firstReception} of closedRallies(m,team)){
  let setter:Action|null=null;
  for(const a of acts){
   if(a.skill==='E'){setter=a;continue;}if(a.skill!=='A')continue;
   const previous=setter;setter=null; // even a filtered-out attack terminates the previous set
   if(!accept(a))continue;
   const result:AttackRow={action:a,set:row.set,rally:row.rally,phase:row.phase,rotation:row.rotation,receptionEval:firstReception?.evaluation||'',setter:previous,setterLabel:previous?label(previous):'',target:previous?.setTarget||a.attackCombo||'',win:r.winner===team,rallyData:r};
   yield result;
  }
 }
}
export function scoutV640FilterAttacks(m:MaybeMatch,f:Filter,ctx:{scoutActionPlayerLabel:Label;scoutV640DecodedPlayer:()=>string;scoutV640Key:Key}){
 const key=ctx.scoutV640DecodedPlayer();return [...attacks(m,f.team,ctx.scoutActionPlayerLabel,a=>!key||ctx.scoutV640Key(a)===key)].filter(x=>contextMatches(x,f));
}
export function scoutV650Attacks<M extends MaybeMatch>(matches:readonly M[],ctx:{scoutActionPlayerLabel:Label}){
 return matches.flatMap(m=>[...attacks(m,'opponent',ctx.scoutActionPlayerLabel,()=>true)].map(row=>({match:m,...row})));
}
export function scoutV640FilterDistribution<T extends ContextRow&{setterKey:unknown}>(m:MaybeMatch,f:Filter,ctx:{scoutV640DecodedPlayer:()=>string;scoutV640DistributionEvents:(m:MaybeMatch,team:unknown)=>T[]}){
 const key=ctx.scoutV640DecodedPlayer();return ctx.scoutV640DistributionEvents(m,f.team).filter(x=>(!key||x.setterKey===key)&&contextMatches(x,f));
}
export function scoutV650FilterSetter<M,T extends ContextRow&{setterKey:unknown}>(matches:M,ctx:{scoutV650Filters:()=>Filter;scoutV650Distribution:(m:M)=>T[]}){
 const f=ctx.scoutV650Filters();return ctx.scoutV650Distribution(matches).filter(x=>(!f.player||x.setterKey===f.player)&&contextMatches(x,f,false));
}
export function scoutV650FilterAttacker<M,T extends ContextRow&{action:Action}>(matches:M,ctx:{scoutV650Filters:()=>Filter;scoutV650Attacks:(m:M)=>T[];scoutV640Key:Key}){
 const f=ctx.scoutV650Filters();return ctx.scoutV650Attacks(matches).filter(x=>(!f.player||ctx.scoutV640Key(x.action)===f.player)&&contextMatches(x,f,false));
}
