/* V20.7.18 · Historical, bench and opponent UI in original synchronous execution order. */
/* VC20718_SOURCE_BEGIN:096-vc155-bench-runtime.js */

(()=>{
'use strict';
const VERSION='15.5.0', $=id=>document.getElementById(id), B=()=>window.VC_SCOUT_VIDEO_BRIDGE||null;
const arr=x=>Array.isArray(x)?x:[];
const pct=(w,n)=>n?`${Math.round(100*w/n)}%`:'—';
const number=x=>Number.isFinite(Number(x))?Number(x):0;
const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lastSelector='',lastSignature='',lastTeam='',viewReady=false;
function analyse(m){
  const sets=arr(m?.sets),cur=sets.find(s=>number(s.number)===number(m?.currentSet))||sets.at(-1)||null;
  const all=sets.flatMap(s=>arr(s?.rallies).filter(r=>r?.winner==='ours'||r?.winner==='opponent').map(r=>({...r,__set:number(s.number)})));
  const current=arr(cur?.rallies).filter(r=>r?.winner==='ours'||r?.winner==='opponent');
  const side=all.filter(r=>r.servingBefore==='opponent'),breaks=all.filter(r=>r.servingBefore==='ours');
  const soWins=side.filter(r=>r.winner==='ours').length,bpWins=breaks.filter(r=>r.winner==='ours').length;
  const rot=Number(m?.rotationNo)||1;
  const rotations=Array.from({length:6},(_,i)=>{const r=i+1,rallies=side.filter(x=>number(x.rotationBefore)===r);return {rotation:r,total:rallies.length,wins:rallies.filter(x=>x.winner==='ours').length}});
  const own=current.filter(r=>r.winner==='ours').length,opp=current.length-own;
  const recent=current.slice(-5),recentWon=recent.filter(r=>r.winner==='ours').length;
  let losses=0;for(let i=current.length-1;i>=0&&current[i]?.winner==='opponent';i--)losses++;
  const alerts=[];
  if(losses>=3)alerts.push({level:'danger',title:`${losses} puntos consecutivos del rival`,detail:'Revisar la secuencia de recepción y la rotación antes de decidir un ajuste.'});
  const rotation=rotations.find(x=>x.rotation===rot);
  if(rotation&&rotation.total>=5&&rotation.wins/rotation.total<.45)alerts.push({level:'warning',title:`K1 bajo en R${rot}: ${pct(rotation.wins,rotation.total)}`,detail:`${rotation.wins} de ${rotation.total} side-outs ganados en esta rotación. Conviene contrastar con el vídeo.`});
  const rec=all.flatMap(r=>arr(r.actions)).filter(a=>a?.team==='ours'&&a?.skill==='R').slice(-12);
  const bad=rec.filter(a=>['-','/','='].includes(a.evaluation)).length;
  if(rec.length>=6&&bad/rec.length>=.5)alerts.push({level:'warning',title:'Recepción negativa en las últimas acciones',detail:`${bad} de ${rec.length} recepciones evaluadas como negativas, muy negativas o error.`});
  if(cur&&Math.max(number(cur.scoreUs),number(cur.scoreOpponent))>=20&&Math.abs(number(cur.scoreUs)-number(cur.scoreOpponent))<=2&&m?.status!=='finished')alerts.push({level:'info',title:'Final de set igualado',detail:`Marcador ${number(cur.scoreUs)}–${number(cur.scoreOpponent)}: comprobar saque, orden de rotación y próximos enfrentamientos.`});
  return {cur,all,current,side,breaks,soWins,bpWins,rot,rotations,rotation,recent,recentWon,losses,alerts,own,opp,sets};
}
function selected(){const all=arr(B()?.getMatches?.()).filter(x=>x&&x.id),wanted=String($('vc155-match')?.value||'');return all.find(x=>String(x.id)===wanted)||B()?.getActive?.()||all.slice().sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')))[0]||null}
function chooseMatches(force=false){
  const select=$('vc155-match');if(!select)return;
  const all=arr(B()?.getMatches?.()).filter(m=>m&&m.id).slice().sort((a,b)=>String(b.updatedAt||b.date||'').localeCompare(String(a.updatedAt||a.date||'')));
  const key=all.map(m=>[m.id,m.updatedAt?.slice(0,10),m.opponent,m.status].join(':')).join('|');
  if(!force&&key===lastSelector)return;
  const old=select.value,active=String(B()?.getActiveId?.()||''),want=old&&all.some(m=>String(m.id)===old)?old:(active&&all.some(m=>String(m.id)===active)?active:String(all[0]?.id||''));
  select.replaceChildren();
  if(!all.length){const opt=document.createElement('option');opt.textContent='Sin partidos';opt.value='';select.appendChild(opt)}
  all.forEach(m=>{const option=document.createElement('option');option.value=String(m.id);option.textContent=`${m.date||''} · ${m.opponent||'Rival'} · ${m.status==='finished'?'Finalizado':'En curso'}`;select.appendChild(option)});
  select.value=want;lastSelector=key;
}
function set(id,value){const el=$(id);if(el)el.textContent=String(value??'')}
function connection(){
  const el=$('vc155-connection');if(!el)return;
  let state='';try{state=String(window.VC_DEVICE_SYNC?.diagnostics?.()?.realtimeState||'')}catch(_){}
  const online=typeof navigator.onLine==='boolean'?navigator.onLine:true;
  el.classList.toggle('connected',online&&state==='SUBSCRIBED');el.classList.toggle('offline',!online);
  el.textContent=!online?'Sin conexión · datos locales':state==='SUBSCRIBED'?'Realtime conectado · lectura':'Datos disponibles · nube sin confirmar';
}
function render(force=false){
  const root=$('vc155-bench');if(!root||(!root.classList.contains('active')&&!force))return;
  chooseMatches(force);connection();
  const m=selected();$('vc155-no-match').hidden=!!m;$('vc155-main').hidden=!m;if(!m)return;
  const team=String(B()?.getTeamId?.()||'');
  const key=JSON.stringify([team,m.id,m.updatedAt,m.status,m.currentSet,m.rotationNo,m.servingTeam,arr(m.sets).map(s=>[s.number,s.scoreUs,s.scoreOpponent,s.finished,arr(s.rallies).length,arr(s.rallies).slice(-5).map(r=>[r.id,r.winner,r.editedAt,arr(r.actions).length])]),arr(m.liveRally?.actions).length]);
  if(!force&&key===lastSignature)return;lastSignature=key;lastTeam=team;
  const d=analyse(m),s=d.cur;
  set('vc155-us-name',B()?.teamName?.()||'Nuestro equipo');set('vc155-op-name',m.opponent||'Rival');
  set('vc155-us-score',s?.scoreUs??0);set('vc155-opp-score',s?.scoreOpponent??0);set('vc155-set',`SET ${s?.number||m.currentSet||1}${m.status==='finished'?' · FINALIZADO':''}`);
  const won=d.sets.filter(x=>x.finished&&x.winner==='ours').length,lost=d.sets.filter(x=>x.finished&&x.winner==='opponent').length;
  set('vc155-sets',`Sets ${won}–${lost}`);set('vc155-rotation',`Rotación R${d.rot}`);set('vc155-serve',m.servingTeam==='ours'?'Saque nuestro':'Saque rival');set('vc155-rallies',`${d.all.length} rallies cerrados`);
  set('vc155-so',pct(d.soWins,d.side.length));set('vc155-so-sub',`${d.soWins}/${d.side.length} · K1`);
  set('vc155-bp',pct(d.bpWins,d.breaks.length));set('vc155-bp-sub',`${d.bpWins}/${d.breaks.length} · K2`);
  set('vc155-rots',pct(d.rotation?.wins||0,d.rotation?.total||0));set('vc155-rots-sub',`R${d.rot} · ${d.rotation?.wins||0}/${d.rotation?.total||0} · ${d.rotation?.total<5?'muestra pequeña':'muestra observada'}`);
  set('vc155-recent',d.recent.length?`${d.recentWon}–${d.recent.length-d.recentWon}`:'—');set('vc155-recent-sub',`${d.recent.length} rallies · ganados–perdidos`);
  const alertBox=$('vc155-alerts');alertBox.replaceChildren();
  const alerts=d.alerts.length?d.alerts:[{level:'info',title:d.all.length<5?'Muestra insuficiente':'Sin alertas automáticas',detail:d.all.length<5?'Registra al menos cinco rallies cerrados para obtener una primera lectura fiable.':'No se han alcanzado los umbrales definidos para avisos tácticos.'}];
  alerts.forEach(a=>{const div=document.createElement('div');div.className='vc155-alert is-'+a.level;const b=document.createElement('b');b.textContent=a.title;const small=document.createElement('small');small.textContent=a.detail;div.append(b,small);alertBox.appendChild(div)});
  const rotations=$('vc155-rotation-list');rotations.replaceChildren();
  d.rotations.forEach(r=>{const div=document.createElement('div');div.className='vc155-rotation'+(r.rotation===d.rot?' current':'');const name=document.createElement('strong');name.textContent='R'+r.rotation;const bar=document.createElement('div');bar.className='vc155-track';const fill=document.createElement('i');fill.style.width=r.total?(r.wins/r.total*100)+'%':'0%';bar.appendChild(fill);const val=document.createElement('em');val.textContent=`${pct(r.wins,r.total)} · ${r.wins}/${r.total}${r.total>0&&r.total<5?' *':''}`;div.append(name,bar,val);rotations.appendChild(div)});
  const recent=$('vc155-recent-list');recent.replaceChildren();
  if(!d.current.length){const p=document.createElement('p');p.textContent='Todavía no hay rallies cerrados en este set.';recent.appendChild(p)}
  d.current.slice(-7).reverse().forEach(r=>{const div=document.createElement('div');div.className='vc155-rally'+(r.winner==='opponent'?' lost':'');const score=document.createElement('b');score.textContent=`${number(r.scoreAfter?.us)}–${number(r.scoreAfter?.opponent)}`;const detail=document.createElement('span');detail.textContent=`R${r.rotationBefore||'?'} · ${r.servingBefore==='ours'?'Saque nuestro':'Recepción nuestra'} · ${arr(r.actions).length} acciones`;const result=document.createElement('strong');result.textContent=r.winner==='ours'?'GANADO':'PERDIDO';div.append(score,detail,result);recent.appendChild(div)});
}
function go(destination){window.v11Navigate?.(destination)}
function followMatch(destination){const m=selected();go(destination);if(!m)return;
 if(destination==='analysis'){setTimeout(()=>{const sel=$('scout-analysis-match');if(sel){sel.value=String(m.id);try{window.scoutRenderAnalysis?.()}catch(_){}}},90)}
 if(destination==='video'){setTimeout(()=>{const sel=$('v780-match');if(sel){sel.value=String(m.id);try{window.v780MatchChanged?.()}catch(_){}}},120)}
}
function copyLink(){let u;try{u=new URL(location.href);u.searchParams.set('banquillo','1');u.searchParams.set('modo','consulta');u.hash='';}catch(_){return}
  const text=u.toString();const b=$('vc155-copy-link');if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(()=>{b.textContent='Enlace copiado';setTimeout(()=>{if(b)b.textContent='Copiar enlace de consulta'},1600)},()=>window.prompt('Copia este enlace:',text))}else window.prompt('Copia este enlace:',text)
}
function cleanStrayText(){
  /* Earlier monolithic releases have escaped newline-only text nodes after sections. */
  [...document.body.childNodes].forEach(n=>{if(n.nodeType===3&&/^(?:\s|\\n)+$/.test(n.textContent||''))n.remove()});
}
function init(){if(viewReady)return;viewReady=true;cleanStrayText();
  $('vc155-match')?.addEventListener('change',()=>{lastSignature='';render(true)});
  const role=$('vc155-role');if(role){try{role.value=localStorage.getItem('vc155_bench_role')||'coach'}catch(_){role.value='coach'}$('vc155-bench').dataset.vc155Role=role.value;role.addEventListener('change',()=>{const value=['coach','assistant','analyst'].includes(role.value)?role.value:'coach';$('vc155-bench').dataset.vc155Role=value;try{localStorage.setItem('vc155_bench_role',value)}catch(_){}})}
  [['vc155-copy-link',copyLink],['vc155-to-match',()=>go('match')],['vc155-go-analysis',()=>followMatch('analysis')],['vc155-go-season',()=>go('season')],['vc155-go-video',()=>followMatch('video')],['vc155-go-scouter',()=>go('scouting')]].forEach(([id,fn])=>$(id)?.addEventListener('click',fn));
  const nav=window.v11Navigate;
  if(typeof nav==='function'&&!nav.__vc155){const wrapped=function(target){if(target!=='bench')return nav.apply(this,arguments);try{window.openWorkspace?.('scouting')}catch(_){}
      window.showView?.('vc155-bench',null);document.querySelectorAll('[data-v11-nav]').forEach(b=>b.classList.toggle('active',b.dataset.v11Nav==='bench'));
      set('v11-breadcrumb','SCOUTING / BANQUILLO');set('v11-page-title','Banquillo Pro');try{window.v11ToggleSidebar?.(false)}catch(_){}
      lastSignature='';render(true);return true};wrapped.__vc155=true;window.v11Navigate=wrapped}
  window.addEventListener('focus',()=>render(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)render(true)});
  setInterval(()=>{if($('vc155-bench')?.classList.contains('active'))render()},1300);
  try{const params=new URL(location.href).searchParams;if(params.get('banquillo')==='1')setTimeout(()=>window.v11Navigate?.('bench'),900)}catch(_){}
}
window.VC_V155_BENCH={version:VERSION,analyse,render,diagnostics:()=>({version:VERSION,viewActive:!!$('vc155-bench')?.classList.contains('active'),hasBridge:!!B(),selectedMatchId:selected()?.id||null})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* VC20718_SOURCE_END:096-vc155-bench-runtime.js */

/* VC20718_SOURCE_BEGIN:097-vc156-historical-pro-runtime.js */

(()=>{
'use strict';
const VERSION='15.6.0', $=id=>document.getElementById(id), arr=x=>Array.isArray(x)?x:[], B=()=>window.VC_SCOUT_REPORT_BRIDGE||null, S=()=>window.VC_STATS_ENGINE||null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number.isFinite(Number(v))?Number(v):0;
const percentage=(value,total)=>total>0?Math.round(value*1000/total)/10:null;
const pct=v=>v==null?'—':`${v.toLocaleString('es-ES',{maximumFractionDigits:1})}%`;
const signed=v=>v>0?'+'+v:String(v);
const delta=(a,b)=>a==null||b==null?null:Math.round((b-a)*10)/10;
const fmt=v=>v==null?'—':String(v);
const state={n:3,rival:'',player:'',finishedOnly:true,signature:'',lastRows:[],selectionMode:'team'};
function matches(){try{return arr(window.VC_V151_SEASON?.matches?.()).filter(x=>x&&x.id!=null)}catch(_){return []}}
function date(m){return String(m?.date||m?.createdAt||m?.startedAt||'').slice(0,10)}
function compareMatches(a,b){const d=date(a).localeCompare(date(b));if(d)return d;const x=Number(a.id),y=Number(b.id);return Number.isFinite(x)&&Number.isFinite(y)?x-y:String(a.id).localeCompare(String(b.id))}
function isFinished(m){return m?.status==='finished'||m?.resultComplete===true||m?.manualFinalResult?.active===true}
function setScore(m){let w=0,l=0;arr(m?.sets).forEach(s=>{const u=n(s?.scoreUs??s?.score?.us),r=n(s?.scoreOpponent??s?.score?.opponent);if(u>r)w++;else if(r>u)l++});return `${w}–${l}`}
function getRows(m){try{return arr(B()?.actionRows?.(m,false))}catch(_){return[]}}
function stats(m,key=''){
 const b=B(),rows=getRows(m),ours=rows.filter(a=>a?.team==='ours');
 let st=null;try{const full=b?.fullStats?.(m,'ours',false);st=key?arr(full?.players).find(p=>String(p?.key)===String(key)):full?.teamStat}catch(_){}
 const playerRows=key?ours.filter(a=>String(a?.playerKey??a?.playerId??'')===String(key)):ours;
 const rec=st?b?.reception?.(st):null,att=st?b?.attack?.(st):null,serve=st?b?.skill?.(st,'S'):null,block=st?b?.skill?.(st,'B'):null;
 let impact=null;try{impact=S()?.canonicalImpact?.(rows,'ours',key||'team')||b?.pointMetrics?.(m,'ours',key||'team',key?playerRows:ours)}catch(_){}
 let rallies=[];if(!key){try{rallies=arr(b?.rallies?.(m,'ours',false)).filter(x=>x?.phase==='K1'||x?.phase==='K2')}catch(_){}}
 const k1=rallies.filter(x=>x.phase==='K1'),k2=rallies.filter(x=>x.phase==='K2');
 const value={id:String(m?.id??''),date:date(m),opponent:String(m?.opponent||'Rival'),finished:isFinished(m),score:setScore(m),actions:key?arr(st?.rows).length||n(st?.total):ours.length,
   gp:n(impact?.gp),won:n(impact?.won),lost:n(impact?.lost),fp:n(impact?.fp),
   rec:n(rec?.total),recPos:n(rec?.positive),recExc:n(rec?.perfect),
   att:n(att?.total),attPts:n(att?.perfect),attErr:n(att?.error),attBlk:n(att?.blocked),
   serve:n(serve?.total),aces:n(serve?.perfect),serveErr:n(serve?.error),blocks:n(block?.perfect),
   k1:k1.length,k1w:k1.filter(x=>x.win===true).length,k2:k2.length,k2w:k2.filter(x=>x.win===true).length};
 return compute(value);
}
function compute(v){return {...v,recPct:percentage(v.recPos,v.rec),recExcPct:percentage(v.recExc,v.rec),attPtsPct:percentage(v.attPts,v.att),attEff:percentage(v.attPts-v.attErr-v.attBlk,v.att),serveEff:percentage(v.aces-v.serveErr,v.serve),sideout:percentage(v.k1w,v.k1),breakPct:percentage(v.k2w,v.k2)}}
function aggregate(rows){const base={matches:rows.length,finished:0,actions:0,gp:0,won:0,lost:0,fp:0,rec:0,recPos:0,recExc:0,att:0,attPts:0,attErr:0,attBlk:0,serve:0,aces:0,serveErr:0,blocks:0,k1:0,k1w:0,k2:0,k2w:0};for(const x of rows){base.finished+=x.finished?1:0;for(const k of Object.keys(base)){if(k==='matches'||k==='finished')continue;base[k]+=n(x[k])}}return compute(base)}
function filtered(){const all=matches(),rivals=[...new Set(all.map(m=>String(m.opponent||'Rival')))].sort((a,b)=>a.localeCompare(b,'es'));
 const selector=$('v156-rival');if(selector){const prev=state.rival;selector.replaceChildren(new Option('Todos los rivales',''),...rivals.map(x=>new Option(x,x)));if(prev&&rivals.includes(prev))selector.value=prev;else{state.rival='';selector.value=''}}
 return all.filter(m=>(!state.rival||String(m.opponent||'Rival')===state.rival)&&(!state.finishedOnly||isFinished(m)))
 .sort(compareMatches)}
function selected(){const ms=filtered(),rows=ms.map(m=>stats(m,state.player)),latest=rows.slice(-state.n),previous=rows.slice(-2*state.n,-state.n);
 return {matches:ms,rows,latest,previous,latestStats:aggregate(latest),previousStats:aggregate(previous)}
}
function diffCell(a,b,threshold=false,denA=0,denB=0,suffix='%'){
 if(a==null||b==null)return'<td>—</td>';
 const d=delta(a,b),low=threshold&&(denA<5||denB<5),klass=low?'v156-low':d>0?'v156-pos':d<0?'v156-neg':'';
 return `<td class="${klass}">${d>0?'+':''}${d.toLocaleString('es-ES',{maximumFractionDigits:1})}${suffix}${low?' *':''}</td>`;
}
function metRow(label,a,b,k,nKey='',suffix='%',units=''){
 const va=a[k],vb=b[k],pctType=suffix==='%',denA=nKey?a[nKey]:0,denB=nKey?b[nKey]:0;
 const fmtVal=(v,d)=>v==null?'—':`${pctType?pct(v):v+units}${pctType?` <span class="v156-sample">n=${d}</span>`:''}`;
 return `<tr><td>${esc(label)}</td><td>${fmtVal(va,denA)}</td><td>${fmtVal(vb,denB)}</td>${diffCell(va,vb,pctType,denA,denB,suffix)}</tr>`;
}
function render(){ensure();if(!$('v156-history'))return;const {rows,latest,previous,latestStats:b,previousStats:a}=selected();state.lastRows=rows;
 const info=$('v156-data-info'),note=$('v156-warning'),sum=$('v156-summary'),table=$('v156-comparison'),history=$('v156-matches'),rot=$('v156-rotations'),players=$('v156-players');
 if(info)info.textContent=`${rows.length} partidos en el filtro · comparación: ${previous.length} anteriores y ${latest.length} recientes · solo rallies cerrados`;
 if(note){note.hidden=latest.length===state.n&&previous.length===state.n;note.textContent=rows.length===0?'No hay partidos en este filtro. Cambia el periodo o activa «Incluir en curso».':`Muestra incompleta: para comparar ${state.n} vs ${state.n} necesitas ${state.n*2} partidos; hay ${rows.length}. Las diferencias son descriptivas.`}
 if(sum)sum.innerHTML=[['Bloque anterior',previous.length,previous.length?`${previous[0].date} → ${previous.at(-1).date}`:'Sin partidos'],['Bloque reciente',latest.length,latest.length?`${latest[0].date} → ${latest.at(-1).date}`:'Sin partidos'],['G-P reciente',signed(b.gp),`${b.won} positivos / ${b.lost} negativos`]].map(x=>`<article><span>${esc(x[0])}</span><b>${esc(x[1])}</b><small>${esc(x[2])}</small></article>`).join('');
 if(table){table.innerHTML=`<thead><tr><th>Métrica</th><th>Anterior (n=${previous.length})</th><th>Reciente (n=${latest.length})</th><th>Δ reciente − anterior</th></tr></thead><tbody>${metRow('Acciones registradas',a,b,'actions','','')}${metRow('G-P',a,b,'gp','','')}${metRow('Puntos positivos',a,b,'won','','')}${metRow('Puntos negativos',a,b,'lost','','')}${!state.player?metRow('Side-out K1',a,b,'sideout','k1')+metRow('Break Point K2',a,b,'breakPct','k2'):''}${metRow('Recepción positiva +/#',a,b,'recPct','rec')}${metRow('Recepción excelente #',a,b,'recExcPct','rec')}${metRow('Ataque punto %',a,b,'attPtsPct','att')}${metRow('Ataque eficiencia',a,b,'attEff','att')}${metRow('Saque eficiencia',a,b,'serveEff','serve')}${metRow('Aces',a,b,'aces','','')}${metRow('Errores saque',a,b,'serveErr','','')}${metRow('Bloqueos punto',a,b,'blocks','','')}</tbody>`;
 // Reordenar celdas en el encabezado: a es anterior, b es reciente.
 }
 if(history){history.innerHTML=`<thead><tr><th>Fecha</th><th>Rival</th><th>Sets</th><th>Acciones</th><th>G-P</th><th>REC +/#</th><th>ATQ Eff</th><th>SAQ Eff</th><th>K1</th><th>K2</th><th>Estado</th><th></th></tr></thead><tbody>${rows.length?rows.slice().reverse().map(x=>`<tr><td>${esc(x.date||'—')}</td><td>${esc(x.opponent)}</td><td>${esc(x.score)}</td><td>${x.actions}</td><td>${signed(x.gp)}</td><td>${pct(x.recPct)} <span class="v156-sample">${x.recPos}/${x.rec}</span></td><td>${pct(x.attEff)} <span class="v156-sample">${x.attPts}-${x.attErr}-${x.attBlk}/${x.att}</span></td><td>${pct(x.serveEff)} <span class="v156-sample">${x.aces}-${x.serveErr}/${x.serve}</span></td><td>${state.player?'—':pct(x.sideout)}</td><td>${state.player?'—':pct(x.breakPct)}</td><td>${x.finished?'Finalizado':'En curso'}</td><td><button class="v156-table-link" data-v156-open="${esc(x.id)}">Abrir</button></td></tr>`).join(''):'<tr><td colspan="12">No hay partidos guardados con este filtro.</td></tr>'}</tbody>`}
 if(rot){const list=!state.player?rotationBlocks(previous,latest):[];rot.innerHTML=state.player?'<div class="v156-empty">El análisis por rotaciones se calcula a nivel de equipo. Selecciona «Equipo completo» para verlo.</div>':`<div class="v156-scroll"><table><thead><tr><th>Rot.</th><th>K1 anterior</th><th>K1 reciente</th><th>Δ</th><th>G-P anterior</th><th>G-P reciente</th></tr></thead><tbody>${list.map(r=>`<tr><td><b>R${r.no}</b></td><td>${pct(r.a.so)} <span class="v156-sample">${r.a.k1w}/${r.a.k1}</span></td><td>${pct(r.b.so)} <span class="v156-sample">${r.b.k1w}/${r.b.k1}</span></td>${diffCell(r.a.so,r.b.so,true,r.a.k1,r.b.k1)}<td>${signed(r.a.gp)}</td><td>${signed(r.b.gp)}</td></tr>`).join('')}</tbody></table></div>`}
 if(players){const all=matches().filter(m=>(!state.rival||String(m.opponent||'Rival')===state.rival)&&(!state.finishedOnly||isFinished(m))).sort(compareMatches);
 const prevM=all.slice(-2*state.n,-state.n),latestM=all.slice(-state.n),ps=arr(window.VC_V151_SEASON?.players?.());
 const sorted=ps.map(p=>({p,a:aggregate(prevM.map(m=>stats(m,p.key))),b:aggregate(latestM.map(m=>stats(m,p.key)))})).filter(x=>x.a.actions||x.b.actions).sort((x,y)=>y.b.gp-x.b.gp||y.b.actions-x.b.actions).slice(0,25);
 players.innerHTML=`<thead><tr><th>Jugador</th><th>Acc. anterior</th><th>Acc. reciente</th><th>G-P anterior</th><th>G-P reciente</th><th>Recepción reciente</th><th>Ataque EFF reciente</th><th></th></tr></thead><tbody>${sorted.length?sorted.map(x=>`<tr><td>${esc(x.p.label||'Jugador')}</td><td>${x.a.actions}</td><td>${x.b.actions}</td><td>${signed(x.a.gp)}</td><td>${signed(x.b.gp)}</td><td>${pct(x.b.recPct)} <span class="v156-sample">n=${x.b.rec}</span></td><td>${pct(x.b.attEff)} <span class="v156-sample">n=${x.b.att}</span></td><td><button class="v156-table-link" data-v156-player="${esc(x.p.key)}">Ver evolución</button></td></tr>`).join(''):'<tr><td colspan="8">Sin estadísticas individuales para este periodo.</td></tr>'}</tbody>`}
}
function rotationBlocks(previous,latest){const b=B();function agg(ms,no){const x={k1:0,k1w:0,gp:0};ms.forEach(m=>{let rs=[];try{rs=arr(b?.rallies?.(m,'ours',false))}catch(_){}rs.filter(r=>n(r.rotation)===no).forEach(r=>{x.gp+=r.win===true?1:-1;if(r.phase==='K1'){x.k1++;x.k1w+=r.win===true?1:0}})});return {...x,so:percentage(x.k1w,x.k1)}}const prevIds=new Set(previous.map(x=>x.id)),nowIds=new Set(latest.map(x=>x.id));const all=filtered();return Array.from({length:6},(_,i)=>{const no=i+1;return {no,a:agg(all.filter(m=>prevIds.has(String(m.id))),no),b:agg(all.filter(m=>nowIds.has(String(m.id))),no)}})}
function csv(){const rows=state.lastRows;if(!rows.length)return;const columns=[['fecha','date'],['rival','opponent'],['finalizado','finished'],['sets','score'],['acciones','actions'],['G-P','gp'],['ganadas','won'],['perdidas','lost'],['k1_ganados','k1w'],['k1_total','k1'],['k2_ganados','k2w'],['k2_total','k2'],['rec_positivas','recPos'],['rec_total','rec'],['ataques_punto','attPts'],['ataques_error','attErr'],['ataques_bloqueados','attBlk'],['ataques_total','att'],['aces','aces'],['errores_saque','serveErr'],['saques_total','serve'],['bloqueos_punto','blocks']];const quote=v=>`"${String(v??'').replace(/"/g,'""')}"`;const body='\uFEFF'+[columns.map(x=>quote(x[0])).join(';'),...rows.map(r=>columns.map(([_,k])=>quote(r[k])).join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob([body],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`volley_coach_historico_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function ensure(){const root=$('v151-season-root');if(!root)return;const nav=root.querySelector('.v151-tabs');if(nav&&!nav.querySelector('[data-tab="historical"]')){const button=document.createElement('button');button.type='button';button.dataset.tab='historical';button.innerHTML='<span>▥</span> Histórico Pro';button.addEventListener('click',()=>{window.v151Tab?.('historical');render()});nav.appendChild(button)}
 if($('v156-history'))return;
 const sec=document.createElement('section');sec.className='v151-panel';sec.dataset.tab='historical';sec.id='v156-history';sec.innerHTML=`<div class="v156-intro"><span class="v156-label">ANÁLISIS HISTÓRICO · V15.6</span><h3>Últimos partidos frente al bloque anterior</h3><p>Comparativa ponderada, evolución individual, rotaciones y registro partido a partido. Los datos se leen de los scoutings existentes. No modifica partidos ni sincronización.</p></div><div class="v156-tools"><label>Bloques a comparar<select id="v156-n"><option value="3">3 vs 3 partidos</option><option value="5">5 vs 5 partidos</option><option value="10">10 vs 10 partidos</option></select></label><label>Rival<select id="v156-rival"><option value="">Todos los rivales</option></select></label><label>Ámbito<select id="v156-player"><option value="">Equipo completo</option></select></label><label>Estado<select id="v156-finished"><option value="yes">Solo partidos finalizados</option><option value="all">Incluir partidos en curso</option></select></label></div><div class="v156-actions"><button id="v156-refresh">Actualizar histórico</button><button id="v156-export" class="v156-muted">Exportar CSV</button><button id="v156-to-report" class="v156-muted">Informe individual</button></div><p class="v156-note" id="v156-data-info">Sin datos cargados.</p><div id="v156-warning" class="v156-warning" hidden></div><div class="v156-summary" id="v156-summary"></div><h4>Comparación de bloques</h4><p class="v156-note">Los porcentajes se calculan con el total de intentos, nunca promediando porcentajes de partidos. Δ indica cambio en puntos porcentuales. * indica muestra inferior a 5 en alguno de los bloques; no se debe interpretar como una tendencia estable.</p><div class="v156-scroll"><table id="v156-comparison"></table></div><h4>Histórico partido a partido</h4><div class="v156-scroll"><table id="v156-matches"></table></div><h4>Rotaciones R1–R6</h4><div id="v156-rotations"></div><h4>Evolución de jugadoras</h4><div class="v156-scroll"><table id="v156-players"></table></div><p class="v156-note">K1 = side-out al recibir el saque rival. K2 = break point con saque propio. Si faltan rallies cerrados o evaluaciones, se muestra «—». CSV exporta conteos observados y permite auditar las fórmulas.</p>`;root.appendChild(sec);
 $('v156-n').value=String(state.n);$('v156-rival').value=state.rival;$('v156-finished').value=state.finishedOnly?'yes':'all';
 $('v156-n').addEventListener('change',e=>{state.n=n(e.target.value)||3;render()});$('v156-rival').addEventListener('change',e=>{state.rival=e.target.value;render()});$('v156-player').addEventListener('change',e=>{state.player=e.target.value;render()});$('v156-finished').addEventListener('change',e=>{state.finishedOnly=e.target.value==='yes';render()});
 $('v156-refresh').addEventListener('click',render);$('v156-export').addEventListener('click',csv);$('v156-to-report').addEventListener('click',()=>{const x=$('v151-player');if(x&&state.player){x.value=state.player;window.v151PlayerChanged?.()}window.v151Tab?.('report')});
 sec.addEventListener('click',e=>{const b=e.target.closest('[data-v156-open]');if(b){const id=b.getAttribute('data-v156-open');if(/^\d+$/.test(id))window.v151OpenMatch?.(Number(id));return}const p=e.target.closest('[data-v156-player]');if(p){state.player=p.getAttribute('data-v156-player')||'';const sel=$('v156-player');if(sel)sel.value=state.player;render()}});
}
function renderWithPlayers(){ensure();const sel=$('v156-player');if(sel){const ps=arr(window.VC_V151_SEASON?.players?.());sel.replaceChildren(new Option('Equipo completo',''),...ps.map(p=>new Option(p.label||'Jugador',String(p.key))));if(state.player&&ps.some(x=>String(x.key)===state.player))sel.value=state.player;else{state.player='';sel.value=''}}render()}
const originalRender=render;
function renderWrapper(){ensure();const sel=$('v156-player');if(sel){const ps=arr(window.VC_V151_SEASON?.players?.());const keys=ps.map(p=>String(p.key)).join('|');if(sel.dataset.keys!==keys){const old=state.player;sel.replaceChildren(new Option('Equipo completo',''),...ps.map(p=>new Option(p.label||'Jugador',String(p.key))));sel.dataset.keys=keys;if(old&&ps.some(p=>String(p.key)===old))sel.value=old;else{state.player='';sel.value=''}}}originalRender()}
function init(){ensure();renderWrapper();let savedTab='';try{savedTab=localStorage.getItem('vc_v151_tab')}catch(_){}if(savedTab==='historical')window.v151Tab?.('historical');document.addEventListener('change',e=>{if(['v151-period','v151-from','v151-to','v151-player'].includes(e.target?.id))setTimeout(()=>{if($('v156-history')?.classList.contains('active'))renderWrapper()},0)});
 document.addEventListener('vc:matchstatechange',()=>{if($('v156-history')?.classList.contains('active'))setTimeout(renderWrapper,150)});
 const base=window.v151OpenSeason;if(typeof base==='function'&&!base.__vc156){const wrap=function(){const v=base.apply(this,arguments);ensure();if($('v156-history')?.classList.contains('active'))renderWrapper();return v};wrap.__vc156=true;window.v151OpenSeason=wrap;window.v790Open=wrap;window.v790RenderSeason=wrap;}
}
window.VC_V156_HISTORY={version:VERSION,render:renderWrapper,compute,aggregate,stats,diagnostics:()=>({version:VERSION,hasPanel:!!$('v156-history'),periodMatches:matches().length,visible:!!$('v156-history')?.classList.contains('active'),rows:state.lastRows.length,readOnly:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* VC20718_SOURCE_END:097-vc156-historical-pro-runtime.js */

/* VC20718_SOURCE_BEGIN:098-vc157-opponent-intelligence-module.js */

(()=>{
'use strict';
if(window.VC_V157_OPPONENT)return;
const VERSION='15.7.0', arr=x=>Array.isArray(x)?x:[], $=x=>document.getElementById(x);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number.isFinite(Number(x))?Number(x):0;
const pct=(a,b)=>b?Math.round(a*1000/b)/10:null;
const fmt=x=>x==null?'—':`${x.toLocaleString('es-ES',{maximumFractionDigits:1})}%`;
const context={rival:'',rotation:'',phase:'',quality:'',setter:'',score:'',set:'',scope:'finished'};
let lastSelection=[],lastAttacks=[],lastRallies=[],lastVersion='';
function matches(){try{return arr(window.VC_V151_SEASON?.matches?.()).filter(x=>x&&x.id!=null)}catch(_){return[]}}
function label(a){const s=String(a?.playerLabel||a?.playerNameSnapshot||a?.playerNumberSnapshot||'').trim();return s||'Jugador sin identificar'}
function date(m){return String(m?.date||m?.createdAt||'').slice(0,10)}
function finished(m){return m.status==='finished'||m.resultComplete===true||m.manualFinalResult?.active===true}
function quality(a){if(!a)return 'unknown';const q=String(a.evaluation||'');if(q==='#'||q==='+')return 'good';if(q==='!')return 'medium';if(['-','/','='].includes(q))return 'bad';return 'unknown'}
function isTight(r){const a=Number(r?.scoreBefore?.us),b=Number(r?.scoreBefore?.opponent);return Number.isFinite(a)&&Number.isFinite(b)&&a>=20&&b>=20&&Math.abs(a-b)<=2}
function allRallies(ms){const result=[];ms.forEach(m=>arr(m.sets).forEach(s=>arr(s.rallies).forEach((r,i)=>{if(!['ours','opponent'].includes(r?.winner)||!['ours','opponent'].includes(r?.servingBefore))return;
  const actions=arr(r.actions).filter(x=>x&&['ours','opponent'].includes(x.team));const op=actions.filter(a=>a.team==='opponent');const receive=op.find(a=>a.skill==='R')||null;
  const phase=r.servingBefore==='ours'?'K1':'K2';const rotation=num(r.opponentRotationBefore);
  let setter=null;const attacks=[];op.forEach(a=>{if(a.skill==='E')setter=label(a);else if(a.skill==='A')attacks.push({a,player:label(a),setter:setter||'Sin colocadora codificada',hasSetter:!!setter,combo:String(a.attackCombo||a.setTarget||'').trim(),direction:String(a.attackDirection||'').trim(),zone:String(a.endZone||a.dvEndZone||'').trim(),tempo:String(a.attackTempo||'').trim()})});
  result.push({m,s,r,index:i+1,id:String(m.id)+'-'+String(s.number)+'-'+String(r.id||i),phase,rotation,op,receive,q:quality(receive),attacks,won:r.winner==='opponent',tight:isTight(r)});
 })));return result}
function getMatchSubset(){return matches().filter(m=>(!context.rival||String(m.opponent||'Rival')===context.rival)&&(context.scope!=='finished'||finished(m)))}
function selectedRallies(){return allRallies(getMatchSubset()).filter(x=>(!context.rotation||x.rotation===num(context.rotation))&&(!context.phase||x.phase===context.phase)&&(!context.quality||x.q===context.quality)&&(!context.set||num(x.s.number)===num(context.set))&&(!context.score||context.score==='tight'&&x.tight||context.score==='normal'&&!x.tight)&&(!context.setter||x.attacks.some(a=>a.hasSetter&&a.setter===context.setter)))}
function attacksFor(rallies){return rallies.flatMap(x=>x.attacks.filter(a=>!context.setter||(a.hasSetter&&a.setter===context.setter)).map(a=>({...a,rally:x})))}
function getStats(rallies,attacks){const k1=rallies.filter(x=>x.phase==='K1'),k2=rallies.filter(x=>x.phase==='K2'),rec=rallies.filter(x=>x.receive),positive=rec.filter(x=>x.q==='good').length;
 const points=attacks.filter(x=>x.a.evaluation==='#').length,errors=attacks.filter(x=>x.a.evaluation==='=').length,blocked=attacks.filter(x=>x.a.evaluation==='/').length;
 return {rallies:rallies.length,k1:k1.length,k1w:k1.filter(x=>x.won).length,k2:k2.length,k2w:k2.filter(x=>x.won).length,rec:rec.length,positive,att:attacks.length,points,errors,blocked,withSetter:attacks.filter(x=>x.hasSetter).length,withDir:attacks.filter(x=>x.direction).length,
   k1Pct:pct(k1.filter(x=>x.won).length,k1.length),k2Pct:pct(k2.filter(x=>x.won).length,k2.length),recPct:pct(positive,rec.length),attEff:pct(points-errors-blocked,attacks.length)} }
function group(data,fn){const map=new Map();data.forEach(x=>{const key=String(fn(x)||'Sin dato');if(!map.has(key))map.set(key,[]);map.get(key).push(x)});return [...map.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0],'es'))}
function filters(ralliesBase){const ms=matches();const choices={rival:[...new Set(ms.map(m=>String(m.opponent||'Rival')))],setter:[...new Set(ralliesBase.flatMap(x=>x.attacks.filter(a=>a.hasSetter).map(a=>a.setter)))],set:[...new Set(ralliesBase.map(x=>String(x.s.number)))]};choices.rival.sort((a,b)=>a.localeCompare(b,'es'));choices.setter.sort((a,b)=>a.localeCompare(b,'es'));choices.set.sort((a,b)=>num(a)-num(b));
 for(const [k,values] of Object.entries(choices)){const el=$('v157-'+k);if(!el)continue;const heading={rival:'Todos los rivales',setter:'Todas las colocadoras',set:'Todos los sets'}[k];const old=context[k];el.replaceChildren(new Option(heading,''),...values.map(x=>new Option(x,x)));if(old&&values.includes(old)){el.value=old}else{context[k]='';el.value=''}}}
function kpis(stats,ms){const items=[['Partidos analizados',String(ms.length),`${stats.rallies} rallies con ganador`],['K1 rival · side-out',fmt(stats.k1Pct),`${stats.k1w}/${stats.k1} rallies`],['K2 rival · break',fmt(stats.k2Pct),`${stats.k2w}/${stats.k2} rallies`],['Recepción positiva',fmt(stats.recPct),`${stats.positive}/${stats.rec} recepciones codificadas`],['Eficiencia de ataque',fmt(stats.attEff),`(${stats.points}−${stats.errors}−${stats.blocked})/${stats.att}`],['Ataques registrados',String(stats.att),`${stats.withSetter} vinculados a colocación`],['Ataques con dirección',String(stats.withDir),`${stats.att} ataques en total`],['Rallies sin recepción rival',String(stats.rallies-stats.rec),`No son recepciones negativas`]];
 $('v157-kpis').innerHTML=items.map(([k,v,desc])=>`<article class="v157-kpi"><span>${esc(k)}</span><strong>${esc(v)}</strong><small>${esc(desc)}</small></article>`).join('')}
function rotationTable(rallies){const rows=Array.from({length:6},(_,i)=>{const rr=rallies.filter(x=>x.rotation===i+1),a=attacksFor(rr),s=getStats(rr,a);return {no:i+1,...s}});
 $('v157-rotations').innerHTML=`<thead><tr><th>Rival</th><th>Rallies</th><th>K1</th><th>K2</th><th>ATQ eff</th><th>Recepción +/#</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>R${r.no}</b></td><td>${r.rallies}</td><td>${fmt(r.k1Pct)} <small>(${r.k1w}/${r.k1})</small>${r.k1>0&&r.k1<5?' <span class="v157-flag">*</span>':''}</td><td>${fmt(r.k2Pct)} <small>(${r.k2w}/${r.k2})</small></td><td>${fmt(r.attEff)} <small>(n=${r.att})</small></td><td>${fmt(r.recPct)} <small>(n=${r.rec})</small></td></tr>`).join('')}</tbody>`}
function attackTables(attacks){const total=attacks.length;
 const players=group(attacks,x=>x.player);$('v157-attackers').innerHTML=`<thead><tr><th>Atacante rival</th><th>Intentos</th><th>Uso</th><th>Puntos / errores / bloqueados</th><th>Eficiencia</th></tr></thead><tbody>${players.length?players.map(([player,aa])=>{const s=getStats([],aa);return `<tr><td>${esc(player)}</td><td>${aa.length}</td><td>${fmt(pct(aa.length,total))}</td><td>${s.points} / ${s.errors} / ${s.blocked}</td><td>${fmt(s.attEff)}${aa.length<5?' <span class="v157-flag">*</span>':''}</td></tr>`}).join(''):'<tr><td colspan="5">No hay ataques rivales codificados con estos filtros.</td></tr>'}</tbody>`;
 const details=[['Combinación',x=>x.combo],['Dirección',x=>x.direction],['Zona de destino',x=>x.zone],['Tempo',x=>x.tempo]];$('v157-patterns').innerHTML=details.map(([label,fn])=>{const have=attacks.filter(x=>fn(x));const groups=group(have,fn).slice(0,7);return `<div class="v157-card"><b>${esc(label)}</b><p class="v157-muted">${have.length}/${total} ataques incluyen este dato</p>${groups.length?`<div class="v157-scroll"><table><thead><tr><th>Dato</th><th>N</th><th>Sobre codificados</th></tr></thead><tbody>${groups.map(([k,items])=>`<tr><td>${esc(k)}</td><td>${items.length}</td><td>${fmt(pct(items.length,have.length))}<span class="v157-track"><i style="width:${Math.min(100,pct(items.length,have.length)||0)}%"></i></span></td></tr>`).join('')}</tbody></table></div>`:'<p class="v157-muted">No hay registros suficientes.</p>'}</div>`}).join('');
 const setterRows=group(attacks,x=>x.setter+'|||'+x.player);$('v157-setter-map').innerHTML=`<thead><tr><th>Colocadora → atacante</th><th>Intentos</th><th>Uso sobre ataques</th><th>Eficiencia</th></tr></thead><tbody>${setterRows.length?setterRows.slice(0,40).map(([key,aa])=>{const [setter,player]=key.split('|||');const s=getStats([],aa);return `<tr><td>${esc(setter)} → ${esc(player)}</td><td>${aa.length}</td><td>${fmt(pct(aa.length,total))}</td><td>${fmt(s.attEff)}</td></tr>`}).join(''):'<tr><td colspan="4">No hay ataques del rival.</td></tr>'}</tbody>`}
function insights(rallies,attacks,stats){const results=[];const rotations=Array.from({length:6},(_,i)=>{const a=rallies.filter(x=>x.rotation===i+1&&x.phase==='K1');return {no:i+1,n:a.length,won:a.filter(x=>x.won).length,p:pct(a.filter(x=>x.won).length,a.length)}}).filter(r=>r.n>=8);
 if(rotations.length){const best=[...rotations].sort((a,b)=>b.p-a.p)[0];results.push({h:`Side-out rival más sólido: R${best.no}`,d:`${best.won}/${best.n} (${fmt(best.p)}). Solo se comparan rotaciones con al menos 8 rallies de K1.`})}
 const leaders=group(attacks,x=>x.player).filter(([,xs])=>xs.length>=8);if(leaders.length){const [player,xs]=leaders[0];results.push({h:`Principal atacante observado: ${player}`,d:`${xs.length}/${attacks.length} ataques codificados (${fmt(pct(xs.length,attacks.length))}). Esto describe uso, no necesariamente eficacia.`})}
 if(stats.att>0&&stats.withSetter<stats.att)results.push({h:'Colocación parcialmente codificada',d:`${stats.withSetter}/${stats.att} ataques tienen una colocadora identificable antes de la acción. Los restantes se mantienen como «sin colocadora codificada».`});
 if(stats.rallies>0&&stats.rec<stats.rallies)results.push({h:'Cobertura de recepción limitada',d:`${stats.rec}/${stats.rallies} rallies contienen recepción rival. Los rallies sin este dato no se interpretan como errores.`});
 if(!results.length)results.push({h:'Todavía no hay muestra suficiente',d:'Registra rallies cerrados y acciones del rival para obtener patrones tácticos fiables.'});$('v157-insights').innerHTML=results.map(r=>`<div class="v157-insight"><b>${esc(r.h)}</b>${esc(r.d)}</div>`).join('')}
function evidence(rallies){const sorted=rallies.slice().sort((a,b)=>String(b.m.date||'').localeCompare(String(a.m.date||''))||num(b.s.number)-num(a.s.number)||b.index-a.index);
 lastSelection=sorted;$('v157-evidence').innerHTML=`<thead><tr><th>Partido</th><th>Set / rally</th><th>Marcador previo</th><th>Rival</th><th>Fase</th><th>Recepción</th><th>Ataques</th><th></th></tr></thead><tbody>${sorted.length?sorted.slice(0,120).map((x,i)=>`<tr><td>${esc(date(x.m))} · ${esc(x.m.opponent||'Rival')}</td><td>S${num(x.s.number)} · ${x.index}</td><td>${num(x.r.scoreBefore?.us)}–${num(x.r.scoreBefore?.opponent)}</td><td>R${x.rotation||'—'}</td><td>${x.phase}</td><td>${x.receive?esc(x.receive.evaluation):'Sin dato'}</td><td>${x.attacks.length}</td><td><button type="button" class="v157-open" data-v157-open="${i}">Abrir partido</button> <button type="button" class="vc159-video-evidence" data-v157-video="${i}">▶ Vídeo</button></td></tr>`).join(''):'<tr><td colspan="8">No hay rallies cerrados que coincidan con los filtros.</td></tr>'}</tbody>`;
 $('v157-evidence-note').textContent=sorted.length>120?`Se muestran 120 de ${sorted.length} rallies. El CSV contiene todos.`:`${sorted.length} rallies con ganador identificado.`}
function render(){ensure();if(!$('v157-opponent'))return;const all=matches();filters(allRallies(all));const ms=getMatchSubset(),base=allRallies(ms),selected=selectedRallies(),attacks=attacksFor(selected),s=getStats(selected,attacks);lastRallies=selected;lastAttacks=attacks;
 kpis(s,ms);rotationTable(selected);attackTables(attacks);insights(selected,attacks,s);evidence(selected);
 const warning=$('v157-warning');const totalWithout=selected.length-s.rec;warning.hidden=!selected.length;warning.textContent=selected.length?`Muestra: ${selected.length} rallies cerrados de ${ms.length} partidos; ${s.att} ataques rivales registrados. Recepción rival sin codificar en ${totalWithout} rallies. Las tendencias con n<5 deben tratarse con cautela. Los filtros condicionan los porcentajes K1/K2.`:'';
 $('v157-filters-note').textContent=`Periodo: el seleccionado en Temporada. ${all.length} partidos en el periodo · ${ms.length} con estos filtros de rival/estado. En «calidad recepción», «Sin dato» NO equivale a negativa.`;
 lastVersion=ms.map(m=>String(m.id)+':'+String(m.updatedAt||'')+':'+arr(m.sets).reduce((a,s)=>a+arr(s.rallies).length,0)).join('|');
}
function csv(){if(!lastRallies.length)return alert('No hay rallies para exportar.');const headers=['fecha','rival','partido_id','set','rally','rotacion_rival','fase_rival','ganador','recepcion_evaluacion','marcador_previo_us','marcador_previo_rival','ataques_rivales','partido_finalizado'];
 const records=lastRallies.map(x=>[date(x.m),x.m.opponent||'Rival',x.m.id,x.s.number,x.index,x.rotation,x.phase,x.r.winner,x.receive?.evaluation||'',x.r.scoreBefore?.us??'',x.r.scoreBefore?.opponent??'',x.attacks.length,finished(x.m)]);const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';const content='\ufeff'+[headers,...records].map(row=>row.map(q).join(';')).join('\r\n');const href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=href;a.download='volley_coach_analisis_rival_'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1200)}
function ensure(){const root=$('v151-season-root');if(!root)return;const nav=root.querySelector('.v151-tabs');if(nav&&!nav.querySelector('[data-tab="opponentPro"]')){const b=document.createElement('button');b.type='button';b.dataset.tab='opponentPro';b.innerHTML='<span>◎</span> Rival Pro';b.addEventListener('click',()=>window.v151Tab?.('opponentPro'));nav.appendChild(b)}
 if($('v157-opponent'))return;
 const section=document.createElement('section');section.id='v157-opponent';section.className='v151-panel';section.dataset.tab='opponentPro';section.innerHTML=`
 <div class="v157-intro"><span class="v157-eyebrow">VOLLEY COACH · V15.7 · INTELIGENCIA TÁCTICA</span><h3>Análisis avanzado del rival</h3><p>Explora las rotaciones, los K1/K2 y la distribución ofensiva rival a partir de rallies cerrados. Los filtros se pueden combinar y cada cifra indica su muestra.</p></div>
 <div class="v157-filters">
 <label>Rival<select id="v157-rival"><option value="">Todos los rivales</option></select></label>
 <label>Rotación rival<select id="v157-rotation"><option value="">R1–R6</option><option value="1">R1</option><option value="2">R2</option><option value="3">R3</option><option value="4">R4</option><option value="5">R5</option><option value="6">R6</option></select></label>
 <label>Fase del rival<select id="v157-phase"><option value="">K1 y K2</option><option value="K1">K1 · recibe</option><option value="K2">K2 · saca</option></select></label>
 <label>Recepción rival<select id="v157-quality"><option value="">Todas las calidades</option><option value="good">Positiva / excelente (#,+)</option><option value="medium">Neutra (!)</option><option value="bad">Negativa / error (-,/ ,=)</option><option value="unknown">Sin dato codificado</option></select></label>
 <label>Colocadora rival<select id="v157-setter"><option value="">Todas las colocadoras</option></select></label>
 <label>Marcador previo<select id="v157-score"><option value="">Todos los marcadores</option><option value="tight">Final ajustado (ambos ≥20; diferencia ≤2)</option><option value="normal">Otras situaciones</option></select></label>
 <label>Set<select id="v157-set"><option value="">Todos los sets</option></select></label>
 <label>Partidos<select id="v157-scope"><option value="finished">Solo finalizados</option><option value="all">Incluir en curso</option></select></label>
 </div>
 <div class="v157-controls"><button id="v157-refresh" class="v157-main" type="button">Actualizar análisis</button><button id="v157-reset" type="button">Restablecer filtros</button><button id="v157-export" type="button">Exportar rallies CSV</button></div>
 <p id="v157-filters-note" class="v157-muted"></p><div id="v157-warning" class="v157-note warn" hidden></div>
 <div id="v157-kpis" class="v157-kpis"></div>
 <h4>K1 / K2 por rotación del rival</h4><p class="v157-muted">K1 rival = punto al recibir nuestro saque; K2 rival = punto al sacar. Los porcentajes son rallies ganados / rallies de esa fase.</p><div class="v157-scroll"><table id="v157-rotations"></table></div>
 <h4>Distribución de ataque</h4><div class="v157-grid"><div class="v157-card"><b>Atacantes observados</b><p class="v157-muted">Eficiencia = (ataques # − errores = − bloqueados /) / total de ataques</p><div class="v157-scroll"><table id="v157-attackers"></table></div></div><div class="v157-card"><b>Conexión colocadora → atacante</b><p class="v157-muted">Solo se asigna colocadora cuando aparece una acción E anterior al ataque en el mismo rally.</p><div class="v157-scroll"><table id="v157-setter-map"></table></div></div></div>
 <h4>Patrones de juego registrados</h4><div id="v157-patterns" class="v157-grid"></div>
 <h4>Lectura táctica con tamaño de muestra</h4><div id="v157-insights"></div>
 <h4>Evidencia · rallies originales</h4><p class="v157-muted">Al pulsar «Abrir partido» se muestra su análisis original para revisar todas las acciones. No se inventan datos de recepción, colocación ni dirección.</p><p id="v157-evidence-note" class="v157-muted"></p><div class="v157-scroll"><table id="v157-evidence"></table></div>
 <p class="v157-note">Importante: esta versión lee los scoutings locales/sincronizados existentes. No modifica partidos, datos ni motor Realtime. Las distribuciones solo reflejan acciones que se han codificado.</p>`;
 root.appendChild(section);
 section.querySelectorAll('select').forEach(el=>el.addEventListener('change',()=>{const field=el.id.slice(5);context[field]=el.value;render()}));
 $('v157-refresh').addEventListener('click',render);$('v157-export').addEventListener('click',csv);$('v157-reset').addEventListener('click',()=>{Object.assign(context,{rival:'',rotation:'',phase:'',quality:'',setter:'',score:'',set:'',scope:'finished'});section.querySelectorAll('select').forEach(el=>{el.value=context[el.id.slice(5)]||''});$('v157-scope').value=context.scope;render()});
 section.addEventListener('click',ev=>{const direct=ev.target.closest('[data-v157-video]');if(direct){const x=lastSelection[Number(direct.dataset.v157Video)];if(x)window.VC_V159_STATS_VIDEO?.openExact?.(x.m.id,x.s.number,x.r.id);return}const b=ev.target.closest('[data-v157-open]');if(!b)return;const ix=Number(b.dataset.v157Open),x=lastSelection[ix];if(!x)return;window.v151OpenMatch?.(Number(x.m.id))});
 Object.keys(context).forEach(k=>{const el=$('v157-'+k);if(el)el.value=context[k]});}
function init(){ensure();const baseTab=window.v151Tab;if(typeof baseTab==='function'&&!baseTab.__vc157){const w=function(tab){const out=baseTab.apply(this,arguments);if(tab==='opponentPro')render();return out};w.__vc157=true;window.v151Tab=w}
 const oldOpen=window.v151OpenSeason;if(typeof oldOpen==='function'&&!oldOpen.__vc157){const w=function(){const out=oldOpen.apply(this,arguments);ensure();if($('v157-opponent')?.classList.contains('active'))render();return out};w.__vc157=true;window.v151OpenSeason=w;window.v790Open=w}
 try{if(localStorage.getItem('vc_v151_tab')==='opponentPro')window.v151Tab?.('opponentPro')}catch(_){}
 document.addEventListener('vc:matchstatechange',()=>{if($('v157-opponent')?.classList.contains('active'))setTimeout(render,150)});
 document.addEventListener('change',ev=>{if(['v151-period','v151-from','v151-to'].includes(ev.target?.id)&&$('v157-opponent')?.classList.contains('active'))setTimeout(render,100)});
 }
window.VC_V157_OPPONENT={version:VERSION,render,quality,allRallies,getStats,attacksFor,selectedRallies,diagnostics:()=>({version:VERSION,hasPanel:!!$('v157-opponent'),selectedRallies:lastRallies.length,selectedAttacks:lastAttacks.length,readOnly:true,cloudEngineUntouched:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* VC20718_SOURCE_END:098-vc157-opponent-intelligence-module.js */

/* VC20718_SOURCE_BEGIN:099-vc158-bench-runtime.js */

(()=>{
'use strict';
const $=id=>document.getElementById(id),KEY='vc158_bench_layouts_v1',MSG_KEY='vc158_bench_messages_v1';
const KPI=[['so','Side-out K1'],['bp','Break point K2'],['rots','Side-out rotación'],['recent','Últimos cinco rallies']];
const PANELS=[['alerts','Alertas tácticas'],['rotations','Side-out por rotación'],['rallies','Últimos rallies'],['shortcuts','Enlaces de análisis'],['messages','Mensajes del banquillo']];
const IDS={so:'vc155-so',bp:'vc155-bp',rots:'vc155-rots',recent:'vc155-recent'};
const validRoles=['coach','assistant','analyst'];
const defaultLayouts={
 coach:{kpi:['so','bp','recent','rots'],panels:['alerts','rallies','messages','shortcuts','rotations'],hidden:['rots','rotations']},
 assistant:{kpi:['so','bp','rots','recent'],panels:['alerts','rotations','rallies','messages','shortcuts'],hidden:['shortcuts']},
 analyst:{kpi:['so','bp','rots','recent'],panels:['rotations','alerts','rallies','messages','shortcuts'],hidden:[]}
};
const copy=x=>JSON.parse(JSON.stringify(x)),arr=x=>Array.isArray(x)?x:[];
let roles={},notes=[],configOpen=false,currentScope='',renderId='',ready=false;
let lastMessageState='';
function normalizeOrder(input,valid){const list=arr(input).filter(x=>valid.includes(x));return [...new Set([...list,...valid])];}
function normalize(obj,fallback){const base=copy(fallback||defaultLayouts.coach),valid=[...KPI.map(x=>x[0]),...PANELS.map(x=>x[0])];const o=obj&&typeof obj==='object'&&!Array.isArray(obj)?obj:base;const kpi=normalizeOrder(o.kpi,KPI.map(x=>x[0])),panels=normalizeOrder(o.panels,PANELS.map(x=>x[0]));const hidden=[...new Set(arr(o.hidden).filter(x=>valid.includes(x)))];if(KPI.every(([id])=>hidden.includes(id)))hidden.splice(hidden.indexOf(KPI[0][0]),1);if(PANELS.every(([id])=>hidden.includes(id)))hidden.splice(hidden.indexOf(PANELS[0][0]),1);return{kpi,panels,hidden};}
function loadRoles(){try{const raw=JSON.parse(localStorage.getItem(KEY)||'{}');validRoles.forEach(r=>roles[r]=normalize(raw[r],defaultLayouts[r]));}catch(_){validRoles.forEach(r=>roles[r]=copy(defaultLayouts[r]));}}
function saveRoles(){try{localStorage.setItem(KEY,JSON.stringify(roles))}catch(_){}}
function role(){const x=$('vc155-role')?.value;return validRoles.includes(x)?x:'coach'}
function layout(){return roles[role()]||copy(defaultLayouts.coach)}
function activeMatch(){return window.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null}
function selectedMatch(){const m=window.VC_SCOUT_VIDEO_BRIDGE?.getMatches?.()||[];const id=String($('vc155-match')?.value||'');return arr(m).find(x=>String(x.id)===id)||activeMatch()}
function teamId(){return String(window.VC_SCOUT_VIDEO_BRIDGE?.getTeamId?.()||'')}
function userId(){try{return String(window.VC_DEVICE_SYNC?.diagnostics?.().cloudConnected&&typeof cloudUser!=='undefined'?cloudUser?.id||'':'')}catch(_){return ''}}
function scope(match=selectedMatch()){return userId()+'|'+teamId()+'|'+String(match?.id||'')}
function mine(){return String(window.VC_DEVICE_SYNC?.deviceId||'')}
function cacheNotes(){try{const raw=JSON.parse(localStorage.getItem(MSG_KEY)||'[]');notes=arr(raw).filter(m=>m&&typeof m==='object'&&typeof m.id==='string').slice(-180)}catch(_){notes=[]}}
function saveNotes(){try{localStorage.setItem(MSG_KEY,JSON.stringify(notes.slice(-180)))}catch(_){}}
function cleanMsg(m){if(!m||typeof m!=='object')return null;const id=String(m.id||'').slice(0,110),text=String(m.text||'').trim().slice(0,180),user=String(m.userId||'').slice(0,100),team=String(m.teamId||'').slice(0,100),match=String(m.matchId||'').slice(0,100),stamp=Number(m.time)||0;if(!id||!text||stamp<=0||stamp>Date.now()+60000||!user||!team||!match)return null;return {id,text,userId:user,teamId:team,matchId:match,time:stamp,deviceId:String(m.deviceId||'').slice(0,110),sender:String(m.sender||'Entrenador').slice(0,45)};}
function addNote(raw){const m=cleanMsg(raw);if(!m||m.userId!==userId()||m.teamId!==teamId()||!m.matchId)return false;if(notes.some(x=>x.id===m.id))return false;notes.push(m);notes=notes.slice(-180);saveNotes();paintMessages();return true}
function currentNotes(match){const sc=scope(match);return notes.filter(n=>n.userId+'|'+n.teamId+'|'+n.matchId===sc).sort((a,b)=>a.time-b.time).slice(-35)}
function fmtTime(t){try{return new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}catch(_){return ''}}
function paintList(el,match){if(!el)return;el.replaceChildren();const list=currentNotes(match);if(!list.length){const p=document.createElement('p');p.className='vc158-help';p.textContent='Sin mensajes en este dispositivo para este partido. Los avisos son en directo: no se recuperan automáticamente si estabas desconectado.';el.appendChild(p);return}
 list.forEach(m=>{const item=document.createElement('div');item.className='vc158-message'+(m.deviceId===mine()?' mine':'');const head=document.createElement('div');head.className='vc158-message-head';const name=document.createElement('strong');name.textContent=m.sender;const time=document.createElement('span');time.textContent=fmtTime(m.time);head.append(name,time);const body=document.createElement('div');body.className='vc158-message-body';body.textContent=m.text;item.append(head,body);el.appendChild(item)});}
function paintMessages(){paintList($('vc158-messages'),selectedMatch());paintList($('vc158-scout-messages'),activeMatch())}
function setMsgState(s){lastMessageState=s;[$('vc158-state'),$('vc158-scout-state')].forEach(el=>{if(el)el.textContent=s})}
async function send(text,match,source){const t=String(text||'').trim().slice(0,180);if(!t||!match?.id){setMsgState('Selecciona un partido e introduce un mensaje.');return false}
 const diag=window.VC_DEVICE_SYNC?.diagnostics?.();if(!diag?.cloudConnected||diag.realtimeState!=='SUBSCRIBED'){setMsgState('No enviado: conecta ambos dispositivos a Supabase Realtime.');return false}
 const uid=userId(),team=teamId();if(!uid||!team){setMsgState('No enviado: falta la sesión o el equipo activo.');return false}
 const msg={id:(globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2)),text:t,userId:uid,teamId:team,matchId:String(match.id),time:Date.now(),deviceId:mine(),sender:String(window.VC_DEVICE_SYNC?.deviceName||'Entrenador')};
 const result=await window.VC_DEVICE_SYNC?.sendBenchNote?.(msg);if(result?.ok){addNote(msg);setMsgState('Enviado al canal en directo. No confirma lectura ni guarda un historial en la nube.');const el=$(source);if(el)el.value='';return true}setMsgState('No enviado: '+String(result?.reason||'el canal no confirmó el envío'));return false;}
function quick(text){const input=$('vc158-note-input');if(input)input.value=text}
function receiveNote(data){const ok=addNote(data);if(ok&&document.getElementById('scout-workspace-v900')?.classList.contains('active')){const btn=$('vc158-scout-button');if(btn){btn.textContent='Mensajes · nuevo';btn.classList.add('vc158-unread')}}return ok}
function makeChoice(id,label,kind,index,lay){const row=document.createElement('div');row.className='vc158-choice';const check=document.createElement('input');check.type='checkbox';check.checked=!lay.hidden.includes(id);check.setAttribute('aria-label','Mostrar '+label);check.addEventListener('change',()=>{const l=layout();l.hidden=l.hidden.filter(x=>x!==id);if(!check.checked)l.hidden.push(id);roles[role()]=normalize(l,defaultLayouts[role()]);saveRoles();apply();paintConfig()});const text=document.createElement('span');text.textContent=label;const arr=kind==='kpi'?lay.kpi:lay.panels;const up=document.createElement('button');up.type='button';up.textContent='↑';up.title='Subir '+label;up.disabled=index===0;up.addEventListener('click',()=>move(kind,id,-1));const down=document.createElement('button');down.type='button';down.textContent='↓';down.title='Bajar '+label;down.disabled=index===arr.length-1;down.addEventListener('click',()=>move(kind,id,1));row.append(check,text,up,down);return row;}
function move(kind,id,delta){const l=layout(),a=l[kind],from=a.indexOf(id),to=from+delta;if(from<0||to<0||to>=a.length)return;[a[from],a[to]]=[a[to],a[from]];saveRoles();apply();paintConfig()}
function paintConfig(){const l=layout();for(const kind of ['kpi','panels']){const root=$(kind==='kpi'?'vc158-config-kpi':'vc158-config-panels');if(!root)continue;root.replaceChildren();l[kind].forEach((id,i)=>{const found=(kind==='kpi'?KPI:PANELS).find(x=>x[0]===id);if(found)root.appendChild(makeChoice(id,found[1],kind,i,l))})}}
function apply(){const l=layout(),kpi=$('vc155-bench')?.querySelectorAll('[data-v158-kpi]')||[],panels=$('vc155-bench')?.querySelectorAll('[data-v158-panel]')||[];
 kpi.forEach(el=>{const key=el.dataset.v158Kpi;el.style.order=String(l.kpi.indexOf(key));el.style.display=l.hidden.includes(key)?'none':'flex'});
 panels.forEach(el=>{const key=el.dataset.v158Panel;el.style.order=String(l.panels.indexOf(key));el.style.display=l.hidden.includes(key)?'none':'block'});
 $('vc155-bench')?.setAttribute('data-v158-layout','1');paintMessages();}
function readonly(on){document.body.classList.toggle('v158-view-only',!!on);const btn=$('vc158-readonly');if(btn)btn.textContent=on?'Salir de consulta':'Modo consulta';const info=$('vc158-readonly-note');if(info)info.hidden=!on;if(on){configOpen=false;const p=$('vc158-config');if(p)p.hidden=true;}try{const u=new URL(location.href);if(on){u.searchParams.set('banquillo','1');u.searchParams.set('modo','consulta')}else{u.searchParams.delete('modo')}history.replaceState(null,'',u)}catch(_){}}
function install(){if(ready)return;ready=true;loadRoles();cacheNotes();const baseRole=$('vc155-role');
 const original=$('vc155-bench');if(!original)return;original.querySelectorAll('.vc155-kpi').forEach((el,i)=>el.dataset.v158Kpi=KPI[i][0]);const panelKeys=['alerts','rotations','rallies','shortcuts'];original.querySelectorAll('.vc155-panels>.vc155-panel').forEach((el,i)=>el.dataset.v158Panel=panelKeys[i]);
 const toolbar=document.createElement('div');toolbar.className='vc158-toolbar';toolbar.innerHTML='<button type="button" id="vc158-customize">Personalizar mi panel</button><button type="button" id="vc158-readonly">Modo consulta</button><button type="button" id="vc158-copy-layout">Copiar diseño</button><button type="button" id="vc158-import-layout">Importar diseño</button>';
 $('vc155-connection')?.parentElement?.insertAdjacentElement('afterend',toolbar);
 const note=document.createElement('p');note.className='vc158-help';note.id='vc158-readonly-note';note.hidden=true;note.textContent='Vista de consulta visual, no es una cuenta ni un permiso seguro de solo lectura. Para ver datos en otro dispositivo hay que iniciar sesión en una cuenta autorizada.';toolbar.insertAdjacentElement('afterend',note);
 const cfg=document.createElement('section');cfg.className='vc158-config';cfg.id='vc158-config';cfg.hidden=true;cfg.innerHTML='<h3>Configurar panel por perfil</h3><p>Oculta indicadores o secciones y utiliza las flechas para ordenarlos. El diseño se guarda solo en este navegador, sin modificar el scouting ni la nube.</p><div class="vc158-config-grid"><div class="vc158-config-box"><strong>Indicadores del marcador</strong><div id="vc158-config-kpi"></div></div><div class="vc158-config-box"><strong>Paneles del banquillo</strong><div id="vc158-config-panels"></div></div></div><div class="vc158-config-actions"><button id="vc158-restore" type="button">Restaurar perfil predeterminado</button><button id="vc158-done" type="button">Cerrar personalización</button></div>';note.insertAdjacentElement('afterend',cfg);
 const p=document.createElement('section');p.className='vc155-panel vc158-note-panel';p.id='vc158-message-panel';p.dataset.v158Panel='messages';p.innerHTML='<header><div><span>SCOUT ↔ BANQUILLO</span><h3>Avisos rápidos</h3></div><span class="vc155-pill">Realtime · sin historial en nube</span></header><div id="vc158-messages" class="vc158-messages" aria-live="polite"></div><form class="vc158-compose" id="vc158-note-compose"><input id="vc158-note-input" maxlength="180" autocomplete="off" placeholder="Escribe un aviso (máx. 180 caracteres)" aria-label="Mensaje para el cuerpo técnico"><button class="vc158-accent" type="submit">Enviar aviso</button></form><div class="vc158-quick-notes" id="vc158-note-quick"><button type="button" data-note="Solicito tiempo muerto">Tiempo muerto</button><button type="button" data-note="Revisar rotación">Revisar rotación</button><button type="button" data-note="Revisar recepción">Recepción</button><button type="button" data-note="Atención al saque rival">Saque rival</button></div><p class="vc158-help">Los mensajes se envían al canal de la cuenta Supabase conectada. No son persistentes entre dispositivos y no incluyen confirmación de lectura; para comunicaciones críticas, utiliza el procedimiento del equipo.</p><div class="vc158-state" id="vc158-state" role="status"></div>';
 original.querySelector('.vc155-panels')?.appendChild(p);
 const scout=$('scout-workspace-v900')?.querySelector('.v900-top-actions');if(scout){const btn=document.createElement('button');btn.type='button';btn.className='ghost';btn.id='vc158-scout-button';btn.textContent='Mensajes banquillo';scout.prepend(btn);btn.addEventListener('click',()=>{btn.classList.remove('vc158-unread');btn.textContent='Mensajes banquillo';const modal=$('vc158-scout-modal');if(modal){modal.hidden=false;paintMessages()}})}
 const modal=document.createElement('div');modal.id='vc158-scout-modal';modal.hidden=true;modal.innerHTML='<div class="vc158-dialog" role="dialog" aria-modal="true" aria-label="Mensajes scout banquillo"><header><h3>Mensajes scout ↔ banquillo</h3><button type="button" id="vc158-close-scout">Cerrar</button></header><p>Envía avisos rápidos al dispositivo que esté siguiendo el partido con la misma cuenta y equipo. No se guarda un historial compartido.</p><div id="vc158-scout-messages"></div><form id="vc158-scout-compose"><input id="vc158-scout-input" maxlength="180" placeholder="Mensaje (180 caracteres)" aria-label="Mensaje scout"><button type="submit" class="vc158-accent">Enviar</button></form><div class="vc158-state" id="vc158-scout-state" role="status"></div></div>';document.body.appendChild(modal);
 modal.addEventListener('click',e=>{if(e.target===modal)modal.hidden=true});$('vc158-close-scout')?.addEventListener('click',()=>modal.hidden=true);
 $('vc158-customize')?.addEventListener('click',()=>{configOpen=!configOpen;cfg.hidden=!configOpen;if(configOpen)paintConfig()});$('vc158-done')?.addEventListener('click',()=>{configOpen=false;cfg.hidden=true});$('vc158-restore')?.addEventListener('click',()=>{roles[role()]=copy(defaultLayouts[role()]);saveRoles();apply();paintConfig()});
 $('vc158-readonly')?.addEventListener('click',()=>readonly(!document.body.classList.contains('v158-view-only')));
 $('vc158-copy-layout')?.addEventListener('click',async()=>{const data=JSON.stringify({version:1,role:role(),layout:layout()});try{await navigator.clipboard.writeText(data);setMsgState('Diseño copiado. Puedes importarlo en otro dispositivo.')}catch(_){window.prompt('Copia el diseño:',data)}});
 $('vc158-import-layout')?.addEventListener('click',()=>{const raw=window.prompt('Pega aquí el diseño que has copiado:');if(!raw)return;try{if(raw.length>3000)throw Error('Diseño demasiado grande');const data=JSON.parse(raw);if(data.version!==1||!data.layout||!validRoles.includes(data.role))throw Error('Formato no compatible');roles[role()]=normalize(data.layout,defaultLayouts[role()]);saveRoles();apply();paintConfig();setMsgState('Diseño importado para el perfil actual.')}catch(e){setMsgState('No se pudo importar: '+e.message)}});
 $('vc158-note-compose')?.addEventListener('submit',e=>{e.preventDefault();void send($('vc158-note-input')?.value,selectedMatch(),'vc158-note-input')});
 $('vc158-scout-compose')?.addEventListener('submit',e=>{e.preventDefault();void send($('vc158-scout-input')?.value,activeMatch(),'vc158-scout-input')});
 $('vc158-note-quick')?.addEventListener('click',e=>{const v=e.target.closest('[data-note]')?.dataset.note;if(v)quick(v)});
 baseRole?.addEventListener('change',()=>{apply();paintConfig()});$('vc155-match')?.addEventListener('change',paintMessages);
 window.addEventListener('focus',paintMessages);
 if(new URL(location.href).searchParams.get('modo')==='consulta'&&new URL(location.href).searchParams.get('banquillo')==='1')readonly(true);
 apply();setMsgState('Sin mensajes pendientes. Canal de mensajes disponible cuando Realtime esté conectado.');
}
window.VC_V158_BENCH={version:'15.8.0',receiveNote,apply,paintMessages,send,readonly,diagnostics:()=>({version:'15.8.0',role:role(),layout:layout(),notesLocal:notes.length,readOnlyUi:document.body.classList.contains('v158-view-only'),channel:window.VC_DEVICE_SYNC?.diagnostics?.().realtimeState||'no disponible'})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();

/* VC20718_SOURCE_END:099-vc158-bench-runtime.js */
