'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=require('node:path').resolve(__dirname,'../..');
const dist=path.join(root,'dist');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function expectedDialogFiles(){const {deferDialogs,externalizeDialogMarkup}=require('../../scripts/defer-dialogs.mjs');return [...externalizeDialogMarkup(deferDialogs(require('../../scripts/html-source.mjs').readIndexHtml(root))).assets.keys()].map(name=>path.basename(name)).sort();}
function fingerprintedEntry(){const files=fs.readdirSync(path.join(dist,'assets')),entries=files.filter(name=>/^index-[\w-]+\.js$/.test(name));assert.equal(entries.length,1);assert.deepEqual(files.slice().sort(),[...entries,...expectedDialogFiles()].sort(),'only the compiled entry and three verified lazy modules');return entries[0];}
const originals=[
 'manifest.webmanifest','favicon-48.png','apple-touch-icon.png',
 'icon-192.png','icon-512.png','vc-logo-mark.png'
];

test('V20.7.24 preserves six canonical PWA paths without publishing hashed copies',()=>{
 const built=read('dist/index.html');
 const source=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 const plugin=read('vite.config.mjs');
 const hashed=fs.readdirSync(path.join(dist,'assets'));
 assert.match(fingerprintedEntry(),/^index-[A-Za-z0-9_-]+\.js$/);
 let duplicatedBytes=0;
 for(const name of originals){
  assert.ok(fs.existsSync(path.join(root,name)),name+' source kept');
  assert.ok(fs.existsSync(path.join(dist,name)),name+' canonical copy published');
  assert.deepEqual(fs.readFileSync(path.join(dist,name)),fs.readFileSync(path.join(root,name)));
  assert.ok(plugin.includes("'"+name+"'"),name+' is protected by the explicit whitelist');
  assert.ok(source.includes('./'+name),name+' used in original HTML');
  assert.ok(built.includes('./'+name),name+' still used in compiled HTML');
  assert.ok(!hashed.some(file=>file.startsWith(name.replace(/\.(?:png|webmanifest)$/,'')+'-')),
   name+' is not emitted as a fingerprinted duplicate');
  duplicatedBytes+=fs.statSync(path.join(root,name)).size;
 }
 assert.ok(duplicatedBytes>300000,'six redundant built copies account for substantial bytes');
 assert.ok(!built.includes('./assets/manifest-'),'manifest must live at app root');
});

test('PWA manifest paths resolve within a subfolder, including startup and icons',()=>{
 const source=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 const built=read('dist/index.html');
 const pwaTags=html=>html.match(/<link\b[^>]*rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/gi)||[];
 assert.deepEqual(pwaTags(built),pwaTags(source),
  'production HTML preserves original icon and manifest URLs byte for byte');
 const startup=html=>html.match(/<img\b[^>]*src="\.\/vc-logo-mark\.png[^"]*"[^>]*>/i)?.[0];
 assert.ok(startup(source),'startup logo exists in classic source');
 assert.equal(startup(built),startup(source),'startup logo remains at canonical root path');

 const base=new URL('https://example.org/volley-coach/');
 const manifestURL=new URL('./manifest.webmanifest',base);
 assert.equal(new URL('./manifest.webmanifest?v=17.4.1',base).pathname,manifestURL.pathname);
 const manifest=JSON.parse(read('dist/manifest.webmanifest'));
 assert.equal(new URL(manifest.start_url,manifestURL).href,base.href);
 assert.equal(new URL(manifest.scope,manifestURL).href,base.href);
 assert.ok(manifest.icons.some(icon=>icon.purpose==='maskable'));
 for(const icon of manifest.icons){
  const target=new URL(icon.src,manifestURL);
  assert.ok(target.href.startsWith(base.href),icon.src+' stays in deployed scope');
  assert.ok(fs.existsSync(path.join(dist,target.pathname.slice(base.pathname.length))),
   icon.src+' exists where the manifest resolves it');
 }
});

test('compiled and classic SW both precache the stable root manifest',()=>{
 const generated=read('dist/service-worker.js');
 const original=read('service-worker.js');
 const sandbox={self:{addEventListener(){}},URL};
 vm.runInNewContext(generated+'\nglobalThis.__shell=SHELL;',sandbox,{timeout:1500});
 const shell=Array.from(sandbox.__shell);
 assert.equal(shell.filter(item=>item==='./manifest.webmanifest').length,1);
 assert.ok(!shell.some(item=>/\.\/assets\/(?:icon|manifest|favicon|apple-touch|vc-logo)/.test(item)));
 assert.ok(shell.some(item=>/^\.\/assets\/index-[\w-]+\.js$/.test(item)));
 assert.ok(original.includes("'./manifest.webmanifest'"));
 const version=require('../../package.json').version;
 const cacheKey="const CACHE_NAME='volley-coach-v"+version+"';";
 assert.ok(original.includes(cacheKey),'classic SW uses the compact release cache key');
 assert.ok(generated.includes(cacheKey),'published SW uses the exact same cache generation');
 assert.ok(cacheKey.length<72,'no historical version chain grows the service worker cache key');
 const release=require('../../package.json').version;
 assert.match(release,/^\d+\.\d+\.\d+$/);
 const [major,minor,patch]=release.split('.').map(Number);
 assert.ok(major>20||(major===20&&(minor>7||(minor===7&&patch>=24))), 'release must be at least 20.7.24');
 assert.equal(require('../../scripts/retained-legacy-assets.json').updatedIn,
  require('../../package.json').version);
});

test('Vite publishes exactly the active root assets, with only the documented ESM report migration',async()=>{
 const retired=new Set(require('../../scripts/retained-legacy-assets.json').groups.flatMap(group=>group.files));
 // These sources remain in the repository as classic/rollback fallbacks,
 // but Vite ships their compiled replacements rather than duplicate root assets.
 const compiled=new Set([
  'vc2052-match-contract.mjs','vc2053-match-reader.mjs',
  'vc2053-modular-core.mjs','vc2055-domain-core.mjs',
  '142-vc1661-runtime-stability.js','vite.config.mjs','vite.domain.config.mjs'
 ]);
 const eligible=/\.(?:js|mjs|css|webmanifest|png|jpe?g|webp|gif|svg|ico|woff2?|html)$/i;
 const canonical=fs.readdirSync(root,{withFileTypes:true})
  .filter(entry=>entry.isFile()&&eligible.test(entry.name)&&
   !retired.has(entry.name)&&!compiled.has(entry.name)&&
   !['index.html','service-worker.js'].includes(entry.name))
  .map(entry=>entry.name).sort();
 const published=fs.readdirSync(dist,{withFileTypes:true})
  .filter(entry=>entry.isFile()&&!['index.html','service-worker.js'].includes(entry.name))
  .map(entry=>entry.name).sort();
 const catalog='vc20742-training-catalog.json';
 assert.deepEqual(published,[...canonical,...Object.keys((await import('../../scripts/publication-policy.mjs')).CANONICAL_ASSET_SOURCES),...Object.keys((await import('../../scripts/build-classic-assets.mjs')).CLASSIC_BUILD_SOURCES)].sort(),
  'only active original assets plus the validated on-demand JSON catalog');
 assert.deepEqual(fs.readFileSync(path.join(dist,catalog)),
  fs.readFileSync(path.join(root,'src/features/training/data/training-catalog.json')),'lazy catalog has the same bytes in production');
 assert.ok(fs.existsSync(path.join(root,'142-vc1661-runtime-stability.js')),
  'classic fallback is kept in source for rollback');
 assert.ok(!fs.existsSync(path.join(dist,'142-vc1661-runtime-stability.js')),
  'Vite must publish the TypeScript replacement, not the legacy diagnostic');
 const {REPORT_FILE,stripReportLayout}=await import('../../scripts/generate-report-video-adapters.mjs');
 for(const file of canonical){
  const expected=file===REPORT_FILE?Buffer.from(stripReportLayout(read(file),read('src/features/reports/match-report-layout.mjs'))):fs.readFileSync(path.join(root,file));
  assert.deepEqual(fs.readFileSync(path.join(dist,file)),expected,file+' matches its expected publication bytes');
 }
 const entry=fingerprintedEntry();
 assert.ok(read('dist/assets/'+entry).includes('VC_REPORT_LOADER_20750'),
  'fingerprinted domain entry installs the lazy report loader');
 const {installMatchReportLoader}=await import('../../dist-domain/vc2055-domain-core.mjs');
 const {reportLayout}=await import('../../dist/vc20750-report-layout.mjs');
 const modern={document:{baseURI:'https://example.test/volley/'}};let requests=0;
 const loader=installMatchReportLoader(modern,async()=>{requests++;return {reportLayout};});
 assert.equal(requests,0);assert.equal(modern.VC_SCOUT_REPORT_LAYOUT_2078,undefined);
 const api=await loader.load();assert.equal(requests,1);
 assert.equal(modern.VC_SCOUT_REPORT_LAYOUT_2078,api);
 assert.equal(typeof api.officialHTML,'function');assert.equal(typeof api.proPages,'function');
 // The unique template body must live in the lazy resource, not the initial bundle.
 const marker='v757-team';assert.ok(read('dist/vc20750-report-layout.mjs').includes(marker));
 assert.ok(!read('dist/assets/'+entry).includes(marker),'no embedded PDF layout in initial bundle');
});

test('Vite preserves all classic script and CSS links in the same execution/cascade order',()=>{
 const source=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),built=read('dist/index.html');
 const scripts=html=>Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi),m=>m[1]);
 const styles=html=>Array.from(html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi),
  m=>m[0].match(/href="([^"]+)"/)?.[1]);
 const compiled=/^\.\/(?:vc2053-modular-core|vc2055-domain-core)\.mjs\?/;
 // V20.7.41 (paso 5A): el diagnóstico 142 se compila en el bundle ESM de Vite.
 const migratedToESM=/^\.\/142-vc1661-runtime-stability\.js\?/;
 const originalScripts=scripts(source).filter(url=>!compiled.test(url)&&!migratedToESM.test(url));
 const deployedScripts=scripts(built).filter(url=>!/^\.\/assets\/index-[\w-]+\.js$/.test(url));
 assert.deepEqual(deployedScripts,originalScripts,'classic JS order and versioned URLs survive');
 assert.deepEqual(styles(built),styles(source),'every CSS cascade link remains unchanged');
 assert.equal(scripts(built).length,originalScripts.length+1,'one modern entry replaces two ESM tags');
});
