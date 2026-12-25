// V21.42.0 · DV4 §9.5.8 (pp. 126–130): worksheet window — toolbar rows, formula bar,
// grid, ☰ control menu, formula wizard, Work Up properties and page properties.
import {COLS,ROWS,colName,cellId,parseRef,emptySheet,evaluateSheet,formatValue,sheetToXLS,STAT_FUNCTIONS,MATH_FUNCTIONS,MACRO_FUNCTIONS,wizardFormula,workUpList} from './worksheet-engine.mjs';
import {GRADES} from './analysis-engine.mjs';

export const WORKSHEET_CSS=`
.vc21402-bar{display:flex;flex-wrap:wrap;gap:3px;align-items:center;background:#515151;padding:4px 8px;border-top:1px solid #666}
.vc21402-bar button,.vc21402-bar select,.vc21402-bar input[type=color]{background:#6b6b6b;color:#fff;border:1px solid #888;border-radius:2px;padding:2px 7px;font:12px system-ui;min-height:24px;cursor:pointer}
.vc21402-bar button.on{background:#2f6fdb}.vc21402-bar button.proc{background:#3a3a3a;min-width:110px}.vc21402-bar i{width:1px;height:20px;background:#888;margin:0 4px}
.vc21402-bar input[type=color]{width:30px;padding:0}
.vc21402-fx{display:flex;gap:6px;align-items:center;background:#e9e9e9;padding:3px 6px;border-bottom:1px solid #bbb}
.vc21402-fx b{min-width:40px;background:#fff;border:1px solid #aaa;padding:2px 6px;font:12px ui-monospace,Consolas,monospace;text-align:center}
.vc21402-fx button{background:#fff;border:1px solid #aaa;border-radius:2px;padding:1px 6px;font:italic 700 12px serif;cursor:pointer}
.vc21402-fx input{flex:1;border:1px solid #aaa;padding:3px 6px;font:12px ui-monospace,Consolas,monospace}
.vc21402-grid{overflow:auto;max-height:58vh;background:#fff}
.vc21402-grid table{border-collapse:collapse;font:12px system-ui;table-layout:fixed}
.vc21402-grid th{background:#dcdcdc;color:#222;font-weight:600;border:1px solid #b9b9b9;width:84px;position:sticky;top:0;z-index:1}
.vc21402-grid th.rh{width:34px;left:0;position:sticky;z-index:2}
.vc21402-grid td{border:1px solid #cde3c9;height:20px;padding:1px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:84px;cursor:cell}
.vc21402-grid td.sel{outline:2px solid #2f6fdb;outline-offset:-2px;background:#eaf1ff}.vc21402-grid td.rng{background:#dbe6ff}
.vc21402-grid td.err{color:#c01616}.vc21402-grid td.wu{box-shadow:inset 3px 0 0 #8a2ea0}.vc21402-grid td.gen{color:#4b2ea0}
.vc21402-grid td.bd{border:1.5px solid #222}
.vc21402-note{padding:4px 10px;background:#fff7cc;color:#333;font-size:12px;border-top:1px solid #e0d48a}
`;
const FONT_SIZES=[8,9,10,11,12,14,16,18];
export function worksheetWindow(o){
 const {doc,win,el}=o;let sheet=o.sheet?JSON.parse(JSON.stringify(o.sheet)):emptySheet();let id=o.id||null;
 let sel={c:0,r:0},anchor=null,result=null,clip=null;
 const node=el(doc,'article',{class:'vc21400-win','data-vc21400-result':'worksheet'});
 const range=()=>{const a=anchor||sel;return {c1:Math.min(a.c,sel.c),c2:Math.max(a.c,sel.c),r1:Math.min(a.r,sel.r),r2:Math.max(a.r,sel.r)};};
 const eachSel=fn=>{const g=range();for(let r=g.r1;r<=g.r2;r++)for(let c=g.c1;c<=g.c2;c++)fn(cellId(c,r));};
 const fmt=(k,v)=>eachSel(i=>{const cell=sheet.cells[i]||(sheet.cells[i]={v:''});cell.f={...(cell.f||{}),[k]:typeof v==='function'?v(cell.f?.[k]):v};});
 const process=()=>{try{result=evaluateSheet(sheet,o.context());}catch(e){result=null;o.message?.(e.message);}};
 const cur=()=>cellId(sel.c,sel.r);
 const header=el(doc,'header',{},el(doc,'span',{text:'Worksheet - '+(sheet.name||'Sin título')}),
  el(doc,'button',{type:'button','aria-label':'Minimizar',onclick:()=>node.classList.toggle('min')},'−'),el(doc,'button',{type:'button','aria-label':'Maximizar',onclick:()=>node.classList.toggle('max')},'+'),el(doc,'button',{type:'button',class:'x','aria-label':'Cerrar',onclick:()=>o.onClose(api)},'×'));
 const B=(label,title,fn,extra={})=>el(doc,'button',{type:'button',title,...extra,onclick:fn},label);
 const ham=B('☰','Menú de control',e=>{e.stopPropagation();openControl(ham.getBoundingClientRect());},{'data-vc21402-ham':'1'});
 const bar1=el(doc,'div',{class:'vc21402-bar'},ham,B('Procesar','Procesa las funciones y desarrolla los Work Up',()=>{process();paint();},{class:'proc','data-vc21402-process':'1'}),el(doc,'i'),
  B('💾','Guardar',()=>save(false)),B('💾+','Guardar como',()=>save(true)),B('🖨','Vista previa e impresión',()=>o.print(node)),B('X','Exportar a Excel',exportXLS),el(doc,'i'),
  B('✂','Cortar',()=>{copy();clear();}),B('⧉','Copiar',copy),B('📋','Pegar',paste),B('⌫','Limpiar celdas',clear),B('🔍','Buscar y reemplazar',find),el(doc,'i'),
  B('▢','Borde',()=>{fmt('border',x=>!x);paint();}),B('+Fila','Insertar fila',()=>insert('row')),B('+Col','Insertar columna',()=>insert('col')),B('−Fila','Borrar fila',()=>remove('row')),B('−Col','Borrar columna',()=>remove('col')),
  B('Σ','Suma, media o desviación del rango',sigma),B('Work Up','Propiedades del Work Up de la celda',openWorkUp,{'data-vc21402-workup':'1'}),B('ⓘ','Propiedades de la página',openPage));
 const font=el(doc,'select',{'aria-label':'Tamaño de letra'},...FONT_SIZES.map(n=>el(doc,'option',{value:String(n),selected:n===12?true:null},String(n))));
 font.addEventListener('change',()=>{fmt('size',Number(font.value));paint();});
 const bg=el(doc,'input',{type:'color',value:'#ffffff','aria-label':'Color de fondo'}),fg=el(doc,'input',{type:'color',value:'#111111','aria-label':'Color del texto'});
 bg.addEventListener('change',()=>{fmt('bg',bg.value);paint();});fg.addEventListener('change',()=>{fmt('color',fg.value);paint();});
 const bar2=el(doc,'div',{class:'vc21402-bar'},font,B('N','Negrita',()=>{fmt('b',x=>!x);paint();},{style:'font-weight:700'}),B('K','Cursiva',()=>{fmt('i',x=>!x);paint();},{style:'font-style:italic'}),B('S','Subrayado',()=>{fmt('u',x=>!x);paint();},{style:'text-decoration:underline'}),el(doc,'i'),
  B('⬅','Alinear a la izquierda',()=>{fmt('align','left');paint();}),B('⬌','Centrar',()=>{fmt('align','center');paint();}),B('➡','Alinear a la derecha',()=>{fmt('align','right');paint();}),el(doc,'i'),
  el(doc,'label',{title:'Fondo',style:'color:#fff;font-size:11px'},'Fondo ',bg),el(doc,'label',{title:'Texto',style:'color:#fff;font-size:11px'},'Texto ',fg),el(doc,'i'),
  B('%','Porcentaje',()=>{fmt('pct',x=>!x);paint();}),B('.0+','Añadir decimal',()=>{fmt('dec',x=>Math.min(4,(Number.isInteger(x)?x:0)+1));paint();}),B('.0−','Quitar decimal',()=>{fmt('dec',x=>Math.max(0,(Number.isInteger(x)?x:1)-1));paint();}));
 const name=el(doc,'b',{text:'A1'}),input=el(doc,'input',{type:'text','aria-label':'Contenido de la celda','data-vc21402-input':'1',placeholder:'Texto, número o =fórmula'});
 const fx=el(doc,'div',{class:'vc21402-fx'},name,el(doc,'button',{type:'button',title:'Asistente de fórmulas','data-vc21402-wizard':'1',onclick:openWizard},'fx'),input);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();commit();move(0,1);}else if(e.key==='Escape'){input.value=sheet.cells[cur()]?.v||'';}else if(e.key==='Tab'){e.preventDefault();commit();move(1,0);}});
 input.addEventListener('change',commit);
 function commit(){const v=input.value;const c=sheet.cells[cur()];if(v===''&&!c?.f){delete sheet.cells[cur()];}else sheet.cells[cur()]={...(c||{}),v};result=null;paintGrid();}
 const grid=el(doc,'div',{class:'vc21402-grid',tabindex:'0'});
 const note=el(doc,'div',{class:'vc21402-note',hidden:true});
 grid.addEventListener('keydown',e=>{if(e.target!==grid)return;const k={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(k){e.preventDefault();if(e.shiftKey&&!anchor)anchor={...sel};if(!e.shiftKey)anchor=null;move(...k);}
  else if(e.key==='Delete'){clear();}else if(e.key==='Enter'||e.key==='F2'){e.preventDefault();input.focus();}
  else if(e.ctrlKey&&e.key.toLowerCase()==='c'){copy();}else if(e.ctrlKey&&e.key.toLowerCase()==='v'){paste();}else if(e.ctrlKey&&e.key.toLowerCase()==='x'){copy();clear();}
  else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){input.focus();input.value=e.key;e.preventDefault();}});
 function move(dc,dr){sel={c:Math.max(0,Math.min(COLS-1,sel.c+dc)),r:Math.max(0,Math.min(ROWS*4-1,sel.r+dr))};paintGrid();}
 function paintGrid(){
  const shown=result?result.grid.cells:sheet.cells;let maxR=ROWS;for(const k of Object.keys(shown)){const p=parseRef(k);if(p)maxR=Math.max(maxR,p.r+3);}
  const t=el(doc,'table',{},el(doc,'tr',{},el(doc,'th',{class:'rh'}),...Array.from({length:COLS},(_,c)=>el(doc,'th',{text:colName(c)}))));
  const g=range();
  for(let r=0;r<maxR;r++){const tr=el(doc,'tr',{},el(doc,'th',{class:'rh',text:String(r+1)}));
   for(let c=0;c<COLS;c++){const k=cellId(c,r),cell=shown[k],f=cell?.f||{};
    let text=cell?.v??'';if(result){const v=result.values[k];text=result.errors[k]?'#ERR':formatValue(v,f);}
    const cls=[k===cur()?'sel':'',r>=g.r1&&r<=g.r2&&c>=g.c1&&c<=g.c2&&(g.r1!==g.r2||g.c1!==g.c2)?'rng':'',result?.errors[k]?'err':'',sheet.workUps[k]?'wu':'',result?.grid.origin[k]&&result.grid.origin[k]!==k?'gen':'',f.border?'bd':''].filter(Boolean).join(' ');
    const td=el(doc,'td',{class:cls||null,'data-cell':k,title:result?.errors[k]||(typeof cell?.v==='string'&&cell.v.startsWith('=')?cell.v:null),
     style:`${f.b?'font-weight:700;':''}${f.i?'font-style:italic;':''}${f.u?'text-decoration:underline;':''}${f.align?'text-align:'+f.align+';':typeof result?.values[k]==='number'?'text-align:right;':''}${f.bg?'background:'+f.bg+';':''}${f.color?'color:'+f.color+';':''}${f.size?'font-size:'+f.size+'px;':''}`},String(text));
    td.addEventListener('mousedown',e=>{if(e.shiftKey){anchor=anchor||{...sel};}else anchor=null;sel={c,r};paintGrid();grid.focus();});
    td.addEventListener('dblclick',()=>{const ev=result?.evidence[k];if(ev?.length)o.openRallies(ev,k);else input.focus();});
    tr.append(td);}
   t.append(tr);}
  grid.replaceChildren(t);name.textContent=cur();input.value=sheet.cells[cur()]?.v??'';
  const err=result?.errors[cur()];note.hidden=!err&&!(sheet.notes&&!result);note.textContent=err?'Error en '+cur()+': '+err:sheet.notes||'';
 }
 function paint(){header.querySelector('span').textContent='Worksheet - '+(sheet.name||'Sin título');paintGrid();}
 function copy(){const g=range();clip={w:g.c2-g.c1+1,h:g.r2-g.r1+1,cells:{}};for(let r=g.r1;r<=g.r2;r++)for(let c=g.c1;c<=g.c2;c++){const v=sheet.cells[cellId(c,r)];if(v)clip.cells[(c-g.c1)+','+(r-g.r1)]=JSON.parse(JSON.stringify(v));}}
 function paste(){if(!clip)return;for(const [k,v] of Object.entries(clip.cells)){const [dc,dr]=k.split(',').map(Number);const c=sel.c+dc,r=sel.r+dr;if(c<COLS)sheet.cells[cellId(c,r)]=JSON.parse(JSON.stringify(v));}result=null;paint();}
 function clear(){eachSel(i=>{delete sheet.cells[i];delete sheet.workUps[i];});result=null;paint();}
 function shift(kind,at,delta){const out={},wu={};for(const [k,v] of Object.entries(sheet.cells)){const p=parseRef(k);const q=kind==='row'?{c:p.c,r:p.r>=at?p.r+delta:p.r}:{c:p.c>=at?p.c+delta:p.c,r:p.r};if(delta<0&&(kind==='row'?p.r===at:p.c===at))continue;if(q.c<COLS&&q.c>=0&&q.r>=0)out[cellId(q.c,q.r)]=v;}
  for(const [k,v] of Object.entries(sheet.workUps)){const p=parseRef(k);if(delta<0&&(kind==='row'?p.r===at:p.c===at))continue;const q=kind==='row'?{c:p.c,r:p.r>=at?p.r+delta:p.r}:{c:p.c>=at?p.c+delta:p.c,r:p.r};wu[cellId(q.c,q.r)]=v;}
  sheet.cells=out;sheet.workUps=wu;result=null;paint();}
 function insert(kind){shift(kind,kind==='row'?sel.r:sel.c,1);}
 function remove(kind){shift(kind,kind==='row'?sel.r:sel.c,-1);}
 function sigma(){const g=range();if(g.r1===g.r2&&g.c1===g.c2){o.message?.('Selecciona primero un rango (Mayús + flechas o Mayús + clic).');return;}
  const fn=win.prompt?.('Función para el rango: SUM, AVERAGE o DEV','SUM');if(!fn)return;const F=String(fn).toUpperCase();if(!['SUM','AVERAGE','DEV'].includes(F))return;
  const target=g.r2+1;sheet.cells[cellId(g.c1,target)]={v:`=${F}(${cellId(g.c1,g.r1)}:${cellId(g.c2,g.r2)})`,f:{b:true}};sel={c:g.c1,r:target};anchor=null;result=null;paint();}
 function find(){const q=win.prompt?.('Buscar');if(!q)return;const rep=win.prompt?.('Reemplazar por (vacío = solo buscar)','');
  const hits=Object.keys(sheet.cells).filter(k=>String(sheet.cells[k].v??'').includes(q));
  if(rep){for(const k of hits)sheet.cells[k].v=String(sheet.cells[k].v).split(q).join(rep);result=null;}
  if(hits[0]){sel=parseRef(hits[0]);anchor=null;}paint();o.message?.(hits.length?`${hits.length} celdas con «${q}».`:`No se encuentra «${q}».`);}
 function exportXLS(){process();if(!result)return;const html=sheetToXLS(sheet,result);const a=el(doc,'a',{href:win.URL.createObjectURL(new win.Blob(['\ufeff'+html],{type:'application/vnd.ms-excel'})),download:(sheet.name||'Worksheet').replace(/[^\wáéíóúñ -]+/gi,'_')+'.xls'});doc.body.append(a);a.click();a.remove();paint();}
 function save(asNew){const n=asNew||!sheet.name||sheet.name==='Sin título'?win.prompt?.('Nombre de la hoja',asNew?'':sheet.name):sheet.name;if(!n)return;sheet.name=n;const r=o.store.save(sheet,asNew?null:id);if(r.error){o.message?.(r.error);return;}id=r.item.id;o.onSaved?.();paint();}
 function openControl(rect){
  doc.querySelectorAll('.vc21400-menu').forEach(n=>n.remove());const m=el(doc,'div',{class:'vc21400-menu',role:'menu',style:`left:${Math.round(rect.left)}px;top:${Math.round(rect.bottom+2)}px`});
  const it=(l,fn,k)=>el(doc,'button',{type:'button',role:'menuitem',onclick:()=>{m.remove();fn();}},l,k?el(doc,'kbd',{text:k}):null);
  m.append(it('Procesar',()=>{process();paint();}),it('Asistente de fórmulas',openWizard,'Ins'),it('Cortar',()=>{copy();clear();},'Ctrl+X'),it('Copiar',copy,'Ctrl+C'),it('Pegar',paste,'Ctrl+V'),it('Limpiar celdas',clear,'Supr'),it('Buscar…',find),
   it('Insertar fila',()=>insert('row')),it('Insertar columna',()=>insert('col')),it('Borrar fila',()=>remove('row')),it('Borrar columna',()=>remove('col')),
   it('Quitar el formato',()=>{eachSel(i=>{if(sheet.cells[i])delete sheet.cells[i].f;});paint();}),it('Propiedades del Work Up',openWorkUp),
   it('Desvincular celda del Work Up',()=>{delete sheet.workUps[cur()];result=null;paint();}),it('Quitar todo el Work Up',()=>{sheet.workUps={};result=null;paint();}),it('Propiedades de la página',openPage));
  doc.body.append(m);setTimeout(()=>doc.addEventListener('click',()=>m.remove(),{once:true}),0);
 }
 // Formula wizard (p. 129): statistical, mathematical, macro.
 function openWizard(){
  const d=o.dialog('Asistente de fórmulas','vc21402-wizard');let kind='stat';
  const list=el(doc,'select',{size:'14','aria-label':'Lista de funciones',style:'min-width:230px'});
  const help=el(doc,'p',{style:'margin:0;font-size:12px;color:#333'});
  const formula=el(doc,'input',{type:'text','aria-label':'Fórmula',style:'width:100%',value:sheet.cells[cur()]?.v?.startsWith?.('=')?sheet.cells[cur()].v:'='});
  const team=el(doc,'select',{'aria-label':'Equipo'},el(doc,'option',{value:'*'},'* '+(o.context().teamName||'Equipo')),el(doc,'option',{value:'a'},'a Rival'));
  const player=el(doc,'input',{type:'text',placeholder:'dorsal o $P','aria-label':'Jugador',style:'width:70px'});
  const grade=el(doc,'select',{'aria-label':'Valoración'},el(doc,'option',{value:''},'Todas'),...GRADES.map(g=>el(doc,'option',{value:g},g)));
  const value=el(doc,'select',{'aria-label':'Valor'},el(doc,'option',{value:'count'},'Número'),el(doc,'option',{value:'pct'},'% sobre el total del fundamento'),el(doc,'option',{value:'eff'},'Eficiencia'),el(doc,'option',{value:'ind'},'Índice'));
  const set=el(doc,'select',{'aria-label':'Set'},el(doc,'option',{value:''},'Todos los sets'),...[1,2,3,4,5].map(n=>el(doc,'option',{value:'S'+n},'Set '+n)));
  const rot=el(doc,'select',{'aria-label':'Rotación'},el(doc,'option',{value:''},'Todas las rotaciones'),el(doc,'option',{value:'P$R'},'Rotación del Work Up ($R)'),...[1,6,5,4,3,2].map(n=>el(doc,'option',{value:'P'+n},'P'+n)));
  const phase=el(doc,'select',{'aria-label':'Fase'},el(doc,'option',{value:''},'Todas las fases'),el(doc,'option',{value:'BP'},'Break point'),el(doc,'option',{value:'SO'},'Side out'));
  const statBox=el(doc,'div',{class:'row'},team,player,grade,value,set,rot,phase);
  const fill=()=>{list.replaceChildren(...(kind==='stat'?STAT_FUNCTIONS:kind==='math'?MATH_FUNCTIONS:MACRO_FUNCTIONS).map(([k,l])=>el(doc,'option',{value:k},l)));list.selectedIndex=0;statBox.hidden=kind!=='stat';describe();};
  const describe=()=>{const f=list.value;help.textContent=kind==='stat'?'Elige equipo, jugador y filtros; la fórmula se compone abajo. Puedes usar + − * / y celdas (p. ej. dividir los errores de saque de los dos equipos).':kind==='math'?{SUM:'Suma: =SUM(B2:B8)',AVERAGE:'Media: =AVERAGE(B2:B8)',DEV:'Desviación: =DEV(B2:B8)',SQR:'Cuadrado: =SQR(B2)',SQRT:'Raíz: =SQRT(B2)',ABS:'Valor absoluto: =ABS(B2)',LN:'Logaritmo: =LN(B2)',MIN:'Mínimo: =MIN(B2:B8)',MAX:'Máximo: =MAX(B2:B8)'}[f]:'* solo con un partido. Ejemplos: =TEAM("*"), =PLAYER(12), =SETSCORE(1), =WONSETS("a").';};
  const compose=()=>{const f=list.value;if(kind==='stat')formula.value=wizardFormula({fn:f,team:team.value,player:player.value.trim(),grade:grade.value,value:value.value,filters:[set.value,rot.value,phase.value]});
   else if(kind==='math')formula.value=`=${f}(${cellId(sel.c,Math.max(0,sel.r-3))}:${cellId(sel.c,Math.max(0,sel.r-1))})`;
   else formula.value=['PLAYER','SETSPLAYED'].includes(f)?`=${f}(${player.value.trim()||'$P'})`:['SETTER','SETSCORE','SETLABEL'].includes(f)?`=${f}(1)`:['TEAM','WONSETS'].includes(f)?`=${f}("${team.value}")`:`=${f}()`;};
  list.addEventListener('change',()=>{describe();compose();});list.addEventListener('dblclick',compose);statBox.addEventListener('change',compose);player.addEventListener('input',compose);
  const kinds=el(doc,'div',{},...[['stat','Estadística'],['math','Matemática'],['macro','Macro']].map(([k,l])=>el(doc,'label',{style:'display:flex'},el(doc,'input',{type:'radio',name:'vc21402-kind',value:k,checked:k==='stat'?true:null}),' '+l)));
  kinds.addEventListener('change',e=>{kind=e.target.value;fill();});
  d.append(el(doc,'div',{class:'cols',style:'grid-template-columns:240px 1fr'},el(doc,'div',{class:'left'},kinds,list),el(doc,'div',{class:'right'},el(doc,'div',{class:'box'},el(doc,'small',{text:'ƒ(x) Función'}),help,statBox),el(doc,'div',{class:'box'},el(doc,'small',{text:'Fórmula'}),formula))),
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21402-wizard-ok':'1',onclick:()=>{sheet.cells[cur()]={...(sheet.cells[cur()]||{}),v:formula.value};result=null;d.close();paint();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  fill();compose();d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 // Work Up properties (p. 130).
 function openWorkUp(){
  const k=cur();if(!sheet.cells[k]){o.message?.('Escribe primero la fórmula en la celda (usa $P para el jugador o $R para la rotación).');return;}
  const w={team:'*',by:'player',list:[],dir:'v',macro:true,move:'shift',...(sheet.workUps[k]||{})};
  const d=o.dialog('Propiedades del Work Up','vc21402-workup');
  const r=(g,v,l,on)=>el(doc,'label',{style:'display:flex'},el(doc,'input',{type:'radio',name:'vc21402-'+g,value:v,checked:on?true:null}),' '+l);
  const listBox=el(doc,'div',{class:'fl',style:'min-height:60px;padding:4px'});
  const fillList=()=>{const ctx=o.context();const all=w.by==='rotation'?[1,6,5,4,3,2]:workUpList({...w,list:[]},ctx);
   listBox.replaceChildren(...all.map(n=>el(doc,'label',{style:'display:flex'},el(doc,'input',{type:'checkbox',value:String(n),checked:w.list.map(Number).includes(n)?true:null}),' '+(w.by==='rotation'?'P'+n+' · colocador en '+n:n+' '+(ctx.contacts.find(c=>c.team===(w.team==='a'?'opponent':'ours')&&c.number===n)?.name||'')))));};
  const body=el(doc,'div',{class:'right',style:'padding:12px;min-width:520px'},el(doc,'p',{style:'margin:0;text-align:center',text:'Elige los parámetros para organizar el Work Up de '+k+'.'}),
   el(doc,'div',{class:'row'},el(doc,'div',{class:'box'},el(doc,'small',{text:'Equipo'}),r('team','*','Equipo',w.team==='*'),r('team','a','Rival',w.team==='a')),
    el(doc,'div',{class:'box'},el(doc,'small',{text:'Desarrollar por'}),r('by','player','Jugador ($P)',w.by==='player'),r('by','rotation','Rotación ($R)',w.by==='rotation'))),
   el(doc,'div',{class:'box'},el(doc,'small',{text:'Solo estos (ninguno = todos)'}),listBox),
   el(doc,'div',{class:'row'},el(doc,'div',{class:'box'},el(doc,'small',{text:'Tipo de Work Up'}),r('dir','v','Vertical',w.dir==='v'),r('dir','h','Horizontal',w.dir==='h')),
    el(doc,'div',{class:'box'},el(doc,'small',{text:'Macro'}),r('macro','1','Añadir macro (nombre del jugador o rotación)',w.macro),r('macro','0','Quitar macro',!w.macro)),
    el(doc,'div',{class:'box'},el(doc,'small',{text:'Movimiento de celdas'}),r('move','shift','Desplazar celdas hacia abajo',w.move==='shift'),r('move','row','Insertar fila entera',w.move==='row'))));
  body.addEventListener('change',e=>{const n=e.target.name;if(n==='vc21402-team'){w.team=e.target.value;w.list=[];fillList();}if(n==='vc21402-by'){w.by=e.target.value;w.list=[];fillList();}});
  fillList();
  d.append(body,el(doc,'footer',{},el(doc,'button',{type:'button',class:'go','data-vc21402-workup-ok':'1',onclick:()=>{const v=g=>d.querySelector(`input[name="vc21402-${g}"]:checked`)?.value;
   sheet.workUps[k]={team:v('team'),by:v('by'),dir:v('dir'),macro:v('macro')==='1',move:v('move'),list:[...listBox.querySelectorAll('input:checked')].map(i=>Number(i.value))};result=null;d.close();paint();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 function openPage(){
  const d=o.dialog('Propiedades de la página','vc21402-page');const notes=el(doc,'textarea',{rows:'4',style:'width:100%','aria-label':'Notas'});notes.value=sheet.notes||'';
  const nm=el(doc,'input',{type:'text',value:sheet.name||'','aria-label':'Nombre'});
  d.append(el(doc,'div',{class:'right',style:'padding:12px;min-width:420px'},el(doc,'label',{},'Nombre ',nm),el(doc,'div',{class:'box'},el(doc,'small',{text:'Notas'}),notes),
   el(doc,'div',{class:'box'},el(doc,'small',{text:'Orientación'}),...[['portrait','Vertical'],['landscape','Horizontal']].map(([v,l])=>el(doc,'label',{style:'display:flex'},el(doc,'input',{type:'radio',name:'vc21402-or',value:v,checked:sheet.orientation===v?true:null}),' '+l)))),
   el(doc,'footer',{},el(doc,'button',{type:'button',class:'go',onclick:()=>{sheet.notes=notes.value;sheet.name=nm.value.trim()||sheet.name;sheet.orientation=d.querySelector('input[name="vc21402-or"]:checked')?.value||'portrait';d.close();paint();}},'Ok'),el(doc,'button',{type:'button',onclick:()=>d.close()},'Cancelar')));
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 node.append(header,bar1,bar2,fx,el(doc,'div',{class:'body',style:'max-height:none'},grid,note));
 const api={node,refresh:()=>{if(result){process();}paint();},process:()=>{process();paint();},sheet:()=>sheet,id:()=>id,result:()=>result,select:ref=>{const p=parseRef(ref);if(p){sel=p;anchor=null;paint();}},set:(ref,v)=>{sheet.cells[ref]={...(sheet.cells[ref]||{}),v};result=null;paint();},setWorkUp:(ref,w)=>{sheet.workUps[ref]=w;result=null;paint();}};
 paint();return api;
}
