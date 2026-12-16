'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const rootDir=path.resolve(__dirname,'../..');
const {launch}=require('../e2e/chromium.cjs'),{spawnSync}=require('node:child_process');
const browser=[process.env.VC_CHROMIUM,'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium-browser'].find(x=>x&&fs.existsSync(x)&&spawnSync(x,['--version'],{timeout:5000}).status===0);
test('transport dispatch follows active source rather than a previously loaded file',async()=>{
 const {createVideoTransportController}=await import('../../src/features/video/runtime/transport-controller.mjs');
 let selected='local',d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a'},buffer=true;const calls=[];
 const root={v780Diagnostics:opts=>{assert.equal(opts.includeRows,false);return d},liveDelayGetReviewTimeline:()=>({available:buffer})};
 for(const name of ['v780Jump','v780TogglePlay','vcReviewProSkip','vcReviewProToggle'])root[name]=(...args)=>calls.push([name,...args]);
 const api=createVideoTransportController({root,studio:{},state:{},$:id=>({classList:{contains:()=>id==='v117-review-source-'+selected}}),feedback:()=>{}});
 assert.equal(api.playback().recorded,true);api.perform('back');api.perform('next');api.perform('play');
 selected='delay';assert.equal(api.playback().recorded,false);assert.equal(api.playback().delay,true);api.perform('back');api.perform('play');
 buffer=false;assert.equal(api.perform('next'),false);selected='live';assert.equal(api.perform('play'),false);
 selected='youtube';assert.equal(api.perform('play'),false);d={...d,mediaType:'youtube'};api.perform('play');
 assert.deepEqual(calls,[['v780Jump',-2],['v780Jump',2],['v780TogglePlay'],['vcReviewProSkip',-2],['vcReviewProToggle'],['v780TogglePlay']]);
});
test('Chromium: compact single transport, guarded seeking and source switch', {skip:!browser,timeout:60000},async()=>{
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');
 const bundle=renderClassicAsset(rootDir,'162-vc1830-video-workspaces.js').toString();
 const part=bundle.split('/* VC20715_SOURCE_BEGIN:160-vc1810-video-studio-layout.js */\n')[1].split('\n/* VC20715_SOURCE_END:160-vc1810-video-studio-layout.js */')[0];
 const html=fs.readFileSync(path.join(rootDir,'src/features/video/views/hub.html'),'utf8'),css=fs.readFileSync(path.join(rootDir,'src/styles/video/vc2075-video-styles-extracted.css'),'utf8');
 let driver;try{driver=await launch();await driver.until("document.readyState==='complete'&&!!document.body");
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);window.d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',sourceName:'match.webm',duration:100,currentTime:20};window.v780Diagnostics=()=>d;window.calls=[];window.VC_VIDEO_REVIEW_API={seek:n=>calls.push(['seek',n])};window.v780Jump=n=>calls.push(['jump',n]);window.rate=1;window.VC_VIDEO_REVIEW_API.transportState=()=>({rate:window.rate,muted:false,paused:true});window.v780SpeedChanged=()=>{window.rate=Number(document.getElementById('v780-speed').value);calls.push(['rate',window.rate])};window.vcReviewProSkip=n=>calls.push(['delay',n]);window.liveDelayGetReviewTimeline=()=>({available:true});${part}\nreturn true})()`);
 assert.equal(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id),frame=$('v780-video-frame'),transport=$('vc181-transport');return document.querySelectorAll('#v780-player-video').length===1&&document.querySelectorAll('#vc181-transport').length===1&&frame.previousElementSibling.className==='vc181-media-caption'&&frame.previousElementSibling.textContent==='match.webm'&&frame.nextElementSibling===transport&&transport.firstElementChild.className==='vc181-scrub'&&transport.children.length===3&&transport.children[1].className==='vc181-control-row'&&transport.lastElementChild.id==='vc181-draw-tools'&&transport.lastElementChild.hidden})()`),true);
 assert.equal(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id),seek=$('vc181-seek');seek.value='500';seek.dispatchEvent(new Event('input'));seek.dispatchEvent(new Event('change'));const slow=document.querySelector('[data-vc181-action="slow"]');slow.click();slow.click();seek.value='700';seek.dispatchEvent(new Event('input'));d.sourceEpoch++;seek.dispatchEvent(new Event('change'));$('v117-review-source-local').classList.remove('active');$('v117-review-source-delay').classList.add('active');window.VC_VIDEO_STUDIO_1810.refresh();document.querySelector('[data-vc181-action="back"]').click();return seek.disabled&&JSON.stringify(calls)===JSON.stringify([['seek',50],['rate',.75],['rate',.5],['delay',-2]])})()`),true);
 }finally{driver?.close()}
});

test('professional transport routes rates to the active provider and cancels stale PNG captures',async()=>{
 const {createVideoTransportController}=await import('../../src/features/video/runtime/transport-controller.mjs');
 let selected='local',rate=1,delayRate=1,muted=false,encode=null,downloaded=0,epoch=1;const calls=[],status={textContent:''},video={readyState:2,videoWidth:16,videoHeight:16},original={options:[{value:'.5'},{value:'.75'},{value:'1'},{value:'1.25'},{value:'1.5'},{value:'2'}],value:'1'};
 const canvas={width:16,height:16,getContext:()=>({drawImage:v=>assert.equal(v,video)}),toBlob:fn=>{encode=fn}};
 const root={v780Diagnostics:()=>({mediaType:'local',videoLoaded:true,match:1,sourceEpoch:epoch,sourceKey:'file:a',sourceName:'match.webm',duration:100,currentTime:20}),liveDelayGetReviewTimeline:()=>({available:true,speed:delayRate,playing:false}),VC_VIDEO_REVIEW_API:{transportState:()=>({rate,muted,paused:true,width:16,height:16}),toggleAudio:()=>{muted=!muted;return true}},v780SpeedChanged:()=>{rate=Number(original.value);calls.push(['local',rate])},vcReviewProSpeed:n=>{delayRate=n;calls.push(['delay',n]);return true},document:{createElement:name=>{assert.equal(name,'canvas');return canvas}},URL:{createObjectURL:()=>{downloaded++;return 'blob:test'}}};
 const $=id=>id==='v780-player-video'?video:id==='v780-speed'?original:id==='vc181-fullscreen-status'?status:{classList:{contains:()=>id==='v117-review-source-'+selected}};
 const api=createVideoTransportController({root,studio:{},state:{},$,feedback:()=>{},refresh:()=>{}});
 assert.equal(api.perform('audio'),true);assert.equal(muted,true);api.perform('slow');api.perform('slow');api.perform('slow');api.perform('fast');api.perform('fast');api.perform('fast');assert.deepEqual(calls,[['local',.75],['local',.5],['local',1],['local',1.25],['local',1.5],['local',2]]);
 assert.equal(api.perform('info'),true);assert.match(status.textContent,/match.webm · 16 × 16/);
 const pending=api.perform('snapshot');assert.equal(await api.perform('snapshot'),false);epoch++;encode({type:'image/png'});assert.equal(await pending,false);assert.equal(downloaded,0);assert.equal(canvas.width,0);
 selected='delay';assert.equal(api.perform('audio'),false);assert.equal(await api.perform('snapshot'),false);assert.equal(api.controls().rate,1);api.perform('fast');api.perform('fast');api.perform('fast');api.perform('fast');assert.deepEqual(calls.slice(-4),[['delay',1.25],['delay',1.5],['delay',2],['delay',1]]);assert.equal(rate,2);
 selected='live';assert.equal(api.perform('fast'),false);assert.equal(api.perform('info'),false);
});

test('YouTube speed cycling only requests speeds reported by the provider',async()=>{
 const {createVideoTransportController}=await import('../../src/features/video/runtime/transport-controller.mjs');let rate=1,rates=[.5,1,1.5,2],calls=[];
 const original={options:[{value:'.5'},{value:'.75'},{value:'1'},{value:'1.25'},{value:'1.5'},{value:'2'}],value:'1'},root={v780Diagnostics:()=>({videoLoaded:true,mediaType:'youtube',match:1}),VC_VIDEO_REVIEW_API:{transportState:()=>({rate}),playbackRates:()=>rates},v780SpeedChanged:()=>{rate=Number(original.value);calls.push(rate)}};
 const api=createVideoTransportController({root,studio:{},state:{},$:id=>id==='v780-speed'?original:id==='vc181-fullscreen-status'?null:{classList:{contains:()=>id==='v117-review-source-youtube'}},feedback:()=>{},refresh:()=>{}});
 api.perform('slow');api.perform('slow');api.perform('fast');api.perform('fast');api.perform('fast');assert.deepEqual(calls,[.5,1,1.5,2,1]);rates=[1];assert.equal(api.perform('slow'),false);assert.equal(api.perform('fast'),false);assert.equal(calls.length,5);
});
test('Chromium: one compact toolbar follows the DV4 control order for implemented operations',{skip:!browser,timeout:60000},async()=>{
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');const bundle=renderClassicAsset(rootDir,'162-vc1830-video-workspaces.js').toString();
 const part=bundle.split('/* VC20715_SOURCE_BEGIN:160-vc1810-video-studio-layout.js */\n')[1].split('\n/* VC20715_SOURCE_END:160-vc1810-video-studio-layout.js */')[0];
 const present=fs.readFileSync(path.join(rootDir,'src/features/video/runtime/presentation-controller.mjs'),'utf8').replace(/^export function /gm,'function '),html=fs.readFileSync(path.join(rootDir,'src/features/video/views/hub.html'),'utf8'),css=fs.readFileSync(path.join(rootDir,'src/styles/video/vc2075-video-styles-extracted.css'),'utf8');let driver;
 try{driver=await launch();await driver.until('!!document.body');await driver.command('Emulation.setDeviceMetricsOverride',{width:1400,height:900,deviceScaleFactor:1,mobile:false});
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);window.v780Diagnostics=()=>({videoLoaded:true,mediaType:'local',match:1,duration:100,currentTime:20});${part}\n${present}\nconst studio=document.querySelector('#scout-video-hub');studio.classList.add('active','vc183-ready');studio.dataset.vc183Screen='revision';mountTechnicalVideoLayout({root:window,studio,panel:document.querySelector('.v780-video-panel')});return true})()`);
 const row=`[...document.querySelectorAll('.vc181-control-row>button')].map(b=>b.hasAttribute('data-vc2147-pip')?'monitor':b.dataset.vc181Action)`;
 assert.deepEqual(await driver.evaluate(row),['monitor','snapshot','draw','clip','audio','back','play','next','slow','fast','info','fullscreen']);
 assert.equal(await driver.evaluate(`document.querySelectorAll('#vc181-transport').length===1&&!document.querySelector('#vc181-speed')&&document.querySelectorAll('#v780-player-video').length===1`),true);
 await driver.command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 assert.equal(await driver.evaluate(`(()=>{const row=document.querySelector('.vc181-control-row'),r=row.getBoundingClientRect();return [...row.querySelectorAll('button')].filter(b=>getComputedStyle(b).display!=='none').every(b=>{const x=b.getBoundingClientRect();return x.left>=r.left-1&&x.right<=r.right+1&&x.height>=30})})()`),true);
 }finally{driver?.close()}
});

test('Chromium: DV4 hold-to-zoom on the existing timeline, precise seek and cancellation',{skip:!browser,timeout:60000},async()=>{
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');
 const part=renderClassicAsset(rootDir,'162-vc1830-video-workspaces.js').toString().split('/* VC20715_SOURCE_BEGIN:160-vc1810-video-studio-layout.js */\n')[1].split('\n/* VC20715_SOURCE_END:160-vc1810-video-studio-layout.js */')[0];
 const html=fs.readFileSync(path.join(rootDir,'src/features/video/views/hub.html'),'utf8'),css=fs.readFileSync(path.join(rootDir,'src/styles/video/vc2075-video-styles-extracted.css'),'utf8');let driver;
 const modules=['timeline-markers','review-controller'].map(n=>fs.readFileSync(path.join(rootDir,'src/features/video/runtime',n+'.mjs'),'utf8').replace(/^export function /gm,'function ')).join('\n');
 try{driver=await launch();await driver.command('Page.bringToFront');await driver.until('!!document.body&&!document.hidden');await driver.command('Emulation.setDeviceMetricsOverride',{width:1400,height:1000,deviceScaleFactor:1,mobile:false});
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);window.d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',sourceName:'match.webm',duration:3600,currentTime:1800};window.v780Diagnostics=()=>d;window.calls=[];window.VC_VIDEO_REVIEW_API={seek:n=>{calls.push(n);d.currentTime=n;return true}};${part}\nconst hub=document.getElementById('scout-video-hub');hub.classList.add('active');window.seek=document.getElementById('vc181-seek');seek.scrollIntoView({block:'center'});${modules}\nconst wrap=document.createElement('section');wrap.innerHTML='<div id="vc183-marker-rail"></div><div id="vc183-marker-list"></div><span id="vc183-mark-scale"></span>';hub.append(wrap);const $=id=>document.getElementById(id);window.markerReads=0;VC_VIDEO_REVIEW_API.timeline=()=>{markerReads++;return [10,1770,1800,1830,3000].map((center,i)=>({key:String(i),range:{center}}))};VC_VIDEO_REVIEW_API.rangeForRow=r=>r.range;const review=createVideoReviewController({root:window,doc:document,state:{markers:[]},$,feedback:()=>{},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});review.drawTimeline();hub.addEventListener('vc-video-timeline-window',review.syncTimeline);return true})()`);
 // Keep real CDP pointer input; collect cancellation events instead of retrying a failed gesture.
 await driver.evaluate(`(()=>{window.gestureEvents=[];const record=e=>{gestureEvents.push({type:e.type,pointer:e.pointerId??null,buttons:e.buttons??null,hidden:document.hidden,active:document.activeElement===seek});if(gestureEvents.length>40)gestureEvents.shift();};for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','blur','focus'])seek.addEventListener(type,record);document.addEventListener('visibilitychange',record);return true})()`);
 // Re-read and validate the hit target for every gesture: the marker rail can reflow the page.
 const position=async()=>{const p=await driver.evaluate(`(()=>{seek.scrollIntoView({block:'center',behavior:'instant'});const r=seek.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,w:r.width,hit:document.elementFromPoint(x,y)===seek,hidden:document.hidden}})()`);assert.ok(p.hit&&!p.hidden,JSON.stringify(p));return p;};
 let pos=await position();assert.ok(pos.w>100,JSON.stringify(pos));
 const mouse=(type,x=pos.x)=>driver.command('Input.dispatchMouseEvent',{type,x,y:pos.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1});
 const quarter=()=>pos.x+(pos.w-12)/4;
 await mouse('mousePressed');await driver.until(`seek.dataset.precise==='true'`);
 assert.equal(await driver.evaluate(`document.getElementById('vc181-zoom-range').textContent`),'29:30 – 30:30');assert.deepEqual(await driver.evaluate('calls'),[]);
 assert.deepEqual(await driver.evaluate(`Array.from(document.querySelectorAll('#vc183-marker-rail button'),b=>[b.dataset.vc183Key,parseFloat(b.style.left)])`),[['1',0],['2',50],['3',100]]);assert.equal(await driver.evaluate('markerReads'),1);
 // CDP can quantize fractional CSS pixels and coalesce moves under load.
 // Observe an actual intermediate preview, allowing only the existing 0.2 s seek
 // accuracy (3 slider units in the 60 s zoom window), not an exact pixel value.
 const previewReady="seek.dataset.dragging==='1'&&seek.dataset.precise==='true'&&Math.abs(Number(seek.value)-750)<=3";
 await mouse('mouseMoved',quarter());
 try{await driver.until(previewReady,10000);}catch(error){
  const state=await driver.evaluate(`({value:seek.value,precise:seek.dataset.precise,dragging:seek.dataset.dragging,active:document.activeElement===seek,hidden:document.hidden,calls,events:gestureEvents})`);
  throw new Error('Precise drag preview: '+JSON.stringify(state),{cause:error});
 }
 const previewValue=await driver.evaluate('seek.value');assert.deepEqual(await driver.evaluate('calls'),[]);
 await driver.evaluate('VC_VIDEO_STUDIO_1810.refresh()');assert.equal(await driver.evaluate('seek.value'),previewValue);
 await mouse('mouseReleased',quarter());await driver.until("calls.length===1&&seek.dataset.dragging==='0'");assert.ok(Math.abs((await driver.evaluate('calls[0]'))-1815)<.2);assert.equal(await driver.evaluate('seek.dataset.precise'),'false');assert.equal(await driver.evaluate(`document.getElementById('vc183-mark-scale').textContent`),'Vídeo completo · 01:00:00');
 // A different source invalidates the entire gesture, not only its final seek.
 pos=await position();await mouse('mousePressed');await driver.until(`seek.dataset.precise==='true'`);await driver.evaluate('d.sourceEpoch++;VC_VIDEO_STUDIO_1810.refresh()');await mouse('mouseReleased');assert.equal(await driver.evaluate('calls.length'),1);assert.equal(await driver.evaluate('seek.dataset.precise'),'false');
 // Ordinary real pointer click (no dependence on inter-command delay). It must seek once.
 pos=await position();await mouse('mousePressed',quarter());await driver.until(`seek.dataset.dragging==='1'`);await mouse('mouseReleased',quarter());await driver.until("calls.length===2&&seek.dataset.dragging==='0'");assert.ok(Math.abs((await driver.evaluate('calls[1]'))-2700)<1);
 // Movement before hold threshold: dispatch both pointer events within one browser task,
 // so a slow CI runner cannot turn the intended immediate move into a long press.
 await driver.evaluate(`(()=>{const r=seek.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;window.moveEnd=x+(r.width-12)/4;window.gesture=(type,px)=>seek.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:42,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:px,clientY:y}));gesture('pointerdown',x);gesture('pointermove',moveEnd);return true})()`);
 await driver.evaluate(`new Promise(resolve=>setTimeout(resolve,550))`);assert.equal(await driver.evaluate('seek.dataset.precise'),'false');assert.equal(await driver.evaluate('seek.value'),'750');await driver.evaluate(`gesture('pointerup',moveEnd);true`);assert.equal(await driver.evaluate('calls.length'),3);assert.ok(Math.abs((await driver.evaluate('calls[2]'))-2700)<1);
 // A release can carry a new coordinate without any intermediate pointermove.
 assert.equal(await driver.evaluate(`(()=>{const r=seek.getBoundingClientRect(),x=r.left+r.width/2;gesture('pointerdown',x);gesture('pointerup',x-(r.width-12)/4);return calls.length===4&&Math.abs(calls[3]-900)<1})()`),true);
 // Explicit pointer cancellation must never turn a preview into a seek.
 assert.equal(await driver.evaluate(`(()=>{const r=seek.getBoundingClientRect(),x=r.left+r.width/2;gesture('pointerdown',x);gesture('pointermove',x+20);gesture('pointercancel',x+20);gesture('pointerup',x+20);return calls.length===4&&seek.dataset.dragging==='0'&&seek.dataset.precise==='false'})()`),true);
 // Accessible keyboard precision and boundaries, no seek on Escape/cancel.
 assert.equal(await driver.evaluate(`(()=>{d.currentTime=5;VC_VIDEO_STUDIO_1810.refresh();seek.dispatchEvent(new KeyboardEvent('keydown',{key:'z',bubbles:true}));return document.getElementById('vc181-zoom-range').textContent})()`),'00:00 – 01:00');
 assert.equal(await driver.evaluate(`(()=>{seek.value='500';seek.dispatchEvent(new Event('input'));seek.dispatchEvent(new Event('change'));return calls.at(-1)})()`),30);
 assert.equal(await driver.evaluate(`(()=>{seek.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));d.currentTime=3598;VC_VIDEO_STUDIO_1810.refresh();seek.dispatchEvent(new KeyboardEvent('keydown',{key:'z',bubbles:true}));return document.getElementById('vc181-zoom-range').textContent})()`),'59:00 – 01:00:00');
 assert.equal(await driver.evaluate(`(()=>{seek.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));d.duration=40;d.currentTime=20;VC_VIDEO_STUDIO_1810.refresh();seek.dispatchEvent(new KeyboardEvent('keydown',{key:'z',bubbles:true}));return seek.dataset.precise})()`),'false');
 }finally{driver?.close()}
});

test('Chromium: complete code catalogue follows across pages and scrolls inside its own viewport',{skip:!browser,timeout:60000},async()=>{
 const workspace=fs.readFileSync(path.join(rootDir,'legacy-src/workspaces/video/162-vc1830-video-workspaces.js.part'),'utf8'),markup=workspace.split('timeline.innerHTML=`')[1].split('`;')[0];
 const modules=['timeline-markers','review-controller'].map(n=>fs.readFileSync(path.join(rootDir,'src/features/video/runtime',n+'.mjs'),'utf8').replace(/^export function /gm,'function ')).join('\n');
 const css=fs.readFileSync(path.join(rootDir,'src/styles/video/vc2075-video-styles-extracted.css'),'utf8');let driver;
 try{driver=await launch();await driver.until('!!document.body');await driver.command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await driver.evaluate(`(()=>{document.body.innerHTML='<div style="height:900px"></div><main id="scout-video-hub" class="active vc183-ready" data-vc183-screen="revision"><section id="vc183-timeline"></section></main><div style="height:900px"></div>';document.getElementById('vc183-timeline').innerHTML=${JSON.stringify(markup)};const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);window.d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',duration:1000,selectedKey:'k749',playheadKey:'k150'};window.reads=0;window.v780Diagnostics=()=>d;window.VC_VIDEO_REVIEW_API={timeline:()=>{reads++;return Array.from({length:750},(_,i)=>({key:'k'+i,skill:'A',label:'Code '+i,range:{center:i}}))},rangeForRow:r=>r.range};${modules}\nconst $=id=>document.getElementById(id);window.review=createVideoReviewController({root:window,doc:document,state:{markers:[]},$,feedback:()=>{},normalizeMarkers,clipTime,renderTimelineIfChanged:createVideoTimelineRevision()});review.drawTimeline();window.scrollTo(0,900);return true})()`);
 const result=await driver.evaluate(`(()=>{const list=document.getElementById('vc183-marker-list'),y=scrollY;review.setFollow(true);const row=list.querySelector('[data-vc-video-now]');const r=row.getBoundingClientRect(),l=list.getBoundingClientRect();return [list.children.length,row.dataset.vc183Key,list.scrollTop>0,r.top>=l.top-1&&r.bottom<=l.bottom+1,scrollY===y,reads]})()`);assert.deepEqual(result,[60,'k150',true,true,true,1]);
 assert.equal(await driver.evaluate(`(()=>{const list=document.getElementById('vc183-marker-list');d.playheadKey='k601';review.syncTimeline();if(list.firstElementChild.dataset.vc183Key!=='k600')return false;review.locateSelection();return list.children.length===30&&list.lastElementChild.dataset.vc183Key==='k749'&&list.lastElementChild.getAttribute('aria-current')==='true'&&document.getElementById('vc183-code-follow').getAttribute('aria-pressed')==='false'&&reads===1})()`),true);
 }finally{driver?.close()}
});

test('Chromium: one manual interval shared by timeline and Clip Studio, scoped to active source',{skip:!browser,timeout:60000},async()=>{
 const {renderClassicAsset}=await import('../../scripts/build-classic-assets.mjs');
 const part=renderClassicAsset(rootDir,'162-vc1830-video-workspaces.js').toString().split('/* VC20715_SOURCE_BEGIN:160-vc1810-video-studio-layout.js */\n')[1].split('\n/* VC20715_SOURCE_END:160-vc1810-video-studio-layout.js */')[0];
 const html=fs.readFileSync(path.join(rootDir,'src/features/video/views/hub.html'),'utf8'),clips=fs.readFileSync(path.join(rootDir,'106-vc16033-scouting-clips.js'),'utf8'),css=fs.readFileSync(path.join(rootDir,'src/styles/video/vc2075-video-styles-extracted.css'),'utf8');let driver;
 try{driver=await launch();await driver.until('!!document.body');await driver.command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);window.d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',duration:100,currentTime:20};window.v780Diagnostics=()=>d;window.team=1;window.saves=0;window.previews=[];window.v780OpenAt=(t,k,o)=>{previews.push([t,k,o]);return true};window.m={id:1,video:{source:'a',clips:[]}};window.VC_SCOUT_VIDEO_BRIDGE={getMatches:()=>[m],getActiveId:()=>1,getTeamId:()=>team,save:()=>{saves++}};window.VC_VIDEO_REVIEW_API={timeline:()=>[],seek:n=>{d.currentTime=n;return true}};${clips}\n${part}\nreturn true})()`);
 assert.deepEqual(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id);$('vc181-interval-in').click();d.currentTime=20.1;VC_VIDEO_STUDIO_1810.refresh();return [VC_SCOUT_CLIPS_PRO.readMarks().in,$('vc181-interval-out').disabled,VC_SCOUT_CLIPS_PRO.markOut(),saves]})()`),[20,true,false,0]);
 assert.deepEqual(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id);d.currentTime=40;VC_VIDEO_STUDIO_1810.refresh();$('vc181-interval-out').click();return [VC_SCOUT_CLIPS_PRO.readMarks().out,$('vc-clip33-in').textContent,$('vc-clip33-out').textContent,$('vc181-interval-band').style.left,$('vc181-interval-band').style.width,saves]})()`),[40,'00:20.0','00:40.0','20%','20%',0]);
 assert.deepEqual(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id);$('vc181-interval-preview').click();return [previews,saves,VC_SCOUT_CLIPS_PRO.readMarks().valid,$('vc181-interval-save').disabled,$('vc181-interval-status').textContent]})()`),[[[20,'',{pre:0,post:20}]],0,true,false,'Previsualización iniciada.']);
 assert.deepEqual(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id);d.currentTime=30;VC_VIDEO_STUDIO_1810.refresh();$('vc181-seek').dispatchEvent(new KeyboardEvent('keydown',{key:'z',bubbles:true}));return [Math.round(parseFloat($('vc181-interval-band').style.left)*100),Math.round(parseFloat($('vc181-interval-band').style.width)*100)]})()`),[3333,3333]);
 assert.deepEqual(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id);d.sourceEpoch++;VC_VIDEO_STUDIO_1810.refresh();return [VC_SCOUT_CLIPS_PRO.readMarks().in,VC_SCOUT_CLIPS_PRO.readMarks().out,$('vc181-interval-band').hidden,VC_SCOUT_CLIPS_PRO.createManual(),VC_SCOUT_CLIPS_PRO.previewManual(),$('vc181-interval-preview').disabled,$('vc181-interval-save').disabled,saves,previews.length]})()`),[null,null,true,false,false,true,true,0,1]);
 assert.deepEqual(await driver.evaluate(`(()=>{d.currentTime=20;VC_SCOUT_CLIPS_PRO.markIn();d.currentTime=40;VC_SCOUT_CLIPS_PRO.markOut();team++;VC_VIDEO_STUDIO_1810.refresh();return [VC_SCOUT_CLIPS_PRO.readMarks().valid,VC_SCOUT_CLIPS_PRO.createManual(),saves]})()`),[false,false,0]);
 assert.deepEqual(await driver.evaluate(`(()=>{d.currentTime=20;VC_SCOUT_CLIPS_PRO.markIn();d.currentTime=40;VC_SCOUT_CLIPS_PRO.markOut();VC_VIDEO_STUDIO_1810.refresh();const $=id=>document.getElementById(id);$('vc181-interval-save').click();$('vc181-interval-save').click();return [saves,m.video.clips.length,m.video.clips[0].start,m.video.clips[0].end,VC_SCOUT_CLIPS_PRO.readMarks().in,$('vc181-interval-band').hidden,$('vc181-interval-save').disabled,$('vc181-interval-status').textContent]})()`),[1,1,20,40,null,true,true,'Referencia de clip guardada.']);
 }finally{driver?.close()}
});

test('timeline recovers one trusted capture loss while held and cancels repeated, released or stale gestures',async()=>{
 const {createVideoTimelineController}=await import('../../src/features/video/runtime/transport-controller.mjs');
 const handlers=new Map(),attrs=new Map(),calls=[];let capture=false,attempts=0,source='a',timer;
 const doc={hidden:false,activeElement:null,addEventListener(){}};
 const slider={ownerDocument:doc,dataset:{},value:'500',isConnected:true,disabled:false,focus(){doc.activeElement=this},getClientRects:()=>[{}],getBoundingClientRect:()=>({left:0,width:412}),addEventListener:(n,fn)=>handlers.set(n,fn),setPointerCapture(){capture=true;attempts++},hasPointerCapture:()=>capture,releasePointerCapture(){capture=false},getAttribute:n=>attrs.get(n),setAttribute:(n,v)=>attrs.set(n,v),removeAttribute:n=>attrs.delete(n),dispatchEvent(){}};
 const root={Event,setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{timer=null},VC_VIDEO_REVIEW_API:{seek:n=>calls.push(n)}};
 const playback=()=>({recorded:true,key:source,d:{duration:3600,currentTime:1800}});
 const api=createVideoTimelineController({root,slider,clock:{},durationLabel:{},zoomLabel:{},playback,formatSeconds:String,refresh:()=>api.sync(playback())});api.sync(playback());
 const fire=(n,opts={})=>handlers.get(n)({pointerId:1,isPrimary:true,isTrusted:true,button:0,buttons:1,clientX:206,clientY:20,preventDefault(){},...opts});
 const start=()=>{fire('pointerdown');const hold=timer;hold();assert.equal(slider.dataset.precise,'true')};
 start();capture=false;fire('lostpointercapture');assert.equal(attempts,2);assert.equal(slider.dataset.dragging,'1');fire('pointermove',{clientX:306});assert.deepEqual(calls,[]);fire('pointerup',{buttons:0,clientX:306});assert.deepEqual(calls,[1815]);
 start();capture=false;fire('lostpointercapture');capture=false;fire('lostpointercapture');fire('pointerup',{buttons:0});assert.equal(slider.dataset.dragging,'0');assert.equal(slider.dataset.precise,'false');assert.equal(calls.length,1);
 start();capture=false;fire('lostpointercapture',{buttons:0});fire('pointerup',{buttons:0});assert.equal(calls.length,1);
 start();source='b';capture=false;fire('lostpointercapture');fire('pointerup',{buttons:0});assert.equal(calls.length,1);assert.equal(slider.dataset.dragging,'0');
 start();capture=false;fire('lostpointercapture',{isTrusted:false});fire('pointerup',{buttons:0});assert.equal(calls.length,1);
});
