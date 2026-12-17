import {quickContact} from './code-extensions.mjs';

// In the first position a bare pair such as 10.5/ can only denote a
// serve/reception if the actual server and the receiving six confirm it.
export function initialPair(token,m,players){
 const pair=token.match(/^([*a]?)(\d{1,2})\.(\d{1,2})([#+!\-/=])$/i);
 if(!pair)return null;
 const server=m?.servingTeam,receiver=server==='ours'?'opponent':'ours';
 if(!['ours','opponent'].includes(server)||pair[1]&&(pair[1]==='*')!==(server==='ours'))return null;
 const number=(side,id)=>side==='ours'?players.find(p=>String(p.id)===String(id))?.number:String(id).match(/^#?(\d{1,2})\b/)?.[1];
 if(+number(server,m.lineup?.[server]?.p1)!==+pair[2])return null;
 if(!Object.values(m.lineup?.[receiver]||{}).some(id=>+number(receiver,id)===+pair[3]))return null;
 return (server==='ours'?'*':'a')+pair[2]+'S.'+pair[3]+pair[4];
}

/** Prepare all tokens before calling the canonical register operation. Never retry
 * a failed write or assign a point. Only the preview may see a projected rally. */
export function registerSequence(raw,m,{bridge,core,normalize,register,stamp}){
 const tokens=raw.trim().split(/\s+/);
 if(!m?.liveRally?.actions?.length&&tokens[0].includes('.')){
  const pair=initialPair(tokens[0],m,bridge.getPlayers?.()||[]);
  if(pair)tokens[0]=pair;
 }
 const draft=tokens.length===1?quickContact(tokens[0]):null;
 if(tokens.length===1&&raw.trim()===tokens[0]&&(!draft?.head||draft.code===tokens[0]))return null;
 const set=m&&bridge.getCurrentSet(m),rally=m?.liveRally,team=bridge.getTeamId();
 const error=(message,clearDraft=false)=>({ok:false,error:message,clearDraft});
 if(!team||!m?.id||m.dvImport||m.status!=='live'||!set||set.finished||!Array.isArray(rally?.actions))return error('Abre un set activo.');
 if(tokens.length>40)return error('Divide la secuencia en grupos de hasta 40 códigos.');
 const before=rally.actions.length,shadow={...m,liveRally:{...rally,actions:[...rally.actions]}};
 const queue=[];
 for(const token of tokens){
  const short=quickContact(token);
  const expanded=normalize(short?.head?short.code:token);
  if(expanded.error)return error(token+' · '+expanded.error);
  const code=expanded.code;
  // Compound parsing and role resolution belong to the native engine.
  const pair=code.includes('.')?core.previewCompoundActions(code,m):null;
  if(pair?.error)return error(token+' · '+pair.error);
  if(!pair&&tokens.length>1&&/^[*a]?\d{1,2}(A[HMQTUNO]|[A-Z][A-Z0-9])[#+!\-/=][1-9]{0,2}[A-D]?X$/i.test(code))
   return error('Introduce la colocación automática X por separado.');
  const result=pair?null:core.parse(code,shadow,null);
  if(!pair&&(!result?.action||result.error))return error(token+' · '+(result?.error||'Código no reconocido.'));
  const actions=pair?pair.actions:[result.action];
  if(!actions?.length)return error('Faltan contactos en la secuencia.');
  shadow.liveRally.actions.push(...actions);
  queue.push({code,count:actions.length});
 }
 let done=0;
 const current=()=>bridge.getActive()===m&&bridge.getTeamId()===team&&bridge.getCurrentSet(m)===set&&!set.finished&&m.status==='live'&&m.liveRally===rally&&rally.actions.length===before+done;
 const interrupted=()=>error('Registro interrumpido. Revisa la lista antes de continuar. No repitas la secuencia.',true);
 for(const item of queue){
  if(!current())return done?interrupted():error('El partido ha cambiado.');
  try{
   const result=register(item.code,m);
   if(!result?.ok)return done||result?.clearDraft||!current()?interrupted():error(result?.error||'No se pudo registrar el código.');
   done+=item.count;
   if(!current())return interrupted();
   if(!result.compound)stamp(result.action);
  }catch{return interrupted();}
 }
 return {ok:true,compound:true,match:m,raw,before,after:before+done,action:rally.actions.at(-1)};
}
