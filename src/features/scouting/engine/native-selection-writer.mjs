// Canonical scouting operations; host dependencies are explicit.
export function detachScoutActive({scoutSession,equiposData,equipoActivo,estadoEquipoVacio,scoutV6106Unpin}){
  scoutSession.scoutingActiveId=null;
  if(!equiposData[equipoActivo])equiposData[equipoActivo]=estadoEquipoVacio(equipoActivo);
  equiposData[equipoActivo].scoutingActiveId=null;
  scoutV6106Unpin();
  return true;
}

export function resolveScoutLineupMatch({scoutActive,document,scoutSession,equiposData,equipoActivo,estadoEquipoVacio,scoutV6106Pin}){
  let m=scoutActive();
  if(m)return m;
  const modalId=Number(document.getElementById('scout-lineup-modal')?.dataset?.matchId)||null;
  if(modalId){
    m=scoutSession.scoutingMatches.find(x=>Number(x.id)===modalId)||null;
    if(m&&m.status!=='finished'){
      scoutSession.scoutingActiveId=m.id;
      if(!equiposData[equipoActivo])equiposData[equipoActivo]=estadoEquipoVacio(equipoActivo);
      equiposData[equipoActivo].scoutingActiveId=m.id;
      scoutV6106Pin(m.id);
      return m;
    }
  }
  return null;
}
