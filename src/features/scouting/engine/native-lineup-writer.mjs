/* Canonical Scouting mutations. All host dependencies are explicit parameters.
 * The compatibility shell owns DOM, persistence, and legacy state normalization. */

export function applyScoutSubstitutionBase({scoutActive,scoutSet,$,Date,scoutNow,scoutElapsed,alert,SCOUT_POS,scoutPlayerName,scoutOpponentLabel,scoutArr,scoutCloseSubstitution,scoutRefreshActionPlayers,scoutSave}){const m=scoutActive(),set=scoutSet(m);if(!m||!set)return;const team=$('scout-sub-team')?.value||'ours',type=$('scout-sub-type')?.value==='libero'?'libero':'substitution',pos=$('scout-sub-position')?.value||'p1';let event={id:Date.now(),type,team,setNumber:set.number,scoreUs:set.scoreUs,scoreOpponent:set.scoreOpponent,position:pos,createdAt:scoutNow(),scoutMs:scoutElapsed(m)};if(team==='ours'){const outId=Number(m.lineup.ours[pos])||null,inId=Number($('scout-sub-in-player')?.value)||null;if(!inId){alert('Selecciona el jugador que entra.');return}if(inId===outId){alert('El jugador que entra debe ser distinto al que sale.');return}const occupied=SCOUT_POS.some(p=>p!==pos&&Number(m.lineup.ours[p])===inId);if(occupied){alert('Ese jugador ya está en pista en otra posición.');return}event.outPlayerId=outId;event.inPlayerId=inId;event.outLabel=scoutPlayerName(outId);event.inLabel=scoutPlayerName(inId);m.lineup.ours[pos]=inId}else{const inLabel=String($('scout-sub-in-rival')?.value||'').trim();if(!inLabel){alert('Escribe el jugador rival que entra.');return}event.outLabel=scoutOpponentLabel(m.lineup.opponent[pos],pos);event.inLabel=inLabel;m.lineup.opponent[pos]=inLabel}m.events=scoutArr(m.events);m.events.push(event);scoutCloseSubstitution();scoutRefreshActionPlayers();scoutSave()}

export function applyScoutSubstitutionPro({scoutActive,$,vcSubApplyBase,vcEnsureProMatch,scoutSet,alert,vcApplyAutoLibero,scoutCloseSubstitution,scoutSave,SCOUT_POS,Date,scoutPlayerName,scoutNow,scoutElapsed,vcPlayerRole,vcHasRole,scoutPlayer,scoutArr,scoutRefreshActionPlayers}){const m=scoutActive();if(!m)return;if(($('scout-sub-team')?.value||'ours')!=='ours'){vcSubApplyBase();return}vcEnsureProMatch(m);const set=scoutSet(m),type=$('scout-sub-type')?.value==='libero'?'libero':'substitution',pos=$('scout-sub-position')?.value||'p1',inId=Number($('scout-sub-in-player')?.value)||null;if(!set||!inId){alert('Selecciona el jugador que entra.');return}if(type==='libero'){m.libero.playerId=inId;m.libero.enabled=true;m.libero.auto=false;vcApplyAutoLibero(m,false);scoutCloseSubstitution();scoutSave();return}const outId=Number(m.baseLineup.ours[pos])||null;if(inId===outId){alert('El jugador que entra debe ser distinto al que sale.');return}const occupied=SCOUT_POS.some(p=>p!==pos&&Number(m.baseLineup.ours[p])===inId);if(occupied){alert('Ese jugador ya está en la rotación en otra posición.');return}const event={id:Date.now(),type:'substitution',team:'ours',setNumber:set.number,scoreUs:set.scoreUs,scoreOpponent:set.scoreOpponent,position:pos,outPlayerId:outId,inPlayerId:inId,outLabel:scoutPlayerName(outId),inLabel:scoutPlayerName(inId),createdAt:scoutNow(),scoutMs:scoutElapsed(m)};m.baseLineup.ours[pos]=inId;m.lineupRoles.ours[pos]=vcPlayerRole(inId);m.libero.centralIds=m.libero.centralIds.filter(id=>Number(id)!==outId);if(vcHasRole(scoutPlayer(inId),'Central'))m.libero.centralIds.push(inId);m.libero.centralIds=[...new Set(m.libero.centralIds.map(Number))];m.events=scoutArr(m.events);m.events.push(event);vcApplyAutoLibero(m,false);scoutCloseSubstitution();scoutRefreshActionPlayers();scoutSave()}

export function saveScoutLineup({scoutV6106ResolveLineupMatch,alert,scoutSession,scoutV6106Pin,vcEnsureProMatch,SCOUT_POS,$,scoutPlayer,vcHasRole,vcRoleForPlayer,scoutNormalizeLineup,scoutNormalizeRoles,vcPlayerRole,scoutNormalizeLibero,vcApplyAutoLibero,scoutV690EnsureMatch,scoutSet,scoutClone,scoutNow,scoutV6100Profile,console,scoutCloseLineup,scoutRefreshActionPlayers,scoutSave,scoutRender,scoutV690RenderWorkflow,scoutV690RenderTemplates,setTimeout}){
  const m=scoutV6106ResolveLineupMatch();
  if(!m){alert('No se ha podido recuperar la sesión de scouting activa. Vuelve a abrir el partido desde Partidos guardados.');return false}
  scoutSession.scoutingActiveId=m.id;scoutV6106Pin(m.id);
  if(m.status==='finished'){alert('Este scouting está finalizado y no se puede modificar.');return false}
  vcEnsureProMatch(m);

  const missing=[];
  const ids=[];
  SCOUT_POS.forEach(pos=>{
    const id=Number($(`scout-own-${pos}`)?.value)||null;
    if(!id)missing.push(pos.toUpperCase());
    else ids.push(id);
  });
  if(missing.length){
    alert(`Faltan jugadores por asignar en: ${missing.join(', ')}.\n\nDebes tener seis jugadores rotacionales antes de guardar la alineación.`);
    return false;
  }
  if(new Set(ids).size!==6){
    alert('Un mismo jugador no puede ocupar dos posiciones a la vez. Revisa P1–P6.');
    return false;
  }

  const libId=Number($('scout-lineup-libero')?.value)||null;
  if(libId&&ids.includes(libId)){
    alert('El líbero no puede estar también entre los seis jugadores rotacionales.');
    return false;
  }
  const badLib=ids.map(scoutPlayer).find(p=>p&&vcHasRole(p,'Líbero')&&vcRoleForPlayer(p)==='Líbero');
  if(badLib){
    alert(`${badLib.name||'El líbero'} está asignado como uno de los seis rotacionales. Selecciónalo únicamente en “Líbero automático”.`);
    return false;
  }

  // Leer primero todo el formulario; solo mutamos el partido tras superar las validaciones.
  const nextBase=scoutNormalizeLineup(m.baseLineup||m.lineup);
  const nextRoles=scoutNormalizeRoles(m.lineupRoles);
  SCOUT_POS.forEach(pos=>{
    const id=Number($(`scout-own-${pos}`)?.value)||null;
    nextBase.ours[pos]=id;
    const rival=String($(`scout-rival-${pos}`)?.value||'').trim();
    nextBase.opponent[pos]=rival;
    nextRoles.ours[pos]=id?vcPlayerRole(id):'';
    nextRoles.opponent[pos]=String($(`scout-rival-role-${pos}`)?.value||'');
  });
  const rotationNo=Math.min(6,Math.max(1,Number($('scout-lineup-rotation')?.value)||1));
  const opponentRotationNo=Math.min(6,Math.max(1,Number($('scout-lineup-rival-rotation')?.value)||1));
  const autoLib=$('scout-lineup-libero-auto')?.checked!==false;

  m.baseLineup=nextBase;
  m.lineupRoles=nextRoles;
  m.rotationNo=rotationNo;
  m.opponentRotationNo=opponentRotationNo;
  m.libero=scoutNormalizeLibero(m.libero);
  m.libero.playerId=libId;
  m.libero.enabled=!!libId;
  m.libero.auto=autoLib;
  m.libero.centralIds=ids.filter(id=>vcHasRole(scoutPlayer(id),'Central'));
  m.libero.activeForId=null;
  m.libero.activePosition='';
  vcApplyAutoLibero(m,false);

  // Guardar fotografía inicial del set si aún no existe y todavía no se ha cerrado ningún rally.
  scoutV690EnsureMatch(m);
  const s=scoutSet(m);
  if(s&&!s.rallies.length&&!m.workflow.setLineups[String(m.currentSet)]){
    m.workflow.setLineups[String(m.currentSet)]={
      baseLineup:scoutClone(m.baseLineup),
      lineup:scoutClone(m.lineup),
      lineupRoles:scoutClone(m.lineupRoles),
      libero:scoutClone(m.libero),
      rotationNo:m.rotationNo,
      opponentRotationNo:m.opponentRotationNo,
      savedAt:scoutNow()
    };
  }

  // Mantener sincronizados los roles conocidos de la plantilla rival.
  try{
    const profile=scoutV6100Profile(m.opponent);
    if(profile){
      SCOUT_POS.forEach(pos=>{
        const label=String(m.lineup?.opponent?.[pos]||''),role=String(m.lineupRoles?.opponent?.[pos]||'');
        if(!label||!role)return;
        const num=(label.match(/#?\s*(\d+)/)||[])[1]||'';
        const name=label.replace(/#?\s*\d+\s*[·\-]?\s*/,'').trim();
        const player=profile.players.find(v=>num&&String(v.number)===num)||profile.players.find(v=>name&&String(v.name||'').toLowerCase()===name.toLowerCase());
        if(player&&!player.role)player.role=role;
      });
    }
  }catch(err){console.warn('V6.10.7 rival lineup profile sync',err)}

  m.updatedAt=scoutNow();
  m.dataVersion='6.10.7';
  scoutCloseLineup();
  scoutRefreshActionPlayers();
  scoutSave(false);
  scoutRender();
  scoutV690RenderWorkflow();
  scoutV690RenderTemplates();
  const badge=$('scout-save-badge');
  if(badge)badge.textContent='Alineación guardada · sesión abierta';
  setTimeout(()=>{const b=$('scout-save-badge');if(b&&b.textContent.startsWith('Alineación guardada'))b.textContent='Sesión abierta · auto-protección'},2200);
  return true;
}

export function syncScoutSavedLineup({v6107SaveLineupBase,scoutActive,vcEnsureProMatch,scoutClone,SCOUT_POS,$,V6107_VERSION,scoutNow,scoutRefreshActionPlayers,scoutSave,scoutRender}){
  const ok=v6107SaveLineupBase();
  if(ok===false)return false;
  const m=scoutActive();
  if(!m)return ok;
  vcEnsureProMatch(m);
  // La función base V6.10.7 ya ha leído el formulario en baseLineup.opponent.
  m.lineup.opponent=scoutClone(m.baseLineup.opponent);
  SCOUT_POS.forEach(pos=>{
    if(!m.lineupRoles.opponent[pos])m.lineupRoles.opponent[pos]=String($(`scout-rival-role-${pos}`)?.value||'');
  });
  m.dataVersion=V6107_VERSION;m.updatedAt=scoutNow();
  scoutRefreshActionPlayers();
  scoutSave(false);
  scoutRender();
  return true;
}
