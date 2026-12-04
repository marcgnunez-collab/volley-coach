'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function loadTS(name){const file=path.resolve(require('node:path').resolve(__dirname,'../..'),name);if(cache.has(file))return cache.get(file).exports;const mod={exports:{}};cache.set(file,mod);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(mod,mod.exports,dep=>{assert.ok(dep.startsWith('.'));return loadTS(path.resolve(path.dirname(file),dep+'.ts'));});return mod.exports;}
const {installScoutTacticalQueries}=loadTS('src/domain/scout-tactical-query-runtime.ts');
const typed=loadTS('src/domain/scout-tactical-query.ts');
function registry(){const text=fs.readFileSync(require('node:path').resolve(__dirname,'../..')+'/011-v5115-pdf-rosters-script.js','utf8'),begin=text.indexOf('/* VC20713_ANALYSIS_QUERY_BEGIN'),end=text.indexOf('/* VC20713_ANALYSIS_QUERY_END */',begin);assert.ok(begin>=0&&end>begin);const window={};vm.runInNewContext(text.slice(begin,end),{window});return window;}
const base=registry(),active=registry();assert.equal(installScoutTacticalQueries(active),true);
const old=base.VC_SCOUT_ANALYSIS_QUERY_20713.functions,modern=active.VC_SCOUT_ANALYSIS_QUERY_20713.functions;
const arr=v=>Array.isArray(v)?v:[],label=a=>String(a.playerLabel||a.playerId||'Rival'),key=a=>a?String(a.playerId||a.playerLabel||''):'';
const deps={scoutArr:arr,scoutActionPlayerLabel:label,scoutV640Key:key};
function routes(api,player,f){const c={...deps,scoutV640DecodedPlayer:()=>player,scoutV650Filters:()=>f};return {...c,scoutV640DistributionEvents:(m,t)=>api.scoutV640DistributionEvents(m,t,c),scoutV650Distribution:ms=>ms.flatMap(m=>api.scoutV640DistributionEvents(m,'opponent',c).map(x=>({...x,match:m}))),scoutV650Attacks:ms=>api.scoutV650Attacks(ms,c)};}
function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
function equal(actual,expected){assert.deepEqual(JSON.parse(JSON.stringify(actual)),JSON.parse(JSON.stringify(expected)));assert.equal(actual.length,expected.length);for(let i=0;i<actual.length;i++)for(const k of ['action','setter','attack','rallyData','match'])if(k in expected[i])assert.equal(actual[i][k],expected[i][k],`native ${k} reference`);}
let seed=8147;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;},pick=a=>a[rnd(a.length)];
const teams=['ours','opponent',undefined,'unknown'],skills=['R','E','A','A','E','S','D','B',undefined],grades=['#','+','!','-','/','=','',undefined],rots=[0,1,2,3,4,5,6,'2',undefined];
const action=()=>({team:pick(teams),skill:pick(skills),evaluation:pick(grades),playerId:pick([1,2,3,0,undefined]),playerLabel:pick(['A','B','',undefined]),setTarget:pick(['Z4','Z2','',undefined]),attackCombo:pick(['PIPE','31','',undefined])});
function match(i){return freeze({id:i,sets:Array.from({length:i%5},(_,j)=>({number:pick([j+1,String(j+1),0,undefined]),rallies:Array.from({length:rnd(12)},()=>({servingBefore:pick(teams),winner:pick(teams),rotationBefore:pick(rots),opponentRotationBefore:pick(rots),actions:Array.from({length:rnd(24)},action)}))})),liveRally:{actions:[{team:'ours',skill:'A',evaluation:'#'}]}});}
const matches=[undefined,{},...Array.from({length:400},(_,i)=>match(i))];
test('seven tactical queries preserve results, row order and source identity across 400 synthetic matches',()=>{
 for(const m of matches)for(const team of ['ours','opponent']){
  const player=pick(['','1','2','A']),f={team,player,set:pick([0,1,2,'2']),rotation:pick([0,1,2,3,'2']),phase:pick(['','K1','K2']),reception:pick(grades)};
  const a=routes(old,player,f),b=routes(modern,player,f),ms=[m,matches[rnd(matches.length)]];
  for(const name of ['scoutV640ActionRowsByRally','scoutV640DistributionEvents'])equal(modern[name](m,team,b),old[name](m,team,a));
  for(const name of ['scoutV640FilterDistribution','scoutV640FilterAttacks'])equal(modern[name](m,f,b),old[name](m,f,a));
  for(const name of ['scoutV650Attacks','scoutV650FilterSetter','scoutV650FilterAttacker'])equal(modern[name](ms,b),old[name](ms,a));
 }
});
test('registry replaces exactly seven functions, stays frozen and preserves the 21 others and version',()=>{
 const window=registry(),before=window.VC_SCOUT_ANALYSIS_QUERY_20713;assert.equal(installScoutTacticalQueries(window),true);const after=window.VC_SCOUT_ANALYSIS_QUERY_20713;
 assert.equal(after.VERSION,before.VERSION);assert.equal(after.readOnly,true);assert.ok(Object.isFrozen(after)&&Object.isFrozen(after.functions));assert.deepEqual(Object.keys(after.functions),Object.keys(before.functions));
 assert.equal(Object.keys(typed).length,7);for(const k of Object.keys(after.functions))assert.equal(after.functions[k],typed[k]||before.functions[k],k);
 assert.equal(installScoutTacticalQueries(window),true);assert.equal(window.VC_SCOUT_ANALYSIS_QUERY_20713,after);assert.equal(installScoutTacticalQueries({}),false);
 const wrong={...before,VERSION:'wrong'},host={VC_SCOUT_ANALYSIS_QUERY_20713:wrong};assert.equal(installScoutTacticalQueries(host),false);assert.equal(host.VC_SCOUT_ANALYSIS_QUERY_20713,wrong);
 assert.equal(installScoutTacticalQueries(Object.freeze({VC_SCOUT_ANALYSIS_QUERY_20713:before})),false);
});
test('repeated setters, filtered attacks, interleaved opponents, and edited rallies retain legacy boundaries',()=>{
 const a=(skill,id,team='ours',evaluation='#')=>({skill,playerId:id,team,evaluation});
 const actions=[a('R',1,'ours','+'),a('E',2),a('E',3),a('A',4,'opponent'),a('A',5),a('R',1,'ours','!'),a('E',2),a('A',6),a('A',5),a('E',3),a('R',1,'ours','-'),a('E',4)];
 const rally={actions,servingBefore:'opponent',winner:'ours',rotationBefore:2};const m={sets:[{number:1,rallies:[rally]}],liveRally:{actions:[a('A',5)]}};
 const f={team:'ours'},aCtx=routes(old,'5',f),bCtx=routes(modern,'5',f);
 const dist=modern.scoutV640DistributionEvents(m,'ours',bCtx);equal(dist,old.scoutV640DistributionEvents(m,'ours',aCtx));assert.equal(dist[0].attack,null);assert.equal(dist[1].attack,actions[4]);assert.equal(dist[2].receptionEval,'!');assert.equal(dist[4].receptionEval,'-');
 const result=modern.scoutV640FilterAttacks(m,f,bCtx);equal(result,old.scoutV640FilterAttacks(m,f,aCtx));assert.equal(result.length,2);assert.equal(result[1].setter,null);
 rally.actions.splice(4,1);equal(modern.scoutV640DistributionEvents(m,'ours',bCtx),old.scoutV640DistributionEvents(m,'ours',aCtx));assert.equal(modern.scoutV640FilterAttacks(m,f,bCtx).length,1);
});
test('entry installs queries before mounting and the native classic query and scorer remain unchanged',()=>{
 const entry=fs.readFileSync(require('node:path').resolve(__dirname,'../..')+'/src/vc2055-entry.ts','utf8');assert.ok(entry.indexOf('installScoutTacticalQueries(window)')>entry.indexOf('installBridges:'));assert.ok(entry.indexOf('installScoutTacticalQueries(window)')<entry.indexOf('mountUi:'));
 const hash=(name)=>require('node:crypto').createHash('sha256').update(fs.readFileSync(require('node:path').resolve(__dirname,'../..')+'/'+name)).digest('hex');
 assert.equal(require('node:crypto').createHash('sha256').update(require('../../test-audit/fixtures/scouting-core-before-lazy-reports.cjs').stripMatchStateAdapters(fs.readFileSync(require('node:path').resolve(__dirname,'../..')+'/021-core-scouting-v150-monolithic.js','utf8'))).digest('hex'),'59cae5bf128952c82cbf753b33662b3db839ba3c7b0c11b644eacf24d76b1330');assert.equal(hash('011-v5115-pdf-rosters-script.js'),'3014617701ec2e1b03c987939cbda6f273b0e8d9b858ecfd38cd4f2ec74789d8');
});
