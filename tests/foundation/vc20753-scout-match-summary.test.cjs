'use strict';
const {assertReleaseAtLeast}=require('../../test-audit/release-version-assert.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const restore=require('../../test-audit/fixtures/scouting-core-before-lazy-reports.cjs');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const cache=new Map();
function loadTS(name){const file=path.resolve(require('node:path').resolve(__dirname,'../..'),name);if(cache.has(file))return cache.get(file).exports;const mod={exports:{}};cache.set(file,mod);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(mod,mod.exports,dep=>{assert.ok(dep.startsWith('.'));return loadTS(path.resolve(path.dirname(file),dep+'.ts'));});return mod.exports;}
const {summarizeScoutMatch}=loadTS('src/features/analytics/scout-match-summary.ts');
const core=read('021-core-scouting-v150-monolithic.js');
const skills={S:'Saque',R:'Recepción',A:'Ataque',B:'Bloqueo',E:'Colocación',D:'Defensa'};
function native(source,window={}){const start=source.indexOf('function scoutPercent('),end=source.indexOf('function scoutMatchForAnalysis(',start);assert.ok(start>=0&&end>start);return vm.runInNewContext(source.slice(start,end)+'\nscoutAnalysis;', {window,SCOUT_SKILLS:skills,scoutArr:x=>Array.isArray(x)?x:[],scoutAllRallies:m=>m.rallies});}
const plain=x=>JSON.parse(JSON.stringify(x));
function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
test('generated summary executes without a global bridge and preserves original references',()=>{
 const r=freeze([{servingBefore:'ours',winner:'ours',rotationBefore:2,opponentRotationBefore:3,actions:[{team:'ours',skill:'A',evaluation:'#'}]}]);const m={rallies:r};const expected=plain(native(restore(core))(m));
 const got=native(core,{get VC_SCOUT_MATCH_SUMMARY_20753(){throw Error('retired bridge accessed');}})(m);assert.deepEqual(plain(got),expected);assert.equal(got.rallies,r);assert.equal(got.actions[0],r[0].actions[0]);
});
test('closed-rally summaries match original over both teams, 6 rotations, unknown winners and missing grades',()=>{
 const reference=native(restore(core));let seed=233;const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n;};
 const teams=['ours','opponent',null,'unknown'],rots=[1,2,3,4,5,6,0,null,'2',7,undefined],grades=['#','+','!','-','/','=','?',null,undefined],keys=[...Object.keys(skills),'X',undefined];
 for(let k=0;k<400;k++){
  const rallies=freeze(Array.from({length:k%83},()=>({servingBefore:teams[rnd(teams.length)],winner:teams[rnd(teams.length)],rotationBefore:rots[rnd(rots.length)],opponentRotationBefore:rots[rnd(rots.length)],actions:Array.from({length:rnd(12)},()=>({team:teams[rnd(teams.length)],skill:keys[rnd(keys.length)],evaluation:grades[rnd(grades.length)]}))})));
  const summary=summarizeScoutMatch(rallies,Object.keys(skills));assert.deepEqual(plain(native(core)({rallies})),plain(summary));assert.deepEqual(plain(summary),plain(reference({rallies})),`sample ${k}`);assert.equal(summary.rallies,rallies);assert.ok(summary.actions.every((a,i)=>a===rallies.flatMap(r=>r.actions)[i]));
 }
});
test('empty and sparse collections preserve zero versus null and omit holes',()=>{
 const reference=native(restore(core));const actions=Array(3);actions[2]={team:'ours',skill:'R',evaluation:'+'};const rallies=Array(4);rallies[1]={servingBefore:'opponent',winner:null,rotationBefore:1,actions};rallies[3]={servingBefore:'ours',winner:'opponent',opponentRotationBefore:0,actions:null};
 for(const r of [[],rallies])assert.deepEqual(plain(summarizeScoutMatch(r,Object.keys(skills))),plain(reference({rallies:r})));
});
test('summary no longer needs a startup bridge and script version agrees with cache and package',()=>{
 assert.doesNotMatch(read('src/vc2055-entry.ts'),/installScoutMatchSummary/);assert.match(core,/VC2081_GENERATED_scoutAnalysis_BEGIN/);const version=require('../../package.json').version;assertReleaseAtLeast(version,'20.7.53');assert.ok(read('service-worker.js').includes(`volley-coach-v${version}`));assert.equal(read('index.html').split(`021-core-scouting-v150-monolithic.js?v=20.7.0&amp;rev=${version}`).length-1,2);
});
