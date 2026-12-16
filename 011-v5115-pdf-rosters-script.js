/* VC20718_SCOUT_PRESENTATION_BEGIN: calculations and rendering migrated with explicit dependencies */
;(()=>{
"use strict";
/* VC20718_FN_BEGIN:scoutV630Filters */
function scoutV630Filters(ctx){const {}=ctx;
return {team:$('scout-player-team-scope')?.value||'ours',set:Number($('scout-v630-set')?.value)||0,rotation:Number($('scout-v630-rotation')?.value)||0,phase:$('scout-v630-phase')?.value||''}}
/* VC20718_FN_END:scoutV630Filters */

/* VC20718_FN_BEGIN:scoutV630PhaseForAction */
function scoutV630PhaseForAction(a,team,ctx){const {}=ctx;
return team==='ours'?(a.servingBefore==='ours'?'K2':'K1'):(a.servingBefore==='opponent'?'K2':'K1')}
/* VC20718_FN_END:scoutV630PhaseForAction */

/* VC20718_FN_BEGIN:scoutV630RotationForAction */
function scoutV630RotationForAction(a,team,ctx){const {}=ctx;
return team==='ours'?Number(a.rotation)||1:Number(a.opponentRotation)||1}
/* VC20718_FN_END:scoutV630RotationForAction */

/* VC20718_FN_BEGIN:scoutV630FilteredActions */
function scoutV630FilteredActions(m,team,ctx){const {scoutActionRows,scoutV630Filters,scoutV630PhaseForAction,scoutV630RotationForAction}=ctx;
const f=scoutV630Filters();return scoutActionRows(m,false).filter(a=>a.team===team&&(!f.set||Number(a.set)===f.set)&&(!f.rotation||scoutV630RotationForAction(a,team)===f.rotation)&&(!f.phase||scoutV630PhaseForAction(a,team)===f.phase))}
/* VC20718_FN_END:scoutV630FilteredActions */

/* VC20718_FN_BEGIN:scoutV630FilteredSequences */
function scoutV630FilteredSequences(m,team,ctx){const {scoutSequenceRows,scoutV630Filters}=ctx;
const f=scoutV630Filters();return scoutSequenceRows(m,team).filter(x=>(!f.set||Number(x.set)===f.set)&&(!f.rotation||Number(x.rotation)===f.rotation)&&(!f.phase||x.phase===f.phase))}
/* VC20718_FN_END:scoutV630FilteredSequences */

/* VC20718_FN_BEGIN:scoutV630EmptyStat */
function scoutV630EmptyStat(key,label,team,ctx){const {SCOUT_SKILLS,scoutEmptySkillStat}=ctx;
const skills={};Object.keys(SCOUT_SKILLS).forEach(k=>skills[k]=scoutEmptySkillStat());return {key,label,team,total:0,evals:{'#':0,'+':0,'!':0,'-':0,'/':0,'=':0},skills,actions:[]}}
/* VC20718_FN_END:scoutV630EmptyStat */

/* VC20718_FN_BEGIN:scoutV630Aggregate */
function scoutV630Aggregate(rows,team,key,label,ctx){const {scoutEmptySkillStat,scoutV630EmptyStat}=ctx;
const st=scoutV630EmptyStat(key,label,team);rows.forEach(a=>{st.total++;st.evals[a.evaluation]=(st.evals[a.evaluation]||0)+1;const sk=st.skills[a.skill]||(st.skills[a.skill]=scoutEmptySkillStat());sk.total++;sk.evals[a.evaluation]=(sk.evals[a.evaluation]||0)+1;st.actions.push(a)});return st}
/* VC20718_FN_END:scoutV630Aggregate */

/* VC20718_FN_BEGIN:scoutV630Stats */
function scoutV630Stats(m,team,ctx){const {scoutActionPlayerLabel,scoutBuildPlayerStats,scoutEmptySkillStat,scoutPlayerKey,scoutV630Aggregate,scoutV630EmptyStat,scoutV630FilteredActions}=ctx;
const rows=scoutV630FilteredActions(m,team),catalog=scoutBuildPlayerStats(m,team),map=new Map(catalog.map(x=>[x.key,scoutV630EmptyStat(x.key,x.label,team)]));rows.forEach(a=>{const key=scoutPlayerKey(a);if(!map.has(key))map.set(key,scoutV630EmptyStat(key,scoutActionPlayerLabel(a),team));const st=map.get(key);st.total++;st.evals[a.evaluation]=(st.evals[a.evaluation]||0)+1;const sk=st.skills[a.skill]||(st.skills[a.skill]=scoutEmptySkillStat());sk.total++;sk.evals[a.evaluation]=(sk.evals[a.evaluation]||0)+1;st.actions.push(a)});const players=[...map.values()].sort((a,b)=>{const an=Number(String(a.label).match(/#(\d+)/)?.[1]||9999),bn=Number(String(b.label).match(/#(\d+)/)?.[1]||9999);return an-bn||a.label.localeCompare(b.label,'es')});return {rows,players,teamStat:scoutV630Aggregate(rows,team,'team',team==='ours'?EQUIPOS[equipoActivo].nombre:'Rival')}}
/* VC20718_FN_END:scoutV630Stats */

/* VC20718_FN_BEGIN:scoutV630PlayerSequenceRate */
function scoutV630PlayerSequenceRate(m,team,key,phase,ctx){const {scoutPercent,scoutPlayerKey,scoutV630FilteredSequences}=ctx;
const seq=scoutV630FilteredSequences(m,team).filter(x=>x.phase===phase);const rows=key==='team'?seq:seq.filter(x=>{const skill=phase==='K1'?'R':'S',a=x.actions.find(z=>z.skill===skill);return a&&scoutPlayerKey(a)===key});return {total:rows.length,won:rows.filter(x=>x.win).length,pct:rows.length?scoutPercent(rows.filter(x=>x.win).length,rows.length):0,rows}}
/* VC20718_FN_END:scoutV630PlayerSequenceRate */

/* VC20718_FN_BEGIN:scoutV630MetricLabel */
function scoutV630MetricLabel(metric,ctx){const {}=ctx;
return ({ALL:'Todas las acciones',S_T:'Saque · total',S_ACE:'Saque · aces (#)',S_ERR:'Saque · errores (=)',S_POS:'Saque · positivas (#/+)',R_T:'Recepción · total',R_PERF:'Recepción · perfecta (#)',R_POS:'Recepción · positiva (#/+)',R_ERR:'Recepción · errores (=)',A_T:'Ataque · total',A_KILL:'Ataque · puntos (#)',A_ERR:'Ataque · errores (=)',A_BLK:'Ataque · bloqueados (/)',A_EFF:'Ataque · eficiencia',B_PTS:'Bloqueo · puntos (#)',D_POS:'Defensa · positivas (#/+)',E_POS:'Colocación · positivas (#/+)',K1:'K1 · Side-out',K2:'K2 · Break'})[metric]||metric}
/* VC20718_FN_END:scoutV630MetricLabel */

/* VC20718_FN_BEGIN:scoutV630MetricActions */
function scoutV630MetricActions(rows,metric,ctx){const {SCOUT_SKILLS}=ctx;
const parts=metric.split('_'),skill=parts[0];if(metric==='ALL')return rows;if(['K1','K2'].includes(metric))return rows;if(!SCOUT_SKILLS[skill])return rows;let out=rows.filter(a=>a.skill===skill);if(metric.endsWith('_ACE')||metric.endsWith('_KILL')||metric.endsWith('_PTS')||metric.endsWith('_PERF'))out=out.filter(a=>a.evaluation==='#');else if(metric.endsWith('_ERR'))out=out.filter(a=>a.evaluation==='=');else if(metric.endsWith('_BLK'))out=out.filter(a=>a.evaluation==='/');else if(metric.endsWith('_POS'))out=out.filter(a=>a.evaluation==='#'||a.evaluation==='+');return out}
/* VC20718_FN_END:scoutV630MetricActions */

/* VC20718_FN_BEGIN:scoutV630Link */
function scoutV630Link(value,team,key,metric,cls='',ctx){const {}=ctx;
if(value==='—'||value===''||value==null)return '<span class="scout-v630-na">—</span>';return `<button class="scout-stat-link ${cls}" onclick="scoutV630OpenDrill('${team}','${encodeURIComponent(key)}','${metric}')">${esc(String(value))}</button>`}
/* VC20718_FN_END:scoutV630Link */

/* VC20718_FN_BEGIN:scoutV630Name */
function scoutV630Name(st,isTeam=false,ctx){const {}=ctx;
if(isTeam)return `<div class="scout-dv-player"><span class="scout-dv-number">Σ</span><span><b>${esc(st.label)}</b><small>total filtrado</small></span></div>`;const num=String(st.label).match(/#(\d+)/)?.[1]||'—',clean=st.label.replace(/^#\d+\s*·\s*/,'');return `<div class="scout-dv-player"><span class="scout-dv-number">${esc(num)}</span><span><b>${esc(clean||st.label)}</b><small>${st.total} acciones filtradas</small></span></div>`}
/* VC20718_FN_END:scoutV630Name */

/* VC20718_FN_BEGIN:scoutV630Row */
function scoutV630Row(m,team,st,isTeam=false,ctx){const {scoutSkillMetric,scoutV630Link,scoutV630Name,scoutV630PlayerSequenceRate}=ctx;
const s=scoutSkillMetric(st,'S'),r=scoutSkillMetric(st,'R'),a=scoutSkillMetric(st,'A'),b=scoutSkillMetric(st,'B'),d=scoutSkillMetric(st,'D'),e=scoutSkillMetric(st,'E'),k1=scoutV630PlayerSequenceRate(m,team,st.key,'K1'),k2=scoutV630PlayerSequenceRate(m,team,st.key,'K2'),k1v=k1.total?k1.pct+'%':'—',k2v=k2.total?k2.pct+'%':'—';return `<tr class="${isTeam?'scout-v630-team-row':''}"><td>${scoutV630Name(st,isTeam)}</td><td class="scout-dv-main">${scoutV630Link(st.total||'—',team,st.key,'ALL')}</td><td class="scout-v630-divider">${scoutV630Link(s.total||'—',team,st.key,'S_T')}</td><td class="scout-dv-good">${scoutV630Link(s.total?s.perfect:'—',team,st.key,'S_ACE','good')}</td><td>${scoutV630Link(s.total?s.posPct+'%':'—',team,st.key,'S_POS',s.posPct>=50?'good':'')}</td><td class="scout-dv-bad">${scoutV630Link(s.total?s.error:'—',team,st.key,'S_ERR','bad')}</td><td class="scout-v630-divider">${scoutV630Link(r.total||'—',team,st.key,'R_T')}</td><td>${scoutV630Link(r.total?r.perfPct+'%':'—',team,st.key,'R_PERF',r.perfPct>=35?'good':'')}</td><td class="scout-dv-good">${scoutV630Link(r.total?r.posPct+'%':'—',team,st.key,'R_POS','good')}</td><td class="scout-dv-bad">${scoutV630Link(r.total?r.error:'—',team,st.key,'R_ERR','bad')}</td><td class="scout-v630-divider">${scoutV630Link(a.total||'—',team,st.key,'A_T')}</td><td class="scout-dv-good">${scoutV630Link(a.total?a.perfect:'—',team,st.key,'A_KILL','good')}</td><td class="scout-dv-bad">${scoutV630Link(a.total?a.error:'—',team,st.key,'A_ERR','bad')}</td><td class="scout-dv-bad">${scoutV630Link(a.total?a.veryNegative:'—',team,st.key,'A_BLK','bad')}</td><td class="${a.total?(a.effPct>=0?'scout-dv-good':'scout-dv-bad'):''}">${scoutV630Link(a.total?a.effPct+'%':'—',team,st.key,'A_EFF',a.effPct>=0?'good':'bad')}</td><td class="scout-v630-divider scout-dv-good">${scoutV630Link(b.total?b.perfect:'—',team,st.key,'B_PTS','good')}</td><td>${scoutV630Link(d.total?d.posPct+'%':'—',team,st.key,'D_POS')}</td><td>${scoutV630Link(e.total?e.posPct+'%':'—',team,st.key,'E_POS')}</td><td class="scout-v630-divider scout-v630-k1">${scoutV630Link(k1v,team,st.key,'K1',k1.pct>=60?'good':(k1.total&&k1.pct<40?'bad':''))}</td><td class="scout-v630-k2">${scoutV630Link(k2v,team,st.key,'K2',k2.pct>=40?'good':(k2.total&&k2.pct<25?'bad':''))}</td><td><button class="ghost scout-dv-open" onclick="scoutOpenPlayerAnalysis('${team}','${encodeURIComponent(st.key)}')">Ficha</button></td></tr>`}
/* VC20718_FN_END:scoutV630Row */

/* VC20718_FN_BEGIN:scoutV630PopulateSetFilter */
function scoutV630PopulateSetFilter(m,ctx){const {scoutArr}=ctx;
const sel=$('scout-v630-set');if(!sel||!m)return;const current=sel.value,sets=scoutArr(m.sets).map(s=>Number(s.number)).filter(Boolean);sel.innerHTML='<option value="">Todos los sets</option>'+sets.map(n=>`<option value="${n}">Set ${n}</option>`).join('');if(sets.includes(Number(current)))sel.value=current}
/* VC20718_FN_END:scoutV630PopulateSetFilter */

/* VC20718_FN_BEGIN:scoutV630RenderSummary */
function scoutV630RenderSummary(m,team,stats,ctx){const {scoutV630FilteredSequences,scoutV630Filters}=ctx;
const box=$('scout-v630-filter-summary');if(!box)return;const f=scoutV630Filters(),chips=[team==='ours'?'Nuestro equipo':'Rival'];if(f.set)chips.push('Set '+f.set);if(f.rotation)chips.push('R'+f.rotation);if(f.phase)chips.push(f.phase==='K1'?'K1 · Side-out':'K2 · Break');const seq=scoutV630FilteredSequences(m,team);box.innerHTML=`<b>Muestra actual</b>${chips.map(x=>`<span class="scout-v630-filter-chip">${esc(x)}</span>`).join('')}<span>${stats.rows.length} acciones · ${seq.length} rallies</span><span class="scout-v630-sheet-note">Los porcentajes con muestra pequeña deben interpretarse con cautela.</span>`}
/* VC20718_FN_END:scoutV630RenderSummary */

/* VC20718_FN_BEGIN:scoutV630ActionMetricRows */
function scoutV630ActionMetricRows(m,team,key,metric,ctx){const {scoutPlayerKey,scoutV630FilteredActions,scoutV630MetricActions}=ctx;
const rows=scoutV630FilteredActions(m,team).filter(a=>key==='team'||scoutPlayerKey(a)===key);return scoutV630MetricActions(rows,metric)}
/* VC20718_FN_END:scoutV630ActionMetricRows */

/* VC20718_FN_BEGIN:scoutV630SequenceMetricRows */
function scoutV630SequenceMetricRows(m,team,key,metric,ctx){const {scoutPlayerKey,scoutV630FilteredSequences}=ctx;
const phase=metric==='K1'?'K1':'K2',skill=phase==='K1'?'R':'S';return scoutV630FilteredSequences(m,team).filter(x=>x.phase===phase&&(key==='team'||x.actions.some(a=>a.skill===skill&&scoutPlayerKey(a)===key)))}
/* VC20718_FN_END:scoutV630SequenceMetricRows */

/* VC20718_FN_BEGIN:scoutV630CSVRow */
function scoutV630CSVRow(m,team,st,isTeam=false,ctx){const {scoutSkillMetric,scoutV630PlayerSequenceRate}=ctx;
const s=scoutSkillMetric(st,'S'),r=scoutSkillMetric(st,'R'),a=scoutSkillMetric(st,'A'),b=scoutSkillMetric(st,'B'),d=scoutSkillMetric(st,'D'),e=scoutSkillMetric(st,'E'),k1=scoutV630PlayerSequenceRate(m,team,st.key,'K1'),k2=scoutV630PlayerSequenceRate(m,team,st.key,'K2');return [isTeam?'TOTAL EQUIPO':st.label,st.total,s.total,s.perfect,s.posPct,s.error,r.total,r.perfPct,r.posPct,r.error,a.total,a.perfect,a.error,a.veryNegative,a.effPct,b.perfect,d.posPct,e.posPct,k1.total?k1.pct:'',k2.total?k2.pct:'']}
/* VC20718_FN_END:scoutV630CSVRow */

/* VC20718_FN_BEGIN:scoutV61010Pct */
function scoutV61010Pct(n,d,ctx){const {}=ctx;
n=Number(n)||0;d=Number(d)||0;return d?Math.round((n/d)*100):null}
/* VC20718_FN_END:scoutV61010Pct */

/* VC20718_FN_BEGIN:scoutV61010Gp */
function scoutV61010Gp(v,ctx){const {}=ctx;
v=Number(v)||0;return `${v>0?'+':''}${v}`}
/* VC20718_FN_END:scoutV61010Gp */

/* VC20718_FN_BEGIN:scoutV61010Skill */
function scoutV61010Skill(st,skill,ctx){const {scoutV6109Skill}=ctx;
return scoutV6109Skill(st,skill)}
/* VC20718_FN_END:scoutV61010Skill */

/* VC20718_FN_BEGIN:scoutV61010TerminalLoss */
function scoutV61010TerminalLoss(a,ctx){const {}=ctx;
return !!a&&((a.evaluation==='=')||(a.skill==='A'&&a.evaluation==='/'))}
/* VC20718_FN_END:scoutV61010TerminalLoss */

/* VC20718_FN_BEGIN:scoutV61010PointImpact */
function scoutV61010PointImpact(rows,team,key='team',ctx){const {scoutArr,scoutPlayerKey,scoutV61010TerminalLoss}=ctx;

  const all=scoutArr(rows).filter(a=>a&&a.team===team&&!a.live),scope=a=>key==='team'||scoutPlayerKey(a)===key,groups=new Map();
  all.forEach(a=>{const k=`${a.set}:${a.rallyIndex}`;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(a)});
  const wonRows=[],lostRows=[];
  groups.forEach(g=>{
    g.sort((a,b)=>(Number(a.actionIndex)||0)-(Number(b.actionIndex)||0));
    const winner=g.find(a=>a.winner)?.winner||'';
    if(winner===team){
      /* Una hoja oficial solo puede atribuir un punto directo por rally. Si se
         codificaron varios #, usamos el último S/A/B como acción terminal. */
      const point=[...g].reverse().find(a=>a.evaluation==='#'&&['S','A','B'].includes(a.skill));
      if(point&&scope(point))wonRows.push(point);
    }else if(winner&&winner!==team){
      const last=g[g.length-1];
      if(last&&scoutV61010TerminalLoss(last)&&scope(last))lostRows.push(last);
    }
  });
  const fp=wonRows.filter(a=>a.servingBefore===team).length;
  return {won:wonRows.length,lost:lostRows.length,fp,gp:wonRows.length-lostRows.length,wonRows,lostRows,impactRows:[...wonRows,...lostRows]};
}
/* VC20718_FN_END:scoutV61010PointImpact */

/* VC20718_FN_BEGIN:scoutV61010PointMetrics */
function scoutV61010PointMetrics(m,team,key='team',rows=null,ctx){const {scoutV61010PointImpact,scoutV630FilteredActions}=ctx;
return scoutV61010PointImpact(rows||scoutV630FilteredActions(m,team),team,key)}
/* VC20718_FN_END:scoutV61010PointMetrics */

/* VC20718_FN_BEGIN:scoutV61010Reception */
function scoutV61010Reception(st,ctx){const {scoutV61010Pct,scoutV61010Skill}=ctx;
const r=scoutV61010Skill(st,'R');return {...r,posPct:scoutV61010Pct(r.positive,r.total),excPct:scoutV61010Pct(r.perfect,r.total)}}
/* VC20718_FN_END:scoutV61010Reception */

/* VC20718_FN_BEGIN:scoutV61010Attack */
function scoutV61010Attack(st,ctx){const {scoutV61010Pct,scoutV61010Skill}=ctx;
const a=scoutV61010Skill(st,'A');return {...a,ptsPct:scoutV61010Pct(a.perfect,a.total),gp:a.perfect-a.error-a.blocked}}
/* VC20718_FN_END:scoutV61010Attack */

/* VC20718_FN_BEGIN:scoutV61010FullStats */
function scoutV61010FullStats(m,team,includeLive=false,ctx){const {scoutActionPlayerLabel,scoutActionRows,scoutBuildPlayerStats,scoutEmptySkillStat,scoutPlayerKey,scoutV630Aggregate,scoutV630EmptyStat}=ctx;

  const rows=scoutActionRows(m,includeLive).filter(a=>a.team===team),catalog=(includeLive?scoutBuildPlayerStats(m,team):scoutActionRows(m,false).filter(a=>a.team===team).reduce((out,a)=>{const k=scoutPlayerKey(a);if(!out.some(x=>x.key===k))out.push({key:k,label:scoutActionPlayerLabel(a)});return out},[])),map=new Map(catalog.map(x=>[x.key,scoutV630EmptyStat(x.key,x.label,team)]));
  rows.forEach(a=>{const k=scoutPlayerKey(a);if(!map.has(k))map.set(k,scoutV630EmptyStat(k,scoutActionPlayerLabel(a),team));const st=map.get(k);st.total++;st.evals[a.evaluation]=(st.evals[a.evaluation]||0)+1;const sk=st.skills[a.skill]||(st.skills[a.skill]=scoutEmptySkillStat());sk.total++;sk.evals[a.evaluation]=(sk.evals[a.evaluation]||0)+1;st.actions.push(a)});
  const players=[...map.values()].sort((a,b)=>{const an=Number(String(a.label).match(/#(\d+)/)?.[1]||9999),bn=Number(String(b.label).match(/#(\d+)/)?.[1]||9999);return an-bn||String(a.label).localeCompare(String(b.label),'es')});
  return {rows,players,teamStat:scoutV630Aggregate(rows,team,'team',team==='ours'?EQUIPOS[equipoActivo].nombre:(m.opponent||'Rival'))};
}
/* VC20718_FN_END:scoutV61010FullStats */

/* VC20718_FN_BEGIN:scoutV61010OfficialName */
function scoutV61010OfficialName(st,isTeam=false,ctx){const {}=ctx;
if(isTeam)return `<b>TOTALES</b>`;const label=String(st.label||'Jugador'),num=label.match(/#(\d+)/)?.[1]||'',clean=label.replace(/^#\d+\s*·\s*/,'');return `<span style="font-weight:950">${num?esc(num)+' · ':''}${esc(clean||label)}</span>`}
/* VC20718_FN_END:scoutV61010OfficialName */

/* VC20718_FN_BEGIN:scoutV61010Formation */
function scoutV61010Formation(m,team,st,isTeam=false,ctx){const {scoutV6109InitialPos}=ctx;
if(isTeam)return '<td colspan="5" class="soft">—</td>';return [1,2,3,4,5].map(n=>`<td>${esc(scoutV6109InitialPos(m,team,st,n)||'')}</td>`).join('')}
/* VC20718_FN_END:scoutV61010Formation */

/* VC20718_FN_BEGIN:scoutV61010Link */
function scoutV61010Link(value,team,key,metric,cls='',ctx){const {scoutV630Link}=ctx;
return scoutV630Link(value,team,key,metric,cls)}
/* VC20718_FN_END:scoutV61010Link */

/* VC20718_FN_BEGIN:scoutV61010OfficialRow */
function scoutV61010OfficialRow(m,team,st,isTeam=false,rows=null,ctx){const {scoutV61010Attack,scoutV61010Formation,scoutV61010Gp,scoutV61010Link,scoutV61010OfficialName,scoutV61010PointMetrics,scoutV61010Reception,scoutV61010Skill}=ctx;

  const s=scoutV61010Skill(st,'S'),r=scoutV61010Reception(st),a=scoutV61010Attack(st),b=scoutV61010Skill(st,'B'),p=scoutV61010PointMetrics(m,team,st.key,rows),gpcls=p.gp>0?'pos':p.gp<0?'neg':'';
  return `<tr class="${isTeam?'team-total':''}"><td class="player">${scoutV61010OfficialName(st,isTeam)}</td>${scoutV61010Formation(m,team,st,isTeam)}<td>${scoutV61010Link(p.won||'—',team,st.key,'P_PTS')}</td><td>${scoutV61010Link(p.fp||'—',team,st.key,'P_BP')}</td><td class="gp ${gpcls}" title="Ganados ${p.won} · Perdidos ${p.lost}">${scoutV61010Link(scoutV61010Gp(p.gp),team,st.key,'P_GP',gpcls==='pos'?'good':gpcls==='neg'?'bad':'')}</td><td>${scoutV61010Link(s.total||'—',team,st.key,'S_T')}</td><td>${scoutV61010Link(s.total?s.error:'—',team,st.key,'S_ERR','bad')}</td><td>${scoutV61010Link(s.total?s.perfect:'—',team,st.key,'S_ACE','good')}</td><td>${scoutV61010Link(r.total||'—',team,st.key,'R_T')}</td><td>${scoutV61010Link(r.total?r.error:'—',team,st.key,'R_ERR','bad')}</td><td class="pct">${r.total?scoutV61010Link(`${r.posPct}%`,team,st.key,'R_POS','good'):'—'}</td><td class="pct">${r.total?`(${scoutV61010Link(`${r.excPct}%`,team,st.key,'R_PERF')})`:'—'}</td><td>${scoutV61010Link(a.total||'—',team,st.key,'A_T')}</td><td>${scoutV61010Link(a.total?a.error:'—',team,st.key,'A_ERR','bad')}</td><td>${scoutV61010Link(a.total?a.blocked:'—',team,st.key,'A_BLK','bad')}</td><td>${scoutV61010Link(a.total?a.perfect:'—',team,st.key,'A_KILL','good')}</td><td class="pct">${a.total?scoutV61010Link(`${a.ptsPct}%`,team,st.key,'A_KILL','good'):'—'}</td><td>${scoutV61010Link(b.total?b.perfect:'—',team,st.key,'B_PTS','good')}</td></tr>`;
}
/* VC20718_FN_END:scoutV61010OfficialRow */

/* VC20718_FN_BEGIN:scoutV61010ExtraRow */
function scoutV61010ExtraRow(m,team,st,isTeam=false,rows=null,ctx){const {scoutV61010Attack,scoutV61010Gp,scoutV61010OfficialName,scoutV61010Skill,scoutV6109Phase}=ctx;

  const s=scoutV61010Skill(st,'S'),a=scoutV61010Attack(st),d=scoutV61010Skill(st,'D'),e=scoutV61010Skill(st,'E'),k1=scoutV6109Phase(m,team,st.key,'K1'),k2=scoutV6109Phase(m,team,st.key,'K2'),sgp=s.perfect-s.error,dgp=d.positive-d.failed,egp=e.positive-e.failed;
  return `<tr class="${isTeam?'team-total':''}"><td>${scoutV61010OfficialName(st,isTeam)}</td><td>${st.total||'—'}</td><td>${s.total?scoutV61010Gp(sgp):'—'}</td><td>${a.total?scoutV61010Gp(a.gp):'—'}</td><td>${d.total||'—'}</td><td>${d.total?d.positive:'—'}</td><td>${d.total?d.failed:'—'}</td><td>${d.total?scoutV61010Gp(dgp):'—'}</td><td>${e.total||'—'}</td><td>${e.total?e.positive:'—'}</td><td>${e.total?e.failed:'—'}</td><td>${e.total?scoutV61010Gp(egp):'—'}</td><td>${k1.total?`${k1.won}/${k1.lost}`:'—'}</td><td>${k1.total?scoutV61010Gp(k1.gp):'—'}</td><td>${k2.total?`${k2.won}/${k2.lost}`:'—'}</td><td>${k2.total?scoutV61010Gp(k2.gp):'—'}</td></tr>`;
}
/* VC20718_FN_END:scoutV61010ExtraRow */

/* VC20718_FN_BEGIN:scoutV61010Rallies */
function scoutV61010Rallies(m,team,applyFilters=false,ctx){const {scoutArr,scoutV630Filters}=ctx;

  const f=applyFilters?scoutV630Filters():{set:0,rotation:0,phase:''},out=[];scoutArr(m?.sets).forEach(set=>scoutArr(set.rallies).forEach((r,ri)=>{const rotation=team==='ours'?Number(r.rotationBefore||1):Number(r.opponentRotationBefore||1),phase=r.servingBefore===team?'K2':'K1';if(f.set&&Number(set.number)!==f.set)return;if(f.rotation&&rotation!==f.rotation)return;if(f.phase&&phase!==f.phase)return;out.push({set:Number(set.number),rallyIndex:ri+1,r,rotation,phase,win:r.winner===team})}));return out;
}
/* VC20718_FN_END:scoutV61010Rallies */

/* VC20718_FN_BEGIN:scoutV61010Breakdown */
function scoutV61010Breakdown(rallies,team,ctx){const {scoutArr}=ctx;
let serve=0,attack=0,block=0,oppErr=0;rallies.filter(x=>x.r.winner===team).forEach(x=>{const mine=scoutArr(x.r.actions).filter(a=>a.team===team),last=[...mine].reverse().find(a=>a.evaluation==='#'&&['S','A','B'].includes(a.skill));if(last?.skill==='S')serve++;else if(last?.skill==='A')attack++;else if(last?.skill==='B')block++;else oppErr++});return {serve,attack,block,oppErr,total:serve+attack+block+oppErr}}
/* VC20718_FN_END:scoutV61010Breakdown */

/* VC20718_FN_BEGIN:scoutV61010AttackMetrics */
function scoutV61010AttackMetrics(list,ctx){const {scoutArr,scoutV61010Pct}=ctx;
const a=scoutArr(list);const total=a.length,err=a.filter(x=>x.evaluation==='=').length,blq=a.filter(x=>x.evaluation==='/').length,pts=a.filter(x=>x.evaluation==='#').length;return {total,err,blq,pts,pct:scoutV61010Pct(pts,total)}}
/* VC20718_FN_END:scoutV61010AttackMetrics */

/* VC20718_FN_BEGIN:scoutV61010Performance */
function scoutV61010Performance(m,team,applyFilters=false,ctx){const {scoutArr,scoutV61010AttackMetrics,scoutV61010Rallies}=ctx;

  const rr=scoutV61010Rallies(m,team,applyFilters),pos=[],neg=[],counter=[],unknown=[];let receptionTotal=0,serveTotal=0,so=0,bp=0;
  rr.forEach(x=>{const acts=scoutArr(x.r.actions),ours=acts.map((a,i)=>({a,i})).filter(z=>z.a.team===team);if(x.phase==='K1')receptionTotal+=ours.filter(z=>z.a.skill==='R').length;if(x.phase==='K2')serveTotal+=ours.filter(z=>z.a.skill==='S').length;if(x.phase==='K1'&&x.win)so++;if(x.phase==='K2'&&x.win)bp++;
    const attacks=ours.filter(z=>z.a.skill==='A');if(!attacks.length)return;if(x.phase==='K2'){attacks.forEach(z=>counter.push(z.a));return}const rec=ours.find(z=>z.a.skill==='R');if(!rec){attacks.forEach(z=>unknown.push(z.a));return}const first=attacks.find(z=>z.i>rec.i);if(!first)return;if(['#','+'].includes(rec.a.evaluation))pos.push(first.a);else if(['!','-','/'].includes(rec.a.evaluation))neg.push(first.a);else unknown.push(first.a);attacks.filter(z=>z.i>first.i).forEach(z=>counter.push(z.a));
  });
  const rot=Array.from({length:6},(_,i)=>{const no=i+1,a=rr.filter(x=>x.rotation===no),w=a.filter(x=>x.win).length,l=a.length-w;return {no,total:a.length,won:w,lost:l,gp:w-l}});
  return {rallies:rr,receptionTotal,serveTotal,sideOut:so,breakPoint:bp,recPerPoint:so?receptionTotal/so:null,servePerPoint:bp?serveTotal/bp:null,positive:scoutV61010AttackMetrics(pos),negative:scoutV61010AttackMetrics(neg),counter:scoutV61010AttackMetrics(counter),unknown:scoutV61010AttackMetrics(unknown),rot};
}
/* VC20718_FN_END:scoutV61010Performance */

/* VC20718_FN_BEGIN:scoutV61010SetStat */
function scoutV61010SetStat(m,team,setNo,ctx){const {scoutActionRows,scoutV61010Attack,scoutV61010Breakdown,scoutV61010Rallies,scoutV61010Reception,scoutV61010Skill,scoutV630Aggregate}=ctx;

  const rows=scoutActionRows(m,false).filter(a=>a.team===team&&Number(a.set)===Number(setNo)),st=scoutV630Aggregate(rows,team,'team',team==='ours'?EQUIPOS[equipoActivo].nombre:(m.opponent||'Rival')),rallies=scoutV61010Rallies(m,team,false).filter(x=>x.set===Number(setNo)),bd=scoutV61010Breakdown(rallies,team),s=scoutV61010Skill(st,'S'),r=scoutV61010Reception(st),a=scoutV61010Attack(st),b=scoutV61010Skill(st,'B');return {setNo,st,bd,s,r,a,b};
}
/* VC20718_FN_END:scoutV61010SetStat */

/* VC20718_FN_BEGIN:scoutV61010SetSummaryHTML */
function scoutV61010SetSummaryHTML(m,team,ctx){const {scoutArr,scoutV61010SetStat}=ctx;
const sets=scoutArr(m.sets).map(x=>scoutV61010SetStat(m,team,x.number));return `<div class="scout-v61010-section-title"><h4>Resumen por set</h4><span>Puntos ganados y porcentajes sobre intentos reales</span></div><div class="scout-v61010-official-wrap"><table class="scout-v61010-set-table"><thead><tr><th>Set</th><th>Saq Pts</th><th>Atq Pts</th><th>BLQ Pts</th><th>Err. adv.</th><th>SAQ Tot</th><th>Err</th><th>Pts</th><th>REC Tot</th><th>Err</th><th>Pos%</th><th>(Exc%)</th><th>ATQ Tot</th><th>Err</th><th>Blq</th><th>Pts</th><th>Pts%</th><th>BLQ</th></tr></thead><tbody>${sets.map(x=>`<tr><td><b>${x.setNo}</b></td><td>${x.bd.serve||'—'}</td><td>${x.bd.attack||'—'}</td><td>${x.bd.block||'—'}</td><td>${x.bd.oppErr||'—'}</td><td>${x.s.total||'—'}</td><td>${x.s.total?x.s.error:'—'}</td><td>${x.s.total?x.s.perfect:'—'}</td><td>${x.r.total||'—'}</td><td>${x.r.total?x.r.error:'—'}</td><td>${x.r.total?x.r.posPct+'%':'—'}</td><td>${x.r.total?'('+x.r.excPct+'%)':'—'}</td><td>${x.a.total||'—'}</td><td>${x.a.total?x.a.error:'—'}</td><td>${x.a.total?x.a.blocked:'—'}</td><td>${x.a.total?x.a.perfect:'—'}</td><td>${x.a.total?x.a.ptsPct+'%':'—'}</td><td>${x.b.total?x.b.perfect:'—'}</td></tr>`).join('')}</tbody></table></div>`}
/* VC20718_FN_END:scoutV61010SetSummaryHTML */

/* VC20718_FN_BEGIN:scoutV61010AttackRow */
function scoutV61010AttackRow(label,x,ctx){const {}=ctx;
return `<tr><td style="text-align:left"><b>${esc(label)}</b></td><td>${x.err}</td><td>${x.blq}</td><td>${x.pct==null?'—':x.pct+'%'}</td><td>${x.total}</td><td>${x.pts}</td></tr>`}
/* VC20718_FN_END:scoutV61010AttackRow */

/* VC20718_FN_BEGIN:scoutV61010PerformanceHTML */
function scoutV61010PerformanceHTML(m,team,ctx){const {scoutV61010AttackRow,scoutV61010Gp,scoutV61010Pct,scoutV61010Performance}=ctx;
const p=scoutV61010Performance(m,team,true),nm=team==='ours'?EQUIPOS[equipoActivo].nombre:(m.opponent||'Rival');return `<div class="scout-v61010-section-title"><h4>Cambio de saque / fase punto</h4><span>${esc(nm)}</span></div><div class="scout-v61010-performance"><div class="scout-v61010-perf-side"><h4>${esc(nm)}</h4><div class="scout-v61010-perf-kpi"><span>Recepciones</span><b>${p.receptionTotal}</b><span>Puntos SO</span><b>${p.sideOut}</b><span>Cada</span><b>${p.recPerPoint?p.recPerPoint.toFixed(2)+' rec. / punto':'—'}</b><span>Saques</span><b>${p.serveTotal}</b><span>Puntos FP</span><b>${p.breakPoint}</b><span>Cada</span><b>${p.servePerPoint?p.servePerPoint.toFixed(2)+' saq. / BP':'—'}</b></div><div class="scout-v61010-rot-diff">${p.rot.map(r=>`<span>R${r.no}<br><b>${r.total?scoutV61010Gp(r.gp):'—'}</b></span>`).join('')}</div></div><div class="scout-v61010-perf-center"><h4>Ataque por fase</h4><table class="scout-v61010-attack-split"><thead><tr><th>Situación</th><th>Err</th><th>Blq</th><th>Pts%</th><th>Tot</th><th>Pts</th></tr></thead><tbody>${scoutV61010AttackRow('1er ataque tras recepción positiva (+/#)',p.positive)}${scoutV61010AttackRow('1er ataque tras recepción negativa (!/-)',p.negative)}${scoutV61010AttackRow('Contraataque',p.counter)}</tbody></table>${p.unknown.total?`<div class="scout-v61010-formula">${p.unknown.total} ataques quedan sin clasificar por falta de recepción/fase suficiente; no se fuerzan como contraataque.</div>`:''}</div><div class="scout-v61010-perf-side"><h4>Lectura</h4><div class="scout-v61010-perf-kpi"><span>Side-out</span><b>${p.rallies.filter(x=>x.phase==='K1').length?scoutV61010Pct(p.sideOut,p.rallies.filter(x=>x.phase==='K1').length)+'%':'—'}</b><span>Break point</span><b>${p.rallies.filter(x=>x.phase==='K2').length?scoutV61010Pct(p.breakPoint,p.rallies.filter(x=>x.phase==='K2').length)+'%':'—'}</b><span>G-P rally</span><b>${scoutV61010Gp(p.rallies.filter(x=>x.win).length-p.rallies.filter(x=>!x.win).length)}</b></div></div></div>`}
/* VC20718_FN_END:scoutV61010PerformanceHTML */

/* VC20718_FN_BEGIN:scoutV61010ExtrasHTML */
function scoutV61010ExtrasHTML(m,team,data,ctx){const {scoutV61010ExtraRow}=ctx;
return `<div class="scout-v61010-section-title"><h4>Volley Coach · métricas ampliadas</h4><span>No sustituyen la hoja oficial; añaden contexto técnico</span></div><div class="scout-v61010-official-wrap"><table class="scout-v61010-extra-table"><thead><tr><th>Jugador</th><th>ACC</th><th>SAQ G-P</th><th>ATQ G-P</th><th>DEF Tot</th><th>DEF +</th><th>DEF -</th><th>DEF G-P</th><th>COL Tot</th><th>COL +</th><th>COL -</th><th>COL G-P</th><th>K1 G/P</th><th>K1 G-P</th><th>K2 G/P</th><th>K2 G-P</th></tr></thead><tbody>${scoutV61010ExtraRow(m,team,data.teamStat,true,data.rows)}${data.players.map(st=>scoutV61010ExtraRow(m,team,st,false,data.rows)).join('')}</tbody></table></div>`}
/* VC20718_FN_END:scoutV61010ExtrasHTML */

/* VC20718_FN_BEGIN:scoutV61010EnsureScope */
function scoutV61010EnsureScope(ctx){const {}=ctx;
const sel=$('scout-player-team-scope');if(sel&&!sel.querySelector('option[value="both"]'))sel.insertAdjacentHTML('beforeend','<option value="both">Ambos equipos · hoja completa</option>')}
/* VC20718_FN_END:scoutV61010EnsureScope */

/* VC20718_FN_BEGIN:scoutV61010TeamBlock */
function scoutV61010TeamBlock(m,team,data,ctx){const {scoutV61010ExtrasHTML,scoutV61010OfficialRow,scoutV61010PerformanceHTML,scoutV61010SetSummaryHTML}=ctx;
const name=team==='ours'?EQUIPOS[equipoActivo].nombre:(m.opponent||'Rival');return `<div class="scout-v61010-section-title"><h4>${esc(name)} · estadística individual</h4><span>G-P individual visible en PUNTOS</span></div><div class="scout-v61010-official-wrap"><table class="scout-v61010-official"><thead><tr class="group"><th rowspan="2" class="player">Jugador</th><th colspan="5">FORMACIÓN INICIAL</th><th colspan="3">PUNTOS</th><th colspan="3">SAQUE</th><th colspan="4">RECEPCIÓN</th><th colspan="5">ATAQUE</th><th>BLOQUEO</th></tr><tr class="cols"><th>S1</th><th>S2</th><th>S3</th><th>S4</th><th>S5</th><th>Tot</th><th>FP</th><th>G-P</th><th>Tot</th><th>Err</th><th>Pts</th><th>Tot</th><th>Err</th><th>Pos%</th><th>(Exc%)</th><th>Tot</th><th>Err</th><th>Blq</th><th>Pts</th><th>Pts%</th><th>Pts</th></tr></thead><tbody>${data.players.map(st=>scoutV61010OfficialRow(m,team,st,false,data.rows)).join('')}${scoutV61010OfficialRow(m,team,data.teamStat,true,data.rows)}</tbody></table></div>${scoutV61010SetSummaryHTML(m,team)}${scoutV61010ExtrasHTML(m,team,data)}${scoutV61010PerformanceHTML(m,team)}`}
/* VC20718_FN_END:scoutV61010TeamBlock */

/* VC20718_FN_BEGIN:scoutV61010CSVRow */
function scoutV61010CSVRow(m,team,st,isTeam=false,rows=null,ctx){const {scoutV61010Attack,scoutV61010PointMetrics,scoutV61010Reception,scoutV61010Skill,scoutV6109InitialPos,scoutV6109Phase}=ctx;
const s=scoutV61010Skill(st,'S'),r=scoutV61010Reception(st),a=scoutV61010Attack(st),b=scoutV61010Skill(st,'B'),d=scoutV61010Skill(st,'D'),e=scoutV61010Skill(st,'E'),p=scoutV61010PointMetrics(m,team,st.key,rows),k1=scoutV6109Phase(m,team,st.key,'K1'),k2=scoutV6109Phase(m,team,st.key,'K2'),form=isTeam?['','','','','']:[1,2,3,4,5].map(n=>scoutV6109InitialPos(m,team,st,n));return [isTeam?'TOTAL EQUIPO':st.label,...form,p.won,p.fp,p.gp,s.total,s.error,s.perfect,r.total,r.error,r.posPct??'',r.excPct??'',a.total,a.error,a.blocked,a.perfect,a.ptsPct??'',b.perfect,st.total,s.perfect-s.error,a.gp,d.total,d.positive,d.failed,d.positive-d.failed,e.total,e.positive,e.failed,e.positive-e.failed,k1.won,k1.lost,k1.gp,k2.won,k2.lost,k2.gp]}
/* VC20718_FN_END:scoutV61010CSVRow */

/* VC20718_FN_BEGIN:scoutV61010LinkedMatch */
function scoutV61010LinkedMatch(m,ctx){const {scoutArr}=ctx;
return scoutArr(partidosEquipo).find(x=>Number(x.id)===Number(m?.linkedMatchId))||null}
/* VC20718_FN_END:scoutV61010LinkedMatch */

/* VC20718_FN_BEGIN:scoutV61010SetDuration */
function scoutV61010SetDuration(s,ctx){const {}=ctx;
const a=Date.parse(s?.startedAt||''),b=Date.parse(s?.endedAt||'');if(!Number.isFinite(a)||!Number.isFinite(b)||b<a)return '—';const min=Math.max(0,Math.round((b-a)/60000));return `${min} min`}
/* VC20718_FN_END:scoutV61010SetDuration */

/* VC20718_FN_BEGIN:scoutV61010PdfPlayerRows */
function scoutV61010PdfPlayerRows(m,team,data,ctx){const {scoutV61010Attack,scoutV61010Gp,scoutV61010OfficialName,scoutV61010PointMetrics,scoutV61010Reception,scoutV61010Skill,scoutV6109InitialPos}=ctx;
return data.players.map(st=>{const s=scoutV61010Skill(st,'S'),r=scoutV61010Reception(st),a=scoutV61010Attack(st),b=scoutV61010Skill(st,'B'),p=scoutV61010PointMetrics(m,team,st.key,data.rows),form=[1,2,3,4,5].map(n=>scoutV6109InitialPos(m,team,st,n));return `<tr><td class="nm">${scoutV61010OfficialName(st,false)}</td>${form.map(x=>`<td>${esc(x||'')}</td>`).join('')}<td>${p.won||'·'}</td><td>${p.fp||'·'}</td><td class="bold">${scoutV61010Gp(p.gp)}</td><td>${s.total||'·'}</td><td>${s.total?s.error||'·':'·'}</td><td>${s.total?s.perfect||'·':'·'}</td><td>${r.total||'·'}</td><td>${r.total?r.error||'·':'·'}</td><td>${r.total?r.posPct+'%':'·'}</td><td>${r.total?'('+r.excPct+'%)':'·'}</td><td>${a.total||'·'}</td><td>${a.total?a.error||'·':'·'}</td><td>${a.total?a.blocked||'·':'·'}</td><td>${a.total?a.perfect||'·':'·'}</td><td>${a.total?a.ptsPct+'%':'·'}</td><td>${b.total?b.perfect||'·':'·'}</td></tr>`}).join('')}
/* VC20718_FN_END:scoutV61010PdfPlayerRows */

/* VC20718_FN_BEGIN:scoutV61010PdfTotalRow */
function scoutV61010PdfTotalRow(m,team,data,ctx){const {scoutV61010Attack,scoutV61010Gp,scoutV61010PointMetrics,scoutV61010Reception,scoutV61010Skill}=ctx;
const st=data.teamStat,s=scoutV61010Skill(st,'S'),r=scoutV61010Reception(st),a=scoutV61010Attack(st),b=scoutV61010Skill(st,'B'),p=scoutV61010PointMetrics(m,team,'team',data.rows);return `<tr class="total"><td class="nm"><b>Totales jugadores</b></td><td colspan="5"></td><td>${p.won}</td><td>${p.fp}</td><td>${scoutV61010Gp(p.gp)}</td><td>${s.total}</td><td>${s.error}</td><td>${s.perfect}</td><td>${r.total}</td><td>${r.error}</td><td>${r.total?r.posPct+'%':'·'}</td><td>${r.total?'('+r.excPct+'%)':'·'}</td><td>${a.total}</td><td>${a.error}</td><td>${a.blocked}</td><td>${a.perfect}</td><td>${a.total?a.ptsPct+'%':'·'}</td><td>${b.perfect}</td></tr>`}
/* VC20718_FN_END:scoutV61010PdfTotalRow */

/* VC20718_FN_BEGIN:scoutV61010PdfSetRows */
function scoutV61010PdfSetRows(m,team,ctx){const {scoutArr,scoutV61010SetStat}=ctx;
return scoutArr(m.sets).map(s=>{const x=scoutV61010SetStat(m,team,s.number);return `<tr><td><b>Set ${s.number}</b></td><td>${x.bd.serve||'·'}</td><td>${x.bd.attack||'·'}</td><td>${x.bd.block||'·'}</td><td>${x.bd.oppErr||'·'}</td><td>${x.s.total||'·'}</td><td>${x.s.total?x.s.error||'·':'·'}</td><td>${x.s.total?x.s.perfect||'·':'·'}</td><td>${x.r.total||'·'}</td><td>${x.r.total?x.r.error||'·':'·'}</td><td>${x.r.total?x.r.posPct+'%':'·'}</td><td>${x.r.total?'('+x.r.excPct+'%)':'·'}</td><td>${x.a.total||'·'}</td><td>${x.a.total?x.a.error||'·':'·'}</td><td>${x.a.total?x.a.blocked||'·':'·'}</td><td>${x.a.total?x.a.perfect||'·':'·'}</td><td>${x.a.total?x.a.ptsPct+'%':'·'}</td><td>${x.b.total?x.b.perfect||'·':'·'}</td></tr>`}).join('')}
/* VC20718_FN_END:scoutV61010PdfSetRows */

/* VC20718_FN_BEGIN:scoutV61010PdfTeam */
function scoutV61010PdfTeam(name,m,team,data,ctx){const {scoutV61010PdfPlayerRows,scoutV61010PdfSetRows,scoutV61010PdfTotalRow}=ctx;
return `<section class="team"><h2>${esc(name)}</h2><table class="main"><thead><tr class="grp"><th rowspan="2" class="nm"></th><th colspan="5">Set</th><th colspan="3">Puntos</th><th colspan="3">Saque</th><th colspan="4">Recepción</th><th colspan="5">Ataque</th><th>BLQ</th></tr><tr><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>Tot</th><th>FP</th><th>G-P</th><th>Tot</th><th>Err</th><th>Pts</th><th>Tot</th><th>Err</th><th>Pos%</th><th>(Exc%)</th><th>Tot</th><th>Err</th><th>Blq</th><th>Pts</th><th>Pts%</th><th>Pts</th></tr></thead><tbody>${scoutV61010PdfPlayerRows(m,team,data)}${scoutV61010PdfTotalRow(m,team,data)}</tbody></table><table class="sets"><thead><tr><th></th><th colspan="4">Pts gan.</th><th colspan="3">Saque</th><th colspan="4">Recepción</th><th colspan="5">Ataque</th><th>BLQ</th></tr><tr><th></th><th>Saq</th><th>Att</th><th>BLQ</th><th>Er.Ad.</th><th>Tot</th><th>Err</th><th>Pts</th><th>Tot</th><th>Err</th><th>Pos%</th><th>(Exc%)</th><th>Tot</th><th>Err</th><th>Blq</th><th>Pts</th><th>Pts%</th><th>Pts</th></tr></thead><tbody>${scoutV61010PdfSetRows(m,team)}</tbody></table></section>`}
/* VC20718_FN_END:scoutV61010PdfTeam */

/* VC20718_FN_BEGIN:scoutV61010PdfPerfSide */
function scoutV61010PdfPerfSide(m,team,ctx){const {scoutV61010Gp,scoutV61010Performance}=ctx;
const p=scoutV61010Performance(m,team,false),name=team==='ours'?EQUIPOS[equipoActivo].nombre:(m.opponent||'Rival');return `<div class="pside"><b>${esc(name)}</b><div class="pk"><span>Recepción</span><strong>${p.receptionTotal}</strong><span>Puntos SO</span><strong>${p.sideOut}</strong><span>Cada</span><strong>${p.recPerPoint?p.recPerPoint.toFixed(2):'—'}</strong><span>Saque</span><strong>${p.serveTotal}</strong><span>Puntos FP</span><strong>${p.breakPoint}</strong><span>Cada</span><strong>${p.servePerPoint?p.servePerPoint.toFixed(2):'—'}</strong></div><div class="rds">${p.rot.map(r=>`<span>R${r.no}<b>${r.total?scoutV61010Gp(r.gp):'·'}</b></span>`).join('')}</div></div>`}
/* VC20718_FN_END:scoutV61010PdfPerfSide */

/* VC20718_FN_BEGIN:scoutV61010PdfPerfCenter */
function scoutV61010PdfPerfCenter(m,ctx){const {scoutV61010Performance}=ctx;
const a=scoutV61010Performance(m,'ours',false),b=scoutV61010Performance(m,'opponent',false),row=(title,x,y)=>`<tr><td>${esc(title)}</td><td>${x.err}</td><td>${x.blq}</td><td>${x.pct==null?'·':x.pct+'%'}</td><td>${x.total}</td><td>${y.total}</td><td>${y.pct==null?'·':y.pct+'%'}</td><td>${y.blq}</td><td>${y.err}</td></tr>`;return `<div class="pcenter"><b>CAMBIO DE SAQUE / ATAQUE POR FASE</b><table><thead><tr><th>Situación</th><th>Err</th><th>Blq</th><th>Pts%</th><th>Tot</th><th>Tot</th><th>Pts%</th><th>Blq</th><th>Err</th></tr></thead><tbody>${row('1er ataque tras recepción positiva (+/#)',a.positive,b.positive)}${row('1er ataque tras recepción negativa (!/-)',a.negative,b.negative)}${row('Contraataque',a.counter,b.counter)}</tbody></table></div>`}
/* VC20718_FN_END:scoutV61010PdfPerfCenter */

/* VC20718_FN_BEGIN:scoutV61010PhaseAll */
function scoutV61010PhaseAll(m,team,key,phase,ctx){const {scoutPlayerKey,scoutSequenceRows}=ctx;
const seq=scoutSequenceRows(m,team).filter(x=>x.phase===phase),rows=key==='team'?seq:seq.filter(x=>{const skill=phase==='K1'?'R':'S',a=x.actions.find(z=>z.skill===skill);return a&&scoutPlayerKey(a)===key}),won=rows.filter(x=>x.win).length,lost=rows.length-won;return {total:rows.length,won,lost,gp:won-lost}}
/* VC20718_FN_END:scoutV61010PhaseAll */

/* VC20718_FN_BEGIN:scoutV61010PdfExtraRow */
function scoutV61010PdfExtraRow(m,team,st,ctx){const {scoutV61010Attack,scoutV61010Gp,scoutV61010OfficialName,scoutV61010PhaseAll,scoutV61010Skill}=ctx;
const s=scoutV61010Skill(st,'S'),a=scoutV61010Attack(st),d=scoutV61010Skill(st,'D'),e=scoutV61010Skill(st,'E'),k1=scoutV61010PhaseAll(m,team,st.key,'K1'),k2=scoutV61010PhaseAll(m,team,st.key,'K2');return `<tr><td>${scoutV61010OfficialName(st,false)}</td><td>${st.total||'·'}</td><td>${s.total?scoutV61010Gp(s.perfect-s.error):'·'}</td><td>${a.total?scoutV61010Gp(a.gp):'·'}</td><td>${d.total||'·'}</td><td>${d.total?d.positive:'·'}</td><td>${d.total?d.failed:'·'}</td><td>${d.total?scoutV61010Gp(d.positive-d.failed):'·'}</td><td>${e.total||'·'}</td><td>${e.total?e.positive:'·'}</td><td>${e.total?e.failed:'·'}</td><td>${e.total?scoutV61010Gp(e.positive-e.failed):'·'}</td><td>${k1.total?`${k1.won}/${k1.lost}`:'·'}</td><td>${k1.total?scoutV61010Gp(k1.gp):'·'}</td><td>${k2.total?`${k2.won}/${k2.lost}`:'·'}</td><td>${k2.total?scoutV61010Gp(k2.gp):'·'}</td></tr>`}
/* VC20718_FN_END:scoutV61010PdfExtraRow */

/* VC20718_FN_BEGIN:scoutV61010PdfExtras */
function scoutV61010PdfExtras(m,team,data,ctx){const {scoutV61010PdfExtraRow}=ctx;
return `<h2>${esc(team==='ours'?EQUIPOS[equipoActivo].nombre:m.opponent)} · métricas ampliadas</h2><table class="extra"><thead><tr><th>Jugador</th><th>ACC</th><th>SAQ G-P</th><th>ATQ G-P</th><th>DEF T</th><th>DEF +</th><th>DEF -</th><th>DEF G-P</th><th>COL T</th><th>COL +</th><th>COL -</th><th>COL G-P</th><th>K1 G/P</th><th>K1 G-P</th><th>K2 G/P</th><th>K2 G-P</th></tr></thead><tbody>${data.players.map(st=>scoutV61010PdfExtraRow(m,team,st)).join('')}</tbody></table>`}
/* VC20718_FN_END:scoutV61010PdfExtras */
window.VC_SCOUT_PRESENTATION_20718=Object.freeze({VERSION:"20.7.18",presentationOnly:true,functions:Object.freeze({scoutV630Filters,scoutV630PhaseForAction,scoutV630RotationForAction,scoutV630FilteredActions,scoutV630FilteredSequences,scoutV630EmptyStat,scoutV630Aggregate,scoutV630Stats,scoutV630PlayerSequenceRate,scoutV630MetricLabel,scoutV630MetricActions,scoutV630Link,scoutV630Name,scoutV630Row,scoutV630PopulateSetFilter,scoutV630RenderSummary,scoutV630ActionMetricRows,scoutV630SequenceMetricRows,scoutV630CSVRow,scoutV61010Pct,scoutV61010Gp,scoutV61010Skill,scoutV61010TerminalLoss,scoutV61010PointImpact,scoutV61010PointMetrics,scoutV61010Reception,scoutV61010Attack,scoutV61010FullStats,scoutV61010OfficialName,scoutV61010Formation,scoutV61010Link,scoutV61010OfficialRow,scoutV61010ExtraRow,scoutV61010Rallies,scoutV61010Breakdown,scoutV61010AttackMetrics,scoutV61010Performance,scoutV61010SetStat,scoutV61010SetSummaryHTML,scoutV61010AttackRow,scoutV61010PerformanceHTML,scoutV61010ExtrasHTML,scoutV61010EnsureScope,scoutV61010TeamBlock,scoutV61010CSVRow,scoutV61010LinkedMatch,scoutV61010SetDuration,scoutV61010PdfPlayerRows,scoutV61010PdfTotalRow,scoutV61010PdfSetRows,scoutV61010PdfTeam,scoutV61010PdfPerfSide,scoutV61010PdfPerfCenter,scoutV61010PhaseAll,scoutV61010PdfExtraRow,scoutV61010PdfExtras})});
})();
/* VC20718_SCOUT_PRESENTATION_END */

/* VC20712_ANALYSIS_VIEW_LAYOUT_BEGIN: unchanged V6.4–V6.7 HTML render bodies */
;(()=>{
"use strict";
/* VC20712_FN_BEGIN:scoutV640SetterView */
function scoutV640SetterView(m,f,ctx){const {$,esc,scoutV640Bar,scoutV640DecodedPlayer,scoutV640DistributionEvents,scoutV640Eff,scoutV640Enc,scoutV640FilterDistribution,scoutV640FilterSummary,scoutV640Group,scoutV640Key,scoutV640LabelTarget,scoutV640Pct}=ctx;
const rows=scoutV640FilterDistribution(m,f),player=$('scout-v640-player')?.selectedOptions?.[0]?.textContent||'Colocador',targets=scoutV640Group(rows,x=>scoutV640LabelTarget(x.target)),recipients=scoutV640Group(rows,x=>x.recipientLabel),withAttack=rows.filter(x=>x.attack),kills=withAttack.filter(x=>x.attack.evaluation==='#').length,eff=scoutV640Eff(withAttack.map(x=>x.attack)),topT=targets[0],topR=recipients[0];scoutV640FilterSummary(f,rows.length,player);const kpis=`<div class="scout-v640-kpis"><div class="scout-v640-kpi"><span>Distribuciones</span><b>${rows.length}</b><small>${f.reception?'tras recepción '+esc(f.reception):'contexto filtrado'}</small></div><div class="scout-v640-kpi"><span>Destino principal</span><b>${topT?esc(topT[0]):'—'}</b><small>${topT?scoutV640Pct(topT[1].length,rows.length)+'%':'sin muestra'}</small></div><div class="scout-v640-kpi"><span>Jugador preferido</span><b>${topR?esc(topR[0].replace(/^#?\d+\s*[·-]?\s*/,'')):'—'}</b><small>${topR?scoutV640Pct(topR[1].length,rows.length)+'%':'sin muestra'}</small></div><div class="scout-v640-kpi"><span>Kill posterior</span><b>${withAttack.length?scoutV640Pct(kills,withAttack.length)+'%':'—'}</b><small>EFF ${withAttack.length?eff+'%':'—'}</small></div></div>`;if(!rows.length)return kpis+'<div class="scout-v640-empty">No hay distribuciones que cumplan estos filtros. Registra colocación y ataque dentro del mismo rally para construir tendencias.</div>';
const bars=targets.map(([k,v])=>scoutV640Bar(k,v.length,rows.length,'',`scoutV640OpenDrill('setterTarget','${scoutV640Enc(k)}')`)).join('');const recTable=recipients.map(([name,v])=>{const at=v.map(x=>x.attack).filter(Boolean),kill=at.filter(a=>a.evaluation==='#').length;return `<tr class="clickable" onclick="scoutV640OpenDrill('setterRecipient','${scoutV640Enc(name)}')"><td><strong>${esc(name)}</strong></td><td>${v.length}</td><td>${scoutV640Pct(v.length,rows.length)}%</td><td>${at.length?scoutV640Pct(kill,at.length)+'%':'—'}</td><td>${at.length?scoutV640Eff(at)+'%':'—'}</td></tr>`}).join('');const matrixTargets=targets.slice(0,5).map(x=>x[0]),allByRotation=scoutV640DistributionEvents(m,f.team).filter(x=>scoutV640Key(x.setter)===scoutV640DecodedPlayer()&&(!f.reception||x.receptionEval===f.reception)&&(!f.phase||x.phase===f.phase)&&(!f.set||x.set===f.set));const matrix=`<div class="scout-v640-matrix"><div class="head">Destino</div>${[1,2,3,4,5,6].map(r=>`<div class="head">R${r}</div>`).join('')}${matrixTargets.map(t=>{const rr=allByRotation.filter(x=>scoutV640LabelTarget(x.target)===t);return `<div class="row-label">${esc(t)}</div>${[1,2,3,4,5,6].map(r=>{const rot=allByRotation.filter(x=>x.rotation===r),n=rr.filter(x=>x.rotation===r).length,p=scoutV640Pct(n,rot.length);return `<div class="${p>=40&&n?'hot':''}">${rot.length?p+'%':'—'}</div>`}).join('')}`}).join('')}</div>`;const insight=topT?`<div class="scout-v640-insight"><b>Lectura:</b> ${esc(player)} utiliza ${esc(topT[0])} en el ${scoutV640Pct(topT[1].length,rows.length)}% de las distribuciones de este contexto${topR?`, y ${esc(topR[0])} es el destinatario más frecuente (${scoutV640Pct(topR[1].length,rows.length)}%)`:''}. ${rows.length<10?'Interpreta el patrón con cautela por el tamaño de la muestra.':''}</div>`:'';return kpis+`<div class="scout-v640-grid"><div class="scout-v640-card"><div class="scout-v640-card-head"><div><h4>¿Dónde coloca?</h4><small>Distribución por combinación / destino</small></div></div><div class="scout-v640-bars">${bars}</div></div><div class="scout-v640-card"><div class="scout-v640-card-head"><div><h4>¿A quién coloca?</h4><small>Frecuencia y eficacia posterior</small></div></div><div class="scout-v640-table-wrap"><table class="scout-v640-table"><thead><tr><th>Atacante</th><th>Balones</th><th>%</th><th>Kill%</th><th>EFF%</th></tr></thead><tbody>${recTable}</tbody></table></div></div><div class="scout-v640-card wide"><div class="scout-v640-card-head"><div><h4>Patrón por rotación</h4><small>Porcentaje de uso del destino dentro de cada R1–R6</small></div></div>${matrix}${insight}</div></div>`}
/* VC20712_FN_END:scoutV640SetterView */

/* VC20712_FN_BEGIN:scoutV640AttackerView */
function scoutV640AttackerView(m,f,ctx){const {$,esc,scoutV640Bar,scoutV640Eff,scoutV640Enc,scoutV640FilterAttacks,scoutV640FilterSummary,scoutV640Group,scoutV640LabelTarget,scoutV640Pct}=ctx;
const rows=scoutV640FilterAttacks(m,f),player=$('scout-v640-player')?.selectedOptions?.[0]?.textContent||'Atacante',acts=rows.map(x=>x.action),kills=acts.filter(a=>a.evaluation==='#').length,errors=acts.filter(a=>a.evaluation==='=').length,blocked=acts.filter(a=>a.evaluation==='/').length,directions=scoutV640Group(rows,x=>{const a=x.action;return a.startZone&&a.endZone?`Z${a.startZone} → Z${a.endZone}`:(a.endZone?`→ Z${a.endZone}`:'Sin dirección')}),combos=scoutV640Group(rows,x=>scoutV640LabelTarget(x.target||x.action.attackCombo)),blockers=scoutV640Group(rows,x=>x.action.blockers!==''&&x.action.blockers!=null?String(x.action.blockers)+' bloqueadores':'Sin dato');scoutV640FilterSummary(f,rows.length,player);const top=directions[0];const kpis=`<div class="scout-v640-kpis"><div class="scout-v640-kpi"><span>Ataques</span><b>${rows.length}</b><small>${kills} punto · ${errors} error</small></div><div class="scout-v640-kpi"><span>Kill</span><b>${rows.length?scoutV640Pct(kills,rows.length)+'%':'—'}</b><small>${kills}/${rows.length}</small></div><div class="scout-v640-kpi"><span>Eficiencia</span><b>${rows.length?scoutV640Eff(acts)+'%':'—'}</b><small>${blocked} bloqueados</small></div><div class="scout-v640-kpi"><span>Dirección principal</span><b>${top?esc(top[0]):'—'}</b><small>${top?scoutV640Pct(top[1].length,rows.length)+'%':'sin muestra'}</small></div></div>`;if(!rows.length)return kpis+'<div class="scout-v640-empty">No hay ataques que cumplan estos filtros. Para estudiar direcciones registra zona de origen y destino en los ataques.</div>';const dirRows=directions.map(([name,v])=>{const aa=v.map(x=>x.action),k=aa.filter(a=>a.evaluation==='#').length;return `<tr class="clickable" onclick="scoutV640OpenDrill('attackDirection','${scoutV640Enc(name)}')"><td><strong>${esc(name)}</strong></td><td>${v.length}</td><td>${scoutV640Pct(v.length,rows.length)}%</td><td>${scoutV640Pct(k,v.length)}%</td><td>${scoutV640Eff(aa)}%</td></tr>`}).join('');const comboBars=combos.map(([k,v])=>scoutV640Bar(k,v.length,rows.length,'',`scoutV640OpenDrill('attackCombo','${scoutV640Enc(k)}')`)).join('');const blockerRows=blockers.map(([name,v])=>{const aa=v.map(x=>x.action),k=aa.filter(a=>a.evaluation==='#').length;return `<tr class="clickable" onclick="scoutV640OpenDrill('attackBlockers','${scoutV640Enc(name)}')"><td><strong>${esc(name)}</strong></td><td>${v.length}</td><td>${scoutV640Pct(k,v.length)}%</td><td>${scoutV640Eff(aa)}%</td></tr>`}).join('');const insight=top?`<div class="scout-v640-insight"><b>Lectura:</b> ${esc(player)} dirige el ${scoutV640Pct(top[1].length,rows.length)}% de sus ataques filtrados hacia ${esc(top[0])}. ${rows.length<10?'La muestra todavía es pequeña y no debería considerarse un patrón consolidado.':''}</div>`:'';return kpis+`<div class="scout-v640-grid"><div class="scout-v640-card"><div class="scout-v640-card-head"><div><h4>Direcciones de ataque</h4><small>Frecuencia, kill y eficiencia</small></div></div><div class="scout-v640-table-wrap"><table class="scout-v640-table"><thead><tr><th>Dirección</th><th>ATT</th><th>Uso%</th><th>Kill%</th><th>EFF%</th></tr></thead><tbody>${dirRows}</tbody></table></div>${insight}</div><div class="scout-v640-card"><div class="scout-v640-card-head"><div><h4>Tipo / combinación recibida</h4><small>Qué balón termina atacando</small></div></div><div class="scout-v640-bars">${comboBars}</div></div><div class="scout-v640-card wide"><div class="scout-v640-card-head"><div><h4>Respuesta según bloqueo</h4><small>Rendimiento según número de bloqueadores registrados</small></div></div><div class="scout-v640-table-wrap"><table class="scout-v640-table"><thead><tr><th>Bloqueo</th><th>ATT</th><th>Kill%</th><th>EFF%</th></tr></thead><tbody>${blockerRows}</tbody></table></div></div></div>`}
/* VC20712_FN_END:scoutV640AttackerView */

/* VC20712_FN_BEGIN:scoutV650MatchTable */
function scoutV650MatchTable(matches,ctx){const {esc,scoutActionRows,scoutArr,scoutV650Result}=ctx;
return `<div class="scout-v650-table-wrap"><table class="scout-v650-table"><thead><tr><th>Fecha</th><th>Competición</th><th>Resultado</th><th class="num">Rallies</th><th class="num">Acciones rival</th><th></th></tr></thead><tbody>${matches.map(m=>{const res=scoutV650Result(m),r=scoutArr(m.sets).reduce((n,s)=>n+scoutArr(s.rallies).length,0),a=scoutActionRows(m,true).filter(x=>x.team==='opponent').length;return `<tr><td><strong>${esc(m.date)}</strong></td><td>${esc(m.competition||'—')}</td><td><span class="scout-v650-match-chip ${res.cls}">${res.label}</span></td><td class="num">${r}</td><td class="num">${a}</td><td class="num"><button class="ghost" onclick="scoutV650OpenMatch(${m.id})">Ver partido</button></td></tr>`}).join('')}</tbody></table></div>`}
/* VC20712_FN_END:scoutV650MatchTable */

/* VC20712_FN_BEGIN:scoutV650SetterHTML */
function scoutV650SetterHTML(matches,ctx){const {$,esc,scoutV640Eff,scoutV640LabelTarget,scoutV640Pct,scoutV650Bar,scoutV650FilterSetter,scoutV650Group}=ctx;
const rows=scoutV650FilterSetter(matches),targets=scoutV650Group(rows,x=>scoutV640LabelTarget(x.target)),recipients=scoutV650Group(rows,x=>x.recipientLabel),att=rows.filter(x=>x.attack),kills=att.filter(x=>x.attack.evaluation==='#').length,eff=scoutV640Eff(att.map(x=>x.attack)),top=targets[0],player=$('scout-v650-player')?.selectedOptions?.[0]?.textContent||'Colocador';const perMatch=matches.map(m=>{const r=rows.filter(x=>Number(x.match.id)===Number(m.id)),tg=scoutV650Group(r,x=>scoutV640LabelTarget(x.target))[0],at=r.filter(x=>x.attack),k=at.filter(x=>x.attack.evaluation==='#').length;return {m,r,tg,kill:at.length?scoutV640Pct(k,at.length):null}}).filter(x=>x.r.length);const stable=top?perMatch.filter(x=>x.tg?.[0]===top[0]).length:0;const recRows=recipients.slice(0,10).map(([name,v])=>{const aa=v.map(x=>x.attack).filter(Boolean),k=aa.filter(a=>a.evaluation==='#').length;return `<tr class="clickable" onclick="scoutV650OpenDrill('setterRecipient','${encodeURIComponent(name)}')"><td><strong>${esc(name)}</strong></td><td class="num">${v.length}</td><td class="num">${scoutV640Pct(v.length,rows.length)}%</td><td class="num">${aa.length?scoutV640Pct(k,aa.length)+'%':'—'}</td><td class="num">${aa.length?scoutV640Eff(aa)+'%':'—'}</td></tr>`}).join('');return `<div class="scout-v650-card"><div class="scout-v650-card-head"><div><h4>Distribución histórica de ${esc(player)}</h4><small>Qué elige el colocador en el contexto seleccionado</small></div><span class="scout-v650-sample ${rows.length<10?'warn':''}">${rows.length} distribuciones</span></div>${rows.length?`<div class="scout-v650-bars">${targets.slice(0,8).map(([k,v])=>scoutV650Bar(k,v.length,rows.length,'setterTarget')).join('')}</div><div class="scout-v650-insight"><b>Patrón principal:</b> ${top?esc(top[0])+' · '+scoutV640Pct(top[1].length,rows.length)+'%':'—'}. ${perMatch.length?`Se repite como primera opción en ${stable}/${perMatch.length} partidos con muestra.`:''}${rows.length<10?' Muestra reducida: úsalo como indicio, no como patrón consolidado.':''}</div>`:'<div class="scout-v650-empty">No hay distribuciones que cumplan los filtros.</div>'}</div><div class="scout-v650-card"><div class="scout-v650-card-head"><div><h4>Atacantes elegidos</h4><small>Uso y rendimiento posterior</small></div><span class="scout-v650-sample">Kill ${att.length?scoutV640Pct(kills,att.length)+'%':'—'} · EFF ${att.length?eff+'%':'—'}</span></div>${recRows?`<div class="scout-v650-table-wrap"><table class="scout-v650-table"><thead><tr><th>Atacante</th><th class="num">Balones</th><th class="num">Uso</th><th class="num">Kill</th><th class="num">EFF</th></tr></thead><tbody>${recRows}</tbody></table></div>`:'<div class="scout-v650-empty">Sin ataques asociados.</div>'}</div><div class="scout-v650-card wide"><div class="scout-v650-card-head"><div><h4>Estabilidad partido a partido</h4><small>Comprueba si la preferencia se mantiene en encuentros diferentes</small></div></div>${perMatch.length?`<div class="scout-v650-table-wrap"><table class="scout-v650-table"><thead><tr><th>Partido</th><th>Primera opción</th><th class="num">Uso</th><th class="num">Distribuciones</th><th class="num">Kill posterior</th></tr></thead><tbody>${perMatch.map(x=>`<tr><td><strong>${esc(x.m.date)}</strong></td><td>${esc(x.tg?.[0]||'—')}</td><td class="num">${x.tg?scoutV640Pct(x.tg[1].length,x.r.length)+'%':'—'}</td><td class="num">${x.r.length}</td><td class="num">${x.kill==null?'—':x.kill+'%'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="scout-v650-empty">Necesitas datos del colocador en más de un encuentro para estudiar estabilidad.</div>'}</div>`}
/* VC20712_FN_END:scoutV650SetterHTML */

/* VC20712_FN_BEGIN:scoutV650AttackerHTML */
function scoutV650AttackerHTML(matches,ctx){const {$,esc,scoutV640Eff,scoutV640LabelTarget,scoutV640Pct,scoutV650Bar,scoutV650FilterAttacker,scoutV650Group}=ctx;
const rows=scoutV650FilterAttacker(matches),dirs=scoutV650Group(rows,x=>{const a=x.action;return a.startZone&&a.endZone?`Z${a.startZone} → Z${a.endZone}`:(a.endZone?`→ Z${a.endZone}`:'Sin dirección')}),combos=scoutV650Group(rows,x=>scoutV640LabelTarget(x.target||x.action.attackCombo)),acts=rows.map(x=>x.action),kills=acts.filter(a=>a.evaluation==='#').length,eff=scoutV640Eff(acts),top=dirs[0],player=$('scout-v650-player')?.selectedOptions?.[0]?.textContent||'Atacante';const perMatch=matches.map(m=>{const r=rows.filter(x=>Number(x.match.id)===Number(m.id)),dg=scoutV650Group(r,x=>{const a=x.action;return a.startZone&&a.endZone?`Z${a.startZone} → Z${a.endZone}`:(a.endZone?`→ Z${a.endZone}`:'Sin dirección')} )[0],aa=r.map(x=>x.action),k=aa.filter(a=>a.evaluation==='#').length;return {m,r,dg,kill:r.length?scoutV640Pct(k,r.length):null,eff:r.length?scoutV640Eff(aa):null}}).filter(x=>x.r.length);const stable=top?perMatch.filter(x=>x.dg?.[0]===top[0]).length:0;const comboRows=combos.slice(0,10).map(([name,v])=>{const aa=v.map(x=>x.action),k=aa.filter(a=>a.evaluation==='#').length;return `<tr class="clickable" onclick="scoutV650OpenDrill('attackCombo','${encodeURIComponent(name)}')"><td><strong>${esc(name)}</strong></td><td class="num">${v.length}</td><td class="num">${scoutV640Pct(v.length,rows.length)}%</td><td class="num">${scoutV640Pct(k,v.length)}%</td><td class="num">${scoutV640Eff(aa)}%</td></tr>`}).join('');return `<div class="scout-v650-card"><div class="scout-v650-card-head"><div><h4>Direcciones históricas de ${esc(player)}</h4><small>Frecuencia de ataque y rendimiento por dirección</small></div><span class="scout-v650-sample ${rows.length<10?'warn':''}">${rows.length} ataques</span></div>${rows.length?`<div class="scout-v650-bars">${dirs.slice(0,8).map(([k,v])=>scoutV650Bar(k,v.length,rows.length,'attackDirection')).join('')}</div><div class="scout-v650-insight"><b>Patrón principal:</b> ${top?esc(top[0])+' · '+scoutV640Pct(top[1].length,rows.length)+'%':'—'}. ${perMatch.length?`Es la dirección principal en ${stable}/${perMatch.length} partidos con muestra.`:''}${rows.length<10?' Muestra reducida: no la consideres todavía una tendencia estable.':''}</div>`:'<div class="scout-v650-empty">No hay ataques que cumplan los filtros.</div>'}</div><div class="scout-v650-card"><div class="scout-v650-card-head"><div><h4>Balón recibido</h4><small>Combinación, uso y eficacia del atacante</small></div><span class="scout-v650-sample">Kill ${rows.length?scoutV640Pct(kills,rows.length)+'%':'—'} · EFF ${rows.length?eff+'%':'—'}</span></div>${comboRows?`<div class="scout-v650-table-wrap"><table class="scout-v650-table"><thead><tr><th>Balón</th><th class="num">ATT</th><th class="num">Uso</th><th class="num">Kill</th><th class="num">EFF</th></tr></thead><tbody>${comboRows}</tbody></table></div>`:'<div class="scout-v650-empty">Sin combinación codificada.</div>'}</div><div class="scout-v650-card wide"><div class="scout-v650-card-head"><div><h4>Estabilidad partido a partido</h4><small>Dirección principal y rendimiento en cada encuentro</small></div></div>${perMatch.length?`<div class="scout-v650-table-wrap"><table class="scout-v650-table"><thead><tr><th>Partido</th><th>Dirección principal</th><th class="num">Uso</th><th class="num">Ataques</th><th class="num">Kill</th><th class="num">EFF</th></tr></thead><tbody>${perMatch.map(x=>`<tr><td><strong>${esc(x.m.date)}</strong></td><td>${esc(x.dg?.[0]||'—')}</td><td class="num">${x.dg?scoutV640Pct(x.dg[1].length,x.r.length)+'%':'—'}</td><td class="num">${x.r.length}</td><td class="num">${x.kill==null?'—':x.kill+'%'}</td><td class="num">${x.eff==null?'—':x.eff+'%'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="scout-v650-empty">Necesitas ataques en más de un encuentro para estudiar estabilidad.</div>'}</div>`}
/* VC20712_FN_END:scoutV650AttackerHTML */

/* VC20712_FN_BEGIN:scoutV650RotationHTML */
function scoutV650RotationHTML(matches,ctx){const {esc,scoutV640Pct,scoutV650RotationData}=ctx;
const data=scoutV650RotationData(matches);return `<div class="scout-v650-rotation-grid">${data.map(r=>`<div class="scout-v650-rotation"><strong>R${r.no}</strong><p><span>Side-out rival</span><b>${r.k1Total?scoutV640Pct(r.k1Won,r.k1Total)+'%':'—'}</b></p><p><span>Break rival</span><b>${r.k2Total?scoutV640Pct(r.k2Won,r.k2Total)+'%':'—'}</b></p><p><span>Destino frecuente</span><b>${r.target?esc(r.target)+' '+r.targetPct+'%':'—'}</b></p><p><span>Muestra</span><b>${r.k1Total+r.k2Total}</b></p></div>`).join('')}</div>`}
/* VC20712_FN_END:scoutV650RotationHTML */

/* VC20712_FN_BEGIN:scoutV670MatrixHTML */
function scoutV670MatrixHTML(matrix,ctx){const {scoutV670CellClass,scoutV670FormatMetric,scoutV670MetricSample}=ctx;
let html='<div class="scout-v670-matrix"><div class="scout-v670-corner">NUESTRA ↓<br>RIVAL →</div>';for(let r=1;r<=6;r++)html+=`<div class="scout-v670-col-head">RIVAL R${r}</div>`;for(let o=1;o<=6;o++){html+=`<div class="scout-v670-row-head">NUESTRA R${o}</div>`;for(let r=1;r<=6;r++){const p=matrix.find(x=>x.own===o&&x.opp===r),cls=scoutV670CellClass(p),sample=scoutV670MetricSample(p),metric=scoutV670FormatMetric(p),tag=cls==='good'?'FAVORABLE':cls==='bad'?'CRÍTICO':cls==='low'?'MUESTRA BAJA':cls==='empty'?'SIN DATOS':'EQUILIBRADO';html+=`<button class="scout-v670-cell ${cls}" ${p.total?`onclick="scoutV670SelectPair(${o},${r},true)"`:'disabled'}><div class="scout-v670-main"><b>${metric}</b><span>n=${sample}</span></div><div class="scout-v670-mini"><span>SO <strong>${p.sideTotal?p.sidePct+'%':'—'}</strong></span><span>BP <strong>${p.breakTotal?p.breakPct+'%':'—'}</strong></span><span>ATT <strong>${p.ourAttacks?p.ourEff+'% EFF':'—'}</strong></span><span>Pts <strong>${p.won}–${p.lost}</strong></span></div><div class="scout-v670-cell-tag">${tag}</div></button>`}}return html+'</div>'}
/* VC20712_FN_END:scoutV670MatrixHTML */

/* VC20712_FN_BEGIN:scoutV670InsightsHTML */
function scoutV670InsightsHTML(matrix,ctx){const {esc,scoutV670BestWorst,scoutV670FormatMetric,scoutV670OwnSummary,scoutV670PairLabel}=ctx;
const {best,worst}=scoutV670BestWorst(matrix),own=scoutV670OwnSummary(matrix),bestOwn=own.filter(x=>x.total>=5).sort((a,b)=>b.pointPct-a.pointPct)[0],worstOwn=own.filter(x=>x.total>=5).sort((a,b)=>a.pointPct-b.pointPct)[0],items=[];if(best)items.push({cls:'good',title:`Mejor cruce · ${scoutV670PairLabel(best)}`,copy:`${scoutV670FormatMetric(best)} en la métrica seleccionada · ${best.total} rallies · SO ${best.sideTotal?best.sidePct+'%':'—'} · BP ${best.breakTotal?best.breakPct+'%':'—'}.`});if(worst)items.push({cls:'bad',title:`Cruce crítico · ${scoutV670PairLabel(worst)}`,copy:`${scoutV670FormatMetric(worst)} · ${worst.total} rallies. Revisar esta coincidencia antes de interpretar el dato como patrón estable.`});if(bestOwn)items.push({cls:'good',title:`Rotación más sólida · R${bestOwn.no}`,copy:`${bestOwn.pointPct}% de puntos ganados en ${bestOwn.total} rallies observados.`});if(worstOwn)items.push({cls:'bad',title:`Rotación a vigilar · R${worstOwn.no}`,copy:`${worstOwn.pointPct}% de puntos ganados en ${worstOwn.total} rallies observados.`});return items.length?items.map(x=>`<div class="scout-v670-insight ${x.cls}"><strong>${esc(x.title)}</strong><span>${esc(x.copy)}</span></div>`).join(''):'<div class="scout-v670-empty">Todavía no hay cruces con la muestra mínima seleccionada.</div>'}
/* VC20712_FN_END:scoutV670InsightsHTML */

/* VC20712_FN_BEGIN:scoutV670SelectedHTML */
function scoutV670SelectedHTML(pair,ctx){const {esc,scoutV670CellClass,scoutV670ConfidenceCell,scoutV670PairLabel,scoutV670TopAttackPattern}=ctx;
if(!pair||!pair.total)return'<div class="scout-v670-empty">Pulsa una celda de la matriz para estudiar ese enfrentamiento.</div>';const ours=scoutV670TopAttackPattern(pair,'ours'),opp=scoutV670TopAttackPattern(pair,'opponent'),cls=scoutV670CellClass(pair);return `<div class="scout-v670-selected-head"><div><span class="pro-kicker">CRUCE SELECCIONADO</span><h3>${scoutV670PairLabel(pair)}</h3></div><span class="scout-v670-selected-badge">${esc(scoutV670ConfidenceCell(pair))}</span></div><div class="scout-v670-selected-kpis"><div class="scout-v670-selected-kpi"><span>Puntos</span><b>${pair.pointPct}%</b></div><div class="scout-v670-selected-kpi"><span>Side-out</span><b>${pair.sideTotal?pair.sidePct+'%':'—'}</b></div><div class="scout-v670-selected-kpi"><span>Break</span><b>${pair.breakTotal?pair.breakPct+'%':'—'}</b></div><div class="scout-v670-selected-kpi"><span>Nuestro ataque</span><b>${pair.ourAttacks?pair.ourEff+'% EFF':'—'}</b></div><div class="scout-v670-selected-kpi"><span>Ataque rival</span><b>${pair.oppAttacks?pair.oppEff+'% EFF':'—'}</b></div><div class="scout-v670-selected-kpi"><span>Muestra</span><b>${pair.total}</b></div></div>${ours?`<div class="scout-v670-pattern"><b>Nuestro patrón:</b> ${esc(ours.label)} · ${ours.pct}% de uso · ${ours.killPct}% kill · ${ours.eff}% EFF.</div>`:''}${opp?`<div class="scout-v670-pattern"><b>Patrón rival:</b> ${esc(opp.label)} · ${opp.pct}% de uso · ${opp.killPct}% kill · ${opp.eff}% EFF.</div>`:''}<div class="scout-v670-selected-actions"><button class="ghost" onclick="scoutV670OpenDrill(${pair.own},${pair.opp})">Ver rallies</button><button class="ghost" onclick="scoutV670PushToPlan(${pair.own},${pair.opp})">Añadir al plan</button></div>`}
/* VC20712_FN_END:scoutV670SelectedHTML */

/* VC20712_FN_BEGIN:scoutV670OwnSummaryHTML */
function scoutV670OwnSummaryHTML(matrix,ctx){const {scoutV670OwnSummary}=ctx;
const rows=scoutV670OwnSummary(matrix);return `<div class="scout-v670-table-wrap"><table class="scout-v670-table"><thead><tr><th>Rotación</th><th class="num">Rallies</th><th class="num">Puntos</th><th class="num">Side-out</th><th class="num">Break</th><th>Mejor cruce</th><th>Más difícil</th></tr></thead><tbody>${rows.map(x=>`<tr><td><strong>R${x.no}</strong></td><td class="num">${x.total}</td><td class="num">${x.total?x.pointPct+'%':'—'}</td><td class="num">${x.sideTotal?x.sidePct+'%':'—'}</td><td class="num">${x.breakTotal?x.breakPct+'%':'—'}</td><td>${x.best?`Rival R${x.best.opp} · ${x.best.pointPct}%`:'—'}</td><td>${x.worst?`Rival R${x.worst.opp} · ${x.worst.pointPct}%`:'—'}</td></tr>`).join('')}</tbody></table></div>`}
/* VC20712_FN_END:scoutV670OwnSummaryHTML */

/* VC20712_FN_BEGIN:scoutV670PatternTable */
function scoutV670PatternTable(pair,team,ctx){const {esc,scoutArr,scoutV640LabelTarget,scoutV670Eff,scoutV670Pct}=ctx;
const acts=pair.rallies.flatMap(r=>scoutArr(r.actions).filter(a=>a.team===team&&a.skill==='A'));if(!acts.length)return'<div class="scout-v670-empty">Sin ataques codificados.</div>';const map=new Map;acts.forEach(a=>{const key=team==='ours'?(scoutV640LabelTarget(a.attackCombo||'')||((a.startZone&&a.endZone)?`Z${a.startZone} → Z${a.endZone}`:'Sin patrón')):((a.startZone&&a.endZone)?`Z${a.startZone} → Z${a.endZone}`:(scoutV640LabelTarget(a.attackCombo||'')||'Sin patrón'));if(!map.has(key))map.set(key,[]);map.get(key).push(a)});const rows=[...map.entries()].sort((a,b)=>b[1].length-a[1].length).slice(0,8);return `<div class="scout-v670-table-wrap"><table class="scout-v670-table"><thead><tr><th>Patrón</th><th class="num">ATT</th><th class="num">Uso</th><th class="num">Kill</th><th class="num">EFF</th></tr></thead><tbody>${rows.map(([k,v])=>`<tr><td><strong>${esc(k)}</strong></td><td class="num">${v.length}</td><td class="num">${scoutV670Pct(v.length,acts.length)}%</td><td class="num">${scoutV670Pct(v.filter(a=>a.evaluation==='#').length,v.length)}%</td><td class="num">${scoutV670Eff(v)}%</td></tr>`).join('')}</tbody></table></div>`}
/* VC20712_FN_END:scoutV670PatternTable */
window.VC_SCOUT_ANALYSIS_VIEWS_20712=Object.freeze({VERSION:"20.7.12",presentationOnly:true,functions:Object.freeze({scoutV640SetterView,scoutV640AttackerView,scoutV650MatchTable,scoutV650SetterHTML,scoutV650AttackerHTML,scoutV650RotationHTML,scoutV670MatrixHTML,scoutV670InsightsHTML,scoutV670SelectedHTML,scoutV670OwnSummaryHTML,scoutV670PatternTable})});
})();
/* VC20712_ANALYSIS_VIEW_LAYOUT_END */

/* VC20713_ANALYSIS_QUERY_BEGIN: original V6.4–V6.7 read-only calculations */
;(()=>{
"use strict";
/* VC209_TACTICAL_CORE_BEGIN */
const vc209TacticalCore=(()=>{
const arr = (v) => Array.isArray(v) ? v : [];
function* closedRallies(m, team) {
    for (const set of arr(m?.sets)) {
        const rallies = arr(set.rallies);
        for (let i = 0; i < rallies.length; i++) {
            const r = rallies[i], acts = arr(r.actions).filter(a => a.team === team);
            const row = { set: Number(set.number) || 1, rally: i + 1, phase: r.servingBefore === team ? 'K2' : 'K1', rotation: team === 'ours' ? Number(r.rotationBefore) || 1 : Number(r.opponentRotationBefore) || 1, rallyData: r };
            yield { r, acts, row, firstReception: acts.find(a => a.skill === 'R') || null };
        }
    }
}
function contextMatches(x, f, includeSet = true) {
    return (!includeSet || !f.set || x.set === f.set) && (!f.rotation || x.rotation === f.rotation) && (!f.phase || x.phase === f.phase) && (!f.reception || x.receptionEval === f.reception);
}
function scoutV640ActionRowsByRally(m, team, _ctx) {
    const out = [];
    for (const { acts, row, firstReception } of closedRallies(m, team)) {
        acts.forEach((action, actionIndex) => out.push({ action, set: row.set, rally: row.rally, phase: row.phase, rotation: row.rotation, receptionEval: firstReception?.evaluation || '', rallyData: row.rallyData, actionIndex }));
    }
    return out;
}
function scoutV640DistributionEvents(m, team, ctx) {
    const out = [];
    for (const { r, acts, row, firstReception } of closedRallies(m, team)) {
        const nextAttack = new Map();
        let attack = null;
        for (let i = acts.length - 1; i >= 0; i--) {
            const a = acts[i];
            if (a.skill === 'A')
                attack = a;
            else if (a.skill === 'E') {
                nextAttack.set(i, attack);
                attack = null;
            }
        }
        let reception = null;
        for (let i = 0; i < acts.length; i++) {
            const setter = acts[i];
            if (setter.skill === 'R') {
                reception = setter;
                continue;
            }
            if (setter.skill === 'A') {
                reception = null;
                continue;
            }
            if (setter.skill !== 'E')
                continue;
            const a = nextAttack.get(i) ?? null, rec = reception || firstReception;
            reception = null;
            const target = setter.setTarget || a?.attackCombo || '', recipientKey = ctx.scoutV640Key(a), recipientLabel = a ? ctx.scoutActionPlayerLabel(a) : 'Sin ataque asociado';
            out.push({ set: row.set, rally: row.rally, phase: row.phase, rotation: row.rotation, receptionEval: rec?.evaluation || '', setter, setterKey: ctx.scoutV640Key(setter), setterLabel: ctx.scoutActionPlayerLabel(setter), attack: a, recipientKey, recipientLabel, target, win: r.winner === team, rallyData: r });
        }
    }
    return out;
}
function* attacks(m, team, label, accept) {
    for (const { r, acts, row, firstReception } of closedRallies(m, team)) {
        let setter = null;
        for (const a of acts) {
            if (a.skill === 'E') {
                setter = a;
                continue;
            }
            if (a.skill !== 'A')
                continue;
            const previous = setter;
            setter = null;
            if (!accept(a))
                continue;
            const result = { action: a, set: row.set, rally: row.rally, phase: row.phase, rotation: row.rotation, receptionEval: firstReception?.evaluation || '', setter: previous, setterLabel: previous ? label(previous) : '', target: previous?.setTarget || a.attackCombo || '', win: r.winner === team, rallyData: r };
            yield result;
        }
    }
}
function scoutV640FilterAttacks(m, f, ctx) {
    const key = ctx.scoutV640DecodedPlayer();
    return [...attacks(m, f.team, ctx.scoutActionPlayerLabel, a => !key || ctx.scoutV640Key(a) === key)].filter(x => contextMatches(x, f));
}
function scoutV650Attacks(matches, ctx) {
    return matches.flatMap(m => [...attacks(m, 'opponent', ctx.scoutActionPlayerLabel, () => true)].map(row => ({ match: m, ...row })));
}
function scoutV640FilterDistribution(m, f, ctx) {
    const key = ctx.scoutV640DecodedPlayer();
    return ctx.scoutV640DistributionEvents(m, f.team).filter(x => (!key || x.setterKey === key) && contextMatches(x, f));
}
function scoutV650FilterSetter(matches, ctx) {
    const f = ctx.scoutV650Filters();
    return ctx.scoutV650Distribution(matches).filter(x => (!f.player || x.setterKey === f.player) && contextMatches(x, f, false));
}
function scoutV650FilterAttacker(matches, ctx) {
    const f = ctx.scoutV650Filters();
    return ctx.scoutV650Attacks(matches).filter(x => (!f.player || ctx.scoutV640Key(x.action) === f.player) && contextMatches(x, f, false));
}
return Object.freeze({scoutV640ActionRowsByRally,scoutV640DistributionEvents,scoutV640FilterAttacks,scoutV650Attacks,scoutV640FilterDistribution,scoutV650FilterSetter,scoutV650FilterAttacker});
})();
/* VC209_TACTICAL_CORE_END */
/* VC20713_FN_BEGIN:scoutV640ActionRowsByRally */
const scoutV640ActionRowsByRally=vc209TacticalCore.scoutV640ActionRowsByRally;
/* VC20713_FN_END:scoutV640ActionRowsByRally */

/* VC20713_FN_BEGIN:scoutV640DistributionEvents */
const scoutV640DistributionEvents=vc209TacticalCore.scoutV640DistributionEvents;
/* VC20713_FN_END:scoutV640DistributionEvents */

/* VC20713_FN_BEGIN:scoutV640Candidates */
function scoutV640Candidates(m,team,mode,ctx){const {scoutActionPlayerLabel,scoutV640ActionRowsByRally,scoutV640DistributionEvents,scoutV640Key}=ctx;
if(!m)return[];const map=new Map;if(mode==='setter'){scoutV640DistributionEvents(m,team).forEach(x=>{if(x.setterKey)map.set(x.setterKey,x.setterLabel)})}else{scoutV640ActionRowsByRally(m,team).filter(x=>x.action.skill==='A').forEach(x=>{const k=scoutV640Key(x.action);if(k)map.set(k,scoutActionPlayerLabel(x.action))})}return [...map.entries()].map(([key,label])=>({key,label})).sort((a,b)=>a.label.localeCompare(b.label,'es'))}
/* VC20713_FN_END:scoutV640Candidates */

/* VC20713_FN_BEGIN:scoutV640FilterDistribution */
const scoutV640FilterDistribution=vc209TacticalCore.scoutV640FilterDistribution;
/* VC20713_FN_END:scoutV640FilterDistribution */

/* VC20713_FN_BEGIN:scoutV640FilterAttacks */
const scoutV640FilterAttacks=vc209TacticalCore.scoutV640FilterAttacks;
/* VC20713_FN_END:scoutV640FilterAttacks */

/* VC20713_FN_BEGIN:scoutV640Group */
function scoutV640Group(rows,keyFn,ctx){const {}=ctx;
const m=new Map;rows.forEach(x=>{const k=keyFn(x)||'—';if(!m.has(k))m.set(k,[]);m.get(k).push(x)});return [...m.entries()].sort((a,b)=>b[1].length-a[1].length)}
/* VC20713_FN_END:scoutV640Group */

/* VC20713_FN_BEGIN:scoutV640SamplePill */
function scoutV640SamplePill(n,ctx){const {}=ctx;
return n<10?'<span class="scout-v640-pill warn">⚠ Muestra baja · '+n+'</span>':'<span class="scout-v640-pill">Muestra · '+n+'</span>'}
/* VC20713_FN_END:scoutV640SamplePill */

/* VC20713_FN_BEGIN:scoutV640DrillRows */
function scoutV640DrillRows(kind,value,ctx){const {scoutV640FilterAttacks,scoutV640FilterDistribution,scoutV640Filters,scoutV640LabelTarget,scoutV640Match}=ctx;
const m=scoutV640Match(),f=scoutV640Filters();if(!m)return[];if(kind.startsWith('setter')){const rows=scoutV640FilterDistribution(m,f);if(kind==='setterTarget')return rows.filter(x=>scoutV640LabelTarget(x.target)===value);if(kind==='setterRecipient')return rows.filter(x=>x.recipientLabel===value)}else{const rows=scoutV640FilterAttacks(m,f);if(kind==='attackDirection')return rows.filter(x=>{const a=x.action,k=a.startZone&&a.endZone?`Z${a.startZone} → Z${a.endZone}`:(a.endZone?`→ Z${a.endZone}`:'Sin dirección');return k===value});if(kind==='attackCombo')return rows.filter(x=>scoutV640LabelTarget(x.target||x.action.attackCombo)===value);if(kind==='attackBlockers')return rows.filter(x=>((x.action.blockers!==''&&x.action.blockers!=null?String(x.action.blockers)+' bloqueadores':'Sin dato')===value))}return[]}
/* VC20713_FN_END:scoutV640DrillRows */

/* VC20713_FN_BEGIN:scoutV650Groups */
function scoutV650Groups(ctx){const {scoutActionCount,scoutArr,scoutV650OpponentKey,scoutingMatches}=ctx;
const map=new Map();scoutingMatches.forEach(m=>{if(!m)return;const key=scoutV650OpponentKey(m.opponent),actions=scoutActionCount(m),rallies=scoutArr(m.sets).reduce((n,s)=>n+scoutArr(s.rallies).length,0);if(!actions&&!rallies)return;if(!map.has(key))map.set(key,{key,name:String(m.opponent||'Rival').trim()||'Rival',matches:[]});map.get(key).matches.push(m)});return [...map.values()].map(g=>({...g,matches:g.matches.slice().sort((a,b)=>String(b.date||b.updatedAt).localeCompare(String(a.date||a.updatedAt)))})).sort((a,b)=>String(b.matches[0]?.date||'').localeCompare(String(a.matches[0]?.date||''))||a.name.localeCompare(b.name,'es'))}
/* VC20713_FN_END:scoutV650Groups */

/* VC20713_FN_BEGIN:scoutV650Attacks */
const scoutV650Attacks=vc209TacticalCore.scoutV650Attacks;
/* VC20713_FN_END:scoutV650Attacks */

/* VC20713_FN_BEGIN:scoutV650CandidateMap */
function scoutV650CandidateMap(matches,mode,ctx){const {scoutActionPlayerLabel,scoutV640Key,scoutV650Attacks,scoutV650Distribution}=ctx;
const map=new Map;if(mode==='setter')scoutV650Distribution(matches).forEach(x=>{if(x.setterKey)map.set(x.setterKey,x.setterLabel)});else scoutV650Attacks(matches).forEach(x=>{const k=scoutV640Key(x.action);if(k)map.set(k,scoutActionPlayerLabel(x.action))});return [...map.entries()].map(([key,label])=>({key,label})).sort((a,b)=>a.label.localeCompare(b.label,'es'))}
/* VC20713_FN_END:scoutV650CandidateMap */

/* VC20713_FN_BEGIN:scoutV650FilterSetter */
const scoutV650FilterSetter=vc209TacticalCore.scoutV650FilterSetter;
/* VC20713_FN_END:scoutV650FilterSetter */

/* VC20713_FN_BEGIN:scoutV650FilterAttacker */
const scoutV650FilterAttacker=vc209TacticalCore.scoutV650FilterAttacker;
/* VC20713_FN_END:scoutV650FilterAttacker */

/* VC20713_FN_BEGIN:scoutV650Group */
function scoutV650Group(rows,fn,ctx){const {}=ctx;
const map=new Map;rows.forEach(x=>{const k=fn(x)||'Sin dato';if(!map.has(k))map.set(k,[]);map.get(k).push(x)});return [...map.entries()].sort((a,b)=>b[1].length-a[1].length||String(a[0]).localeCompare(String(b[0]),'es'))}
/* VC20713_FN_END:scoutV650Group */

/* VC20713_FN_BEGIN:scoutV650RotationData */
function scoutV650RotationData(matches,ctx){const {scoutV640LabelTarget,scoutV640Pct,scoutV650AllSequences,scoutV650Distribution,scoutV650Group}=ctx;
const seq=scoutV650AllSequences(matches),dist=scoutV650Distribution(matches);return [1,2,3,4,5,6].map(no=>{const rot=seq.filter(x=>Number(x.rotation)===no),k1=rot.filter(x=>x.phase==='K1'),k2=rot.filter(x=>x.phase==='K2'),rd=dist.filter(x=>Number(x.rotation)===no),tg=scoutV650Group(rd,x=>scoutV640LabelTarget(x.target))[0];return {no,k1Total:k1.length,k1Won:k1.filter(x=>x.win).length,k2Total:k2.length,k2Won:k2.filter(x=>x.win).length,target:tg?.[0]||'',targetPct:tg?scoutV640Pct(tg[1].length,rd.length):0}})}
/* VC20713_FN_END:scoutV650RotationData */

/* VC20713_FN_BEGIN:scoutV650Roster */
function scoutV650Roster(matches,ctx){const {scoutActionPlayerLabel,scoutPlayerKey,scoutV650AllActions}=ctx;
const map=new Map;scoutV650AllActions(matches).forEach(a=>{const k=scoutPlayerKey(a),label=scoutActionPlayerLabel(a);if(!map.has(k))map.set(k,{key:k,label,count:0});map.get(k).count++});return [...map.values()].sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'es'))}
/* VC20713_FN_END:scoutV650Roster */

/* VC20713_FN_BEGIN:scoutV650DrillRows */
function scoutV650DrillRows(kind,val,ctx){const {scoutV640LabelTarget,scoutV650FilterAttacker,scoutV650FilterSetter,scoutV650Matches}=ctx;
const matches=scoutV650Matches();if(kind.startsWith('setter')){const rows=scoutV650FilterSetter(matches);if(kind==='setterTarget')return rows.filter(x=>scoutV640LabelTarget(x.target)===val);if(kind==='setterRecipient')return rows.filter(x=>x.recipientLabel===val)}else{const rows=scoutV650FilterAttacker(matches);if(kind==='attackDirection')return rows.filter(x=>{const a=x.action,k=a.startZone&&a.endZone?`Z${a.startZone} → Z${a.endZone}`:(a.endZone?`→ Z${a.endZone}`:'Sin dirección');return k===val});if(kind==='attackCombo')return rows.filter(x=>scoutV640LabelTarget(x.target||x.action.attackCombo)===val)}return[]}
/* VC20713_FN_END:scoutV650DrillRows */

/* VC20713_FN_BEGIN:scoutV670Rallies */
function scoutV670Rallies(ctx){const {$,scoutArr,scoutV670Matches}=ctx;
const setNo=Number($('scout-v670-set')?.value)||0;return scoutV670Matches().flatMap(m=>scoutArr(m.sets).flatMap(set=>{if(setNo&&Number(set.number)!==setNo)return[];return scoutArr(set.rallies).map((r,idx)=>({match:m,set:Number(set.number)||1,rallyIndex:idx+1,...r}))}))}
/* VC20713_FN_END:scoutV670Rallies */

/* VC20713_FN_BEGIN:scoutV670Pair */
function scoutV670Pair(own,opp,rows=null,ctx){const {scoutArr,scoutV670Eff,scoutV670Pct,scoutV670Rallies}=ctx;
const rallies=(rows||scoutV670Rallies()).filter(r=>(Number(r.rotationBefore)||1)===own&&(Number(r.opponentRotationBefore)||1)===opp),won=rallies.filter(r=>r.winner==='ours').length,side=rallies.filter(r=>r.servingBefore==='opponent'),brk=rallies.filter(r=>r.servingBefore==='ours'),sideWon=side.filter(r=>r.winner==='ours').length,breakWon=brk.filter(r=>r.winner==='ours').length,ourAtt=rallies.flatMap(r=>scoutArr(r.actions).filter(a=>a.team==='ours'&&a.skill==='A')),oppAtt=rallies.flatMap(r=>scoutArr(r.actions).filter(a=>a.team==='opponent'&&a.skill==='A')),ourKills=ourAtt.filter(a=>a.evaluation==='#').length,oppKills=oppAtt.filter(a=>a.evaluation==='#').length;return {own,opp,rallies,total:rallies.length,won,lost:rallies.length-won,pointPct:scoutV670Pct(won,rallies.length),sideTotal:side.length,sideWon,sidePct:scoutV670Pct(sideWon,side.length),breakTotal:brk.length,breakWon,breakPct:scoutV670Pct(breakWon,brk.length),ourAttacks:ourAtt.length,ourKillPct:scoutV670Pct(ourKills,ourAtt.length),ourEff:ourAtt.length?scoutV670Eff(ourAtt):0,oppAttacks:oppAtt.length,oppKillPct:scoutV670Pct(oppKills,oppAtt.length),oppEff:oppAtt.length?scoutV670Eff(oppAtt):0}}
/* VC20713_FN_END:scoutV670Pair */

/* VC20713_FN_BEGIN:scoutV670MetricValue */
function scoutV670MetricValue(p,ctx){const {$}=ctx;
const metric=$('scout-v670-metric')?.value||'point';if(metric==='sideout')return p.sideTotal?p.sidePct:null;if(metric==='break')return p.breakTotal?p.breakPct:null;return p.total?p.pointPct:null}
/* VC20713_FN_END:scoutV670MetricValue */

/* VC20713_FN_BEGIN:scoutV670MetricSample */
function scoutV670MetricSample(p,ctx){const {$}=ctx;
const metric=$('scout-v670-metric')?.value||'point';return metric==='sideout'?p.sideTotal:metric==='break'?p.breakTotal:p.total}
/* VC20713_FN_END:scoutV670MetricSample */

/* VC20713_FN_BEGIN:scoutV670CellClass */
function scoutV670CellClass(p,ctx){const {$,scoutV670MetricSample,scoutV670MetricValue}=ctx;
const min=Number($('scout-v670-min')?.value)||5,sample=scoutV670MetricSample(p),v=scoutV670MetricValue(p);if(!sample)return'empty';if(sample<min)return'low';if(v>=55)return'good';if(v<=45)return'bad';return'neutral'}
/* VC20713_FN_END:scoutV670CellClass */

/* VC20713_FN_BEGIN:scoutV670TopAttackPattern */
function scoutV670TopAttackPattern(pair,team,ctx){const {scoutArr,scoutV640LabelTarget,scoutV670Eff,scoutV670Pct}=ctx;
const acts=pair.rallies.flatMap(r=>scoutArr(r.actions).filter(a=>a.team===team&&a.skill==='A'));if(!acts.length)return null;const groups=new Map;acts.forEach(a=>{const key=team==='ours'?(scoutV640LabelTarget(a.attackCombo||'')||((a.startZone&&a.endZone)?`Z${a.startZone}→Z${a.endZone}`:'Sin patrón')):((a.startZone&&a.endZone)?`Z${a.startZone}→Z${a.endZone}`:(scoutV640LabelTarget(a.attackCombo||'')||'Sin patrón'));if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a)});const [label,rows]=[...groups.entries()].sort((a,b)=>b[1].length-a[1].length)[0];return {label,total:rows.length,pct:scoutV670Pct(rows.length,acts.length),killPct:scoutV670Pct(rows.filter(a=>a.evaluation==='#').length,rows.length),eff:scoutV670Eff(rows)}}
/* VC20713_FN_END:scoutV670TopAttackPattern */

/* VC20713_FN_BEGIN:scoutV670ConfidenceCell */
function scoutV670ConfidenceCell(p,ctx){const {$}=ctx;
const min=Number($('scout-v670-min')?.value)||5;return p.total>=min?'Muestra suficiente':p.total?`Muestra reducida (${p.total}/${min})`:'Sin muestra'}
/* VC20713_FN_END:scoutV670ConfidenceCell */

/* VC20713_FN_BEGIN:scoutV670BestWorst */
function scoutV670BestWorst(matrix,ctx){const {$,scoutV670MetricSample,scoutV670MetricValue}=ctx;
const min=Number($('scout-v670-min')?.value)||5,candidates=matrix.filter(p=>scoutV670MetricSample(p)>=min&&scoutV670MetricValue(p)!=null).sort((a,b)=>scoutV670MetricValue(b)-scoutV670MetricValue(a)||scoutV670MetricSample(b)-scoutV670MetricSample(a));return {best:candidates[0]||null,worst:candidates.length>1?candidates[candidates.length-1]:null,candidates}}
/* VC20713_FN_END:scoutV670BestWorst */

/* VC20713_FN_BEGIN:scoutV670OwnSummary */
function scoutV670OwnSummary(matrix,ctx){const {scoutV670Pct}=ctx;
return [1,2,3,4,5,6].map(no=>{const cells=matrix.filter(p=>p.own===no&&p.total),rallies=cells.flatMap(p=>p.rallies),won=rallies.filter(r=>r.winner==='ours').length,side=rallies.filter(r=>r.servingBefore==='opponent'),brk=rallies.filter(r=>r.servingBefore==='ours'),best=cells.filter(p=>p.total>=3).sort((a,b)=>b.pointPct-a.pointPct)[0]||null,worst=cells.filter(p=>p.total>=3).sort((a,b)=>a.pointPct-b.pointPct)[0]||null;return {no,total:rallies.length,pointPct:scoutV670Pct(won,rallies.length),sideTotal:side.length,sidePct:scoutV670Pct(side.filter(r=>r.winner==='ours').length,side.length),breakTotal:brk.length,breakPct:scoutV670Pct(brk.filter(r=>r.winner==='ours').length,brk.length),best,worst}})}
/* VC20713_FN_END:scoutV670OwnSummary */

/* VC20713_FN_BEGIN:scoutV670FormatMetric */
function scoutV670FormatMetric(p,ctx){const {$,scoutV670MetricValue}=ctx;
const metric=$('scout-v670-metric')?.value||'point',v=scoutV670MetricValue(p);return v==null?'—':v+'%'}
/* VC20713_FN_END:scoutV670FormatMetric */

/* VC20713_FN_BEGIN:scoutV670RallyCodes */
function scoutV670RallyCodes(r,team,ctx){const {scoutArr}=ctx;
return scoutArr(r.actions).filter(a=>a.team===team).map(a=>a.code).join('  ')||'—'}
/* VC20713_FN_END:scoutV670RallyCodes */

window.VC_SCOUT_ANALYSIS_QUERY_20713=Object.freeze({VERSION:"20.7.13",readOnly:true,functions:Object.freeze({scoutV640ActionRowsByRally,scoutV640DistributionEvents,scoutV640Candidates,scoutV640FilterDistribution,scoutV640FilterAttacks,scoutV640Group,scoutV640SamplePill,scoutV640DrillRows,scoutV650Groups,scoutV650Attacks,scoutV650CandidateMap,scoutV650FilterSetter,scoutV650FilterAttacker,scoutV650Group,scoutV650RotationData,scoutV650Roster,scoutV650DrillRows,scoutV670Rallies,scoutV670Pair,scoutV670MetricValue,scoutV670MetricSample,scoutV670CellClass,scoutV670TopAttackPattern,scoutV670ConfidenceCell,scoutV670BestWorst,scoutV670OwnSummary,scoutV670FormatMetric,scoutV670RallyCodes})});
})();
/* VC20713_ANALYSIS_QUERY_END */

/* VC21173_PRINT_WORKSPACE_BEGIN */
;(()=>{
"use strict";
/* V21.17.5 — Print definitions and detached analysis rendering. The analysis
 * owner validates profiles and calculates all results; this adapter only lays
 * them out on paper. No match data, DOM, or calculated results are persisted. */
const v21175Kinds=Object.freeze({match:'Match Report',p2:'FIVB P2',play:'Play by Play',skills:'Análisis por jugador',lastHits:'Last Hits',actionDetails:'Action Details',atlas:'Seis rotaciones',zone:'Zone Chart',directions:'Directions Chart',combinations:'Combination Analysis',distribution:'Distribución del colocador',worksheets:'Worksheet',charts:'Chart Analysis'});
const v21175Tactical=kind=>Object.hasOwn(v21175Kinds,kind)&&!['match','p2','play'].includes(kind);
function v21175Definition(kind,raw,win=window){
  if(!v21175Tactical(kind))return {};
  if(!raw||!['ours','opponent'].includes(raw.team)||!raw.parameters||typeof raw.parameters!=='object'||Array.isArray(raw.parameters))throw Error('Definición táctica inválida.');
  const owner=win.VC_PRO_ANALYSIS_19310;if(!owner?.compositionParameters)throw Error('Módulo de análisis no disponible. Recarga Volley Coach.');
  const parameters=owner.compositionParameters(kind,raw.parameters,win);
  if(JSON.stringify(parameters).length>60000)throw Error('Definición de análisis demasiado grande.');
  const sourceLabel=raw.sourceLabel??'Configuración predeterminada';if(typeof sourceLabel!=='string'||sourceLabel.length>180||/[\x00-\x1f\x7f]/.test(sourceLabel))throw Error('Nombre de configuración inválido.');
  return {team:raw.team,parameters,sourceLabel};
}
function v21175Sources(kind,win=window){
  if(!v21175Tactical(kind))return [];
  const owner=win.VC_PRO_ANALYSIS_19310,ws=win.VC_WORKSHEETS_19318;
  if(!owner?.compositionParameters)throw Error('Módulo de análisis no disponible.');
  const rows=[{key:'default',label:'Configuración predeterminada',parameters:owner.compositionParameters(kind,{},win)}];
  const add=(key,label,raw)=>rows.push({key,label,parameters:owner.compositionParameters(kind,raw,win)});
  for(const p of owner.compositionLibrary(win.localStorage,win))if(p.layout.panels.some(x=>x.tool===kind))add('screen:'+p.name,'Composición: '+p.name,p.parameters[kind]||{});
  if(kind==='charts')for(const p of ws.chartProfiles(win.localStorage))add('chart:'+p.name,'Gráfico: '+p.name,{chartAnalysis:p});
  if(kind==='worksheets'){
    for(const p of ws.readPresets(win.localStorage))add('table:'+p.name,'Tabla: '+p.name,{vc19318:{config:p}});
    for(const p of ws.gridLibrary(win.localStorage))add('grid:'+JSON.stringify([p.folder,p.name]),'Hoja: '+[p.folder,p.name].filter(Boolean).join(' / '),{vc19318:{config:ws.defaultConfig(),grid:{...p,mode:true}}});
  }
  return rows;
}
function v21175Analysis(kind,definition,match,win=window){
  const d=v21175Definition(kind,definition,win),owner=win.VC_PRO_ANALYSIS_19310;
  if(!v21175Tactical(kind)||!owner?.baseProjection||!win.VC_DATA_ENGINE_1938)throw Error('Motor de análisis no disponible.');
  const ctx={match,team:d.team,set:'',rotation:'',phase:''},state=owner.initialState();
  owner.restoreCompositionProfile(state,{name:'Impresión',layout:{columns:1,panels:[{tool:kind,wide:false}]},parameters:{[kind]:d.parameters}},win,ctx);
  const projection=owner.baseProjection(win.VC_DATA_ENGINE_1938,match,ctx);
  if(!projection)throw Error('No se pudo preparar la muestra.');
  let result;if(kind==='worksheets'&&state.vc19318?.grid?.mode){const copy=owner.compositionToolState(state,kind,win);copy.vc19318.grid.printPreview=true;result=win.VC_WORKSHEETS_19318.render({space:'worksheets',state:copy,ctx,projection,win});}else result=owner.compositionResult(kind,state,ctx,projection,win);
  if(!result?.html)throw Error('Análisis no disponible: '+v21175Kinds[kind]);
  return {html:result.html,rallies:projection.base.rallies.length,contacts:projection.base.contacts.length};
}
function v21175Markup(kind,definition,match,scope,token,esc,win=window){
  const owner=win.VC_PRO_ANALYSIS_19310,result=v21175Analysis(kind,definition,match,win),doc=win.document;
  if(!/^[a-z0-9-]+$/.test(token))throw Error('Identificador de impresión inválido.');
  const template=doc.createElement('template');template.innerHTML=result.html;const error=template.content.querySelector('[role=alert]');if(error)throw Error(error.textContent.trim()||'El análisis contiene errores.');const printTable=kind==='worksheets'?template.content.querySelector('.vc2144-preview .vc2144-report-table'):null;let root;if(printTable){root=doc.createElement('div');root.append(printTable);}else{template.innerHTML=owner.compositionPreview(doc,result.html,kind);root=template.content.firstElementChild;}
  if(!root)throw Error('El análisis no contiene resultados imprimibles: '+v21175Kinds[kind]);
  // Remove editor controls before converting value-bearing buttons to text.
  root.querySelectorAll('.vc193161-options,.vc193195-dist-tabs,.vc193195-table-tabs,.vc193195-table-actions,.vc193195-tabs,.vc193161-hint button').forEach(el=>el.remove());
  for(const el of root.querySelectorAll('button,a')){const span=doc.createElement('span');for(const attr of [...el.attributes])if(['class','style','title','aria-label','data-metric-slot'].includes(attr.name))span.setAttribute(attr.name,attr.value);span.append(...el.childNodes);el.replaceWith(span);}
  root.querySelectorAll('style,link,meta,script,iframe,object,embed,img,foreignObject,.vc193161-options,.vc193195-dist-tabs,.vc193161-hint button').forEach(el=>el.remove());
  const ids=new Map();let n=0;for(const el of root.querySelectorAll('[id]')){const old=el.id;el.id=`vc175-${token}-${++n}`;ids.set(old,el.id);}
  for(const el of root.querySelectorAll('*'))for(const attr of [...el.attributes]){
    if(/^on/i.test(attr.name)||['tabindex','contenteditable','aria-disabled','inert'].includes(attr.name)||attr.name.startsWith('data-')&&!['data-metric-slot','data-zone-extreme','data-layout'].includes(attr.name)){el.removeAttribute(attr.name);continue;}
    let value=attr.value.replace(/url\(#([^\)]+)\)/g,(m,id)=>ids.has(id)?`url(#${ids.get(id)})`:m);
    if(['href','xlink:href'].includes(attr.name)){if(!value.startsWith('#')){el.removeAttribute(attr.name);continue;}if(ids.has(value.slice(1)))value='#'+ids.get(value.slice(1));}
    if(['for','aria-labelledby','aria-describedby','aria-controls','headers'].includes(attr.name))value=value.split(/\s+/).map(id=>ids.get(id)||id).join(' ');
    if(value!==attr.value)el.setAttribute(attr.name,value);
  }
  const team=definition.team==='ours'?'Nuestro equipo':'Rival';
  return `<div class="v757-report vc175-analysis" data-report-kind="tactical" data-analysis-kind="${kind}"><style>
.vc175-analysis{box-sizing:border-box;width:1180px;max-width:none;margin:0;padding:16px;background:white;color:#15304e;font:14px Arial,sans-serif;overflow-wrap:anywhere}
.vc175-analysis *{box-sizing:border-box}.vc175-analysis h2{font-size:23px;margin:0 0 5px;color:#15304e}.vc175-analysis h3{font-size:17px;margin:8px 0}.vc175-analysis p{margin:5px 0}.vc175-analysis .vc175-meta{color:#526c8c;border-bottom:2px solid #2167ae;padding-bottom:8px;margin-bottom:12px}.vc175-analysis table{width:100%;border-collapse:collapse;table-layout:auto;font-size:12px;margin:5px 0 12px}.vc175-analysis th,.vc175-analysis td{border:1px solid #b8c8db;padding:4px;text-align:right;white-space:normal;overflow-wrap:anywhere;position:static!important}.vc175-analysis th:first-child,.vc175-analysis td:first-child{text-align:left}.vc175-analysis thead th{background:#e2edf9;color:#15304e}.vc175-analysis tbody tr:nth-child(even){background:#f3f7fb}.vc175-analysis svg{display:block;max-width:100%;height:auto;margin:0 auto}.vc175-analysis .vc2150-plot svg{width:100%}.vc175-analysis .vc193195-directions-svg{width:100%;max-width:340px}.vc175-analysis .vc193195-direction-layout,.vc175-analysis .vc2130-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.vc175-analysis .vc193195-map-panel,.vc175-analysis .vc193161-card{min-width:0;margin:6px 0}.vc175-analysis .vc2140-scroll,.vc175-analysis .vc21163-scroll,.vc175-analysis .vc21162-scroll,.vc175-analysis .vc193195-comb-scroll,.vc175-analysis .vc2150-table{overflow:visible;max-height:none;max-width:100%}.vc175-analysis .vc2140-scroll table{table-layout:fixed}.vc175-analysis .vc2140-scroll col{width:auto!important}.vc175-analysis .vc2140-scroll th,.vc175-analysis .vc2140-scroll td{min-width:0!important;width:auto!important}.vc175-analysis .vc2144-report-table{width:auto;max-width:100%;table-layout:fixed}.vc175-analysis .vc2144-report-table td{background:white;text-align:left}.vc175-analysis .vc193195-dir-overview{margin-bottom:10px}.vc175-analysis .vc193195-panel-head,.vc175-analysis .vc193161-section-title{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin:8px 0 4px}.vc175-analysis .vc193195-zone-main>span:first-child{display:block;margin-bottom:4px}
.vc175-analysis .vc193195-zone-layout.is-rotation{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.vc175-analysis .vc193195-zone-sheet,.vc175-analysis .vc2130-card{border:1px solid #aebed0;padding:5px;min-width:0}.vc175-analysis .vc193195-zone-sheet header,.vc175-analysis .vc2130-card header{display:flex;justify-content:space-between;gap:4px;background:#15385e;color:white;padding:5px;font-weight:bold}.vc175-analysis .vc193195-zonegrid,.vc175-analysis .vc193195-targets,.vc175-analysis .vc2130-court,.vc175-analysis .vc193161-zonegrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:#aebed0;border:1px solid #aebed0}.vc175-analysis .vc193195-zone,.vc175-analysis .vc193195-target-cell{background:white;padding:4px;min-width:0}.vc175-analysis .vc-zone-heat .vc193195-zone{background:linear-gradient(180deg,rgba(23,109,204,var(--heat)),#fff)}.vc175-analysis .vc193195-zone[data-zone-extreme=maximum]{outline:2px solid #17365d;outline-offset:-2px}.vc175-analysis .vc193195-zone[data-zone-extreme=minimum]{outline:2px solid #b33a40;outline-offset:-2px}.vc175-analysis .vc193195-zone-main,.vc175-analysis .vc193195-target-cell{display:block;font-weight:bold}.vc175-analysis .vc193195-zone-values,.vc175-analysis .vc193195-zone-legend,.vc175-analysis .vc193195-quads{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 5px;font-size:11px}.vc175-analysis .vc193195-zone-legend{padding:5px}.vc175-analysis [data-metric-slot="0"]{color:#17365d}.vc175-analysis [data-metric-slot="1"]{color:#176dcc}.vc175-analysis [data-metric-slot="2"]{color:#a61c37}.vc175-analysis [data-metric-slot="3"]{color:#167044}.vc175-analysis .vc193195-quad{display:flex;justify-content:space-between;background:#eef3f8;padding:2px}.vc175-analysis .vc193195-noquad,.vc175-analysis .vc193195-zone-players{font-size:10px;display:block}.vc175-analysis .vc193195-zone-players span{display:inline-block;margin-right:5px}.vc175-analysis .vc193195-missing{display:block;background:#e5e9ef;padding:4px}.vc175-analysis .vc193195-net,.vc175-analysis .vc2130-net,.vc175-analysis .vc193161-net{border-bottom:3px solid #17365d;font-size:10px;text-align:center;padding:3px}.vc175-analysis .vc2130-court>span,.vc175-analysis .vc193161-zone-tile{display:grid;justify-items:center;gap:2px;background:#eaf2fc;padding:5px;min-height:44px}.vc175-analysis .vc2130-court>span{background:color-mix(in srgb,#287fd0 calc(var(--vc2130-heat)*78%),#e9f2fc)}.vc175-analysis .vc193161-zone-tile{background:rgba(23,109,204,var(--heat,.1))}.vc175-analysis .vc21162-hit{display:inline-block;min-width:16px;text-align:center;padding:2px;font-weight:bold}.vc175-analysis .tone-perfect{background:#15385e;color:white}.vc175-analysis .tone-continuity,.vc175-analysis .tone-plus{background:#d4e7fc;color:#114c91}.vc175-analysis .tone-neutral{background:#fff0c4;color:#704900}.vc175-analysis .tone-minus{background:#e5e9f1;color:#374151}.vc175-analysis .tone-slash{background:#7c2d12;color:white}.vc175-analysis .tone-error{background:#a52331;color:white}.vc175-analysis .vc21162-sequence{display:block;white-space:nowrap}.vc175-analysis .vc21162-index,.vc175-analysis .vc21162-eff{margin-right:5px}.vc175-analysis .vc21163-code{font-family:Consolas,monospace}.vc175-analysis .vc193195-direction-layout[data-layout="combined"]{grid-template-columns:minmax(0,1fr)}
</style><h2>${esc(v21175Kinds[kind])}</h2><p class="vc175-meta">${esc(team)} · ${esc(match.opponent||'Partido')} · ${esc(match.date||'')} · ${esc(scope)} · ${result.rallies} rallies cerrados · ${result.contacts} contactos de la muestra<br>${esc(definition.sourceLabel||'Configuración predeterminada')}</p>${root.outerHTML}</div>`;
}

function v21175Pages(markup,split,doc=window.document){
  if(!markup.includes('data-analysis-kind="actionDetails"')||markup.includes('data-report-kind="sequence"'))return split(markup);
  const template=doc.createElement('template');template.innerHTML=markup;const root=template.content.firstElementChild;
  if(root?.dataset.analysisKind!=='actionDetails')return split(markup);
  const rows=[...root.querySelectorAll('.vc21163-table tbody > tr')],size=25,count=Math.max(1,Math.ceil(rows.length/size));
  if(count>60)throw Error('Detalle de acciones: selecciona menos sets (máximo 60 páginas).');
  return Array.from({length:count},(_,i)=>{const copy=root.cloneNode(true);[...copy.querySelectorAll('.vc21163-table tbody > tr')].forEach((row,j)=>{if(j<i*size||j>=(i+1)*size)row.remove();});const meta=copy.querySelector('.vc175-meta');meta.append(doc.createTextNode(` · Página ${i+1}/${count}`));return copy.outerHTML;});
}
function v21172Library(store){
  const key='vc21172:print-sequences:1',limit=30,kinds=v21175Kinds;
  const name=v=>{if(typeof v!=='string'||!v.trim()||v.trim().length>60||/[\x00-\x1f\x7f]/.test(v))throw Error('Nombre inválido (1–60 caracteres).');return v.trim().normalize('NFC');};
  const fold=v=>v.toLocaleLowerCase('es');
  function validate(d){
    if(d?.schema!==1||!Array.isArray(d.analyses)||!Array.isArray(d.sequences)||d.analyses.length>limit||d.sequences.length>limit)throw Error('Biblioteca de impresión inválida.');
    const analyses=d.analyses.map(a=>{if(!a||!Object.hasOwn(kinds,a.kind)||!(a.sets===null||Array.isArray(a.sets)&&a.sets.length>0&&a.sets.length<=20&&a.sets.every(n=>Number.isSafeInteger(n)&&n>0&&n<=99)))throw Error('Análisis guardado inválido.');return {name:name(a.name),kind:a.kind,sets:a.sets===null?null:[...new Set(a.sets)].sort((a,b)=>a-b),...v21175Definition(a.kind,a)};});
    const sequences=d.sequences.map(q=>{if(!q||!Array.isArray(q.items)||q.items.length>20||new Set(q.items).size!==q.items.length||!q.items.every(n=>analyses.some(a=>a.name===n)))throw Error('Secuencia inválida o análisis no encontrado.');return {name:name(q.name),items:[...q.items]};});
    for(const rows of [analyses,sequences])if(new Set(rows.map(a=>fold(a.name))).size!==rows.length)throw Error('Nombres duplicados en la biblioteca.');
    return {schema:1,analyses,sequences};
  }
  function read(){if(!store)throw Error('Almacenamiento local no disponible.');const raw=store.getItem(key);if(raw===null)return {schema:1,analyses:[],sequences:[]};if(raw.length>150000)throw Error('Biblioteca demasiado grande.');return validate(JSON.parse(raw));}
  function change(action,value){const d=read(),n=name(value.name),q=d.sequences.find(x=>x.name===n),a=d.analyses.find(x=>x.name===n);
    if(action==='saveAnalysis'){if(d.analyses.some(x=>fold(x.name)===fold(n)))throw Error('Ya existe un análisis con ese nombre.');d.analyses.push({name:n,kind:value.kind,sets:value.sets,...v21175Definition(value.kind,value)});}
    else if(action==='deleteAnalysis'){if(!a)throw Error('Análisis no encontrado.');if(d.sequences.some(q=>q.items.includes(n)))throw Error('Retira el análisis de las secuencias antes de eliminarlo.');d.analyses=d.analyses.filter(x=>x!==a);}
    else if(action==='new'){if(d.sequences.some(x=>fold(x.name)===fold(n)))throw Error('Ya existe una secuencia con ese nombre.');d.sequences.push({name:n,items:[]});}
    else {if(!q)throw Error('Secuencia no encontrada.');const i=q.items.indexOf(value.item);
      if(action==='rename'){q.name=name(value.next);}
      else if(action==='delete'){d.sequences=d.sequences.filter(x=>x!==q);}
      else if(action==='add'){if(i>=0||!d.analyses.some(a=>a.name===value.item))throw Error('Análisis no disponible o ya incluido.');q.items.push(value.item);}
      else if(['remove','up','down'].includes(action)){if(i<0)throw Error('Análisis no incluido.');if(action==='remove')q.items.splice(i,1);else {const j=i+(action==='up'?-1:1);if(j>=0&&j<q.items.length)[q.items[i],q.items[j]]=[q.items[j],q.items[i]];}}
      else throw Error('Operación no válida.');
    }
    const clean=validate(d),raw=JSON.stringify(clean);if(raw.length>150000)throw Error('Biblioteca demasiado grande.');store.setItem(key,raw);return clean;
  }
  return {read,change,kinds};
}
/* V21.17.3 — Print Composition: validated A4 definitions, no stored match results. */
function v21173CompositionModel(store){
  const key='vc21173:print-compositions:1',limit=30,margin=8,kinds=Object.keys(v21175Kinds),fonts=['Arial','Verdana','Georgia','Tahoma'],colors=['#15304e','#163b66','#2167ae','#000000','#526c8c'];
  const fail=message=>{throw Error(message);},copy=x=>JSON.parse(JSON.stringify(x));
  const name=v=>typeof v==='string'&&v.trim()&&v.trim().length<=60&&!/[\x00-\x1f\x7f]/.test(v)?v.trim().normalize('NFC'):fail('Nombre inválido (1–60 caracteres).');
  const dimensions=o=>o==='portrait'?{w:210,h:297}:o==='landscape'?{w:297,h:210}:fail('Orientación inválida.');
  const empty=()=>({schema:1,orientation:'portrait',grid:true,blocks:[]});
  const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  function validate(d){
    if(d?.schema!==1||typeof d.grid!=='boolean'||!Array.isArray(d.blocks)||d.blocks.length>12)fail('Composición inválida (máximo 12 elementos).');
    const size=dimensions(d.orientation),ids=new Set();
    const blocks=d.blocks.map(b=>{
      if(!b||!integer(b.id,1,1000000)||ids.has(b.id)||!integer(b.x,margin,size.w-margin)||!integer(b.y,margin,size.h-margin)||!integer(b.w,20,size.w-2*margin)||!integer(b.h,10,size.h-2*margin)||b.x+b.w>size.w-margin||b.y+b.h>size.h-margin)fail('Elemento fuera del área imprimible o tamaño inválido.');
      ids.add(b.id);const base={id:b.id,x:b.x,y:b.y,w:b.w,h:b.h,type:b.type};
      if(b.type==='text'){
        if(typeof b.text!=='string'||b.text.length>500||!fonts.includes(b.font)||!colors.includes(b.color)||!integer(b.size,8,36)||!['left','center','right'].includes(b.align)||!['bold','italic','underline'].every(k=>typeof b[k]==='boolean'))fail('Formato de texto inválido.');
        return {...base,text:b.text,font:b.font,color:b.color,size:b.size,align:b.align,bold:b.bold,italic:b.italic,underline:b.underline};
      }
      if(b.type!=='report'||!kinds.includes(b.kind)||!integer(b.page,1,60)||!(b.sets===null||Array.isArray(b.sets)&&b.sets.length>0&&b.sets.length<=20&&b.sets.every(n=>integer(n,1,99))))fail('Definición de análisis inválida.');
      return {...base,kind:b.kind,sets:b.sets===null?null:[...new Set(b.sets)].sort((a,b)=>a-b),page:b.page,label:name(b.label),...v21175Definition(b.kind,b)};
    });
    for(let i=0;i<blocks.length;i++)for(let j=i+1;j<blocks.length;j++)if(overlap(blocks[i],blocks[j]))fail('Los elementos no pueden solaparse.');
    return {schema:1,orientation:d.orientation,grid:d.grid,blocks};
  }
  function add(d,block){
    d=validate(d);const size=dimensions(d.orientation),id=Math.max(0,...d.blocks.map(b=>b.id))+1;
    const tactical=block.type==='report'&&v21175Tactical(block.kind);
    const w=block.type==='text'?Math.min(180,size.w-2*margin):tactical&&d.orientation==='landscape'?140:Math.min(194,size.w-2*margin),h=block.type==='text'?18:95;
    const widths=tactical?[w,Math.min(w,90)]:[w,Math.min(w,90),40],heights=tactical?[h,45]:[h,Math.min(h,45),20];
    for(const width of [...new Set(widths)])for(const height of [...new Set(heights)])for(let y=margin;y+height<=size.h-margin;y+=2)for(let x=margin;x+width<=size.w-margin;x+=2){
      const b={...block,id,x,y,w:width,h:height};if(!d.blocks.some(a=>overlap(a,b)))return validate({...d,blocks:[...d.blocks,b]});
    }
    fail('No queda espacio libre. Reduce o retira un elemento.');
  }
  function edit(d,id,patch){d=validate(d);if(!d.blocks.some(b=>b.id===id))fail('Elemento no encontrado.');return validate({...d,blocks:d.blocks.map(b=>b.id===id?{...b,...patch,id:b.id,type:b.type}:b)});}
  function remove(d,id){d=validate(d);if(!d.blocks.some(b=>b.id===id))fail('Elemento no encontrado.');return validate({...d,blocks:d.blocks.filter(b=>b.id!==id)});}
  function read(){if(!store)fail('Almacenamiento local no disponible.');const raw=store.getItem(key);if(raw===null)return [];if(raw.length>500000)fail('Biblioteca demasiado grande.');const data=JSON.parse(raw);if(data?.schema!==1||!Array.isArray(data.items)||data.items.length>limit)fail('Biblioteca de composiciones inválida.');const rows=data.items.map(a=>({name:name(a.name),layout:validate(a.layout)}));if(new Set(rows.map(a=>a.name.toLocaleLowerCase('es'))).size!==rows.length)fail('Nombres duplicados.');return rows;}
  function save(n,d,replace=false){const rows=read(),label=name(n),i=rows.findIndex(a=>a.name.toLocaleLowerCase('es')===label.toLocaleLowerCase('es'));if(i>=0&&!replace)fail('Ya existe una composición con ese nombre.');if(i<0&&replace)fail('Composición no encontrada.');const row={name:label,layout:validate(d)};if(i>=0)rows[i]=row;else rows.push(row);if(rows.length>limit)fail('Máximo 30 composiciones.');const raw=JSON.stringify({schema:1,items:rows});if(raw.length>500000)fail('Biblioteca demasiado grande.');store.setItem(key,raw);return copy(row);}
  function drop(n){const rows=read(),label=name(n);if(!rows.some(a=>a.name===label))fail('Composición no encontrada.');store.setItem(key,JSON.stringify({schema:1,items:rows.filter(a=>a.name!==label)}));}
  return {empty,dimensions,validate,add,edit,remove,read,save,drop,fonts,colors};
}
function v21173CompositionHTML(layout,content,editing=false,esc){
  const landscape=layout.orientation==='landscape',w=landscape?297:210,h=landscape?210:297,mm=96/25.4;
  const blocks=layout.blocks.map(b=>{
    let body;
    if(b.type==='text')body=`<div class="vc173-text" style="font-family:${b.font};color:${b.color};font-size:${b.size}pt;text-align:${b.align};font-weight:${b.bold?'bold':'normal'};font-style:${b.italic?'italic':'normal'};text-decoration:${b.underline?'underline':'none'}">${esc(b.text)}</div>`;
    else {const item=content.get(b.id);if(!item||!Number.isFinite(item.height)||item.height<=0)throw Error('Análisis no disponible: '+b.label);const scale=Math.min(b.w*mm/1180,b.h*mm/item.height);body=`<div class="vc173-report-fit" style="width:1180px;height:${item.height}px;transform:scale(${scale})">${item.markup}</div>`;}
    return `<section class="vc173-block" data-block="${b.id}" style="left:${b.x}mm;top:${b.y}mm;width:${b.w}mm;height:${b.h}mm">${body}${editing?'<span class="vc173-grab" aria-hidden="true"></span><span class="vc173-resize" aria-hidden="true"></span>':''}</section>`;
  }).join('');
  return `<div class="vc173-page${editing?' vc173-editing':''}${editing&&layout.grid?' vc173-grid':''}" data-report-kind="composition" data-orientation="${layout.orientation}" style="width:${w}mm;height:${h}mm"><style>
  .vc173-page{position:relative;box-sizing:border-box;background:white;overflow:hidden;color:#15304e;margin:12px auto;font:12px Arial,sans-serif;box-shadow:0 1px 5px #789;isolation:isolate;flex:none}.vc173-page .vc173-block{position:absolute;box-sizing:border-box;overflow:hidden;margin:0;padding:0;border:0;background:transparent}.vc173-page .vc173-text{box-sizing:border-box;width:100%;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.15}.vc173-page .vc173-report-fit{position:absolute;left:0;top:0;transform-origin:top left;pointer-events:none}.vc173-page .vc173-report-fit>.v757-report{width:1180px!important}.vc173-grid{background-image:linear-gradient(to right,#dce5ef 1px,transparent 1px),linear-gradient(to bottom,#dce5ef 1px,transparent 1px);background-size:5mm 5mm}.vc173-editing:after{content:'';position:absolute;inset:8mm;border:1px dashed #a3b8cf;pointer-events:none}.vc173-editing .vc173-block{outline:1px solid #9db1c7;outline-offset:-1px}.vc173-editing .vc173-block[data-selected=true]{outline:2px solid #2167ae;outline-offset:-2px}.vc173-grab{position:absolute;inset:0;cursor:move;touch-action:none}.vc173-resize{position:absolute;bottom:0;right:0;width:13px;height:13px;background:#2167ae;cursor:nwse-resize;touch-action:none}.vc173-page:not(.vc173-editing){margin:0 auto}@media print{html,body{margin:0!important;padding:0!important;background:white!important}.vc173-page{margin:0!important;box-shadow:none;background:white!important;break-inside:avoid}.vc173-editing:after,.vc173-grab,.vc173-resize{display:none!important}.vc173-editing .vc173-block{outline:none!important}}
  </style>${blocks}</div>`;
}

/* V21.17.4 — One physical page plan for preview, printing and raster export. */
const v21174Paper=Object.freeze({portrait:{w:210,h:297},landscape:{w:297,h:210}});
function v21174Selection(value,count){
  if(!Number.isSafeInteger(count)||count<1||count>60)throw Error('Número de páginas inválido (1–60).');
  const text=String(value??'').trim();if(!text)return Array.from({length:count},(_,i)=>i);
  if(text.length>240)throw Error('Selección de páginas demasiado larga.');
  const selected=new Set();
  for(const token of text.split(',')){
    const match=/^\s*(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s*$/.exec(token);
    if(!match)throw Error('Indica páginas como 1-3,5.');
    const a=Number(match[1]),b=Number(match[2]??match[1]);
    if(a<1||b<a||b>count)throw Error(`Páginas fuera del intervalo 1–${count}.`);
    for(let n=a;n<=b;n++)selected.add(n-1);
  }
  return [...selected].sort((a,b)=>a-b);
}
function v21174Page(item,orientation='portrait'){
  const paper=v21174Paper[orientation];if(!paper)throw Error('Orientación inválida.');
  const mm=96/25.4,margin=8;
  if(!item||typeof item.markup!=='string'||!Number.isFinite(item.height)||item.height<=0)throw Error('Página no disponible.');
  const scale=Math.min((paper.w-2*margin)*mm/1180,(paper.h-2*margin)*mm/item.height);
  // Explicit physical geometry; no print-only rescaling or page cropping.
  return `<section class="vc174-paper" style="width:${paper.w}mm;height:${paper.h}mm"><style>.vc174-paper{position:relative;box-sizing:border-box;overflow:hidden;background:#fff;margin:0;padding:0;isolation:isolate}.vc174-paper .vc174-fit{position:absolute;left:8mm;top:8mm;width:1180px;transform-origin:top left}.vc174-paper .vc174-fit>.v757-report{width:1180px!important;max-width:none!important;margin:0!important}</style><div class="vc174-fit" style="height:${item.height}px;transform:scale(${scale})">${item.markup}</div></section>`;
}
async function v21174Measure(markup){
  // Measure in an isolated document, at the same width as the report renderer.
  const template=document.createElement('template');template.innerHTML=markup;
  for(const style of template.content.querySelectorAll('style'))style.textContent=style.textContent.replace(/@media\s+print\s*\{(?:[^{}]|\{[^{}]*\})*\}/g,'');
  const root=template.content.firstElementChild;
  if(!root?.classList.contains('v757-report'))throw Error('Formato de informe no reconocido.');
  const scope=root.classList.contains('official')?'official':root.dataset.reportKind==='p2'?'p2':root.dataset.reportKind==='tactical'?'tactical':'play';
  const wrapper=document.createElement('div');wrapper.className='vc174-scope-'+scope;wrapper.style.width='1180px';wrapper.appendChild(root);
  const clean=wrapper.outerHTML,measure=document.createElement('iframe');measure.setAttribute('sandbox','allow-same-origin');measure.setAttribute('aria-hidden','true');measure.tabIndex=-1;measure.style.cssText='position:fixed;left:-20000px;top:0;width:1180px;height:1200px;visibility:hidden;pointer-events:none';
  try{
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('No se pudo medir el análisis.')),5000);measure.addEventListener('load',()=>{clearTimeout(timer);resolve();},{once:true});measure.srcdoc='<!doctype html><meta charset="utf-8"><style>body{margin:0}</style>'+clean;document.body.appendChild(measure);});
    const doc=measure.contentDocument,scoped=doc?.querySelector('.vc174-scope-'+scope),report=scoped?.querySelector('.v757-report');
    if(!report)throw Error('Informe no disponible.');
    // Scope the trusted report styles before combining different report types.
    // Otherwise a generic selector such as .v757-report or .phase can alter
    // another page or the live application during rasterization.
    for(const style of scoped.querySelectorAll('style')){
      const rules=[...style.sheet.cssRules];
      if(rules.some(rule=>rule.type!==1))throw Error('Estilo de informe no compatible con la impresión.');
      style.textContent=rules.map(rule=>rule.selectorText.split(',').map(selector=>`:where(.vc174-scope-${scope}) ${selector.trim()}`).join(',')+'{'+rule.style.cssText+'}').join('\n');
    }
    const height=Math.ceil(report.getBoundingClientRect().height);
    if(!height||height>20000||report.scrollWidth>1181)throw Error('Tamaño de análisis no válido o contenido demasiado ancho.');
    return {markup:scoped.outerHTML,height};
  }finally{measure.remove();}
}
async function v21174Prepare(markup,split,measure=v21174Measure,isCurrent=()=>true){
  const template=document.createElement('template');template.innerHTML=markup;const root=template.content.firstElementChild;
  if(!root)throw Error('Informe vacío.');
  if(root.dataset.reportKind==='composition'){
    const orientation=root.dataset.orientation;if(!v21174Paper[orientation]||root.classList.contains('vc173-editing'))throw Error('Composición no preparada para exportar.');
    return {orientation,pages:[root.outerHTML]};
  }
  const parts=split(markup);if(!Array.isArray(parts)||!parts.length||parts.length>60)throw Error('El informe debe contener entre 1 y 60 páginas.');
  const pages=[];for(const part of parts){if(!isCurrent())throw Error('Vista previa sustituida.');pages.push(v21174Page(await measure(part)));}
  return {orientation:'portrait',pages};
}
function v21174Document(plan,indices,revision=0){
  if(!v21174Paper[plan.orientation]||!indices.length||indices.some(i=>!plan.pages[i]))throw Error('Páginas no disponibles.');
  const body=indices.map(i=>`<div class="vc174-sheet" data-page="${i+1}">${plan.pages[i]}</div>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Volley Coach · Informes</title><style>html,body{margin:0;padding:0;background:#e6edf5} @page{size:A4 ${plan.orientation};margin:0}.vc174-sheet{width:max-content;margin:12px auto;box-shadow:0 1px 5px #789}.vc174-sheet>.vc173-page{margin:0!important;box-shadow:none}@media print{html,body{background:white!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.vc174-sheet{margin:0!important;box-shadow:none;width:auto;break-inside:avoid;break-after:page}.vc174-sheet:last-child{break-after:auto}}</style></head><body data-report-revision="${revision}">${body}</body></html>`;
}
async function v21174Raster(plan,index,quality,canvas){
  const paper=v21174Paper[plan.orientation];if(!paper||!plan.pages[index]||![1.45,2,3].includes(quality))throw Error('Configuración de imagen inválida.');
  const result=await canvas(plan.pages[index],Math.ceil(paper.w*96/25.4),quality);
  if(!result||!result.width||!result.height||Math.abs(result.width/result.height-paper.w/paper.h)>0.008)throw Error('El motor de imagen no ha respetado las dimensiones A4.');
  return result;
}
async function v21174PDF(plan,indices,quality,canvas,download,filename,progress=()=>{}){
  if(!window.html2canvas||!window.jspdf?.jsPDF)throw Error('Motor PDF no disponible. Utiliza Imprimir o HTML.');
  if(!indices.length||indices.some(i=>!plan.pages[i]))throw Error('Páginas no disponibles.');
  const paper=v21174Paper[plan.orientation];if(!paper)throw Error('Orientación inválida.');
  const pdf=new window.jspdf.jsPDF({orientation:plan.orientation,unit:'mm',format:'a4',compress:true});
  for(let n=0;n<indices.length;n++){
    progress(n+1,indices.length);const image=await v21174Raster(plan,indices[n],quality,canvas);
    if(n)pdf.addPage();pdf.addImage(image.toDataURL('image/jpeg',.95),'JPEG',0,0,paper.w,paper.h,undefined,'FAST');
  }
  download(pdf,filename);
}

// Only unique, nonempty native match identities can be used for a report.
function v212013ReportMatches(matches){
  const rows=Array.isArray(matches)?matches:[],counts=new Map();
  const key=m=>typeof m?.id==='string'||typeof m?.id==='number'&&Number.isFinite(m.id)?String(m.id).trim():'',valid=rows.filter(m=>key(m)&&Array.isArray(m.sets));
  for(const m of rows){const id=key(m);if(id)counts.set(id,(counts.get(id)||0)+1);}
  return valid.filter(m=>counts.get(key(m))===1).map(m=>({id:key(m),match:m,label:[m.date,m.opponent||'Rival',m.competition].filter(Boolean).join(' · ')}));
}
function v212013ResolveReport(matches,id,fallback){
  const explicit=id!=null&&String(id).trim()!=='';
  const requested=explicit?String(id).trim():String(fallback?.()?.id??'').trim();
  return v212013ReportMatches(matches).find(row=>row.id===requested)?.match||null;
}
async function open(id,ctx){
  const {scoutArr,scoutSession,scoutExportMatch,esc,EQUIPOS,equipoActivo,v21170ReportHTML,v21172ReportPages,scoutSafeFilename,scoutDownloadBlob,v757DownloadJsPDF,v757Canvas,v20750EnsureReportLayout}=ctx;
  const m=v212013ResolveReport(scoutSession.scoutingMatches,id,()=>scoutExportMatch());
  if(!m){alert('No se encuentra un partido único con la referencia seleccionada.');return false;}
  const existing=document.getElementById('vc21170-match-report');
  if(existing?.open){if(existing.dataset.reportMatch!==String(m.id).trim()||existing.dataset.reportClub!==String(equipoActivo))alert('Hay otro informe abierto. Ciérralo o selecciona el partido dentro del centro de impresión.');existing.focus();return false;}if(existing)existing.remove();
  const snapshot=JSON.parse(JSON.stringify(m));
  const dialog=document.createElement('dialog');dialog.id='vc21170-match-report';dialog.dataset.reportMatch=String(m.id).trim();dialog.dataset.reportClub=String(equipoActivo);dialog.setAttribute('aria-labelledby','vc21170-title');
  dialog.innerHTML=`<header><div><h2 id="vc21170-title">Match Report</h2><p>${esc(EQUIPOS[equipoActivo]?.nombre||'Equipo')} · ${esc(snapshot.opponent||'Rival')} · ${esc(snapshot.date||'')}</p></div><button type="button" data-report="close" aria-label="Cerrar informe">×</button></header>
  <div class="vc212013-report-context"><label for="vc212013-report-match">Partido del informe</label><select id="vc212013-report-match" aria-label="Partido del informe">${v212013ReportMatches(scoutSession.scoutingMatches).map(row=>`<option value="${esc(row.id)}" ${row.match===m?'selected':''}>${esc(row.label)}</option>`).join('')}</select><button type="button" data-report="switch-match">Abrir partido</button><small>Vista previa de una instantánea. Cambiar de partido reinicia la selección de informe y páginas; las definiciones guardadas se conservan.</small></div>
  <nav class="vc172-tabs" aria-label="Herramientas de informes"><button type="button" data-report="single" aria-pressed="true">Informe individual</button><button type="button" data-report="sequence" aria-pressed="false">Print Sequence</button><button type="button" data-report="composition" aria-pressed="false">Print Composition</button></nav>
  <div class="vc21170-toolbar"><fieldset><legend>Tipo de informe</legend><select aria-label="Tipo de informe" data-report-kind>${Object.entries(v21175Kinds).map(([k,label])=>`<option value="${k}">${esc(label)}</option>`).join('')}</select><span data-tactical="single" hidden><label>Equipo <select data-report-team><option value="ours">Propio</option><option value="opponent">Rival</option></select></label><label>Configuración <select data-report-source></select></label></span></fieldset><fieldset><legend>Ámbito del informe</legend><label><input type="radio" name="vc21170-scope" value="all" checked> Partido completo</label><label><input type="radio" name="vc21170-scope" value="sets"> Sets seleccionados</label><div class="vc21170-sets">${scoutArr(snapshot.sets).map(s=>`<label><input type="checkbox" data-report-set="${esc(s.number)}" checked disabled> Set ${esc(s.number)}</label>`).join('')}</div></fieldset><div class="vc174-output"><label>Páginas <input data-output="range" aria-label="Páginas a exportar" placeholder="Todas · 1-3,5" maxlength="240" disabled></label><label>Calidad <select data-output="quality" aria-label="Calidad de imagen"><option value="1.45">Estándar</option><option value="2" selected>Alta</option><option value="3">Máxima</option></select></label><small data-output="count" aria-live="polite">Sin vista previa</small></div><div class="vc21170-actions"><button type="button" data-report="pdf" disabled>PDF</button><button type="button" data-report="jpeg" disabled>JPEG</button><button type="button" data-report="png" disabled>PNG</button><button type="button" data-report="html" disabled>HTML</button><button type="button" data-report="print" disabled>Imprimir</button></div></div>
  <section class="vc172-editor" hidden aria-label="Secuencias de impresión"><div class="vc172-columns"><section><h3>Secuencias guardadas</h3><select data-seq="list" size="5" aria-label="Secuencias guardadas"></select><div class="vc172-line"><input data-seq="name" maxlength="60" aria-label="Nombre de secuencia" placeholder="Nombre de secuencia"><button type="button" data-seq-action="new">Nueva</button><button type="button" data-seq-action="rename">Renombrar</button><button type="button" data-seq-action="delete">Eliminar</button></div></section><section><h3>Análisis de la secuencia · orden de impresión</h3><select data-seq="items" size="5" aria-label="Orden de impresión"></select><div class="vc172-line"><button type="button" data-seq-action="up">↑ Subir</button><button type="button" data-seq-action="down">↓ Bajar</button><button type="button" data-seq-action="remove">Retirar</button><button type="button" data-seq-action="preview">Vista previa</button></div></section></div><div class="vc172-library"><h3>Biblioteca de análisis</h3><div class="vc172-line"><select data-seq="analyses" aria-label="Análisis guardados"></select><button type="button" data-seq-action="add">Añadir a secuencia</button><button type="button" data-seq-action="deleteAnalysis">Eliminar análisis</button></div><div class="vc172-line"><input data-seq="analysisName" maxlength="60" aria-label="Nombre de análisis" placeholder="Nombre del análisis"><button type="button" data-seq-action="saveAnalysis">Guardar análisis seleccionado</button><small data-seq="scope"></small></div><small>Se guardan configuraciones, no resultados. Se recalculan con la instantánea del partido abierto.</small></div></section>
<section class="vc173-editor" hidden aria-label="Composición de impresión">
  <div class="vc173-library"><label>Composición <select data-comp="saved" aria-label="Composición guardada"></select></label><label>Nombre <input data-comp="name" maxlength="60" placeholder="Nombre de composición"></label><button type="button" data-comp-action="new">Nueva</button><button type="button" data-comp-action="open">Abrir</button><button type="button" data-comp-action="save">Guardar como</button><button type="button" data-comp-action="update">Actualizar</button><button type="button" data-comp-action="delete">Eliminar</button></div>
  <div class="vc173-tools"><label>Orientación <select data-comp="orientation"><option value="portrait">A4 vertical</option><option value="landscape">A4 horizontal</option></select></label><label><input type="checkbox" data-comp="grid" checked> Cuadrícula</label><button type="button" data-comp-action="undo">Deshacer</button><button type="button" data-comp-action="redo">Rehacer</button><span data-comp="count"></span></div>
  <div class="vc173-insert"><h3>Insertar análisis o texto</h3><div class="vc173-line"><label>Análisis <select data-comp="kind">${Object.entries(v21175Kinds).map(([k,label])=>`<option value="${k}">${esc(label)}</option>`).join('')}</select></label><span data-tactical="composition" hidden><label>Equipo <select data-comp="team"><option value="ours">Propio</option><option value="opponent">Rival</option></select></label><label>Configuración <select data-comp="source"></select></label></span><label>Sets <select data-comp="set"><option value="all">Todos</option>${scoutArr(snapshot.sets).map(s=>`<option value="${esc(s.number)}">Set ${esc(s.number)}</option>`).join('')}</select></label><label>Página <input data-comp="page" type="number" min="1" max="60" value="1"></label><button type="button" data-comp-action="addReport">Añadir análisis</button></div><div class="vc173-line"><label>Guardado <select data-comp="analysis"></select></label><button type="button" data-comp-action="addSaved">Insertar guardado</button><button type="button" data-comp-action="addText">Insertar texto</button></div></div>
  <div class="vc173-properties"><h3>Elemento seleccionado</h3><div class="vc173-line"><select data-comp="element" aria-label="Elemento seleccionado"></select><button type="button" data-comp-action="remove">Eliminar elemento</button></div><div class="vc173-geometry"><label>X (mm)<input type="number" data-comp="x" min="8"></label><label>Y (mm)<input type="number" data-comp="y" min="8"></label><label>Ancho (mm)<input type="number" data-comp="w" min="20"></label><label>Alto (mm)<input type="number" data-comp="h" min="10"></label></div><button type="button" data-comp-action="geometry">Aplicar posición y tamaño</button><div data-comp="textFields" hidden><label>Texto<textarea data-comp="text" maxlength="500" rows="3"></textarea></label><div class="vc173-line"><label>Fuente <select data-comp="font">${['Arial','Verdana','Georgia','Tahoma'].map(f=>`<option>${f}</option>`).join('')}</select></label><label>Tamaño <input type="number" data-comp="size" min="8" max="36"></label><label>Color <select data-comp="color"><option value="#15304e">Marino</option><option value="#163b66">Azul oscuro</option><option value="#2167ae">Azul eléctrico</option><option value="#000000">Negro</option><option value="#526c8c">Gris</option></select></label><label>Alineación <select data-comp="align"><option value="left">Izquierda</option><option value="center">Centro</option><option value="right">Derecha</option></select></label></div><div class="vc173-line"><label><input type="checkbox" data-comp="bold"> Negrita</label><label><input type="checkbox" data-comp="italic"> Cursiva</label><label><input type="checkbox" data-comp="underline"> Subrayado</label><button type="button" data-comp-action="text">Aplicar texto</button></div></div></div>
  <small>Arrastra los elementos o usa sus medidas. No se permiten solapamientos. Se guardan definiciones, no resultados del partido.</small>
</section>
  <p class="vc21170-status" role="status">Cargando informe…</p><iframe title="Vista previa del Match Report" sandbox="allow-same-origin allow-modals"></iframe>`;
  document.body.appendChild(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
  const frame=dialog.querySelector('iframe'),status=dialog.querySelector('[role=status]'),buttons=[...dialog.querySelectorAll('.vc21170-actions button')],checks=[...dialog.querySelectorAll('[data-report-set]')];
  const kindSelect=dialog.querySelector('[data-report-kind]');
  const editor=dialog.querySelector('.vc172-editor'),get=k=>editor.querySelector(`[data-seq="${k}"]`),scopeField=dialog.querySelector('.vc21170-toolbar fieldset:nth-child(2)'),kindField=kindSelect.closest('fieldset');
  let library;try{library=v21172Library(window.localStorage);}catch(_){library=v21172Library(null);}
  let api=null,markup='',filename='',busy=false,revision=0,mode='single',plan=null,previewReady=false;
  const range=dialog.querySelector('[data-output=range]'),quality=dialog.querySelector('[data-output=quality]'),pageCount=dialog.querySelector('[data-output=count]'),matchPicker=dialog.querySelector('#vc212013-report-match'),switchButton=dialog.querySelector('[data-report=switch-match]');
  function enable(on){
    previewReady=!!on;const pendingMatch=matchPicker.value!==dialog.dataset.reportMatch;matchPicker.disabled=busy;switchButton.disabled=busy||!pendingMatch;range.disabled=!plan||busy||!previewReady||pendingMatch;quality.disabled=busy||pendingMatch;let indices=[],error='';
    if(plan&&previewReady)try{indices=v21174Selection(range.value,plan.pages.length);}catch(e){error=e.message;}
    range.setAttribute('aria-invalid',String(!!error));pageCount.textContent=pendingMatch?'Abre el partido seleccionado antes de exportar.':error||(plan&&previewReady?`${indices.length}/${plan.pages.length} páginas${indices.length>1?' · Imagen: elige una página':''}`:'Sin vista previa');
    for(const b of buttons)b.disabled=!previewReady||busy||pendingMatch||!indices.length||(['jpeg','png'].includes(b.dataset.report)&&indices.length!==1);
  }
  range.addEventListener('input',()=>enable(previewReady));
  matchPicker.addEventListener('change',()=>enable(previewReady));enable(false);
  async function preparePreview(body,rev){
    try{const next=await v21174Prepare(body,m=>v21175Pages(m,v21172ReportPages),v21174Measure,()=>rev===revision&&dialog.isConnected);if(rev!==revision||!dialog.isConnected)return;
      plan=next;range.value='';frame.srcdoc=v21174Document(plan,v21174Selection('',plan.pages.length),rev);
    }catch(e){if(rev===revision&&dialog.isConnected){plan=null;markup='';enable(false);status.textContent=e.message;}}
  }
  const selectedScope=()=>dialog.querySelector('[name=vc21170-scope]:checked').value==='all'?null:checks.filter(c=>c.checked).map(c=>Number(c.dataset.reportSet));
  const scopeText=sets=>sets===null?'Partido completo':'Sets '+sets.join(', ');
  function options(select,rows,preferred){select.replaceChildren(...rows.map(([value,label])=>{const opt=document.createElement('option');opt.value=value;opt.textContent=label;return opt;}));if(rows.some(r=>r[0]===preferred))select.value=preferred;else if(rows.length)select.selectedIndex=0;}
  const reportTeam=dialog.querySelector('[data-report-team]'),reportSource=dialog.querySelector('[data-report-source]');
  let singleSources=[],compSources=[];
  function updateSources(kind,select,container){
    const tactical=v21175Tactical(kind);container.hidden=!tactical;if(!tactical)return [];
    const previous=select.value;options(select,[],'');const rows=v21175Sources(kind);options(select,rows.map(r=>[r.key,r.label]),previous);return rows;
  }
  function definition(kind,team,source,rows){if(!v21175Tactical(kind))return {};const row=rows.find(r=>r.key===source);if(!row)throw Error('Selecciona una configuración de análisis válida.');return v21175Definition(kind,{team,parameters:row.parameters,sourceLabel:row.label});}
  function reportMarkup(a,token,scoped=api.scopeMatch(snapshot,a.sets)){return v21175Tactical(a.kind)?v21175Markup(a.kind,a,scoped,scopeText(a.sets),token,esc):v21170ReportHTML(scoped,scopeText(a.sets),a.kind);}
  function refreshSingleSources(){singleSources=[];singleSources=updateSources(kindSelect.value,reportSource,dialog.querySelector('[data-tactical=single]'));}
  function refreshCompSources(){compSources=[];compSources=updateSources(cf('kind').value,cf('source'),compEditor.querySelector('[data-tactical=composition]'));}
  function invalidate(){markup='';plan=null;revision++;range.value='';enable(false);frame.srcdoc='';}
  function refreshLibrary(preferred=get('list').value,item=get('items').value,analysis=get('analyses').value){
    const d=library.read();options(get('list'),d.sequences.map(q=>[q.name,q.name]),preferred);const q=d.sequences.find(x=>x.name===get('list').value);get('name').value=q?.name||'';
    options(get('items'),(q?.items||[]).map((n,i)=>{const a=d.analyses.find(x=>x.name===n);return [n,`${i+1}. ${n} · ${library.kinds[a.kind]} · ${scopeText(a.sets)}`];}),item);
    options(get('analyses'),d.analyses.map(a=>[a.name,`${a.name} · ${library.kinds[a.kind]} · ${scopeText(a.sets)}`]),analysis);
    get('scope').textContent=library.kinds[kindSelect.value]+' · '+scopeText(selectedScope())+(v21175Tactical(kindSelect.value)?' · '+(reportTeam.value==='ours'?'Propio':'Rival')+' · '+(reportSource.selectedOptions[0]?.textContent||''):'');
    const i=q?.items.indexOf(get('items').value)??-1;
    for(const b of editor.querySelectorAll('[data-seq-action]')){const a=b.dataset.seqAction;b.disabled=busy||!api||(['rename','delete','add','preview','remove','up','down'].includes(a)&&!q)||(a==='add'&&(!get('analyses').value||q?.items.includes(get('analyses').value)))||(a==='deleteAnalysis'&&!get('analyses').value)||(a==='preview'&&!q?.items.length)||(['remove','up','down'].includes(a)&&i<0)||(a==='up'&&i===0)||(a==='down'&&i===q?.items.length-1);}
  }
  function previewSequence(){
    invalidate();const d=library.read(),q=d.sequences.find(x=>x.name===get('list').value);if(!q?.items.length)throw Error('Añade al menos un análisis guardado.');
    const pages=[];for(const [index,n] of q.items.entries()){const a=d.analyses.find(x=>x.name===n);let body;try{body=reportMarkup(a,'seq-'+index);}catch(e){throw Error(n+': '+e.message);}for(const page of v21175Pages(body,v21172ReportPages)){pages.push(`<section class="vc172-page">${page}</section>`);if(pages.length>60)throw Error('Máximo 60 páginas por secuencia. Divide el informe.');}}
    markup=`<div class="vc172-document" data-report-kind="sequence">${pages.join('')}</div>`;filename=scoutSafeFilename(`${snapshot.date||'partido'}_${q.name}_Print_Sequence`);void preparePreview(markup,revision);status.textContent=`${q.name} · ${q.items.length} análisis · ${pages.length} páginas previstas · Instantánea`;
  }
  const compEditor=dialog.querySelector('.vc173-editor'),cf=k=>compEditor.querySelector(`[data-comp="${k}"]`);
  let compModel;try{compModel=v21173CompositionModel(window.localStorage);}catch(_){compModel=v21173CompositionModel(null);}
  let composition=compModel.empty(),selectedBlock=null,compName='',compDirty=false,undo=[],redo=[],compCache=new Map(),compTicket=0;
  const currentBlock=()=>composition.blocks.find(b=>b.id===selectedBlock);
  const compLabel=b=>b.type==='text'?(b.text.trim().slice(0,35)||'Texto'):b.label+(b.page>1?' · pág. '+b.page:'');
  function compStatus(message){status.textContent=message;}
  function compOptions(){
    const selected=cf('saved').value,analysis=cf('analysis').value;
    try{options(cf('saved'),[['','Seleccionar…'],...compModel.read().map(r=>[r.name,r.name])],selected||compName);}catch(e){options(cf('saved'),[['','Biblioteca no disponible']],'');compStatus(e.message);}
    try{options(cf('analysis'),[['','Seleccionar…'],...library.read().analyses.map(a=>[a.name,a.name+' · '+scopeText(a.sets)])],analysis);}catch(e){options(cf('analysis'),[['','Biblioteca no disponible']],'');compStatus(e.message);}
  }
  function compFields(){
    const b=currentBlock();cf('orientation').value=composition.orientation;cf('grid').checked=composition.grid;cf('count').textContent=`${composition.blocks.length}/12 elementos${compDirty?' · Sin guardar':''}`;
    options(cf('element'),[['','Seleccionar…'],...composition.blocks.map(x=>[String(x.id),compLabel(x)])],b?String(b.id):'');
    for(const k of ['x','y','w','h']){cf(k).value=b?.[k]??'';cf(k).disabled=!b;}
    cf('textFields').hidden=b?.type!=='text';if(b?.type==='text'){for(const k of ['text','font','size','color','align'])cf(k).value=b[k];for(const k of ['bold','italic','underline'])cf(k).checked=b[k];}
    for(const button of compEditor.querySelectorAll('[data-comp-action]')){const a=button.dataset.compAction;button.disabled=busy||(['geometry','remove'].includes(a)&&!b)||(a==='text'&&b?.type!=='text')||(a==='undo'&&!undo.length)||(a==='redo'&&!redo.length)||(['open','delete'].includes(a)&&!cf('saved').value)||(a==='update'&&!compName)||(a==='addSaved'&&!cf('analysis').value);}
    const doc=frame.contentDocument;if(doc?.querySelector('.vc173-editing'))for(const el of doc.querySelectorAll('[data-block]'))el.dataset.selected=String(Number(el.dataset.block)===selectedBlock);
  }
  function compCommit(next,id=selectedBlock){
    next=compModel.validate(next);if(JSON.stringify(next)===JSON.stringify(composition))return;
    undo.push(composition);if(undo.length>40)undo.shift();redo=[];composition=next;selectedBlock=composition.blocks.some(b=>b.id===id)?id:null;compDirty=true;compFields();void renderComposition();
  }
  function compReset(next,name=''){composition=compModel.validate(next);compName=name;compDirty=false;undo=[];redo=[];selectedBlock=null;cf('name').value=name;compOptions();compFields();void renderComposition();}
  const confirmDiscard=()=>!compDirty||window.confirm('Hay cambios sin guardar en la composición. ¿Descartarlos?');
  async function compContent(b){
    const key=JSON.stringify([b.id,b.kind,b.sets,b.page,b.team,b.parameters,b.sourceLabel]);if(compCache.has(key))return compCache.get(key);
    const pages=v21175Pages(reportMarkup(b,'block-'+b.id),v21172ReportPages);if(b.page>pages.length)throw Error(`${b.label}: página ${b.page} no disponible (1–${pages.length}).`);
    const result=await v21174Measure(pages[b.page-1]);if(compCache.size>=24)compCache.delete(compCache.keys().next().value);compCache.set(key,result);return result;
  }
  async function renderComposition(){
    const ticket=++compTicket,layout=composition;markup='';plan=null;revision++;range.value='';enable(false);const rev=revision;
    compStatus('Preparando composición…');
    try{const content=new Map();for(const b of layout.blocks){if(b.type==='report')content.set(b.id,await compContent(b));if(ticket!==compTicket||mode!=='composition'||!dialog.isConnected)return;}
      if(ticket!==compTicket||mode!=='composition'||!dialog.isConnected)return;
      const page=v21173CompositionHTML(layout,content,false,esc);markup=layout.blocks.length?page:'';const nextPlan=markup?await v21174Prepare(markup,v21172ReportPages):null;if(ticket!==compTicket||mode!=='composition'||!dialog.isConnected)return;plan=nextPlan;filename=scoutSafeFilename(`${snapshot.date||'partido'}_${compName||'Composicion'}_Print_Composition`);
      frame.srcdoc=html(v21173CompositionHTML(layout,content,true,esc),rev);compStatus(`${layout.orientation==='portrait'?'A4 vertical':'A4 horizontal'} · ${layout.blocks.length} elementos · Instantánea${compDirty?' · Sin guardar':''}`);
    }catch(e){if(ticket===compTicket&&mode==='composition'){markup='';plan=null;enable(false);frame.srcdoc=html(v21173CompositionHTML({...layout,blocks:[]},new Map(),true,esc),rev);compStatus(e.message);}}
  }
  function compBindFrame(){
    const doc=frame.contentDocument,page=doc?.querySelector('.vc173-editing');if(!page)return false;
    compFields();let valid=true;for(const el of page.querySelectorAll('.vc173-text'))if(el.scrollHeight>el.parentElement.clientHeight+1||el.scrollWidth>el.parentElement.clientWidth+1){valid=false;el.parentElement.style.outline='2px solid #b45309';}
    if(!valid)compStatus('Hay texto que no cabe. Aumenta el tamaño del elemento o reduce la fuente antes de exportar.');
    page.addEventListener('pointerdown',e=>{
      if(busy||e.button!==0)return;const el=e.target.closest('[data-block]');if(!el)return;const id=Number(el.dataset.block),b=composition.blocks.find(x=>x.id===id);if(!b)return;e.preventDefault();selectedBlock=id;compFields();const resize=e.target.classList.contains('vc173-resize'),size=compModel.dimensions(composition.orientation),rect=page.getBoundingClientRect(),sx=rect.width/size.w,sy=rect.height/size.h,startX=e.clientX,startY=e.clientY;let patch=null;
      const move=ev=>{const dx=Math.round((ev.clientX-startX)/sx),dy=Math.round((ev.clientY-startY)/sy);patch=resize?{w:b.w+dx,h:b.h+dy}:{x:b.x+dx,y:b.y+dy};try{compModel.edit(composition,id,patch);el.style.outlineColor='#2167ae';for(const [k,v] of Object.entries(patch))el.style[({x:'left',y:'top',w:'width',h:'height'})[k]]=v+'mm';}catch(_){el.style.outlineColor='#b45309';}};
      const cleanup=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',finish);el.removeEventListener('pointercancel',cancel);el.removeEventListener('lostpointercapture',cancel);};
      const cancel=()=>{cleanup();void renderComposition();};const finish=()=>{cleanup();if(!patch)return;try{compCommit(compModel.edit(composition,id,patch),id);}catch(err){void renderComposition();compStatus(err.message);}};
      el.addEventListener('pointermove',move);el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',cancel);el.addEventListener('lostpointercapture',cancel);el.setPointerCapture(e.pointerId);
    });return valid;
  }
  async function compAction(action){
    if(busy||!api)return;try{
      const b=currentBlock(),id=b?.id;
      if(action==='new'){if(confirmDiscard())compReset(compModel.empty());return;}
      if(action==='open'){const row=compModel.read().find(r=>r.name===cf('saved').value);if(!row)throw Error('Selecciona una composición.');if(confirmDiscard())compReset(row.layout,row.name);return;}
      if(action==='save'||action==='update'){const row=compModel.save(action==='update'?compName:cf('name').value,composition,action==='update');compName=row.name;compDirty=false;cf('name').value=row.name;compOptions();cf('saved').value=row.name;compFields();compStatus('Composición guardada · '+row.name);return;}
      if(action==='delete'){const name=cf('saved').value;if(name&&window.confirm('¿Eliminar la composición guardada?')){compModel.drop(name);if(compName===name){compName='';compDirty=true;cf('name').value='';}compOptions();compFields();}return;}
      if(action==='undo'||action==='redo'){const from=action==='undo'?undo:redo,to=action==='undo'?redo:undo;if(from.length){to.push(composition);composition=from.pop();selectedBlock=null;compDirty=true;compFields();void renderComposition();}return;}
      if(action==='addText'){const next=compModel.add(composition,{type:'text',text:'Nuevo texto',font:'Arial',color:'#15304e',size:14,align:'left',bold:false,italic:false,underline:false});compCommit(next,next.blocks.at(-1).id);return;}
      if(action==='addReport'||action==='addSaved'){
        const saved=action==='addSaved'?library.read().analyses.find(a=>a.name===cf('analysis').value):null;if(action==='addSaved'&&!saved)throw Error('Selecciona un análisis guardado.');
        const kind=saved?.kind||cf('kind').value,sets=saved?saved.sets:cf('set').value==='all'?null:[Number(cf('set').value)],page=Number(cf('page').value),label=saved?.name||library.kinds[kind];
        const block={type:'report',kind,sets,page,label,...(saved?v21175Definition(kind,saved):definition(kind,cf('team').value,cf('source').value,compSources))};const next=compModel.add(composition,block);const candidate=next.blocks.at(-1);const original=composition,ticket=compTicket;await compContent(candidate);if(mode!=='composition'||composition!==original||ticket!==compTicket||!dialog.isConnected)return;compCommit(next,candidate.id);return;
      }
      if(!b)throw Error('Selecciona un elemento.');
      if(action==='remove'){compCommit(compModel.remove(composition,id),null);return;}
      if(action==='geometry'){const patch=Object.fromEntries(['x','y','w','h'].map(k=>[k,cf(k).value===''?NaN:Number(cf(k).value)]));compCommit(compModel.edit(composition,id,patch),id);return;}
      if(action==='text'&&b.type==='text'){const patch=Object.fromEntries(['text','font','color','align'].map(k=>[k,cf(k).value]));patch.size=Number(cf('size').value);for(const k of ['bold','italic','underline'])patch[k]=cf(k).checked;compCommit(compModel.edit(composition,id,patch),id);}
    }catch(e){compStatus(String(e?.message||e));}
  }
  compEditor.addEventListener('change',e=>{if(busy)return;const key=e.target.dataset.comp;try{if(key==='orientation'||key==='grid')compCommit({...composition,[key]:key==='grid'?cf(key).checked:cf(key).value});else if(key==='element'){selectedBlock=Number(cf(key).value)||null;compFields();}else if(key==='kind'){refreshCompSources();cf('page').value='1';}else if(['saved','analysis'].includes(key))compFields();}catch(err){compFields();compStatus(err.message);}});
  dialog.addEventListener('cancel',e=>{if(busy||!confirmDiscard())e.preventDefault();});

  function switchMode(next){mode=next;dialog.dataset.reportMode=mode;compTicket++;invalidate();editor.hidden=mode!=='sequence';compEditor.hidden=mode!=='composition';scopeField.hidden=kindField.hidden=mode!=='single';dialog.querySelector('#vc21170-title').textContent=({single:'Match Report',sequence:'Print Sequence',composition:'Print Composition'})[mode];for(const b of dialog.querySelectorAll('.vc172-tabs button'))b.setAttribute('aria-pressed',String(b.dataset.report===mode));if(mode==='single'){try{refreshSingleSources();render();}catch(e){status.textContent=e.message;}}else if(mode==='composition'){try{refreshCompSources();}catch(e){compStatus(e.message);}compOptions();compFields();void renderComposition();}else{try{refreshLibrary();status.textContent='Selecciona una secuencia y pulsa Vista previa.';}catch(e){status.textContent=e.message;}}}

  const html=(body,version=0)=>v21174Document({orientation:composition.orientation,pages:[body]},[0],version);
  function render(){
    const all=dialog.querySelector('[name=vc21170-scope]:checked').value==='all';checks.forEach(c=>c.disabled=all||busy);
    invalidate();if(!api)return;
    try{
      const selected=all?null:checks.filter(c=>c.checked).map(c=>Number(c.dataset.reportSet));
      const scoped=api.scopeMatch(snapshot,selected),label=all?'Partido completo':'Sets '+scoped.sets.map(s=>s.number).join(', ');
      const kind=kindSelect.value;markup=reportMarkup({kind,sets:selected,...definition(kind,reportTeam.value,reportSource.value,singleSources)},'single',scoped);filename=scoutSafeFilename(`${snapshot.date||'partido'}_${snapshot.opponent||'rival'}_${v21175Kinds[kind]}_${all?'completo':scoped.sets.map(s=>s.number).join('-')}`);
      void preparePreview(markup,revision);status.textContent=label+' · '+scoped.sets.length+' sets · '+scoped.sets.reduce((n,s)=>n+s.rallies.length,0)+' rallies cerrados · Instantánea';
    }catch(error){status.textContent=String(error?.message||error);}
  }
  frame.addEventListener('load',()=>{const current=frame.contentDocument?.body?.dataset.reportRevision===String(revision);if(!current)return;if(mode==='composition'){const valid=compBindFrame();enable(!!markup&&valid);}else enable(!!plan&&!!frame.contentDocument?.querySelector('.vc174-sheet'));});
  dialog.addEventListener('change',event=>{if(busy||event.target===matchPicker||event.target.closest('.vc174-output'))return;if(mode==='single'){try{if(event.target===kindSelect)refreshSingleSources();render();}catch(e){invalidate();status.textContent=e.message;}return;}if(mode==='composition'||!editor.contains(event.target))return;if(event.target===get('list')){invalidate();status.textContent='Pulsa Vista previa para generar la secuencia.';}if(event.target.tagName==='SELECT')try{refreshLibrary();}catch(e){status.textContent=e.message;}});
  dialog.addEventListener('click',async event=>{
    const button=event.target.closest('button'),action=button?.dataset.report,seq=button?.dataset.seqAction,comp=button?.dataset.compAction;
    if(comp){void compAction(comp);return;}
    if(seq){if(busy||!api)return;try{const current=get('list').value,item=get('items').value,analysis=get('analyses').value;
      if(seq==='preview'){previewSequence();return;}
      if(seq==='saveAnalysis'){const sets=selectedScope();api.scopeMatch(snapshot,sets);library.change(seq,{name:get('analysisName').value,kind:kindSelect.value,sets,...definition(kindSelect.value,reportTeam.value,reportSource.value,singleSources)});refreshLibrary(current,item,get('analysisName').value.trim().normalize('NFC'));get('analysisName').value='';}
      else if(seq==='deleteAnalysis'){library.change(seq,{name:analysis});refreshLibrary(current,item);}
      else if(seq==='new'){const n=get('name').value;library.change(seq,{name:n});refreshLibrary(n.trim().normalize('NFC'));}
      else if(seq==='rename'){const n=get('name').value;library.change(seq,{name:current,next:n});refreshLibrary(n.trim().normalize('NFC'),item);}
      else if(seq==='delete'){if(!window.confirm('¿Eliminar esta secuencia? Los análisis guardados se conservan.'))return;library.change(seq,{name:current});refreshLibrary();}
      else {library.change(seq,{name:current,item:seq==='add'?analysis:item});refreshLibrary(current,seq==='add'?analysis:item);}
      invalidate();status.textContent='Biblioteca actualizada. Pulsa Vista previa para generar la secuencia.';
    }catch(e){status.textContent=String(e?.message||e);}return;}
    if(!action)return;if(['single','sequence','composition'].includes(action)){if(!busy&&api&&mode!==action)switchMode(action);return;}
    if(action==='close'){if(!busy&&confirmDiscard()){dialog.close();dialog.remove();}return;}
    if(action==='switch-match'){
      if(busy)return;
      const next=matchPicker.value;
      if(!v212013ResolveReport(scoutSession.scoutingMatches,next)){status.textContent='El partido ya no está disponible o su referencia es ambigua.';return;}
      if(next===dialog.dataset.reportMatch){status.textContent='Este partido ya está abierto. Cierra y vuelve a abrir el informe para actualizar su instantánea.';return;}
      if(!confirmDiscard())return;
      dialog.close();dialog.remove();await open(next,ctx);return;
    }
    if(!plan||!previewReady||busy||button.disabled)return;
    const output=plan,indices=v21174Selection(range.value,output.pages.length),scale=Number(quality.value);
    const suffix=indices.length===output.pages.length?'':`_p${indices.map(i=>i+1).join('-')}`;
    const base=filename+suffix;
    if(action==='html'){scoutDownloadBlob(v21174Document(output,indices),'text/html;charset=utf-8',base+'.html');return;}
    busy=true;kindSelect.disabled=true;editor.inert=true;compEditor.inert=true;enable(false);dialog.querySelectorAll('[name=vc21170-scope]').forEach(x=>x.disabled=true);checks.forEach(x=>x.disabled=true);
    try{
      if(action==='print'){
        // Print the clean export document, never the editable composition iframe.
        const printFrame=document.createElement('iframe');printFrame.title='Documento de impresión';printFrame.setAttribute('sandbox','allow-same-origin allow-modals');printFrame.style.cssText='position:fixed;left:-20000px;top:0;width:1180px;height:1200px;pointer-events:none';
        try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('No se pudo preparar la impresión.')),5000);printFrame.addEventListener('load',()=>{clearTimeout(timer);resolve();},{once:true});printFrame.srcdoc=v21174Document(output,indices);document.body.appendChild(printFrame);});
          printFrame.contentWindow.focus();printFrame.contentWindow.print();status.textContent='Documento enviado al diálogo de impresión.';
        }finally{printFrame.remove();}
      }else if(action==='pdf'){
        await v21174PDF(output,indices,scale,v757Canvas,v757DownloadJsPDF,base+'.pdf',(n,total)=>status.textContent=`Generando PDF · ${n}/${total} páginas…`);status.textContent='PDF generado.';
      }else if(action==='jpeg'||action==='png'){
        if(!window.html2canvas)throw Error('Motor de imagen no disponible. Utiliza HTML o Imprimir.');
        const image=await v21174Raster(output,indices[0],scale,v757Canvas),type=action==='png'?'image/png':'image/jpeg';
        const blob=await new Promise(resolve=>image.toBlob(resolve,type,.95));if(!blob)throw Error('No se pudo crear la imagen.');
        scoutDownloadBlob(blob,type,base+(action==='png'?'.png':'.jpg'));status.textContent='Imagen generada.';
      }
    }catch(error){status.textContent='Exportación: '+String(error?.message||error);}
    finally{busy=false;editor.inert=false;compEditor.inert=false;kindSelect.disabled=false;dialog.querySelectorAll('[name=vc21170-scope]').forEach(x=>x.disabled=false);const all=dialog.querySelector('[name=vc21170-scope]:checked').value==='all';checks.forEach(x=>x.disabled=all);enable(!!plan);if(mode==='composition')compFields();}
  });
  try{api=await v20750EnsureReportLayout();if(typeof api.scopeMatch!=='function')throw Error('Recarga Volley Coach para actualizar el módulo de informes.');if(dialog.isConnected){refreshSingleSources();render();}}
  catch(error){status.textContent=String(error?.message||error);}
  return false;
}
window.VC_PRINT_WORKSPACE_21173=Object.freeze({open,matchChoices:v212013ReportMatches,resolveMatch:v212013ResolveReport,analysisKinds:v21175Kinds,analysisDefinition:v21175Definition,analysisSources:v21175Sources,analysisResult:v21175Analysis,analysisMarkup:v21175Markup,analysisPages:v21175Pages,library:v21172Library,compositionModel:v21173CompositionModel,compositionHTML:v21173CompositionHTML,prepare:v21174Prepare,selection:v21174Selection,document:v21174Document,page:v21174Page,raster:v21174Raster,savePDF:v21174PDF});
})();
/* VC21173_PRINT_WORKSPACE_END */
/* VC2078_SCOUT_REPORT_LAYOUT_BEGIN: exact V7.5.7 HTML bodies, read-only. */
;(()=>{
"use strict";
/* VC20752_SHARED_RATES_BEGIN */
function roundWholePercent(n, d, order = 'divide-first') {
    return Math.round(order === 'multiply-first' ? n * 100 / d : n / d * 100);
}
function attackNetPoints(kills, errors, blocked) { return kills - errors - blocked; }
/* VC20752_SHARED_RATES_END */
/** Report selection is independent of the global analysis filters. */
function scopeMatch(match,selection=null){
 if(!match||!Array.isArray(match.sets))throw Error('Partido no disponible');
 const numbers=match.sets.map(s=>Number(s?.number));
 if(numbers.some(n=>!Number.isSafeInteger(n)||n<1)||new Set(numbers).size!==numbers.length)throw Error('Numeración de sets no válida');
 const closed=s=>({...s,rallies:(Array.isArray(s.rallies)?s.rallies:[]).filter(r=>r?.winner==='ours'||r?.winner==='opponent')});
 if(selection===null)return {...match,sets:match.sets.map(closed),liveRally:null};
 if(!Array.isArray(selection)||!selection.length||selection.some(n=>!Number.isSafeInteger(n)||!numbers.includes(n)))throw Error('Selecciona al menos un set válido');
 const chosen=new Set(selection),sets=match.sets.filter(s=>chosen.has(Number(s.number))).map(closed);
 const first=sets[0],last=sets[sets.length-1];
 const lineup=first?.rallies?.[0]?.lineupBefore||match.workflow?.setLineups?.[String(first.number)]?.lineup||{ours:{},opponent:{}};
 return {...match,sets,currentSet:last.number,lineup,liveRally:null};
}
/* V21.17.1 — report-specific grades, using native player counts and historical lineups.
 * DV4 handbook 9.7.1.1. Unspecified legal evaluation weights contribute zero;
 * unknown evaluations do not receive a grade. No current lineup is backdated. */
const REPORT_GRADE_WEIGHTS=Object.freeze({S:{'=':0,'-':4,'+':7,'/':8,'#':10},R:{'=':-3,'/':-3,'-':-1,'+':7,'#':10},A:{'=':0,'/':0,'-':5,'+':5,'#':10}});
function reportWeightedGrade(stat,teamTotal,skill,minimum,floor=true,strict=false){
 const total=stat?.total||0,weights=REPORT_GRADE_WEIGHTS[skill];
 if(!weights||!total||!teamTotal||(strict?total*100<=teamTotal*minimum:total*100<teamTotal*minimum))return null;
 const evals=stat.evals||{},valid=['#','+','!','-','/','='];
 if(valid.reduce((n,k)=>n+(evals[k]||0),0)!==total)return null;
 const raw=valid.reduce((n,k)=>n+(evals[k]||0)*(weights[k]??0),0)/total;
 return floor?Math.max(5.5,raw):raw;
}
function reportGradeContext(m,team,rows,keyOf){
 const played=new Map(),setterAttacks=new Map(),setterKeys=new Set(),positions=['p1','p2','p3','p4','p5','p6'];
 const keyFor=value=>team==='ours'?(Number(value)>0?keyOf({team,playerId:Number(value)}):null):(String(value||'').trim()?keyOf({team,playerLabel:String(value).trim()}):null);
 const mark=(key,n)=>{if(!key)return;if(!played.has(key))played.set(key,new Set());played.get(key).add(n);};
 for(const a of rows)mark(keyOf(a),Number(a.set));
 for(const set of m.sets||[]){
  for(const rally of set.rallies||[]){
   const lineup=rally.lineupBefore?.[team]||{},roles=rally.lineupRolesBefore?.[team]||{};
   const setters=positions.filter(p=>/^(colocador(?:a)?|coloc|setter|s)$/i.test(String(roles[p]||'').trim())).map(p=>keyFor(lineup[p])).filter(Boolean);
   for(const p of positions)mark(keyFor(lineup[p]),Number(set.number));
   for(const key of setters)setterKeys.add(key);
   if(setters.length!==1)continue;
   // First attack in the reception possession only; never attribute a transition attack.
   const actions=rally.actions||[];let reception=false;
   for(const a of actions){
    if(a.team!==team){if(reception)break;continue;}
    if(a.skill==='R'){reception=['#','+'].includes(a.evaluation);if(!reception)break;continue;}
    if(a.skill==='A'){if(reception){const key=setters[0],stat=setterAttacks.get(key)||{total:0,evals:{}};stat.total++;stat.evals[a.evaluation]=(stat.evals[a.evaluation]||0)+1;setterAttacks.set(key,stat);}break;}
   }
  }
 }
 const totals=Object.fromEntries(['S','R','A'].map(skill=>[skill,rows.filter(a=>a.skill===skill).length]));
 return {played,setterAttacks,setterKeys,totals};
}
function reportPlayerGrade(st,context){
 const {totals,played,setterAttacks,setterKeys}=context,skills=st.skills||{};
 const S=reportWeightedGrade(skills.S,totals.S,'S',5),R=reportWeightedGrade(skills.R,totals.R,'R',12),A=reportWeightedGrade(skills.A,totals.A,'A',7);
 const sets=played.get(st.key)?.size||0,blocks=skills.B?.evals?.['#']||0;
 const B=!sets?null:blocks>=sets?8.5:blocks*10>=sets*8?8:blocks*2>=sets?7:null;
 const setter=setterKeys.has(st.key),C=setter?reportWeightedGrade(setterAttacks.get(st.key),totals.A,'A',30,false,true):null;
 const grades=[S,R,A,B,C].filter(v=>v!==null);
 return {S,R,A,B,C,sets,final:grades.length?grades.reduce((n,v)=>n+v,0)/grades.length:null,setter};
}
/* P2 and Play by Play share the report scope and native point attribution. */
function reportAdvancedHTML(m,ctx,kind){
 const h=v2079CreateReportHelpers(ctx),safe=h.v757Safe,teams=['ours','opponent'],names=[ctx.EQUIPOS[ctx.equipoActivo].nombre,m.opponent||'Rival'];
 const title=kind==='p2'?'FIVB P2 · Rendimiento de equipos y jugadores':'PLAY BY PLAY · Evolución del marcador';
 const heading=`<header class="vc171-head"><div><h1>${safe(title)}</h1><p>${safe(m.competition||'')} · ${safe(m.date||'')} · ${safe(ctx.reportOptions.scopeLabel)}</p></div><b>VOLLEY COACH</b></header>`;
 const score=`<table class="vc171-score"><thead><tr><th>Equipo</th>${m.sets.map(s=>`<th>Set ${safe(s.number)}</th>`).join('')}<th>Sets ganados</th><th>Puntos</th></tr></thead><tbody>${teams.map((team,i)=>{const field=i?'scoreOpponent':'scoreUs',values=m.sets.map(s=>s[field]);return `<tr><th>${safe(names[i])}</th>${values.map(v=>`<td>${safe(v??'—')}</td>`).join('')}<td>${m.sets.filter(s=>s.finished&&s.winner===team).length}</td><td>${values.every(v=>Number.isSafeInteger(v)&&v>=0)?values.reduce((a,b)=>a+b,0):'—'}</td></tr>`;}).join('')}</tbody></table>`;
 const data=teams.map(team=>{const rows=h.v757Rows(m,team),impact=h.v757Impact(m,team),players=h.v757PlayerStats(m,team);return {rows,impact,players};});
 const style=`<style>.v757-report.vc171-report{box-sizing:border-box;width:1180px;padding:24px;background:#fff;color:#15304e;font:13px Arial,sans-serif}.vc171-report h1{font-size:23px;margin:0}.vc171-report h2{font-size:15px;margin:14px 0 5px;padding:7px;background:#163b66;color:white}.vc171-report p{margin:5px 0 10px}.vc171-head{display:flex;justify-content:space-between;align-items:start;gap:12px;border-bottom:2px solid #163b66;margin-bottom:12px}.vc171-head>b{white-space:nowrap;color:#2167ae}.vc171-report table{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 8px}.vc171-report th,.vc171-report td{border:1px solid #aebed0;padding:5px 7px;text-align:center;overflow-wrap:anywhere}.vc171-report th{background:#dce9f8;font-weight:700}.vc171-report td:first-child,.vc171-score th:first-child{text-align:left}.vc171-score th:first-child{width:32%}.vc171-rosters{display:grid;grid-template-columns:1fr 1fr;gap:12px}.vc171-report .vc171-rosters table th:first-child{width:40%}.vc171-report .vc171-total td{font-weight:bold;background:#e8f1fc}.vc171-report .vc171-rank td:nth-child(3),.vc171-report .vc171-rank td:nth-child(7){text-align:left}.vc171-report .vc171-rank th:nth-child(3),.vc171-report .vc171-rank th:nth-child(7){width:27%}.vc171-report .vc171-rank th:nth-child(4){width:16%}.vc171-report .vc171-pbp th:first-child{width:8%}.vc171-report .vc171-pbp th:nth-child(6){width:32%}.vc171-report .vc171-pbp .winner{font-weight:bold;background:#e8f1fc}.vc171-report small{display:block;color:#405a76;margin-top:8px}.vc171-report tr{break-inside:avoid}.vc171-report thead{display:table-header-group}@media print{.v757-report.vc171-report{width:100%;padding:0;font-size:9px}.vc171-report h1{font-size:16px}.vc171-report h2{font-size:11px}.vc171-report th,.vc171-report td{padding:3px}.vc171-report .vc171-pbp-page+.vc171-pbp-page{break-before:page}.vc171-report .vc171-rosters{gap:6px}}</style>`;
 let content='';
 if(kind==='p2'){
  const roster=data.map((d,i)=>`<section><h2>${safe(names[i])}</h2><table><thead><tr><th>Jugador</th>${m.sets.map(s=>`<th>${safe(s.number)}</th>`).join('')}<th>Pts</th></tr></thead><tbody>${d.players.map(st=>`<tr><td>${safe(st.label)}</td>${m.sets.map(s=>`<td>${safe(ctx.initialPos?.(m,teams[i],st,s.number)||'')}</td>`).join('')}<td>${st._p.won}</td></tr>`).join('')||'<tr><td colspan="2">Sin jugadores registrados</td></tr>'}</tbody></table></section>`).join('');
  const ranks=(d,skill)=>d.players.map(st=>({label:st.label,points:(st._p.wonRows||[]).filter(a=>!skill||a.skill===skill).length,attempts:skill?(st.skills?.[skill]?.total||0):['S','A','B'].reduce((n,k)=>n+(st.skills?.[k]?.total||0),0)})).filter(x=>x.points>0).sort((a,b)=>b.points-a.points||a.label.localeCompare(b.label,'es'));
  const groups=[['Ataque','A'],['Bloqueo','B'],['Saque','S']];
  const side=(points,attempts,label)=>`<td>${points??'—'}</td><td>${attempts??'—'}</td><td>${safe(label||'—')}</td>`;
  const row=(left,label,right,cls='')=>`<tr class="${cls}">${side(left?.points,left?.attempts,left?.label)}<th>${safe(label)}</th>${side(right?.points,right?.attempts,right?.label)}</tr>`;
  const groupRows=groups.map(([label,skill])=>{const totals=data.map(d=>({points:(d.impact.wonRows||[]).filter(a=>a.skill===skill).length,attempts:d.rows.filter(a=>a.skill===skill).length,label:'Total equipo'}));const ranked=data.map(d=>{const a=ranks(d,skill);return a.filter((x,i)=>i<3||x.points===a[2]?.points);});return row(totals[0],label,totals[1],'vc171-total')+Array.from({length:Math.max(...ranked.map(a=>a.length))},(_,i)=>row(ranked[0][i],String(i+1),ranked[1][i])).join('');}).join('');
  const won=teams.map(team=>m.sets.reduce((n,s)=>n+s.rallies.filter(r=>r.winner===team).length,0));
  const residual=data.map((d,i)=>({points:won[i]-d.impact.won,label:'Sin punto directo atribuido'}));
  const best=data.map(d=>{const a=ranks(d,null);return a.filter(x=>x.points===a[0]?.points);});
  content=`<div class="vc171-rosters">${roster}</div><h2>Rendimiento de equipos y jugadores</h2><table class="vc171-rank"><thead><tr><th colspan="3">${safe(names[0])}</th><th>Fundamento</th><th colspan="3">${safe(names[1])}</th></tr><tr><th>Pts</th><th>Int.</th><th>Jugador</th><th></th><th>Pts</th><th>Int.</th><th>Jugador</th></tr></thead><tbody>${groupRows}${row(residual[0],'Residual',residual[1],'vc171-total')}${row({points:won[0],label:'Total equipo'},'Total',{points:won[1],label:'Total equipo'},'vc171-total')}${Array.from({length:Math.max(...best.map(a=>a.length))},(_,i)=>row(best[0][i],'Máx. anotador',best[1][i])).join('')}</tbody></table><small>Formato de referencia P2, no acta oficial FIVB. Puntos directos atribuidos a un único contacto por rally. Residual: puntos sin atribución directa (incluye errores adversarios y datos incompletos). Top 3 por fundamento, incluidos empates; sin datos no se asigna un líder.</small>`;
 }else{
  const pointMaps=data.map(d=>new Map((d.impact.wonRows||[]).map(a=>[`${a.set}:${a.rallyIndex}`,a])));
  const scoreText=s=>s&&Number.isSafeInteger(s.us)&&Number.isSafeInteger(s.opponent)&&s.us>=0&&s.opponent>=0?`${s.us} – ${s.opponent}`:'—';
  const teamName=t=>t==='ours'?names[0]:t==='opponent'?names[1]:'—';
  content=m.sets.map(set=>{const rallies=set.rallies,parts=[];for(let start=0;start<Math.max(1,rallies.length);start+=30){const body=rallies.slice(start,start+30).map((r,j)=>{const i=start+j,idx=r.winner==='ours'?0:1,point=pointMaps[idx].get(`${set.number}:${i+1}`),player=point?data[idx].players.find(st=>st.key===ctx.scoutPlayerKey(point))?.label:'';const lead=scoreText(r.scoreAfter)==='—'?'—':r.scoreAfter.us-r.scoreAfter.opponent;return `<tr><td>${i+1}</td><td>${scoreText(r.scoreBefore)}</td><td>${scoreText(r.scoreAfter)}</td><td>${safe(teamName(r.servingBefore))}</td><td class="winner">${safe(teamName(r.winner))}</td><td>${point?safe(({S:'Saque',A:'Ataque',B:'Bloqueo'})[point.skill]+' · '+(player||'Sin jugador')):'Sin atribución directa'}</td><td>${lead==='—'?lead:lead>0?'+'+lead:lead}</td></tr>`;}).join('');parts.push(`<section class="vc171-pbp-page"><h2>Set ${safe(set.number)} · ${rallies.length?`Rallies ${start+1}–${Math.min(start+30,rallies.length)}`:'Sin rallies cerrados'}</h2><table class="vc171-pbp"><thead><tr><th>Rally</th><th>Antes</th><th>Después</th><th>Servicio</th><th>Punto</th><th>Acción decisiva</th><th>Dif.</th></tr></thead><tbody>${body||'<tr><td colspan="7">Sin datos</td></tr>'}</tbody></table><small>Diferencia = puntos del equipo propio menos rival. Marcadores registrados, no reconstruidos.</small></section>`);}return parts.join('');}).join('')||'<p>Sin sets registrados.</p>';
 }
 return `<div class="v757-report vc171-report" data-report-kind="${kind}">${style}${heading}${score}${content}</div>`;
}
/* VC2079_SCOUT_REPORT_HELPERS_BEGIN: 26 original read-only declarations */
function v2079CreateReportHelpers(ctx){
const {scoutArr,EQUIPOS,equipoActivo,scoutActionRows,scoutPlayerKey,scoutV61010FullStats,scoutSkillMetric,esc}=ctx;
/* VC2079_HELPER_BEGIN:v757Pct */
function v757Pct(n,d){return d?roundWholePercent(Number(n)||0,Number(d)||0,'multiply-first'):0}
/* VC2079_HELPER_END:v757Pct */

/* VC2079_HELPER_BEGIN:v757Gp */
function v757Gp(n){n=Number(n)||0;return `${n>0?'+':''}${n}`}
/* VC2079_HELPER_END:v757Gp */

/* VC2079_HELPER_BEGIN:v757Rows */
function v757Rows(m,team){return scoutActionRows(m,false).filter(a=>a.team===team)}
/* VC2079_HELPER_END:v757Rows */

/* VC2079_HELPER_BEGIN:v757SkillRows */
function v757SkillRows(rows,skill){
  const a=rows.filter(x=>x.skill===skill),c={'#':0,'+':0,'!':0,'-':0,'/':0,'=':0};
  a.forEach(x=>c[x.evaluation]=(c[x.evaluation]||0)+1);
  const total=a.length,perfect=c['#']||0,positive=perfect+(c['+']||0),error=c['=']||0,blocked=c['/']||0;
  return {total,perfect,positive,error,blocked,posPct:v757Pct(positive,total),excPct:v757Pct(perfect,total),ptsPct:v757Pct(perfect,total),effPct:total?roundWholePercent(attackNetPoints(perfect,error,blocked),total,'multiply-first'):0};
}
/* VC2079_HELPER_END:v757SkillRows */

/* VC2079_HELPER_BEGIN:v757Impact */
function v757Impact(m,team,key=null){
  if(ctx.reportOptions&&typeof ctx.pointMetrics==='function')return ctx.pointMetrics(m,team,key??'team',v757Rows(m,team));
  const all=scoutActionRows(m,false),scope=a=>!key||scoutPlayerKey(a)===key,groups=new Map(),gains=[],losses=[];
  all.forEach(a=>{const k=`${a.set}:${a.rallyIndex}`;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(a)});
  groups.forEach(g=>{
    g.sort((a,b)=>(Number(a.actionIndex)||0)-(Number(b.actionIndex)||0));
    const winner=g.find(a=>a.winner)?.winner||'',mine=g.filter(a=>a.team===team);
    if(winner===team){
      const point=[...mine].reverse().find(a=>a.evaluation==='#'&&['S','A','B'].includes(a.skill));
      if(point&&scope(point))gains.push(point);
    }else if(winner&&winner!==team){
      const last=mine[mine.length-1];
      if(last&&scope(last)&&(last.evaluation==='='||(last.skill==='A'&&last.evaluation==='/')))losses.push(last);
    }
  });
  return {won:gains.length,lost:losses.length,gp:gains.length-losses.length,fp:gains.filter(a=>a.servingBefore===team).length};
}
/* VC2079_HELPER_END:v757Impact */

/* VC2079_HELPER_BEGIN:v757PlayerStats */
function v757PlayerStats(m,team){
  /* V9.6.1: player rows and team totals share the same CLOSED-rally dataset. */
  const players=ctx.reportOptions&&ctx.reportPlayers?ctx.reportPlayers(m,team):scoutV61010FullStats(m,team,false).players;
  return players.map(st=>{
    const s=scoutSkillMetric(st,'S'),r=scoutSkillMetric(st,'R'),a=scoutSkillMetric(st,'A'),b=scoutSkillMetric(st,'B'),d=scoutSkillMetric(st,'D'),e=scoutSkillMetric(st,'E'),p=v757Impact(m,team,st.key);
    return {...st,_s:s,_r:r,_a:a,_b:b,_d:d,_e:e,_p:p};
  });
}
/* VC2079_HELPER_END:v757PlayerStats */

/* VC2079_HELPER_BEGIN:v757PhaseAttack */
function v757PhaseAttack(seqRows,kind){
  let rows=[];
  if(kind==='positive')rows=seqRows.filter(x=>x.phase==='K1'&&['#','+'].includes(x.receptionEval)&&x.attackEval);
  if(kind==='negative')rows=seqRows.filter(x=>x.phase==='K1'&&!['#','+'].includes(x.receptionEval)&&x.attackEval);
  if(kind==='counter')rows=seqRows.filter(x=>x.phase==='K2'&&x.attackEval);
  const pts=rows.filter(x=>x.attackEval==='#').length,err=rows.filter(x=>x.attackEval==='=').length,blq=rows.filter(x=>x.attackEval==='/').length;
  return {total:rows.length,pts,err,blq,pct:v757Pct(pts,rows.length),eff:rows.length?roundWholePercent(attackNetPoints(pts,err,blq),rows.length,'multiply-first'):0};
}
/* VC2079_HELPER_END:v757PhaseAttack */

/* VC2079_HELPER_BEGIN:v757SetStats */
function v757SetStats(m,team,setNo){
  const rows=v757Rows(m,team).filter(a=>Number(a.set)===Number(setNo));
  return {s:v757SkillRows(rows,'S'),r:v757SkillRows(rows,'R'),a:v757SkillRows(rows,'A'),b:v757SkillRows(rows,'B')};
}
/* VC2079_HELPER_END:v757SetStats */

/* VC2079_HELPER_BEGIN:v757Safe */
function v757Safe(v){return esc(String(v??''))}
/* VC2079_HELPER_END:v757Safe */

/* VC2079_HELPER_BEGIN:v757TableTeam */
function v757TableTeam(m,team){
  const name=team==='ours'?EQUIPOS[equipoActivo].nombre:(m.opponent||'Rival'),players=v757PlayerStats(m,team),rows=v757Rows(m,team),tot=v757Impact(m,team),
    ts=v757SkillRows(rows,'S'),tr=v757SkillRows(rows,'R'),ta=v757SkillRows(rows,'A'),tb=v757SkillRows(rows,'B');
  const formSets=ctx.reportOptions?scoutArr(m.sets).map(s=>Number(s.number)):[];
  const gradeContext=ctx.reportOptions?reportGradeContext(m,team,rows,scoutPlayerKey):null;
  const gradeCell=st=>{if(!gradeContext)return '';const g=reportPlayerGrade(st,gradeContext),fmt=v=>v===null?'—':v.toFixed(2);return `<td class="vc171-grade" title="${v757Safe(`S ${fmt(g.S)} · R ${fmt(g.R)} · A ${fmt(g.A)} · B ${fmt(g.B)} · Col ${fmt(g.C)} · Sets ${g.sets}`)}">${fmt(g.final)}</td>`;};
  const formation=st=>formSets.map(n=>`<td class="formation">${v757Safe(ctx.initialPos?.(m,team,st,n)||'')}</td>`).join('');
  const body=players.map(st=>`<tr>
    <td class="name">${v757Safe(st.label)}</td>${formation(st)}${gradeCell(st)}
    <td>${st._p.won||'·'}</td><td>${st._p.fp||'·'}</td><td class="gp">${v757Gp(st._p.gp)}</td>
    <td>${st._s.total||'·'}</td><td>${st._s.total?st._s.error:'·'}</td><td>${st._s.total?st._s.perfect:'·'}</td>
    <td>${st._r.total||'·'}</td><td>${st._r.total?st._r.error:'·'}</td><td>${st._r.total?st._r.posPct+'%':'·'}</td><td>${st._r.total?'('+st._r.perfPct+'%)':'·'}</td>
    <td>${st._a.total||'·'}</td><td>${st._a.total?st._a.error:'·'}</td><td>${st._a.total?st._a.veryNegative:'·'}</td><td>${st._a.total?st._a.perfect:'·'}</td><td>${st._a.total?st._a.perfPct+'%':'·'}</td>
    <td>${st._b.total?st._b.perfect:'·'}</td>
  </tr>`).join('');
  const sets=scoutArr(m.sets).map(set=>{
    const x=v757SetStats(m,team,set.number);
    const sr=scoutArr(set.rallies),won=sr.filter(r=>r.winner===team);
    const pointSkill=r=>[...scoutArr(r.actions)].reverse().find(a=>a.team===team&&['S','A','B'].includes(a.skill)&&a.evaluation==='#')?.skill;
    const count=skill=>won.filter(r=>ctx.reportOptions?pointSkill(r)===skill:scoutArr(r.actions).some(a=>a.team===team&&a.skill===skill&&a.evaluation==='#')).length;
    const serve=count('S'),attack=count('A'),block=count('B');
    const oppErr=Math.max(0,won.length-serve-attack-block);
    return `<tr><td><b>Set ${set.number}</b></td><td>${serve||'·'}</td><td>${attack||'·'}</td><td>${block||'·'}</td><td>${oppErr||'·'}</td><td>${x.s.total||'·'}</td><td>${x.s.error||'·'}</td><td>${x.s.perfect||'·'}</td><td>${x.r.total||'·'}</td><td>${x.r.error||'·'}</td><td>${x.r.total?x.r.posPct+'%':'·'}</td><td>${x.r.total?'('+x.r.excPct+'%)':'·'}</td><td>${x.a.total||'·'}</td><td>${x.a.error||'·'}</td><td>${x.a.blocked||'·'}</td><td>${x.a.perfect||'·'}</td><td>${x.a.total?x.a.ptsPct+'%':'·'}</td><td>${x.b.perfect||'·'}</td></tr>`;
  }).join('');
  return `<section class="v757-team"><h2>${v757Safe(name)}</h2>
  <table><thead><tr><th rowspan="2" class="name">Jugador</th>${formSets.length?`<th colspan="${formSets.length}">Sets</th>`:''}${gradeContext?'<th rowspan="2">Nota</th>':''}<th colspan="3">Puntos</th><th colspan="3">Saque</th><th colspan="4">Recepción</th><th colspan="5">Ataque</th><th>BLQ</th></tr>
  <tr>${formSets.map(n=>`<th>${n}</th>`).join('')}<th>Tot</th><th>FP</th><th>G-P</th><th>Tot</th><th>Err</th><th>Pts</th><th>Tot</th><th>Err</th><th>Pos%</th><th>Exc%</th><th>Tot</th><th>Err</th><th>Blq</th><th>Pts</th><th>Pts%</th><th>Pts</th></tr></thead>
  <tbody>${body}<tr class="total"><td class="name">Totales jugadores</td>${formSets.map(()=>'<td></td>').join('')}${gradeContext?'<td></td>':''}<td>${tot.won}</td><td>${tot.fp}</td><td class="gp">${v757Gp(tot.gp)}</td><td>${ts.total}</td><td>${ts.error}</td><td>${ts.perfect}</td><td>${tr.total}</td><td>${tr.error}</td><td>${tr.total?tr.posPct+'%':'·'}</td><td>${tr.total?'('+tr.excPct+'%)':'·'}</td><td>${ta.total}</td><td>${ta.error}</td><td>${ta.blocked}</td><td>${ta.perfect}</td><td>${ta.total?ta.ptsPct+'%':'·'}</td><td>${tb.perfect}</td></tr></tbody></table>
  <table class="sets"><thead><tr><th></th><th>Saq</th><th>Att</th><th>BLQ</th><th>Er.Ad.</th><th>Saq T</th><th>Err</th><th>Pts</th><th>Rec T</th><th>Err</th><th>Pos%</th><th>Exc%</th><th>Atq T</th><th>Err</th><th>Blq</th><th>Pts</th><th>Pts%</th><th>BLQ</th></tr></thead><tbody>${sets}</tbody></table>
  </section>`;
}
/* VC2079_HELPER_END:v757TableTeam */

/* VC2079_HELPER_BEGIN:v890PdfRows */
function v890PdfRows(m,team,skill){return scoutActionRows(m,false).filter(a=>a.team===team&&(!skill||a.skill===skill))}
/* VC2079_HELPER_END:v890PdfRows */

/* VC2079_HELPER_BEGIN:v890PdfPct */
function v890PdfPct(n,d){return d?roundWholePercent(Number(n||0),d,'multiply-first'):0}
/* VC2079_HELPER_END:v890PdfPct */

/* VC2079_HELPER_BEGIN:v890PdfTop */
function v890PdfTop(rows,getter){
  const map=new Map();rows.forEach(a=>{const k=String(getter(a)||'').trim();if(k)map.set(k,(map.get(k)||0)+1)});
  return [...map.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||'—';
}
/* VC2079_HELPER_END:v890PdfTop */

/* VC2079_HELPER_BEGIN:v890PdfOutcome */
function v890PdfOutcome(rows){
  const pts=rows.filter(a=>a.evaluation==='#').length,err=rows.filter(a=>a.evaluation==='=').length,blk=rows.filter(a=>a.evaluation==='/').length;
  return {pts,err,blk,kill:v890PdfPct(pts,rows.length),eff:rows.length?roundWholePercent(attackNetPoints(pts,err,blk),rows.length,'multiply-first'):0};
}
/* VC2079_HELPER_END:v890PdfOutcome */

/* VC2079_HELPER_BEGIN:v890PdfRecSubtype */
function v890PdfRecSubtype(m,team){
  const rows=v890PdfRows(m,team,'R'),labels={L:'On left',R:'On right',LOW:'Low',OH:'Overhand',MID:'Middle line','':'Sin tipo'};
  return ['L','R','LOW','OH','MID',''].map(k=>{
    const rr=rows.filter(a=>String(a.skillSubtype||'')===k),pos=rr.filter(a=>['#','+'].includes(a.evaluation)).length,
      exc=rr.filter(a=>a.evaluation==='#').length,err=rr.filter(a=>a.evaluation==='=').length,so=rr.filter(a=>a.winner===team).length;
    return {key:k,label:labels[k],total:rr.length,pos:v890PdfPct(pos,rr.length),exc:v890PdfPct(exc,rr.length),err,so:v890PdfPct(so,rr.length),
      contact:v890PdfTop(rr,a=>a.contactZone||a.endZone||a.startZone),source:v890PdfTop(rr,a=>a.dvStartZone)};
  }).filter(x=>x.total);
}
/* VC2079_HELPER_END:v890PdfRecSubtype */

/* VC2079_HELPER_BEGIN:v890PdfSetTempo */
function v890PdfSetTempo(m,team){
  const rows=v890PdfRows(m,team,'E'),labs={Q:'Quick',U:'Super',T:'Fast',M:'Medium',H:'High',O:'Other','':'Sin tempo'};
  return ['Q','U','T','M','H','O',''].map(k=>{
    const rr=rows.filter(a=>String(a.setTempo||'')===k),good=rr.filter(a=>['#','+'].includes(a.evaluation)).length,bad=rr.filter(a=>['-','/','='].includes(a.evaluation)).length;
    return {key:k,label:k?`${k} · ${labs[k]}`:labs[k],total:rr.length,use:v890PdfPct(rr.length,rows.length),gp:good-bad,
      call:v890PdfTop(rr,a=>a.setterCall),target:v890PdfTop(rr,a=>a.setTarget),type:v890PdfTop(rr,a=>a.dvSetType)};
  }).filter(x=>x.total);
}
/* VC2079_HELPER_END:v890PdfSetTempo */

/* VC2079_HELPER_BEGIN:v890PdfAttackTempo */
function v890PdfAttackTempo(m,team){
  const rows=v890PdfRows(m,team,'A'),labs={Q:'Quick',U:'Super',T:'Fast',M:'Medium',H:'High',O:'Other','':'Sin tempo'};
  return ['Q','U','T','M','H','O',''].map(k=>{
    const rr=rows.filter(a=>String(a.attackTempo||'')===k),o=v890PdfOutcome(rr);
    return {key:k,label:k?`${k} · ${labs[k]}`:labs[k],total:rr.length,use:v890PdfPct(rr.length,rows.length),...o,
      code:v890PdfTop(rr,a=>a.attackCode),sub:v890PdfTop(rr,a=>a.skillSubtype),dest:v890PdfTop(rr,a=>a.endCone?`C${a.endCone}`:(a.startZone&&a.endZone?`${a.startZone}→${a.endZone}`:a.endZone))};
  }).filter(x=>x.total);
}
/* VC2079_HELPER_END:v890PdfAttackTempo */

/* VC2079_HELPER_BEGIN:v890PdfAttackCodes */
function v890PdfAttackCodes(m,team){
  const rows=v890PdfRows(m,team,'A'),map=new Map();rows.forEach(a=>{const k=String(a.attackCode||'Sin code');if(!map.has(k))map.set(k,[]);map.get(k).push(a)});
  return [...map.entries()].map(([key,rr])=>({key,total:rr.length,use:v890PdfPct(rr.length,rows.length),...v890PdfOutcome(rr),
    tempo:v890PdfTop(rr,a=>a.attackTempo),sub:v890PdfTop(rr,a=>a.skillSubtype),dest:v890PdfTop(rr,a=>a.endCone?`C${a.endCone}`:(a.startZone&&a.endZone?`${a.startZone}→${a.endZone}`:a.endZone))})).sort((a,b)=>b.total-a.total);
}
/* VC2079_HELPER_END:v890PdfAttackCodes */

/* VC2079_HELPER_BEGIN:v890PdfSimpleGroups */
function v890PdfSimpleGroups(m,team,skill,field){
  const rows=v890PdfRows(m,team,skill),map=new Map();rows.forEach(a=>{const k=String(a?.[field]||'Sin dato');if(!map.has(k))map.set(k,[]);map.get(k).push(a)});
  return [...map.entries()].map(([key,rr])=>({key,total:rr.length,use:v890PdfPct(rr.length,rows.length),...v890PdfOutcome(rr)})).sort((a,b)=>b.total-a.total);
}
/* VC2079_HELPER_END:v890PdfSimpleGroups */

/* VC2079_HELPER_BEGIN:v961Rows */
function v961Rows(m,team,skill=''){return scoutActionRows(m,false).filter(a=>a.team===team&&(!skill||a.skill===skill))}
/* VC2079_HELPER_END:v961Rows */

/* VC2079_HELPER_BEGIN:v961Pct */
function v961Pct(n,d){return d?roundWholePercent(Number(n||0),Number(d||0),'multiply-first'):0}
/* VC2079_HELPER_END:v961Pct */

/* VC2079_HELPER_BEGIN:v961Group */
function v961Group(rows,getter){
  const map=new Map();scoutArr(rows).forEach(a=>{const key=String(getter(a)||'').trim()||'Sin dato';if(!map.has(key))map.set(key,[]);map.get(key).push(a)});
  return [...map.entries()].map(([key,rr])=>{const pts=rr.filter(a=>a.evaluation==='#').length,err=rr.filter(a=>a.evaluation==='=').length,blk=rr.filter(a=>a.evaluation==='/').length;return {key,total:rr.length,pct:v961Pct(rr.length,rows.length),pts,err,blk,eff:rr.length?roundWholePercent(attackNetPoints(pts,err,blk),rr.length,'multiply-first'):0}}).sort((a,b)=>b.total-a.total)
}
/* VC2079_HELPER_END:v961Group */

/* VC2079_HELPER_BEGIN:v961Coverage */
function v961Coverage(m,team){
  const all=v961Rows(m,team),spec=[
    ['Código visible',all,a=>a.code],['Jugador identificado',all,a=>a.playerId||a.playerLabel||a.playerNameSnapshot],['Zona/contacto',all,a=>a.contactZone||a.startZone||a.endZone],['Coordenadas exactas',all,a=>a.startCoordinate||a.endCoordinate||a.contactCoordinate],['Fase VC',all,a=>a.phase],['Fase DataVolley',all,a=>a.dvPhase||a.dvPointPhase||a.dvAttackPhase],
    ['Recepción subtype',all.filter(a=>a.skill==='R'),a=>a.skillSubtype],['Saque recibido',all.filter(a=>a.skill==='R'),a=>a.receivedServeType],['Origen recepción DV',all.filter(a=>a.skill==='R'),a=>a.dvStartZone],
    ['Setter call',all.filter(a=>a.skill==='E'),a=>a.setterCall],['Tempo colocación',all.filter(a=>a.skill==='E'),a=>a.setTempo],['Set type',all.filter(a=>a.skill==='E'),a=>a.dvSetType],['Gesto colocación',all.filter(a=>a.skill==='E'),a=>a.skillSubtype],
    ['Attack code',all.filter(a=>a.skill==='A'),a=>a.attackCode],['Tempo ataque',all.filter(a=>a.skill==='A'),a=>a.attackTempo],['Tipo ataque',all.filter(a=>a.skill==='A'),a=>a.skillSubtype],['Dirección ataque',all.filter(a=>a.skill==='A'),a=>a.attackDirection],['Destino zona/cono',all.filter(a=>a.skill==='A'),a=>a.endCone||a.dvEndCone||a.dvEndSubzone||a.endZone],
    ['Bloqueo subtype',all.filter(a=>a.skill==='B'),a=>a.skillSubtype],['Tamaño bloqueo',all.filter(a=>a.skill==='B'),a=>a.blockers],['Atacante objetivo',all.filter(a=>a.skill==='B'),a=>a.blockTargetNumber||a.blockTargetLabel],['Vídeo enlazado',all,a=>a.videoTime!=null||a.videoAction!=null||a.videoStart!=null]
  ];
  return spec.map(([label,rows,getter])=>{const total=rows.length,coded=rows.filter(a=>!!getter(a)).length;return {label,total,coded,pct:v961Pct(coded,total)}})
}
/* VC2079_HELPER_END:v961Coverage */

/* VC2079_HELPER_BEGIN:v961Integrity */
function v961Integrity(m){
  const closed=scoutActionRows(m,false),all=scoutActionRows(m,true),live=all.filter(a=>a.live),issues=[];
  const rawClosed=scoutArr(m?.sets).reduce((n,s)=>n+scoutArr(s?.rallies).reduce((x,r)=>x+scoutArr(r?.actions).length,0),0);
  if(closed.length!==rawClosed)issues.push(`Acciones cerradas: filas ${closed.length} ≠ datos ${rawClosed}.`);
  ['ours','opponent'].forEach(team=>{const rows=closed.filter(a=>a.team===team),data=scoutV61010FullStats(m,team,false),playerTotal=data.players.reduce((n,p)=>n+Number(p.total||0),0);if(data.rows.length!==rows.length)issues.push(`${team}: motor análisis ${data.rows.length} ≠ filas ${rows.length}.`);if(playerTotal!==rows.length)issues.push(`${team}: suma jugadores ${playerTotal} ≠ filas ${rows.length}.`)});
  const ids=closed.map(a=>String(a.uid||a.id||'')).filter(Boolean),duplicates=ids.length-new Set(ids).size;if(duplicates)issues.push(`${duplicates} identificadores de acción duplicados.`);
  const invalid=closed.filter(a=>!['ours','opponent'].includes(a.team)||!['S','R','E','A','B','D','F','C'].includes(a.skill)||!['#','+','!','-','/','='].includes(a.evaluation));if(invalid.length)issues.push(`${invalid.length} acciones con team/skill/evaluation inválido.`);
  return {closedActions:closed.length,liveActions:live.length,rallies:scoutArr(m?.sets).reduce((n,s)=>n+scoutArr(s?.rallies).length,0),issues,ok:issues.length===0,ours:v961Coverage(m,'ours'),opponent:v961Coverage(m,'opponent')}
}
/* VC2079_HELPER_END:v961Integrity */

/* VC2079_HELPER_BEGIN:v961CoverageTable */
function v961CoverageTable(rows){return `<table class="tbl"><thead><tr><th>Campo</th><th>Cod.</th><th>Tot</th><th>Cobertura</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${v757Safe(x.label)}</b></td><td>${x.coded}</td><td>${x.total}</td><td>${x.total?x.pct+'%':'—'}</td></tr>`).join('')}</tbody></table>`}
/* VC2079_HELPER_END:v961CoverageTable */

/* VC2079_HELPER_BEGIN:v961GroupTable */
function v961GroupTable(rows,label){return `<table class="tbl"><thead><tr><th>${v757Safe(label)}</th><th>Tot</th><th>Uso</th><th>Pts</th><th>Err</th><th>Blq</th><th>EFF</th></tr></thead><tbody>${rows.slice(0,12).map(x=>`<tr><td><b>${v757Safe(x.key)}</b></td><td>${x.total}</td><td>${x.pct}%</td><td>${x.pts}</td><td>${x.err}</td><td>${x.blk}</td><td>${x.eff}%</td></tr>`).join('')||'<tr><td colspan="7">Sin datos codificados.</td></tr>'}</tbody></table>`}
/* VC2079_HELPER_END:v961GroupTable */
return {v757Pct,v757Gp,v757Rows,v757SkillRows,v757Impact,v757PlayerStats,v757PhaseAttack,v757SetStats,v757Safe,v757TableTeam,v890PdfRows,v890PdfPct,v890PdfTop,v890PdfOutcome,v890PdfRecSubtype,v890PdfSetTempo,v890PdfAttackTempo,v890PdfAttackCodes,v890PdfSimpleGroups,v961Rows,v961Pct,v961Group,v961Coverage,v961Integrity,v961CoverageTable,v961GroupTable};
}
/* VC2079_SCOUT_REPORT_HELPERS_END */
/* VC2078_FN_BEGIN:v757OfficialHTML */
function v757OfficialHTML(m,ctx){const {scoutAnalysis,scoutSetsScore,scoutSequenceSummary,scoutArr,scoutDistributionRows,v757Safe,v757TableTeam,v757Gp,v757Rows,v757SkillRows,v757Pct,v757PhaseAttack,v757PlayerStats,v757SetStats,v961Group,v961Rows,v961GroupTable,v961CoverageTable,v961Integrity,v890PdfSimpleGroups,v890PdfRecSubtype,v890PdfSetTempo,v890PdfAttackTempo,v890PdfAttackCodes,EQUIPOS,equipoActivo}={...ctx,...v2079CreateReportHelpers(ctx)};

  if(['p2','play'].includes(ctx.reportOptions?.kind))return reportAdvancedHTML(m,ctx,ctx.reportOptions.kind);
  const score=scoutSetsScore(m),a=scoutAnalysis(m),ours=scoutSequenceSummary(m,'ours'),opp=scoutSequenceSummary(m,'opponent'),
    op=v757PhaseAttack(ours.rows,'positive'),on=v757PhaseAttack(ours.rows,'negative'),oc=v757PhaseAttack(ours.rows,'counter'),
    rp=v757PhaseAttack(opp.rows,'positive'),rn=v757PhaseAttack(opp.rows,'negative'),rc=v757PhaseAttack(opp.rows,'counter');
  const professional=ctx.reportOptions;
  return `<div class="v757-report official"><style>
    .v757-report{box-sizing:border-box;width:1180px;background:#fff;color:#111;font-family:Arial,Helvetica,sans-serif;padding:24px;font-size:9px}
    .v757-head{display:grid;grid-template-columns:1fr 430px;gap:12px}.v757-title h1{font-size:24px;margin:0 0 4px}.v757-title .report{font-size:18px;font-weight:900;border-top:1px solid #555;padding-top:8px;margin-top:12px}
    .v757-info{border:1px solid #555;padding:8px;margin-top:8px;display:grid;grid-template-columns:85px 1fr 85px 1fr;gap:4px 7px}.v757-score{border:1px solid #555}.v757-score .team{display:flex;justify-content:space-between;padding:7px 9px;font-size:15px;font-weight:900;border-bottom:1px solid #aaa}
    .v757-score table,.v757-team table,.phase table{width:100%;border-collapse:collapse;table-layout:fixed}.v757-score th,.v757-score td,.v757-team th,.v757-team td,.phase th,.phase td{border:1px solid #aaa;padding:2.4px;text-align:center}
    .v757-score th,.v757-team th,.phase th{background:#e4e6e7;font-weight:900}.v757-team{border:1px solid #555;margin-top:7px}.v757-team h2{margin:0;padding:4px 6px;background:#d8dadb;font-size:13px}.v757-team table{font-size:7px}.v757-team .name{text-align:left;width:185px;overflow:hidden}.v757-team .total td{font-weight:900;background:#e4e6e7}.v757-team .sets{margin-top:3px;font-size:6.7px}.gp{font-weight:900}
    .phase{display:grid;grid-template-columns:150px 1fr 150px;gap:5px;margin-top:7px}.side,.center{border:1px solid #555;padding:6px}.side h3,.center h3{text-align:center;font-size:9px;margin:0 0 5px}.side .kv{display:grid;grid-template-columns:1fr auto;gap:3px}.rot{display:grid;grid-template-columns:1fr 1fr;margin-top:5px}.rot span{border:1px solid #ccc;padding:2px;display:flex;justify-content:space-between}.phase table{font-size:7px}
    .legend{border:1px solid #777;margin-top:7px;padding:5px;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;font-size:6.5px}.foot{margin-top:5px;font-size:6.5px;color:#666;display:flex;justify-content:space-between}
  ${professional?`.v757-report{width:1180px;padding:24px;color:#15304e;font-size:12px}.v757-report .v757-head{grid-template-columns:minmax(0,1fr) 430px}.v757-report .v757-title h1{font-size:23px;overflow-wrap:anywhere}.v757-report .v757-info{grid-template-columns:70px minmax(0,1fr) 65px minmax(0,1fr)}.v757-report .v757-info span,.v757-report .team span{overflow-wrap:anywhere;min-width:0}.v757-report .v757-score .team{gap:10px}.v757-report .v757-team h2{background:#163b66;color:#fff;font-size:14px}.v757-report .v757-team table{font-size:10px}.v757-report .v757-team th,.v757-report .v757-score th,.v757-report .phase th{background:#dce9f8;color:#163b66}.v757-report .v757-team .total td{background:#e8f1fc}.v757-report .v757-team .name{width:180px;overflow-wrap:anywhere}.v757-report .v757-team .formation{color:#185da6}.v757-report .vc171-grade{font-weight:700;background:#edf4fc}.v757-report .phase table{font-size:10px}.v757-report .side h3,.v757-report .center h3{font-size:11px}.v757-report .legend,.v757-report .foot{font-size:10px}.v757-report .v757-team tr{break-inside:avoid}.v757-report .v757-team thead{display:table-header-group}@media print{.v757-report{width:100%;padding:0}.v757-report .v757-team table,.v757-report .phase table{font-size:7px}.v757-report .v757-team .name{width:100px}.v757-report .v757-head{grid-template-columns:1fr 40%}.v757-report .phase{grid-template-columns:18% 1fr 18%}.v757-report .legend,.v757-report .foot{font-size:7px}body{margin:0}}`+'\n  ':''}</style>
  <div class="v757-head"><div class="v757-title"><h1>${v757Safe(m.competition||'Volley Coach · Informe de partido')}</h1><div>${v757Safe(m.date||'')} ${m.venue?'· '+v757Safe(m.venue):''}</div><div class="report">${professional?'MATCH REPORT · '+v757Safe(professional.scopeLabel||'Partido completo'):'Informe'}</div><div class="v757-info"><b>Partido</b><span>VC-${professional?v757Safe(m.id):m.id}</span><b>Fecha</b><span>${v757Safe(m.date||'—')}</span><b>Rival</b><span>${v757Safe(m.opponent||'Rival')}</span><b>Estado</b><span>${m.status==='finished'?'Finalizado':'Guardado'}</span></div></div>
  <div class="v757-score"><div class="team"><span>${v757Safe(EQUIPOS[equipoActivo].nombre)}</span><b>${score.us}</b></div><div class="team"><span>${v757Safe(m.opponent||'Rival')}</span><b>${score.opponent}</b></div>
  <table><thead><tr><th>Set</th><th>Marcador</th><th>Ganador</th></tr></thead><tbody>${scoutArr(m.sets).map(s=>`<tr><td>${professional?v757Safe(s.number):s.number}</td><td><b>${professional?v757Safe(s.scoreUs):s.scoreUs}-${professional?v757Safe(s.scoreOpponent):s.scoreOpponent}</b></td><td>${s.finished?(s.winner==='ours'?v757Safe(EQUIPOS[equipoActivo].nombre):v757Safe(m.opponent||'Rival')):'—'}</td></tr>`).join('')}</tbody></table></div></div>
  ${v757TableTeam(m,'ours')}${v757TableTeam(m,'opponent')}
  <div class="phase"><div class="side"><h3>${v757Safe(EQUIPOS[equipoActivo].nombre)}</h3><div class="kv"><span>Recepciones</span><b>${ours.k1.length}</b><span>Puntos SO</span><b>${ours.k1Won}</b><span>Cada</span><b>${ours.k1Won?(ours.k1.length/ours.k1Won).toFixed(2):'·'}</b><span>Saques</span><b>${ours.k2.length}</b><span>Puntos FP</span><b>${ours.k2Won}</b></div><div class="rot">${a.rotations.map(r=>`<span><i>R${r.no}</i><b>${r.total?v757Gp(r.won-(r.total-r.won)):'·'}</b></span>`).join('')}</div></div>
  <div class="center"><h3>CAMBIO DE SAQUE / FASE PUNTO</h3><table><thead><tr><th>Situación</th><th colspan="4">${v757Safe(EQUIPOS[equipoActivo].nombre)}</th><th colspan="4">${v757Safe(m.opponent||'Rival')}</th></tr><tr><th></th><th>Tot</th><th>Pts</th><th>Err/Blq</th><th>Pts%</th><th>Tot</th><th>Pts</th><th>Err/Blq</th><th>Pts%</th></tr></thead><tbody>
  <tr><td>1er ataque tras REC +/#</td><td>${op.total}</td><td>${op.pts}</td><td>${op.err}/${op.blq}</td><td>${professional&&!op.total?'—':op.pct+'%'}</td><td>${rp.total}</td><td>${rp.pts}</td><td>${rp.err}/${rp.blq}</td><td>${professional&&!rp.total?'—':rp.pct+'%'}</td></tr>
  <tr><td>1er ataque tras REC negativa</td><td>${on.total}</td><td>${on.pts}</td><td>${on.err}/${on.blq}</td><td>${professional&&!on.total?'—':on.pct+'%'}</td><td>${rn.total}</td><td>${rn.pts}</td><td>${rn.err}/${rn.blq}</td><td>${professional&&!rn.total?'—':rn.pct+'%'}</td></tr>
  <tr><td>Contraataque (K2)</td><td>${oc.total}</td><td>${oc.pts}</td><td>${oc.err}/${oc.blq}</td><td>${professional&&!oc.total?'—':oc.pct+'%'}</td><td>${rc.total}</td><td>${rc.pts}</td><td>${rc.err}/${rc.blq}</td><td>${professional&&!rc.total?'—':rc.pct+'%'}</td></tr></tbody></table></div>
  <div class="side"><h3>${v757Safe(m.opponent||'Rival')}</h3><div class="kv"><span>Recepciones</span><b>${opp.k1.length}</b><span>Puntos SO</span><b>${opp.k1Won}</b><span>Cada</span><b>${opp.k1Won?(opp.k1.length/opp.k1Won).toFixed(2):'·'}</b><span>Saques</span><b>${opp.k2.length}</b><span>Puntos FP</span><b>${opp.k2Won}</b></div><div class="rot">${a.opponentRotations.map(r=>`<span><i>R${r.no}</i><b>${r.total?v757Gp(r.won-(r.total-r.won)):'·'}</b></span>`).join('')}</div></div></div>
  <div class="legend"><span><b>FP</b> Fase punto</span><span><b>G-P</b> Ganados - perdidos</span><span><b>Pos%</b> Recepción +/#</span><span><b>Exc%</b> Recepción #</span><span><b>Pts%</b> Puntos / intentos</span></div>
  <div class="foot"><span>${professional?'Volley Coach · Match Report':'Volley Coach V7.5.7 · Hoja estadística'}</span><span>${professional?'Rallies cerrados · * Participación sin posición inicial confirmada · Er.Ad. = residual · Nota DV4 según manual (colocador si rol histórico disponible; — sin muestra suficiente)':'Datos calculados desde las acciones registradas.'}</span></div></div>`;
}
/* VC2078_FN_END:v757OfficialHTML */
/* VC2078_FN_BEGIN:v757ProPages */
function v757ProPages(m,ctx){const {scoutAnalysis,scoutSetsScore,scoutSequenceSummary,scoutArr,scoutDistributionRows,v757Safe,v757TableTeam,v757Gp,v757Rows,v757SkillRows,v757Pct,v757PhaseAttack,v757PlayerStats,v757SetStats,v961Group,v961Rows,v961GroupTable,v961CoverageTable,v961Integrity,v890PdfSimpleGroups,v890PdfRecSubtype,v890PdfSetTempo,v890PdfAttackTempo,v890PdfAttackCodes,EQUIPOS,equipoActivo}={...ctx,...v2079CreateReportHelpers(ctx)};

  const a=scoutAnalysis(m),score=scoutSetsScore(m),ours=v757Rows(m,'ours'),rival=v757Rows(m,'opponent'),
    os=v757SkillRows(ours,'S'),or=v757SkillRows(ours,'R'),oa=v757SkillRows(ours,'A'),ob=v757SkillRows(ours,'B'),
    rs=v757SkillRows(rival,'S'),rr=v757SkillRows(rival,'R'),ra=v757SkillRows(rival,'A'),rb=v757SkillRows(rival,'B'),
    seqO=scoutSequenceSummary(m,'ours'),seqR=scoutSequenceSummary(m,'opponent'),
    po=v757PlayerStats(m,'ours'),pr=v757PlayerStats(m,'opponent');
  const best=[...a.rotations].filter(r=>r.total>=3).sort((x,y)=>(y.won/y.total)-(x.won/x.total))[0];
  const worst=[...a.rotations].filter(r=>r.total>=3).sort((x,y)=>(x.won/x.total)-(y.won/y.total))[0];
  const leader=[...po].filter(x=>x.total>=3).sort((x,y)=>y._p.gp-x._p.gp)[0];
  const insights=[
    `Side-out: ${a.sideTotal?a.sidePct+'% ('+a.sideWon+'/'+a.sideTotal+')':'sin muestra suficiente'}.`,
    `Break point: ${a.breakTotal?a.breakPct+'% ('+a.breakWon+'/'+a.breakTotal+')':'sin muestra suficiente'}.`,
    `Recepción propia: ${or.total?or.posPct+'% positiva y '+or.perfPct+'% perfecta sobre '+or.total:'sin datos'}. Rival: ${rr.total?rr.posPct+'% positiva sobre '+rr.total:'sin datos'}.`,
    `Ataque propio: ${oa.total?oa.perfPct+'% de punto, EFF '+oa.effPct+'% ('+oa.perfect+'/'+oa.total+')':'sin datos'}. Rival: ${ra.total?ra.perfPct+'% de punto, EFF '+ra.effPct+'%':'sin datos'}.`,
    best?`Rotación más eficaz con muestra ≥3: R${best.no}, ${v757Pct(best.won,best.total)}% (${best.won}/${best.total}).`:'No hay ninguna rotación con muestra mínima de 3 rallies.',
    worst&&best&&worst.no!==best.no?`Rotación más exigida: R${worst.no}, ${v757Pct(worst.won,worst.total)}% (${worst.won}/${worst.total}).`:'',
    leader?`Mayor G-P individual: ${leader.label}, ${v757Gp(leader._p.gp)}.`:''
  ].filter(Boolean);
  const common=`<style>.v757-pro{box-sizing:border-box;width:1120px;min-height:1500px;background:#fff;color:#17324d;font-family:Arial,Helvetica,sans-serif;padding:42px}.head{display:flex;justify-content:space-between;border-bottom:4px solid #102b43;padding-bottom:14px}.head h1{font-size:28px;margin:4px 0}.k{font-size:9px;font-weight:900;letter-spacing:.12em;color:#718394}.score{text-align:right}.score b{display:block;font-size:28px}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:18px 0}.card{border:1px solid #dfe5e9;background:#f8fafb;padding:12px}.card span{display:block;font-size:8px;text-transform:uppercase;color:#72818d;font-weight:900}.card b{display:block;font-size:21px;margin:4px 0}.card small{font-size:8px;color:#7d8993}h2{font-size:16px;border-bottom:2px solid #294d69;padding-bottom:6px;margin-top:20px}.tbl{width:100%;border-collapse:collapse;font-size:9px}.tbl th,.tbl td{border-bottom:1px solid #e2e7ea;padding:6px;text-align:center}.tbl th{background:#edf2f5;font-size:8px}.tbl th:first-child,.tbl td:first-child{text-align:left}.ins{display:grid;gap:7px}.ins div{border:1px solid #dfe5e9;border-left:4px solid #597b95;padding:9px;background:#fafbfc;font-size:10px}.twocol{display:grid;grid-template-columns:1fr 1fr;gap:12px}.foot{margin-top:25px;border-top:1px solid #dfe5e9;padding-top:7px;color:#788793;font-size:8px;display:flex;justify-content:space-between}</style>`;
  const totalPages=7;
  const head=(title,page)=>`<div class="head"><div><div class="k">VOLLEY COACH · PROFESSIONAL MATCH REPORT · V8.9</div><h1>${v757Safe(title)}</h1><div>${v757Safe(EQUIPOS[equipoActivo].nombre)} vs ${v757Safe(m.opponent||'Rival')} · ${v757Safe(m.date||'')}</div></div><div class="score"><b>${score.us}-${score.opponent}</b><span>${page}/${totalPages}</span></div></div>`;
  const playerTable=(list)=>`<table class="tbl"><thead><tr><th>Jugador</th><th>PTS</th><th>FP</th><th>G-P</th><th>SAQ #/=</th><th>REC</th><th>POS%</th><th>EXC%</th><th>ATQ</th><th>PTS</th><th>EFF%</th><th>BLQ</th></tr></thead><tbody>${list.map(x=>`<tr><td><b>${v757Safe(x.label)}</b></td><td>${x._p.won}</td><td>${x._p.fp}</td><td><b>${v757Gp(x._p.gp)}</b></td><td>${x._s.perfect}/${x._s.error}</td><td>${x._r.total||'·'}</td><td>${x._r.total?x._r.posPct+'%':'·'}</td><td>${x._r.total?x._r.perfPct+'%':'·'}</td><td>${x._a.total||'·'}</td><td>${x._a.perfect||'·'}</td><td>${x._a.total?x._a.effPct+'%':'·'}</td><td>${x._b.perfect||'·'}</td></tr>`).join('')}</tbody></table>`;
  const rotTable=(rot)=>`<table class="tbl"><thead><tr><th>Rot.</th><th>Rallies</th><th>Ganados</th><th>Global%</th><th>Side-out</th><th>Break</th></tr></thead><tbody>${rot.map(r=>`<tr><td><b>R${r.no}</b></td><td>${r.total}</td><td>${r.won}</td><td>${r.total?v757Pct(r.won,r.total)+'%':'·'}</td><td>${r.sideTotal?v757Pct(r.sideWon,r.sideTotal)+'% ('+r.sideWon+'/'+r.sideTotal+')':'·'}</td><td>${r.breakTotal?v757Pct(r.breakWon,r.breakTotal)+'% ('+r.breakWon+'/'+r.breakTotal+')':'·'}</td></tr>`).join('')}</tbody></table>`;
  const page1=`<div class="v757-pro">${common}${head('Informe técnico del partido',1)}<div class="cards">
  <div class="card"><span>K1 Side-out</span><b>${a.sideTotal?a.sidePct+'%':'—'}</b><small>${a.sideWon}/${a.sideTotal}</small></div>
  <div class="card"><span>K2 Break</span><b>${a.breakTotal?a.breakPct+'%':'—'}</b><small>${a.breakWon}/${a.breakTotal}</small></div>
  <div class="card"><span>Recepción +/#</span><b>${or.total?or.posPct+'%':'—'}</b><small>${or.total} recepciones · Exc ${or.total?or.perfPct+'%':'—'}</small></div>
  <div class="card"><span>Ataque</span><b>${oa.total?oa.perfPct+'%':'—'}</b><small>EFF ${oa.total?oa.effPct+'%':'—'} · ${oa.perfect}/${oa.total}</small></div></div>
  <h2>Lectura ejecutiva</h2><div class="ins">${insights.map(x=>`<div>${v757Safe(x)}</div>`).join('')}</div>
  <h2>Evolución por set</h2><table class="tbl"><thead><tr><th>Set</th><th>Marcador</th><th>SAQ ace/err</th><th>REC Pos</th><th>REC Exc</th><th>ATQ Pts</th><th>ATQ EFF</th><th>BLQ</th></tr></thead><tbody>${scoutArr(m.sets).map(s=>{const x=v757SetStats(m,'ours',s.number);return `<tr><td><b>S${s.number}</b></td><td>${s.scoreUs}-${s.scoreOpponent}</td><td>${x.s.perfect}/${x.s.error}</td><td>${x.r.total?x.r.posPct+'%':'·'}</td><td>${x.r.total?x.r.excPct+'%':'·'}</td><td>${x.a.total?x.a.ptsPct+'%':'·'}</td><td>${x.a.total?x.a.effPct+'%':'·'}</td><td>${x.b.perfect}</td></tr>`}).join('')}</tbody></table><div class="foot"><span>${a.rallies.length} rallies · ${a.actions.length} acciones</span><span>Página 1 · Resumen ejecutivo</span></div></div>`;
  const page2=`<div class="v757-pro">${common}${head('Rendimiento individual',2)}<h2>${v757Safe(EQUIPOS[equipoActivo].nombre)}</h2>${playerTable(po)}<h2>${v757Safe(m.opponent||'Rival')}</h2>${playerTable(pr)}<div class="foot"><span>G-P = puntos directos - pérdidas terminales atribuibles.</span><span>Página 2 · Jugadores</span></div></div>`;
  const pO=[v757PhaseAttack(seqO.rows,'positive'),v757PhaseAttack(seqO.rows,'negative'),v757PhaseAttack(seqO.rows,'counter')],pR=[v757PhaseAttack(seqR.rows,'positive'),v757PhaseAttack(seqR.rows,'negative'),v757PhaseAttack(seqR.rows,'counter')],labs=['1er ataque tras recepción +/#','1er ataque tras recepción negativa','Contraataque (K2)'];
  const page3=`<div class="v757-pro">${common}${head('K1, K2 y rotaciones',3)}<div class="twocol"><div><h2>Nuestras rotaciones</h2>${rotTable(a.rotations)}</div><div><h2>Rotaciones rival</h2>${rotTable(a.opponentRotations)}</div></div><h2>Ataque según fase</h2><table class="tbl"><thead><tr><th>Fase</th><th>N Tot</th><th>N Pts</th><th>N Err</th><th>N Blq</th><th>N Pts%</th><th>R Tot</th><th>R Pts</th><th>R Err</th><th>R Blq</th><th>R Pts%</th></tr></thead><tbody>${labs.map((l,i)=>`<tr><td><b>${v757Safe(l)}</b></td><td>${pO[i].total}</td><td>${pO[i].pts}</td><td>${pO[i].err}</td><td>${pO[i].blq}</td><td>${pO[i].pct}%</td><td>${pR[i].total}</td><td>${pR[i].pts}</td><td>${pR[i].err}</td><td>${pR[i].blq}</td><td>${pR[i].pct}%</td></tr>`).join('')}</tbody></table><h2>K1 por calidad de recepción</h2><table class="tbl"><thead><tr><th>Recepción</th><th>Rallies</th><th>K1 ganados</th><th>Side-out</th></tr></thead><tbody>${seqO.byReception.map(x=>`<tr><td><b>${x.ev}</b></td><td>${x.total}</td><td>${x.won}</td><td>${x.total?x.pct+'%':'·'}</td></tr>`).join('')}</tbody></table><div class="foot"><span>K1 = recepción · K2 = saque.</span><span>Página 3 · Fases y rotaciones</span></div></div>`;
  const dist=scoutDistributionRows(m,'ours',''),counts={};dist.forEach(x=>{const k=x.target||'Sin destino';counts[k]=(counts[k]||0)+1});
  const page4=`<div class="v757-pro">${common}${head('Distribución y calidad de datos',4)}<div class="twocol"><div><h2>Distribución del colocador</h2><table class="tbl"><thead><tr><th>Destino / combinación</th><th>Total</th><th>Uso</th></tr></thead><tbody>${Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<tr><td><b>${v757Safe(k)}</b></td><td>${v}</td><td>${dist.length?v757Pct(v,dist.length):0}%</td></tr>`).join('')||'<tr><td colspan="3">Sin distribución codificada.</td></tr>'}</tbody></table></div><div><h2>Comparativa de fundamentos</h2><table class="tbl"><thead><tr><th>Fundamento</th><th>Nosotros</th><th>Rival</th></tr></thead><tbody><tr><td><b>Saque ace/error</b></td><td>${os.perfect}/${os.error}</td><td>${rs.perfect}/${rs.error}</td></tr><tr><td><b>Recepción Pos%</b></td><td>${or.total?or.posPct+'%':'·'}</td><td>${rr.total?rr.posPct+'%':'·'}</td></tr><tr><td><b>Recepción Exc%</b></td><td>${or.total?or.perfPct+'%':'·'}</td><td>${rr.total?rr.perfPct+'%':'·'}</td></tr><tr><td><b>Ataque Pts%</b></td><td>${oa.total?oa.perfPct+'%':'·'}</td><td>${ra.total?ra.perfPct+'%':'·'}</td></tr><tr><td><b>Ataque EFF%</b></td><td>${oa.total?oa.effPct+'%':'·'}</td><td>${ra.total?ra.effPct+'%':'·'}</td></tr><tr><td><b>Bloqueos punto</b></td><td>${ob.perfect}</td><td>${rb.perfect}</td></tr></tbody></table></div></div><h2>Calidad de la muestra</h2><div class="ins"><div>Rallies cerrados: <b>${a.rallies.length}</b>. Acciones registradas: <b>${a.actions.length}</b>.</div><div>Las cifras que no tienen acciones registradas se muestran como “·” o “—”; no se convierten en cero.</div><div>Para interpretar rotaciones se recomienda una muestra mínima de 3 rallies y, preferiblemente, varias repeticiones por set.</div></div><div class="foot"><span>Informe descriptivo basado en el scouting registrado.</span><span>Página 4 · Distribución y metodología</span></div></div>`;
  const recO=v890PdfRecSubtype(m,'ours'),recR=v890PdfRecSubtype(m,'opponent'),
    setO=v890PdfSetTempo(m,'ours'),setR=v890PdfSetTempo(m,'opponent'),
    atkO=v890PdfAttackTempo(m,'ours'),atkR=v890PdfAttackTempo(m,'opponent'),
    codeO=v890PdfAttackCodes(m,'ours'),codeR=v890PdfAttackCodes(m,'opponent'),
    atkTypeO=v890PdfSimpleGroups(m,'ours','A','skillSubtype'),atkTypeR=v890PdfSimpleGroups(m,'opponent','A','skillSubtype'),
    setGestureO=v890PdfSimpleGroups(m,'ours','E','skillSubtype'),setGestureR=v890PdfSimpleGroups(m,'opponent','E','skillSubtype'),
    blockO=v890PdfSimpleGroups(m,'ours','B','skillSubtype'),blockR=v890PdfSimpleGroups(m,'opponent','B','skillSubtype');

  const recTable=(rows)=>`<table class="tbl"><thead><tr><th>Tipo recepción</th><th>Tot</th><th>Pos%</th><th>Exc%</th><th>Err</th><th>SO%</th><th>Contacto</th><th>Origen DV</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${v757Safe(x.label)}</b></td><td>${x.total}</td><td>${x.pos}%</td><td>${x.exc}%</td><td>${x.err}</td><td>${x.so}%</td><td>${x.contact==='—'?'—':'Z'+v757Safe(x.contact)}</td><td>${x.source==='—'?'—':'Z'+v757Safe(x.source)}</td></tr>`).join('')||'<tr><td colspan="8">Sin subtype de recepción codificado.</td></tr>'}</tbody></table>`;
  const setTempoTable=(rows)=>`<table class="tbl"><thead><tr><th>Tempo</th><th>Tot</th><th>Uso</th><th>G-P téc.</th><th>Set code</th><th>Destino VC</th><th>Set type</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${v757Safe(x.label)}</b></td><td>${x.total}</td><td>${x.use}%</td><td>${v757Gp(x.gp)}</td><td>${v757Safe(x.call)}</td><td>${v757Safe(x.target)}</td><td>${v757Safe(x.type)}</td></tr>`).join('')||'<tr><td colspan="7">Sin tempo de colocación codificado.</td></tr>'}</tbody></table>`;
  const attackTempoTable=(rows)=>`<table class="tbl"><thead><tr><th>Tempo</th><th>Tot</th><th>Uso</th><th>Kill%</th><th>Err</th><th>Blq</th><th>EFF</th><th>Code</th><th>Tipo</th><th>Destino</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${v757Safe(x.label)}</b></td><td>${x.total}</td><td>${x.use}%</td><td>${x.kill}%</td><td>${x.err}</td><td>${x.blk}</td><td>${x.eff}%</td><td>${v757Safe(x.code)}</td><td>${v757Safe(x.sub)}</td><td>${v757Safe(x.dest)}</td></tr>`).join('')||'<tr><td colspan="10">Sin tempo de ataque codificado.</td></tr>'}</tbody></table>`;
  const codeTable=(rows)=>`<table class="tbl"><thead><tr><th>Attack code</th><th>Tot</th><th>Uso</th><th>Kill%</th><th>Err</th><th>Blq</th><th>EFF</th><th>Tempo</th><th>Tipo</th><th>Destino</th></tr></thead><tbody>${rows.slice(0,14).map(x=>`<tr><td><b>${v757Safe(x.key)}</b></td><td>${x.total}</td><td>${x.use}%</td><td>${x.kill}%</td><td>${x.err}</td><td>${x.blk}</td><td>${x.eff}%</td><td>${v757Safe(x.tempo)}</td><td>${v757Safe(x.sub)}</td><td>${v757Safe(x.dest)}</td></tr>`).join('')||'<tr><td colspan="10">Sin attack_code codificado.</td></tr>'}</tbody></table>`;
  const simpleTable=(rows,label)=>`<table class="tbl"><thead><tr><th>${v757Safe(label)}</th><th>Tot</th><th>Uso</th><th>Pts</th><th>Err</th><th>Blq</th><th>EFF</th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${v757Safe(x.key)}</b></td><td>${x.total}</td><td>${x.use}%</td><td>${x.pts}</td><td>${x.err}</td><td>${x.blk}</td><td>${x.eff}%</td></tr>`).join('')||'<tr><td colspan="7">Sin datos codificados.</td></tr>'}</tbody></table>`;

  const page5=`<div class="v757-pro">${common}${head('DataVolley · recepción y colocación',5)}
    <h2>${v757Safe(EQUIPOS[equipoActivo].nombre)} · tipo de recepción</h2>${recTable(recO)}
    <h2>${v757Safe(m.opponent||'Rival')} · tipo de recepción</h2>${recTable(recR)}
    <div class="twocol"><div><h2>Nuestra colocación · tempo</h2>${setTempoTable(setO)}</div><div><h2>Colocación rival · tempo</h2>${setTempoTable(setR)}</div></div>
    <div class="twocol"><div><h2>Nuestro gesto de colocación</h2>${simpleTable(setGestureO,'Gesto')}</div><div><h2>Gesto rival</h2>${simpleTable(setGestureR,'Gesto')}</div></div>
    <div class="foot"><span>Recepción: subtype + contacto físico + origen DataVolley.</span><span>Página 5 · Recepción y colocación</span></div></div>`;

  const page6=`<div class="v757-pro">${common}${head('DataVolley · ataque, bloqueo y destino',6)}
    <div class="twocol"><div><h2>Nuestro ataque · tempo</h2>${attackTempoTable(atkO)}</div><div><h2>Ataque rival · tempo</h2>${attackTempoTable(atkR)}</div></div>
    <h2>Nuestros attack codes</h2>${codeTable(codeO)}
    <h2>Attack codes rival</h2>${codeTable(codeR)}
    <div class="twocol"><div><h2>Tipo de ataque propio</h2>${simpleTable(atkTypeO,'Skill subtype')}</div><div><h2>Tipo de ataque rival</h2>${simpleTable(atkTypeR,'Skill subtype')}</div></div>
    <div class="twocol"><div><h2>Bloqueo propio · subtype</h2>${simpleTable(blockO,'Block subtype')}</div><div><h2>Bloqueo rival · subtype</h2>${simpleTable(blockR,'Block subtype')}</div></div>
    <div class="ins"><div><b>Destinos:</b> los ataques por zonas conservan origen→destino y los ataques por conos aparecen como C1–C8.</div><div><b>Campos no codificados:</b> se muestran como “Sin dato”; Volley Coach no los infiere artificialmente.</div></div>
    <div class="foot"><span>Tempo Q/U/T/M/H/O · attack_code · skill_subtype · zonas/conos.</span><span>Página 6 · Ataque y bloqueo DataVolley</span></div></div>`;
  const audit=v961Integrity(m),dirsO=v961Group(v961Rows(m,'ours','A'),a=>a.attackDirection),dirsR=v961Group(v961Rows(m,'opponent','A'),a=>a.attackDirection),locO=v961Group(v961Rows(m,'ours','A'),a=>a.endCone?`Cono C${a.endCone}`:(a.dvEndCone?`Cono C${a.dvEndCone}`:(a.dvEndSubzone?`Z${a.dvEndZone||a.endZone}${a.dvEndSubzone}`:(a.endZone?`Z${a.endZone}`:'')))),locR=v961Group(v961Rows(m,'opponent','A'),a=>a.endCone?`Cono C${a.endCone}`:(a.dvEndCone?`Cono C${a.dvEndCone}`:(a.dvEndSubzone?`Z${a.dvEndZone||a.endZone}${a.dvEndSubzone}`:(a.endZone?`Z${a.endZone}`:'')))),blkComboO=v961Group(v961Rows(m,'ours','B'),a=>`${a.skillSubtype||'Sin subtype'} · ${a.blockers?`${a.blockers}B`:'sin tamaño'} · ${a.blockTargetNumber?`vs #${a.blockTargetNumber}`:(a.blockTargetLabel?`vs ${a.blockTargetLabel}`:'sin objetivo')}`),blkComboR=v961Group(v961Rows(m,'opponent','B'),a=>`${a.skillSubtype||'Sin subtype'} · ${a.blockers?`${a.blockers}B`:'sin tamaño'} · ${a.blockTargetNumber?`vs #${a.blockTargetNumber}`:(a.blockTargetLabel?`vs ${a.blockTargetLabel}`:'sin objetivo')}`),phaseO=v961Group(v961Rows(m,'ours'),a=>[a.dvPointPhase,a.dvPhase,a.dvAttackPhase].filter(Boolean).join(' / ')),phaseR=v961Group(v961Rows(m,'opponent'),a=>[a.dvPointPhase,a.dvPhase,a.dvAttackPhase].filter(Boolean).join(' / '));
  const page7=`<div class="v757-pro">${common}${head('Trazabilidad y cobertura técnica',7)}<div class="cards"><div class="card"><span>Rallies cerrados</span><b>${audit.rallies}</b><small>base oficial</small></div><div class="card"><span>Acciones cerradas</span><b>${audit.closedActions}</b><small>análisis + PDF</small></div><div class="card"><span>Rally en curso</span><b>${audit.liveActions}</b><small>pendientes</small></div><div class="card"><span>Integridad</span><b>${audit.ok?'OK':'REVISAR'}</b><small>${audit.issues.length} incidencias</small></div></div><div class="twocol"><div><h2>${v757Safe(EQUIPOS[equipoActivo].nombre)} · cobertura</h2>${v961CoverageTable(audit.ours)}</div><div><h2>${v757Safe(m.opponent||'Rival')} · cobertura</h2>${v961CoverageTable(audit.opponent)}</div></div><div class="twocol"><div><h2>Dirección de ataque propia</h2>${v961GroupTable(dirsO,'Dirección')}</div><div><h2>Dirección de ataque rival</h2>${v961GroupTable(dirsR,'Dirección')}</div></div><div class="twocol"><div><h2>Destino zona / subzona / cono</h2>${v961GroupTable(locO,'Destino')}</div><div><h2>Destino rival</h2>${v961GroupTable(locR,'Destino')}</div></div><div class="twocol"><div><h2>Bloqueo subtype / tamaño / objetivo</h2>${v961GroupTable(blkComboO,'Bloqueo')}</div><div><h2>Bloqueo rival</h2>${v961GroupTable(blkComboR,'Bloqueo')}</div></div><div class="twocol"><div><h2>Fases DataVolley</h2>${v961GroupTable(phaseO,'Point / Phase / Attack')}</div><div><h2>Fases rival</h2>${v961GroupTable(phaseR,'Point / Phase / Attack')}</div></div><div class="ins">${audit.issues.length?audit.issues.map(x=>`<div><b>REVISAR:</b> ${v757Safe(x)}</div>`).join(''):`<div><b>Integridad verificada:</b> scouting, análisis individual y PDF comparten la misma base de acciones cerradas.</div>`}<div><b>Criterio:</b> el rally en curso se conserva en Scouting/JSON/CSV acciones, pero no entra en cifras oficiales hasta cerrar el punto.</div></div><div class="foot"><span>Código · zonas · coordenadas · subtype · tempo · set/attack code · dirección · conos · bloqueo · fases · vídeo.</span><span>Página 7 · Trazabilidad</span></div></div>`;
  return [page1,page2,page3,page4,page5,page6,page7];
}
/* VC2078_FN_END:v757ProPages */
window.VC_SCOUT_REPORT_LAYOUT_2078=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages,scopeMatch});
})();
/* VC2078_SCOUT_REPORT_LAYOUT_END */


/* ===== V5.11.5 · FIX PDF ENTRENAMIENTO + PDF PARTIDO PROFESIONAL ===== */

function vcSafeArray(v){return Array.isArray(v)?v:[]}
function vcUniqueNumbers(v){return [...new Set(vcSafeArray(v).map(Number).filter(Number.isFinite))]}
function vcUniqueStrings(v){return [...new Set(vcSafeArray(v).map(x=>String(x||'').trim()).filter(Boolean))]}
function vcRosterLabelFromPlayer(p){return `${p?.number!==''&&p?.number!=null?'#'+p.number+' · ':''}${String(p?.name||'Jugador')}`}
function vcRosterSnapshotForIds(ids,teamId=equipoActivo){
  const set=new Set(vcUniqueNumbers(ids)),players=vcTeamPlayers(teamId);
  return players.filter(p=>set.has(Number(p.id))).map(p=>({id:Number(p.id),name:String(p.name||''),number:p.number??'',positions:typeof ppPositions==='function'?ppPositions(p):[p.position,p.secondaryPosition].filter(Boolean)}));
}
function vcRosterLabelsForIds(ids,teamId=equipoActivo){
  const wanted=vcUniqueNumbers(ids),players=vcTeamPlayers(teamId),byId=new Map(players.map(p=>[Number(p.id),p]));
  return wanted.map(id=>byId.has(id)?vcRosterLabelFromPlayer(byId.get(id)):`Jugador ${id}`);
}
function vcResolvedSessionRoster(h,teamId=equipoActivo){
  let snapshot=vcSafeArray(h?.participantSnapshot).filter(Boolean).map(x=>({...x}));
  let ids=vcUniqueNumbers(h?.playerIds);
  if(!ids.length&&snapshot.length)ids=vcUniqueNumbers(snapshot.map(x=>x.id));
  // Sesión abierta: tomar directamente los checks visibles, que son la fuente más reciente.
  try{
    const domIds=typeof rosterSeleccionados==='function'?vcUniqueNumbers(rosterSeleccionados()):[];
    const belongsToCurrent=h?.__vcCurrentPdf===true;
    if(belongsToCurrent&&domIds.length){ids=domIds;snapshot=vcRosterSnapshotForIds(ids,teamId)}
  }catch{}
  // Respaldo desde la planificación enlazada.
  if(!ids.length&&h?.planificacionId){
    const p=(planificacion||[]).find(x=>Number(x.id)===Number(h.planificacionId));
    if(p){ids=vcUniqueNumbers(p.playerIds);if(!snapshot.length)snapshot=vcSafeArray(p.participantSnapshot).map(x=>({...x}))}
  }
  let labels=snapshot.length?snapshot.map(vcSnapshotLabel):vcRosterLabelsForIds(ids,teamId);
  if(!snapshot.length&&ids.length)snapshot=vcRosterSnapshotForIds(ids,teamId);
  return {ids,labels:vcUniqueStrings(labels),snapshot};
}
function vcResolvedExerciseRoster(e,h,teamId,sessionRoster){
  const hasExplicitIds=Array.isArray(e?.playerIds),hasExplicitSnap=Array.isArray(e?.participantSnapshot)&&e.participantSnapshot.length>0;
  let ids=hasExplicitIds?vcUniqueNumbers(e.playerIds):(hasExplicitSnap?vcUniqueNumbers(e.participantSnapshot.map(x=>x.id)):sessionRoster.ids.slice());
  let labels=hasExplicitSnap?e.participantSnapshot.map(vcSnapshotLabel):(ids.length?vcRosterLabelsForIds(ids,teamId):[]);
  if(!hasExplicitIds&&!hasExplicitSnap){ids=sessionRoster.ids.slice();labels=sessionRoster.labels.slice()}
  labels=vcUniqueStrings(labels);
  const a=new Set(ids.map(Number)),b=new Set(sessionRoster.ids.map(Number));
  let all=sessionRoster.ids.length>0&&a.size===b.size&&[...a].every(x=>b.has(x));
  if(!sessionRoster.ids.length&&sessionRoster.labels.length){
    const la=new Set(labels.map(x=>x.toLowerCase())),lb=new Set(sessionRoster.labels.map(x=>x.toLowerCase()));
    all=la.size===lb.size&&[...la].every(x=>lb.has(x));
  }
  // Si el ejercicio no tenía asignación explícita, hereda a todos siempre.
  if(!hasExplicitIds&&!hasExplicitSnap)all=true;
  return {ids,labels,all,count:labels.length||ids.length||0};
}

/* Asegura que el PDF de la sesión abierta recoja los checks actuales aunque meta todavía no se hubiera serializado. */
const _datosSesionActualParaPDFV5115=datosSesionActualParaPDF;
datosSesionActualParaPDF=function(){
  guardarSesionMeta();
  const h=_datosSesionActualParaPDFV5115();
  const ids=typeof rosterSeleccionados==='function'?vcUniqueNumbers(rosterSeleccionados()):vcUniqueNumbers(meta?.playerIds);
  h.__vcCurrentPdf=true;
  if(ids.length){h.playerIds=ids;h.jugadores=String(ids.length);h.participantSnapshot=vcRosterSnapshotForIds(ids,equipoActivo)}
  return h;
};

/* PDF de entrenamiento: asistentes arriba y nombres por ejercicio solo para subgrupos. */
generarPDFEntrenamiento=function(h,equipoNombre){
  try{
    if(!window.jspdf||!window.jspdf.jsPDF)throw new Error('jsPDF no disponible');
    const {jsPDF}=window.jspdf,pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
    const W=pdf.internal.pageSize.getWidth(),H=pdf.internal.pageSize.getHeight(),M=15,FOOT=14,LH=4.6;
    const navy=[19,43,68],muted=[91,105,120],light=[245,247,249],line=[130,145,160];
    const teamId=vcTeamIdFromName(equipoNombre),sessionRoster=vcResolvedSessionRoster(h,teamId);
    let y=15;
    const normal=(size=9.6,color=navy)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(size);pdf.setTextColor(...color)};
    const bold=(size=9.6,color=navy)=>{pdf.setFont('helvetica','bold');pdf.setFontSize(size);pdf.setTextColor(...color)};
    const page=()=>{pdf.addPage();y=15};
    const ensure=(height=6)=>{if(y+height>H-FOOT)page()};
    const rule=()=>{pdf.setDrawColor(...navy);pdf.setLineWidth(.45);pdf.line(M,y,W-M,y);y+=5};
    const field=(label,value,op={})=>{
      const txt=limpiarTextoPDF(value)||'-',size=op.size||9.5,indent=op.indent||0;
      bold(size);const lab=label+':',x=M+indent,lw=pdf.getTextWidth(lab+' '),vx=x+lw,right=Number.isFinite(op.right)?op.right:(W-M),maxW=Math.max(25,right-vx);
      normal(size);const lines=pdf.splitTextToSize(txt,maxW);
      lines.forEach((t,i)=>{ensure(LH+1);if(i===0){bold(size);pdf.text(lab,x,y);normal(size);pdf.text(t,vx,y)}else{normal(size);pdf.text(t,vx,y)}y+=LH});y+=op.after==null?1.2:op.after;
    };
    const section=title=>{ensure(11);bold(13.5);pdf.text(limpiarTextoPDF(title),M,y);y+=3.5;pdf.setDrawColor(...line);pdf.setLineWidth(.25);pdf.line(M,y,W-M,y);y+=5.5};
    const blockNote=txt=>{if(limpiarTextoPDF(txt))field('Notas del bloque',txt,{size:9,after:2})};
    const court=(x,yy,w=40,hc=20)=>{pdf.setDrawColor(125,139,153);pdf.setLineWidth(.28);pdf.rect(x,yy,w,hc);const c=x+w/2,a=w/6;pdf.setLineWidth(.48);pdf.line(c,yy,c,yy+hc);pdf.setLineWidth(.22);pdf.line(c-a,yy,c-a,yy+hc);pdf.line(c+a,yy,c+a,yy+hc);pdf.setDrawColor(185,194,203);pdf.setLineWidth(.18);pdf.line(x,yy+hc/2,x+w,yy+hc/2);normal(5.8,muted);pdf.text('CAMPO',x+w/2,yy+hc+3,{align:'center'})};
    const exercise=(e0,n)=>{
      const e=enriquecerEjercicioGuardado(e0),name=limpiarTextoPDF(e.nombre)||'Ejercicio',minutes=Number(e.tiempo)||0,roster=vcResolvedExerciseRoster(e0,h,teamId,sessionRoster);
      const courtW=40,courtH=20,courtGap=5;ensure(36);
      pdf.setFillColor(...light);pdf.rect(M,y-4,W-M*2,7,'F');bold(10.5);pdf.text(`${n}. ${name}`,M+2,y);normal(9.3);pdf.text(`${minutes} min${roster.count?` · ${roster.count} jug.`:''}`,W-M-2,y,{align:'right'});y+=7;
      const cx=W-M-courtW,cy=y+1,right=cx-courtGap,pageNo=pdf.getCurrentPageInfo().pageNumber;court(cx,cy,courtW,courtH);
      field('Función',e.objetivo,{size:9.3,right});field('Desarrollo',e.descripcion,{size:9.3,right});
      const org=[e.formato?`Formato: ${limpiarTextoPDF(e.formato)}`:'',e.jugadores?`Organización: ${limpiarTextoPDF(e.jugadores)}`:'',e.material?`Material: ${limpiarTextoPDF(e.material)}`:''].filter(Boolean).join(' · ');
      field('Organización',org||'-',{size:9.3,right});
      if(!roster.all)field('Participantes',roster.labels.length?roster.labels.join(' · '):'Sin jugadores asignados',{size:9.3,right});
      field('Claves / correcciones',e.errores||'-',{size:9.3,right});if(limpiarTextoPDF(e.variantes))field('Variantes',e.variantes,{size:9.3,right});
      if(pdf.getCurrentPageInfo().pageNumber===pageNo)y=Math.max(y,cy+courtH+5);ensure(6);normal(8.5,muted);pdf.text(limpiarTextoPDF([fundamentosTexto(e),e.tipo||'',e.fase||'Parte principal',e.intensidad||'Media'].filter(Boolean).join(' · ')),M,y);y+=7;
    };
    bold(18);pdf.text('VOLLEY COACH',M,y);y+=8;bold(12.5);pdf.text('Ficha de entrenamiento',M,y);y+=8;rule();
    field('Equipo',equipoNombre||h.equipo||'Equipo',{after:1});field('Fecha',h.fecha||'-',{after:1});field('Duración',`${Number(h.duracion)||0} min`,{after:1});
    const attendeeText=sessionRoster.labels.length?sessionRoster.labels.join(' · '):(Number(h.jugadores)?`${Number(h.jugadores)} jugadores (sin nombres registrados)`:'No registrados');
    field(`Asistentes (${sessionRoster.labels.length||Number(h.jugadores)||0})`,attendeeText,{after:1});
    field('Intensidad',h.intensidad||'Media',{after:1});field('Objetivo',h.objetivo||'-',{after:1});if(Number(h.duracionObjetivo)||0)field('Objetivo de tiempo',`${Number(h.duracionObjetivo)} min`,{after:3});
    const groups=ejerciciosPorBloques(h.ejercicios||[]),notes=normalizarNotasEntreno(h.notasBloques||{},h.calentamiento||'');let counter=0;
    ORDEN_SECCIONES_ENTRENO.forEach(slug=>{const items=groups[slug]||[],note=limpiarTextoPDF(notes[slug]);if(!items.length&&!note)return;section(`${SECCIONES_ENTRENO[slug]?.numero||''} ${SECCIONES_ENTRENO[slug]?.titulo||slug}`.trim());blockNote(note);items.forEach(e=>exercise(e,++counter))});
    if(limpiarTextoPDF(h.notas)){section('Notas del entrenador');normal(9.4);pdf.splitTextToSize(limpiarTextoPDF(h.notas),W-M*2).forEach(t=>{ensure(LH);pdf.text(t,M,y);y+=LH})}
    const pages=pdf.getNumberOfPages(),date=limpiarTextoPDF(h.fecha)||fechaLocalISO();for(let i=1;i<=pages;i++){pdf.setPage(i);normal(8,muted);pdf.text(`Volley Coach · ${date} · Página ${i}/${pages}`,M,H-7)}
    const safe=String(equipoNombre||h.equipo||'Equipo').replace(/[^a-z0-9áéíóúüñ_-]+/gi,'_');pdf.save(`Entrenamiento_${safe}_${date}.pdf`);
  }catch(err){console.error(err);alert('No se pudo generar el PDF. Comprueba la conexión e inténtalo de nuevo.')}
};

/* Campo de hora de convocatoria añadido sin alterar el formulario existente. */
(function vcAddCallTimeField(){
  if($('match-call-time'))return;
  const time=$('match-time');if(!time)return;
  const label=document.createElement('label');label.id='match-call-time-field';label.innerHTML='<span>Hora de convocatoria</span><input id="match-call-time" type="time">';
  time.closest('label')?.insertAdjacentElement('afterend',label);
  const roster=$('match-roster-list');if(roster&&!document.getElementById('match-roster-legend')){const legend=document.createElement('div');legend.id='match-roster-legend';legend.className='match-roster-legend';legend.innerHTML='<span>Convocado · aparece en la lista del partido</span><span>No disponible · permite indicar motivo</span><span>No convocado · queda fuera de la convocatoria</span>';roster.before(legend)}
})();

function vcNormalizeMatchRosterStatus(m,teamId=equipoActivo){
  const raw=vcSafeArray(m?.rosterStatus);
  if(raw.length)return raw.map(r=>({id:Number(r.id)||0,status:String(r.status||'No convocado'),reason:String(r.reason||''),name:String(r.name||''),number:r.number??'',positions:vcSafeArray(r.positions)}));
  const called=new Set(vcUniqueNumbers(m?.playerIds));
  return vcTeamPlayers(teamId).map(p=>({id:Number(p.id),status:called.has(Number(p.id))?'Convocado':'No convocado',reason:'',name:String(p.name||''),number:p.number??'',positions:typeof ppPositions==='function'?ppPositions(p):[]}));
}
/* V12.5 removed unreachable function: vcMatchRosterStateMap */
function vcMatchRosterStatusChange(sel){const row=sel.closest('.match-roster-pro-row'),input=row?.querySelector('.match-roster-reason');if(!input)return;input.classList.toggle('hidden',sel.value!=='No disponible');if(sel.value!=='No disponible')input.value=''}
function matchRosterOptions(selected=[],rosterStatus=[]){
  const box=$('match-roster-list');if(!box)return;const selectedSet=new Set(vcUniqueNumbers(selected)),state=new Map(vcSafeArray(rosterStatus).map(r=>[Number(r.id),r]));
  box.innerHTML=(jugadoresEquipo||[]).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''))).map(p=>{const old=state.get(Number(p.id)),status=old?.status||(selectedSet.has(Number(p.id))?'Convocado':'No convocado'),reason=old?.reason||'',pos=ppPositions(p).join(' · ')||'Sin posición';return `<div class="match-roster-pro-row" data-player-id="${p.id}"><div class="match-roster-pro-player"><b>${p.number!==''&&p.number!=null?`#${esc(p.number)} · `:''}${esc(p.name)}</b><small>${esc(pos)}</small></div><select class="match-player-status" onchange="vcMatchRosterStatusChange(this)"><option ${status==='Convocado'?'selected':''}>Convocado</option><option ${status==='No disponible'?'selected':''}>No disponible</option><option ${status==='No convocado'?'selected':''}>No convocado</option></select><input class="match-roster-reason ${status==='No disponible'?'':'hidden'}" value="${esc(reason)}" placeholder="Motivo de la ausencia"></div>`}).join('')||'<div class="match-empty">Primero añade jugadores a este equipo.</div>';
}
function vcReadMatchRoster(){
  const rows=[...document.querySelectorAll('#match-roster-list .match-roster-pro-row')];
  const status=rows.map(row=>{const id=Number(row.dataset.playerId),p=(jugadoresEquipo||[]).find(x=>Number(x.id)===id),st=row.querySelector('.match-player-status')?.value||'No convocado',reason=String(row.querySelector('.match-roster-reason')?.value||'').trim();return {id,status:st,reason,name:String(p?.name||''),number:p?.number??'',positions:typeof ppPositions==='function'&&p?ppPositions(p):[]}});
  return {rosterStatus:status,playerIds:status.filter(x=>x.status==='Convocado').map(x=>x.id),unavailable:status.filter(x=>x.status==='No disponible')};
}

normalizarPartidos=function(list){
  return Array.isArray(list)?list.filter(Boolean).map(m=>{
    const base={id:Number(m.id)||Date.now(),date:String(m.date||''),time:String(m.time||''),callTime:String(m.callTime||''),competition:String(m.competition||''),round:String(m.round||''),opponent:String(m.opponent||''),venue:String(m.venue||'Casa'),status:String(m.status||'Programado'),setsFor:m.setsFor===''?'':Number(m.setsFor||0),setsAgainst:m.setsAgainst===''?'':Number(m.setsAgainst||0),setDetail:String(m.setDetail||''),notes:String(m.notes||''),focus:Array.isArray(m.focus)?m.focus:[],playerIds:vcUniqueNumbers(m.playerIds),participantSnapshot:Array.isArray(m.participantSnapshot)?clonar(m.participantSnapshot):[],rosterStatus:vcSafeArray(m.rosterStatus).map(r=>({...r,positions:vcSafeArray(r.positions)}))};
    if(!base.rosterStatus.length&&base.playerIds.length){
      const snaps=new Map(base.participantSnapshot.map(x=>[Number(x.id),x]));
      base.rosterStatus=base.playerIds.map(id=>{const x=snaps.get(Number(id));return {id:Number(id),status:'Convocado',reason:'',name:String(x?.name||''),number:x?.number??'',positions:vcSafeArray(x?.positions)}});
    }
    return base;
  }):[];
};

abrirPartidoModal=function(id=null){
  const m=id?partidosEquipo.find(x=>Number(x.id)===Number(id)):null;$('match-id').value=m?.id||'';$('match-modal-title').textContent=m?'Editar partido':'Nuevo partido';$('match-date').value=m?.date||fechaLocalISO();$('match-time').value=m?.time||'';if($('match-call-time'))$('match-call-time').value=m?.callTime||'';$('match-competition').value=m?.competition||'';$('match-round').value=m?.round||'';$('match-opponent').value=m?.opponent||'';$('match-venue').value=m?.venue||'Casa';$('match-status').value=m?.status||'Programado';$('match-sets-for').value=m?.setsFor??'';$('match-sets-against').value=m?.setsAgainst??'';$('match-set-detail').value=m?.setDetail||'';$('match-notes').value=m?.notes||'';matchFocusOptions();const fs=new Set(m?.focus||[]);document.querySelectorAll('input[name="match-focus"]').forEach(x=>x.checked=fs.has(x.value));matchRosterOptions(m?.playerIds||[],m?.rosterStatus||[]);$('match-delete-btn').classList.toggle('hidden',!m);matchToggleResult();$('match-modal').classList.add('open')
};
function vcBuildMatchRecord(existing=null){
  const roster=vcReadMatchRoster(),status=$('match-status')?.value||'Programado',playerIds=roster.playerIds;
  return {id:Number($('match-id')?.value)||Date.now(),date:$('match-date')?.value||fechaLocalISO(),time:$('match-time')?.value||'',callTime:$('match-call-time')?.value||'',competition:String($('match-competition')?.value||'').trim(),round:String($('match-round')?.value||'').trim(),opponent:String($('match-opponent')?.value||'').trim()||'Rival',venue:$('match-venue')?.value||'Casa',status,setsFor:status==='Jugado'?Number($('match-sets-for')?.value||0):'',setsAgainst:status==='Jugado'?Number($('match-sets-against')?.value||0):'',setDetail:String($('match-set-detail')?.value||'').trim(),notes:String($('match-notes')?.value||'').trim(),focus:[...document.querySelectorAll('input[name="match-focus"]:checked')].map(x=>x.value),playerIds,participantSnapshot:vcMatchParticipantSnapshot(playerIds,equipoActivo),rosterStatus:roster.rosterStatus};
}
guardarPartido=function(){
  const existing=partidosEquipo.find(x=>Number(x.id)===Number($('match-id')?.value)),rec=vcBuildMatchRecord(existing);if(!rec.date||!String(rec.opponent||'').trim()){alert('Añade al menos la fecha y el rival.');return}const i=partidosEquipo.findIndex(x=>Number(x.id)===Number(rec.id));if(i>=0)partidosEquipo[i]=rec;else partidosEquipo.push(rec);guardarPartidos();cerrarPartidoModal();renderCompetition();renderStats();renderDashboardCompetition();renderPlanificacion();
};
vcMatchFromModal=function(){const existing=partidosEquipo.find(x=>Number(x.id)===Number($('match-id')?.value));return vcBuildMatchRecord(existing)};

function vcMatchRosterForPDF(m,teamId=equipoActivo){
  let states=vcNormalizeMatchRosterStatus(m,teamId);const current=vcTeamPlayers(teamId),byId=new Map(current.map(p=>[Number(p.id),p]));
  states=states.map(r=>{const p=byId.get(Number(r.id));return {...r,name:r.name||p?.name||`Jugador ${r.id}`,number:r.number!==''&&r.number!=null?r.number:(p?.number??''),positions:vcSafeArray(r.positions).length?r.positions:(p&&typeof ppPositions==='function'?ppPositions(p):[])}});
  // Añade convocados históricos que ya no existan en la plantilla actual.
  vcSafeArray(m?.participantSnapshot).forEach(s=>{if(!states.some(r=>Number(r.id)===Number(s.id)))states.push({id:Number(s.id)||0,status:'Convocado',reason:'',name:s.name||'Jugador',number:s.number??'',positions:vcSafeArray(s.positions)})});
  return states;
}
function vcMatchPlayerLine(r){const left=`${r.number!==''&&r.number!=null?'#'+r.number+' · ':''}${r.name||'Jugador'}`,pos=vcSafeArray(r.positions).filter(Boolean).join(' / ');return pos?`${left} · ${pos}`:left}

generarPDFPartido=function(m,teamId=equipoActivo){
  try{
    if(!window.jspdf||!window.jspdf.jsPDF)throw new Error('jsPDF no disponible');
    const {jsPDF}=window.jspdf,pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),W=pdf.internal.pageSize.getWidth(),H=pdf.internal.pageSize.getHeight(),M=15,FOOT=14,LH=4.8;
    const navy=[19,43,68],muted=[91,105,120],light=[245,247,249],line=[130,145,160];let y=15;
    const normal=(s=9.6,c=navy)=>{pdf.setFont('helvetica','normal');pdf.setFontSize(s);pdf.setTextColor(...c)},bold=(s=9.6,c=navy)=>{pdf.setFont('helvetica','bold');pdf.setFontSize(s);pdf.setTextColor(...c)},page=()=>{pdf.addPage();y=15},ensure=(h=6)=>{if(y+h>H-FOOT)page()};
    const rule=()=>{pdf.setDrawColor(...navy);pdf.setLineWidth(.45);pdf.line(M,y,W-M,y);y+=5};
    const field=(label,value,after=1.2)=>{const txt=limpiarTextoPDF(value)||'-';bold(9.5);const lab=label+':',lw=pdf.getTextWidth(lab+' '),vx=M+lw,maxW=W-M-vx;normal(9.5);const ls=pdf.splitTextToSize(txt,Math.max(25,maxW));ls.forEach((t,i)=>{ensure(LH+1);if(i===0){bold(9.5);pdf.text(lab,M,y);normal(9.5);pdf.text(t,vx,y)}else{normal(9.5);pdf.text(t,vx,y)}y+=LH});y+=after};
    const section=t=>{ensure(11);bold(13.5);pdf.text(t,M,y);y+=3.5;pdf.setDrawColor(...line);pdf.setLineWidth(.25);pdf.line(M,y,W-M,y);y+=5.5};
    const listRow=(text,index,sub='')=>{ensure(sub?11:7);pdf.setFillColor(...light);pdf.rect(M,y-3.7,W-M*2,sub?9:6.7,'F');bold(9.3);pdf.text(`${index}.`,M+2,y);normal(9.3);const main=pdf.splitTextToSize(limpiarTextoPDF(text),W-M*2-12);pdf.text(main,M+8,y);y+=main.length*LH;if(sub){normal(8.8,muted);const sl=pdf.splitTextToSize(limpiarTextoPDF(sub),W-M*2-8);pdf.text(sl,M+8,y);y+=sl.length*4.2}y+=2.5};
    bold(18);pdf.text('VOLLEY COACH',M,y);y+=8;bold(12.5);pdf.text('Ficha de partido',M,y);y+=8;rule();
    field('Equipo',EQUIPOS[teamId]?.nombre||'Equipo',1);field('Fecha',m.date||'-',1);if(m.callTime)field('Hora de convocatoria',m.callTime,1);if(m.time)field('Hora del partido',m.time,1);field('Rival',m.opponent||'-',1);field('Competición',m.competition||'-',1);field('Jornada / fase',m.round||'-',1);field('Condición',m.venue||'-',1);field('Estado',m.status||'Programado',3);
    if(m.status==='Jugado'){section('Resultado');field('Resultado',`${Number(m.setsFor)||0} – ${Number(m.setsAgainst)||0}`,1);if(limpiarTextoPDF(m.setDetail))field('Marcadores de sets',m.setDetail,3)}
    const roster=vcMatchRosterForPDF(m,teamId),called=roster.filter(r=>r.status==='Convocado'),unavailable=roster.filter(r=>r.status==='No disponible');
    section(`Convocatoria · ${called.length} jugador${called.length===1?'':'es'}`);
    if(called.length)called.forEach((r,i)=>listRow(vcMatchPlayerLine(r),i+1));else{normal(9.4,muted);pdf.text('No hay jugadores convocados registrados.',M,y);y+=8}
    if(unavailable.length){section('No disponibles');unavailable.forEach((r,i)=>listRow(vcMatchPlayerLine(r),i+1,r.reason?`Motivo: ${r.reason}`:'Motivo no indicado'))}
    if(vcSafeArray(m.focus).length){section('Prioridades detectadas');field('Trabajar',m.focus.join(' · '),3)}
    if(limpiarTextoPDF(m.notes)){section('Notas / lectura del partido');normal(9.5);pdf.splitTextToSize(limpiarTextoPDF(m.notes),W-M*2).forEach(t=>{ensure(LH);pdf.text(t,M,y);y+=LH})}
    const pages=pdf.getNumberOfPages(),date=limpiarTextoPDF(m.date)||fechaLocalISO();for(let i=1;i<=pages;i++){pdf.setPage(i);normal(8,muted);pdf.text(`Volley Coach · Partido · ${date} · Página ${i}/${pages}`,M,H-7)}const rival=String(m.opponent||'Rival').replace(/[^a-z0-9áéíóúüñ_-]+/gi,'_');pdf.save(`Partido_${rival}_${date}.pdf`);
  }catch(err){console.error(err);alert('No se pudo generar el PDF del partido. Comprueba la conexión e inténtalo de nuevo.')}
};

/* Actualiza visualmente tarjetas para mostrar convocatoria cuando exista. */
const _matchCardV5115=matchCard;
matchCard=function(m){let h=_matchCardV5115(m);const unavailable=vcNormalizeMatchRosterStatus(m,equipoActivo).filter(r=>r.status==='No disponible').length,call=m.callTime?`Conv. ${esc(m.callTime)}`:'';if(call||unavailable)h=h.replace('<div class="match-actions">',`<div class="match-meta">${call}${call&&unavailable?' · ':''}${unavailable?`${unavailable} no disponible${unavailable===1?'':'s'}`:''}</div><div class="match-actions">`);return h};

/* Migra en memoria partidos existentes para que los nuevos campos entren en la nube/local. */
(function vcMigrateV5115(){
  ['infantil','cadete'].forEach(t=>{if(equiposData?.[t])equiposData[t].partidos=normalizarPartidos(equiposData[t].partidos||[])});partidosEquipo=normalizarPartidos(equiposData?.[equipoActivo]?.partidos||partidosEquipo||[]);if(equiposData?.[equipoActivo])equiposData[equipoActivo].partidos=partidosEquipo;try{guardarEstadoLocalSinCloud()}catch{};renderCompetition();renderPlanificacion();
})();
