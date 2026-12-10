/** DV4 substitution suggestions. Read-only proposals, not a rules or writer engine. */
const positions=['p1','p2','p3','p4','p5','p6'];
const ownId=v=>/^\d+$/.test(String(v??''))&&Number.isSafeInteger(Number(v))&&Number(v)>0?String(Number(v)):null;
const rivalId=v=>{const m=String(v??'').trim().match(/^#?(\d{1,2})(?:\s*[·–-]\s*.+)?$/);return m&&Number(m[1])>0?String(Number(m[1])):null;};
const isLibero=p=>/l[ií]bero|\blib\b/i.test([p?.role,p?.position,...(Array.isArray(p?.positions)?p.positions:[])].join(' '));
export function suggestSubstitution(match,set,side,pos,players=[],liberoIds=[]){
 if(!match||!set||match.dvImport||match.status==='finished'||set.finished||Number(match.currentSet)!==Number(set.number)||!['ours','opponent'].includes(side)||!positions.includes(pos)||match.liveRally?.actions?.length)return null;
 const n=Number(set.number);if(!Number.isInteger(n)||n<1)return null;
 const own=side==='ours',id=own?ownId:rivalId,lineup=match.baseLineup?.[side];if(!lineup)return null;
 const onCourt=positions.map(p=>id(lineup[p]));if(onCourt.some(x=>!x)||new Set(onCourt).size!==6)return null;
 const outgoing=id(lineup[pos]);
 if(own&&match.libero?.activePosition===pos)return null;
 const roster=Array.isArray(players)?players:[];
 const forbidden=new Set([match.libero?.playerId,match.libero?.activePlayerId,match.libero?.secondPlayerId,...(Array.isArray(liberoIds)?liberoIds:[])].map(ownId).filter(Boolean));
 function validPlayer(value){if(!own)return true;const matches=roster.filter(p=>ownId(p?.id)===value);return matches.length===1&&!forbidden.has(value)&&!isLibero(matches[0]);}
 if(!validPlayer(outgoing))return null;
 const events=(Array.isArray(match.events)?match.events:[]).filter(e=>e?.type==='substitution'&&e.team===side);
 const changes=events.map(e=>({set:Number(e.setNumber),out:id(own?e.outPlayerId:e.outLabel),in:id(own?e.inPlayerId:e.inLabel),label:e.inLabel,previousLabel:e.outLabel}));
 if(changes.some(e=>!Number.isInteger(e.set)||e.set<1||e.set>n||!e.out||!e.in||e.out===e.in))return null;
 const now=changes.filter(e=>e.set===n);if(now.length>=6)return null;
 const involving=v=>now.filter(e=>e.out===v||e.in===v);
 const current=involving(outgoing);
 let incoming,label,source,sourceSet;
 if(current.length){
  // Only an unambiguous first entry may be closed. Never suggest a third entry.
  const entry=current[0];if(current.length!==1||entry.in!==outgoing||involving(entry.out).length!==1)return null;
  incoming=entry.out;label=entry.previousLabel;source='return';sourceSet=n;
 }else{
  const prior=changes.filter(e=>e.set<n&&e.out===outgoing);if(!prior.length)return null;
  sourceSet=Math.max(...prior.map(e=>e.set));const candidates=prior.filter(e=>e.set===sourceSet);
  if(new Set(candidates.map(e=>e.in)).size!==1)return null;
  incoming=candidates[0].in;label=candidates[0].label;source='previous';if(involving(incoming).length)return null;
 }
 if(!incoming||onCourt.includes(incoming)||!validPlayer(incoming))return null;
 return {side,pos,outgoing,incoming,value:own?incoming:String(label).trim(),source,sourceSet};
}
