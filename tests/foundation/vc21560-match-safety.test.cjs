'use strict';
/* V21.56.0 · Ensayo de partido: apagón del dispositivo y pantalla en reposo. */
const test=require('node:test');
const assert=require('node:assert/strict');
const {cloud,device}=require('./fixtures/sync-devices.cjs');
const clone=v=>JSON.parse(JSON.stringify(v));
const T=n=>new Date(Date.UTC(2026,11,28,18,0,n)).toISOString();
const match=(id,n,at=n)=>({id,opponent:'Rival '+id,status:'live',updatedAt:T(at),currentSet:1,sets:[{number:1,scoreUs:n,scoreOpponent:0,rallies:Array.from({length:n},(_,i)=>({id:i+1,winner:'ours',actions:[{id:i+1,skill:'A'}]}))}],liveRally:{actions:[]}});
const club=(matches=[],over={})=>({version:15.23,equiposData:{infantil:{planificacion:[],historial:[],jugadores:[],scoutingMatches:matches,...over}},bibliotecaUpdatedAt:T(0),updatedAt:T(0)});
const team=s=>s.equiposData.infantil,points=s=>team(s).scoutingMatches.map(m=>m.sets[0].rallies.length);

/* Anota en la app, confirma en la nube y se apaga: el disco solo tiene `disk`. */
async function powerCut({disk,after=()=>{}}){
 const db=cloud(),a=device(db,{data:club()});
 a.api.markDirty('seed');await a.push();
 a.edit(t=>t.scoutingMatches.push(match(7,3)));a.seq=50;await a.push();await a.base.flush();
 await after(a,db);
 return {db,a:device(db,{data:disk,crash:{state:disk,seq:10},local:new Map(),saved:a.saved,drafts:a.drafts})};
}
test('tras un apagón el partido vuelve al dispositivo y sigue en la nube',async()=>{
 const {db,a}=await powerCut({disk:club()});
 await a.pull();assert.deepEqual(points(a.data),[3]);
 a.edit(t=>t.jugadores.push({id:1,name:'Nuevo'}));await a.push();
 assert.deepEqual(points(db.row.state),[3],'editar otra cosa no borra el partido de la nube');
 assert.equal(team(db.row.state).jugadores.length,1);
});
test('un disco con menos puntos no los quita de la nube',async()=>{
 const {db,a}=await powerCut({disk:club([match(7,1)])});
 a.edit(t=>t.jugadores.push({id:1,name:'Nuevo'}));await a.push();
 assert.deepEqual([points(a.data),points(db.row.state)],[[3],[3]]);
});
test('lo que siguió el otro dispositivo durante el apagón también llega',async()=>{
 const {db,a}=await powerCut({disk:club(),after:async(_,db)=>{const b=device(db,{data:club()});await b.pull();b.edit(t=>{t.scoutingMatches[0]=match(7,6);});await b.push();}});
 await a.pull();assert.deepEqual([points(a.data),points(db.row.state)],[[6],[6]]);
});
test('un borrador anterior a la última versión común no deshace puntos',async()=>{
 const {db,a}=await powerCut({disk:club(),after:async a=>{a.drafts.set('viejo',{id:'viejo',accountId:'club',createdAt:Date.parse(T(1)),status:'pending',mode:'draft',stateJson:JSON.stringify(club([match(7,2)]))});}});
 a.journal.takePrevious=async()=>[...a.drafts.values()];
 await a.pull();a.edit(()=>{});await a.push();assert.deepEqual([points(a.data),points(db.row.state)],[[3],[3]]);
});
test('una recarga normal, con el disco al día, no recupera nada',async()=>{
 const db=cloud(),a=device(db,{data:club([match(7,3)])});a.api.markDirty('seed');await a.push();await a.base.flush();
 const next=clone(a.data);team(next).scoutingMatches=[match(7,2)];team(next).scoutingMatches[0].updatedAt=T(9); // deshacer guardado
 const b=device(db,{data:next,crash:{state:next,seq:60},saved:a.saved});
 b.api.markDirty('undo');await b.push();assert.deepEqual(points(db.row.state),[2]);
});

test('una respuesta perdida no repite en el rally nuevo las acciones del punto ya cerrado',()=>{
 const {mergeStates}=require('../../236-vc2127-sync-merge.js');
 const live=(n,id,actions=[],at=n)=>({...match(7,n,at),liveRally:{id,actions}}),acts=[{id:91,skill:'S'},{id:92,skill:'R'}];
 const closed=live(3,300,[],9);closed.sets[0].rallies[2]={id:200,winner:'ours',actions:acts};
 const base=club([live(2,200)]),typed=club([live(2,200,acts,8)]),next=club([closed]);
 const merged=(l,r)=>team(mergeStates({local:base,remote:base},clone(l),clone(r)).state).scoutingMatches[0];
 for(const [l,r] of [[next,typed],[typed,next]]){
  const m=merged(l,r);assert.equal(m.sets[0].rallies.length,3);assert.deepEqual(m.liveRally,{id:300,actions:[]});
 }
 // Deshacer reabre el rally anterior; la nube aún tiene el nuevo, vacío.
 const undone=club([live(1,2,[{id:2,skill:'A'}],9)]);
 assert.deepEqual(merged(undone,base).liveRally,{id:2,actions:[{id:2,skill:'A'}]});
 const edited=clone(base);team(edited).scoutingMatches[0].liveRally.startedAt=T(8);
 assert.deepEqual(merged(undone,edited).liveRally,{id:2,actions:[{id:2,skill:'A'}]});
});

const recovery=()=>import('../../src/infrastructure/sync/match-recovery.mjs');
const row=(m,at,teamId='infantil')=>({key:teamId+':'+m.id,teamId,matchId:m.id,savedAt:T(at),match:m});
test('el diario del partido devuelve lo anotado después del último guardado en disco',async()=>{
 const {matchesToRestore}=await recovery(),pick=(rows,state,savedAt=Date.parse(T(5)))=>matchesToRestore({rows,state,savedAt}).map(r=>r.match.id);
 const live=match(7,3,8);
 assert.deepEqual(pick([row(live,8)],club([match(7,2,5)])),[7],'dos puntos en disco, tres en el diario');
 assert.deepEqual(pick([row(live,8)],club()),[7],'partido que no llegó al disco');
 assert.deepEqual(pick([row(live,4)],club()),[],'borrado y guardado después: no vuelve');
 assert.deepEqual(pick([row(live,8)],club([],{v956DeletedScoutIds:[{id:7,at:1}]})),[],'eliminado');
 assert.deepEqual(pick([row(live,8)],club([match(7,2,20)])),[7],'abrir el partido cambia su fecha, no lo que falta');
 assert.deepEqual(pick([row(live,4)],club([match(7,9,3)])),[],'el disco es posterior al diario');
 assert.deepEqual(pick([row(live,8)],club([{...live,updatedAt:T(6)}])),[],'mismo contenido');
 assert.deepEqual(pick([row(live,8,'otro'),null,{savedAt:T(8)}],club()),[],'filas sin equipo o incompletas');
});

test('se usa el diario tal como estaba al abrir, no lo que la app reescribe al arrancar',async()=>{
 const {installMatchRecovery}=await recovery(),left=match(7,3,8),stale=match(7,2,20);
 const open=(atOpen,now,state)=>{
  const applied=[],win={localStorage:{getItem:()=>null},VC_SYNC_MERGE:{diskAtOpen:Date.parse(T(5))},
   scoutV902JournalAtOpen:Promise.resolve(atOpen),scoutV902JournalReadAll:async()=>now,
   estadoLocal:()=>state,aplicarEstadoCloud:s=>applied.push(s)};
  installMatchRecovery(win);return win.VC_MATCH_RECOVERY.done.then(()=>applied.map(s=>s.equiposData.infantil.scoutingMatches[0].sets));
 };
 assert.deepEqual(await open([row(left,8)],[row(stale,20)],club([stale])),[left.sets],'los puntos que solo estaban en el diario vuelven');
 assert.deepEqual(await open([row(left,4)],[row(left,20)],club([stale])),[],'lo reescrito al arrancar no pisa un estado más nuevo');
});

test('escribir lo mismo no vuelve a poner en marcha el estudio',async()=>{
 const {realChange}=await import('../../src/features/scouting/workspace/unified-studio.mjs');
 const text=t=>({nodeType:3,textContent:t}),attr=(now,oldValue)=>({type:'attributes',attributeName:'class',oldValue,target:{getAttribute:()=>now}});
 const list=(removedNodes,addedNodes)=>({type:'childList',removedNodes,addedNodes});
 assert.equal(realChange(attr('a','a')),false);assert.equal(realChange(attr('a b','a')),true);assert.equal(realChange(attr(null,'')),true);
 assert.equal(realChange(list([text('□')],[text('□')])),false);assert.equal(realChange(list([text('00:07')],[text('00:08')])),true);
 assert.equal(realChange(list([],[{nodeType:1,textContent:''}])),true);
});

test('todo lo que carga la página queda guardado para abrir sin Internet',()=>{
 const fs=require('node:fs'),path=require('node:path'),dist=path.resolve(__dirname,'../../dist');
 const html=fs.readFileSync(path.join(dist,'index.html'),'utf8').replace(/<!--[\s\S]*?-->/g,''),sw=fs.readFileSync(path.join(dist,'service-worker.js'),'utf8');
 const used=[...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="\.\/([^"?#]+)/g)].map(m=>m[1]);
 assert.ok(used.length>100);
 assert.deepEqual([...new Set(used)].filter(file=>!sw.includes(`'./${file}'`)&&!sw.includes(`"./${file}"`)),[]);
});

/* Disco cuyo navegador está ocupado: recibe las órdenes, pero todavía no avisa a la página. */
function busyDisk(){
 const saved={full:new Map(),live:new Map()},opened=[];
 const db={transaction(){
  const orders=[],tx={objectStore:name=>({
   put:row=>(orders.push(()=>saved[name].set(row.key,row)),{}),
   delete:key=>(orders.push(()=>saved[name].delete(key)),{}),
   get:()=>({})}),
   commit(){orders.forEach(run=>run());tx.committed=true;},abort(){}};
  opened.push(tx);return tx;
 }};
 return {db,saved,opened};
}
test('cada acción queda en el disco sin esperar a que la pantalla termine de dibujar',async()=>{
 const {writeScoutJournalTransaction:write}=await import('../../dist-domain/vc2055-domain-core.mjs');
 const {db,saved,opened}=busyDisk(),at=s=>`2026-12-28T10:00:0${s}.000Z`;
 const send=(mode,savedAt,extra)=>void write({db,fullStore:'full',liveStore:'live',key:'k',mode,
  payload:{key:'k',savedAt,...extra},captureAnchor:()=>{throw Error('no hace falta')}}).catch(()=>{});
 send('checkpoint',at(1),{match:{id:1}});
 assert.equal(saved.full.get('k').savedAt,at(1));
 send('action-delta',at(2),{liveRally:{actions:[1]}});
 send('action-delta',at(3),{liveRally:{actions:[1,2]}});
 assert.deepEqual(saved.live.get('k').liveRally.actions,[1,2]);
 // Si un guardado falla, la siguiente acción vuelve a comprobar que hay partido base.
 opened.at(-1).onabort();
 send('action-delta',at(4),{liveRally:{actions:[1,2,3]}});
 assert.deepEqual(saved.live.get('k').liveRally.actions,[1,2]);
});
