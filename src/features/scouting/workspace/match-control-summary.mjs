/** Read-only projection of recorded set details; do not infer missing rallies. */
export function observedSetDuration(set){
 if(Number.isInteger(set?.manualDurationMinutes)&&set.manualDurationMinutes>=0&&set.manualDurationMinutes<=240)return set.manualDurationMinutes;
 const ms=Date.parse(set?.endedAt)-Date.parse(set?.startedAt);
 return Number.isFinite(ms)&&ms>=0?Math.round(ms/60000):null;
}
export function observedPartials(set){
 const targets=Number(set?.number)===5?[8]:[8,16,21],result=[];
 for(const target of targets){const score=(Array.isArray(set?.rallies)?set.rallies:[]).map(r=>r?.scoreAfter).find(s=>Number.isInteger(s?.us)&&Number.isInteger(s?.opponent)&&s.us>=0&&s.opponent>=0&&Math.max(s.us,s.opponent)===target);
  if(score)result.push({at:target,us:score.us,opponent:score.opponent});
 }return result;
}
export function matchManagementAvailability(match,set,ready){
 const native=!!match&&!!set&&!match.dvImport,live=native&&match.status!=='finished',pending=!!match?.liveRally?.actions?.length;
 const won=(Array.isArray(match?.sets)?match.sets:[]).reduce((a,s)=>{if(s?.finished&&Number.isInteger(s.scoreUs)&&Number.isInteger(s.scoreOpponent)&&s.scoreUs!==s.scoreOpponent){if(s.scoreUs>s.scoreOpponent)a[0]++;else a[1]++;}return a;},[0,0]);
 return {finishset:live&&ready&&!pending, newset:live&&!!set.finished&&!pending&&!match.resultComplete&&Math.max(...won)<3, result:native&&!pending, verify:!!match};
}
