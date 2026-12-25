'use strict';
// V21.49.0 · Finished scoutings count as played matches in Inicio and Calendario without linking them by hand.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../../006-v511-performance-suite-script.js'),'utf8');
const from=source.indexOf('function scoutingSeason('),to=source.indexOf('/* fin resultados de scouting */');
const {matchesWithScoutings}=from<0?{}:vm.runInNewContext(source.slice(from,to)+';({matchesWithScoutings})',{});
const plain=x=>JSON.parse(JSON.stringify(x));
const scout=(id,date,opponent,us,op,over={})=>({id,date,opponent,status:'finished',sets:[...Array(us).fill('ours'),...Array(op).fill('opponent')].map(winner=>({finished:true,winner})),...over});
const run=(partidos,scouts,season='2026/27')=>plain(matchesWithScoutings(partidos,scouts,season,'Cadete Femenino')).map(m=>[m.opponent,m.status,m.setsFor,m.setsAgainst]);

test('a finished scouting with no planned match counts with its result',()=>{
 assert.deepEqual(run([],[scout(1,'2026-10-01','CV Prueba',3,0),scout(2,'2026-10-08','CV Rival',1,3)]),[['CV Prueba','Jugado',3,0],['CV Rival','Jugado',1,3]]);
});
test('an open scouting does not count',()=>assert.deepEqual(run([],[scout(1,'2026-10-01','CV Prueba',2,0,{status:'live'})]),[]));
test('a linked or already recorded match is not counted twice',()=>{
 const played={id:9,date:'2026-10-01',opponent:'CV Prueba',status:'Jugado',setsFor:3,setsAgainst:1};
 assert.deepEqual(run([played],[scout(1,'2026-10-03','Otro nombre',3,0,{linkedMatchId:9})]),[['CV Prueba','Jugado',3,1]]);
 assert.deepEqual(run([played],[scout(1,'2026-10-01',' cv  PRUEBA ',3,0)]),[['CV Prueba','Jugado',3,1]]);
});
test('the planned match of that day and rival shows the result of the scouting',()=>{
 const planned={id:9,date:'2026-10-01',opponent:'CV Prueba',status:'Programado',setsFor:'',setsAgainst:'',venue:'Casa'};
 assert.deepEqual(run([planned],[scout(1,'2026-10-01','CV Prueba',3,2)]),[['CV Prueba','Jugado',3,2]]);
 assert.equal(planned.status,'Programado','the saved match is not modified');
});
test('only scoutings of the active season count, by date or by their own season field',()=>{
 assert.deepEqual(run([],[scout(1,'2018-04-21','Antiguo',3,0),scout(2,'2018-04-21','Con temporada',3,0,{scoutSheet:{season:'2026/27'}})]),[['Con temporada','Jugado',3,0]]);
});
test('an imported match of two other teams is not a match of ours',()=>{
 const dvw=(id,opponent,ownTeam)=>scout(id,'2026-10-0'+id,opponent,3,1,{dvImport:{ownTeam}});
 assert.deepEqual(run([],[dvw(1,'Rival 2','Rival 1')]),[]);
 assert.deepEqual(run([],[dvw(1,'Rival 1','CADETE  femenino')]),[['Rival 1','Jugado',3,1]]);
 assert.deepEqual(run([{id:9,date:'2026-10-01',opponent:'Rival 2',status:'Programado'}],[dvw(1,'Rival 2','Nuestro club')]),[['Rival 2','Jugado',3,1]],'it is in our calendar');
});
