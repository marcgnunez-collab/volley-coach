'use strict';
/* V21.27.2 · Con el espacio del navegador lleno se sigue cambiando de equipo y
 * sincronizando, y ninguna copia vieja quita lo que ya estaba en la nube. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const Speed=require('../../237-vc2127-large-club-speed.js'),Journal=require('../../210-vc2011-durable-sync-journal.js'),Merge=require('../../236-vc2127-sync-merge.js');
const casSource=require('../../test-audit/fixtures/production-cas-script.cjs'),policy=require('../../209-vc2001-sync-reliability.js');
const APP='volleyCoachStateV43',LIBRARY='volleyCoachLibraryV1',clone=v=>JSON.parse(JSON.stringify(v));
function disk(limit,entries={}){
 const map=new Map(Object.entries(entries)),used=()=>[...map].reduce((n,[k,v])=>n+k.length+v.length,0);
 return {map,getItem:k=>map.has(k)?map.get(k):null,removeItem:k=>map.delete(k),key:i=>[...map.keys()][i],get length(){return map.size;},
  setItem(k,v){const old=map.get(k);map.set(k,String(v));if(used()>limit){if(old===undefined)map.delete(k);else map.set(k,old);const e=Error('lleno');e.name='QuotaExceededError';throw e;}}};
}
const state=n=>JSON.stringify({bibliotecaCompartida:[{id:1}],equiposData:{infantil:{}},nota:'x'.repeat(n)});
function writer(storage,extra={}){
 const space={full:false,depth:0,compactLibrary:false},full=[];
 const write=Speed.makeRoom((key,raw)=>{storage.setItem(key,raw);return extra.mode||'normal';},{storage,space,onFull:()=>full.push(1)});
 return {write,space,full};
}
test('sin sitio se retira primero la segunda copia de la biblioteca, que ya va en el estado',()=>{
 const storage=disk(1000,{[LIBRARY]:'b'.repeat(400),[APP]:state(100)}),{write,space,full}=writer(storage);
 assert.equal(write(APP,state(600)),'normal');assert.equal(storage.getItem(APP),state(600));
 assert.equal(storage.getItem(LIBRARY),null);assert.deepEqual([space.full,space.compactLibrary,full.length],[false,true,0]);
});
test('si la biblioteca no está dentro del estado no se toca, y si no basta se repone',()=>{
 const only=disk(700,{[LIBRARY]:'b'.repeat(400)}),a=writer(only);
 assert.throws(()=>a.write(APP,'z'.repeat(600)),/lleno/);assert.equal(only.getItem(LIBRARY).length,400);
 const tight=disk(700,{[LIBRARY]:'b'.repeat(400),[APP]:state(10)}),b=writer(tight);
 assert.throws(()=>b.write(APP,state(900)),/lleno/);assert.equal(tight.getItem(LIBRARY).length,400);assert.equal(tight.getItem(APP),state(10));
 assert.equal(b.space.full,true);assert.throws(()=>b.write(APP,state(900)));assert.equal(b.full.length,1,'solo se avisa una vez');
 assert.equal(b.write(APP,state(20)),'normal');assert.equal(b.space.full,false);
});
test('solo dentro de una operación tolerante un disco lleno deja seguir; otros errores nunca se ocultan',()=>{
 const storage=disk(300),{write,space}=writer(storage);space.depth=1;
 assert.equal(write(APP,state(900)),'memoria');space.depth=0;assert.throws(()=>write(APP,state(900)));
 const broken=Speed.makeRoom(()=>{throw Error('integridad');},{storage,space:{full:false,depth:1}});assert.throws(()=>broken(APP,state(1)),/integridad/);
 assert.throws(()=>write('otra','x'.repeat(900)));
});
test('en formato compacto se deja hueco para la sesión y el equipo activo',()=>{
 const storage=disk(70000,{[LIBRARY]:'b'.repeat(30000)}),{write,space}=writer(storage,{mode:'compacto'});
 write(APP,state(20000));assert.equal(space.compactLibrary,true);assert.equal(storage.getItem(LIBRARY),null);assert.equal(storage.getItem('vc_space_probe'),null);
});
test('las copias antiguas se mueven solo si la nueva se relee igual',async()=>{
 const storage=disk(1e6,{volley_recovery_pre_v892:'viejo',volleyCoachTeamsV42:'equipos',otra_app:'ajena'}),kept=new Map();
 const archive={put:async(k,v)=>{if(k!=='volleyCoachTeamsV42')kept.set(k,v);},get:async k=>kept.get(k)};
 assert.equal(await Speed.moveLeftovers({storage,archive}),5);
 assert.deepEqual([...storage.map.keys()].sort(),['otra_app','volleyCoachTeamsV42']);assert.equal(kept.get('volley_recovery_pre_v892'),'viejo');
});
test('el diagnóstico dice qué ocupa sin contenido ni identificadores de cuenta',()=>{
 const text=Speed.report(disk(1e6,{'v1915_baseline_11111111-1111-4111-8111-111111111111':'secreto'.repeat(500)}),{full:true});
 assert.match(text,/^LLENO, 3 KB/);assert.match(text,/v1915_baseline_… 3 KB/);assert.doesNotMatch(text,/secreto|11111111/);
});
const memory=()=>{const map=new Map();return {map,list:async()=>[...map.values()],put:async x=>{map.set(x.id,clone(x));},removeMany:async ids=>ids.forEach(k=>map.delete(k))};};
const club=plans=>({equiposData:{infantil:{planificacion:plans,scoutingMatches:[]}},bibliotecaCompartida:[{id:1}]});
test('diario: una sesión nueva no pisa el borrador que dejó la anterior',async()=>{
 const store=memory();let t=100,id=0;const make=session=>Journal.createJournal({store,session,now:()=>++t,makeId:()=>String(++id)});
 const one=make('uno');await one.prepare({accountId:'A',state:club([{id:1}]),mode:'draft'});await one.prepare({accountId:'A',state:club([{id:2}]),mode:'draft'});assert.equal(store.map.size,1);
 const two=make('dos');await two.prepare({accountId:'A',state:club([{id:3}]),mode:'draft'});assert.equal(store.map.size,2);
 assert.deepEqual((await two.unfinished()).map(x=>JSON.parse(x.stateJson).equiposData.infantil.planificacion[0].id),[2]);
 for(let i=0;i<9;i++)await make('s'+i).prepare({accountId:'A',state:club([{id:10+i}]),mode:'draft'});assert.ok(store.map.size<=4);
});
function engine({saved,drafts,remote,base=null}){
 const local=new Map(),copies=[],store=memory(),d={data:clone(saved),copies,row:{state:clone(remote),updated_at:'2026-12-22T12:00:00.000Z'}};
 const ls={getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)},doc={visibilityState:'visible',addEventListener(){},querySelector:()=>null,getElementById:()=>null};
 const db={from:()=>({select:c=>({eq:()=>({maybeSingle:async()=>({data:c==='updated_at'?{updated_at:d.row.updated_at}:clone(d.row),error:null})})}),
  update:b=>({eq:()=>({eq:(_,s)=>({select:()=>({maybeSingle:async()=>{if(s!==d.row.updated_at)return {data:null,error:null};d.row=clone({state:b.state,updated_at:b.updated_at});return {data:{updated_at:b.updated_at},error:null};}})})})})})};
 const kept=Merge.createBaseStore({tab:'x',owns:()=>true,read:async()=>base,write:async()=>{},setTimer:()=>1,clearTimer(){}}),journal=Journal.createJournal({store});
 let entries=drafts;let raw=JSON.stringify(saved);
 const win={document:doc,dispatchEvent(){},VC_SYNC_200_POLICY:policy,VC_SYNC_2011_JOURNAL:{...journal,takePrevious:async()=>{const x=entries;entries=[];return x;}},VC_SYNC_MERGE:{...Merge,base:kept},vc1531ReadState:JSON.parse,
  VC_V179_SYNC_SAFETY:{backupConflict:async x=>{copies.push(clone(x));},takeBootState:()=>{const x=raw;raw=null;return x;}},aplicarEstadoCloud:s=>{if(d.failApply)throw Error(d.failApply);d.data=clone(s);}};
 vm.runInNewContext(casSource(),{window:win,document:doc,console:{warn(){}},navigator:{onLine:true},Date,CustomEvent:class{},localStorage:ls,sessionStorage:{getItem:()=>null,setItem(){}},cloudClient:db,cloudUser:{id:'club'},cloudApplying:false,estadoLocal:()=>clone(d.data),setCloudUI:(_,t)=>{d.status=t;},alert(){},setTimeout:()=>1,clearTimeout(){},setInterval(){}},{timeout:1000});
 d.api=win.VC_V962_CLOUD_EFFICIENT;return d;
}
const at=n=>new Date(Date.UTC(2026,11,22,10,0,n)).toISOString(),plan=(id,n)=>({id,titulo:'P'+id,updatedAt:at(n)});
const entry=(s,n)=>({accountId:'club',createdAt:Date.parse(at(n)),stateJson:JSON.stringify(s)}),plansOf=s=>s.equiposData.infantil.planificacion.map(p=>p.id).sort((a,b)=>a-b);
test('motor: lo editado cuando no se pudo guardar se recupera del diario y llega a la nube',async()=>{
 const saved={...club([plan(1,1)]),bibliotecaUpdatedAt:at(5)};
 const d=engine({saved,drafts:[entry(club([plan(1,1),plan(2,8)]),9),entry(club([plan(1,1),plan(3,20)]),21)],remote:club([plan(1,1),plan(4,30)])});
 await d.api.sync({reason:'startup',allowWrite:true});
 assert.deepEqual(plansOf(d.data),[1,2,3,4]);assert.deepEqual(plansOf(d.row.state),[1,2,3,4]);assert.equal(d.api.diagnostics().dirty,false);assert.equal(d.copies.length>=2,true);
});
test('motor: un borrador anterior al último guardado no se vuelve a aplicar',async()=>{
 const saved={...club([plan(1,1)]),bibliotecaUpdatedAt:at(30)};
 const d=engine({saved,drafts:[entry(club([plan(1,1),plan(9,8)]),9)],remote:club([plan(1,1)])});
 await d.api.sync({reason:'startup',allowWrite:true});assert.deepEqual(plansOf(d.row.state),[1]);assert.equal(d.copies.length,0);
});
test('motor: un fallo al aplicar dice el motivo y se reintenta solo, sin quedar parado',async()=>{
 const d=engine({saved:club([]),drafts:[],remote:club([plan(1,1)])});d.failApply='Almacenamiento local lleno';
 await d.api.sync({reason:'startup',allowWrite:false,pullOnly:true});
 const x=d.api.diagnostics();assert.match(x.lastSyncError,/Motivo: Almacenamiento local lleno/);assert.ok(x.retryAt>Date.now()+20000);assert.match(d.status,/se reintenta sola/);
 d.failApply='';await d.api.sync({reason:'x',allowWrite:false,pullOnly:true,bypassBackoff:true});assert.deepEqual(plansOf(d.data),[1]);assert.equal(d.api.diagnostics().blockedReason,'');
});
test('una copia vieja del partido abierto no se pone encima de lo que ya combinó la fusión',()=>{
 const src=read('legacy-src/scouting/09-cloud-and-action-registration.js.part'),i=src.indexOf('const v6106ApplyCloudBase='),j=src.indexOf('\n};',i)+3;assert.ok(i>0&&j>i);
 const run=win=>{
  const ctx={v6106SuppressActiveRecovery:false,scoutSession:{scoutingMatches:[{id:7,status:'live',points:1,updatedAt:at(50)}],scoutingActiveId:7},equipoActivo:'infantil',equiposData:{infantil:{}},scoutClone:clone,estadoEquipoVacio:()=>({}),
   scoutV6106Pin(){},guardarEquipoEnMemoria(){},guardarEstadoLocalSinCloud(){},scoutRender(){},programarSubidaCloud(){},localStorage:{getItem:()=>'1'}};
  ctx.scoutActive=()=>ctx.scoutSession.scoutingMatches[0];ctx.window=ctx;Object.assign(ctx,win);ctx.aplicarEstadoCloud=()=>{ctx.scoutSession.scoutingMatches=[{id:7,status:'live',points:4,updatedAt:at(40)}];};
  vm.runInNewContext(src.slice(i,j),ctx);ctx.aplicarEstadoCloud({});return ctx.scoutSession.scoutingMatches[0].points;
 };
 assert.equal(run({VC_SYNC_RECEIVING_CLOUD:true,VC_SYNC_MERGE:{}}),4,'los 4 puntos de la nube se conservan');
 assert.equal(run({VC_SYNC_RECEIVING_CLOUD:true}),1,'sin fusión automática se mantiene la protección antigua');
});
test('el estado con el que se abrió se lee antes de que la app pueda guardar',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(root),pos=n=>html.search(new RegExp('<script[^>]*src="\\./'+n));
 assert.ok(pos('154-vc1790')>0&&pos('154-vc1790')<pos('002-core-training'));
 assert.match(read('225-vc2033-complete-live-sync.js'),/if\(!win\.VC_LOCAL_SPACE\?\.full\)win\.VC_SYNC_MERGE\?\.claim/);
});
