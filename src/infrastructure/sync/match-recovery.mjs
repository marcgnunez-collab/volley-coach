/* V21.56.0 · Recuperar el partido tras un apagón.
 * Cada acción se escribe al momento en el diario del partido (IndexedDB), pero
 * el navegador puede tardar hasta un minuto en llevar localStorage al disco. Si
 * el dispositivo se apaga, al abrir se devuelve al estado lo que solo quedó en
 * el diario. Funciona sin conexión y no escribe en la nube. */
const list=v=>Array.isArray(v)?v:[];
const time=v=>Date.parse(v||'')||0;
const contentOf=m=>JSON.stringify([m?.sets,m?.liveRally?.actions,m?.currentSet,m?.status,m?.servingTeam,m?.rotationNo,m?.opponentRotationNo,m?.lineup]);

/** Filas del diario posteriores al último guardado en disco (`savedAt`) que el estado no tiene. */
export function matchesToRestore({rows,state,savedAt}){
 return list(rows).filter(row=>{
  const team=state?.equiposData?.[row?.teamId],match=row?.match,id=Number(match?.id);
  if(!team||!id||!(time(row.savedAt)>savedAt))return false;
  if(list(team.v956DeletedScoutIds).some(x=>Number(x?.id??x)===id))return false;
  const saved=list(team.scoutingMatches).find(m=>Number(m?.id)===id);
  // La fecha del partido no sirve: abrirlo ya la cambia.
  return !saved||contentOf(saved)!==contentOf(match);
 });
}

/** Momento del último guardado que llegó al disco. */
function diskTime(win){
 const saved=Number(win.VC_SYNC_MERGE?.diskAtOpen)||0;if(saved)return saved;
 const raw=win.localStorage.getItem('volleyCoachStateV43');
 return raw?time(win.vc1531ReadState?.(raw)?.bibliotecaUpdatedAt)||Infinity:Infinity;
}

export function installMatchRecovery(win){
 async function restore(){
  if(!win.scoutV902JournalAtOpen||typeof win.estadoLocal!=='function'||typeof win.aplicarEstadoCloud!=='function')return [];
  const savedAt=diskTime(win);if(savedAt===Infinity)return [];
  const rows=await win.scoutV902JournalAtOpen,state=win.estadoLocal(),found=matchesToRestore({rows,state,savedAt});
  if(!found.length)return found;
  for(const {teamId,match} of found){
   const team=state.equiposData[teamId],matches=list(team.scoutingMatches),i=matches.findIndex(m=>Number(m?.id)===Number(match.id));
   team.scoutingMatches=i<0?[...matches,match]:matches.map((m,n)=>n===i?match:m);
   if(match.status!=='finished')team.scoutingActiveId=match.id;
  }
  win.aplicarEstadoCloud(state);win.guardarEstadoLocalSinCloud?.();
  win.VC_V962_CLOUD_EFFICIENT?.markDirty?.('match-recovery');
  win.console?.info?.('V21.56 · Recuperado del diario:',found.length);
  return found;
 }
 const done=restore();
 done.catch(err=>win.console?.warn?.('V21.56 diario del partido',err));
 win.VC_MATCH_RECOVERY={done};
}
