'use strict';
// Read-only optional audit of an authorized local DVW corpus; no match data written.
// Usage: node scripts/audit-setter-analysis-corpus.cjs /path/to/dvw-directory
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),dir=process.argv[2];if(!dir)throw Error('Indica un directorio con archivos DVW');
const audit=require('../208-vc19320-compatibility-audit.js'),api=require('../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
const cache=new Map();function load(file){file=path.resolve(root,file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(m,m.exports,d=>{assert.ok(d.startsWith('.'));return load(path.resolve(path.dirname(file),d+'.ts'));});return m.exports;}
const {normalizeAnalysisMatch,createAnalysisRotationSelector,createScoreContextMatcher}=load('src/features/analytics/analysis-normalizer.ts');
function files(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):e.isFile()&&/\.dvw$/i.test(e.name)?[path.join(d,e.name)]:[]);}
const seen=new Set(),rejected=[],totals={imported:0,attacks:0,lateClose:0,other:0,unknown:0,explicitAttackerGroups:0,eligibleExplicitAttackerGroups:0,destinationChecks:0};
for(const file of files(dir).sort()){
 const bytes=fs.readFileSync(file),sha256=createHash('sha256').update(bytes).digest('hex');if(seen.has(sha256))continue;seen.add(sha256);
 let match;try{match=audit.nativeDVW(audit.parseDVW(audit.decodeDVW(bytes)),'home','DMY').match;}catch(e){rejected.push({sha256,error:e.message});continue;}
 for(const team of ['ours','opponent']){
  const projection={base:normalizeAnalysisMatch(match)},filters={...api.dvDefaults(),view:'advanced',phase:'',rotationBasis:'setter'},rows=api.dvFilter(api.dvViewRows(projection,team,match,filters,createAnalysisRotationSelector,createScoreContextMatcher),filters);
  assert.equal(new Set(rows.map(e=>e.key)).size,rows.length);
  totals.attacks+=rows.length;totals.lateClose+=rows.filter(e=>e.scoreContext==='late-close').length;totals.other+=rows.filter(e=>e.scoreContext==='other').length;totals.unknown+=rows.filter(e=>e.scoreContext==='unknown').length;
  for(const setterScope of ['explicit','lineup'])for(const advancedDimension of ['attacker','zone','type','combo']){
   const f={...filters,setterScope,advancedDimension},summary=api.dvAdvancedSummary(rows,f);
   assert.equal(summary.n,rows.length);assert.equal(summary.groups.reduce((n,g)=>n+g.n,0),rows.length);
   const check=(g,focus)=>{
    assert.equal(api.dvFocus(rows,{...f,focus}).length,g.n);assert.equal(g.grades.rated+g.grades.unrated,g.n);assert.equal(g.known+g.missing,g.n);assert.equal(g.destinations.reduce((n,d)=>n+d.n,0),g.n);
    for(const d of g.destinations){assert.equal(api.dvFocus(rows,{...f,focus:{...focus,advancedDestination:d.key}}).length,d.n);totals.destinationChecks++;}
   };
   for(const g of summary.groups){
    const focus={connectionSetter:g.setter};check(g,focus);
    for(const [list,key,field] of [[g.contexts,'advancedContext','context'],[g.sets,'advancedSet','set'],[g.rotations,'rotation','rotation']]){assert.equal(list.reduce((n,x)=>n+x.n,0),g.n);for(const x of list)check(x,{...focus,[key]:x[field]});}
    assert.equal(g.eligible,!!g.setter&&g.known>=10);if(g.eligible){assert.ok(g.topShare>0&&g.topShare<=100);assert.ok(g.effective>=1&&g.effective<=g.destinations.filter(d=>d.key).length+.01);}else{assert.equal(g.topShare,null);assert.equal(g.effective,null);}
    if(setterScope==='explicit'&&advancedDimension==='attacker'){totals.explicitAttackerGroups++;totals.eligibleExplicitAttackerGroups+=Number(g.eligible);}
   }
  }
 }
 totals.imported++;
}
assert.equal(totals.lateClose+totals.other+totals.unknown,totals.attacks);
console.log(JSON.stringify({unique:seen.size,...totals,rejected},null,2));
if(!totals.imported||rejected.length)process.exitCode=1; // rejected inputs are explicit, not silently counted as valid.
