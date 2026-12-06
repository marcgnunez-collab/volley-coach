'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const rootDir=path.resolve(__dirname,'../..');
const load=name=>import('../../src/features/video/runtime/'+name+'.mjs');
function fixture(){
 const messages=[],calls=[],state={context:'partido',tab:'directo'},rec={},capture={},studio={dataset:{},classList:{toggle(){}}};
 const root={vcRecordingDiagnostics:()=>rec,liveDelayDiagnostics:()=>capture,VC17_VIDEO_UNIFIED:{setContext:v=>calls.push(['context',v])},VC_VIDEO_STUDIO_1642:{setMode:v=>calls.push(['mode',v])},v117ReviewSetSource:v=>calls.push(['source',v])};
 let disposed=false;
 return {root,studio,state,rec,capture,messages,calls,feedback:(...args)=>messages.push(args),refresh:()=>calls.push(['refresh']),getRec:()=>rec,getDelay:()=>capture,isDisposed:()=>disposed,dispose:()=>{disposed=true},version:'18.2.0',$:()=>null,technical:{},filterDetails:{},validContext:x=>['partido','entrenamiento','analisis'].includes(x),validTab:x=>['directo','delay','revision','clips'].includes(x)};
}
test('health projections distinguish pending writes, recording errors, stopping, and insufficient delay buffer',async()=>{
 const m=await load('reliability-model');
 assert.equal(m.recorderState({active:true,pendingWrites:7}).level,'wait');assert.equal(m.recorderState({active:true,writeError:'disk'}).level,'error');assert.equal(m.recorderState({stopping:true}).label,'Finalizando archivo');assert.equal(m.recorderState({active:true}).level,'rec');
 assert.equal(m.delayState({running:true,buffered:10,delaySeconds:10}).level,'wait');assert.equal(m.delayState({running:true,buffered:12,delaySeconds:10,lastChunkAgeMs:6000}).level,'wait');assert.equal(m.delayState({running:true,buffered:12,delaySeconds:10}).level,'ready');
 assert.equal(m.storageState(null,3500000).free,null);assert.equal(m.storageState({quota:100*m.MB,usage:0},3500000).level,'error');assert.equal(m.storageState({quota:800*m.MB,usage:100*m.MB},3500000).level,'ok');assert.equal(m.remainingMinutes(12000000,800000),1);assert.equal(m.remainingMinutes(null,0),null);
});
test('browser runtime uses the same canonical model, transport and recovery code',async()=>{
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');const b=renderClassicAsset(rootDir,'162-vc1830-video-workspaces.js').toString();new vm.Script(b);
 for(const name of ['reliability-model','reliability-controller','transport-controller']){const code=fs.readFileSync(path.join(rootDir,'src/features/video/runtime',name+'.mjs'),'utf8').replace(/^export (function|const) /gm,'$1 ');assert.ok(b.includes(code),name);assert.doesNotMatch(code,/new MediaRecorder\(|getUserMedia\(|indexedDB\.open\(/)}
 const part=b.split('/* VC20715_SOURCE_BEGIN:161-vc1820-video-reliability.js */\n')[1].split('\n/* VC20715_SOURCE_END:161-vc1820-video-reliability.js */')[0];const module={exports:{}};vm.runInNewContext(part,{module});const m=await load('reliability-model');for(const d of [{},{active:true},{stopping:true},{writeError:'x'}])assert.deepEqual(JSON.parse(JSON.stringify(module.exports.recorderState(d))),m.recorderState(d));
});
test('context change cannot switch recording ownership during active REC, finalization or camera connection',async()=>{
 const f=fixture(),{createVideoTransportController}=await load('transport-controller'),api=createVideoTransportController(f);
 for(const [obj,k] of [[f.rec,'active'],[f.rec,'stopping'],[f.capture,'starting']]){obj[k]=true;assert.equal(api.viewContext('entrenamiento'),false);assert.equal(f.state.context,'partido');obj[k]=false}
 assert.equal(f.calls.length,0);assert.equal(f.messages.length,3);assert.equal(api.viewContext('entrenamiento'),true);assert.equal(f.state.context,'entrenamiento');assert.equal(f.state.tab,'delay');assert.deepEqual(f.calls.slice(0,3),[['context','training'],['mode','capture'],['source','delay']]);
 f.rec.stopping=true;assert.equal(api.viewContext('partido'),false);f.rec.stopping=false;assert.equal(api.viewContext('partido'),true);assert.equal(api.viewContext('invalid'),false);
});
test('recovery requests are single-flight, retryable after failure and do not update a disposed panel',async()=>{
 const f=fixture(),{createVideoReliabilityController}=await load('reliability-controller'),api=createVideoReliabilityController(f);let resolve,reject,count=0;
 f.root.vcRecordingRecover=()=>{count++;return new Promise((a,b)=>{resolve=a;reject=b})};
 const a=api.action('recovery');assert.equal(await api.action('recovery'),false);assert.equal(count,1);reject(Error('disk'));assert.equal(await a,false);assert.match(f.messages.at(-1)[0],/disk/);
 const b=api.action('recovery');assert.equal(count,2);f.dispose();resolve();await b;assert.equal(f.messages.length,1);assert.equal(await api.action('recovery'),false);
});
test('persistence requests cannot overlap and denial is not reported as success',async()=>{
 const f=fixture(),{createVideoReliabilityController}=await load('reliability-controller'),api=createVideoReliabilityController(f);let resolve,count=0;
 f.root.navigator={storage:{persist:()=>{count++;return new Promise(a=>{resolve=a})}}};
 const a=api.action('persist');assert.equal(await api.action('persist'),false);assert.equal(count,1);resolve(false);await a;assert.equal(f.messages.at(-1)[1],'warn');assert.match(f.messages.at(-1)[0],/no ha concedido/);
 const b=api.action('persist');resolve(true);await b;assert.equal(f.messages.at(-1)[1],'info');assert.equal(count,2);
});
test('pause and return to delay delegate to existing engines, not a second media owner',async()=>{
 const f=fixture(),{createVideoReliabilityController}=await load('reliability-controller'),api=createVideoReliabilityController(f);f.root.vcRecordingTogglePause=()=>f.calls.push(['pause']);f.root.liveDelayReturn=()=>f.calls.push(['delay']);
 await api.action('pause');await api.action('delay');assert.deepEqual(f.calls,[]);f.rec.active=true;f.rec.stopping=true;await api.action('pause');assert.deepEqual(f.calls,[]);f.rec.stopping=false;f.capture.running=true;await api.action('pause');await api.action('delay');assert.deepEqual(f.calls,[['pause'],['refresh'],['delay'],['refresh']]);
});
