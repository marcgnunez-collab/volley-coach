'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const {readActiveAnalysisSegment}=require('../../test-audit/canonical-analysis-fixture.cjs');
const engine=readActiveAnalysisSegment(root,'189-vc1938-professional-data-engine.js'),search=readActiveAnalysisSegment(root,'190-vc1939-rally-search-pro.js');
const pro=fs.readFileSync(path.join(root,'legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part'),'utf8');
const api=require('../../legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part');
const win={};vm.runInNewContext(engine+'\n'+search,{window:win});const query=win.VC_RALLY_SEARCH_1939;
const a=(id,team,skill,evaluation,playerNumber)=>({id,team,skill,evaluation,playerNumber,playerNameSnapshot:'Player '+playerNumber,code:(team==='ours'?'*':'a')+String(playerNumber).padStart(2,'0')+skill+evaluation});
const fixture=()=>({id:'m',sets:[{number:1,rallies:[
 {id:'r1',winner:'ours',servingBefore:'opponent',rotationBefore:1,actions:[a('r','ours','R','#',7),a('e','ours','E','+',2),a('a1','ours','A','#',9),a('b','opponent','B','#',5),a('a2','ours','A','#',9)]},
 {id:'r2',winner:'opponent',servingBefore:'ours',rotationBefore:6,actions:[a('a3','ours','A','#',9),a('d','opponent','D','+',5),a('b2','opponent','B','#',5)]},
 {id:'r3',winner:'ours',servingBefore:'opponent',rotationBefore:1,actions:[a('a4','ours','A','#',9)]},
 {id:'open',actions:[a('a5','ours','A','#',9),a('b3','opponent','B','#',5)]}
 ]},{number:2,rallies:[{id:'r4',winner:'ours',servingBefore:'ours',rotationBefore:5,actions:[a('b4','opponent','B','#',5),a('a6','ours','A','#',9)]}]}]});
const model=()=>win.VC_DATA_ENGINE_1938.normalize(fixture());
const ids=result=>Array.from(result.contacts,c=>c.nativeId);
const filters={team:'ours',code:'*??A#',relatedCode:'a??B#'};
const both={...filters,relation:'successive',relation2:'previous',relatedCode2:'*??E+'};
const either={...both,relationLogic:'any',relation2:'previous',relatedCode2:'a??B#'};
test('AND applies every active condition to the same contact, not merely the same rally',()=>{
 const m=model(),before=JSON.stringify(m);assert.deepEqual(ids(query.query(m,both)),['a1']);
 assert.deepEqual(ids(query.query(m,{...both,relatedCode2:'a??B#'})),[]);
 assert.deepEqual(ids(query.query(m,{...both,relation3:'not-included',relatedCode3:'a??D+'})),['a1']);
 assert.deepEqual(ids(query.query(m,{...both,relation3:'not-included',relatedCode3:'*??R#'})),[]);
 assert.equal(JSON.stringify(m),before);
});
test('OR returns unique contacts, respects scope, and ignores completely empty rows',()=>{
 const m=model();assert.deepEqual(ids(query.query(m,either)),['a1','a2','a6']);
 assert.deepEqual(ids(query.query(m,{...either,set:2})),['a6']);
 assert.deepEqual(ids(query.query(m,{...either,relation3:'included',relatedCode3:'a??B#'})),['a1','a2','a3','a6']);
 assert.deepEqual(ids(query.query(m,{team:'ours',code:'*??A#',relation3:'successive',relatedCode3:'a??B#'})),['a1']);
 assert.deepEqual(ids(query.query(m,{team:'ours',code:'*??A#',relationLogic:'any'})),['a1','a2','a3','a4','a6']);
});
test('incomplete or invalid rule rejects the whole group even in OR',()=>{
 const m=model();for(const f of [{relation3:'previous'},{relatedCode3:'*??A#'},{relation3:'invalid',relatedCode3:'*??A#'},{relation3:'included',relatedCode3:'invalid'},{relationLogic:'bad'}])assert.deepEqual(ids(query.query(m,{...either,...f})),[]);
 assert.deepEqual(ids(query.query(m,{team:'ours',relationLogic:'bad'})),[]);
});
test('classic and typed queries match and stored presets retain all rules',()=>{
 const ts=require('typescript'),loaded=new Map();const typed=file=>{file=path.resolve(file);if(loaded.has(file))return loaded.get(file).exports;const m={exports:{}};loaded.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;vm.runInThisContext('(function(module,exports,require){'+js+'\n})',{filename:file})(m,m.exports,id=>typed(path.resolve(path.dirname(file),id+'.ts')));return m.exports;};
 const {queryRallies}=typed(path.join(root,'src/features/analytics/analysis-query.ts'));const {renderRallySearchView}=typed(path.join(root,'src/features/analytics/rally-search-view.ts'));const m=model();const result=query.query(m,either);assert.deepEqual(JSON.parse(JSON.stringify(renderRallySearchView(m,result,either))),JSON.parse(JSON.stringify(query.renderPanel(m,result,either))));for(const f of [both,either,{...either,relation3:'included',relatedCode3:'*??R#'},{...either,relation3:'included'},{...filters,relation:'previous'},{}])assert.deepEqual(JSON.parse(JSON.stringify(queryRallies(m,f))),JSON.parse(JSON.stringify(query.query(m,f))));
 const saved=query.readPresets({getItem:()=>JSON.stringify([{name:'Multi',filters:{...either,relation3:'included',relatedCode3:'*??R#'}},{name:'Old',filters:{...filters,relation:'previous'}}])});assert.equal(saved[0].filters.relationLogic,'any');assert.equal(saved[0].filters.relatedCode3,'*??R#');assert.deepEqual(ids(query.query(m,{...saved[1].filters,team:'ours'})),['a2','a6']);
});
test('professional view renders all rule slots and fails closed on invalid group',()=>{
 const m=model(),state={...api.initialState(),searchMode:'advanced',search:{...either,relation3:'included'}};
 const v=api.searchView({team:'ours'},{model:m},state,query);assert.match(v.html,/data-vc19310-search="relation3"/);assert.match(v.html,/data-vc19310-search="relatedCode3"/);assert.match(v.html,/role="alert"/);assert.equal(v.rallies.length,0);
});
test('Chromium: multiple rules, OR, scope, saved preset and reset',{timeout:60000},async()=>{
 const {launch}=require('../e2e/chromium.cjs');let b;try{b=await launch();await b.evaluate(`(()=>{document.body.innerHTML='<div id="scout-analysis" class="active"><div id="vc157-studio"><div class="vc157-toolbar"></div></div></div>';window.fixture=${JSON.stringify(fixture())};window.VC_ANALYSIS_MAIN_1937={selectContext:()=>({match:window.fixture,team:'ours'})};window.prompt=()=> 'Multi';const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}});\n${engine}\n${search}\n${pro}\n})()`);await b.until('window.VC_PRO_ANALYSIS_19310_STATE?.mounted');assert.equal(await b.evaluate(`(()=>{const q=s=>document.querySelector(s),before=JSON.stringify(fixture),expect=n=>{if(!document.body.textContent.includes('Se muestran hasta 200 códigos de '+n+'.'))throw Error('wrong count '+n);},fill=(key,value)=>{q('[data-vc19310-search="'+key+'"]').value=value;},apply=()=>q('[data-vc19310-command="apply-search"]').click();VC_PRO_ANALYSIS_19310_STATE.show('search');q('[data-vc19310-search-mode="advanced"]').click();fill('code','*??A#');fill('relatedCode','a??B#');let s=q('[data-vc19310-filter="Relación de códigos"]');s.value='successive';s.dispatchEvent(new Event('change',{bubbles:true}));fill('relation2','previous');fill('relatedCode2','*??E+');apply();expect(1);fill('relatedCode2','a??B#');apply();expect(0);fill('relationLogic','any');apply();expect(3);fill('relation3','included');apply();expect(0);fill('relatedCode3','*??R#');apply();expect(3);q('[data-vc19310-command="search-save"]').click();q('[data-vc19310-search-mode="codes"]').click();let p=q('[data-vc19310-preset]');p.value='Multi';p.dispatchEvent(new Event('change',{bubbles:true}));q('[data-vc19310-command="search-load"]').click();expect(3);q('[data-vc21211-scope=sets][value="2"]').click();expect(1);q('[data-vc19310-command="clear-search"]').click();return JSON.stringify(fixture)===before;})()`),true);}finally{b?.close();}
});
