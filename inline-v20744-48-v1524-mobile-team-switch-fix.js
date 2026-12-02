
(function(){
  'use strict';
  const VERSION='15.2.4';
  const $id=id=>document.getElementById(id);
  const safe=(fn,...args)=>{try{return typeof fn==='function'?fn(...args):undefined}catch(err){console.warn('V15.2.4 team refresh',err);return undefined}};
  const clone=value=>{try{return JSON.parse(JSON.stringify(value))}catch(_){return value}};
  const legacySwitch=typeof window.cambiarEquipo==='function'?window.cambiarEquipo.bind(window):null;

  function protectCurrentTeam(){
    const current=String(typeof equipoActivo!=='undefined'?equipoActivo:'');
    if(!current)return;
    try{
      if(typeof equiposData!=='undefined'&&equiposData?.[current]&&typeof scoutingMatches!=='undefined'){
        equiposData[current].scoutingMatches=clone(Array.isArray(scoutingMatches)?scoutingMatches:[]);
        equiposData[current].scoutingActiveId=typeof scoutingActiveId!=='undefined'?(Number(scoutingActiveId)||null):null;
      }
    }catch(_){ }
    safe(window.scoutSave,false);
    safe(window.guardarEquipoEnMemoria);
    safe(window.guardarEstadoLocalSinCloud);
    safe(window.scoutV902Flush);
    safe(window.v137CheckpointNow,'team-switch');
  }

  function loadTargetState(id){
    try{
      if(typeof partidosEquipo!=='undefined'){
        const raw=equiposData?.[id]?.partidos||[];
        partidosEquipo=typeof normalizarPartidos==='function'?normalizarPartidos(raw):clone(raw);
      }
    }catch(_){ }
    try{
      if(typeof scoutingMatches!=='undefined'){
        const raw=equiposData?.[id]?.scoutingMatches||[];
        scoutingMatches=(Array.isArray(raw)?raw:[]).map(x=>typeof scoutNormalizeMatch==='function'?scoutNormalizeMatch(x):clone(x));
        scoutingActiveId=Number(equiposData?.[id]?.scoutingActiveId)||null;
      }
    }catch(_){ }
    try{
      if(typeof scoutingGamePlans!=='undefined'){
        const raw=equiposData?.[id]?.scoutingGamePlans||[];
        scoutingGamePlans=(Array.isArray(raw)?raw:[]).map(x=>typeof scoutV660NormalizePlan==='function'?scoutV660NormalizePlan(x):clone(x));
      }
    }catch(_){ }
  }

  function directSwitch(id){
    if(typeof EQUIPOS==='undefined'||!EQUIPOS?.[id])return false;
    protectCurrentTeam();
    try{seccionDestinoSesion=null;crearEjercicioDestinoSesion=null}catch(_){ }
    equipoActivo=id;
    try{localStorage.setItem(ACTIVE_TEAM_KEY,id)}catch(_){ }
    safe(window.cargarEquipoEnVariables,id);
    loadTargetState(id);
    safe(window.actualizarSelectorEquipo);
    return String(equipoActivo)===String(id);
  }

  function refreshAfterSwitch(id){
    /* Ningún render secundario puede bloquear el cambio de equipo. */
    [
      window.cargarMeta,window.renderizarSesion,window.filtrarEjercicios,
      window.renderPlanificacion,window.renderHistorial,window.renderStats,
      window.renderDashboard,window.renderPlayers,window.renderDashboardPlayers,
      window.renderSessionRoster,window.renderCompetition,window.renderDashboardCompetition,
      window.renderLibrarySmartSummary,window.renderTeamGoals,window.scoutRenderHome,
      window.scoutRenderAnalysis,window.scoutRender,window.scoutV660PopulateRivals,
      window.scoutV660Render,window.scoutV670PopulateRivals,window.scoutV670Render,
      window.scoutV690EnsureTeam,window.scoutV690RenderWorkflow,window.v11RefreshHome,
      window.v11RefreshShell
    ].forEach(fn=>safe(fn));
    try{window.MatchState?.touch?.('team:changed',{teamId:id,source:'v15.2.4'})}catch(_){ }
    try{window.dispatchEvent(new CustomEvent('vc:teamchange',{detail:{teamId:id,version:VERSION}}))}catch(_){ }
    const indicator=$id('save-indicator');
    if(indicator&&typeof EQUIPOS!=='undefined'&&EQUIPOS?.[id])indicator.textContent='✓ '+EQUIPOS[id].nombre+' cargado · datos conservados';
  }

  window.v1524SwitchTeam=function(id){
    id=String(id||'');
    if(typeof EQUIPOS==='undefined'||!EQUIPOS?.[id])return false;
    if(String(equipoActivo)===id){refreshAfterSwitch(id);return true}
    protectCurrentTeam();
    let legacyError=null;
    if(legacySwitch){
      try{legacySwitch(id)}catch(err){legacyError=err;console.warn('V15.2.4 legacy team switch recovered',err)}
    }
    if(String(equipoActivo)!==id){
      if(!directSwitch(id)){
        console.error('V15.2.4 team switch failed',id,legacyError);
        return false;
      }
    }else{
      loadTargetState(id);
      safe(window.actualizarSelectorEquipo);
    }
    refreshAfterSwitch(id);
    safe(window.guardarEstadoLocalSinCloud);
    return true;
  };

  window.cambiarEquipo=function(id){return window.v1524SwitchTeam(id)};
  window.v11SetTeam=function(id){
    id=String(id||'');
    const buttons=['infantil','cadete'].map(x=>$id('v11-team-'+x)).filter(Boolean);
    buttons.forEach(b=>b.disabled=true);
    const ok=window.v1524SwitchTeam(id);
    buttons.forEach(b=>{b.disabled=false;b.classList.toggle('active',String(id)===String(equipoActivo))});
    safe(window.v11RefreshShell);
    if(!ok){
      console.error('V15.2.4 no pudo cambiar de equipo',id);
      const indicator=$id('save-indicator');
      if(indicator)indicator.textContent='⚠ No se pudo cambiar de equipo · los datos siguen guardados';
    }
    return ok;
  };

  ['infantil','cadete'].forEach(id=>{
    const b=$id('v11-team-'+id);
    if(!b)return;
    b.setAttribute('type','button');
    b.onclick=function(ev){ev?.preventDefault?.();ev?.stopPropagation?.();window.v11SetTeam(id)};
  });
})();
