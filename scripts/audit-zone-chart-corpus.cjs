'use strict';
// Read-only corpus audit. No match files are written or copied into the repo.
// Usage: node scripts/audit-zone-chart-corpus.cjs /path/to/dvw-directory
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),dir=process.argv[2];if(!dir)throw Error('Indica un directorio con archivos DVW');
const audit=require('../208-vc19320-compatibility-audit.js'),api=require('../legacy-src/workspaces/tactical/206-vc193195-professional-tactical-tables.js.part');
const cache=new Map();function load(file){file=path.resolve(root,file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;new Function('module','exports','require',js)(m,m.exports,d=>{assert.ok(d.startsWith('.'));return load(path.resolve(path.dirname(file),d+'.ts'));});return m.exports;}
const {normalizeAnalysisMatch,createAnalysisRotationSelector}=load('src/features/analytics/analysis-normalizer.ts');
const {summarizeDVReference:reference}=load('src/domain/dv-reference-statistics.ts');
function files(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):e.isFile()&&/\.dvw$/i.test(e.name)?[path.join(d,e.name)]:[]);}
const seen=new Set(),rejected=[],totals={imported:0,contacts:0,attacks:0,defaultFieldLocated:0,defaultFieldZones789:0,defaultFieldMissing:0,defaultFieldQuadrants:0,attacksWithTarget:0,fieldChecks:0,groupChecks:0,selectionChecks:0,rotationChecks:0};
const skills=['S','R','E','A','B','D','F','C'],fields=['startZone','endZone','contactZone','setTarget'],zones=[1,2,3,4,5,6,7,8,9],quads=['C','B','D','A','unknown'];
for(const file of files(dir).sort()){
 const bytes=fs.readFileSync(file),sha256=createHash('sha256').update(bytes).digest('hex');if(seen.has(sha256))continue;seen.add(sha256);
 let match;try{match=audit.nativeDVW(audit.parseDVW(audit.decodeDVW(bytes)),'home','DMY').match;}catch(e){rejected.push({sha256,error:e.message});continue;}
 const base=normalizeAnalysisMatch(match),projection={base};
 for(const team of ['ours','opponent']){
  const select=createAnalysisRotationSelector(base,team,'setter',match);
  for(const skill of skills){
   const contacts=base.contacts.filter(c=>c.team===team&&c.skill===skill),f={...api.DEFAULT,skill};totals.contacts+=contacts.length;if(skill==='A')totals.attacks+=contacts.length;
   const def=api.courtModel(projection,team,f,reference);totals.defaultFieldLocated+=def.located.length;totals.defaultFieldMissing+=def.unknown;totals.defaultFieldZones789+=def.located.filter(x=>x.location.zone>=7).length;totals.defaultFieldQuadrants+=def.located.filter(x=>x.location.quadrant).length;
   for(const field of fields){
    const model=api.courtModel(projection,team,{...f,field},reference),expected=contacts.filter(c=>zones.includes(c.fields?.[field]?.zone));assert.equal(model.observed.length,contacts.length);assert.equal(model.located.length,expected.length);assert.equal(model.unknown,contacts.length-expected.length);assert.equal(model.zoneGroups.length,9);assert.equal(model.overall.reference,reference(contacts,skill).referencePct);
    for(const g of model.zoneGroups){const rows=expected.filter(c=>c.fields[field].zone===g.zone);assert.deepEqual(g.items.map(x=>x.contact.key),rows.map(c=>c.key));for(const q of quads){const actual=g.items.filter(x=>q==='unknown'?!x.location.quadrant:x.location.quadrant===q),wanted=rows.filter(c=>q==='unknown'?!c.fields[field].quadrant:c.fields[field].quadrant===q);assert.deepEqual(actual.map(x=>x.contact.key),wanted.map(c=>c.key));totals.groupChecks++;}}
    assert.equal(model.groups('zones').reduce((n,g)=>n+g.stats.total,0),contacts.length);totals.fieldChecks++;
   }
   if(contacts.length){for(const z of zones)for(const q of quads){const selected=api.courtModel(projection,team,{...f,zone:z,quadrant:q},reference),wanted=contacts.filter(c=>c.fields?.[def.field]?.zone===z&&(q==='unknown'?!c.fields[def.field].quadrant:c.fields[def.field].quadrant===q));assert.deepEqual(selected.filtered.map(x=>x.contact.key),wanted.map(c=>c.key));assert.deepEqual(new Set(selected.rallies.map(r=>r.key)),new Set(wanted.map(c=>c.rallyKey)));totals.selectionChecks++;}}
   for(const basis of ['recorded','setter']){const model=api.courtModel(projection,team,{...f,rotationBasis:basis},reference,select);assert.equal(model.groups('rotations').reduce((n,g)=>n+g.stats.total,0),contacts.length);for(const g of model.groups('rotations')){const rot=g.key==='Sin rotación'?'unknown':g.key.slice(1),selected=api.courtModel(projection,team,{...f,rotationBasis:basis,rotation:rot},reference,select);assert.equal(selected.filtered.length,g.stats.total);totals.rotationChecks++;}}
   if(skill==='A'){const model=api.courtModel(projection,team,{...f,mode:'target'},reference);totals.attacksWithTarget+=model.tagged.filter(x=>x.target).length;assert.equal(model.groups('targets').reduce((n,g)=>n+g.stats.total,0),contacts.length);for(const g of model.groups('targets')){const selected=api.courtModel(projection,team,{...f,mode:'target',focus:{kind:'targets',key:g.key}},reference);assert.equal(selected.filtered.length,g.stats.total);totals.selectionChecks++;}}
  }
 }
 totals.imported++;
}
assert.equal(totals.defaultFieldLocated+totals.defaultFieldMissing,totals.contacts);
console.log(JSON.stringify({unique:seen.size,...totals,rejected},null,2));
if(!totals.imported||rejected.length)process.exitCode=1;
