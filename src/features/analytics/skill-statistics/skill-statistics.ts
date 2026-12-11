/** Read-only DV4 Analysis by Player / Skill / Rotation projection.
 * One selection, one row calculator, one domain formula profile. */
import {CONTACT_GRADES,type GradeCounts,type ContactGrade} from '../../../domain/contact-statistics';
import {FORMULA_SKILLS,evaluateFormulaProfile,type FormulaProfile,type FormulaSkill} from '../../../domain/dv-formula-profile';
import {asList,asRecord,type Team,type Rotation} from '../../../domain/model';
import {identifyScoutingPlayer} from '../../../shared/scouting-player-identity';
import {createAnalysisRotationSelector,createLineupMatcher,createScoreContextMatcher,type ScoreContextFilter,type LineupCondition,type AnalysisRotationBasis,type NormalizedAnalysis,type NormalizedContact} from '../analysis-normalizer';
import {DV_CODE_RELATIONS,createDVCodeRelationMatcher,type DVCodeRelation,POSSESSION_RELATIONS,createPossessionRelationMatcher,rallyPlayPhase,type PlayPhase,type PossessionRelation} from '../analysis-query';
export interface ReceptionCodeFilter {relation:DVCodeRelation;grades:readonly ContactGrade[];}
export interface OpponentPossessionFilter {relation:PossessionRelation;skill:FormulaSkill;grades:readonly ContactGrade[];}
export interface SkillStatisticsFilter {team:Team;set:number|null;rotation:Rotation|null;skill:FormulaSkill|null;reception?:ReceptionCodeFilter;phase?:PlayPhase;opponentPossession?:OpponentPossessionFilter;rotationBasis?:AnalysisRotationBasis;opponentSetterPosition?:Rotation;lineup?:readonly LineupCondition[];scoreContext?:ScoreContextFilter;}

export type StatisticsView='team'|'player'|'skill-player'|'rotation-team'|'rotation-player';
export interface StatisticsGrouping {view:StatisticsView;splitRotation?:boolean;match?:unknown;}
export interface SkillStatisticsRow extends ReturnType<typeof evaluateFormulaProfile>{skill:FormulaSkill;gradePercentages:Record<keyof GradeCounts,number|null>;positivePct:number|null;negativePct:number|null;playerKey:string|null;playerLabel:string|null;rotation:number|null;}
export const SKILL_LABELS:Record<FormulaSkill,string>={S:'Saque',R:'Recepción',A:'Ataque',B:'Bloqueo',D:'Defensa',E:'Colocación',F:'Free ball'};
type Identity=ReturnType<typeof identifyScoutingPlayer>;
type Bucket={skill:FormulaSkill;player:Identity|null;rotation:number|null;contacts:NormalizedContact[]};
function rowFor(b:Bucket,profile:FormulaProfile,playerLabel:string|null):SkillStatisticsRow{
 const result=evaluateFormulaProfile(b.contacts,b.skill,profile),pct=(n:number)=>result.rated?100*n/result.rated:null;
 return {...result,skill:b.skill,playerKey:b.player?.key??null,playerLabel,rotation:b.rotation,gradePercentages:Object.fromEntries(CONTACT_GRADES.map(g=>[g,pct(result.counts[g])])) as SkillStatisticsRow['gradePercentages'],positivePct:pct(result.positiveCount),negativePct:pct(result.negativeCount)};
}
function contactIdentity(m:Record<string,unknown>,c:NormalizedContact,team:Team):Identity{
 const set=asRecord(asList(m.sets)[c.source.setIndex]),rally=asRecord(asList(set?.rallies)[c.source.rallyIndex]),a=asRecord(asList(rally?.actions)[c.source.actionIndex]);
 // The normalized projection and snapshot must refer to the same contact.
 if(!a||a.team!==team||String(a.skill??'').trim().toUpperCase()!==c.skillRaw||String(a.evaluation??'').trim()!==c.evaluationRaw||(c.nativeId!==null&&String(a.id??'').trim()!==c.nativeId))return identifyScoutingPlayer({},team);
 return identifyScoutingPlayer(a,team);
}
export function calculateSkillStatistics(data:NormalizedAnalysis,filter:SkillStatisticsFilter,profile:FormulaProfile,grouping:StatisticsGrouping={view:'team'}){
 if(!['ours','opponent'].includes(filter.team)||filter.set!==null&&(!Number.isInteger(filter.set)||filter.set<1)||filter.rotation!==null&&(!Number.isInteger(filter.rotation)||filter.rotation<1||filter.rotation>6)||filter.skill!==null&&!FORMULA_SKILLS.includes(filter.skill))throw Error('Filtro de fundamentos inválido');
 const rec=filter.reception;
 if(rec&&(filter.skill!=='A'||!DV_CODE_RELATIONS.includes(rec.relation)||!Array.isArray(rec.grades)||new Set(rec.grades).size!==rec.grades.length||rec.grades.some(g=>!CONTACT_GRADES.includes(g))))throw Error('Filtro de recepción inválido');
 const possession=filter.opponentPossession;
 if(filter.phase!==undefined&&!['K1','K2'].includes(filter.phase))throw Error('Filtro de fase inválido');
 if(possession&&(!POSSESSION_RELATIONS.includes(possession.relation)||!FORMULA_SKILLS.includes(possession.skill)||!Array.isArray(possession.grades)||new Set(possession.grades).size!==possession.grades.length||possession.grades.some(g=>!CONTACT_GRADES.includes(g))))throw Error('Filtro de posesión inválido');
 const view=grouping.view;if(!['team','player','skill-player','rotation-team','rotation-player'].includes(view))throw Error('Vista estadística inválida');
 const byPlayer=['player','skill-player','rotation-player'].includes(view),byRotation=view.startsWith('rotation-')||(byPlayer&&grouping.splitRotation===true);
 const m=asRecord(grouping.match);if(byPlayer&&(!m||String(m.id??'').trim()!==data.matchId))throw Error('La agrupación por jugador requiere el mismo partido normalizado');
 const rotation=createAnalysisRotationSelector(data,filter.team,filter.rotationBasis,grouping.match);
 const opponentPosition=filter.opponentSetterPosition;
 if(opponentPosition!==undefined&&(!Number.isInteger(opponentPosition)||opponentPosition<1||opponentPosition>6))throw Error('Posición del colocador rival inválida');
 const rivalSetter=opponentPosition===undefined?null:createAnalysisRotationSelector(data,filter.team==='ours'?'opponent':'ours','setter',grouping.match);
 const selected=data.rallies.filter(r=>r.closed&&(filter.set===null||r.set===filter.set));
 const unknownOpponentSetterRallies=rivalSetter?selected.filter(r=>rivalSetter(r)===null).length:0;
 const base=rivalSetter?selected.filter(r=>rivalSetter(r)===opponentPosition):selected;
 const rotationRallies=base.filter(r=>filter.rotation===null||rotation(r)===filter.rotation);
 const unknownPhaseRallies=rotationRallies.filter(r=>rallyPlayPhase(r.serving,filter.team)===null).length;
 const phaseRallies=rotationRallies.filter(r=>filter.phase===undefined||rallyPlayPhase(r.serving,filter.team)===filter.phase);
 const lineup=filter.lineup?.length?createLineupMatcher(data,grouping.match,filter.lineup):null;
 const unknownLineupRallies=lineup?phaseRallies.filter(r=>lineup(r)==='unknown').length:0;
 const aligned=lineup?phaseRallies.filter(r=>lineup(r)==='match'):phaseRallies;
 const score=filter.scoreContext?createScoreContextMatcher(filter.team,filter.scoreContext):null;
 const unknownScoreRallies=score?aligned.filter(r=>score(r)==='unknown').length:0;
 const rallies=score?aligned.filter(r=>score(r)==='match'):aligned;
 const skills=filter.skill===null?FORMULA_SKILLS:[filter.skill];
 const buckets=new Map<string,Bucket>(),players=new Map<string,Identity>();
 let unknownTeamContacts=0,otherSkillContacts=0,unidentifiedContacts=0,excludedByReception=0,excludedByPossession=0;
 const matchingRallies=new Set<NormalizedAnalysis['rallies'][number]>();
 function bucket(skill:FormulaSkill,player:Identity|null,rot:number|null){
  const key=JSON.stringify([skill,player?.key??null,rot]);let b=buckets.get(key);if(!b){b={skill,player,rotation:rot,contacts:[]};buckets.set(key,b);}return b;
 }
 // Always show all selected skills for team views, including zero samples.
 if(!byPlayer)for(const rot of byRotation?(filter.rotation===null?[1,2,3,4,5,6]:[filter.rotation]):[null])for(const s of skills)bucket(s,null,rot);
 for(const r of rallies){
  const matchesReception=(c:NormalizedContact)=>c.team===filter.team&&c.skill==='R'&&(!rec?.grades.length||c.evaluation!==null&&rec.grades.includes(c.evaluation));
  // Whole-rally relations need only one scan, even for long rallies.
  const receptionMatches=rec?createDVCodeRelationMatcher(r.contacts,rec.relation,matchesReception):null;
  const possessionMatches=possession?createPossessionRelationMatcher(r.contacts,possession.relation,c=>c.team!==null&&c.team!==filter.team&&c.skill===possession.skill&&(!possession.grades.length||c.evaluation!==null&&possession.grades.includes(c.evaluation))):null;
  for(const [index,c] of r.contacts.entries()){
  if(c.team===null){unknownTeamContacts++;continue;}if(c.team!==filter.team)continue;
  if(!FORMULA_SKILLS.some(s=>s===c.skill)){otherSkillContacts++;continue;}if(!skills.some(s=>s===c.skill))continue;
  if(receptionMatches&&!receptionMatches(index)){excludedByReception++;continue;}
  if(possessionMatches&&!possessionMatches(index)){excludedByPossession++;continue;}
  matchingRallies.add(r);
  let player:Identity|null=null;
  if(byPlayer){const who=contactIdentity(m!,c,filter.team);if(!who.identified)unidentifiedContacts++;player=players.get(who.key)??who;if(!players.has(who.key))players.set(who.key,player);if(!player.name&&who.name)player.name=who.name;if(!player.number&&who.number)player.number=who.number;}
  bucket(c.skill as FormulaSkill,player,byRotation?rotation(r):null).contacts.push(c);
 }}
 const label=(p:Identity)=>p.identified?[p.number===null?'':'#'+p.number,p.name].filter(Boolean).join(' ')||p.key:'Sin identificar';
 const labels=new Map<string,number>();for(const p of players.values())labels.set(label(p),(labels.get(label(p))??0)+1);
 const playerSort=(a:Identity|null,b:Identity|null)=>a&&b?Number(b.identified)-Number(a.identified)||(a.number===null?Infinity:Number(a.number))-(b.number===null?Infinity:Number(b.number))||label(a).localeCompare(label(b),'es')||a.key.localeCompare(b.key):0;
 const rotationSort=(a:Bucket,b:Bucket)=>(a.rotation??7)-(b.rotation??7),skillSort=(a:Bucket,b:Bucket)=>FORMULA_SKILLS.indexOf(a.skill)-FORMULA_SKILLS.indexOf(b.skill);
 const ordered=[...buckets.values()].sort((a,b)=>view==='player'?playerSort(a.player,b.player)||skillSort(a,b)||rotationSort(a,b):view==='skill-player'?skillSort(a,b)||playerSort(a.player,b.player)||rotationSort(a,b):byRotation?rotationSort(a,b)||playerSort(a.player,b.player)||skillSort(a,b):skillSort(a,b));
 const rows=ordered.map(b=>rowFor(b,profile,b.player?label(b.player)+((labels.get(label(b.player))??0)>1?' ['+b.player.key+']':''):null));
 return {rows,unknownScoreRallies,unknownLineupRallies,rallies:rallies.length,matchingRallies:matchingRallies.size,excludedByReception,excludedByPossession,unknownPhaseRallies,unknownOpponentSetterRallies,unknownRotationRallies:base.filter(r=>rotation(r)===null).length,unknownTeamContacts,otherSkillContacts,unidentifiedContacts,recorded:rows.reduce((n,r)=>n+r.recorded,0),rated:rows.reduce((n,r)=>n+r.rated,0),missing:rows.reduce((n,r)=>n+r.missing,0)};
}
