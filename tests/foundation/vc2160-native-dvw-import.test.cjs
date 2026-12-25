'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const audit=require('../../208-vc19320-compatibility-audit.js'),safety=require('../../129-vc1633-exchange-safety.js');
const row=(code,set,video='',h=[1,2,3,4,5,6],a=[1,2,3,4,5,6])=>[code,'','','','123','234','345','12.00.00',set,1,1,1,video,'',...h,...a].join(';');
function fixture(date='21/04/2018'){
 const lines=['[3DATAVOLLEYSCOUT]','FILEFORMAT: 2.0','[3MATCH]',`${date};12.00.00;2018;Test competition;`,'[3TEAMS]','H;Home team;2','A;Away team;0','[3SET]','True;8-0;16-0;21-0;25-0;20','True;8-0;16-0;21-0;25-0;20','False;;;;;'];
 for(const [side,prefix] of [['H','Home'],['V','Away']]){lines.push('[3PLAYERS-'+side+']');for(let i=1;i<=6;i++)lines.push([side==='H'?0:1,i,i,i,i,'','','','p'+i,'Surname',prefix+i,'','S'].join(';'));}
 lines.push('[3ATTACKCOMBINATION]','X5;4;;;High 4','[3SETTERCALL]','K1;Front Quick','[3VIDEO]','Camera0=example.mp4','[3SCOUT]');
 for(let s=1;s<=2;s++){
  lines.push(row('*01SQ#~~~15B~',s,0),row('a02RQ=~~~15B~',s,1),row('*p01:00',s,2),row('aT',s,3),row('*c02:07',s,4));
  for(let i=2;i<=25;i++){
   lines.push(row('*01SQ+~~~15B~',s,i*10),row('a02RQ-~~~15B~',s,i*10+1),row('a01EQ+K1F33~',s,i*10+2),row('a03AH=X5~49B~',s,i*10+3),row('*p'+String(i).padStart(2,'0')+':00',s,i*10+4));
  }
  lines.push(row('**'+s+'set',s===2?3:2));
 }
 return lines.join('\n');
}
const convert=(text=fixture(),side='home',order)=>audit.nativeDVW(audit.parseDVW(text),side,order);
test('native projection reconstructs explicit points, sets, contacts and events without mutation',()=>{
 const p=audit.parseDVW(fixture()),before=JSON.stringify(p),result=audit.nativeDVW(p,'home'),m=result.match;
 assert.equal(JSON.stringify(p),before);assert.equal(m.status,'finished');assert.equal(m.date,'2018-04-21');assert.equal(m.opponent,'Away team');assert.equal(result.rallies,50);assert.equal(result.contacts,196);assert.equal(result.events,4);assert.deepEqual(result.sets,['25-0','25-0']);
 assert.equal(m.sets[0].rallies[0].servingBefore,'ours');assert.deepEqual(m.sets[1].rallies.at(-1).scoreAfter,{us:25,opponent:0});assert.equal(m.events[0].type,'timeout_opponent');assert.equal(m.events[1].type,'substitution');assert.equal(m.events[1].outLabel,'#2 · Home2 Surname');assert.equal(m.dvImport.nativeRoster.length,6);
 const a=m.sets[0].rallies[0].actions[0],att=m.sets[0].rallies[1].actions[3],setter=m.sets[0].rallies[1].actions[2];assert.equal(a.playerId,m.dvImport.nativeRoster[0].id);assert.notEqual(a.playerId,1);assert.equal(a.dvVideoTime,0);assert.equal(a.videoTime,null);assert.equal(a.videoAction,null);assert.equal(a.dvCoordinates.start,'123');assert.equal(a.dvStartZone,'1');assert.equal(a.dvEndZone,'5');assert.equal(a.dvEndSubzone,'B');assert.equal(att.attackCode,'X5');assert.equal(setter.setterCall,'K1');assert.equal(setter.dvSetType,'F');assert.equal(a.dvInputCode,'*01SQ#~~~15B~');
 assert.equal(new Set(m.sets.flatMap(s=>s.rallies.flatMap(r=>[r.id,...r.actions.map(a=>a.id)]))).size,246);assert.ok(safety.validMatch(m));
});
test('away perspective inverts scoring, team actions, rotations and player snapshots, not provenance',()=>{
 const h=convert(),a=convert(fixture(),'away');assert.equal(a.match.opponent,'Home team');assert.deepEqual(a.sets,['0-25','0-25']);assert.equal(a.match.sets[0].rallies[0].winner,'opponent');assert.equal(a.match.sets[0].rallies[0].actions[1].team,'ours');assert.equal(a.match.dvImport.nativeRoster[0].name,'Away1 Surname');assert.equal(h.match.dvImport.fingerprint,a.match.dvImport.fingerprint);assert.equal(h.match.id,a.match.id);
});
test('explicit side, ambiguous dates and calendar validation fail closed',()=>{
 assert.throws(()=>convert(fixture(),''),/Selecciona/);assert.throws(()=>convert(fixture('03/01/2019')),/Fecha ambigua/);assert.equal(convert(fixture('03/01/2019'),'home','MDY').match.date,'2019-03-01');assert.equal(convert(fixture('03/01/2019'),'home','DMY').match.date,'2019-01-03');assert.equal(convert(fixture('12/28/2012')).match.date,'2012-12-28');assert.throws(()=>convert(fixture('31/02/2019')),/inválida/);
});
test('truncated, discontinuous, unassigned, missing rotation and mismatched summary cannot enter archive',()=>{
 const text=fixture();assert.throws(()=>convert(text.slice(0,text.lastIndexOf('**2set'))),/cierre/);assert.throws(()=>convert(text.replace('*p03:00','*p05:00')),/discontinuidad/);assert.throws(()=>convert(text.replace('25-0;20','25-1;20')),/parcial/);assert.throws(()=>convert(text.replace('H;Home team;2','H;Home team;1')),/Resultado/);assert.throws(()=>convert(text.replace(row('*01SQ#~~~15B~',1,0), '*01SQ#')),/sin set/);assert.throws(()=>convert(text.replace(row('*01SQ#~~~15B~',1,0),row('*01SQ#~~~15B~',1,0).replace(';1;1;1;1;0',';1;;1;1;0'))),/rotación/);
});
test('unknown lines are retained, never converted into fake player contacts; «$$» has no dorsal; deterministic provenance',()=>{
 const text=fixture().replace('[3SCOUT]\n',()=> '[3SCOUT]\n'+row('*$$BH!',1)+'\n'+row('*ZZ',1)+'\n');const r=convert(text);assert.equal(r.contacts,197);const unknown=r.match.sets[0].rallies[0].actions[0];assert.equal(unknown.dvInputCode,'*$$BH!');assert.equal(unknown.playerId,null);assert.equal(unknown.dvUnknownPlayer,true);assert.equal(r.match.dvImport.unmapped[0].code,'*ZZ');assert.equal(r.match.dvImport.sourceSections['3SCOUT'][0].split(';')[0],'*$$BH!');assert.equal(r.match.dvImport.fingerprint,convert(text).match.dvImport.fingerprint);
});
const source=fs.readFileSync(path.resolve(__dirname,'../../089-v152-smart-rally-reports-exchange.js'),'utf8');
function writerHarness(existing=[],flush=async()=>true){let currentTeam='club',target=existing,saves=0;const window={VC_EXCHANGE_SAFETY_1633:safety,scoutV902Flush:flush};const bridge={getMatches:()=>target,getTeamId:()=>currentTeam,save:()=>{saves++;}};const context={window,V:()=>bridge,allMatches:()=>target,console,Date,JSON};vm.createContext(context);const a=source.slice(source.indexOf('function selectedTeam()'),source.indexOf('function previewImport(')),b=source.slice(source.indexOf('async function importMatchesSafely('),source.indexOf('window.v152CommitImport='));vm.runInContext(a+'\n'+b,context);return {context,target,get saves(){return saves;},switchTeam(){currentTeam='other';target=[];}};}
test('native writer deduplicates raw DVW after edits, VCX restore still forks divergent versions',async()=>{
 const m=convert().match,h=writerHarness();assert.equal(h.context.safePlan([m],'dvw').additions.length,1);assert.equal(h.target.length,0);const r=await h.context.importMatchesSafely([m],'dvw');assert.equal(r.saved,true);assert.equal(h.target.length,1);h.target[0].opponent='Edited opponent';assert.equal(h.context.safePlan([m],'dvw').skipped,1);assert.equal(h.context.safePlan([m],'vcx').forked,1);assert.equal(h.saves,1);
});
test('failed local receipt rolls back without deleting existing matches',async()=>{
 const existing={id:123,sets:[]},h=writerHarness([existing],async()=>false);await assert.rejects(h.context.importMatchesSafely([convert().match],'dvw'),/confirmado/);assert.equal(h.target.length,1);assert.equal(h.target[0],existing);assert.equal(h.saves,2);
});
test('team switch during save never writes to the new team',async()=>{
 let h;h=writerHarness([],async()=>{h.switchTeam();return true;});await assert.rejects(h.context.importMatchesSafely([convert().match],'dvw'),/Cambió el equipo/);assert.equal(h.target.length,0);assert.equal(h.saves,1);
});
const modules=new Map();function loadTS(filename){filename=path.resolve(__dirname,'../..',filename);if(modules.has(filename))return modules.get(filename).exports;const mod={exports:{}};modules.set(filename,mod);const js=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(mod,mod.exports,dep=>loadTS(path.resolve(path.dirname(filename),dep+'.ts')));return mod.exports;}
test('native analytical projection counts each imported contact and keeps historical names separate from club roster',()=>{
 const m=convert().match,analysis=loadTS('src/features/analytics/analysis-normalizer.ts').normalizeAnalysisMatch(m);assert.equal(analysis.count.contacts,196);assert.equal(analysis.count.closed,50);
 assert.equal(analysis.contacts[0].player,'Home1 Surname');assert.equal(m.dvImport.nativeRoster[0].name,'Home1 Surname');assert.notEqual(m.dvImport.nativeRoster[0].id,1);
});
test('UI routes the chosen side through preview, backup and existing protected writer; no file auto-open',()=>{
 const compat=fs.readFileSync(path.resolve(__dirname,'../../208-vc19320-compatibility-audit.js'),'utf8');assert.match(compat,/data-vc216-side/);assert.match(compat,/vc-dvw-native-preview/);assert.match(source,/previewNativeDVW\(e.detail\)/);assert.match(source,/if\(!requireSafeBackup\(\)\)return/);assert.match(source,/await protectBeforeImport\(\)/);assert.match(compat,/videoTime:null,videoAction:null,dvVideoTime/);
});

test('historical analysis uses preserved player codes from two independently converted DVW files',()=>{
 const analysis=require('../../legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part'),engine=require('../../legacy-src/workspaces/analytics/189-vc1938-professional-data-engine.js.part');
 const a=convert(fixture('21/04/2018')).match,b=convert(fixture('22/04/2018')).match;
 assert.notEqual(a.id,b.id);assert.notEqual(a.dvImport.nativeRoster[0].id,b.dvImport.nativeRoster[0].id);
 const ctx={historical:true,team:'ours',scopeKey:'archive',matches:[a,b]},before=JSON.stringify(ctx),p=analysis.historicalProjection(engine,ctx),groups=analysis.historicalPlayerGroups(ctx,p.base.contacts.filter(c=>c.skill==='S'));
 assert.equal(groups.length,1);assert.equal(groups[0].code,'p1');assert.equal(groups[0].contacts.length,100);assert.equal(groups[0].matches.size,2);assert.equal(JSON.stringify(ctx),before);
});

test('V21.19.1 Free Search masks select the same imported contacts in both team perspectives',()=>{
 const normalize=loadTS('src/features/analytics/analysis-normalizer.ts').normalizeAnalysisMatch;
 const query=loadTS('src/features/analytics/analysis-query.ts').queryRallies;
 const home=normalize(convert().match),away=normalize(convert(fixture(),'away').match);
 const a=query(home,{code:'a03AH=X5~49B'}),b=query(away,{code:'*03AH=X5~49B'});
 assert.equal(a.contacts.length,48);assert.equal(b.contacts.length,48);
 assert.deepEqual(a.contacts.map(c=>c.nativeId),b.contacts.map(c=>c.nativeId));
 assert.equal(query(home,{code:'a03AH=X5~49B',video:'yes'}).contacts.length,0);
 assert.equal(query(away,{code:'a03AH=X5~49B'}).contacts.length,0);
});
