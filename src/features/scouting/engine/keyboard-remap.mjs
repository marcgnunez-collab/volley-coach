// DV4 §2.6 (pp. 32–35) «Keyboard remapping». Pure model: defaults, validation and
// key matching. Keys are stored by physical position (KeyboardEvent.code), so the
// handbook layout works the same on Spanish, Italian or US keyboards.
export const REMAP_SCHEMA='vc-keyboard-remap/1';
export const REMAP_STORAGE_KEY='vc21280.keyboard-remap';
export const COMMANDS=Object.freeze({
 endLeft:'Fin de rally · punto para la izquierda',endRight:'Fin de rally · punto para la derecha',
 pointPlusLeft:'Puntos + izquierda',pointMinusLeft:'Puntos − izquierda',pointPlusRight:'Puntos + derecha',pointMinusRight:'Puntos − derecha',
 rotPlusLeft:'Rotación + izquierda',rotMinusLeft:'Rotación − izquierda',rotPlusRight:'Rotación + derecha',rotMinusRight:'Rotación − derecha'
});
const SYMBOL_NAMES={'=':'Error','-':'Negativo','/':'Pobre / bloqueado','+':'Positivo','#':'Perfecto / punto','!':'Neutro','a':'Prefijo del equipo visitante','*':'Prefijo del equipo local'};
// Labels of the physical keys on a Spanish keyboard (the handbook shows the Italian ones).
export const KEY_LABELS=Object.freeze({Equal:'¡',Minus:"'",BracketLeft:'`',BracketRight:'+',Backslash:'ç',Semicolon:'ñ',Quote:'´',Backquote:'º',Comma:',',Period:'.',Slash:'-',IntlBackslash:'<',Space:'Espacio'});
const key=(code,mods={})=>({code,ctrl:!!mods.ctrl,alt:!!mods.alt,shift:!!mods.shift});
export function remapDefaults(){
 const sym=(value,code)=>({kind:'symbol',value,key:key(code),description:SYMBOL_NAMES[value]});
 const cmd=(value,code)=>({kind:'command',value,key:key(code),description:COMMANDS[value]});
 return {schema:REMAP_SCHEMA,enabled:true,rows:[
  sym('=','Equal'),sym('-','Minus'),sym('/','BracketLeft'),sym('+','BracketRight'),sym('#','Backslash'),
  sym('a','Backquote'),sym('*','Semicolon'),
  cmd('endRight','Comma'),cmd('endLeft','IntlBackslash'),
  cmd('pointPlusLeft','F2'),cmd('pointMinusLeft','F3'),cmd('pointPlusRight','F6'),cmd('pointMinusRight','F7'),
  cmd('rotPlusLeft','F4'),cmd('rotMinusLeft','F5'),cmd('rotPlusRight','F8'),cmd('rotMinusRight','F9')
 ]};
}
// §2.6.1: preset shortcuts that cannot be reassigned, plus the app's own reserved keys.
export const PRESET_SHORTCUTS=Object.freeze([
 ['Ctrl+A','Deshacer el último fin de rally (con la casilla de código vacía)'],
 ['Ctrl+T','Cerrar todas las ventanas de análisis (también Ctrl+Alt+T)'],
 ['Ctrl+P','Imprimir el análisis abierto'],
 ['Ctrl+U','Actualizar las tablas estadísticas (UPDATE)'],
 ['Ctrl+V','Verificar los códigos (VER) con la casilla de código vacía; si no, pegar'],
 ['Ctrl+R','Buscar en la lista de códigos'],
 ['Ctrl+Espacio','Menú de extensiones del código'],
 ['Alt+1 … Alt+8','Macros'],
 ['F12','Alineación de código con el vídeo (tecla de Sincronizar)'],
 ['Alt+F','Llevar el foco a la pista (entrenamiento, p. 76)']
]);
const RESERVED=new Set(['ctrl+KeyA','ctrl+KeyT','ctrl+alt+KeyT','ctrl+KeyP','ctrl+KeyU','ctrl+KeyV','ctrl+KeyR','ctrl+Space',...[1,2,3,4,5,6,7,8].map(n=>'alt+Digit'+n),'alt+KeyF']);
const NAVIGATION=new Set(['Enter','NumpadEnter','Tab','Escape','Backspace','Delete','Insert','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown']);
export function keyId(k){return [k.ctrl&&'ctrl',k.alt&&'alt',k.shift&&'shift',k.code].filter(Boolean).join('+');}
export function keyLabel(k){
 const c=k.code,base=KEY_LABELS[c]||(/^Key[A-Z]$/.test(c)?c.slice(3):/^Digit\d$/.test(c)?c.slice(5):/^Numpad/.test(c)?'Num '+c.slice(6):c);
 return [k.ctrl&&'Ctrl',k.alt&&'Alt',k.shift&&'Mayús',base].filter(Boolean).join('+');
}
const codeText=v=>typeof v==='string'&&/^[A-Za-z0-9*#+!\-/=.~:;]{1,24}$/.test(v);
/** Returns a clean table or {error}. syncKey is the alignment key from Sincronizar. */
export function validateRemap(value,{syncKey='F12'}={}){
 if(value===undefined||value===null)return remapDefaults();
 if(value?.schema!==REMAP_SCHEMA||typeof value.enabled!=='boolean'||!Array.isArray(value.rows)||value.rows.length>120)return {error:'La tabla del teclado no es válida.'};
 const rows=[],seen=new Map();
 for(const [i,row] of value.rows.entries()){
  const k=row?.key,line=`Fila ${i+1}: `;
  if(!k||typeof k.code!=='string'||!/^[A-Za-z0-9]{1,24}$/.test(k.code))return {error:line+'elige una tecla.'};
  const clean={kind:row.kind,value:row.value,key:key(k.code,k),description:String(row.description??'').slice(0,80)};
  if(clean.kind==='command'){if(!Object.hasOwn(COMMANDS,clean.value))return {error:line+'comando desconocido.'};}
  else if(clean.kind==='symbol'){if(!codeText(clean.value))return {error:line+'el código solo admite letras, números y símbolos de scouting.'};
   // N.B. p. 34: only End Rally, Score and Rotation accept key combinations; one symbol, one key.
   if(clean.value.length===1&&(clean.key.ctrl||clean.key.alt))return {error:line+'un símbolo suelto se asigna a una sola tecla, sin Ctrl ni Alt.'};}
  else return {error:line+'tipo de fila desconocido.'};
  if(NAVIGATION.has(clean.key.code))return {error:line+keyLabel(clean.key)+' está reservada para escribir y moverse por el código.'};
  const id=keyId(clean.key);
  if(RESERVED.has(id)||(!clean.key.ctrl&&!clean.key.alt&&!clean.key.shift&&clean.key.code===syncKey))return {error:line+keyLabel(clean.key)+' es un atajo fijo del programa.'};
  if(seen.has(id))return {error:`${line}${keyLabel(clean.key)} ya se usa en la fila ${seen.get(id)+1}. No uses la misma tecla para dos órdenes.`};
  seen.set(id,i);rows.push(clean);
 }
 return {schema:REMAP_SCHEMA,enabled:value.enabled,rows};
}
export function eventKey(e){return key(e.code,{ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey});}
export function findRow(table,e){
 if(!table?.enabled||e.metaKey||e.isComposing)return null;
 const id=keyId(eventKey(e));return table.rows.find(r=>keyId(r.key)===id)||null;
}
/** Text insertion at the caret; returns the new value and caret. */
export function insertAt(value,start,end,text){const v=String(value??'');return {value:v.slice(0,start)+text+v.slice(end),caret:start+text.length};}
/** Preset shortcut for an event, or null. codeEmpty: the scouting code box is empty or not focused. */
export function presetFor(e,codeEmpty){
 if(!e.ctrlKey||e.metaKey||e.shiftKey)return null;
 const c=e.code;
 if(c==='KeyT')return 'closeAnalysis';
 if(e.altKey)return null;
 if(c==='KeyA'&&codeEmpty)return 'undoRally';
 if(c==='KeyV'&&codeEmpty)return 'verify';
 return {KeyP:'print',KeyU:'update',KeyR:'search'}[c]||null;
}
