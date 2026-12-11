'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const css=read('src/styles/shell/vc2071-professional-workspaces-unified.css');
const training=require('../../legacy-src/workspaces/training/145-vc1710-training-workspace.js.part');
const model=require('../../legacy-src/workspaces/app/170-vc1900-unified-workflow.js.part');
test('all five training routes exist in the canonical shell and the native fallback remains intact',()=>{
 const routes=model.GROUPS.find(g=>g.id==='training').items.map(x=>x[0]);assert.deepEqual(new Set(routes),new Set(training.ALL_VIEWS));
 const rules=[];require('postcss').parse(css).walkRules(r=>{if(r.selector.includes(':has(#vc17-context')&&r.selector.includes('#vc1710-workspace'))rules.push(r)});
 assert.equal(rules.length,2);for(const r of rules){for(const id of routes)assert.ok(r.selector.includes('data-vc17-link="'+id+'"'));assert.ok(r.selector.includes('#vc17-context:not([hidden])'));}
 const html=training.markup();assert.match(html,/data-vc1710-mode/);assert.match(html,/data-vc1710-subnav/);for(const id of ['date','minutes','exercises','objective'])assert.match(html,new RegExp('data-vc1710-'+id));assert.doesNotMatch(html,/TRAINING WORKSPACE · V/);
});
test('match centre keeps one new-match button and the original workflow actions',()=>{
 const js=read('legacy-src/workspaces/match/165-vc1851-match-center-pro.js.part');assert.equal((js.match(/data-vc1851-action="new-match"/g)||[]).length,1);for(const action of ['calendar','hero-main','hero-prepare','new-scout','recovery','video','analysis'])assert.ok(js.includes('data-vc1851-action="'+action+'"'));
});
test('V5 changes stay inside the named workspace presentation owners',()=>{
 const start=css.indexOf('/* V21.4.5 · V5 workspaces.');assert.ok(start>0);const tail=css.slice(start+1),next=tail.search(/\/\* V\d+\.\d+\.\d+ ·/),section=next<0?css.slice(start):css.slice(start,start+1+next);const ast=require('postcss').parse(section);ast.walkRules(r=>{for(const selector of r.selectors)assert.match(selector,/^body\.v11-shell\.vc-design-v1/);assert.doesNotMatch(r.selector,/#scout-match-mode|#v780-video-frame/);});
 for(const name of ['#vc1850-home','#vc1851-center','#vc1710-workspace','#jugadores','#scout-analysis','#scout-video-hub'])assert.ok(section.includes(name));
});
