/** DV4 §9.5.13: a chronological, read-only view over the canonical projection.
 * Reuses historical player identity and the shared formula profile. */
import {asRecord,asList,type Team} from '../../domain/model';
import {identifyScoutingPlayer} from '../../shared/scouting-player-identity';
import {defaultFormulaProfile,evaluateFormulaProfile,formatFormulaIndex,type FormulaProfile} from '../../domain/dv-formula-profile';
import {createHistoricalLineupSelector,type NormalizedAnalysis,type NormalizedContact} from './analysis-normalizer';
export const LAST_HIT_SKILLS=['S','R','A','B','D'] as const;
type Skill=typeof LAST_HIT_SKILLS[number];
type Identity=ReturnType<typeof identifyScoutingPlayer>;
type Bucket=Record<Skill,NormalizedContact[]>;
const bucket=():Bucket=>({S:[],R:[],A:[],B:[],D:[]});
const label=(p:Identity)=>[p.number===null?'':'#'+p.number,p.name].filter(Boolean).join(' ')||p.key;
export function lastHits(model:NormalizedAnalysis,contacts:readonly NormalizedContact[],match:unknown,team:Team,formulas?:FormulaProfile){
 const m=asRecord(match);if(!m||String(m.id??'').trim()!==model.matchId||!['ours','opponent'].includes(team))throw Error('Contexto de últimas acciones inválido');
 const players=new Map<string,{who:Identity;skills:Bucket}>(),total=bucket(),identities=new Map<NormalizedContact,Identity>();
 const profile=formulas??defaultFormulaProfile();
 // Build the historical player list from the whole match, not only the selected set.
 for(const c of model.contacts){if(c.team!==team)continue;
  const a=asRecord(asList(asRecord(asList(asRecord(asList(m.sets)[c.source.setIndex])?.rallies)[c.source.rallyIndex])?.actions)[c.source.actionIndex]);
  if(!a||a.team!==team||String(a.skill??'').trim().toUpperCase()!==c.skillRaw||String(a.evaluation??'').trim()!==c.evaluationRaw||String(a.id??'').trim()!==String(c.nativeId??''))continue;
  const who=identifyScoutingPlayer(a,team);if(!who.identified)continue;
  identities.set(c,who);const old=players.get(who.key);if(!old)players.set(who.key,{who:{...who},skills:bucket()});else{if(who.name)old.who.name=who.name;if(who.number!==null)old.who.number=who.number;}
 }
 // Explicit imported roster and historical lineups can establish players without hits.
 // Do not use the current club roster, or merge two stable IDs by name/dorsal.
 const add=(who:Identity)=>{if(!who.identified||players.has(who.key))return;
  if(team==='opponent'&&who.number!==null&&[...players.values()].some(p=>p.who.number===who.number))return;
  players.set(who.key,{who,skills:bucket()});};
 const imported=asRecord(m.dvImport);
 if(team==='ours'){
  for(const raw of asList(imported?.nativeRoster)){const p=asRecord(raw);if(p)add(identifyScoutingPlayer({playerId:p.id,playerNumberSnapshot:p.number,playerNameSnapshot:p.name},team));}
 }else if(imported?.ownSide==='home'||imported?.ownSide==='away'){
  const side=imported.ownSide==='home'?'away':'home';for(const raw of asList(imported.players)){const p=asRecord(raw);if(p?.side===side)add(identifyScoutingPlayer({playerNumberSnapshot:p.number,playerNameSnapshot:[p.name,p.surname].filter(x=>typeof x==='string').join(' ')},team));}
 }
 const lineup=createHistoricalLineupSelector(model,m);for(const r of model.rallies)for(const id of lineup(r,team))if(id!==null)add(identifyScoutingPlayer(team==='ours'?{playerId:id,playerNameSnapshot:'Jugador '+id}:{playerLabel:id},team));
 let unidentified=0;
 // Canonical source order, not clock or lexicographic IDs; keep unknown grades in the four slots.
 const selected=new Set(contacts);for(const c of model.contacts){if(!selected.has(c)||c.team!==team||!LAST_HIT_SKILLS.includes(c.skill as Skill))continue;const s=c.skill as Skill;total[s].push(c);const who=identities.get(c);if(who)players.get(who.key)!.skills[s].push(c);else unidentified++;}
 const cells=(b:Bucket)=>LAST_HIT_SKILLS.map(skill=>{const rows=b[skill],stats=evaluateFormulaProfile(rows,skill,profile);return {skill,total:stats.recorded,rated:stats.rated,index:formatFormulaIndex(stats.index,profile.format),efficiency:stats.efficiencyPct,hits:rows.slice(-4).map(c=>({key:c.key,rallyKey:c.rallyKey,set:c.set,rally:c.rallyIndex,evaluation:c.evaluation,code:c.code}))};});
 const labels=new Map<string,number>();for(const {who} of players.values())labels.set(label(who),(labels.get(label(who))??0)+1);
 const rows=[...players.values()].sort((a,b)=>(a.who.number===null?Infinity:Number(a.who.number))-(b.who.number===null?Infinity:Number(b.who.number))||label(a.who).localeCompare(label(b.who),'es',{numeric:true})||a.who.key.localeCompare(b.who.key)).map(({who,skills})=>({key:who.key,label:label(who)+(labels.get(label(who))!>1?' ['+who.key+']':''),cells:cells(skills)}));
 // DV4 §2.3.4.2/2.3.4.4: the profile can hide the index or the efficiency in analyses.
 return {team:cells(total),rows,unidentified,hideIndex:profile.hideIndex,hideEfficiency:profile.hideEfficiency};
}
