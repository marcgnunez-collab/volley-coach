'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const {stripAnalyticsAdapters}=require('../../test-audit/fixtures/scouting-core-before-lazy-reports.cjs');
const cache=new Map();function loadTS(name){const file=path.resolve(require('node:path').resolve(__dirname,'../..'),name);if(cache.has(file))return cache.get(file).exports;const mod={exports:{}};cache.set(file,mod);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(mod,mod.exports,dep=>{assert.ok(dep.startsWith('.'));return loadTS(path.resolve(path.dirname(file),dep+'.ts'));});return mod.exports;}
const {installScoutAnalytics}=loadTS('src/domain/scout-analytics-runtime.ts');
const core=fs.readFileSync(require('node:path').resolve(__dirname,'../..')+'/021-core-scouting-v150-monolithic.js','utf8'),original=stripAnalyticsAdapters(core);
const skills={S:1,R:1,A:1,B:1,E:1,D:1},positions=['p1','p2','p3','p4','p5','p6'];
const arr=x=>Array.isArray(x)?x:[],plain=x=>JSON.parse(JSON.stringify(x));
function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
function harness(source,window={}){
 const a=source.indexOf('function scoutPlayerKey('),b=source.indexOf('function scoutFmtMetric(',a),c=source.indexOf('function scoutSequenceRows('),d=source.indexOf('window.scoutRenderPerformanceAnalytics=',c);assert.ok(a>=0&&b>a&&c>b&&d>c);
 return vm.runInNewContext(source.slice(a,b)+'\n'+source.slice(c,d)+'\n({scoutBuildPlayerStats,scoutSkillMetric,scoutSequenceRows,scoutSequenceSummary,scoutDistributionRows,scoutTacticalRotationProfiles})',{
  window,SCOUT_POS:positions,SCOUT_SKILLS:skills,scoutArr:arr,scoutPercent:(w,t)=>t?Math.round(w/t*100):null,
  scoutPlayer:id=>id===3?null:{number:id},scoutPlayerName:id=>`#${id} Jugadora`,scoutActionPlayerLabel:a=>a.team==='ours'?`#${a.playerId||0} Histórica`:String(a.playerLabel||'Rival'),
  scoutActionRows:(m,live)=>[...arr(m?.sets).flatMap(s=>arr(s.rallies).flatMap(r=>arr(r.actions))),...(live?arr(m?.liveRally?.actions):[])],
 });
}
let seed=7329;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;};const pick=a=>a[rnd(a.length)];
const teams=['ours','opponent',undefined,'unknown'],grades=['#','+','!','-','/','=','?',null,undefined],rotations=[0,1,2,3,4,5,6,7,'2',undefined];
const lineup=()=>({ours:Object.fromEntries(positions.map(p=>[p,pick([1,2,3,4,'5',null,0])])),opponent:Object.fromEntries(positions.map(p=>[p,pick(['#1 Ana','#2 Bea','  rival  ','RIVAL',null,''])]))});
const action=()=>({team:pick(teams),skill:pick([...Object.keys(skills),'X',undefined]),evaluation:pick(grades),playerId:pick([1,2,3,4,'5',0,null,undefined]),playerLabel:pick(['#1 Ana','#2 Bea','  rival  ','RIVAL',null,'']),setTarget:pick(['Z4','Z2','',undefined]),attackCombo:pick(['PIPE','31','',undefined])});
function match(i){return freeze({lineup:lineup(),sets:Array.from({length:i%5},(_,j)=>({number:j+1,rallies:Array.from({length:rnd(17)},()=>({servingBefore:pick(teams),winner:pick(teams),rotationBefore:pick(rotations),opponentRotationBefore:pick(rotations),lineupBefore:lineup(),lineupRolesBefore:{ours:{p2:'Colocador',p3:'central',p4:'líbero'},opponent:{p1:'colocador',p2:'opuesta',p4:'receptora'}},actions:Array.from({length:rnd(12)},action)}))})),liveRally:{actions:Array.from({length:i%7},action)}});}
const cases=[undefined,{},...Array.from({length:350},(_,i)=>match(i))];
const base=harness(original),win={},bridge=installScoutAnalytics(win),active=harness(core,win);
function compare(m,team,reference=base,target=active){
 const a=reference.scoutBuildPlayerStats(m,team),b=target.scoutBuildPlayerStats(m,team);assert.deepEqual(plain(b),plain(a));
 for(let i=0;i<b.length;i++){assert.ok(b[i].actions.every((v,j)=>v===a[i].actions[j]));for(const skill of [...Object.keys(skills),'X','missing'])assert.deepEqual(plain(target.scoutSkillMetric(b[i],skill)),plain(reference.scoutSkillMetric(a[i],skill)));}
 for(const fn of ['scoutSequenceRows','scoutSequenceSummary','scoutTacticalRotationProfiles'])assert.deepEqual(plain(target[fn](m,team)),plain(reference[fn](m,team)),fn);
 for(const ev of ['',...grades.slice(0,6)])assert.deepEqual(plain(target.scoutDistributionRows(m,team,ev)),plain(reference.scoutDistributionRows(m,team,ev)));
 const seq=target.scoutSequenceRows(m,team);for(const row of seq){const rally=m.sets.find(s=>s.number===row.set).rallies[row.rally-1];assert.equal(row.rallyData,rally);assert.ok(row.actions.every(a=>rally.actions.includes(a)));}
}
test('player and tactical projections preserve historical output and native rally references across 350 synthetic matches',()=>{for(const m of cases)for(const team of ['ours','opponent'])compare(m,team);});
test('six active routes use the installed read-only module, with a working fallback for absent, incompatible or failing bridge',()=>{
 const m=cases.at(-1),calls={};const spy={...bridge};for(const k of ['playerStats','skillMetric','sequenceRows','sequenceSummary','distribution','rotationProfiles'])spy[k]=(...args)=>{calls[k]=(calls[k]||0)+1;return bridge[k](...args);};
 compare(m,'ours',base,harness(core,{VC_SCOUT_ANALYTICS_20754:spy}));assert.equal(Object.keys(calls).length,6);assert.ok(Object.isFrozen(bridge));assert.equal(installScoutAnalytics(win),bridge);
 const fail={...bridge};for(const k of Object.keys(calls))fail[k]=()=>{throw Error('offline');};for(const fallback of [{},{VC_SCOUT_ANALYTICS_20754:{...bridge,VERSION:'wrong'}},{VC_SCOUT_ANALYTICS_20754:fail}])compare(m,'opponent',base,harness(core,fallback));
});
test('closed sequences exclude live actions while player statistics retain the current live rally',()=>{
 const m=freeze({sets:[{number:1,rallies:[{servingBefore:'ours',winner:'ours',actions:[{team:'ours',skill:'R',evaluation:'+',playerId:1}]}]}],liveRally:{actions:[{team:'ours',skill:'A',evaluation:'#',playerId:1}]}});
 assert.equal(active.scoutBuildPlayerStats(m)[0].total,2);const seq=active.scoutSequenceRows(m);assert.equal(seq.length,1);assert.equal(seq[0].actions.length,1);assert.equal(seq[0].attackEval,'');assert.equal(seq[0].rallyData,m.sets[0].rallies[0]);
});
test('empty and ungraded player statistics keep zero rates; unknown winning side does not become a win',()=>{
 const m=freeze({lineup:{ours:{p1:1}},sets:[{number:1,rallies:[{servingBefore:null,winner:null,actions:[]}]}]});const p=active.scoutBuildPlayerStats(m)[0];assert.equal(p.total,0);assert.equal(active.scoutSkillMetric(p,'A').effPct,0);const s=active.scoutSequenceSummary(m,'ours');assert.equal(s.k1.length,1);assert.equal(s.k1Won,0);assert.equal(s.byReception[0].pct,null);
});
test('typed entrypoint installs both analytics modules without changing the historical scorer or storage code',()=>{
 const entry=fs.readFileSync(require('node:path').resolve(__dirname,'../..')+'/src/vc2055-entry.ts','utf8');assert.match(entry,/installScoutAnalytics\(window\)/);const hash=require('node:crypto').createHash('sha256').update(original).digest('hex');assert.equal(hash,'5e924d73c1a9936bb59520a79d0c13b6650a8ee964f868c37c2bcc88f7830a2c');
});
