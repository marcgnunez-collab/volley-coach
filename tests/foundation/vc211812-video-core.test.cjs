'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../038-v780-match-video-hub-module.js'),'utf8');
function fixture(){
 const actions=[10,20,30,99,110].map((time,i)=>({id:i+1,scoutMs:time*1000,skill:'A',evaluation:'#',team:'ours'}));
 const match={id:1,video:{syncOffset:0},sets:[{number:1,rallies:[{id:1,actions}]}]},other={id:2,sets:[]};let scope='club';
 const listeners={},timeouts=new Map(),cleared=[],alerts=[],player={src:'blob:test',duration:100,currentTime:0,paused:true,ended:false,dataset:{},classList:{add(){},remove(){}},play(){this.paused=false;this.ended=false;return Promise.resolve()},pause(){this.paused=true},load(){},removeAttribute(){this.src=''},addEventListener(n,f){listeners[n]=f}};
 const elements={'v780-player-video':player,'v780-match':{value:'1'},'v780-playlist-state':{textContent:''}};
 const window={VC_SCOUT_VIDEO_BRIDGE:{getMatches:()=>[match,other],getActiveId:()=>1,getTeamId:()=>scope}},document={getElementById:id=>elements[id]||null,addEventListener(){},querySelectorAll:()=>[]};let id=0;
 vm.runInNewContext(source.replace(/\}\)\(\);\s*$/,'window.__test={state,sourceGuard,releaseVideo,startPlaylist,nextPlaylist,mediaEnded,mediaTick,finishSegment,timeline,playRow};})();'),{window,document,console,alert:x=>alerts.push(x),setTimeout:f=>{timeouts.set(++id,f);return id},clearTimeout:n=>{if(timeouts.has(n))cleared.push(timeouts.get(n));timeouts.delete(n)},clearInterval(){}});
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
