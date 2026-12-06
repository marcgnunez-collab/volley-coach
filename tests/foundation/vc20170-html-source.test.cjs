'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const {assembleIndexHtml,readIndexHtml,readHtmlManifest}=require('../../scripts/html-source.mjs');
const shell=fs.readFileSync(path.join(root,'index.html'),'utf8');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
test('canonical source shell assembles the previous complete HTML exactly, except release URLs',()=>{
 const html=readIndexHtml(root),version=require('../../package.json').version;
 const normalized=html.replaceAll('rev='+version,'rev=20.16.1');
 assert.equal(digest(normalized),'22755588bad4ac32ff439c0b36a01e4073078dcc1977aea53edb0c040f13c354');
 assert.ok(Buffer.byteLength(shell)<10000);assert.equal(Object.keys(readHtmlManifest(root)).length,32);
 assert.equal(html.includes('<!--vc-html:'),false);
});
test('missing, duplicate, reordered and unknown HTML slots stop the build',()=>{
 const head='<!--vc-html:head-->\n',body='<!--vc-html:shell-->\n';
 assert.throws(()=>assembleIndexHtml(root,shell.replace(head,'')),/Missing/);
 assert.throws(()=>assembleIndexHtml(root,shell.replace(head,head+head)),/duplicate/);
 assert.throws(()=>assembleIndexHtml(root,shell.replace(head,'TEMP').replace(body,head).replace('TEMP',body)),/reordered/);
 assert.throws(()=>assembleIndexHtml(root,shell.replace(head,'<!--vc-html:unknown-->\n')),/Unknown/);
});
test('a missing physical fragment or nested marker cannot produce partial HTML',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-html-'));
 try{
  const manifest=readHtmlManifest(root);fs.mkdirSync(path.join(dir,'scripts'));fs.writeFileSync(path.join(dir,'scripts/html-fragments.json'),JSON.stringify(manifest));
  for(const name of Object.values(manifest)){const target=path.join(dir,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,name),target);}
  fs.writeFileSync(path.join(dir,'index.html'),shell);
  assert.equal(readIndexHtml(dir),readIndexHtml(root));
  const target=path.join(dir,manifest.analysis);fs.unlinkSync(target);assert.throws(()=>readIndexHtml(dir),/ENOENT/);
  fs.writeFileSync(target,'<!--vc-html:head-->\n');assert.throws(()=>readIndexHtml(dir),/nested/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('Vite expands HTML before existing classic/ESM routing and publication checks',()=>{
 const config=fs.readFileSync(path.join(root,'vite.config.mjs'),'utf8');
 assert.match(config,/preserveBuildOnlyScripts\(assembleIndexHtml\(ROOT,html\)\)/);
 const html=readIndexHtml(root);
 for(const id of ['dashboard','entrenamiento','scout-match-mode','scout-analysis','live-delay-modal','player-form-modal'])assert.ok(html.includes('id="'+id+'"'),id);
});
