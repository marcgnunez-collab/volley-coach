'use strict';
// V21.27.4 · DV4 2.3.4.2 / 2.3.4.4 (pp. 15–16): one saved profile per team drives the shared analyses.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const cache=new Map();function load(file){file=path.resolve(__dirname,'../..',file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(m,m.exports,s=>{assert.ok(s.startsWith('.'));return load(path.resolve(path.dirname(file),s+'.ts'));});return m.exports;}
const storage=()=>{const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,String(v)),removeItem:k=>d.delete(k),data:d};};
const S=load('src/features/analytics/formula-profiles/profile-storage.ts'),F=load('src/domain/dv-formula-profile.ts');

test('handbook defaults match the p. 15–16 windows',()=>{
 const p=F.defaultFormulaProfile();
 assert.deepEqual(['=','/','-','!','+','#'].map(g=>p.rules.S.weights[g]),[0,8,4,0,7,10]);
 assert.deepEqual(['=','/','-','!','+','#'].map(g=>p.rules.R.weights[g]),[-3,-3,-1,0,7,10]);
 assert.deepEqual(['=','/','-','!','+','#'].map(g=>p.rules.A.weights[g]),[0,0,5,0,5,10]);
 assert.deepEqual(['=','/','-','!','+','#'].map(g=>p.rules.E.weights[g]),[0,0,0,0,7,10]);
 assert.deepEqual(Object.fromEntries(Object.entries(p.rules).map(([k,r])=>[k,[r.efficiency.positive,r.efficiency.negative]])),{S:['#+!/',''],R:['#+',''],A:['#','/='],B:['#+','/='],D:['#+/',''],E:['#+','/='],F:['#+','/=']});
 assert.equal(p.format,'integer');
});
test('only a saved profile can be activated; clearing returns to the defaults; teams stay separate',()=>{
 const st=storage(),scope={team:'A',season:'2026'};
 assert.equal(S.setActiveFormulaSeason(st,'A','2026'),false);
 const p=F.defaultFormulaProfile();p.rules.A.weights['#']=4;p.format='decimal';
 assert.ok(S.saveFormulaProfile(st,scope,p));assert.ok(S.setActiveFormulaSeason(st,'A','2026'));
 const r=S.resolveTeamFormulaProfile(st,'A');assert.equal(r.season,'2026');assert.equal(r.profile.rules.A.weights['#'],4);assert.equal(r.profile.format,'decimal');
 assert.equal(S.resolveTeamFormulaProfile(st,'B').season,null);
 assert.ok(S.setActiveFormulaSeason(st,'A',null));assert.deepEqual(S.resolveTeamFormulaProfile(st,'A').profile,F.defaultFormulaProfile());
});
test('a damaged active profile or blocked storage falls back to the defaults without writing',()=>{
 const st=storage();st.setItem(S.activeFormulaKey('A'),'2026');st.setItem(S.formulaKey({team:'A',season:'2026'}),'{bad');const before=[...st.data.entries()];
 assert.deepEqual(S.resolveTeamFormulaProfile(st,'A'),{profile:F.defaultFormulaProfile(),season:null});assert.deepEqual([...st.data.entries()],before);
 const blocked={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');},removeItem:()=>{throw Error('blocked');}};
 assert.equal(S.resolveTeamFormulaProfile(blocked,'A').season,null);assert.equal(S.setActiveFormulaSeason(blocked,'A',null),false);
 assert.equal(S.resolveTeamFormulaProfile(null,'A').season,null);assert.equal(S.resolveTeamFormulaProfile(st,42).season,null);
});
test('the shared operations bridge applies the active profile of the current team on each call',()=>{
 const R=load('src/features/analytics/analysis-operations-runtime.ts'),st=storage();let team='A';
 const win={localStorage:st,VC_SCOUT_VIDEO_BRIDGE:{getTeamId:()=>team}};S.installTeamFormulaProvider(win);const bridge=R.installAnalysisOperationsBridge(win);
 const contacts=[{skill:'A',evaluation:'#'},{skill:'A',evaluation:'-'}];
 assert.equal(bridge.referenceIndex(contacts,'A'),String(Math.round((10+5)/2)));
 const p=F.defaultFormulaProfile();p.rules.A.weights['#']=4;p.rules.A.weights['-']=-2;p.format='decimal';
 S.saveFormulaProfile(st,{team:'A',season:'2026'},p);S.setActiveFormulaSeason(st,'A','2026');
 assert.equal(bridge.referenceIndex(contacts,'A'),'1.0');
 team='B';assert.equal(bridge.referenceIndex(contacts,'A'),'8');
});
test('the bridge ignores an invalid provider answer',()=>{
 const R=load('src/features/analytics/analysis-operations-runtime.ts');
 for(const current of [()=>({schema:2}),()=>{throw Error('x');},undefined]){const bridge=R.installAnalysisOperationsBridge({VC_TEAM_FORMULAS_21274:current?{current}:undefined});assert.equal(bridge.referenceIndex([{skill:'A',evaluation:'#'}],'A'),'10');}
});
