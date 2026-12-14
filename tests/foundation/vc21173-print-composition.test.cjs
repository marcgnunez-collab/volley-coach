'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {browserSource,fixture}=require('../../test-audit/fixtures/vc21170-report-harness.cjs');
const source=browserSource(),plain=v=>JSON.parse(JSON.stringify(v));
function setup(){let raw=null;const store={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};const ctx=vm.createContext({window:{fixture:fixture()},store});vm.runInContext(source+'\n;globalThis.model=v21173CompositionModel(store);globalThis.render=v21173CompositionHTML;',ctx);return {model:ctx.model,render:ctx.render,raw:()=>raw,corrupt:v=>raw=v};}
const text={type:'text',text:'Informe <script>alert(1)</script>',font:'Arial',color:'#15304e',size:14,align:'left',bold:false,italic:false,underline:false};
const report={type:'report',kind:'p2',sets:[2,2],page:1,label:'P2'};
test('blank A4 page and deterministic non-overlapping placement, integer mm geometry',()=>{const {model:m}=setup();let d=m.empty();assert.deepEqual(plain(m.dimensions(d.orientation)),{w:210,h:297});d=m.add(d,text);d=m.add(d,report);assert.equal(d.blocks.length,2);assert.deepEqual(plain(d.blocks[1].sets),[2]);assert.equal(d.blocks[0].x,8);assert.ok(d.blocks[1].y>=d.blocks[0].y+d.blocks[0].h);assert.equal(m.empty().blocks.length,0);});
test('overlap, bounds, invalid geometry and orientation rejected without mutation',()=>{const {model:m}=setup();const d=m.add(m.add(m.empty(),text),report),before=JSON.stringify(d);for(const patch of [{x:7},{w:500},{y:8},{h:0},{x:8.1},{w:NaN}])assert.throws(()=>m.edit(d,2,patch));assert.throws(()=>m.validate({...d,orientation:'invalid'}));assert.equal(JSON.stringify(d),before);const moved=m.edit(d,2,{y:40,w:100,h:90});assert.equal(moved.blocks[1].y,40);assert.equal(m.remove(moved,1).blocks.length,1);assert.throws(()=>m.remove(d,99));});
test('landscape bounds, unique IDs, bounded elements and text styles',()=>{const {model:m}=setup();let d=m.validate({...m.empty(),orientation:'landscape'});assert.deepEqual(plain(m.dimensions(d.orientation)),{w:297,h:210});d=m.add(d,text);for(const patch of [{font:'x; color:red'},{color:'red'},{size:99},{bold:'yes'},{text:'a'.repeat(501)}])assert.throws(()=>m.edit(d,1,patch));assert.throws(()=>m.validate({...d,blocks:[d.blocks[0],d.blocks[0]]}));assert.throws(()=>m.add(d,{...report,page:0}));assert.throws(()=>m.add(d,{...report,sets:[]}));});
test('saved layouts store only definitions, explicit overwrite and corruption protection',()=>{const {model:m,raw,corrupt}=setup();const d=m.add(m.empty(),{...report,html:'not stored',matchId:71});m.save(' Informe ',d);assert.doesNotMatch(raw(),/not stored|matchId/);const before=raw();assert.throws(()=>m.save('informe',d));assert.equal(raw(),before);m.save('Informe',m.empty(),true);assert.equal(m.read()[0].layout.blocks.length,0);m.drop('Informe');assert.equal(m.read().length,0);for(const bad of ['{','{"schema":2,"items":[]}']){corrupt(bad);assert.throws(()=>m.save('X',d));assert.equal(raw(),bad);}});
test('composition export escapes text, uses real A4 orientation and fits report without cropping',()=>{const {model:m,render}=setup();const d=m.add(m.add({...m.empty(),orientation:'landscape'},text),report);const content=new Map([[2,{markup:'<div class="v757-report">P2</div>',height:900}]]);const html=render(d,content);assert.match(html,/data-orientation="landscape"/);assert.match(html,/width:297mm;height:210mm/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/transform:scale\(/);assert.doesNotMatch(html,/<span class="vc173-grab"/);assert.match(render(d,content,true),/<span class="vc173-grab"/);assert.throws(()=>render(d,new Map()));});
test('print workspace has one owner and scouting retains the unchanged historical size limit',async()=>{
 const root=require('node:path').resolve(__dirname,'../..'),read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(root,name);
 const core=read('021-core-scouting-v150-monolithic.js'),pdf=read('011-v5115-pdf-rosters-script.js');
 assert.ok(Buffer.byteLength(core)<=669627);
 assert.doesNotMatch(core,/function v21173CompositionModel\(|function v21172Library\(/);
 assert.equal((pdf.match(/function v21173CompositionModel\(/g)||[]).length,1);
 assert.equal((pdf.match(/function v21172Library\(/g)||[]).length,1);
 assert.match(core,/return workspace\.open\(id,\{/);
 const {stripReportLayout}=await import('../../scripts/generate-report-video-adapters.mjs');
 const published=stripReportLayout(pdf,read('src/features/reports/match-report-layout.mjs'));
 assert.match(published,/window\.VC_PRINT_WORKSPACE_21173=Object\.freeze/);
 assert.doesNotMatch(published,/window\.VC_SCOUT_REPORT_LAYOUT_2078=/);
});
