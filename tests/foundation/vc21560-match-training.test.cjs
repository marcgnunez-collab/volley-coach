'use strict';
// V21.56.0: from the match to the training. What failed is measured on closed rallies
// and each failure proposes exercises from the coach's own library.
const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>import('../../src/features/training/match-focus.ts');
const contact=(skill,evaluation,team='ours')=>({team,skill,evaluation});
const rally=(contacts,{rotation=1,serving='opponent',winner='ours',closed=true}={})=>({closed,winner,serving,ownRotation:rotation,contacts});
const many=(n,make)=>Array.from({length:n},(_,i)=>make(i));
const data=rallies=>({rallies});

test('reports the reception and names the rotation where it failed',async()=>{
 const {findMatchFocus}=await load();
 const rallies=[...many(8,i=>rally([contact('R',i<6?'=':'+')],{rotation:3})),...many(16,i=>rally([contact('R',i<3?'-':'#')],{rotation:1+(i%2)}))];
 const [focus]=findMatchFocus(data(rallies));
 assert.equal(focus.skill,'R');assert.deepEqual([focus.failed,focus.total],[9,24]);
 assert.deepEqual(focus.rotation,{number:3,failed:6,total:8});
 assert.deepEqual(focus.fundamentals,['Recepción']);
});

test('finds a rotation problem that the whole-match figure hides',async()=>{
 const {findMatchFocus}=await load();
 const rallies=[...many(6,i=>rally([contact('R',i<4?'=':'#')],{rotation:3})),...many(30,()=>rally([contact('R','#')],{rotation:1}))];
 const [focus]=findMatchFocus(data(rallies));
 assert.equal(focus.skill,'R');assert.equal(focus.rotation.number,3);
});

test('few contacts, the rival, open rallies and unrated contacts never create a failure',async()=>{
 const {findMatchFocus}=await load();
 assert.deepEqual(findMatchFocus(data(many(5,()=>rally([contact('S','=')])))),[]);
 assert.deepEqual(findMatchFocus(data(many(30,()=>rally([contact('S','=','opponent')])))),[]);
 assert.deepEqual(findMatchFocus(data(many(30,()=>rally([contact('S','=')],{closed:false})))),[]);
 assert.deepEqual(findMatchFocus(data(many(30,()=>rally([contact('S',null)])))),[]);
 assert.deepEqual(findMatchFocus(data(many(30,()=>rally([contact('S','+')])))),[]);
});

test('orders by balls lost above the accepted level and keeps three at most',async()=>{
 const {findMatchFocus}=await load();
 const bad=(skill,failed,total)=>many(total,i=>rally([contact(skill,i<failed?'=':'+')],{rotation:1+(i%6)}));
 const found=findMatchFocus(data([...bad('S',6,20),...bad('A',20,40),...bad('R',16,30),...bad('D',12,20)]));
 assert.deepEqual(found.map(f=>f.skill),['A','R','D']);
});

test('reports the rotation that does not win the point when receiving, once',async()=>{
 const {findMatchFocus}=await load();
 const rallies=[...many(8,i=>rally([contact('R','+')],{rotation:5,winner:i<1?'ours':'opponent'})),...many(20,i=>rally([contact('R','+')],{rotation:1+(i%4),winner:i<14?'ours':'opponent'}))];
 const found=findMatchFocus(data(rallies));
 assert.equal(found.length,1);assert.equal(found[0].skill,'K1');
 assert.deepEqual(found[0].rotation,{number:5,failed:7,total:8});
 assert.deepEqual(found[0].fundamentals,['Recepción','Ataque']);
 const both=findMatchFocus(data(rallies.map(r=>r.ownRotation===5?{...r,contacts:[contact('R','=')]}:r)));
 assert.deepEqual(both.map(f=>f.skill),['R'],'the reception already explains that rotation');
});

test('compares with the previous matches only when they have enough contacts',async()=>{
 const {findMatchFocus}=await load();
 const match=(failed,total)=>data(many(total,i=>rally([contact('S',i<failed?'=':'+')],{rotation:1+(i%6)})));
 assert.equal(findMatchFocus(match(10,20),[match(2,10),match(4,20)])[0].previousPct,20);
 assert.equal(findMatchFocus(match(10,20),[match(1,4)])[0].previousPct,null);
});

const exercise=(id,fundamentos,tipo,extra={})=>({id,nombre:'E'+id,fundamentos,tipo,...extra});
const focus=(...fundamentals)=>({skill:'R',fundamentals});
test('proposes technique, applied play and game for the failure',async()=>{
 const {suggestExercises}=await load();
 const library=[exercise(1,['Recepción'],'Analítico'),exercise(2,['Recepción'],'Puesta en juego'),exercise(3,['Recepción','Juegos'],'Juego'),exercise(4,['Saque'],'Analítico')];
 const [plan]=suggestExercises(library,[focus('Recepción')]);
 assert.deepEqual(plan.map(s=>[s.section,s.options.map(e=>e.id)]),[['tecnica',[1]],['aplicado',[2]],['juego',[3]]]);
});

test('prefers the main fundamental and favourites, and leaves recent ones last',async()=>{
 const {suggestExercises}=await load();
 const library=[exercise(1,['Ataque','Recepción'],'Analítico'),exercise(2,['Recepción'],'Analítico'),exercise(3,['Recepción'],'Analítico',{favorito:true}),exercise(4,['Recepción'],'Analítico',{favorito:true})];
 const [[technique]]=suggestExercises(library,[focus('Recepción')],new Set([4]));
 assert.deepEqual(technique.options.map(e=>e.id),[3,2,1,4]);
});

test('never repeats an exercise, and ignores warm-ups and copies made for one session',async()=>{
 const {suggestExercises}=await load();
 const library=[exercise(1,['Recepción','Ataque'],'Juego'),exercise(2,['Recepción'],'Analítico',{vc187SessionCopy:true}),exercise(3,['Recepción'],'Analítico',{fase:'Calentamiento'})];
 const plans=suggestExercises(library,[focus('Recepción'),focus('Ataque')]);
 assert.deepEqual(plans.map(p=>p.map(s=>s.options.map(e=>e.id))),[[[1]],[]]);
});

test('a two-fundamental failure asks for exercises with both first',async()=>{
 const {suggestExercises}=await load();
 const library=[exercise(1,['Recepción'],'Juego'),exercise(2,['Ataque','Recepción'],'Juego')];
 const [[game]]=suggestExercises(library,[focus('Recepción','Ataque')]);
 assert.deepEqual(game.options.map(e=>e.id),[2,1]);
});

test('adds the exercises to a saved training without touching what it had',async()=>{
 const {addToPlan}=await load();
 const plan={id:7,fecha:'2026-12-30',objetivo:'Bloqueo',ejercicios:[{id:1,tiempo:10}],seccionesEjercicios:{1:'tecnica'},notas:'x'};
 const next=addToPlan(plan,[{exercise:{id:1,tiempo:10},section:'juego'},{exercise:{id:2,tiempo:15},section:'aplicado'}],'Recepción','2026-12-28T10:00:00.000Z');
 assert.deepEqual(next.ejercicios.map(e=>e.id),[1,2]);assert.deepEqual(next.seccionesEjercicios,{1:'tecnica',2:'aplicado'});
 assert.equal(next.objetivo,'Bloqueo');assert.equal(next.notas,'x');assert.equal(next.duracion,25);
 assert.equal(plan.ejercicios.length,1,'the original is not mutated');
 assert.equal(addToPlan({id:8,ejercicios:[]},[],'Recepción','x').objetivo,'Recepción');
});
