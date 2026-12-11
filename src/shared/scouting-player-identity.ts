/** Existing boxscore identity rules, shared with statistical projections.
 * Prefer stable player IDs; use historical snapshots rather than current rosters. */
import type {Team} from '../domain/model';
export const positiveInt=(v:unknown):number|null=>{
 if(typeof v==='number'&&Number.isSafeInteger(v)&&v>0)return v;
 if(typeof v==='string'&&/^\d{1,15}$/.test(v)){const n=Number(v);return Number.isSafeInteger(n)&&n>0?n:null;}
 return null;
};
const jersey=(v:unknown):string|null=>{
 const value=typeof v==='number'&&Number.isSafeInteger(v)?String(v):typeof v==='string'?v.trim():'';
 return /^\d{1,3}$/.test(value)?value:null;
};
const label=(v:unknown)=>typeof v==='string'?v.trim().slice(0,50):'';
export function identifyScoutingPlayer(action:Record<string,unknown>,team:Team){
 const id=positiveInt(action.playerId),uid=label(action.opponentPlayerUid);
 const snapshot=jersey(action.playerNumberSnapshot),text=label(action.playerLabel);
 const opponentNumber=jersey((text.match(/^#?\s*(\d{1,3})(?:\D|$)/)||[])[1]);
 const number=snapshot||(team==='opponent'?opponentNumber:null);
 const name=label(action.playerNameSnapshot)||text.replace(/^#?\s*\d{1,3}\s*[·-]?\s*/,'')||'';
 const key=team==='ours'&&id!==null?`id:${id}`:
  team==='opponent'&&uid?`uid:${uid}`:number!==null?`num:${number}`:'unidentified';
 return {key,number,name:key==='unidentified'?'Sin identificar':name,identified:key!=='unidentified'};
}
