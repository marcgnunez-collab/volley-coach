'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const compiled=()=>import('../../dist-domain/vc2055-domain-core.mjs');
const local=(initial='{"equiposData":{"A":{"jugadores":[]}}}')=>{
 let current=initial;const log={get:0,put:0,remove:0};
 return {log,store:{getItem(){log.get++;return current},
  setItem(){log.put++;throw Error('Never write original storage')},
  removeItem(){log.remove++;throw Error('Never remove original storage')}},
  change:value=>{current=value}};
};
const bridge=(VERSION,status='verified',records=2,after)=>({
 VERSION,manualOnly:true,authoritative:false,
 inspect:async()=>{after?.();return {status,readOnly:true,authoritative:false,
  records,pendingIds:0};}
});

test('one shared V43 reader keeps both old mirror error messages and exact compressed bytes',async()=>{
 const mod=await compiled(),raw='{"val":"private"}',probe=local(raw);
 const player={missing:'No hay un guardado local principal confirmado',
  compact:'Estado compacto no disponible para lectura'};
 const training={missing:'No existe un guardado local confirmado',
  compact:'No se puede verificar el estado compacto'};
 for(const options of [player,training]){
  assert.equal(mod.readConfirmedClubState({localStorage:probe.store},options),raw);
  probe.change(null);
  assert.throws(()=>mod.readConfirmedClubState({localStorage:probe.store},options),
   err=>err.message===options.missing);
  probe.change('VC-LZW16-1:private-packed-data');
  assert.throws(()=>mod.readConfirmedClubState({localStorage:probe.store},options),
   err=>err.message===options.compact);
  let unpackCount=0;
  const actual=mod.readConfirmedClubState({localStorage:probe.store,
   VC_STORAGE_QUOTA_1531:{unpack:packed=>{unpackCount++;
    assert.equal(packed,'VC-LZW16-1:private-packed-data');return raw;}}},options);
  assert.equal(actual,raw);assert.equal(unpackCount,1);
  probe.change(raw);
 }
 assert.equal(mod.CONFIRMED_CLUB_STORAGE_KEY,'volleyCoachStateV43');
 assert.equal(probe.log.put,0);assert.equal(probe.log.remove,0);
 for(const file of ['src/infrastructure/storage/player-shadow-runtime.ts','src/infrastructure/storage/training-shadow-runtime.ts']){
  assert.match(read(file),/readConfirmedClubState\(win,/);
  assert.doesNotMatch(read(file),/const MAIN_KEY=/);
 }
});

test('manual coordinator certifies both independent mirrors against one unchanged principal',async()=>{
 const mod=await compiled(),probe=local(),checks={player:0,training:0};
 const win={localStorage:probe.store,
  VC_PLAYER_SHADOW_20567:{...bridge('20.5.67'),inspect:async()=>{checks.player++;return {
   status:'verified',readOnly:true,authoritative:false,records:5,pendingIds:0};}},
  VC_TRAINING_SHADOW_20572:{...bridge('20.5.72'),inspect:async()=>{checks.training++;return {
   status:'verified',readOnly:true,authoritative:false,records:8,pendingIds:0};}}
 };
 const result=await mod.inspectConfirmedStorage(win);
 assert.equal(result.version,'20.7.20');assert.equal(result.readOnly,true);
 assert.equal(result.authoritative,false);assert.equal(result.cloud,'not-checked');
 assert.equal(result.overall,'verified');assert.equal(result.primary,'confirmed');
 assert.equal(result.players.records,5);assert.equal(result.training.records,8);
 assert.deepEqual(checks,{player:1,training:1});
 assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.players)&&Object.isFrozen(result.training));
 assert.equal(JSON.stringify(result).includes('jugadores'),false);
 assert.equal(probe.log.put,0);assert.equal(probe.log.remove,0);
});

test('missing, incompatible or corrupt mirrors never falsely report successful storage',async()=>{
 const mod=await compiled(),probe=local(),win={localStorage:probe.store};
 let result=await mod.inspectConfirmedStorage(win);
 assert.equal(result.overall,'attention');
 assert.equal(result.players.status,'unavailable');
 assert.equal(result.training.status,'unavailable');
 win.VC_PLAYER_SHADOW_20567={...bridge('20.5.67','verified',5),
  authoritative:true};
 win.VC_TRAINING_SHADOW_20572=bridge('20.5.72','missing',0);
 result=await mod.inspectConfirmedStorage(win);
 assert.equal(result.players.status,'unavailable','untrusted writer cannot certify its own state');
 assert.equal(result.training.status,'missing');
 win.VC_PLAYER_SHADOW_20567=bridge('20.5.67','different',4);
 win.VC_TRAINING_SHADOW_20572=bridge('20.5.72','incomplete',3);
 result=await mod.inspectConfirmedStorage(win);
 assert.equal(result.overall,'blocked');
 assert.equal(result.players.status,'different');assert.equal(result.training.status,'incomplete');
 win.VC_PLAYER_SHADOW_20567=bridge('20.5.67','verified',3);
 win.VC_TRAINING_SHADOW_20572={...bridge('20.5.72'),
  inspect:async()=>{throw Error('PRIVATE-CLOUD-ACCOUNT')}};
 result=await mod.inspectConfirmedStorage(win);
 assert.equal(result.overall,'blocked');assert.equal(result.training.status,'error');
 assert.equal(JSON.stringify(result).includes('PRIVATE-'),false);
 probe.change(null);
 result=await mod.inspectConfirmedStorage(win);
 assert.equal(result.overall,'blocked');assert.equal(result.primary,'missing');
});

test('changing teams during first mirror inspection blocks subsequent inspection without exposing data',async()=>{
 const mod=await compiled(),probe=local(),other='{"equiposData":{"B":{"scoutingMatches":[]}}}';
 let second=0;
 const win={localStorage:probe.store,
  VC_PLAYER_SHADOW_20567:bridge('20.5.67','verified',1,()=>probe.change(other)),
  VC_TRAINING_SHADOW_20572:{...bridge('20.5.72'),inspect:async()=>{second++;return {
   status:'verified',records:1,readOnly:true,authoritative:false};}}
 };
 const result=await mod.inspectConfirmedStorage(win);
 assert.equal(result.primary,'changed');assert.equal(result.overall,'blocked');
 assert.equal(result.players.status,'stale');assert.equal(result.training.status,'unavailable');
 assert.equal(second,0,'no attempt to approve stale training shadow');
 assert.equal(JSON.stringify(result).includes('scoutingMatches'),false);
 assert.equal(probe.log.put,0);assert.equal(probe.log.remove,0);
});

test('manual Gestion control only executes on click and does not add a second state writer',async()=>{
 const mod=await compiled(),probe=local();
 const clicks=[],button={disabled:false,addEventListener:(name,fn)=>clicks.push({name,fn})};
 const output={textContent:'',dataset:{}};
 const win={localStorage:probe.store,document:{getElementById:id=>
  id==='vc20720-check-storage'?button:id==='vc20720-storage-status'?output:null},
  VC_PLAYER_SHADOW_20567:bridge('20.5.67'),
  VC_TRAINING_SHADOW_20572:bridge('20.5.72')
 };
 const api=mod.mountConfirmedStoragePanel(win);
 assert.ok(Object.isFrozen(api));assert.equal(api.VERSION,'20.7.20');
 assert.equal(mod.mountConfirmedStoragePanel(win),api);
 assert.equal(clicks.length,1);assert.equal(clicks[0].name,'click');
 assert.equal(probe.log.get,0,'no read before deliberate click');
 clicks[0].fn();
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(output.textContent,/Jugadores: Verificada/);
 assert.match(output.textContent,/Entrenamientos: Verificada/);
 assert.match(output.textContent,/Nube: no verificada/);
 assert.equal(output.dataset.state,'verified');
 assert.equal(button.disabled,false);assert.equal(probe.log.put,0);
 for(const forbidden of ['fetch(','indexedDB.open(','localStorage.setItem(','localStorage.removeItem('])
  assert.ok(!read('src/infrastructure/storage/confirmed-storage-check-runtime.ts').includes(forbidden),forbidden);
});

test('canonical active reader and set are shared by Scouting scope and observable projections',async()=>{
 const mod=await compiled(),primary={id:1,currentSet:1,sets:[{number:1,scoreUs:2,scoreOpponent:1}]},
  alien={number:99};
 const win={MatchState:{getActive:()=>primary,getSet:()=>alien},
  VC_MATCH_STATE:{getActive:()=>({id:2}),getSet:()=>primary.sets[0]}};
 const first=mod.findCanonicalMatchSource(win);
 assert.equal(first.match,primary);assert.equal(first.reader,win.MatchState);
 assert.equal(mod.readCanonicalMatch(win),primary);
 assert.equal(mod.readCanonicalSet(win,primary),primary.sets[0],
  'set with wrong owner rejected even if it has plausible number');
 const scope=mod.installSharedMatchContext(win);
 assert.equal(scope.getActive(),first.match);assert.equal(scope.getSet(primary),primary.sets[0]);
 const observable=mod.projectObservableMatch(primary,scope.getSet(primary));
 assert.equal(observable.score.us,2);
 win.MatchState.getActive=()=>{throw Error('original reader unavailable')};
 assert.equal(mod.findCanonicalMatchSource(win).match.id,2,'fallback priority preserved');
 assert.equal(mod.readCanonicalSet(win,null),null);
});

test('release uses one compiled TypeScript entry and preserves existing native writers',()=>{
 const html=read('index.html'),main=read('021-core-scouting-v150-monolithic.js');
 assert.match(html,/id="vc20720-check-storage"/);
 assert.match(html,/id="vc20720-storage-status"/);
 assert.match(read('src/vc2055-entry.ts'),/mountConfirmedStoragePanel\(window\)/);
 for(const marker of ['window.scoutAwardPoint=','window.scoutUndoRally=','const V902_JOURNAL_DB='])
  assert.ok(main.includes(marker),marker);
 assert.match(read('src/infrastructure/storage/confirmed-club-state.ts'),/getItem\(CONFIRMED_CLUB_STORAGE_KEY\)/);
 assert.ok(!read('src/infrastructure/storage/confirmed-club-state.ts').includes('setItem('));
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20720-confirmed-storage.test.cjs'));
});

test('V20.7.21 refuses invalid primary JSON before consulting any replica',async()=>{
 const mod=await compiled(),probe=local(),calls={players:0,training:0};
 const win={localStorage:probe.store,
  VC_PLAYER_SHADOW_20567:{...bridge('20.5.67'),inspect:async()=>{calls.players++;return {}; }},
  VC_TRAINING_SHADOW_20572:{...bridge('20.5.72'),inspect:async()=>{calls.training++;return {}; }}
 };
 for(const invalid of ['{','null','[]','42','',JSON.stringify('not a club'),'x'.repeat(12000001)]){
  probe.change(invalid);
  const report=await mod.inspectConfirmedStorage(win);
  assert.equal(report.overall,'blocked');
  assert.equal(report.primary,invalid===''?'missing':'invalid');
  assert.equal(report.players.status,'unavailable');
  assert.equal(report.training.status,'unavailable');
 }
 assert.deepEqual(calls,{players:0,training:0});
 assert.equal(probe.log.put,0);assert.equal(probe.log.remove,0);
});

test('V20.7.21 validates decompressed primary JSON and rejects unstable snapshots',async()=>{
 const mod=await compiled(),probe=local('VC-LZW16-1:corrupt');
 let checks=0;
 const win={localStorage:probe.store,
  VC_STORAGE_QUOTA_1531:{unpack:()=>'{broken'},
  VC_PLAYER_SHADOW_20567:{...bridge('20.5.67'),inspect:async()=>{checks++;return {};}}
 };
 assert.equal((await mod.inspectConfirmedStorage(win)).primary,'invalid');
 assert.equal(checks,0);
 win.VC_STORAGE_QUOTA_1531.unpack=()=>{
  probe.change('{"equiposData":{"new":{}}}');return '{"equiposData":{"old":{}}}';
 };
 assert.equal((await mod.inspectConfirmedStorage(win)).primary,'changed');
 assert.equal(checks,0);
});

test('V20.7.21 never certifies malformed or inconsistent verified mirror receipts',async()=>{
 const mod=await compiled(),probe=local(),win={localStorage:probe.store,
  VC_PLAYER_SHADOW_20567:{...bridge('20.5.67'),inspect:async()=>({status:'verified',
   readOnly:true,authoritative:false})},
  VC_TRAINING_SHADOW_20572:{...bridge('20.5.72'),inspect:async()=>({status:'verified',
   readOnly:true,authoritative:false,records:1,pendingIds:2})}
 };
 const report=await mod.inspectConfirmedStorage(win);
 assert.equal(report.overall,'blocked');
 assert.equal(report.players.status,'error');assert.equal(report.training.status,'error');
 assert.equal(probe.log.put,0);assert.equal(probe.log.remove,0);
});

test('V20.7.21 observable score never uses a set belonging to a different match',async()=>{
 const mod=await compiled(),match={status:'live',currentSet:2,sets:[
  {number:1,scoreUs:25,scoreOpponent:22},
  {number:2,scoreUs:3,scoreOpponent:4}]};
 const alien={number:2,scoreUs:90,scoreOpponent:90};
 const win={document:new EventTarget(),MatchState:{getActive:()=>match,getSet:()=>alien}};
 const store=mod.createObservableMatchStore(win);
 assert.equal(store.getSnapshot().score.us,3);
 assert.equal(store.getSnapshot().score.opponent,4);
 alien.scoreUs=91;
 assert.equal(store.refresh().score.us,3);
 match.sets[1].scoreUs=5;
 assert.equal(store.refresh().score.us,5);
 store.dispose();
});
