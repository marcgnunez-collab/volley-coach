
/* ===== V5.11.4 · PDF DE PARTIDOS + PARTICIPANTES INTELIGENTES ===== */

function vcMatchParticipantSnapshot(ids,teamId=equipoActivo){
  return vcParticipantSnapshot((ids||[]).map(Number),teamId);
}

/* Normalización compatible con partidos antiguos y snapshot nominal para los nuevos. */
normalizarPartidos=function(list){
  return Array.isArray(list)?list.filter(m=>m&&typeof m==='object'&&!Array.isArray(m)).map(m=>({
    ...m,
    id:Number(m.id)||Date.now(),
    date:String(m.date||''),
    time:String(m.time||''),
    competition:String(m.competition||''),
    round:String(m.round||''),
    opponent:String(m.opponent||''),
    venue:String(m.venue||'Casa'),
    status:String(m.status||'Programado'),
    setsFor:m.setsFor===''?'':Number(m.setsFor||0),
    setsAgainst:m.setsAgainst===''?'':Number(m.setsAgainst||0),
    setDetail:String(m.setDetail||''),
    notes:String(m.notes||''),
    focus:Array.isArray(m.focus)?m.focus:[],
    playerIds:Array.isArray(m.playerIds)?m.playerIds.map(Number):[],
    participantSnapshot:Array.isArray(m.participantSnapshot)?clonar(m.participantSnapshot):[]
  })):[];
};

/* Migra partidos ya existentes mientras los jugadores siguen disponibles. */
(function vcMigrateMatchSnapshots(){
  ['infantil','cadete'].forEach(teamId=>{
    const team=equiposData?.[teamId];if(!team||!Array.isArray(team.partidos))return;
    team.partidos=normalizarPartidos(team.partidos).map(m=>{
      if(!m.participantSnapshot.length&&m.playerIds.length)m.participantSnapshot=vcMatchParticipantSnapshot(m.playerIds,teamId);
      return m;
    });
  });
  partidosEquipo=normalizarPartidos(equiposData?.[equipoActivo]?.partidos||partidosEquipo).map(m=>{
    if(!m.participantSnapshot.length&&m.playerIds.length)m.participantSnapshot=vcMatchParticipantSnapshot(m.playerIds,equipoActivo);
    return m;
  });
  if(equiposData?.[equipoActivo])equiposData[equipoActivo].partidos=partidosEquipo;
  try{guardarEstadoLocalSinCloud()}catch{}
})();


function exportarPDFPartidoActual(){
  const m=vcMatchFromModal();
  generarPDFPartido(m,equipoActivo);
}
function exportarPDFPartido(id,teamId=equipoActivo){
  let list=teamId===equipoActivo?partidosEquipo:(equiposData?.[teamId]?.partidos||[]);
  const m=(list||[]).find(x=>Number(x.id)===Number(id));
  if(!m){alert('No se ha encontrado el partido.');return}
  generarPDFPartido(m,teamId);
}

/* Añade PDF a las tarjetas de Competición. */
const _matchCardV5114=matchCard;
matchCard=function(m){
  let h=_matchCardV5114(m);
  h=h.replace('<button class="ghost" onclick="abrirPartidoModal',`<button class="ghost" onclick="exportarPDFPartido(${m.id})">PDF</button><button class="ghost" onclick="abrirPartidoModal`);
  return h;
};

/* V6.10.5 · La mejora PDF de Planificación se aplica después de definir tarjetaPartidoPlanHTML.
   Antes se ejecutaba demasiado pronto y podía detener la inicialización de este bloque. */

renderCompetition();renderPlanificacion();
