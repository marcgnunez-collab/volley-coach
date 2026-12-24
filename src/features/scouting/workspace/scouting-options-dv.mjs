import {advancedDefaults,verificationDefaults} from '../engine/scouting-settings.mjs';

/** DV4 §2.5.2, §2.5.3 and §2.5.7 (pp. 28, 29 and 32): the three tabs laid out
 * with the frames, option buttons and check boxes of the handbook windows.
 * Existing controls keep their ids; option buttons mirror the hidden selects. */
const css=`
#vc217-code-dialog label.vc21278-radio:has(input),#vc217-code-dialog label.vc21278-check:has(input){display:flex!important;flex-direction:row!important;align-items:center;justify-content:flex-start!important;gap:8px;margin:5px 0}
#vc217-code-dialog .vc21278-radio input,#vc217-code-dialog .vc21278-check input{width:17px!important;height:17px;margin:0;flex:none}
#vc217-code-dialog .vc21278-note{color:#c9c9c9;font-size:12px;margin:4px 0 0}
#vc217-code-dialog .vc21278-sub{display:flex;gap:16px;flex-wrap:wrap;margin:4px 0 0 24px}
#vc217-code-dialog .vc21278-hidden{display:none!important}
#vc217-code-dialog .vc21278-indent{margin-left:24px}
`;
export function dvOptionTabs({el,group,columns,dirty,profile}){
 let seq=0;
 function check(title,input){
  const box=input||el('input','',{type:'checkbox'});
  const label=el('label','',{class:'vc21278-check'});label.append(box,el('span',title));
  if(!input)box.addEventListener('change',dirty);
  return {label,input:box};
 }
 function radios(values,onChange){
  const name='vc21278-r'+(++seq),inputs={};
  const nodes=values.map(([value,title])=>{
   const input=el('input','',{type:'radio',name,value});inputs[value]=input;
   input.addEventListener('change',()=>{if(input.checked){onChange?.(value);dirty();}});
   const label=el('label','',{class:'vc21278-radio'});label.append(input,el('span',title));return label;
  });
  return {nodes,set:v=>{for(const [k,i] of Object.entries(inputs))i.checked=k===v;},get:()=>Object.entries(inputs).find(([,i])=>i.checked)?.[0]};
 }
 // A radio group that drives an existing hidden select (kept for compatibility).
 function mirror(select,values){
  const r=radios(values,v=>{select.value=v;select.dispatchEvent(new select.ownerDocument.defaultView.Event('change',{bubbles:true}));});
  const sync=()=>r.set(select.value);select.addEventListener('change',sync);sync();
  return {...r,sync};
 }
 const note=text=>el('p',text,{class:'vc21278-note'});
 return {css,check,radios,mirror,note,
  general({serveOrigin,twoHands,cursor,autoServe,autoSet,autoSub}){
   const block=radios([['none','Sin información de bloqueo'],['1','Bloqueo de 1 jugador'],['2','Bloqueo de 2 jugadores']]);
   block.set(profile.normalization.blockInfo||'none');
   const normalization=group('Normalización',check('Saque: registrar la zona de origen',serveOrigin).label,check('Colocación: añadir siempre «dos manos»',twoHands).label,...block.nodes);
   const coneChecks={left:check('Desde zona 4/5'),right:check('Desde zona 2/1'),center:check('Desde el centro')};
   const setCones=c=>{for(const k of Object.keys(coneChecks))coneChecks[k].input.checked=!!c?.[k];};setCones(profile.normalization.attackCones);
   const cones=group('Dirección del ataque por conos',...Object.values(coneChecks).map(c=>c.label),note('Marca desde qué zonas de inicio el número de llegada del ataque es un cono (1–8) en vez de una zona. Ejemplo: 12A#.4>3 se guarda como 12A#.4>C3.'));
   const subs=group('Sustituciones',check('Sugerir la sustitución del primer jugador',autoSub).label,note('La sugerencia se calcula según las sustituciones hechas en los sets anteriores.'));
   const cursorRadios=mirror(cursor,[['end','Cursor al final del código'],['effect','Cursor en el símbolo de efecto'],['native','Sin mover el cursor']]);
   const compound=check('Modificación automática de código compuesto');
   const pairs=el('div','',{class:'vc21278-sub'}),pairChecks={};
   for(const [k,t] of [['AB','Ata/Blo'],['AD','Ata/Def'],['SR','Saq/Rec']]){const c=check(t);pairChecks[k]=c.input;pairs.append(c.label);}
   const setAuto=a=>{const v={enabled:false,AB:true,AD:true,SR:true,...a};compound.input.checked=v.enabled;for(const k of Object.keys(pairChecks)){pairChecks[k].checked=v[k];pairChecks[k].disabled=!v.enabled;}};
   compound.input.addEventListener('change',()=>{for(const i of Object.values(pairChecks))i.disabled=!compound.input.checked;});setAuto(profile.normalization.compoundAuto);
   const modify=group('Modificar código',...cursorRadios.nodes,compound.label,pairs,note('En el editor de la lista, el código vinculado se corrige solo cuando la tabla de compuestos da una única equivalencia.'));
   const serve=mirror(autoServe,[['off','No'],['serve','Dorsal + código de saque'],['number','Solo dorsal (*)']]);
   const serveBox=group('Saque automático',...serve.nodes,note('(*) Recomendado para sincronizar con el vídeo.'));
   const setCheck=el('input','',{type:'checkbox',id:'vc21278-auto-set'});
   const syncSet=()=>{setCheck.checked=autoSet.value==='x';};autoSet.addEventListener('change',syncSet);syncSet();
   setCheck.addEventListener('change',()=>{autoSet.value=setCheck.checked?'x':'off';autoSet.dispatchEvent(new autoSet.ownerDocument.defaultView.Event('change',{bubbles:true}));});
   const setBox=group('Colocación automática',check('Colocación automática',setCheck).label);
   const hidden=el('div','',{class:'vc21278-hidden','aria-hidden':'true'});hidden.append(cursor,autoServe,autoSet);
   const left=el('div'),right=el('div');left.append(normalization,cones,subs);right.append(modify,serveBox,setBox);
   return {node:columns(left,right),hidden,blockInfo:()=>block.get()||'none',attackCones:()=>({left:coneChecks.left.input.checked,right:coneChecks.right.input.checked,center:coneChecks.center.input.checked}),compoundAuto:()=>({enabled:compound.input.checked,AB:pairChecks.AB.checked,AD:pairChecks.AD.checked,SR:pairChecks.SR.checked}),load(p){setAuto(p.normalization.compoundAuto);block.set(p.normalization.blockInfo||'none');setCones(p.normalization.attackCones);cursorRadios.sync();serve.sync();syncSet();}};
  },
  advanced({syncKey,rebuild}){
   const a={...advancedDefaults(),...profile.advanced};
   const lineup=check('Usar la alineación automática cuando no se usa el comando LINEUP');lineup.input.id='vc21278-auto-lineup';
   const mode=radios([['ask','Pedir el dorsal con un mensaje'],['manual','El dorsal se escribirá a mano']]);
   const lineupBox=group('Alineación automática',lineup.label,el('p','Tras un side-out, cuando el jugador no está en la posición de saque:'),...mode.nodes,rebuild,note('La petición tras cada side-out llega con la ventana de control del partido (pp. 62–64). Ahora puedes reconstruirla a mano.'));
   const ext=check('Extensiones del código en la ventana de comandos');ext.input.id='vc21278-extensions';
   const other=el('select','',{id:'vc21278-extension-other','aria-label':'Otra tecla para el menú de extensiones'});for(let i=1;i<=12;i++)other.append(el('option','F'+i));other.addEventListener('change',dirty);
   const key=radios([['ctrlspace','Ctrl + Espacio'],['popup','Menú emergente (clic derecho)'],['other','Otra:']]);
   key.nodes[2].append(other);
   const extBox=group('Extendido',ext.label,el('p','Tecla para abrir el menú de extensiones:'),...key.nodes);
   const video=el('select','',{id:'vc21278-video-key','aria-label':'Tecla de alineación de código'});for(let i=1;i<=12;i++)video.append(el('option','F'+i));
   const syncVideo=()=>{video.value=syncKey.value;};syncKey.addEventListener('change',syncVideo);syncKey.addEventListener('input',syncVideo);
   video.addEventListener('change',()=>{syncKey.value=video.value;syncKey.dispatchEvent(new syncKey.ownerDocument.defaultView.Event('input',{bubbles:true}));});
   const videoLabel=el('label','Tecla para «Alineación de código»',{class:'option'});videoLabel.append(video);
   const videoBox=group('Vídeo',videoLabel);
   const right=el('div');right.append(extBox,videoBox);
   function load(p){const v={...advancedDefaults(),...p.advanced};lineup.input.checked=v.autoLineup;mode.set(v.lineupMode);ext.input.checked=v.extensions;key.set(v.extensionKey);other.value=v.extensionOther;syncVideo();}
   load({advanced:a});
   return {node:columns(lineupBox,right),load,read:()=>({autoLineup:lineup.input.checked,lineupMode:mode.get()||'ask',extensions:ext.input.checked,extensionKey:key.get()||'ctrlspace',extensionOther:other.value})};
  },
  verification(){
   const items=[['point','Comprobar la coherencia del punto'],['receptionSlash','Comprobar la coherencia de R/'],['attackZone','Comprobar la coherencia de la zona de ataque'],['block','Comprobar la coherencia del bloqueo'],['score','Comprobar la progresión del marcador'],['combination','Comprobar la combinación de ataque'],['liberoServe','El líbero puede sacar'],['automatic','Aplicar la verificación automática de datos']];
   const boxes={},nodes=[];
   for(const [k,t] of items){const c=check(t);c.input.id='vc21278-verify-'+k;boxes[k]=c.input;nodes.push(c.label);if(k==='receptionSlash')nodes.push(el('p','(solo si / es un símbolo de error)',{class:'vc21278-note vc21278-indent'}));}
   function load(p){const v={...verificationDefaults(),...p.verification};for(const [k,b] of Object.entries(boxes))b.checked=v[k];}
   load(profile);
   return {node:group('Verificación de datos',...nodes),load,read:()=>Object.fromEntries(Object.entries(boxes).map(([k,b])=>[k,b.checked]))};
  }
 };
}
