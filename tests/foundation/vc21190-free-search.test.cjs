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
