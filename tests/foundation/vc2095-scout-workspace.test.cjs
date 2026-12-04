'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,n);
const source=read('src/features/scouting/workspace/install-scout-workspace.mjs'),core=read('021-core-scouting-v150-monolithic.js');
const plain=v=>JSON.parse(JSON.stringify(v));
function fixture(){
 const events=[],pos=['p1','p2','p3','p4','p5','p6'],match={id:1,currentSet:1,rotationNo:1,baseLineup:{ours:{p1:1,p2:2,p3:3,p4:4,p5:5,p6:6}},lineup:{ours:{p1:1,p2:2,p3:3,p4:4,p5:5,p6:6}},lineupRoles:{ours:{p1:'Colocador'}},libero:{playerId:7},workflow:{events:[],setLineups:{1:{}}},events:[],sets:[{number:1,scoreUs:0,scoreOpponent:0,rallies:[]}]};
 const players=Array.from({length:8},(_,i)=>({id:i+1,name:'P'+(i+1),number:i+1}));
 const doc={getElementById:()=>null,querySelector:()=>null,body:{classList:{add(){},remove(){}}},addEventListener(){}};
 const deps={$85:()=>null,SCOUT_POS:pos,VC_POS_META:{},a85:v=>Array.isArray(v)?v:[],esc85:v=>String(v??''),scoutActive:()=>match,scoutElapsed:()=>0,scoutNow:()=>'',scoutPlayer:id=>players.find(x=>x.id===id),scoutSave:()=>events.push('save'),scoutSet:m=>m?.sets[0]??null,scoutV6100FmtMs:()=>'',scoutV690EnsureMatch:()=>match,scoutV690RenderWorkflow:()=>{},v850CurrentStageRate:()=>({ctx:{stageLabel:'test'},st:{n:0}}),v850ScoreContext:()=>({label:'test'}),vcApplyAutoLibero:()=>{},vcEnsureProMatch:()=>{},vcHasRole:()=>false,vcPlayerRole:id=>id===1?'Colocador':'Receptor'};
 const c={...deps,scoutAwardPoint:w=>{events.push('point:'+w);return true;},scoutApplySubstitution:()=>{events.push('sub');return true;},scoutSaveLineup:()=>true,scoutRenderAnalysis:()=>{},document:doc,jugadoresEquipo:players,setTimeout:()=>0,clearTimeout(){},console,alert(){},confirm:()=>true};c.window=c;vm.createContext(c);return {c,deps,match,events};
}
test('standalone workspace has a reproducible classic compatibility asset and a single synchronous installation at the original position',async()=>{
 const {generateWorkspace,PORTS,ASSET}=await import('../../scripts/generate-scout-workspace.mjs');assert.equal(generateWorkspace(root).ports,20);assert.equal(PORTS.length,20);assert.ok(!fs.existsSync(path.join(root,ASSET)));
 assert.ok(!core.includes('function v850LineupAudit('));assert.ok(read(ASSET).includes('function v850LineupAudit('));assert.equal(core.split('scoutWorkspaceInstaller({').length,2);
 const html=read('index.html');assert.ok(html.indexOf('id="vc2095-scout-workspace"')<html.indexOf('id="core-scouting-v150-monolithic"'));assert.ok(read('service-worker.js').includes("'./"+ASSET+"'"));
 assert.ok(!source.includes('scoutSession.'));
});
test('independent module preserves workspace exports, lineup audit and native hook behavior',()=>{
 const a=fixture(),b=fixture();
 const begin=source.indexOf('\n',source.indexOf('export function'))+1;
 // Old body, independently run with original lexical dependencies.
 vm.runInContext('(()=>{\n'+source.slice(begin,-2)+'\n})();',a.c);
 vm.runInContext(read('vc2095-scout-workspace.js'),b.c);b.c.VC_SCOUT_WORKSPACE_INSTALL_2095(b.deps);
 const keys=o=>Object.keys(o).filter(k=>/^v85[01]|^scout(?:SaveLineup|AwardPoint|ApplySubstitution|RenderAnalysis)/.test(k)).sort();
 assert.deepEqual(keys(b.c),keys(a.c));
 assert.deepEqual(plain(b.c.v850LineupAudit(b.match)),plain(a.c.v850LineupAudit(a.match)));
 assert.deepEqual(plain(b.c.v851Diagnostics()),plain(a.c.v851Diagnostics()));
 assert.equal(a.c.scoutAwardPoint('ours'),true);assert.equal(b.c.scoutAwardPoint('ours'),true);
 assert.equal(a.c.scoutApplySubstitution(),true);assert.equal(b.c.scoutApplySubstitution(),true);
 assert.deepEqual(a.events,b.events);assert.deepEqual(b.events,['point:ours','sub']);
});
