'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const {inspectVideoArchitecture}=require('../../scripts/audit-video-architecture.mjs');
const {readHtmlManifest}=require('../../scripts/html-source.mjs');

test('video audit inventories canonical owners, compatibility wrappers and separate native media surfaces deterministically',()=>{
 const report=inspectVideoArchitecture(root);assert.deepEqual(report.errors,[]);assert.deepEqual(report,inspectVideoArchitecture(root));
 assert.ok(report.counts.rootVideo>0&&report.counts.legacyVideoParts>0&&report.counts.featureVideoSources>0);
 assert.deepEqual(report.owners.VC_VIDEO_REVIEW_API,[{file:'038-v780-match-video-hub-module.js',count:1}]);
 assert.ok(report.wrappers.v780Render.length>1,'wrappers are inventoried, not mistaken for duplicate engines');
 assert.ok(Object.values(report.media).every(n=>n===1));
 assert.ok(report.inventory.some(x=>x.sites.recorder>0));assert.match(report.scope,/no generated copies/);
});
test('audit fails for a duplicate native review owner or missing native player, without modifying original sources',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-video-audit-'));
 try{
  for(const name of fs.readdirSync(root).filter(n=>n.endsWith('.js')||n==='index.html'))fs.copyFileSync(path.join(root,name),path.join(dir,name));
  for(const name of ['src','legacy-src'])fs.cpSync(path.join(root,name),path.join(dir,name),{recursive:true});
  fs.mkdirSync(path.join(dir,'scripts'));fs.copyFileSync(path.join(root,'scripts/html-fragments.json'),path.join(dir,'scripts/html-fragments.json'));
  assert.deepEqual(inspectVideoArchitecture(dir).errors,[]);
  const file=path.join(dir,'999-test-video.js');fs.writeFileSync(file,'window.VC_VIDEO_REVIEW_API={};');
  assert.ok(inspectVideoArchitecture(dir).errors.some(x=>x.includes('VC_VIDEO_REVIEW_API')));fs.unlinkSync(file);
  const views=Object.values(readHtmlManifest(dir));const owner=views.find(n=>fs.readFileSync(path.join(dir,n),'utf8').includes('id="v780-player-video"'));assert.ok(owner);
  const target=path.join(dir,owner);fs.writeFileSync(target,fs.readFileSync(target,'utf8').replace('id="v780-player-video"','id="removed-player"'));
  assert.ok(inspectVideoArchitecture(dir).errors.some(x=>x.includes('v780-player-video')));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
function loader(){
 const source=fs.readFileSync(path.join(root,'038-v780-match-video-hub-module.js'),'utf8'),scripts=[],timers=new Map();let seq=0,now=0,oldCalls=0;
 const old=()=>oldCalls++,window={onYouTubeIframeAPIReady:old};
 const document={scripts,head:{appendChild(s){scripts.push(s);}},createElement(){return {remove(){const i=scripts.indexOf(this);if(i>=0)scripts.splice(i,1);}};},getElementById(){return null;},addEventListener(){}};
 vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'window.__test={ensureYouTubeAPI,state};})();'),{window,document,console,Date:{now:()=>now},setInterval(f){timers.set(++seq,f);return seq;},clearInterval(i){timers.delete(i);}});
 return {window,document,scripts,timers,old,oldCalls:()=>oldCalls,advance(ms){now+=ms;for(const f of [...timers.values()])f();},...window.__test};
}
test('YouTube loading is single-flight, clears poll and failed owned script, then retries successfully',async()=>{
 const f=loader(),first=f.ensureYouTubeAPI();assert.equal(f.ensureYouTubeAPI(),first);assert.equal(f.scripts.length,1);assert.equal(f.timers.size,1);
 f.scripts[0].onerror();await assert.rejects(first,/No se ha podido cargar/);
 assert.equal(f.state.youtubeApiPromise,null);assert.equal(f.scripts.length,0);assert.equal(f.timers.size,0);assert.equal(f.window.onYouTubeIframeAPIReady,f.old);
 const second=f.ensureYouTubeAPI();assert.notEqual(first,second);assert.equal(f.scripts.length,1);assert.equal(f.timers.size,1);f.window.YT={Player(){}};f.window.onYouTubeIframeAPIReady();assert.equal(await second,f.window.YT);assert.equal(f.oldCalls(),1);assert.equal(f.timers.size,0);assert.equal(f.state.youtubeApiPromise,null);assert.equal(f.window.onYouTubeIframeAPIReady,f.old);assert.equal(await f.ensureYouTubeAPI(),f.window.YT);assert.equal(f.scripts.length,1);
});
test('YouTube timeout cleans its own request and does not remove a script owned elsewhere',async()=>{
 const f=loader(),foreign={src:'https://www.youtube.com/iframe_api',remove(){throw Error('foreign script removed');}};f.scripts.push(foreign);
 const p=f.ensureYouTubeAPI();assert.equal(f.scripts.length,1);f.advance(12001);await assert.rejects(p,/Tiempo de espera/);assert.equal(f.timers.size,0);assert.equal(f.scripts[0],foreign);assert.equal(f.state.youtubeApiPromise,null);assert.equal(f.window.onYouTubeIframeAPIReady,f.old);
});
