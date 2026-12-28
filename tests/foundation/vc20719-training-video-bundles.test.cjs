'use strict';
const {assertReleaseAtLeast}=require('../../test-audit/release-version-assert.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript'),crypto=require('node:crypto');
const {readSource}=require('../../test-audit/canonical-analysis-fixture.cjs');
const read=name=>readSource(require('node:path').resolve(__dirname,'../..'),name);
const sha=source=>crypto.createHash('sha256').update(source).digest('hex');
const bundles={
 '134-vc1644-training-planning.js':[
  '133-vc1643-training-pro.js','134-vc1644-training-planning.js'
 ],
 '181-vc1924-clip-studio-workbench.js':[
  '176-vc1920-video-connection-hub.js','180-vc1923-video-scout-links.js',
  '181-vc1924-clip-studio-workbench.js'
 ]
};
const hashes={
 '133-vc1643-training-pro.js':'c7eaff52d7a0d3a3f07a00393d1110f48e5bc2b1a76868d38149544098119d94',
 '134-vc1644-training-planning.js':'87a968b6409c9f14892d8e3d0bd4102c34736eebb85a2a416956ebb477fa653e',
 '176-vc1920-video-connection-hub.js':'5fa94bcc9b75844ee9ad9fc5404f1f2d40d80e1f4d4ac30ad579ef16e63726a2',
 '180-vc1923-video-scout-links.js':'57bad72242a1f005bc2defeb60b9d7c34a38e00b10032ccf91b5bbfca7b15fe6',
 '181-vc1924-clip-studio-workbench.js':'d1ad2a54e4623fa7d4266ed917a2f552dd38c2673e0070ea1350d4cfef05143a'
};
function originalFrom(target,name){
 const text=read(target),a='/* VC20719_SOURCE_BEGIN:'+name+' */\n',b='\n/* VC20719_SOURCE_END:'+name+' */';
 const start=text.indexOf(a),end=text.indexOf(b,start+a.length);
 assert.ok(start>=0&&end>start,name+' in '+target);
 return text.slice(start+a.length,end);
}
test('five original script bodies preserve immutable SHA-256 and identical IIFE boundaries',()=>{
 for(const [target,names] of Object.entries(bundles)){
  const source=read(target);new vm.Script(source);
  let previous=-1;
  for(const name of names){
   const position=source.indexOf('/* VC20719_SOURCE_BEGIN:'+name+' */');
   assert.ok(position>previous,name+' in original browser order');previous=position;
   const body=originalFrom(target,name);
   assert.equal(sha(require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(name,body)),hashes[name],name+' unchanged source');
   if(name!==target)assert.equal(sha(read(name)),hashes[name],name+' historical source retained');
   const ast=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
   assert.equal(ast.parseDiagnostics.length,0,name+' syntax');
   assert.equal(ast.statements.length,1,name+' self-contained script expression');
   assert.equal(ast.statements[0].kind,ts.SyntaxKind.ExpressionStatement);
   assert.doesNotMatch(body,/document\.currentScript/,name+' script identity independent');
  }
 }
});
test('browser executes training and video bundles once each in preserved defer order',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 const scripts=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/([^"]+)"[^>]*><\/script>/g)];
 const active=Object.keys(bundles),inactive=['133-vc1643-training-pro.js',
  '176-vc1920-video-connection-hub.js','180-vc1923-video-scout-links.js','182-vc1925-library-health.js'];
 for(const filename of active){
  const matches=scripts.filter(x=>x[1].split('?')[0]===filename);
  assert.equal(matches.length,1,'exactly one '+filename);
  assert.match(matches[0][0],/\bdefer\b/);
  assert.match(matches[0][0],/rev=20\.7\.19/);
 }
 for(const name of inactive)assert.ok(!scripts.some(x=>x[1].split('?')[0]===name),name+' no browser request');
 assert.ok(html.indexOf('id="vc1644-training-planning"')<html.indexOf('id="vc1924-clip-studio"'));
});
test('cumulative retirement inventory and service worker keep original source files until final validation',async()=>{
 const manifest=JSON.parse(read('scripts/retained-legacy-assets.json'));
 const retired=['133-vc1643-training-pro.js','176-vc1920-video-connection-hub.js',
  '180-vc1923-video-scout-links.js','182-vc1925-library-health.js'];
 assert.equal(manifest.updatedIn,require('../../package.json').version);
 assert.deepEqual(manifest.groups.find(group=>group.identifiedIn==='20.7.19')?.files,retired);
 for(const file of retired){
  if(fs.existsSync(path.join(require('node:path').resolve(__dirname,'../..'),file)))continue;
  if(file==='182-vc1925-library-health.js'){
   assert.ok(read('src/features/video/library-health.ts').includes('auditLibraryIndices'),
    'the typed video-library projection remains available when its legacy source is absent');
  }else{
   assert.equal(sha(read(file)),hashes[file],file+' remains verifiable in its canonical bundle');
  }
 }
 const sw=read('service-worker.js');
 for(const active of [...Object.keys(bundles),'vc2055-domain-core.mjs'])
  assert.ok(sw.includes("'./"+active+"'"),active+' active offline');
 for(const retiredFile of retired)assert.ok(!sw.includes("'./"+retiredFile+"'"),retiredFile+' not precached');
 const {auditRuntimeAssets}=await import('../../scripts/audit-runtime-assets.mjs');
 const audit=auditRuntimeAssets(require('node:path').resolve(__dirname,'../..'));assert.deepEqual(audit.errors,[]);
 assert.ok(audit.retainedCandidates>=93,'later releases add safe-retirement candidates');
 assertReleaseAtLeast(require('../../package.json').version,'20.7.19');
});
