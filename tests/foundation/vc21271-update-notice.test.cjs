'use strict';
/* V21.27.1 · Una pestaña abierta se entera pronto de que hay versión nueva, el
 * estado de nube no tapa errores y el botón antiguo de elecciones no reaparece. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const guard=read('inline-v20746-08-vc59-pwa-update-guard.js');
const MIN=60000;
async function tab({controller=true,active=true,extra={}}={}){
 const on={window:{},document:{},sw:{}},listen=k=>(type,fn)=>{(on[k][type]||=[]).push(fn)};
 const fire=(k,type)=>(on[k][type]||[]).forEach(fn=>fn({}));
 const state={now:1e12,updates:0,reloads:0,asked:[],answer:false,notices:[],timers:[]};
 const element=()=>({style:{},setAttribute(){},append(...c){this.children=c},addEventListener(t,fn){this[t]=fn}});
 const note={textContent:'Nube'};
 const document={visibilityState:'visible',documentElement:{dataset:{}},createElement:element,addEventListener:listen('document'),body:{appendChild:n=>state.notices.push(n)},
  getElementById:id=>id==='core-training-v150-monolithic'?{getAttribute:()=>'./002-core-training-v150-monolithic.js?v=20.7.6&rev=21.27.1'}:null,
  querySelector:s=>s==='.v962-cloud-note'?note:null};
 const navigator={onLine:true,serviceWorker:{controller:controller?{}:null,addEventListener:listen('sw'),
  register:async()=>({active:active?{}:null,update:async()=>{state.updates++}})}};
 const window={addEventListener:listen('window'),confirm:m=>{state.asked.push(m);return state.answer},...extra};
 const context={window,document,navigator,location:{reload(){state.reloads++}},console,Error,Date:{now:()=>state.now},setInterval:(fn,ms)=>state.timers.push([fn,ms])};
 vm.runInNewContext(guard,context);fire('window','load');await new Promise(r=>setImmediate(r));
 return {state,window,document,navigator,note,fire,press:()=>state.notices[0].children[1].click()};
}
test('volver a la pestaña busca una versión nueva, sin repetir antes de un minuto',async()=>{
 const t=await tab();
 t.fire('document','visibilitychange');assert.equal(t.state.updates,0,'el registro ya acaba de comprobarlo');
 t.state.now+=MIN;t.fire('document','visibilitychange');t.fire('window','focus');assert.equal(t.state.updates,1);
 t.state.now+=MIN;t.document.visibilityState='hidden';t.fire('document','visibilitychange');assert.equal(t.state.updates,1,'oculta no consulta');
 t.document.visibilityState='visible';t.navigator.onLine=false;t.fire('window','focus');assert.equal(t.state.updates,1,'sin red no consulta');
 t.navigator.onLine=true;t.fire('window','online');assert.equal(t.state.updates,2);
});
test('una pestaña siempre a la vista también lo comprueba cada 5 minutos',async()=>{
 const t=await tab();const [fn,ms]=t.state.timers[0];
 assert.equal(ms,5*MIN);t.state.now+=ms;fn();assert.equal(t.state.updates,1);
});
test('el aviso sale una vez, también tras una recarga forzada, y nunca en la primera instalación',async()=>{
 const normal=await tab();normal.fire('sw','controllerchange');normal.fire('sw','controllerchange');assert.equal(normal.state.notices.length,1);
 const forced=await tab({controller:false,active:true});forced.fire('sw','controllerchange');assert.equal(forced.state.notices.length,1);
 const first=await tab({controller:false,active:false});first.fire('sw','controllerchange');assert.equal(first.state.notices.length,0);
 first.fire('sw','controllerchange');assert.equal(first.state.notices.length,1);
});
test('un error de nube o cambios pendientes no frenan la actualización: se guarda y se recarga',async()=>{
 let saved=0;const t=await tab({extra:{VC_V962_CLOUD_EFFICIENT:{diagnostics:()=>({dirty:true,lastSyncError:'x'})},guardarEstadoLocalSinCloud:()=>{saved++;return true}}});
 t.fire('sw','controllerchange');t.press();
 assert.deepEqual([saved,t.state.asked.length,t.state.reloads],[1,0,1]);
});
test('una grabación en marcha o un guardado fallido sí preguntan antes',async()=>{
 for(const extra of [{vcRecordingDiagnostics:()=>({recording:true})},{liveDelayDiagnostics:()=>({running:true})},
  {guardarEstadoLocalSinCloud:()=>false},{guardarEstadoLocalSinCloud:()=>{throw Error('lleno')}}]){
  const t=await tab({extra});t.fire('sw','controllerchange');t.press();
  assert.equal(t.state.asked.length,1);assert.equal(t.state.reloads,0);
  t.state.answer=true;t.press();assert.equal(t.state.reloads,1);
 }
});
test('la pestaña muestra la versión que ejecuta de verdad',async()=>{
 const t=await tab();assert.equal(t.document.documentElement.dataset.vcVersion,'21.27.1');assert.equal(t.note.textContent,'Nube · Versión 21.27.1');
 const version=JSON.parse(read('package.json')).version,html=read('src/app/html/runtime.html');
 assert.ok(new RegExp('id="core-training-v150-monolithic" src="[^"]*rev='+version.replaceAll('.','\\.')+'"').test(html));
 assert.match(read('inline-v20744-52-vc1532-cloud-diagnostics.js'),/versión '\+\(document\.documentElement\.dataset\.vcVersion/);
});
test('«Conectado» no sustituye al último resultado de la nube',async()=>{
 const src=read('inline-v962-cloud-efficient-runtime.js'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>0&&j>i,a);return src.slice(i,j)};
 const shown=[],ctx={cloudUser:{id:'u'},connected:()=>!!ctx.cloudUser,setCloudUI:(k,t)=>shown.push(t)};
 ctx.window=ctx;ctx.actualizarEstadoCloud=async()=>{shown.push('Conectado: a@example.test')};
 vm.runInNewContext(cut('let lastStatus=null;','// Con la fusión automática')+cut('const accountState=','window.v962ForceSync=')+';this.setStatus=setStatus',ctx);
 await ctx.actualizarEstadoCloud();assert.equal(shown.at(-1),'Conectado: a@example.test','sin resultado todavía');
 ctx.setStatus('Nube pendiente · reintento protegido','error');
 await ctx.actualizarEstadoCloud();assert.equal(shown.at(-1),'Nube pendiente · reintento protegido');
 ctx.cloudUser={id:'otra'};await ctx.actualizarEstadoCloud();assert.equal(shown.at(-1),'Conectado: a@example.test','otra cuenta no hereda el aviso');
});
test('con la fusión automática el botón de elecciones antiguas queda oculto desde el arranque',()=>{
 const src=read('173-vc1915-conflicts-recovery.js');
 assert.match(src,/cloudReview\.hidden=!total\|\|!!win\.VC_SYNC_MERGE;/);
});
