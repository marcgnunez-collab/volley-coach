
(()=>{
'use strict';
const VERSION='12.5.0';
const owned=new Set(['scout-dashboard','scout-match-mode','scout-workspace-v900','scout-analysis','scout-video-hub','scout-safe','scout-plan','scout-matchup','scout-season','competicion']);
const show=(id)=>{try{return window.showView?.(id,window.botonVista?.(id)||null)}catch(e){console.warn('V12.5 route',id,e)}};
const workspace=(phase='scout')=>{show('scout-workspace-v900');try{window.v900SetPhase?.(phase)}catch(_){};return true};
async function route(route){
  switch(String(route||'')){
    case 'inicio': case 'home': return show('scout-dashboard');
    case 'partido': return show('scout-match-mode');
    case 'directo': case 'codigo': case 'scouting': case 'clasico': return workspace('scout');
    case 'preparar': return workspace('prepare');
    case 'revisar': return workspace('review');
    case 'video': show('scout-match-mode'); try{window.v910SetMatchView?.('video')}catch(_){}; return true;
    case 'videoteca': return show('scout-video-hub');
    case 'analisis': case 'post': return show('scout-analysis');
    case 'seguridad': case 'gestion': try{return window.v11Navigate?.('management')}catch(_){return show('v11-management')}
    case 'plan': return show('scout-plan');
    case 'matchup': return show('scout-matchup');
    case 'partidos': return show('competicion');
    case 'temporada': return show('scout-season');
    default: return workspace('scout');
  }
}
function invalidateAnalysis(){try{window.VC_SCOUT_RENDER_V92?.request?.('v125-invalidate')}catch(_){try{window.scoutRenderAnalysis?.()}catch(__){}}}
function afterView(id){
  try{
    switch(id){
      case 'scout-dashboard': window.scoutRenderHome?.(); break;
      case 'scout-match-mode': window.v800Open?.(); break;
      case 'scout-workspace-v900': window.v900Open?.(); break;
      case 'scout-video-hub': window.v780Open?.(); break;
      case 'scout-season': window.v790Open?.(); break;
      case 'scout-analysis': invalidateAnalysis(); window.scoutRenderAnalysis?.(); break;
      case 'scout-safe': window.scoutV893RenderVault?.(); break;
      case 'scout-plan': window.scoutV660Render?.(); break;
      case 'scout-matchup': window.scoutV670Render?.(); break;
      case 'competicion': window.renderCompetition?.(); break;
    }
  }catch(err){console.warn('V12.5 afterView',id,err)}
}
window.v930Open=route;
window.v930InvalidateAnalysis=invalidateAnalysis;
window.v940Open=route;
window.v940Route=route;
window.v940RefreshAnalysis=invalidateAnalysis;
window.v940MatchView=window.v940MatchView||function(mode){try{return window.v910SetMatchView?.(mode)}catch(_){}};
window.VC_V930_UNIFIED={version:VERSION,open:route,afterView,ownsView:id=>owned.has(id),invalidateAnalysis,diagnostics:()=>({version:VERSION,route:'v12-native',view:document.querySelector('.view.active')?.id||null})};
window.VC_V940_PRO={version:VERSION,open:route,diagnostics:()=>({version:VERSION,legacyNavRemoved:true,view:document.querySelector('.view.active')?.id||null})};
})();
