'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {launch}=require('../e2e/chromium.cjs');
const {readIndexHtml}=require('../../scripts/html-source.mjs');
const {STYLE_SOURCES}=require('../../scripts/publication-policy.mjs');
const styles=[...readIndexHtml(process.cwd()).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^\"]*"/g)].map(m=>fs.readFileSync(STYLE_SOURCES[m[1]],'utf8'));
async function mount(b){
 const engine=fs.readFileSync('src/features/scouting/engine/code-extensions.mjs','utf8').replace(/\bexport function /g,'function ');
 const panel=fs.readFileSync('src/features/scouting/workspace/code-extensions-panel.mjs','utf8').replace(/^import[^\n]*\n/,'').replace(/\bexport function /g,'function ');
 await b.command('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false});
 await b.evaluate(`(()=>{document.body.className='v11-shell vc-design-v1 vc17-shell';document.body.innerHTML='<input id="v800-code" value="a07AH#41B">';for(const css of ${JSON.stringify(styles)}){const s=document.createElement('style');s.textContent=css;document.head.append(s)}
 const input=document.getElementById('v800-code'),m={status:'live',liveRally:{actions:[]}},set={scoreUs:18,scoreOpponent:15};let team='one';window.VC_SCOUT_VIDEO_BRIDGE={getActive:()=>m,getCurrentSet:()=>set,getTeamId:()=>team};window.v680ParseCode=()=>({action:{skill:'A',evaluation:'#'}});
 const el=(tag,text='',attrs={})=>{const n=document.createElement(tag);n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};const button=(text,action,cls='ghost')=>{const b=el('button',text,{type:'button',class:cls});b.addEventListener('click',action);return b};const field=(label,control)=>{const l=el('label',label);l.append(control);return l};const dialog=(id,title)=>{let d=document.getElementById(id);if(d)return d;d=el('dialog','',{id,'aria-label':title});d.style.cssText='color:#eaf3ff;background:#102b42;border:1px solid #52718d;border-radius:10px;padding:18px;width:min(560px,92vw);max-height:85dvh;overflow:auto';document.body.append(d);return d};
 ${engine}\n${panel}\nwindow.assistantFixture={open:()=>openCodeExtensions(window,{input,dialog,el,button,field}),input,m,set,change:(k,v)=>{const s=document.getElementById('vc21711-'+k);s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}))},switchTeam:()=>{team='two'}};assistantFixture.open();return true})()`);
}
test('Chromium: positional assistant uses native options, preserves case, previews edits without changing the match, and fits mobile',{timeout:60000},async()=>{
 const b=await launch();try{await mount(b);const snapshot=()=>b.evaluate(`(()=>{const d=document.getElementById('vc21711-extensions');return {groups:[...d.querySelectorAll('[data-vc-code-group]')].map(n=>n.getAttribute('data-vc-code-group')),side:d.querySelector('[data-vc-code-slot="side"]')?.textContent,subtype:d.querySelector('[data-vc-code-slot="subtype"]')?.textContent,lists:[...d.querySelectorAll('select')].map(n=>n.size),status:document.getElementById('vc21711-extension-status').textContent,width:d.getBoundingClientRect().width,scroll:d.scrollWidth,client:d.clientWidth,input:assistantFixture.input.value,score:assistantFixture.set.scoreUs,actions:assistantFixture.m.liveRally.actions.length}})()`);
 let s=await snapshot();assert.deepEqual(s.groups,['principal','advanced','extended','custom']);assert.equal(s.side,'a');assert.ok(s.lists.every(n=>n>=2));assert.ok(s.width>=850);assert.equal(await b.evaluate(`getComputedStyle(document.querySelector('#vc21711-extensions header')).backgroundColor`),'rgb(28, 44, 64)');
 await b.evaluate(`assistantFixture.change('subtype','H');assistantFixture.change('players','2');assistantFixture.change('special','X');assistantFixture.change('custom','WH12')`);s=await snapshot();assert.equal(s.subtype,'H');assert.match(s.status,/a07AH#~~~41BH2XWH12/);assert.equal(s.input,'a07AH#41B');assert.equal(s.score,18);assert.equal(s.actions,0);
 await b.command('Emulation.setDeviceMetricsOverride',{width:390,height:800,deviceScaleFactor:1,mobile:false});s=await snapshot();assert.ok(s.width<=390&&s.scroll<=s.client+1,JSON.stringify(s));
 await b.evaluate(`document.getElementById('vc21711-apply').click()`);s=await snapshot();assert.equal(s.input,'a07AH#~~~41BH2XWH12');assert.equal(s.score,18);assert.equal(s.actions,0);
 await b.evaluate(`assistantFixture.open();assistantFixture.switchTeam();document.getElementById('vc21711-apply').click()`);assert.equal(await b.evaluate(`document.getElementById('vc21711-apply').disabled`),true);
 }finally{b.close()}
});
