// V21.41.0 · DV4 pp. 116–124: drawing of general statistics, Zone Chart and Directions Chart.
import {GENERAL_SECTIONS,ZONE_ITEMS,HIT_KINDS} from './chart-engine.mjs';

const SVG='http://www.w3.org/2000/svg';
const h=(doc,tag,attrs={},...kids)=>{const n=doc.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v===undefined||v===null||v===false)continue;if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v);}for(const k of kids)if(k!=null&&k!==false)n.append(k);return n;};
const s=(doc,tag,attrs={},...kids)=>{const n=doc.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs)){if(v===undefined||v===null)continue;if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,String(v));}for(const k of kids)if(k)n.append(k);return n;};
const fmt=(v,round=true)=>v===null||v===undefined||!Number.isFinite(v)?'':round?String(Math.round(v)):(Math.round(v*10)/10).toString().replace('.',',');
const pct=(v,round=true)=>v===null||v===undefined||!Number.isFinite(v)?'':fmt(v,round)+'%';
export const GRADE_COLORS={'#':'#0a7d1e','+':'#2459d6','!':'#7a7a7a','-':'#e08400','/':'#8e2fc5','=':'#d61f1f'};
export const GROUP_COLORS={'#':'#111','+':'#159b3a','!':'#159b3a','-':'#159b3a','/':'#d61f1f','=':'#d61f1f'};
export const VIEW_CSS=`
.vc21401-g th.grp{text-align:center;border-left:2px solid #fff}.vc21401-g td.sep,.vc21401-g th.sep{border-left:2px solid #9a9a9a}
.vc21401-g tr.sum td{background:#e6e6f6;font-weight:600}.vc21401-g tr.min td{color:#c02020}.vc21401-g tr.max td{color:#1b8a2e}.vc21401-g tr.tot td{background:#cfd0ea;font-weight:700}
.vc21401-zone{padding:14px;display:flex;flex-direction:column;align-items:center;gap:6px;background:#fff}
.vc21401-court{display:grid;grid-template-columns:repeat(3,170px);border:2px solid #111;background:#fff}
.vc21401-court .net{grid-column:1/4;height:0;border-top:4px solid #111}
.vc21401-z{position:relative;min-height:96px;border:1px solid #c8c8c8;padding:4px 6px;font:12px system-ui;cursor:pointer;background:#fff!important;color:#111}
.vc21401-z:hover{background:#fff6b0}.vc21401-z.low{outline:3px solid #d61f1f;outline-offset:-3px}.vc21401-z.high{outline:3px solid #111;outline-offset:-3px}
.vc21401-z .v{display:grid;grid-template-columns:1fr 1fr;font-weight:700;font-size:14px}.vc21401-z .v span:nth-child(2){color:#2459d6;text-align:right}.vc21401-z .v span:nth-child(3){color:#d61f1f}.vc21401-z .v span:nth-child(4){color:#159b3a;text-align:right}
.vc21401-z .n{position:absolute;right:6px;bottom:4px;color:#777;font-size:11px}.vc21401-z ul{list-style:none;margin:2px 0 0;padding:0;color:#222;font-size:11px;text-align:center}
.vc21401-z.empty{cursor:default;color:#aaa}.vc21401-setter{grid-column:2/4;justify-self:center;width:200px;margin:8px 0;border:2px solid #d61f1f}
.vc21401-unknown{display:flex;gap:18px;color:#888;font-weight:600;border-bottom:2px solid #bbb;width:510px;padding:2px 4px;cursor:pointer}
.vc21401-legend{display:grid;grid-template-columns:auto auto;gap:2px 26px;font-size:11px}.vc21401-legend span:nth-child(1){color:#111}.vc21401-legend span:nth-child(2){color:#2459d6}.vc21401-legend span:nth-child(3){color:#d61f1f}.vc21401-legend span:nth-child(4){color:#159b3a}
.vc21401-dir{display:flex;flex-wrap:wrap;gap:10px;padding:10px;background:#fff;justify-content:center}
.vc21401-dir figure{margin:0;border:1px solid #bbb;background:#fff;display:flex;flex-direction:column;align-items:center;padding:4px}
.vc21401-dir figcaption{font:11px ui-monospace,Consolas,monospace;display:grid;grid-template-columns:auto repeat(7,auto);gap:0 6px;align-items:end}
.vc21401-dir figcaption b{background:#111;color:#fff;padding:1px 5px;font:700 12px system-ui;grid-row:1/3}
.vc21401-dir figcaption i{font-style:normal;color:#555}.vc21401-dir figcaption em{font-style:normal;color:#2459d6;font-weight:700}
.vc21401-dir .kinds{font:11px ui-monospace,Consolas,monospace;color:#2459d6;margin-top:2px}
.vc21401-dir svg{cursor:pointer}.vc21401-dir svg .tr:hover{stroke-width:2.6}
`;
// ── General statistics.
const GCOLS={S:[['tot','Tot'],['err','='],['pts','#'],['ind','Ind'],['eff','Eff%']],R:[['tot','Tot'],['err','='],['posPct','Pos%'],['ptsPct','Exc%'],['ind','Ind'],['eff','Eff%']],
 A:[['tot','Tot'],['err','='],['blocked','/'],['pts','#'],['ptsPct','#%'],['ind','Ind'],['eff','Eff%']],B:[['tot','Tot'],['pts','#'],['ind','Ind']],D:[['tot','Tot'],['posPct','Pos%'],['ind','Ind']],E:[['tot','Tot'],['posPct','Pos%']]};
export function generalTable(doc,data,opts,onPick){
 const round=opts.rounding!==false,showEmpty=!!opts.empty;
 const used=k=>showEmpty||data.rows.some(r=>r[k]?.tot);
 const secs=GENERAL_SECTIONS.filter(([k])=>used(k));
 const t=h(doc,'table',{class:'vc21400-t vc21401-g'});
 t.append(h(doc,'thead',{},h(doc,'tr',{},h(doc,'th',{class:'k',rowspan:'2',text:data.historical?'Partido':'Jugador'}),h(doc,'th',{class:'grp',colspan:'3',text:'Puntos'}),...secs.map(([k,l])=>h(doc,'th',{class:'grp',colspan:String(GCOLS[k].length),text:l}))),
  h(doc,'tr',{},...['Tot','BP','G-P'].map((x,i)=>h(doc,'th',{class:i===0?'sep':null,text:x})),...secs.flatMap(([k])=>GCOLS[k].map(([,l],i)=>h(doc,'th',{class:i===0?'sep':null,text:l}))))));
 const tb=h(doc,'tbody');
 const val=(k,f,v)=>f.endsWith('Pct')||f==='eff'?pct(v,round):f==='ind'?fmt(v,false):fmt(v,round);
 const line=(r,cls,getter)=>{const tr=h(doc,'tr',{class:cls});tr.append(h(doc,'td',{class:'k',text:r.label}));
  ['tot','bp','wl'].forEach((f,i)=>tr.append(h(doc,'td',{class:i===0?'sep':null,text:fmt(getter('points.'+f),round),onclick:r.contacts?()=>onPick(r,'Puntos',r.contacts.filter(c=>c.evaluation==='#'&&['S','A','B'].includes(c.skill))):null})));
  for(const [k,l] of secs)GCOLS[k].forEach(([f],i)=>tr.append(h(doc,'td',{class:i===0?'sep':null,text:val(k,f,getter(k+'.'+f))||'.',onclick:r.contacts?()=>onPick(r,l,r.contacts.filter(c=>c.skill===k)):null})));
  return tr;};
 const path=(r,p)=>p.split('.').reduce((o,k)=>o?.[k],r);
 for(const r of data.rows)tb.append(line(r,null,p=>path(r,p)));
 if(data.historical){
  const sm=data.summary;
  if(opts.average!==false)tb.append(line({label:'Media'},'sum',p=>sm.avg[p]));
  if(opts.sd)tb.append(line({label:'Desv. típica'},'sum',p=>sm.sd[p]));
  if(opts.min)tb.append(line({label:'Mínimo'},'sum min',p=>sm.min[p]));
  if(opts.max)tb.append(line({label:'Máximo'},'sum max',p=>sm.max[p]));
  tb.append(line(data.total,'tot',p=>path(data.total,p)));
 }
 t.append(tb);return t;
}
// ── Zone Chart.
const LAYOUT=[['4','3','2'],['7','8','9'],['5','6','1']];
export function zoneView(doc,data,onPick){
 const box=h(doc,'div',{class:'vc21401-zone'});
 const values=v=>h(doc,'div',{class:'v'},...v.map((x,i)=>h(doc,'span',{text:x===null||x===undefined?'':(data.items[i].endsWith('Pct')||data.items[i]==='eff'?pct(x):data.items[i]==='ind'?fmt(x,false):fmt(x))})));
 if(data.unknown)box.append(h(doc,'div',{class:'vc21401-unknown',title:'Sin zona de inicio','data-vc21401-zone':'unknown',onclick:()=>onPick(data.unknown,'Sin zona')},h(doc,'span',{text:'Sin zona'}),...data.unknown.values.map((x,i)=>h(doc,'span',{text:data.items[i].endsWith('Pct')||data.items[i]==='eff'?pct(x):fmt(x)}))));
 const court=h(doc,'div',{class:'vc21401-court'},h(doc,'div',{class:'net'}));
 const rows=LAYOUT.filter((r,i)=>i!==1||r.some(z=>data.zones[z]));
 for(const row of rows)for(const z of row){const c=data.zones[z];
  court.append(c?h(doc,'div',{class:'vc21401-z'+(c.low?' low':'')+(c.high?' high':''),'data-vc21401-zone':z,onclick:()=>onPick(c,'Zona '+z)},values(c.values),h(doc,'ul',{},...c.players.slice(0,5).map(p=>h(doc,'li',{text:`${p.number} ${p.name} ${p.count}`}))),h(doc,'span',{class:'n',text:'Z'+z}))
   :h(doc,'div',{class:'vc21401-z empty'},h(doc,'span',{class:'n',text:'Z'+z})));}
 if(data.zones.S){const c=data.zones.S;court.append(h(doc,'div',{class:'vc21401-z vc21401-setter','data-vc21401-zone':'S',onclick:()=>onPick(c,'Colocador')},values(c.values),h(doc,'span',{class:'n',text:'Colocador'})));}
 box.append(court,h(doc,'div',{class:'vc21401-legend'},...data.items.map(it=>h(doc,'span',{text:ZONE_ITEMS.find(x=>x[0]===it)?.[1]||it}))));
 return box;
}
// ── Directions Chart. Court 90 × 180; the analysed team plays upwards from the bottom half.
const COLX={'4':15,'7':15,'5':15,'3':45,'8':45,'6':45,'2':75,'9':75,'1':75};
const ROWY={'4':0,'3':0,'2':0,'7':1,'8':1,'9':1,'5':2,'6':2,'1':2};
const own=(z,serve)=>serve?{x:COLX[z]??45,y:188}:{x:COLX[z]??45,y:90+15+30*(ROWY[z]??0)};
const far=z=>({x:90-(COLX[z]??45),y:90-15-30*(ROWY[z]??0)});
function zig(a,b){const n=8,pts=[];for(let i=0;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,dx=-(b.y-a.y),dy=b.x-a.x,l=Math.hypot(dx,dy)||1,o=i%2&&i<n?2.4:0;pts.push(`${(x+dx/l*o).toFixed(1)},${(y+dy/l*o).toFixed(1)}`);}return pts.join(' ');}
export function directionView(doc,data,opts,onPick){
 const box=h(doc,'div',{class:'vc21401-dir'});
 const colors=opts.color==='groups'?GROUP_COLORS:opts.color==='black'?Object.fromEntries(Object.keys(GRADE_COLORS).map(k=>[k,'#111'])):GRADE_COLORS;
 const rot=((opts.rotate||0)+(opts.invert?180:0))%360,W=rot%180?200:110,H=rot%180?110:200;
 for(const court of data.courts){
  const hd=court.header;
  const cap=h(doc,'figcaption',{},h(doc,'b',{text:court.key==='all'?'·':court.key}),...['Ind','Eff%','N','#','#%','/','='].map(x=>h(doc,'i',{text:x})),...[fmt(hd.ind,false),pct(hd.eff),String(hd.n),String(hd.pts),pct(hd.ptsPct),String(hd.blocked),String(hd.err)].map(x=>h(doc,'em',{text:x||'0'})));
  const g=s(doc,'g',{transform:`translate(${W/2} ${H/2}) rotate(${-rot}) translate(-45 -95)`});
  g.append(s(doc,'rect',{x:0,y:0,width:90,height:180,fill:'#fafafa',stroke:'#333','stroke-width':0.8}),s(doc,'line',{x1:-4,y1:90,x2:94,y2:90,stroke:'#111','stroke-width':2}),
   ...[60,120].map(y=>s(doc,'line',{x1:0,y1:y,x2:90,y2:y,stroke:'#999','stroke-width':0.4,'stroke-dasharray':'2 2'})),...[30,60].map(x=>s(doc,'line',{x1:x,y1:0,x2:x,y2:180,stroke:'#ccc','stroke-width':0.3,'stroke-dasharray':'1 2'})));
  if(opts.cones){
   const total=Object.values(court.cones).reduce((a,b)=>a+b,0)||1;
   for(const [k,n] of Object.entries(court.cones)){const [st,cone]=k.split('>');const a=own(st,false),i=Number(cone)-1,x1=i*90/8,x2=(i+1)*90/8,share=n/total;
    if(opts.coneMin&&share*100<opts.coneMin)continue;
    g.append(s(doc,'polygon',{points:`${a.x},${a.y} ${x1},0 ${x2},0`,fill:`rgba(20,20,20,${(0.15+0.75*share).toFixed(2)})`,stroke:'#555','stroke-width':0.4}),s(doc,'text',{x:(x1+x2)/2,y:12,'text-anchor':'middle','font-size':6,fill:share>.4?'#fff':'#111',text:Math.round(share*100)+'%'}));}
  }
  if(opts.directions!==false&&!opts.cones)for(const ln of court.lines){
   const serve=ln.contact.skill==='S',a=own(ln.start,serve),b=ln.end?far(ln.end):{x:a.x,y:serve?110:60};const col=colors[ln.evaluation]||'#555';
   const attrs={class:'tr',stroke:col,'stroke-width':1.3,fill:'none',onclick:e=>{e.stopPropagation();onPick({contacts:[ln.contact]},'Trayectoria');}};
   // p. 23 «Use back direction for / and !»: a blocked attack goes to the net and comes back.
   if(opts.backDirection&&!serve&&(ln.evaluation==='/'||ln.evaluation==='!')){const t=(90-a.y)/((b.y-a.y)||-1),nx=a.x+(b.x-a.x)*Math.max(0,Math.min(1,t)),back={x:nx+(nx-a.x)*0.35,y:90+Math.min(40,(90-b.y)*0.6)};
    g.append(s(doc,'polyline',{...attrs,points:`${a.x},${a.y} ${nx},90 ${back.x},${back.y}`,'data-vc21460-back':'1'}));
    if(opts.symbols!==false)g.append(s(doc,'text',{x:back.x,y:back.y+5,'text-anchor':'middle','font-size':6,'font-weight':700,fill:col,text:ln.evaluation}));continue;}
   if(ln.kind==='P')g.append(s(doc,'polyline',{...attrs,points:zig(a,b)}));
   else if(ln.kind==='T')g.append(s(doc,'path',{...attrs,d:`M${a.x},${a.y} Q${(a.x+b.x)/2},${Math.min(a.y,b.y)-18} ${b.x},${b.y}`,'stroke-dasharray':'3 2'}));
   else g.append(s(doc,'line',{...attrs,x1:a.x,y1:a.y,x2:b.x,y2:b.y}));
   if(opts.symbols!==false)g.append(s(doc,'text',{x:b.x,y:b.y-1.5,'text-anchor':'middle','font-size':6,'font-weight':700,fill:col,text:ln.evaluation||''}));
  }
  const total=court.contacts.length||1;
  for(const [z,n] of Object.entries(court.starts)){const serve=court.contacts.some(c=>c.skill==='S'&&c.start===z);const a=own(z,serve);
   g.append(s(doc,'circle',{cx:a.x,cy:a.y,r:2.6,fill:'#d61f1f'}),s(doc,'text',{x:a.x+3.5,y:a.y+5.5,'font-size':5.5,fill:'#111',text:`${n} ${Math.round(100*n/total)}%`}));}
  const svg=s(doc,'svg',{viewBox:`0 0 ${W} ${H}`,width:W*1.55,height:H*1.55,role:'img','aria-label':'Direcciones '+court.key,'data-vc21401-court':court.key,onclick:()=>onPick(court,court.key==='all'?'Todas':court.key)},g);
  const kinds=h(doc,'div',{class:'kinds',text:HIT_KINDS.map(([k])=>`${k}: ${Math.round(100*court.kinds[k]/total)}%(${court.kinds[k]})`).join('  ')});
  box.append(h(doc,'figure',{},cap,svg,kinds));
 }
 if(!data.courts.length)box.append(h(doc,'p',{text:'No hay saques ni ataques con zona de inicio en esta selección.'}));
 return box;
}
// ── Point Analysis table (pp. 124–125).
export function pointTable(doc,data,teamNames,onPick){
 const t=h(doc,'table',{class:'vc21400-t vc21401-g'});
 const heads=[['Set','k'],['Equipo','k'],['BP',''],['Ace',''],['%',''],['Ataque BP',''],['%',''],['Bloqueo BP',''],['%',''],['Err. rival en ataque',''],['%',''],['Err. rival total',''],['%',''],['N saques',''],['BP%',''],['N rec.',''],['pSO/Rec',''],];
 t.append(h(doc,'thead',{},h(doc,'tr',{},h(doc,'th',{class:'k',text:'Rot.'}),...heads.map(([x,c])=>h(doc,'th',{class:c||null,text:x})))));
 const tb=h(doc,'tbody');const p=v=>v===null||v===undefined?'':Math.round(v)+'%';
 for(const row of data.rows)row.lines.forEach((l,i)=>{const tr=h(doc,'tr',{class:i===0?'g':null});
  const cell=(text,list,label)=>h(doc,'td',{text:text===''||text==='0'?'.':String(text),onclick:list?()=>onPick(list,label):null});
  tr.append(h(doc,'td',{class:'k',text:i===0?(row.key==='all'?'':'P'+row.key):''}),h(doc,'td',{class:'k2',text:i===0?'Partido':''}),h(doc,'td',{class:'k2',text:teamNames[l.team]}),
   cell(l.bp,l.bpRallies,'BP'),...['ace','attack','block','errAttack','errAll'].flatMap(k=>[cell(String(l.causes[k].n),l.causes[k].rallies,k),cell(p(l.causes[k].pct))]),
   cell(l.serves),cell(p(l.bpPct)),cell(l.receptions),cell(p(l.soPct),l.soRallies,'Side out'));
  tb.append(tr);});
 t.append(tb);return t;
}
// ── Combination Analysis table (pp. 125–126).
export function combinationTable(doc,data,describe,onPick){
 const t=h(doc,'table',{class:'vc21400-t vc21401-g'});
 t.append(h(doc,'thead',{},h(doc,'tr',{},h(doc,'th',{class:'k',rowspan:'2',text:'Jugador'}),h(doc,'th',{class:'grp',colspan:'3',text:'Total'}),...data.combos.map(c=>h(doc,'th',{class:'grp',colspan:'3',text:(c+' '+(describe(c)||'')).trim()}))),
  h(doc,'tr',{},...[null,...data.combos].flatMap(()=>['Tot','Eff%','#%'].map((x,i)=>h(doc,'th',{class:i===0?'sep':null,text:x}))))));
 const tb=h(doc,'tbody');const p=v=>v===null||v===undefined?'':Math.round(v)+'%';
 for(const r of data.rows){const tr=h(doc,'tr',{class:r.key==='team'?'g':null},h(doc,'td',{class:'k',text:r.label}));
  for(const [k,c] of [['Total',r.total],...data.combos.map(x=>[x,r.cells[x]])])tr.append(h(doc,'td',{class:'sep',text:c.tot?String(c.tot):'.',onclick:()=>onPick(c.contacts,r.label+' · '+k)}),h(doc,'td',{class:'pct',text:c.tot?p(c.eff):''}),h(doc,'td',{class:'pct',text:c.tot?p(c.pts):''}));
  tb.append(tr);}
 t.append(tb);return t;
}
