'use strict';
// V21.27.5 · DV4 §2.3.4.3, §2.3.4.5 and §2.3.4.6 (pp. 16–19).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const engine=()=>import('../../src/features/scouting/engine/compound-profile.mjs');
const source=fs.readFileSync(require.resolve('../../213-vc2021-scouting-speed-pro.js'),'utf8');
const store=new Map(),window={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
vm.runInNewContext(source,{window});const api=window.VC_SCOUT_SPEED_2021;

test('compound defaults read by first contact reproduce the handbook table (p. 16)',async()=>{
 const {compoundDefaults,compoundByFirstGrade}=await engine();
 assert.deepEqual(compoundByFirstGrade(compoundDefaults()),{
  B:{'=':'','/':'#','-':'+','!':'!','+':'-','#':'='},
  D:{'=':'','/':'','-':'#','!':'','+':'-','#':'='},
  R:{'=':'','/':'/','-':'#','!':'+','+':'-!','#':'='}
 });
});
test('the first-contact view follows edits and rejects a damaged profile',async()=>{
 const {compoundDefaults,compoundByFirstGrade}=await engine();
 const p=compoundDefaults();p.R['!']=null;p.R['+']='+';
 const v=compoundByFirstGrade(p);assert.equal(v.R['+'],'-+');assert.equal(v.R['!'],'');
 const bad=compoundDefaults();bad.R['#']='+';assert.equal(compoundByFirstGrade(bad),null);
 assert.deepEqual(p.R['!'],null,'source not mutated');
});
test('setter call defaults list the seven handbook calls and are valid definitions (p. 18)',()=>{
 const r=api.parseCalls(api.callDefaults);assert.ok(r.rows,r.error);
 assert.deepEqual([...r.rows].map(x=>x.code).join(),'K1,K2,K7,KC,KM,KP,KE');
 assert.ok(r.rows.every(x=>x.type===''&&x.grade===''),'no invented ball type or grade');
});
test('printable lists escape text and keep every definition',()=>{
 const attacks=api.parseCatalog('X5;Tenso <b>4</b>;T;4;F;nota & más\nX1;Primer tiempo;Q;3;C').rows;
 const html=api.printableCatalog('attacks',attacks,'Combinaciones de ataque · <x>');
 assert.match(html,/<p>2 combinaciones<\/p>/);assert.match(html,/Tenso &lt;b&gt;4&lt;\/b&gt;/);assert.match(html,/nota &amp; más/);assert.doesNotMatch(html,/<b>|<x>|<script/i);
 const calls=api.printableCatalog('calls',api.parseCalls(api.callDefaults).rows,'Llamadas');
 assert.match(calls,/<p>7 llamadas<\/p>/);assert.match(calls,/Recorrido del central/);assert.match(calls,/6&gt;3&gt;2/);
});
test('both windows offer Print, a definition count and call defaults',()=>{
 const html=api.markup();
 for(const id of ['data-vc2021-command="catalog-print"','data-vc2021-command="call-print"','data-vc2021-command="call-defaults"','id="vc231-count"','id="vc233-count"'])assert.ok(html.includes(id),id);
});
test('Códigos Pro+ shows the first-contact table and restores the defaults',async()=>{
 const {launch}=require('../e2e/chromium.cjs'),path=require('node:path');
 const modules=new Map();function url(file){if(modules.has(file))return modules.get(file);const src=fs.readFileSync(file,'utf8').replace(/(from\s+['"])(\.\.?\/[^'"]+)(['"])/g,(_,a,spec,z)=>a+url(path.resolve(path.dirname(file),spec))+z);const result='data:text/javascript;base64,'+Buffer.from(src).toString('base64');modules.set(file,result);return result;}
 const entry=url(path.resolve(__dirname,'../../src/features/scouting/workspace/pro-console.mjs'));let b;
 try{
  b=await launch();
  await b.evaluate(`(async()=>{document.body.innerHTML='<div id="v112-video-drawer"><div class="v800-video-actions"></div><input id="v113-video-code"></div>';const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});window.fixtureMatch={id:1};window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>fixtureMatch,getTeamId:()=> 'A'};const mod=await import(${JSON.stringify(entry)});mod.installProConsole(window);document.getElementById('vc217-video-codes').click();return true;})()`);
  const cell=(r,g)=>`document.querySelector('#vc21275-compound-view td[data-vc21275-related="${r}"][data-vc21275-grade="${g}"]').textContent`;
  assert.deepEqual(await b.evaluate(`[${cell('R','+')},${cell('B','/')},${cell('D','-')}]`),['-!','#','#']);
  await b.evaluate(`{const s=document.querySelector('select[data-vc2175-related="R"][data-vc2175-grade="!"]');s.value='off';s.dispatchEvent(new Event('change'));}true`);
  assert.equal(await b.evaluate(cell('R','+')),'-');
  await b.evaluate(`{const d=document.getElementById('vc21275-compound-view').closest('details');[...d.querySelectorAll('button')].find(x=>x.textContent==='Valores predeterminados').click();}true`);
  assert.equal(await b.evaluate(cell('R','+')),'-!');
  assert.equal(await b.evaluate(`document.querySelector('select[data-vc2175-related="R"][data-vc2175-grade="!"]').value`),'+');
 }finally{b?.close();}
});
