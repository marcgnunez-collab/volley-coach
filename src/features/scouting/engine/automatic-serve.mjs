/** DV4 Professional 2.5.2: an optional draft after End Rally, never a contact. */
export const serveModes=Object.freeze(['off','number','serve']);
const side=v=>v==='ours'||v==='opponent';
const number=v=>/^(?:0?[1-9]|[1-9][0-9])$/.test(String(v??''))?Number(v):null;
const pos=['p1','p2','p3','p4','p5','p6'];
export function serveSnapshot(m,set,players,team){
 if(!m?.id||!set||!team||team==='equipo'||m.dvImport||!side(m.servingTeam)||!Array.isArray(set.rallies)||!Array.isArray(m.liveRally?.actions))return null;
 const own=m.servingTeam==='ours',lineup=m.lineup?.[m.servingTeam]||{},id=lineup.p1;
 const roster=Array.isArray(players)?players:[];
 const resolve=x=>{if(x==null||String(x).trim()==='')return null;if(own){const rows=roster.filter(p=>String(p.id)===String(x));return rows.length===1?number(rows[0].number):null;}return number(String(x??'').match(/^#?\s*(\d{1,2})(?:\s|$)/)?.[1]);};
 const nums=pos.map(p=>resolve(lineup[p]));let dorsal=resolve(id);
 if(dorsal===null||nums.filter(n=>n===dorsal).length!==1||own&&roster.filter(p=>number(p.number)===dorsal).length!==1)dorsal=null;
 // A libero is not a legal server under the DV4 default indoor rules.
 if(own&&[m.libero?.playerId,m.libero?.secondPlayerId,m.libero?.activePlayerId].some(x=>x!=null&&String(x)===String(id)))dorsal=null;
 const last=set.rallies.at(-1),us=set.scoreUs,op=set.scoreOpponent;
 if(![us,op].every(x=>Number.isSafeInteger(x)&&x>=0))return null;
 return {team:String(team),match:String(m.id),set:String(set.number),count:set.rallies.length,last:String(last?.id??''),winner:last?.winner,us,op,server:m.servingTeam,number:dorsal,rotation:m.rotationNo,opponentRotation:m.opponentRotationNo,live:String(m.liveRally.id??''),pending:m.liveRally.actions.length,closed:m.status==='finished'||!!set.finished};
}
export function serveDraft(s,mode){if(!s||s.closed||s.pending||!s.number||!side(s.server)||!serveModes.includes(mode)||mode==='off')return null;return (s.server==='opponent'?'a':'*')+String(s.number).padStart(2,'0')+(mode==='serve'?'S':'');}
export function afterRally(before,after,winner,mode){
 if(!before||!after||before.closed||!side(winner)||['team','match','set'].some(k=>before[k]!==after[k])||after.count!==before.count+1||!after.last||after.last===before.last||after.winner!==winner||after.server!==winner||after.us!==before.us+(winner==='ours'?1:0)||after.op!==before.op+(winner==='opponent'?1:0))return null;
 return serveDraft(after,mode);
}
export function sameServeContext(a,b){return !!a&&!!b&&['team','match','set','count','last','us','op','server','number','rotation','opponentRotation','live','pending','closed'].every(k=>a[k]===b[k]);}
