'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const delay=fs.readFileSync(path.join(root,'legacy-src/workspaces/video/027-v730-live-delay-module.js.part'),'utf8');
const remote=fs.readFileSync(path.join(root,'036-v760-remote-camera-module.js'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return s.slice(i,j);};
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};}
function stream(){const track={readyState:'live',stops:0,stop(){this.stops++;this.readyState='ended'},addEventListener(n,f){this[n]=f}};return {track,getTracks:()=>[track],getVideoTracks:()=>[track]};}
function fixture(){
 const state={generation:0,starting:false,running:false,sourceMode:'remote'},window={},requests=[],opens=[],status=[],calls=[];
 const lv={srcObject:null,play:async()=>{},pause(){}},dv={removeAttribute(){}};
 const c={state,window,$:()=>({value:'remote',classList:{remove(){}}}),updateUi(){},updateMetrics(){},setStatus:t=>status.push(t),chooseMime:()=> 'video/webm',requestStream(){const d=deferred();requests.push(d);return d.promise},live:()=>lv,delayed:()=>dv,savePrefs(){},resetProTelemetry(){},createMse(){const d=deferred();opens.push(d);return d.promise},destroyMse(){calls.push('destroy')},startRecorder:async()=>{calls.push('record');return true},startTicker(){calls.push('ticker')},stopTicker(){},delayLabel:String,console:{error(){}}};
 vm.runInNewContext(cut(delay,'window.startLiveDelay=','window.liveDelaySetQuality='),c);c.stopLiveDelay=window.stopLiveDelay;
 return {state,window,requests,opens,status,calls,lv};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('stop/restart fences an earlier permission grant and an earlier rejection',async()=>{
 for(const rejected of [false,true]){
  const f=fixture(),old=f.window.startLiveDelay();f.window.stopLiveDelay(true);
  const newer=f.window.startLiveDelay(),good=stream(),stale=stream();
  f.requests[1].resolve(good);await tick();assert.equal(f.opens.length,1);
  if(rejected)f.requests[0].reject(Error('old permission'));else f.requests[0].resolve(stale);
  await old;assert.equal(stale.track.stops,rejected?0:1);assert.equal(f.state.stream,good);assert.equal(f.state.starting,true);
  f.opens[0].resolve();await newer;assert.equal(f.state.running,true);assert.equal(f.lv.srcObject,good);assert.equal(good.track.stops,0);assert.deepEqual(f.calls,['destroy','record','ticker']);
 }
});
test('old MediaSource completion or rejection cannot destroy the replacement pipeline',async()=>{
 for(const rejected of [false,true]){
  const f=fixture(),old=f.window.startLiveDelay(),first=stream(),second=stream();f.requests[0].resolve(first);await tick();
  f.window.stopLiveDelay(true);const newer=f.window.startLiveDelay();f.requests[1].resolve(second);await tick();
  if(rejected)f.opens[0].reject(Error('old MSE'));else f.opens[0].resolve();
  await old;assert.equal(first.track.stops,1);assert.equal(f.state.stream,second);assert.deepEqual(f.calls,['destroy']);
  f.opens[1].resolve();await newer;assert.equal(f.state.running,true);assert.deepEqual(f.calls,['destroy','record','ticker']);
  first.track.ended();assert.equal(f.state.stream,second,'stale ended event is ignored');
 }
});
test('destroyMse cancels its pending open immediately and an old sourceopen cannot attach a SourceBuffer',async()=>{
 const state={},window={},timers=new Set(),sources=[],urls=[];let seq=0,attached=0;
 class Mse{constructor(){this.handlers={};sources.push(this)}addEventListener(n,f){this.handlers[n]=f}addSourceBuffer(){attached++;return {addEventListener(){}}}}
 const v={pause(){},removeAttribute(){},load(){},addEventListener(){}};
 const c={state,window,MediaSource:Mse,delayed:()=>v,URL:{createObjectURL:()=>String(++seq),revokeObjectURL:u=>urls.push(u)},setTimeout:f=>{timers.add(f);return f},clearTimeout:f=>timers.delete(f)};
 const api=vm.runInNewContext(cut(delay,'function destroyMse(){','function failDelay(')+';({createMse,destroyMse})',c);
 const first=api.createMse(),check=assert.rejects(first,/cancelada/);assert.equal(timers.size,1);api.destroyMse();await check;assert.equal(timers.size,0);
 const next=api.createMse();sources[0].handlers.sourceopen();assert.equal(attached,0);sources[1].handlers.sourceopen();await next;assert.equal(attached,1);assert.equal(timers.size,0);assert.equal(state.cancelMseOpen,null);assert.deepEqual(urls,['1']);
});
test('a stale normalizer resolution or failure never creates a second recorder',async()=>{
 for(const rejected of [false,true]){
  const pending=deferred(),original=stream(),replacement=stream(),state={generation:4,stream:original,sourceMode:'remote'},window={VC_REMOTE_CAMERA:{createDelayNormalizedStream:()=>pending.promise}};let created=0;
  class Recorder{constructor(){created++}addEventListener(){}start(){}}
  const fn=vm.runInNewContext(cut(delay,'async function startRecorder(){','window.startLiveDelay=')+';startRecorder',{window,state,MediaRecorder:Recorder,quality:()=>({bitrate:4000000}),delayed:()=>({setAttribute(){},removeAttribute(){}}),console});
  const result=fn();state.generation++;state.stream=replacement;state.recorder={replacement:true};
  if(rejected)pending.reject(Error('old normalizer'));else pending.resolve(stream());
  assert.equal(await result,false);assert.equal(created,0);assert.equal(state.recorder.replacement,true);
 }
});
function normalizerFixture(){
 const state={delayFrameGeneration:0},window={},videos=[],canvases=[],pending=[];let noContext=false;
 class MediaStream{}
 const c={state,window,MediaStream,HTMLCanvasElement:function(){},document:{createElement(){const own=stream();const canvas={own,getContext:()=>noContext?null:{},captureStream:()=>own};own.track.requestFrame=()=>{};canvases.push(canvas);return canvas;}},vcCreateHiddenLiveVideo(){const d=deferred(),owned=stream();const video={removed:0,srcObject:owned,play:()=>d.promise,pause(){},remove(){this.removed++}};videos.push({video,owned,d});return {video,stream:owned}},vcWaitForVideoDimensions(){const d=deferred();pending.push(d);return d.promise},vcDelayCanvasSpec:()=>({width:1280,height:720}),vcDrawDelayNormalizedFrame(){}};
 const fn=vm.runInNewContext(cut(remote,'window.vcStopDelayNormalizer=function(){','window.VC_REMOTE_CAMERA.createDelayNormalizedStream=')+';vcCreateDelayNormalizedStream',c);
 return {state,window,videos,canvases,pending,fn,source:new MediaStream(),setNoContext:v=>noContext=v};
}
test('normalizer releases owned hidden video during pending play without touching replacement',async()=>{
 const f=normalizerFixture(),old=f.fn(f.source),check=assert.rejects(old,/cancelada/);f.window.vcStopDelayNormalizer();assert.equal(f.videos[0].video.removed,1);assert.equal(f.videos[0].owned.track.stops,1);
 const next=f.fn(f.source);f.videos[0].d.resolve();await check;assert.equal(f.videos[1].video.removed,0);assert.equal(f.videos[1].owned.track.stops,0);
 f.videos[1].d.resolve();await tick();f.pending[0].resolve(true);const output=await next;assert.equal(f.state.delayStream,output);f.window.vcStopDelayNormalizer();assert.equal(output.track.stops,1);assert.equal(f.videos[1].video.removed,1);
});
test('normalizer dimension timeout and canvas failure clean up the owned input without a fabricated resolution',async()=>{
 for(const dimensions of [false,true]){
  const f=normalizerFixture();f.setNoContext(true);const result=f.fn(f.source),check=assert.rejects(result,dimensions?/canvas/:/dimensiones/);
  f.videos[0].d.resolve();await tick();f.pending[0].resolve(dimensions);await check;
  assert.equal(f.videos[0].video.removed,1);assert.equal(f.videos[0].owned.track.stops,1);assert.equal(f.state.delayStream,null);assert.equal(f.canvases.length,dimensions?2:1);
 }
});
