/* V20.7.54 · Read-only individual statistics. Identity and row projection are
 * supplied by the existing match adapter; no storage or DOM access. */
import {wholePercent,attackRate} from '../../domain/statistical-rates';
export interface PlayerAction {team?:unknown;playerId?:unknown;playerLabel?:unknown;skill?:unknown;evaluation?:unknown;}
export interface Lineup {ours?:Record<string,unknown>;opponent?:Record<string,unknown>;}
export interface PlayerMatch {lineup?:Lineup;sets?:readonly {rallies?:readonly {lineupBefore?:Lineup}[]}[];}
export interface SkillStat {total:number;evals:Record<string,number>;}
export interface PlayerStat<A extends PlayerAction=PlayerAction> extends SkillStat {key:string;label:string;team:string;skills:Record<string,SkillStat>;actions:A[];playerId?:number|null;number?:unknown;playerLabel?:unknown;}
export interface PlayerDependencies<A extends PlayerAction> {positions:readonly string[];skills:readonly string[];player:(id:number)=>{number?:unknown}|null|undefined;playerName:(id:number)=>string;key:(a:A)=>string;label:(a:A)=>string;}
const list=<T>(v:readonly T[]|undefined|null):readonly T[]=>Array.isArray(v)?v:[];
const empty=():SkillStat=>({total:0,evals:{'#':0,'+':0,'!':0,'-':0,'/':0,'=':0}});
function safeKey(key:string){if(key in Object.prototype)throw Error('Unsupported legacy key');return key;}
export function buildScoutPlayerStats<A extends PlayerAction>(m:PlayerMatch|null|undefined,team:string,rows:readonly A[],d:PlayerDependencies<A>):PlayerStat<A>[] {
 const map=new Map<string,PlayerStat<A>>();
 function ensure(key:string,label:string,meta:Partial<PlayerStat<A>>={}){
  let row=map.get(key);if(!row){const skills:Record<string,SkillStat>={};for(const k of d.skills)skills[safeKey(k)]=empty();row={key,label,team,...empty(),skills,actions:[],...meta};map.set(key,row);}return row;
 }
 // Preserve historical roster inclusion, insertion order and rival label casing.
 if(team==='ours'){
  const ids=new Set<number>();const add=(lineup:Lineup|undefined)=>d.positions.forEach(pos=>{const id=Number(lineup?.ours?.[pos]);if(id)ids.add(id);});
  add(m?.lineup);list(m?.sets).forEach(set=>list(set.rallies).forEach(r=>add(r?.lineupBefore)));
  rows.forEach(a=>{if(a.team==='ours'&&a.playerId)ids.add(Number(a.playerId));});
  ids.forEach(id=>{const p=d.player(id);ensure(`ours:${id}`,p?d.playerName(id):`Jugador ${id}`,{playerId:id,number:p?.number??''});});
 }else{
  const labels=new Set<string>();const add=(lineup:Lineup|undefined)=>d.positions.forEach(pos=>{const l=String(lineup?.opponent?.[pos]||'').trim();if(l)labels.add(l);});
  add(m?.lineup);list(m?.sets).forEach(set=>list(set.rallies).forEach(r=>add(r?.lineupBefore)));
  rows.forEach(a=>{if(a.team==='opponent')labels.add(String(a.playerLabel||'Rival'));});
  labels.forEach(label=>ensure(`opponent:${label.toLowerCase()}`,label,{playerLabel:label}));
 }
 rows.forEach(a=>{if(a.team!==team)return;const key=d.key(a),st=ensure(key,d.label(a),team==='ours'?{playerId:Number(a.playerId)||null}:{playerLabel:a.playerLabel});
  const ev=safeKey(String(a.evaluation)),skill=safeKey(String(a.skill));st.total++;st.evals[ev]=(st.evals[ev]||0)+1;const sk=st.skills[skill]||(st.skills[skill]=empty());sk.total++;sk.evals[ev]=(sk.evals[ev]||0)+1;st.actions.push(a);
 });
 return [...map.values()].sort((a,b)=>{const an=Number(String(a.label).match(/#(\d+)/)?.[1]||9999),bn=Number(String(b.label).match(/#(\d+)/)?.[1]||9999);return an-bn||a.label.localeCompare(b.label,'es');});
}
export function scoutPlayerSkillMetric(st:{skills:Record<string,SkillStat>},skill:string){
 const x=st.skills[safeKey(skill)]||empty(),perfect=x.evals['#']||0,positive=perfect+(x.evals['+']||0),error=x.evals['=']||0,veryNegative=x.evals['/']||0;
 return {total:x.total,perfect,positive,neutral:x.evals['!']||0,negative:(x.evals['-']||0)+veryNegative,veryNegative,error,posPct:wholePercent(positive,x.total)??0,perfPct:wholePercent(perfect,x.total)??0,errPct:wholePercent(error,x.total)??0,effPct:attackRate(perfect,error,veryNegative,x.total)??0};
}
