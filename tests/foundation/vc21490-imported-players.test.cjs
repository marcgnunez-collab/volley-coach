'use strict';
// V21.49.0 · Players of imported DVW matches keep their name and are the same person in every match.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../..',f),'utf8');
const season=read('088-v151-season-performance-module.js');
const line=(source,name)=>source.match(new RegExp('^function '+name+'\\(.*$','m'))?.[0]||'';
const seasonKeys=vm.runInNewContext("const arr=x=>Array.isArray(x)?x:[];"+line(season,'seasonKeys')+';seasonKeys',{});
const id=(n,m)=>4000000000000000+m*1000+n;
const imported=(m,people,team='VBC')=>({id:m,dvImport:{ownSide:'home',teams:[{side:'home',id:team},{side:'away',id:'RIV'}],
 players:[...people.map(([number,code,name,surname])=>({side:'home',number,id:code,name,surname})),{side:'away',number:7,id:'ANA-LOP',name:'Otra',surname:'Persona'}],
 nativeRoster:people.map(([number,,name,surname])=>({id:id(number,m),number,name:[name,surname].filter(Boolean).join(' ')}))}});
const keyOf=(m,n,club=[])=>seasonKeys(m,club).get('ours:'+id(n,m.id));

test('the same DV player has one key in every match, even with another shirt number',()=>{
 const a=imported(1,[[7,'ANA-LOP','Ana','López']]),b=imported(2,[[12,'ANA-LOP','Ana','López'],[7,'EVA-RUI','Eva','Ruiz']]);
 assert.ok(keyOf(a,7));assert.equal(keyOf(a,7),keyOf(b,12));assert.notEqual(keyOf(a,7),keyOf(b,7));
 assert.notEqual(keyOf(a,7),keyOf(imported(3,[[7,'ANA-LOP','Ana','López']],'OTRO'),7),'another team is another person');
});
test('a repeated or missing DV code is not joined',()=>{
 const m=imported(1,[[7,'X','Ana',''],[8,'X','Eva',''],[9,'','Sol','']]);
 for(const n of [7,8,9])assert.equal(keyOf(m,n),undefined);
});
test('a player with the full name of one club player is that club player',()=>{
 const m=imported(1,[[7,'ANA-LOP','ANA','Lopez']]);
 assert.equal(keyOf(m,7,[{id:55,name:'López Ana'}]),'ours:55');
 assert.notEqual(keyOf(m,7,[{id:55,name:'Ana López'},{id:56,name:'Ana López'}]),'ours:55','two people with that name: ambiguous');
 assert.notEqual(keyOf(imported(1,[[7,'ANA','Ana','']]),7,[{id:55,name:'Ana'}]),'ours:55','a first name is not enough');
});
test('keys coming from a file are safe inside the page',()=>{
 assert.match(keyOf(imported(1,[[7,`');alert(1)//"<`,'Ana','López']]),7),/^dv:[\w%.~*()-]+:[\w%.~*()-]+$/);
});
test('matches made in the app keep their keys',()=>assert.equal(seasonKeys({id:1},[]).size,0));
test('the report shows the names and the team that travel inside an imported match',async()=>{
 const {importedReportContext}=await import('../../src/features/reports/report-options.mjs');
 const m=imported(1,[[12,'EVA-RUI','Eva','Ruiz'],[7,'ANA-LOP','Ana','López']]);m.dvImport.ownTeam='VB Prueba';
 const players=()=>[{key:'ours:'+id(12,1),label:'Jugador '+id(12,1)},{key:'ours:'+id(7,1),label:'Jugador '+id(7,1)}];
 const given={EQUIPOS:{a:{nombre:'Infantil'}},equipoActivo:'a',reportPlayers:players,scoutV61010FullStats:()=>({teamStat:1,players:players()})};
 const ctx=importedReportContext(m,given);
 assert.deepEqual(ctx.reportPlayers().map(p=>p.label),['#7 · Ana López','#12 · Eva Ruiz']);
 assert.deepEqual(ctx.scoutV61010FullStats().players.map(p=>p.label),['#7 · Ana López','#12 · Eva Ruiz']);
 assert.equal(ctx.EQUIPOS.a.nombre,'VB Prueba');assert.equal(given.EQUIPOS.a.nombre,'Infantil');
 assert.equal(importedReportContext({id:2},given),given,'a match made in the app is untouched');
});
