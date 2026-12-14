/* V20.7.49 · Canonical read-only report module. Dependencies are supplied per match.
 * Classic HTML uses a generated compatibility block; Vite installs this ESM API. */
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
export const reportLayout=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages,scopeMatch});
export {v2079CreateReportHelpers as createReportHelpers};
