'use strict';
// V21.27.7 (block 2 finish): DV4 pp. 28, 29 and 32 — Scouting general, Scouting avanzado, Verificación de datos.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const settings=()=>import('../../src/features/scouting/engine/scouting-settings.mjs');
const norm=()=>import('../../src/features/scouting/engine/code-normalization.mjs');
const verify=()=>import('../../src/features/scouting/engine/rally-verification.mjs');

test('old profiles read the handbook defaults for the new frames',async()=>{
 const {settingsDefaults,validateSettings}=await settings();
 const old=settingsDefaults();delete old.advanced;delete old.verification;delete old.normalization.blockInfo;
 const v=validateSettings(old);
 assert.deepEqual(v.advanced,{autoLineup:false,lineupMode:'ask',extensions:true,extensionKey:'ctrlspace',extensionOther:'F2'});
 assert.deepEqual(v.verification,{point:true,receptionSlash:false,attackZone:false,block:true,score:true,combination:true,liberoServe:false,automatic:true});
 assert.equal(v.normalization.blockInfo,'none');
 for(const damage of [p=>p.advanced.lineupMode='x',p=>p.advanced.extensionKey='alt',p=>p.advanced.extensionOther='Enter',p=>p.advanced.extensions=1,p=>p.verification.score='yes',p=>p.verification=null,p=>p.normalization.blockInfo='3']){
  const p=settingsDefaults();damage(p);assert.equal(validateSettings(p),null);
 }
});
test('block information fills the blockers digit of set codes only when empty',async()=>{
 const {normalizeConfiguredDraft:n}=await norm(),p={serveOrigin:false,twoHands:false,editCursor:'native',blockInfo:'2'};
 assert.equal(n('7EH#',undefined,p,false).code,'*07EH#~~~~~~~2~');
 assert.equal(n('7EH#',undefined,{...p,twoHands:true},false).code,'*07EH#~~~~~~22~');
 assert.equal(n('7EH#~~~41B~1~',undefined,p,false).code,'7EH#~~~41B~1~');
 assert.equal(n('7EH#',undefined,{...p,blockInfo:'none'},false).code,'7EH#');
 assert.equal(n('7AH#',undefined,p,false).code,'7AH#');
});
test('verification check boxes switch the matching checks',async()=>{
 const {verificationRules}=await verify();
 const lineup={ours:{p1:'a',p2:'b',p3:'c',p4:'d',p5:'e',p6:'f'}},r={lineupBefore:lineup,actions:[]};
 const all={point:true,receptionSlash:true,attackZone:true,block:true,score:true,combination:true,liberoServe:false,automatic:true};
 const back={team:'ours',skill:'A',playerId:'a',startZone:'4',evaluation:'#'};
 assert.equal(verificationRules(null,undefined,all).contactIssues(r,back,null)[0].kind,'zone');
 assert.equal(verificationRules(null,undefined,{...all,attackZone:false}).contactIssues(r,back,null).length,0);
 const block={team:'ours',skill:'B',playerId:'a',evaluation:'+'};
 assert.equal(verificationRules(null,undefined,all).contactIssues(r,block,null).length,1);
 assert.equal(verificationRules(null,undefined,{...all,block:false}).contactIssues(r,block,null).length,0);
 const combos=()=>[{code:'X5',zone:'4',type:'H'}];
 const ctx={combinations:combos,liberos:['f']};
 const combo={team:'ours',skill:'A',playerId:'d',startZone:'2',attackCombo:'X5',evaluation:'#'};
 assert.match(verificationRules(null,undefined,all,ctx).contactIssues(r,combo,null)[0].message,/zona 4/);
 assert.match(verificationRules(null,undefined,all,ctx).contactIssues(r,{...combo,attackCombo:'ZZ'},null)[0].message,/no está/);
 assert.equal(verificationRules(null,undefined,{...all,combination:false},ctx).contactIssues(r,combo,null).length,0);
 const serve={team:'ours',skill:'S',playerId:'f',evaluation:'+'};
 assert.ok(verificationRules(null,undefined,all,ctx).contactIssues(r,serve,null).some(x=>/líbero/.test(x.message)));
 assert.ok(!verificationRules(null,undefined,{...all,liberoServe:true},ctx).contactIssues(r,serve,null).some(x=>/líbero/.test(x.message)));
 const rec={team:'ours',skill:'R',evaluation:'/'},rally={...r,actions:[{team:'opponent',skill:'S',evaluation:'+'},rec,{team:'ours',skill:'E',evaluation:'#'}]};
 assert.ok(verificationRules(null,undefined,all).contactIssues(rally,rec,null).some(x=>/R\//.test(x.message)));
 assert.ok(!verificationRules(null,undefined,{...all,receptionSlash:false}).contactIssues(rally,rec,null).some(x=>/R\//.test(x.message)));
 const off=verificationRules(null,undefined,{...all,point:false,score:false});
 assert.equal(off.terminal({team:'ours',skill:'A',evaluation:'#'}),null);
 assert.equal(off.accept({kind:'score'}),false);assert.equal(off.accept({kind:'result'}),false);assert.equal(off.accept({kind:'linked'}),true);
 assert.equal(verificationRules(null).accept({kind:'score'}),true);assert.equal(verificationRules(null).automatic,true);
});
test('the dialog lays out the handbook frames and wires every option',()=>{
 const ui=fs.readFileSync('src/features/scouting/workspace/scouting-options-dv.mjs','utf8'),pc=fs.readFileSync('src/features/scouting/workspace/pro-console.mjs','utf8');
 for(const frame of ['Normalización','Sustituciones','Modificar código','Saque automático','Colocación automática','Alineación automática','Extendido','Vídeo','Verificación de datos'])assert.ok(ui.includes(`'${frame}'`),frame);
 for(const caption of ['Sin información de bloqueo','Cursor en el símbolo de efecto','Solo dorsal (*)','Ctrl + Espacio','Menú emergente','El líbero puede sacar','Aplicar la verificación automática de datos'])assert.ok(ui.includes(caption),caption);
 assert.match(pc,/advanced:advanced\.read\(\),verification:verification\.read\(\)/);
 assert.match(pc,/addEventListener\('contextmenu'/);assert.match(pc,/vc21278-auto-verify/);
 const audit=fs.readFileSync('215-vc2023-professional-scouting-workspace.js','utf8');assert.match(audit,/rules\.accept\(x\)/);
});
