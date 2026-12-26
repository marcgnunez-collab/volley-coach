'use strict';
/* V21.50.0 · A la nube va solo lo que cambia: formato del cambio y SQL real. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const postgres=require('./fixtures/temporary-postgres.cjs');
const load=()=>import('../../src/infrastructure/sync/cloud-changes.mjs');
const clone=v=>JSON.parse(JSON.stringify(v));
const install=fs.readFileSync(path.join(root,'supabase/V21.50.0_enviar_solo_cambios.sql'),'utf8');
const undo=fs.readFileSync(path.join(root,'supabase/V21.50.0_deshacer.sql'),'utf8');
const A='00000000-0000-4000-8000-00000000000a',B='00000000-0000-4000-8000-00000000000b';
const at=n=>new Date(Date.UTC(2026,11,26,10,0,0,n)).toISOString();

const rally=id=>({id,winner:id%2?'us':'them',actions:Array.from({length:6},(_,i)=>({id:id*10+i,skill:'A',player:'jugador-'+i,x:id/7,note:'ñ «'+i+'» 🏐'}))});
const match=(id,n)=>({id,opponent:'Rival '+id,updatedAt:at(id),sets:[{number:1,scoreUs:n,scoreOpponent:0,rallies:Array.from({length:n},(_,i)=>rally(i+1))}]});
const club=()=>({version:15.23,bibliotecaCompartida:[{id:1,nombre:'Saque'}],equiposData:{infantil:{planificacion:[{id:1,titulo:'Plan'}],jugadores:[],scoutingMatches:[match(3,180),match(2,180),match(1,180)]},cadete:null},updatedAt:at(0)});
const team=s=>s.equiposData.infantil;

/* Generador determinista de estados y ediciones con todas las formas de JSON. */
function randomizer(seed){
 let x=seed;const next=n=>{x=(x*1103515245+12345)&0x7fffffff;return Math.floor(x/0x7fffffff*n)%n;};
 const scalar=()=>[null,true,false,0,-1,3.25,1e-7,123456789012,'','a',"l'à\"\\\n",'🏐',[],{}][next(14)];
 const value=d=>{const k=next(d>0?4:1);if(k<1)return scalar();if(k===1){const o={};for(let i=next(5);i>0;i--)o['c'+next(8)]=value(d-1);return o;}
  if(k===2)return Array.from({length:next(5)},()=>value(d-1));
  const ids=new Set(Array.from({length:next(7)},()=>next(12)));return [...ids].map(id=>({id,v:value(d-1),n:next(3)}));};
 const edit=v=>{
  if(next(6)===0)return value(2);
  if(Array.isArray(v)){const a=[...v];for(let i=1+next(2);i>0;i--){const k=next(4),p=next(a.length+1);
   if(k===0)a.splice(p,0,value(2));else if(k===1)a.splice(p,1);else if(k===2&&a.length>1)a.push(a.splice(next(a.length),1)[0]);else if(p<a.length)a[p]=edit(a[p]);}return a;}
  if(v&&typeof v==='object'){const o={...v},keys=Object.keys(o);for(let i=1+next(2);i>0;i--){const k=next(3),key=keys[next(keys.length||1)];
   if(k===0||!keys.length)o['c'+next(8)]=value(2);else if(k===1)delete o[key];else if(key in o)o[key]=edit(o[key]);}return o;}
  return scalar();};
 return {state:()=>({equiposData:value(4),a:value(3),b:value(3)}),edit:s=>{const o=edit(s);return o&&typeof o==='object'&&!Array.isArray(o)?o:{equiposData:o};}};
}

test('un punto nuevo ocupa unos cientos de bytes aunque haya tres partidos completos',async()=>{
 const {diff,apply}=await load(),before=club(),after=clone(before);
 team(after).scoutingMatches[0].sets[0].rallies.push(rally(181));
 Object.assign(team(after).scoutingMatches[0].sets[0],{scoreUs:181});after.updatedAt=at(5);
 const patch=diff(before,after);
 assert.deepEqual(apply(before,patch),after);
 assert.ok(JSON.stringify(patch).length<1500,String(JSON.stringify(patch).length));
 assert.ok(JSON.stringify(after).length>200000);
});
test('deshacer, reordenar, insertar delante y borrar no reenvían los partidos que siguen igual',async()=>{
 const {diff,apply}=await load(),before=club();
 for(const change of [s=>team(s).scoutingMatches[0].sets[0].rallies.pop(),s=>team(s).scoutingMatches.reverse(),
  s=>team(s).scoutingMatches.unshift(match(4,1)),s=>team(s).scoutingMatches.splice(1,1),s=>{delete team(s).jugadores;},s=>{s.equiposData.cadete={planificacion:[]};}]){
  const after=clone(before);change(after);const patch=diff(before,after);
  assert.deepEqual(apply(before,patch),after);assert.ok(JSON.stringify(patch).length<1500,JSON.stringify(patch).slice(0,300));
 }
});
test('sin cambios no hay nada que enviar, y campos sin valor equivalen a ausentes',async()=>{
 const {diff}=await load();
 assert.equal(diff(club(),club()),undefined);
 assert.equal(diff({a:1,b:undefined},{a:1}),undefined);
});
test('aplicar un cambio no altera la copia de partida y rechaza referencias inexistentes',async()=>{
 const {diff,apply}=await load(),before=club(),copy=clone(before),after=clone(before);team(after).planificacion[0].titulo='Otro';
 apply(before,diff(before,after));assert.deepEqual(before,copy);
 for(const [base,patch] of [[{},{p:{x:{k:{}}}}],[[1],{a:[[0,2]]}],[[1],{a:[{i:3,p:{k:{}}}]}],[{},{a:[]}],[[],{k:{}}],[[1],{a:[[-1,1]]}]])
  assert.throws(()=>apply(base,patch),/cambio/i);
});
test('ediciones al azar: el cambio reproduce siempre el resultado exacto',async()=>{
 const {diff,apply}=await load(),r=randomizer(7);
 for(let i=0;i<3000;i++){const a=r.state(),b=r.edit(a),patch=diff(a,b);assert.deepEqual(patch===undefined?a:apply(a,patch),b);}
});

for(const types of [{},{stateType:'json',stampType:'text'}]){
 const label=types.stateType?'columnas json y text':'columnas jsonb y timestamptz';
 test('SQL real de Supabase · '+label,{skip:!hasPostgres()&&'PostgreSQL no está instalado en este equipo'},async t=>{
  const {diff,apply}=await load(),db=postgres.start(types);t.after(()=>db.stop());
  db.put(A,club(),at(0));db.put(B,{equiposData:{otro:1}},at(0));
  const original=db.row(A);
  db.sql(install);db.sql(install); // Se puede repetir sin problema.
  assert.deepEqual(db.row(A),original,'instalarlo no toca los datos');

  await t.test('sube un cambio, y otro dispositivo baja solo ese cambio',()=>{
   const before=db.row(A),after=clone(before.state);team(after).scoutingMatches[0].sets[0].rallies.push(rally(181));
   const done=db.push(A,before.updated_at,at(1),diff(before.state,after)),now=db.row(A);
   assert.deepEqual(now.state,after);assert.equal(done.stamp,now.updated_at,'mismo sello que lee la app');
   const news=db.since(A,before.updated_at);assert.equal(news.stamp,now.updated_at);assert.equal(news.patches.length,1);
   assert.deepEqual(news.patches.reduce(apply,before.state),after);
   assert.deepEqual(db.since(A,now.updated_at),{stamp:now.updated_at,patches:[]});
  });
  await t.test('una versión que ya no es la actual no escribe nada',()=>{
   const now=db.row(A);assert.deepEqual(db.push(A,original.updated_at,at(9),{k:{x:1}}),{conflict:true});assert.deepEqual(db.row(A),now);
  });
  await t.test('un cambio incoherente se cancela entero',()=>{
   const now=db.row(A);
   for(const patch of [{p:{nada:{k:{}}}},{p:{bibliotecaCompartida:{a:[[0,9]]}}},{p:{bibliotecaCompartida:{a:[{i:4,p:{k:{}}}]}}},{p:{equiposData:{a:[]}}},[1]])
    assert.throws(()=>db.push(A,now.updated_at,at(9),patch),/vc2150/);
   assert.deepEqual(db.row(A),now);assert.deepEqual(db.since(A,now.updated_at).patches,[]);
  });
  await t.test('si escribe una versión anterior de la app se pide la copia completa',()=>{
   const before=db.row(A);db.put(A,{...before.state,version:1},at(20));
   assert.deepEqual(db.since(A,before.updated_at),{full:true});
   const now=db.row(A);db.push(A,now.updated_at,at(21),{k:{version:2}});
   assert.equal(db.since(A,now.updated_at).patches.length,1);assert.deepEqual(db.since(A,before.updated_at),{full:true});
  });
  await t.test('cada cuenta solo ve y cambia lo suyo; sin sesión, nada',()=>{
   const mine=db.row(A),other=db.row(B);
   assert.deepEqual(db.push(B,mine.updated_at,at(30),{k:{x:1}}),{conflict:true});
   assert.deepEqual(db.row(A),mine);assert.deepEqual(db.row(B),other);
   assert.equal(db.as(B,'select count(*) from public.vc2150_changes'),'0');
   assert.throws(()=>db.as(B,`insert into public.vc2150_changes values('${A}','x','y','{}')`),/row-level security/);
   assert.throws(()=>db.push('',mine.updated_at,at(31),{k:{x:1}}));
   assert.throws(()=>db.sql(`set role anon; select public.vc2150_since('${at(0)}')`),/permission denied/);
  });
  await t.test('cientos de ediciones al azar dejan en PostgreSQL el mismo resultado que en el dispositivo',()=>{
   const r=randomizer(99),cases=[];
   for(let i=0;i<600;i++){const a=r.state(),b=r.edit(a),p=diff(a,b);if(p!==undefined)cases.push([a,p,b]);}
   const wrong=db.sql(`with c as (select value v,n from jsonb_array_elements(${db.literal(cases)}::jsonb) with ordinality t(value,n))
    select n from c where public.vc2150_apply(v->0,v->1) is distinct from v->2`).trim();
   assert.equal(wrong,'');assert.ok(cases.length>400);
  });
  await t.test('los cambios de hace más de un día se retiran y deshacer no toca los datos',()=>{
   db.sql(`update public.vc2150_changes set created_at=now()-interval '2 days'`);
   const now=db.row(A);db.push(A,now.updated_at,at(40),{k:{version:3}});
   assert.equal(db.sql('select count(*) from public.vc2150_changes').trim(),'1');
   const last=db.row(A);db.sql(undo);assert.deepEqual(db.row(A),last);
   db.sql(undo);
  });
 });
}
function hasPostgres(){return fs.existsSync('/usr/lib/postgresql')&&fs.readdirSync('/usr/lib/postgresql').length>0;}
