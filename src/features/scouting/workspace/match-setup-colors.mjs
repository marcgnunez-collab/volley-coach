/** Presentation-only color step; native V119 remains the only match creator. */
export const MATCH_COLORS=Object.freeze([
 ['Marino','#101580'],['Azul','#2463eb'],['Celeste','#4bb8ed'],['Verde','#16803c'],
 ['Amarillo','#f3d02d'],['Naranja','#f07821'],['Rojo','#dd141c'],['Granate','#801d3b'],
 ['Violeta','#6941a5'],['Rosa','#ef80b5'],['Negro','#161b22'],['Blanco','#ffffff'],
 ['Gris','#8e98a3'],['Turquesa','#0d9997'],['Beige','#d9c6a4'],['Lima','#a3cc38']
].map(row=>Object.freeze(row)));
export const MATCH_SIDES=Object.freeze(['ours','opponent']);
const normalize=(color,fallback)=>/^#[0-9a-f]{6}$/i.test(String(color))?String(color).toLowerCase():fallback;
export function matchColorValues(values={}){
 values=values??{};
 return {oursColor:normalize(values.oursColor,'#101580'),opponentColor:normalize(values.opponentColor,'#dd141c')};
}
/** An approval is usable once, and only while invoking the original writer. */
export function createColorApproval(){
 let permitted=false;
 return Object.freeze({
  take(){const result=permitted;permitted=false;return result;},
  run(callback){permitted=true;try{return callback();}finally{permitted=false;}},
  clear(){permitted=false;}
 });
}
export function createMatchColorStage(win,{modal,make,button,field,get,names,contextValid,stale,create}){
 const d=win.document,dialog=make('dialog','','vc-sheet-dialog vc-match-colors');
 dialog.id='vc-match-colors';dialog.setAttribute('aria-labelledby','vc-match-colors-title');
 const title=make('h2','Select a Color');title.id='vc-match-colors-title';
 const body=make('div','','vc-color-body'),cards=make('div','','vc-color-cards');
 const footer=make('footer','','vc-color-foot'),warning=make('p','','vc-color-warning');
 warning.setAttribute('role','status');
 const approval=createColorApproval(),parts={};
 let mode=null,previous=null;
 function values(){return matchColorValues(Object.fromEntries(MATCH_SIDES.map(s=>[s+'Color',parts[s].input.value])));}
 function setValues(data){const next=matchColorValues(data);for(const s of MATCH_SIDES)parts[s].input.value=next[s+'Color'];refresh();}
 function refresh(){
  const data=values(),labels=names();
  for(const s of MATCH_SIDES){
   const p=parts[s],color=data[s+'Color'];p.name.textContent=labels[s]||'—';
   p.shirt.style.backgroundColor=color;p.preview.style.backgroundColor=color;
   p.preview.title='Camiseta: '+color.toUpperCase();p.preview.setAttribute('aria-label',p.preview.title);
   p.hex.textContent=color.toUpperCase();
   for(const b of p.palette.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.colorValue===color));
  }
  warning.textContent=data.oursColor===data.opponentColor?'Los colores coinciden. Elige colores distintos si necesitas diferenciarlos en pista.':'';
 }
 for(const s of MATCH_SIDES){
  const card=make('section','','vc-color-team'),side=make('small',s==='ours'?'LOCAL':'VISITANTE'),name=make('h3');
  card.dataset.side=s;
  const shirt=make('div','','vc-color-shirt'),preview=make('div','','vc-color-preview');
  shirt.setAttribute('aria-hidden','true');preview.setAttribute('role','img');
  const palette=make('div','','vc-color-palette');palette.setAttribute('role','group');palette.setAttribute('aria-label','Paleta '+side.textContent);
  const custom=field('Personalizado',s+'Color','color'),input=get(custom,s+'Color'),hex=make('output','','vc-color-hex');
  input.addEventListener('input',refresh);input.addEventListener('change',refresh);
  for(const [label,color] of MATCH_COLORS){
   const b=button('',()=>{input.value=color;refresh();},'vc-color-swatch');
   b.dataset.colorValue=color;b.title=label+' · '+color.toUpperCase();b.setAttribute('aria-label',b.title);b.style.setProperty('--vc-color',color);palette.append(b);
  }
  custom.append(hex);card.append(side,name,shirt,palette,custom);cards.append(card);
  parts[s]={name,shirt,palette,input,preview,hex};
 }
 function restoreNotes(){
  if(!contextValid()){stale();return false;}
  modal.classList.add('open');return true;
 }
 function closeStage(){mode=null;previous=null;if(dialog.open)dialog.close();}
 function back(){
  if(!mode)return;
  const old=previous;closeStage();if(old)setValues(old);
  if(restoreNotes())modal.querySelector('.primary')?.focus();
 }
 function accept(){
  if(!mode||!dialog.open)return;
  const currentMode=mode;closeStage();
  if(!restoreNotes())return;
  refresh();
  if(currentMode==='create')approval.run(create);
  else modal.querySelector('.primary')?.focus();
 }
 const backButton=button('Atrás',back),acceptButton=button('Aceptar',accept,'vc-yes');
 backButton.id='vc-colors-back';acceptButton.id='vc-colors-accept';footer.append(backButton,acceptButton);
 body.append(make('p','Selecciona las camisetas de los dos equipos.','vc-color-intro'),cards,warning);
 dialog.append(title,body,footer);d.body.append(dialog);
 dialog.addEventListener('cancel',e=>{e.preventDefault();back();});
 dialog.addEventListener('close',()=>{if(!dialog.open&&mode)back();});
 function open(nextMode){
  if(mode||dialog.open||!modal.classList.contains('open'))return false;
  if(!contextValid()){stale();return false;}
  previous=values();mode=nextMode;refresh();
  try{dialog.showModal();modal.classList.remove('open');acceptButton.focus();return true;}
  catch(err){closeStage();throw err;}
 }
 // V21.26.2 · VC1 prototype: each shirt button in Match notes opens a small
 // per-team palette ("Select a color · Camiseta · Local"); picking closes it.
 const picker=make('dialog','','vc-sheet-dialog vc-shirt-picker');picker.id='vc-shirt-picker';picker.setAttribute('aria-labelledby','vc-shirt-picker-title');
 const pickerTitle=make('h2','Select a color');pickerTitle.id='vc-shirt-picker-title';
 const pickerSide=make('p','','vc-shirt-picker-side'),pickerGrid=make('div','','vc-shirt-picker-grid');pickerGrid.setAttribute('role','group');
 const pickerFoot=make('footer','','vc-shirt-picker-foot');let pickerFor=null,pickerReturn=null;
 for(const [label,color] of MATCH_COLORS){
  const b=button('',()=>{if(!pickerFor)return;parts[pickerFor].input.value=color;refresh();closePicker();},'vc-color-swatch');
  b.dataset.colorValue=color;b.title=label+' · '+color.toUpperCase();b.setAttribute('aria-label',b.title);b.style.setProperty('--vc-color',color);pickerGrid.append(b);
 }
 function closePicker(){const back=pickerReturn;pickerFor=null;pickerReturn=null;if(picker.open)picker.close();back?.focus?.({preventScroll:true});}
 pickerFoot.append(button('Cancelar',closePicker));picker.append(pickerTitle,pickerSide,pickerGrid,pickerFoot);d.body.append(picker);
 picker.addEventListener('cancel',e=>{e.preventDefault();closePicker();});
 picker.addEventListener('keydown',e=>e.stopPropagation());
 function pickSide(side,from){
  if(!MATCH_SIDES.includes(side)||picker.open)return false;
  if(!contextValid()){stale();return false;}
  pickerFor=side;pickerReturn=from||null;pickerSide.textContent='Camiseta · '+(side==='ours'?'Local':'Visitante');
  const color=values()[side+'Color'];for(const b of pickerGrid.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.colorValue===color));
  picker.showModal();(pickerGrid.querySelector('[aria-pressed=true]')||pickerGrid.querySelector('button'))?.focus();return true;
 }
 return Object.freeze({
  dialog,picker,pickSide,preview:s=>parts[s].preview,values,refresh,
  reset(data){approval.clear();closeStage();setValues(data);},
  edit(){return open('edit');},
  // Colors are chosen with the shirt buttons, so OK creates the match directly.
  beforeCreate(){approval.clear();closeStage();refresh();return true;}
 });
}
