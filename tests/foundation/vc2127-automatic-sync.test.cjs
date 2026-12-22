'use strict';
/* V21.27.0 · Sincronización automática: fusión respecto a la última versión
 * común y motor real (diario, escritor CAS y fusión) con dos dispositivos. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const Merge=require('../../236-vc2127-sync-merge.js');
const Journal=require('../../210-vc2011-durable-sync-journal.js');
const policy=require('../../209-vc2001-sync-reliability.js');
const casSource=require('../../test-audit/fixtures/production-cas-script.cjs');
const clone=v=>JSON.parse(JSON.stringify(v));
const T=n=>new Date(Date.UTC(2026,11,22,10,0,n)).toISOString();
const club=(over={})=>({version:15.23,equiposData:{infantil:{planificacion:[],historial:[],jugadores:[],scoutingMatches:[],...over}},updatedAt:T(0)});
const team=s=>s.equiposData.infantil;
const plan=(id,over={})=>({id,titulo:'Plan '+id,updatedAt:T(1),...over});
const rally=(id,over={})=>({id,winner:'us',actions:[{id:id*10,skill:'A'}],...over});
const match=(rallies,over={})=>({id:7,opponent:'Rival',updatedAt:T(1),currentSet:1,sets:[{number:1,scoreUs:rallies.length,scoreOpponent:0,rallies}],...over});
const same=s=>({local:clone(s),remote:clone(s)});
const merge=(base,l,r)=>Merge.mergeStates(base&&same(base),l,r);

test('cambios distintos en dos dispositivos se suman sin conflicto',()=>{
 const base=club({planificacion:[plan(1)],scoutingMatches:[match([rally(1)])]});
 const l=clone(base),r=clone(base);
 team(l).planificacion.push(plan(2));team(r).scoutingMatches=[match([rally(1),rally(2)],{updatedAt:T(5)})];
 const {state,clashes}=merge(base,l,r);
 assert.deepEqual(clashes,[]);
 assert.deepEqual(team(state).planificacion.map(p=>p.id),[1,2]);
 assert.equal(team(state).scoutingMatches[0].sets[0].rallies.length,2);
});
test('campos distintos del mismo registro se conservan los dos',()=>{
 const base=club({planificacion:[plan(1,{notas:'',lugar:''})]}),l=clone(base),r=clone(base);
 team(l).planificacion[0].notas='desde el portátil';team(r).planificacion[0].lugar='Pabellón';
 const {state,clashes}=merge(base,l,r);
 assert.deepEqual(clashes,[]);
 assert.equal(team(state).planificacion[0].notas,'desde el portátil');
 assert.equal(team(state).planificacion[0].lugar,'Pabellón');
});
test('el mismo dato cambiado en los dos: gana la edición más reciente y se avisa para guardar copias',()=>{
 const base=club({planificacion:[plan(1)]}),l=clone(base),r=clone(base);
 Object.assign(team(l).planificacion[0],{titulo:'Portátil',updatedAt:T(5)});
 Object.assign(team(r).planificacion[0],{titulo:'iPhone',updatedAt:T(9)});
 for(const [a,b] of [[l,r],[r,l]]){
  const {state,clashes}=merge(base,a,b);
  assert.equal(team(state).planificacion[0].titulo,'iPhone');assert.ok(clashes.length>0);
 }
});
test('deshacer y borrar se respetan; una edición posterior al borrado sobrevive',()=>{
 const base=club({planificacion:[plan(1)],scoutingMatches:[match([rally(1),rally(2)])]});
 const undone=clone(base);team(undone).scoutingMatches=[match([rally(1)],{updatedAt:T(4)})];
 assert.equal(team(merge(base,clone(base),undone).state).scoutingMatches[0].sets[0].rallies.length,1);
 const removed=clone(base);team(removed).planificacion=[];team(removed).v953DeletedPlanIds=[{id:1,at:Date.parse(T(6))}];
 assert.equal(team(merge(base,clone(base),removed).state).planificacion.length,0);
 const edited=clone(base);Object.assign(team(edited).planificacion[0],{titulo:'Nuevo',updatedAt:T(9)});
 assert.equal(team(merge(base,edited,removed).state).planificacion[0].titulo,'Nuevo');
});
test('un registro que falta sin marca de borrado nunca se elimina',()=>{
 const base=club({planificacion:[plan(1),plan(2)],jugadores:[{id:4,name:'Ana'}]}),r=clone(base);
 team(r).planificacion=[plan(1)];team(r).jugadores=[];
 const l=clone(base);team(l).planificacion.push(plan(3));team(l).jugadores.push({id:5,name:'Eva'});
 const {state}=merge(base,l,r);
 assert.deepEqual(team(state).planificacion.map(p=>p.id),[1,2,3]);
 assert.deepEqual(team(state).jugadores.map(p=>p.id),[4,5]);
});
test('el mismo set anotado por separado se conserva entero de un lado, con marcador coherente',()=>{
 const base=club({scoutingMatches:[match([rally(1)])]}),l=clone(base),r=clone(base);
 team(l).scoutingMatches=[match([rally(1),rally(2),rally(3)],{updatedAt:T(3)})];
 team(r).scoutingMatches=[match([rally(1),rally(4)],{updatedAt:T(9),notes:'nota'})];
 const {state,clashes}=merge(base,l,r),set=team(state).scoutingMatches[0].sets[0];
 assert.ok(clashes.length>0);
 assert.deepEqual(set.rallies.map(x=>x.id),[1,2,3]);assert.equal(set.scoreUs,3);
 assert.equal(team(state).scoutingMatches[0].notes,'nota');
});
test('sin versión común nada escrito se pierde y un dato vacío no borra otro',()=>{
 const l=club({planificacion:[plan(1,{notas:'texto',updatedAt:T(1)})]}),r=club({planificacion:[plan(1,{notas:'',updatedAt:T(9)}),plan(2)]});
 const {state}=merge(null,l,r);
 assert.equal(team(state).planificacion.find(p=>p.id===1).notas,'texto');
 assert.equal(team(state).planificacion.length,2);
});
test('cada dispositivo mantiene su partido abierto y eso no cuenta como cambio',()=>{
 const a=club({scoutingMatches:[match([]),{...match([]),id:8}],scoutingActiveId:7}),b=clone(a);team(b).scoutingActiveId=8;
 assert.equal(Merge.sameContent(a,b),true);
 assert.equal(team(merge(a,a,b).state).scoutingActiveId,7);
});
test('lo combinado y aún sin subir no se da por común: la siguiente versión no lo borra',()=>{
 const base=club({planificacion:[plan(1)]}),l=clone(base),r1=clone(base);
 team(l).planificacion.push(plan(2));team(l).planificacion[0].notas='mía';team(r1).planificacion.push(plan(3));
 const first=merge(base,l,r1).state;
 const common={remote:clone(r1),local:Merge.commonLocal(first,clone(first),r1)};
 assert.deepEqual(team(common.local).planificacion.map(p=>p.id),[1,3]);
 const r2=clone(r1);team(r2).planificacion.push(plan(4));team(r2).planificacion[0].lugar='Pista 2';
 const {state,clashes}=Merge.mergeStates(common,first,r2);
 assert.deepEqual(clashes,[]);
 assert.deepEqual(team(state).planificacion.map(p=>p.id).sort(),[1,2,3,4]);
 assert.equal(team(state).planificacion[0].notas,'mía');assert.equal(team(state).planificacion[0].lugar,'Pista 2');
});
test('la normalización propia de un dispositivo no se confunde con una edición',()=>{
 const remote=club({planificacion:[plan(1)]}),incoming=clone(remote),after=clone(remote);
 team(after).planificacion[0].fase='competición';
 const local=Merge.commonLocal(incoming,after,remote);assert.equal(team(local).planificacion[0].fase,'competición');
 const r=clone(remote);Object.assign(team(r).planificacion[0],{fase:'pretemporada',updatedAt:T(9)});
 const {state,clashes}=Merge.mergeStates({local,remote},after,r);
 assert.deepEqual(clashes,[]);assert.equal(team(state).planificacion[0].fase,'pretemporada');
});
test('la versión común de otra pestaña se descarta',async()=>{
 const saved=new Map(),io={read:async a=>saved.get(a),write:async e=>{saved.set(e.account,clone(e));},setTimer:()=>1,clearTimer(){}};
 const one=Merge.createBaseStore({...io,tab:'t1'});one.set('A','s1',club(),club());await one.flush();
 assert.equal(await Merge.createBaseStore({...io,tab:'t2'}).load('A'),null);
 assert.equal((await Merge.createBaseStore({...io,tab:'t2',owns:o=>o==='t1'}).load('A')).stamp,'s1');
});

/* Motor real: una nube con compare-and-set y dispositivos independientes. */
function cloud(){
 const db={row:null,writes:0,fullReads:0,beforeWrite:null};
 const write=async(body,ok)=>{if(db.beforeWrite){const f=db.beforeWrite;db.beforeWrite=null;await f();}
  db.writes++;if(!ok())return {data:null,error:null};db.row=clone({state:body.state,updated_at:body.updated_at});return {data:{updated_at:body.updated_at},error:null};};
 db.client={from:()=>({
  select:columns=>({eq:()=>({maybeSingle:async()=>{if(columns==='updated_at')return {data:db.row&&{updated_at:db.row.updated_at},error:null};db.fullReads++;return {data:db.row&&clone(db.row),error:null};}})}),
  insert:body=>({select:()=>({maybeSingle:()=>write(body,()=>!db.row)})}),
  update:body=>({eq:()=>({eq:(_,stamp)=>({select:()=>({maybeSingle:()=>write(body,()=>db.row?.updated_at===stamp)})})})})
 })};
 return db;
}
function device(db,{data=club(),local=new Map(),copies=[],drafts=new Map()}={}){
 const d={data:clone(data),copies,drafts,announced:[]};let id=0,clock=100;
 const ls={getItem:k=>local.has(k)?local.get(k):null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)};
 d.journal=Journal.createJournal({now:()=>++clock,makeId:()=>String(++id),store:{list:async()=>[...drafts.values()],put:async x=>{drafts.set(x.id,clone(x));},removeMany:async ids=>ids.forEach(x=>drafts.delete(x))}});
 const saved=new Map(),base=Merge.createBaseStore({tab:'x',read:async a=>saved.get(a),write:async e=>{saved.set(e.account,e);},setTimer:()=>1,clearTimer(){}});
 const doc={visibilityState:'visible',addEventListener(){},querySelector:()=>null,getElementById:()=>null};
 const win=d.win={document:doc,dispatchEvent(){},VC_SYNC_200_POLICY:policy,VC_SYNC_2011_JOURNAL:d.journal,
  VC_SYNC_MERGE:{mergeStates:Merge.mergeStates,commonLocal:Merge.commonLocal,sameContent:Merge.sameContent,keepDeviceView:Merge.keepDeviceView,base},
  VC_V179_SYNC_SAFETY:{backupConflict:async x=>{copies.push(clone(x));}},
  VC_DEVICE_SYNC:{notifyWorkspaceChanged:x=>d.announced.push(x.stamp)},aplicarEstadoCloud:s=>{d.data=clone(s);}};
 vm.runInNewContext(casSource(),{window:win,document:doc,console:{warn(){}},navigator:{onLine:true},Date,CustomEvent:class{},localStorage:ls,
  sessionStorage:{getItem:()=>null,setItem(){}},cloudClient:db.client,cloudUser:{id:'club'},cloudApplying:false,estadoLocal:()=>clone(d.data),setCloudUI(){},alert(){},
  setTimeout:()=>1,clearTimeout(){},setInterval(){}},{timeout:1000});
 d.api=win.VC_V962_CLOUD_EFFICIENT;d.local=local;
 d.edit=f=>{f(team(d.data));d.api.markDirty('test');};
 d.push=()=>d.api.sync({reason:'dirty:test',allowWrite:true});
 d.pull=stamp=>d.api.sync({reason:'v138-db-change',allowWrite:false,pullOnly:true,announcedStamp:stamp});
 return d;
}
async function pair(data=club()){const db=cloud(),a=device(db,{data});a.api.markDirty('seed');await a.push();const b=device(db);await b.pull();return {db,a,b};}
const ids=d=>team(d.data).planificacion.map(p=>p.id).sort((x,y)=>x-y);

test('motor: un cambio llega con una sola subida y una sola descarga, y el receptor no reenvía nada',async()=>{
 const {db,a,b}=await pair();db.writes=0;db.fullReads=0;
 a.edit(t=>t.planificacion.push(plan(1)));await a.push();
 assert.equal(await b.pull(db.row.updated_at),true);
 assert.deepEqual(ids(b),[1]);assert.deepEqual([db.writes,db.fullReads],[1,1]);
 await b.push();await a.pull(db.row.updated_at);
 assert.deepEqual([db.writes,db.fullReads],[1,1]);
 assert.equal(b.api.diagnostics().dirty,false);assert.equal(a.api.diagnostics().blockedReason||'','');
});
test('motor: ediciones a la vez se combinan solas, sin bloqueo ni revisión',async()=>{
 const {db,a,b}=await pair();
 a.edit(t=>t.planificacion.push(plan(1)));b.edit(t=>t.planificacion.push(plan(2)));
 await a.push();await b.push();await a.pull(db.row.updated_at);
 assert.deepEqual(ids(a),[1,2]);assert.deepEqual(ids(b),[1,2]);
 for(const d of [a,b]){const x=d.api.diagnostics();assert.equal(x.dirty,false);assert.equal(x.blockedReason||'','');assert.equal(d.copies.length,0);}
});
test('motor: varias versiones ajenas seguidas no borran lo que aún no se ha subido',async()=>{
 const {db,a,b}=await pair();
 b.edit(t=>t.planificacion.push(plan(50)));
 a.edit(t=>t.planificacion.push(plan(1)));await a.push();await b.pull(db.row.updated_at);
 a.edit(t=>t.planificacion.push(plan(2)));await a.push();await b.pull(db.row.updated_at);
 assert.deepEqual(ids(b),[1,2,50]);assert.equal(b.api.diagnostics().dirty,true);
 // Y otra más justo durante la subida.
 db.beforeWrite=async()=>{a.edit(t=>t.planificacion.push(plan(3)));await a.push();};
 await b.push();await a.pull(db.row.updated_at);
 assert.deepEqual(ids(b),[1,2,3,50]);assert.deepEqual(ids(a),[1,2,3,50]);
 assert.equal(b.api.diagnostics().dirty,false);
});
test('motor: mismo dato en los dos dispositivos guarda ambas versiones y converge',async()=>{
 const {db,a,b}=await pair(club({planificacion:[plan(1)]}));
 a.edit(t=>Object.assign(t.planificacion[0],{titulo:'A',updatedAt:T(5)}));b.edit(t=>Object.assign(t.planificacion[0],{titulo:'B',updatedAt:T(9)}));
 await b.push();await a.push();await b.pull(db.row.updated_at);
 assert.equal(team(a.data).planificacion[0].titulo,'B');assert.equal(team(b.data).planificacion[0].titulo,'B');
 assert.equal(a.copies.length,1);
 assert.equal(team(a.copies[0].localState).planificacion[0].titulo,'A');assert.equal(team(a.copies[0].remoteState).planificacion[0].titulo,'B');
});
test('motor: una copia huérfana del diario se comprueba con la nube en vez de bloquear',async()=>{
 const {db,a}=await pair(club({planificacion:[plan(1)]}));
 await a.journal.prepare({accountId:'club',revision:1,state:a.data,mode:'draft'});
 await assert.rejects(()=>a.journal.guardCleanPull('club',false),e=>e.code==='VC2011_ORPHAN');
 const again=device(db,{data:a.data,local:a.local,drafts:a.drafts});
 await again.push();const x=again.api.diagnostics();
 assert.equal(x.blockedReason||'','');assert.equal(x.dirty,false);assert.equal(again.drafts.size,0);
 again.edit(t=>t.planificacion.push(plan(2)));await again.push();
 assert.equal(db.row.state.equiposData.infantil.planificacion.length,2);
});
test('diario: el borrador tardío se descarta y las copias viejas no impiden subir',async()=>{
 const drafts=new Map();let t=1,id=0;
 const j=Journal.createJournal({now:()=>++t,makeId:()=>String(++id),store:{list:async()=>[...drafts.values()],put:async x=>{drafts.set(x.id,x);},removeMany:async x=>x.forEach(k=>drafts.delete(k))}});
 assert.equal((await j.prepare({accountId:'A',state:club(),mode:'draft',stillNeeded:()=>false})).skipped,true);assert.equal(drafts.size,0);
 let last;for(let i=1;i<=30;i++)last=await j.prepare({accountId:'A',revision:i,state:club({planificacion:[plan(i)]})});
 assert.ok(drafts.has(last.id));assert.ok(drafts.size<=16);
 await j.acknowledge({accountId:'A',id:last.id,settled:true});assert.equal(drafts.size,0);
});
test('la aplicación carga la fusión antes del escritor y la guarda para uso sin conexión',()=>{
 const html=require('../../scripts/html-source.mjs').readIndexHtml(root),sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
 assert.ok(html.indexOf('id="vc2127-sync-merge"')>0&&html.indexOf('id="vc2127-sync-merge"')<html.indexOf('id="v962-cloud-efficient-runtime"'));
 assert.ok(sw.includes("'./236-vc2127-sync-merge.js'"));
 assert.doesNotMatch(fs.readFileSync(path.join(root,'236-vc2127-sync-merge.js'),'utf8'),/\.from\(|\.upsert\(|fetch\(/);
});
