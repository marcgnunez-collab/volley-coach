'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../../215-vc2023-professional-scouting-workspace.js'),api=require(file);
const preferences={shortcut:'alt-v',rules:{S:{type:'Q',grade:'+'},A:{type:'H',grade:'#'},R:{type:'invalid',grade:'-'},B:{type:'Q',grade:'xx'}}};
function fixture(){return {id:'1',set:'2',canChange:true,ours:[{pos:'p1',id:'101',base:'101',number:'6',observed:true},{pos:'p2',id:'102',base:'102',number:'4',observed:true}],opponent:[{pos:'p3',id:'#8 A',base:'#8 A',number:'8',observed:true}],bench:[{id:'110',number:'7',libero:false},{id:'111',number:'9',libero:true}]};}
test('keyboard defaults are opt-in, validated, and normalized independently by skill',()=>{const p=api.normalizeKeyboard(preferences);assert.equal(p.shortcut,'alt-v');assert.deepEqual(p.rules.S,{type:'Q',grade:'+'});assert.deepEqual(p.rules.R,{type:'',grade:'-'});assert.equal(p.rules.B.grade,'');assert.equal(api.normalizeKeyboard().rules.A.grade,'');assert.equal(api.normalizeKeyboard({shortcut:'unknown'}).shortcut,'ctrl-space');});
test('completion preserves the team and explicit hit type and only affects simple unfinished drafts',()=>{assert.equal(api.completeDraft('a12S',preferences),'a12SQ+');assert.equal(api.completeDraft('*7AM',preferences),'*7AM#');assert.equal(api.completeDraft('6R',preferences),'6R-');assert.equal(api.completeDraft('07A',preferences),'07AH#');assert.equal(api.completeDraft('7A',{}),null);for(const code of ['7A#','7AH#41B','7X5','K1','7SQ.12#','0A','7A 8R',' 7A','7AX','C6.7'])assert.equal(api.completeDraft(code,preferences),null,code);});
test('documented command syntax and invalid forms are distinct from scout contacts',()=>{assert.deepEqual(api.parseMatchCommand('aC8.12'),{kind:'sub',side:'opponent',out:8,incoming:12});assert.deepEqual(api.parseMatchCommand('C6.7'),{kind:'sub',side:'ours',out:6,incoming:7});assert.deepEqual(api.parseMatchCommand('aT'),{kind:'timeout',side:'opponent'});assert.deepEqual(api.parseMatchCommand('T'),{kind:'timeout',side:'ours'});assert.equal(api.parseMatchCommand('LINEUP').kind,'lineup');assert.equal(api.parseMatchCommand('aLIST').kind,'control');assert.deepEqual(api.parseMatchCommand('P5'),{kind:'setter',side:'ours',number:5});for(const code of ['S','aS'])assert.equal(api.parseMatchCommand(code).kind,'serve');for(const code of ['P0','S1','aSS','C6.7 6.2','C6.6','C0.7','C6.100','7A#','C6.7;T','a12S#','T2'])assert.equal(api.parseMatchCommand(code),null,code);});
test('substitution prefill requires a unique observed rotational player and known eligible own bench player',()=>{const s=fixture(),before=JSON.stringify(s),c=api.parseMatchCommand('C6.7');assert.deepEqual(api.substitutionTarget(s,c),{side:'ours',pos:'p1',incomingId:'110',incoming:7});assert.equal(JSON.stringify(s),before);for(const raw of ['C6.9','C6.4','C6.99','C5.7'])assert.equal(api.substitutionTarget(s,api.parseMatchCommand(raw)),null);assert.equal(api.substitutionTarget({...s,canChange:false},c),null);assert.equal(api.substitutionTarget({...s,ours:s.ours.map(x=>({...x,isLib:true}))},c),null);assert.equal(api.substitutionTarget({...s,bench:[...s.bench,{id:'112',number:7}]},c),null);assert.equal(api.substitutionTarget({...s,ours:[...s.ours,{...s.ours[0],pos:'p4'}]},c),null);assert.equal(api.substitutionTarget(s,api.parseMatchCommand('aC8.12')).pos,'p3');});
test('timeout and alignment require safe live state; list remains read-only; unsupported commands fail',()=>{const s=fixture();assert.ok(api.commandPreview('T',s).label.includes('propio'));assert.ok(api.commandPreview('aT',s).label.includes('rival'));assert.ok(api.commandPreview('C6.7',s).label.includes('P1'));assert.ok(api.commandPreview('C6.7',{...s,canChange:false}).error);assert.ok(api.commandPreview('LINEUP',{...s,canChange:false}).error);assert.ok(api.commandPreview('aLIST',{...s,canChange:false}).label);assert.ok(api.commandPreview('P5',s).error);});
test('command suggestion filters, keyboard controls, and safe original writer boundaries',()=>{assert.deepEqual(api.commandOptions('a').map(x=>x[0]),['ALIST','AP','AS','AT','AC']);assert.deepEqual(api.commandOptions('aC8.12').map(x=>x[0]),['AC']);const html=api.keyboardMarkup(api.normalizeKeyboard(preferences));assert.match(html,/vc219-grade-S/);assert.match(html,/Ctrl \+ Espacio/);assert.ok(api.MENUS[1].items.some(x=>x[0]==='keyboard'));const src=fs.readFileSync(file,'utf8');const added=src.slice(src.indexOf('// VC219:'),src.indexOf(' function runAction(id)'));assert.doesNotMatch(added,/v120SaveEvent|scoutAwardPoint|scoutAddCode|\.click\(\).*Guardar/);/* V21.52.0: Enter records a substitution (DV4 p. 73), only through the native writer. */assert.deepEqual(added.match(/v120SaveChange[^;]*/g),["v120SaveChange')"]);assert.match(added,/keyboardPreviewKey!==commandContextKey/);assert.match(added,/stopImmediatePropagation/);assert.match(added,/dispatchEvent\(new root.Event\('input'/);});

test('§4.6 command catalogue and argument boundaries',()=>{
 assert.deepEqual(api.commandOptions('').map(([k])=>k),'NOTES LIST ALIST LINEUP INV ROT UPDATE VER REPORT STOP END P AP S AS T AT C AC'.split(' '));
 for(const code of ['NOTES','LIST','aLIST','LINEUP','INV','ROT','UPDATE','VER','REPORT','STOP','END','P4','aP10','S','aS','T','aT','C15.8','ac03.08']){
  assert.ok(api.parseMatchCommand(code.toLowerCase()),code);
 }
 for(const code of ['REPORT0','REPORT6','REPORT12','aP','aP000','P100','C6.7 6.2','C6:7','a12S#','T;END','3SH+16','aT2','P2.3','REPORT-1']){
  assert.equal(api.parseMatchCommand(code),null,code);
 }
 const s={...fixture(),sets:[1,2],initial:true};
 assert.equal(api.commandPreview('report2',s).command.set,2);
 assert.ok(api.commandPreview('REPORT3',s).error);
 assert.equal(api.commandPreview('ap8',s).target.pos,'p3');
 assert.ok(api.commandPreview('S',{...s,initial:false}).error);
 for(const cmd of ['S','aS','P6','aP8','C6.7','T','END','NOTES','STOP','LINEUP']){
  assert.ok(api.commandPreview(cmd,{...s,imported:true}).error,cmd);
 }
});
test('§4.6 return suggestions use recorded pairs for the selected side only',()=>{
 const s=fixture();
 // OpenVolley example_data.dvw stores the away pair as ac03:08 and ac08:03.
 const away={team:'opponent',outLabel:'#3 Rival',inLabel:'#8 A'};
 s.changes=[away,{team:'ours',outPlayerId:110,inPlayerId:101}];
 assert.equal(api.returnChange('ac8.',s),'aC8.3');
 assert.equal(api.returnChange('C6.',s),'C6.7');
 assert.equal(api.returnChange('C8.',s),'');
 assert.equal(api.returnChange('C6.',{...s,canChange:false}),'');
 assert.equal(api.returnChange('C6.',{...s,bench:[]}),'');
 assert.equal(api.returnChange('C6.',{...s,changes:[]}), '');
 s.changes.push({...away,outLabel:'#8',inLabel:'#3'});
 assert.equal(api.returnChange('aC8.',s),'');
});
test('§4.6 starting positions use recorded sets, with escaped names and no inferred starting six',()=>{
 const m={sets:[{number:1},{number:2}],workflow:{setLineups:{1:{baseLineup:{ours:{p3:101},opponent:{p6:'#7 <img>'}}}}}};
 const table=api.initialPositions(m,'ours',[{id:101,number:4,name:'<script>'}]);
 assert.match(table,/&lt;script&gt;/);assert.match(table,/<td>P3<\/td><td>—<\/td>/);
 assert.doesNotMatch(api.initialPositions(m,'opponent',[]),/<img>/);
});
