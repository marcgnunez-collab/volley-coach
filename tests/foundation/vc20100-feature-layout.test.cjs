'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'../..');
test('all relocated modules have a single canonical owner; pure domain is independent of UI and infrastructure',async()=>{
 const {auditFeatureLayout}=await import('../../scripts/audit-feature-layout.mjs'),r=auditFeatureLayout(root);
 assert.deepEqual(r.errors,[]);assert.ok(r.moved>=120);assert.ok(r.owners['features/scouting']>20);assert.ok(r.owners['features/match']>10);assert.ok(r.owners['features/video']>5);assert.ok(r.owners['features/training']>=8);assert.ok(r.owners['infrastructure/storage']>=10);assert.equal(r.owners.domain,14);assert.ok(fs.existsSync(path.join(root,'src/domain/dv-reference-statistics.ts')));assert.ok(fs.existsSync(path.join(root,'src/domain/contact-statistics.ts')));assert.ok(fs.existsSync(path.join(root,'src/domain/dv-formula-profile.ts')));
});
test('feature gate detects resurrected sources, missing canonical files and new dependencies from pure domain to features',async()=>{
 const {auditFeatureLayout}=await import('../../scripts/audit-feature-layout.mjs'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-feature-'));
 try{
  for(const name of ['src/domain','src/features/match','scripts'])fs.mkdirSync(path.join(dir,name),{recursive:true});
  fs.copyFileSync(path.join(root,'tsconfig.json'),path.join(dir,'tsconfig.json'));
  fs.writeFileSync(path.join(dir,'scripts/feature-source-migration.json'),JSON.stringify({schema:'vc-feature-source-migration/1',moves:{'src/domain/old.ts':'src/features/match/new.ts'}}));
  const canonical=path.join(dir,'src/features/match/new.ts'),obsolete=path.join(dir,'src/domain/old.ts'),rule=path.join(dir,'src/domain/rule.ts');
  fs.writeFileSync(canonical,'export const n=1;');fs.writeFileSync(rule,'export const rule=2;');assert.deepEqual(auditFeatureLayout(dir).errors,[]);
  fs.writeFileSync(obsolete,'export {};');assert.ok(auditFeatureLayout(dir).errors.includes('Obsolete source path restored: src/domain/old.ts'));fs.unlinkSync(obsolete);
  fs.writeFileSync(rule,"import {n} from '../features/match/new'; export const rule=n;");assert.ok(auditFeatureLayout(dir).errors.some(e=>e.startsWith('Pure domain dependency escapes')));
  fs.unlinkSync(canonical);assert.ok(auditFeatureLayout(dir).errors.includes('Missing canonical source: src/features/match/new.ts'));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
