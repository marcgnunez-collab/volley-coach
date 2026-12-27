import {REMAP_STORAGE_KEY,COMMANDS,PRESET_SHORTCUTS,remapDefaults,validateRemap,findRow,eventKey,keyLabel,insertAt,presetFor} from '../engine/keyboard-remap.mjs';

/** DV4 §2.6 (pp. 32–35): «Reasignación del teclado» window and the key handler.
 * The table is device-local, like the handbook's keyboard file. Points, end of
 * rally and rotation go through the same native commands as the on-screen buttons. */
const CODE_INPUTS=['v800-code','v113-video-code'];
const css=`
#vc21280-remap{font:14px system-ui,sans-serif;color:#f2f2f2;background:#4a4a4a;border:1px solid #111;border-radius:0;padding:0;width:min(720px,96vw);max-height:90dvh;box-shadow:0 12px 40px #000a}
#vc21280-remap::backdrop{background:#0008}
#vc21280-remap>header{display:flex;align-items:center;justify-content:center;background:#000;color:#fff;font-weight:700;padding:8px;position:relative}
#vc21280-remap>header button{position:absolute;right:6px;top:4px;width:26px;height:26px;border-radius:50%;background:#c00;color:#fff;border:0;font-weight:700}
#vc21280-remap .body{padding:10px;display:grid;gap:8px}
#vc21280-remap .body>p{margin:0;font-size:12px;color:#ddd}
#vc21280-remap .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#vc21280-remap .bar button,#vc21280-remap footer button{background:#7a1fa2;color:#fff;border:1px solid #2a0a38;padding:5px 14px;font-weight:600}
#vc21280-remap .bar button.ghost{background:#666}
#vc21280-remap .edit[hidden]{display:none}
#vc21280-remap .grid{max-height:min(44dvh,420px);overflow:auto;background:#fff;color:#111;border:1px solid #111}
#vc21280-remap table{border-collapse:collapse;width:100%;font-size:13px}
#vc21280-remap th{position:sticky;top:0;background:#d8d8d8;text-align:left;padding:3px 6px;border-bottom:1px solid #888}
#vc21280-remap td{padding:2px 6px;border-bottom:1px solid #e2e2e2;font-family:ui-monospace,monospace}
#vc21280-remap td:last-child{font-family:inherit}
#vc21280-remap tr[aria-selected=true] td{background:#0a64d8;color:#fff}
#vc21280-remap tr.fixed td{color:#777}
#vc21280-remap .edit{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;background:#5a5a5a;padding:8px;border:1px solid #333}
#vc21280-remap .edit input,#vc21280-remap .edit select{background:#fff;color:#111;border:1px solid #222;padding:4px}
#vc21280-remap .capture{font-weight:700;min-width:12em}
#vc21280-remap .capture[data-listening=true]{outline:2px solid #ffd400}
#vc21280-remap footer{display:flex;gap:8px;align-items:center;justify-content:flex-end;background:#bdbdbd;color:#111;padding:8px}
#vc21280-remap footer p{flex:1;margin:0;font-size:13px}
#vc21280-remap footer .ok{background:linear-gradient(#13861b,#006c09)}
#vc21280-remap footer .cancel{background:#444}
`;

export function readRemap(win){
 try{const raw=win.localStorage?.getItem(REMAP_STORAGE_KEY);if(!raw)return remapDefaults();const v=validateRemap(JSON.parse(raw));return v.error?remapDefaults():v;}catch{return remapDefaults();}
}

export function installKeyboardRemap(win,{syncKey=()=> 'F12',notice=msg=>win.alert(msg)}={}){
 const doc=win.document,$=id=>doc.getElementById(id);
 let table=readRemap(win);
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const api=()=>win.VC_PRO_SCOUTING_WORKSPACE_2023;
 const match=()=>{try{return win.VC_SCOUT_VIDEO_BRIDGE?.getActive?.()||null;}catch{return null;}};
 const studio=()=>!!$('scout-match-mode')?.classList?.contains('active')&&!!match();
 const modalOpen=()=>!!doc.querySelector('dialog[open],.modal.open,[role=dialog].open');
 const leftSide=()=>$('vc2171-dual-court')?.dataset?.vcLeft==='opponent'?'opponent':'ours';
 const other=s=>s==='ours'?'opponent':'ours';
 function lastRally(m){const sets=Array.isArray(m?.sets)?m.sets:[];const s=sets.find(x=>String(x?.number)===String(m.currentSet))||sets[sets.length-1];const r=Array.isArray(s?.rallies)?s.rallies:[];return r[r.length-1]||null;}
 function refresh(){try{win.VC_SCOUT_VIDEO_BRIDGE?.render?.();}catch{}try{api()?.refresh?.();}catch{}}
 function runCommand(id){
  const m=match();if(!m)return false;
  if(m.dvImport){notice('Este partido es una importación de solo lectura.');return true;}
  const left=leftSide(),side=/Left$/.test(id)?left:other(left);
  if(/^end|^pointPlus/.test(id)){void win.v121AwardPoint?.(side);return true;}
  if(/^pointMinus/.test(id)){
   const r=lastRally(m);
   if(!r){notice('No hay rallies cerrados para restar un punto.');return true;}
   if(r.winner!==side){notice('El último punto no fue de ese equipo. Para corregirlo usa el editor de rallies.');return true;}
   void win.v121UndoRally?.();return true;
  }
  if(/^rot/.test(id)){const dir=/Plus/.test(id)?1:-1;(side==='ours'?win.scoutRotate:win.scoutRotateOpponent)?.(dir);refresh();return true;}
  return false;
 }
 function runPreset(id){
  const a=api();
  if(id==='undoRally'){void undoRallyToBar(win);return true;}
  if(id==='verify')return a?.runAction?.('verify')!==false;
  if(id==='closeAnalysis')return a?.runAction?.('closeall')!==false;
  if(id==='search'){if(a?.runAction?.('list')===false)return false;win.setTimeout(()=>{const f=doc.querySelector('#vc2017-code-list input[type=search],[data-vc-code-search],#vc2017-search');f?.focus();},60);return true;}
  if(id==='update'){refresh();return true;}
  if(id==='print'){if($('scout-analysis')?.classList?.contains('active')||doc.querySelector('.vc-analysis-window:not([hidden])')){win.print();return true;}notice('Abre un análisis para imprimirlo.');return true;}
  return false;
 }
 function onKey(e){
  if(e.defaultPrevented||e.isComposing||!studio())return;
  const target=e.target,isCode=CODE_INPUTS.includes(target?.id);
  const editable=!isCode&&!!target?.closest?.('input,textarea,select,[contenteditable=""],[contenteditable=true]');
  if(editable||(!isCode&&modalOpen()))return;
  if(e.altKey&&!e.ctrlKey&&!e.shiftKey&&e.code==='KeyF'){const court=$('vc2171-dual-court');if(court){if(!court.hasAttribute('tabindex'))court.tabIndex=-1;court.focus();e.preventDefault();e.stopImmediatePropagation();}return;}
  const preset=presetFor(e,!isCode||!target.value);
  if(preset){if(runPreset(preset)){e.preventDefault();e.stopImmediatePropagation();}return;}
  const row=findRow(table,e);if(!row)return;
  if(row.kind==='symbol'){
   if(!isCode)return;
   e.preventDefault();e.stopImmediatePropagation();
   const s=target.selectionStart??target.value.length,end=target.selectionEnd??s,next=insertAt(target.value,s,end,row.value);
   target.value=next.value;target.setSelectionRange?.(next.caret,next.caret);
   target.dispatchEvent(new win.Event('input',{bubbles:true}));return;
  }
  if(e.repeat){e.preventDefault();return;}
  if(runCommand(row.value)){e.preventDefault();e.stopImmediatePropagation();}
 }
 doc.addEventListener('keydown',onKey,true);

 function open(){
  let d=$('vc21280-remap');
  if(!d){d=el('dialog','',{id:'vc21280-remap','aria-labelledby':'vc21280-title'});doc.body.append(d);}
  let draft=structuredClone(table),selected=-1,listening=false;
  const style=el('style',css),head=el('header'),title=el('span','Reasignación del teclado',{id:'vc21280-title'}),close=el('button','×',{type:'button','aria-label':'Cerrar'});
  close.addEventListener('click',()=>d.close());head.append(title,close);
  const status=el('p','Tabla de este dispositivo.',{'aria-live':'polite'});
  const enabled=el('input','',{type:'checkbox',id:'vc21280-enabled'});enabled.checked=draft.enabled;enabled.addEventListener('change',()=>{draft.enabled=enabled.checked;});
  const enabledLabel=el('label',' Usar la reasignación del teclado');enabledLabel.prepend(enabled);
  const add=el('button','Añadir',{type:'button',id:'vc21280-add'}),remove=el('button','Eliminar',{type:'button',class:'ghost',id:'vc21280-remove'}),reset=el('button','Valores predeterminados',{type:'button',class:'ghost'});
  const bar=el('div','',{class:'bar'});bar.append(add,remove,reset,enabledLabel);
  const grid=el('div','',{class:'grid'}),tbl=el('table',''),thead=el('tr');tbl.id='vc21280-table';
  thead.append(el('th','Código'),el('th','Tecla'),el('th','Descripción'));tbl.append(thead);grid.append(tbl);
  // Edit area (the handbook's second window after [Add]).
  const edit=el('div','',{class:'edit'}),kind=el('select','',{id:'vc21280-kind','aria-label':'Tipo'});
  kind.append(el('option','Código de scouting',{value:'symbol'}),...Object.entries(COMMANDS).map(([v,t])=>el('option',t,{value:v})));
  const code=el('input','',{id:'vc21280-code',maxlength:'24',autocomplete:'off',spellcheck:'false','aria-label':'Código'}),desc=el('input','',{id:'vc21280-desc',maxlength:'80','aria-label':'Descripción'});
  const capture=el('button','Pulsa para elegir la tecla',{type:'button',class:'capture',id:'vc21280-capture'});
  edit.append(el('span','Orden'),kind,el('span','Código'),code,el('span','Tecla'),capture,el('span','Descripción'),desc);
  function draw(){
   tbl.replaceChildren(thead);
   draft.rows.forEach((r,i)=>{const tr=el('tr','',{'aria-selected':String(i===selected),'data-row':String(i)});tr.append(el('td',r.kind==='symbol'?r.value:'—'),el('td',keyLabel(r.key)),el('td',r.description||(r.kind==='command'?COMMANDS[r.value]:'')));tr.addEventListener('click',()=>{selected=i;draw();fill();});tbl.append(tr);});
   for(const [k,t] of PRESET_SHORTCUTS){const tr=el('tr','',{class:'fixed'});tr.append(el('td','—'),el('td',k),el('td',t+' · fijo'));tbl.append(tr);}
   edit.hidden=selected<0;remove.disabled=selected<0;
  }
  function fill(){const r=draft.rows[selected];if(!r)return;kind.value=r.kind==='symbol'?'symbol':r.value;code.value=r.kind==='symbol'?r.value:'';code.disabled=r.kind!=='symbol';desc.value=r.description||'';capture.textContent=keyLabel(r.key);}
  function apply(){const r=draft.rows[selected];if(!r)return;if(kind.value==='symbol'){r.kind='symbol';r.value=code.value;}else{r.kind='command';r.value=kind.value;}r.description=desc.value||(r.kind==='command'?COMMANDS[r.value]:'');code.disabled=r.kind!=='symbol';draw();}
  for(const n of [kind,code,desc])n.addEventListener('input',apply);kind.addEventListener('change',apply);
  capture.addEventListener('click',()=>{listening=true;capture.dataset.listening='true';capture.textContent='Pulsa la tecla…';});
  capture.addEventListener('keydown',e=>{if(!listening)return;if(['Control','Alt','Shift','Meta'].includes(e.key))return;e.preventDefault();e.stopPropagation();listening=false;capture.dataset.listening='false';if(e.code==='Escape'){fill();return;}const r=draft.rows[selected];if(r){r.key=eventKey(e);capture.textContent=keyLabel(r.key);draw();}});
  add.addEventListener('click',()=>{draft.rows.push({kind:'symbol',value:'',key:{code:'',ctrl:false,alt:false,shift:false},description:''});selected=draft.rows.length-1;draw();fill();tbl.querySelector('[aria-selected=true]')?.scrollIntoView?.({block:'nearest'});capture.textContent='Pulsa para elegir la tecla';code.focus();});
  remove.addEventListener('click',()=>{if(selected<0)return;draft.rows.splice(selected,1);selected=-1;draw();});
  reset.addEventListener('click',()=>{draft=remapDefaults();enabled.checked=true;selected=-1;draw();status.textContent='Valores predeterminados cargados. Pulsa Aceptar para guardarlos.';});
  const ok=el('button','Aceptar',{type:'button',class:'ok',id:'vc21280-save'}),cancel=el('button','Cancelar',{type:'button',class:'cancel'});
  ok.addEventListener('click',()=>{const v=validateRemap(draft,{syncKey:syncKey()});if(v.error){status.textContent=v.error;return;}
   try{win.localStorage.setItem(REMAP_STORAGE_KEY,JSON.stringify(v));}catch{status.textContent='No se ha podido guardar en este dispositivo.';return;}
   table=v;d.close();});
  cancel.addEventListener('click',()=>d.close());
  const footer=el('footer');footer.append(status,ok,cancel);
  const body=el('div','',{class:'body'});body.append(bar,grid,edit,el('p','Los códigos se escriben con una sola tecla; las teclas combinadas (Ctrl, Alt) solo para fin de rally, puntos, rotación y códigos completos. Izquierda y derecha siguen la pista que ves en pantalla.'));
  d.replaceChildren(style,head,body,footer);draw();
  d.addEventListener('keydown',e=>{if(e.target!==capture)e.stopPropagation();});
  if(!d.open)d.showModal();
  return d;
 }
 const exposed=Object.freeze({open,read:()=>structuredClone(table),runCommand,runPreset});
 win.VC_KEYBOARD_REMAP_21280=exposed;
 return exposed;
}

/** Bar text of a recorded contact: the rival's «R» becomes the DV4 «a» prefix. */
export function barCode(a){const c=String(a?.code||'').trim();return a?.team==='opponent'?c.replace(/^R/i,'a'):c.replace(/^\*/,'');}
/** DV4 §4.8.1 (p. 74): undoing the end rally puts that rally's codes back in the scouting bar to correct them.
 * Only when the bar is empty, and only the contacts the undo restored to the open rally. */
export async function undoRallyToBar(win){
 const bridge=win.VC_SCOUT_VIDEO_BRIDGE,input=win.document.getElementById('v113-video-code'),m=bridge?.getActive?.(),set=m&&bridge.getCurrentSet?.(m);
 const before=set?.rallies?.length??0;
 await win.v121UndoRally?.();
 const now=bridge?.getActive?.(),after=now&&bridge.getCurrentSet?.(now);
 if(!input||input.value.trim()||now!==m||after!==set||(after?.rallies?.length??0)!==before-1)return false;
 const actions=[...(now.liveRally?.actions||[])],codes=actions.map(barCode);
 if(!codes.length||codes.some(c=>!c)||typeof win.scoutDeleteLastAction!=='function')return false;
 for(let i=0;i<actions.length;i++)win.scoutDeleteLastAction();
 input.value=codes.join(' ');input.dispatchEvent(new win.Event('input',{bubbles:true}));input.focus();
 return true;
}
