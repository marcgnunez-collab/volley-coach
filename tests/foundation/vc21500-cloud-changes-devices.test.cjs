'use strict';
/* V21.50.0 · Varios dispositivos con el motor real: los que envían solo lo que
 * cambia conviven con versiones anteriores y con una nube sin el SQL. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const {cloud,device}=require('./fixtures/sync-devices.cjs');
const postgres=require('./fixtures/temporary-postgres.cjs');
const Merge=require('../../236-vc2127-sync-merge.js');
const load=()=>import('../../src/infrastructure/sync/cloud-changes.mjs');
const clone=v=>JSON.parse(JSON.stringify(v));
const T=n=>new Date(Date.UTC(2026,11,26,10,0,n)).toISOString();
const plan=(id,over={})=>({id,titulo:'Plan '+id,updatedAt:T(1),...over});
const rally=id=>({id,winner:'us',actions:Array.from({length:5},(_,i)=>({id:id*10+i,skill:'A'}))});
const match=(id,n)=>({id,opponent:'Rival '+id,updatedAt:T(1),currentSet:1,sets:[{number:1,scoreUs:n,scoreOpponent:0,rallies:Array.from({length:n},(_,i)=>rally(i+1))}]});
const club=(over={})=>({version:15.23,equiposData:{infantil:{planificacion:[],historial:[],jugadores:[],scoutingMatches:[match(7,60)],...over}},updatedAt:T(0)});
const team=s=>s.equiposData.infantil,ids=d=>team(d.data).planificacion.map(p=>p.id).sort((x,y)=>x-y);
const rallies=s=>team(s).scoutingMatches[0].sets[0].rallies.length;

/* Las mismas funciones que el SQL, en memoria. */
async function installed(){
 const {apply}=await load(),log=new Map();
 return cloud({rpc:(db,name,a)=>{
  if(name==='vc2150_push'){
   if(db.row?.updated_at!==a.p_from)return {conflict:true};
   db.row={state:apply(db.row.state,a.p_patch),updated_at:a.p_to};log.set(a.p_from,{to:a.p_to,patch:a.p_patch});return {stamp:a.p_to};
  }
  const patches=[];let at=a.p_from;
  while(at!==db.row.updated_at){const x=log.get(at);if(!x)return {full:true};patches.push(x.patch);at=x.to;}
  return {stamp:at,patches};
 }});
}
async function fleet(db,{data=club(),modern=2,old=0}={}){
 const {createCloudChanges}=await load(),make=(d,m)=>device(db,{data:d,changes:m?createCloudChanges():null});
 const first=make(data,true);first.api.markDirty('seed');await first.push();
 const all=[first];for(let i=1;i<modern+old;i++){const d=make(club({scoutingMatches:[]}),i<modern);await d.pull();all.push(d);}
 Object.assign(db,{writes:0,fullReads:0,partialWrites:0,partialReads:0});
 return all;
}
const clean=d=>{const x=d.api.diagnostics();assert.equal(x.dirty,false);assert.equal(x.lastSyncError,null);assert.equal(x.blockedReason||'','');};
const agree=(db,...devices)=>{for(const d of devices){clean(d);assert.ok(Merge.sameContent(d.data,db.row.state),'el dispositivo y la nube tienen lo mismo');}};

test('un punto sube y baja como cambio, sin mover el equipo completo',async()=>{
 const db=await installed(),[a,b]=await fleet(db);
 a.edit(t=>t.scoutingMatches[0].sets[0].rallies.push(rally(61)));await a.push();await b.pull(db.row.updated_at);
 assert.equal(rallies(db.row.state),61);agree(db,a,b);
 assert.deepEqual([db.writes,db.fullReads,db.partialWrites,db.partialReads],[0,0,1,1]);
 const x=a.win.VC_CLOUD_CHANGES.diagnostics();assert.ok(x.active&&x.lastBytes<1500&&x.lastFullBytes>5*x.lastBytes);
 assert.match(a.win.VC_CLOUD_CHANGES.report(),/^solo lo que cambia · último envío \d+ KB en lugar de \d+ KB$/);
});
test('sin el SQL en Supabase se sigue enviando la copia completa y no se insiste en cada punto',async()=>{
 const db=cloud();let calls=0;const rpc=db.client.rpc;db.client.rpc=(...x)=>{calls++;return rpc(...x);};
 const [a,b]=await fleet(db);
 for(let i=1;i<=5;i++){a.edit(t=>t.planificacion.push(plan(i)));await a.push();await b.pull(db.row.updated_at);}
 agree(db,a,b);assert.deepEqual([db.writes,db.fullReads],[5,5]);assert.ok(calls<=2,String(calls));
 assert.match(a.win.VC_CLOUD_CHANGES.report(),/falta activar/);
});
test('una versión anterior de la app en otro dispositivo recibe y envía con normalidad',async()=>{
 const db=await installed(),[a,b,old]=await fleet(db,{old:1});
 a.edit(t=>t.planificacion.push(plan(1)));await a.push();await old.pull(db.row.updated_at);assert.deepEqual(ids(old),[1]);
 old.edit(t=>t.planificacion.push(plan(2)));await old.push();
 a.edit(t=>t.planificacion.push(plan(3)));await a.push();
 await b.pull(db.row.updated_at);await old.pull(db.row.updated_at);
 assert.deepEqual(ids(a),[1,2,3]);agree(db,a,b,old);
});
test('dos dispositivos a la vez: nadie pisa lo del otro',async()=>{
 const db=await installed(),[a,b]=await fleet(db);
 b.edit(t=>t.planificacion.push(plan(50)));
 db.beforeWrite=async()=>{a.edit(t=>t.scoutingMatches[0].sets[0].rallies.push(rally(61)));await a.push();};
 await b.push();await a.pull(db.row.updated_at);
 assert.deepEqual(ids(a),[50]);assert.equal(rallies(b.data),61);agree(db,a,b);assert.equal(db.writes+db.fullReads,0);
});
test('se corta la red justo después de guardar: al reintentar ni se duplica ni se pierde',async()=>{
 const db=await installed(),[a,b]=await fleet(db);
 a.edit(t=>t.scoutingMatches[0].sets[0].rallies.push(rally(61)));
 db.afterWrite=()=>{throw new TypeError('Failed to fetch');};
 await a.push();assert.equal(a.api.diagnostics().dirty,true);assert.equal(rallies(db.row.state),61);
 a.edit(t=>t.scoutingMatches[0].sets[0].rallies.push(rally(62)));
 await a.api.forceSync('retry');await b.pull(db.row.updated_at);
 assert.equal(rallies(db.row.state),62);agree(db,a,b);
 assert.equal(db.writes+db.fullReads,0,'un corte de red no pasa a la copia completa');
});
test('un portátil que vuelve con una copia vieja del partido abierto no quita puntos de la nube',async()=>{
 const db=await installed(),[a,b]=await fleet(db);
 b.edit(t=>t.planificacion.push(plan(9))); // Sin red: queda pendiente con el partido de 60 puntos.
 for(let i=61;i<=70;i++){a.edit(t=>t.scoutingMatches[0].sets[0].rallies.push(rally(i)));await a.push();}
 await b.push();await a.pull(db.row.updated_at);
 assert.equal(rallies(db.row.state),70);assert.deepEqual(ids(a),[9]);agree(db,a,b);
});
test('al reabrir la app sigue enviando solo cambios desde la versión común guardada',async()=>{
 const db=await installed(),{createCloudChanges}=await load(),[a,b]=await fleet(db);
 b.edit(t=>t.planificacion.push(plan(1)));await b.push();await b.base.flush();
 a.edit(t=>{});await a.pull(db.row.updated_at);await a.push();a.edit(t=>t.planificacion.push(plan(2)));await a.push();
 const again=device(db,{data:b.data,local:b.local,drafts:b.drafts,saved:b.saved,changes:createCloudChanges()});
 again.edit(t=>t.planificacion.push(plan(3)));await again.push();await a.pull(db.row.updated_at);
 assert.deepEqual(ids(a),[1,2,3]);agree(db,a,again);assert.equal(db.writes+db.fullReads,0);
});
test('si la función del servidor falla, ese mismo envío sale como copia completa',async()=>{
 const db=await installed(),[a,b]=await fleet(db);
 db.failRpc={code:'P0001',message:'vc2150: tramo inexistente'};
 a.edit(t=>t.planificacion.push(plan(1)));await a.push();await b.pull(db.row.updated_at);
 assert.deepEqual(ids(b),[1]);agree(db,a,b);assert.deepEqual([db.writes,db.fullReads],[1,1]);
 assert.match(a.win.VC_CLOUD_CHANGES.diagnostics().reason,/P0001/);
});

/* Sesión larga al azar: tres dispositivos (uno con la versión anterior) editan,
 * se quedan sin red, reabren y coinciden. Nada escrito puede faltar al final. */
async function marathon(db,{steps,seed}){
 const {createCloudChanges}=await load();let x=seed;const next=n=>{x=(x*1103515245+12345)&0x7fffffff;return Math.floor(x/0x7fffffff*n)%n;};
 const devices=await fleet(db,{old:1}),written=new Set();let point=60,id=100;
 for(let i=0;i<steps;i++){
  const n=next(3),d=devices[n],k=next(10);
  if(k<3){const p=++id;written.add(p);d.edit(t=>t.planificacion.push(plan(p)));}
  else if(k===3&&n===0){const p=++point;d.edit(t=>t.scoutingMatches[0].sets[0].rallies.push(rally(p)));}
  else if(k===4){const list=team(d.data).planificacion;if(list.length){const p=list[next(list.length)].id;d.edit(t=>{t.planificacion.find(y=>y.id===p)['nota'+n]='n'+i;});}}
  else if(k===5&&n<2){await d.base.flush();devices[n]=device(db,{data:d.data,local:d.local,drafts:d.drafts,saved:d.saved,changes:createCloudChanges()});}
  else if(k===6)db.beforeWrite=async()=>{const o=devices[(n+1)%3];if(o.api.diagnostics().syncing)return;const p=++id;written.add(p);o.edit(t=>t.planificacion.push(plan(p)));await o.push();};
  else if(k===7&&db.partialWrites)db.afterWrite=()=>{throw new TypeError('Failed to fetch');};
  if(next(2))await devices[n].api.forceSync('step');else if(next(2))await devices[n].pull(db.row.updated_at);
 }
 db.beforeWrite=db.afterWrite=null;
 for(let round=0;round<3;round++)for(const d of devices)await d.api.forceSync('end');
 agree(db,...devices);
 assert.deepEqual(ids(devices[2]),[...written].sort((a,b)=>a-b));assert.equal(rallies(db.row.state),point);
 assert.ok(db.partialWrites>steps/20&&db.partialReads>0,JSON.stringify([db.partialWrites,db.partialReads]));
}
test('sesiones largas al azar con tres dispositivos: no falta nada',async()=>{
 for(let seed=1;seed<=25;seed++)await marathon(await installed(),{steps:80,seed});
});
test('la misma sesión contra PostgreSQL y el SQL real',{skip:!fs.existsSync('/usr/lib/postgresql')&&'PostgreSQL no está instalado en este equipo'},async t=>{
 const pg=postgres.start();t.after(()=>pg.stop());
 pg.sql(fs.readFileSync(path.join(root,'supabase/V21.50.0_enviar_solo_cambios.sql'),'utf8'));
 const user='00000000-0000-4000-8000-00000000000a';
 const db=cloud({rpc:(_,name,a)=>name==='vc2150_push'?pg.push(user,a.p_from,a.p_to,a.p_patch):pg.since(user,a.p_from)});
 // La fila vive en PostgreSQL: así se comprueba también el formato de los sellos.
 Object.defineProperty(db,'row',{get:()=>pg.row(user),set:v=>{if(v)pg.put(user,v.state,v.updated_at);}});
 const select=db.client.from;db.client.from=()=>{const f=select(),update=f.update;f.update=body=>{const u=update(body);return {eq:(...x)=>{const e=u.eq(...x);return {eq:(...y)=>{const s=e.eq(...y);return {select:()=>({maybeSingle:async()=>{const r=await s.select().maybeSingle();return r.data?{data:{updated_at:db.row.updated_at},error:null}:r;}})};}};}};};
  const insert=f.insert;f.insert=body=>({select:()=>({maybeSingle:async()=>{const r=await insert(body).select().maybeSingle();return r.data?{data:{updated_at:db.row.updated_at},error:null}:r;}})});return f;};
 await marathon(db,{steps:60,seed:5});
});
test('la aplicación instala el envío por cambios y lo explica en el diagnóstico',()=>{
 const entry=fs.readFileSync(path.join(root,'src/vc2055-entry.ts'),'utf8');
 assert.match(entry,/installCloudChanges\(window\)/);
 assert.match(fs.readFileSync(path.join(root,'inline-v20744-52-vc1532-cloud-diagnostics.js'),'utf8'),/VC_CLOUD_CHANGES\?\.report/);
});
