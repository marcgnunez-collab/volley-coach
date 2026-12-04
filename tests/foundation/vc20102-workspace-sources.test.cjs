'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
test('106 feature-owned sources rebuild 23 legacy assets; reject unregistered files and drift',async()=>{
 const {assembleWorkspaces}=await import('../../scripts/assemble-workspace-sources.mjs');
 const m=JSON.parse(read('legacy-src/workspaces/manifest.json'));
 assert.deepEqual(assembleWorkspaces(root),{bundles:23,parts:106,bytes:m.bundles.reduce((n,b)=>n+Buffer.byteLength(read(b.output)),0)});
 assert.equal(new Set(m.bundles.flatMap(b=>b.parts.map(p=>p.file.split('/')[0]))).size,13);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc20102-'));
 try{
  fs.mkdirSync(path.join(dir,'legacy-src'));fs.cpSync(path.join(root,'legacy-src/workspaces'),path.join(dir,'legacy-src/workspaces'),{recursive:true});
  fs.mkdirSync(path.join(dir,'src/features/video'),{recursive:true});fs.cpSync(path.join(root,'src/features/video/runtime'),path.join(dir,'src/features/video/runtime'),{recursive:true});
  for(const b of m.bundles)fs.copyFileSync(path.join(root,b.output),path.join(dir,b.output));
  const target=path.join(dir,m.bundles[0].output);fs.appendFileSync(target,'\n');assert.throws(()=>assembleWorkspaces(dir),/Generated workspace differs/);
  assembleWorkspaces(dir,true);assert.equal(fs.readFileSync(target,'utf8'),read(m.bundles[0].output));
  const extra=path.join(dir,'legacy-src/workspaces/extra.js.part');fs.writeFileSync(extra,'');assert.throws(()=>assembleWorkspaces(dir),/Unregistered or missing/);fs.unlinkSync(extra);
  const orphan=path.join(dir,'999-orphan.js');fs.writeFileSync(orphan,'/* VC20711_SOURCE_BEGIN:v999-example */\n');assert.throws(()=>assembleWorkspaces(dir),/Unregistered marked bundle/);fs.unlinkSync(orphan);
  const body=path.join(dir,'legacy-src/workspaces',m.bundles[0].parts[0].file);fs.unlinkSync(body);assert.throws(()=>assembleWorkspaces(dir));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('training model exports exactly the calculations actually used by the legacy workflow',async()=>{
 const m=await import('../../src/features/training/workflow-model.mjs'),api=require('../../226-vc2040-training-pro-workflow.js');
 const raw={goal:'  Recepción  ',playerGoals:{1:' Leer el saque ',bad:'ignore'},exerciseStatus:{2:{status:'Hecho',notes:' bien '},3:{status:'Parcial'}},evaluation:{result:'Sí'}};
 assert.deepEqual(m.normalizePro(raw),api.normalizePro(raw));
 assert.deepEqual(m.normalizePro(raw),{goal:'Recepción',success:'',playerGoals:{1:'Leer el saque'},exerciseStatus:{2:{status:'Hecho',notes:'bien'},3:{status:'Parcial',notes:''}},evaluation:{result:'Sí',review:'',next:''}});
 for(const field of ['goal','success','player-goal','exercise-status','exercise-note','result','review','next','unknown'])assert.deepEqual(m.updatePro(raw,field,' Parcial ',2),api.updatePro(raw,field,' Parcial ',2));
 assert.equal(raw.goal,'  Recepción  ');assert.equal(m.safeVideo('javascript:alert(1)'),'');
 const attendance=[{status:'Presente'},{status:'Parcial'},{status:'Sin registrar'}],exercises=[{id:2},{id:3},{id:4}];
 const expected={present:1,partial:1,confirmed:2,roster:3,finished:1,partialExercises:1,totalExercises:3,missingExercises:1};
 assert.deepEqual(m.report(exercises,attendance,raw),expected);assert.deepEqual(api.report(exercises,attendance,raw),expected);
 const h={id:5,trainingPro:raw,ejercicios:exercises,attendanceStatus:attendance};assert.deepEqual(m.summarizeHistory([h,h]),{sessions:1,reviewed:1,fullyCompleted:1,attendanceConfirmed:2});
 assert.deepEqual(m.summarizeHistory([h,h]),api.summarizeHistory([h,h]));
});
test('unchanged refresh retains live draft; changed markup and context reset replace it',async()=>{
 const {createOwnedMarkupRenderer}=await import('../../src/features/training/ui/render-owned-markup.mjs');
 const a=createOwnedMarkupRenderer(),b=createOwnedMarkupRenderer();let writes=0,html='',draft='';
 const node={get innerHTML(){return html},set innerHTML(value){html=value;draft='';writes++;}};
 assert.equal(a.write(node,'<input value="a">'),true);draft='typing';
 for(let i=0;i<100;i++)assert.equal(a.write(node,'<input value="a">'),false);
 assert.equal(writes,1);assert.equal(draft,'typing');assert.equal(a.write(node,'<input value="b">'),true);assert.equal(writes,2);
 a.reset();assert.equal(a.write(node,'<input value="b">'),true);assert.equal(writes,3);assert.equal(b.write(node,'<input value="b">'),true);assert.equal(a.write(null,'x'),false);
});
test('workflow generator is wired into prebuild, cache revision and scoped invalidation',async()=>{
 const {generateTrainingWorkflow}=await import('../../scripts/generate-training-workflow.mjs');assert.ok(generateTrainingWorkflow(root).bytes>0);
 const pkg=JSON.parse(read('package.json')),ui=read('legacy-src/training-workflow/runtime.js.part');
 assert.match(pkg.scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('assemble-workspace-sources.mjs'));assert.match(pkg.scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-training-workflow.mjs'));
 assert.match(read('index.html'),/226-vc2040-training-pro-workflow\.js\?v=20\.4\.0&amp;rev=20\.10\.2/);
 assert.match(ui,/if\(data\.team!==lastTeam\).*currentMarkup\.reset/);assert.match(ui,/if\(data\.meta!==currentMeta\).*currentMarkup\.reset/);
 assert.match(ui,/if\(record!==lastHistoryRecord\).*historyMarkup\.reset/);assert.match(ui,/currentMarkup\.reset\(\);renderCurrent\(\)/);assert.match(ui,/historyMarkup\.reset\(\);renderHistory\(\)/);
 for(const file of ['index.html','service-worker.js'])assert.doesNotMatch(read(file),/legacy-src\/workspaces/);
});
