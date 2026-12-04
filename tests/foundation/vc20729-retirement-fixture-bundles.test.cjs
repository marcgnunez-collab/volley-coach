'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {createHash}=require('node:crypto');
const {readSource,DIGESTS}=require('../../test-audit/canonical-analysis-fixture.cjs');

const bundled={
 'vc20722-sync-bridge-unified.js':[
  '218-vc2030-confirmed-realtime.js','083-v138-realtime-mobile-runtime.js',
  '219-vc2030-sync-status.js','220-vc2031-entity-commands.js',
  '221-vc2031-operation-pilot.js','222-vc2032-migration-planner.js',
  '223-vc2032-controlled-migration.js','224-vc20321-competition-sync-diagnostics.js'
 ],
 '134-vc1644-training-planning.js':['133-vc1643-training-pro.js'],
 '181-vc1924-clip-studio-workbench.js':[
  '176-vc1920-video-connection-hub.js','180-vc1923-video-scout-links.js'
 ]
};
const sha=source=>createHash('sha256').update(source).digest('hex');

test('V20.7.29 eleven historical modules are byte-identical to the three current bundles',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v29-fixtures-'));
 const copied=[];
 try{
  for(const bundle of Object.keys(bundled)){
   const destination=path.join(tmp,bundle);
   fs.writeFileSync(destination,readSource(require('node:path').resolve(__dirname,'../..'),bundle));
   copied.push(destination);
  }
  for(const [bundle,files] of Object.entries(bundled)){
   assert.ok(fs.existsSync(path.join(tmp,bundle)));
   for(const name of files){
    assert.equal(fs.existsSync(path.join(tmp,name)),false);
    const original=readSource(require('node:path').resolve(__dirname,'../..'),name);
    assert.equal(sha(original),DIGESTS[name]);
    assert.equal(readSource(tmp,name),original);
   }
  }
 }finally{
  for(const destination of copied)fs.unlinkSync(destination);
  fs.rmdirSync(tmp);
 }
});

test('V20.7.29 sync bridge fixture fails closed on an altered segment',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'volley-v29-sync-drift-'));
 const destination=path.join(tmp,'vc20722-sync-bridge-unified.js');
 try{
  const original=fs.readFileSync(path.join(require('node:path').resolve(__dirname,'../..'),'vc20722-sync-bridge-unified.js'),'utf8');
  const changed=original.replace('/* Volley Coach V20.3.0 — confirmed Realtime protocol.',
   '/* Volley Coach V20.3.X — confirmed Realtime protocol.');
  assert.notEqual(changed,original);
  fs.writeFileSync(destination,changed);
  assert.throws(()=>readSource(tmp,'218-vc2030-confirmed-realtime.js'),/checksum changed/);
 }finally{
  fs.unlinkSync(destination);
  fs.rmdirSync(tmp);
 }
});
