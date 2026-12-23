// DV4 §2.3.3 (pp. 11–14) «Teams»: codes, players and exchange of the team database.
// Pure helpers; the rival teams are written through VC_SCOUT_VIDEO_BRIDGE.saveRivalTeams.
export const TEAMS_SCHEMA='vc-teams/1';
const letters=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z]/g,'');
/** Three-letter team code from its name (e.g. «Club Voleibol Madrid» → CVM). */
export function teamCode(name){
 const words=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^A-Za-z0-9]+/).filter(Boolean);
 const code=words.length>=3?words.slice(0,3).map(w=>w[0]).join(''):letters(name).slice(0,3);
 return code.toUpperCase().padEnd(3,'X').slice(0,3);
}
/** Player code: first 3 letters of the surname and of the name (p. 12), e.g. «Marta Ros» → ROS-MAR. */
export function playerCode(p){
 const name=String(p?.first||p?.name||'').trim(),surname=String(p?.surname||'').trim();
 let first=name,last=surname;
 if(!last){const parts=name.split(/\s+/);first=parts[0]||'';last=parts.slice(1).join(' ');}
 const a=letters(last).slice(0,3),b=letters(first).slice(0,3);
 return a&&b?`${a}-${b}`:(a||b||'');
}
export function duplicateCodes(players){
 const seen=new Map(),dups=new Set();
 for(const p of players){const c=playerCode(p);if(!c)continue;if(seen.has(c))dups.add(c);seen.set(c,true);}
 return dups;
}
const key=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function rivalKey(name){return key(name);}
export function addRival(list,name){
 const n=String(name||'').trim();if(!n||n.length>80)return {error:'Escribe el nombre del equipo (hasta 80 caracteres).'};
 if(list.some(t=>key(t.name)===key(n)))return {error:'Ya hay un equipo con ese nombre.'};
 if(list.some(t=>teamCode(t.name)===teamCode(n)))return {warning:`El código ${teamCode(n)} ya lo usa otro equipo.`,list:[...list,{name:n,players:[]}]};
 return {list:[...list,{name:n,players:[]}]};
}
export function cloneRival(list,from,name){
 const src=list.find(t=>key(t.name)===key(from));if(!src)return {error:'Equipo no encontrado.'};
 const r=addRival(list,name);if(r.error)return r;
 return {...r,list:[...list,{name:String(name).trim(),players:src.players.map(p=>({name:p.name,number:p.number,role:p.role}))}]};
}
export function removeRival(list,name){return {list:list.filter(t=>key(t.name)!==key(name))};}
export function exportTeams(teams){return JSON.stringify({schema:TEAMS_SCHEMA,teams:teams.map(t=>({code:teamCode(t.name),name:t.name,players:(t.players||[]).map(p=>({number:String(p.number??''),name:String(p.name||[p.first,p.surname].filter(Boolean).join(' ')),role:p.role||'',code:playerCode(p)}))}))},null,1);}
/** Import: new teams are added, existing ones only when overwrite says so (p. 13). */
export function importTeams(list,text,overwrite=()=>false){
 let data;try{data=JSON.parse(text);}catch{return {error:'El archivo no es un equipo exportado por la app.'};}
 if(data?.schema!==TEAMS_SCHEMA||!Array.isArray(data.teams))return {error:'El archivo no es un equipo exportado por la app.'};
 let out=[...list],added=0,replaced=0,skipped=0;
 for(const t of data.teams){
  const name=String(t?.name||'').trim();if(!name||name.length>80||!Array.isArray(t.players))continue;
  const players=t.players.filter(p=>p&&(p.name||p.number)).slice(0,40).map(p=>({name:String(p.name||'').slice(0,80),number:String(p.number??'').slice(0,2),role:String(p.role||'')}));
  const i=out.findIndex(x=>key(x.name)===key(name));
  if(i<0){out.push({name,players});added++;}
  else if(overwrite(name)){out[i]={...out[i],name,players};replaced++;}else skipped++;
 }
 return {list:out,added,replaced,skipped};
}
