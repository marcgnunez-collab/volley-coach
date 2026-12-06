// Canonical scouting operations; host dependencies are explicit.
export function renderScoutCourt(m,{$,SCOUT_POS,scoutCourtSlot,EQUIPOS,equipoActivo}){const own=$('scout-own-court'),rival=$('scout-rival-court');if(own)own.innerHTML=SCOUT_POS.map(p=>scoutCourtSlot(m,p,'ours')).join('');if(rival)rival.innerHTML=SCOUT_POS.map(p=>scoutCourtSlot(m,p,'opponent')).join('');if($('scout-own-label'))$('scout-own-label').textContent=EQUIPOS[equipoActivo].nombre;if($('scout-rival-label'))$('scout-rival-label').textContent=m.opponent;if($('scout-own-rotation-label'))$('scout-own-rotation-label').textContent=`Rotación R${m.rotationNo}`;if($('scout-rival-rotation-label'))$('scout-rival-rotation-label').textContent=`Rotación R${m.opponentRotationNo||1}`}

export function renderScoutActions(m,{$,scoutSet,scoutPlayerName,esc,SCOUT_SKILLS}){const box=$('scout-current-actions'),s=scoutSet(m);if($('scout-rally-title'))$('scout-rally-title').textContent=`${s?.scoreUs||0}–${s?.scoreOpponent||0} · ${m.servingTeam==='ours'?'sacamos':'saca el rival'}`;if(!box)return;box.innerHTML=m.liveRally.actions.length?m.liveRally.actions.map(a=>{const player=a.team==='ours'?scoutPlayerName(a.playerId):a.playerLabel||'Rival',zones=a.startZone&&a.endZone?` · ${a.startZone}→${a.endZone}`:'';return `<div class="scout-action-item"><div class="scout-action-code">${esc(a.code)}</div><div class="scout-action-copy"><strong>${esc(player)} · ${esc(SCOUT_SKILLS[a.skill])}</strong><small>${a.team==='ours'?'Nuestro equipo':'Rival'}${zones}</small></div><div class="scout-eval">${esc(a.evaluation)}</div></div>`}).join(''):'<div class="scout-action-empty">Todavía no hay acciones en este rally.</div>'}

export function renderScoutRallies(m,{scoutSet,$,scoutArr}){const s=scoutSet(m),box=$('scout-rally-list');if(!box)return;const rallies=scoutArr(s?.rallies).slice().reverse();box.innerHTML=rallies.length?rallies.map(r=>`<div class="scout-rally-item"><div class="scout-rally-score">${r.scoreAfter.us}–${r.scoreAfter.opponent}</div><div class="scout-rally-copy"><strong>R${r.rotationBefore} · ${r.actions.length} acciones</strong><small>${r.servingBefore==='ours'?'Saque nuestro':'Saque rival'}${r.actions.length?' · '+r.actions.map(a=>a.code).join('  '):''}</small></div><span class="scout-rally-winner ${r.winner==='ours'?'ours':''}">${r.winner==='ours'?'Punto nuestro':'Punto rival'}</span></div>`).join(''):'<div class="scout-action-empty">Aún no hay rallies cerrados en este set.</div>';if($('scout-rally-count'))$('scout-rally-count').textContent=`${rallies.length} rallies`}

export function renderScoutSets(m,{$,scoutArr}){const box=$('scout-set-list');if(!box)return;box.innerHTML=scoutArr(m.sets).map(s=>`<div class="scout-set-row"><strong>Set ${s.number}</strong><span>${s.finished?(s.winner==='ours'?'Ganado':s.winner==='opponent'?'Perdido':'Cerrado'):'En juego'} · ${s.rallies.length} rallies</span><b>${s.scoreUs}–${s.scoreOpponent}</b></div>`).join('')}

export function renderScoutEnded(m,{scoutSet,$,scoutSetsScore}){const s=scoutSet(m),box=$('scout-set-ended');if(!box)return;if(m.status==='finished'){box.classList.remove('hidden');const score=scoutSetsScore(m);box.innerHTML=`<strong>Partido finalizado · ${score.us}–${score.opponent} sets</strong><div class="scout-set-ended-actions"><button class="ghost" onclick="v121UndoRally()">Reabrir último rally</button></div>`;return}if(s?.finished){box.classList.remove('hidden');box.innerHTML=`<strong>Set ${s.number} cerrado · ${s.scoreUs}–${s.scoreOpponent}. ¿Quién realiza el primer saque del siguiente set?</strong><div class="scout-set-ended-actions"><button class="primary" onclick="scoutNextSet('ours')">Sacamos nosotros</button><button class="ghost" onclick="scoutNextSet('opponent')">Saca el rival</button></div>`}else box.classList.add('hidden')}

export function renderScoutSaved({$,scoutSession,scoutSetsScore,esc,scoutActionCount}){const box=$('scout-saved-list');if(!box)return;const arr=scoutSession.scoutingMatches.slice().sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));box.innerHTML=arr.length?arr.map(m=>{const sc=scoutSetsScore(m),active=Number(m.id)===Number(scoutSession.scoutingActiveId);return `<div class="scout-saved-item"><div><strong>${esc(m.opponent)} · ${sc.us}–${sc.opponent} sets ${active?'· ACTIVO':''}</strong><small>${esc(m.date)}${m.competition?' · '+esc(m.competition):''} · ${m.status==='finished'?'Finalizado':(m.manualSavedAt?'Guardado · editable':'En curso')} · ${scoutActionCount(m)} acciones</small></div><div class="scout-saved-actions"><button class="ghost" onclick="scoutOpenSaved(${m.id})">Abrir</button><button class="ghost download" onclick="return scoutV752ExportOfficialPDF(${m.id})" title="Hoja estadística oficial">PDF hoja</button><button class="ghost download" onclick="scoutExportCSV(${m.id})">CSV</button><button class="danger" onclick="scoutDeleteSaved(${m.id})">Eliminar</button></div></div>`}).join(''):'<div class="scout-action-empty">No hay partidos de scouting guardados.</div>'}

export function exitScoutArchive({document,showView,botonVista,window}){
  document.body.classList.remove('scout-live-compact');
  const btn=document.getElementById('scout-v690-live-btn');
  if(btn)btn.textContent='▣ Modo Live';
  showView('scout-dashboard',botonVista('scout-dashboard'));
  if(typeof window.scoutRenderHome==='function')window.scoutRenderHome();
}

export function submitScoutManualAction({scoutActive,scoutSet,$,v860ZoneToken,v870CleanToken,v870FieldValue,scoutV6108NormalizeZoneInput,alert,v880OriginCoord,v880DestCoord,V880_CONTACT_SKILLS,v880DataVolleyFields,v20576CommitDirectAction}){
  const expectedMatch=scoutActive(),expectedSet=scoutSet(expectedMatch);
  const team=$('scout-action-team')?.value||'ours',pv=$('scout-action-player')?.value||'',skill=$('scout-action-skill')?.value||'S',
    combo=$('scout-action-combo')?.value||'',start=v860ZoneToken($('scout-action-start')?.value||'',$('scout-action-start-sub')?.value||''),
    end=v860ZoneToken($('scout-action-end')?.value||'',$('scout-action-end-sub')?.value||''),serve=$('scout-action-serve-type')?.value||'',
    direction=$('scout-action-direction')?.value||'',blockers=$('scout-action-blockers')?.value??'',
    target=String($('scout-v840-block-target')?.value||'').replace(/\D/g,'').slice(0,3),
    dvCode=v870CleanToken(v870FieldValue('scout-action-dv-code'),6),tempo=v870FieldValue('scout-action-tempo'),
    subtype=v870FieldValue('scout-action-subtype'),setType=v870FieldValue('scout-action-set-type'),
    special=v870CleanToken(v870FieldValue('scout-action-special'),10),custom=v870CleanToken(v870FieldValue('scout-action-custom'),5),
    locationMode=skill==='A'?($('scout-action-location-mode')?.value||'zones'):'zones',
    endCone=skill==='A'&&($('scout-action-location-mode')?.value==='cones')?Number($('scout-action-end-cone')?.value)||null:null;

  let zones=scoutV6108NormalizeZoneInput(skill,start,end);
  if(skill==='B'){const z=start||end;zones={startZone:z,endZone:'',contactZone:z,sourceZone:'',zoneInferred:false}}
  if(skill==='A'&&locationMode==='cones'){
    zones={...zones,startZone:start,endZone:'',contactZone:'',sourceZone:'',zoneInferred:false};
    if(!start||!endCone){alert('Para ataque por conos selecciona zona de origen y cono de destino.');return}
  }

  const action={team,playerId:team==='ours'?Number(pv)||null:null,playerLabel:team==='opponent'?pv:'',skill,
    evaluation:$('scout-action-eval')?.value||'!',...zones,serveType:skill==='S'?serve:'',receivedServeType:skill==='R'?serve:'',
    phase:$('scout-action-phase')?.value||'',setTarget:skill==='E'?combo:'',attackCombo:skill==='A'?combo:'',
    attackCode:skill==='A'?dvCode:'',setterCall:skill==='E'?dvCode:'',attackTempo:skill==='A'?tempo:'',setTempo:skill==='E'?tempo:'',
    dvSetType:(skill==='A'||skill==='E')?setType:'',skillSubtype:subtype,specialCode:special,customCode:custom,
    attackDirection:skill==='A'?direction:'',blockers:(skill==='A'||skill==='B')?String(blockers):'',blockTargetNumber:skill==='B'?target:'',
    locationMode,endCone,startCoordinate:v880OriginCoord,endCoordinate:locationMode==='zones'?v880DestCoord:null,
    contactCoordinate:V880_CONTACT_SKILLS.has(skill)?(v880DestCoord||v880OriginCoord):null};
  Object.assign(action,v880DataVolleyFields(action,expectedMatch));
  return v20576CommitDirectAction(action,expectedMatch,expectedSet);
}
