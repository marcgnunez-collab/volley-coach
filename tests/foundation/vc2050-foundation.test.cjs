'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=require('node:path').resolve(__dirname,'../..');
const html=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,'index.html');
const sw=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,'service-worker.js');
const references=[...html.matchAll(/(?:src|href)=["']\.\/([^"'?#]+)(?:\?[^"']*)?["']/g)].map(x=>x[1]);
const {CLASSIC_BUILD_SOURCES}=require('../../scripts/build-classic-assets.mjs');
const {canonicalSourcePath}=require('../../scripts/publication-policy.mjs');
const absent=[...new Set(references)].filter(f=>!fs.existsSync(path.join(root,canonicalSourcePath(f,CLASSIC_BUILD_SOURCES))));

test('all referenced JavaScript modules exist',()=>{
 assert.deepEqual(absent.filter(f=>f.endsWith('.js')),[]);
});
test('historical uncommitted CSS paths are no longer requested',()=>{
 const known=['vc19-workflow.css','vc1924-clip-studio.css','vc1920-connection-hub.css','vc1922-live-delay.css','vc1923-video-scout-links.css','vc1925-library-health.css','vc1930-tactical-rivals.css','vc1937-analysis-main.css','vc1938-data-engine.css','vc1939-rally-search.css','vc19310-professional-analysis.css'];
 assert.deepEqual(absent,[]);
 for(const name of known){
  assert.ok(!html.includes('./'+name));
  assert.ok(!sw.includes("'./"+name+"'"));
 }
});
