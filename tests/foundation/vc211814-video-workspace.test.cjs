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
 await driver.evaluate(`(()=>{document.body.innerHTML=${JSON.stringify(html)};const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.append(s);window.d={videoLoaded:true,mediaType:'local',match:1,sourceEpoch:1,sourceKey:'file:a',sourceName:'match.webm',duration:100,currentTime:20};window.v780Diagnostics=()=>d;window.calls=[];window.VC_VIDEO_REVIEW_API={seek:n=>calls.push(['seek',n])};window.v780Jump=n=>calls.push(['jump',n]);window.v780SpeedChanged=()=>calls.push(['rate',Number(document.getElementById('v780-speed').value)]);window.vcReviewProSkip=n=>calls.push(['delay',n]);window.liveDelayGetReviewTimeline=()=>({available:true});${part}\nreturn true})()`);
 assert.equal(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id),frame=$('v780-video-frame'),transport=$('vc181-transport');return document.querySelectorAll('#v780-player-video').length===1&&document.querySelectorAll('#vc181-transport').length===1&&frame.previousElementSibling.className==='vc181-media-caption'&&frame.previousElementSibling.textContent==='match.webm'&&frame.nextElementSibling===transport&&transport.firstElementChild.className==='vc181-scrub'&&transport.lastElementChild.className==='vc181-control-row'})()`),true);
 assert.equal(await driver.evaluate(`(()=>{const $=id=>document.getElementById(id),seek=$('vc181-seek');seek.value='500';seek.dispatchEvent(new Event('input'));seek.dispatchEvent(new Event('change'));const speed=$('vc181-speed');speed.value='0.5';speed.dispatchEvent(new Event('change'));seek.value='700';seek.dispatchEvent(new Event('input'));d.sourceEpoch++;seek.dispatchEvent(new Event('change'));$('v117-review-source-local').classList.remove('active');$('v117-review-source-delay').classList.add('active');window.VC_VIDEO_STUDIO_1810.refresh();document.querySelector('[data-vc181-action="back"]').click();return seek.disabled&&JSON.stringify(calls)===JSON.stringify([['seek',50],['rate',.5],['delay',-2]])})()`),true);
 }finally{driver?.close()}
});
