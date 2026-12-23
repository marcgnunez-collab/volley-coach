// DV4 §2.3 (pp. 8–10) «Seasons». A season groups the scoutings of the active team.
// The matches keep their own «Temporada» field (match notes); this store only
// remembers the created seasons and the active one, per team and device.
export const SEASONS_SCHEMA='vc-seasons/1';
const valid=name=>typeof name==='string'&&/^[\p{L}\p{N} ./_-]{1,40}$/u.test(name.trim());
/** Volleyball season label for a date: from July it is the season that starts that year. */
export function currentSeasonLabel(date=new Date()){const y=date.getFullYear(),start=date.getMonth()>=6?y:y-1;return start+'/'+String((start+1)%100).padStart(2,'0');}
export function seasonOfMatch(m){
 const s=String(m?.scoutSheet?.season||'').trim();if(s)return s;
 const d=new Date(String(m?.date||m?.createdAt||''));return Number.isNaN(d.getTime())?currentSeasonLabel():currentSeasonLabel(d);
}
export function seasonsKey(team){return typeof team==='string'&&team.trim()?'vc21310.seasons.'+encodeURIComponent(team):null;}
export function normalizeSeasons(raw,today=currentSeasonLabel()){
 const list=[...new Set((Array.isArray(raw?.list)?raw.list:[]).map(x=>String(x||'').trim()).filter(valid))];
 if(!list.includes(today)&&!list.length)list.push(today);
 const active=valid(raw?.active)&&list.includes(raw.active.trim())?raw.active.trim():list.includes(today)?today:list[0];
 return {schema:SEASONS_SCHEMA,active,list};
}
/** Seasons shown in Organise Season: created ones plus those found in matches, with counts. */
export function seasonRows(state,matches){
 const counts=new Map();for(const m of Array.isArray(matches)?matches:[]){const s=seasonOfMatch(m);counts.set(s,(counts.get(s)||0)+1);}
 const names=[...new Set([...state.list,...counts.keys()])].sort((a,b)=>b.localeCompare(a));
 return names.map(name=>({name,matches:counts.get(name)||0,active:name===state.active,stored:state.list.includes(name)}));
}
export function createSeason(state,name,{activate=false}={}){
 const n=String(name||'').trim();
 if(!valid(n))return {error:'Usa de 1 a 40 letras, números, espacios, «/», «.», «-» o «_».'};
 if(state.list.includes(n))return {error:`La temporada ${n} ya existe.`};
 const list=[...state.list,n];return {state:{...state,list,active:activate?n:state.active}};
}
export function renameSeason(state,from,to,matchCount){
 if(matchCount>0)return {error:'Esta temporada ya tiene scoutings. Cambia la temporada en las notas de cada partido.'};
 const n=String(to||'').trim();if(!valid(n))return {error:'Nombre no válido.'};
 if(state.list.includes(n))return {error:`La temporada ${n} ya existe.`};
 const list=state.list.map(x=>x===from?n:x);return {state:{...state,list,active:state.active===from?n:state.active}};
}
export function deleteSeason(state,name,matchCount){
 if(matchCount>0)return {error:'No se puede eliminar una temporada con scoutings.'};
 if(state.active===name)return {error:'Activa otra temporada antes de eliminar esta.'};
 return {state:{...state,list:state.list.filter(x=>x!==name)}};
}
export function activateSeason(state,name){return {state:{...state,active:name,list:state.list.includes(name)?state.list:[...state.list,name]}};}
export function createSeasonStore(storage){
 return {
  read(team){const key=seasonsKey(team);if(!key)return normalizeSeasons(null);try{return normalizeSeasons(JSON.parse(storage()?.getItem(key)||'null'));}catch{return normalizeSeasons(null);}},
  save(team,state){const key=seasonsKey(team);if(!key)return false;try{storage().setItem(key,JSON.stringify(normalizeSeasons(state)));return true;}catch{return false;}}
 };
}
