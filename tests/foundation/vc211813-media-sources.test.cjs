'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../038-v780-match-video-hub-module.js'),'utf8');
const instrument=source.replace(/\}\)\(\);\s*$/,'window.__test={state,meta,activateSource,rememberSource,loadBlob,releaseVideo,recordingMatches,autoRecordingCandidate,openRecording,tryAutoOpenRecording,restoreRegisteredSource,readRecStore,beginSourceRequest,mediaLoaded,loadYouTubeById};renderAll=()=>meta(currentMatch());})();');
function fixture(video={}){
 const m={id:1,date:'2026-12-01',opponent:'Rival',video,sets:[]};let scope='club';
 const events=[],urls=[],alerts=[],cls={add(){},remove(){},toggle(){}};
 const player={src:'',duration:120,paused:true,dataset:{},classList:cls,addEventListener(){},pause(){this.paused=true},load(){events.push('load:'+this.src)},removeAttribute(){events.push('detach');this.src=''}};
 const elements={'v780-player-video':player,'v780-match':{value:'1'},'v780-video-empty':{classList:cls,innerHTML:''},'v780-video-state':{textContent:''},'v780-video-source':{textContent:''}};
 const window={VC_SCOUT_VIDEO_BRIDGE:{getMatches:()=>[m],getTeamId:()=>scope,save(){events.push('save')}}},document={getElementById:id=>elements[id]||null,addEventListener(){},querySelectorAll:()=>[]};
 const idb={open(){throw Error('No fake DB configured')}};
 let seq=0,failURL=false;
 vm.runInNewContext(instrument,{window,document,console,URL:{createObjectURL(){if(failURL)throw Error('No URL');const url='blob:'+(++seq);urls.push(url);return url},revokeObjectURL:url=>events.push('revoke:'+url)},indexedDB:idb,Blob,alert:x=>alerts.push(x),clearInterval(){},clearTimeout(){}});
 return {m,api:window.__test,window,player,elements,events,urls,alerts,idb,setScope:s=>scope=s,failURL:()=>failURL=true};
}
const file=(name='match.mp4')=>({name,size:100,lastModified:7,type:'video/mp4'});
const key='file:match.mp4:100:7',other='file:other.mp4:100:7';
test('same source retains legacy active alignment and exact zero; a stale catalogue is not authoritative',()=>{
 const anchor={key:'a:1:1:1',videoTime:0};const f=fixture({sourceKey:key,syncOffset:0,anchor,syncedAt:'2026-12-01',sourceAlignments:{[key]:{offset:99}}});
 assert.equal(f.api.activateSource(f.m,key),true);assert.equal(f.m.video.syncOffset,0);assert.equal(f.m.video.anchor,anchor);assert.equal(f.m.video.syncedAt,'2026-12-01');assert.equal(f.m.video.sourceAlignments[key].offset,0);
 const g=fixture({sourceKey:key,syncOffset:12,anchor});assert.equal(g.api.activateSource(g.m,key),true);assert.equal(g.m.video.syncOffset,12);assert.equal(g.m.video.sourceAlignments[key].offset,12);
});
test('switching and reopening different source preserves its own offset, null stays unaligned and stale media metadata is cleared',()=>{
 const f=fixture({sourceKey:key,syncOffset:-3,duration:777,youtubeId:'old',sourceAlignments:{[other]:{offset:null,anchor:{invalid:true}}}});
 assert.equal(f.api.activateSource(f.m,other),false);assert.equal(f.m.video.syncOffset,null);assert.equal(f.m.video.anchor,null);assert.equal(f.m.video.duration,null);assert.equal(f.m.video.youtubeId,null);
 assert.equal(f.api.activateSource(f.m,key),true);assert.equal(f.m.video.syncOffset,-3);
 f.m.video.syncOffset=null;f.api.activateSource(f.m,other);f.api.activateSource(f.m,key);assert.equal(f.m.video.syncOffset,null);assert.equal(Object.hasOwn(f.m.video.sourceAlignments,key),false);
});
test('local loading, ready, error and release: callbacks refer to current metadata, URL is revoked once and cannot report loaded on error',()=>{
 const f=fixture({sourceKey:key,syncOffset:2});f.api.loadBlob(file(),'match.mp4');assert.equal(f.api.mediaLoaded(),false);assert.equal(f.api.state.sourceStatus,'loading');assert.equal(f.api.state.file.name,'match.mp4');
 const oldReady=f.player.onloadedmetadata;f.player.onloadedmetadata();assert.equal(f.api.mediaLoaded(),true);assert.equal(f.m.video.duration,120);assert.equal(f.m.video.syncOffset,2);
 f.api.loadBlob(file('other.mp4'),'other.mp4');assert.ok(f.events.indexOf('detach')<f.events.indexOf('revoke:blob:1'));oldReady();assert.equal(f.api.state.sourceStatus,'loading');assert.equal(f.m.video.duration,null);
 f.player.onerror();assert.equal(f.api.mediaLoaded(),false);assert.equal(f.api.state.sourceStatus,'error');assert.equal(f.player.src,'');assert.equal(f.api.state.file,null);assert.ok(f.elements['v780-video-empty'].innerHTML.includes('No se puede'));
 f.api.releaseVideo();assert.equal(f.events.filter(x=>x==='revoke:blob:2').length,1);assert.equal(f.m.video.sourceKey,other);
});
test('URL creation failure does not release current playable source',()=>{
 const f=fixture();f.api.loadBlob(file(),'match.mp4');f.player.onloadedmetadata();f.failURL();assert.throws(()=>f.api.loadBlob(file('other.mp4'),'other.mp4'),/No URL/);assert.equal(f.api.mediaLoaded(),true);assert.equal(f.player.src,'blob:1');assert.equal(f.m.video.sourceKey,key);
});
const rec=(id,extra={})=>({id,mode:'disk',completed:true,match:{id:1,date:'2026-12-01',opponent:'Rival',teamId:'club'},...extra});
test('automatic selection uses exact registered recording, never substitutes a file, online source or unrelated match',()=>{
 const f=fixture(),a=rec('a'),b=rec('b'),wrong=rec('wrong',{match:{id:1,date:'2026-12-01',opponent:'Rival',teamId:'other'}}),training=rec('training',{training:{id:5}}),legacy=rec('legacy',{match:{id:1}});
 f.m.video.sourceKey='recording:b';assert.equal(f.api.autoRecordingCandidate(f.m,[a,b,wrong,training]),b);assert.equal(f.api.autoRecordingCandidate(f.m,[a]),null);assert.equal(f.api.autoRecordingCandidate(f.m,[b,b]),null);
 for(const sourceKey of [key,'youtube:abcdefghijk']){f.m.video.sourceKey=sourceKey;assert.equal(f.api.autoRecordingCandidate(f.m,[a]),null)}
 f.m.video={source:'old.mp4'};assert.equal(f.api.autoRecordingCandidate(f.m,[a]),null);
 f.m.video={};assert.equal(f.api.autoRecordingCandidate(f.m,[a,wrong,training,legacy]),a);assert.equal(f.api.autoRecordingCandidate(f.m,[a,b]),null);assert.equal(f.api.autoRecordingCandidate(f.m,[legacy]),null);
 assert.equal(f.api.recordingMatches(rec('wrong',{match:{id:1,date:'2026-12-02'}}),f.m),false);
});
test('last explicit recording request wins even before either file handle is resolved',async()=>{
 const f=fixture();let resolveA,resolveB,readsA=0;
 const a=rec('a',{fileHandle:{queryPermission:()=>new Promise(r=>resolveA=r),getFile:async()=>{readsA++;return file('a.mp4')}}});
 const b=rec('b',{fileHandle:{queryPermission:()=>new Promise(r=>resolveB=r),getFile:async()=>file('b.mp4')}});
 const old=f.api.openRecording(a),latest=f.api.openRecording(b);resolveA('granted');assert.equal(await old,false);assert.equal(readsA,0);resolveB('granted');assert.equal(await latest,true);assert.equal(f.m.video.sourceKey,'recording:b');
});
test('automatic restoration does not request permissions or launch a file dialog',async()=>{
 const f=fixture();let prompts=0;const a=rec('a',{fileHandle:{queryPermission:async()=> 'prompt',requestPermission:async()=>{prompts++;return 'granted'}}});
 assert.equal(await f.api.openRecording(a,{automatic:true}),false);assert.equal(prompts,0);assert.equal(f.alerts.length,0);
});
test('recording store always closes on success, failed request and thrown transaction',async()=>{
 for(const mode of ['success','request','transaction','abort']){const f=fixture();let closes=0;
  f.idb.open=()=>{const req={result:{close(){closes++},transaction(){if(mode==='transaction')throw Error('transaction');const tx={objectStore(){return {getAll(){const r={result:[1],error:Error('request')};queueMicrotask(()=>mode==='success'?r.onsuccess():mode==='abort'?tx.onabort():r.onerror());return r}}}};return tx}}};queueMicrotask(()=>req.onsuccess());return req};
  const promise=f.api.readRecStore('sessions',s=>s.getAll());if(mode==='success')assert.deepEqual(await promise,[1]);else await assert.rejects(promise);assert.equal(closes,1);
 }
});
test('a registered source changed by sync is no longer treated as loaded',()=>{
 const f=fixture();f.api.loadBlob(file(),'match.mp4');f.player.onloadedmetadata();assert.equal(f.api.mediaLoaded(),true);f.m.video.sourceKey=other;assert.equal(f.api.mediaLoaded(),false);
});

// Real Chromium verifies the actual native blob URL lifecycle. Reuse the
// synthetic VP8 fixture from the existing transport regression suite.
const previous=fs.readFileSync(require.resolve('./vc211812-video-core.test.cjs'),'utf8');
const webm=previous.match(/const webm='([^']+)'/)[1];
const {launch}=require('../e2e/chromium.cjs'),{spawnSync}=require('node:child_process');
const browser=[process.env.VC_CHROMIUM,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium-browser'].find(x=>x&&fs.existsSync(x)&&spawnSync(x,['--version'],{timeout:5000}).status===0);
test('Chromium: load real WebM, reopen same aligned file, switch to corrupt file and recover', {skip:!browser,timeout:60000},async()=>{
 let driver;try{
  driver=await launch();await driver.until("document.readyState==='complete'&&!!document.body");
  await driver.evaluate(`(()=>{document.body.innerHTML='<select id="v780-match"><option value="1">1</option></select><video id="v780-player-video" muted playsinline></video><span id="v780-video-empty"></span><span id="v780-video-state"></span>';const match={id:1,video:{},sets:[]};window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[match],getTeamId:()=>"club"};${instrument}\nwindow.m=match;window.good=new File([Uint8Array.from(atob('${webm}'),c=>c.charCodeAt(0))],'clip.webm',{type:'video/webm',lastModified:1});window.bad=new File(['invalid'],'bad.webm',{type:'video/webm',lastModified:1});window.__test.loadBlob(window.good,window.good.name);return true;})()`);
  await driver.until("window.__test.mediaLoaded()&&window.m.video.duration>1",10000);
  await driver.evaluate("(()=>{window.m.video.syncOffset=0.25;window.__test.loadBlob(window.good,window.good.name);return true})()");
  await driver.until("window.__test.mediaLoaded()&&window.m.video.syncOffset===0.25",10000);
  await driver.evaluate("(()=>{window.__test.loadBlob(window.bad,window.bad.name);return true})()");
  await driver.until("window.__test.state.sourceStatus==='error'",10000);assert.equal(await driver.evaluate("!window.__test.mediaLoaded()&&window.__test.state.objectUrl===null&&!document.querySelector('video').getAttribute('src')"),true);
  await driver.evaluate("(()=>{window.__test.loadBlob(window.good,window.good.name);return true})()");await driver.until("window.__test.mediaLoaded()&&window.m.video.syncOffset===0.25",10000);
 }finally{driver?.close()}
});

test('automatic reads are single flight; an explicit choice takes precedence over pending auto restore',async()=>{
 const f=fixture({sourceKey:'recording:a'});let pending,reads=0,opens=0;
 f.idb.open=()=>{reads++;const req={result:{close(){},transaction(){return {objectStore(){return {getAll(){const r={};pending=items=>{r.result=items;r.onsuccess()};return r}}}}}}};queueMicrotask(()=>req.onsuccess());return req};
 const auto=f.api.tryAutoOpenRecording(1);await new Promise(r=>setImmediate(r));assert.equal(reads,1);assert.equal(await f.api.tryAutoOpenRecording(1),false);assert.equal(reads,1);
 const explicit=f.api.openRecording(rec('b',{fileHandle:{queryPermission:async()=> 'granted',getFile:async()=>file('b.mp4')}}));
 pending([rec('a',{fileHandle:{queryPermission:async()=>{opens++;return 'granted'}}})]);assert.equal(await auto,false);assert.equal(await explicit,true);assert.equal(opens,0);assert.equal(f.m.video.sourceKey,'recording:b');
});
test('automatic restoration refuses a registration changed while storage is being read',async()=>{
 const f=fixture({sourceKey:'recording:a'});let pending,opens=0;
 f.idb.open=()=>{const req={result:{close(){},transaction(){return {objectStore(){return {getAll(){const r={};pending=items=>{r.result=items;r.onsuccess()};return r}}}}}}};queueMicrotask(()=>req.onsuccess());return req};
 const auto=f.api.tryAutoOpenRecording(1);await new Promise(r=>setImmediate(r));f.m.video.sourceKey=other;pending([rec('a',{fileHandle:{queryPermission:async()=>{opens++;return 'granted'}}})]);assert.equal(await auto,false);assert.equal(opens,0);assert.equal(f.m.video.sourceKey,other);
});

test('lightweight transport diagnostics do not replace video metadata or build timeline rows',()=>{
 const f=fixture({syncOffset:'0.25',source:'match.mp4'});const metadata=f.m.video;
 const d=f.window.v780Diagnostics({includeRows:false});assert.equal(d.syncOffset,.25);assert.equal(Object.hasOwn(d,'rows'),false);assert.equal(f.m.video,metadata);
 assert.equal(typeof f.window.v780Diagnostics().rows,'number');assert.equal(f.m.video,metadata);
});


test('sync preview is read-only, scoped to source generation, team, offset and original scout timestamp',()=>{
 const f=fixture({sourceKey:key,syncOffset:0});f.m.sets=[{number:1,rallies:[{id:1,scoutStartMs:500,actions:[{id:1,scoutMs:0},{id:2,scoutMs:10000},{id:3,scoutMs:'bad'},{id:4,scoutMs:null}]}]}];
 f.api.loadBlob(file(),'match.mp4');f.player.onloadedmetadata();const review=f.window.VC_VIDEO_REVIEW_API,read=(key,time)=>review.syncAnchorPreview({key,videoTime:time});
 const count=()=>f.events.filter(x=>x==='save').length,initial=count(),a=read('a:1:1:1',0);assert.equal(a.ok,true);assert.equal(a.offset,0);assert.equal(read('r:1:1',0).offset,0);
 const draft=read('a:1:1:2',12);assert.equal(draft.offset,2);assert.equal(f.m.video.syncOffset,0);assert.equal(count(),initial);
 for(const [k,t] of [['a:1:1:3',1],['a:1:1:4',1],['a:1:1:2',121],['a:1:1:2',''],['a:1:1:2',false]])assert.equal(read(k,t).ok,false);
 f.m.sets[0].rallies[0].actions[1].scoutMs=11000;assert.equal(f.window.v780SyncFromAnchor({...draft,draft}).ok,false);f.m.sets[0].rallies[0].actions[1].scoutMs=10000;
 f.m.video.syncOffset=1;assert.equal(f.window.v780SyncFromAnchor({...draft,draft}).ok,false);f.m.video.syncOffset=0;
 f.setScope('other');assert.equal(f.window.v780SyncFromAnchor({...draft,draft}).ok,false);f.setScope('club');
 f.api.loadBlob(file(),'match.mp4');f.player.onloadedmetadata();assert.equal(f.window.v780SyncFromAnchor({...draft,draft}).ok,false);
 const fresh=read('a:1:1:2',12),before=count();assert.equal(f.window.v780SyncFromAnchor({...fresh,draft:fresh}).ok,true);assert.equal(count(),before+1);assert.equal(f.m.video.syncOffset,2);assert.equal(f.m.video.sourceAlignments[key].offset,2);assert.equal(f.m.video.anchor.scoutMs,10000);
 assert.equal(f.window.v780SyncFromAnchor({...fresh,draft:fresh}).ok,false);assert.equal(count(),before+1);
 f.elements['v117-review-source-delay']={classList:{contains:()=>true}};assert.equal(read('a:1:1:2',12).ok,false);
});

test('REC synchronization preview and second reference use canonical pause mapping',async()=>{
 const {mediaTime}=await import('../../src/features/video/timeline-core.mjs');const f=fixture({sourceKey:key,syncOffset:0});f.m.clockStartedAt='2026-12-01T10:00:00Z';
 f.m.sets=[{number:1,rallies:[{id:1,actions:[{id:1,scoutMs:10000},{id:2,scoutMs:30000},{id:3,scoutMs:20000}]}]}];
 f.api.loadBlob(file(),'match.mp4');f.player.onloadedmetadata();f.api.state.loadedRecording={id:'rec',match:{id:1},startedAt:'2026-12-01T10:00:00Z',endedAt:'2026-12-01T10:02:00Z',pauseWindows:[{startAt:'2026-12-01T10:00:15Z',endAt:'2026-12-01T10:00:25Z'}]};f.window.VC_VIDEO_TIMELINE_1923={mediaTime};
 const review=f.window.VC_VIDEO_REVIEW_API,draft=review.syncAnchorPreview({key:'a:1:1:1',videoTime:12}),verify=review.syncAnchorPreview({key:'a:1:1:2',videoTime:22});
 assert.equal(draft.offset,2);assert.equal(verify.offset,2);assert.equal(verify.offset-draft.offset,0);assert.equal(review.syncAnchorPreview({key:'a:1:1:3',videoTime:20}).ok,false);
 f.m.sets[0].rallies[0].actions[1].scoutMs=31000;assert.equal(f.window.v780SyncFromAnchor({...draft,draft,verification:verify}).ok,false);assert.equal(f.m.video.syncOffset,0);
 f.m.sets[0].rallies[0].actions[1].scoutMs=30000;assert.equal(f.window.v780SyncFromAnchor({...draft,draft,verification:verify}).ok,true);assert.equal(f.m.video.syncOffset,2);
});

test('fine adjustment previews both residuals, refuses stale or inconsistent drafts, and commits once',()=>{
 const f=fixture({sourceKey:key,syncOffset:0});f.m.sets=[{number:1,rallies:[{id:1,actions:[{id:1,scoutMs:10000},{id:2,scoutMs:30000},{id:3,scoutMs:10000}]}]}];
 f.api.loadBlob(file(),'match.mp4');f.player.onloadedmetadata();const review=f.window.VC_VIDEO_REVIEW_API,read=(key,videoTime)=>review.syncAnchorPreview({key,videoTime}),count=()=>f.events.filter(x=>x==='save').length;
 const draft=read('a:1:1:1',12),verification=read('a:1:1:2',32.5),args={...draft,draft,verification,adjustment:.25},before=count();
 const p=review.syncProposal(args);assert.equal(p.ok,true);assert.equal(p.offset,2.25);assert.equal(p.primaryError,-.25);assert.equal(p.verificationError,.25);assert.equal(p.referenceDifference,.5);assert.equal(p.requiresAcknowledgement,false);assert.equal(f.m.video.syncOffset,0);assert.equal(count(),before);
 for(const adjustment of [NaN,Infinity,'0.25',null,61])assert.equal(review.syncProposal({...args,adjustment}).ok,false);
 assert.equal(review.syncProposal({...args,draft:undefined}).ok,false);assert.equal(review.syncProposal({...args,verification:read('a:1:1:3',13)}).ok,false);
 assert.equal(review.syncProposal({...args,adjustment:4}).requiresAcknowledgement,true);assert.equal(f.window.v780SyncFromAnchor({...args,adjustment:4}).ok,false);assert.equal(count(),before);
 f.api.state.sourceEpoch++;assert.equal(f.window.v780SyncFromAnchor(args).ok,false);assert.equal(count(),before);
 const fresh=read('a:1:1:1',12),second=read('a:1:1:2',32.5);assert.equal(f.window.v780SyncFromAnchor({...fresh,draft:fresh,verification:second,adjustment:.25}).ok,true);assert.equal(count(),before+1);assert.equal(f.m.video.syncOffset,2.25);assert.equal(f.m.video.sourceAlignments[key].offset,2.25);assert.equal(f.m.video.anchor.videoTime,12);assert.equal(f.window.v780SyncFromAnchor({...fresh,draft:fresh,verification:second,adjustment:.25}).ok,false);
});

test('legacy nudge shares guarded commit, does not corrupt offset or save on inactive source',()=>{
 const f=fixture({sourceKey:key,syncOffset:0});f.api.loadBlob(file(),'match.mp4');f.player.onloadedmetadata();const count=()=>f.events.filter(x=>x==='save').length,before=count();
 for(const delta of [NaN,Infinity,'0.25',null,0,61])assert.equal(f.window.v780Nudge(delta),false);
 f.elements['v117-review-source-delay']={classList:{contains:()=>true}};assert.equal(f.window.v780Nudge(.25),false);delete f.elements['v117-review-source-delay'];assert.equal(count(),before);
 assert.equal(f.window.v780Nudge(.25).ok,true);assert.equal(f.m.video.syncOffset,.25);assert.equal(f.m.video.sourceAlignments[key].offset,.25);assert.equal(count(),before+1);
 f.api.releaseVideo();assert.equal(f.window.v780Nudge(.25),false);assert.equal(f.m.video.syncOffset,.25);assert.equal(count(),before+1);
});
