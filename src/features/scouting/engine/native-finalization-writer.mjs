// Canonical scouting operations; host dependencies are explicit.
export async function saveScoutAndExit({scoutActive,alert,scoutNow,V6102_VERSION,scoutSave,window,scoutSession,scoutV6102ExitToArchive}){
  const m=scoutActive();
  if(!m){alert('No hay un scouting activo para guardar.');return}
  m.status='live';m.endedAt=null;m.manualSavedAt=scoutNow();m.dataVersion=V6102_VERSION;
  scoutSave(false);
  try{if(typeof window.scoutV680Backup==='function')await window.scoutV680Backup('manual-save',true)}catch(_){}
  scoutSession.scoutingActiveId=null;
  scoutSave(false);
  scoutV6102ExitToArchive();
}

export async function finalizeScoutAndExit({scoutActive,alert,scoutArr,scoutV690Quality,confirm,window,scoutSet,scoutSetHasWinner,scoutNow,V6102_VERSION,scoutSetsScore,scoutSyncCompetition,scoutSave,scoutSession,scoutV6102ExitToArchive}){
  const m=scoutActive();
  if(!m){alert('No hay un scouting activo para finalizar.');return}
  const pendingActions=scoutArr(m.liveRally?.actions).length;
  if(pendingActions){
    alert(`Hay ${pendingActions} ${pendingActions===1?'acción':'acciones'} en el rally actual sin cerrar. Marca el punto o borra esas acciones antes de finalizar para no perder la relación rally–marcador.`);
    return;
  }
  if(typeof scoutV690Quality==='function'){
    const q=scoutV690Quality(m);
    if(q.n&&q.score<80&&!confirm(`La calidad del scout es ${q.score}% y hay ${q.issues.length} incidencias. ¿Finalizar y guardar igualmente?`)){
      if(typeof window.scoutV690OpenReview==='function')window.scoutV690OpenReview();
      return;
    }
  }
  const set=scoutSet(m);
  if(set&&!set.finished&&(set.scoreUs||set.scoreOpponent)){
    if(scoutSetHasWinner(set)){
      set.finished=true;
      set.winner=set.scoreUs>set.scoreOpponent?'ours':'opponent';
      set.endedAt=scoutNow();
    }else{
      const ok=confirm(`El set ${set.number} está ${set.scoreUs}–${set.scoreOpponent} y no está cerrado reglamentariamente. ¿Finalizar el scouting dejando este set como incompleto?`);
      if(!ok)return;
    }
  }
  if(!confirm('¿Finalizar y guardar este scouting? Después quedará cerrado en el archivo.'))return;
  m.status='finished';m.finalizedByUser=true;m.endedAt=scoutNow();m.updatedAt=scoutNow();m.dataVersion=V6102_VERSION;
  const sets=scoutSetsScore(m);m.resultComplete=Math.max(sets.us,sets.opponent)>=(globalThis.VC_SCOUT_SETS_TO_WIN_21300?.()||3);if(!m.resultComplete)m.resultCompleteAt=null;
  scoutSyncCompetition(m);
  scoutSave(false);
  try{if(typeof window.scoutV680Backup==='function')await window.scoutV680Backup('final-save',true)}catch(_){}
  scoutSession.scoutingActiveId=null;
  scoutSave(false);
  scoutV6102ExitToArchive();
}
