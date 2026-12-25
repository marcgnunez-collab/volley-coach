// V21.45.0 · DV4 §9.7 (pp. 148–152): Printings. Match report / FIVB P2 / Play by Play window,
// Print sequence (saved analyses printed in order) and Print composition (a sheet with analyses
// and text boxes, moved and resized on the page).
export const PRINT_CSS=`
.vc21405-seq{display:grid;grid-template-columns:230px 1fr 130px;gap:8px;padding:8px;background:#e6e6e6;color:#111;min-height:300px}
.vc21405-seq select{width:100%!important}.vc21405-seq table{width:100%;background:#fff;border:1px solid #aaa;border-collapse:collapse;font:12px system-ui}
.vc21405-seq td,.vc21405-seq th{padding:3px 6px;border-bottom:1px solid #ddd;text-align:left}.vc21405-seq tr.sel td{background:#3d8ee0;color:#fff}
.vc21405-seq .tools{display:flex;flex-direction:column;gap:4px}.vc21405-seq button{background:#6a6a6a!important;color:#fff!important;border:0;padding:5px 8px;border-radius:2px;cursor:pointer;opacity:1!important}
.vc21405-seq button.go{background:#169a3a!important;padding:14px 8px;font-weight:700}.vc21405-seq .top{display:flex;gap:3px;margin-bottom:6px}.vc21405-seq .top button{background:#c0283a!important}.vc21405-seq .top button.new{background:#8e1fa8!important;padding:5px 16px}
.vc21405-comp{background:#5d5d5d;padding:8px;overflow:auto;max-height:780px}
.vc21405-tb{display:flex;gap:4px;padding:4px 8px;background:#3a3a3a;align-items:center;flex-wrap:wrap}.vc21405-tb button{background:#555!important;color:#fff!important;border:1px solid #777;border-radius:3px;padding:3px 8px;cursor:pointer;opacity:1!important;font:600 12px system-ui}
.vc21405-tb .sep{width:1px;height:20px;background:#888;margin:0 4px}.vc21405-tb select,.vc21405-tb input{width:auto!important;min-height:0;font-size:12px}
.vc21405-page{position:relative;margin:0 auto;background:#fff;box-shadow:0 2px 10px #0006;color:#111;overflow:hidden}
.vc21405-page.grid{background-image:linear-gradient(#e4e4e4 1px,transparent 1px),linear-gradient(90deg,#e4e4e4 1px,transparent 1px);background-size:20px 20px}
.vc21405-item{position:absolute;border:1px dashed #9aa;background:#fff0;overflow:hidden}.vc21405-item.sel{border:2px solid #2459d6}
.vc21405-item .grip{position:absolute;left:0;right:0;top:0;height:14px;cursor:move;background:#2459d61a;z-index:2}
.vc21405-item .rs{position:absolute;right:0;bottom:0;width:14px;height:14px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,#2459d6 50%);z-index:2}
.vc21405-item .inner{transform-origin:0 0;pointer-events:none;width:max-content}.vc21405-item .inner .body,.vc21405-item .inner *{max-height:none!important;overflow:visible!important}.vc21405-item.text .inner{pointer-events:auto;padding:2px 4px;white-space:pre-wrap}
@media print{.vc21405-item{border:0!important}.vc21405-item .grip,.vc21405-item .rs{display:none}.vc21405-page{box-shadow:none;background-image:none!important}}
`;
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
function listStore(storage,key,valid){
 const read=()=>{try{const v=JSON.parse(storage?.getItem?.(key)||'[]');return Array.isArray(v)?v.filter(valid):[];}catch{return [];}};
 const write=l=>{try{storage?.setItem?.(key,JSON.stringify(l));return true;}catch{return false;}};
 return {list:read,get:id=>read().find(x=>x.id===id)||null,
  save(item){if(!String(item?.name||'').trim())return {error:'Escribe el nombre.'};const l=read();const it={...JSON.parse(JSON.stringify(item)),id:item.id||uid('p'),name:String(item.name).trim().slice(0,80)};const i=l.findIndex(x=>x.id===it.id);if(i>=0)l[i]=it;else l.push(it);return write(l)?{ok:true,item:it}:{error:'No se ha podido guardar.'};},
  remove(id){return write(read().filter(x=>x.id!==id));}};
}
export const createSequenceStore=(storage,team)=>listStore(storage,'vc21450.print-sequences.'+String(team||'default'),x=>x&&x.id&&typeof x.name==='string'&&Array.isArray(x.items));
export const createPrintCompositionStore=(storage,team)=>listStore(storage,'vc21450.print-compositions.'+String(team||'default'),x=>x&&x.id&&typeof x.name==='string'&&Array.isArray(x.items));
export const PAGE={portrait:[794,1123],landscape:[1123,794]};
export function moveItem(items,i,d){const j=i+d;if(i<0||j<0||j>=items.length)return items;[items[i],items[j]]=[items[j],items[i]];return items;}
/** Keeps an item inside the page (p. 152: analyses can be repositioned, expanded or reduced). */
export function clampItem(it,orientation){const [W,H]=PAGE[orientation]||PAGE.portrait;const w=Math.max(60,Math.min(W,Math.round(it.w))),h=Math.max(30,Math.min(H,Math.round(it.h)));return {...it,w,h,x:Math.max(0,Math.min(W-w,Math.round(it.x))),y:Math.max(0,Math.min(H-h,Math.round(it.y)))};}
export const REPORT_KINDS=Object.freeze([['match','Informe del partido'],['p2','FIVB P2'],['play','Play by Play']]);

/** Match report / FIVB P2 / Play by Play window (pp. 149–150): whole match or one or more sets. */
export function reportDialog(x,kind,match,done){
 const {doc,el}=x;const d=x.dialog(REPORT_KINDS.find(k=>k[0]===kind)?.[1]||'Informe','vc21405-report');
 const sets=(match?.sets||[]).filter(s=>Array.isArray(s?.rallies)&&s.rallies.length).map(s=>Number(s.number));
 const list=el(doc,'select',{multiple:true,size:String(Math.min(7,sets.length+1)),'aria-label':'Partido o sets','data-vc21405-sets':'1',style:'min-width:240px'},el(doc,'option',{value:'match',selected:true},'Partido'),...sets.map(n=>el(doc,'option',{value:String(n)},'Set '+n)));
 d.append(el(doc,'div',{class:'box',style:'margin:12px;display:flex;flex-direction:column;gap:6px'},el(doc,'b',{text:`${match?.opponent||'Rival'} · ${String(match?.date||'').slice(0,10)}`}),list,el(doc,'small',{text:'Ctrl o Mayús para elegir varios sets.'})),
  el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21405-report-ok':'1',onclick:()=>{const v=[...list.selectedOptions].map(o=>o.value);const s=v.includes('match')||!v.length?null:v.map(Number);d.close();done(s);}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
/** Print sequence window (p. 151): sequences of saved analyses printed in order. */
export function sequenceWindow(x){
 const {doc,el,store}=x;let cur=null,sel=-1;const node=el(doc,'article',{class:'vc21400-win','data-vc21400-result':'printSequence'});
 const save=()=>{if(cur)store.save(cur);};
 function paint(){
  node.replaceChildren(el(doc,'header',{},el(doc,'span',{text:'Secuencia de impresión'}),el(doc,'button',{type:'button','aria-label':'Minimizar',onclick:()=>node.classList.toggle('min')},'−'),el(doc,'button',{type:'button',class:'x','aria-label':'Cerrar',onclick:x.close},'×')));
  const all=store.list();const seqs=el(doc,'select',{size:'10','aria-label':'Secuencias','data-vc21405-seqs':'1'},...all.map(s=>el(doc,'option',{value:s.id,selected:cur?.id===s.id?true:null},s.name)));
  seqs.addEventListener('change',()=>{cur=store.get(seqs.value);sel=-1;paint();});
  const top=el(doc,'div',{class:'top'},el(doc,'button',{type:'button',class:'new','data-vc21405-seq-new':'1',onclick:()=>{const n=x.win.prompt?.('Nombre de la secuencia');if(n){const r=store.save({name:n,items:[]});if(r.item){cur=r.item;paint();}}}},'Nuevo'),
   el(doc,'button',{type:'button',title:'Renombrar',onclick:()=>{if(!cur)return;const n=x.win.prompt?.('Nombre',cur.name);if(n){cur.name=n;save();paint();}}},'✎'),
   el(doc,'button',{type:'button',title:'Borrar',onclick:()=>{if(cur&&x.win.confirm?.('¿Borrar «'+cur.name+'»?')){store.remove(cur.id);cur=null;paint();}}},'🗑'));
  const saved=x.saved();const t=el(doc,'table',{},el(doc,'tr',{},...['Tipo de análisis','Nombre'].map(s=>el(doc,'th',{text:s}))));
  (cur?.items||[]).forEach((it,i)=>{const a=saved.find(s=>s.id===it.id);t.append(el(doc,'tr',{class:i===sel?'sel':null,'data-vc21405-seq-item':String(i),onclick:()=>{sel=i;paint();}},el(doc,'td',{text:a?x.kindTitle(a.kind):'—'}),el(doc,'td',{text:a?.name||'(análisis borrado)'})));});
  if(cur&&!cur.items.length)t.append(el(doc,'tr',{},el(doc,'td',{colspan:'2',style:'color:#666',text:'Añade análisis guardados con «Añadir».'})));
  const need=f=>()=>{if(!cur){x.win.alert?.('Elige o crea antes una secuencia.');return;}f();};
  const tools=el(doc,'div',{class:'tools'},el(doc,'button',{type:'button','data-vc21405-seq-add':'1',onclick:need(()=>x.pickSaved(a=>{cur.items.push({id:a.id});save();sel=cur.items.length-1;paint();}))},'Añadir'),
   el(doc,'button',{type:'button',onclick:need(()=>{if(sel>=0){cur.items.splice(sel,1);sel=-1;save();paint();}})},'Quitar'),
   el(doc,'div',{style:'display:flex;gap:3px'},el(doc,'button',{type:'button',title:'Subir',onclick:need(()=>{if(sel>0){moveItem(cur.items,sel,-1);sel--;save();paint();}})},'▲'),el(doc,'button',{type:'button',title:'Bajar',onclick:need(()=>{if(sel>=0&&sel<cur.items.length-1){moveItem(cur.items,sel,1);sel++;save();paint();}})},'▼')),
   el(doc,'button',{type:'button',class:'go','data-vc21405-seq-print':'1',onclick:need(()=>x.printSequence(cur))},'🖨 Imprimir'));
  node.append(el(doc,'p',{style:'margin:0;padding:6px 10px;background:#e6e6e6;color:#333;font:12px system-ui',text:'Pon en cola los análisis guardados que quieres imprimir juntos. Crea una secuencia y añade los análisis.'}),
   el(doc,'div',{class:'vc21405-seq'},el(doc,'div',{},top,seqs),el(doc,'div',{},t),tools));
 }
 paint();return {node,refresh:paint,current:()=>cur,open:id=>{cur=store.get(id);paint();}};
}
/** Print composition window (p. 152). */
export function compositionWindow(x){
 const {doc,el,store}=x;let comp={id:'',name:'',orientation:'portrait',grid:true,items:[]},sel=-1;
 const node=el(doc,'article',{class:'vc21400-win','data-vc21400-result':'printComposition'});
 const fit=(inner,box,it)=>{if(it.type!=='analysis')return;const w=inner.scrollWidth||1,h=inner.scrollHeight||1;const k=Math.min(it.w/w,(it.h-14)/h,1.5);inner.style.transform=`translate(0,14px) scale(${k})`;};
 function paint(){
  node.replaceChildren(el(doc,'header',{},el(doc,'span',{text:'Composición de impresión - '+(comp.name||'Sin título')}),el(doc,'button',{type:'button','aria-label':'Minimizar',onclick:()=>node.classList.toggle('min')},'−'),el(doc,'button',{type:'button',class:'x','aria-label':'Cerrar',onclick:x.close},'×')));
  const b=(label,title,fn,attrs={})=>el(doc,'button',{type:'button',title,onclick:fn,...attrs},label);
  const add=it=>{comp.items.push(clampItem(it,comp.orientation));sel=comp.items.length-1;paint();};
  const at=()=>{const [,H]=PAGE[comp.orientation];const y=comp.items.reduce((m,i)=>Math.max(m,i.y+i.h+12),40);return {x:40,y:y>H-80?40+20*(comp.items.length%8):y};};
  const textOf=()=>comp.items[sel]?.type==='text'?comp.items[sel]:null;
  const tb=el(doc,'div',{class:'vc21405-tb'},
   b('＋','Insertar un análisis nuevo',()=>x.newAnalysis(params=>add({type:'analysis',params,...at(),w:360,h:260})),{'data-vc21405-new':'1'}),
   b('＋📂','Insertar un análisis guardado',()=>x.pickSaved(a=>add({type:'analysis',savedId:a.id,...at(),w:360,h:260})),{'data-vc21405-saved':'1'}),el(doc,'span',{class:'sep'}),
   b('T','Insertar texto',()=>add({type:'text',text:x.win.prompt?.('Texto','Texto1')||'Texto1',font:'system-ui',size:14,bold:false,italic:false,underline:false,color:'#111111',...at(),w:360,h:44}),{'data-vc21405-text':'1'}),
   b('T✎','Modificar el texto',()=>{const t=textOf();if(t)x.textDialog(t,()=>paint());}),b('T✖','Borrar el elemento elegido',()=>{if(sel>=0){comp.items.splice(sel,1);sel=-1;paint();}}),el(doc,'span',{class:'sep'}),
   b('🖨','Imprimir',()=>x.print(page),{'data-vc21405-print':'1'}),el(doc,'span',{class:'sep'}),
   b(comp.grid?'▦ Ocultar cuadrícula':'▦ Ver cuadrícula','Cuadrícula',()=>{comp.grid=!comp.grid;paint();}),
   b(comp.orientation==='portrait'?'▯ Vertical':'▭ Horizontal','Orientación de la página',()=>{comp.orientation=comp.orientation==='portrait'?'landscape':'portrait';comp.items=comp.items.map(i=>clampItem(i,comp.orientation));paint();}),el(doc,'span',{class:'sep'}),
   b('💾','Guardar',()=>saveAs(false),{'data-vc21405-save':'1'}),b('💾+','Guardar como',()=>saveAs(true)),
   el(doc,'select',{'aria-label':'Composiciones guardadas',onchange:e=>{const c=store.get(e.target.value);if(c){comp=JSON.parse(JSON.stringify(c));sel=-1;paint();}}},el(doc,'option',{value:''},'Abrir…'),...store.list().map(c=>el(doc,'option',{value:c.id},c.name))));
  const [W,H]=PAGE[comp.orientation];const page=el(doc,'div',{class:'vc21405-page'+(comp.grid?' grid':''),style:`width:${W}px;height:${H}px`,'data-vc21405-page':comp.orientation,onpointerdown:e=>{if(e.target===page){sel=-1;paint();}}});
  comp.items.forEach((it,i)=>{
   const box=el(doc,'div',{class:'vc21405-item'+(it.type==='text'?' text':'')+(i===sel?' sel':''),style:`left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px`,'data-vc21405-item':String(i)});
   let inner;
   if(it.type==='text')inner=el(doc,'div',{class:'inner',style:`font-family:${it.font};font-size:${it.size}px;color:${it.color};font-weight:${it.bold?700:400};font-style:${it.italic?'italic':'normal'};text-decoration:${it.underline?'underline':'none'};padding-top:14px`,text:it.text});
   else{inner=el(doc,'div',{class:'inner'});const n=x.renderBody(it);if(n)inner.append(n);else inner.append(el(doc,'p',{text:'(análisis borrado)'}));}
   const grip=el(doc,'div',{class:'grip',title:'Arrastra para mover'}),rs=el(doc,'div',{class:'rs',title:'Arrastra para cambiar el tamaño'});
   const drag=(mode)=>e=>{e.preventDefault();e.stopPropagation();sel=i;box.classList.add('sel');const sx=e.clientX,sy=e.clientY,o={...it};
    const mv=ev=>{const dx=ev.clientX-sx,dy=ev.clientY-sy;Object.assign(it,clampItem(mode==='move'?{...o,x:o.x+dx,y:o.y+dy}:{...o,w:o.w+dx,h:o.h+dy},comp.orientation));box.style.cssText=`left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px`;fit(inner,box,it);};
    const up=()=>{doc.removeEventListener('pointermove',mv);doc.removeEventListener('pointerup',up);paint();};doc.addEventListener('pointermove',mv);doc.addEventListener('pointerup',up);};
   grip.addEventListener('pointerdown',drag('move'));rs.addEventListener('pointerdown',drag('size'));box.addEventListener('pointerdown',()=>{if(sel!==i){sel=i;paint();}});
   box.append(grip,inner,rs);page.append(box);setTimeout(()=>fit(inner,box,it),0);
  });
  node.append(tb,el(doc,'div',{class:'vc21405-comp'},page));
 }
 function saveAs(asNew){const n=asNew||!comp.name?x.win.prompt?.('Nombre de la composición',comp.name||''):comp.name;if(!n)return;const r=store.save({...comp,id:asNew?'':comp.id,name:n});if(r.item){comp=r.item;paint();}else x.win.alert?.(r.error);}
 paint();return {node,refresh:paint,composition:()=>comp,select:i=>{sel=i;paint();},load:c=>{comp=JSON.parse(JSON.stringify(c));paint();}};
}
/** Text properties (p. 152 «Type of characters»): font, size, bold, italic, underline, colour. */
export function textDialog(x,t,done){
 const {doc,el}=x;const d=x.dialog('Tipo de letra','vc21405-font');
 const txt=el(doc,'textarea',{rows:'3','aria-label':'Texto',style:'width:100%'});txt.value=t.text;
 const font=el(doc,'select',{'aria-label':'Letra'},...['system-ui','Segoe UI','Arial','Georgia','Courier New'].map(f=>el(doc,'option',{value:f,selected:t.font===f?true:null},f)));
 const size=el(doc,'input',{type:'number',min:'8',max:'72',value:String(t.size),'aria-label':'Tamaño',style:'width:60px'});
 const ck=(k,l)=>{const i=el(doc,'input',{type:'checkbox',checked:t[k]?true:null,'data-k':k});return el(doc,'label',{style:'font-weight:700'},i,' '+l);};
 const colors=['#111111','#d61f1f','#159b3a','#2459d6','#e0a000','#8e2fc5','#7a7a7a','#ffffff'];let color=t.color;
 const sw=el(doc,'div',{style:'display:flex;gap:3px'},...colors.map(c=>el(doc,'button',{type:'button','aria-label':'Color '+c,style:`width:20px;height:20px;background:${c}!important;border:2px solid ${c===color?'#2459d6':'#999'}`,onclick:e=>{color=c;sw.querySelectorAll('button').forEach(x=>x.style.borderColor='#999');e.target.style.borderColor='#2459d6';}})));
 d.append(el(doc,'div',{class:'box',style:'margin:12px;display:flex;flex-direction:column;gap:8px;min-width:360px'},txt,el(doc,'div',{style:'display:flex;gap:8px;align-items:center'},font,size,ck('bold','N'),ck('italic','K'),ck('underline','S')),sw),
  el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21405-font-ok':'1',onclick:()=>{Object.assign(t,{text:txt.value,font:font.value,size:Math.max(8,Math.min(72,Number(size.value)||14)),color,bold:d.querySelector('[data-k=bold]').checked,italic:d.querySelector('[data-k=italic]').checked,underline:d.querySelector('[data-k=underline]').checked});d.close();done();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
