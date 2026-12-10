/** DV4 2.5.3: reconstruct positions from successive service turns.
 * Pure projection. A side-out advances the serving team P2 -> P1.
 * Never writes a lineup, rally or inferred contact. */
const teams=['ours','opponent'];
const validTeam=t=>teams.includes(t);
const number=v=>/^\d{1,2}$/.test(String(v??''))&&Number(v)>0?Number(v):null;
const score=(s,u,o)=>s?.us===u&&s?.opponent===o;
const rotation=v=>Number.isInteger(v)&&v>=1&&v<=6;
const nextRotation=(r,n)=>(r-1-n%6+6)%6+1;
export function reconstructLineup(m,set,team,manual={}){
 const result={team,turns:[],initial:null,current:null,known:0,errors:[]};
 const fail=msg=>{result.errors.push(msg);return result;};
 if(!validTeam(team)||!m||!set||!Array.isArray(set.rallies)||!Number.isInteger(set.number))return fail('Set o equipo no válido.');
 const events=[...(m.events||[]),...(m.workflow?.events||[])];
 if(events.some(e=>Number(e.setNumber)===set.number&&e.team===team&&['substitution','rotation','lineup'].includes(e.type)))return fail('Hay cambios de alineación en este set. No se puede reconstruir un único seis inicial con seguridad.');
 const rallies=set.rallies,live=set.number===m.currentSet&&!set.finished&&m.status!=='finished';
 let server=rallies[0]?.servingBefore??(live?m.servingTeam:null),u=0,o=0;
 if(!validTeam(server))return fail('Falta el equipo que empezó al saque.');
 const offsets={ours:0,opponent:0};let active=null;const ids=new Set(),baseRot={ours:null,opponent:null};
 const observed=(actions,label)=>{
  if(!Array.isArray(actions)){result.errors.push('Contactos no válidos: '+label);return;}
  const serves=actions.filter(a=>a?.skill==='S');if(serves.length>1||serves.some(a=>a.team!==server)){result.errors.push('Saque incoherente: '+label);return;}
  if(server!==team)return;
  if(!active||active.offset!==offsets[team]){active={offset:offsets[team],position:offsets[team]%6+1,key:label,score:`${u}-${o}`,observations:[],rallies:0};result.turns.push(active);}
  active.rallies++;
  if(serves.length){const a=serves[0],n=number(a.playerNumberSnapshot);if(!n||a.dvAutomaticSet||a.inferred===true){result.errors.push('Dorsal de saque no verificable: '+label);return;}active.observations.push(n);}
 };
 for(const r of rallies){
  const key=String(r?.id??'');if(!key||ids.has(key)||r.setNumber!==set.number||r.servingBefore!==server||!validTeam(r.winner)||!score(r.scoreBefore,u,o))return fail('Secuencia de rallies o marcador incoherente.');ids.add(key);
  for(const [t,k] of [['ours','rotationBefore'],['opponent','opponentRotationBefore']]){const v=r[k];if(!rotation(v))return fail('Falta una rotación histórica verificable.');if(baseRot[t]===null)baseRot[t]=v;else if(v!==nextRotation(baseRot[t],offsets[t]))return fail('Se detecta una corrección de rotación o una secuencia incompatible.');}
  observed(r.actions,'rally:'+key);
  if(r.winner==='ours')u++;else o++;
  if(!score(r.scoreAfter,u,o))return fail('Marcador posterior incoherente.');
  if(r.winner!==server)offsets[r.winner]++;
  server=r.winner;
 }
 if(set.scoreUs!==u||set.scoreOpponent!==o)return fail('El marcador del set no coincide con los rallies.');
 if(live){if(m.servingTeam!==server)return fail('El saque actual no coincide con el historial.');
  for(const [t,k] of [['ours','rotationNo'],['opponent','opponentRotationNo']])if(baseRot[t]!==null&&m[k]!==nextRotation(baseRot[t],offsets[t]))return fail('La rotación actual no coincide con el historial.');
  // Allow the analyst to enter the current observed server, even before coding a contact.
  observed(m.liveRally?.actions,'live:'+String(m.liveRally?.id??''));
 }
 const slots=Array(6).fill(null);
 for(const turn of result.turns){const unique=[...new Set(turn.observations)];const entered=Object.hasOwn(manual,turn.key)?manual[turn.key]:'';const n=entered===''?null:number(entered);
  if(unique.length>1||entered!==''&&!n||unique.length&&n&&unique[0]!==n){result.errors.push('Dorsales incompatibles en turno '+(turn.offset+1));continue;}
  turn.number=unique[0]??n;turn.source=unique.length?'scouting':n?'manual':'sin dato';
  const i=turn.position-1;if(!turn.number)continue;
  if(slots[i]!==null&&slots[i]!==turn.number)result.errors.push('Distintos sacadores para P'+turn.position+' inicial.');else slots[i]=turn.number;
 }
 result.known=slots.filter(n=>n!==null).length;
 const nums=slots.filter(n=>n!==null);if(new Set(nums).size!==nums.length)result.errors.push('Un dorsal ocupa varias posiciones iniciales.');
 result.partial=slots;
 if(result.errors.length||result.known!==6)return result;
 result.initial=slots;const shift=offsets[team]%6;result.current=slots.slice(shift).concat(slots.slice(0,shift));return result;
}
