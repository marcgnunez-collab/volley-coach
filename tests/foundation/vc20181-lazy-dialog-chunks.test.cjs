'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{gzipSync}=require('node:zlib');
const {deferDialogs,externalizeDialogMarkup,installLazyDialogs,DIALOG_GROUPS,DEFERRED_DIALOGS}=require('../../scripts/defer-dialogs.mjs');
const root=path.resolve(__dirname,'../..'),source=require('../../scripts/html-source.mjs').readIndexHtml(root);
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
const next=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(group='players'){
 const ids=DIALOG_GROUPS[group],url=`./assets/vc-dialogs-${group}-0123456789abcdef.js`,nodes=new Map(),templates=[],alerts=[],calls=[];
 let view={id:'players'},team='a',settle,fail;
 function makeTemplate(id){
  const content={children:[],get firstElementChild(){return this.children[0];},appendChild(fragment){this.children.push(...fragment.children);fragment.children.length=0;}};
  return {id:'vc-lazy-'+id,tagName:'TEMPLATE',dataset:{vcSrc:url},content,
   set innerHTML(markup){const found=markup.match(/^<div id="([\w-]+)">.*<\/div>$/);this.content.children=found?[{id:found[1],tagName:'DIV',value:'default'}]:[];},
   replaceWith(fragment){nodes.delete(this.id);nodes.set(fragment.firstElementChild.id,fragment.firstElementChild);fragment.children.length=0;}};
 }
 for(const id of ids){const t=makeTemplate(id);templates.push(t);nodes.set(t.id,t);}
 const doc={baseURI:'https://example.test/volley-coach/index.html',getElementById:id=>nodes.get(id)||null,querySelector:()=>view,querySelectorAll:()=>templates.filter(t=>t.dataset.vcSrc&&nodes.has(t.id)),createElement:()=>makeTemplate('staging')};
 const win={document:doc,console:{warn(){}},alert:m=>alerts.push(m)};
 const api=installLazyDialogs(win,url=>{calls.push(url);return new Promise((resolve,reject)=>{settle=resolve;fail=reject;});});
 const payload=Object.fromEntries(ids.map(id=>[id,`<div id="${id}">Test</div>`]));
 return {api,ids,url,nodes,alerts,calls,payload,ctx:()=>team,team:v=>{team=v;},navigate:()=>{view={id:'other'};},resolve:p=>settle({default:p??payload}),reject:()=>fail(Error('offline'))};
}
test('all eight exact dialog bodies move into three fingerprinted modules; no eager script or preload',()=>{
 const eager=deferDialogs(source),out=externalizeDialogMarkup(eager),again=externalizeDialogMarkup(eager);
 assert.equal(out.assets.size,3);assert.deepEqual([...out.assets],[...again.assets]);
 assert.ok(Buffer.byteLength(eager)-Buffer.byteLength(out.html)>8500);
 assert.ok(gzipSync(eager).length-gzipSync(out.html).length>1200);
 let restored=out.html,seen=[];
 for(const [file,code] of out.assets){assert.ok(file.endsWith('-'+digest(code)+'.js'));const payload=JSON.parse(code.slice('export default '.length,-2));
  for(const [id,body] of Object.entries(payload)){seen.push(id);const tag=`<template id="vc-lazy-${id}" data-vc-src="./${file}"></template>`;assert.ok(out.html.includes(tag));assert.ok(!out.html.includes(`<div id="${id}"`));restored=restored.replace(tag,`<template id="vc-lazy-${id}">${body}</template>`);}
  assert.ok(![...out.html.matchAll(/<(?:script|link)\b[^>]*>/gi)].some(m=>m[0].includes(file)));
 }
 assert.deepEqual(seen.sort(),[...DEFERRED_DIALOGS].sort());assert.equal(restored,eager);
 assert.throws(()=>externalizeDialogMarkup(eager.replace('id="vc-lazy-player-form-modal"','id="missing"')),/Missing deferred source/);
});
test('first request loads a group once; last open wins; warm opens preserve identity and are synchronous',async()=>{
 const f=fixture(),[a,b,c]=f.ids,opened=[];
 assert.equal(f.api.mount(a),null);assert.equal(f.calls.length,0);
 assert.equal(f.api.defer(a,()=>opened.push(a),f.ctx),true);assert.equal(f.api.defer(b,()=>opened.push(b),f.ctx),true);
 await next();assert.equal(f.calls.length,1);assert.equal(f.calls[0],'https://example.test/volley-coach/assets/vc-dialogs-players-0123456789abcdef.js');
 f.resolve();await next();assert.deepEqual(opened,[b]);assert.equal(f.nodes.has(a),false);assert.equal(f.nodes.has(b),true);
 const node=f.api.mount(c);assert.ok(node);node.value='edited';assert.equal(f.api.defer(c,()=>opened.push(c),f.ctx),false);assert.equal(f.api.mount(c).value,'edited');assert.equal(f.calls.length,1);
 assert.deepEqual(f.api.diagnostics().loadedGroups,[f.url]);assert.deepEqual(f.alerts,[]);
});
test('stale requests cannot open a dialog after team or view change; content remains ready for later',async()=>{
 for(const change of [f=>f.team('b'),f=>f.navigate()]){
  const f=fixture('training'),id=f.ids[0];let opened=0;
  f.api.defer(id,()=>opened++,f.ctx);await next();change(f);f.resolve();await next();
  assert.equal(opened,0);assert.equal(f.nodes.has(id),false);assert.ok(f.api.mount(id));assert.equal(f.alerts.length,0);
 }
});
test('failed load leaves placeholders intact and allows retry; invalid group does not mount partial content',async()=>{
 const f=fixture('tactical'),id=f.ids[0];let opened=0;
 f.api.defer(id,()=>opened++,f.ctx);await next();f.reject();await next();assert.equal(f.alerts.length,1);assert.equal(f.api.mount(id),null);
 f.api.defer(id,()=>opened++,f.ctx);await next();assert.match(f.calls[1],/\?retry=1$/);f.resolve({...f.payload,[f.ids[1]]:'<div id="wrong">Test</div>'});await next();assert.equal(f.alerts.length,2);assert.equal(f.api.mount(id),null);
 f.api.defer(id,()=>opened++,f.ctx);await next();f.resolve();await next();assert.equal(opened,1);assert.ok(f.api.mount(id));assert.equal(f.calls.length,3);
});
test('Vite emits content-addressed groups and precaches them, with publication byte and placeholder audit',()=>{
 const vite=read('vite.config.mjs'),audit=read('scripts/audit-publication.mjs'),sw=read('service-worker.js');
 assert.match(vite,/production\?externalizeDialogMarkup\(deferred\)\.html:deferred/);
 assert.match(vite,/for\(const \[fileName,source\] of deferred\.assets\)this\.emitFile/);
 assert.match(vite,/for\(const name of deferred\.assets\.keys\(\)\)generated\.push\('\.\/'\+name\)/);
 assert.match(audit,/Deferred dialog module bytes differ/);assert.match(audit,/Deferred dialog placeholders differ/);
 assert.match(sw,/IMMUTABLE_ASSETS/);
});
