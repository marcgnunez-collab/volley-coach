'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'../..');
const {requireRuntimeSource}=require('../../test-audit/canonical-analysis-fixture.cjs');
const classic=requireRuntimeSource(root,'193-vc19312-video-scoreboard.js');
// Execute the actual typed sources, without requiring the Vite artifact for these unit tests.
const loaded=new Map();function typed(file){file=path.resolve(file);if(loaded.has(file))return loaded.get(file).exports;const m={exports:{}};loaded.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;vm.runInThisContext('(function(module,exports,require){'+js+'\n})',{filename:file})(m,m.exports,id=>typed(path.resolve(path.dirname(file),id+'.ts')));return m.exports;}
const src=name=>typed(path.join(root,'src/features/analytics',name+'.ts'));
const {compileFreeSearchCode}=src('free-search-code');
const {normalizeAnalysisMatch}=src('analysis-normalizer');
const {queryRallies}=src('analysis-query');
const {renderRallySearchView}=src('rally-search-view');
const mk=(id,team,skill,evaluation,code,playerNumberSnapshot)=>({id,team,skill,evaluation,code,playerNumberSnapshot,playerNameSnapshot:'Player '+id});
const match={id:'M',sets:[{number:1,rallies:[{id:'r',winner:'ours',servingBefore:'ours',actions:[mk(1,'ours','S','#','*05S#',5),mk(2,'ours','A','#','*050A#',50),mk(3,'opponent','A','#','a05A#',5),mk(4,'ours','A','+','5A+',undefined),mk(5,'ours','A','#','*09A#',5),mk(6,'opponent','R','+','R05R+',undefined),mk(7,'ours','D','+','*05D+',9),mk(8,'ours','A','#','*05A#','?'),mk(9,'opponent','A','#','*05A#',undefined)]}]}]};
test('partial DV4 header uses the exact side, recorded jersey, skill and evaluation; old headers only as fallback',()=>{
 const data=normalizeAnalysisMatch(match),legacy=classic.VC_DATA_ENGINE_1938.normalize(match),before=JSON.stringify(match);
 assert.deepEqual(data,legacy);for(const [code,ids] of [['*05',['1','4','5']],['*5A#',['5']],['a05A#',['3']],['A05R+',['6']],['*50',['2']],['*05D+',[]],['a09',[]]]){
  const modern=queryRallies(data,{code}),fallback=classic.VC_RALLY_SEARCH_1939.query(legacy,{code});assert.deepEqual(modern,fallback,code);assert.deepEqual(modern.contacts.map(c=>c.nativeId),ids,code);
 }
 assert.equal(JSON.stringify(match),before);
});
test('structured and ordinary text filters stay combined on a single contact',()=>{
 const data=normalizeAnalysisMatch(match);
 assert.equal(queryRallies(data,{code:'*05',team:'opponent'}).contacts.length,0);
 assert.equal(queryRallies(data,{code:'*05',skill:'D'}).contacts.length,0);
 assert.deepEqual(queryRallies(data,{code:'*05',evaluation:'#'}).contacts.map(c=>c.nativeId),['1','5']);
 for(const q of ['','Z4','*0','*05H','*05A# extra','[.*]'])assert.equal(compileFreeSearchCode(q),null);
 const f={code:'*05',status:'all'},result=queryRallies(data,f);
 assert.deepEqual(renderRallySearchView(data,result,f),classic.VC_RALLY_SEARCH_1939.renderPanel(data,result,f));
});

// V21.19.1 — positional masks and exact recorded DV fields.
const extendedMatch={id:'extended',sets:[{number:1,rallies:[{id:'ext-rally',winner:'ours',servingBefore:'opponent',actions:[
 {...mk(11,'ours','A','#','9A#',9),dvInputCode:'*09AH#X1~32A~H1~~~~~~',dvHitType:'H',attackCode:'X1',startZone:'Z3',endZone:'Z2A',videoTime:20},
 {...mk(12,'ours','A','#','5A#',5),dvInputCode:'*05AQ#X1~41BH2SWH',dvHitType:'Q',dvInputSubtype:'H',dvInputPlayers:'2',attackCode:'X1',startZone:'Z4',endZone:'Z1B',specialCode:'S',customCode:'WH',videoTime:24},
 {...mk(13,'opponent','S','=','R5S=',5),dvInputCode:'a05SQ=~~~69~~~~~~~~',dvHitType:'Q',startZone:'Z6',endZone:'Z9'},
 {...mk(14,'ours','A','#','50A#',50),attackCode:'X10',attackTempo:'H',startZone:'Z4',endZone:'Z1B'},
 {...mk(15,'ours','E','+','2E+',2),dvInputCode:'*02EQ+K1F33~',dvHitType:'Q',setterCall:'K1',dvSetType:'F',startZone:'Z3',endZone:'Z3'},
 {...mk(16,'ours','A','#','9A#',9),dvInputCode:'*09AH#X1~32A~H1~~~~~~',attackCode:'X2',startZone:'Z4',endZone:'Z5',endCone:'2'},
 {...mk(17,'ours','A','#','5A#',5),dvInputCode:'a05AH#X1~41BH2SWH'},
 {...mk(18,'ours','A','#','5A#',5),dvInputCode:'*05AH=X1~41BH2SWH'},
 {...mk(19,'ours','R','+','15R+',15),receivedServeType:'JF',contactZone:'Z6C'},
 {...mk(20,'ours','A','#','5A#',5),dvInputCode:'*05AH#21~41BH2',dvHitType:'H'},
 {...mk(21,'ours','A','#','5A#',5),dvInputCode:'*05AH#X1~41B',startZone:'Z4',endZone:'Z1'},
 {...mk(22,'ours','A','#','5A#',5),dvInputCode:'*05AH#X1~41BH0',blockers:0},
]}]}]};
function assertQueryParity(input,queries){
 const before=JSON.stringify(input),typedData=normalizeAnalysisMatch(input),legacyData=classic.VC_DATA_ENGINE_1938.normalize(input);
 assert.deepEqual(typedData,legacyData);
 for(const [code,expected,extra] of queries){const filters={code,...extra},result=queryRallies(typedData,filters),fallback=classic.VC_RALLY_SEARCH_1939.query(legacyData,filters);assert.deepEqual(result,fallback,code);assert.deepEqual(result.contacts.map(c=>c.nativeId),expected,code);assert.equal(new Set(result.contacts.map(c=>c.key)).size,result.contacts.length);}
 assert.equal(JSON.stringify(input),before);
}
test('V21.19.1: header masks, exact grade, recorded types and jersey digit masks',()=>{
 assertQueryParity(extendedMatch,[['a??SQ=',['13']],['?05S=',['13']],['*?5R+',['19']],['*1?R+',['19']],['*??RM+',['19']],['*05#',['12','17','18','20','21','22']],['*??A?#',['11','12','14','16','17','18','20','21','22']],['*??AQ#',['12']],['*??AH#',['11','14','16','20','21','22']]]);
});
test('V21.19.1: combinations, setter calls, positions, landing subzones, extended and custom codes',()=>{
 assertQueryParity(extendedMatch,[['*??A#X1',['11','12','21','22']],['*??A#X?',['11','12','16','21','22']],['*??A?#~~~4?B',['12','14','22']],['*??A?#~~~41BH2',['12']],['*??A?#~~~41BH0',['22']],['*??A?#~~~41BH2SWH',['12']],['*??E?+K1F33~',['15']],['*??A?#32A',['11']],['*09AH#X1~32A~H1~~~~~~',['11']],['*??A#X1',['11','12'],{video:'yes'}],['*??A#X1',[],{skill:'S'}]]);
});
test('V21.19.1: invalid or stale raw fields are not evidence; known zone does not inherit a stale subzone',()=>{
 const data=normalizeAnalysisMatch(extendedMatch);
 for(const q of ['*00AH#','*05AH#X1Q41B','*05AH#X1~4ZB','*05AH#X1~41Z','*05AH#X1~41BH2SABCDEF'])assert.equal(compileFreeSearchCode(q),null,q);
 assert.deepEqual(queryRallies(data,{code:'*05AH#X1~41B'}).contacts.map(c=>c.nativeId),['22']);
 assert.deepEqual(queryRallies(data,{code:'*05AH#X1~41B',team:'opponent'}).contacts,[]);
 assert.deepEqual(queryRallies(data,{code:'*09A#X1',video:'yes'}).contacts.map(c=>c.nativeId),['11']);
 const result=queryRallies(data,{code:'*??A?#~~~41BH2SWH'});
 assert.deepEqual(renderRallySearchView(data,result,{}),classic.VC_RALLY_SEARCH_1939.renderPanel(data,result,{}));
 assert.match(renderRallySearchView(data,result,{}).left,/Guía de máscaras DV/);
});
test('V21.19.1: imported away perspective preserves canonical team and original DV extended slots',()=>{
 const action={...mk(31,'ours','A','#','5A#',5),dvInputCode:'a05AH#X6~24B~H3~~~~~~',dvHitType:'H',attackCode:'X6',startZone:'Z2',endZone:'Z4B',dvSourceLine:70};
 const input={id:'away',dvImport:{schema:'vc-dvw-native/1',ownSide:'away'},sets:[{number:1,rallies:[{id:'r',winner:'ours',servingBefore:'ours',actions:[action]}]}]};
 assertQueryParity(input,[['*05AH#X6~24BH3',['31']],['a05AH#X6~24BH3',[]]]);
 const noProvenance={...input,dvImport:undefined};assertQueryParity(noProvenance,[['*05AH#X6~24BH3',[]]]);
});

test('V21.19.2: wizard creates valid masks with blank slots, without changing recorded contacts',()=>{
 const wizard=src('free-search-wizard').createFreeSearchWizard();
 const data=normalizeAnalysisMatch(extendedMatch);
 for(const [fields,ids] of [
  [{side:'*',jersey:'9',skill:'A',hit:'H',grade:'#',combo:'X1',origin:'3',end:'2',subzone:'A',subtype:'H',players:'1'},['11']],
  [{side:'*',skill:'A',grade:'#',origin:'4',end:'1',subzone:'B',subtype:'H',players:'2',special:'S',custom:'wh'},['12']],
  [{side:'a',skill:'S',hit:'Q',grade:'='},['13']],
  [{side:'*',skill:'E',combo:'K1',target:'F',origin:'3',end:'3'},['15']],
  [{side:'*',jersey:'?5',skill:'R'},['19']],
  [{side:'*',skill:'A',players:'0',combo:'X1'},['22']],
  [{skill:'R'},['19']]
 ]){const built=wizard.build(fields);assert.equal(built.error,undefined);assert.equal(typeof compileFreeSearchCode(built.code),'function',built.code);assertQueryParity(extendedMatch,[[built.code,ids]]);}
 assert.equal(wizard.build({}).code,'');
 for(const fields of [{jersey:'000'},{jersey:'-2'},{combo:'X'},{combo:'X1',skill:'R'},{origin:'0'},{custom:'<html>'},{target:'Z'},{players:'10'}])assert.ok(wizard.build(fields).error);
 const result=queryRallies(data,{}),view=renderRallySearchView(data,result,{});
 assert.deepEqual(view,classic.VC_RALLY_SEARCH_1939.renderPanel(data,result,{}));
 assert.equal((view.left.match(/data-vc1939-wizard>/g)||[]).length,1);
 assert.equal((view.left.match(/data-vc1939-slot=/g)||[]).length,14);
});
test('V21.19.2: typed delegated wizard applies only code, reset and invalid input do not search, no second binding',()=>{
 const {installRallySearchControls}=src('rally-search-controls');const listeners=new Map();let refreshed=0,cleared=0;
 const win={clearTimeout(){cleared++;}},panel={dataset:{},_vc1939:{ctx:{},filters:{code:'*09',skill:'A',status:'closed'}},addEventListener(k,v){listeners.set(k,v)},removeEventListener(k){listeners.delete(k)}};
 const controller=installRallySearchControls(win);controller.bind(panel,{refresh(){refreshed++},toCSV(){return ''}});controller.bind(panel,{refresh(){throw Error('duplicate')},toCSV(){return ''}});
 const status={textContent:''},controls=[{dataset:{vc1939Slot:'side'},value:'*'},{dataset:{vc1939Slot:'jersey'},value:'5'}];
 const box={querySelectorAll:()=>controls,querySelector:()=>status};
 const click=key=>listeners.get('click')({target:{closest:()=>({hasAttribute:k=>k===key,closest:()=>box})}});
 click('data-vc1939-wizard-apply');assert.deepEqual(panel._vc1939.filters,{code:'*05???',skill:'A',status:'closed'});assert.equal(refreshed,1);assert.equal(cleared,1);
 controls[1].value='00';click('data-vc1939-wizard-apply');assert.equal(refreshed,1);assert.match(status.textContent,/dorsal/);
 click('data-vc1939-wizard-reset');assert.equal(refreshed,1);assert.equal(controls[1].value,'');assert.equal(panel._vc1939.filters.code,'*05???');
 click('data-vc1939-wizard-apply');assert.equal(panel._vc1939.filters.code,'');assert.equal(refreshed,2);assert.equal(listeners.size,3);
});
test('V21.19.2: classic fallback applies the same wizard mask through its existing click listener',()=>{
 const win={VC_DATA_ENGINE_1938:classic.VC_DATA_ENGINE_1938,clearTimeout(){}},listeners=new Map();
 const el=klass=>({innerHTML:'',get firstElementChild(){return {classList:{contains:x=>x===klass}}}});
 const left=el('vc1939-left'),center=el('vc1939-center-body');
 const panel={ownerDocument:{defaultView:win},dataset:{},querySelector:k=>({'.vc1937-left-body':left,'.vc1937-courtbody':center}[k]||null),querySelectorAll:()=>[],addEventListener:(k,v)=>listeners.set(k,v)};
 const ctx={match:extendedMatch,data:{rallies:[]}};classic.VC_RALLY_SEARCH_1939.decorate(panel,ctx,'search');
 const controls=[{dataset:{vc1939Slot:'side'},value:'a'},{dataset:{vc1939Slot:'skill'},value:'S'},{dataset:{vc1939Slot:'grade'},value:'='}];
 listeners.get('click')({target:{closest:()=>({hasAttribute:k=>k==='data-vc1939-wizard-apply',closest:()=>({querySelectorAll:()=>controls,querySelector:()=>null})})}});
 assert.equal(panel._vc1939.filters.code,'a??S?=');assert.deepEqual(panel._vc1939.result.contacts.map(c=>c.nativeId),['13']);assert.equal(listeners.size,3);
});

test('V21.20.0 real Chromium: active professional search uses the shared wizard, exact results and one query per refresh',{timeout:60000},async()=>{
 const {launch}=require('../e2e/chromium.cjs');const {readActiveAnalysisSegment}=require('../../test-audit/canonical-analysis-fixture.cjs');
 const engine=readActiveAnalysisSegment(root,'189-vc1938-professional-data-engine.js'),search=readActiveAnalysisSegment(root,'190-vc1939-rally-search-pro.js'),pro=fs.readFileSync(path.join(root,'legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part'),'utf8');
 let driver;try{
  driver=await launch();await driver.until('document.readyState==="complete"&&!!document.body');
  await driver.evaluate(`(()=>{document.body.innerHTML='<div id="scout-analysis" class="active"><div id="vc157-studio"><div class="vc157-toolbar"></div></div></div>';window.fixture=${JSON.stringify(extendedMatch)};window.VC_ANALYSIS_MAIN_1937={selectContext:()=>({match:window.fixture,team:'ours'})};\n${engine}\n${search}\n${pro}\n})()`);
  await driver.until('window.VC_PRO_ANALYSIS_19310_STATE?.mounted');
  const result=await driver.evaluate(`(()=>{const q=s=>document.querySelector(s),ok=(v,label)=>{if(!v)throw Error(label)},slot=k=>q('[data-vc1939-slot="'+k+'"]'),cmd=k=>q('[data-vc19310-command="'+k+'"]').click(),count=()=>Number(q('.vc19310-kpis>div:nth-child(2)>strong').textContent),before=JSON.stringify(window.fixture);window.VC_PRO_ANALYSIS_19310_STATE.show('search');const api=window.VC_RALLY_SEARCH_1939,real=api.query;let queries=0;api.query=(...a)=>{queries++;return real(...a)};const box=q('[data-vc1939-wizard]');ok(box&&document.querySelectorAll('[data-vc1939-wizard]').length===1,'wizard in active workspace');box.open=true;const code=q('[data-vc19310-search="code"]'),skill=q('[data-vc19310-filter="Fundamento"]');code.value='*09';skill.value='A';skill.dispatchEvent(new Event('change',{bubbles:true}));ok(code===q('[data-vc19310-search="code"]')&&code.value==='*09','skill does not destroy draft or route to court');slot('side').value='*';slot('jersey').value='5';slot('skill').value='A';slot('grade').value='#';slot('origin').value='4';slot('end').value='1';slot('subzone').value='B';slot('subtype').value='H';slot('players').value='2';slot('special').value='S';slot('custom').value='WH';queries=0;q('[data-vc1939-wizard-apply]').click();ok(queries===1,'one query on apply');ok(count()===1&&q('[data-vc19310-search="code"]').value==='*05A?#~~~41BH2SWH','exact masked contact');ok(q('[data-vc19310-filter="Fundamento"]').value==='A','other filter preserved');ok(q('[data-vc1939-wizard]')===box&&box.open&&slot('jersey').value==='5','draft and disclosure retained');slot('jersey').value='00';queries=0;q('[data-vc1939-wizard-apply]').click();ok(queries===0&&count()===1&&q('[data-vc1939-wizard-status]').textContent.includes('dorsal'),'invalid mask does not execute');q('[data-vc1939-wizard-reset]').click();ok(queries===0&&count()===1&&!slot('jersey').value,'reset does not change current filter');cmd('clear-search');ok(!q('[data-vc19310-search="code"]').value&&count()>1,'clear returns original sample');ok(document.querySelectorAll('[data-vc1939-wizard]').length===1&&!q('[data-vc1939-wizard]').open,'clear resets wizard');q('[data-vc19310-search-mode="stats"]').click();ok(!q('[data-vc1939-wizard]'),'wizard only in codes');q('[data-vc19310-search-mode="codes"]').click();ok(document.querySelectorAll('[data-vc1939-wizard]').length===1,'no duplicate wizard after navigation');ok(JSON.stringify(window.fixture)===before,'original scout unchanged');return 'OK';})()`);assert.equal(result,'OK');
 }finally{driver?.close();}
});
