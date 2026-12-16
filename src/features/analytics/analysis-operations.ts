import {attackCounts,tallySkillContacts,emptyContactTally,recordContactGrade,receptionCounts} from '../../domain/contact-statistics';
import {tenthPercent as pct,attackNetPoints,attackRate,emptyPhaseTotals,recordPhase,type PhaseCounts} from '../../domain/statistical-rates';
/* V20.5.25 · Pure, typed Data Engine operations from the V19.3.8 contract.
 * The normalized projection remains read-only. No native writes or subscriptions.
 */
import {asRecord,asList,type Team} from '../../domain/model';
import {normalizeAnalysisZone,normalizeAnalysisMatch,createAnalysisRotationSelector,createLineupMatcher,createScoreContextMatcher,type ScoreContextFilter,type LineupCondition,type AnalysisRotationBasis,type NormalizedAnalysis,type NormalizedContact,
 type NormalizedRally,type NormalizedPossession,type NormalizedChain} from './analysis-normalizer';
import {readIndexedRallies,readIndexedContactCandidates} from './analysis-index';

const val=(x:unknown)=>String(x??'').trim();
const present=(x:unknown)=>x!==null&&x!==undefined&&val(x)!=='';
const team=(x:unknown):Team|null=>x==='ours'||x==='opponent'?x:null;
const arr=<T>(value:readonly T[]|null|undefined):readonly T[]=>Array.isArray(value)?value:[];

export interface AnalysisEngineFilters extends Readonly<Record<string,unknown>>{
 readonly team?:unknown;readonly set?:unknown;readonly rotation?:unknown;
 readonly phase?:unknown;readonly skill?:unknown;readonly evaluation?:unknown;
 readonly player?:unknown;readonly startZone?:unknown;readonly endZone?:unknown;
 readonly setter?:unknown;readonly video?:unknown;
}
export interface FilteredAnalysis{
 readonly rallies:NormalizedRally[];readonly contacts:NormalizedContact[];
 readonly possessions:NormalizedPossession[];readonly chains:NormalizedChain[];
 readonly target:Team|null;readonly filters:AnalysisEngineFilters;
}
export interface EvaluationSummary{
 readonly recorded:number;readonly rated:number;readonly missing:number;
 readonly kills:number;readonly errors:number;readonly blocked:number;
 readonly killPct:number|null;readonly efficiency:number|null;
}
export interface PointRate{readonly n:number;readonly won:number;readonly pct:number|null;}
export interface PointsSummary{
 readonly closed:number;readonly unknownServe:number;
 readonly k1:PointRate;readonly k2:PointRate;
}
export interface SkillCoverage{
 readonly skill:string;readonly n:number;
 readonly properties:{team:number;player:number;evaluation:number;zone:number;video:number;
  tempo?:number;target?:number;direction?:number;attackTempo?:number};
}
export interface CoverageSummary{
 readonly bySkill:SkillCoverage[];readonly missingIDs:number;
 readonly unknownTeams:number;readonly invalidValues:number;
}
export interface PointsReconciliation{
 readonly oldK1:unknown;readonly newK1:number;readonly oldK2:unknown;
 readonly newK2:number;readonly agrees:boolean;readonly note:string;
}

/** Exact equivalent of VC_DATA_ENGINE_1938.filter (not the later Rally Search query). */
export function filterAnalysis(data:NormalizedAnalysis,f:AnalysisEngineFilters={}):FilteredAnalysis{
 const target=team(f.team),set=present(f.set)?Number(f.set):null,
  rotation=present(f.rotation)?Number(f.rotation):null;
 const phase=val(f.phase).toUpperCase(),skill=val(f.skill).toUpperCase(),
  evalCode=val(f.evaluation),player=val(f.player).toLocaleLowerCase('es');
 const start=normalizeAnalysisZone(f.startZone),end=normalizeAnalysisZone(f.endZone),
  setter=val(f.setter).toLocaleLowerCase('es');
 const rallyBase=data.rallies.filter(r=>r.closed&&(!set||r.set===set)&&
  (!rotation||(!target?false:(target==='ours'?r.ownRotation:r.rivalRotation)===rotation))&&
  (!phase||!!r.serving&&(!target?false:phase==='K1'?r.serving!==target:phase==='K2'?r.serving===target:false)));
 const indexed=readIndexedRallies(data,rallyBase);
 const candidates=new Set(rallyBase.map(r=>r.key));
 const actionFiltered=!!(skill||evalCode||player||start||end||f.video===true);
 const contactSource=readIndexedContactCandidates(data,{team:target,skill,evaluation:evalCode,
  player,startZone:start?.code,endZone:end?.code,video:f.video===true},
  indexed?.contacts.length??data.contacts.length)||indexed?.contacts||data.contacts;
 const contacts=contactSource.filter(c=>candidates.has(c.rallyKey)&&(!target||c.team===target)&&
  (!skill||c.skill===skill)&&(!evalCode||c.evaluation===evalCode)&&
  (!player||c.player?.toLocaleLowerCase('es')===player)&&
  (!start||c.fields.startZone?.code===start.code)&&(!end||c.fields.endZone?.code===end.code)&&
  (f.video!==true||c.video));
 const chains=(indexed?.chains||data.chains).filter(c=>candidates.has(c.rallyKey)&&(!target||c.team===target)&&
  (!setter||c.setter.player?.toLocaleLowerCase('es')===setter));
 // A setter AND action must belong to the same possession.
 const allowedPossessions=setter?new Set(chains.map(c=>c.possessionKey)):null;
 const matchingContacts=allowedPossessions?contacts.filter(c=>allowedPossessions.has(c.possessionKey!)):contacts;
 const chosen=new Set(actionFiltered?matchingContacts.map(c=>c.rallyKey):
  setter?chains.map(c=>c.rallyKey):rallyBase.map(r=>r.key));
 const rallies=rallyBase.filter(r=>chosen.has(r.key)),keys=new Set(rallies.map(r=>r.key));
 return {rallies,contacts:matchingContacts.filter(c=>keys.has(c.rallyKey)),
  possessions:(indexed?.possessions||data.possessions).filter(p=>keys.has(p.rallyKey)&&(!target||p.team===target)&&
   (!allowedPossessions||allowedPossessions.has(p.key))),
  chains:chains.filter(c=>keys.has(c.rallyKey)),target,filters:f};
}

export function evaluateAnalysisContacts(contacts:readonly NormalizedContact[]|null|undefined,skill='A'):EvaluationSummary{
 const tally=tallySkillContacts(arr(contacts),skill,'truthy');
 const {kills,errors,blocked}=attackCounts(tally);
 const {recorded,rated}=tally;
 return {recorded,rated,missing:recorded-rated,
  kills,errors,blocked,killPct:pct(kills,rated),
  efficiency:skill==='A'?attackRate(kills,errors,blocked,rated,'tenth'):null};
}

/** Existing Worksheet/Chart metrics, now calculated by the shared contact
 * tally. Keep the historical truthy policy and divide-first tenth rounding;
 * native normalized contacts have only recognized symbols or null. No data writes. */
export function calculateWorksheetMetrics(rows:readonly {skill?:unknown;evaluation?:unknown}[]){
 const total=emptyContactTally(),a=emptyContactTally(),r=emptyContactTally(),s=emptyContactTally();
 for(const c of rows){
  recordContactGrade(total,c.evaluation,'truthy');
  const bucket=c.skill==='A'?a:c.skill==='R'?r:c.skill==='S'?s:null;
  if(bucket)recordContactGrade(bucket,c.evaluation,'truthy');
 }
 const percent=(n:number,d:number)=>d>0?Math.round(n/d*1000)/10:null;
 const {kills,errors,blocked}=attackCounts(a),{positive}=receptionCounts(r),g=total.counts,aces=s.counts['#'];
 return {N:total.recorded,EVAL:total.rated,UNRATED:total.recorded-total.rated,POINT:g['#'],PLUS:g['+'],ERROR:g['='],BLOCKED:g['/'],POSITIVE:g['#']+g['+'],POS_RATE:percent(g['#']+g['+'],total.rated),ATTACKS:a.recorded,KILL:kills,ATTACK_RATE:percent(kills,a.rated),ATTACK_EFF:percent(attackNetPoints(kills,errors,blocked),a.rated),RECEPTIONS:r.recorded,RECEPTION_POS:percent(positive,r.rated),SERVES:s.recorded,SERVE_ACE:aces,SERVE_ACE_RATE:percent(aces,s.rated)};
}

export function calculateAnalysisPoints(rows:readonly NormalizedRally[]|null|undefined,teamId:unknown):PointsSummary|null{
 const target=team(teamId);if(!target)return null;
 const phases=emptyPhaseTotals();
 for(const rally of arr(rows))if(rally.closed)recordPhase(phases,rally.serving,rally.winner,target,'normalized');
 const calc=({attempts,won}:PhaseCounts):PointRate=>({n:attempts,won,pct:pct(won,attempts)});
 return {closed:phases.closed,unknownServe:phases.unknownServe,k1:calc(phases.sideOut),k2:calc(phases.breakPoint)};
}

/** Point Analysis (DV4 9.5.6): one confirmed point per rally. Attribution is
 * conservative; opponent attack errors are a subset of all opponent errors. */
export const POINT_CAUSES=['ace','attack','block','attackError','otherError','unknown'] as const;
export type PointCause=typeof POINT_CAUSES[number];
function pointCause(r:NormalizedRally):PointCause{
 const winner=r.winner;if(!winner)return 'unknown';
 const actions=r.contacts;
 const classify=(c:NormalizedContact):PointCause|null=>{
  if(!c.team||!c.skill||!c.evaluation)return null;
  if(c.team===winner&&c.evaluation==='#')return c.skill==='S'?'ace':c.skill==='A'?'attack':c.skill==='B'?'block':null;
  if(c.team!==winner&&c.evaluation==='=')return c.skill==='A'?'attackError':'otherError';
  return null;
 };
 const last=actions.at(-1);if(!last?.team||!last.skill||!last.evaluation)return 'unknown';
 const prev=actions.at(-2);
 const paired=(a:NormalizedContact,b:NormalizedContact):PointCause|null=>{
  if(a.team!==winner||!b.team||b.team===winner||a.evaluation!=='#')return null;
  if(a.skill==='S'&&b.skill==='R'&&b.evaluation==='=')return 'ace';
  if(a.skill==='A'&&b.skill==='D'&&b.evaluation==='=')return 'attack';
  if(a.skill==='B'&&b.skill==='A'&&b.evaluation==='/')return 'block';
  return null;
 };
 const pair=prev&&(paired(prev,last)||paired(last,prev));
 const cause=pair||classify(last);if(!cause)return 'unknown';
 // Earlier terminal evidence may indicate a malformed or concatenated rally.
 if(actions.slice(0,pair?-2:-1).some(c=>classify(c)!==null||((c.skill==='A'||c.skill==='S'||c.skill==='B')&&c.evaluation==='#')||c.evaluation==='='||c.skill==='A'&&c.evaluation==='/'))return 'unknown';
 return cause;
}
export function calculatePointAnalysis(data:Pick<NormalizedAnalysis,'rallies'>,filter:{reference:Team;set:number|null;rotation:number|null;detail:boolean;rotationBasis?:AnalysisRotationBasis;match?:unknown;opponentSetterPosition?:number;lineup?:readonly LineupCondition[];scoreContext?:ScoreContextFilter}){
 if(!team(filter.reference)||filter.set!==null&&(!Number.isInteger(filter.set)||filter.set<1)||filter.rotation!==null&&(!Number.isInteger(filter.rotation)||filter.rotation<1||filter.rotation>6)||typeof filter.detail!=='boolean')throw Error('Filtro de puntos inválido');
 const rot=createAnalysisRotationSelector(data,filter.reference,filter.rotationBasis,filter.match);
 const opponentPosition=filter.opponentSetterPosition;
 if(opponentPosition!==undefined&&(!Number.isInteger(opponentPosition)||opponentPosition<1||opponentPosition>6))throw Error('Posición del colocador rival inválida');
 const rivalSetter=opponentPosition===undefined?null:createAnalysisRotationSelector(data,filter.reference==='ours'?'opponent':'ours','setter',filter.match);
 const base=data.rallies.filter(r=>filter.set===null||r.set===filter.set);
 const unknownOpponentSetterRallies=rivalSetter?base.filter(r=>r.closed&&rivalSetter(r)===null).length:0;
 const positioned=rivalSetter?base.filter(r=>rivalSetter(r)===opponentPosition):base;
 const lineup=filter.lineup?.length?createLineupMatcher(data,filter.match,filter.lineup):null;
 const unknownLineupRallies=lineup?positioned.filter(r=>r.closed&&lineup(r)==='unknown').length:0;
 const aligned=lineup?positioned.filter(r=>lineup(r)==='match'):positioned;
 const score=filter.scoreContext?createScoreContextMatcher(filter.reference,filter.scoreContext):null;
 const unknownScoreRallies=score?aligned.filter(r=>r.closed&&score(r)==='unknown').length:0;
 const selected=score?aligned.filter(r=>score(r)==='match'):aligned;
 const rows=[];
 const buckets=filter.detail?(filter.rotation===null?[1,2,3,4,5,6,null]:[filter.rotation]):[filter.rotation];
 for(const rotation of buckets){
  const rallies=selected.filter(r=>r.closed&&(filter.detail||filter.rotation!==null?rot(r)===rotation:true));
  if(filter.detail&&rotation===null&&!rallies.length)continue;
  for(const side of ['ours','opponent'] as const){
   const phases=emptyPhaseTotals(),causes:Record<PointCause,number>={ace:0,attack:0,block:0,attackError:0,otherError:0,unknown:0};
   for(const r of rallies){recordPhase(phases,r.serving,r.winner,side);if(r.serving===side&&r.winner===side)causes[pointCause(r)]++;}
   const rate=({attempts,won}:PhaseCounts)=>({attempts,won,lost:attempts-won,percent:pct(won,attempts)});
   rows.push({team:side,rotation,sideOut:rate(phases.sideOut),breakPoint:rate(phases.breakPoint),causes,opponentErrors:causes.attackError+causes.otherError,unknownServe:phases.unknownServe});
  }
 }
 return {rows,unknownScoreRallies,unknownLineupRallies,unknownOpponentSetterRallies,unknownWinner:selected.filter(r=>!r.closed).length,unknownRotation:selected.filter(r=>r.closed&&rot(r)===null).length};
}

/** Projection for the existing match-up view. Missing positions never become R1.
 * Retain original rally references for drill-down; projected fields are read-only copies. */
export function projectRotationMatchup(matches:readonly unknown[],set:number|null,basis:AnalysisRotationBasis){
 if(!['recorded','setter'].includes(basis)||set!==null&&(!Number.isInteger(set)||set<1))throw Error('Filtro de enfrentamientos inválido');
 const rows=[];let unknownRotation=0,unknownWinner=0,unknownServe=0;
 for(const match of matches){
  const m=asRecord(match);if(!m)continue;
  const data=normalizeAnalysisMatch(m),own=createAnalysisRotationSelector(data,'ours',basis,m),opp=createAnalysisRotationSelector(data,'opponent',basis,m);
  for(const r of data.rallies){if(set!==null&&r.set!==set)continue;
   if(!r.closed){unknownWinner++;continue;}
   const a=own(r),b=opp(r);if(a===null||b===null){unknownRotation++;continue;}
   const raw=asRecord(asList(asRecord(asList(m.sets)[r.provenance.setIndex])?.rallies)[r.provenance.rallyIndex]);if(!raw)continue;
   if(!r.serving)unknownServe++;
   rows.push({...raw,match,set:r.set,rallyIndex:r.index,rotationBefore:a,opponentRotationBefore:b,winner:r.winner,servingBefore:r.serving});
  }
 }
 return {rows,unknownRotation,unknownWinner,unknownServe};
}

export function inspectAnalysisCoverage(data:NormalizedAnalysis):CoverageSummary{
 const all=data.contacts,bySkill:SkillCoverage[]=[];
 for(const s of ['S','R','E','A','B','D']){
  const rows=all.filter(c=>c.skill===s),n=rows.length;
  const properties:SkillCoverage['properties']={
   team:rows.filter(c=>c.team).length,player:rows.filter(c=>c.player).length,
   evaluation:rows.filter(c=>c.evaluation).length,
   zone:rows.filter(c=>c.fields.contactZone||c.fields.startZone||c.fields.endZone||
    (s==='E'&&c.fields.setTarget)).length,
   video:rows.filter(c=>c.video).length
  };
  if(s==='E'){
   properties.tempo=rows.filter(c=>c.fields.tempo).length;
   properties.target=rows.filter(c=>c.fields.setTarget).length;
  }
  if(s==='A'){
   properties.direction=rows.filter(c=>c.fields.direction).length;
   properties.attackTempo=rows.filter(c=>c.fields.attackTempo).length;
  }
  bySkill.push({skill:s,n,properties});
 }
 return {bySkill,missingIDs:data.contacts.filter(c=>!c.nativeId).length,
  unknownTeams:data.contacts.filter(c=>!c.team).length,
  invalidValues:data.issues.filter(issue=>['invalid-zone','unknown-evaluation','unknown-skill',
   'duplicate-action','duplicate-rally','duplicate-set'].includes(issue.type)).length};
}

export function reconcileAnalysisPoints(data:Pick<NormalizedAnalysis,'rallies'>,
 legacy:unknown,teamId:unknown):PointsReconciliation|null{
 const target=team(teamId),ours=calculateAnalysisPoints(data.rallies,target);
 const previous=(legacy&&typeof legacy==='object'?('points' in legacy?
  (legacy as {points?:unknown}).points:undefined):undefined) as Record<string,unknown>|null|undefined;
 if(!ours||!previous)return null;
 const oldK1=(previous.k1 as {n?:unknown}|null|undefined)?.n;
 const oldK2=(previous.k2 as {n?:unknown}|null|undefined)?.n;
 return {oldK1,newK1:ours.k1.n,oldK2,newK2:ours.k2.n,
  agrees:oldK1===ours.k1.n&&oldK2===ours.k2.n,
  note:'La comparación es de denominadores, no sustituye los cálculos oficiales.'};
}
