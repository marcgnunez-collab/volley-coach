'use strict';
/* Test-only resolver of the exact production CAS writer after step 4b. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const FILE='inline-v962-cloud-efficient-runtime.js';
const SHA256='0abd546c0066fd0f5c6b743e53915d6276267d71a85d156ffe6272ea9f657ccf';
module.exports=function productionCasScript(){
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const tags=[...html.matchAll(/<script\b[^>]*\bid="v962-cloud-efficient-runtime"[^>]*>([\s\S]*?)<\/script>/g)];
 assert.equal(tags.length,1,'exactly one production CAS script must load');
 const tag=tags[0][0];
 assert.ok(tag.includes('src="./'+FILE+'"'),'CAS writer must load from the root external script');
 assert.doesNotMatch(tag,/\b(?:async|defer|type=)/,'CAS writer must remain synchronous classic JavaScript');
 assert.equal(tags[0][1],'','external CAS script must not have a second inline body');
 const source=fs.readFileSync(path.join(root,FILE),'utf8');
 assert.equal(crypto.createHash('sha256').update(source).digest('hex'),SHA256,
  'production CAS writer bytes differ from the frozen original');
 const sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 assert.ok(sw.includes("SHELL.push('./"+FILE+"');"),'CAS writer must be precached offline');
 return source;
};
