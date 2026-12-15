'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const rootDir=path.resolve(__dirname,'../..');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function node(dataset={}){return {dataset,attrs:{},style:{},children:[],textContent:'',disabled:false,clicks:0,click(){this.clicks++},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]}};}
function fixture(){
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const studio={dataset:{vc183View:'live'}},state={screen:'camara',busy:false,markers:[],updates:0},views=['live','delay'].map(vc183View=>node({vc183View})),presets=[5,10,15,30].map(vc183Seconds=>node({vc183Seconds:String(vc183Seconds)}));
 const controls={querySelectorAll:s=>s.includes('view')?views:presets};
 const capture={running:false,starting:false},recording={active:false,stopping:false},calls=[],messages=[];let updates=0,context='partido';
 const root={liveDelayDiagnostics:()=>capture,vcRecordingDiagnostics:()=>recording,v117ReviewSetSource:v=>calls.push(['source',v]),liveDelayReturn:()=>calls.push(['return']),v117ReviewChooseLiveSource:v=>calls.push(['choose',v]),v117ReviewStopLive:()=>{calls.push(['stop']);capture.running=false;},liveDelaySetDelay:n=>{calls.push(['delay',n]);capture.delaySeconds=n;return true;},vcRecordingAddMarker:x=>calls.push(['mark',x]),VC_VIDEO_STUDIO_1810:{setTab:v=>calls.push(['tab',v])}};
 $('vc183-source-select').value='remote';$('live-delay-source').value='remote';
 return {root,studio,state,$,capture,recording,controls,views,presets,calls,messages,clean:x=>String(x??'').trim(),feedback:(...args)=>messages.push(args),update:()=>updates++,updates:()=>updates,ctx:()=>context,setContext:v=>context=v};
}
async function moduleApi(name){return import('../../src/features/video/runtime/'+name+'.mjs');}
async function captureApi(f){return (await moduleApi('capture-controller')).createVideoCaptureController(f);}
async function navigationApi(f,c,openLibrary){
 f.root.VC17_VIDEO_UNIFIED={openLibrary};
 const screens=['camara','revision','clips','biblioteca'].map(vc183Screen=>node({vc183Screen})),heading=node(),statsDrawer={open:false};let stats=0,draws=0;
 const api=(await moduleApi('workspace-controller')).createVideoWorkspaceController({...f,...c,menu:{querySelectorAll:()=>screens},clipsHead:{querySelector:()=>heading},statsDrawer,validScreen:x=>screens.some(b=>b.dataset.vc183Screen===x),attachStats:()=>stats++,drawTimeline:()=>draws++});
 return {...api,screens,heading,statsDrawer,stats:()=>stats,draws:()=>draws};
}
test('capture delegates one start; Live and Delay reuse the same signal; stop respects recording finalization',async()=>{
 const f=fixture(),api=await captureApi(f);let resolve,starts=0;
 f.root.v117ReviewStartLive=()=>{starts++;return new Promise(r=>resolve=r)};
 const start=api.startCamera();assert.equal(f.state.busy,true);assert.equal(await api.startCamera(),false);assert.equal(starts,1);
 f.capture.running=true;resolve(true);assert.equal(await start,true);assert.equal(f.state.busy,false);assert.equal(await api.startCamera(),true);assert.equal(starts,1);
 assert.equal(f.$('v117-review-live-source-select').value,'remote');assert.equal(api.cameraView('bad'),false);assert.equal(api.delaySeconds(12),false);
 assert.equal(api.delaySeconds(15),true);assert.equal(f.studio.dataset.vc183View,'delay');assert.equal(f.views[1].attrs['aria-pressed'],'true');assert.equal(starts,1);
 f.recording.active=true;assert.equal(api.stopCamera(),false);f.recording.active=false;f.recording.stopping=true;assert.equal(api.stopCamera(),false);f.recording.stopping=false;assert.equal(api.stopCamera(),true);assert.equal(f.calls.filter(x=>x[0]==='stop').length,1);
});
test('capture blocks duplicate external start and start during REC finalization; a rejected start releases busy',async()=>{
 const f=fixture(),api=await captureApi(f);let calls=0;f.root.v117ReviewStartLive=async()=>{calls++;throw Error('denied')};
 f.capture.starting=true;assert.equal(await api.startCamera(),false);f.capture.starting=false;f.recording.stopping=true;assert.equal(await api.startCamera(),false);assert.equal(calls,0);
 f.recording.stopping=false;assert.equal(await api.startCamera(),false);assert.equal(calls,1);assert.equal(f.state.busy,false);assert.match(f.messages.at(-1)[0],/denied/);
});
test('workspace navigation never switches original video source while connecting, capturing, recording or saving',async()=>{
 const f=fixture(),c=await captureApi(f),n=await navigationApi(f,c,async()=>true);
 for(const [obj,key] of [[f.state,'busy'],[f.capture,'starting'],[f.capture,'running'],[f.recording,'active'],[f.recording,'stopping']]){
  obj[key]=true;assert.equal(n.setScreen('revision'),true);assert.equal(f.studio.dataset.vc183Screen,'revision');assert.equal(n.setScreen('clips'),true);obj[key]=false;
 }
 assert.equal(f.calls.filter(x=>x[0]==='tab').length,0);assert.equal(n.setScreen('not-real'),false);assert.equal(n.setScreen('revision'),true);assert.deepEqual(f.calls.at(-1),['tab','revision']);
 assert.equal(n.screens[1].attrs['aria-current'],'page');assert.equal(n.screens[2].attrs['aria-current'],undefined);assert.equal(n.draws(),6);
 f.setContext('entrenamiento');n.setScreen('clips');assert.equal(n.heading.textContent,'Clips de entrenamiento · A/B');assert.equal(f.calls.filter(x=>x[0]==='tab').length,1);
});
test('stale library completion cannot overwrite newer screen or later library request',async()=>{
 const f=fixture(),c=await captureApi(f),pending=[],n=await navigationApi(f,c,()=>new Promise((resolve,reject)=>pending.push({resolve,reject})));
 n.setScreen('biblioteca');await flush();n.setScreen('revision');pending[0].reject(Error('old'));await flush();assert.equal(f.messages.length,0);
 n.setScreen('biblioteca');await flush();n.setScreen('revision');n.setScreen('biblioteca');await flush();pending[1].resolve(false);await flush();assert.equal(f.messages.length,0);
 pending[2].reject(Error('current'));await flush();assert.equal(f.messages.length,1);assert.match(f.messages[0][0],/current/);
});
test('review projects source-scoped marks against actual duration, preserves DOM and rejects stale playback',async()=>{
 const f=fixture(),{normalizeMarkers,clipTime,createVideoTimelineRevision}=await moduleApi('timeline-markers'),{createVideoReviewController}=await moduleApi('review-controller');
 const rows=[{key:'a',skill:'A',label:'Attack',range:{center:7}},{key:'b',type:'rally',label:'Rally',range:{start:0}},{key:'bad',range:{start:null}},{key:'outside',range:{center:101}}];
 let d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',duration:100,syncOffset:0},active='local',reads=0;
 f.root.v780Diagnostics=opts=>{assert.equal(opts.includeRows,false);return d};
 const $=id=>id.startsWith('v117-review-source-')?{classList:{contains:()=>id==='v117-review-source-'+active}}:f.$(id);
 f.root.VC_VIDEO_REVIEW_API={timeline:()=>{reads++;return rows},rangeForRow:x=>x.range,rangeForKey:key=>rows.find(x=>x.key===key)?.range,play:key=>{f.calls.push(['play',key]);return true}};
 const a=createVideoReviewController({...f,$,doc:{createElement:()=>node()},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});
 f.$('vc183-mark-filter').value='all';a.drawTimeline();assert.deepEqual(f.state.markers.map(x=>[x.key,x.time]),[['b',0],['a',7]]);assert.ok(Math.abs(parseFloat(f.$('vc183-marker-rail').children[1].style.left)-7)<1e-9);
 const old=f.$('vc183-marker-list').children[0];a.drawTimeline();assert.equal(f.$('vc183-marker-list').children[0],old);let count=reads;for(let i=0;i<100;i++)a.syncTimeline();assert.equal(reads,count);
 assert.equal(a.openMarker('bad'),false);assert.equal(a.openMarker('a'),true);assert.deepEqual(f.calls.at(-1),['play','a']);
 d={...d,sourceEpoch:2};assert.equal(a.openMarker('a'),false);assert.equal(f.calls.length,1);assert.equal(a.openMarker('a'),true);
 rows[0].range.center=8;assert.equal(a.openMarker('a'),false);assert.equal(a.openMarker('a'),true);
 active='delay';a.syncTimeline();assert.deepEqual(f.state.markers,[]);assert.equal(a.openMarker('a'),false);
 active='local';d={...d,duration:5};a.syncTimeline();assert.deepEqual(f.state.markers.map(x=>x.key),['b']);
 d={...d,duration:100};f.$('vc183-mark-filter').value='ataque';a.drawTimeline();assert.deepEqual(f.state.markers.map(x=>x.key),['a']);assert.equal(a.openMarker('b'),false);
});
test('precision marker rail follows the validated 60-second window without re-reading rows or rebuilding the list',async()=>{
 const f=fixture(),{normalizeMarkers,clipTime,createVideoTimelineRevision}=await moduleApi('timeline-markers'),{createVideoReviewController}=await moduleApi('review-controller');
 const d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',duration:3600,syncOffset:0};let reads=0,team='A';
 const rows=[0,970,1000,1030,1040,3600].map((center,i)=>({key:String(i),skill:'A',range:{center}}));
 f.root.VC_SCOUT_VIDEO_BRIDGE={getTeamId:()=>team};f.root.v780Diagnostics=()=>d;
 f.root.VC_VIDEO_REVIEW_API={timeline:()=>{reads++;return rows},rangeForRow:x=>x.range};
 const a=createVideoReviewController({...f,doc:{createElement:()=>node()},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});
 const rail=f.$('vc183-marker-rail'),list=f.$('vc183-marker-list'),seek=f.$('vc181-seek');
 a.drawTimeline();const before=list.children[0],key=JSON.stringify(['A','local',1,'file:a',1,0]);
 seek.dataset.markerWindow=JSON.stringify([key,3600,970,1030]);a.syncTimeline();
 assert.deepEqual(rail.children.map(x=>[x.dataset.vc183Key,parseFloat(x.style.left)]),[['1',0],['2',50],['3',100]]);
 assert.equal(f.$('vc183-mark-scale').textContent,'Escala ampliada · 16:10 – 17:10');assert.equal(list.children[0],before);assert.equal(reads,1);
 const mark=rail.children[0];for(let i=0;i<100;i++)a.syncTimeline();assert.equal(rail.children[0],mark);assert.equal(reads,1);
 a.drawTimeline();assert.equal(rail.children[0],mark);assert.equal(list.children[0],before);
 team='B';a.syncTimeline();assert.match(f.$('vc183-mark-scale').textContent,/Vídeo completo/);
 assert.equal(rail.children[0].dataset.vc183Key,'0');
 seek.dataset.markerWindow='invalid';a.syncTimeline();assert.match(f.$('vc183-mark-scale').textContent,/Vídeo completo/);
});
test('presentation disables capture start/source while saving REC; record controls delegate to the original handlers',async()=>{
 const f=fixture(),c=await captureApi(f),{createVideoPresentationController}=await moduleApi('presentation-controller'),p=createVideoPresentationController({...f,...c});
 f.recording.stopping=true;p.paint();assert.equal(f.$('vc183-start').disabled,true);assert.equal(f.$('vc183-source-select').disabled,true);assert.equal(f.$('vc183-stop').disabled,true);assert.equal(f.$('vc183-rec-status').textContent,'Guardando archivo…');
 f.recording.stopping=false;p.paint();assert.equal(f.$('vc183-start').disabled,false);assert.equal(f.$('vc183-source-select').disabled,false);
 assert.equal(p.recordingAction('vc183-rec-start'),true);assert.equal(p.recordingAction('vc183-rec-stop'),true);assert.equal(f.$('vc-rec34-strip-start').clicks,1);assert.equal(f.$('vc-rec34-strip-stop').clicks,1);
 f.setContext('entrenamiento');assert.equal(p.recordingAction('vc183-add-marker'),true);assert.deepEqual(f.calls.at(-1),['mark','Ejercicio de entrenamiento']);assert.equal(p.recordingAction('other'),false);
});
test('canonical controllers are the exact code used in the classic browser workspace, not a second media engine',async()=>{
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');const bundle=renderClassicAsset(rootDir,'162-vc1830-video-workspaces.js').toString('utf8');new vm.Script(bundle);
 const component=bundle.split('/* VC20715_SOURCE_BEGIN:162-vc1830-video-workspaces.js */\n')[1].split('\n/* VC20715_SOURCE_END:162-vc1830-video-workspaces.js */')[0];
 for(const [file,fn] of [['capture-controller','createVideoCaptureController'],['review-controller','createVideoReviewController'],['workspace-controller','createVideoWorkspaceController'],['presentation-controller','createVideoPresentationController']]){
  const code=fs.readFileSync(path.join(rootDir,'src/features/video/runtime',file+'.mjs'),'utf8').replace(/^export function /gm,'function ');assert.ok(component.includes(code),file);assert.equal((component.match(new RegExp(fn+'\\(','g'))||[]).length,2);assert.doesNotMatch(code,/new MediaRecorder\(|getUserMedia\(|indexedDB\.open\(/);
 }
 assert.doesNotMatch(component,/VC_VIDEO_(?:CAPTURE|REVIEW|WORKSPACE|PRESENTATION)_CONTROLLER \*\//);
});

test('native review selection is mirrored without a seek, catalogue read or DOM replacement; filters and source changes clear old highlights',async()=>{
 const f=fixture(),{normalizeMarkers,clipTime,createVideoTimelineRevision}=await moduleApi('timeline-markers'),{createVideoReviewController}=await moduleApi('review-controller');
 const d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',duration:100,syncOffset:0,selectedKey:''};let reads=0;
 const rows=[{key:'a',skill:'A',label:'Attack',range:{center:7}},{key:'b',skill:'S',label:'Serve',range:{center:30}}];
 f.root.v780Diagnostics=()=>d;f.root.VC_VIDEO_REVIEW_API={timeline:()=>{reads++;return rows},rangeForRow:x=>x.range,rangeForKey:key=>rows.find(x=>x.key===key)?.range,play:key=>{f.calls.push(key);d.selectedKey=key;return true}};
 const a=createVideoReviewController({...f,doc:{createElement:()=>node()},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});
 const rail=f.$('vc183-marker-rail'),list=f.$('vc183-marker-list'),status=f.$('vc183-mark-selected');a.drawTimeline();
 const first=list.children[1],ra=rail.children[0];d.selectedKey='a';a.syncTimeline();assert.equal(ra.attrs['aria-current'],'true');assert.equal(list.children[0].attrs['aria-current'],'true');assert.match(status.textContent,/Attack/);assert.equal(reads,1);assert.deepEqual(f.calls,[]);
 assert.equal(a.openMarker('b'),true);assert.deepEqual(f.calls,['b']);assert.equal(ra.attrs['aria-current'],undefined);assert.equal(first.attrs['aria-current'],'true');assert.equal(list.children[1],first);assert.equal(reads,1);
 f.$('vc183-mark-filter').value='ataque';a.drawTimeline();assert.equal(first.attrs['aria-current'],undefined);assert.match(status.textContent,/sin marca visible/);
 f.root.VC_VIDEO_REVIEW_API.play=()=>false;assert.equal(a.openMarker('a'),false);assert.equal(d.selectedKey,'b');
 d.selectedKey='a';a.syncTimeline();const old=list.children[0];assert.equal(old.attrs['aria-current'],'true');d.videoLoaded=false;a.syncTimeline();assert.equal(old.attrs['aria-current'],undefined);assert.match(status.textContent,/Ninguna/);
});

test('observed playback marks are separate from selection and reuse the marker catalogue',async()=>{
 const f=fixture(),{normalizeMarkers,clipTime,createVideoTimelineRevision}=await moduleApi('timeline-markers'),{createVideoReviewController}=await moduleApi('review-controller');
 const d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',duration:100,syncOffset:0,selectedKey:'b',playheadKey:'a'};let reads=0;
 const rows=[{key:'a',skill:'A',label:'Attack',range:{center:7}},{key:'b',skill:'S',label:'Serve',range:{center:30}}];
 f.root.v780Diagnostics=()=>d;f.root.VC_VIDEO_REVIEW_API={timeline:()=>{reads++;return rows},rangeForRow:x=>x.range};
 const a=createVideoReviewController({...f,doc:{createElement:()=>node()},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});a.drawTimeline();
 const rail=f.$('vc183-marker-rail'),list=f.$('vc183-marker-list'),status=f.$('vc183-mark-now'),ra=rail.children[0],rb=rail.children[1];
 assert.equal(ra.attrs['data-vc-video-now'],'true');assert.equal(rb.attrs['aria-current'],'true');assert.match(status.textContent,/Attack/);
 d.playheadKey='b';a.syncTimeline();assert.equal(ra.attrs['data-vc-video-now'],undefined);assert.equal(rb.attrs['data-vc-video-now'],'true');assert.equal(rb.attrs['aria-current'],'true');assert.equal(list.children[1].attrs['data-vc-video-now'],'true');assert.equal(reads,1);assert.deepEqual(f.calls,[]);
 f.$('vc183-mark-filter').value='ataque';a.drawTimeline();assert.match(status.textContent,/fuera del filtro/);assert.equal(rb.attrs['data-vc-video-now'],undefined);
 d.playheadKey='a';a.syncTimeline();const old=list.children[0];assert.equal(old.attrs['data-vc-video-now'],'true');d.videoLoaded=false;a.syncTimeline();assert.equal(old.attrs['data-vc-video-now'],undefined);assert.match(status.textContent,/Sin acción/);
});

test('full chronological code catalogue is bounded, follows only on request, and locates selection without playback',async()=>{
 const f=fixture(),{normalizeMarkers,clipTime,createVideoTimelineRevision}=await moduleApi('timeline-markers'),{createVideoReviewController}=await moduleApi('review-controller');
 const d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',duration:1000,syncOffset:0,selectedKey:'k749',playheadKey:'k120'};let reads=0;
 const skills=['S','R','E','A','B','D','F','C'];const rows=Array.from({length:750},(_,i)=>({key:'k'+i,skill:skills[i%8],label:'code '+i,range:{center:i}})).reverse();
 f.root.v780Diagnostics=()=>d;f.root.VC_VIDEO_REVIEW_API={timeline:()=>{reads++;return rows},rangeForRow:x=>x.range};
 const a=createVideoReviewController({...f,doc:{createElement:()=>node()},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});const list=f.$('vc183-marker-list'),rail=f.$('vc183-marker-rail'),toggle=f.$('vc183-code-follow');
 a.drawTimeline();assert.equal(f.state.markers.length,750);assert.equal(list.children.length,60);assert.equal(list.children[0].dataset.vc183Key,'k0');assert.equal(list.children[59].dataset.vc183Key,'k59');assert.equal(f.$('vc183-code-prev').disabled,true);
 const mark=rail.children[0];a.setFollow(true);assert.equal(toggle.attrs['aria-pressed'],'true');assert.equal(list.children[0].dataset.vc183Key,'k120');assert.equal(list.children[0].attrs['data-vc-video-now'],'true');assert.equal(rail.children[0],mark);
 const same=list.children[0];d.playheadKey='k121';a.syncTimeline();assert.equal(list.children[0],same);assert.equal(list.children[1].attrs['data-vc-video-now'],'true');
 assert.equal(a.locateSelection(),true);assert.equal(toggle.attrs['aria-pressed'],'false');assert.equal(list.children.length,30);assert.equal(list.children[29].dataset.vc183Key,'k749');assert.equal(list.children[29].attrs['aria-current'],'true');assert.equal(f.$('vc183-code-next').disabled,true);
 d.playheadKey='k1';a.syncTimeline();assert.equal(list.children[29].dataset.vc183Key,'k749');assert.equal(a.movePage(1),false);assert.equal(a.movePage(-1),true);assert.equal(list.children[0].dataset.vc183Key,'k660');assert.equal(reads,1);assert.deepEqual(f.calls,[]);
 f.$('vc183-mark-filter').value='bloqueo';a.drawTimeline();assert.equal(f.state.markers.length,94);assert.equal(list.children[0].dataset.vc183Key,'k4');assert.equal(a.locateSelection(),false);
 d.videoLoaded=false;a.syncTimeline();assert.equal(f.state.markers.length,0);assert.equal(toggle.disabled,true);assert.equal(f.$('vc183-code-next').disabled,true);
});
