import {MATCH_SIDES} from './match-setup-colors.mjs';
/** Validate just the new-match roster; lineup eligibility remains the native writer's job. */
export function validateMatchRoster(rosters,players){
 const active=new Set((players||[]).map(p=>String(p.id)));
 for(const side of MATCH_SIDES){
  const rows=rosters?.[side];if(!Array.isArray(rows))return 'No se ha cargado la lista de jugadores.';
  const numbers=new Set(),ids=new Set(),label=side==='ours'?'Local':'Visitante';
  for(const p of rows){
   const n=String(p.number??'');
   if(!/^\d{1,2}$/.test(n)||+n<1)return label+': dorsal inválido.';
   if(numbers.has(+n))return label+': dorsal '+n+' duplicado.';numbers.add(+n);
   if(![p.first,p.surname,p.name].some(v=>String(v??'').trim()))return label+': falta el nombre del dorsal '+n+'.';
   if(side==='ours'){
    const id=String(p.id??'');
    if(!id||!active.has(id))return 'Local: actualiza la base de datos para el dorsal '+n+'.';
    if(ids.has(id))return 'Local: jugador repetido.';ids.add(id);
   }
  }
 }
 return '';
}
