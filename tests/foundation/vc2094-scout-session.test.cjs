'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
const source=read('021-core-scouting-v150-monolithic.js');
const {restoreSessionBindings}=require('../../test-audit/fixtures/scouting-core-before-lazy-reports.cjs');
// Reverse only the intentional V20.14 arbitration changes before checking
// the earlier frozen session-migration digest. Keep that digest unchanged.
function restorePriorArbitration(value){
 const edits=[
 ['pointBusy = false, undoBusy = false, inFlight = false, pointAttempts','pointBusy = false, undoBusy = false, pointAttempts'],
 ["if (inFlight || (kind === 'point' ? pointBusy : undoBusy)) {","if (kind === 'point' ? pointBusy : undoBusy) {"],
 ['        inFlight = true;\n',''],
 ['            finally {\n                inFlight = false;\n            }\n','']
 ];
 for(const [now,before] of edits){assert.equal(value.split(now).length,2);value=value.replace(now,before);}
 return value;
}
// Only exact approved DV language changes are reversed; the historical digest remains frozen.
function restoreDvLanguage(value){
 for(const row of require('../../test-audit/fixtures/dv229-approved-core.json')){
  assert.equal(value.split(row.active).length,2,'Unexpected change in approved DV source');
  value=value.replace(row.active,row.original);
 }
 return value;
}
const old=restoreSessionBindings(restorePriorArbitration(restoreDvLanguage(source)));
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const BEGIN='/* VC2094_SESSION_BEGIN */',END='/* VC2094_SESSION_END */';
function factoryFromClassic(){return vm.runInNewContext(source.slice(source.indexOf(BEGIN),source.indexOf(END))+'\ncreateScoutSession;');}
function part(s,start,end){const a=s.indexOf(start),b=s.indexOf(end,a);assert.ok(a>=0&&b>a);return s.slice(a,b);}
function bridgeSource(s){
 const tree=ts.createSourceFile('scout.js',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 assert.equal(tree.parseDiagnostics.length,0);
 const block=tree.statements[0].expression.expression.expression.body;
 const matches=block.statements.filter(n=>ts.isExpressionStatement(n)&&ts.isBinaryExpression(n.expression)&&n.expression.left.getText(tree)==='window.VC_SCOUT_VIDEO_BRIDGE');
 assert.equal(matches.length,1);return matches[0].getText(tree);
}
function harness(s){
 const trace=[],teams={a:{scoutingMatches:[{id:1,status:'live'},{id:2,status:'finished'}],scoutingActiveId:1},b:{scoutingMatches:[{id:1,status:'finished'},{id:3,status:'live'}],scoutingActiveId:3}};
 const ctx={window:{},equiposData:teams,equipoActivo:'a',jugadoresEquipo:[],scoutNormalizeMatch:m=>({...m}),scoutClone:structuredClone,scoutArr:x=>Array.isArray(x)?x:[],scoutNow:()=> '2026-01-01T00:00:00.000Z',scoutClockPause:m=>trace.push(['pause',m.id]),scoutClockResume:m=>trace.push(['resume',m.id]),scoutSave:v=>trace.push(['save',v]),estadoEquipoVacio:()=>({}),limpiarEquipo:x=>x,guardarEquipoEnMemoria:()=>{},cargarEquipoEnVariables:id=>{ctx.equipoActivo=id;return id;},botonVista:()=>null,scoutRender:()=>trace.push(['render'])};
 ctx.window.cambiarEquipo=id=>ctx.cargarEquipoEnVariables(id);
 const init=part(s,'/* VC2091_TEAM_CONTEXT_BEGIN */','function scoutSet(m)');
 const team=part(s,'const scoutPrevEmpty=','function scoutSetsScore(');
 vm.runInNewContext(init+'\n'+bridgeSource(s)+'\n'+team,ctx);
 return {ctx,api:ctx.window.VC_SCOUT_VIDEO_BRIDGE,trace,teams};
}
const plain=x=>JSON.parse(JSON.stringify(x));
test('canonical state factory regenerates exactly; reversing only the 134 state references reproduces the full previous core',async()=>{
 const {generateSession,rewriteSession}=await import('../../scripts/generate-scout-session.mjs');
 assert.equal(generateSession(root),true);
 assert.equal(rewriteSession(root,source),source);
 assert.throws(()=>rewriteSession(root,source.replace(BEGIN,'/* damaged */')),/boundary/);
 assert.equal(digest(old),'39f8cc2999920104fb7efd42535ad536075bb17a92c2b615ddd2a00b7541a6e2');
 assert.doesNotMatch(source,/\blet scouting(?:Matches|ActiveId)\s*=/);
 assert.match(JSON.parse(read('package.json')).scripts.prebuild,/verify-generated\.mjs/);assert.ok(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../scripts/verify-generated.mjs'),'utf8').includes('generate-scout-session.mjs'));
});
test('typed and generated sessions retain exact array and match identity, independently across 300 replacements',async()=>{
 const {createScoutSession}=await import('../../src/features/match/scout-session.ts');
 for(const factory of [createScoutSession,factoryFromClassic()]){
  const a=[{id:1}],b=[{id:2}],one=factory(a,1),two=factory(b,2);
  assert.strictEqual(one.scoutingMatches,a);assert.strictEqual(two.scoutingMatches,b);
  for(let i=0;i<300;i++){
   const records=[{id:i,status:'live'}];one.scoutingMatches=records;one.scoutingActiveId=i;
   assert.strictEqual(one.scoutingMatches,records);assert.strictEqual(one.scoutingMatches[0],records[0]);assert.equal(one.scoutingActiveId,i);
   assert.strictEqual(two.scoutingMatches,b);assert.equal(two.scoutingActiveId,2);
   records[0].score=i;assert.equal(one.scoutingMatches[0].score,i);
  }
 }
});
test('actual video bridge and team-load adapters preserve selection, record identities, save counts and stored schema',()=>{
 const previous=harness(old),current=harness(source);
 for(const h of [previous,current]){
  const {api,ctx,teams}=h;
  assert.strictEqual(api.getActive(),api.getMatches()[0]);
  assert.equal(api.activateMatch(2),null);assert.equal(api.getActiveId(),1);
  const input=[{id:10,status:'live'},{id:11,status:'finished'}];
  const output=api.replaceMatches(input,10);
  assert.notStrictEqual(api.getMatches(),input);assert.notStrictEqual(api.getMatches()[0],input[0]);
  assert.strictEqual(api.getActive(),api.getMatches()[0]);assert.notStrictEqual(output,api.getMatches());
  assert.equal(teams.a.scoutingActiveId,10);assert.notStrictEqual(teams.a.scoutingMatches,api.getMatches());
  assert.equal(ctx.window.cambiarEquipo('b'),'b');assert.equal(api.getActiveId(),3);assert.strictEqual(api.getActive(),api.getMatches()[1]);
  assert.equal(api.activateMatch(1),null);assert.equal(api.activateMatch(3),api.getActive());
  assert.equal(ctx.window.cambiarEquipo('a'),'a');assert.equal(api.getActiveId(),10);assert.strictEqual(api.getActive(),api.getMatches()[0]);
  api.replaceMatches([{id:10,status:'finished'}],10);assert.equal(api.getActiveId(),null);assert.equal(api.getActive(),null);
 }
 assert.deepEqual(plain(current.trace),plain(previous.trace));assert.deepEqual(plain(current.teams),plain(previous.teams));
 assert.deepEqual(plain(current.api.getMatches()),plain(previous.api.getMatches()));
});
