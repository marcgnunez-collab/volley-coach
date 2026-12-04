const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(require('node:path').resolve(__dirname,'../..'),'036-v760-remote-camera-module.js'),'utf8');
const extract=(name,next)=>src.slice(src.indexOf('function '+name+'('),src.indexOf('function '+next+'('));
const pace=vm.runInNewContext(extract('vcNextDelayFrame','vcScheduleDelayFrame')+';vcNextDelayFrame');
const quality=vm.runInNewContext(extract('qualityConfig','requestPublisherCamera').replace(/async\s*$/,'')+';qualityConfig');
test('remote delay pacing follows target FPS without halving matching input FPS',()=>{
 for(const source of [24,25,30,60,120])for(const target of [24,25,30]){
  let deadline=0,draws=0;
  for(let i=0;i<source*10;i++){
   const next=pace(i*1000/source,deadline,1000/target);
   if(next!==null){draws++;deadline=next;}
  }
  assert.ok(Math.abs(draws-10*Math.min(source,target))<=2,`${source}=>${target}: ${draws}`);
 }
 assert.equal(pace(10000,100,40),10040,'reset after gap');
});
test('fluid publisher profile preserves landscape and portrait, HD profiles unchanged',()=>{
 for(const [q,w,h,fps,bps] of [['540',960,540,24,1200],['720',1280,720,30,2800],['1080',1920,1080,30,5000]]){
  const a=quality(q,'landscape'),b=quality(q,'portrait');
  assert.deepEqual([a.width,a.height,a.fps,a.bitrate],[w,h,fps,bps]);
  assert.deepEqual([b.width,b.height,b.fps,b.bitrate],[h,w,fps,bps]);
 }
});

const delaySrc=require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),'028-v740-live-scout-video-module.js');
const profiles=vm.runInNewContext(delaySrc.slice(delaySrc.indexOf('const QUALITY_PROFILES='),delaySrc.indexOf('function quality()'))+';QUALITY_PROFILES');
test('Delay profiles increase encoding quality without changing the remote publisher profiles',()=>{
 for(const [name,w,h,fps,bps] of [['fluid',960,540,24,2400000],['balanced',1280,720,25,4000000],['high',1280,720,30,5500000]]){
  const p=profiles[name];assert.deepEqual([p.width,p.height,p.fps,p.bitrate],[w,h,fps,bps]);
 }
 const html=fs.readFileSync(require('node:path').join(require('node:path').resolve(__dirname,'../..'),'index.html'),'utf8');
 for(const [key,p] of Object.entries(profiles))assert.match(html,new RegExp('value="'+key+'"[^>]*>'+p.label));
});
test('remote Delay uses synchronized canvas drawing and the motion hint only on its own track',async()=>{
 const rawTrack={contentHint:'detail'},ownTrack={contentHint:''},ctx={};let contextOptions,captureFps;
 const ownStream={getVideoTracks:()=>[ownTrack]},canvas={getContext:(kind,options)=>{contextOptions=options;return ctx},captureStream:fps=>{captureFps=fps;return fps===0?{getVideoTracks:()=>[{}],getTracks:()=>[]}:ownStream}};
 const state={};const window={vcStopDelayNormalizer(){},VC_VIDEO_DELAY_POLICY_1921:{canvasSize:(w,h,p)=>({width:p.width,height:p.height,fps:p.fps})}};
 const rawVideo={videoWidth:1280,videoHeight:720,srcObject:{getVideoTracks:()=>[rawTrack]}};
 const sandbox={state,window,HTMLCanvasElement:function(){},document:{createElement:()=>canvas},vcWaitForVideoDimensions:async()=>true,vcDelayCanvasSpec:()=>({width:1280,height:720}),vcDrawDelayNormalizedFrame(){}};
 const fn=vm.runInNewContext(src.slice(src.indexOf('async function vcCreateDelayNormalizedStream('),src.indexOf('window.VC_REMOTE_CAMERA.createDelayNormalizedStream='))+';vcCreateDelayNormalizedStream',sandbox);
 assert.equal(await fn(rawVideo,profiles.balanced),ownStream);
 assert.equal(contextOptions.desynchronized,false);assert.equal(contextOptions.alpha,false);
 assert.equal(ctx.imageSmoothingEnabled,true);assert.equal(ctx.imageSmoothingQuality,'high');
 assert.equal(captureFps,25);assert.equal(canvas.width,1280);assert.equal(canvas.height,720);
 assert.equal(ownTrack.contentHint,'motion');assert.equal(rawTrack.contentHint,'detail');
});
test('Delay recorder passes profile bitrate and keeps ordered chunk pipeline and REC untouched',async()=>{
 const raw={},normalized={getVideoTracks:()=>[{readyState:'live'}]},state={stream:raw,mime:'video/webm;codecs=vp8',generation:1};let options,trackSource,timeslice;
 class Recorder{constructor(stream,opts){trackSource=stream;options=opts;} addEventListener(){} start(ms){timeslice=ms;}}
 const window={VC_REMOTE_CAMERA:{createDelayNormalizedStream:async()=>normalized}};
 const fn=vm.runInNewContext(delaySrc.slice(delaySrc.indexOf('async function startRecorder(){'),delaySrc.indexOf('window.startLiveDelay='))+';startRecorder',{window,state,MediaRecorder:Recorder,$:()=>({value:'remote'}),quality:()=>profiles.balanced,delayed:()=>({setAttribute(){}}),console});
 await fn();assert.equal(trackSource,normalized);assert.equal(options.videoBitsPerSecond,4000000);assert.equal(options.mimeType,state.mime);assert.equal(timeslice,500);assert.equal(state.stream,raw);
 assert.match(delaySrc,/state\.chunkSerial=state\.chunkSerial\.then/);
});

test('Full HD is opt-in and follows actual source resolution and orientation',()=>{
 const p=profiles.fullhd;assert.deepEqual([p.width,p.height,p.fps,p.bitrate],[1920,1080,30,8000000]);
 const state={viewOrientation:'auto'};
 const spec=vm.runInNewContext(extract('vcDelayCanvasSpec','vcNextDelayFrame')+';vcDelayCanvasSpec',{state,vcVideoIntrinsic:v=>({w:v.videoWidth,h:v.videoHeight}),vcDesiredRotation:(v,m)=>m==='right'?90:0});
 const policy=require('../../177-vc1921-delay-policy.js');
 for(const [w,h,mode,ew,eh] of [[1920,1080,'auto',1920,1080],[960,540,'auto',960,540],[1080,1920,'auto',1080,1920],[1080,1920,'right',1920,1080],[3840,2160,'auto',1920,1080]]){
  state.viewOrientation=mode;const s=spec({videoWidth:w,videoHeight:h},p);const c=policy.canvasSize(s.width,s.height,p);
  assert.deepEqual([c.width,c.height],[ew,eh]);
 }
});
test('manual capture requests frames only after complete drawing; duplicate media timestamps skipped',()=>{
 const events=[],state={delayCanvas:{width:960,height:540},delayCtx:{save(){},restore(){events.push('restore')},setTransform(){},fillRect(){},translate(){},rotate(){},drawImage(){events.push('draw')}},delaySourceVideo:{videoWidth:960,videoHeight:540,readyState:2},delayFrameFps:30,delayFrameLastDrawAt:0,delayDrawnFrames:0,delayDuplicateFrames:0,delaySkippedFrames:0,delayManualTrack:{requestFrame(){events.push('request')}}};
 const draw=vm.runInNewContext(extract('vcDrawDelayNormalizedFrame','vcCreateHiddenLiveVideo')+';vcDrawDelayNormalizedFrame',{state,vcNextDelayFrame:pace,vcScheduleDelayFrame(){events.push('schedule')},vcDelayCanvasSpec:()=>({rotation:0}),console});
 draw(0,state.delaySourceVideo,{mediaTime:1});draw(34,state.delaySourceVideo,{mediaTime:1});draw(68,state.delaySourceVideo,{mediaTime:1.068});
 assert.deepEqual(events,['draw','restore','request','schedule','schedule','draw','restore','request','schedule']);assert.equal(state.delayDrawnFrames,2);assert.equal(state.delayDuplicateFrames,1);
 draw(102,{}, {mediaTime:2});assert.equal(state.delayDrawnFrames,2);
});
test('manual track probe uses captureStream(0) or stops it and falls back at profile FPS',async()=>{
 for(const supported of [true,false,'throws']){
  let requests=0,stops=0;const calls=[];
  const track={contentHint:'',stop(){stops++}};if(supported)track.requestFrame=()=>{requests++;if(supported==='throws')throw Error('unsupported')};
  const probe={getTracks:()=>[track],getVideoTracks:()=>[track]},auto={getVideoTracks:()=>[{contentHint:''}]};
  const canvas={getContext:()=>({}),captureStream:fps=>{calls.push(fps);return fps===0?probe:auto}};
  const state={},window={vcStopDelayNormalizer(){},VC_VIDEO_DELAY_POLICY_1921:require('../../177-vc1921-delay-policy.js')};
  const fn=vm.runInNewContext(src.slice(src.indexOf('async function vcCreateDelayNormalizedStream('),src.indexOf('window.VC_REMOTE_CAMERA.createDelayNormalizedStream='))+';vcCreateDelayNormalizedStream',{state,window,HTMLCanvasElement:function(){},document:{createElement:()=>canvas},vcWaitForVideoDimensions:async()=>true,vcDelayCanvasSpec:()=>({width:1920,height:1080}),vcDrawDelayNormalizedFrame(){}});
  assert.equal(await fn({},profiles.fullhd),supported===true?probe:auto);
  assert.deepEqual(calls,supported===true?[0]:[0,30]);assert.equal(stops,supported===true?0:1);assert.equal(state.delayManualTrack,supported===true?track:null);
 }
});
test('Pro speed controller ignores fragment-scale jitter and remains bounded with persistent drift',()=>{
 const fn=vm.runInNewContext(delaySrc.slice(delaySrc.indexOf('function vcDelayRateControl('),delaySrc.indexOf('function maintainDelayPro('))+';vcDelayRateControl');
 let prev=null;
 for(let t=0;t<=10000;t+=250){prev=fn(prev,t%500===0?.24:-.24,t);assert.equal(prev.rate,1);}
 let next=fn(prev,9,11000);assert.ok(next.rate>1&&next.rate<=1.05);assert.equal(fn(next,-9,11100),next);
 for(let t=12000;t<=20000;t+=1000)next=fn(next,-3,t);assert.ok(next.rate<1&&next.rate>=.95);
 next=fn(next,0,24000);assert.equal(next.rate,1);assert.equal(fn(next,NaN,25000).rate,1);
});
