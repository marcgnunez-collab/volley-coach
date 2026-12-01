/* VC20741_SOURCE_BEGIN:v5117-postmatch-script */

(function(){
  const scoreLabels={1:'1 · Muy bajo',2:'2 · Bajo',3:'3 · Correcto',4:'4 · Bueno',5:'5 · Excelente'};
  const scoreOptions=value=>`<option value="">Sin valorar</option>`+[1,2,3,4,5].map(n=>`<option value="${n}" ${Number(value)===n?'selected':''}>${scoreLabels[n]}</option>`).join('');

  function cloneSafe(v){try{return JSON.parse(JSON.stringify(v))}catch(_){return v}}
  function normalizeTeamEval(v){
    v=v&&typeof v==='object'?v:{};
    return {
      overall:v.overall===''?'':Number(v.overall||0)||'',
      technique:v.technique===''?'':Number(v.technique||0)||'',
      tactics:v.tactics===''?'':Number(v.tactics||0)||'',
      attitude:v.attitude===''?'':Number(v.attitude||0)||'',
      notes:String(v.notes||'')
    };
  }
  function normalizePlayerEvals(list){
    return Array.isArray(list)?list.filter(Boolean).map(r=>({
      id:Number(r.id)||0,
      played:r.played!==false,
      rating:r.rating===''?'':Number(r.rating||0)||'',
      note:String(r.note||''),
      name:String(r.name||''),
      number:r.number??'',
      positions:Array.isArray(r.positions)?r.positions:[]
    })):[];
  }

  const previousNormalizer=normalizarPartidos;
  normalizarPartidos=function(list){
    const rawById=new Map((Array.isArray(list)?list:[]).filter(Boolean).map(m=>[Number(m.id),m]));
    return previousNormalizer(list).map(m=>{
      const raw=rawById.get(Number(m.id))||{};
      return {
        ...m,
        matchEvaluation:normalizeTeamEval(raw.matchEvaluation||m.matchEvaluation),
        playerEvaluations:normalizePlayerEvals(raw.playerEvaluations||m.playerEvaluations)
      };
    });
  };

  if(typeof vcBuildMatchRecord==='function'){
    const previousBuild=vcBuildMatchRecord;
    vcBuildMatchRecord=function(existing=null){
      const rec=previousBuild(existing);
      rec.matchEvaluation=normalizeTeamEval(existing?.matchEvaluation);
      rec.playerEvaluations=normalizePlayerEvals(existing?.playerEvaluations);
      return rec;
    };
  }

  function collectiveAverage(m){
    const e=normalizeTeamEval(m?.matchEvaluation);
    const vals=[e.overall,e.technique,e.tactics,e.attitude].map(Number).filter(n=>n>0);
    return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:0;
  }

  window.abrirResultadoPartido=function(id){
    const m=partidosEquipo.find(x=>Number(x.id)===Number(id));
    if(!m){alert('No se ha encontrado el partido.');return}
    $('postmatch-id').value=m.id;
    $('postmatch-title').textContent=`${m.status==='Jugado'?'Resultado / valoración':'Añadir resultado'} · ${m.opponent||'Rival'}`;
    $('postmatch-subtitle').textContent=[m.date?matchDateLabel(m.date):'',m.competition,m.round].filter(Boolean).join(' · ');
    $('postmatch-sets-for').value=m.setsFor!==''&&m.setsFor!=null?m.setsFor:'';
    $('postmatch-sets-against').value=m.setsAgainst!==''&&m.setsAgainst!=null?m.setsAgainst:'';
    $('postmatch-set-detail').value=m.setDetail||'';

    const ev=normalizeTeamEval(m.matchEvaluation);
    ['overall','technique','tactics','attitude'].forEach(k=>{
      const el=$(`postmatch-team-${k}`);
      if(el)el.innerHTML=scoreOptions(ev[k]);
    });
    $('postmatch-team-notes').value=ev.notes||'';

    const previous=new Map(normalizePlayerEvals(m.playerEvaluations).map(r=>[Number(r.id),r]));
    const roster=(typeof vcMatchRosterForPDF==='function'?vcMatchRosterForPDF(m,equipoActivo):[]).filter(r=>r.status==='Convocado');
    const box=$('postmatch-player-list');
    box.innerHTML=roster.length?roster.map(r=>{
      const old=previous.get(Number(r.id))||{},played=old.played!==false,positions=(r.positions||[]).filter(Boolean).join(' · ')||'Sin posición';
      return `<div class="postmatch-player-row" data-player-id="${r.id}">
        <div class="postmatch-player-copy"><b>${r.number!==''&&r.number!=null?`#${esc(r.number)} · `:''}${esc(r.name||'Jugador')}</b><small>${esc(positions)}</small></div>
        <select class="postmatch-player-played" onchange="vcPostmatchPlayerToggle(this)"><option ${played?'selected':''}>Jugó</option><option ${!played?'selected':''}>No jugó</option></select>
        <select class="postmatch-player-rating" ${played?'':'disabled'}>${scoreOptions(old.rating)}</select>
        <input class="postmatch-player-note" value="${esc(old.note||'')}" placeholder="${played?'Observación individual':'Motivo / observación'}">
      </div>`;
    }).join(''):'<div class="match-empty">No hay jugadores convocados registrados para este partido.</div>';

    $('postmatch-modal').classList.add('open');
  };

  window.cerrarResultadoPartido=function(){$('postmatch-modal')?.classList.remove('open')};

  window.vcPostmatchPlayerToggle=function(sel){
    const row=sel.closest('.postmatch-player-row'),rating=row?.querySelector('.postmatch-player-rating'),played=sel.value==='Jugó';
    if(rating){rating.disabled=!played;if(!played)rating.value=''}
  };

  window.guardarResultadoPartido=function(){
    const id=Number($('postmatch-id')?.value),m=partidosEquipo.find(x=>Number(x.id)===id);
    if(!m){alert('No se ha encontrado el partido.');return}
    const sf=$('postmatch-sets-for')?.value,sa=$('postmatch-sets-against')?.value;
    if(sf===''||sa===''){alert('Introduce los sets a favor y en contra.');return}
    m.status='Jugado';
    m.setsFor=Number(sf);
    m.setsAgainst=Number(sa);
    m.setDetail=String($('postmatch-set-detail')?.value||'').trim();
    m.matchEvaluation={
      overall:$('postmatch-team-overall')?.value===''?'':Number($('postmatch-team-overall')?.value),
      technique:$('postmatch-team-technique')?.value===''?'':Number($('postmatch-team-technique')?.value),
      tactics:$('postmatch-team-tactics')?.value===''?'':Number($('postmatch-team-tactics')?.value),
      attitude:$('postmatch-team-attitude')?.value===''?'':Number($('postmatch-team-attitude')?.value),
      notes:String($('postmatch-team-notes')?.value||'').trim()
    };
    const roster=(typeof vcMatchRosterForPDF==='function'?vcMatchRosterForPDF(m,equipoActivo):[]);
    const rosterById=new Map(roster.map(r=>[Number(r.id),r]));
    m.playerEvaluations=[...document.querySelectorAll('#postmatch-player-list .postmatch-player-row')].map(row=>{
      const pid=Number(row.dataset.playerId),r=rosterById.get(pid)||{},played=row.querySelector('.postmatch-player-played')?.value!=='No jugó';
      const rating=row.querySelector('.postmatch-player-rating')?.value;
      return {
        id:pid,played,
        rating:played&&rating!==''?Number(rating):'',
        note:String(row.querySelector('.postmatch-player-note')?.value||'').trim(),
        name:String(r.name||''),number:r.number??'',positions:Array.isArray(r.positions)?cloneSafe(r.positions):[]
      };
    });
    guardarPartidos();
    cerrarResultadoPartido();
    renderCompetition();
    renderStats();
    renderDashboardCompetition();
    renderPlanificacion();
  };

  matchCard=function(m){
    const r=matchResult(m),score=m.status==='Jugado'?`${Number(m.setsFor)||0}–${Number(m.setsAgainst)||0}`:'—';
    const statusClass=r==='won'?'won':r==='lost'?'lost':'';
    const roster=(typeof vcMatchRosterForPDF==='function'?vcMatchRosterForPDF(m,equipoActivo):[]).filter(x=>x.status==='Convocado');
    const unavailable=(typeof vcMatchRosterForPDF==='function'?vcMatchRosterForPDF(m,equipoActivo):[]).filter(x=>x.status==='No disponible');
    const avg=collectiveAverage(m);
    return `<article class="match-card">
      <div class="match-card-top"><div>
        <div class="match-date">${esc(matchDateLabel(m.date))}${m.time?' · '+esc(m.time):''}</div>
        <div class="match-opponent">${m.venue==='Casa'?'vs':'@'} ${esc(m.opponent)}</div>
        <div class="match-meta">${esc([m.competition,m.round,m.venue].filter(Boolean).join(' · ')||'Partido')}</div>
        ${m.callTime?`<div class="match-meta">Convocatoria: ${esc(m.callTime)}</div>`:''}
        ${m.focus?.length?`<div class="match-meta"><b>Prioridades:</b> ${m.focus.map(esc).join(' · ')}</div>`:''}
        ${roster.length?`<div class="match-meta">Convocados: ${roster.length}${unavailable.length?` · ${unavailable.length} no disponible${unavailable.length===1?'':'s'}`:''}</div>`:''}
        ${avg?`<span class="match-rating-badge">Valoración colectiva · ${avg.toFixed(1)}/5</span>`:''}
      </div><div style="text-align:right"><div class="match-score">${score}</div><span class="match-status ${statusClass}">${esc(m.status)}</span></div></div>
      <div class="match-actions">
        <button class="ghost" onclick="exportarPDFPartido(${m.id})">PDF</button>
        <button class="ghost" onclick="abrirPartidoModal(${m.id})">Editar</button>
        <button class="${m.status==='Jugado'?'ghost':'match-result-primary'}" onclick="abrirResultadoPartido(${m.id})">${m.status==='Jugado'?'Resultado / valoración':'Añadir resultado'}</button>
        ${m.focus?.length?`<button class="ghost" onclick="matchToSeasonFocus(${m.id})">Llevar a semana</button>`:''}
      </div>
    </article>`;
  };

  /* PDF de partido: solo portada-resumen, sin segunda página. */
  generarPDFPartido=function(m,teamId=equipoActivo){
    try{
      if(!window.jspdf||!window.jspdf.jsPDF)throw new Error('jsPDF no disponible');
      const {jsPDF}=window.jspdf,pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
      const W=pdf.internal.pageSize.getWidth(),H=pdf.internal.pageSize.getHeight(),M=15;
      const navy=[16,43,67],muted=[102,116,128],light=[245,247,249],navy2=[28,66,96],orange=[233,154,50],green=[63,124,99];
      const normal=(s=9.5,c=navy)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(s);pdf.setTextColor(...c)};
      const bold=(s=9.5,c=navy)=>{pdf.setFont('helvetica','bold');pdf.setFontSize(s);pdf.setTextColor(...c)};
      const txt=v=>(typeof limpiarTextoPDF==='function'?limpiarTextoPDF(v):String(v==null?'':v).replace(/\s+/g,' ').trim());
      let y=55;

      const roster=(typeof vcMatchRosterForPDF==='function'?vcMatchRosterForPDF(m,teamId):[]);
      const called=roster.filter(r=>r.status==='Convocado');
      const unavailable=roster.filter(r=>r.status==='No disponible');
      const playerLine=r=>typeof vcMatchPlayerLine==='function'?vcMatchPlayerLine(r):`${r.number!==''&&r.number!=null?'#'+r.number+' · ':''}${r.name||'Jugador'}`;

      const twoColumns=(labels,startY)=>{
        const gap=6,colW=(W-M*2-gap)/2,rowH=5;
        let yy=startY;
        labels.forEach((label,i)=>{
          const col=i%2,row=Math.floor(i/2),x=M+col*(colW+gap),ry=yy+row*rowH;
          pdf.setFillColor(...light);pdf.roundedRect(x,ry-3.2,colW,4.2,1.2,1.2,'F');
          normal(8.3,navy);const line=pdf.splitTextToSize(txt(label),colW-3);pdf.text(line,x+1.5,ry);
        });
        return yy+Math.ceil(labels.length/2)*rowH;
      };

      pdf.setFillColor(...navy);pdf.rect(0,0,W,43,'F');
      bold(8,[210,221,230]);pdf.text('VOLLEY COACH · DOSSIER DE PARTIDO',M,14);
      bold(23,[255,255,255]);pdf.text(txt(EQUIPOS[teamId]?.nombre||'Equipo'),M,25);
      normal(10,[210,221,230]);pdf.text(txt(m.date)||fechaLocalISO(),M,33);

      bold(9,muted);pdf.text('PARTIDO',M,y);y+=6;
      bold(15,navy);const rival=pdf.splitTextToSize(`vs ${txt(m.opponent)||'Rival'}`,W-M*2);pdf.text(rival,M,y);y+=rival.length*6+7;

      const metrics=[['Convocatoria',txt(m.callTime)||'—'],['Hora partido',txt(m.time)||'—'],['Estado',txt(m.status)||'Programado'],['Convocados',String(called.length)]];
      const gap=3,cw=(W-M*2-gap*3)/4;
      metrics.forEach(([a,b],i)=>{const x=M+i*(cw+gap);pdf.setFillColor(...light);pdf.roundedRect(x,y,cw,20,2,2,'F');normal(7.5,muted);pdf.text(a.toUpperCase(),x+4,y+6);bold(12,navy);pdf.text(String(b),x+4,y+14)});
      y+=28;

      bold(9,muted);pdf.text('RESUMEN DEL PARTIDO',M,y);y+=7;
      const rows=[
        ['Competición',txt(m.competition)||'—'],
        ['Jornada / fase',txt(m.round)||'—'],
        ['Condición',txt(m.venue)||'—'],
        ['Resultado',m.status==='Jugado'?`${Number(m.setsFor)||0} - ${Number(m.setsAgainst)||0}`:'Pendiente']
      ];
      rows.forEach(([lab,val])=>{normal(9,navy);pdf.text(lab,M,y);bold(9,navy);pdf.text(String(val),W-M,y,{align:'right'});y+=6.2});
      if(m.status==='Jugado'&&txt(m.setDetail)){normal(8.3,muted);pdf.text(`Sets: ${txt(m.setDetail)}`,M,y);y+=5.5}

      const ev=normalizeTeamEval(m.matchEvaluation),evVals=[ev.overall,ev.technique,ev.tactics,ev.attitude].map(Number).filter(n=>n>0);
      if(evVals.length){
        y+=1;bold(9,muted);pdf.text('VALORACIÓN COLECTIVA',M,y);y+=6;
        const vals=[['Global',ev.overall],['Técnica',ev.technique],['Táctica',ev.tactics],['Actitud',ev.attitude]];
        const cg=3,ccw=(W-M*2-cg*3)/4;
        vals.forEach(([lab,val],i)=>{const x=M+i*(ccw+cg);pdf.setFillColor(...light);pdf.roundedRect(x,y,ccw,13,1.5,1.5,'F');normal(7,muted);pdf.text(lab.toUpperCase(),x+3,y+4.5);bold(10.5,navy2);pdf.text(val?`${val}/5`:'—',x+3,y+10)});
        y+=18;
      }

      bold(9,muted);pdf.text(`CONVOCATORIA · ${called.length}`,M,y);y+=7;
      if(called.length)y=twoColumns(called.map(playerLine),y);
      else{normal(9,muted);pdf.text('No hay convocados registrados.',M,y);y+=7}

      if(unavailable.length&&y<250){
        y+=3;bold(9,muted);pdf.text('NO DISPONIBLES',M,y);y+=6;
        unavailable.forEach((r,i)=>{
          if(y>265)return;
          normal(8.5,navy);const line=`${i+1}. ${playerLine(r)}${r.reason?` · ${r.reason}`:''}`;
          const ls=pdf.splitTextToSize(line,W-M*2);pdf.text(ls,M,y);y+=ls.length*4.3;
        });
      }

      if(Array.isArray(m.focus)&&m.focus.length&&y<266){
        y+=2;bold(8.5,muted);pdf.text('PRIORIDADES',M,y);y+=5;normal(8.4,navy);const ls=pdf.splitTextToSize(m.focus.join(' · '),W-M*2);pdf.text(ls,M,y);y+=ls.length*4.2;
      }

      normal(7.7,muted);pdf.text(`Volley Coach · ${txt(EQUIPOS[teamId]?.nombre||'Equipo')} · ${txt(m.date)||fechaLocalISO()}`,M,H-7);
      const clean=String(m.opponent||'Rival').replace(/[^a-z0-9áéíóúüñ_-]+/gi,'_');
      pdf.save(`Partido_${clean}_${txt(m.date)||fechaLocalISO()}.pdf`);
    }catch(err){console.error(err);alert('No se pudo generar el PDF del partido. Comprueba la conexión e inténtalo de nuevo.')}
  };

  partidosEquipo=normalizarPartidos(partidosEquipo||[]);
  if(equiposData?.[equipoActivo])equiposData[equipoActivo].partidos=cloneSafe(partidosEquipo);
  try{guardarEstadoLocalSinCloud()}catch(_){}
  renderCompetition();
})();

/* VC20741_SOURCE_END:v5117-postmatch-script */;
/* VC20741_SOURCE_BEGIN:v5118-player-number-order */

(function(){
  function vcNumOrderValue(v){
    if(v===null || v===undefined || String(v).trim()==='') return Number.POSITIVE_INFINITY;
    const n=Number(v);
    return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
  }
  function vcPlayerNumberCompare(a,b){
    const an=vcNumOrderValue(a?.number), bn=vcNumOrderValue(b?.number);
    if(an!==bn) return an-bn;
    const aHas=Number.isFinite(an), bHas=Number.isFinite(bn);
    if(aHas!==bHas) return aHas ? -1 : 1;
    return String(a?.name||'').localeCompare(String(b?.name||''),'es',{sensitivity:'base',numeric:true});
  }
  function vcSortPlayersByNumber(list){
    return (Array.isArray(list)?list:[]).slice().sort(vcPlayerNumberCompare);
  }
  function vcSortActivePlayersInPlace(){
    if(Array.isArray(jugadoresEquipo)) jugadoresEquipo.sort(vcPlayerNumberCompare);
    if(equiposData?.[equipoActivo] && Array.isArray(equiposData[equipoActivo].jugadores)){
      equiposData[equipoActivo].jugadores.sort(vcPlayerNumberCompare);
    }
  }
  function vcSnapshotNumberCompare(a,b){
    return vcPlayerNumberCompare(
      {number:a?.number,name:a?.name},
      {number:b?.number,name:b?.name}
    );
  }
  function vcSortSnapshot(list){
    return (Array.isArray(list)?list:[]).slice().sort(vcSnapshotNumberCompare);
  }

  window.vcSortPlayersByNumber=vcSortPlayersByNumber;
  window.vcPlayerNumberCompare=vcPlayerNumberCompare;

  /* Mantiene la plantilla activa ordenada cada vez que se carga o guarda. */
  vcSortActivePlayersInPlace();

  if(typeof cargarEquipoEnVariables==='function'){
    const prevLoadTeam=cargarEquipoEnVariables;
    cargarEquipoEnVariables=function(id){
      const result=prevLoadTeam(id);
      vcSortActivePlayersInPlace();
      return result;
    };
  }
  if(typeof ppSave==='function'){
    const prevPpSave=ppSave;
    ppSave=function(){
      vcSortActivePlayersInPlace();
      return prevPpSave();
    };
  }
  if(typeof renderPlayers==='function'){
    const prevRenderPlayers=renderPlayers;
    renderPlayers=function(){
      vcSortActivePlayersInPlace();
      return prevRenderPlayers();
    };
  }
  if(typeof renderSessionRoster==='function'){
    const prevRenderSessionRoster=renderSessionRoster;
    renderSessionRoster=function(){
      vcSortActivePlayersInPlace();
      return prevRenderSessionRoster();
    };
  }
  if(typeof abrirRosterEjercicio==='function'){
    const prevAbrirRosterEjercicio=abrirRosterEjercicio;
    abrirRosterEjercicio=function(id){
      vcSortActivePlayersInPlace();
      return prevAbrirRosterEjercicio(id);
    };
  }
  if(typeof exportarInformeEquipoJugadores==='function'){
    const prevInformePlantilla=exportarInformeEquipoJugadores;
    exportarInformeEquipoJugadores=function(){
      vcSortActivePlayersInPlace();
      return prevInformePlantilla();
    };
  }

  /* Cualquier acceso de solo lectura a la plantilla devuelve dorsal ascendente. */
  if(typeof vcTeamPlayers==='function'){
    const prevTeamPlayers=vcTeamPlayers;
    vcTeamPlayers=function(teamId){
      return vcSortPlayersByNumber(prevTeamPlayers(teamId));
    };
  }

  /* Los snapshots nuevos también se guardan ya ordenados. */
  if(typeof vcParticipantSnapshot==='function'){
    const prevParticipantSnapshot=vcParticipantSnapshot;
    vcParticipantSnapshot=function(ids,teamId=equipoActivo){
      return vcSortSnapshot(prevParticipantSnapshot(ids,teamId));
    };
  }
  if(typeof vcMatchParticipantSnapshot==='function'){
    const prevMatchSnapshot=vcMatchParticipantSnapshot;
    vcMatchParticipantSnapshot=function(ids,teamId=equipoActivo){
      return vcSortSnapshot(prevMatchSnapshot(ids,teamId));
    };
  }

  /* Entrenamientos e históricos: orden nominal por dorsal incluso si usan snapshots antiguos. */
  if(typeof vcSessionParticipantLabels==='function'){
    vcSessionParticipantLabels=function(h,teamId=equipoActivo){
      if(Array.isArray(h?.participantSnapshot) && h.participantSnapshot.length){
        return vcSortSnapshot(h.participantSnapshot).map(vcSnapshotLabel);
      }
      const ids=Array.isArray(h?.playerIds)?h.playerIds.map(Number):[];
      const idSet=new Set(ids);
      const players=vcSortPlayersByNumber(vcTeamPlayers(teamId).filter(p=>idSet.has(Number(p.id))));
      const foundIds=new Set(players.map(p=>Number(p.id)));
      const labels=players.map(p=>`${p.number!==''&&p.number!=null?'#'+p.number+' · ':''}${p.name}`);
      ids.filter(id=>!foundIds.has(Number(id))).sort((a,b)=>a-b).forEach(id=>labels.push(`Jugador ${id}`));
      return labels;
    };
  }
  if(typeof vcExerciseParticipantLabels==='function'){
    vcExerciseParticipantLabels=function(e,h={},teamId=equipoActivo){
      if(Array.isArray(e?.participantSnapshot) && e.participantSnapshot.length){
        return vcSortSnapshot(e.participantSnapshot).map(vcSnapshotLabel);
      }
      const ids=typeof vcExerciseParticipantIds==='function'
        ? vcExerciseParticipantIds(e,h)
        : (Array.isArray(e?.playerIds)?e.playerIds:(Array.isArray(h?.playerIds)?h.playerIds:[]));
      const idSet=new Set((ids||[]).map(Number));
      const players=vcSortPlayersByNumber(vcTeamPlayers(teamId).filter(p=>idSet.has(Number(p.id))));
      const foundIds=new Set(players.map(p=>Number(p.id)));
      const labels=players.map(p=>`${p.number!==''&&p.number!=null?'#'+p.number+' · ':''}${p.name}`);
      (ids||[]).map(Number).filter(id=>!foundIds.has(id)).sort((a,b)=>a-b).forEach(id=>labels.push(`Jugador ${id}`));
      return labels;
    };
  }

  /* Convocatorias / resultados / PDF de partido. */
  if(typeof vcMatchRosterForPDF==='function'){
    const prevMatchRosterForPDF=vcMatchRosterForPDF;
    vcMatchRosterForPDF=function(m,teamId=equipoActivo){
      return (prevMatchRosterForPDF(m,teamId)||[]).slice().sort(vcPlayerNumberCompare);
    };
  }

  if(typeof matchRosterOptions==='function'){
    matchRosterOptions=function(selected=[],rosterStatus=[]){
      const box=$('match-roster-list'); if(!box)return;
      const selectedSet=new Set((selected||[]).map(Number));
      const state=new Map((Array.isArray(rosterStatus)?rosterStatus:[]).map(r=>[Number(r.id),r]));
      box.innerHTML=vcSortPlayersByNumber(jugadoresEquipo||[]).map(p=>{
        const old=state.get(Number(p.id));
        const status=old?.status||(selectedSet.has(Number(p.id))?'Convocado':'No convocado');
        const reason=old?.reason||'';
        const pos=ppPositions(p).join(' · ')||'Sin posición';
        return `<div class="match-roster-pro-row" data-player-id="${p.id}">
          <div class="match-roster-pro-player"><b>${p.number!==''&&p.number!=null?`#${esc(p.number)} · `:''}${esc(p.name)}</b><small>${esc(pos)}</small></div>
          <select class="match-player-status" onchange="vcMatchRosterStatusChange(this)">
            <option ${status==='Convocado'?'selected':''}>Convocado</option>
            <option ${status==='No disponible'?'selected':''}>No disponible</option>
            <option ${status==='No convocado'?'selected':''}>No convocado</option>
          </select>
          <input class="match-roster-reason ${status==='No disponible'?'':'hidden'}" value="${esc(reason)}" placeholder="Motivo de la ausencia">
        </div>`;
      }).join('')||'<div class="match-empty">Primero añade jugadores a este equipo.</div>';
    };
  }

  /* Nombres de ejercicios y chips individuales respetan el mismo orden. */
  if(typeof exerciseRosterNames==='function'){
    exerciseRosterNames=function(ids){
      const set=new Set((ids||[]).map(Number));
      return vcSortPlayersByNumber((jugadoresEquipo||[]).filter(p=>set.has(Number(p.id))))
        .map(p=>`${p.number!==''&&p.number!=null?'#'+p.number+' · ':''}${p.name}`);
    };
  }

  /* Ordena cualquier snapshot histórico ya cargado en memoria sin cambiar sus dorsales. */
  try{
    ['infantil','cadete'].forEach(team=>{
      const data=equiposData?.[team];
      if(!data)return;
      if(Array.isArray(data.jugadores)) data.jugadores.sort(vcPlayerNumberCompare);
      (data.historial||[]).forEach(h=>{
        if(Array.isArray(h.participantSnapshot)) h.participantSnapshot=vcSortSnapshot(h.participantSnapshot);
        (h.ejercicios||[]).forEach(e=>{if(Array.isArray(e?.participantSnapshot))e.participantSnapshot=vcSortSnapshot(e.participantSnapshot)});
      });
      (data.planificacion||[]).forEach(h=>{
        if(Array.isArray(h.participantSnapshot)) h.participantSnapshot=vcSortSnapshot(h.participantSnapshot);
        (h.ejercicios||[]).forEach(e=>{if(Array.isArray(e?.participantSnapshot))e.participantSnapshot=vcSortSnapshot(e.participantSnapshot)});
      });
      (data.partidos||[]).forEach(m=>{
        if(Array.isArray(m.participantSnapshot))m.participantSnapshot=vcSortSnapshot(m.participantSnapshot);
        if(Array.isArray(m.rosterStatus))m.rosterStatus.sort(vcPlayerNumberCompare);
        if(Array.isArray(m.playerEvaluations))m.playerEvaluations.sort(vcPlayerNumberCompare);
      });
    });
  }catch(err){console.warn('No se pudo ordenar algún histórico por dorsal',err)}

  /* Refresca las vistas visibles con el nuevo criterio. */
  try{
    renderPlayers();
    renderSessionRoster();
    renderCompetition();
  }catch(_){}
})();

/* VC20741_SOURCE_END:v5118-player-number-order */;
/* VC20741_SOURCE_BEGIN:v5119-match-position-script */

(function(){
  const uniqPositions=list=>{
    const seen=new Set(),out=[];
    (Array.isArray(list)?list:[]).forEach(v=>{
      const s=String(v||'').trim();
      if(s && !seen.has(s)){seen.add(s);out.push(s)}
    });
    return out;
  };

  function playerPositionsForMatch(p){
    try{return uniqPositions(typeof ppPositions==='function'?ppPositions(p):[p?.position,p?.secondaryPosition])}
    catch(_){return uniqPositions([p?.position,p?.secondaryPosition])}
  }

  function ensureCadetePositionNote(){
    const roster=$('match-roster-list');
    if(!roster)return;
    let note=document.getElementById('match-position-note');
    if(!note){
      note=document.createElement('div');
      note.id='match-position-note';
      note.className='match-position-note';
      note.textContent='Cadete · si un jugador tiene varias posiciones, selecciona la posición con la que irá convocado en este partido.';
      const legend=document.getElementById('match-roster-legend');
      if(legend)legend.after(note); else roster.before(note);
    }
    note.classList.toggle('show',equipoActivo==='cadete');
  }

  /* Conserva la posición elegida al normalizar convocatorias antiguas/nuevas. */
  vcNormalizeMatchRosterStatus=function(m,teamId=equipoActivo){
    const raw=vcSafeArray(m?.rosterStatus);
    if(raw.length){
      return raw.map(r=>({
        id:Number(r.id)||0,
        status:String(r.status||'No convocado'),
        reason:String(r.reason||''),
        name:String(r.name||''),
        number:r.number??'',
        positions:uniqPositions(r.positions),
        matchPosition:String(r.matchPosition||r.selectedPosition||'')
      })).sort(typeof vcPlayerNumberCompare==='function'?vcPlayerNumberCompare:()=>0);
    }
    const called=new Set(vcUniqueNumbers(m?.playerIds));
    return vcTeamPlayers(teamId).map(p=>{
      const positions=playerPositionsForMatch(p);
      return {
        id:Number(p.id),
        status:called.has(Number(p.id))?'Convocado':'No convocado',
        reason:'',
        name:String(p.name||''),
        number:p.number??'',
        positions,
        matchPosition:teamId==='cadete'?(positions[0]||''):''
      };
    }).sort(typeof vcPlayerNumberCompare==='function'?vcPlayerNumberCompare:()=>0);
  };

  vcMatchRosterStatusChange=function(sel){
    const row=sel.closest('.match-roster-pro-row');
    if(!row)return;
    const reason=row.querySelector('.match-roster-reason');
    if(reason){
      reason.classList.toggle('hidden',sel.value!=='No disponible');
      if(sel.value!=='No disponible')reason.value='';
    }
    const pos=row.querySelector('.match-player-position');
    if(pos)pos.disabled=sel.value!=='Convocado';
  };

  matchRosterOptions=function(selected=[],rosterStatus=[]){
    const box=$('match-roster-list');if(!box)return;
    ensureCadetePositionNote();
    const selectedSet=new Set((selected||[]).map(Number));
    const state=new Map((Array.isArray(rosterStatus)?rosterStatus:[]).map(r=>[Number(r.id),r]));
    const players=typeof vcSortPlayersByNumber==='function'?vcSortPlayersByNumber(jugadoresEquipo||[]):(jugadoresEquipo||[]);

    box.innerHTML=players.map(p=>{
      const old=state.get(Number(p.id));
      const status=old?.status||(selectedSet.has(Number(p.id))?'Convocado':'No convocado');
      const reason=old?.reason||'';
      const positions=playerPositionsForMatch(p);
      let chosen=String(old?.matchPosition||old?.selectedPosition||'').trim();
      if(chosen && !positions.includes(chosen))positions.unshift(chosen);
      if(!chosen)chosen=positions[0]||'';
      const allPos=positions.join(' · ')||'Sin posición';

      let posField='';
      let rowClass='match-roster-pro-row';
      if(equipoActivo==='cadete'){
        rowClass+=' has-match-position';
        if(positions.length>1){
          posField=`<label class="match-player-position-wrap">
            <span>Posición en este partido</span>
            <select class="match-player-position" ${status==='Convocado'?'':'disabled'}>
              ${positions.map(pos=>`<option value="${esc(pos)}" ${pos===chosen?'selected':''}>${esc(pos)}</option>`).join('')}
            </select>
          </label>`;
        }else{
          posField=`<div class="match-player-position-wrap">
            <span>Posición en este partido</span>
            <div class="match-player-position-static">${esc(chosen||'Sin posición')}</div>
            <input type="hidden" class="match-player-position" value="${esc(chosen)}">
          </div>`;
        }
      }

      return `<div class="${rowClass}" data-player-id="${p.id}">
        <div class="match-roster-pro-player">
          <b>${p.number!==''&&p.number!=null?`#${esc(p.number)} · `:''}${esc(p.name)}</b>
          <small>${esc(allPos)}</small>
        </div>
        <select class="match-player-status" onchange="vcMatchRosterStatusChange(this)">
          <option ${status==='Convocado'?'selected':''}>Convocado</option>
          <option ${status==='No disponible'?'selected':''}>No disponible</option>
          <option ${status==='No convocado'?'selected':''}>No convocado</option>
        </select>
        ${posField}
        <input class="match-roster-reason ${status==='No disponible'?'':'hidden'}" value="${esc(reason)}" placeholder="Motivo de la ausencia">
      </div>`;
    }).join('')||'<div class="match-empty">Primero añade jugadores a este equipo.</div>';
  };

  vcReadMatchRoster=function(){
    const rows=[...document.querySelectorAll('#match-roster-list .match-roster-pro-row')];
    const status=rows.map(row=>{
      const id=Number(row.dataset.playerId);
      const p=(jugadoresEquipo||[]).find(x=>Number(x.id)===id);
      const st=row.querySelector('.match-player-status')?.value||'No convocado';
      const reason=String(row.querySelector('.match-roster-reason')?.value||'').trim();
      const positions=playerPositionsForMatch(p);
      const matchPosition=equipoActivo==='cadete'
        ? String(row.querySelector('.match-player-position')?.value||positions[0]||'').trim()
        : '';
      return {
        id,status:st,reason,
        name:String(p?.name||''),
        number:p?.number??'',
        positions,
        matchPosition
      };
    });
    return {
      rosterStatus:status,
      playerIds:status.filter(x=>x.status==='Convocado').map(x=>x.id),
      unavailable:status.filter(x=>x.status==='No disponible')
    };
  };

  /* PDF, valoración individual y cualquier lectura del partido usan la posición elegida. */
  const prevRosterForPDF=vcMatchRosterForPDF;
  vcMatchRosterForPDF=function(m,teamId=equipoActivo){
    return (prevRosterForPDF(m,teamId)||[]).map(r=>{
      const selected=String(r.matchPosition||r.selectedPosition||'').trim();
      if(teamId==='cadete' && selected){
        return {...r,matchPosition:selected,allPositions:uniqPositions(r.positions),positions:[selected]};
      }
      return {...r,matchPosition:selected};
    }).sort(typeof vcPlayerNumberCompare==='function'?vcPlayerNumberCompare:()=>0);
  };

  vcMatchPlayerLine=function(r){
    const left=`${r.number!==''&&r.number!=null?'#'+r.number+' · ':''}${r.name||'Jugador'}`;
    const selected=String(r.matchPosition||'').trim();
    const pos=selected || uniqPositions(r.positions).join(' / ');
    return pos?`${left} · ${pos}`:left;
  };

  /* Migra en memoria: para convocatorias cadete antiguas usa la primera posición como valor inicial. */
  try{
    const cad=equiposData?.cadete;
    if(cad && Array.isArray(cad.partidos)){
      cad.partidos.forEach(m=>{
        const byId=new Map((cad.jugadores||[]).map(p=>[Number(p.id),p]));
        if(Array.isArray(m.rosterStatus)){
          m.rosterStatus.forEach(r=>{
            const p=byId.get(Number(r.id));
            const positions=uniqPositions(r.positions?.length?r.positions:playerPositionsForMatch(p));
            r.positions=positions;
            if(!r.matchPosition)r.matchPosition=positions[0]||'';
          });
        }
      });
    }
  }catch(err){console.warn('No se pudo inicializar la posición de partido en históricos cadete',err)}

  try{
    if(equiposData?.[equipoActivo])equiposData[equipoActivo].partidos=partidosEquipo;
    guardarEstadoLocalSinCloud();
  }catch(_){}
})();

/* VC20741_SOURCE_END:v5119-match-position-script */;
/* VC20741_SOURCE_BEGIN:v51110-full-match-pdf */

(function(){
  generarPDFPartido=function(m,teamId=equipoActivo){
    try{
      if(!window.jspdf||!window.jspdf.jsPDF) throw new Error('jsPDF no disponible');

      const {jsPDF}=window.jspdf;
      const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
      const W=pdf.internal.pageSize.getWidth(), H=pdf.internal.pageSize.getHeight(), M=15;
      const navy=[16,43,67], navy2=[28,66,96], muted=[102,116,128],
            light=[245,247,249], line=[213,221,227], orange=[233,154,50], green=[63,124,99];

      const clean=v=>(typeof limpiarTextoPDF==='function'
        ? limpiarTextoPDF(v)
        : String(v==null?'':v).replace(/\s+/g,' ').trim());

      const normal=(s=9,c=navy)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(s);pdf.setTextColor(...c)};
      const bold=(s=9,c=navy)=>{pdf.setFont('helvetica','bold');pdf.setFontSize(s);pdf.setTextColor(...c)};
      const thinRule=(y)=>{pdf.setDrawColor(...line);pdf.setLineWidth(.25);pdf.line(M,y,W-M,y)};
      const sectionTitle=(title,y)=>{
        bold(8.5,muted);pdf.text(String(title||'').toUpperCase(),M,y);
        thinRule(y+2.2);
        return y+7;
      };
      const valueOrDash=v=>clean(v)||'—';

      const roster=(typeof vcMatchRosterForPDF==='function'?vcMatchRosterForPDF(m,teamId):[]);
      const called=roster.filter(r=>r.status==='Convocado');
      const unavailable=roster.filter(r=>r.status==='No disponible');
      const playerLine=r=>{
        if(typeof vcMatchPlayerLine==='function') return vcMatchPlayerLine(r);
        const left=`${r.number!==''&&r.number!=null?'#'+r.number+' · ':''}${r.name||'Jugador'}`;
        const pos=(r.matchPosition||((r.positions||[]).join(' / '))).trim();
        return pos?`${left} · ${pos}`:left;
      };

      const teamEval=m?.matchEvaluation&&typeof m.matchEvaluation==='object'?m.matchEvaluation:{};
      const individual=Array.isArray(m?.playerEvaluations)?m.playerEvaluations.slice():[];
      if(typeof vcPlayerNumberCompare==='function') individual.sort(vcPlayerNumberCompare);

      /* CABECERA */
      pdf.setFillColor(...navy);pdf.rect(0,0,W,43,'F');
      bold(8,[210,221,230]);pdf.text('VOLLEY COACH · DOSSIER DE PARTIDO',M,14);
      bold(23,[255,255,255]);pdf.text(valueOrDash(EQUIPOS[teamId]?.nombre||'Equipo'),M,25);
      normal(10,[210,221,230]);pdf.text(valueOrDash(m.date||fechaLocalISO()),M,33);

      let y=54;

      /* BLOQUE PRINCIPAL: rival + resultado */
      bold(8.5,muted);pdf.text('PARTIDO',M,y);y+=5.5;
      bold(16,navy);const rivalLines=pdf.splitTextToSize(`vs ${valueOrDash(m.opponent)}`,W-M*2);
      pdf.text(rivalLines,M,y);y+=rivalLines.length*6+5;

      const resultText=m.status==='Jugado'
        ? `${Number(m.setsFor)||0} - ${Number(m.setsAgainst)||0}`
        : 'Pendiente';
      const metrics=[
        ['Convocatoria',valueOrDash(m.callTime)],
        ['Hora partido',valueOrDash(m.time)],
        ['Estado',valueOrDash(m.status||'Programado')],
        ['Resultado',resultText]
      ];
      const gap=3,cw=(W-M*2-gap*3)/4;
      metrics.forEach(([label,value],i)=>{
        const x=M+i*(cw+gap);
        pdf.setFillColor(...light);pdf.roundedRect(x,y,cw,19,2,2,'F');
        normal(7.2,muted);pdf.text(label.toUpperCase(),x+4,y+6);
        bold(11.5,navy);pdf.text(String(value),x+4,y+13.5);
      });
      y+=26;

      /* DATOS DEL PARTIDO EN DOS COLUMNAS */
      y=sectionTitle('Datos del partido',y);
      const dataRows=[
        ['Competición',valueOrDash(m.competition),'Jornada / fase',valueOrDash(m.round)],
        ['Pabellón',valueOrDash(m.pavilion),'Condición',valueOrDash(m.venue)],
        ['Equipación',valueOrDash(m.kit),'Camiseta calentamiento',valueOrDash(m.warmupShirt)],
        ['Convocados',String(called.length),'No disponibles',String(unavailable.length)],
        ['Marcadores de sets',m.status==='Jugado'?valueOrDash(m.setDetail):'—','Estado',valueOrDash(m.status||'Programado')]
      ];
      const colGap=10, colW=(W-M*2-colGap)/2;
      dataRows.forEach(row=>{
        const leftLabel=row[0],leftVal=row[1],rightLabel=row[2],rightVal=row[3];
        normal(7.4,muted);pdf.text(leftLabel.toUpperCase(),M,y);
        bold(9.2,navy);pdf.text(String(leftVal),M,y+4.5);
        const x2=M+colW+colGap;
        normal(7.4,muted);pdf.text(rightLabel.toUpperCase(),x2,y);
        bold(9.2,navy);pdf.text(String(rightVal),x2,y+4.5);
        y+=10;
      });

      /* VALORACIÓN COLECTIVA */
      const evalValues=[
        ['Global',teamEval.overall],
        ['Técnica',teamEval.technique],
        ['Táctica',teamEval.tactics],
        ['Actitud',teamEval.attitude]
      ];
      const hasTeamEval=evalValues.some(([,v])=>Number(v)>0) || clean(teamEval.notes);
      if(hasTeamEval){
        y+=1;y=sectionTitle('Valoración colectiva',y);
        const eg=3,ecw=(W-M*2-eg*3)/4;
        evalValues.forEach(([lab,val],i)=>{
          const x=M+i*(ecw+eg);
          pdf.setFillColor(...light);pdf.roundedRect(x,y,ecw,13,1.5,1.5,'F');
          normal(6.9,muted);pdf.text(lab.toUpperCase(),x+3,y+4.5);
          bold(10.5,navy2);pdf.text(Number(val)>0?`${Number(val)}/5`:'—',x+3,y+10);
        });
        y+=17;
        if(clean(teamEval.notes)){
          normal(7.3,muted);pdf.text('LECTURA COLECTIVA',M,y);y+=4.2;
          normal(8.6,navy);
          const lines=pdf.splitTextToSize(clean(teamEval.notes),W-M*2);
          const maxLines=Math.min(lines.length,4);
          pdf.text(lines.slice(0,maxLines),M,y);
          y+=maxLines*4.2;
        }
      }

      /* CONVOCATORIA */
      y+=2;y=sectionTitle(`Convocatoria · ${called.length}`,y);
      const rosterGap=6, rosterColW=(W-M*2-rosterGap)/2, rosterRowH=5;
      const rosterLabels=called.map(playerLine);
      for(let i=0;i<rosterLabels.length;i+=2){
        const left=rosterLabels[i],right=rosterLabels[i+1];
        pdf.setFillColor(...light);pdf.roundedRect(M,y-3.1,rosterColW,4.1,1.2,1.2,'F');
        normal(8.1,navy);pdf.text(pdf.splitTextToSize(left,rosterColW-3),M+1.5,y);
        if(right){
          const x2=M+rosterColW+rosterGap;
          pdf.setFillColor(...light);pdf.roundedRect(x2,y-3.1,rosterColW,4.1,1.2,1.2,'F');
          pdf.text(pdf.splitTextToSize(right,rosterColW-3),x2+1.5,y);
        }
        y+=rosterRowH;
      }

      /* NO DISPONIBLES */
      if(unavailable.length){
        y+=2;y=sectionTitle('No disponibles',y);
        unavailable.forEach((r,i)=>{
          normal(8.2,navy);
          const text=`${i+1}. ${playerLine(r)}${clean(r.reason)?` · Motivo: ${clean(r.reason)}`:''}`;
          const lines=pdf.splitTextToSize(text,W-M*2);
          pdf.text(lines,M,y);y+=lines.length*4.1;
        });
      }

      /* PRIORIDADES */
      if(Array.isArray(m.focus)&&m.focus.length){
        y+=2;y=sectionTitle('Prioridades detectadas',y);
        normal(8.6,navy);
        const lines=pdf.splitTextToSize(m.focus.join(' · '),W-M*2);
        pdf.text(lines,M,y);y+=lines.length*4.2;
      }

      /* NOTAS / LECTURA */
      if(clean(m.notes)){
        y+=2;y=sectionTitle('Notas / lectura del partido',y);
        normal(8.6,navy);
        const lines=pdf.splitTextToSize(clean(m.notes),W-M*2);
        /* Priorizamos que toda la información quede en esta hoja. */
        const availableLines=Math.max(2,Math.floor((H-42-y)/4.1));
        const shown=lines.slice(0,availableLines);
        pdf.text(shown,M,y);
        y+=shown.length*4.1;
      }

      /* VALORACIÓN INDIVIDUAL COMPACTA, SI EXISTE */
      const rated=individual.filter(r=>Number(r.rating)>0 || clean(r.note) || r.played===false);
      if(rated.length && y < H-38){
        y+=2;y=sectionTitle('Valoración individual',y);
        const byId=new Map(roster.map(r=>[Number(r.id),r]));
        const maxRows=Math.max(1,Math.floor((H-26-y)/5));
        rated.slice(0,maxRows).forEach(r=>{
          const rr=byId.get(Number(r.id))||r;
          const name=playerLine({...rr,name:rr.name||r.name,number:rr.number??r.number});
          const status=r.played===false?'No jugó':(Number(r.rating)>0?`${Number(r.rating)}/5`:'Sin nota');
          const note=clean(r.note);
          normal(7.9,navy);
          const text=`${name} · ${status}${note?` · ${note}`:''}`;
          const lines=pdf.splitTextToSize(text,W-M*2);
          pdf.text(lines,M,y);y+=lines.length*4;
        });
      }

      normal(7.5,muted);
      pdf.text(`Volley Coach · ${valueOrDash(EQUIPOS[teamId]?.nombre||'Equipo')} · ${valueOrDash(m.date)}`,M,H-7);

      const fileRival=String(m.opponent||'Rival').replace(/[^a-z0-9áéíóúüñ_-]+/gi,'_');
      pdf.save(`Partido_${fileRival}_${clean(m.date)||fechaLocalISO()}.pdf`);
    }catch(err){
      console.error(err);
      alert('No se pudo generar el PDF del partido. Comprueba la conexión e inténtalo de nuevo.');
    }
  };
})();

/* VC20741_SOURCE_END:v51110-full-match-pdf */;
/* VC20741_SOURCE_BEGIN:v51111-match-extra-data */

(function(){
  function vcExtraMatchData(m){
    return {
      kit:String(m?.kit||''),
      pavilion:String(m?.pavilion||''),
      warmupShirt:String(m?.warmupShirt||'')
    };
  }

  const previousNormalizer=normalizarPartidos;
  normalizarPartidos=function(list){
    const rawById=new Map((Array.isArray(list)?list:[]).filter(Boolean).map(m=>[Number(m.id),m]));
    return previousNormalizer(list).map(m=>{
      const raw=rawById.get(Number(m.id))||m||{};
      const extra=vcExtraMatchData(raw);
      return {...m,...extra};
    });
  };

  const previousOpenMatch=abrirPartidoModal;
  abrirPartidoModal=function(id=null){
    const result=previousOpenMatch(id);
    const m=id?partidosEquipo.find(x=>Number(x.id)===Number(id)):null;
    if($('match-kit'))$('match-kit').value=m?.kit||'';
    if($('match-pavilion'))$('match-pavilion').value=m?.pavilion||'';
    if($('match-warmup-shirt'))$('match-warmup-shirt').value=m?.warmupShirt||'';
    return result;
  };

  const previousBuildMatch=vcBuildMatchRecord;
  vcBuildMatchRecord=function(existing=null){
    const rec=previousBuildMatch(existing);
    rec.kit=String($('match-kit')?.value||'').trim();
    rec.pavilion=String($('match-pavilion')?.value||'').trim();
    rec.warmupShirt=String($('match-warmup-shirt')?.value||'').trim();
    return rec;
  };

  /* Normaliza también los partidos ya cargados para que los nuevos campos entren en nube/copia. */
  try{
    ['infantil','cadete'].forEach(team=>{
      if(equiposData?.[team]){
        equiposData[team].partidos=normalizarPartidos(equiposData[team].partidos||[]);
      }
    });
    partidosEquipo=normalizarPartidos(equiposData?.[equipoActivo]?.partidos||partidosEquipo||[]);
    if(equiposData?.[equipoActivo])equiposData[equipoActivo].partidos=partidosEquipo;
    guardarEstadoLocalSinCloud();
  }catch(err){
    console.warn('No se pudieron normalizar los nuevos datos de partido',err);
  }
})();

/* VC20741_SOURCE_END:v51111-match-extra-data */;
/* VC20741_SOURCE_BEGIN:v51112-training-stats-script */

(function(){
  function num(v){const n=Number(v);return Number.isFinite(n)?n:0}
  function uniqueNums(list){
    const s=new Set(),out=[];
    (Array.isArray(list)?list:[]).forEach(v=>{const n=Number(v);if(Number.isFinite(n)&&!s.has(n)){s.add(n);out.push(n)}});
    return out;
  }
  function enrichExercise(e){
    try{
      if(e!=null && (typeof e==='number'||typeof e==='string')){
        return baseDeDatos.find(x=>Number(x.id)===Number(e)) || {id:Number(e)};
      }
      return typeof enriquecerEjercicioGuardado==='function' ? enriquecerEjercicioGuardado(e) : (e||{});
    }catch(_){return e||{}}
  }
  function foundationsOf(e){
    const ex=enrichExercise(e);
    try{
      const fs=typeof normalizarFundamentos==='function' ? normalizarFundamentos(ex) : [];
      return [...new Set((fs||[]).map(x=>String(x||'').trim()).filter(Boolean))];
    }catch(_){
      if(Array.isArray(ex.fundamentos))return [...new Set(ex.fundamentos.filter(Boolean))];
      return ex.fundamento?[String(ex.fundamento)]:[];
    }
  }
  function exerciseMinutes(e){
    const ex=enrichExercise(e);
    return Math.max(0,num(ex.tiempo));
  }
  function sessionRosterIds(h){
    let ids=[];
    if(Array.isArray(h?.playerIds))ids=h.playerIds;
    if(!ids.length && Array.isArray(h?.participantSnapshot))ids=h.participantSnapshot.map(x=>x.id);
    return uniqueNums(ids);
  }
  function exerciseRosterIds(e,h){
    if(Array.isArray(e?.playerIds))return uniqueNums(e.playerIds);
    if(Array.isArray(e?.participantSnapshot)&&e.participantSnapshot.length)return uniqueNums(e.participantSnapshot.map(x=>x.id));
    return sessionRosterIds(h);
  }
  function scopeSessions(which){
    const all=(historial||[]).filter(Boolean);
    if(which==='all')return all;
    const r=statsRange();
    return statsFilter(all,r.start,r.end);
  }
  function sessionLabelForScope(which,list){
    if(which==='all'){
      if(!list.length)return 'Histórico completo · sin sesiones';
      const dates=list.map(h=>h.fecha).filter(Boolean).sort();
      const first=dates[0],last=dates[dates.length-1];
      const range=first&&last
        ? `${new Date(first+'T12:00:00').toLocaleDateString('es-ES')} — ${new Date(last+'T12:00:00').toLocaleDateString('es-ES')}`
        : 'Histórico completo';
      return `${range} · ${list.length} sesiones`;
    }
    const r=statsRange();
    return `${new Date(r.start+'T12:00:00').toLocaleDateString('es-ES')} — ${new Date(r.end+'T12:00:00').toLocaleDateString('es-ES')} · ${list.length} sesiones`;
  }

  function foundationStats(list){
    const by={},sessionsBy={},exerciseCountBy={};
    let classifiedMinutes=0,unclassifiedMinutes=0,totalExerciseMinutes=0;
    (list||[]).forEach(h=>{
      (h.ejercicios||[]).forEach(raw=>{
        const m=exerciseMinutes(raw);
        if(!(m>0))return;
        totalExerciseMinutes+=m;
        const fs=foundationsOf(raw);
        if(!fs.length){unclassifiedMinutes+=m;return}
        classifiedMinutes+=m;
        const share=m/fs.length;
        fs.forEach(f=>{
          by[f]=(by[f]||0)+share;
          if(!sessionsBy[f])sessionsBy[f]=new Set();
          sessionsBy[f].add(h.id);
          exerciseCountBy[f]=(exerciseCountBy[f]||0)+1;
        });
      });
    });
    const totalFoundationMinutes=Object.values(by).reduce((a,b)=>a+num(b),0);
    return {by,sessionsBy,exerciseCountBy,totalFoundationMinutes,classifiedMinutes,unclassifiedMinutes,totalExerciseMinutes};
  }

  function currentPlayersSorted(){
    let players=Array.isArray(jugadoresEquipo)?jugadoresEquipo.slice():[];
    if(typeof vcSortPlayersByNumber==='function')players=vcSortPlayersByNumber(players);
    return players;
  }
  function playerStats(list){
    const players=currentPlayersSorted();
    const map={};
    players.forEach(p=>map[Number(p.id)]={
      p,total:0,by:{},workedSessions:new Set(),attendedSessions:new Set(),exerciseCount:0
    });

    (list||[]).forEach(h=>{
      const sessionIds=sessionRosterIds(h);
      sessionIds.forEach(id=>{if(map[id])map[id].attendedSessions.add(h.id)});
      (h.ejercicios||[]).forEach(raw=>{
        const m=exerciseMinutes(raw);
        if(!(m>0))return;
        const ids=exerciseRosterIds(raw,h);
        if(!ids.length)return;
        const fs=foundationsOf(raw);
        ids.forEach(id=>{
          const rec=map[id];if(!rec)return;
          rec.total+=m;
          rec.workedSessions.add(h.id);
          rec.exerciseCount++;
          if(fs.length){
            const share=m/fs.length;
            fs.forEach(f=>rec.by[f]=(rec.by[f]||0)+share);
          }
        });
      });
    });
    return Object.values(map);
  }

  function renderFoundations(){
    const box=$('stats-v2-foundations');if(!box)return;
    const scope=$('stats-foundation-scope')?.value||'all';
    const list=scopeSessions(scope),stats=foundationStats(list);
    const entries=Object.entries(stats.by).sort((a,b)=>b[1]-a[1]);
    const denom=stats.totalFoundationMinutes||1;

    let html=`<div class="vc-stats-scope-note"><span><b>${esc(scope==='all'?'Acumulado histórico':'Periodo seleccionado')}</b><br>${esc(sessionLabelForScope(scope,list))}</span><span>${Math.round(stats.totalFoundationMinutes)} min clasificados</span></div>`;
    if(!entries.length){
      html+='<div class="match-empty">Todavía no hay minutos de ejercicios con fundamentos registrados.</div>';
    }else{
      html+=entries.map(([f,m])=>{
        const pct=m/denom*100;
        const sessionCount=stats.sessionsBy[f]?.size||0;
        const exCount=stats.exerciseCountBy[f]||0;
        return `<div class="vc-foundation-row">
          <div><div class="vc-foundation-name">${esc(f)}</div><div class="vc-foundation-sub">${sessionCount} ses. · ${exCount} ejercicios</div></div>
          <div class="vc-foundation-track"><i style="width:${Math.max(1,Math.min(100,pct))}%"></i></div>
          <div class="vc-foundation-value"><b>${pct.toFixed(1)}%</b><br>${Math.round(m)} min</div>
        </div>`;
      }).join('');
    }
    if(stats.unclassifiedMinutes>0){
      html+=`<div class="vc-stats-warning"><b>${Math.round(stats.unclassifiedMinutes)} min sin fundamento definido.</b> Estos minutos no entran en el cálculo porcentual. Edita esos ejercicios en la Biblioteca si quieres que el reparto llegue a reflejar todo el trabajo.</div>`;
    }
    box.innerHTML=html;
  }

  function playerFoundationRows(rec){
    const entries=Object.entries(rec.by).sort((a,b)=>b[1]-a[1]);
    if(!entries.length)return '<div class="vc-player-empty">No hay fundamentos registrados en los ejercicios asignados a este jugador.</div>';
    const total=entries.reduce((a,x)=>a+num(x[1]),0)||1;
    return `<div class="vc-player-foundations">${entries.map(([f,m])=>{
      const pct=m/total*100;
      return `<div class="vc-player-foundation">
        <span>${esc(f)}</span>
        <div class="track"><i style="width:${Math.max(1,Math.min(100,pct))}%"></i></div>
        <strong>${Math.round(m)} min · ${pct.toFixed(1)}%</strong>
      </div>`;
    }).join('')}</div>`;
  }

  function renderPlayers(){
    const box=$('stats-v2-players');if(!box)return;
    const scope=$('stats-player-scope')?.value||'all';
    const list=scopeSessions(scope),rows=playerStats(list);

    let html=`<div class="vc-stats-scope-note"><span><b>${esc(scope==='all'?'Acumulado histórico':'Periodo seleccionado')}</b><br>${esc(sessionLabelForScope(scope,list))}</span><span>${rows.filter(x=>x.total>0).length} jugadores con trabajo registrado</span></div>`;
    html+=`<div class="vc-player-stats-list">${rows.map(rec=>{
      const p=rec.p,positions=typeof ppPositions==='function'?ppPositions(p).join(' · '):'';
      const name=`${p.number!==''&&p.number!=null?'#'+p.number+' · ':''}${p.name||'Jugador'}`;
      return `<details class="vc-player-stat">
        <summary>
          <div class="vc-player-main"><b>${esc(name)}</b><small>${esc(positions||'Sin posición')}</small></div>
          <div class="vc-player-metric"><span>Minutos</span><b>${Math.round(rec.total)}</b></div>
          <div class="vc-player-metric"><span>Sesiones trabajadas</span><b>${rec.workedSessions.size}</b></div>
          <div class="vc-player-metric"><span>Asistencias registradas</span><b>${rec.attendedSessions.size}</b></div>
          <div class="vc-player-chevron">⌄</div>
        </summary>
        <div class="vc-player-detail">
          ${rec.total>0?playerFoundationRows(rec):'<div class="vc-player-empty">Este jugador todavía no tiene minutos asignados en ejercicios guardados en Historial.</div>'}
        </div>
      </details>`;
    }).join('')}</div>`;
    if(!rows.length)html+='<div class="match-empty">No hay jugadores en este equipo.</div>';
    box.innerHTML=html;
  }

  window.vcRenderTrainingStatsDetail=function(){
    renderFoundations();
    renderPlayers();
  };

  /* Mantiene el resto de Estadísticas V2 y sustituye únicamente estos cálculos por los robustos. */
  const previousStatsV2=renderStatsV2;
  renderStatsV2=function(){
    previousStatsV2();
    vcRenderTrainingStatsDetail();
  };

  /* Recalcula cuando cambia de equipo o se guarda una sesión. */
  if(typeof cambiarEquipo==='function'){
    const previousChangeTeam=cambiarEquipo;
    cambiarEquipo=function(id){
      const out=previousChangeTeam(id);
      setTimeout(()=>{if($('stats-v2-foundations'))vcRenderTrainingStatsDetail()},0);
      return out;
    };
  }

  try{vcRenderTrainingStatsDetail()}catch(err){console.warn('No se pudieron renderizar las nuevas estadísticas',err)}
})();

/* VC20741_SOURCE_END:v51112-training-stats-script */;
/* VC20741_SOURCE_BEGIN:v51113-exercise-based-stats */

(function(){
  function n(v){const x=Number(v);return Number.isFinite(x)?x:0}
  function uniqueNums(list){
    const seen=new Set(),out=[];
    (Array.isArray(list)?list:[]).forEach(v=>{
      const x=Number(v);
      if(Number.isFinite(x)&&!seen.has(x)){seen.add(x);out.push(x)}
    });
    return out;
  }
  function enrichExercise(e){
    try{
      if(e!=null&&(typeof e==='number'||typeof e==='string')){
        return baseDeDatos.find(x=>Number(x.id)===Number(e))||{id:Number(e)};
      }
      return typeof enriquecerEjercicioGuardado==='function'?enriquecerEjercicioGuardado(e):(e||{});
    }catch(_){return e||{}}
  }
  function foundationsOf(e){
    const ex=enrichExercise(e);
    try{
      const fs=typeof normalizarFundamentos==='function'?normalizarFundamentos(ex):[];
      return [...new Set((fs||[]).map(x=>String(x||'').trim()).filter(Boolean))];
    }catch(_){
      if(Array.isArray(ex.fundamentos))return [...new Set(ex.fundamentos.map(String).filter(Boolean))];
      return ex.fundamento?[String(ex.fundamento)]:[];
    }
  }
  function sessionRosterIds(h){
    if(Array.isArray(h?.playerIds)&&h.playerIds.length)return uniqueNums(h.playerIds);
    if(Array.isArray(h?.participantSnapshot)&&h.participantSnapshot.length)return uniqueNums(h.participantSnapshot.map(x=>x.id));
    return [];
  }
  function exerciseRosterIds(e,h){
    if(Array.isArray(e?.playerIds))return uniqueNums(e.playerIds);
    if(Array.isArray(e?.participantSnapshot)&&e.participantSnapshot.length)return uniqueNums(e.participantSnapshot.map(x=>x.id));
    return sessionRosterIds(h);
  }
  function scopeSessions(which){
    const all=(historial||[]).filter(Boolean);
    if(which==='all')return all;
    const r=statsRange();
    return statsFilter(all,r.start,r.end);
  }
  function scopeLabel(which,list){
    if(which==='all'){
      if(!list.length)return 'Histórico completo · sin sesiones';
      const dates=list.map(h=>h.fecha).filter(Boolean).sort();
      const first=dates[0],last=dates[dates.length-1];
      const range=first&&last
        ? `${new Date(first+'T12:00:00').toLocaleDateString('es-ES')} — ${new Date(last+'T12:00:00').toLocaleDateString('es-ES')}`
        : 'Histórico completo';
      return `${range} · ${list.length} sesiones`;
    }
    const r=statsRange();
    return `${new Date(r.start+'T12:00:00').toLocaleDateString('es-ES')} — ${new Date(r.end+'T12:00:00').toLocaleDateString('es-ES')} · ${list.length} sesiones`;
  }

  /*
    Cada ejercicio = 1 unidad.
    Si contiene N fundamentos, reparte 1/N a cada uno.
    Así los porcentajes representan el reparto de TODOS los ejercicios y suman 100%.
  */
  function foundationExerciseStats(list){
    const weighted={},actualCount={},sessionsBy={};
    let totalExercises=0,classifiedExercises=0,unclassifiedExercises=0;

    (list||[]).forEach(h=>{
      (h.ejercicios||[]).forEach(raw=>{
        if(!raw)return;
        totalExercises++;
        const fs=foundationsOf(raw);
        if(!fs.length){unclassifiedExercises++;return}
        classifiedExercises++;
        const share=1/fs.length;
        fs.forEach(f=>{
          weighted[f]=(weighted[f]||0)+share;
          actualCount[f]=(actualCount[f]||0)+1;
          if(!sessionsBy[f])sessionsBy[f]=new Set();
          sessionsBy[f].add(h.id);
        });
      });
    });

    const totalWeighted=Object.values(weighted).reduce((a,b)=>a+n(b),0);
    return {weighted,actualCount,sessionsBy,totalExercises,classifiedExercises,unclassifiedExercises,totalWeighted};
  }

  function sortedPlayers(){
    let players=Array.isArray(jugadoresEquipo)?jugadoresEquipo.slice():[];
    if(typeof vcSortPlayersByNumber==='function')players=vcSortPlayersByNumber(players);
    return players;
  }

  function playerExerciseStats(list){
    const map={};
    sortedPlayers().forEach(p=>{
      map[Number(p.id)]={
        p,
        exercises:0,
        weighted:{},
        actualCount:{},
        workedSessions:new Set(),
        attendedSessions:new Set(),
        unclassifiedExercises:0
      };
    });

    (list||[]).forEach(h=>{
      const sessionIds=sessionRosterIds(h);
      sessionIds.forEach(id=>{if(map[id])map[id].attendedSessions.add(h.id)});

      (h.ejercicios||[]).forEach(raw=>{
        if(!raw)return;
        const ids=exerciseRosterIds(raw,h);
        if(!ids.length)return;

        const fs=foundationsOf(raw);
        ids.forEach(id=>{
          const rec=map[id];
          if(!rec)return;
          rec.exercises++;
          rec.workedSessions.add(h.id);

          if(!fs.length){
            rec.unclassifiedExercises++;
            return;
          }
          const share=1/fs.length;
          fs.forEach(f=>{
            rec.weighted[f]=(rec.weighted[f]||0)+share;
            rec.actualCount[f]=(rec.actualCount[f]||0)+1;
          });
        });
      });
    });

    return Object.values(map);
  }

  function renderFoundations(){
    const box=$('stats-v2-foundations');if(!box)return;
    const scope=$('stats-foundation-scope')?.value||'all';
    const list=scopeSessions(scope),stats=foundationExerciseStats(list);
    const entries=Object.entries(stats.weighted).sort((a,b)=>b[1]-a[1]);
    const denom=stats.totalWeighted||1;

    let html=`<div class="vc-stats-scope-note">
      <span><b>${esc(scope==='all'?'Acumulado histórico':'Periodo seleccionado')}</b><br>${esc(scopeLabel(scope,list))}</span>
      <span>${stats.totalExercises} ejercicios realizados</span>
    </div>`;

    if(!entries.length){
      html+='<div class="match-empty">Todavía no hay ejercicios realizados con fundamentos registrados.</div>';
    }else{
      html+=entries.map(([f,weight])=>{
        const pct=weight/denom*100;
        const actual=stats.actualCount[f]||0;
        const sessions=stats.sessionsBy[f]?.size||0;
        return `<div class="vc-foundation-row">
          <div>
            <div class="vc-foundation-name">${esc(f)}</div>
            <div class="vc-foundation-sub">${sessions} ses. · presente en ${actual} ejercicios</div>
          </div>
          <div class="vc-foundation-track"><i style="width:${Math.max(1,Math.min(100,pct))}%"></i></div>
          <div class="vc-foundation-value"><b>${pct.toFixed(1)}%</b><br>${actual} ej.</div>
        </div>`;
      }).join('');
    }

    if(stats.unclassifiedExercises>0){
      html+=`<div class="vc-stats-warning">
        <b>${stats.unclassifiedExercises} ejercicio${stats.unclassifiedExercises===1?'':'s'} sin fundamento definido.</b>
        ${stats.unclassifiedExercises===1?'Este ejercicio no entra':'Estos ejercicios no entran'} en el reparto porcentual hasta que tengan un fundamento asignado.
      </div>`;
    }
    box.innerHTML=html;
  }

  function playerFoundationRows(rec){
    const entries=Object.entries(rec.weighted).sort((a,b)=>b[1]-a[1]);
    if(!entries.length){
      return '<div class="vc-player-empty">No hay fundamentos registrados en los ejercicios realizados por este jugador.</div>';
    }
    const total=entries.reduce((a,x)=>a+n(x[1]),0)||1;

    return `<div class="vc-player-foundations">${entries.map(([f,weight])=>{
      const pct=weight/total*100;
      const actual=rec.actualCount[f]||0;
      return `<div class="vc-player-foundation">
        <span>${esc(f)}</span>
        <div class="track"><i style="width:${Math.max(1,Math.min(100,pct))}%"></i></div>
        <strong>${actual} ej. · ${pct.toFixed(1)}%</strong>
      </div>`;
    }).join('')}</div>
    ${rec.unclassifiedExercises>0?`<div class="vc-stats-warning"><b>${rec.unclassifiedExercises} ejercicio${rec.unclassifiedExercises===1?'':'s'} sin fundamento.</b> No ${rec.unclassifiedExercises===1?'entra':'entran'} en su reparto porcentual.</div>`:''}`;
  }

  function renderPlayers(){
    const box=$('stats-v2-players');if(!box)return;
    const scope=$('stats-player-scope')?.value||'all';
    const list=scopeSessions(scope),rows=playerExerciseStats(list);

    let html=`<div class="vc-stats-scope-note">
      <span><b>${esc(scope==='all'?'Acumulado histórico':'Periodo seleccionado')}</b><br>${esc(scopeLabel(scope,list))}</span>
      <span>${rows.filter(x=>x.exercises>0).length} jugadores con trabajo registrado</span>
    </div>`;

    html+=`<div class="vc-player-stats-list">${rows.map(rec=>{
      const p=rec.p;
      const positions=typeof ppPositions==='function'?ppPositions(p).join(' · '):'';
      const name=`${p.number!==''&&p.number!=null?'#'+p.number+' · ':''}${p.name||'Jugador'}`;
      return `<details class="vc-player-stat">
        <summary>
          <div class="vc-player-main"><b>${esc(name)}</b><small>${esc(positions||'Sin posición')}</small></div>
          <div class="vc-player-metric"><span>Ejercicios</span><b>${rec.exercises}</b></div>
          <div class="vc-player-metric"><span>Sesiones trabajadas</span><b>${rec.workedSessions.size}</b></div>
          <div class="vc-player-metric"><span>Asistencias registradas</span><b>${rec.attendedSessions.size}</b></div>
          <div class="vc-player-chevron">⌄</div>
        </summary>
        <div class="vc-player-detail">
          ${rec.exercises>0
            ? playerFoundationRows(rec)
            : '<div class="vc-player-empty">Este jugador todavía no tiene ejercicios asignados en entrenamientos guardados en Historial.</div>'}
        </div>
      </details>`;
    }).join('')}</div>`;

    if(!rows.length)html+='<div class="match-empty">No hay jugadores en este equipo.</div>';
    box.innerHTML=html;
  }

  window.vcRenderTrainingStatsDetail=function(){
    renderFoundations();
    renderPlayers();
  };

  try{vcRenderTrainingStatsDetail()}catch(err){console.warn('No se pudieron recalcular las estadísticas por ejercicios',err)}
})();

/* VC20741_SOURCE_END:v51113-exercise-based-stats */
