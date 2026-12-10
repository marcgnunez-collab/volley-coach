/** Explicit DV zone trajectory draft, without touching saved contacts or coordinates.
 * Both halves are viewed from their own baseline towards the net. */
export const courtHalves=Object.freeze({ours:Object.freeze([5,7,4,6,8,3,1,9,2]),opponent:Object.freeze([2,9,1,3,8,6,4,7,5])});
export const subzones=Object.freeze(['C','B','D','A']);
const zone=v=>Number.isInteger(v)&&v>=1&&v<=9;
export function trajectoryCode(raw){
 // Deliberately restrict to simple, fully specified S/A codes. Never strip a
 // compound, catalogue, cone, custom suffix, or native extended modifier.
 const m=String(raw??'').trim().match(/^([*aA]?)([0-9]{1,2})([SA])([HMQTUNO])([#+!\-/=])(?:([1-9])([1-9][A-D]?))?$/i);
 if(!m||Number(m[2])<1||m[3].toUpperCase()==='S'&&!/^[HMQ]$/i.test(m[4]))return null;
 return {head:(m[1].toLowerCase()==='a'?'a':'*')+m[2].padStart(2,'0')+m[3].toUpperCase()+m[4].toUpperCase()+m[5],team:m[1].toLowerCase()==='a'?'opponent':'ours',skill:m[3].toUpperCase()};
}
export function trajectoryDraft(raw,origin,destination,sub=''){
 const code=trajectoryCode(raw);if(!code||!origin||!destination||origin.team!==code.team||destination.team===(code.team)||!Object.hasOwn(courtHalves,destination.team)||!zone(origin.zone)||!zone(destination.zone)||!(sub===''||subzones.includes(sub)))return null;
 return code.head+origin.zone+destination.zone+sub;
}
export function sameDraftContext(a,b){return !!a&&!!b&&['team','id','set','score','rotation','opponentRotation','serving','draft','rally','contacts','lineup'].every(k=>a[k]===b[k]);}
