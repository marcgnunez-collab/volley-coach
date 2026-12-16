/** DV4 §4.1 and §9.6.1: partial, field-based code search.
 * ? and ~ in a query omit a slot (VC text notation for blank Wizard cells).
 * No defaults, roster lookups, writes, or regex constructed from user input. */
export function compileFreeSearchCode(raw:unknown){
 type Zone={code?:unknown;zone?:unknown;quadrant?:unknown}|null;
 type Fields={startZone?:Zone;endZone?:Zone;contactZone?:Zone;attackCode?:unknown;setterCall?:unknown;
  dvSetType?:unknown;serveType?:unknown;receivedServeType?:unknown;attackTempo?:unknown;tempo?:unknown;
  subtype?:unknown;blockers?:unknown;specialCode?:unknown;customCode?:unknown;endCone?:unknown;
  dvHitType?:unknown;dvInputCode?:unknown;dvInputSubtype?:unknown;dvInputPlayers?:unknown;dvImportedAway?:unknown};
 type Contact={team?:unknown;playerNumberSnapshot?:unknown;skill?:unknown;evaluation?:unknown;code?:unknown;fields?:Fields};
 const text=(x:unknown)=>String(x??'').trim().toUpperCase();
 const wildcard=(x:string)=>!x||x==='?'||x==='~';
 const same=(q:string,x:string)=>wildcard(q)||q===x;
 const mask=(q:string,x:string)=>q.length<=x.length&&[...q].every((v,i)=>wildcard(v)||v===x[i]);
 const empty=(x:string)=>wildcard(x)?'':x;
 const query=text(raw);
 // The side is explicit even for the any-team mask. A missing dorsal means any player.
 const head=query.match(/^([*A?])([0-9][?~]|[?~][0-9?~]|\d{1,3})?([SREABDFC?~])?([HMQTUNO?~])?([#+!\-/=?~])?(.*)$/);
 if(!head)return null;
 const [,side,dorsal='',skill='',hit='',grade='',tail]=head;
 if(/^0+$/.test(dorsal)||(!skill&&!dorsal&&side==='?')||(!skill&&(hit||tail)))return null;
 // A short code can finish with combination or zones. For arbitrary omitted
 // fields use the positional tail: combination(2), target, origin, end,
 // subzone, subtype, players, special, custom(0..5).
 const parseTail=(value:string,queryMode:boolean)=>{
  const result={combo:'',target:'',origin:'',end:'',subzone:'',subtype:'',players:'',special:'',custom:''};
  if(!value)return result;
  const fixed=value.match(/^([A-Z0-9?~]{2})([FCBPS?~])([1-9?~])([1-9?~])([A-D?~])([A-Z0-9?~])?([0-9?~])?([A-Z?~])?([A-Z0-9?~]{0,5})$/);
  // The supplied DVW example uses a reserved separator before extended fields.
  const file=value.match(/^([A-Z0-9?~]{2})([FCBPS?~])([1-9?~])([1-9?~])([A-D?~])~([A-Z0-9?~])([0-9?~])([A-Z?~])([A-Z0-9?~]{0,5})$/);
  const positional=value.length===15?file:fixed||file;
  if(positional){const [,combo,target,origin,end,subzone,subtype='',players='',special='',custom='']=positional;
   if(!/^[A-Z?~][A-Z0-9?~]$/.test(combo))return queryMode?null:result;
   return {combo,target,origin,end,subzone,subtype,players,special,custom};}
  const zones=value.match(/^([1-9?~])([1-9?~])([A-D?~])?$/);
  if(zones)return {...result,origin:zones[1],end:zones[2],subzone:zones[3]||''};
  const contact=value.match(/^([1-9?~])([A-D])?$/);
  if(contact)return {...result,end:contact[1],subzone:contact[2]||''};
  const combo=value.match(/^([A-Z][A-Z0-9?~])([1-9?~])?([1-9?~])?([A-D?~])?$/);
  if(combo)return {...result,combo:combo[1],origin:combo[2]||'',end:combo[3]||'',subzone:combo[4]||''};
  // Native display strings have their own separators, not a DV positional tail.
  return queryMode?null:result;
 };
 // A suffix requires an explicitly positioned evaluation slot.
 if(tail&&!grade)return null;
 const wanted=parseTail(tail,true);if(!wanted)return null;
 const wantsCombo=[...wanted.combo].some(x=>!wildcard(x));
 if(wantsCombo&&!wildcard(skill)&&!['A','E'].includes(skill))return null;
 const headOf=(s:string)=>s.match(/^([*AR]?)(\d{1,3})([SREABDFC])([HMQTUNO~]?)([#+!\-/=])?(.*)$/);
 const sideOf=(s:string)=>s==='A'||s==='R'?'opponent':'ours';
 const zoneParts=(z:Zone|undefined)=>{
  const code=text(z?.code).match(/^Z?([1-9])([A-D])?$/);
  return {zone:code?.[1]||'',subzone:code?.[2]||''};
 };
 return (contact:Contact)=>{
  if(!['ours','opponent'].includes(String(contact.team))||!wildcard(side)&&contact.team!==sideOf(side)||
   !same(skill,text(contact.skill))||!same(grade,text(contact.evaluation)))return false;
  const f=contact.fields||{},snapshot=text(contact.playerNumberSnapshot);
  const consistent=(h:ReturnType<typeof headOf>,inverted=false)=>!!h&&(inverted?(sideOf(h[1])==='ours'?'opponent':'ours'):sideOf(h[1]))===contact.team&&h[3]===contact.skill&&
   (!snapshot||/^\d{1,3}$/.test(snapshot)&&Number(snapshot)===Number(h[2]));
  const stored=headOf(text(f.dvInputCode)),native=headOf(text(contact.code));
  const validDorsal=snapshot?(/^\d{1,3}$/.test(snapshot)?snapshot:''):
   consistent(stored)?stored![2]:consistent(native)?native![2]:'';
  if(dorsal&&!([...dorsal].every(wildcard))){
   if(!validDorsal||Number(validDorsal)===0)return false;
   if(/^\d+$/.test(dorsal)?Number(dorsal)!==Number(validDorsal):
    !mask(dorsal,String(Number(validDorsal)).padStart(2,'0'))||Number(validDorsal)>99)return false;
  }
  if(wildcard(hit)&&!tail)return true;
  // The canonical fields win. Only use raw codes consistent with the recorded
  // side, jersey, skill AND evaluation; stale text must not supply extra fields.
  const full=(h:ReturnType<typeof headOf>,inverted=false)=>consistent(h,inverted)&&!!h![5]&&h![5]===contact.evaluation;
  const source=full(stored)||f.dvImportedAway===true&&full(native)&&full(stored,true)?stored:full(native)?native:null;
  const rawTail=parseTail(source?.[6]||'',false)!;
  const nativeType=contact.skill==='S'?text(f.serveType):contact.skill==='R'?text(f.receivedServeType):'';
  const serveTypes:Record<string,string>={F:'H',JF:'M',JP:'Q'};
  const tempos:Record<string,string>={H:'H',M:'M',Q:'Q',U:'U',T:'N',O:'O'};
  const tempo=text(contact.skill==='A'?f.attackTempo:contact.skill==='E'?f.tempo:'');
  const actualHit=text(f.dvHitType)||empty(source?.[4]||'')||serveTypes[nativeType]||tempos[tempo]||'';
  if(!same(hit,actualHit))return false;
  const rawValue=(x:string)=>[...x].some(c=>wildcard(c))?'':x;
  const combo=text(contact.skill==='A'?f.attackCode:contact.skill==='E'?f.setterCall:'')||rawValue(rawTail.combo);
  if(wantsCombo&&(combo.length!==2||!mask(wanted.combo,combo)))return false;
  if(!same(wanted.target,text(f.dvSetType)||empty(rawTail.target)))return false;
  const origin=zoneParts(f.startZone),end=zoneParts(f.endZone||(['R','D','B','E','F'].includes(String(contact.skill))?f.contactZone:null));
  if(!same(wanted.origin,origin.zone||empty(rawTail.origin)))return false;
  // A cone is not a court zone. Never match a cone as the requested destination.
  if((!wildcard(wanted.end)||!wildcard(wanted.subzone))&&text(f.endCone))return false;
  if(!same(wanted.end,end.zone||empty(rawTail.end))||!same(wanted.subzone,end.zone?end.subzone:empty(rawTail.subzone)))return false;
  const subtypeMap:Record<string,Record<string,string>>={A:{HSP:'H',SSP:'P',TIP:'T'},B:{AST:'A',ATT:'T'},R:{L:'L',R:'R',LOW:'W',OH:'O',MID:'M'},D:{COV:'C',AB:'B',EMG:'E'},E:{'1H':'1','2H':'2',BUMP:'3',OTH:'4',UND:'5'}};
  const subtype=text(f.dvInputSubtype)||empty(rawTail.subtype)||subtypeMap[String(contact.skill)]?.[text(f.subtype)]||'';
  const players=text(f.dvInputPlayers)||empty(rawTail.players)||(['A','B'].includes(String(contact.skill))?text(f.blockers):'');
  if(!same(wanted.subtype,subtype)||!same(wanted.players,players)||!same(wanted.special,text(f.specialCode)||empty(rawTail.special)))return false;
  const custom=text(f.customCode)||rawTail.custom.replace(/~+$/,'');
  return ![...wanted.custom].some(x=>!wildcard(x))||mask(wanted.custom,custom);
 };
}
