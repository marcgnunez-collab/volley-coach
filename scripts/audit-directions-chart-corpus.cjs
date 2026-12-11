'use strict';
// Read-only corpus audit. No match files are written or copied into the repo.
// Usage: node scripts/audit-directions-chart-corpus.cjs /path/to/dvw-directory
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),dir=process.argv[2];if(!dir)throw Error('Indica un directorio con archivos DVW');
const audit=require('../208-vc19320-compatibility-audit.js'),api=require('../legacy-src/workspaces/tactical/206-vc193195-professional-tactical-tables.js.part');
const setter=require('../legacy-src/workspaces/tactical/198-vc193161-distribution-intelligence.js.part');
const cache=new Map();function load(file){file=path.resolve(root,file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(m,m.exports,d=>{assert.ok(d.startsWith('.'));return load(path.resolve(path.dirname(file),d+'.ts'));});return m.exports;}
const {normalizeAnalysisMatch,createAnalysisRotationSelector}=load('src/features/analytics/analysis-normalizer.ts');
const {summarizeDVReference:reference}=load('src/domain/dv-reference-statistics.ts');
function files(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):e.isFile()&&/\.dvw$/i.test(e.name)?[path.join(d,e.name)]:[]);}
const seen=new Set(),rejected=[],totals={imported:0,contacts:0,serves:0,attacks:0,zone:0,cone:0,conflict:0,incomplete:0,groupChecks:0,phaseChecks:0,panelChecks:0,observedPairs:0};
for(const file of files(dir).sort()){
 const bytes=fs.readFileSync(file),sha256=createHash('sha256').update(bytes).digest('hex');if(seen.has(sha256))continue;seen.add(sha256);
 let match;try{match=audit.nativeDVW(audit.parseDVW(audit.decodeDVW(bytes)),'home','DMY').match;}catch(e){rejected.push({sha256,error:e.message});continue;}
 const base=normalizeAnalysisMatch(match),projection={base};
 for(const team of ['ours','opponent']){
  const select=createAnalysisRotationSelector(base,team,'setter',match),entries=setter.dvAttackEntries(projection,team,match),byAttack=new Map(entries.filter(e=>e.attack).map(e=>[e.attack.key,e]));
  for(const skill of ['S','A']){
   const contacts=base.contacts.filter(c=>c.team===team&&c.skill===skill),f={...api.DEFAULT,skill,chart:'directions',rotationBasis:'setter'},m=api.directionModel(projection,team,f,reference,select,entries);
   assert.equal(m.sample.length,contacts.length);assert.equal(m.stats.reference,reference(contacts,skill).referencePct);
   const validZone=z=>Number.isInteger(z?.zone)&&z.zone>=1&&z.zone<=9;
   const expected={zone:0,cone:0,conflict:0,incomplete:0};for(const c of contacts){const a=validZone(c.fields.startZone),b=validZone(c.fields.endZone),cone=/^[1-8]$/.test(c.fields.endCone);expected[cone&&b?'conflict':cone?'cone':a&&b?'zone':'incomplete']++;}assert.deepEqual(m.coverage,expected);
   for(const x of m.sample)if(x.kind==='zone'&&api.observedPoint(x.contact.fields.startCoordinate,x.start)&&api.observedPoint(x.contact.fields.endCoordinate,x.end,true))totals.observedPairs++;
   totals.contacts+=contacts.length;totals[skill==='S'?'serves':'attacks']+=contacts.length;for(const k of Object.keys(expected))totals[k]+=expected[k];
   for(const layout of ['combined','rotation','origin','combo']){const filters={...f,dirLayout:layout},view=api.directionModel(projection,team,filters,reference,select,entries);assert.equal(view.panels.reduce((n,g)=>n+g.stats.total,0),contacts.length);for(const panel of view.panels){const selected=api.directionModel(projection,team,{...filters,dirPanel:panel.key},reference,select,entries);assert.deepEqual(new Set(selected.filtered.map(x=>x.contact.key)),new Set(panel.items.map(x=>x.contact.key)));assert.deepEqual(new Set(selected.rallies.map(r=>r.key)),new Set(panel.items.map(x=>x.contact.rallyKey)));totals.panelChecks++;}for(const g of view.list){const selected=api.directionModel(projection,team,{...filters,dirFocus:g.key},reference,select,entries);assert.deepEqual(selected.filtered.map(x=>x.contact.key),g.items.map(x=>x.contact.key));assert.deepEqual(new Set(selected.rallies.map(r=>r.key)),new Set(g.items.map(x=>x.contact.rallyKey)));totals.groupChecks++;}}
   if(skill==='A')for(const phase of ['reception','dig','freeball','unknown']){const wanted=contacts.filter(c=>(byAttack.get(c.key)?.phase||'unknown')===phase);assert.deepEqual(api.directionModel(projection,team,{...f,dirPhase:phase},reference,select,entries).sample.map(x=>x.contact.key),wanted.map(c=>c.key));totals.phaseChecks++;}
  }
 }
 totals.imported++;
}
assert.equal(totals.zone+totals.cone+totals.conflict+totals.incomplete,totals.contacts);
console.log(JSON.stringify({unique:seen.size,...totals,rejected},null,2));if(!totals.imported||rejected.length)process.exitCode=1;
