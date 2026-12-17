'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const a=require('../../216-vc20241-data-volley-layout-refinement.js');
const key='vc2147.scoutingLayouts';
function memory(raw=null){let value=raw;return {getItem:k=>{assert.equal(k,key);return value},setItem:(k,v)=>{assert.equal(k,key);value=v}}}
test('legacy slots remain readable and editing names preserves normalized geometry',()=>{
 const p=a.buildFloatingPreset('review'),store=memory(JSON.stringify({'1':p}));
 assert.deepEqual(a.readWorkspaceProfiles(store),{'1':{name:'Perfil 1',layout:p}});
 a.writeWorkspaceProfile(store,'1','  Revisión   rival ',p);const r=a.readWorkspaceProfiles(store);
 assert.equal(r['1'].name,'Revisión rival');assert.deepEqual(r['1'].layout,p);
 assert.deepEqual(a.normalizeLayoutSlots(JSON.parse(store.getItem(key)))['1'],p,'legacy readers retain geometry');
});
test('named profiles save only local geometry and delete only the selected slot',()=>{
 const store=memory(),p=a.buildFloatingPreset('coding');p.privateMatch='secret';p.code.data='secret';
 a.writeWorkspaceProfile(store,'1','Directo',p);a.writeWorkspaceProfile(store,'2','Revisión',a.buildFloatingPreset('review'));
 assert.doesNotMatch(store.getItem(key),/secret|privateMatch/);
 a.deleteWorkspaceProfile(store,'1');assert.deepEqual(Object.keys(a.readWorkspaceProfiles(store)),['2']);
 assert.throws(()=>a.deleteWorkspaceProfile(store,'standard'));assert.throws(()=>a.writeWorkspaceProfile(store,'4','X',p));
});
test('unreadable storage and invalid profiles are not silently overwritten',()=>{
 const p=a.buildFloatingPreset('standard');for(const raw of ['{broken','[]','{"1":{"court":{}}}']){const store=memory(raw);assert.throws(()=>a.writeWorkspaceProfile(store,'1','X',p));assert.equal(store.getItem(key),raw);assert.throws(()=>a.deleteWorkspaceProfile(store,'1'));}
 const store=memory();a.writeWorkspaceProfile(store,'1','Directo',p);const before=store.getItem(key);assert.throws(()=>a.writeWorkspaceProfile(store,'2','DIRECTO',p));assert.throws(()=>a.writeWorkspaceProfile(store,'2','',p));assert.throws(()=>a.writeWorkspaceProfile(store,'2','x'.repeat(49),p));assert.equal(store.getItem(key),before);
 const blocked={getItem:store.getItem,setItem:()=>{throw Error('quota')}};assert.throws(()=>a.deleteWorkspaceProfile(blocked,'1'),/quota/);assert.equal(store.getItem(key),before);
});
test('Chromium: existing profile control names, restores and deletes layouts without altering the active layout on deletion',{timeout:60000},async()=>{
 const fs=require('node:fs'),path=require('node:path'),{launch}=require('../e2e/chromium.cjs');const b=await launch();try{
 const root=path.resolve(__dirname,'../..'),source=fs.readFileSync(path.join(root,'216-vc20241-data-volley-layout-refinement.js'),'utf8');
 const segment=source.slice(source.indexOf(" const floatNames="),source.indexOf(' let floating='));
 const css=fs.readFileSync(path.join(root,'src/styles/shell/vc2071-professional-workspaces-unified.css'),'utf8');
 await b.command('Emulation.setDeviceMetricsOverride',{width:1000,height:500,deviceScaleFactor:1,mobile:false});
 await b.evaluate(`(()=>{document.body.className='v11-shell vc-design-v1 vc17-shell';document.body.innerHTML='<section id="scout-match-mode" class="view active"><div id="drawer" data-vc223-float><div id="tools"></div></div></section>';const style=document.createElement('style');style.textContent=${JSON.stringify(css)};document.head.append(style);const root={localStorage:(()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}})(),confirm:()=>true};const doc=()=>document;${segment}\nlet floating=buildFloatingPreset('coding'),front='score',videoOnlySnapshot=null;const updateVideoOnlyButton=()=>{},placeStudioPanel=()=>{},saveFloating=()=>{};mountLayoutProfiles(document.getElementById('tools'),document.getElementById('drawer'));window.profileTest={choose:s=>{const el=document.querySelector('#vc2147-profiles select');el.value=s;el.dispatchEvent(new Event('change'))},name:s=>document.querySelector('#vc2147-profiles input').value=s,click:s=>document.querySelector('[data-vc2147-'+s+']').click(),get:()=>readWorkspaceProfiles(root.localStorage),layout:()=>floating,setLayout:n=>floating=buildFloatingPreset(n)};return true})()`);
 const ev=code=>b.evaluate(code);assert.equal(await ev("document.querySelector('#vc2147-profiles input').hidden"),true);
 await ev("profileTest.choose('1')");assert.equal(await ev("document.querySelector('[data-vc2147-load]').disabled"),true);
 await ev("profileTest.name('Directo');profileTest.click('save')");assert.equal((await ev('profileTest.get()'))['1'].name,'Directo');
 await ev("profileTest.setLayout('review');profileTest.name('Codificación local');profileTest.click('rename')");assert.deepEqual((await ev('profileTest.get()'))['1'].layout,a.buildFloatingPreset('coding'));
 await ev("profileTest.click('load')");assert.deepEqual(await ev('profileTest.layout()'),a.buildFloatingPreset('coding'));
 await ev("profileTest.click('delete')");assert.deepEqual(await ev('profileTest.get()'),{});assert.deepEqual(await ev('profileTest.layout()'),a.buildFloatingPreset('coding'));assert.equal(await ev("document.querySelector('[data-vc2147-load]').disabled"),true);
 }finally{b.close()}
});
