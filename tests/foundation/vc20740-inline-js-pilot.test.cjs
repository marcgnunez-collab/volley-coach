'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(require('node:path').resolve(__dirname,'../..'),name),'utf8');

test('extracted cloud runtime retains pinned V21.27.1 source bytes and a synchronous execution slot',()=>{
 const name='inline-v962-cloud-efficient-runtime.js';
 const js=read(name),html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),sw=read('service-worker.js');
 assert.equal(crypto.createHash('sha256').update(js).digest('hex'),
  '74f8ca45bcf8818d2cf68d7c5ce3f23414203a9f9bb049279b2cbf246c32e764');
 const tags=[...html.matchAll(/<script\b[^>]*>/g)].map(m=>m[0]);
 const index=tags.findIndex(tag=>tag.includes('id="v962-cloud-efficient-runtime"'));
 assert.ok(index>0);
 assert.equal(tags[index],'<script id="v962-cloud-efficient-runtime" src="./'+name+'">');
 assert.ok(tags[index-1].includes('id="vc2127-sync-merge"'));
 assert.ok(tags[index-3].includes('id="vc2011-durable-journal"'));
 assert.ok(tags[index+1].includes('id="v1000-match-intelligence-runtime"'));
 // V20.7.41: el precaché agrupa las entradas inline-*.js en un mismo SHELL.push.
 assert.ok(sw.includes("'./"+name+"'"),'el service worker debe precachear '+name);
 assert.ok(!html.includes('Volley Coach V15.3.3: compare-and-set persist'));
});
