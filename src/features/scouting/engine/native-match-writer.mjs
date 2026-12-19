// Canonical lifecycle operations with explicit host ports.
export function activateScoutMatch(id,{scoutSession,scoutActive,scoutClockPause,scoutSave,scoutNow,scoutClockResume}){
    const m=scoutSession.scoutingMatches.find(x=>Number(x.id)===Number(id));
    if(!m||m.status==='finished')return null;
    const current=scoutActive();
    if(current&&Number(current.id)!==Number(m.id)){scoutClockPause(current);scoutSave(false)}
    scoutSession.scoutingActiveId=m.id;
    m.status='live';m.endedAt=null;m.reopenedAt=scoutNow();m.updatedAt=scoutNow();
    scoutClockResume(m);
    scoutSave(false);
    return m;
  }
export function createScoutProMatch(options,{scoutNow,Date,scoutSession,Math,scoutNormalizeMatch,fechaLocalISO,scoutEmptyLineup,scoutEmptySet,scoutActive,scoutClockPause,vcEnsureProMatch,scoutClockResume,scoutSave}){
    const opponent=String(options.opponent||'').trim();
    if(!opponent)throw new Error('Escribe el rival.');
    const now=scoutNow();
    let id=Date.now();
    while(scoutSession.scoutingMatches.some(m=>Number(m.id)===id))id++;
    const servingTeam=options.servingTeam==='opponent'?'opponent':'ours';
    const rotationNo=Math.min(6,Math.max(1,Number(options.rotationNo)||1));
    const m=scoutNormalizeMatch({
      id,linkedMatchId:Number(options.linkedMatchId)||null,
      date:String(options.date||fechaLocalISO()),opponent,
      competition:String(options.competition||'').trim(),
      servingTeam,rotationNo,opponentRotationNo:1,
      lineup:scoutEmptyLineup(),sets:[scoutEmptySet(1)],events:[],
      currentSet:1,status:'live',clockStartedAt:now,
      clockAccumulatedMs:0,clockMode:'active-only',createdAt:now,updatedAt:now
    });
    const previous=scoutActive();
    if(previous)scoutClockPause(previous);
    scoutSession.scoutingMatches.push(m);
    scoutSession.scoutingActiveId=id;
    vcEnsureProMatch(m);
    scoutClockResume(m);
    scoutSave(false);
    return m;
  }
export function finalizeScoutPreset(m,{scoutActive,vcEnsureProMatch,vcApplyAutoLibero,scoutV6107SyncOpponentLineup,scoutV690EnsureMatch,scoutSave}){
    if(!m||Number(m.id)!==Number(scoutActive()?.id))return false;
    vcEnsureProMatch(m);
    vcApplyAutoLibero(m,false);
    scoutV6107SyncOpponentLineup(m);
    scoutV690EnsureMatch(m);
    scoutSave(false);
    return true;
  }
export function saveScoutProLineup(patch,{scoutActive,SCOUT_POS,scoutNormalizeLineup,scoutNormalizeRoles,vcPlayerRole,Math,scoutNormalizeLibero,scoutArr,vcHasRole,scoutPlayer,scoutClone,vcApplyAutoLibero,scoutV6107SyncOpponentLineup,scoutV690EnsureMatch,scoutSet,scoutNow,scoutSave}){
    const m=scoutActive();
    if(!m)throw new Error('No hay un scouting activo.');
    // §4.6. A single rotational correction must not rebuild the six or reset libero settings.
    if(patch.command){
      const {kind,side,pos,player,number,matchId,setNumber}=patch.command,set=scoutSet(m);
      if(!set||set.finished||m.status!=='live'||m.dvImport||String(m.id)!==matchId||
         String(set.number)!==setNumber||scoutArr(m.liveRally?.actions).length||
         !['ours','opponent'].includes(side))throw Error('Revisa el partido y el set activos.');
      const initial=!scoutArr(set.rallies).length&&!Number(set.scoreUs)&&!Number(set.scoreOpponent);
      if(kind==='serve'){
        if(!initial)throw Error('El primer saque ya está registrado.');
        m.servingTeam=side;
        vcApplyAutoLibero(m,false);
      }else if(kind==='setter'){
        if(!SCOUT_POS.includes(pos)||!player||String(m.lineup?.[side]?.[pos])!==player||
           String(m.baseLineup?.[side]?.[pos])!==player||!Number.isInteger(number)||number<1||number>99||
           (side==='ours'&&m.libero?.activePosition===pos))throw Error('Colocador no disponible.');
        const key=side==='ours'?'rotationNo':'opponentRotationNo';
        const rotation=Number(pos.slice(1)),previous=m[key];
        m[key]=rotation;
        const start=m.workflow?.setLineups?.[setNumber];
        if(initial&&start)start[key]=rotation;
        // The native archive maps unknown event types to substitutions.
        // Store a typed note so a setter correction never increments that counter.
        const createdAt=scoutNow(),code=(side==='ours'?'':'a')+'P'+number;
        m.events=scoutArr(m.events);
        m.events.push({type:'note',action:'setter',code,subject:code,note:'Colocador en '+pos.toUpperCase(),
          uid:'setter_'+m.id+'_'+setNumber+'_'+m.events.length+'_'+createdAt,
          team:side,setNumber:set.number,position:pos,number,createdAt,
          rotationNo:m.rotationNo,opponentRotationNo:m.opponentRotationNo,
          previousRotation:previous,rotation,scoreUs:set.scoreUs,scoreOpponent:set.scoreOpponent});
      }else throw Error('Comando de alineación desconocido.');
      if(m.liveRally)m.liveRally.startSnapshot=null;
      scoutSave(false);
      return m;
    }
    const ids=SCOUT_POS.map(p=>Number(patch.ours?.[p])||null);
    if(ids.filter(Boolean).length!==6||new Set(ids).size!==6){
      throw new Error('Debes asignar seis jugadores distintos.');
    }
    const activeSet=scoutSet(m);
    const initial=activeSet&&!activeSet.finished&&!scoutArr(activeSet.rallies).length&&!Number(activeSet.scoreUs)&&!Number(activeSet.scoreOpponent)&&!scoutArr(m.liveRally?.actions).length;
    if(m.scoutSheet&&!m.dvImport&&initial){
      const rivalNumbers=SCOUT_POS.map(p=>Number(String(patch.opponent?.[p]||'').trim().match(/^#?\s*(\d{1,2})(?:\D|$)/)?.[1])||0);
      if(rivalNumbers.some(n=>!n)||new Set(rivalNumbers).size!==6)throw Error('Debes asignar seis jugadores rivales distintos.');
      if(ids.some(id=>/l[ií]bero/i.test(vcPlayerRole(id)))||SCOUT_POS.some(p=>/l[ií]bero/i.test(patch.opponentRoles?.[p]||'')))throw Error('El líbero no puede ocupar una posición rotacional.');
      if(!['ours','opponent'].includes(patch.servingTeam??m.servingTeam))throw Error('Confirma el primer saque.');
      if(![patch.rotationNo,patch.opponentRotationNo].every(v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=6))throw Error('Confirma ambos colocadores.');
    }
    const libId=Number(patch.liberoId)||null;
    if(libId&&ids.includes(libId))throw new Error('El líbero no puede ocupar una posición rotacional.');
    const mode=['central','phase'].includes(patch.liberoMode)?patch.liberoMode:'single';
    const otherId=Number(patch.secondLiberoId)||null;
    const centerA=Number(patch.firstCentralId)||null,centerB=Number(patch.secondCentralId)||null;
    if(mode!=='single'&&(!libId||!otherId||libId===otherId||ids.includes(otherId))){
      throw new Error('Elige dos líberos distintos, fuera de los seis rotacionales.');
    }
    if(mode==='central'&&(!centerA||!centerB||centerA===centerB||!ids.includes(centerA)||!ids.includes(centerB))){
      throw new Error('Selecciona dos centrales distintos de la alineación.');
    }
    const nextBase=scoutNormalizeLineup(m.baseLineup||m.lineup);
    const nextRoles=scoutNormalizeRoles(m.lineupRoles);
    SCOUT_POS.forEach((pos,i)=>{
      nextBase.ours[pos]=ids[i];
      nextBase.opponent[pos]=String(patch.opponent?.[pos]||'').trim();
      nextRoles.ours[pos]=vcPlayerRole(ids[i]);
      nextRoles.opponent[pos]=String(patch.opponentRoles?.[pos]||'');
    });
    m.baseLineup=nextBase;
    m.lineupRoles=nextRoles;
    m.rotationNo=Math.min(6,Math.max(1,Number(patch.rotationNo)||1));
    m.opponentRotationNo=Math.min(6,Math.max(1,Number(patch.opponentRotationNo)||1));
    if(initial&&['ours','opponent'].includes(patch.servingTeam))m.servingTeam=patch.servingTeam;
    m.libero=scoutNormalizeLibero(m.libero);
    m.libero.playerId=libId;
    m.libero.secondPlayerId=mode!=='single'?otherId:null;
    m.libero.mode=mode;
    m.libero.centralAssignments={first:mode==='central'?centerA:null,second:mode==='central'?centerB:null};
    m.libero.phaseAssignments={K1:mode==='phase'?libId:null,K2:mode==='phase'?otherId:null};
    m.libero.enabled=!!libId;
    m.libero.auto=patch.liberoAuto!==false;
    const requestedCentrals=scoutArr(patch.centralIds).map(Number).filter(id=>ids.includes(id));
    m.libero.centralIds=mode==='central'?[centerA,centerB]:(Array.isArray(patch.centralIds)?[...new Set(requestedCentrals)]:ids.filter(id=>vcHasRole(scoutPlayer(id),'Central')));
    m.libero.activeForId=null;
    m.libero.activePosition='';
    m.libero.activePlayerId=null;
    m.libero.pendingReason='';
    m.libero.lastReplacementAt=-1;
    m.lineup=scoutClone(m.baseLineup);
    vcApplyAutoLibero(m,false);
    scoutV6107SyncOpponentLineup(m);
    scoutV690EnsureMatch(m);
    const set=scoutSet(m);
    if(set&&!scoutArr(set.rallies).length&&(!m.workflow?.setLineups?.[String(m.currentSet)]||(m.scoutSheet&&!m.dvImport&&initial))){
      m.workflow.setLineups[String(m.currentSet)]={
        baseLineup:scoutClone(m.baseLineup),lineup:scoutClone(m.lineup),
        lineupRoles:scoutClone(m.lineupRoles),libero:scoutClone(m.libero),
        rotationNo:m.rotationNo,opponentRotationNo:m.opponentRotationNo,...(m.scoutSheet?{servingTeam:m.servingTeam}:{}),savedAt:scoutNow()
      };
    }
    scoutSave(false);
    return m;
  }
export function openScoutSaved(id,{scoutSession,scoutActive,scoutClockPause,scoutClockResume,scoutSave,showView,botonVista}){const m=scoutSession.scoutingMatches.find(x=>Number(x.id)===Number(id));if(!m)return;const prev=scoutActive();if(prev&&Number(prev.id)!==Number(m.id))scoutClockPause(prev);scoutSession.scoutingActiveId=m.id;scoutClockResume(m);scoutSave();showView('scout-workspace-v900',botonVista('scout-workspace-v900'))}
export function deleteScoutSaved(id,{scoutSession,confirm,scoutSave}){const m=scoutSession.scoutingMatches.find(x=>Number(x.id)===Number(id));if(!m)return;if(!confirm(`¿Eliminar definitivamente el scouting contra ${m.opponent}?`))return;scoutSession.scoutingMatches=scoutSession.scoutingMatches.filter(x=>Number(x.id)!==Number(id));if(Number(scoutSession.scoutingActiveId)===Number(id))scoutSession.scoutingActiveId=null;scoutSave()}
export function createScoutMatch({$,alert,Date,scoutNow,scoutNormalizeMatch,fechaLocalISO,scoutEmptyLineup,scoutEmptySet,scoutSession,scoutClockResume,scoutCloseNewMatch,scoutSave,showView,botonVista,scoutOpenLineup}){const opponent=String($('scout-new-opponent')?.value||'').trim();if(!opponent){alert('Escribe el rival.');return}const id=Date.now(),now=scoutNow(),m=scoutNormalizeMatch({id,linkedMatchId:Number($('scout-new-linked')?.value)||null,date:$('scout-new-date')?.value||fechaLocalISO(),opponent,competition:String($('scout-new-competition')?.value||'').trim(),servingTeam:$('scout-new-serving')?.value||'ours',rotationNo:Number($('scout-new-rotation')?.value)||1,opponentRotationNo:1,lineup:scoutEmptyLineup(),sets:[scoutEmptySet(1)],events:[],currentSet:1,status:'live',clockStartedAt:now,clockAccumulatedMs:0,clockMode:'active-only',createdAt:now,updatedAt:now});scoutSession.scoutingMatches.push(m);scoutSession.scoutingActiveId=id;scoutClockResume(m);scoutCloseNewMatch();scoutSave();showView('scout-workspace-v900',botonVista('scout-workspace-v900'));scoutOpenLineup()}
