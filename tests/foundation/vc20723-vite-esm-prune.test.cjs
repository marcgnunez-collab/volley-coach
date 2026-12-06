'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=require('node:path').resolve(__dirname,'../..'),dist=path.join(root,'dist');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const replaced=[
 'vc2052-match-contract.mjs','vc2053-match-reader.mjs',
 'vc2053-modular-core.mjs','vc2055-domain-core.mjs'
];
const compiledSW=()=>{
 const code=read('dist/service-worker.js');
 const sandbox={self:{addEventListener(){}},URL};
 vm.runInNewContext(code+'\nglobalThis.__files=SHELL;',sandbox,{timeout:1500});
 return {code,paths:Array.from(sandbox.__files)};
};

test('V20.7.23 raw source retains ESM files while Vite omits four duplicate payloads',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')),built=read('dist/index.html');
 const config=read('scripts/publication-policy.mjs');
 let omittedBytes=0;
 for(const file of replaced){
  assert.ok(fs.existsSync(path.join(root,file)),file+' kept for classic runtime');
  assert.equal(fs.existsSync(path.join(dist,file)),false,file+' not copied twice');
  const srcModules=read('vc2053-modular-core.mjs')+read('vc2053-match-reader.mjs');
  assert.ok(html.includes('./'+file+'?v=')||srcModules.includes("'./"+file+"'"),
    file+' still loaded directly or imported on classic GitHub Pages');
  assert.equal(built.includes(file),false,file+' compiled into the hashed bundle');
  assert.ok(config.includes("'"+file+"'"),file+' explicitly listed for safe build exclusion');
  omittedBytes+=fs.statSync(path.join(root,file)).size;
 }
 assert.ok(omittedBytes>330000,'a substantial duplicate JS payload is omitted');
 assert.match(built,/assets\/index-[\w-]+\.js/);
 assert.ok(fs.readdirSync(path.join(dist,'assets')).some(file=>/^index-[\w-]+\.js$/.test(file)));
});

test('Vite service worker only precaches files present in the compiled publication',()=>{
 const {code,paths}=compiledSW();
 assert.ok(code.includes("const CACHE_NAME='volley-coach-v"+require('../../package.json').version+"'"));
 assert.ok(paths.length>80);
 assert.equal(new Set(paths).size,paths.length,'no duplicate precache paths');
 for(const name of paths){
  assert.ok(name.startsWith('./'),name+' is same-origin and relative');
  const file=path.resolve(dist,name);
  assert.ok(file.startsWith(dist+path.sep),name+' stays inside output');
  assert.ok(fs.existsSync(file),name+' actually deployed');
 }
 for(const file of replaced)assert.ok(!paths.includes('./'+file),file+' not precached twice');
 const generated=paths.filter(p=>p.startsWith('./assets/')&&p.endsWith('.js'));
 assert.ok(generated.some(p=>/^\.\/assets\/index-[\w-]+\.js$/.test(p)));
});

test('source service worker continues precaching original modules for GitHub raw deployment',()=>{
 const source=read('service-worker.js');
 assert.ok(source.includes("const CACHE_NAME='volley-coach-v"+require('../../package.json').version+"'"));
 for(const file of replaced)assert.ok(source.includes("'./"+file+"'"),file+' retained in original PWA');
 assert.ok(source.includes('/* VC2054_VITE_PRECACHE_INSERTION */'));
 const release=require('../../package.json').version;
 assert.match(release,/^\d+\.\d+\.\d+$/);
 const [major,minor,patch]=release.split('.').map(Number);
 assert.ok(major>20||(major===20&&(minor>7||(minor===7&&patch>=23))), 'release must be at least 20.7.23');
 assert.equal(require('../../scripts/retained-legacy-assets.json').updatedIn,
  require('../../package.json').version);
});
