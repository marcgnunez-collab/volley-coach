/** V21.25.2 · Shared, read-only gate for matches using the professional sheet. */
const POS=Object.freeze(['p1','p2','p3','p4','p5','p6']);
const numberOf=value=>Number(String(value??'').match(/^#?\s*(\d{1,2})(?:\D|$)/)?.[1])||0;
const validRotation=value=>Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=6;
const started=set=>!!(set&&(Number(set.scoreUs)||Number(set.scoreOpponent)||(Array.isArray(set.rallies)&&set.rallies.length)));
const blocked=reason=>Object.freeze({ready:false,reason});
const ready=legacy=>Object.freeze({ready:true,legacy,reason:''});
export function matchStartGate(match,set){
 if(!match)return blocked('No hay un partido activo.');
 if(match.dvImport||!match.scoutSheet)return ready(true);
 if(!set)return blocked('No hay un set activo.');
 if(started(set))return ready(true);
 const snap=match.workflow?.setLineups?.[String(set.number??match.currentSet)];
 if(!snap)return blocked('Confirma Starting Players antes de iniciar el scouting.');
 const own=POS.map(p=>Number(snap.baseLineup?.ours?.[p]));
 if(own.some(v=>!Number.isInteger(v)||v<=0)||new Set(own).size!==6)return blocked('Completa los seis jugadores locales.');
 const rival=POS.map(p=>numberOf(snap.baseLineup?.opponent?.[p]));
 if(rival.some(v=>!v)||new Set(rival).size!==6)return blocked('Completa los seis jugadores rivales.');
 if(!['ours','opponent'].includes(match.servingTeam))return blocked('Confirma el equipo que inicia al saque.');
 if(!validRotation(snap.rotationNo)||!validRotation(snap.opponentRotationNo))return blocked('Confirma los colocadores de ambos equipos.');
 return ready(false);
}
