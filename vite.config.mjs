/* V20.5.4 · Vite Foundation.
 * Build the first modern modules while retaining the legacy static runtime.
 * No legacy script is rewritten and no data/cloud module is replaced.
 */
import {defineConfig} from 'vite';
import {readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {REPORT_FILE,stripReportLayout} from './scripts/generate-report-video-adapters.mjs';
import {STATIC_EXT,COMPILED_ESM,excludedFromPublication,CANONICAL_ASSET_SOURCES} from './scripts/publication-policy.mjs';
import {readPublishedCanonicalAsset} from './scripts/compact-stylesheet.mjs';
import {auditPublishedAssets} from './scripts/audit-publication.mjs';
import {CLASSIC_BUILD_SOURCES,renderClassicAsset,preserveBuildOnlyScripts,restoreBuildOnlyScripts} from './scripts/build-classic-assets.mjs';
import {assembleIndexHtml} from './scripts/html-source.mjs';
import {deferDialogs,externalizeDialogMarkup} from './scripts/defer-dialogs.mjs';
import {useCanonicalDomainEntry} from './scripts/canonical-domain-entry.mjs';

const ROOT=fileURLToPath(new URL('.',import.meta.url));
// The application already publishes these stable paths at its root. Vite's
// default HTML rewriting would emit a second hashed copy of each binary;
// hashing the manifest also breaks its relative start_url/scope/icon paths.
const ROOT_PWA_ASSETS=new Set([
 'manifest.webmanifest','favicon-48.png','apple-touch-icon.png',
 'icon-192.png','icon-512.png','vc-logo-mark.png'
]);

// Keep stable lazy URLs in development as well as in the published build.
function serveCanonicalLazyAssets(){
 return {name:'volley-coach-canonical-lazy-dev',apply:'serve',configureServer(server){
  server.middlewares.use(async(req,res,next)=>{
   const name=(req.url??'').split('?')[0].replace(/^\//,'');
   if(!Object.hasOwn(CANONICAL_ASSET_SOURCES,name)&&!Object.hasOwn(CLASSIC_BUILD_SOURCES,name))return next();
   try{const source=Object.hasOwn(CLASSIC_BUILD_SOURCES,name)?renderClassicAsset(ROOT,name):await readFile(path.join(ROOT,CANONICAL_ASSET_SOURCES[name]));
    res.setHeader('Content-Type',name.endsWith('.json')?'application/json':name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript');
    res.end(source);
   }catch(error){next(error);}
  });
 }};
}

function preserveLegacyRuntime(){
 return {
  name:'volley-coach-preserve-legacy-runtime',
  apply:'build',
  async generateBundle(_options,bundle){
   // Keep the historical bodies in the source repository for rollback, but do
   // not publish 101 explicitly retired files in the Vite production archive.
   // The prebuild asset audit rejects a retired file that is still loaded or
   // precached. This filter changes no source file or native sync writer.
   const manifest=JSON.parse(await readFile(path.join(ROOT,'scripts/retained-legacy-assets.json'),'utf8'));
   if(manifest.schema!=='vc-pending-retirement/1'||
    manifest.policy!=='KEEP_UNTIL_MIGRATION_FINISHED'||!Array.isArray(manifest.groups))
    throw Error('Cannot build without the verified legacy retirement manifest');
   if(!Object.values(bundle).some(asset=>/^assets\/index-[\w-]+\.js$/.test(asset.fileName)))
    throw Error('Cannot prune original ESM unless Vite has emitted its replacement');
   const retired=new Set(manifest.groups.flatMap(group=>group.files));
   const entries=await readdir(ROOT,{withFileTypes:true});
   for(const entry of entries){
    if(!entry.isFile()||entry.name==='index.html'||entry.name==='service-worker.js'||!STATIC_EXT.test(entry.name))continue;
    if(excludedFromPublication(entry.name,retired))continue;
    // Vite emits hashed modern bundles. Original filenames remain available
    // for active legacy scripts, video tools and the existing service worker.
    if(Object.values(bundle).some(asset=>asset.fileName===entry.name))continue;
    const source=entry.name===REPORT_FILE
     ?stripReportLayout(await readFile(path.join(ROOT,entry.name),'utf8'),
       await readFile(path.join(ROOT,'src/features/reports/match-report-layout.mjs'),'utf8'))
     :await readFile(path.join(ROOT,entry.name));
    this.emitFile({type:'asset',fileName:entry.name,source});
   }
   // Canonical static assets retain their public URLs, including stylesheet cascade order.
   for(const fileName of Object.keys(CANONICAL_ASSET_SOURCES))
    this.emitFile({type:'asset',fileName,source:readPublishedCanonicalAsset(ROOT,fileName)});
   for(const fileName of Object.keys(CLASSIC_BUILD_SOURCES))
    this.emitFile({type:'asset',fileName,source:renderClassicAsset(ROOT,fileName)});
   // A fresh offline installation must have the fingerprinted Vite bundles,
   // even if the first page load happened before the SW took control.
   const deferred=externalizeDialogMarkup(deferDialogs(assembleIndexHtml(ROOT,await readFile(path.join(ROOT,'index.html'),'utf8'))));
   for(const [fileName,source] of deferred.assets)this.emitFile({type:'asset',fileName,source});
   const generated=Object.values(bundle).filter(asset=>asset.fileName.startsWith('assets/')&&
    /\.(?:js|css)$/.test(asset.fileName)).map(asset=>'./'+asset.fileName);
   for(const name of deferred.assets.keys())generated.push('./'+name);
   // V21.56: también todo lo que pide la propia página. Tras actualizar sin volver
   // a cargar con red, faltaban archivos y la app no abría sin Internet.
   const page=deferred.html.replace(/<!--[\s\S]*?-->/g,'');
   for(const [,name] of page.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="\.\/([^"?#]+)/g))
    if(!excludedFromPublication(name,retired)&&!/\.[cm]?ts$/.test(name))generated.push('./'+name);
   const original=await readFile(path.join(ROOT,'service-worker.js'),'utf8');
   const precache=[...new Set(generated)].filter(name=>!original.includes(`'${name}'`)).sort();
   const marker='/* VC2054_VITE_PRECACHE_INSERTION */';
   if(!original.includes(marker))throw new Error('Missing Vite precache marker in service-worker.js');
   // Only the Vite SW drops the four duplicate precache paths; the source SW
   // still serves the standalone ESM files for the non-Vite deployment.
   let builtSW=original;
   for(const file of COMPILED_ESM){
    const path=`'./${file}',`;
    if(!builtSW.includes(path))throw Error(`Missing original ESM precache path ${file}`);
    builtSW=builtSW.replace(path,'');
   }
   const replacement=precache.length?`SHELL.push(${precache.map(file=>JSON.stringify(file)).join(',')});`:marker;
   this.emitFile({type:'asset',fileName:'service-worker.js',source:builtSW.replace(marker,replacement)});
  },
  // Rolldown may not expose an asset emitted in generateBundle through the
  // current bundle snapshot. Verify the actual written output instead.
  async writeBundle(options){
   const result=auditPublishedAssets(ROOT,path.resolve(ROOT,options.dir??'dist'));
   if(result.errors.length)throw Error('Publication contract failed:\n'+result.errors.join('\n'));
   console.log(`VC publication verified: ${result.rootFiles} root files, ${result.generatedFiles} compiled files, ${result.precached} cached paths`);
  }
 };
}

function buildIdentity(){
 let production=false;
 return {
  name:'volley-coach-build-identity',
  configResolved(config){production=config.command==='build';},
  // Pre-transform is required: normal HTML transforms run too late for Vite
  // to compile and fingerprint the injected TypeScript entrypoint.
  transformIndexHtml:{order:'pre',handler(html,ctx){
   // Recovery is a separate standalone HTML document, not a view fragment.
   if(ctx?.filename&&path.resolve(ctx.filename)!==path.join(ROOT,'index.html'))return html;
   // Classic-script preload hints must still target their original filenames.
   // Legacy stylesheet order also matters (the HTML has many inline rules).
   // Hide both temporarily from Vite then restore without changing positions.
   const deferred=deferDialogs(preserveBuildOnlyScripts(assembleIndexHtml(ROOT,html)));
   const preserved=(production?externalizeDialogMarkup(deferred).html:deferred).replace(/<link rel="preload" as="script" href="([^"]+)">/g,
    (_,href)=>`<!--vc2054-legacy-preload:${href}-->`)
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/gi,tag=>{
     if(!/href="\.\/[^\"]+\.css(?:\?[^\"]*)?"/.test(tag))return tag;
     return `<!--vc2054-legacy-style:${Buffer.from(tag).toString('base64')}-->`;
    })
    .replace(/<(?:link|img)\b[^>]*>/gi,tag=>{
     const ref=tag.match(/\b(?:href|src)="\.\/([^"?]+)(?:\?[^"]*)?"/i);
     if(!ref||!ROOT_PWA_ASSETS.has(ref[1]))return tag;
     // Restore the unchanged tag after Vite has finished asset resolution.
     return `<!--vc20724-root-pwa:${Buffer.from(tag).toString('base64')}-->`;
    });
   return useCanonicalDomainEntry(preserved).replace('</head>','<script type="module" src="./src/vc2054-entry.ts"></script>\n</head>');
  }}
 };
}

function removeMigratedClassicForVite(){
 return {
  name:'volley-coach-modular-stability-vite-only',
  apply:'build',
  transformIndexHtml:{order:'pre',handler(html){
   // The source HTML keeps its classic diagnostic for non-Vite/rollback.
   // Production loads the equivalent typed runtime directly from src/vc2055-entry.ts.
   const exact=/<script id="vc1661-runtime-stability" src="\.\/142-vc1661-runtime-stability\.js\?v=16\.6\.1" data-vc-module="true" defer><\/script>/;
   if(!exact.test(html))throw Error('Missing V16.6.1 standalone diagnostic script');
   return html.replace(exact,'<!--VC20741_STABILITY_MIGRATED_TO_ESM-->');
  }}
 };
}

function restoreLegacyPreloads(){
 return {
  name:'volley-coach-restore-script-preloads',
  transformIndexHtml:{order:'post',handler(html){
   return restoreBuildOnlyScripts(html).replace(/<!--vc2054-legacy-preload:([^>]+)-->/g,
    (_,href)=>`<link rel="preload" as="script" href="${href}">`)
    .replace(/<!--vc2054-legacy-style:([A-Za-z0-9+/=]+)-->/g,
     (_,encoded)=>Buffer.from(encoded,'base64').toString('utf8'))
    .replace(/<!--vc20724-root-pwa:([A-Za-z0-9+/=]+)-->/g,
     (_,encoded)=>Buffer.from(encoded,'base64').toString('utf8'));
  }}
 };
}

export default defineConfig({
 root:ROOT,
 base:'./', // Also works under /volley-coach/ on GitHub Pages.
 publicDir:false,
 plugins:[serveCanonicalLazyAssets(),buildIdentity(),removeMigratedClassicForVite(),restoreLegacyPreloads(),preserveLegacyRuntime()],
 build:{outDir:'dist',emptyOutDir:true,assetsDir:'assets',sourcemap:false,reportCompressedSize:true},
});
