/** DV4 §9.5.14 — chronological rally rows, using the canonical analysis sample.
 * Team/rotation filters choose rallies, never remove the other team's contacts. */
import {asRecord,asList} from '../../domain/model';
import type {NormalizedAnalysis,NormalizedRally} from './analysis-normalizer';
const readScore=(raw:unknown)=>{
 const s=asRecord(raw),valid=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
 return s&&valid(s.us)&&valid(s.opponent)?{us:s.us,opponent:s.opponent}:null;
};
export function actionDetails(model:NormalizedAnalysis,selected:readonly NormalizedRally[],match:unknown){
 const m=asRecord(match);if(!m||String(m.id??'').trim()!==model.matchId)throw Error('Contexto de detalle inválido');
 const sample=new Set(selected),counts=new Map<string,number>();
 for(const r of model.rallies)counts.set(r.key,(counts.get(r.key)??0)+1);
 const rows=model.rallies.filter(r=>r.closed&&sample.has(r)).map(r=>{
  const before=readScore(r.scoreBefore),after=readScore(r.scoreAfter);
  const inconsistent=!!(before&&after&&(after.us!==before.us+Number(r.winner==='ours')||after.opponent!==before.opponent+Number(r.winner==='opponent')));
  const raw=asRecord(asList(asRecord(asList(m.sets)[r.provenance.setIndex])?.rallies)[r.provenance.rallyIndex]);
  const sameRally=raw&&String(raw.id??'').trim()===String(r.nativeId??'');
  return {rally:r,scoreBefore:before,scoreAfter:after,inconsistent,selectable:counts.get(r.key)===1,
   contacts:r.contacts.map(c=>{
    const a=sameRally?asRecord(asList(raw.actions)[c.source.actionIndex]):null;
    const same=a&&String(a.id??'').trim()===String(c.nativeId??'')&&a.team===c.team&&String(a.skill??'').trim().toUpperCase()===c.skillRaw&&String(a.evaluation??'').trim()===c.evaluationRaw&&String(a.code??'').trim()===c.code;
    const dv=same&&typeof a.dvInputCode==='string'?a.dvInputCode.trim():'';
    return {code:dv||c.code,source:dv?'DV':'native',team:c.team,skill:c.skill,skillRaw:c.skillRaw,evaluation:c.evaluation,evaluationRaw:c.evaluationRaw,player:c.player,video:c.video};
   })};
 });
 return {rows,columns:rows.reduce((n,r)=>Math.max(n,r.contacts.length),0),contacts:rows.reduce((n,r)=>n+r.contacts.length,0),missingScores:rows.filter(r=>!r.scoreAfter).length,inconsistentScores:rows.filter(r=>r.inconsistent).length,ambiguous:rows.filter(r=>!r.selectable).length};
}
