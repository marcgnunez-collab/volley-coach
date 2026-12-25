// V21.39.0 · DV4 p. 57: per starting side, attack landing digit as cone or zone.
const {test}=require('node:test');
const assert=require('node:assert/strict');
test('cone preference rewrites only matching attack codes',async()=>{
 const n=await import('../../src/features/scouting/engine/code-normalization.mjs');
 const {settingsDefaults}=await import('../../src/features/scouting/engine/scouting-settings.mjs');
 const cfg=settingsDefaults().draft,prefs={...n.normalizationDefaults(),attackCones:{left:true,right:false,center:true}};
 const c=x=>n.normalizeConfiguredDraft(x,cfg,prefs,true).code;
 assert.equal(c('12A#.4>3'),'12A#.4>C3');assert.equal(c('R7A=.3>8'),'R7A=.3>C8');
 assert.equal(c('12A#.2>3'),'12A#.2>3');assert.equal(c('12A#.4>3B'),'12A#.4>3B');assert.equal(c('12A#.4>9'),'12A#.4>9');assert.equal(c('12S#.4>3'),'12S#.4>3');
 assert.equal(n.normalizeConfiguredDraft('12A#.4>3',cfg,n.normalizationDefaults(),true).code,'12A#.4>3');
 assert.equal(n.coneGroup('5'),'left');assert.equal(n.coneGroup('1'),'right');assert.equal(n.coneGroup('6'),'center');
 assert.equal(n.validateNormalization({serveOrigin:false,twoHands:false,editCursor:'native',attackCones:{left:'x'}}),null);
});
test('option checkboxes exist in Opciones de scouting → General',()=>{
 const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','..','src/features/scouting/workspace/scouting-options-dv.mjs'),'utf8');
 for(const t of ['Desde zona 4/5','Desde zona 2/1','Desde el centro'])assert.ok(s.includes(t),t);
});
test('V21.39.0 compound auto-modification is validated and hooked into the list editor',async()=>{
 const n=await import('../../src/features/scouting/engine/code-normalization.mjs');
 const fs=require('node:fs');
 assert.deepEqual(n.compoundAutoDefaults(),{enabled:false,AB:true,AD:true,SR:true});
 const editor=fs.readFileSync(require('node:path').join(__dirname,'../../legacy-src/workspaces/scouting/196-vc19315-scouting-editor-pro.js.part'),'utf8');
 assert.match(editor,/function autoLinked\(i\)/);assert.match(editor,/autoModify\?\.\(m,pair\.relation\)!==true/);
 const pro=fs.readFileSync(require('node:path').join(__dirname,'../../src/features/scouting/workspace/pro-console.mjs'),'utf8');
 assert.match(pro,/autoModify:\(m,relation\)=>/);
 const season=fs.readFileSync(require('node:path').join(__dirname,'../../src/features/scouting/workspace/season-matches.mjs'),'utf8');
 assert.doesNotMatch(season,/cell\.prepend\(dvw/);
});
