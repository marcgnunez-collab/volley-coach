// DV4 §2.5.3 (p. 29) automatic lineup, «ask» mode: after each side-out the dorsal of the
// new server is asked and remembered per match, set, team and service turn (offset),
// the same turn numbering used by reconstructLineup.
export const SERVE_OBS_PREFIX='vc21380.serve-observations.';
/** Side-out at the last closed rally of the set? Returns {team,offset} for the new server. */
export function sideOutTurn(set){
 const rallies=Array.isArray(set?.rallies)?set.rallies:[],last=rallies.at(-1);
 if(!last||!['ours','opponent'].includes(last.winner)||last.winner===last.servingBefore||!['ours','opponent'].includes(last.servingBefore))return null;
 const offset=rallies.filter(r=>r&&r.winner!==r.servingBefore&&r.winner===last.winner&&['ours','opponent'].includes(r.servingBefore)).length;
 return {team:last.winner,offset,set:Number(set.number),rallyId:last.id??null};
}
/** True when any of the six positions of that team is unknown before the rally. */
export function lineupUnknown(rally,team){
 const l=rally?.lineupBefore?.[team];if(!l)return true;
 for(let i=1;i<=6;i++){const v=l['p'+i];if(v===null||v===undefined||v==='')return true;}
 return false;
}
const key=(set,team,offset)=>`${set}:${team}:${offset}`;
export function createServeObservations(storage){
 const read=id=>{try{const v=JSON.parse(storage()?.getItem(SERVE_OBS_PREFIX+id)||'{}');return v&&typeof v==='object'?v:{};}catch{return {};}};
 return {
  read,
  get(id,set,team,offset){const v=read(id)[key(set,team,offset)];return /^\d{1,2}$/.test(String(v??''))?String(v):'';},
  set(id,set,team,offset,dorsal){const d=String(dorsal??'').trim();if(d&&!/^\d{1,2}$/.test(d))return false;const all=read(id);if(d)all[key(set,team,offset)]=d;else delete all[key(set,team,offset)];try{storage().setItem(SERVE_OBS_PREFIX+id,JSON.stringify(all));return true;}catch{return false;}}
 };
}
