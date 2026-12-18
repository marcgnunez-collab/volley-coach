/* Canonical Scouting mutations. All host dependencies are explicit parameters.
 * The compatibility shell owns DOM, persistence, and legacy state normalization. */
export function ensureScoutRallyStart(m,{scoutCurrentRallySnapshot}){if(!m.liveRally.startSnapshot)m.liveRally.startSnapshot=scoutCurrentRallySnapshot(m)}

export function resetScoutLiveRally(m,{Date,scoutNow,scoutElapsed}){m.liveRally={id:Date.now(),actions:[],startedAt:scoutNow(),scoutStartMs:scoutElapsed(m),startSnapshot:null}}

export function startScoutNextSet(serving,{scoutActive,scoutSet,scoutEmptySet,scoutResetLiveRally,scoutSave,setTimeout,scoutOpenLineup}){const m=scoutActive(),s=scoutSet(m);if(!m||!s?.finished||m.status==='finished')return;m.currentSet=s.number+1;m.sets.push(scoutEmptySet(m.currentSet));m.servingTeam=serving==='opponent'?'opponent':'ours';scoutResetLiveRally(m);scoutSave();setTimeout(()=>scoutOpenLineup(),40)}

export function writeScoutUndo({scoutActive,scoutSet,window,scoutNormalizeLineup,scoutNormalizeLibero,scoutNormalizeRoles,scoutClone,scoutV20557SelectRecord,scoutSave}){const m=scoutActive(),s=scoutSet(m);if(!m||!s||!s.rallies.length)return;if(s.finished){s.finished=false;s.winner=null;s.endedAt=null;if(m.status==='finished'){m.status='live';m.endedAt=null}}const r=s.rallies.pop(),nativeUndoPlan={scoreUs:Number(r.scoreBefore.us)||0,scoreOpponent:Number(r.scoreBefore.opponent)||0,servingTeam:r.servingBefore,rotationNo:r.rotationBefore,opponentRotationNo:r.opponentRotationBefore||1};let restoration=nativeUndoPlan;const undoBridge=window.VC_NATIVE_RALLY_PLAN_2060;if(undoBridge?.VERSION==='20.6.0'&&undoBridge.nativeOnly===true&&undoBridge.singleNativeWriter===true&&typeof undoBridge.undo==='function'){try{const candidate=undoBridge.undo(r);if(candidate&&Object.keys(nativeUndoPlan).every(key=>Object.is(candidate[key],nativeUndoPlan[key])))restoration=candidate}catch(_){}}s.scoreUs=restoration.scoreUs;s.scoreOpponent=restoration.scoreOpponent;m.servingTeam=restoration.servingTeam;m.rotationNo=restoration.rotationNo;m.opponentRotationNo=restoration.opponentRotationNo;m.lineup=scoutNormalizeLineup(r.lineupBefore);m.baseLineup=r.baseLineupBefore?scoutNormalizeLineup(r.baseLineupBefore):scoutNormalizeLineup(r.lineupBefore);m.libero=r.liberoBefore?scoutNormalizeLibero(r.liberoBefore):scoutNormalizeLibero(m.libero);m.lineupRoles=r.lineupRolesBefore?scoutNormalizeRoles(r.lineupRolesBefore):scoutNormalizeRoles(m.lineupRoles);m.liveRally={id:r.id,actions:scoutClone(r.actions),startedAt:r.startedAt,scoutStartMs:Number(r.scoutStartMs)||0,startSnapshot:{servingBefore:r.servingBefore,rotationBefore:r.rotationBefore,opponentRotationBefore:r.opponentRotationBefore||1,lineupBefore:scoutClone(r.lineupBefore),scoreBefore:scoutClone(r.scoreBefore)}};if(typeof scoutV20557SelectRecord==='function'){const nativeLive=m.liveRally;m.liveRally=scoutV20557SelectRecord('restore',{rally:r,actions:nativeLive.actions,lineupBefore:nativeLive.startSnapshot.lineupBefore,scoreBefore:nativeLive.startSnapshot.scoreBefore},nativeLive)}scoutSave()}

export function writeScoutPoint(winner,{scoutActive,scoutSet,window,vcEnsureProMatch,scoutV6107SyncOpponentLineup,vcApplyAutoLibero,scoutEnsureRallyStart,scoutCurrentRallySnapshot,scoutClone,scoutV6107NextRotation,scoutNow,scoutElapsed,scoutV20557SelectRecord,vcRotateBase,scoutRotateTeamLineup,scoutArr,scoutResetLiveRally,scoutSetHasWinner,scoutSetsScore,V6107_VERSION,scoutSave}){
  const m=scoutActive(),s=scoutSet(m);
  if(!m||!s||m.status==='finished'||s.finished)return;
  if(!m.dvImport&&m.scoutSheet){
    const ids=['p1','p2','p3','p4','p5','p6'].map(p=>Number(m.baseLineup?.ours?.[p]||m.lineup?.ours?.[p])||null).filter(Boolean);
    if(ids.length!==6||new Set(ids).size!==6){window.alert?.('Confirma primero la alineación inicial de seis jugadores distintos (P1–P6).');window.scoutOpenLineup?.();return;}
  }
  if(typeof window.scoutV680ValidateBeforePoint==='function'&&!window.scoutV680ValidateBeforePoint(m))return;
  vcEnsureProMatch(m);scoutV6107SyncOpponentLineup(m);vcApplyAutoLibero(m,false);scoutEnsureRallyStart(m);
  const before=m.liveRally.startSnapshot||scoutCurrentRallySnapshot(m),
        baseBefore=scoutClone(m.baseLineup),liberoBefore=scoutClone(m.libero),rolesBefore=scoutClone(m.lineupRoles);
  /* V20.6.0: live writer applies TypeScript plans only after exact parity. */
  const nativePlan={scoreUs:winner==='ours'?Number(s.scoreUs)+1:s.scoreUs,
    scoreOpponent:winner==='ours'?s.scoreOpponent:Number(s.scoreOpponent)+1,
    winner:winner==='opponent'?'opponent':'ours',
    servingTeam:winner==='ours'?'ours':'opponent',
    rotateOurs:winner==='ours'&&before.servingBefore==='opponent',
    rotateOpponent:winner!=='ours'&&before.servingBefore==='ours',
    rotationNo:winner==='ours'&&before.servingBefore==='opponent'?scoutV6107NextRotation(m.rotationNo,1):m.rotationNo,
    opponentRotationNo:winner!=='ours'&&before.servingBefore==='ours'?scoutV6107NextRotation(m.opponentRotationNo,1):m.opponentRotationNo};
  let typedPlan=null;
  const nativePlanBridge=window.VC_NATIVE_RALLY_PLAN_2060;
  if(nativePlanBridge?.VERSION==='20.6.0'&&nativePlanBridge.nativeOnly===true&&
     nativePlanBridge.singleNativeWriter===true&&typeof nativePlanBridge.point==='function'){
    try{
      const candidate=nativePlanBridge.point({winner,scoreUs:s.scoreUs,scoreOpponent:s.scoreOpponent,
        servingBefore:before.servingBefore,rotationNo:m.rotationNo,opponentRotationNo:m.opponentRotationNo});
      if(candidate&&Object.keys(nativePlan).every(key=>Object.is(candidate[key],nativePlan[key])))typedPlan=candidate;
    }catch(_){}
  }
  if(typedPlan){s.scoreUs=typedPlan.scoreUs;s.scoreOpponent=typedPlan.scoreOpponent}
  else if(winner==='ours')s.scoreUs++;else s.scoreOpponent++;
  const lineupBefore=scoutClone(before.lineupBefore),scoreBefore=scoutClone(before.scoreBefore),
        actions=scoutClone(m.liveRally.actions),endedAt=scoutNow(),scoutEndMs=scoutElapsed(m);
  const closeSource={live:m.liveRally,before,setNumber:s.number,baseBefore,liberoBefore,rolesBefore,
    lineupBefore,scoreBefore,scoreUs:s.scoreUs,scoreOpponent:s.scoreOpponent,
    winner,actions,endedAt,scoutEndMs};
  const nativeRally={id:m.liveRally.id,setNumber:s.number,servingBefore:before.servingBefore,
    rotationBefore:before.rotationBefore,opponentRotationBefore:before.opponentRotationBefore,
    lineupBefore,baseLineupBefore:baseBefore,liberoBefore,lineupRolesBefore:rolesBefore,
    scoreBefore,scoreAfter:{us:s.scoreUs,opponent:s.scoreOpponent},
    winner:winner==='opponent'?'opponent':'ours',actions,startedAt:m.liveRally.startedAt,
    endedAt,scoutStartMs:Number(m.liveRally.scoutStartMs)||0,scoutEndMs};
  const rally=typeof scoutV20557SelectRecord==='function'?
    scoutV20557SelectRecord('close',closeSource,nativeRally):nativeRally;
  s.rallies.push(rally);
  if(winner==='ours'){
    if(typedPlan?typedPlan.rotateOurs:before.servingBefore==='opponent'){
      vcRotateBase(m,1);
      m.rotationNo=typedPlan?typedPlan.rotationNo:scoutV6107NextRotation(m.rotationNo,1);
    }
    m.servingTeam=typedPlan?typedPlan.servingTeam:'ours';
  }else{
    if(typedPlan?typedPlan.rotateOpponent:before.servingBefore==='ours'){
      m.lineup=scoutRotateTeamLineup(m.lineup,'opponent',1);
      m.baseLineup.opponent=scoutClone(m.lineup.opponent);
      m.opponentRotationNo=typedPlan?typedPlan.opponentRotationNo:scoutV6107NextRotation(m.opponentRotationNo,1);
    }
    m.servingTeam=typedPlan?typedPlan.servingTeam:'opponent';
  }
  const vcIntegrityEventsBefore=scoutArr(m.events).length;
  vcApplyAutoLibero(m,true);
  // Associate automatic libero transitions with this exact rally for reliable undo.
  scoutArr(m.events).slice(vcIntegrityEventsBefore).forEach(e=>{
    if(e?.type==='libero_auto')e.rallyId=Number(rally.id)||null;
  });
  scoutV6107SyncOpponentLineup(m);scoutResetLiveRally(m);
  if(scoutSetHasWinner(s)){
    s.finished=true;s.winner=s.scoreUs>s.scoreOpponent?'ours':'opponent';s.endedAt=scoutNow();
    const sets=scoutSetsScore(m);m.resultComplete=sets.us>=3||sets.opponent>=3;if(m.resultComplete&&!m.resultCompleteAt)m.resultCompleteAt=scoutNow();
  }
  m.status='live';m.endedAt=null;m.dataVersion=V6107_VERSION;
  scoutSave();
}
