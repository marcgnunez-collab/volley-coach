'use strict';
/* V21.27.0 · Los atajos para clubes grandes deben dar el mismo resultado. */
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const speed=require('../../237-vc2127-large-club-speed.js');
const match=(over={})=>({id:7,opponent:'Rival',sets:[{number:1,rallies:Array.from({length:400},(_,i)=>({id:i,winner:'us',note:'texto de relleno para superar el tamaño mínimo del atajo, rally '+i+' '+'x'.repeat(120)}))}],...over});

test('un partido ya normalizado se reutiliza; cualquier cambio vuelve a normalizarse',()=>{
 let calls=0;const normalize=m=>{calls++;return {...JSON.parse(JSON.stringify(m)),version:2};};
 const reuse=speed.skipKnown();
 const first=reuse(match(),normalize);assert.equal(calls,1);assert.equal(first.version,2);
 reuse(first,normalize);assert.equal(calls,2);
 const again=reuse(first,normalize);assert.equal(calls,2);
 assert.deepEqual(again,first);assert.notEqual(again,first);assert.notEqual(again.sets,first.sets);
 const edited=JSON.parse(JSON.stringify(first));edited.sets[0].rallies[3].winner='opponent';
 assert.equal(reuse(edited,normalize).sets[0].rallies[3].winner,'opponent');assert.equal(calls,3);
});
test('no se reutiliza nada mientras la aplicación se está cargando',()=>{
 let calls=0;const reuse=speed.skipKnown({ready:()=>false}),normalize=m=>{calls++;return m;};
 for(let i=0;i<3;i++)reuse(match(),normalize);assert.equal(calls,3);
});
test('solo se omite un guardado idéntico que sigue en su sitio',()=>{
 const store=new Map();let writes=0;
 const write=speed.skipRepeated((key,raw)=>{writes++;store.set(key,'P'+raw);return 'compacto';},{read:key=>store.get(key)});
 const raw=(time,value)=>JSON.stringify({bibliotecaUpdatedAt:time,value,fill:'y'.repeat(70000)});
 assert.equal(write('k',raw('10:00',1)),'compacto');assert.equal(write('k',raw('10:01',1)),'compacto');assert.equal(writes,1);
 write('k',raw('10:02',2));assert.equal(writes,2);
 store.set('k','otra pestaña');write('k',raw('10:03',2));assert.equal(writes,3);
 const failing=speed.skipRepeated(()=>{throw Error('lleno');},{read:()=>null});
 assert.throws(()=>failing('k',raw('1',1)),/lleno/);
});
test('en formato normal se guarda siempre, como antes',()=>{
 let writes=0;const write=speed.skipRepeated(()=>{writes++;return 'normal';},{read:()=>'x'});
 for(let i=0;i<3;i++)write('k','z'.repeat(70000));assert.equal(writes,3);
});
