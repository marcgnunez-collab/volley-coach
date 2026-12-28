// Un dispositivo del ensayo: la app publicada en un navegador real, con su propio
// disco y conectado a la nube de mentira.
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serve,launch}=require('./chromium.cjs');
const site=path.resolve(__dirname,'../../dist');
const CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js';
const READY=`document.readyState==='complete'&&typeof window.VC_SCOUT_VIDEO_BRIDGE?.createProMatch==='function'&&typeof window.v121AwardPoint==='function'&&typeof window.v11Navigate==='function'&&!!document.getElementById('v113-video-code')`;
const HELPERS=`window.B=VC_SCOUT_VIDEO_BRIDGE;window.el=id=>document.getElementById(id);
 window.closeAll=()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());for(const f of ['v119CloseNewMatch','v119CloseLineup','v120CloseChanges','v120CloseEvent','v121CloseNewSet','v1000CloseSetSummary'])try{window[f]?.()}catch{}};
 window.type=code=>{const i=el('v113-video-code');i.focus();i.value=code;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));};
 window.tick=ms=>new Promise(r=>setTimeout(r,ms));`;

async function openDevice(name,cloud){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'vc-ensayo-'+name+'-')),server=await serve(site);
 let browser=null;
 const device={
  name,
  ev:x=>browser.evaluate(x),until:(x,ms)=>browser.until(x,ms),command:(...x)=>browser.command(...x),
  /** Abre el navegador (o lo vuelve a abrir tras kill) con los datos que ya tenía. */
  async start(){browser=await launch({profile,stubs:{[CDN]:cloud.library(name)}});
   await browser.command('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
   await browser.command('Page.navigate',{url:server.url});await device.loaded();},
  async loaded(){await browser.until(READY);await browser.evaluate(HELPERS+'true');},
  async reload(){const old=await browser.evaluate('performance.timeOrigin');void browser.command('Page.reload').catch(()=>{});
   await browser.until(`performance.timeOrigin!==${old}&&${READY}`);await browser.evaluate(HELPERS+'true');},
  /** Cierre en seco, como quedarse sin batería: no se avisa a la página. */
  kill(){browser.close();browser=null;},
  /** Sin red de verdad: ni la app publicada ni la nube responden. */
  async network(on){if(!on){cloud.mode(name,'offline');server.offline(true);}
   if(browser)await browser.command('Network.emulateNetworkConditions',{offline:!on,latency:0,downloadThroughput:-1,uploadThroughput:-1});
   if(on){server.offline(false);cloud.mode(name,'ok');}},
  sync:()=>browser.evaluate('VC_V962_CLOUD_EFFICIENT.diagnostics()'),
  errors:()=>browser.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.exception?.description||e.params.exceptionDetails.text),
  close(){browser?.close();browser=null;server.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
 };
 return device;
}
module.exports={openDevice};
