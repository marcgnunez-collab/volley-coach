'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../038-v780-match-video-hub-module.js'),'utf8');
function fixture(){
 const actions=[10,20,30,99,110].map((time,i)=>({id:i+1,scoutMs:time*1000,skill:'A',evaluation:'#',team:'ours'}));
 const match={id:1,video:{syncOffset:0},sets:[{number:1,rallies:[{id:1,actions}]}]},other={id:2,sets:[]};let scope='club';
 const listeners={},timeouts=new Map(),cleared=[],alerts=[],player={src:'blob:test',duration:100,currentTime:0,paused:true,ended:false,dataset:{},classList:{add(){},remove(){}},play(){this.paused=false;this.ended=false;return Promise.resolve()},pause(){this.paused=true},load(){},removeAttribute(){this.src=''},addEventListener(n,f){listeners[n]=f}};
 const elements={'v780-player-video':player,'v780-match':{value:'1'},'v780-playlist-state':{textContent:''}};
 const window={VC_SCOUT_VIDEO_BRIDGE:{getMatches:()=>[match,other],getActiveId:()=>1,getTeamId:()=>scope}},document={getElementById:id=>elements[id]||null,addEventListener(){},querySelectorAll:()=>[]};let id=0;
 vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'window.__test={state,sourceGuard,releaseVideo,startPlaylist,nextPlaylist,mediaEnded,mediaTick,finishSegment,timeline,playRow,openHistoricalBatch,playHistoricalBatch,closeHistoricalQueue};})();'),{window,document,console,Event,alert:x=>alerts.push(x),setTimeout:f=>{timeouts.set(++id,f);return id},clearTimeout:n=>{if(timeouts.has(n))cleared.push(timeouts.get(n));timeouts.delete(n)},clearInterval(){}});
 const api=window.__test;Object.assign(api.state,{fileMatchId:1,fileScope:scope});
 return {window,api,match,other,player,listeners,timeouts,cleared,alerts,elements,actions,rows:()=>api.timeline(match).filter(r=>r.type==='action'),setScope:x=>scope=x,run(){const entry=timeouts.entries().next().value;if(entry){timeouts.delete(entry[0]);entry[1]()}}};
}
function start(f,rows=f.rows().slice(0,3)){assert.equal(f.api.startPlaylist(rows,'Prueba'),true);}
function finish(f){f.player.currentTime=f.api.state.stopAt;f.listeners.timeupdate();}
test('native timeupdate and ended share one completion, never skip queued action and clear on final end',()=>{
 const f=fixture();start(f,[f.rows()[3],f.rows()[0],f.rows()[1]]);assert.equal(f.player.currentTime,91);assert.equal(f.api.state.stopAt,100);
 f.player.currentTime=100;f.player.ended=true;f.listeners.ended();f.listeners.timeupdate();f.listeners.ended();assert.equal(f.timeouts.size,1);f.run();assert.equal(f.api.state.playlistIndex,1);assert.equal(f.api.state.selectedKey,'a:1:1:1');
 f.listeners.ended();assert.equal(f.timeouts.size,0);finish(f);f.run();assert.equal(f.api.state.selectedKey,'a:1:1:2');finish(f);f.run();assert.equal(f.api.state.playlist.length,0);assert.equal(f.timeouts.size,0);assert.equal(f.elements['v780-playlist-state'].textContent,'Playlist terminada.');
});
test('both finish notifications for YouTube schedule a single advance and late ended is ignored',()=>{
 const f=fixture(),p=f.player;Object.assign(f.api.state,{mediaType:'youtube',youtubeReady:true,youtubeId:'example',youtubePlayer:{getCurrentTime:()=>p.currentTime,getDuration:()=>p.duration,seekTo:t=>{p.currentTime=t},playVideo:()=>{p.paused=false},pauseVideo:()=>{p.paused=true},getPlayerState:()=>p.paused?2:1}});f.window.YT={PlayerState:{PLAYING:1,ENDED:0}};
 start(f,[f.rows()[3],f.rows()[0]]);p.currentTime=100;f.api.mediaTick();f.api.mediaEnded();assert.equal(f.timeouts.size,1);f.run();assert.equal(f.api.state.playlistIndex,1);f.api.mediaEnded();assert.equal(f.timeouts.size,0);
});
test('stop, replacement playlist, single action and source switch invalidate pending callbacks even if dequeued',()=>{
 for(const change of [f=>f.window.v780StopPlaylist(),f=>start(f,[f.rows()[2]]),f=>f.api.playRow(f.rows()[2]),f=>f.window.v780OpenAt(30,'a:1:1:3'),f=>f.window.v780TogglePlay(),f=>f.window.v780Jump(1),f=>f.api.releaseVideo()]){
  const f=fixture();start(f);finish(f);const callback=[...f.timeouts.values()][0];change(f);assert.equal(f.timeouts.size,0);const snapshot=[f.api.state.selectedKey,f.api.state.playlistIndex,f.player.currentTime];callback();assert.deepEqual([f.api.state.selectedKey,f.api.state.playlistIndex,f.player.currentTime],snapshot);
 }
});
test('pending completion never seeks across a different team or match',()=>{
 for(const change of [f=>f.setScope('another'),f=>{f.elements['v780-match'].value='2'}]){const f=fixture();start(f);finish(f);change(f);const old=f.player.currentTime;f.run();assert.equal(f.player.currentTime,old);assert.equal(f.timeouts.size,0);}
});
test('out of duration and invalid time windows never produce a false successful playback',()=>{
 const f=fixture();assert.equal(f.api.startPlaylist([f.rows()[4]],'Fuera'),false);assert.equal(f.window.v780OpenAt(101,'x'),false);assert.equal(f.window.v780OpenAt(100,'x',{pre:0,post:0}),false);assert.equal(f.api.playRow(f.rows()[4]),false);assert.equal(f.player.currentTime,0);
 assert.equal(f.window.VC_V159_VIDEO_ENGINE.playlist(['a:1:1:5'],'Fuera'),false);assert.equal(f.window.v780OpenAt(99,'last',{pre:2,post:5}),true);assert.equal(f.api.state.stopAt,100);assert.equal(f.player.currentTime,97);
});
test('removed or ambiguous queued rows are skipped iteratively and never replayed with the wrong identity',()=>{
 const f=fixture();start(f,[f.rows()[0],f.rows()[1],f.rows()[2],f.rows()[3]]);f.actions.splice(1,1);f.actions.push({...f.actions[1]});finish(f);f.run();assert.equal(f.api.state.selectedKey,'a:1:1:4');assert.equal(f.api.state.playlistIndex,3);
});
test('shared source guard checks generation, original match and team independently',()=>{
 for(const change of [f=>f.api.releaseVideo(),f=>f.setScope('other'),f=>{f.elements['v780-match'].value='2'}]){const f=fixture(),guard=f.api.sourceGuard();assert.equal(guard(),true);change(f);assert.equal(guard(),false);}
});

// Tiny synthetic black VP8/WebM fixture (16×16, 1.5 s), no network or private media.
const webm='GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAMpEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggMT7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAl3AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WI6JnQjQISYiicgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QF9eEA4JCwgRC6gRCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WI6JnQjQISYihnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjUwMDAwMDAwMAAfQ7Z1QWrngQCjo4EAAIAQAgCdASoQABAAAEcIhYWIhYSIAgIADA1gAP7/q1CAo5WBAGQAsQEAARAQABgAGFgv9AAIAACjlYEAyACxAQABEBAAGAAYWC/0AAgAAKOVgQEsALEBAAEQEAAYABhYL/QACAAAo5WBAZAAsQEAARAQABgAGFgv9AAIAACjlYEB9ACxAQABEBAAGAAYWC/0AAgAAKOVgQJYALEBAAEQEAAYABhYL/QACAAAo5WBArwAsQEAARAQFGAAYWC/0AAgAACjlYEDIACxAQABEBAAGAAYWC/0AAgAAKOVgQOEALEBAAEQEAAYABhYL/QACAAAo5WBA+gAsQEAARAQABgAGFgv9AAIAACjlYEETACxAQABEBAAGAAYWC/0AAgAAKOVgQSwALEBAAEQEAAYABhYL/QACAAAo5WBBRQAsQEAARAQABgAGFgv9AAIAACjlYEFeACxAQABEBAAGAAYWC/0AAgAABxTu2uRu4+zgQC3iveBAfGCAaPwgQM=';
const {launch}=require('../e2e/chromium.cjs'),{spawnSync}=require('node:child_process');
const browser=[process.env.VC_CHROMIUM,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium-browser'].find(x=>x&&fs.existsSync(x)&&spawnSync(x,['--version'],{timeout:5000}).status===0);
test('real Chromium: local WebM plays and advances a native playlist once, then stops', {skip:!browser,timeout:60000},async()=>{
 let driver;try{
  driver=await launch();await driver.until("document.readyState==='complete'&&!!document.body");
  const code=source.replace(/\}\)\(\);\s*$/,'window.__test={state,startPlaylist,timeline};})();');
  await driver.evaluate(`(()=>{document.body.innerHTML='<select id="v780-match"><option value="1">1</option></select><video id="v780-player-video" muted playsinline></video><span id="v780-playlist-state"></span>';const match={id:1,video:{syncOffset:0},sets:[{number:1,rallies:[{id:1,actions:[{id:1,skill:"A",scoutMs:1100},{id:2,skill:"A",scoutMs:300}]}]}]};window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[match],getTeamId:()=>"club"};${code}\nconst v=document.querySelector('video');v.muted=true;v.src='data:video/webm;base64,${webm}';Object.assign(window.__test.state,{fileMatchId:1,fileScope:"club"});window.rows=window.__test.timeline(match).filter(r=>r.type==='action').reverse();return true;})()`);
  await driver.until("document.querySelector('video').readyState>=2&&document.querySelector('video').duration>1",10000);
  assert.equal(await driver.evaluate("window.__test.startPlaylist(window.rows,'Real WebM')"),true);
  await driver.until("window.__test.state.playlistIndex===1&&window.__test.state.selectedKey==='a:1:1:2'",10000);
  await driver.until("document.getElementById('v780-playlist-state').textContent==='Playlist terminada.'",10000);
  assert.equal(await driver.evaluate("document.querySelector('video').paused&&window.__test.state.playlistAdvance===null&&window.__test.state.playlist.length===0"),true);
 }finally{driver?.close();}
});

test('provider audio uses the current review source and cannot mute an inactive recording',()=>{
 const f=fixture(),api=f.window.VC_VIDEO_REVIEW_API;f.player.muted=false;f.player.playbackRate=1;f.player.videoWidth=640;f.player.videoHeight=360;
 assert.equal(api.transportState().width,640);assert.equal(api.toggleAudio(),true);assert.equal(f.player.muted,true);assert.equal(api.toggleAudio(),true);assert.equal(f.player.muted,false);
 f.elements['v117-review-source-delay']={classList:{contains:()=>true}};assert.equal(api.toggleAudio(),false);assert.equal(f.player.muted,false);delete f.elements['v117-review-source-delay'];
 let muted=false;Object.assign(f.api.state,{mediaType:'youtube',youtubeReady:true,youtubeId:'example',youtubePlayer:{isMuted:()=>muted,mute:()=>{muted=true},unMute:()=>{muted=false},getPlaybackRate:()=>.5}});f.elements['v117-review-source-youtube']={classList:{contains:()=>true}};
 assert.equal(api.transportState().rate,.5);assert.equal(api.transportState().width,null);assert.equal(api.toggleAudio(),true);assert.equal(muted,true);assert.equal(api.toggleAudio(),true);assert.equal(muted,false);
 f.setScope('another');assert.equal(api.toggleAudio(),false);assert.equal(api.transportState(),null);
});
test('real Chromium: snapshot exports the decoded local frame as a correctly sized PNG, no new player',{skip:!browser,timeout:60000},async()=>{
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');const root=require('node:path').resolve(__dirname,'../..');const bundle=renderClassicAsset(root,'162-vc1830-video-workspaces.js').toString();
 const part=bundle.split('/* VC20715_SOURCE_BEGIN:160-vc1810-video-studio-layout.js */\n')[1].split('\n/* VC20715_SOURCE_END:160-vc1810-video-studio-layout.js */')[0];
 const html=fs.readFileSync(require('node:path').join(root,'src/features/video/views/hub.html'),'utf8');let driver;
 try{driver=await launch();await driver.until('!!document.body');
 const code=source.replace(/\}\)\(\);\s*$/,'window.__test={state};})();');
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const m={id:1,video:{source:'match.webm',syncOffset:0},sets:[]};window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[m],getActiveId:()=>1,getTeamId:()=>'club'};${code}\nconst v=document.querySelector('#v780-player-video');v.src='data:video/webm;base64,${webm}';Object.assign(window.__test.state,{fileMatchId:1,fileScope:'club'});const orig=URL.createObjectURL;window.png=null;URL.createObjectURL=b=>{if(b.type==='image/png')window.png=b;return orig.call(URL,b)};window.download=null;HTMLAnchorElement.prototype.click=function(){window.download=this.download};${part}\nreturn true})()`);
 await driver.until("document.querySelector('#v780-player-video').readyState>=2",10000);await driver.evaluate('VC_VIDEO_STUDIO_1810.refresh();true');
 assert.equal(await driver.evaluate(`(()=>{const b=document.querySelector('[data-vc181-action="snapshot"]');if(b.disabled)return false;b.click();return true})()`),true);
 await driver.until('!!png&&!!download',8000);
 const result=await driver.command('Runtime.evaluate',{expression:`(async()=>{const bitmap=await createImageBitmap(png),out=[png.type,bitmap.width,bitmap.height,download,document.querySelectorAll('#v780-player-video').length];bitmap.close();return out})()`,awaitPromise:true,returnByValue:true});
 assert.deepEqual(result.result.value,['image/png',16,16,'volley-coach-0s.png',1]);
 }finally{driver?.close()}
});

test('native review reports successful and rejected play commands and scopes selection to team and match',()=>{
 const f=fixture(),api=f.window.VC_VIDEO_REVIEW_API,key='a:1:1:1';
 assert.equal(api.play('missing'),false);assert.equal(api.play('a:1:1:5'),false);assert.equal(api.play(key),true);assert.equal(f.window.v780Diagnostics({includeRows:false}).selectedKey,key);
 const time=f.player.currentTime;api.select('a:1:1:2');assert.equal(f.player.currentTime,time);assert.equal(f.window.v780Diagnostics({includeRows:false}).selectedKey,'a:1:1:2');
 f.setScope('other');f.api.state.fileScope='other';assert.equal(f.window.v780Diagnostics({includeRows:false}).selectedKey,'');
 f.elements['v780-match'].value='2';f.api.state.fileMatchId=2;assert.equal(f.window.v780Diagnostics({includeRows:false}).selectedKey,'');
});

test('real Chromium: original review table and precision marks share selection and native playback',{skip:!browser,timeout:60000},async()=>{
 const path=require('node:path'),root=path.resolve(__dirname,'../..'),html=fs.readFileSync(path.join(root,'src/features/video/views/hub.html'),'utf8');
 const modules=['timeline-markers','review-controller'].map(n=>fs.readFileSync(path.join(root,'src/features/video/runtime',n+'.mjs'),'utf8').replace(/^export function /gm,'function ')).join('\n');
 const workspace=fs.readFileSync(path.join(root,'legacy-src/workspaces/video/162-vc1830-video-workspaces.js.part'),'utf8');
 assert.match(workspace,/studio\.addEventListener\('vc-video-review-selection',\(\)=>\{if\(state\.screen==='revision'\)syncTimeline\(\)\}\)/);
 let driver;try{
  driver=await launch();await driver.until('!!document.body');
  const code=source.replace(/\}\)\(\);\s*$/,'window.__test={state};})();');
  await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const m={id:1,video:{syncOffset:0},sets:[{number:1,rallies:[{id:1,actions:[{id:1,skill:'A',scoutMs:300,code:'A#'},{id:2,skill:'S',scoutMs:1100,code:'S+'}]}]}]};window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[m],getActiveId:()=>1,getTeamId:()=>'club'};${code}\n${modules}\nconst $=id=>document.getElementById(id),studio=$('scout-video-hub');studio.classList.add('active');const section=document.createElement('section');section.innerHTML='<div id="vc183-marker-rail"></div><p id="vc183-mark-selected"></p><p id="vc183-mark-now"></p><div id="vc183-marker-list"></div>';studio.append(section);const review=createVideoReviewController({root:window,doc:document,state:{markers:[]},$,feedback:()=>{},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});studio.addEventListener('vc-video-review-selection',()=>review.syncTimeline());studio.addEventListener('vc-video-review-playhead',()=>review.syncTimeline());studio.addEventListener('vc-video-review-catalogue',()=>review.drawTimeline());section.addEventListener('click',e=>{const b=e.target.closest('[data-vc183-key]');if(b)review.openMarker(b.dataset.vc183Key)});window.review=review;const v=$('v780-player-video');v.muted=true;v.src='data:video/webm;base64,${webm}';Object.assign(window.__test.state,{fileMatchId:1,fileScope:'club'});return true})()`);
  await driver.until("document.querySelector('#v780-player-video').readyState>=2",10000);
  await driver.evaluate(`review.drawTimeline();v780Select('a:1:1:1');true`);
  assert.equal(await driver.evaluate(`document.querySelector('#v780-player-video').paused&&document.querySelector('#vc183-marker-list [aria-current="true"]').dataset.vc183Key==='a:1:1:1'&&document.querySelector('#v780-timeline .selected').dataset.key==='a:1:1:1'`),true);
  await driver.evaluate(`v780Select('a:1:1:2');VC_VIDEO_REVIEW_API.seek(.6);true`);
  await driver.until(`document.querySelector('#vc183-marker-list [data-vc-video-now="true"]')?.dataset.vc183Key==='a:1:1:1'`,5000);
  assert.equal(await driver.evaluate(`document.querySelector('#v780-player-video').paused&&document.querySelector('#v780-timeline [data-vc-video-now="true"]').dataset.key==='a:1:1:1'&&document.querySelector('#v780-timeline .selected').dataset.key==='a:1:1:2'&&document.querySelector('#vc183-marker-list [aria-current="true"]').dataset.vc183Key==='a:1:1:2'`),true);
  await driver.evaluate(`document.querySelector('#vc183-marker-list [data-vc183-key="a:1:1:2"]').click();true`);
  assert.equal(await driver.evaluate(`document.querySelector('#v780-timeline .selected').dataset.key==='a:1:1:2'&&document.querySelector('#vc183-marker-rail [aria-current="true"]').dataset.vc183Key==='a:1:1:2'&&document.querySelectorAll('#vc183-marker-list [aria-current="true"]').length===1`),true);
 }finally{driver?.close()}
});

test('native observed playhead uses actual mapped action time, never selects or seeks, and clears stale scope',()=>{
 const f=fixture(),api=f.window.VC_VIDEO_REVIEW_API,diag=()=>f.window.v780Diagnostics({includeRows:false});
 api.select('a:1:1:2');f.match.video.syncOffset=2;
 // A source-confirmed explicit timestamp can differ from scout time or offset.
 f.window.VC_SCOUTING_EDITOR_19315={videoTime:a=>a.id===3?15:null};
 for(const [time,key] of [[11.9,''],[12,'a:1:1:1'],[14.9,'a:1:1:1'],[15,'a:1:1:3'],[20,''],[21.9,''],[22,'a:1:1:2'],[100,'']]){
  f.player.currentTime=time;f.listeners.timeupdate();assert.equal(diag().playheadKey,key);assert.equal(diag().selectedKey,'a:1:1:2');assert.equal(f.player.currentTime,time);
 }
 f.player.currentTime=15;f.listeners.seeked();assert.equal(diag().playheadKey,'a:1:1:3');
 f.elements['v117-review-source-delay']={classList:{contains:()=>true}};f.listeners.timeupdate();assert.equal(diag().playheadKey,'');delete f.elements['v117-review-source-delay'];
 f.listeners.timeupdate();assert.equal(diag().playheadKey,'a:1:1:3');f.setScope('other');assert.equal(diag().playheadKey,'');f.api.releaseVideo();assert.equal(diag().playheadKey,'');
});

// Use the original local decoder and its existing bounded playback controller.
test('real Chromium: manual interval preview uses native segment boundary and makes no storage write',{skip:!browser,timeout:60000},async()=>{
 const path=require('node:path'),root=path.resolve(__dirname,'../..'),html=fs.readFileSync(path.join(root,'src/features/video/views/hub.html'),'utf8'),clips=fs.readFileSync(path.join(root,'106-vc16033-scouting-clips.js'),'utf8');let driver;
 try{driver=await launch();await driver.command('Page.bringToFront');await driver.until("!!document.body&&document.visibilityState==='visible'");
 const code=source.replace(/\}\)\(\);\s*$/,'window.__test={state};})();');
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};window.m={id:1,video:{source:'test.webm',sourceKey:'file:a',syncOffset:0,clips:[]},sets:[]};window.writes=0;window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[m],getActiveId:()=>1,getTeamId:()=>'club',save:()=>{writes++}};${code}\n${clips}\nconst v=document.querySelector('#v780-player-video');v.muted=true;v.src='data:video/webm;base64,${webm}';Object.assign(window.__test.state,{fileMatchId:1,fileScope:'club',sourceKey:'file:a'});window.v=v;return true})()`);
 await driver.until('v.readyState>=2&&v.duration>1',10000);
 // Wait for the native decoder to settle each seek before capturing IN/OUT.
 await driver.evaluate('v.currentTime=.2;true');
 await driver.until('!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-.2)<.000001',15000);
 assert.equal(await driver.evaluate('VC_SCOUT_CLIPS_PRO.markIn()'),true);
 await driver.evaluate('v.currentTime=.8;true');
 await driver.until('!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-.8)<.000001',15000);
 assert.equal(await driver.evaluate('VC_SCOUT_CLIPS_PRO.markOut()'),true);
 assert.deepEqual(await driver.evaluate(`(()=>{v.playbackRate=.5;const ok=VC_SCOUT_CLIPS_PRO.previewManual();return [ok,__test.state.stopAt,writes,m.video.clips.length,VC_SCOUT_CLIPS_PRO.readMarks().valid]})()`),[true,.8,0,0,true]);
 // Keep the actual native boundary assertion; allow for a busy CI runner.
 try{await driver.until('v.paused&&__test.state.stopAt===null&&v.currentTime>=.72',20000);}
 catch(error){const media=await driver.evaluate('({paused:v.paused,seeking:v.seeking,readyState:v.readyState,networkState:v.networkState,currentTime:v.currentTime,stopAt:__test.state.stopAt,visibility:document.visibilityState,mediaError:v.error?.message||null})');throw Error(error.message+' media='+JSON.stringify(media),{cause:error});}
 assert.equal(await driver.evaluate('v.currentTime<=v.duration&&writes===0&&VC_SCOUT_CLIPS_PRO.readMarks().valid'),true);
 assert.deepEqual(await driver.evaluate(`(()=>{const ok=VC_SCOUT_CLIPS_PRO.createManual();return [ok,writes,m.video.clips.length,m.video.clips[0].start,m.video.clips[0].end,VC_SCOUT_CLIPS_PRO.readMarks().valid]})()`),[true,1,1,.2,.8,false]);
 }finally{driver?.close()}
});

test('real Chromium: guided sync uses read-only draft, rejects reload and saves only confirmed reference',{skip:!browser,timeout:60000},async()=>{
 const html=fs.readFileSync(require('node:path').resolve(__dirname,'../../src/features/video/views/hub.html'),'utf8');
 const assistant=fs.readFileSync(require('node:path').resolve(__dirname,'../../legacy-src/workspaces/video/118-vc1611-video-sync-assistant.js.part'),'utf8');
 const code=source.replace(/\}\)\(\);\s*$/,'window.__test={state};})();');let driver;
 try{driver=await launch();await driver.until('!!document.body');
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const m={id:1,video:{sourceKey:'file:test',syncOffset:0},sets:[{number:1,rallies:[{id:1,actions:[{id:1,scoutMs:300,code:'A#'},{id:2,scoutMs:600,code:'S+'}]}]}]};window.m=m;window.saves=0;window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[m],getActiveId:()=>1,getTeamId:()=>'club',save:()=>window.saves++};${code}\nconst $=id=>document.getElementById(id);$('v780-match').replaceChildren(new Option('Partido',1));const v=$('v780-player-video');v.src='data:video/webm;base64,${webm}';Object.assign(window.__test.state,{fileMatchId:1,fileScope:'club',sourceKey:'file:test'});${assistant}\nwindow.choose=(id,value)=>{const el=$(id);el.value=value;el.dispatchEvent(new Event('change'))};window.click=id=>$(id).click();return true})()`);
 await driver.until("document.querySelector('#v780-player-video').readyState>=2&&VC_VIDEO_REVIEW_API.loaded()",10000);
 await driver.evaluate("VC_VIDEO_SYNC_ASSISTANT.open();choose('vc1611-anchor','a:1:1:1');click('vc1611-next');click('vc1611-capture-primary');click('vc1611-next');true");
 assert.equal(await driver.evaluate("VC_VIDEO_SYNC_ASSISTANT.diagnostics().step"),3);assert.equal(await driver.evaluate("VC_VIDEO_SYNC_ASSISTANT.diagnostics().offset"),-.3);assert.equal(await driver.evaluate('saves'),0);
 await driver.evaluate("window.__test.state.sourceEpoch++;click('vc1611-save');true");assert.equal(await driver.evaluate('saves'),0);assert.equal(await driver.evaluate('VC_VIDEO_SYNC_ASSISTANT.diagnostics().offset'),null);
 await driver.evaluate("choose('vc1611-anchor','a:1:1:1');click('vc1611-next');click('vc1611-capture-primary');click('vc1611-next');choose('vc1611-verify','a:1:1:2');click('vc1611-capture-verify');true");
 assert.equal(await driver.evaluate('VC_VIDEO_SYNC_ASSISTANT.diagnostics().errorSec'),-.3);assert.equal(await driver.evaluate('saves'),0);
 await driver.evaluate(`document.querySelector('[data-vc1611-adjust=".05"]').click();true`);
 assert.ok(Math.abs(await driver.evaluate('VC_VIDEO_SYNC_ASSISTANT.diagnostics().offset')+.25)<1e-9);assert.equal(await driver.evaluate('VC_VIDEO_SYNC_ASSISTANT.diagnostics().adjustment'),.05);assert.equal(await driver.evaluate('saves'),0);
 assert.equal(await driver.evaluate("document.getElementById('vc1611-primary-error').textContent"),'-0.05 s');
 await driver.evaluate(`document.querySelector('[data-vc1611-adjust="reset"]').click();true`);assert.equal(await driver.evaluate('VC_VIDEO_SYNC_ASSISTANT.diagnostics().offset'),-.3);
 await driver.evaluate(`document.querySelector('[data-vc1611-adjust=".05"]').click();click('vc1611-save');true`);assert.equal(await driver.evaluate('saves'),1);assert.equal(await driver.evaluate('m.video.syncOffset'),-.25);assert.equal(await driver.evaluate("document.getElementById('vc1611-save').disabled"),true);
 }finally{driver?.close()}
});


test('historical queue uses one native playlist, confirms each match and refuses the wrong source or changed action',()=>{
 const f=fixture(),{window:w,api,match,other,player,elements}=f;
 const sourceKey='local:one';match.video.sourceKey=sourceKey;other.video={sourceKey:'local:two',syncOffset:0};other.sets=[{number:1,rallies:[{id:1,actions:[{...f.actions[0]}]}]}];
 const select=elements['v780-match'];select.options=[{value:'1'},{value:'2'}];elements['scout-video-hub']={classList:{contains:()=>true},dispatchEvent(){}};w.v11Navigate=()=>{};
 const entry=a=>({key:`a:1:1:${a.id}`,code:'',skill:a.skill,evaluation:a.evaluation,team:a.team,scoutStamp:String(a.scoutMs)});
 const plan={groups:[{matchId:'1',sourceKey,actions:f.actions.slice(0,2).map(entry)},{matchId:'2',sourceKey:'local:two',actions:other.sets[0].rallies[0].actions.map(entry)}],excluded:0};
 Object.assign(api.state,{sourceKey,sourceStatus:'ready'});assert.equal(w.VC_VIDEO_REVIEW_API.prepareHistoricalQueue(plan),true);assert.equal(player.paused,true);assert.equal(api.playHistoricalBatch(),true);assert.equal(api.state.selectedKey,'a:1:1:1');
 finish(f);f.run();assert.equal(api.state.selectedKey,'a:1:1:2');finish(f);f.run();assert.equal(select.value,'1');assert.equal(player.paused,true);assert.equal(api.state.playlist.length,0);
 assert.equal(api.openHistoricalBatch(1),true);assert.equal(select.value,'2');assert.equal(api.playHistoricalBatch(),false);
 Object.assign(api.state,{fileMatchId:2,fileScope:'club',sourceKey:'local:wrong',sourceStatus:'ready'});player.src='blob:wrong';assert.equal(api.playHistoricalBatch(),false);
 Object.assign(api.state,{sourceKey:'local:two'});player.src='blob:two';assert.equal(api.playHistoricalBatch(),true);assert.equal(api.state.selectedKey,'a:1:1:1');api.closeHistoricalQueue();assert.equal(player.paused,true);assert.equal(api.state.historicalQueue,null);
 // Fresh queue refuses edits and camera capture, not just wrong match IDs.
 assert.equal(w.VC_VIDEO_REVIEW_API.prepareHistoricalQueue(plan),true);Object.assign(api.state,{fileMatchId:1,fileScope:'club',sourceKey,sourceStatus:'ready'});player.src='blob:one';f.actions[1].evaluation='=';assert.equal(api.playHistoricalBatch(),false);f.actions[1].evaluation='#';
 w.liveDelayDiagnostics=()=>({running:true});assert.equal(api.playHistoricalBatch(),false);assert.equal(api.openHistoricalBatch(1),false);w.liveDelayDiagnostics=()=>({running:false});
 assert.equal(api.playHistoricalBatch(),true);f.actions[1].evaluation='=';finish(f);f.run();assert.equal(api.state.playlist.length,0);assert.equal(player.paused,true);assert.equal(api.state.selectedKey,'a:1:1:1');
 f.setScope('other');assert.equal(api.openHistoricalBatch(1),false);assert.equal(api.playHistoricalBatch(),false);
});
