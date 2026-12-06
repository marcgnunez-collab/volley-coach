'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {createHash}=require('node:crypto');
const {readSource}=require('../../test-audit/canonical-analysis-fixture.cjs');

const file='029-v750-professional-reports-module.js';
const target='030-v752-native-pdf-fix.js';
const digest='a50a6dbabdb4d81490ef2f08095aca2b9f8e8998f236131ab0c0f4857aefb63e';
const frozen={bundle:target,prefix:'VC20711',digest};

test('V20.7.30 independently configured source fixtures keep the original PDF report bytes',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v30-parity-'));
 const bundled=path.join(temp,target);
 try{
  fs.writeFileSync(bundled,readSource(require('node:path').resolve(__dirname,'../..'),target));
  assert.equal(fs.existsSync(path.join(temp,file)),false);
  const original=readSource(require('node:path').resolve(__dirname,'../..'),file,frozen);
  assert.equal(createHash('sha256').update(original).digest('hex'),digest);
  assert.equal(readSource(temp,file,frozen),original);
  assert.throws(()=>readSource(temp,file,{...frozen,digest:'0'.repeat(64)}),/checksum changed/);
  assert.throws(()=>readSource(temp,'../outside.js',frozen),/ENOENT/);
 }finally{
  fs.unlinkSync(bundled);
  fs.rmdirSync(temp);
 }
});

test('V20.7.30 missing original has no unverified reconstruction fallback',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v30-no-fixture-'));
 try{
  assert.throws(()=>readSource(temp,file),/ENOENT/);
  assert.throws(()=>readSource(temp,file,{bundle:target,prefix:'VC20711',digest:'bad'}),/ENOENT/);
 }finally{fs.rmdirSync(temp)}
});

test('V20.7.30 CSS sources preserve the exact final newline and frozen checksum',()=>{
 const cssBundle='vc2074-club-workspace-unified.css';
 const historical='vc193192-professional-club.css';
 const meta={bundle:cssBundle,prefix:'VC2074',newline:true,
  digest:'b08247a01daf6883d383c8f4519ce6f75777f43908dd772d22d0bb5b3741a43d'};
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v30-css-parity-'));
 const bundled=path.join(temp,cssBundle);
 try{
  fs.copyFileSync(path.join(require('node:path').resolve(__dirname,'../..'),require('../../scripts/publication-policy.mjs').STYLE_SOURCES[cssBundle]),bundled);
  const original=readSource(require('node:path').resolve(__dirname,'../..'),historical,meta);
  assert.equal(original.endsWith('\n'),true);
  assert.equal(createHash('sha256').update(original).digest('hex'),meta.digest);
  assert.equal(readSource(temp,historical,meta),original);
 }finally{
  fs.unlinkSync(bundled);
  fs.rmdirSync(temp);
 }
});
