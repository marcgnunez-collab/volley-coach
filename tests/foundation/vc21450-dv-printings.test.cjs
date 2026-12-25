// V21.45.0 · DV4 §9.7 (pp. 148–152): match report window, print sequence and print composition.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const pw=()=>import('../../src/features/analytics/dv/print-workspace.mjs');
const mem=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m};};
test('print sequences and print compositions are kept per team',async()=>{
 const p=await pw();const st=mem();const s=p.createSequenceStore(st,'t1');
 assert.match(s.save({name:' ',items:[]}).error,/nombre/);
 const r=s.save({name:'Recepción y zonas',items:[{id:'a'},{id:'b'}]});assert.equal(r.ok,true);
 assert.equal(p.createSequenceStore(st,'t2').list().length,0);assert.equal(s.list()[0].items.length,2);
 const it=s.get(r.item.id);p.moveItem(it.items,1,-1);s.save(it);assert.deepEqual(s.get(it.id).items.map(x=>x.id),['b','a']);
 assert.deepEqual(p.moveItem([1,2],0,-1),[1,2]);s.remove(it.id);assert.equal(s.list().length,0);
 const c=p.createPrintCompositionStore(st,'t1');assert.equal(c.save({name:'Hoja',orientation:'landscape',grid:true,items:[{type:'text',text:'Hola'}]}).ok,true);
 assert.ok(st.m.has('vc21450.print-compositions.t1'));assert.ok(st.m.has('vc21450.print-sequences.t1'));
 st.setItem('vc21450.print-sequences.t1','{bad');assert.deepEqual(s.list(),[]);
});
test('composition items stay on the A4 page in both orientations',async()=>{
 const p=await pw();assert.deepEqual(p.PAGE.portrait,[794,1123]);assert.deepEqual(p.PAGE.landscape,[1123,794]);
 assert.deepEqual(p.clampItem({x:-20,y:2000,w:400,h:300},'portrait'),{x:0,y:823,w:400,h:300});
 assert.deepEqual(p.clampItem({x:1000,y:10,w:5000,h:10},'landscape'),{x:0,y:10,w:1123,h:30});
 assert.deepEqual(p.REPORT_KINDS.map(k=>k[0]),['match','p2','play']);
});
test('workspace menu has the Impresiones group wired to the print centre and the new windows',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../../src/features/analytics/dv/analysis-workspace.mjs'),'utf8');
 for(const id of ['report','p2','playByPlay','printSequence','printComposition'])assert.match(src,new RegExp(`id:'${id}'`));
 assert.match(src,/group:'Impresiones'/);assert.match(src,/scoutOpenMatchReport/);assert.match(src,/vc21170-scope/);assert.match(src,/data-report-set/);
 const v=fs.readFileSync(path.join(__dirname,'../../src/features/analytics/dv/print-workspace.mjs'),'utf8');
 for(const k of ['data-vc21405-seq-print','data-vc21405-saved','data-vc21405-text','data-vc21405-font-ok','nwse-resize'])assert.ok(v.includes(k),k);
});
test('old analysis screens are removed: no legacy bridge, a static sheet or the old video-analysis panel',()=>{
 const w=fs.readFileSync(path.join(__dirname,'../../src/features/analytics/dv/analysis-workspace.mjs'),'utf8');
 assert.doesNotMatch(w,/openLegacy|VC_PRO_ANALYSIS_19310_STATE/);assert.match(w,/function prune\(view\)/);assert.match(w,/function openExporter/);
 assert.equal(fs.readFileSync(path.join(__dirname,'../../src/features/analytics/views/analysis.html'),'utf8').trim(),'<section id="scout-analysis" class="view">\n</section>');
 const v=fs.readFileSync(path.join(__dirname,'../../legacy-src/workspaces/video/119-vc1612-video-analytics.js.part'),'utf8');
 assert.doesNotMatch(v,/host\.id='vc1612-analytics'/);assert.match(v,/tray\.id='vc1612-video-selection'/);assert.match(v,/function openKeys/);
});
