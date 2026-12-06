/* Canonical Scouting mutations. All host dependencies are explicit parameters.
 * The compatibility shell owns DOM, persistence, and legacy state normalization. */
export function rotateScoutOurs(dir,{scoutV6103WarnMidRally,scoutActive,vcEnsureProMatch,vcRotateBase,scoutV6107NextRotation,vcApplyAutoLibero,V6107_VERSION,scoutSave}){
  if(typeof scoutV6103WarnMidRally==='function'&&!scoutV6103WarnMidRally('Rotar nuestro equipo'))return;
  const m=scoutActive();if(!m||m.status==='finished')return;
  vcEnsureProMatch(m);vcRotateBase(m,dir);
  m.rotationNo=scoutV6107NextRotation(m.rotationNo,dir);
  vcApplyAutoLibero(m,true);m.dataVersion=V6107_VERSION;scoutSave();
}

export function rotateScoutOpponent(dir,{scoutV6103WarnMidRally,scoutActive,vcEnsureProMatch,scoutV6107SyncOpponentLineup,scoutRotateTeamLineup,scoutClone,scoutV6107NextRotation,V6107_VERSION,scoutSave}){
  if(typeof scoutV6103WarnMidRally==='function'&&!scoutV6103WarnMidRally('Rotar al rival'))return;
  const m=scoutActive();if(!m||m.status==='finished')return;
  vcEnsureProMatch(m);scoutV6107SyncOpponentLineup(m);
  m.lineup=scoutRotateTeamLineup(m.lineup,'opponent',dir);
  m.baseLineup.opponent=scoutClone(m.lineup.opponent);
  m.opponentRotationNo=scoutV6107NextRotation(m.opponentRotationNo,dir);
  m.dataVersion=V6107_VERSION;scoutSave();
}
