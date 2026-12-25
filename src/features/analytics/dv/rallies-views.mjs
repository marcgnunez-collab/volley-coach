// V21.44.0 · DV4 §9.6 (pp. 138–148): search windows, clip window, montage and timeline windows.
import {STAT_SKILLS,CLIP_BEFORE,CLIP_LENGTHS,defaultClip,buildTimeline,timelineEdit,timelineMove,timelineClone,toggleAnalysis,montageAction,newAnalysis,MAX_MONTAGE_ANALYSES} from './rallies-engine.mjs';

const h=(doc,tag,attrs={},...kids)=>{const n=doc.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v===undefined||v===null||v===false)continue;if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v);}for(const k of kids)if(k!==null&&k!==undefined&&k!==false)n.append(k);return n;};
export const RALLIES_CSS=`
.vc21404-s select{width:auto!important;min-width:70px}.vc21404-s .bar button,.vc21404-t .ctl button{background:#3a3a3a!important;color:#fff!important;white-space:nowrap;opacity:1!important}
.vc21404-m .tools button{background:#6a6a6a!important;color:#fff!important;opacity:1!important;font-size:12px}.vc21404-m .tools button.tl{background:#169a3a!important}
.vc21404-m .top button{background:#c0283a!important;color:#fff!important;opacity:1!important}.vc21404-m .top button.new{background:#8e1fa8!important}.vc21404-t .ctl .exp{background:#169a3a!important}
.vc21404-t .q button{background:#f08a2a!important;color:#111!important}.vc21404-t .q button.off{background:#999!important}
.vc21404-s{display:flex;flex-direction:column;background:#5d5d5d;color:#fff;min-height:320px}
.vc21404-s .codes{background:#fff;color:#111;margin:4px 8px;max-height:360px;min-height:200px;overflow:auto;font:12px ui-monospace,Consolas,monospace;outline:none}
.vc21404-s .codes div{display:grid;grid-template-columns:14px 150px 46px 64px 36px 36px 1fr;gap:4px;padding:1px 4px;cursor:pointer}
.vc21404-s .codes div:hover{background:#eef}.vc21404-s .codes div.sel{background:#9aa6dd}.vc21404-s .codes div i{font-style:normal;color:#2a8a2a}.vc21404-s .codes div em{font-style:normal;color:#e0a000}
.vc21404-s .codes .ok{color:#139a2c}.vc21404-s .codes .ko{color:#e21c1c}
.vc21404-s .bar{display:flex;gap:8px;align-items:center;padding:6px 8px;font:12px system-ui}.vc21404-s .bar button{padding:4px 10px!important;line-height:1.3}.vc21404-s .bar button{background:#3a3a3a;color:#fff;border:1px solid #777;border-radius:3px;padding:3px 8px;cursor:pointer}
.vc21404-s .bar .n{margin-left:auto;color:#ddd}.vc21404-s .flt{display:flex;gap:6px;padding:2px 8px;background:#4a4a4a;font:11px system-ui;align-items:center}
.vc21404-s .flt b{background:#c78f2a;color:#111;padding:0 6px}.vc21404-s .flt select{font-size:11px;padding:0 2px;min-height:0}
.vc21404-code{display:flex;gap:1px;align-items:end;padding:4px 8px 6px;background:#4a4a4a}.vc21404-code label{display:flex;flex-direction:column;font:10px system-ui;color:#ffd}
.vc21404-code input{width:28px;padding:1px 2px;font:12px ui-monospace,Consolas,monospace;text-align:center;min-height:0}.vc21404-code input.w{width:44px}
.vc21404-st td,.vc21404-st th{text-align:center}.vc21404-st td{cursor:pointer}.vc21404-st th.grp{border-left:2px solid #fff}.vc21404-st td.sep{border-left:2px solid #9a9a9a}
.vc21404-m{display:grid;grid-template-columns:240px 1fr 190px;gap:8px;padding:8px;background:#e6e6e6;color:#111;min-height:380px}
.vc21404-m .tree{background:#fff;border:1px solid #aaa;overflow:auto;max-height:420px;font:12px system-ui}.vc21404-m .tree div{padding:2px 6px;cursor:pointer}.vc21404-m .tree div.sel{background:#3d63c9;color:#fff}.vc21404-m .tree b{display:block;padding:2px 4px;background:#f1e7c0}
.vc21404-m .top{display:flex;gap:3px;margin-bottom:6px}.vc21404-m .top button{background:#c0283a;color:#fff;border:0;border-radius:2px;padding:4px 7px;cursor:pointer}.vc21404-m .top button.new{background:#8e1fa8;padding:4px 18px}
.vc21404-m table{width:100%;background:#fff;border:1px solid #aaa;border-collapse:collapse;font:12px system-ui}.vc21404-m td,.vc21404-m th{padding:3px 6px;border-bottom:1px solid #ddd;text-align:left}.vc21404-m tr.sel td{background:#3d8ee0;color:#fff}
.vc21404-m .tools{display:flex;flex-direction:column;gap:3px}.vc21404-m .tools button{background:#6a6a6a;color:#fff;border:0;text-align:left;padding:5px 8px;cursor:pointer;border-radius:2px}
.vc21404-m .tools button.tl{background:#169a3a;text-align:center;padding:16px 8px;font-weight:700;margin-top:8px}
.vc21404-t{background:#5d5d5d;color:#fff;padding:6px;display:flex;flex-direction:column;gap:4px}
.vc21404-t .q{display:flex;gap:4px;flex-wrap:wrap}.vc21404-t .q button{background:#f08a2a;border:0;color:#111;padding:2px 8px;border-radius:2px;cursor:pointer}.vc21404-t .q button.off{background:#999;text-decoration:line-through}
.vc21404-t .list{background:#fff;color:#111;max-height:420px;overflow:auto;font:12px ui-monospace,Consolas,monospace}
.vc21404-t .list .ah{background:#f08a2a;color:#111;font:700 12px system-ui;padding:2px 6px}
.vc21404-t .list .it{display:grid;grid-template-columns:18px 150px 40px 60px 22px 22px 22px 1fr;gap:4px;align-items:center;padding:1px 4px;cursor:pointer}
.vc21404-t .list .it.sel{background:#7f8fe0;color:#fff}.vc21404-t .list .it.off{color:#aaa;text-decoration:line-through}
.vc21404-t .list .it button{border:0;background:none;cursor:pointer;font:700 12px system-ui;color:#bbb;padding:0}.vc21404-t .list .it button.on{color:#e21c1c}
.vc21404-t .ctl{display:flex;gap:6px;align-items:center;font:12px system-ui;flex-wrap:wrap}.vc21404-t .ctl button{background:#3a3a3a;color:#fff;border:1px solid #777;border-radius:3px;padding:3px 7px;cursor:pointer}
.vc21404-t .ctl .exp{background:#169a3a;border-color:#169a3a;font-weight:700;margin-left:auto}
`;
const sel=(doc,label,opts,value,onchange)=>{const s=h(doc,'select',{'aria-label':label},...opts.map(([k,l])=>h(doc,'option',{value:k,selected:String(k)===String(value)?true:null},l)));s.addEventListener('change',()=>onchange(s.value));return s;};
const clipText=c=>{const cl={...defaultClip(),...c};const l=CLIP_LENGTHS.find(x=>x[0]===String(cl.length))?.[1]||'';return `${cl.before>0?'+':''}${cl.before} s · ${l}`;};
/** Search window body (pp. 139–141): code list, clip, video, montage, Set / Rotation filters and the code row. */
export function searchView(doc,rows,s,on){
 const wrap=h(doc,'div',{class:'vc21404-s','data-vc21404':'search'});const idx=Math.min(Math.max(0,s.index||0),Math.max(0,rows.length-1));
 const list=h(doc,'div',{class:'codes',tabindex:'0',role:'listbox','aria-label':'Códigos'});
 rows.forEach((r,i)=>{const g=r.contact.evaluation;list.append(h(doc,'div',{class:i===idx?'sel':null,role:'option','data-vc21404-row':String(i),onclick:()=>on.select(i),ondblclick:()=>(on.edit||on.play)(on.edit?r:[r])},
  h(doc,'span',{text:i===idx?'▶':''}),h(doc,'span',{class:g==='#'?'ok':g==='='||g==='/'?'ko':null,text:r.code}),h(doc,'span',{text:'Set '+r.set}),h(doc,'span',{text:r.score}),h(doc,'i',{text:'P'+(r.rotation??'?')}),h(doc,'em',{text:'a'+(r.opponentRotation??'?')}),h(doc,'span',{text:String(r.contact.match?.opponent||'')})));});
 if(!rows.length)list.append(h(doc,'p',{style:'padding:8px;color:#666;margin:0',text:s.error||'Ningún código cumple la búsqueda.'}));
 list.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();on.select(idx+1);}else if(e.key==='ArrowUp'){e.preventDefault();on.select(idx-1);}else if(e.key==='Enter'&&rows[idx]){e.preventDefault();if(on.edit)on.edit(rows[idx]);else on.play([rows[idx]]);}});
 const bar=h(doc,'div',{class:'bar'},h(doc,'button',{type:'button',title:'Duración de los clips','data-vc21404-clip':'1',onclick:on.clip},'⏱ '+clipText(s.clip)),
  h(doc,'button',{type:'button','data-vc21404-play':'1',onclick:()=>on.play(rows.slice(idx))},'▶ Ver en vídeo'),on.edit?h(doc,'button',{type:'button','data-vc21460-edit':'1',title:'Doble clic o Intro sobre un código','onclick':()=>rows[idx]&&on.edit(rows[idx])},'✎ Modificar código'):null,h(doc,'button',{type:'button','data-vc21404-tomontage':'1',onclick:on.toMontage},'🎞 Añadir al montaje'),
  h(doc,'span',{class:'n',text:rows.length?`${idx+1} / ${rows.length}`:'0 / 0'}));
 const f=s.filters||{};const num=(label,key,n,prefix)=>sel(doc,label,[['','Todos'],...Array.from({length:n},(_,i)=>[String(i+1),prefix+(i+1)])],f[key]||'',v=>on.filter(key,v));
 const flt=h(doc,'div',{class:'flt'},h(doc,'b',{text:'Set'}),num('Set','set',5,'Set '),h(doc,'b',{text:'Rotación'}),num('Rotación','rotation',6,'P'),h(doc,'b',{text:'a Rotación'}),num('Rotación rival','opponentRotation',6,'P'));
 wrap.append(list,bar,flt);
 if(s.mode==='free'){
  const p=s.parts||{};const fields=[['t','T',1],['n','N',2],['sk','Fu',1],['ty','Ti',1],['ev','±',1],['cmb','Cmb',2],['zs','ZI',1],['ze','ZF',1]];
  const inputs=fields.map(([k,l,len])=>{const i=h(doc,'input',{type:'text',maxlength:String(len),value:p[k]||'','aria-label':l,class:len>1?'w':null,'data-vc21404-part':k});return [k,h(doc,'label',{},l,i),i];});
  const apply=()=>on.code(Object.fromEntries(inputs.map(([k,,i])=>[k,i.value.trim()])));
  for(const [,,i] of inputs)i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply();}});
  wrap.append(h(doc,'div',{class:'vc21404-code'},...inputs.map(x=>x[1]),h(doc,'button',{type:'button','data-vc21404-apply':'1',onclick:apply,style:'margin-left:6px'},'Aplicar'),h(doc,'button',{type:'button',onclick:()=>{for(const [,,i] of inputs)i.value='';apply();}},'⌫')));
 }
 setTimeout(()=>list.querySelector('.sel')?.scrollIntoView?.({block:'nearest'}),0);
 return wrap;
}
export function partsCode(p){const n=String(p.n||'').replace(/\D/g,'');return (p.t==='a'?'a':p.t==='*'?'*':(p.n||p.sk?'*':''))+(n?n.padStart(2,'0'):'')+String(p.sk||'').toUpperCase()+String(p.ty||'').toUpperCase()+(p.ev||'')+String(p.cmb||'').toUpperCase()+(p.zs||'')+(p.ze||'');}
/** Statistics search (p. 140): every skill and grade of each player, click to list its codes. */
export function statisticsView(doc,data,on){
 const t=h(doc,'table',{class:'vc21400-t vc21404-st','data-vc21404':'statistics'});const grades=['=','/','-','!','+','#'];
 t.append(h(doc,'thead',{},h(doc,'tr',{},h(doc,'th',{class:'k',rowspan:'2',text:''}),...STAT_SKILLS.map(([,l])=>h(doc,'th',{class:'grp',colspan:'7',text:l}))),
  h(doc,'tr',{},...STAT_SKILLS.flatMap(()=>['Tot',...grades].map((x,i)=>h(doc,'th',{class:i===0?'sep':null,text:x}))))));
 const tb=h(doc,'tbody');
 for(const r of data.rows){const tr=h(doc,'tr',{class:r.key==='team'?'g':null},h(doc,'td',{class:'k',text:r.label,onclick:()=>on.pick(r.contacts,r.label)}));
  for(const [s] of STAT_SKILLS){const v=r.skills[s];tr.append(h(doc,'td',{class:'sep',text:v.tot?String(v.tot):'.',onclick:()=>v.tot&&on.pick(v.contacts,r.label+' · '+s)}));
   for(const g of grades){const l=v.grades[g];tr.append(h(doc,'td',{text:l.length?String(l.length):'.',onclick:()=>l.length&&on.pick(l,r.label+' · '+s+g)}));}}
  tb.append(tr);}
 t.append(tb);return t;
}
/** Rotations search (p. 141): side out and break point by setter position. */
export function rotationsView(doc,data,on){
 const t=h(doc,'table',{class:'vc21400-t vc21404-st','data-vc21404':'rotations'});
 t.append(h(doc,'thead',{},h(doc,'tr',{},h(doc,'th',{class:'k',rowspan:'2',text:''}),h(doc,'th',{class:'grp',colspan:'3',text:'Side Out'}),h(doc,'th',{class:'grp',colspan:'3',text:'Break Point'})),
  h(doc,'tr',{},...['Tot','Ganados','Perdidos','Tot','Ganados','Perdidos'].map((x,i)=>h(doc,'th',{class:i%3===0?'sep':null,text:x})))));
 const tb=h(doc,'tbody');
 for(const r of data.rows){const tr=h(doc,'tr',{},h(doc,'td',{class:'k',text:r.label}));
  for(const [ph,label] of [['so','Side out'],['bp','Break point']])for(const [k,l] of [['tot',''],['won',' ganados'],['lost',' perdidos']]){const v=r[ph][k];tr.append(h(doc,'td',{class:k==='tot'?'sep':null,style:k==='won'?'color:#139a2c':k==='lost'?'color:#c02020':null,text:String(v.n),onclick:()=>v.n&&on.rows(v.rows,`${r.label} · ${label}${l}`)}));}
  tb.append(tr);}
 t.append(tb);return t;
}
/** Clip window (p. 140): seconds before and length. */
export function clipDialog(x,clip,done){
 const {doc,el}=x;const c={...defaultClip(),...clip};const d=x.dialog('Clip','vc21404-clip');
 const radios=(name,opts,cur)=>el(doc,'div',{class:'opts v'},...opts.map(([v,l])=>el(doc,'label',{},el(doc,'input',{type:'radio',name:'vc21404-'+name,value:String(v),checked:String(v)===String(cur)?true:null}),' '+l)));
 d.append(el(doc,'div',{style:'display:flex;gap:30px;padding:12px 20px;background:#b8403f;color:#fff'},el(doc,'div',{},el(doc,'b',{text:'Segundos antes'}),radios('before',CLIP_BEFORE.map(v=>[v,v===0?'Normal':(v>0?'+':'')+v]),c.before)),el(doc,'div',{},el(doc,'b',{text:'Duración'}),radios('length',CLIP_LENGTHS,c.length))),
  el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21404-clip-ok':'1',onclick:()=>{done({before:Number(d.querySelector('input[name="vc21404-before"]:checked')?.value||0),length:d.querySelector('input[name="vc21404-length"]:checked')?.value||'play'});d.close();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
/** Montage window (pp. 142–145) and its Timeline (pp. 145–146). */
export function montageWindow(x){
 const {doc,el,store}=x;let current=null,selected=-1,mode='list',tsel=0,asked={};
 const node=el(doc,'article',{class:'vc21400-win','data-vc21400-result':'montage'});
 const persist=()=>{if(current)store.save(current);};
 const pick=id=>{current=id?store.get(id):null;selected=-1;mode='list';paint();};
 function paint(){node.replaceChildren(el(doc,'header',{},el(doc,'span',{text:mode==='timeline'?'Timeline - '+(current?.name||''):'Montaje'}),el(doc,'button',{type:'button','aria-label':'Minimizar',onclick:()=>node.classList.toggle('min')},'−'),el(doc,'button',{type:'button',class:'x','aria-label':'Cerrar',onclick:x.close},'×')));
  node.append(mode==='timeline'&&current?timeline():manager());}
 function manager(){
  const v=store.read();const tree=el(doc,'div',{class:'tree','data-vc21404':'montages'});
  const add=m=>tree.append(el(doc,'div',{class:current?.id===m.id?'sel':null,draggable:'true','data-vc21404-montage':m.id,onclick:()=>pick(m.id),ondragstart:e=>e.dataTransfer?.setData('text/plain',m.id)},'🎞 '+m.name));
  for(const m of v.montages.filter(m=>!m.folder))add(m);
  for(const f of v.folders){const b=el(doc,'b',{text:'📁 '+f,ondragover:e=>e.preventDefault(),ondrop:e=>{e.preventDefault();const id=e.dataTransfer?.getData('text/plain');if(id){store.move(id,f);paint();}}});tree.append(b);for(const m of v.montages.filter(m=>m.folder===f))add(m);}
  if(!v.montages.length)tree.append(el(doc,'p',{style:'padding:8px;color:#666',text:'Aún no hay montajes. Pulsa «Nuevo».'}));
  const ask=(t,v0='')=>x.win.prompt?.(t,v0);
  const top=el(doc,'div',{class:'top'},el(doc,'button',{type:'button',class:'new','data-vc21404-mnew':'1',onclick:()=>{const n=ask('Nombre del montaje');if(n){const r=store.create(n);if(r.item)pick(r.item.id);}}},'Nuevo'),
   el(doc,'button',{type:'button',title:'Renombrar montaje',onclick:()=>{if(!current)return;const n=ask('Nombre',current.name);if(n){store.rename(current.id,n);pick(current.id);}}},'✎'),
   el(doc,'button',{type:'button',title:'Duplicar montaje',onclick:()=>{if(!current)return;const r=store.duplicate(current.id);if(r?.item)pick(r.item.id);}},'⧉'),
   el(doc,'button',{type:'button',title:'Borrar montaje',onclick:()=>{if(current&&x.win.confirm?.('¿Borrar «'+current.name+'»?')){store.remove(current.id);pick(null);}}},'🗑'),
   el(doc,'button',{type:'button',title:'Nueva carpeta',onclick:()=>{const n=ask('Nombre de la carpeta');if(n){store.addFolder(n);paint();}}},'📁+'),
   el(doc,'button',{type:'button',title:'Compartir montaje (archivo)',onclick:()=>current&&x.share(current)},'⇪'));
  const t=el(doc,'table',{},el(doc,'tr',{},...['Análisis','Tipo','Jugador','Clip'].map(s=>el(doc,'th',{text:s}))));
  (current?.analyses||[]).forEach((a,i)=>t.append(el(doc,'tr',{class:i===selected?'sel':null,'data-vc21404-analysis':String(i),onclick:()=>{selected=i;paint();}},el(doc,'td',{text:a.name}),el(doc,'td',{text:{free:'Búsqueda libre',advanced:'Búsqueda avanzada',saved:'Análisis guardado',video:'Vídeo',image:'Imagen'}[a.kind]}),el(doc,'td',{text:a.ask?'? Preguntar al procesar':''}),el(doc,'td',{text:a.kind==='video'||a.kind==='image'?'':clipText(a.clip)}))));
  if(current&&!current.analyses.length)t.append(el(doc,'tr',{},el(doc,'td',{colspan:'4',style:'color:#666',text:'Añade análisis con los botones de la derecha.'})));
  const need=fn=>()=>{if(!current){x.win.alert?.('Elige o crea antes un montaje.');return;}fn();};
  const full=()=>current.analyses.length>=MAX_MONTAGE_ANALYSES;
  const push=a=>{if(full())return;current.analyses.push(a);persist();selected=current.analyses.length-1;paint();};
  const act=a=>need(()=>{if(selected<0)return;montageAction(current,a,selected);if(a==='delete')selected=-1;else if(a==='up')selected=Math.max(0,selected-1);else if(a==='down')selected=Math.min(current.analyses.length-1,selected+1);persist();paint();});
  const tools=el(doc,'div',{class:'tools'},el(doc,'b',{text:current?String(current.analyses.length)+' análisis':''}),
   el(doc,'button',{type:'button','data-vc21404-madd':'free',onclick:need(()=>{const c=x.win.prompt?.('Código de la búsqueda libre (p. ej. *05 o a14A#)','*');if(c!==null&&c!==undefined)push(newAnalysis('free',{name:c||'Todos los códigos',code:c}));})},'+ Añadir: búsqueda libre'),
   el(doc,'button',{type:'button','data-vc21404-madd':'advanced',onclick:need(()=>x.advanced(params=>push(newAnalysis('advanced',{name:params.name||'Búsqueda avanzada',params,ask:!!params.ask}))))},'+ Añadir: búsqueda avanzada'),
   el(doc,'button',{type:'button','data-vc21404-madd':'saved',onclick:need(()=>x.pickSaved(it=>push(newAnalysis('saved',{name:it.name,savedId:it.id}))))},'📂 Añadir análisis guardado'),
   el(doc,'button',{type:'button',onclick:need(()=>{const u=x.win.prompt?.('Dirección (https://…) o nombre del vídeo');if(u)push(newAnalysis('video',{name:'Vídeo: '+u.slice(0,40),src:u}));})},'🎬 Vídeo'),
   el(doc,'button',{type:'button',onclick:need(()=>{const t=x.win.prompt?.('Texto o título de la imagen');if(t)push(newAnalysis('image',{name:'Imagen: '+t.slice(0,40),caption:t}));})},'🖼 Imagen'),
   el(doc,'button',{type:'button',onclick:need(()=>{if(selected<0)return;const n=x.win.prompt?.('Nombre',current.analyses[selected].name);if(n){current.analyses[selected].name=n.slice(0,80);persist();paint();}})},'✎ Renombrar'),
   el(doc,'button',{type:'button',onclick:act('clone')},'⧉ Clonar'),el(doc,'button',{type:'button',onclick:act('delete')},'🗑 Borrar'),
   el(doc,'button',{type:'button',onclick:need(()=>{const a=current.analyses[selected];if(!a)return;if(a.kind==='free'){const c=x.win.prompt?.('Código',a.code);if(c!==null&&c!==undefined){a.code=c;persist();paint();}}else if(a.kind==='advanced')x.advanced(p=>{a.params=p;a.ask=!!p.ask;persist();paint();},a.params);})},'✎ Modificar'),
   el(doc,'button',{type:'button','data-vc21404-mtime':'1',onclick:need(()=>{const a=current.analyses[selected];if(a)clipDialog(x,a.clip,c=>{a.clip=c;persist();paint();});})},'⏱ Tiempo'),
   el(doc,'div',{style:'display:flex;gap:3px'},el(doc,'button',{type:'button',title:'Subir',onclick:act('up')},'▲'),el(doc,'button',{type:'button',title:'Bajar',onclick:act('down')},'▼')),
   el(doc,'button',{type:'button',class:'tl','data-vc21404-timeline':'1',onclick:need(()=>{const q=current.analyses.filter(a=>a.ask&&asked[a.id]===undefined);if(q.length){x.askPlayer(q[0],n=>{asked[q[0].id]=n;mode='timeline';paint();});return;}mode='timeline';tsel=0;paint();})},'🎞 Timeline'));
  return el(doc,'div',{class:'vc21404-m'},el(doc,'div',{},top,tree,el(doc,'button',{type:'button',style:'margin-top:6px;font-size:11px',onclick:()=>x.importMontage(()=>paint())},'Importar montaje…')),el(doc,'div',{},t),tools);
 }
 function timeline(){
  const tl=buildTimeline(current,x.contacts(),{saved:x.saved(),asked});const items=tl.items;tsel=Math.min(Math.max(0,tsel),Math.max(0,items.length-1));
  const wrap=el(doc,'div',{class:'vc21404-t','data-vc21404':'timeline'});
  wrap.append(el(doc,'div',{class:'ctl'},el(doc,'button',{type:'button',onclick:()=>{mode='list';paint();}},'← Atrás'),el(doc,'span',{text:items.filter(i=>!i.hidden&&!i.media).length+' códigos'})),
   el(doc,'div',{class:'q','aria-label':'Cola de análisis'},...tl.analyses.map(a=>el(doc,'button',{type:'button',class:a.on?null:'off',title:'Quitar o poner este análisis',onclick:()=>{toggleAnalysis(current,a.id);persist();paint();}},a.name))));
  const list=el(doc,'div',{class:'list'});let last=null;
  items.forEach((it,i)=>{if(it.analysis!==last){last=it.analysis;list.append(el(doc,'div',{class:'ah',text:tl.analyses.find(a=>a.id===it.analysis)?.name||''}));}
   if(it.media){list.append(el(doc,'div',{class:'it'+(i===tsel?' sel':''),onclick:()=>{tsel=i;paint();}},el(doc,'span',{text:it.media==='video'?'🎬':'🖼'}),el(doc,'span',{text:it.label})));return;}
   const tg=(k,label,title)=>el(doc,'button',{type:'button',class:it[k]?'on':null,title,onclick:e=>{e.stopPropagation();timelineEdit(current,it.id,{[k]:!it[k]});persist();paint();}},label);
   list.append(el(doc,'div',{class:'it'+(i===tsel?' sel':'')+(it.hidden?' off':''),'data-vc21404-item':String(i),onclick:()=>{tsel=i;paint();}},
    el(doc,'input',{type:'checkbox',checked:it.hidden?null:true,'aria-label':'Mostrar este código',onclick:e=>e.stopPropagation(),onchange:e=>{timelineEdit(current,it.id,{hidden:!e.target.checked});persist();paint();}}),
    el(doc,'span',{text:it.code}),el(doc,'span',{text:'Set '+it.set}),el(doc,'span',{text:it.score}),tg('slow','S','Cámara lenta'),tg('star','★','Rally de interés'),
    el(doc,'button',{type:'button',class:it.text?'on':null,title:'Texto en el rally',onclick:e=>{e.stopPropagation();const t=x.win.prompt?.('Texto que se ve en el rally',it.text);if(t!==null&&t!==undefined){timelineEdit(current,it.id,{text:t.slice(0,180)});persist();paint();}}},'T'),
    el(doc,'small',{text:it.text||''})));});
  if(!items.length)list.append(el(doc,'p',{style:'padding:8px;color:#666',text:'Ningún código: revisa los análisis del montaje o los partidos elegidos.'}));
  const it=items[tsel];const ids=items.map(i=>i.id);
  const delta=(k,d)=>()=>{if(!it||it.media)return;timelineEdit(current,it.id,{[k]:Math.round(((it[k]||0)+d)*10)/10});persist();paint();};
  wrap.append(list,el(doc,'div',{class:'ctl'},
   el(doc,'span',{text:it&&!it.media?`Inicio ${it.startDelta>0?'+':''}${it.startDelta} s`:''}),el(doc,'button',{type:'button',title:'Empieza antes',onclick:delta('startDelta',-.5)},'⊖'),el(doc,'button',{type:'button',title:'Empieza después',onclick:delta('startDelta',.5)},'⊕'),
   el(doc,'span',{text:it&&!it.media?`Fin ${it.endDelta>0?'+':''}${it.endDelta} s`:''}),el(doc,'button',{type:'button',title:'Termina antes',onclick:delta('endDelta',-.5)},'⊖'),el(doc,'button',{type:'button',title:'Termina después',onclick:delta('endDelta',.5)},'⊕'),
   el(doc,'button',{type:'button',title:'Clonar el código',onclick:()=>{if(it&&!it.media){timelineClone(current,it);persist();paint();}}},'⧉'),
   el(doc,'button',{type:'button',title:'Mover arriba',onclick:()=>{if(it){timelineMove(current,ids,it.id,-1);tsel--;persist();paint();}}},'▲'),el(doc,'button',{type:'button',title:'Mover abajo',onclick:()=>{if(it){timelineMove(current,ids,it.id,1);tsel++;persist();paint();}}},'▼'),
   el(doc,'button',{type:'button',title:'Volver arriba',onclick:()=>{tsel=0;paint();}},'⤒'),el(doc,'button',{type:'button',title:'Anterior',onclick:()=>{tsel--;paint();}},'∧'),el(doc,'button',{type:'button',title:'Siguiente',onclick:()=>{tsel++;paint();}},'∨'),
   el(doc,'button',{type:'button','data-vc21404-tplay':'1',onclick:()=>x.play(items.filter(i=>!i.media&&!i.hidden).slice(Math.max(0,items.slice(0,tsel).filter(i=>!i.media&&!i.hidden).length)))},'▶ Ver'),
   el(doc,'button',{type:'button',class:'exp','data-vc21404-export':'1',onclick:()=>x.exportVideo(current,items)},'🎞 Exportar vídeo')));
  return wrap;
 }
 paint();
 return {node,open:id=>pick(id),current:()=>current,mode:()=>mode,refresh:paint,timelineItems:()=>current?buildTimeline(current,x.contacts(),{saved:x.saved(),asked}).items:[]};
}
