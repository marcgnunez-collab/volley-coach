'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {readSource,DIGESTS}=require('../../test-audit/canonical-analysis-fixture.cjs');

const BUNDLE='193-vc19312-video-scoreboard.js';
const HISTORICAL=['189-vc1938-professional-data-engine.js','190-vc1939-rally-search-pro.js'];
const hash=source=>createHash('sha256').update(source).digest('hex');

test('V20.7.27 bundled fixtures preserve original source byte-for-byte without duplicated files',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v20727-fixture-'));
 const destination=path.join(tmp,BUNDLE);
 try{
  fs.writeFileSync(destination,readSource(require('node:path').resolve(__dirname,'../..'),BUNDLE));
  for(const file of HISTORICAL){
   assert.equal(fs.existsSync(path.join(tmp,file)),false);
   const original=readSource(require('node:path').resolve(__dirname,'../..'),file);
   assert.equal(hash(original),DIGESTS[file]);
   assert.equal(readSource(tmp,file),original);
  }
  assert.throws(()=>readSource(tmp,'unregistered-file.js'),/ENOENT/);
 }finally{
  fs.unlinkSync(destination);
  fs.rmdirSync(tmp);
 }
});

test('V20.7.27 test fixtures reject a modified canonical bundle rather than hiding drift',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v20727-drift-'));
 const destination=path.join(tmp,BUNDLE);
 try{
  const actual=readSource(require('node:path').resolve(__dirname,'../..'),BUNDLE);
  const modified=actual.replace('/* Volley Coach V19.3.9', '/* Volley Coach V19.3.X');
  assert.notEqual(modified,actual);
  fs.writeFileSync(destination,modified);
  assert.throws(()=>readSource(tmp,HISTORICAL[1]),/checksum changed/);
 }finally{
  fs.unlinkSync(destination);
  fs.rmdirSync(tmp);
 }
});

test('V20.7.27 canonical Node exports expose historical analysis APIs without expanding browser bundles',()=>{
 const bundle=require('../../test-audit/canonical-analysis-fixture.cjs').requireRuntimeSource(require('node:path').resolve(__dirname,'../..'),'193-vc19312-video-scoreboard.js');
 const data=bundle.VC_DATA_ENGINE_1938;
 const search=bundle.VC_RALLY_SEARCH_1939;
 assert.equal(typeof data.normalize,'function');
 assert.equal(typeof data.filter,'function');
 assert.equal(typeof search.query,'function');
 assert.equal(typeof search.decorate,'function');
 assert.equal(Object.keys(bundle).includes('VC_DATA_ENGINE_1938'),false);
 assert.equal(Object.keys(bundle).includes('VC_RALLY_SEARCH_1939'),false);
});
