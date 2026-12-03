
(()=>{
'use strict';
const VERSION='11.5.0',$=id=>document.getElementById(id);
const groups={
  summary:['scout-analysis-rotations'],
  players:['scout-analysis-players','scout-analysis-skills'],
  phases:['scout-analysis-sequences','scout-v840-phase-advanced','scout-analysis-tactical-rotations'],
  attack:['scout-analysis-distribution','scout-v830-attack-directions'],
  receive:['scout-v830-reception','scout-v840-blocking'],
  context:['scout-v890-datavolley-detail','scout-v850-context-analysis','scout-v640-tendencies'],
  opponent:['scout-v650-body','scout-analysis-events']
};
const meta={
  summary:['VISIÓN DE PARTIDO','Resumen ejecutivo','Marcador, indicadores globales, lectura automática y rendimiento de rotaciones.',['K1 / K2','G-P','Rotaciones']],
  players:['RENDIMIENTO INDIVIDUAL','Jugadores y fundamentos','Data Sheet por jugador con G-P, saque, recepción, ataque, bloqueo, defensa y colocación.',['G-P individual','Fundamentos','Filtros']],
  phases:['FASES DE JUEGO','Rotaciones · Side-out · Break point','Secuencias K1/K2, fase avanzada y perfil completo de las seis rotaciones.',['R1-R6','Side-out','Break point']],
  attack:['CONSTRUCCIÓN OFENSIVA','Distribución y ataque','Uso de colocadores, destinos, tempos y direcciones reales de ataque.',['Distribución','Direcciones','Eficiencia']],
  receive:['PRIMER CONTACTO / RED','Recepción y bloqueo','Calidad de recepción, origen del saque, zonas de contacto y comportamiento del bloqueo.',['Recepción','Bloqueo','Zonas']],
  context:['LECTURA AVANZADA','Contexto técnico','Campos DataVolley, marcador contextual y tendencias tácticas por jugador.',['DataVolley','Context score','Tendencias']],
  opponent:['SCOUTING RIVAL','Rival y cambios','Histórico del rival, patrones estables y registro de sustituciones/líbero.',['Histórico','Patrones','Cambios']],
  all:['HOJA COMPLETA','Todas las estadísticas','Vista completa con las secciones históricas y las métricas avanzadas.',['Individual','K1/K2','DataVolley','Tendencias']]
};
function sectionFor(id){return $(id)?.closest('section')||null}
function tagSections(){Object.entries(groups).forEach(([g,ids])=>ids.forEach(id=>{const s=sectionFor(id);if(s)s.dataset.v115Group=g}))}
function current(){try{return localStorage.getItem('v115_analysis_tab')||'summary'}catch(_){return'summary'}}
function intro(tab){const m=meta[tab]||meta.summary,box=$('v115-section-intro');if(!box)return;box.innerHTML=`<div><span>${m[0]}</span><h3>${m[1]}</h3><p>${m[2]}</p></div><div class="v115-badges">${m[3].map(x=>`<i>${x}</i>`).join('')}</div>`}
window.v115SetAnalysisTab=function(tab){if(!meta[tab])tab='summary';const v=$('scout-analysis');if(v)v.dataset.v115Tab=tab;document.querySelectorAll('.v115-analysis-nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));intro(tab);try{localStorage.setItem('v115_analysis_tab',tab)}catch(_){};/* V15.3.2: no desplazar la página durante renderizado, actualizaciones de nube o cambios de pestaña */};
function buildNav(){const view=$('scout-analysis'),board=$('v114-matchboard');if(!view||!board)return;let nav=$('v115-analysis-nav');if(!nav){nav=document.createElement('nav');nav.id='v115-analysis-nav';nav.className='v115-analysis-nav';const items=[['summary','▦','Resumen'],['players','◎','Jugadores'],['phases','↻','Rotaciones / K1-K2'],['attack','↗','Ataque / distribución'],['receive','⌁','Recepción / bloqueo'],['context','≡','Contexto técnico'],['opponent','◉','Rival / cambios']];nav.innerHTML=items.map(([k,i,l])=>`<button type="button" data-tab="${k}" onclick="v115SetAnalysisTab('${k}')"><span>${i}</span>${l}</button>`).join('');const old=document.querySelector('#scout-analysis .v114-analysis-tabs');(old||board).insertAdjacentElement('afterend',nav);const introEl=document.createElement('div');introEl.id='v115-section-intro';introEl.className='v115-section-intro';nav.insertAdjacentElement('afterend',introEl)}tagSections();if(view.dataset.v115Tab!==current())window.v115SetAnalysisTab(current())}
function professionalizeCopy(){const kick=document.querySelector('#scout-analysis .scout-analysis-header .pro-kicker'),h=document.querySelector('#scout-analysis .scout-analysis-header h2'),p=document.querySelector('#scout-analysis .scout-analysis-header p');if(kick)kick.textContent='MATCH ANALYSIS · SCOUTING CENTER';if(h)h.textContent='Análisis del partido';if(p)p.textContent='Toda la información del scouting, organizada por rendimiento individual, fases, rotaciones y patrones tácticos.';const btn=[...document.querySelectorAll('#scout-analysis .scout-analysis-toolbar button')].find(b=>(b.textContent||'').toLowerCase().includes('hoja oficial'));if(btn){btn.textContent='PDF hoja oficial clásica';btn.title='Misma estructura de la hoja estadística V7.5.7 / Data Volley'}}
function hideRedundantScoutingHeader(){const active=document.querySelector('.view.active')?.id||'';const scouting=/^(scout-|scouting$)/.test(active);document.body.classList.toggle('v115-scouting-view',scouting);if(scouting&&$('v11-context-slot'))$('v11-context-slot').style.display='none';else if($('v11-context-slot'))$('v11-context-slot').style.removeProperty('display')}
function render(){professionalizeCopy();buildNav();tagSections();hideRedundantScoutingHeader()}
const oldRender=window.scoutRenderAnalysis;if(typeof oldRender==='function'&&!oldRender.__v115){const wrapped=function(){const out=oldRender.apply(this,arguments);setTimeout(render,0);return out};wrapped.__v115=true;window.scoutRenderAnalysis=wrapped}
const oldShow=window.showView;if(typeof oldShow==='function'&&!oldShow.__v115){const wrapped=function(){const out=oldShow.apply(this,arguments);setTimeout(()=>{hideRedundantScoutingHeader();if($('scout-analysis')?.classList.contains('active'))render()},0);return out};wrapped.__v115=true;window.showView=wrapped}

/* Restore the exact classic official-sheet generator that remains embedded in the app. */
function restoreClassicOfficial(){const classic=window.scoutV757ExportOfficialPDF;if(typeof classic!=='function')return false;window.scoutV115ExportOfficialPDF=classic;window.scoutV114ExportOfficialPDF=classic;window.scoutV752ExportOfficialPDF=classic;window.scoutV753ExportOfficialPDF=classic;window.scoutV754ExportOfficialPDF=classic;window.scoutV755ExportOfficialPDF=classic;window.scoutV756ExportOfficialPDF=classic;window.scoutExportPDF=classic;return true}
restoreClassicOfficial();
render();
window.VC_V115_ANALYSIS={version:VERSION,render,restoreClassicOfficial,diagnostics:()=>({version:VERSION,tab:current(),classicOfficial:window.scoutExportPDF===window.scoutV757ExportOfficialPDF,contextNavHidden:getComputedStyle($('v11-context-slot')||document.body).display==='none',tagged:[...document.querySelectorAll('#scout-analysis .scout-analysis-grid>section[data-v115-group]')].length})};
})();
