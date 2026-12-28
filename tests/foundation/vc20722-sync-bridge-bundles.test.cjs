'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto'),zlib=require('node:zlib');
const root=require('node:path').resolve(__dirname,'../..');
const {readSource}=require('../../test-audit/canonical-analysis-fixture.cjs');
const read=file=>readSource(root,file);
const filenames=[
 '218-vc2030-confirmed-realtime.js',
 '083-v138-realtime-mobile-runtime.js',
 '219-vc2030-sync-status.js',
 '220-vc2031-entity-commands.js',
 '221-vc2031-operation-pilot.js',
 '222-vc2032-migration-planner.js',
 '223-vc2032-controlled-migration.js',
 '224-vc20321-competition-sync-diagnostics.js'
];
const fingerprints=[
 '4cfc626656f438fe24ffdad00e8e3b9ab77bb4b9c13da0213b8e5337793379da',
 '35bb845424e2a0ab539c650a001c21e285ca5c9f466e8f1392902df5810859cf',
 '38628fc8e143754f658fe2cc193e049da1c1b7bd3d1732b64b4849183ad2fb66',
 '90f0fcef1832b84c7fd334e31c1be3ca56fc8ef0330856649b52a732cbcfb267',
 'bc2fdbe5e5d5237d89effbb77e2680aba011e8c2f61494561e64ff1daabe2df5',
 '07918e48a6a43734dcc9f7845c7b5623f2bc5e3cd90642c58ddb8f8c3144922f',
 'c6c55d7de59cf1c78b9b7e1442caf9bd05ce1d6f3c23142a02ede4ab3e1b85dd',
 '8ce766c90a35ea2ff303edf26e679d720bbcd037a538a3d803ba4b8f08c0cd8f'
];
const bundle='vc20722-sync-bridge-unified.js',text=read(bundle);
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const extract=(file)=>{
 const begin=`/* VC20722_SOURCE_BEGIN:${file} */\n`;
 const end=`\n/* VC20722_SOURCE_END:${file} */`;
 const i=text.indexOf(begin),j=text.indexOf(end,i+begin.length);
 assert.ok(i>=0&&j>i,file+' boundaries');
 return text.slice(i+begin.length,j);
};

test('eight sync bridge scripts retain historical SHA-256, canonical current bytes and execution order',()=>{
 let prev=-1;
 for(const [i,file] of filenames.entries()){
  const at=text.indexOf('/* VC20722_SOURCE_BEGIN:'+file+' */');
  assert.ok(at>prev,file+' original order');prev=at;
  const source=read(file);
  assert.equal(hash(source),fingerprints[i]);
  if(file==='083-v138-realtime-mobile-runtime.js'){
   const current=fs.readFileSync(path.join(root,'legacy-src/workspaces/sync',file+'.part'),'utf8');
   assert.equal(hash(require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(file,current)),'fd758bf3205357605f3ecc7d14bc06a27fc599700535b9506e4e400b09a269ba');
   assert.equal(extract(file),current,'current navigation guard is shipped byte-for-byte');
  }else assert.equal(require('../../test-audit/fixtures/vc21530-cleanup.cjs').restoreCleanup(file,extract(file)),source,file+' byte-for-byte inside unified bundle');
  assert.doesNotMatch(source,/document\.currentScript/,file+' no dependent script identity');
  new vm.Script(source,{filename:file});
 }
 new vm.Script(text,{filename:bundle});
});

function harness(){
 const values=new Map(),events=[],scope={};
 Object.assign(scope,{
  document:{readyState:'loading',getElementById:()=>null,querySelector:()=>null,
   addEventListener:name=>events.push(name)},
  localStorage:{getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,String(value))},
  sessionStorage:{getItem:()=>null,setItem(){}},
  navigator:{userAgent:'test',onLine:true},crypto:{randomUUID:()=> 'test-device'},
  matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout(){},
  setInterval:()=>0,clearInterval(){},addEventListener:name=>events.push(name),
  console:{log(){},warn(){},error(){}},
  location:{href:'http://example.invalid/'},Date,structuredClone,Promise,URL,
  CustomEvent:class{}
 });
 scope.window=scope;
 return {scope:vm.createContext(scope),events,values};
}
function run(sources){
 const h=harness();
 for(const source of sources)vm.runInContext(source,h.scope,{timeout:3000});
 const exports=Object.keys(h.scope).filter(key=>/^VC|^v138/.test(key)).sort();
 const api=Object.fromEntries(exports.map(key=>[key,{
  type:typeof h.scope[key],
  methods:h.scope[key]&&typeof h.scope[key]==='object'?Object.keys(h.scope[key]).sort():[]
 }]));
 return {api,events:h.events,local:[...h.values.entries()]};
}

test('classic browser boot exposes exactly the same APIs, listeners and local metadata writes',()=>{
 const originals=run(filenames.map(read)),unified=run([text]);
 assert.deepEqual(unified,originals);
 assert.equal(unified.api.VC2030_SYNC_PROTOCOL.type,'object');
 assert.equal(unified.api.VC_DEVICE_SYNC.type,'object');
 assert.equal(unified.api.VC20321_COMPETITION_SYNC.type,'object');
 assert.equal(unified.api.VC2032_CONTROLLED_MIGRATION.type,'object');
 assert.equal(unified.local.some(([key])=>key==='volleyCoachStateV43'),false,
  'the bundled boot never writes confirmed club data');
});

test('HTML uses one classic synchronous script at the old position, preserving surrounding DOM',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
 const loaded=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/([^"?]+)[^"]*"[^>]*><\/script>/g)]
  .map(match=>({name:match[1],tag:match[0],offset:match.index}));
 const current=loaded.filter(x=>x.name===bundle);
 assert.equal(current.length,1);assert.doesNotMatch(current[0].tag,/\bdefer\b|type="module"/);
 assert.match(current[0].tag,/v=20\.7\.22/);
 for(const old of filenames)assert.ok(!loaded.some(x=>x.name===old),old+' not requested');
 assert.ok(html.indexOf('id="v138-realtime-mobile-style"')<current[0].offset);
 assert.ok(current[0].offset<html.indexOf('id="v139-stability-runtime"'));
});

test('seven fewer JS requests and fewer total gzip bytes',()=>{
 const before=filenames.reduce((sum,file)=>sum+zlib.gzipSync(read(file)).length,0);
 const after=zlib.gzipSync(text).length;
 assert.equal(filenames.length-1,7);
 assert.ok(after<before);
 assert.ok(before-after>=5000,'5 KB minimum gzip savings');
});

test('service worker no longer precaches eight originals; retirement inventory prevents deletion',async()=>{
 const sw=read('service-worker.js'),manifest=JSON.parse(read('scripts/retained-legacy-assets.json'));
 assert.ok(sw.includes("'./"+bundle+"'"));
 for(const old of filenames)assert.ok(!sw.includes("'./"+old+"'"),old+' not precached');
 assert.deepEqual(manifest.groups.find(g=>g.identifiedIn==='20.7.22')?.files,filenames);
 assert.equal(manifest.updatedIn,require('../../package.json').version);
 const {auditRuntimeAssets}=await import('../../scripts/audit-runtime-assets.mjs');
 const audit=auditRuntimeAssets(root);
 assert.deepEqual(audit.errors,[]);
 assert.equal(audit.retainedCandidates,101);
 const actuallyPresent=manifest.groups.flatMap(group=>group.files)
  .filter(name=>fs.existsSync(path.join(root,name))).length;
 assert.equal(audit.retainedPresent,actuallyPresent);
 assert.ok(read('021-core-scouting-v150-monolithic.js').includes('window.scoutUndoRally='));
 assert.ok(require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..')).includes('id="vc20722-sync-bridge"'));
});

test('Vite publication excludes retained historical assets while source files survive',()=>{
 const manifest=JSON.parse(read('scripts/retained-legacy-assets.json'));
 const retired=manifest.groups.flatMap(group=>group.files);
 const published=path.join(root,'dist');
 let omitted=0;
 for(const file of retired){
  if(!fs.existsSync(path.join(root,file)))continue;
  omitted++;
  assert.equal(fs.existsSync(path.join(published,file)),false,
   file+' retained for source rollback, omitted from compiled publication');
 }
 const physicallyRetained=retired.filter(file=>fs.existsSync(path.join(root,file))).length;
 assert.equal(omitted,physicallyRetained);
 for(const active of [bundle,'021-core-scouting-v150-monolithic.js',
  'service-worker.js','index.html'])
  assert.ok(fs.existsSync(path.join(published,active)),active+' still delivered');
 assert.ok(fs.existsSync(path.join(root,'vc2055-domain-core.mjs')),
  'native domain source survives for classic GitHub deployment');
 assert.equal(fs.existsSync(path.join(published,'vc2055-domain-core.mjs')),false,
  'Vite serves the domain through its compiled entry, not a duplicate module');
 const built=read('dist/index.html');
 assert.ok(built.includes(bundle+'?v=20.7.22'));
 // Externalising inline scripts adds legitimate root assets without restoring
 // any retired file. Check the exact publication inventory instead of the
 // pre-extraction fixed limit of 179 directory entries.
 const retiredNames=new Set(retired);
 const replaced=new Set([
  'vc2052-match-contract.mjs','vc2053-match-reader.mjs',
  'vc2053-modular-core.mjs','vc2055-domain-core.mjs',
  '142-vc1661-runtime-stability.js','vite.config.mjs','vite.domain.config.mjs'
 ]);
 const eligible=/\.(?:js|mjs|css|webmanifest|png|jpe?g|webp|gif|svg|ico|woff2?|html)$/i;
 const expected=fs.readdirSync(root,{withFileTypes:true})
  .filter(entry=>entry.isFile()&&eligible.test(entry.name)&&
   !retiredNames.has(entry.name)&&!replaced.has(entry.name))
  .map(entry=>entry.name);
 expected.push(...Object.keys(require('../../scripts/publication-policy.mjs').CANONICAL_ASSET_SOURCES),...Object.keys(require('../../scripts/build-classic-assets.mjs').CLASSIC_BUILD_SOURCES));
 const entries=fs.readdirSync(published,{withFileTypes:true});
 assert.deepEqual(entries.filter(entry=>entry.isFile()).map(entry=>entry.name).sort(),
  expected.sort(),'compiled root ships exactly the active assets, not historical duplicates');
 assert.deepEqual(entries.filter(entry=>!entry.isFile()).map(entry=>entry.name).sort(),
  ['assets'],'only the fingerprinted Vite assets directory is allowed');
 assert.ok(fs.statSync(path.join(published,'assets')).isDirectory());
});
