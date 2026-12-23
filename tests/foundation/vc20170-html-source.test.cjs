'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const {assembleIndexHtml,readIndexHtml,readHtmlManifest}=require('../../scripts/html-source.mjs');
const {restoreDv229Html}=require('../../scripts/verify-dv229-ui.mjs');
const shell=fs.readFileSync(path.join(root,'index.html'),'utf8');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
// Keep the migration digest frozen. Reverse only explicitly approved
// asset-specific cache-key changes before the usual release normalization.
const nativeLayoutUrls=[
  // V21.21.22 revises the existing protected recovery loader, not its position.
  ['./173-vc1915-conflicts-recovery.js?v=20.3.3.1&amp;rev=21.27.1','./173-vc1915-conflicts-recovery.js?v=20.3.3.1'],
 ['./107-vc16034-recording-pro.js?v=16.0.3.4&amp;rev=21.20.11','./107-vc16034-recording-pro.js?v=16.0.3.4'],
 ['./036-v760-remote-camera-module.js?v=19.2.1&amp;hotfix=21.18.32','./036-v760-remote-camera-module.js?v=19.2.1&amp;hotfix=20.7.58'],
 ['./028-v740-live-scout-video-module.js?v=20.7.0&amp;rev=20.7.10&amp;hotfix=21.18.34','./028-v740-live-scout-video-module.js?v=20.7.0&amp;rev=20.7.10&amp;hotfix=20.7.58'],
 [`./193-vc19312-video-scoreboard.js?v=19.3.14&amp;rev=${require('../../package.json').version}`,'./193-vc19312-video-scoreboard.js?v=19.3.14&amp;rev=20.7.27'],
 ['./099-vc158-bench-runtime.js?v=16.0.2.1&amp;rev=20.7.18&amp;historical=21.18.4&amp;cleanup=21.20.14','./099-vc158-bench-runtime.js?v=16.0.2.1&amp;rev=20.7.18'],
 ['./106-vc16033-scouting-clips.js?v=19.2.4&amp;rev=21.18.25','./106-vc16033-scouting-clips.js?v=19.2.4'],
 ['./162-vc1830-video-workspaces.js?v=18.4.3&amp;rev=21.21.1','./162-vc1830-video-workspaces.js?v=18.4.3&amp;rev=20.15.1'],
  ['./198-vc193161-distribution-intelligence.js?v=19.3.19.3&amp;rev=20.7.18&amp;setter=21.10.0&amp;evidence=21.20.12&amp;cleanup=21.20.14','./198-vc193161-distribution-intelligence.js?v=19.3.19.3&amp;rev=20.7.18'],
  ['./147-vc1730-analysis-workspace.js?v=19.1.3&amp;rev=20.7.16&amp;shell=21.4.5','./147-vc1730-analysis-workspace.js?v=19.1.3&amp;rev=20.7.16'],
  ['./166-vc1860-training-planner.js?v=19.1.0&amp;rev=20.7.17&amp;ui=21.4.9','./166-vc1860-training-planner.js?v=19.1.0&amp;rev=20.7.17'],
  ['./vc17-workspace.css?v=17.4.1&amp;ui=21.4.9','./vc17-workspace.css?v=17.4.1'],
  ['./inline-styles-04.css?v=20.7.37&amp;ui=21.4.9','./inline-styles-04.css?v=20.7.37'],
  ['./inline-styles-03.css?v=20.7.37&amp;ui=21.4.9','./inline-styles-03.css?v=20.7.37'],
  ['./vc2071-global-reliability-unified.css?v=20.7.1&amp;ui=21.4.9','./vc2071-global-reliability-unified.css?v=20.7.1'],
  ['./vc2071-professional-workspaces-unified.css?v=20.7.1&amp;rev=21.4.9','./vc2071-professional-workspaces-unified.css?v=20.7.1'],
 ['./vc2075-video-styles-extracted.css?v=20.7.5&amp;ui=21.18.35','./vc2075-video-styles-extracted.css?v=20.7.5'],
 ['./038-v780-match-video-hub-module.js?v=19.3.15&amp;review=21.18.29','./038-v780-match-video-hub-module.js?v=19.3.15'],
  ['./vc2075-analysis-ui-unified.js?v=20.7.5&amp;rev=21.4.2&amp;worksheet=21.17.3&amp;historical=21.18.29&amp;evidence=21.20.12&amp;statistics=21.21.6&amp;formulas=21.27.6','./vc2075-analysis-ui-unified.js?v=20.7.5'],
  ['./vc193161-distribution-intelligence.css?v=19.3.19.3&amp;rev=21.3.0','./vc193161-distribution-intelligence.css?v=19.3.19.3'],
  ['./vc19317-video-montage-pro.css?v=19.3.17&amp;timeline=21.21.15','./vc19317-video-montage-pro.css?v=19.3.17'],
  ['./vc2075-review-tools-unified.js?v=20.7.5&amp;rev=20.7.26&amp;worksheet=21.17.3&amp;drawing=21.18.36&amp;montage=21.21.16','./vc2075-review-tools-unified.js?v=20.7.5&amp;rev=20.7.26'],
  ['./213-vc2021-scouting-speed-pro.js?v=20.7.0&amp;rev=21.27.5','./213-vc2021-scouting-speed-pro.js?v=20.7.0'],
  ['./208-vc19320-compatibility-audit.js?v=20.5.0.3&amp;rev=21.14.0','./208-vc19320-compatibility-audit.js?v=20.5.0.3'],
  ['./089-v152-smart-rally-reports-exchange.js?v=16.3.3&amp;rev=21.6.0','./089-v152-smart-rally-reports-exchange.js?v=16.3.3'],
  ['./040-v800-match-mode-module.js?v=20.7.0&amp;rev=21.7.0','./040-v800-match-mode-module.js?v=20.7.0'],

 ['./132-vc1642-video-studio-pro.js?v=18.4.5&amp;rev=20.7.14&amp;layout=21.2.3&amp;sync=21.18.27','./132-vc1642-video-studio-pro.js?v=18.4.5&amp;rev=20.7.14'],
 ['./vc20241-data-volley-layout-refinement.css?v=20.7.2&amp;rev=21.25.5','./vc20241-data-volley-layout-refinement.css?v=20.7.2'],
 ['./216-vc20241-data-volley-layout-refinement.js?v=20.7.2&amp;rev=21.25.5','./216-vc20241-data-volley-layout-refinement.js?v=20.7.2'],
  ['./vc2073-diagnostics-unified.js?v=20.7.3&amp;rev=21.2.10','./vc2073-diagnostics-unified.js?v=20.7.3&amp;rev=20.7.28'],
  ['./117-vc1610-smart-video-core.js?v=16.1.0&amp;rev=21.2.7','./117-vc1610-smart-video-core.js?v=16.1.0']
];
function normalizeHistoricalHtml(html,version){
 html=restoreDv229Html(html);
 for(const [active,original] of nativeLayoutUrls){
  assert.equal(html.split(active).length,2,'Exactly one approved native layout URL: '+active);
  html=html.replace(active,original);
 }
 return html.replaceAll('rev='+version,'rev=20.16.1');
}
const historicalDigest='22755588bad4ac32ff439c0b36a01e4073078dcc1977aea53edb0c040f13c354';
test('canonical source shell assembles the previous complete HTML exactly, except approved cache and release URLs',()=>{
 const html=readIndexHtml(root),version=require('../../package.json').version;
 const normalized=normalizeHistoricalHtml(html,version);
 assert.equal(digest(normalized),historicalDigest);
 assert.ok(Buffer.byteLength(shell)<10000);assert.equal(Object.keys(readHtmlManifest(root)).length,32);
 assert.equal(html.includes('<!--vc-html:'),false);
});
test('approved cache-key normalization rejects missing or duplicated URLs and detects unrelated HTML drift',()=>{
 const html=readIndexHtml(root),version=require('../../package.json').version;
 for(const [active,original] of nativeLayoutUrls){
  assert.throws(()=>normalizeHistoricalHtml(html.replace(active,original),version),/Exactly one approved/);
  assert.throws(()=>normalizeHistoricalHtml(html.replace(active,active+active),version),/Exactly one approved/);
 }
 assert.notEqual(digest(normalizeHistoricalHtml(html+'<!-- unapproved change -->',version)),historicalDigest);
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
