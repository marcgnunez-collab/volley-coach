'use strict';
// Read-only corpus audit: node scripts/audit-combination-analysis-corpus.cjs /path/to/dvw
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),dir=process.argv[2];if(!dir)throw Error('Indica un directorio con archivos DVW');
const audit=require('../208-vc19320-compatibility-audit.js'),api=require('../legacy-src/workspaces/tactical/206-vc193195-professional-tactical-tables.js.part'),setter=require('../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
const cache=new Map();function load(file){file=path.resolve(root,file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(m,m.exports,d=>{assert.ok(d.startsWith('.'));return load(path.resolve(path.dirname(file),d+'.ts'));});return m.exports;}
const {normalizeAnalysisMatch,createAnalysisRotationSelector}=load('src/features/analytics/analysis-normalizer.ts'),{summarizeDVReference:reference}=load('src/domain/dv-reference-statistics.ts');
function files(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):e.isFile()&&/\.dvw$/i.test(e.name)?[path.join(d,e.name)]:[]);}
const seen=new Set(),rejected=[],totals={imported:0,attacks:0,coded:0,missing:0,conflict:0,withoutDirection:0,cellChecks:0,phaseChecks:0,referenceChecks:0};
for(const file of files(dir).sort()){
 const bytes=fs.readFileSync(file),sha256=createHash('sha256').update(bytes).digest('hex');if(seen.has(sha256))continue;seen.add(sha256);
 let match;try{match=audit.nativeDVW(audit.parseDVW(audit.decodeDVW(bytes)),'home','DMY').match;}catch(e){rejected.push({sha256,error:e.message});continue;}
 const base=normalizeAnalysisMatch(match),projection={base};
 for(const team of ['ours','opponent']){
  const select=createAnalysisRotationSelector(base,team,'setter',match),entries=setter.dvAttackEntries(projection,team,match),byAttack=new Map(entries.filter(e=>e.attack).map(e=>[e.attack.key,e])),catalog=match.dvImport?.catalogs?.attacks||[],contacts=base.contacts.filter(c=>c.team===team&&c.skill==='A'),f={...api.DEFAULT,rotationBasis:'setter'},model=opts=>api.combinationModel(projection,team,{...f,...opts},reference,select,entries,catalog),v=model({});
  const code=c=>{const a=String(c.fields.combo||'').trim().toUpperCase(),b=String(c.fields.attackCode||'').trim().toUpperCase();return a&&b&&a!==b?'!conflict':a||b||'!unknown';};
  assert.equal(v.sample.length,contacts.length);assert.equal(v.coded,contacts.filter(c=>!code(c).startsWith('!')).length);totals.attacks+=contacts.length;totals.coded+=v.coded;totals.missing+=contacts.filter(c=>code(c)==='!unknown').length;totals.conflict+=contacts.filter(c=>code(c)==='!conflict').length;totals.withoutDirection+=v.withoutDirection;
  for(const detail of ['team','players','rotation','sets']){const m=model({combDetail:detail});assert.equal(m.rows[0].cells.reduce((n,c)=>n+c.stats.total,0),contacts.length);if(detail!=='team')assert.equal(m.rows.slice(1).reduce((n,r)=>n+r.stats.total,0),contacts.length);for(const r of m.rows){for(const cell of r.cells){const key=c=>c.contact.key,expected=r.items.filter(x=>code(x.contact)===cell.key);assert.deepEqual(cell.items.map(key),expected.map(key));assert.equal(cell.stats.reference,reference(expected.map(x=>x.contact),'A').referencePct);totals.referenceChecks++;const drill=model({combDetail:detail,combFocus:{row:r.key,code:cell.key}});assert.deepEqual(drill.filtered.map(key),expected.map(key));assert.deepEqual(new Set(drill.rallies.map(r=>r.key)),new Set(expected.map(x=>x.contact.rallyKey)));totals.cellChecks++;}}}
  for(const phase of ['reception','dig','freeball','unknown']){const wanted=contacts.filter(c=>(byAttack.get(c.key)?.phase||'unknown')===phase);assert.deepEqual(model({combPhase:phase}).sample.map(x=>x.contact.key),wanted.map(c=>c.key));totals.phaseChecks++;}
 }
 totals.imported++;
}
assert.equal(totals.attacks,totals.coded+totals.missing+totals.conflict);console.log(JSON.stringify({unique:seen.size,...totals,rejected},null,2));if(!totals.imported||rejected.length)process.exitCode=1;
