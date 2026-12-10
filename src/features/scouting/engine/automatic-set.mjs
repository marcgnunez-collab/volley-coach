/** DV4 2.5.2: explicitly marked perfect set (X). No guessed evaluation or player.
 * X is accepted after an ordinary attack or an existing catalogue shorthand.
 * All contacts still pass through the canonical parser and writer. */
const positions=['p1','p2','p3','p4','p5','p6'];
const jersey=v=>/^\d{1,2}$/.test(String(v??''))&&Number(v)>0?Number(v):null;
const rivalNumber=v=>jersey(String(v??'').match(/^#?\s*(\d{1,2})(?:\s|$)/)?.[1]);
const isSetter=v=>/^(colocador(?:a)?|setter)$/i.test(String(v??'').trim());
export function markedAttack(raw){
 const text=String(raw??'').trim();
 // Deliberately exclude fixed DV extension slots, in which X could be a custom field.
 const m=text.match(/^([*a]?\d{1,2}(?:A[HMQTUNO]|[A-Z][A-Z0-9])[#+!\-/=](?:[1-9]{0,2}[A-D]?)?)X$/i);
 return m?m[1]:null;
}
export function prepareAutomaticSet(raw,m,s,{enabled,players=[],rivalRole=()=>'',parse}){
 const attackCode=markedAttack(raw);if(!attackCode||!enabled)return null;
 const error=message=>({error:message});
 const safeParse=code=>{try{return parse(code,m);}catch{return {error:'El parser nativo no pudo validar el código.'};}};
 if(!m?.id||m.dvImport||m.status==='finished'||!s||s.finished||!Array.isArray(m.liveRally?.actions))return error('Colocación X: abre un set activo no importado.');
 const parsed=safeParse(attackCode);if(parsed?.error||parsed?.action?.skill!=='A')return error(parsed?.error||'X requiere un código de ataque válido.');
 const attack=parsed.action,side=attack.team,number=jersey(attack.playerNumberSnapshot);
 if(!['ours','opponent'].includes(side)||!number)return error('No se conoce el atacante.');
 const own=side==='ours',lineup=m.lineup?.[side]||{};
 const rows=positions.map(pos=>{
  const id=lineup[pos],matches=own?players.filter(p=>id!=null&&String(p.id)===String(id)):[];
  const n=own?(matches.length===1?jersey(matches[0].number):null):rivalNumber(id);
  const role=own?m.lineupRoles?.ours?.[pos]||matches[0]?.position||'':n?rivalRole(n):'';
  return {id,n,role};
 });
 if(rows.some(r=>!r.n)||new Set(rows.map(r=>r.n)).size!==6||!rows.some(r=>r.n===number))return error('X requiere seis dorsales distintos en pista y el atacante presente.');
 if(own&&(players.filter(p=>jersey(p.number)===number).length!==1||String(rows.find(r=>r.n===number)?.id)!==String(attack.playerId)))return error('Dorsal del atacante ambiguo en plantilla.');
 const setters=rows.filter(r=>isSetter(r.role));if(setters.length!==1)return error('X requiere un único colocador identificado en pista.');
 const setter=setters[0];
 if(own&&players.filter(p=>jersey(p.number)===setter.n).length!==1)return error('Dorsal del colocador ambiguo en plantilla.');
 if(own&&[m.libero?.playerId,m.libero?.secondPlayerId,m.libero?.activePlayerId].some(id=>id!=null&&String(id)===String(setter.id)))return error('El colocador identificado coincide con el líbero.');
 if(setter.n===number)return {automaticSet:true,code:attackCode,codes:[attackCode],actions:[attack]};
 const last=m.liveRally.actions.at(-1);
 if(last?.team!==side||!['R','D','F'].includes(last.skill)||!['#','+','!','-'].includes(last.evaluation))return error('X requiere recepción, defensa o free ball previa del mismo equipo, sin una E ya registrada.');
 const setCode=(own?'*':'a')+String(setter.n).padStart(2,'0')+'E~#';
 const result=safeParse(setCode),set=result?.action;
 if(result?.error||set?.skill!=='E'||set.team!==side||jersey(set.playerNumberSnapshot)!==setter.n||set.evaluation!=='#'||own&&String(set.playerId)!==String(setter.id))return error(result?.error||'No se pudo validar la colocación X.');
 // No estimated video instant, coordinates, tempo or setter call. The native writer
 // records the input clock, not the physical instant of this inferred contact.
 return {automaticSet:true,code:String(raw).trim(),codes:[setCode,attackCode],actions:[{...set,dvAutomaticSet:true,dvAutomaticSetInput:String(raw).trim(),dvAutomaticSetTiming:'inferred'},attack]};
}
export function registerAutomaticSet(pair,m,s,port){
 if(!pair)return null;if(pair.error)return {ok:false,error:pair.error};
 const rally=m.liveRally,before=rally.actions.length;let done=0,failed=false;
 for(const a of pair.actions){
  if(!port.current()||m.liveRally!==rally||rally.actions.length!==before+done)break;
  try{const accepted=port.push(a);if(rally.actions.length===before+done+1){done++;if(!a.dvAutomaticSet)port.stamp(rally.actions.at(-1));}else{failed=true;break;}if(accepted===false){failed=true;break;}}
  catch{if(rally.actions.length===before+done+1)done++;failed=true;break;}
 }
 if(failed||done!==pair.actions.length)return {ok:false,error:`Colocación automática interrumpida: ${done}/${pair.actions.length}. Revisa el rally; no repitas el código.`,clearDraft:done>0||failed};
 return {ok:true,before,after:before+done,match:m,action:rally.actions.at(-1),raw:pair.code,compound:true};
}
