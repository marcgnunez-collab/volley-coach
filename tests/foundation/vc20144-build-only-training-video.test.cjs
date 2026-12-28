'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const expected={
 "002-core-training-v150-monolithic.js": "e2560d626275c21b52dded9d66e559a67d7ad0d1a8fa4c171fba4114ef03a980",
 "vc20101-training-menu.js": "45ce0cd52a3321df4ca863922a6b2d5a406fd572e61e2176fd05ed95de2d7efe",
 "226-vc2040-training-pro-workflow.js": "b4149f80a4d86d7cdd132403081a5ee07e28bc6e7ec05d54cdb1555352deca55",
 "179-vc1923-video-timeline-model.js": "e51f70a467436ee79c283d05074eb1bcc7481fd26fdadd75fdbb4249f7e7133d"
};
test('four retired classic outputs reproduce V20.14.3 after reversing the explicit UI mount call and keep published URLs',async()=>{
 const {CLASSIC_BUILD_SOURCES,renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 for(const [name,digest] of Object.entries(expected)){assert.ok(!fs.existsSync(path.join(root,name)),name);assert.ok(Object.hasOwn(CLASSIC_BUILD_SOURCES,name));const body=renderClassicAsset(root,name);assert.equal(createHash('sha256').update(name==='002-core-training-v150-monolithic.js'?require('../../test-audit/fixtures/deferred-dialog-historic.cjs').restoreDeferredTrainingDialogs(body.toString('utf8')):require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(name,body.toString('utf8'))).digest('hex'),digest,name);new vm.Script(body.toString('utf8'),{filename:name});assert.ok(html.includes('./'+name),name);assert.ok(sw.includes("'./"+name+"'"),name);}
});
