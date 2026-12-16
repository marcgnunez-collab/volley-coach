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
