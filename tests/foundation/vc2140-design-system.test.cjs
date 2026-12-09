'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const css=read('src/styles/shell/vc2071-professional-workspaces-unified.css');
const source=read('legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part');
function shell(){
 // Render the actual factory with a minimal document. Do not mount or write data.
 const start=source.indexOf(' function createShell(doc){'),end=source.indexOf(' function initialState()',start);
 assert.ok(start>=0&&end>start);
 const api=require('../../legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part');
 return vm.runInNewContext(source.slice(start,end)+'\ncreateShell({createElement:()=>({})})',{GROUPS:api.GROUPS}).innerHTML;
}
test('canonical tokens match approved prototype, with stable aliases and accessible semantic colors',()=>{
 for(const [key,value] of Object.entries({navy:'#142b46',blue:'#245fb7',ink:'#172a41',bg:'#f3f6fa',surface:'#ffffff',line:'#dbe3eb',success:'#287458','radius':'10px','control':'34px'}))assert.match(css,new RegExp('--vc-ui-'+key+': '+value+';'));
 assert.equal((css.match(/--vc-ui-navy:/g)||[]).length,1);assert.match(css,/--vc17-navy: var\(--vc-ui-navy\)/);
});
test('shared component CSS is explicitly scoped, supports keyboard focus and compact widths',()=>{
 const ast=require('postcss').parse(css);let components=0;
 ast.walkRules(rule=>{if(rule.selector.includes('.vc-ds-')){components++;assert.match(rule.selector,/^body\.v11-shell\.vc-design-v1 /);assert.doesNotMatch(rule.selector,/#scout-match-mode|#v780-video-frame/);}});
 assert.ok(components>=15);assert.match(css,/\.vc-ds-tabs button\[aria-selected="true"\]/);assert.match(css,/\.vc-ds-tabs,\.vc-ds-actions\) button:focus-visible/);assert.match(css,/\.vc-ds-tabs \{gap:var\(--vc-ui-space-3\)/);
});
test('analysis adopts the new header and tabs without version labels or duplicate rotation shortcut',()=>{
 const html=shell();assert.match(html,/class="vc-ds-page-head"/);assert.match(html,/Análisis profesional/);assert.doesNotMatch(html,/VOLLEY COACH PRO|V21\.|vc19310-head|vc193194-main-nav|data-vc19310-space="atlas"/);
 for(const cmd of ['refresh','official','advanced'])assert.equal((html.match(new RegExp('data-vc19310-command="'+cmd+'"','g'))||[]).length,1);
 assert.equal((html.match(/role="tab"/g)||[]).length,5);assert.equal((html.match(/aria-selected="true"/g)||[]).length,1);assert.ok(require('../../legacy-src/workspaces/analytics/191-vc19310-professional-analysis-architecture.js.part').GROUPS.some(g=>g.spaces.includes('atlas')));
 for(const id of ['vc19310-match-label','vc19310-sample','vc193194-current-rally','vc19310-body'])assert.ok(html.includes('id="'+id+'"'));
});
test('stylesheet audit reverses only exact approved design changes',()=>{
 const {designStyle}=require('../../test-audit/fixtures/dv229-historical.cjs');assert.notEqual(designStyle(css),css);assert.throws(()=>designStyle(css.replace('--vc-ui-blue: #245fb7','--vc-ui-blue: #000000')),/Unexpected change/);
});
