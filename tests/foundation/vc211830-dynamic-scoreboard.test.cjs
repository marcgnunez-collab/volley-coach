'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const sourcePath=path.resolve(__dirname,'../../legacy-src/workspaces/video/193-vc19312-video-scoreboard.js.part');
const source=fs.readFileSync(sourcePath,'utf8'),api=require(sourcePath),{launch}=require('../e2e/chromium.cjs');
const browser=[process.env.VC_CHROMIUM,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium-browser'].find(x=>x&&fs.existsSync(x)&&spawnSync(x,['--version'],{timeout:5000}).status===0);
const rally=(start,end,before,after,winner='ours')=>({id:start,scoutStartMs:start,scoutEndMs:end,scoreBefore:{us:before,opponent:20},scoreAfter:{us:after,opponent:20},winner,servingBefore:'opponent',rotationBefore:2,opponentRotationBefore:5});
function fixture(){return {id:1,video:{sourceKey:'local:1',syncOffset:0},sets:[{number:1,finished:true,winner:'ours',rallies:[rally(1000,2000,24,25)]},{number:2,finished:false,rallies:[rally(4000,5000,0,1)]}]};}
test('historical sets, rally boundaries and recorded rotations never use the final current score',()=>{
 const m=fixture(),t=api.buildTimeline(m);assert.equal(api.atVideoTime(.9999,t),null);assert.deepEqual(api.atVideoTime(1,t).sets,{ours:0,opponent:0});assert.equal(api.atVideoTime(2,t).scores.ours,24);assert.deepEqual(api.atVideoTime(2.01,t).sets,{ours:1,opponent:0});assert.equal(api.atVideoTime(2.01,t).scores.ours,25);assert.equal(api.atVideoTime(4,t).set,2);assert.deepEqual(api.atVideoTime(4,t).sets,{ours:1,opponent:0});assert.equal(api.atVideoTime(31,t),null);
 const after=api.atVideoTime(2.01,t);assert.equal(after.rotationsAreBefore,true);assert.match(api.scoreMarkup(after),/rotaciones al inicio/);assert.match(api.scoreMarkup(after),/Sets 1–0/);
 assert.equal(api.snapshot({...m.sets[0].rallies[0],rotationBefore:2.5},1,1).ownRotation,null);assert.equal(api.score({us:false,opponent:2}).complete,false);
 m.sets[0].winner=null;assert.equal(api.buildTimeline(m)[1].before.sets,null);assert.equal(api.setsBefore(m,1000000000),null);assert.equal(api.setsBefore({...m,sets:[m.sets[1]]},2),null);assert.equal(api.setsBefore({...m,sets:[m.sets[0],m.sets[0],m.sets[1]]},2),null);
});
test('large timeline uses an upper bound and never selects a future rally',()=>{
 const t=Array.from({length:10000},(_,i)=>({start:i*10,end:i*10+2,before:{i},after:{i,after:true}}));let reads=0;const tracked=new Proxy(t,{get(o,k){if(/^\d+$/.test(String(k)))reads++;return o[k]}});assert.deepEqual(api.atVideoTime(99989.999,tracked),{i:9998,after:true});assert.ok(reads<25,`reads: ${reads}`);assert.deepEqual(api.atVideoTime(99990,tracked),{i:9999});
});
test('Chromium: one existing overlay hides during seek and inactive source, updates after seek and set result edit',{skip:!browser,timeout:60000},async()=>{
 let d;try{d=await launch();await d.until("document.readyState==='complete'&&!!document.body");await d.evaluate(`(()=>{document.body.innerHTML='<select id="v780-match"><option value="1">1</option></select><div class="v780-video-panel"><div id="v780-video-frame"><video id="v780-player-video"></video></div></div><button id="v117-review-source-local" class="active"></button>';window.matchFixture=${JSON.stringify(fixture())};window.activeSource=true;window.t=1;window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[window.matchFixture]};window.VC_VIDEO_REVIEW_API={loaded:()=>true,syncContext:()=>window.activeSource?'source-1':null,currentTime:()=>window.t};${source}\nreturn true})()`);
 const res=await d.evaluate(`(()=>{const q=id=>document.getElementById(id),overlay=q('vc19312-video-overlay'),v=q('v780-player-video'),state=window.VC_VIDEO_SCORE_19312_STATE;state.setEnabled(true);const before=overlay.textContent;v.dispatchEvent(new Event('seeking'));const hiddenDuringSeek=overlay.hidden;window.t=2.1;v.dispatchEvent(new Event('seeked'));const after=overlay.textContent;window.activeSource=false;state.refresh();const inactive=overlay.hidden;window.activeSource=true;window.t=4;state.refresh();const next=overlay.textContent;window.matchFixture.sets[0].winner='opponent';state.refresh();const edited=overlay.textContent;v.dispatchEvent(new Event('emptied'));return {before,hiddenDuringSeek,after,inactive,next,edited,empty:overlay.hidden,count:document.querySelectorAll('#vc19312-video-overlay').length};})()`);
 assert.match(res.before,/Sets 0–0/);assert.equal(res.hiddenDuringSeek,true);assert.match(res.after,/Sets 1–0/);assert.equal(res.inactive,true);assert.match(res.next,/SET 2/);assert.match(res.edited,/Sets 0–1/);assert.equal(res.empty,true);assert.equal(res.count,1);
 }finally{d?.close();}
});
test('scoreboard clock suspends in a hidden page, resumes after back/forward restore, and skips hidden frames',()=>{
 const docEvents=new Map(),winEvents=new Map(),timers=new Map();let seq=0,reads=0,visible=true;
 const overlay={hidden:true,innerHTML:''},label={textContent:''},frame={getClientRects:()=>visible?[{}]:[]};
 const nodes={'vc19312-video-overlay':overlay,'vc19312-sync-state':label,'v780-video-frame':frame,'v780-match':{value:'1'}};
 const doc={hidden:false,readyState:'complete',getElementById:id=>nodes[id],querySelectorAll:()=>[],addEventListener:(name,fn)=>docEvents.set(name,fn)};
 const win={document:doc,VC_SCOUT_VIDEO_BRIDGE:{getMatches:()=>{reads++;return [fixture()]}},VC_VIDEO_REVIEW_API:{loaded:()=>true,syncContext:()=> 'active',currentTime:()=>1},setInterval(fn,ms){assert.equal(ms,750);timers.set(++seq,fn);return seq;},clearInterval:id=>timers.delete(id),addEventListener:(name,fn)=>winEvents.set(name,fn)};
 const tick=()=>{for(const fn of [...timers.values()])fn()};
 api.mount(win);assert.equal(timers.size,1);assert.equal(reads,1);assert.equal(overlay.hidden,false);
 visible=false;tick();assert.equal(reads,1);assert.equal(overlay.hidden,true);visible=true;tick();assert.equal(reads,2);assert.equal(overlay.hidden,false);
 win.VC_VIDEO_SCORE_19312_STATE.setEnabled(false);tick();assert.equal(reads,2);win.VC_VIDEO_SCORE_19312_STATE.setEnabled(true);assert.equal(reads,3);
 doc.hidden=true;docEvents.get('visibilitychange')();assert.equal(timers.size,0);assert.equal(overlay.hidden,true);win.VC_VIDEO_SCORE_19312_STATE.refresh();tick();assert.equal(reads,3);
 doc.hidden=false;docEvents.get('visibilitychange')();assert.equal(timers.size,1);assert.equal(reads,4);
 winEvents.get('pagehide')({persisted:true});assert.equal(timers.size,0);docEvents.get('visibilitychange')();assert.equal(timers.size,0);assert.equal(reads,4);
 winEvents.get('pageshow')({persisted:true});assert.equal(timers.size,1);assert.equal(reads,5);assert.equal(overlay.hidden,false);winEvents.get('pageshow')({persisted:true});assert.equal(timers.size,1);assert.equal(reads,6);
});
