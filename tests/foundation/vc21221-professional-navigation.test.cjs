'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const shell=require('../../legacy-src/workspaces/app/143-vc1700-professional-workspace.js.part');
const model=require('../../legacy-src/workspaces/app/170-vc1900-unified-workflow.js.part');
shell.useNavigationModel(model);
test('command search exposes each canonical destination once and ranks exact terms',()=>{
 const results=shell.searchDestinations('');
 assert.deepEqual(results.map(x=>x.id),model.GROUPS.flatMap(g=>g.items.length?g.items.map(x=>x[0]):[g.defaultView]));
 assert.equal(new Set(results.map(x=>x.id)).size,results.length);
 for(const [term,id] of [['analisis tactico','scout-analysis'],['CODIFICACIÓN','scout-match-mode'],['VC1','scout-match-mode'],['video','scout-video-hub'],['setter distribution','scout-analysis'],['copias recuperacion','scout-safe'],['calendario entrenamientos','planificacion']])assert.equal(shell.searchDestinations(term)[0]?.id,id,term);
 assert.deepEqual(shell.searchDestinations('zzzzzzz'),[]);
 assert.deepEqual(shell.searchDestinations('DV4'),[]);
});
test('Chromium: command palette uses native destinations, arrow selection, Escape and safe Enter',{timeout:60000},async()=>{
 const {launch}=require('../e2e/chromium.cjs');const b=await launch();try{
 const source=fs.readFileSync('legacy-src/workspaces/app/143-vc1700-professional-workspace.js.part','utf8'),registry=JSON.stringify(model.GROUPS),groups=JSON.stringify(model.VIEW_GROUP);
 await b.evaluate(`(()=>{document.body.innerHTML='<aside id="v11-sidebar"></aside><header id="v11-topbar"><div class="v11-topbar-left"><button class="v11-menu-toggle">Menú</button></div></header><main id="v11-main"><div id="v11-context-slot"></div><div class="view active" id="dashboard"></div></main>';window.calls=[];window.VC19_WORKSPACE_MODEL={GROUPS:${registry},VIEW_GROUP:${groups}};for(const g of VC19_WORKSPACE_MODEL.GROUPS){for(const id of [g.defaultView,...g.items.map(x=>x[0])]){if(!document.getElementById(id)){const v=document.createElement('section');v.id=id;v.className='view';document.querySelector('main').append(v)}}}window.showView=id=>{calls.push(id);document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===id))};${source}\nreturn true})()`);
 await b.until(`!!document.getElementById('vc17-search-open')`);
 const root=path.resolve(__dirname,'../..'),{readIndexHtml}=require('../../scripts/html-source.mjs'),{STYLE_SOURCES}=require('../../scripts/publication-policy.mjs');
 const styles=[...readIndexHtml(root).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^"]*"/g)].map(m=>fs.readFileSync(path.join(root,STYLE_SOURCES[m[1]]),'utf8'));
 assert.equal(styles.length,35);
 await b.command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await b.evaluate(`(()=>{document.body.classList.add('v11-shell','vc-design-v1');for(const css of ${JSON.stringify(styles)}){const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}window.leakedKeys=[];document.addEventListener('keydown',e=>leakedKeys.push(e.key));return true})()`);
 await b.evaluate(`document.getElementById('vc17-search-open').focus();document.getElementById('vc17-search-open').click();window.input=document.getElementById('vc17-command-input');window.key=(k,options={})=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...options}));window.query=q=>{input.value=q;input.dispatchEvent(new Event('input',{bubbles:true}))};query('calendario')`);
 const state=()=>b.evaluate(`({options:[...document.querySelectorAll('#vc17-command-results button')].map(n=>n.dataset.vc17Link),selected:input.getAttribute('aria-activedescendant'),hidden:document.getElementById('vc17-command').hidden,calls:[...calls],focus:document.activeElement.id})`);
 let s=await state();assert.equal(s.options.length,2);assert.equal(s.focus,'vc17-command-input');assert.ok(s.selected);
 assert.equal(await b.evaluate(`getComputedStyle(document.getElementById(input.getAttribute('aria-activedescendant'))).backgroundColor`),'rgb(54, 124, 225)');
 await b.evaluate(`key('k',{ctrlKey:true});key('Tab')`);assert.equal(await b.evaluate(`document.activeElement.className`),'vc17-command-close');
 await b.evaluate(`key('Tab',{shiftKey:true})`);assert.equal((await state()).focus,'vc17-command-input');assert.equal(await b.evaluate('input.value'),'calendario');
 await b.evaluate(`key('ArrowDown');window.chosen=document.getElementById(input.getAttribute('aria-activedescendant')).dataset.vc17Link;key('Enter')`);s=await state();assert.deepEqual(s.calls,[await b.evaluate('chosen')]);assert.equal(s.hidden,true);
 await b.evaluate(`document.getElementById('vc17-search-open').click();query('zzzzzz');key('Enter')`);s=await state();assert.equal(s.hidden,false);assert.equal(s.calls.length,1);assert.equal(s.selected,null);
 await b.evaluate(`key('Escape')`);s=await state();assert.equal(s.hidden,true);assert.equal(s.focus,'vc17-search-open');assert.deepEqual(await b.evaluate('leakedKeys'),[]);
 }finally{b.close()}
});
