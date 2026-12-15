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
 assert.equal(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id),frame=$('v780-video-frame'),transport=$('vc181-transport');return document.querySelectorAll('#v780-player-video').length===1&&document.querySelectorAll('#vc181-transport').length===1&&frame.previousElementSibling.className==='vc181-media-caption'&&frame.previousElementSibling.textContent==='match.webm'&&frame.nextElementSibling===transport&&transport.firstElementChild.className==='vc181-scrub'&&transport.lastElementChild.className==='vc181-control-row'})()`),true);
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
 assert.deepEqual(await driver.evaluate(row),['monitor','snapshot','clip','audio','back','play','next','slow','fast','info','fullscreen']);
 assert.equal(await driver.evaluate(`document.querySelectorAll('#vc181-transport').length===1&&!document.querySelector('#vc181-speed')&&document.querySelectorAll('#v780-player-video').length===1`),true);
 await driver.command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 assert.equal(await driver.evaluate(`(()=>{const row=document.querySelector('.vc181-control-row'),r=row.getBoundingClientRect();return [...row.querySelectorAll('button')].filter(b=>getComputedStyle(b).display!=='none').every(b=>{const x=b.getBoundingClientRect();return x.left>=r.left-1&&x.right<=r.right+1&&x.height>=30})})()`),true);
 }finally{driver?.close()}
});
