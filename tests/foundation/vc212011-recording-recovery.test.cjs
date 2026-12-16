'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../../107-vc16034-recording-pro.js'),'utf8');
function harness({session={},chunks=[{index:0,blob:new Blob(['abc'])},{index:1,blob:new Blob(['def'])}],active=false,picker=true,cancel=false,failWrite=false,confirm=true}={}){
 const s={id:'rec',filename:'match',mode:'browser',mime:'video/webm',completed:true,bytes:6,chunkCount:2,...session};
 const rows=chunks.map(x=>({...x,key:`rec:${String(x.index).padStart(8,'0')}`}));
 const calls={writes:0,closed:0,aborted:0,downloads:[],names:[],transactions:[],confirms:0};
 const status={textContent:'',style:{}};const diagnostics={active,sessionId:'rec'};
 const db={close(){},transaction(store,mode){calls.transactions.push([store,mode]);return {objectStore(){return {
  get(){const req={};queueMicrotask(()=>{req.result=s;req.onsuccess()});return req;},
  openCursor(range){const req={};let i=0;const selected=rows.filter(x=>range.open?x.key>range.lower:x.key>=range.lower);function next(){queueMicrotask(()=>{const row=selected[i++];req.result=row?{value:row,continue:next}:null;req.onsuccess()});}next();return req;}
 }}}}};
 const window={vcRecordingDiagnostics:()=>diagnostics};
 if(picker)window.showSaveFilePicker=async opts=>{calls.names.push(opts.suggestedName);if(cancel)throw Object.assign(Error('cancel'),{name:'AbortError'});return {createWritable:async()=>({write:async()=>{calls.writes++;if(failWrite)throw Error('write failed')},close:async()=>{calls.closed++},abort:async()=>{calls.aborted++}})}};
 const document={getElementById:id=>id==='vc-rec34'?{}:id==='vc-rec34-status'?status:null,body:{append(){}},createElement:()=>({click(){calls.downloads.push(this.download)},remove(){}})};
 const context={window,document,Blob,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},setTimeout(){},setInterval(){},localStorage:{getItem:()=>null},navigator:{},console,confirm:()=>{calls.confirms++;return confirm},indexedDB:{open(){const req={};queueMicrotask(()=>{req.result=db;req.onsuccess()});return req;}},IDBKeyRange:{bound:(lower,upper,open)=>({lower,upper,open})}};
 vm.runInNewContext(source,context);return {api:window.VC_RECORDING_PRO,calls,status,diagnostics};
}
const run=h=>h.api.export('rec');
test('completed recording exported only with matching committed bytes and count',async()=>{const h=harness();assert.equal(await run(h),true);assert.equal(h.calls.closed,1);assert.equal(h.calls.aborted,0);assert.deepEqual(h.calls.names,['match.webm']);assert.ok(h.calls.transactions.every(x=>x[1]==='readonly'));});
test('active recording never opens the file picker or reads chunks',async()=>{const h=harness({active:true});assert.equal(await run(h),false);assert.equal(h.calls.names.length,0);assert.equal(h.calls.transactions.length,0);assert.match(h.status.textContent,/Finaliza REC/);});
test('truncated tail with continuous indexes aborts output rather than claiming completion',async()=>{const h=harness({chunks:[{index:0,blob:new Blob(['abc'])}]});assert.equal(await run(h),false);assert.equal(h.calls.closed,0);assert.equal(h.calls.aborted,1);assert.match(h.status.textContent,/punto de guardado/);});
test('a gap prevents export and leaves original fragments untouched',async()=>{const h=harness({chunks:[{index:0,blob:new Blob(['abc'])},{index:2,blob:new Blob(['def'])}]});assert.equal(await run(h),false);assert.equal(h.calls.aborted,1);assert.equal(h.calls.closed,0);assert.match(h.status.textContent,/fragmento ausente/);assert.ok(h.calls.transactions.every(x=>x[1]==='readonly'));});
test('incorrect size despite correct fragment count aborts',async()=>{const h=harness({session:{bytes:7}});assert.equal(await run(h),false);assert.equal(h.calls.closed,0);assert.equal(h.calls.aborted,1);});
test('interrupted recording may contain newer committed chunks and is labelled partial',async()=>{const h=harness({session:{completed:false,bytes:3,chunkCount:1}});assert.equal(await run(h),true);assert.deepEqual(h.calls.names,['match_recuperado_parcial.webm']);assert.match(h.status.textContent,/Copia parcial/);assert.equal(h.calls.closed,1);});
test('cancelled recovery does not open a file',async()=>{const h=harness({session:{completed:false},confirm:false});assert.equal(await run(h),false);assert.equal(h.calls.names.length,0);assert.equal(h.calls.writes,0);});
test('a failed writer is aborted and the export lock is released',async()=>{const h=harness({failWrite:true});assert.equal(await run(h),false);assert.equal(h.calls.closed,0);assert.equal(h.calls.aborted,1);assert.equal(h.api.diagnostics().busy,false);});
test('two simultaneous exports cannot acquire two writers',async()=>{const h=harness();assert.deepEqual(await Promise.all([run(h),run(h)]),[true,false]);assert.equal(h.calls.closed,1);});
test('cancelling the file picker leaves the session untouched and releases the lock',async()=>{const h=harness({cancel:true});assert.equal(await run(h),false);assert.equal(h.calls.writes,0);assert.equal(h.api.diagnostics().busy,false);});
test('fallback download is checked before it is offered',async()=>{const h=harness({picker:false,session:{bytes:7}});assert.equal(await run(h),false);assert.deepEqual(h.calls.downloads,[]);const valid=harness({picker:false});assert.equal(await run(valid),true);assert.deepEqual(valid.calls.downloads,['match.webm']);});
test('fallback blocks oversized recordings before reading any fragments',async()=>{const h=harness({picker:false,session:{bytes:281*1024*1024}});assert.equal(await run(h),false);assert.deepEqual(h.calls.downloads,[]);assert.equal(h.calls.transactions.length,1);});
test('fallback also enforces actual cumulative size when metadata is stale',async()=>{class LargeBlob extends Blob{get size(){return 150*1024*1024;}}const h=harness({picker:false,session:{completed:false,bytes:0,chunkCount:0},chunks:[{index:0,blob:new LargeBlob(['a'])},{index:1,blob:new LargeBlob(['b'])}]});assert.equal(await run(h),false);assert.deepEqual(h.calls.downloads,[]);assert.match(h.status.textContent,/límite de exportación/);});
test('zero-byte output is not published',async()=>{const h=harness({session:{bytes:0,chunkCount:1},chunks:[{index:0,blob:new Blob([])}]});assert.equal(await run(h),false);assert.equal(h.calls.closed,0);assert.equal(h.calls.aborted,1);});
test('library labels active and external sessions separately from interrupted local video',async()=>{
 const ts=require('typescript');const typed=fs.readFileSync(path.resolve(__dirname,'../../src/features/video/library-health.ts'),'utf8');const exports={};vm.runInNewContext(ts.transpileModule(typed,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,{exports});
 const nodes=new Map();function element(){return {id:'',dataset:{},children:[],textContent:'',value:'',setAttribute(){},addEventListener(){},appendChild(n){this.children.push(n);if(n.id)nodes.set(n.id,n);return n;},append(n){this.appendChild(n);},replaceChildren(){this.children=[];},set innerHTML(html){for(const m of html.matchAll(/id="([^"]+)"/g)){const n=element();n.id=m[1];nodes.set(n.id,n);}}};}
 for(const id of ['vc183-library-heading','scout-video-hub'])nodes.set(id,element());
 const root={document:{readyState:'complete',getElementById:id=>nodes.get(id),createElement:element},navigator:{},VC_RECORDING_PRO:{list:async()=>[{id:'active',mode:'browser',completed:false},{id:'interrupted',mode:'browser',completed:false},{id:'external',mode:'disk',completed:false}]},vcRecordingDiagnostics:()=>({active:true,sessionId:'active'})};
 assert.equal(exports.mountVideoLibraryHealth(root),true);assert.equal(await root.VC_LIBRARY_HEALTH_1925.refresh(),true);
 assert.match(nodes.get('vc1925-help').textContent,/1 interrumpidas/);const labels=nodes.get('vc1925-select').children.map(n=>n.textContent);assert.match(labels[1],/REC en curso/);assert.match(labels[2],/Interrumpida/);assert.match(labels[3],/Archivo externo sin finalizar/);
});
