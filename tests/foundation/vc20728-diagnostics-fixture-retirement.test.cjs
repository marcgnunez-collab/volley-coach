'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {readSource,DIGESTS}=require('../../test-audit/canonical-analysis-fixture.cjs');

const BUNDLE='vc2073-diagnostics-unified.js';
const SOURCES=['230-vc2050-release-health.js','231-vc2051-scouting-expert.js',
 '232-vc2052-architecture-foundation.js'];
const digest=text=>createHash('sha256').update(text).digest('hex');

test('V20.7.28 three diagnostics modules are recoverable byte-for-byte from one deployed bundle',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v28-diagnostics-'));
 const bundled=path.join(directory,BUNDLE);
 try{
  fs.writeFileSync(bundled,readSource(require('node:path').resolve(__dirname,'../..'),BUNDLE));
  for(const file of SOURCES){
   assert.equal(fs.existsSync(path.join(directory,file)),false);
   const source=readSource(require('node:path').resolve(__dirname,'../..'),file);
   assert.equal(digest(source),DIGESTS[file]);
   assert.equal(readSource(directory,file),source);
  }
 }finally{
  fs.unlinkSync(bundled);
  fs.rmdirSync(directory);
 }
});

test('V20.7.28 diagnostics fixture rejects mutated original code',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v28-diagnostics-drift-'));
 const bundled=path.join(directory,BUNDLE);
 try{
  const code=readSource(require('node:path').resolve(__dirname,'../..'),BUNDLE);
  const altered=code.replace('/* Volley Coach V20.5.2 · Architecture',
   '/* Volley Coach V20.5.X · Architecture');
  assert.notEqual(altered,code);
  fs.writeFileSync(bundled,altered);
  assert.throws(()=>readSource(directory,SOURCES[2]),/checksum changed/);
 }finally{
  fs.unlinkSync(bundled);
  fs.rmdirSync(directory);
 }
});

test('V20.7.28 diagnostics and preflight API are Node-only adapters, not new browser modules',()=>{
 const live=require('../../test-audit/canonical-analysis-fixture.cjs').requireRuntimeSource(require('node:path').resolve(__dirname,'../..'),'vc2073-diagnostics-unified.js');
 assert.equal(typeof live.summarize,'function');
 assert.equal(typeof live.VC_RELEASE_HEALTH_2050.check,'function');
 assert.equal(typeof live.VC_SCOUT_EXPERT_2051.inspect,'function');
 assert.equal(Object.keys(live).includes('VC_RELEASE_HEALTH_2050'),false);
 assert.equal(Object.keys(live).includes('VC_SCOUT_EXPERT_2051'),false);
 assert.deepEqual(Object.keys(live).sort(),['VERSION','collect','mount','render','summarize']);
});
