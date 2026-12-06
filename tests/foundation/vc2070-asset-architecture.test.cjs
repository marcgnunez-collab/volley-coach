'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const vm=require('node:vm');
const crypto=require('node:crypto');
const root=require('node:path').resolve(__dirname,'../..'),read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,name);
const audit=()=>import('../../scripts/audit-runtime-assets.mjs');

test('V20.7.0 verifies the full runtime asset graph before production builds',async()=>{
 const {auditRuntimeAssets}=await audit(),out=auditRuntimeAssets(root);
 assert.deepEqual(out.errors,[]);assert.deepEqual(out.unreferenced,[]);
 // Later architecture versions intentionally reduce the number of client references.
 // Retired sources may be physically removed after validation. Count only
 // the real active asset graph, not redundant rollback copies.
 assert.ok(out.assets-out.retainedPresent>=130,'active source asset graph survives cleanup');
 assert.ok(out.client>100);
 assert.ok(out.precache>=90,'later bundles lower precache entries without breaking offline assets');
});

test('asset audit rejects broken HTML, duplicated script ids and orphaned files',async()=>{
 const {auditRuntimeAssets}=await audit(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vc2070-asset-'));
 try{
  const put=(file,content)=>fs.writeFileSync(path.join(tmp,file),content);
  put('index.html','<script id="same" src="./present.js"></script><script id="same" src="./ghost.js"></script>');
  put('recuperacion.html','<!doctype html>');
  put('manifest.webmanifest',JSON.stringify({icons:[{src:'./present.png'}]}));
  put('service-worker.js',"const SHELL=['./present.js','./missing.css','./present.js'];self.addEventListener('install',()=>{});self.addEventListener('activate',()=>{});self.addEventListener('fetch',()=>{});");
  put('present.js','(()=>{})();');put('unused.js','(()=>{})();');put('present.png','image');
  const output=auditRuntimeAssets(tmp),errors=output.errors.join('\n');
  assert.match(errors,/duplicate script id same/);
  assert.match(errors,/missing file ghost\.js/);
  assert.match(errors,/missing file missing\.css/);
  assert.match(errors,/duplicated or invalid precache entry/);
  assert.match(errors,/Unreferenced deployable asset: unused\.js/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});

test('ten legacy assets are now deferred, never loaded by the active UI',()=>{
 const retired=new Set(JSON.parse(read('scripts/retained-legacy-assets.json')).groups.flatMap(group=>group.files));
 const html=read('index.html'),sw=read('service-worker.js');
 for(const file of ['216-vc20231-dv-layout-refinement.js','vc20231-dv-layout-refinement.css',
  '211-vc2012-multi-device-validation.js',
  'vc-app-192-v1741.png','vc-app-512-v1741.png','vc-app-maskable-v1741.png',
  'v19320-compatibility-final-audit.test.cjs','v2001-sync-engine-reliability.test.cjs',
  'v2011-durable-sync-journal.test.cjs','v2012-multi-device-validation.test.cjs'])
  {assert.ok(retired.has(file),file);assert.ok(!html.includes(`./${file}`),file);assert.ok(!sw.includes(`'./${file}'`),file);}
 assert.ok(fs.existsSync(path.join(root,'test-audit/fixtures/v2012-legacy-device-validator.js')));
 for(const file of ['v19320-compatibility-final-audit.test.cjs',
  'v2001-sync-engine-reliability.test.cjs','v2011-durable-sync-journal.test.cjs',
  'v2012-multi-device-validation.test.cjs'])
  assert.ok(fs.existsSync(path.join(root,'test-audit',file)),file);
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.ok(html.includes('./216-vc20241-data-volley-layout-refinement.js'));
 assert.ok(html.includes('./vc20241-data-volley-layout-refinement.css'));
 assert.ok(html.includes('href="./icon-192.png"'));
 for(const icon of manifest.icons)assert.ok(fs.existsSync(path.join(root,icon.src)));
 const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
 assert.equal(hash('icon-192.png'),'afba1cd633c536a9d4c94078f56d670365feae3848ec9dfcb8bebe170029d00d');
 assert.equal(hash('icon-512.png'),'6b246ef164e46dcfb445f0640b6c94f2f4eb072ad2087619930a2ffdb6e14fae');
 assert.equal(hash('icon-maskable-512.png'),'f0dfa741b523dbaba1619fd63c349cd96c6da3b4755f69f2f9c9cfdc5aa612dc');
});

test('GitHub deletion instructions name exactly ten retired files and never current assets',()=>{
 const guide=read('docs/history/ELIMINAR_DE_GITHUB_V20.7.0.txt');
 const section=guide.split('NO borrar los actuales:')[0].split('DESPUES de subir SOLO_CAMBIOS V20.7.0:')[1];
 assert.ok(section,'must contain an exact delete-only section');
 const paths=section.split('\n').map(line=>line.trim()).filter(Boolean);
 assert.equal(paths.length,10);
 for(const file of paths){
  assert.match(file,/^[a-zA-Z0-9_.-]+$/,'only root filenames may be deleted');
  assert.ok(JSON.parse(read('scripts/retained-legacy-assets.json')).groups.some(group=>group.files.includes(file)),file);
 }
 for(const current of ['index.html','service-worker.js','vc2055-domain-core.mjs',
  'icon-192.png','icon-512.png','icon-maskable-512.png',
  '216-vc20241-data-volley-layout-refinement.js'])assert.ok(!paths.includes(current));
});

function workerHarness(fetchImpl,cacheEntries={},workerFile='service-worker.js'){
 const events=new Map(),scope='https://example.invalid/volley/',stored=new Map(Object.entries(cacheEntries));
 const seen=[],expected={error:'offline'};
 const cache={
  async match(request,options={}){
   const target=new URL(request.url??request,scope);seen.push({url:target.href,ignoreSearch:!!options.ignoreSearch});
   const key=options.ignoreSearch?target.pathname:target.pathname+target.search;
   return stored.get(key)||null;
  },
  async put(request,response){stored.set(new URL(request.url??request,scope).pathname,response);}
 };
 const env={
  self:{location:{origin:'https://example.invalid'},registration:{scope},
   addEventListener:(type,handler)=>events.set(type,handler)},
  caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},
  fetch:fetchImpl,URL,
  Request:class{constructor(url){this.url=url;}},
  Response:{error:()=>expected}
 };
 vm.runInNewContext(read(workerFile),env,{timeout:1000});
 async function request(local,{method='GET',mode='cors'}={}){
  let response,intercepted=false;
  events.get('fetch')({request:{method,mode,url:local.startsWith('http')?local:scope+local},
   respondWith(value){intercepted=true;response=value},waitUntil(){}});
  return {intercepted,value:intercepted?await response:null};
 }
 return {request,seen,expected,events,cache};
}

test('offline cache resolves versioned classic scripts, styles and ES modules to the same path',async()=>{
 const script={type:'script'},style={type:'style'},module={type:'module'};
 const app=workerHarness(async()=>{throw Error('offline')},{
  '/volley/021-core-scouting-v150-monolithic.js':script,
  '/volley/vc2055-domain.css':style,
  '/volley/vc2055-domain-core.mjs':module
 });
 assert.equal((await app.request('021-core-scouting-v150-monolithic.js?v=20.7.0')).value,script);
 assert.equal((await app.request('vc2055-domain.css?v=20.7.0')).value,style);
 assert.equal((await app.request('vc2055-domain-core.mjs?v=20.7.0')).value,module);
 assert.equal(app.seen.length,3);assert.ok(app.seen.every(row=>row.ignoreSearch));
});

test('offline Vite worker resolves its unique fingerprinted entry without cloud interception',async()=>{
 const dist=path.join(root,'dist');
 const assets=fs.readdirSync(path.join(dist,'assets')),entries=assets.filter(name=>/^index-[\w-]+\.js$/.test(name));
 assert.equal(entries.length,1);
 const {deferDialogs,externalizeDialogMarkup}=require('../../scripts/defer-dialogs.mjs');
 const dialogFiles=[...externalizeDialogMarkup(deferDialogs(require('../../scripts/html-source.mjs').readIndexHtml(root))).assets.keys()].map(name=>path.basename(name));
 assert.deepEqual(assets.slice().sort(),[...entries,...dialogFiles].sort());
 const entry=entries[0];
 const compiled={kind:'vite-js',ok:true,type:'basic'},home={kind:'vite-index'};
 const app=workerHarness(async()=>{throw Error('offline')},{
  ['/volley/assets/'+entry]:compiled,
  ...Object.fromEntries(dialogFiles.map(name=>['/volley/assets/'+name,compiled])),
  '/volley/index.html':home
 },'dist/service-worker.js');
 assert.equal((await app.request('assets/'+entry)).value,compiled);
 for(const name of dialogFiles)assert.equal((await app.request('assets/'+name)).value,compiled);
 assert.equal((await app.request('index.html',{mode:'navigate'})).value,home);
 for(const url of ['https://api.supabase.co/rest/v1/volley_state',
  'https://example.invalid/rest/v1/scouting'])
  assert.equal((await app.request(url)).intercepted,false,'cloud data bypasses cache');
 assert.equal(app.seen.length,2+dialogFiles.length,'only the public UI assets are looked up');
});

test('compact PWA cache version retires old shell caches but never unrelated storage',async()=>{
 const events=new Map(),deleted=[];
 const current='volley-coach-v'+require('../../package.json').version;
 const scope={self:{clients:{claim:async()=>{}},addEventListener:(name,handler)=>events.set(name,handler)},
  caches:{keys:async()=>[
   'volley-coach-v19.3.20-older-release','volley-coach-v20.7.31-retirement-simulation',
   current,'unrelated-application-cache'
  ],delete:async name=>{deleted.push(name);return true;}},URL};
 vm.runInNewContext(read('service-worker.js'),scope,{timeout:1000});
 let completion=null;
 events.get('activate')({waitUntil:value=>{completion=value;}});
 assert.ok(completion,'activation waits for completed cleanup');
 await completion;
 assert.deepEqual(deleted,[
  'volley-coach-v19.3.20-older-release','volley-coach-v20.7.31-retirement-simulation'
 ]);
});

test('classic and Vite PWA installations bound request concurrency and reject damaged cache entries',async()=>{
 for(const workerFile of ['service-worker.js','dist/service-worker.js']){
  const events=new Map(),cached=new Map(),requested=[];
  let concurrent=0,peak=0,waiting=0,skipped=0;
  const base='https://example.invalid/volley/';
  const rootName='172-vc1912-match-consolidation.js';
  const failed=new Set(['vc17-workspace.css',rootName,'manifest.webmanifest']);
  const context={
   self:{registration:{scope:base},addEventListener:(event,handler)=>events.set(event,handler),
    skipWaiting:async()=>{skipped++;}},
   caches:{open:async()=>({put:async(request,response)=>{
    cached.set(new URL(request.url).pathname,response);
   }})},
   Request:class{constructor(url,options){this.url=url;this.cache=options.cache;}},
   fetch:async request=>{
    requested.push(request);
    concurrent++;peak=Math.max(peak,concurrent);
    await new Promise(resolve=>setImmediate(resolve));
    concurrent--;
    const name=new URL(request.url).pathname.split('/').at(-1);
    if(name==='vc17-workspace.css')throw Error('offline');
    if(name===rootName)return {ok:false,status:404,type:'basic'};
    if(name==='manifest.webmanifest')return {ok:true,type:'opaque'};
    return {ok:true,type:'basic',clone(){return {ok:true,type:'basic'};}};
   },URL
  };
  vm.runInNewContext(read(workerFile)+'\nglobalThis.__shell=SHELL;',context,{timeout:1500});
  const shell=Array.from(context.__shell);
  assert.ok(shell.length>=90,'production PWA shell is not silently empty');
  for(const name of failed)assert.ok(shell.includes('./'+name),name+' is part of both shells');
  let completion;
  events.get('install')({waitUntil:promise=>{waiting++;completion=promise;}});
  assert.equal(waiting,1,'installation is a single awaited task');
  await completion;
  assert.equal(requested.length,shell.length,'every declared asset receives one request');
  assert.ok(peak>=2&&peak<=6,'mobile-safe maximum of six parallel requests');
  assert.ok(requested.every(request=>request.cache==='no-store'));
  assert.equal(skipped,1,'worker activates after the tolerant install queue finishes');
  assert.equal(cached.size,shell.length-failed.size,'only valid, nonopaque 200 responses cached');
  for(const name of failed)assert.ok(!cached.has('/volley/'+name),name+' was not cached');
  assert.ok(!requested.some(request=>/\/(?:rest|auth|realtime|storage)\/v1\//.test(request.url)),
   'private cloud endpoints never enter the public PWA install queue');
 }
});

test('cloud calls, POST and cross-origin requests remain entirely outside service worker cache',async()=>{
 const app=workerHarness(async()=>{throw Error('offline')});
 assert.equal((await app.request('https://third-party.test/asset.js')).intercepted,false);
 assert.equal((await app.request('https://api.supabase.co/rest/v1/volley_state')).intercepted,false);
 assert.equal((await app.request('https://example.invalid/rest/v1/volley_state')).intercepted,false);
 assert.equal((await app.request('021-core-scouting-v150-monolithic.js',{method:'POST'})).intercepted,false);
 assert.equal(app.seen.length,0);
});

test('a server 404 is never disguised as a valid cached old script',async()=>{
 const unavailable={ok:false,status:404},old={ok:true};
 const app=workerHarness(async()=>unavailable,{'/volley/021-core-scouting-v150-monolithic.js':old});
 const response=await app.request('021-core-scouting-v150-monolithic.js?v=20.7.0');
 assert.equal(response.intercepted,true);assert.equal(response.value,unavailable);
 assert.equal(app.seen.length,0,'must not consult the cache when server responds');
});

test('clip bundle retries a transient HTTP error once, but not a definitive 404',async()=>{
 const good={ok:true,status:200},unavailable={ok:false,status:503};
 let calls=0;
 let app=workerHarness(async()=>++calls===1?unavailable:good);
 assert.equal((await app.request('026-v720-clip-studio-module.js?hotfix=1')).value,good);
 assert.equal(calls,2);
 calls=0;app=workerHarness(async()=>{calls++;return unavailable});
 assert.equal((await app.request('026-v720-clip-studio-module.js')).value,unavailable);
 assert.equal(calls,2);
 calls=0;const missing={ok:false,status:404};app=workerHarness(async()=>{calls++;return missing});
 assert.equal((await app.request('026-v720-clip-studio-module.js')).value,missing);
 assert.equal(calls,1);
});
test('clip transport retries once before using the existing offline fallback',async()=>{
 let calls=0;const cached={ok:true};
 const app=workerHarness(async()=>{calls++;throw Error('offline')},{'/volley/026-v720-clip-studio-module.js':cached});
 assert.equal((await app.request('026-v720-clip-studio-module.js?hotfix=1')).value,cached);
 assert.equal(calls,2);
});
test('offline files that were never cached fail closed instead of returning stale content',async()=>{
 const app=workerHarness(async()=>{throw Error('offline')});
 assert.equal((await app.request('not-present.js?v=20.7.0')).value,app.expected);
 assert.equal((await app.request('not-present.css?v=20.7.0')).value,app.expected);
});

test('V20.7.0 release scripts audit assets and GitHub CI watches future regressions',()=>{
 const pkg=JSON.parse(read('package.json')),sw=read('service-worker.js'),html=read('index.html');
 const action=read('.github/workflows/volley-coach-recovery.yml');
 assert.equal(pkg.version,require('../../scripts/retained-legacy-assets.json').updatedIn);
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc2070-asset-architecture.test.cjs'));
 assert.ok(pkg.scripts['audit:assets'].includes('scripts/audit-runtime-assets.mjs'));
 assert.ok(pkg.scripts.prebuild.includes('audit:assets'));
 assert.ok(action.includes('"scripts/**"')&&action.includes('"tests/**"'));
 assert.ok(sw.includes('asset-architecture-20.7.0'));
 assert.ok(html.includes('V20.7.0 · LIMPIEZA DE ARQUITECTURA'));
 for(const file of ['service-worker.js','vc2055-domain-core.mjs','216-vc20241-data-volley-layout-refinement.js'])
  assert.ok(fs.existsSync(path.join(root,file)));
});
