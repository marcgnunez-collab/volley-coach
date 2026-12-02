
(()=>{
'use strict';
const VERSION='15.0.0';
const PDF_SOURCES=[
  ['html2canvas','https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',()=>!!window.html2canvas],
  ['jspdf','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',()=>!!window.jspdf?.jsPDF]
];
const CLOUD_SOURCE=['supabase','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',()=>!!window.supabase?.createClient];
let cloudPromise=null;
let pdfPromise=null;
function loadScript(id,src,test){
  if(test())return Promise.resolve(true);
  const existing=document.querySelector(`script[data-v141-lib="${id}"]`);
  if(existing)return new Promise((resolve,reject)=>{if(test())resolve(true);else{existing.addEventListener('load',()=>resolve(test()),{once:true});existing.addEventListener('error',reject,{once:true})}});
  return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.async=true;s.dataset.v141Lib=id;s.onload=()=>test()?resolve(true):reject(new Error(id+' no quedó disponible'));s.onerror=()=>reject(new Error('No se pudo cargar '+id));document.head.appendChild(s)});
}
async function ensurePdf(){
  if(window.html2canvas&&window.jspdf?.jsPDF)return true;
  if(pdfPromise)return pdfPromise;
  pdfPromise=(async()=>{for(const [id,src,test] of PDF_SOURCES)await loadScript(id,src,test);return true})().catch(err=>{pdfPromise=null;throw err});
  return pdfPromise;
}
window.v141EnsurePdfLibraries=ensurePdf;
async function ensureCloud(){
  if(window.supabase?.createClient)return true;
  if(cloudPromise)return cloudPromise;
  const [id,src,test]=CLOUD_SOURCE;
  cloudPromise=loadScript(id,src,test).then(()=>{try{window.initCloud?.()}catch(err){console.warn('V15 cloud init',err)};try{window.VC_DEVICE_SYNC?.connect?.()}catch(_){};return true}).catch(err=>{cloudPromise=null;throw err});
  return cloudPromise;
}
window.v141EnsureCloudLibrary=ensureCloud;
function warmCloud(){const run=()=>ensureCloud().catch(err=>console.warn('V15 cloud library',err));if('requestIdleCallback'in window)requestIdleCallback(run,{timeout:1800});else setTimeout(run,500)}
window.addEventListener('online',warmCloud,{passive:true});
warmCloud();

const pdfFunctions=['exportarPDF','exportarPDFGuardado','exportarPDFPartido','exportarPDFPartidoActual','scoutExportPDF','scoutExportAnalysisPDF','scoutV650ExportPDF','scoutV660ExportPDF','scoutV752ExportOfficialPDF','scoutV752ExportAnalysisPDF','scoutV753ExportOfficialPDF','scoutV753ExportAnalysisPDF','scoutV754ExportOfficialPDF','scoutV754ExportAnalysisPDF','scoutV755ExportOfficialPDF','scoutV755ExportAnalysisPDF','scoutV756ExportOfficialPDF','scoutV756ExportAnalysisPDF','scoutV757ExportOfficialPDF','scoutV757ExportAnalysisPDF','scoutV114ExportOfficialPDF','scoutV114ExportAnalysisPDF','scoutV115ExportOfficialPDF'];
function wrapPdfFunctions(){
  pdfFunctions.forEach(name=>{const base=window[name];if(typeof base!=='function'||base.__v141Pdf)return;const wrapped=async function(...args){try{await ensurePdf()}catch(err){console.error(err);alert('No se ha podido cargar el motor PDF. Comprueba la conexión e inténtalo de nuevo.');return false}return base.apply(this,args)};wrapped.__v141Pdf=true;wrapped.__v141Base=base;window[name]=wrapped;try{if(globalThis[name]===base)globalThis[name]=wrapped}catch(_){} });
}
wrapPdfFunctions();
setTimeout(wrapPdfFunctions,0);

/* Catch PDF buttons generated dynamically after boot. */
document.addEventListener('click',async ev=>{
  const btn=ev.target?.closest?.('button,[role="button"]');if(!btn||btn.dataset.v141PdfReplay==='1')return;
  const code=String(btn.getAttribute('onclick')||'');if(!/PDF|exportarPDF/i.test(code)||window.html2canvas&&window.jspdf?.jsPDF)return;
  ev.preventDefault();ev.stopImmediatePropagation();
  try{await ensurePdf();wrapPdfFunctions();btn.dataset.v141PdfReplay='1';btn.click()}catch(err){console.error(err);alert('No se ha podido cargar el motor PDF.')}finally{delete btn.dataset.v141PdfReplay}
},true);

/* Avoid hidden-page media/status work. */
function pauseHiddenMedia(){
  if(document.visibilityState==='hidden'){
    try{document.querySelectorAll('video').forEach(v=>{if(!v.dataset.v141WasPlaying&&!v.paused){v.dataset.v141WasPlaying='1';if(!v.hasAttribute('autoplay'))v.pause()}})}catch(_){}
  }else{
    try{document.querySelectorAll('video[data-v141-was-playing="1"]').forEach(v=>{delete v.dataset.v141WasPlaying;v.play?.().catch(()=>{})})}catch(_){}
  }
}
document.addEventListener('visibilitychange',pauseHiddenMedia);

/* One resize pass instead of letting each mobile component react repeatedly. */
let resizeRAF=0;
window.addEventListener('resize',()=>{cancelAnimationFrame(resizeRAF);resizeRAF=requestAnimationFrame(()=>{document.documentElement.dataset.v141Viewport=innerWidth<621?'mobile':innerWidth<951?'tablet':'desktop';try{window.vcApplyViewOrientation?.()}catch(_){} })},{passive:true});

const perf={version:VERSION,bootAt:performance.now(),longTasks:0,longTaskMs:0};
try{if('PerformanceObserver'in window){const po=new PerformanceObserver(list=>{for(const e of list.getEntries()){perf.longTasks++;perf.longTaskMs+=e.duration}});po.observe({type:'longtask',buffered:true})}}catch(_){}
function diagnostics(){const nav=performance.getEntriesByType('navigation')[0];return {version:VERSION,htmlBytesApprox:document.documentElement.outerHTML.length,domNodes:document.getElementsByTagName('*').length,viewport:document.documentElement.dataset.v141Viewport||'',pdfLoaded:!!(window.html2canvas&&window.jspdf?.jsPDF),cloudLibraryLoaded:!!window.supabase?.createClient,splitCoreScripts:[...document.scripts].filter(s=>/core-(training|scouting)-v141/.test(s.src)).map(s=>s.src.split('/').pop()),longTasks:perf.longTasks,longTaskMs:Math.round(perf.longTaskMs),domContentLoadedMs:nav?Math.round(nav.domContentLoadedEventEnd):null,loadMs:nav?Math.round(nav.loadEventEnd):null};}
window.VC_PERFORMANCE={version:VERSION,ensurePdf,diagnostics};

document.documentElement.dataset.v141Viewport=innerWidth<621?'mobile':innerWidth<951?'tablet':'desktop';
try{if(window.MatchState)window.MatchState.schema='vc.match-state/14.1'}catch(_){}
})();
