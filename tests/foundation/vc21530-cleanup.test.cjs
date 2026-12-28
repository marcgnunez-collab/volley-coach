'use strict';
// V21.53.0: code that was already overridden by a later version, or that nobody
// called, was removed. These checks keep it from coming back and prove that the
// rest of each file is unchanged.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'../..');
const {restoreCleanup}=require('../../test-audit/fixtures/vc21530-cleanup.cjs');
const rows=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'test-audit/fixtures/vc21530-cleanup.json.gz'))).toString('utf8'));
test('code removed as repeated or unused does not come back',()=>{
 for(const [file,changes] of Object.entries(rows)){
  const source=fs.readFileSync(path.join(root,file),'utf8');
  for(const {active,original} of changes){
   // A few rows only move the blank lines between two source parts.
   if(original.replace(/\s/g,'')!==active.replace(/\s/g,''))assert.ok(!source.includes(original),'Removed code is back in '+file);
   assert.ok(source.includes(active),'Unexpected change next to removed code in '+file);
  }
 }
});
test('a change next to removed code is not hidden by the historical projection',()=>{
 const [file,changes]=Object.entries(rows).find(([,list])=>list.length>1);
 const source=fs.readFileSync(path.join(root,file),'utf8');
 const at=source.indexOf(changes[0].active);
 assert.throws(()=>restoreCleanup(file,source.slice(0,at)+source.slice(at+changes[0].active.length)));
});
