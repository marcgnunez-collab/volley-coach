'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const {readScoutingParts,renderScoutingRuntime}=require('../../scripts/assemble-legacy-scouting.mjs');
const {readWriterRoutes,auditScoutWriterDependencies,renderScoutWriterParts}=require('../../scripts/render-scout-writers.mjs');
const {restoreNativeWriters}=require('../../test-audit/fixtures/scout-writers-v2140.cjs');
const routes=readWriterRoutes(root),lookup=id=>routes.find(r=>r.id===id);
const plain=x=>JSON.parse(JSON.stringify(x));
function execute(id,host,args=[],mode='published'){
 const r=lookup(id);
 if(mode==='published')return vm.runInNewContext(`(function(${r.argument}){${r.embedded}})(...__args)`,{...host,__args:args});
 if(mode==='historic')return vm.runInNewContext(`(function(${r.argument}){${r.body}})(...__args)`,{...host,__args:args});
 return require('../../'+r.source)[r.method](...args,host);
}
test('all 37 writers have one canonical source and no unbound host dependency; prior native core still has its frozen hash',()=>{
 const raw=readScoutingParts(root),built=renderScoutingRuntime(root),old=restoreNativeWriters(built);
 assert.equal(routes.length,37);assert.deepEqual(auditScoutWriterDependencies(root),{modules:10,routes:37});
 assert.equal(crypto.createHash('sha256').update(old).digest('hex'),'f24c0c235999fdfd649af593621f3535c59202c508457d926b7045bb484c96bc');
 for(const r of routes){assert.equal(raw.split(`/* VC2141_WRITER:${r.id} */`).length,2);assert.ok(built.includes(r.embedded));}
 assert.doesNotMatch(built,/\/\* VC2141_WRITER:/);assert.doesNotThrow(()=>new vm.Script(built));
});
test('missing, duplicate and wrong-part markers fail closed; an unknown host dependency fails the prebuild gate',()=>{
 const manifest=require('../../legacy-src/scouting/manifest.json'),parts=manifest.parts.map(p=>({file:p.file,text:fs.readFileSync(path.join(root,'legacy-src/scouting',p.file),'utf8')}));
 for(const operation of ['missing','duplicate','wrong-part']){
  const broken=parts.map(p=>({...p})),marker='/* VC2141_WRITER:action */',part=broken.find(p=>p.text.includes(marker));
  part.text=part.text.replace(marker,operation==='duplicate'?marker+marker:'');
  if(operation==='wrong-part')broken[0].text+=marker;
  assert.throws(()=>renderScoutWriterParts(root,broken),/Missing, duplicate or misplaced/);
 }
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-writer-dependency-'));
 try{
  for(const name of ['scripts/scout-writer-routes.json',...new Set(routes.map(r=>r.source))]){fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true});fs.copyFileSync(path.join(root,name),path.join(dir,name));}
  const target=path.join(dir,lookup('snapshot').source),source=fs.readFileSync(target,'utf8');fs.writeFileSync(target,source.replace('if(!m.liveRally.startSnapshot)','unknownScoutHost();if(!m.liveRally.startSnapshot)'));
  assert.throws(()=>auditScoutWriterDependencies(dir),/unknownScoutHost/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
function base(){
 const trace=[],match={status:'live',currentSet:1,rotationNo:1,opponentRotationNo:1,servingTeam:'opponent',liveRally:{id:5,actions:[],startSnapshot:null},sets:[{number:1,finished:false,rallies:[],scoreUs:8,scoreOpponent:9}]};
 const host={Date:{now:()=>123},Math:{random:()=>0.5,floor:Math.floor,min:Math.min,max:Math.max},window:{},scoutActive:()=>match,scoutSet:m=>m?.sets[m.currentSet-1],scoutSave:(...args)=>trace.push(['save',...args]),alert:m=>trace.push(['alert',m]),scoutNow:()=> 'NOW',scoutElapsed:()=>99,scoutCurrentRallySnapshot:()=>({servingBefore:'opponent'}),scoutEmptySet:number=>({number,finished:false,rallies:[],scoreUs:0,scoreOpponent:0}),setTimeout:(fn,delay)=>{trace.push(['timer',delay]);fn();},scoutOpenLineup:()=>trace.push(['lineup'])};
 host.scoutEnsureRallyStart=m=>{if(!m.liveRally.startSnapshot)m.liveRally.startSnapshot=host.scoutCurrentRallySnapshot(m)};
 host.scoutResetLiveRally=m=>{m.liveRally={id:123,actions:[],startedAt:'NOW',scoutStartMs:99,startSnapshot:null}};
 Object.assign(host,{scoutDefaultPhase:()=> 'K1',scoutPlayer:()=>({name:'P1',number:7}),scoutNormalizeAction:x=>({...x}),scoutBuildCode:()=> '7A#'});
 return {match,host,trace};
}
function scenario(mode){
 const {host,match,trace}=base();const run=(id,...args)=>execute(id,host,args,mode);
 assert.equal(run('action',{team:'ours',skill:'A',playerId:7}),true);assert.equal(match.liveRally.actions.length,1);
 assert.equal(match.liveRally.actions[0].code,'7A#');assert.equal(match.liveRally.actions[0].scoutMs,99);
 run('deleteAction');assert.equal(match.liveRally.actions.length,0);assert.equal(match.liveRally.startSnapshot,null);
 run('deleteAction');match.sets[0].finished=true;assert.equal(run('action',{team:'ours',skill:'A'}),false);
 run('nextSet','opponent');assert.equal(match.currentSet,2);assert.equal(match.servingTeam,'opponent');
 assert.equal(trace.filter(x=>x[0]==='save').length,3);assert.equal(trace.filter(x=>x[0]==='lineup').length,1);
 return plain({match,trace});
}
test('independent source, published adapters and previous native actions/deletion/set transitions produce identical records and single saves',()=>{
 const expected=scenario('historic');assert.deepEqual(scenario('published'),expected);assert.deepEqual(scenario('module'),expected);
});
function lineupScenario(mode,team,duplicate=false){
 const {host,match,trace}=base();const positions=['p1','p2','p3','p4','p5','p6'];const ours=Object.fromEntries(positions.map((p,i)=>[p,i+1]));
 Object.assign(match,{lineup:{ours:{...ours},opponent:{p1:'R1'}},baseLineup:{ours:{...ours},opponent:{p1:'R1'}},lineupRoles:{ours:{},opponent:{}},libero:{centralIds:[3]},events:[],workflow:{setLineups:{}}});
 const vals={'scout-sub-team':team,'scout-sub-type':'substitution','scout-sub-position':'p1','scout-sub-in-player':duplicate?'2':'8','scout-sub-in-rival':'R8'};
 Object.assign(host,{$:id=>({value:vals[id]}),SCOUT_POS:positions,scoutPlayerName:id=>'P'+id,scoutOpponentLabel:v=>v,scoutArr:x=>Array.isArray(x)?x:[],vcEnsureProMatch:()=>{},vcPlayerRole:()=> 'Central',vcHasRole:()=>true,vcApplyAutoLibero:()=>trace.push(['libero']),scoutCloseSubstitution:()=>trace.push(['close']),scoutRefreshActionPlayers:()=>trace.push(['refresh'])});
 host.vcSubApplyBase=()=>execute('substitutionBase',host,[],mode);
 execute('substitutionPro',host,[],mode);
 if(duplicate){assert.equal(match.events.length,0);assert.equal(trace.filter(x=>x[0]==='save').length,0);}
 else {assert.equal(match.events.length,1);assert.equal(trace.filter(x=>x[0]==='save').length,1);assert.equal(team==='ours'?match.baseLineup.ours.p1:match.lineup.opponent.p1,team==='ours'?8:'R8');}
 return plain({match,trace});
}
test('substitutions of either team and invalid duplicate-player attempts preserve events, positions and save counts',()=>{
 for(const [team,duplicate] of [['ours',false],['ours',true],['opponent',false]]){const before=lineupScenario('historic',team,duplicate);assert.deepEqual(lineupScenario('published',team,duplicate),before);assert.deepEqual(lineupScenario('module',team,duplicate),before);}
});
function rotateScenario(mode,team,allowed){
 const {host,match,trace}=base();const positions=['p1','p2','p3','p4','p5','p6'];
 const lineup=start=>Object.fromEntries(positions.map((p,i)=>[p,start+i]));
 match.lineup={ours:lineup(1),opponent:lineup(11)};match.baseLineup=structuredClone(match.lineup);
 const rotate=(row,dir)=>{const vals=positions.map(p=>row[p]),r=dir>=0?vals.slice(1).concat(vals[0]):[vals[5],...vals.slice(0,5)];return Object.fromEntries(positions.map((p,i)=>[p,r[i]]));};
 Object.assign(host,{scoutV6103WarnMidRally:()=>allowed,vcEnsureProMatch:()=>{},vcRotateBase:(m,d)=>{m.baseLineup.ours=rotate(m.baseLineup.ours,d);},scoutV6107NextRotation:(r,d)=>((r-1+(d>=0?-1:1)+6)%6)+1,vcApplyAutoLibero:()=>trace.push(['libero']),scoutV6107SyncOpponentLineup:()=>{},scoutRotateTeamLineup:(l,t,d)=>({...l,[t]:rotate(l[t],d)}),scoutClone:structuredClone,V6107_VERSION:'6.10.7'});
 const route=team==='ours'?'rotateOurs':'rotateOpponent',field=team==='ours'?'rotationNo':'opponentRotationNo';
 execute(route,host,[1],mode);assert.equal(match[field],allowed?6:1);
 execute(route,host,[-1],mode);assert.equal(match[field],1);
 assert.equal(trace.filter(x=>x[0]==='save').length,allowed?2:0);
 return plain({match,trace});
}
test('manual rotations round-trip both lineups and blocked mid-rally changes do not persist',()=>{
 for(const team of ['ours','opponent'])for(const allowed of [true,false]){const before=rotateScenario('historic',team,allowed);assert.deepEqual(rotateScenario('published',team,allowed),before);assert.deepEqual(rotateScenario('module',team,allowed),before);}
});
function saveLineupScenario(mode,invalid){
 const {host,match,trace}=base(),positions=['p1','p2','p3','p4','p5','p6'];
 match.id=7;match.lineup={ours:{},opponent:{}};match.baseLineup=structuredClone(match.lineup);match.lineupRoles={ours:{},opponent:{}};match.libero={};match.workflow={setLineups:{}};
 const fields={};for(const [i,p] of positions.entries()){fields['scout-own-'+p]={value:String(invalid&&i===5?1:i+1)};fields['scout-rival-'+p]={value:'#'+(i+11)};fields['scout-rival-role-'+p]={value:'Receptor'};}
 Object.assign(fields,{'scout-lineup-libero':{value:'7'},'scout-lineup-rotation':{value:'3'},'scout-lineup-rival-rotation':{value:'5'},'scout-lineup-libero-auto':{checked:true},'scout-save-badge':{textContent:''}});
 Object.assign(host,{$:id=>fields[id],scoutV6106ResolveLineupMatch:()=>match,scoutSession:{scoutingActiveId:null},scoutV6106Pin:id=>trace.push(['pin',id]),vcEnsureProMatch:()=>{},SCOUT_POS:positions,scoutPlayer:id=>({id,name:'P'+id}),vcHasRole:(p,r)=>r==='Central'&&p.id===3,vcRoleForPlayer:()=> 'Receptor',scoutNormalizeLineup:structuredClone,scoutNormalizeRoles:structuredClone,vcPlayerRole:()=> 'Receptor',scoutNormalizeLibero:structuredClone,vcApplyAutoLibero:m=>{m.lineup=structuredClone(m.baseLineup);},scoutV690EnsureMatch:()=>match,scoutClone:structuredClone,scoutV6100Profile:()=>null,console,scoutCloseLineup:()=>trace.push(['close']),scoutRefreshActionPlayers:()=>trace.push(['refresh']),scoutRender:()=>trace.push(['render']),scoutV690RenderWorkflow:()=>trace.push(['workflow']),scoutV690RenderTemplates:()=>trace.push(['templates']),V6107_VERSION:'6.10.7'});
 host.v6107SaveLineupBase=()=>execute('lineup',host,[],mode);
 assert.equal(execute('lineupSync',host,[],mode),!invalid);
 assert.equal(trace.filter(x=>x[0]==='save').length,invalid?0:2); // Preserve historical two-stage save contract.
 if(!invalid){assert.equal(match.rotationNo,3);assert.equal(match.opponentRotationNo,5);assert.equal(match.libero.playerId,7);assert.equal(match.workflow.setLineups['1'].baseLineup.ours.p6,6);assert.equal(match.lineup.opponent.p6,'#16');}
 return plain({match,trace,session:host.scoutSession});
}
test('lineup save and opponent synchronization retain initial set snapshot and reject duplicate rotational players',()=>{
 for(const invalid of [false,true]){const before=saveLineupScenario('historic',invalid);assert.deepEqual(saveLineupScenario('published',invalid),before);assert.deepEqual(saveLineupScenario('module',invalid),before);}
});
