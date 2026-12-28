'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const compiled=()=>import('../../dist-domain/vc2055-domain-core.mjs');
const read=name=>require('../../test-audit/canonical-analysis-fixture.cjs').readRuntimeSource(require('node:path').resolve(__dirname,'../..'),name);
const copy=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
const fixture=()=>({version:5.8,equiposData:{infantil:{
 sesionActual:[{id:1,nombre:'PASE'}],historial:[{uuid:'H1',ejercicios:[]}],
 planificacion:[],plantillas:[],meta:{notas:'ENTRENO_PRIVADO'},
 jugadores:[{id:1,nombre:'JUGADORA_PRIVADA'}],scoutingMatches:[{id:6,code:'PRIVADO_SCOUT'}]
}}});
function memory(){
 const databases=new Map(),operations=[];
 const factory={open(name,version){
  operations.push({op:'open',version});let aborted=false;
  const request={result:null,error:null,onupgradeneeded:null,onerror:null,onsuccess:null,
   transaction:{abort(){aborted=true}}};
  queueMicrotask(()=>{
   let db=databases.get(name),fresh=!db;
   if(!db){
    const stores=new Map();
    db={version:version??1,objectStoreNames:{contains:key=>stores.has(key)},
     createObjectStore(key,{keyPath}){stores.set(key,{keyPath,rows:new Map()})},
     close(){},__stores:stores,
     transaction(names,mode){
      operations.push({op:'transaction',mode});
      const staged=new Map([...stores].map(([name,store])=>[name,{keyPath:store.keyPath,
       rows:new Map([...store.rows].map(([id,data])=>[id,copy(data)]))}]));
      let pending=0,scheduled=false,finished=false,cancelled=false;
      const schedule=()=>{
       if(scheduled)return;scheduled=true;
       setTimeout(()=>{
        scheduled=false;if(cancelled||finished)return;
        if(pending){schedule();return}
        finished=true;
        if(mode==='readwrite')for(const [key,store] of staged)stores.get(key).rows=store.rows;
        tx.oncomplete?.();
       },0);
      };
      const tx={error:null,oncomplete:null,onerror:null,onabort:null,
       abort(){cancelled=true;queueMicrotask(()=>tx.onabort?.())},
       objectStore(name){
        assert.ok(names.includes(name));const store=staged.get(name);
        const get=selector=>{
         pending++;const req={result:undefined,error:null,onsuccess:null,onerror:null};
         queueMicrotask(()=>{req.result=copy(selector());
          try{req.onsuccess?.()}finally{pending--;schedule()}});
         return req;
        };
        return {
         get(id){return get(()=>store.rows.get(id))},
         getAllKeys(){return get(()=>[...store.rows.keys()])},
         put(row){assert.equal(mode,'readwrite');store.rows.set(row[store.keyPath],copy(row));schedule();return {}},
         delete(id){assert.equal(mode,'readwrite');store.rows.delete(id);schedule();return {}}
        };
       }
      };return tx;
     }};
   }
   if(fresh||(version!==undefined&&version>db.version)){
    request.result=db;request.onupgradeneeded?.();
    if(aborted){request.error=Error('AbortError');request.onerror?.();return}
    db.version=version??1;databases.set(name,db);
   }
   request.result=db;request.onsuccess?.();
  });return request;
 },deleteDatabase(){throw Error('La verificación no puede borrar la réplica')}};
 return {databases,factory,operations};
}
function locks(){
 let locked=false;
 const port={request(_name,options,callback){
  assert.equal(options.ifAvailable,true);
  if(locked)return Promise.resolve(callback(null));
  locked=true;return Promise.resolve(callback({name:'exclusive'})).finally(()=>{locked=false});
 }};
 return {port,occupy:()=>port.request('manual',{mode:'exclusive',ifAvailable:true},
  ()=>new Promise(resolve=>{port.release=resolve})),release:()=>port.release?.()};
}
function localStore(raw){
 const data=new Map([['volleyCoachStateV43',raw]]);
 return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}
function view(factory,store,lock){
 const elements={};for(const id of ['vc20572-arm-training','vc20572-pause-training',
  'vc20572-check-training','vc20572-erase-training','vc20573-export-training',
  'vc20574-prepare-training-cold','vc20574-verify-training-cold',
  'vc20574-cancel-training-cold'])elements[id]={disabled:true,events:new Map(),
   addEventListener(t,fn){this.events.set(t,fn)},removeEventListener(t){this.events.delete(t)}};
 for(const id of ['vc20572-training-status','vc20573-export-status',
  'vc20574-training-cold-status'])elements[id]={textContent:''};
 const win={document:{getElementById:id=>elements[id]??null},indexedDB:factory,
  localStorage:store,navigator:{locks:lock},crypto:webcrypto,confirm:()=>true,
  addEventListener(){},removeEventListener(){}};
 return {win,elements};
}

test('V20.5.74 pure planning dates and weekday use local calendar, never UTC conversion',async()=>{
 const mod=await compiled();
 for(const iso of ['2026-11-23T22:30:00','2026-03-29T01:30:00','2026-10-25T02:30:00']){
  const d=new Date(iso),start=mod.startOfTrainingWeek(d);
  assert.equal(start.getDay(),1);assert.equal(start.getHours(),0);
  assert.equal(mod.formatTrainingLocalDate(d).length,10);
  assert.equal(d.getTime(),new Date(iso).getTime(),'pure logic never changes its date argument');
 }
 assert.equal(mod.formatTrainingLocalDate(new Date(2026,0,1)),'2026-01-01');
});

test('legacy planning calls TypeScript bridge for dates, weeks and all plan status priorities',async()=>{
 const mod=await compiled(),source=read('002-core-training-v150-monolithic.js');
 const fragments=[['function fechaLocalISO(', 'let equipoActivo='],
  ['function minutosListaEjercicios(', 'function fundamentosConMinutos('],
  ['function lunesDeSemana(', 'function isoDate('],
  ['function estadoPlanificacion(', 'function editarEntrenamientoPlanificacion(']];
 const ctx={window:{},meta:{planificacionId:42},Date};
 for(const [start,end] of fragments){const a=source.indexOf(start),b=source.indexOf(end,a);
  assert.ok(a>0&&b>a);vm.runInNewContext(source.slice(a,b),ctx)}
 const plans=[{id:42,fecha:'2026-01-01',realizado:true},
  {id:42,fecha:'2026-01-01'},{id:8,historialId:50,fecha:'2027-01-01'},
  {id:8,fecha:'2026-02-01'},{id:8,fecha:'2027-05-01'}];
 const before=plans.map(plan=>JSON.stringify(ctx.estadoPlanificacion(plan,'2026-11-26')));
 const bridge=mod.installTrainingPlanningBridge(ctx.window);
 assert.equal(bridge.VERSION,'20.5.74');assert.equal(bridge.pureOnly,true);
 const after=plans.map(plan=>JSON.stringify(ctx.estadoPlanificacion(plan,'2026-11-26')));
 assert.deepEqual(after,before);
 assert.deepEqual(after,plans.map(plan=>JSON.stringify(mod.classifyTrainingPlan(plan,42,'2026-11-26'))));
 assert.equal(ctx.fechaLocalISO(new Date(2026,10,26)),'2026-11-26');
 assert.equal(ctx.lunesDeSemana(new Date(2026,10,26)).getDate(),23);
 for(const exercises of [[],[{tiempo:20},{tiempo:'15'},{tiempo:null}],
  [{tiempo:0},{tiempo:'no válido'},{tiempo:-2}]]){
  assert.equal(ctx.minutosListaEjercicios(exercises),mod.totalTrainingMinutes(exercises));
 }
 // A compatible bridge is invoked; this is a real replacement of the read path.
 assert.ok(Object.isFrozen(bridge));
});




test('V20.5.74 release preserves classic writer and exposes only manual read-only cold controls',()=>{
 const pkg=JSON.parse(read('package.json')),html=read('index.html');
 assert.equal(pkg.version,require('../../scripts/retained-legacy-assets.json').updatedIn);
 assert.ok(require('../../scripts/foundation-suites.json').includes('vc20574-training-restructure.test.cjs'));
 assert.ok(html.includes('vc2055-domain-core.mjs?v=20.7.0'));
 assert.ok(read('service-worker.js').includes('training-cold-20.5.74-planning-core'));
 assert.ok(read('src/vc2055-entry.ts').includes('installTrainingPlanningBridge(window)'));
 assert.ok(read('002-core-training-v150-monolithic.js').includes("const APP_STORAGE_KEY='volleyCoachStateV43';"));
 assert.ok(read('002-core-training-v150-monolithic.js').includes('window.VC_TRAINING_PLANNING_20574'));
 assert.ok(read('021-core-scouting-v150-monolithic.js').includes('function'));
});
