 'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const vm=require('node:vm');
const root=require('node:path').resolve(__dirname,'../..');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,name);
const source='inline-v5117-v51113-postmatch-stats.js';
const html=read('index.html');
const script=read(source);
const sw=read('service-worker.js');
const sources=JSON.parse(read('test-audit/fixtures/inline-v5117-v51113-sources.json')).scripts;
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const escaped=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

test('seven classic inline blocks are consolidated into exactly one external classic script',()=>{
 assert.equal(sources.length,7);
 const tag=`<script id="v5117-v51113-postmatch-stats" src="./${source}?v=20.7.41" data-vc-module="true"></script>`;
 assert.ok(html.includes(tag));
 assert.ok(!html.includes(`<script id="${sources[0].id}">`));
 assert.equal((html.match(new RegExp(escaped(source),'g'))||[]).length,1);
 assert.ok(html.indexOf(tag)>html.indexOf('v5116-pdf-summary-patch'));
 assert.ok(html.indexOf(tag)<html.indexOf('v610-workspace-script'));
});
test('the seven source bodies preserve bytes and execution order',()=>{
 let last=-1;
 for(const sourceBlock of sources){
  const start=`/* VC20741_SOURCE_BEGIN:${sourceBlock.id} */\n`;
  const finish=`\n/* VC20741_SOURCE_END:${sourceBlock.id} */`;
  const a=script.indexOf(start),b=script.indexOf(finish,a+start.length);
  assert.ok(a>last&&b>a,sourceBlock.id+' exists in order');
  const body=require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup('v5117-postmatch-script.part',script.slice(a+start.length,b));
  assert.equal(sha(body),sourceBlock.sha256,sourceBlock.id+' identical source');
  assert.equal(Buffer.byteLength(body),sourceBlock.bytes);
  new vm.Script(body,{filename:sourceBlock.id+'.js'});
  last=b;
 }
 new vm.Script(script,{filename:source});
});
test('offline assets registered in service worker without changing network-first policy',()=>{
 assert.ok(sw.includes(`'./${source}'`));
 assert.ok(sw.includes("'./inline-v962-cloud-efficient-runtime.js'"));
 assert.ok(sw.includes("const CACHE_NAME='volley-coach-v"+require('../../package.json').version+"';"));
 assert.ok(sw.includes("response=await fetch(request,{cache:'no-store'})"));
});
