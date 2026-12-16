/* V20.5.24 · Typed and pure replacement for the V19.3.8 canonical projection.
 * Read-only: native MatchState remains the unique source of truth and writer.
 * Preserve exact stable keys, unknown facts, possession boundaries and links.
 */
import {asRecord,asList,isTeam,isRotation,type Team,type Rotation,type Skill,type Evaluation} from '../../domain/model';
import type {SearchData} from './analysis-query';

const SKILLS=new Set(['S','R','E','A','B','D','F','C']);
const EVALS=new Set(['#','+','!','-','/','=']);
const val=(x:unknown)=>String(x??'').trim();
const present=(x:unknown)=>x!==null&&x!==undefined&&val(x)!=='';
const idPart=(x:unknown)=>encodeURIComponent(val(x));

export interface AnalysisZone{readonly zone:number;readonly quadrant:string|null;readonly code:string;}
export interface NormalizedFields{
 readonly startZone:AnalysisZone|null;readonly endZone:AnalysisZone|null;
 readonly contactZone:AnalysisZone|null;readonly setTarget:AnalysisZone|null;
 readonly tempo:string;readonly attackTempo:string;readonly combo:string;readonly setterCall:string;
 readonly direction:string;readonly blockers:string;readonly serveType:string;readonly subtype:string;
 readonly receivedServeType:string;readonly dvSetType:string;readonly attackCode:string;
 readonly endCone:string;readonly specialCode:string;readonly blockTargetNumber:string;
 readonly dvHitType?:string;readonly dvInputCode?:string;readonly dvInputSubtype?:string;
 readonly dvInputPlayers?:string;readonly customCode?:string;readonly dvImportedAway?:boolean;
 readonly startCoordinate:unknown;readonly endCoordinate:unknown;readonly contactCoordinate:unknown;
}
export interface NormalizedContact{
 readonly key:string;readonly rallyKey:string;readonly matchId:string;
 readonly set:number;readonly rallyIndex:number;readonly actionIndex:number;
 readonly nativeId:string|null;readonly team:Team|null;
 readonly code:string;readonly skill:Skill|null;readonly skillRaw:string;
 readonly evaluation:Evaluation|null;readonly evaluationRaw:string;
 readonly player:string|null;readonly playerNumberSnapshot?:string;readonly fields:NormalizedFields;readonly video:boolean;
 readonly scoutMs:number|null;
 readonly source:Readonly<{matchId:string;setIndex:number;rallyIndex:number;actionIndex:number;stableId:boolean}>;
 possessionKey?:string;
}
export interface NormalizedPossession{
 readonly key:string;readonly rallyKey:string;readonly team:Team;
 readonly contacts:NormalizedContact[];readonly set:number;readonly rotation:number|null;
 readonly serving:Team|null;readonly winner:Team|null;
}
export interface NormalizedRally{
 readonly key:string;readonly matchId:string;readonly set:number;readonly index:number;
 readonly nativeId:string|null;readonly serving:Team|null;readonly winner:Team|null;
 readonly closed:boolean;readonly ownRotation:number|null;readonly rivalRotation:number|null;
 readonly contacts:NormalizedContact[];readonly possessions:NormalizedPossession[];
 readonly scoreBefore:unknown;readonly scoreAfter:unknown;
 readonly provenance:Readonly<{setIndex:number;rallyIndex:number;stableId:boolean}>;
}
export interface NormalizedChain{
 readonly key:string;readonly team:Team;readonly rallyKey:string;readonly possessionKey:string;
 readonly rotation:number|null;readonly setter:NormalizedContact;readonly attack:NormalizedContact|null;
 readonly reception:NormalizedContact|null;readonly target:AnalysisZone|null;
 readonly tempo:string;readonly combo:string;readonly explicitTarget:boolean;
}
export interface NormalizationIssue{
 readonly type:string;readonly key?:string;readonly set?:number;readonly index?:number;
 readonly field?:string;readonly message:string;
}
export interface NormalizedAnalysis extends SearchData{
 readonly version:'19.3.8';readonly matchId:string;
 readonly rallies:NormalizedRally[];readonly contacts:NormalizedContact[];
 readonly possessions:NormalizedPossession[];readonly chains:NormalizedChain[];
 readonly issues:NormalizationIssue[];
 readonly count:Readonly<{rallies:number;closed:number;contacts:number;possessions:number;chains:number}>;
}

/** Rotation used in the analysis is not necessarily the setter's position.
 * DVW native imports preserve the source setter positions in rotationBefore.
 * Native own lineups can establish the position only from historical snapshots.
 * Rival role snapshots are not guaranteed to rotate with the rival lineup. */
export type AnalysisRotationBasis='recorded'|'setter';
const analysisPositions=['p1','p2','p3','p4','p5','p6'] as const;
export function createAnalysisRotationSelector(data:Pick<NormalizedAnalysis,'rallies'>,side:Team,basis:AnalysisRotationBasis='recorded',match?:unknown){
 if(!isTeam(side)||!['recorded','setter'].includes(basis))throw Error('Base de rotación inválida');
 const m=asRecord(match);
 if(basis==='setter'&&(!m||data.rallies.some(r=>r.matchId!==val(m.id))))throw Error('La posición del colocador requiere el mismo partido normalizado');
 const imported=asRecord(m?.dvImport)?.schema==='vc-dvw-native/1';
 return (r:NormalizedRally):Rotation|null=>{
  const recorded=side==='ours'?r.ownRotation:r.rivalRotation;
  if(basis==='recorded')return isRotation(recorded)?recorded:null;
  if(!m||r.matchId!==val(m.id))return null;
  const set=asRecord(asList(m.sets)[r.provenance.setIndex]),raw=asRecord(asList(set?.rallies)[r.provenance.rallyIndex]);
  if(!raw||(r.nativeId!==null&&val(raw.id)!==r.nativeId))return null;
  const rawRotation=Number(raw[side==='ours'?'rotationBefore':'opponentRotationBefore']);
  if((isRotation(rawRotation)?rawRotation:null)!==recorded)return null;
  if(imported)return isRotation(recorded)?recorded:null;
  if(side==='opponent')return null;
  const roles=asRecord(asRecord(raw.lineupRolesBefore)?.[side]),base=asRecord(asRecord(raw.baseLineupBefore)?.[side]),effective=asRecord(asRecord(raw.lineupBefore)?.[side]);
  if(!roles||!base||!effective)return null;
  const ids=analysisPositions.map(p=>typeof base[p]==='number'||typeof base[p]==='string'?val(base[p]):'');
  if(ids.some(id=>!id||id==='0')||new Set(ids).size!==6||analysisPositions.some(p=>!val(roles[p])))return null;
  const setters=analysisPositions.filter(p=>/^(colocador(?:a)?|setter)$/i.test(val(roles[p])));
  if(setters.length!==1||val(base[setters[0]])!==val(effective[setters[0]]))return null;
  return (analysisPositions.indexOf(setters[0])+1) as Rotation;
 };
}

/** Historical effective lineup only: never use the present roster or base lineup
 * to fill missing positions (libero replacements can differ from the base). */
export interface LineupCondition {team:Team;player:string;position?:Rotation;}
export function createHistoricalLineupSelector(data:Pick<NormalizedAnalysis,'rallies'>,match:unknown){
 const m=asRecord(match);
 if(!m||data.rallies.some(r=>r.matchId!==val(m.id)))throw Error('La alineación requiere el mismo partido normalizado');
 const cache=new Map<NormalizedRally,Record<Team,readonly (string|null)[]>>();
 return (r:NormalizedRally,side:Team):readonly (string|null)[]=>{
  if(!isTeam(side))throw Error('Equipo inválido');
  let row=cache.get(r);
  if(!row){
   const raw=asRecord(asList(asRecord(asList(m.sets)[r.provenance.setIndex])?.rallies)[r.provenance.rallyIndex]);
   const valid=raw&&r.matchId===val(m.id)&&(r.nativeId===null||val(raw.id)===r.nativeId);
   const lineup=valid?asRecord(raw.lineupBefore):null;
   const read=(t:Team)=>{const positions=asRecord(lineup?.[t]);const ids=analysisPositions.map(p=>{const x=positions?.[p];return t==='ours'?(typeof x==='number'&&Number.isSafeInteger(x)&&x>0||typeof x==='string'&&/^\d+$/.test(x)&&Number.isSafeInteger(Number(x))&&Number(x)>0?String(Number(x)):null):typeof x==='string'&&x.trim()?x.trim():null;});
    // Duplicate identities cannot establish a unique position.
    return ids.map(id=>id!==null&&ids.filter(x=>x===id).length===1?id:null);};
   row={ours:read('ours'),opponent:read('opponent')};cache.set(r,row);
  }
  return row[side];
 };
}
export function createLineupMatcher(data:Pick<NormalizedAnalysis,'rallies'>,match:unknown,conditions:readonly LineupCondition[]){
 if(!Array.isArray(conditions)||conditions.length>12||conditions.some(c=>!c||!isTeam(c.team)||typeof c.player!=='string'||!c.player.trim()||c.position!==undefined&&!isRotation(c.position)))throw Error('Filtro de alineación inválido');
 const read=createHistoricalLineupSelector(data,match);
 return (r:NormalizedRally):'match'|'excluded'|'unknown'=>{
  let unknown=false;
  for(const c of conditions){const slots=read(r,c.team),index=slots.indexOf(c.player);
   if(c.position!==undefined){const actual=slots[c.position-1];if(actual===null)unknown=true;else if(actual!==c.player)return 'excluded';}
   else if(index<0){if(slots.includes(null))unknown=true;else return 'excluded';}
  }
  return unknown?'unknown':'match';
 };
}
/** DV4 §9.5 score context. Evaluate the historical score before the rally.
 * Range uses the leading score; Both additionally requires both to reach the lower bound.
 * The manual explicitly adjusts the starting point in set five, not the ending point.
 * No missing score is converted to 0–0. */
export const SCORE_DEVIATIONS=['none','tied','both','1','2','3','4','+1','+2','+3','+4','+5','-1','-2','-3','-4','-5','±1','±2','±3'] as const;
export type ScoreDeviation=typeof SCORE_DEVIATIONS[number];
export interface ScoreContextFilter {from?:number;to?:number;deviation:ScoreDeviation;}
export function createScoreContextMatcher(reference:Team,filter:ScoreContextFilter){
 const point=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;
 if(!isTeam(reference)||!filter||!SCORE_DEVIATIONS.includes(filter.deviation)||filter.from!==undefined&&!point(filter.from)||filter.to!==undefined&&!point(filter.to)||filter.from!==undefined&&filter.to!==undefined&&filter.from>filter.to||filter.deviation==='both'&&filter.from===undefined)throw Error('Filtro de marcador inválido');
 const read=(raw:unknown)=>{const s=asRecord(raw);return s&&point(s.us)&&point(s.opponent)?{us:s.us,opponent:s.opponent}:null;};
 return (r:NormalizedRally):'match'|'excluded'|'unknown'=>{
  const {from,to,deviation}=filter;if(from===undefined&&to===undefined&&deviation==='none')return 'match';
  const score=read(r.scoreBefore);if(!score)return 'unknown';
  // When an after-score exists, refuse inconsistent snapshots (including synthesized 0–0 pairs).
  if(r.closed&&r.scoreAfter!==null&&r.scoreAfter!==undefined){const after=read(r.scoreAfter);if(!after||after.us!==score.us+Number(r.winner==='ours')||after.opponent!==score.opponent+Number(r.winner==='opponent'))return 'unknown';}
  const start=from!==undefined&&from>=16&&r.set===5?from-10:from;
  const lead=Math.max(score.us,score.opponent),diff=reference==='ours'?score.us-score.opponent:score.opponent-score.us;
  if(start!==undefined&&(deviation==='both'?Math.min(score.us,score.opponent):lead)<start||to!==undefined&&lead>to)return 'excluded';
  if(deviation==='none'||deviation==='both')return 'match';
  if(deviation==='tied')return diff===0?'match':'excluded';
  if(deviation.startsWith('±'))return Math.abs(diff)<=Number(deviation.slice(1))?'match':'excluded';
  if(deviation.startsWith('+')||deviation.startsWith('-'))return diff===Number(deviation)?'match':'excluded';
  return Math.abs(diff)===Number(deviation)?'match':'excluded';
 };
}
export function normalizeAnalysisZone(value:unknown):AnalysisZone|null{
 const match=val(value).toUpperCase().match(/^Z?([1-9])([ABCD])?$/);
 return match?{zone:Number(match[1]),quadrant:match[2]||null,code:'Z'+match[1]+(match[2]||'')}:null;
}
const getPlayer=(a:Record<string,unknown>)=>val(a.playerNameSnapshot||a.playerLabel||
 a.playerNumberSnapshot||a.playerId||a.playerNumber);

/** Exact projection parity with historical VC_DATA_ENGINE_1938.normalize. */
export function normalizeAnalysisMatch(match:unknown):NormalizedAnalysis{
 const issues:NormalizationIssue[]=[],rallies:NormalizedRally[]=[],contacts:NormalizedContact[]=[],
  possessions:NormalizedPossession[]=[],chains:NormalizedChain[]=[];
 const m=asRecord(match),matchId=val(m?.id),setKeys=new Set<number>();
 const importedAway=asRecord(m?.dvImport)?.schema==='vc-dvw-native/1'&&asRecord(m?.dvImport)?.ownSide==='away';
 for(const [si,rawSet] of asList(m?.sets).entries()){
  const set=asRecord(rawSet),setNumber=Number(set?.number);
  const setId=Number.isInteger(setNumber)&&setNumber>0?setNumber:si+1;
  if(setKeys.has(setId))issues.push({type:'duplicate-set',set:setId,message:'Número de set duplicado'});
  setKeys.add(setId);
  const rallyIds=new Set<string>();
  for(const [ri,rawRally] of asList(set?.rallies).entries()){
   if(!rawRally)continue;
   const raw=asRecord(rawRally)||{};
   const nativeRallyId=present(raw.id)?val(raw.id):null;
   if(nativeRallyId&&rallyIds.has(nativeRallyId))
    issues.push({type:'duplicate-rally',set:setId,index:ri+1,message:'Identificador de rally repetido'});
   if(nativeRallyId)rallyIds.add(nativeRallyId);
   const key=[idPart(matchId),setId,nativeRallyId?'id:'+idPart(nativeRallyId):'pos:'+ri].join('|');
   const serving=isTeam(raw.servingBefore)?raw.servingBefore:null,
    winner=isTeam(raw.winner)?raw.winner:null;
   const ownRotation=Number(raw.rotationBefore),rivalRotation=Number(raw.opponentRotationBefore);
   const rally:NormalizedRally={key,matchId,set:setId,index:ri+1,nativeId:nativeRallyId,
    serving,winner,closed:!!winner,
    ownRotation:Number.isInteger(ownRotation)&&ownRotation>=1&&ownRotation<=6?ownRotation:null,
    rivalRotation:Number.isInteger(rivalRotation)&&rivalRotation>=1&&rivalRotation<=6?rivalRotation:null,
    contacts:[],possessions:[],scoreBefore:raw.scoreBefore||null,scoreAfter:raw.scoreAfter||null,
    provenance:{setIndex:si,rallyIndex:ri,stableId:!!nativeRallyId}};
   if(!winner)issues.push({type:'unknown-winner',key,message:'Ganador de rally sin registrar'});
   if(!serving)issues.push({type:'unknown-serve',key,message:'Equipo al saque no identificado'});
   const actionIds=new Set<string>();
   for(const [ai,rawAction] of asList(raw.actions).entries()){
    if(!rawAction)continue;
    const a=asRecord(rawAction)||{},t=isTeam(a.team)?a.team:null,
     skill=val(a.skill).toUpperCase(),evaluation=val(a.evaluation);
    const actionId=present(a.id)?val(a.id):null;
    if(actionId&&actionIds.has(actionId))
     issues.push({type:'duplicate-action',key,index:ai,message:'Acción duplicada dentro del rally'});
    if(actionId)actionIds.add(actionId);
    const fields:NormalizedFields={
     startZone:normalizeAnalysisZone(a.startZone),endZone:normalizeAnalysisZone(a.endZone),
     contactZone:normalizeAnalysisZone(a.contactZone),setTarget:normalizeAnalysisZone(a.setTarget),
     tempo:val(a.setTempo),attackTempo:val(a.attackTempo),combo:val(a.attackCombo),
     setterCall:val(a.setterCall),direction:val(a.attackDirection),
     blockers:present(a.blockers)?val(a.blockers):'',serveType:val(a.serveType),
     subtype:val(a.skillSubtype),receivedServeType:val(a.receivedServeType),
     dvSetType:val(a.dvSetType),attackCode:val(a.attackCode),endCone:val(a.endCone),
     specialCode:val(a.specialCode),blockTargetNumber:val(a.blockTargetNumber),
     ...(present(a.dvHitType)?{dvHitType:val(a.dvHitType)}:{}),
     ...(present(a.dvInputCode)?{dvInputCode:val(a.dvInputCode)}:{}),
     ...(present(a.dvInputSubtype)?{dvInputSubtype:val(a.dvInputSubtype)}:{}),
     ...(present(a.dvInputPlayers)?{dvInputPlayers:val(a.dvInputPlayers)}:{}),
     ...(present(a.customCode)?{customCode:val(a.customCode)}:{}),
     ...(importedAway&&present(a.dvSourceLine)?{dvImportedAway:true}:{}),
     startCoordinate:present(a.startCoordinate)?a.startCoordinate:null,
     endCoordinate:present(a.endCoordinate)?a.endCoordinate:null,
     contactCoordinate:present(a.contactCoordinate)?a.contactCoordinate:null
    };
    const videoFields=['videoTime','videoTimestamp','liveVideoTime','videoAction'];
    const video=videoFields.some(field=>present(a[field])&&Number.isFinite(Number(a[field]))&&Number(a[field])>=0);
    const contact:NormalizedContact={
     key:key+'|'+(actionId?'id:'+idPart(actionId):'pos:'+ai),rallyKey:key,matchId,set:setId,
     rallyIndex:ri+1,actionIndex:ai,nativeId:actionId,team:t,code:val(a.code),
     skill:SKILLS.has(skill)?skill as Skill:null,skillRaw:skill,
     evaluation:EVALS.has(evaluation)?evaluation as Evaluation:null,
     evaluationRaw:evaluation,player:getPlayer(a)||null,
     ...(present(a.playerNumberSnapshot)?{playerNumberSnapshot:val(a.playerNumberSnapshot)}:{}),fields,video,
     scoutMs:Number.isFinite(Number(a.scoutMs))&&present(a.scoutMs)?Number(a.scoutMs):null,
     source:{matchId,setIndex:si,rallyIndex:ri,actionIndex:ai,stableId:!!actionId}
    };
    if(!t)issues.push({type:'unknown-team',key:contact.key,message:'Acción sin equipo identificado'});
    if(!contact.skill)issues.push({type:'unknown-skill',key:contact.key,message:'Fundamento desconocido'});
    if(evaluation&&!contact.evaluation)
     issues.push({type:'unknown-evaluation',key:contact.key,message:'Valoración no reconocida'});
    for(const field of ['startZone','endZone','contactZone','setTarget'] as const)
     if(present(a[field])&&!fields[field])
      issues.push({type:'invalid-zone',key:contact.key,field,message:'Zona no reconocida'});
    contacts.push(contact);rally.contacts.push(contact);
   }
   let group:NormalizedPossession|null=null;
   for(const contact of rally.contacts){
    if(!group||!contact.team||group.team!==contact.team){
     if(!contact.team){group=null;continue;}
     group={key:rally.key+'|pos:'+rally.possessions.length,rallyKey:rally.key,team:contact.team,
      contacts:[],set:rally.set,rotation:contact.team==='ours'?rally.ownRotation:rally.rivalRotation,
      serving:rally.serving,winner:rally.winner};
     rally.possessions.push(group);possessions.push(group);
    }
    group.contacts.push(contact);contact.possessionKey=group.key;
   }
   for(const possession of rally.possessions){
    for(const [pi,contact] of possession.contacts.entries()){
     if(contact.skill!=='E')continue;
     let attack:NormalizedContact|null=null,reception:NormalizedContact|null=null;
     for(let i=pi+1;i<possession.contacts.length;i++){
      const next=possession.contacts[i];if(next.skill==='E')break;
      if(next.skill==='A'){attack=next;break;}
     }
     for(let i=pi-1;i>=0;i--)if(possession.contacts[i].skill==='R'){
      reception=possession.contacts[i];break;
     }
     chains.push({key:contact.key,team:possession.team,rallyKey:rally.key,
      possessionKey:possession.key,rotation:possession.rotation,setter:contact,
      attack,reception,target:contact.fields.setTarget,tempo:contact.fields.tempo,
      combo:contact.fields.combo||attack?.fields.combo||'',
      explicitTarget:!!contact.fields.setTarget});
    }
   }
   rallies.push(rally);
  }
 }
 return {version:'19.3.8',matchId,rallies,contacts,possessions,chains,issues,
  count:{rallies:rallies.length,closed:rallies.filter(r=>r.closed).length,
   contacts:contacts.length,possessions:possessions.length,chains:chains.length}};
}
