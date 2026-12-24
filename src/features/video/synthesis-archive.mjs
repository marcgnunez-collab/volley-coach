/** DV4 §11 (pp. 155–156) «Synthesis»: archive of the montages of every match of the
 * active team, filtered by team or competition; open the montage space, and share a
 * synthesis as a file (the existing montage JSON, without video bytes). */
const arr=x=>Array.isArray(x)?x:[];
const txt=x=>String(x??'').trim();
export function synthesisRows(matches){
 const rows=[];
 for(const m of arr(matches)){
  for(const p of arr(m?.videoMontages)){
   if(!txt(p?.id)||!Array.isArray(p.segments))continue;
   const seconds=p.segments.reduce((n,s)=>n+Math.max(0,(Number(s?.end)||0)-(Number(s?.start)||0)),0);
   rows.push({matchId:m.id,id:txt(p.id),name:txt(p.name)||'Montaje sin título',opponent:txt(m.opponent)||'Rival',competition:txt(m.competition||m.scoutSheet?.competition),date:txt(m.date).slice(0,10),clips:p.segments.length,seconds:Math.round(seconds),updatedAt:txt(p.updatedAt||p.createdAt)});
  }
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name,'es'));
}
export function filterSynthesis(rows,{team='',competition='',text=''}={}){
 const q=txt(text).toLowerCase();
 return rows.filter(r=>(!team||r.opponent===team)&&(!competition||r.competition===competition)&&(!q||r.name.toLowerCase().includes(q)));
}
const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
export function openSynthesisArchive(win){
 const doc=win.document,bridge=()=>win.VC_SCOUT_VIDEO_BRIDGE;
 const el=(t,x='',a={})=>{const n=doc.createElement(t);if(x)n.textContent=x;for(const [k,v] of Object.entries(a))n.setAttribute(k,v);return n;};
 const btn=(t,f,a={})=>{const b=el('button',t,{type:'button',...a});b.addEventListener('click',f);return b;};
 let d=doc.getElementById('vc21360-synthesis');if(!d){d=el('dialog','',{id:'vc21360-synthesis','aria-labelledby':'vc21360-synthesis-title'});doc.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());}
 const all=synthesisRows(bridge()?.getMatches?.()||[]),f={team:'',competition:'',text:''};
 const status=el('p','',{'aria-live':'polite'}),table=el('table');
 const sel=(label,values,key)=>{const s=el('select','',{'aria-label':label});s.append(el('option','Todos',{value:''}),...values.map(v=>el('option',v,{value:v})));s.addEventListener('change',()=>{f[key]=s.value;draw();});const l=el('label',label+' ');l.append(s);return l;};
 const search=el('input','',{type:'search',placeholder:'Buscar por nombre','aria-label':'Buscar síntesis'});search.addEventListener('input',()=>{f.text=search.value;draw();});
 function share(r){
  const m=(bridge()?.getMatches?.()||[]).find(x=>String(x?.id)===String(r.matchId)),p=arr(m?.videoMontages).find(x=>txt(x?.id)===r.id),api=win.VC_VIDEO_MONTAGE_19317;
  if(!m||!p||typeof api?.synthesisManifest!=='function'){status.textContent='No se puede preparar esta síntesis.';return;}
  try{const json=JSON.stringify(api.synthesisManifest(m,p));const name=`SYN_${r.date}_${r.name}`.replace(/[^\w.-]+/g,'_').slice(0,80)+'.json';const a=el('a','',{download:name,href:'data:application/json;charset=utf-8,'+encodeURIComponent(json)});doc.body.append(a);a.click();a.remove();status.textContent=`Descargado ${name}. En el otro equipo, impórtalo desde Montaje → Importar síntesis.`;}catch(e){status.textContent=String(e?.message||e);}
 }
 function open(r){
  d.close();win.v11Navigate?.('analysis');
  win.setTimeout(()=>{try{win.VC_PRO_ANALYSIS_19310_STATE?.show?.('montage');}catch{}},60);
 }
 function draw(){
  const rows=filterSynthesis(all,f);table.replaceChildren();
  const h=el('tr');for(const x of ['Fecha','Síntesis','Rival','Competición','Clips','Duración',''])h.append(el('th',x));table.append(h);
  for(const r of rows){const tr=el('tr');const c=el('td');c.append(btn('Abrir',()=>open(r)),' ',btn('Compartir',()=>share(r)));tr.append(el('td',r.date),el('td',r.name),el('td',r.opponent),el('td',r.competition||'—'),el('td',String(r.clips)),el('td',fmt(r.seconds)),c);table.append(tr);}
  if(!rows.length){const tr=el('tr');tr.append(el('td',all.length?'Ninguna síntesis cumple el filtro.':'Aún no hay síntesis. Se crean desde Análisis → Montaje.',{colspan:'7'}));table.append(tr);}
 }
 const bar=el('div','',{class:'bar'});bar.append(sel('Equipo',[...new Set(all.map(r=>r.opponent))].sort(),'team'),sel('Competición',[...new Set(all.map(r=>r.competition).filter(Boolean))].sort(),'competition'),search);
 const foot=el('footer');foot.append(status,btn('Cerrar',()=>d.close()));
 d.replaceChildren(el('style',`#vc21360-synthesis{width:min(860px,96vw);padding:0;border:1px solid #111;background:#4a4a4a;color:#eee;font:13px Arial,sans-serif}#vc21360-synthesis::backdrop{background:#0008}#vc21360-synthesis header{background:#000;color:#fff;font-weight:700;text-align:center;padding:8px;font-size:15px}#vc21360-synthesis .bar{display:flex;gap:10px;flex-wrap:wrap;padding:8px 12px;background:#5d5d5d}#vc21360-synthesis .wrap{padding:8px 12px;max-height:60dvh;overflow:auto;background:linear-gradient(#6a6a6a,#555)}#vc21360-synthesis table{width:100%;border-collapse:collapse;background:#fff;color:#111}#vc21360-synthesis th{background:#d8d8d8;text-align:left;padding:3px 6px}#vc21360-synthesis td{padding:3px 6px;border-top:1px solid #ddd}#vc21360-synthesis td:last-child{text-align:right;white-space:nowrap}#vc21360-synthesis button{background:#7a7a7a;color:#fff;border:1px solid #ddd;padding:3px 10px;font:600 12px Arial,sans-serif;cursor:pointer}#vc21360-synthesis footer{display:flex;gap:8px;align-items:center;justify-content:flex-end;background:#3a3a3a;padding:8px 10px}#vc21360-synthesis footer p{flex:1;margin:0;color:#cfe8cf}`),el('header','Archivo de síntesis',{id:'vc21360-synthesis-title'}),bar,(()=>{const w=el('div','',{class:'wrap'});w.append(table);return w;})(),foot);
 draw();if(!d.open)d.showModal();return d;
}
