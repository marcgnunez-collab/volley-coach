// V21.43.0 · DV4 pp. 130–138: drawing of Consecutive Distribution, Setter Call Distribution,
// Chart Analysis graphs, Last Hits and Action details.
import {CALL_TARGET_LABELS,LAST_HIT_SKILLS,callTarget} from './distribution-engine.mjs';

const SVG='http://www.w3.org/2000/svg';
const h=(doc,tag,attrs={},...kids)=>{const n=doc.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v===undefined||v===null||v===false)continue;if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v);}for(const k of kids)if(k!==null&&k!==undefined&&k!==false)n.append(k);return n;};
const s=(doc,tag,attrs={},...kids)=>{const n=doc.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs)){if(v===undefined||v===null)continue;if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,String(v));}for(const k of kids)if(k)n.append(k);return n;};
const pct=v=>v===null||v===undefined||!Number.isFinite(v)?'':Math.round(v)+'%';
/** Effect colours: by group (winning, losing, null) or one colour per effect (General options → Analysis). */
export const EFFECT_GROUP={'#':'#111','+':'#1f9a3a','!':'#b8902a','-':'#b8902a','/':'#7a1414','=':'#e21c1c'};
export const EFFECT_EACH={'#':'#111','+':'#1f9a3a','!':'#2f6fd0','-':'#b8902a','/':'#7a1414','=':'#e21c1c'};
export const SERIES_COLORS=Object.freeze(['#3b62a8','#f0962f','#e8471d','#3aa655','#8e44ad','#6f7c85']);
export const DISTRIBUTION_CSS=`
.vc21403-cd{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(150px,1fr);gap:4px;padding:6px;background:#fff;overflow:auto}
.vc21403-cd .col{display:flex;flex-direction:column;min-width:150px}
.vc21403-cd .hd{border:1px solid #333;background:#fff;color:#111;font:11px system-ui;margin-bottom:4px}
.vc21403-cd .hd b.r{display:block;margin:0 auto;width:34px;text-align:center;background:#111;color:#fff;font:700 12px system-ui}
.vc21403-cd .zr{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #333}.vc21403-cd .zr+.zr{border-top:1px dashed #777}
.vc21403-cd .zr span{min-height:30px;padding:1px 3px;border-left:1px dashed #777;cursor:pointer;line-height:1.15}.vc21403-cd .zr span:first-child{border-left:0}
.vc21403-cd .zr span:hover{background:#fff6b0}.vc21403-cd .zr em{font-style:normal;font-weight:700;color:#2459d6;display:block}
.vc21403-cd .list{max-height:430px;overflow:auto;border:1px solid #bbb}
.vc21403-cd .sep{background:#8a8a8a;color:#fff;text-align:center;font:600 11px system-ui;padding:1px}
.vc21403-it{position:relative;display:grid;grid-template-columns:22px 1fr;gap:2px;padding:3px 4px;border-bottom:1px solid #ddd;background:#fff;color:#111;cursor:pointer;font:11px system-ui;min-height:40px}
.vc21403-it:hover{background:#fff6b0}.vc21403-it .rc{display:flex;flex-direction:column;align-items:center;font-size:10px;color:#333;line-height:1}
.vc21403-it .rc i{font-style:normal;font-weight:700;font-size:11px}.vc21403-it .lane{position:relative;height:22px}
.vc21403-it .ball{position:absolute;top:0;width:20px;height:20px;border-radius:50%;transform:translateX(-50%)}
.vc21403-it .ball.back::after{content:'';position:absolute;left:0;right:0;top:8px;height:4px;background:#fff8}
.vc21403-it .ball sup{position:absolute;left:19px;top:-3px;font:700 11px system-ui;color:#111}
.vc21403-it .sc{float:right;color:#c02020;font:12px ui-monospace,Consolas,monospace}
.vc21403-it .who{grid-column:2;font-size:11px}.vc21403-it .who b{margin-right:3px}.vc21403-it .hk{position:absolute;left:4px;bottom:2px;font:700 9px system-ui;background:#111;color:#fff;padding:0 2px}
.vc21403-sc{display:flex;flex-direction:column;gap:6px;padding:8px;background:#fff}
.vc21403-sc .grp{display:grid;grid-template-columns:repeat(auto-fill,164px);gap:8px}
.vc21403-sc figure{margin:0;border:1px solid #999;background:#fff;color:#111;cursor:pointer}.vc21403-sc figure.ph{visibility:hidden}
.vc21403-sc figcaption{display:flex;gap:10px;align-items:end;padding:2px 4px;font:10px system-ui}
.vc21403-sc figcaption b{background:#e8d562;color:#111;padding:1px 6px;font:700 11px system-ui}.vc21403-sc figcaption b.tot{background:#e21c1c;color:#fff}
.vc21403-sc figcaption span{display:flex;flex-direction:column;align-items:center;line-height:1}.vc21403-sc figcaption span i{font-style:normal;color:#2459d6;font-weight:700}
.vc21403-lh td.ic{white-space:nowrap}.vc21403-lh td.ic svg{vertical-align:middle;margin-right:1px}.vc21403-lh th.grp{text-align:left;border-left:2px solid #fff}
.vc21403-ad{font:12px ui-monospace,Consolas,monospace}.vc21403-ad td{white-space:nowrap;padding:1px 6px;border-right:1px solid #ddd}
.vc21403-ad td.sc{background:#d6d6d6;color:#123;text-align:center;font-weight:600}.vc21403-ad td.win{color:#139a2c}.vc21403-ad td.err{color:#e21c1c}.vc21403-ad td.p{color:#333}.vc21403-ad td.z{color:#555}
.vc21403-ad tr{cursor:pointer}.vc21403-ad tr:hover td{background:#fff6b0}
.vc21400-d .opts.v{display:flex;flex-direction:column;align-items:flex-start;gap:3px;margin:3px 0 8px}
.vc21403-chart{padding:8px;background:#fff;display:flex;justify-content:center}.vc21403-chart svg .bar{cursor:pointer}.vc21403-chart svg .bar:hover{opacity:.8}
`;
const effColor=(g,mode)=>(mode==='each'?EFFECT_EACH:EFFECT_GROUP)[g]||'#999';
// ── Consecutive Distribution.
const LANE={'4':12,'5':12,'7':12,'3':50,'6':50,'8':50,'2':86,'1':86,'9':86};
export function consecutiveView(doc,data,{colors='group'}={},onPick){
 const wrap=h(doc,'div',{class:'vc21403-cd','data-vc21403':'consecutive'});
 for(const col of data.columns){
  const zone=z=>{const v=col.zones[z];return h(doc,'span',{title:'Zona '+z,onclick:()=>onPick(v.contacts,col.label+' · zona '+z)},v.n?String(v.n):'.',h(doc,'em',{text:v.n?pct(v.ptsPct):''}));};
  const hd=h(doc,'div',{class:'hd'},h(doc,'b',{class:'r',text:col.label}),h(doc,'div',{class:'zr'},zone('4'),zone('3'),zone('2')),h(doc,'div',{class:'zr'},zone('5'),zone('6'),zone('1')));
  const list=h(doc,'div',{class:'list'});
  if(!col.items.length)list.append(h(doc,'div',{style:'padding:8px;color:#777;text-align:center',text:'Sin ataques'}));
  for(const it of col.items){
   if(it.sep){list.append(h(doc,'div',{class:'sep',text:it.label}));continue;}
   const ball=h(doc,'span',{class:'ball'+(it.backrow?' back':''),style:`left:${LANE[it.zone]??50}%;background:${effColor(it.evaluation,colors)}`},h(doc,'sup',{text:it.evaluation}));
   list.append(h(doc,'div',{class:'vc21403-it',onclick:()=>onPick([it.contact],'Ataque '+it.score)},
    h(doc,'div',{class:'rc',title:it.sourceSkill==='R'?'Receptor y valoración':'Defensa'},h(doc,'small',{text:it.sourceSkill||''}),h(doc,'i',{text:it.receiver??''}),h(doc,'span',{style:`color:${effColor(it.sourceEval,colors)};font-weight:700`,text:it.sourceEval?'▲'+it.sourceEval:''})),
    h(doc,'div',{class:'lane'},ball),
    h(doc,'div',{class:'who'},h(doc,'span',{class:'sc',text:it.score}),h(doc,'b',{text:it.number??''}),(it.description||it.combo||(it.zone?'Zona '+it.zone:''))),
    it.hit?h(doc,'span',{class:'hk',text:it.hit}):null));
  }
  wrap.append(h(doc,'div',{class:'col'},hd,list));
 }
 return wrap;
}
// ── Setter Call Distribution courts.
// Zone centres on a half court with the net on top (zones 7, 8 and 9 are the middle band).
const ZONE_XY={'4':[.17,.17],'3':[.5,.17],'2':[.83,.17],'7':[.17,.5],'8':[.5,.5],'9':[.83,.5],'5':[.17,.83],'6':[.5,.83],'1':[.83,.83]};
const TARGET_POS={F:[16,40],C:[66,40],B:[118,40],P:[66,92],S:[124,92],'-':[12,92]};
function callCourt(doc,call,{describe=()=>'',arrows=[],flip=false,movement=true,tot=false},onPick){
 const W=150,H=112;const g=s(doc,'svg',{width:W+14,height:H+4,viewBox:`-7 -2 ${W+14} ${H+4}`});
 const tr=flip?`translate(0 ${H}) scale(1 -1)`:null;const court=s(doc,'g',{transform:tr});
 court.append(s(doc,'rect',{x:0,y:0,width:W,height:H,fill:'#fff',stroke:'#111','stroke-width':1.5}),s(doc,'line',{x1:0,y1:0,x2:W,y2:0,stroke:'#111','stroke-width':4}),s(doc,'line',{x1:0,y1:H*.5,x2:W,y2:H*.5,stroke:'#bbb','stroke-dasharray':'3 3'}));
 for(const a of arrows){
  const pts=(a.path||[]).map(z=>ZONE_XY[z]).filter(Boolean).map(([px,py])=>[px*W,py*H]);
  if(pts.length<2){if(a.x===null||a.x===undefined)continue;pts.splice(0,pts.length,[W*.5,H*.78],[a.x*W,10]);}
  const [ex,ey]=pts[pts.length-1],[fx,fy]=pts[pts.length-2];
  court.append(s(doc,'rect',{x:ex-15,y:Math.max(2,ey-16),width:30,height:30,fill:'#9a9a9a',opacity:.65}));
  if(movement){const ang=Math.atan2(ey-fy,ex-fx),hx=ex-9*Math.cos(ang),hy=ey-9*Math.sin(ang),nx=-Math.sin(ang)*5,ny=Math.cos(ang)*5;
   court.append(s(doc,'polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#2d4fd6','stroke-width':2}),s(doc,'path',{d:`M${ex} ${ey} L${hx+nx} ${hy+ny} L${hx-nx} ${hy-ny} Z`,fill:'#2d4fd6'}));}}
 g.append(court);
 for(const [k] of CALL_TARGET_LABELS){const v=call.targets[k];if(!v?.n)continue;let [x,y]=TARGET_POS[k];if(flip)y=H-y+10;
  const lab=s(doc,'g',{class:'bar',onclick:e=>{e.stopPropagation();onPick(v.contacts,call.code+' · '+k);}},
   s(doc,'rect',{x:x-14,y:y-11,width:42,height:13,fill:'#fff8c8',stroke:'#c9b23c'}),s(doc,'text',{x:x-12,y:y-1,'font-size':10,'font-weight':700,fill:'#111',text:pct(v.pct)+' '+k}),
   s(doc,'text',{x:x-6,y:y+11,'font-size':10,fill:'#111',text:String(v.n)}));
  g.append(lab);}
 const fig=h(doc,'figure',{'data-vc21403-call':call.code,onclick:()=>onPick(call.contacts,call.code),title:describe(call.code)||call.code},
  h(doc,'figcaption',{},h(doc,'b',{class:tot?'tot':null,text:call.code}),h(doc,'span',{},'N',h(doc,'i',{text:String(call.n)})),h(doc,'span',{},'%',h(doc,'i',{text:pct(call.pct)})),h(doc,'small',{text:describe(call.code)||''})),g);
 return fig;
}
export function setterCallView(doc,data,{mode='both',flip=false,movement=true,lineUp=true}={},describe=()=>'',onPick,pathOf=()=>[]){
 const wrap=h(doc,'div',{class:'vc21403-sc','data-vc21403':'setter'});
 if(!data.total){wrap.append(h(doc,'p',{style:'padding:10px;color:#555',text:'No hay ataques tras recepción con llamada del colocador. Para este análisis hay que anotar las llamadas y las combinaciones.'}));return wrap;}
 for(const g of data.groups){
  const courts=[];
  const arrowsOf=calls=>calls.map(c=>({path:pathOf(c),x:callTarget(c,describe(c))}));
  if(mode!=='detail')courts.push(callCourt(doc,{...g.total,code:g.key==='all'?'Tot':g.label},{describe,arrows:arrowsOf(g.total.calls),flip,movement,tot:true},onPick));
  if(mode!=='sum')for(const c of g.calls){if(!c.n){if(lineUp)courts.push(h(doc,'figure',{class:'ph'}));continue;}courts.push(callCourt(doc,c,{describe,arrows:arrowsOf([c.code]),flip,movement},onPick));}
  if(g.key!=='all'&&mode!=='sum')wrap.append(h(doc,'b',{style:'font:700 12px system-ui;color:#111',text:'Colocador en '+g.key}));
  wrap.append(h(doc,'div',{class:'grp'},...courts));
 }
 if(mode==='sum'&&data.groups.length>1){const all=wrap.querySelectorAll('.grp');const first=all[0];for(const x of [...all].slice(1)){first.append(...x.childNodes);x.remove();}}
 return wrap;
}
// ── Last Hits.
function effIcon(doc,g,colors){
 const c=effColor(g,colors),sv=s(doc,'svg',{width:14,height:14,viewBox:'0 0 14 14'});
 if(g==='#')sv.append(s(doc,'rect',{x:1,y:1,width:12,height:12,fill:c}),s(doc,'text',{x:3,y:11,'font-size':10,fill:'#fff','font-weight':700,text:'#'}));
 else if(g==='/'||g==='=')sv.append(s(doc,'circle',{cx:7,cy:7,r:6,fill:c}),s(doc,'rect',{x:3,y:6,width:8,height:2,fill:'#fff'}));
 else sv.append(s(doc,'path',{d:'M7 1 L13 13 L1 13 Z',fill:c}));
 sv.append(s(doc,'title',{text:g}));return sv;
}
export function lastHitsView(doc,data,{colors='group'}={},onPick){
 const t=h(doc,'table',{class:'vc21400-t vc21403-lh','data-vc21403':'lastHits'});
 t.append(h(doc,'thead',{},h(doc,'tr',{},h(doc,'th',{class:'k',rowspan:'2',text:'Jugador'}),...LAST_HIT_SKILLS.map(([,l,e])=>h(doc,'th',{class:'grp',colspan:e?'3':'1',text:l}))),
  h(doc,'tr',{},...LAST_HIT_SKILLS.flatMap(([,,e])=>e?[h(doc,'th',{text:'Ind'}),h(doc,'th',{text:'Eff%'}),h(doc,'th',{text:'Últimos'})]:[h(doc,'th',{text:'Últimos'})]))));
 const tb=h(doc,'tbody');
 for(const r of data.rows){const tr=h(doc,'tr',{class:r.key==='team'?'g':null},h(doc,'td',{class:'k',text:r.label}));
  for(const [k,,e] of LAST_HIT_SKILLS){const v=r.skills[k];
   if(e)tr.append(h(doc,'td',{class:'ind',text:v.ind===null||v.ind===undefined?'.':String(Math.round(v.ind*10)/10).replace('.',',')}),h(doc,'td',{class:'pct',text:v.eff===null||v.eff===undefined?'.':Math.round(v.eff)+'%'}));
   tr.append(h(doc,'td',{class:'ic',onclick:v.tot?()=>onPick(v.contacts,r.label+' · '+k):null},...v.last.map(g=>effIcon(doc,g,colors)),v.tot?h(doc,'small',{text:' '+v.last.length+'|'+v.tot}):'.'));}
  tb.append(tr);}
 t.append(tb);return t;
}
// ── Action details.
export function actionDetailsView(doc,data,onPick){
 const t=h(doc,'table',{class:'vc21403-ad','data-vc21403':'actionDetails'});const tb=h(doc,'tbody');
 for(const r of data.rows){const tr=h(doc,'tr',{onclick:r.contacts.length?()=>onPick(r.contacts,'Rally '+r.score):null},h(doc,'td',{class:'sc',text:r.score}));
  for(let i=0;i<data.width;i++){const c=r.codes[i];tr.append(h(doc,'td',{class:c?.cls||null,title:c?.full||null,text:c?.text||''}));}
  tb.append(tr);}
 if(!data.rows.length)tb.append(h(doc,'tr',{},h(doc,'td',{style:'padding:10px',text:'No hay rallies con estos filtros.'})));
 t.append(tb);return t;
}
// ── Chart Analysis graph (SVG, so it prints and saves as an image).
export function defaultChartOptions(){return {type:'bars',style:'rect',view3d:true,background:'gradient',title:'',catTitle:'',valTitle:'',rotateNames:true,gridCat:false,gridVal:true,gridSecondary:false,legend:true,legendPos:'bottom',labels:'value'};}
export function chartSVG(doc,data,options={},onPick=()=>{}){
 const o={...defaultChartOptions(),...options};const W=760,H=430;const sv=s(doc,'svg',{width:W,height:H,viewBox:`0 0 ${W} ${H}`,'data-vc21403-chart':o.type,xmlns:SVG});
 const defs=s(doc,'defs',{},s(doc,'linearGradient',{id:'vc21403-bg',x1:0,y1:0,x2:0,y2:1},s(doc,'stop',{offset:'0','stop-color':'#f7f7f7'}),s(doc,'stop',{offset:'1','stop-color':'#d8d8d8'})));
 sv.append(defs,s(doc,'rect',{x:0,y:0,width:W,height:H,fill:o.background==='gradient'?'url(#vc21403-bg)':'#fff'}));
 if(o.title)sv.append(s(doc,'text',{x:W/2,y:22,'text-anchor':'middle','font-size':15,fill:'#1d3fae',text:o.title}));
 const series=data.series||[],cats=data.categories||[];
 const legendH=o.legend&&series.length?26:0,legendW=o.legend&&series.length&&['left','right'].includes(o.legendPos)?150:0;
 const L=58+(o.legendPos==='left'?legendW:0),T=(o.title?36:14)+(o.legendPos==='top'?legendH:0),R=W-18-(o.legendPos==='right'?legendW:0),B=H-(o.rotateNames?72:44)-(o.legendPos==='bottom'?legendH:0)-(o.catTitle?16:0);
 const values=series.flatMap(x=>x.values.map(v=>v.value)).filter(v=>v!==null);
 const label=(v,name)=>o.labels==='none'?'':o.labels==='label'?name:o.labels==='both'?name+' '+fmtN(v):fmtN(v);
 if(o.type==='pie'){
  const sr=series[0];const tot=(sr?.values||[]).reduce((a,v)=>a+Math.max(0,v.value||0),0);let ang=-Math.PI/2;const cx=(L+R)/2,cy=(T+B)/2+10,rad=Math.min(R-L,B-T)/2-6;
  (sr?.values||[]).forEach((v,i)=>{const x=Math.max(0,v.value||0);if(!tot||!x)return;const a2=ang+2*Math.PI*x/tot;const large=a2-ang>Math.PI?1:0;
   const p=`M${cx} ${cy} L${cx+rad*Math.cos(ang)} ${cy+rad*Math.sin(ang)} A${rad} ${rad} 0 ${large} 1 ${cx+rad*Math.cos(a2)} ${cy+rad*Math.sin(a2)} Z`;
   sv.append(s(doc,'path',{class:'bar',d:p,fill:SERIES_COLORS[i%6],stroke:'#fff',onclick:()=>onPick(v.contacts,cats[i].label)},s(doc,'title',{text:`${cats[i].label}: ${fmtN(x)}`})));
   const mid=(ang+a2)/2;const t=label(x,cats[i].label);if(t)sv.append(s(doc,'text',{x:cx+(rad*.66)*Math.cos(mid),y:cy+(rad*.66)*Math.sin(mid),'text-anchor':'middle','font-size':11,fill:'#fff','font-weight':700,text:t}));ang=a2;});
  if(o.legend)legend(doc,sv,cats.map(c=>c.label),o,{L,T,R,B,W,H,legendH});return sv;
 }
 const max=Math.max(1,...values),min=Math.min(0,...values);const nice=niceScale(min,max);
 const horizontal=o.type==='hbars';const plotW=R-L,plotH=B-T;
 const vpos=v=>horizontal?L+plotW*(v-nice.min)/(nice.max-nice.min):B-plotH*(v-nice.min)/(nice.max-nice.min);
 // Grid and axes.
 for(let v=nice.min;v<=nice.max+1e-9;v+=nice.step){const p=vpos(v);
  if(o.gridVal)sv.append(horizontal?s(doc,'line',{x1:p,y1:T,x2:p,y2:B,stroke:'#aaa','stroke-dasharray':'2 3'}):s(doc,'line',{x1:L,y1:p,x2:R,y2:p,stroke:'#aaa','stroke-dasharray':'2 3'}));
  if(o.gridSecondary&&v+nice.step/2<=nice.max){const q=vpos(v+nice.step/2);sv.append(horizontal?s(doc,'line',{x1:q,y1:T,x2:q,y2:B,stroke:'#ccc','stroke-dasharray':'1 4'}):s(doc,'line',{x1:L,y1:q,x2:R,y2:q,stroke:'#ccc','stroke-dasharray':'1 4'}));}
  sv.append(horizontal?s(doc,'text',{x:p,y:B+14,'text-anchor':'middle','font-size':11,fill:'#222',text:fmtN(v)}):s(doc,'text',{x:L-6,y:p+4,'text-anchor':'end','font-size':11,fill:'#222',text:fmtN(v)}));}
 sv.append(s(doc,'line',{x1:L,y1:B,x2:R,y2:B,stroke:'#333'}),s(doc,'line',{x1:L,y1:T,x2:L,y2:B,stroke:'#333'}));
 const n=Math.max(1,cats.length),band=(horizontal?plotH:plotW)/n,k=Math.max(1,series.length),bw=Math.max(4,band*.72/k);
 cats.forEach((c,ci)=>{const centre=(horizontal?T:L)+band*ci+band/2;
  if(o.gridCat)sv.append(horizontal?s(doc,'line',{x1:L,y1:T+band*ci,x2:R,y2:T+band*ci,stroke:'#bbb'}):s(doc,'line',{x1:L+band*ci,y1:T,x2:L+band*ci,y2:B,stroke:'#bbb'}));
  if(horizontal)sv.append(s(doc,'text',{x:L-6,y:centre+4,'text-anchor':'end','font-size':11,fill:'#222',text:c.label}));
  else sv.append(s(doc,'text',{x:centre,y:B+14,'text-anchor':o.rotateNames?'end':'middle','font-size':11,fill:'#222',transform:o.rotateNames?`rotate(-40 ${centre} ${B+14})`:null,text:c.label}));});
 if(o.catTitle)sv.append(horizontal?s(doc,'text',{x:14,y:(T+B)/2,'font-size':12,fill:'#222',transform:`rotate(-90 14 ${(T+B)/2})`,'text-anchor':'middle',text:o.catTitle}):s(doc,'text',{x:(L+R)/2,y:B+(o.rotateNames?66:34),'text-anchor':'middle','font-size':12,fill:'#222',text:o.catTitle}));
 if(o.valTitle)sv.append(horizontal?s(doc,'text',{x:(L+R)/2,y:B+30,'text-anchor':'middle','font-size':12,fill:'#222',text:o.valTitle}):s(doc,'text',{x:14,y:(T+B)/2,'font-size':12,fill:'#222',transform:`rotate(-90 14 ${(T+B)/2})`,'text-anchor':'middle',text:o.valTitle}));
 if(o.type==='lines'){series.forEach((sr,si)=>{const pts=sr.values.map((v,ci)=>v.value===null?null:[L+band*ci+band/2,vpos(v.value),v,ci]).filter(Boolean);
   sv.append(s(doc,'polyline',{points:pts.map(p=>p[0]+','+p[1]).join(' '),fill:'none',stroke:SERIES_COLORS[si%6],'stroke-width':2.5}));
   for(const [x,y,v,ci] of pts){sv.append(s(doc,'circle',{class:'bar',cx:x,cy:y,r:4.5,fill:SERIES_COLORS[si%6],onclick:()=>onPick(v.contacts,sr.label+' · '+cats[ci].label)}));const t=label(v.value,sr.label);if(t)valueTag(doc,sv,x,y-10,t);}});}
 else series.forEach((sr,si)=>sr.values.forEach((v,ci)=>{if(v.value===null)return;const centre=(horizontal?T:L)+band*ci+band/2,off=(si-(k-1)/2)*bw;
  const a=vpos(Math.max(0,nice.min)),b=vpos(v.value);const col=SERIES_COLORS[si%6];
  const g=s(doc,'g',{class:'bar',onclick:()=>onPick(v.contacts,sr.label+' · '+cats[ci].label)},s(doc,'title',{text:`${sr.label} · ${cats[ci].label}: ${fmtN(v.value)}`}));
  if(horizontal){const y=centre+off-bw/2,x=Math.min(a,b),w=Math.abs(b-a);g.append(s(doc,'rect',{x,y,width:w,height:bw*.9,fill:col}));const t=label(v.value,sr.label);if(t)valueTag(doc,g,x+w+16,y+bw*.6,t);}
  else{const x=centre+off-bw/2,y=Math.min(a,b),hh=Math.abs(b-a),w=bw*.9;
   if(o.style==='pyr')g.append(s(doc,'path',{d:`M${x} ${y+hh} L${x+w/2} ${y} L${x+w} ${y+hh} Z`,fill:col}));
   else if(o.style==='cyl')g.append(s(doc,'rect',{x,y,width:w,height:hh,fill:col}),s(doc,'ellipse',{cx:x+w/2,cy:y,rx:w/2,ry:Math.min(5,w/4),fill:shade(col,1.25)}),s(doc,'ellipse',{cx:x+w/2,cy:y+hh,rx:w/2,ry:Math.min(5,w/4),fill:col}));
   else{g.append(s(doc,'rect',{x,y,width:w,height:hh,fill:col,stroke:shade(col,.7)}));
    if(o.view3d){const d=Math.min(8,w*.35);g.append(s(doc,'path',{d:`M${x} ${y} l${d} ${-d} h${w} l${-d} ${d} Z`,fill:shade(col,1.25)}),s(doc,'path',{d:`M${x+w} ${y} l${d} ${-d} v${hh} l${-d} ${d} Z`,fill:shade(col,.7)}));}}
   const t=label(v.value,sr.label);if(t)valueTag(doc,g,x+w/2,y-(o.view3d?14:8),t);}
  sv.append(g);}));
 if(o.legend&&series.length)legend(doc,sv,series.map(x=>x.label),o,{L,T,R,B,W,H,legendH});
 return sv;
}
function valueTag(doc,parent,x,y,t){const w=Math.max(18,String(t).length*7+6);parent.append(s(doc,'rect',{x:x-w/2,y:y-11,width:w,height:15,fill:'#fffbe0',stroke:'#333','stroke-width':.6}),s(doc,'text',{x,y:y+1,'text-anchor':'middle','font-size':11,fill:'#111',text:t}));}
function legend(doc,sv,labels,o,{L,T,R,B,W,H,legendH}){
 const g=s(doc,'g',{});const vertical=['left','right'].includes(o.legendPos);
 const widths=labels.map(l=>24+Math.min(180,String(l).length*6.6));const total=widths.reduce((a,b)=>a+b,0)+12;
 let x=vertical?(o.legendPos==='left'?8:R+12):Math.max(8,(W-total)/2),y=vertical?T+8:o.legendPos==='top'?T-legendH+2:H-legendH-2;
 g.append(s(doc,'rect',{x:x-4,y:y-2,width:vertical?140:total,height:vertical?labels.length*18+8:20,fill:'#fff',stroke:'#333','stroke-width':.8}));
 labels.forEach((l,i)=>{g.append(s(doc,'rect',{x,y:y+3,width:18,height:10,fill:SERIES_COLORS[i%6],stroke:'#333','stroke-width':.5}),s(doc,'text',{x:x+22,y:y+12,'font-size':11,fill:'#111',text:String(l).slice(0,28)}));if(vertical)y+=18;else x+=widths[i];});
 sv.append(g);
}
function niceScale(min,max){const span=Math.max(1,max-min);const raw=span/6;const mag=10**Math.floor(Math.log10(raw));const step=[1,2,5,10].map(m=>m*mag).find(st=>st>=raw)||mag*10;return {min:Math.floor(min/step)*step,max:Math.ceil(max/step)*step,step};}
function fmtN(v){if(v===null||v===undefined||!Number.isFinite(v))return '';return Number.isInteger(v)?String(v):String(Math.round(v*10)/10).replace('.',',');}
function shade(hex,f){const n=parseInt(hex.slice(1),16);const c=[n>>16,(n>>8)&255,n&255].map(x=>Math.max(0,Math.min(255,Math.round(x*f))));return '#'+c.map(x=>x.toString(16).padStart(2,'0')).join('');}
