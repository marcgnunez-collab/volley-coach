'use strict';
// V21.28.0: DV4 §2.6 keyboard remapping (pp. 32–35).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const model=()=>import('../../src/features/scouting/engine/keyboard-remap.mjs');
const ev=(code,m={})=>({code,ctrlKey:!!m.ctrl,altKey:!!m.alt,shiftKey:!!m.shift,metaKey:false,isComposing:false});

test('defaults follow the handbook tables by physical key',async()=>{
 const {remapDefaults,validateRemap,findRow,keyLabel}=await model();
 const t=remapDefaults();assert.deepEqual(validateRemap(t),t);
 const value=code=>findRow(t,ev(code))?.value;
 assert.deepEqual(['Equal','Minus','BracketLeft','BracketRight','Backslash','Backquote','Semicolon'].map(value),['=','-','/','+','#','a','*']);
 assert.deepEqual(['Comma','IntlBackslash','F2','F3','F6','F7','F4','F5','F8','F9'].map(value),['endRight','endLeft','pointPlusLeft','pointMinusLeft','pointPlusRight','pointMinusRight','rotPlusLeft','rotMinusLeft','rotPlusRight','rotMinusRight']);
 assert.equal(findRow(t,ev('Equal',{shift:true})),null);assert.equal(findRow({...t,enabled:false},ev('Equal')),null);
 assert.equal(keyLabel({code:'Semicolon',ctrl:true}),'Ctrl+ñ');assert.equal(keyLabel({code:'KeyK',alt:true,shift:true}),'Alt+Mayús+K');
});
test('validation rejects repeated, reserved and combined single-symbol keys',async()=>{
 const {remapDefaults,validateRemap}=await model();
 const add=row=>{const t=remapDefaults();t.rows.push(row);return validateRemap(t);};
 assert.match(add({kind:'symbol',value:'!',key:{code:'Comma'}}).error,/ya se usa en la fila 8/);
 assert.match(add({kind:'symbol',value:'!',key:{code:'KeyV',ctrl:true}}).error,/sola tecla/);
 assert.match(add({kind:'symbol',value:'7AH#',key:{code:'KeyV',ctrl:true}}).error,/atajo fijo/);
 assert.match(add({kind:'symbol',value:'!',key:{code:'F12'}}).error,/atajo fijo/);
 assert.ok(validateRemap({...remapDefaults(),rows:[...remapDefaults().rows,{kind:'symbol',value:'!',key:{code:'F12'}}]},{syncKey:'F11'}).rows);
 assert.match(add({kind:'symbol',value:'!',key:{code:'Enter'}}).error,/reservada/);
 assert.match(add({kind:'command',value:'boom',key:{code:'KeyQ',ctrl:true}}).error,/desconocido/);
 assert.match(add({kind:'symbol',value:'<b>',key:{code:'KeyQ'}}).error,/solo admite/);
 const ok=add({kind:'symbol',value:'12AQ#',key:{code:'KeyQ',alt:true},description:'Dorsal 12 ataque'});assert.equal(ok.rows.at(-1).value,'12AQ#');
 assert.equal(add({kind:'command',value:'endLeft',key:{code:'Space',ctrl:true,shift:true}}).rows.at(-1).key.shift,true);
 assert.deepEqual(validateRemap(undefined),remapDefaults());assert.ok(validateRemap({schema:'x'}).error);
});
test('preset shortcuts and caret insertion',async()=>{
 const {presetFor,insertAt}=await model();
 assert.equal(presetFor(ev('KeyA',{ctrl:true}),true),'undoRally');assert.equal(presetFor(ev('KeyA',{ctrl:true}),false),null);
 assert.equal(presetFor(ev('KeyV',{ctrl:true}),true),'verify');assert.equal(presetFor(ev('KeyV',{ctrl:true}),false),null);
 assert.equal(presetFor(ev('KeyT',{ctrl:true,alt:true}),false),'closeAnalysis');
 assert.deepEqual(['KeyP','KeyU','KeyR'].map(c=>presetFor(ev(c,{ctrl:true}),false)),['print','update','search']);
 assert.equal(presetFor(ev('KeyU'),true),null);
 assert.deepEqual(insertAt('7AH',3,3,'#'),{value:'7AH#',caret:4});assert.deepEqual(insertAt('7AH+',3,4,'#'),{value:'7AH#',caret:4});
});
test('the key handler writes symbols into the code box and routes commands to native buttons',async()=>{
 const {installKeyboardRemap}=await import('../../src/features/scouting/workspace/keyboard-remap-panel.mjs');
 const listeners=[],calls=[],store=new Map();
 const input={id:'v800-code',value:'7AH',selectionStart:3,selectionEnd:3,setSelectionRange(a){this.selectionStart=this.selectionEnd=a;},dispatchEvent:e=>calls.push(['input',e.type]),closest:()=>null};
 const court={dataset:{vcLeft:'opponent'}},mode={classList:{contains:c=>c==='active'}};
 const m={id:1,currentSet:1,sets:[{number:1,rallies:[{winner:'ours'}]}]};
 const doc={addEventListener:(t,f)=>listeners.push(f),getElementById:id=>({'scout-match-mode':mode,'vc2171-dual-court':court})[id]||null,querySelector:()=>null};
 const win={document:doc,Event:class{constructor(t){this.type=t;}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  VC_SCOUT_VIDEO_BRIDGE:{getActive:()=>m},v121AwardPoint:s=>calls.push(['point',s]),v121UndoRally:()=>calls.push(['undo']),
  scoutRotate:d=>calls.push(['rot-ours',d]),scoutRotateOpponent:d=>calls.push(['rot-opp',d]),
  VC_PRO_SCOUTING_WORKSPACE_2023:{runAction:a=>{calls.push(['action',a]);return true;}},alert:t=>calls.push(['notice',t])};
 installKeyboardRemap(win,{notice:win.alert});
 const press=(code,target=input,mods={})=>{const e={...ev(code,mods),target,repeat:false,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},stopImmediatePropagation(){}};listeners[0](e);return e;};
 assert.ok(press('Backslash').defaultPrevented);assert.equal(input.value,'7AH#');assert.equal(input.selectionStart,4);
 press('Comma');press('IntlBackslash');press('F8');press('F5');press('F3');press('F7');
 input.value='';press('KeyV',input,{ctrl:true});press('KeyA',input,{ctrl:true});
 assert.deepEqual(calls.filter(c=>c[0]!=='input'),[['point','ours'],['point','opponent'],['rot-ours',1],['rot-opp',-1],['notice','El último punto no fue de ese equipo. Para corregirlo usa el editor de rallies.'],['undo'],['action','verify'],['undo']]);
 // A typed character outside the code box is left alone.
 const other={id:'x',value:'',closest:()=>({})};assert.equal(press('Backslash',other).defaultPrevented,false);
});
test('the window offers the handbook columns, Add and the preset list',()=>{
 const ui=fs.readFileSync('src/features/scouting/workspace/keyboard-remap-panel.mjs','utf8');
 for(const s of ["'Reasignación del teclado'","'Código'","'Tecla'","'Descripción'","'Añadir'","PRESET_SHORTCUTS"])assert.ok(ui.includes(s),s);
 assert.match(fs.readFileSync('src/features/scouting/workspace/pro-console.mjs','utf8'),/keyboardRemap\.open\(\)/);
});
