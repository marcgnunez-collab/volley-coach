'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=require('node:path').resolve(__dirname,'../..');

test('published assets reference the versioned bundle and Vite replaces the module entrypoint',()=>{
 const html=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,'index.html');
 const css=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,'vc2055-domain.css');
 const sw=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,'service-worker.js');
 const packageFile=require('../../package.json');
 assert.equal(packageFile.version,require('../../scripts/retained-legacy-assets.json').updatedIn);
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc2056-shadow-validation.test.cjs'));
 assert.ok(html.includes('vc2055-domain-core.mjs?v=20.7.0'));
 assert.ok(html.includes('vc2055-domain.css?v=20.7.0'));
 assert.ok(sw.includes('shadow-validation-20.5.6'));
 const dist=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,'dist/index.html');
 assert.match(dist,/assets\/index-[\w-]+\.js/,'Vite should replace the module entrypoint with a hashed bundle');
 assert.equal(fs.existsSync(path.join(root,'dist/vc2055-domain-core.mjs')),false,
  'the stable domain module remains in source only; Vite uses the hashed bundle');
});
