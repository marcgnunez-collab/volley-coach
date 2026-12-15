'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),source=fs.readFileSync(path.join(root,'legacy-src/workspaces/video/027-v730-live-delay-module.js.part'),'utf8');
const cut=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return source.slice(i,j);};
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
function fixture(){
 const state={lastCameraId:'usb-A',cameraListRevision:0,generation:1,running:false,starting:false};
 const select={options:[],value:'',replaceChildren(...nodes){this.options=nodes;}};const note={textContent:''},requests=[],captures=[],saves=[];
 const rec={active:false,stopping:false};const window={vcRecordingDiagnostics:()=>rec};
 const navigator={mediaDevices:{enumerateDevices(){const d=deferred();requests.push(d);return d.promise;},getUserMedia(constraints){const d=deferred();captures.push({...d,constraints});return d.promise;}}};
 const src={value:'local'};
 const c={state,window,navigator,document:{createElement:()=>({})},$:id=>id==='live-delay-camera'?select:id==='live-delay-camera-note'?note:id==='live-delay-source'?src:null,savePrefs:()=>saves.push(state.lastCameraId),quality:()=>({width:1280,height:720,fps:25})};
 const api=vm.runInNewContext(cut('function cameraSelectionLocked(){','function updateUi(){')+cut('function renderCameraOptions(','// A bounded telemetry ring')+cut('async function requestStream(){','async function startRecorder(){')+';({cameraSelectionLocked,populateCameras,selectLocalCamera,requestStream})',c);
 return {api,state,select,note,requests,captures,saves,rec,src};
}
const camera=(deviceId,label='')=>({kind:'videoinput',deviceId,label});
function stream(id){const track={stopped:0,getSettings:()=>({deviceId:id}),stop(){this.stopped++}};return {track,getTracks:()=>[track],getVideoTracks:()=>[track]};}
test('camera enumeration retains a missing explicit device, deduplicates and treats camera labels as text',async()=>{
 const f=fixture(),refresh=f.api.populateCameras();f.requests[0].resolve([camera('usb-B','<img src=x onerror=alert(1)>'),camera('usb-B'),camera(''),{kind:'audioinput',deviceId:'mic'}]);assert.equal(await refresh,true);
 assert.deepEqual(f.select.options.map(o=>o.value),['','usb-B','usb-A']);assert.equal(f.select.options[1].textContent,'<img src=x onerror=alert(1)>');assert.equal(f.select.value,'usb-A');assert.match(f.select.options[2].textContent,/no detectada/);assert.match(f.note.textContent,/1 cámara/);assert.deepEqual(f.saves,[]);
 f.select.value='';assert.equal(f.api.selectLocalCamera(f.select),true);assert.equal(f.state.lastCameraId,'');assert.deepEqual(f.saves,['']);
});
test('late enumerations cannot replace a newer catalog or a new capture session; transient failure keeps current choice',async()=>{
 const f=fixture(),old=f.api.populateCameras(),next=f.api.populateCameras();f.requests[1].resolve([camera('usb-A','A'),camera('usb-B','B')]);assert.equal(await next,true);f.select.value='usb-B';assert.equal(f.api.selectLocalCamera(f.select),true);f.requests[0].resolve([camera('usb-C')]);assert.equal(await old,false);assert.equal(f.select.value,'usb-B');
 const previous=f.api.populateCameras();f.state.generation++;f.requests[2].resolve([camera('usb-C')]);assert.equal(await previous,false);assert.equal(f.select.value,'usb-B');
 const bad=f.api.populateCameras();f.requests[3].reject(Error('permission'));assert.equal(await bad,false);assert.equal(f.select.value,'usb-B');assert.match(f.note.textContent,/conserva/);
});
test('running, starting, recording and finalizing lock selection; selecting default is explicit',async()=>{
 const f=fixture(),r=f.api.populateCameras();f.requests[0].resolve([camera('usb-A'),camera('usb-B')]);await r;
 for(const [owner,key] of [[f.state,'running'],[f.state,'starting'],[f.rec,'active'],[f.rec,'stopping']]){owner[key]=true;f.select.value='usb-B';assert.equal(f.api.selectLocalCamera(f.select),false);assert.equal(f.select.value,'usb-A');owner[key]=false;}
 assert.deepEqual(f.saves,[]);f.select.value='usb-B';assert.equal(f.api.selectLocalCamera(f.select),true);assert.deepEqual(f.saves,['usb-B']);
});
test('an unavailable explicit device never falls back, a mismatched stream is closed, default has no exact constraint',async()=>{
 const f=fixture();let p=f.api.requestStream(),failed=assert.rejects(p,/missing/);assert.equal(f.captures[0].constraints.video.deviceId.exact,'usb-A');f.captures[0].reject(Object.assign(Error('missing'),{name:'NotFoundError'}));await failed;assert.equal(f.captures.length,1);assert.equal(f.state.lastCameraId,'usb-A');
 p=f.api.requestStream();failed=assert.rejects(p,/no coincide/);const wrong=stream('usb-B');f.captures[1].resolve(wrong);await failed;assert.equal(wrong.track.stopped,1);
 p=f.api.requestStream();const right=stream('usb-A');f.captures[2].resolve(right);assert.equal(await p,right);assert.equal(right.track.stopped,0);
 f.state.lastCameraId='';p=f.api.requestStream();assert.equal(f.captures[3].constraints.video.deviceId,undefined);assert.equal(f.captures[3].constraints.video.facingMode.ideal,'environment');f.captures[3].resolve(right);assert.equal(await p,right);
});
