/** DV4 §9.6.1 — partial code header. No roster lookup, writes or regex from user input.
 * Volley Coach's canonical sides are own (*) and opponent (a). */
export function compileFreeSearchCode(raw:unknown){
 const query=String(raw??'').trim().match(/^([*a])(\d{1,3})([SREABDFC])?([#+!\-/=])?$/i);
 if(!query||Number(query[2])===0)return null;
 const team=query[1]==='*'?'ours':'opponent',number=Number(query[2]),skill=query[3]?.toUpperCase(),grade=query[4];
 return (contact:{team?:unknown;playerNumberSnapshot?:unknown;skill?:unknown;evaluation?:unknown;code?:unknown})=>{
  if(contact.team!==team||(skill&&contact.skill!==skill)||(grade&&contact.evaluation!==grade))return false;
  const snapshot=String(contact.playerNumberSnapshot??'').trim();
  if(snapshot)return /^\d{1,3}$/.test(snapshot)&&Number(snapshot)===number;
  // Older matches may not contain the recorded dorsal. Only accept a header
  // consistent with the canonical team and skill; never infer from a name or ID.
  const head=String(contact.code??'').trim().match(/^([*aR]?)(\d{1,3})([SREABDFC])/i);
  return !!head&&(head[1].toUpperCase()==='A'||head[1].toUpperCase()==='R'?'opponent':'ours')===team&&
   head[3].toUpperCase()===contact.skill&&Number(head[2])===number;
 };
}
