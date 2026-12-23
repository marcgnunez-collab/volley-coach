import {SKILL_NAMES,TYPE_MEANING,EVALUATIONS,SKILL_TYPES,PLAYERS,SPECIALS,SET_TARGETS,explainCode} from '../engine/dv-code-syntax.mjs';

/** DV4 §4.1 (pp. 49–59) «Sintaxis del código»: the positional chart of p. 50,
 * a code explainer, the evaluation tables of pp. 53–55 and the zone/cone
 * diagrams of p. 57. Read-only. */
const css=`
#vc21290-syntax{font:13px system-ui,sans-serif;color:#111;background:#fff;border:1px solid #111;border-radius:0;padding:0;width:min(1100px,97vw);max-height:92dvh}
#vc21290-syntax::backdrop{background:#0008}
#vc21290-syntax>header{display:flex;align-items:center;justify-content:center;background:#000;color:#fff;font-weight:700;padding:8px;position:sticky;top:0;z-index:2}
#vc21290-syntax>header button{position:absolute;right:6px;top:4px;width:26px;height:26px;border-radius:50%;background:#c00;color:#fff;border:0;font-weight:700}
#vc21290-syntax nav{display:flex;gap:2px;background:#333;padding:4px 4px 0;position:sticky;top:32px;z-index:2}
#vc21290-syntax nav button{background:#555;color:#fff;border:0;padding:6px 12px}
#vc21290-syntax nav button[aria-selected=true]{background:#fff;color:#000;font-weight:700}
#vc21290-syntax section{padding:10px}
#vc21290-syntax table{border-collapse:collapse}
#vc21290-syntax .chart{width:100%;table-layout:fixed;font-size:11.5px}
#vc21290-syntax .chart th,#vc21290-syntax .chart td{border:1px solid #000;padding:3px 4px;vertical-align:top;text-align:left}
#vc21290-syntax .chart .band th{text-align:center;font-weight:700}
#vc21290-syntax .main{background:#ffff66}#vc21290-syntax .adv{background:#ccccff}#vc21290-syntax .ext{background:#ff8080}#vc21290-syntax .cus{background:#d9d9d9}
#vc21290-syntax .chart .pos td{text-align:center;font-weight:700}
#vc21290-syntax .chart i{color:#109010;font-style:italic;display:block;margin-top:4px}
#vc21290-syntax .chart b{color:#c00000}
#vc21290-syntax .chart ul{list-style:none;margin:0;padding:0}
#vc21290-syntax .explain input{font:15px ui-monospace,monospace;padding:6px;width:min(420px,90%);border:1px solid #333}
#vc21290-syntax .explain table td,#vc21290-syntax .explain table th,#vc21290-syntax .evals td,#vc21290-syntax .evals th{border:1px solid #999;padding:3px 8px;text-align:left}
#vc21290-syntax .explain tr.bad td{background:#ffe0e0}
#vc21290-syntax .evals{display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:12px}
#vc21290-syntax .evals caption{font-weight:700;text-align:left;padding:4px 0}
#vc21290-syntax .court{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start}
#vc21290-syntax figure{margin:0;text-align:center}
`;
const SKILL_ORDER=['S','R','A','B','D','E','F'];
export function openCodeSyntax(win,{target}={}){
 const doc=win.document;
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 let d=doc.getElementById('vc21290-syntax');if(!d){d=el('dialog','',{id:'vc21290-syntax','aria-labelledby':'vc21290-title'});doc.body.append(d);}
 const head=el('header'),close=el('button','×',{type:'button','aria-label':'Cerrar'});close.addEventListener('click',()=>d.close());head.append(el('span','Sintaxis del código',{id:'vc21290-title'}),close);
 const pages=[['Sintaxis',chart()],['Analizar un código',explainer()],['Valoraciones',evaluations()],['Zonas y conos',courts()]];
 const nav=el('nav','',{role:'tablist'}),sections=pages.map(([title,node],i)=>{const b=el('button',title,{type:'button',role:'tab',id:'vc21290-tab-'+i,'aria-selected':String(i===0)});nav.append(b);const s=el('section','',{role:'tabpanel','aria-labelledby':b.id});s.hidden=i>0;s.append(node);b.addEventListener('click',()=>{sections.forEach((x,j)=>{x.hidden=j!==i;nav.children[j].setAttribute('aria-selected',String(j===i));});});return s;});
 d.replaceChildren(el('style',css),head,nav,...sections);
 if(!d.open)d.showModal();
 return d;

 // p. 50: four bands, the position numbers and one column per field.
 function chart(){
  const t=el('table','',{class:'chart',id:'vc21290-chart'});
  const band=el('tr','',{class:'band'});for(const [txt,cls,span] of [['Código principal','main',5],['Código avanzado','adv',5],['Código extendido','ext',3],['Personalizado','cus',1]]){band.append(el('th',txt,{class:cls,colspan:String(span)}));}
  const pos=el('tr','',{class:'pos'});for(const [p,cls] of [['1','main'],['2–3','main'],['4','main'],['5','main'],['6','main'],['7–8','adv'],['9','adv'],['10','adv'],['11','adv'],['12','adv'],['13','ext'],['14','ext'],['15','ext'],['16–20','cus']])pos.append(el('td',p,{class:cls}));
  const names=el('tr','',{class:'pos'});for(const n of ['Equipo','Dorsal','Fundamento','Tipo','Valoración','Combinación','Objetivo','Zona salida','Zona llegada','Subzona','Tipo de golpe','Jugadores','Especial','Libre'])names.append(el('td',n));
  const body=el('tr');
  const cell=(...parts)=>{const td=el('td');for(const p of parts)td.append(p);return td;};
  const list=(entries,label)=>{const box=el('div');if(label)box.append(el('i',label));const ul=el('ul');for(const [k,v] of entries){const li=el('li');li.append(el('b',k),doc.createTextNode(' '+v));ul.append(li);}box.append(ul);return box;};
  body.append(
   cell(list([['*','Local'],['a','Visitante']])),
   cell(list([['00…99','Dorsal']])),
   cell(list(SKILL_ORDER.map(s=>[s,SKILL_NAMES[s]]))),
   cell(list(Object.entries(TYPE_MEANING.A).map(([k])=>[k,{H:'Alta',M:'Media',Q:'Rápida',T:'Tensa',U:'Súper',N:'Veloz',O:'Otra'}[k]]))),
   cell(list([['#','Perfecto / punto'],['+','Positivo'],['!','Neutro'],['-','Pobre'],['/','Muy pobre'],['=','Error']])),
   cell(list([['X5, V5…','de la lista']],'Ataque'),list([['K1, K2…','llamadas']],'Colocación')),
   cell(list(Object.entries(SET_TARGETS),'Colocación')),
   cell(list([['1…9','']],'Ataque'),list([['1 6 5 7 9','']],'Saque')),
   cell(list([['1…9','']],'Ataque · saque'),list([['1…9','']],'Recepción · colocación · defensa · bloqueo · free ball'),list([['1…8','']],'Cono (ataque)')),
   cell(list([['A B C D','']],'Ataque · saque · recepción · defensa · bloqueo · free ball')),
   cell(...['A','B','R','E','D'].map(s=>list(Object.entries(SKILL_TYPES[s]),SKILL_NAMES[s]))),
   cell(...['A','B','R'].map(s=>list(Object.entries(PLAYERS[s]),SKILL_NAMES[s]))),
   cell(...['A','B','R','S','E','D','F'].map(s=>{const box=el('div');box.append(el('i',SKILL_NAMES[s]));for(const [kind,label] of [['point','Punto'],['continue','Continúa'],['error','Error']])if(SPECIALS[s][kind])box.append(list(Object.entries(SPECIALS[s][kind]),'· '+label));return box;})),
   cell(el('span','Hasta 5 caracteres libres (por ejemplo WH, mano equivocada) para buscar en estadísticas y vídeo.'))
  );
  t.append(band,pos,names,body);
  const wrap=el('div');wrap.append(t,el('p','Nivel básico: equipo, dorsal, fundamento y valoración (+ tipo). Avanzado: + combinación, zonas y subzona. Extendido: + tipo de golpe, jugadores y código especial. Los códigos se guardan normalizados en estas posiciones; al escribir puedes abreviar.'));
  return wrap;
 }
 function explainer(){
  const box=el('div','',{class:'explain'}),input=el('input','',{id:'vc21290-code',autocomplete:'off',spellcheck:'false',placeholder:'a7AT# · 5SQ= · *12AH#X5~~4~~H2S','aria-label':'Código a analizar'});
  const out=el('div','',{'aria-live':'polite',id:'vc21290-result'});
  const src=target?doc.getElementById(target):null;if(src?.value)input.value=src.value;
  function render(){const r=explainCode(input.value);out.replaceChildren();if(r.error){out.append(el('p',r.error));return;}
   const t=el('table'),h=el('tr');h.append(el('th','Posición'),el('th','Campo'),el('th','Valor'),el('th','Significado'));t.append(h);
   for(const row of r.rows){const tr=el('tr','',row.ok?{}:{class:'bad'});tr.append(el('td',row.pos),el('td',row.field),el('td',row.value),el('td',row.meaning));t.append(tr);}
   out.append(t,el('p',r.warnings.length?`${r.warnings.length} ${r.warnings.length===1?'valor no encaja':'valores no encajan'} con las tablas del código.`:'Todos los valores encajan con las tablas del código.'));}
  input.addEventListener('input',render);render();
  box.append(el('p','Escribe un código (o se toma el de la casilla de scouting) para ver qué significa cada posición. Usa ~ para dejar una posición vacía.'),input,out);
  return box;
 }
 function evaluations(){const grid=el('div','',{class:'evals'});for(const s of SKILL_ORDER){const t=el('table');t.append(el('caption',SKILL_NAMES[s]));for(const g of ['=','/','-','!','+','#']){const tr=el('tr');tr.append(el('th',g),el('td',EVALUATIONS[s][g]));t.append(tr);}grid.append(t);}return grid;}
 // p. 57: nine zones with subzones, and the three cone fans.
 function courts(){
  const NS='http://www.w3.org/2000/svg',svg=(w,h)=>{const s=doc.createElementNS(NS,'svg');s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.setAttribute('width',String(w));s.setAttribute('height',String(h));return s;};
  const add=(p,tag,attrs,text)=>{const n=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;p.append(n);return n;};
  const wrap=el('div','',{class:'court'});
  const zones=svg(240,250);add(zones,'rect',{x:10,y:4,width:220,height:8,fill:'#555'});
  [['4','3','2'],['7','8','9'],['5','6','1']].forEach((row,r)=>row.forEach((z,c)=>{add(zones,'rect',{x:20+c*70,y:14+r*76,width:70,height:76,fill:'#ffc000',stroke:'#000'});if(z!=='1')add(zones,'text',{x:55+c*70,y:62+r*76,'text-anchor':'middle','font-size':34,'font-weight':700},z);}));
  for(const [l,x,y] of [['C',160,166],['B',195,166],['D',160,204],['A',195,204]]){add(zones,'rect',{x,y,width:35,height:38,fill:'#ffc000',stroke:'#000'});add(zones,'text',{x:x+17,y:y+26,'text-anchor':'middle','font-size':18,'font-weight':700},l);}
  const fz=el('figure');fz.append(zones,el('figcaption','Zonas 1–9 y subzonas A–D'));wrap.append(fz);
  const fan=(title,origin,ends,labels)=>{const s=svg(200,170);add(s,'rect',{x:5,y:5,width:190,height:160,fill:'#fff',stroke:'#888'});for(const [i,[x,y]] of ends.entries()){add(s,'line',{x1:origin[0],y1:origin[1],x2:x,y2:y,stroke:'#000'});add(s,'text',{x:labels[i][0],y:labels[i][1],'font-size':13,'font-weight':700},String(i+1));}
   const f=el('figure');f.append(s,el('figcaption',title));return f;};
  wrap.append(
   fan('Desde zona 4 / 5',[12,160],[[22,8],[55,8],[90,8],[150,8],[195,60],[195,110],[195,150]],[[10,20],[34,20],[68,20],[110,20],[180,40],[180,95],[180,135]]),
   fan('Desde zona 2 / 1',[188,160],[[178,8],[145,8],[110,8],[50,8],[5,60],[5,110],[5,150]],[[182,20],[155,20],[122,20],[80,20],[12,40],[12,95],[12,135]]),
   fan('Desde el centro',[100,160],[[30,8],[70,8],[100,8],[130,8],[170,8],[5,80],[195,80],[100,80]],[[38,22],[78,22],[108,22],[138,22],[175,22],[12,70],[180,70],[104,100]])
  );
  const note=el('p','Para escribir un cono en lugar de una zona de llegada en el ataque, añade >C y el número del cono, por ejemplo 4AH#.4>C5. Si el ataque no cae en las nueve zonas, indica la zona más cercana.');
  const box=el('div');box.append(wrap,note);return box;
 }
}
