'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),source=fs.readFileSync(path.join(root,'legacy-src/workspaces/video/027-v730-live-delay-module.js.part'),'utf8');
const helpers=source.slice(source.indexOf('function resetProTelemetry()'),source.indexOf('function chooseMime()'));
function fixture(){
 let now=1000;const track={readyState:'live'},stream={getVideoTracks:()=>[track]},q={totalVideoFrames:10,droppedVideoFrames:0};
 const live={srcObject:stream,readyState:2,videoWidth:1280,videoHeight:720,paused:false,seeking:false,getVideoPlaybackQuality:()=>q};
 const delayed={currentSrc:'blob:delay',readyState:2,videoWidth:960,videoHeight:540,getVideoPlaybackQuality:()=>({totalVideoFrames:100,droppedVideoFrames:3})};
 const state={running:true,stream,mediaUrl:'blob:delay'},values={};
 const api=vm.runInNewContext(helpers+';({resetProTelemetry,recordChunkArrival,playbackQuality,sampleLiveSignal,signalDiagnostics})',{state,live:()=>live,delayed:()=>delayed,Date:{now:()=>now}});api.resetProTelemetry();
 return {api,state,live,delayed,track,q,values,at:t=>{now=t;}};
}
test('signal estimates use measured frame deltas and reject paused, reset, stale and replaced streams',()=>{
 const f=fixture(),{api,live,q,state}=f;api.sampleLiveSignal();assert.equal(api.signalDiagnostics().liveEstimatedFps,null);
 f.at(2000);q.totalVideoFrames=37;q.droppedVideoFrames=2;api.sampleLiveSignal();assert.equal(api.signalDiagnostics().liveEstimatedFps,25);
 assert.equal(api.signalDiagnostics().liveDecodedSize.width,1280);assert.equal(api.signalDiagnostics().webRtcBitrate,null);assert.equal(api.signalDiagnostics().networkLatencyMs,null);
 live.paused=true;assert.equal(api.signalDiagnostics().liveEstimatedFps,null);api.sampleLiveSignal();live.paused=false;api.sampleLiveSignal();
 f.at(3000);q.totalVideoFrames=2;q.droppedVideoFrames=0;api.sampleLiveSignal();assert.equal(api.signalDiagnostics().liveEstimatedFps,null);
 f.at(4000);q.totalVideoFrames=32;api.sampleLiveSignal();assert.equal(api.signalDiagnostics().liveEstimatedFps,30);
 f.at(10001);assert.equal(api.signalDiagnostics().liveEstimatedFps,null);state.stream={getVideoTracks:()=>[f.track]};assert.equal(api.signalDiagnostics().liveDecodedSize,null);api.sampleLiveSignal();assert.equal(state.liveFrameSample,null);
});
test('bounded fragment throughput excludes the first chunk, refuses stale data and resets on restart',()=>{
 const {api,state,at}=fixture();api.recordChunkArrival(9999999);
 for(let i=1;i<=15;i++){at(1000+i*500);api.recordChunkArrival(250000);if(i<3)assert.equal(api.signalDiagnostics().delayProcessedBitsPerSecond,null);}
 assert.equal(state.signalChunks.length,10);assert.equal(api.signalDiagnostics().delayProcessedBitsPerSecond,4000000);
 at(14000);assert.equal(api.signalDiagnostics().delayProcessedBitsPerSecond,null);api.recordChunkArrival(250000);assert.equal(state.signalChunks.length,0);
 api.resetProTelemetry();assert.equal(api.signalDiagnostics().delayProcessedBitsPerSecond,null);
});
test('delay loss ratio is tied to current playback; unavailable data stays null and the existing export includes signal',()=>{
 const {api,state,delayed}=fixture();api.playbackQuality();assert.equal(api.signalDiagnostics().delayDroppedPercent,3);assert.equal(api.signalDiagnostics().delayDecodedSize.height,540);
 delayed.getVideoPlaybackQuality=()=>{throw Error('unsupported')};api.playbackQuality();assert.equal(api.signalDiagnostics().delayDroppedPercent,null);
 delayed.currentSrc='blob:other';assert.equal(api.signalDiagnostics().delayDecodedSize,null);state.running=false;assert.equal(api.signalDiagnostics().liveDecodedSize,null);
 assert.match(source,/window\.liveDelayDiagnostics=function\(\)\{[\s\S]*?signal:signalDiagnostics\(\)/);
 const html=fs.readFileSync(path.join(root,'src/features/video/views/dialogs.html'),'utf8');for(const id of ['live-size','delay-size','live-fps','throughput','drop-rate']){assert.equal(html.split(`id="live-delay-pro-${id}"`).length,2);assert.match(source,new RegExp(`metricText\\('live-delay-pro-${id}'`));}
 assert.match(source,/function updateProMetrics\(\)\{\s*playbackQuality\(\);\s*sampleLiveSignal\(\)/);
});
