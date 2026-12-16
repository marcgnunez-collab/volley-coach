'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),vm=require('node:vm'),ts=require('typescript'),{gzipSync}=require('node:zlib');
const {readSource}=require('../../test-audit/canonical-analysis-fixture.cjs');
const read=name=>{
 const file=path.join(require('node:path').resolve(__dirname,'../..'),name);
 if(fs.existsSync(file))return fs.readFileSync(file,'utf8');
 const target=Object.entries(groups).find(([,names])=>names.includes(name))?.[0];
 return readSource(require('node:path').resolve(__dirname,'../..'),name,target?{bundle:target,prefix:'VC20718',digest:hashes[name]}:undefined);
};
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const groups={
  "099-vc158-bench-runtime.js": [
    "096-vc155-bench-runtime.js",
    "097-vc156-historical-pro-runtime.js",
    "098-vc157-opponent-intelligence-module.js",
    "099-vc158-bench-runtime.js"
  ],
  "198-vc193161-distribution-intelligence.js": [
    "194-vc193131-scout-video-score-model.js",
    "195-vc19314-integrated-video-workspace.js",
    "196-vc19315-scouting-editor-pro.js",
    "197-vc19316-smart-scouting.js",
    "198-vc193161-distribution-intelligence.js"
  ]
};
const hashes={
  "096-vc155-bench-runtime.js": "282bbce181dfbbd3100fef805bf55408fd10630db7eaea5d602341d69edc82e5",
  "097-vc156-historical-pro-runtime.js": "036038f250eceda82a27ac1e4b7fa06fa1aaf92d13ea50440938fd6ea60c6e1f",
  "098-vc157-opponent-intelligence-module.js": "6056453341cf022008649f6da00391687407118bc31df213cb5f70222bc6847a",
  "099-vc158-bench-runtime.js": "6bda12e75197b8cbb9d6ccabdfe4478f86a4f6312cf20eb2d0fac662941aff5d",
  "194-vc193131-scout-video-score-model.js": "ae5a36e08712bb994d8d1569303b0467d1f978a771c8c440b3cfd2dd1de9f9bc",
  "195-vc19314-integrated-video-workspace.js": "9ea4f7c642ab5e22fcf98ab3f845d440c6ddcec95d17ca628c041b27c13420d8",
  "196-vc19315-scouting-editor-pro.js": "cbce1c03948648359ee514ea5a3ed1f3502ab13b3ee54e82f8f6f95ed8170306",
  "197-vc19316-smart-scouting.js": "8802eef53e8502fdf56518d58e7159cf8e6a1dafc0f6d5d12ec2ae0ad84db94c",
  "198-vc193161-distribution-intelligence.js": "ce4e34c8edeb6cbea31c8ec3d0a80c06b33402094683f2a789bcc78a6013dbb0"
};
const targets=Object.keys(groups),historical=Object.values(groups).flat().filter(name=>!targets.includes(name));
function sourceOf(bundle,name){
 const head='/* VC20718_SOURCE_BEGIN:'+name+' */\n',tail='\n/* VC20718_SOURCE_END:'+name+' */';
 const a=bundle.indexOf(head),b=bundle.indexOf(tail,a+head.length);
 assert.ok(a>=0&&b>a,'source preserved '+name);
 return bundle.slice(a+head.length,b);
}
test('nine legacy scripts preserve exact original JavaScript and isolated IIFEs',()=>{
 let n=0;
 for(const [target,names] of Object.entries(groups)){
  const bundle=read(target);new vm.Script(bundle,{filename:target});
  let previous=-1;
  for(const name of names){
   const at=bundle.indexOf('/* VC20718_SOURCE_BEGIN:'+name+' */');
   assert.ok(at>previous,'execution order '+name);previous=at;
   const source=sourceOf(bundle,name);
   assert.equal(sha(require('../../test-audit/fixtures/dv229-historical.cjs').workspace(name,source)),hashes[name],'frozen SHA '+name);
   if(name!==target)assert.equal(sha(read(name)),hashes[name],'historical original '+name);
   const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
   assert.equal(ast.parseDiagnostics.length,0,'syntax '+name);
   assert.equal(ast.statements.length,1,'isolated IIFE '+name);
   assert.equal(ast.statements[0].kind,ts.SyntaxKind.ExpressionStatement);
   assert.doesNotMatch(source,/document\.currentScript/);
   n++;
  }
 }
 assert.equal(n,9);
});
test('HTML loads two versioned bundles with synchronous/defer timing and drops seven requests',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 const external=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/([^"]+)"[^>]*><\/script>/g)];
 let prev=-1;
 for(const name of targets){
  const matches=external.filter(m=>m[1].split('?')[0]===name);
  assert.equal(matches.length,1,'active '+name);
  if(name.startsWith('099-'))assert.doesNotMatch(matches[0][0],/\bdefer\b/);
  else assert.match(matches[0][0],/\bdefer\b/);
  assert.match(matches[0][0],/rev=20\.7\.18/);
  const position=html.indexOf(matches[0][0]);assert.ok(position>prev);prev=position;
 }
 for(const name of historical)assert.ok(!external.some(m=>m[1].split('?')[0]===name),'removed request '+name);
 assert.equal(historical.length,7);
});
test('new two bundles reduce compressed JavaScript by at least 5.5KB',()=>{
 let before=0,after=0;
 for(const [target,names] of Object.entries(groups)){
  const bundle=read(target);after+=gzipSync(Buffer.from(bundle)).length;
  before+=names.reduce((sum,name)=>sum+gzipSync(Buffer.from(sourceOf(bundle,name))).length,0);
 }
 assert.ok(before-after>5500,'gzip saved '+(before-after));
});
test('PWA references, 89 historical candidates and native writer ownership remain safe',async()=>{
 const sw=read('service-worker.js');
 const shell=sw.slice(sw.indexOf('const SHELL='),sw.indexOf(';',sw.indexOf('const SHELL=')))+
             sw.slice(sw.indexOf('SHELL.push('),sw.indexOf(';',sw.indexOf('SHELL.push(')));
 for(const target of targets)assert.ok(shell.includes("'./"+target+"'"),'precache active '+target);
 for(const name of historical)assert.ok(!shell.includes("'./"+name+"'"),'not precached '+name);
 const {auditRuntimeAssets}=await import('../../scripts/audit-runtime-assets.mjs');
 const audit=auditRuntimeAssets(require('node:path').resolve(__dirname,'../..'));assert.deepEqual(audit.errors,[]);
 assert.ok(audit.retainedCandidates>=89);
 const manifest=JSON.parse(read('scripts/retained-legacy-assets.json'));
 assert.deepEqual(manifest.groups.find(g=>g.identifiedIn==='20.7.18')?.files,historical);
 assert.equal(manifest.updatedIn,require('../../package.json').version);
 const core=read('021-core-scouting-v150-monolithic.js');
 for(const marker of ['window.scoutAwardPoint=','window.scoutUndoRally=','const V902_JOURNAL_DB='])
  assert.ok(core.includes(marker),marker);
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20718-ui-deferred-bundles.test.cjs'));
});

test('private cleanup removes only unreferenced declarations, with exact restoration of the previous active source',()=>{
 const fixture=require('../../test-audit/fixtures/vc212014-unused-private.json');
 for(const [name,id] of [['097-vc156-historical-pro-runtime.js','renderWithPlayers'],['198-vc193161-distribution-intelligence.js','callMatrix']]){
  const target=Object.entries(groups).find(([,names])=>names.includes(name))[0];
  const active=sourceOf(read(target),name),[row]=fixture[name];
  assert.equal(active.split(row.active).length,2);
  const before=active.replace(row.active,()=>row.original);
  const ast=ts.createSourceFile(name,before,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  let declaration=null,uses=0;
  function visit(n){if(ts.isIdentifier(n)&&n.text===id)uses++;if(ts.isFunctionDeclaration(n)&&n.name?.text===id)declaration=n;ts.forEachChild(n,visit);}
  visit(ast);assert.equal(ast.parseDiagnostics.length,0);assert.equal(uses,1);assert.ok(declaration);
  assert.ok(ts.isBlock(declaration.parent),'private block declaration');
  assert.equal(before.split(id).length,2,'no textual references outside declaration');
  assert.equal(active.includes(id),false);
  const start=before.lastIndexOf('\n',declaration.getStart()-1)+1,end=before.indexOf('\n',declaration.end)+1;
  assert.equal(before.slice(0,start)+before.slice(end),active,'no other behavior changed');
  assert.equal(ts.createSourceFile(name,active,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS).parseDiagnostics.length,0);
 }
});
