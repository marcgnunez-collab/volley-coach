'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const source='src/features/training/ui/install-exercise-menu.mjs',asset='vc20101-training-menu.js';
function fixture(){
 const frames=[],listeners=new Map(),docListeners=new Map(),menus=[];
 class Details{
  constructor(rect,width=100,height=100){this.open=true;this.rect=rect;this.menu={style:{},offsetWidth:width,offsetHeight:height};this.classList={contains:n=>n==='exercise-menu'};this.button={getBoundingClientRect:()=>rect};menus.push(this);}
  querySelector(sel){return sel===':scope > summary'?this.button:sel==='.exercise-menu-pop'?this.menu:null;}
  removeAttribute(n){if(n==='open')this.open=false;}
  contains(target){return target===this||target===this.button;}
 }
 const host={innerWidth:320,innerHeight:300,HTMLDetailsElement:Details,requestAnimationFrame:cb=>frames.push(cb),addEventListener:(n,cb,capture)=>{assert.ok(!listeners.has(n));listeners.set(n,{cb,capture});},document:{querySelectorAll:s=>{assert.equal(s,'.exercise-menu[open]');return menus.filter(m=>m.open);},addEventListener:(n,cb,capture)=>{assert.ok(!docListeners.has(n));docListeners.set(n,{cb,capture});}}};
 return {host,frames,listeners,docListeners,Details,flush(){while(frames.length)frames.shift()();}};
}
test('canonical source compiles to the exact synchronous browser asset before training; offline asset is included',async()=>{
 const {generateTrainingMenu}=await import('../../scripts/generate-training-menu.mjs');assert.ok(generateTrainingMenu(root).bytes>0);
 const html=read('index.html');assert.ok(html.indexOf('id="vc20101-training-menu"')<html.indexOf('id="core-training-v150-monolithic"'));
 assert.equal(html.split('id="vc20101-training-menu"').length,2);assert.ok(read('service-worker.js').includes("'./"+asset+"'"));
 assert.ok(read('002-core-training-v150-monolithic.js').includes('window.VC_TRAINING_MENU_INSTALL_20101(window)'));
 assert.doesNotMatch(read(source),/localStorage|indexedDB|supabase|cloudClient/);
});
test('independent menu retains old viewport geometry, including narrow and short viewports',async()=>{
 const {installExerciseMenu}=await import('../../'+source),f=fixture(),old=fixture();
 const historic=read('test-audit/fixtures/training-menu-v20100.txt');
 const context={window:old.host,document:old.host.document,HTMLDetailsElement:old.Details,requestAnimationFrame:old.host.requestAnimationFrame};vm.createContext(context);vm.runInContext(historic,context);
 const api=installExerciseMenu(f.host);
 for(const size of [[320,300],[100,80],[1000,700]])for(const rect of [{top:20,bottom:40,right:70},{top:250,bottom:270,right:310},{top:5,bottom:25,right:5}]){
  f.host.innerWidth=old.host.innerWidth=size[0];f.host.innerHeight=old.host.innerHeight=size[1];const a=new f.Details(rect),b=new old.Details(rect);api.position(a);context.posicionarMenuEjercicio(b);assert.deepEqual(a.menu.style,b.menu.style);
 }
});
test('one frame per burst, idempotent install, closes other menus and outside clicks without touching the model',()=>{
 const f=fixture(),ctx={window:f.host};vm.createContext(ctx);vm.runInContext(read(asset),ctx);
 const install=f.host.VC_TRAINING_MENU_INSTALL_20101,api=install(f.host);assert.equal(install(f.host),api);
 const a=new f.Details({top:20,bottom:40,right:170}),b=new f.Details({top:60,bottom:80,right:220});
 f.docListeners.get('toggle').cb({target:b});assert.equal(a.open,false);assert.equal(b.open,true);
 for(let i=0;i<100;i++){f.listeners.get('scroll').cb();f.listeners.get('resize').cb();}assert.equal(f.frames.length,1);f.flush();assert.equal(b.menu.style.visibility,'visible');assert.equal(b.menu.style.left,'120px');
 f.docListeners.get('pointerdown').cb({target:b.button});assert.equal(b.open,true);f.docListeners.get('pointerdown').cb({target:{}});assert.equal(b.open,false);
 assert.equal(f.listeners.get('scroll').capture,true);assert.equal(f.docListeners.get('toggle').capture,true);assert.equal(f.docListeners.get('pointerdown').capture,true);
 for(let i=0;i<100;i++){f.listeners.get('resize').cb();f.listeners.get('scroll').cb();}assert.equal(f.frames.length,0);
 b.open=true;f.docListeners.get('toggle').cb({target:b});assert.equal(f.frames.length,1);f.flush();b.open=false;f.docListeners.get('toggle').cb({target:b});f.listeners.get('scroll').cb();assert.equal(f.frames.length,0);
});
test('11 canonical training fragments are byte-exact and reject drift, unknown sources and missing anchors',async()=>{
 const {assembleTraining,readTrainingParts,CORE}=await import('../../scripts/assemble-legacy-training.mjs');
 assert.equal(assembleTraining(root).parts,11);assert.equal(readTrainingParts(root),read(CORE));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc20101-'));try{
  fs.mkdirSync(path.join(dir,'legacy-src'));fs.cpSync(path.join(root,'legacy-src/training'),path.join(dir,'legacy-src/training'),{recursive:true});fs.copyFileSync(path.join(root,CORE),path.join(dir,CORE));
  fs.appendFileSync(path.join(dir,CORE),'\n');assert.throws(()=>assembleTraining(dir),/bundle differs/);assembleTraining(dir,true);assert.equal(fs.readFileSync(path.join(dir,CORE),'utf8'),read(CORE));
  const m=JSON.parse(read('legacy-src/training/manifest.json')),file=path.join(dir,'legacy-src/training',m.parts[1].file);fs.writeFileSync(file+'.extra','');assert.throws(()=>assembleTraining(dir),/Unregistered or missing/);fs.unlinkSync(file+'.extra');
  const original=fs.readFileSync(file,'utf8');fs.writeFileSync(file,original.replace('VC1531_PACK_PREFIX','missingAnchor'));assert.throws(()=>assembleTraining(dir),/Missing\/duplicated training anchor/);fs.writeFileSync(file,original);fs.unlinkSync(file);assert.throws(()=>assembleTraining(dir),/Unregistered or missing/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
