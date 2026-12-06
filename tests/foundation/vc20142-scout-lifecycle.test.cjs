'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const {readWriterRoutes}=require('../../scripts/render-scout-writers.mjs');
const {renderScoutingRuntime}=require('../../scripts/assemble-legacy-scouting.mjs');
const routes=readWriterRoutes(root),lookup=id=>routes.find(r=>r.id===id);
const modes=['historic','published','module'];
const plain=x=>JSON.parse(JSON.stringify(x));
function execute(mode,id,host,args=[]){
 const r=lookup(id);
 if(mode==='module')return require('../../'+r.source)[r.method](...args,host);
 return vm.runInNewContext(`(function(${r.argument}){${mode==='published'?r.embedded:r.body}})(...__args)`,{...host,__args:args});
}
function equivalent(run){const expected=run('historic');for(const mode of modes.slice(1))assert.deepEqual(run(mode),expected,mode);}
test('removing later adapters, first-use UI calls and the 11 lifecycle adapters recovers the exact V20.14.1 compiled scout core',()=>{
 let source=renderScoutingRuntime(root);const added=routes.slice(14);
 assert.equal(added.length,23);
 for(const r of added){assert.equal(source.split(r.embedded).length,2);source=source.replace(r.embedded,()=>r.body);}
 assert.equal(crypto.createHash('sha256').update(require('../../test-audit/fixtures/deferred-dialog-historic.cjs').restoreDeferredScoutDialogs(source)).digest('hex'),'963ba180203ae042e254497b4ffdf6b1580984799a7a015ccf8fd7ac546c8394');
});
test('clock migration, duplicate resume/pause, backwards time and finished matches preserve single journal writes',()=>equivalent(mode=>{
 let now=1000;const trace=[],match={id:7,status:'live',clockAccumulatedMs:-1},runtime=new Map();
 const host={Math,Date:{now:()=>now},scoutClockRuntime:runtime,scoutClockRecordedMax:()=>800,scoutNow:()=> 'NOW',v902JournalWrite:(m,kind)=>trace.push(['journal',m.id,kind]),v902ScheduleCommit:(...args)=>trace.push(['schedule',...args])};
 const run=(id,...args)=>execute(mode,id,host,args);host.scoutClockEnsure=m=>run('clockEnsure',m);
 assert.equal(run('clockElapsed',null),0);assert.equal(run('clockEnsure',match),800);assert.equal(match.clockMode,'active-only');
 assert.equal(run('clockResume',match),true);now=1200;assert.equal(run('clockResume',match),true);assert.equal(run('clockElapsed',match),1000);
 now=900;assert.equal(run('clockElapsed',match),800);now=1500;assert.equal(run('clockPause',match),true);assert.equal(match.clockAccumulatedMs,1300);
 assert.equal(run('clockPause',match),false);assert.equal(runtime.size,0);now=4000;assert.equal(run('clockElapsed',match),1300);
 match.status='finished';assert.equal(run('clockResume',match),false);assert.equal(run('clockResume',{id:0,status:'live'}),false);assert.equal(trace.length,2);
 return plain({match,trace});
}));
function matchHost(){
 const trace=[],old={id:100,status:'live'},finished={id:101,status:'finished'},session={scoutingMatches:[old,finished],scoutingActiveId:100};
 const host={scoutSession:session,Math,Date:{now:()=>100},scoutNow:()=> 'NOW',fechaLocalISO:()=> '2026-01-01',scoutNormalizeMatch:m=>m,scoutEmptyLineup:()=>({ours:{},opponent:{}}),scoutEmptySet:number=>({number,rallies:[]}),scoutActive:()=>session.scoutingMatches.find(m=>m.id===session.scoutingActiveId)||null,scoutClockPause:m=>trace.push(['pause',m.id]),scoutClockResume:m=>trace.push(['resume',m.id]),vcEnsureProMatch:m=>trace.push(['ensure',m.id]),scoutSave:(...args)=>trace.push(['save',...args]),vcApplyAutoLibero:(m,record)=>trace.push(['libero',m.id,record]),scoutV6107SyncOpponentLineup:m=>trace.push(['opponent',m.id]),scoutV690EnsureMatch:m=>trace.push(['workflow',m.id])};
 return {host,session,old,finished,trace};
}
test('professional creation avoids duplicate ids; switching rejects finished matches and preserves save order and identity',()=>equivalent(mode=>{
 const {host,session,old,finished,trace}=matchHost(),run=(id,...args)=>execute(mode,id,host,args);
 assert.throws(()=>run('createProMatch',{opponent:' '}),/Escribe el rival/);assert.equal(trace.length,0);
 assert.equal(run('activateMatch',finished.id),null);assert.equal(run('activateMatch',999),null);
 const m=run('createProMatch',{opponent:' Rival ',rotationNo:9,servingTeam:'opponent',linkedMatchId:'5'});
 assert.equal(m.id,102);assert.strictEqual(session.scoutingMatches[2],m);assert.equal(m.rotationNo,6);assert.equal(m.linkedMatchId,5);assert.equal(m.opponent,'Rival');
 assert.deepEqual(plain(trace),[['pause',100],['ensure',102],['resume',102],['save',false]]);
 assert.equal(run('finalizePreset',old),false);assert.equal(run('finalizePreset',m),true);assert.strictEqual(run('activateMatch',100),old);assert.equal(session.scoutingActiveId,100);
 assert.deepEqual(plain(trace.slice(-4)),[['pause',102],['save',false],['resume',100],['save',false]]);
 return plain({session,trace});
}));
test('legacy archive navigation and removal retain confirmations and exact selection',()=>equivalent(mode=>{
 const {host,session,old,finished,trace}=matchHost(),run=(id,...args)=>execute(mode,id,host,args);let accept=false;
 Object.assign(host,{confirm:msg=>{trace.push(['confirm',msg]);return accept;},showView:(...args)=>trace.push(['view',...args]),botonVista:()=>null});
 run('openSaved',999);assert.equal(trace.length,0);run('openSaved',finished.id);assert.equal(session.scoutingActiveId,finished.id);
 run('deleteSaved',old.id);assert.equal(session.scoutingMatches.length,2);accept=true;run('deleteSaved',old.id);assert.equal(session.scoutingActiveId,finished.id);run('deleteSaved',finished.id);assert.equal(session.scoutingActiveId,null);assert.equal(session.scoutingMatches.length,0);
 return plain({session,trace});
}));
test('legacy creation validates the opponent and opens the same workspace and lineup once',()=>equivalent(mode=>{
 const {host,session,trace}=matchHost(),run=(id,...args)=>execute(mode,id,host,args),fields={};host.Date={now:()=>300};
 Object.assign(host,{$:id=>({value:fields[id]}),alert:msg=>trace.push(['alert',msg]),scoutCloseNewMatch:()=>trace.push(['close']),showView:(...args)=>trace.push(['view',...args]),botonVista:()=>null,scoutOpenLineup:()=>trace.push(['lineup'])});
 run('createMatch');assert.equal(session.scoutingMatches.length,2);fields['scout-new-opponent']='Rival';run('createMatch');assert.equal(session.scoutingActiveId,300);assert.equal(session.scoutingMatches.length,3);assert.equal(trace.filter(t=>t[0]==='save').length,1);assert.equal(trace.filter(t=>t[0]==='lineup').length,1);
 return plain({session,trace});
}));
test('professional lineup rejects duplicates and illegal liberos without writes; a valid lineup keeps set history',()=>equivalent(mode=>{
 const {host,old,trace}=matchHost(),run=(id,...args)=>execute(mode,id,host,args),positions=['p1','p2','p3','p4','p5','p6'];
 const ours=Object.fromEntries(positions.map((p,i)=>[p,i+1]));old.lineup={ours:{},opponent:{}};old.lineupRoles={ours:{},opponent:{}};old.libero={};old.currentSet=1;old.sets=[{number:1,rallies:[]}];old.workflow={setLineups:{}};
 Object.assign(host,{SCOUT_POS:positions,scoutNormalizeLineup:structuredClone,scoutNormalizeRoles:structuredClone,scoutNormalizeLibero:structuredClone,scoutArr:x=>Array.isArray(x)?x:[],vcPlayerRole:()=> 'Central',vcHasRole:()=>true,scoutPlayer:id=>({id}),scoutClone:structuredClone,scoutSet:m=>m.sets[0]});
 assert.throws(()=>run('saveProLineup',{ours:{...ours,p6:1}}),/seis jugadores distintos/);assert.throws(()=>run('saveProLineup',{ours,liberoId:1}),/líbero/);assert.equal(trace.length,0);
 assert.strictEqual(run('saveProLineup',{ours,liberoId:7,rotationNo:3}),old);assert.equal(old.libero.playerId,7);assert.equal(old.rotationNo,3);assert.deepEqual(plain(old.workflow.setLineups['1'].baseLineup.ours),ours);
 run('saveProLineup',{ours:{...ours,p6:8},liberoId:7});assert.equal(old.workflow.setLineups['1'].baseLineup.ours.p6,6);assert.equal(old.baseLineup.ours.p6,8);assert.equal(trace.filter(t=>t[0]==='save').length,2);
 return plain({old,trace});
}));
